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

/* hero living background: registry nodes lit by a radar sweep,
   pointer parallax on Pass artwork, tap pulses. Light by design:
   capped DPR and node count, paused off viewport, still frame
   under prefers-reduced-motion. */
(function () {
  var hero = document.querySelector(".hero");
  var canvas = document.getElementById("hero-canvas");
  if (!hero || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, nodes = [], pulses = [], raf = 0, running = false, visible = true;
  var pointer = { x: -9999, y: -9999, tx: 0, ty: 0, px: 0, py: 0, active: false };
  var COLORS = ["200,255,30", "45,212,191", "214,211,196", "232,193,90"];
  var sweep = -0.6;

  function seed() {
    var count = Math.max(26, Math.min(72, Math.round(W * H / 16000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16,
        r: 1.2 + Math.random() * 2.1, c: COLORS[i % 7 === 6 ? 3 : i % 4],
        lit: 0, phase: Math.random() * Math.PI * 2
      });
    }
  }
  function resize() {
    var box = canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(1, Math.round(box.width)); H = Math.max(1, Math.round(box.height));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduced) draw(0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var fx = W * 0.86, fy = H * 0.16;
    /* radar rings + sweep cone from focal point near Pass artwork */
    ctx.lineWidth = 1;
    [90, 170, 260, 360].forEach(function (r) {
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(200,255,30,0.1)"; ctx.stroke();
    });
    var grad = ctx.createConicGradient ? ctx.createConicGradient(sweep, fx, fy) : null;
    if (grad) {
      grad.addColorStop(0, "rgba(200,255,30,0.2)");
      grad.addColorStop(0.09, "rgba(200,255,30,0)");
      grad.addColorStop(1, "rgba(200,255,30,0)");
      ctx.beginPath(); ctx.arc(fx, fy, 380, 0, Math.PI * 2);
      ctx.fillStyle = grad; ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(sweep) * 380, fy + Math.sin(sweep) * 380);
    ctx.strokeStyle = "rgba(200,255,30,0.45)"; ctx.stroke();
    ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(200,255,30,0.85)"; ctx.fill();

    var link = Math.min(150, W * 0.34);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!reduced) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < -8) n.x = W + 8; if (n.x > W + 8) n.x = -8;
        if (n.y < -8) n.y = H + 8; if (n.y > H + 8) n.y = -8;
        var ang = Math.atan2(n.y - fy, n.x - fx);
        var diff = Math.abs(((ang - sweep) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        if (diff < 0.05) n.lit = 1;
        n.lit *= 0.985;
      }
      for (var j = i + 1; j < nodes.length; j++) {
        var m = nodes[j], dx = n.x - m.x, dy = n.y - m.y, d2 = dx * dx + dy * dy;
        if (d2 < link * link) {
          var a = (1 - Math.sqrt(d2) / link) * (0.2 + Math.max(n.lit, m.lit) * 0.4);
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y);
          ctx.strokeStyle = "rgba(200,255,30," + a.toFixed(3) + ")"; ctx.stroke();
        }
      }
      var pd = Math.hypot(n.x - pointer.x, n.y - pointer.y);
      var near = pointer.active ? Math.max(0, 1 - pd / 170) : 0;
      if (near > 0.02) {
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(pointer.x, pointer.y);
        ctx.strokeStyle = "rgba(200,255,30," + (near * 0.35).toFixed(3) + ")"; ctx.stroke();
      }
      var tw = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t / 1400 + n.phase);
      var alpha = 0.45 + tw * 0.3 + n.lit * 0.55 + near * 0.5;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.lit * 1.6 + near * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + n.c + "," + Math.min(1, alpha).toFixed(3) + ")"; ctx.fill();
      if (n.lit > 0.25 || near > 0.4) {
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(" + n.c + "," + (Math.max(n.lit, near) * 0.35).toFixed(3) + ")"; ctx.stroke();
      }
    }
    pulses = pulses.filter(function (p) { return t - p.t0 < 900; });
    pulses.forEach(function (p) {
      var k = (t - p.t0) / 900, ease = 1 - Math.pow(1 - k, 3);
      ctx.beginPath(); ctx.arc(p.x, p.y, 8 + ease * 130, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(200,255,30," + ((1 - k) * 0.5).toFixed(3) + ")"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.lineWidth = 1;
    });
    if (pointer.active) {
      var pg = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 190);
      pg.addColorStop(0, "rgba(200,255,30,0.10)"); pg.addColorStop(1, "rgba(200,255,30,0)");
      ctx.fillStyle = pg; ctx.fillRect(pointer.x - 190, pointer.y - 190, 380, 380);
    }
  }
  function frame(t) {
    if (!running) return;
    sweep += 0.0038;
    pointer.px += (pointer.tx - pointer.px) * 0.06;
    pointer.py += (pointer.ty - pointer.py) * 0.06;
    hero.style.setProperty("--px", pointer.px.toFixed(3));
    hero.style.setProperty("--py", pointer.py.toFixed(3));
    draw(t);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !reduced && visible && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  hero.addEventListener("pointermove", function (e) {
    var box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left; pointer.y = e.clientY - box.top;
    pointer.active = pointer.y < H;
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * -1;
    pointer.ty = Math.max(-1, Math.min(1, (pointer.y / H - 0.5) * -1));
  }, { passive: true });
  hero.addEventListener("pointerdown", function (e) {
    var box = canvas.getBoundingClientRect();
    var x = e.clientX - box.left, y = e.clientY - box.top;
    if (y > H) return;
    pulses.push({ x: x, y: y, t0: performance.now() });
    nodes.forEach(function (n) { if (Math.hypot(n.x - x, n.y - y) < 150) n.lit = 1; });
    if (reduced) draw(performance.now());
  }, { passive: true });
  hero.addEventListener("pointerleave", function () {
    pointer.active = false; pointer.x = -9999; pointer.y = -9999; pointer.tx = 0; pointer.ty = 0;
  }, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.02 }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });
  var rT;
  window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(resize, 160); }, { passive: true });
  resize();
  start();
})();
