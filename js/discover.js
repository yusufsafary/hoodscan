/* HOODSCAN Discover. Reads balanceOf across every registry contract
   through a paced RPC queue, binds holdings to holder rooms, and
   simulates Pass class width from a count of held collections.
   Simulation stays labelled until a Pass contract exists. */
(function () {
  var btn = document.getElementById("disc-btn");
  var dot = document.getElementById("disc-dot");
  var statusEl = document.getElementById("disc-status");
  var panel = document.getElementById("disc-panel");
  var headEl = document.getElementById("disc-head");
  var listEl = document.getElementById("disc-list");
  var passEl = document.getElementById("disc-pass");
  var addrInput = document.getElementById("disc-addr");
  var readBtn = document.getElementById("disc-read-btn");
  if (!btn) return;
  var reg = (window.HOOD_REGISTRY || []).slice().sort(function (a, b) { return a.rank - b.rank; });
  var CLASSES = [
    { cls: "SIGNAL", width: 1 }, { cls: "ECHO", width: 3 },
    { cls: "PHANTOM", width: 10 }, { cls: "ZERO", width: 29 }
  ];
  function setStatus(text, mode) {
    if (statusEl) statusEl.textContent = text;
    if (dot) dot.className = "dot" + (mode ? " " + mode : "");
  }
  function classFor(count) {
    for (var i = 0; i < CLASSES.length; i++) if (count <= CLASSES[i].width) return CLASSES[i];
    return CLASSES[3];
  }
  function readWallet(wallet) {
    var found = [], failed = 0, done = 0;
    setStatus("Reading balances across " + reg.length + " registry contracts for " + HoodScan.short(wallet) + "… 0/" + reg.length);
    var jobs = reg.map(function (c) {
      return HoodScan.balanceOf(c.contract, wallet).then(function (n) {
        if (n > 0) found.push({ c: c, n: n });
      }).catch(function () { failed++; }).then(function () {
        done++;
        setStatus("Reading balances across " + reg.length + " registry contracts for " + HoodScan.short(wallet) + "… " + done + "/" + reg.length);
      });
    });
    return Promise.all(jobs).then(function () {
      found.sort(function (a, b) { return a.c.rank - b.c.rank; });
      return { found: found, failed: failed };
    });
  }
  function render(wallet, res) {
    var found = res.found;
    panel.hidden = false;
    headEl.textContent = found.length
      ? "Holdings found in " + found.length + " tracked " + (found.length === 1 ? "collection" : "collections")
      : "No holdings found across tracked collections";
    listEl.innerHTML = "";
    if (!found.length) {
      var p = document.createElement("p");
      p.className = "empty-note";
      p.textContent = "No tracked collections rest in this wallet yet. Holding any collection in a registry opens a corresponding holder room once Pass gating goes live.";
      listEl.appendChild(p);
    }
    found.forEach(function (f, i) {
      var row = document.createElement("div");
      row.className = "hold-row";
      row.innerHTML = '<span class="hname"></span><span class="hcount"></span><span class="pill room-open"></span><a class="chatbtn">Enter room</a>';
      row.querySelector(".hname").textContent = "#" + f.c.rank + " " + f.c.name;
      row.querySelector(".hcount").textContent = f.n + (f.n === 1 ? " token" : " tokens");
      row.querySelector(".room-open").textContent = "ROOM " + (i + 1) + " OPEN";
      row.querySelector(".chatbtn").href = "chat?room=" + f.c.id;
      listEl.appendChild(row);
    });
    if (found.length) {
      var k = classFor(found.length);
      passEl.textContent = "SIMULATION · Pass contract not deployed yet. Holdings span " + found.length +
        " collections; smallest class covering every room above reads " + k.cls + " (width " + k.width +
        "). SIGNAL opens 1 room, ECHO 3, PHANTOM 10, ZERO every tracked room, each room still asking for a token of its collection.";
    } else {
      passEl.textContent = "SIMULATION · Pass contract not deployed yet. A Pass turns holdings into room access, width set by class: SIGNAL 1, ECHO 3, PHANTOM 10, ZERO every tracked room.";
    }
    setStatus("Discover complete for " + HoodScan.short(wallet) + ". Balances read live from chain" +
      (res.failed ? "; " + res.failed + " contracts did not answer and count as unread, run again for a full reading." : "."), res.failed ? "" : "ok");
  }
  function run(wallet) {
    btn.disabled = true; if (readBtn) readBtn.disabled = true;
    readWallet(wallet.toLowerCase()).then(function (res) {
      render(wallet.toLowerCase(), res);
    }).catch(function (e) {
      setStatus("Discover stopped: " + (e && e.message ? e.message : "reading failed") + ".", "bad");
    }).then(function () {
      btn.disabled = false; if (readBtn) readBtn.disabled = false;
      btn.textContent = "Connect wallet and run Discover again";
    });
  }
  btn.addEventListener("click", function () {
    if (!window.ethereum) {
      setStatus("No wallet found in this browser. Paste any holder address below for a public reading, or open HOODSCAN in a wallet browser.", "bad");
      return;
    }
    btn.disabled = true;
    setStatus("Waiting for a wallet approval…");
    window.ethereum.request({ method: "eth_requestAccounts" }).then(function (accounts) {
      var wallet = accounts && accounts[0];
      if (!wallet) throw new Error("Wallet returned no account.");
      run(wallet);
    }).catch(function (e) {
      setStatus("Discover stopped: " + (e && e.message ? e.message : "wallet request failed") + ". No balances were read.", "bad");
      btn.disabled = false;
    });
  });
  if (readBtn) readBtn.addEventListener("click", function () {
    var v = (addrInput.value || "").trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(v)) { setStatus("Paste a full 0x holder address first.", "bad"); return; }
    run(v);
  });
  var q = new URLSearchParams(location.search).get("wallet");
  if (q && /^0x[0-9a-fA-F]{40}$/.test(q) && addrInput) { addrInput.value = q; run(q); }
})();
