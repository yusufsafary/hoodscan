/* HOODSCAN directory: a full census of holders with honest progress
   for a live collection (StonkBrokers), plus registry cards below. */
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
        '<div class="card-stats"><div class="stat"><b data-sup>···</b><span>Supply, daily census</span></div>' +
        '<div class="stat"><b>Registry</b><span>Directory in preparation</span></div></div>' +
        '<a class="card-link" target="_blank" rel="noopener">View on OpenSea →</a>';
      art.querySelector("h3").textContent = c.name;
      art.querySelector(".addr").textContent = c.contract;
      art.querySelector(".blurb").textContent = c.blurb;
      art.querySelector(".card-link").href = c.osUrl;
      pc.appendChild(art);
      var supEl = art.querySelector("[data-sup]");
      var snap = window.HOODSCAN_SNAPSHOT && window.HOODSCAN_SNAPSHOT.data[c.contract.toLowerCase()];
      if (snap && snap.supply !== null && snap.supply !== undefined) {
        supEl.textContent = fmt(snap.supply);
      } else {
        HoodScan.totalSupply(c.contract).then(function (n) {
          supEl.textContent = fmt(n);
        }).catch(function () { supEl.textContent = "—"; });
      }
    });
  }

  if (!live) return;

  var DIR = window.HOODSCAN_DIRECTORY || null;
  if (DIR && DIR.holders) {
    if (bar) bar.style.width = "100%";
    if (line) line.textContent = "Daily census of " + DIR.date + " · " + fmt(DIR.transfers) + " transfers folded into a register of holders.";
    document.getElementById("d-supply").textContent = fmt(DIR.supply);
    document.getElementById("d-holders").textContent = fmt(DIR.holders.length);
    document.getElementById("d-transfers").textContent = fmt(DIR.transfers);
    document.getElementById("d-head").textContent = fmt(DIR.head);
    document.getElementById("dir-note").textContent =
      "Daily census of " + DIR.date + ". " + fmt(DIR.holders.length) + " wallets hold StonkBrokers, ordered by holdings. A fresh census is entered once a day.";
    body.innerHTML = "";
    var shown=0; function renderMore(){ DIR.holders.slice(shown,shown+60).forEach(function (h, j) { var i=shown+j;
      var tr = document.createElement("tr");
      var ids = h.ids.slice(0, 6).map(function (x) { return "#" + x; }).join(" ");
      if (h.ids.length > 6) ids += " +" + (h.ids.length - 6);
      tr.innerHTML = '<td class="num"></td><td class="addr"></td><td class="num"></td><td class="addr"></td><td></td>';
      tr.children[0].textContent = i + 1;
      tr.children[1].textContent = HoodScan.short(h.wallet);
      tr.children[1].title = h.wallet;
      tr.children[2].textContent = h.ids.length;
      tr.children[3].textContent = ids;
      var a = document.createElement("a");
      a.className = "chatbtn";
      a.href = "chat?peer=" + h.wallet;
      a.textContent = "Chat";
      tr.children[4].appendChild(a);
      body.appendChild(tr);
    }); shown=Math.min(shown+60,DIR.holders.length);
    var old=document.getElementById("dir-more"); if(old)old.remove();
    if(shown<DIR.holders.length){var b=document.createElement("button");b.id="dir-more";b.className="btn dir-more";b.textContent="Show more holders ("+shown+" of "+DIR.holders.length+")";b.onclick=renderMore;body.parentNode.parentNode.appendChild(b);}
    }
    renderMore();
    return;
  }

})();
