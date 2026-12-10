/* HOODSCAN Discover. Connect a wallet and a browser reads balances
   across every registry contract through public RPC: which tracked
   collections a wallet holds, in what number, and which holder rooms
   correspond. Balances read through HOODSCAN RPC calls, so a reading
   works on any network a wallet occupies. A failure lands in a
   status line. */
(function () {
  var btn = document.getElementById("disc-btn");
  var dot = document.getElementById("disc-dot");
  var statusEl = document.getElementById("disc-status");
  var panel = document.getElementById("disc-panel");
  var headEl = document.getElementById("disc-head");
  var listEl = document.getElementById("disc-list");
  var passEl = document.getElementById("disc-pass");
  if (!btn) return;
  var reg = (window.HOOD_REGISTRY || []).slice().sort(function (a, b) { return a.rank - b.rank; });

  function setStatus(text, mode) {
    if (statusEl) statusEl.textContent = text;
    if (dot) dot.className = "dot" + (mode ? " " + mode : "");
  }

  btn.addEventListener("click", function () {
    if (!window.ethereum) {
      setStatus("No wallet found in this browser. Open HOODSCAN in a wallet browser or install a wallet extension, then run Discover again.", "bad");
      return;
    }
    btn.disabled = true;
    setStatus("Waiting for a wallet approval…");
    window.ethereum.request({ method: "eth_requestAccounts" }).then(function (accounts) {
      var wallet = accounts && accounts[0];
      if (!wallet) throw new Error("Wallet returned no account.");
      setStatus("Wallet " + HoodScan.short(wallet.toLowerCase()) + " connected. Reading balances across " + reg.length + " registry contracts…");
      var found = [];
      var chain = Promise.resolve();
      reg.forEach(function (c) {
        chain = chain.then(function () {
          return HoodScan.balanceOf(c.contract, wallet).then(function (n) {
            if (n > 0) found.push({ c: c, n: n });
          }).catch(function () {});
        });
      });
      return chain.then(function () { return found; });
    }).then(function (found) {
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
      found.forEach(function (f) {
        var row = document.createElement("div");
        row.className = "hold-row";
        row.innerHTML = '<span class="hname"></span><span class="hcount"></span><a class="chatbtn">Open chat</a>';
        row.querySelector(".hname").textContent = "#" + f.c.rank + " " + f.c.name;
        row.querySelector(".hcount").textContent = f.n + (f.n === 1 ? " token" : " tokens");
        row.querySelector(".chatbtn").href = "chat";
        listEl.appendChild(row);
      });
      passEl.textContent = "HOODSCAN Pass is not minted yet. Mint status: Upcoming on OpenSea. A Pass turns holdings above into room access, width set by class.";
      setStatus("Discover complete. Balances read live from chain for a connected wallet.", "ok");
      btn.textContent = "Run Discover again";
      btn.disabled = false;
    }).catch(function (e) {
      setStatus("Discover stopped: " + (e && e.message ? e.message : "wallet request failed") + ". No balances were read.", "bad");
      btn.disabled = false;
    });
  });
})();
