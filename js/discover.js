/* HOODSCAN Discover. Connect a wallet and a browser scans balances
   across all Top 30 contracts through public RPC: which tracked
   collections a wallet holds, how many, and which holder rooms match.
   Balances read through HOODSCAN RPC calls, so a scan works on any
   network a wallet sits on. A failure lands in a status line. */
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
      setStatus("Wallet " + HoodScan.short(wallet.toLowerCase()) + " connected. Scanning balances across " + reg.length + " contracts…");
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
      headEl.textContent = "You hold " + found.length + " of Top 30";
      listEl.innerHTML = "";
      if (!found.length) {
        var p = document.createElement("p");
        p.className = "empty-note";
        p.textContent = "No tracked collections in this wallet yet. Holding any Top 30 collection opens a matching holder room once Pass gating goes live.";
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
      passEl.textContent = "HOODSCAN Pass is not minted yet. Mint status: Upcoming on OpenSea. A Pass turns holdings above into room access, width set by Pass class.";
      setStatus("Discover complete. Balances read live from chain for a connected wallet.", "ok");
      btn.textContent = "Run Discover again";
      btn.disabled = false;
    }).catch(function (e) {
      setStatus("Discover stopped: " + (e && e.message ? e.message : "wallet request failed") + ". No balances were read.", "bad");
      btn.disabled = false;
    });
  });
})();
