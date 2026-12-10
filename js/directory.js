/* HOODSCAN directory: a full census of holders with honest progress
   for a live collection (Mutant Lab), plus registry cards below. */
(function () {
  var reg = (window.HOOD_REGISTRY || []).slice().sort(function (a, b) { return a.rank - b.rank; });
  var live = reg.filter(function (c) { return c.status === "live" && c.contract; })[0];
  var fmt = function (n) { return n.toLocaleString("en-US"); };
  var bar = document.getElementById("scan-bar");
  var line = document.getElementById("scan-line");
  var body = document.getElementById("dir-body");

  /* registry cards: every remaining tracked collection */
  var pc = document.getElementById("pending-cards");
  if (pc) {
    reg.filter(function (c) { return c.status !== "live"; }).forEach(function (c) {
      var art = document.createElement("article");
      art.className = "card";
      art.innerHTML =
        '<div class="card-top"><div><h3></h3><p class="addr"></p></div>' +
        '<span class="pill soon">RANK ' + c.rank + '</span></div>' +
        '<p class="blurb"></p>' +
        '<div class="card-stats"><div class="stat"><b data-sup>···</b><span>Supply, live</span></div>' +
        '<div class="stat"><b>Registry</b><span>Directory in preparation</span></div></div>' +
        '<a class="card-link" target="_blank" rel="noopener">View on OpenSea →</a>';
      art.querySelector("h3").textContent = c.name;
      art.querySelector(".addr").textContent = c.contract;
      art.querySelector(".blurb").textContent = c.blurb;
      art.querySelector(".card-link").href = c.osUrl;
      pc.appendChild(art);
      var supEl = art.querySelector("[data-sup]");
      HoodScan.totalSupply(c.contract).then(function (n) {
        supEl.textContent = fmt(n);
      }).catch(function () { supEl.textContent = "RPC busy"; });
    });
  }

  if (!live) return;

  HoodScan.totalSupply(live.contract).then(function (n) {
    document.getElementById("d-supply").textContent = fmt(n);
  }).catch(function () {});

  HoodScan.scanHolders(live.contract, function (done, total, logs) {
    var pct = Math.round(done / total * 100);
    if (bar) bar.style.width = pct + "%";
    if (line) line.textContent = "Window " + done + " of " + total + " · " + fmt(logs) + " transfers found · reading…";
    var dt = document.getElementById("d-transfers");
    if (dt) dt.textContent = fmt(logs);
  }).then(function (res) {
    if (bar) bar.style.width = "100%";
    if (line) line.textContent = "Census complete · " + fmt(res.transfers) + " transfers folded into a register of holders.";
    document.getElementById("d-holders").textContent = fmt(res.holders.length);
    document.getElementById("d-transfers").textContent = fmt(res.transfers);
    document.getElementById("d-head").textContent = fmt(res.head);
    document.getElementById("dir-note").textContent =
      "Census complete. " + fmt(res.holders.length) + " wallets hold Mutant Lab at present, ordered by holdings.";
    body.innerHTML = "";
    res.holders.forEach(function (h, i) {
      var tr = document.createElement("tr");
      var ids = h.ids.slice(0, 6).map(function (x) { return "#" + x; }).join(" ");
      if (h.ids.length > 6) ids += " +" + (h.ids.length - 6);
      tr.innerHTML = '<td class="num"></td><td class="addr"></td><td class="num"></td><td class="addr"></td><td></td>';
      tr.children[0].textContent = i + 1;
      tr.children[1].textContent = HoodScan.short(h.address);
      tr.children[1].title = h.address;
      tr.children[2].textContent = h.count;
      tr.children[3].textContent = ids;
      var a = document.createElement("a");
      a.className = "chatbtn";
      a.href = "chat?peer=" + h.address;
      a.textContent = "Chat";
      tr.children[4].appendChild(a);
      body.appendChild(tr);
    });
  }).catch(function (err) {
    if (line) line.textContent = "Census interrupted: " + (err && err.message ? err.message : "RPC error") + ". Reload to run a full pass again.";
    body.innerHTML = '<tr><td colspan="5" class="mono" style="color:var(--faint);font-size:12.5px">No directory shown: an incomplete register would mislead.</td></tr>';
  });
})();
