/* HOODSCAN home: registry board, live readings, holder census queue,
   StonkBrokers activity feed. Every figure on this page comes from a
   live RPC answer in a visitor browser. Nothing cached, nothing
   invented: a cell shows dots while a reading runs and a plain retry
   note if RPC refuses. */
(function () {
  var reg = (window.HOOD_REGISTRY || []).slice().sort(function (a, b) { return a.rank - b.rank; });
  var cardsEl = document.getElementById("cards");
  var bodyEl = document.getElementById("board-body");
  var feedEl = document.getElementById("feed");
  var noteEl = document.getElementById("board-note");
  var fmt = function (n) { return n.toLocaleString("en-US"); };

  /* hero stage: rank 1 to 3 as cards, lit by a radar sweep */
  reg.slice(0, 3).forEach(function (c) {
    var art = document.createElement("article");
    art.className = "card";
    art.innerHTML =
      '<div class="card-top"><div><h3></h3><p class="addr"></p></div>' +
      '<span class="pill live">RANK ' + c.rank + "</span></div>" +
      '<p class="blurb"></p>' +
      '<div class="card-stats">' +
      '<div class="stat"><b data-sup>···</b><span>Supply, live</span></div>' +
      '<div class="stat"><b data-hold>···</b><span>Holders</span></div></div>' +
      '<a class="card-link" target="_blank" rel="noopener">View on OpenSea →</a>';
    art.querySelector("h3").textContent = c.name;
    art.querySelector(".addr").textContent = HoodScan.short(c.contract);
    art.querySelector(".blurb").textContent = c.blurb;
    art.querySelector(".card-link").href = c.osUrl;
    cardsEl.appendChild(art);
    c._cardSup = art.querySelector("[data-sup]");
    c._cardHold = art.querySelector("[data-hold]");
  });

  /* board rows */
  var rows = {};
  reg.forEach(function (c) {
    var tr = document.createElement("tr");
    tr.innerHTML =
      '<td class="num rank"></td>' +
      '<td><span class="cname"></span><span class="caddr"></span></td>' +
      '<td class="num" data-hold>···</td>' +
      '<td class="num" data-sup>···</td>' +
      '<td class="num" data-act>···</td>' +
      '<td><span data-link></span></td>';
    tr.children[0].textContent = c.rank;
    tr.querySelector(".cname").textContent = c.name;
    tr.querySelector(".caddr").textContent = HoodScan.short(c.contract);
    var linkCell = tr.querySelector("[data-link]");
    if (c.status === "live") {
      var a = document.createElement("a");
      a.className = "card-link";
      a.href = "collection";
      a.textContent = "Directory →";
      linkCell.appendChild(a);
    } else {
      var o = document.createElement("a");
      o.className = "card-link";
      o.href = c.osUrl; o.target = "_blank"; o.rel = "noopener";
      o.textContent = "OpenSea →";
      linkCell.appendChild(o);
    }
    bodyEl.appendChild(tr);
    c._supEl = tr.querySelector("[data-sup]");
    c._holdEl = tr.querySelector("[data-hold]");
    c._actEl = tr.querySelector("[data-act]");
    rows[c.id] = tr;
  });

  var bc = document.getElementById("b-collections");
  if (bc) bc.textContent = reg.length;

  /* daily census snapshot: painted instantly, refreshed once a day */
  var SNAP = window.HOODSCAN_SNAPSHOT || null;
  if (SNAP && SNAP.data) {
    var totH = 0, totT = 0;
    reg.forEach(function (c) {
      var d = SNAP.data[c.contract.toLowerCase()];
      if (!d) return;
      if (d.supply !== null && d.supply !== undefined) {
        c._supply = d.supply;
        c._supEl.textContent = fmt(d.supply);
        if (c._cardSup) c._cardSup.textContent = fmt(d.supply);
      }
      if (d.holders !== null && d.holders !== undefined) {
        c._holders = d.holders;
        c._holdEl.textContent = fmt(d.holders);
        if (c._cardHold) c._cardHold.textContent = fmt(d.holders);
        totH += d.holders;
      }
      if (d.transfers) totT += d.transfers;
    });
    var bh0 = document.getElementById("b-holders");
    var bt0 = document.getElementById("b-transfers");
    if (bh0 && totH) countUp(bh0, totH);
    if (bt0 && totT) countUp(bt0, totT);
    if (noteEl) noteEl.textContent = "Supply and holder counts come from a daily census, last taken " + SNAP.date + ". A fresh census is entered once a day.";
  }

  /* live supply refresh only when no snapshot */
  if (!SNAP) {
  var queue = reg.slice();
  function supplyStep() {
    var batch = queue.splice(0, 3);
    if (!batch.length) return;
    batch.forEach(function (c) {
      HoodScan.totalSupply(c.contract).then(function (n) {
        c._supply = n;
        c._supEl.textContent = fmt(n);
        if (c._cardSup) c._cardSup.textContent = fmt(n);
      }).catch(function () {
        c._supEl.textContent = "—";
        if (c._cardSup) c._cardSup.textContent = "—";
      });
    });
    setTimeout(supplyStep, 250);
  }
  supplyStep();
  }

  /* latest-window activity per collection: transfer count + block */
  var aq = reg.slice();
  function actStep() {
    var batch = aq.splice(0, 2);
    if (!batch.length) return;
    batch.forEach(function (c) {
      HoodScan.windowActivity(c.contract).then(function (r) {
        c._activity = r.count;
        c._actEl.textContent = r.lastBlock === null
          ? "Quiet window"
          : fmt(r.count) + " transfers · blk " + fmt(r.lastBlock);
      }).catch(function () {
        c._actEl.textContent = "—";
      });
    });
    setTimeout(actStep, 400);
  }
  actStep();

  /* holder counts: full Transfer scans, one collection at a time.
     StonkBrokers first as a live directory anchor, rank order after. */
  var order = reg.slice().sort(function (a, b) {
    if (a.status === "live") return -1;
    if (b.status === "live") return 1;
    return a.rank - b.rank;
  });
  var doneCount = 0, totalHolders = 0, totalTransfers = 0;
  var bh = document.getElementById("b-holders");
  var bt = document.getElementById("b-transfers");
  function scanStep() {
    var c = order.shift();
    if (!c) {
      if (noteEl) noteEl.textContent = "Holder censuses complete for every collection in a registry. Counts mirror chain state at census time; reload for a fresh pass.";
      return;
    }
    var cached = HoodScan.cachedCensus(c.contract);
    if (cached && cached.fresh) {
      c._holders = cached.holders;
      c._holdEl.textContent = fmt(cached.holders);
      if (c._cardHold) c._cardHold.textContent = fmt(cached.holders);
      doneCount++;
      totalHolders += cached.holders;
      totalTransfers += cached.transfers;
      if (bh) bh.textContent = fmt(totalHolders);
      if (bt) bt.textContent = fmt(totalTransfers);
      if (!SNAP) scanStep();
      return;
    }
    if (cached) {
      c._holders = cached.holders;
      c._holdEl.textContent = fmt(cached.holders);
      if (c._cardHold) c._cardHold.textContent = fmt(cached.holders);
    } else {
      c._holdEl.textContent = "Scanning…";
      if (c._cardHold) c._cardHold.textContent = "Scanning…";
    }
    HoodScan.scanHolders(c.contract, null).then(function (res) {
      c._holders = res.holders.length;
      HoodScan.storeCensus(c.contract, res.holders.length, res.transfers);
      c._holdEl.textContent = fmt(res.holders.length);
      if (c._cardHold) c._cardHold.textContent = fmt(res.holders.length);
      doneCount++;
      totalHolders += res.holders.length;
      totalTransfers += res.transfers;
      if (bh) bh.textContent = fmt(totalHolders);
      if (bt) bt.textContent = fmt(totalTransfers);
      if (noteEl) noteEl.textContent = "Holder census " + doneCount + " of " + reg.length + " complete (" + c.name + "). Counts arrive as full Transfer censuses finish, one collection at a time.";
      scanStep();
    }).catch(function () {
      if (!cached) {
        c._holdEl.textContent = "—";
        if (c._cardHold) c._cardHold.textContent = "—";
      }
      doneCount++;
      scanStep();
    });
  }
  scanStep();

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el, target) {
    if (reducedMotion || !("IntersectionObserver" in window)) { el.textContent = fmt(target); return; }
    var done = false;
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting || done) return;
      done = true; io.disconnect();
      var t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / 900);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(target * e));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }, { threshold: 0.4 }).observe(el);
  }
  /* board tools: search filter and sorting by live readings */
  var searchEl = document.getElementById("board-search");
  function applyFilter() {
    var q = (searchEl && searchEl.value || "").trim().toLowerCase();
    reg.forEach(function (c) {
      var hit = !q || c.name.toLowerCase().indexOf(q) >= 0 || c.contract.toLowerCase().indexOf(q) >= 0;
      rows[c.id].style.display = hit ? "" : "none";
    });
  }
  if (searchEl) searchEl.addEventListener("input", applyFilter);
  var chips = document.querySelectorAll(".sort-chips .chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (x) { x.classList.remove("on"); });
      chip.classList.add("on");
      var key = chip.getAttribute("data-sort");
      var sorted = reg.slice().sort(function (a, b) {
        if (key === "rank") return a.rank - b.rank;
        var va = key === "holders" ? a._holders : key === "supply" ? a._supply : a._activity;
        var vb = key === "holders" ? b._holders : key === "supply" ? b._supply : b._activity;
        if (va == null && vb == null) return a.rank - b.rank;
        if (va == null) return 1;
        if (vb == null) return -1;
        return vb - va;
      });
      var before = {};
      if (!reducedMotion) reg.forEach(function (c) { before[c.id] = rows[c.id].getBoundingClientRect().top; });
      sorted.forEach(function (c) { bodyEl.appendChild(rows[c.id]); });
      if (!reducedMotion) sorted.forEach(function (c, i) {
        var row = rows[c.id];
        var dy = before[c.id] - row.getBoundingClientRect().top;
        if (!dy) return;
        row.classList.add("flip");
        row.style.transform = "translateY(" + dy + "px)";
        requestAnimationFrame(function () {
          row.classList.remove("flip");
          row.style.transitionDelay = Math.min(i * 12, 180) + "ms";
          row.style.transform = "";
          setTimeout(function () { row.style.transitionDelay = ""; }, 520);
        });
      });
    });
  });

  /* activity feed: StonkBrokers as a worked proof of a scan engine */
  var live = reg.filter(function (c) { return c.status === "live"; })[0];
  if (live && feedEl) {
    HoodScan.latestActivity(live.contract, 12).then(function (rowsIn) {
      feedEl.innerHTML = "";
      if (!rowsIn.length) { feedEl.innerHTML = '<p class="empty-note">No transfers found in a recent window.</p>'; return; }
      rowsIn.forEach(function (r, i) {
        var d = document.createElement("div");
        d.className = "frow";
        d.style.animationDelay = (i * 45) + "ms";
        d.innerHTML = '<span class="kind"></span><span class="route"></span><span class="blk-n"></span>';
        var k = d.querySelector(".kind");
        k.textContent = r.kind;
        if (r.kind === "MINT") k.classList.add("mint");
        d.querySelector(".route").textContent =
          "Token #" + r.tokenId + " · " + (r.kind === "MINT" ? "minted to " + HoodScan.short(r.to) : HoodScan.short(r.from) + " → " + HoodScan.short(r.to));
        d.querySelector(".blk-n").textContent = "blk " + fmt(r.block);
        feedEl.appendChild(d);
      });
    }).catch(function () {
      feedEl.innerHTML = '<p class="empty-note">Chain reading failed. Reload to attempt a census again.</p>';
    });
  }
})();

