/* HOODSCAN home: registry cards, live board, activity feed. */
(function () {
  var reg = window.HOOD_REGISTRY || [];
  var cardsEl = document.getElementById("cards");
  var feedEl = document.getElementById("feed");
  var fmt = function (n) { return n.toLocaleString("en-US"); };

  reg.forEach(function (c) {
    var art = document.createElement("article");
    art.className = "card";
    var live = c.status === "live";
    art.innerHTML =
      '<div class="card-top"><div><h3></h3><p class="addr"></p></div>' +
      '<span class="pill ' + (live ? "live" : "soon") + '">' + (live ? "LIVE" : "CONTRACT PENDING") + "</span></div>" +
      '<p class="blurb"></p>' +
      '<div class="card-stats">' +
      '<div class="stat"><b data-sup>···</b><span>' + (live ? "Supply, live" : "Planned supply") + "</span></div>" +
      '<div class="stat"><b data-hold>···</b><span>Holders</span></div></div>' +
      '<a class="card-link"></a>';
    art.querySelector("h3").textContent = c.name;
    art.querySelector(".addr").textContent = c.contract || "Contract not deployed yet";
    art.querySelector(".blurb").textContent = c.blurb;
    var link = art.querySelector(".card-link");
    if (live) { link.href = "collection"; link.textContent = "Open owner directory →"; }
    else {
      link.href = c.osUrl; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "Visit project →";
      art.querySelector("[data-sup]").textContent = fmt(c.maxSupply);
      art.querySelector("[data-hold]").textContent = "Soon";
    }
    cardsEl.appendChild(art);
    c._supEl = art.querySelector("[data-sup]");
    c._holdEl = art.querySelector("[data-hold]");
  });

  var live = reg.filter(function (c) { return c.status === "live" && c.contract; })[0];
  if (!live) return;

  HoodScan.totalSupply(live.contract).then(function (n) {
    live._supEl.textContent = fmt(n);
    var b = document.getElementById("b-supply");
    if (b) b.textContent = fmt(n);
  }).catch(function () {
    live._supEl.textContent = "RPC busy";
  });

  HoodScan.latestActivity(live.contract, 12).then(function (rows) {
    feedEl.innerHTML = "";
    if (!rows.length) { feedEl.innerHTML = '<p class="empty-note">No transfers found in a latest window.</p>'; return; }
    rows.forEach(function (r) {
      var d = document.createElement("div");
      d.className = "frow";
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
    feedEl.innerHTML = '<p class="empty-note">Chain read failed. Reload to retry a scan.</p>';
  });

  HoodScan.scanHolders(live.contract, null).then(function (res) {
    live._holdEl.textContent = fmt(res.holders.length);
    var bh = document.getElementById("b-holders");
    var bt = document.getElementById("b-transfers");
    if (bh) bh.textContent = fmt(res.holders.length);
    if (bt) bt.textContent = fmt(res.transfers);
  }).catch(function () {
    live._holdEl.textContent = "Retry later";
  });
})();
