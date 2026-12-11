(function () {
  var form = document.getElementById("wl-form");
  if (!form) return;
  var status = document.getElementById("wl-status");
  var ENDPOINT = "https://hoodscan-wl.houseartbase.workers.dev/entry";
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var x = form.x_username.value.trim();
    var link = form.comment_link.value.trim();
    var wallet = form.wallet.value.trim();
    if (!x || !link || !wallet) { status.textContent = "Complete every field before submitting."; return; }
    if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) { status.textContent = "Wallet address looks incomplete. Check and resubmit."; return; }
    if (x.charAt(0) !== "@") x = "@" + x;
    var btn = form.querySelector(".wl-submit");
    btn.disabled = true;
    status.textContent = "Submitting entry…";
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        _subject: "HOODSCAN whitelist signup",
        x_username: x,
        comment_link: link,
        wallet: wallet
      })
    }).then(function (r) {
      if (!r.ok) throw new Error("bad status");
      return r.json();
    }).then(function () {
      status.textContent = "Entry recorded. A final whitelist is published ahead of mint; watch this page.";
      form.reset();
    }).catch(function () {
      status.textContent = "Submission failed. Wait a moment and try again.";
    }).finally(function () { btn.disabled = false; });
  });
})();
