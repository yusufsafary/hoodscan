/* HOODSCAN scan engine. Reads Robinhood Chain straight from a browser:
   eth_call for supply, chunked eth_getLogs over Transfer events for
   activity and an owner map. RPC caps one getLogs call at 10,000,000
   blocks, so a full pass walks fixed windows and reports progress. */
(function () {
  var RPC = "https://rpc.mainnet.chain.robinhood.com";
  var TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  var ZERO = "0x0000000000000000000000000000000000000000";
  var CHUNK = 10000000;
  var idc = 1;

  /* Gentle queue: at most two calls in flight, retries with backoff.
     A public RPC rate-limits bursts; pacing keeps readings flowing
     instead of failing as busy. */
  var inFlight = 0, waiters = [];
  function acquire() {
    return new Promise(function (res) {
      if (inFlight < 2) { inFlight++; res(); }
      else waiters.push(res);
    });
  }
  function release() {
    var next = waiters.shift();
    if (next) next(); else inFlight--;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function rpcOnce(method, params) {
    return fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: idc++, method: method, params: params })
    }).then(function (r) {
      if (r.status === 429 || r.status >= 500) throw new Error("RPC " + r.status);
      return r.json();
    }).then(function (j) {
      if (j.error) throw new Error(j.error.message || "RPC error");
      return j.result;
    });
  }

  function rpc(method, params) {
    var delays = [700, 1800, 4000];
    function attempt(i) {
      return acquire().then(function () {
        return rpcOnce(method, params).then(function (v) {
          release(); return v;
        }, function (e) {
          release();
          if (i < delays.length) return sleep(delays[i]).then(function () { return attempt(i + 1); });
          throw e;
        });
      });
    }
    return attempt(0);
  }

  function totalSupply(address) {
    return rpc("eth_call", [{ to: address, data: "0x18160ddd" }, "latest"])
      .then(function (h) { return parseInt(h, 16); });
  }

  function balanceOf(address, wallet) {
    var data = "0x70a08231" + "0".repeat(24) + wallet.replace(/^0x/, "").toLowerCase();
    return rpc("eth_call", [{ to: address, data: data }, "latest"])
      .then(function (h) { return parseInt(h, 16); });
  }

  /* Transfer count and newest block inside a latest window only.
     Fast board signal; a full holder scan stays a separate pass. */
  function windowActivity(address) {
    return blockNumber().then(function (head) {
      var from = Math.max(0, head - 2000000 + 1);
      return getLogs(address, from, head).then(function (logs) {
        var last = null;
        logs.forEach(function (l) {
          var b = parseInt(l.blockNumber, 16);
          if (last === null || b > last) last = b;
        });
        return { count: logs.length, lastBlock: last, head: head };
      });
    });
  }

  var headCache = { at: 0, value: null, pending: null };
  function blockNumber() {
    var now = Date.now();
    if (headCache.value !== null && now - headCache.at < 12000) return Promise.resolve(headCache.value);
    if (headCache.pending) return headCache.pending;
    headCache.pending = rpc("eth_blockNumber", []).then(function (h) {
      headCache.value = parseInt(h, 16);
      headCache.at = Date.now();
      headCache.pending = null;
      return headCache.value;
    }, function (e) { headCache.pending = null; throw e; });
    return headCache.pending;
  }

  function getLogs(address, from, to) {
    return rpc("eth_getLogs", [{
      address: address,
      fromBlock: "0x" + from.toString(16),
      toBlock: "0x" + to.toString(16),
      topics: [TRANSFER]
    }]);
  }

  function topicAddr(topic) { return "0x" + topic.slice(26).toLowerCase(); }

  /* Latest transfers only: read a newest window first. Fast on load. */
  function latestActivity(address, limit) {
    return blockNumber().then(function (head) {
      var from = Math.max(0, head - CHUNK + 1);
      return getLogs(address, from, head).then(function (logs) {
        logs.sort(function (a, b) {
          var d = parseInt(b.blockNumber, 16) - parseInt(a.blockNumber, 16);
          return d !== 0 ? d : parseInt(b.logIndex, 16) - parseInt(a.logIndex, 16);
        });
        return logs.slice(0, limit || 12).map(describe);
      });
    });
  }

  function describe(log) {
    var from = topicAddr(log.topics[1]);
    var to = topicAddr(log.topics[2]);
    var tokenId = parseInt(log.topics[3], 16);
    return {
      kind: from === ZERO ? "MINT" : (to === ZERO ? "BURN" : "MOVE"),
      from: from, to: to, tokenId: tokenId,
      block: parseInt(log.blockNumber, 16)
    };
  }

  /* Full owner map. Walks every window from genesis to head, calling
     onProgress(done, total, logsSoFar). Resolves {holders, transfers, head}. */
  function scanHolders(address, onProgress) {
    return blockNumber().then(function (head) {
      var total = Math.floor(head / CHUNK) + 1;
      var holders = {};
      var transfers = 0;
      var chain = Promise.resolve();
      var step = function (i) {
        return function () {
          var from = i * CHUNK;
          var to = Math.min(head, from + CHUNK - 1);
          return getLogs(address, from, to).then(function (logs) {
            transfers += logs.length;
            logs.forEach(function (log) {
              var f = topicAddr(log.topics[1]);
              var t = topicAddr(log.topics[2]);
              var tid = parseInt(log.topics[3], 16);
              if (f !== ZERO) {
                var hf = holders[f] || (holders[f] = { count: 0, ids: [] });
                hf.count--; var ix = hf.ids.indexOf(tid); if (ix >= 0) hf.ids.splice(ix, 1);
              }
              if (t !== ZERO) {
                var ht = holders[t] || (holders[t] = { count: 0, ids: [] });
                ht.count++; ht.ids.push(tid);
              }
            });
            if (onProgress) onProgress(i + 1, total, transfers);
          });
        };
      };
      for (var i = 0; i < total; i++) chain = chain.then(step(i));
      return chain.then(function () {
        var list = Object.keys(holders).filter(function (a) { return holders[a].count > 0; })
          .map(function (a) { return { address: a, count: holders[a].count, ids: holders[a].ids.slice().sort(function (x, y) { return x - y; }) }; })
          .sort(function (a, b) { return b.count - a.count; });
        return { holders: list, transfers: transfers, head: head };
      });
    });
  }

  function short(addr) {
    return addr ? addr.slice(0, 6) + "…" + addr.slice(-4) : "";
  }

  /* Holder counts cached on device for thirty minutes, so a return
     visit paints a full board at once while fresh censuses run. */
  var CACHE_KEY = "hoodscan-census-v1";
  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch (e) { return {}; }
  }
  function cachedCensus(address) {
    var c = readCache()[address.toLowerCase()];
    if (!c) return null;
    return { holders: c.h, transfers: c.t, at: c.at, fresh: Date.now() - c.at < 1800000 };
  }
  function storeCensus(address, holders, transfers) {
    try {
      var all = readCache();
      all[address.toLowerCase()] = { h: holders, t: transfers, at: Date.now() };
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) { /* private mode: cache simply stays off */ }
  }

  window.HoodScan = {
    totalSupply: totalSupply,
    balanceOf: balanceOf,
    windowActivity: windowActivity,
    latestActivity: latestActivity,
    scanHolders: scanHolders,
    cachedCensus: cachedCensus,
    storeCensus: storeCensus,
    short: short,
    ZERO: ZERO
  };
})();