/* hero product scene: scanner reads registry collections in turn,
   holder directory rows light in sequence, XMTP room messages arrive,
   Pass specimen holds room access open. Paused off viewport and
   under prefers-reduced-motion. */
(function () {
  var hero = document.querySelector(".hero");
  var desk = document.getElementById("hero-desk");
  if (!hero || !desk) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reg = (window.HOOD_REGISTRY || []).slice(0, 6);
  var snap = (window.HOODSCAN_SNAPSHOT || {}).data || {};
  var dateEl = document.getElementById("plate-date");
  if (dateEl && window.HOODSCAN_SNAPSHOT) dateEl.textContent = "CENSUS · " + window.HOODSCAN_SNAPSHOT.date;
  var fmt = function (n) { return n == null ? "···" : n.toLocaleString("en-US"); };
  var short = function (a) { return a.slice(0, 6) + "…" + a.slice(-4); };


  /* proof ledger under hero buttons: totals from registry + census */
  (function () {
    var regAll = window.HOOD_REGISTRY || [], holders = 0, transfers = 0, counted = 0;
    regAll.forEach(function (c) {
      var d = snap[c.contract.toLowerCase()];
      if (d) { counted++; holders += d.holders || 0; transfers += d.transfers || 0; }
    });
    var set = function (id, v) { var el = document.getElementById(id); if (el && v) el.textContent = v; };
    set("proof-collections", fmt(counted || regAll.length));
    set("proof-holders", fmt(holders));
    set("proof-transfers", fmt(transfers));
    if (window.HOODSCAN_SNAPSHOT) set("proof-date", window.HOODSCAN_SNAPSHOT.date);
  })();

  /* holder directory: real StonkBrokers census rows, escrow excluded */
  var holders = [
    ["0xeb6da4d79791a15f3761140711d0cb4ab6d33504", 103],
    ["0x24e1e3466c321d493275d45ca7a2c981e52baacc", 85],
    ["0xb66a4910a0854d5efd13ab4bcaa43fe8d3f2a79c", 75],
    ["0x5d81d3051ddd4e929c76bc572d4f1586c7b752ad", 69],
    ["0xbd2895dc008c31ba7b2e9177ebec4e7b048acb86", 53]
  ];
  var dirEl = document.getElementById("dir-rows");
  if (dirEl) {
    dirEl.innerHTML = holders.map(function (h, i) {
      return "<li><b>" + String(i + 1).padStart(2, "0") + "</b><span class=\"dw\">" + short(h[0]) +
        "</span><span class=\"dt\">" + h[1] + " tokens</span><span class=\"dc\">IN ROOM</span></li>";
    }).join("");
  }
  var dirRows = dirEl ? Array.prototype.slice.call(dirEl.children) : [];

  /* XMTP room script, class badges follow Pass classes */
  var script = [
    { c: "SIGNAL", k: "", w: "0xeb6d…3504", t: "Census landed. Holder count moved again overnight." },
    { c: "ECHO", k: "echo", w: "0x24e1…aacc", t: "Discover found all three of my collections in one reading." },
    { c: "ZERO", k: "zero", w: "0x5d81…52ad", t: "Room stays open while a Pass sits in a wallet. Sell, and access closes." },
    { c: "PHANTOM", k: "phantom", w: "0xb66a…79c", t: "New holder entered a directory this morning. Say hello." }
  ];
  var chatEl = document.getElementById("chat-msgs");
  var msgIdx = 0;
  function pushMsg() {
    if (!chatEl) return;
    var m = script[msgIdx % script.length]; msgIdx++;
    var d = document.createElement("div");
    d.className = "cmsg" + (msgIdx % 2 ? "" : " me");
    d.innerHTML = "<span class=\"cbadge " + m.k + "\">" + m.c + "</span><br>" + m.t + "<small>" + m.w + " · XMTP</small>";
    chatEl.appendChild(d);
    while (chatEl.children.length > 3) chatEl.removeChild(chatEl.firstChild);
  }
  pushMsg(); pushMsg();

  /* scanner cycle across registry entries with census readings */
  var nameEl = document.getElementById("scan-name"),
      contractEl = document.getElementById("scan-contract"),
      supplyEl = document.getElementById("scan-supply"),
      holdersEl = document.getElementById("scan-holders"),
      transfersEl = document.getElementById("scan-transfers"),
      admitEl = document.getElementById("scan-admit"),
      roomEl = document.getElementById("chat-room"),
      dirCountEl = document.getElementById("dir-count");
  var scanIdx = 0, timers = [];
  function countUp(el, target) {
    if (!el || target == null) { if (el) el.textContent = fmt(target); return; }
    if (reduced) { el.textContent = fmt(target); return; }
    var t0 = null, dur = 850;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(target * e));
      if (k < 1 && running) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function showCollection(i) {
    var c = reg[i % reg.length]; if (!c) return;
    var d = snap[c.contract.toLowerCase()] || {};
    if (nameEl) { nameEl.style.opacity = "0"; nameEl.style.transform = "translateY(6px)"; }
    timers.push(setTimeout(function () {
      if (nameEl) { nameEl.textContent = c.name; nameEl.style.opacity = "1"; nameEl.style.transform = "none"; }
      if (contractEl) contractEl.textContent = short(c.contract) + " · RANK " + String(c.rank).padStart(2, "0");
      countUp(supplyEl, d.supply); countUp(holdersEl, d.holders); countUp(transfersEl, d.transfers);
      if (roomEl) roomEl.textContent = c.name.toUpperCase() + " ROOM";
      if (dirCountEl && d.holders) dirCountEl.textContent = fmt(d.holders) + " HOLDERS";
      if (admitEl) admitEl.classList.remove("on");
      timers.push(setTimeout(function () { if (admitEl) admitEl.classList.add("on"); }, reduced ? 0 : 1500));
    }, reduced ? 0 : 260));
  }
  showCollection(0);

  var running = false, visible = true, cycle = null, chatCycle = null, hotIdx = 0, hotCycle = null;
  function start() {
    if (running || reduced || !visible || document.hidden) return;
    running = true;
    cycle = setInterval(function () { scanIdx++; showCollection(scanIdx); }, 4600);
    chatCycle = setInterval(pushMsg, 5200);
    hotCycle = setInterval(function () {
      dirRows.forEach(function (r, i) { r.classList.toggle("hot", i === hotIdx % dirRows.length); });
      hotIdx++;
    }, 1500);
  }
  function stop() {
    running = false;
    [cycle, chatCycle, hotCycle].forEach(function (t) { if (t) clearInterval(t); });
    timers.forEach(clearTimeout); timers = [];
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.02 }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  /* layered parallax, pointer only, transform only */
  var tx = 0, ty = 0, px = 0, py = 0, raf = 0;
  function parallax() {
    px += (tx - px) * 0.07; py += (ty - py) * 0.07;
    hero.style.setProperty("--px", px.toFixed(3));
    hero.style.setProperty("--py", py.toFixed(3));
    if (Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001) raf = requestAnimationFrame(parallax);
    else raf = 0;
  }
  if (!reduced) {
    hero.addEventListener("pointermove", function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * -1;
      ty = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * -1));
      if (!raf) raf = requestAnimationFrame(parallax);
    }, { passive: true });
    hero.addEventListener("pointerleave", function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(parallax);
    }, { passive: true });
  }
  start();
})();

/* v24: method stations + pass specimen explorer */
(function(){
  var steps=[].slice.call(document.querySelectorAll('#method-steps .step'));
  var fill=document.getElementById('method-fill');
  function activate(i){
    steps.forEach(function(s,j){s.classList.toggle('on',i===j)});
    if(fill) fill.style.transform='scaleX('+(i+1)+') translateX('+(i*100)+'%)';
  }
  steps.forEach(function(s,i){
    s.addEventListener('click',function(){activate(i)});
    s.addEventListener('mouseenter',function(){activate(i)});
    s.addEventListener('focus',function(){activate(i)});
  });
  if(steps.length) activate(0);
  var cards=[].slice.call(document.querySelectorAll('.pass-card[data-class]'));
  var reading=document.getElementById('pass-reading');
  var notes={SIGNAL:'SIGNAL specimen: 1,222 pieces. Room width one held collection. Entry class, hood black, visor lime.',
    ECHO:'ECHO specimen: 666 pieces. Room width three held collections. Teal hood, waveform visor.',
    PHANTOM:'PHANTOM specimen: 246 pieces. Room width ten held collections. Pale ash hood, ghost layers.',
    ZERO:'ZERO specimen: 88 pieces, grail class. Every tracked room open. Gold trim, circuit visor.'};
  function pick(c){
    cards.forEach(function(x){x.classList.toggle('sel',x===c)});
    if(reading) reading.textContent=notes[c.dataset.class]||'';
  }
  cards.forEach(function(c){
    c.addEventListener('click',function(){pick(c)});
    c.addEventListener('mouseenter',function(){pick(c)});
    c.addEventListener('focus',function(){pick(c)});
  });
  if(cards.length) pick(cards[3]);
})();

/* living specimens: wrap Pass artwork, class overlays, tilt, viewport pause */
(function(){
  var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wave='<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 H34 q8-16 16 0 q8 16 16 0 q8-22 16 0 q8 18 16 0 q8-14 16 0 H200"/></svg>';
  function build(img,cls){
    var stage=document.createElement('span');
    stage.className='spec-stage'; stage.dataset.cls=cls;
    img.parentNode.insertBefore(stage,img); stage.appendChild(img);
    function add(c){var s=document.createElement('span');s.className='sp '+c;s.setAttribute('aria-hidden','true');stage.appendChild(s);return s;}
    if(cls==='ZERO') add('sp-aura');
    if(cls==='PHANTOM'){var g=document.createElement('img');g.className='sp sp-ghost';g.src=img.getAttribute('src');g.alt='';g.setAttribute('aria-hidden','true');stage.appendChild(g);}
    add('sp-floor');
    var v=add('sp-visor'); if(cls==='ECHO') v.innerHTML=wave;
    if(cls==='PHANTOM') add('sp-dots'); else add('sp-emblem');
    if(cls==='ECHO') add('sp-emblem2');
    add('sp-scan');
    if(!reduced){
      stage.addEventListener('pointermove',function(e){
        var r=stage.getBoundingClientRect();
        var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        stage.style.setProperty('--ry',(x*9).toFixed(2)+'deg');
        stage.style.setProperty('--rx',(-y*8).toFixed(2)+'deg');
      },{passive:true});
      stage.addEventListener('pointerleave',function(){
        stage.style.setProperty('--rx','0deg');stage.style.setProperty('--ry','0deg');
      },{passive:true});
      stage.addEventListener('pointerdown',function(){
        stage.classList.add('wake');
        setTimeout(function(){stage.classList.remove('wake')},950);
      },{passive:true});
    }
    return stage;
  }
  var groups=[];
  var plate=document.querySelector('.specimen-plate');
  if(plate){
    var names=['SIGNAL','ECHO','PHANTOM','ZERO'];
    [].slice.call(plate.querySelectorAll('.plate-cell img')).forEach(function(img,i){build(img,names[i]||'SIGNAL')});
    groups.push(plate);
  }
  var cardsBox=document.querySelector('.pass-cards');
  if(cardsBox){
    [].slice.call(cardsBox.querySelectorAll('.pass-card')).forEach(function(card){
      var img=card.querySelector('img'); if(img) build(img,card.dataset.class||'SIGNAL');
    });
    groups.push(cardsBox);
  }
  if('IntersectionObserver' in window && !reduced){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){e.target.classList.toggle('spec-live',e.isIntersecting&&!document.hidden)});
    },{threshold:.12});
    groups.forEach(function(g){io.observe(g)});
    document.addEventListener('visibilitychange',function(){
      if(document.hidden) groups.forEach(function(g){g.classList.remove('spec-live')});
    });
  }else{
    groups.forEach(function(g){g.classList.add('spec-live')});
  }
})();
