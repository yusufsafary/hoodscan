/* HOODSCAN chat. Wallet to wallet messaging over XMTP V3.
   Loads @xmtp/browser-sdk from esm.sh as an isolated module. Every
   failure lands in a status line; scanning and directory never depend
   on chat being up. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $("chat-status"), dotEl = $("chat-dot");
  var connectBtn = $("connect-btn"), meEl = $("me-addr");
  var convoEl = $("convo-list"), msgsEl = $("msgs");
  var peerInput = $("peer-input"), newBtn = $("new-chat-btn");
  var sendInput = $("send-input"), sendBtn = $("send-btn");
  var peerLabel = $("peer-label");

  var sdk = null, client = null, myAddress = null, active = null, poller = null;

  function setStatus(text, mode) {
    if (statusEl) statusEl.textContent = text;
    if (dotEl) dotEl.className = "dot" + (mode ? " " + mode : "");
  }
  function short(a) { return a ? a.slice(0, 6) + "…" + a.slice(-4) : ""; }
  function hexToBytes(hex) {
    var h = hex.replace(/^0x/, "");
    var out = new Uint8Array(h.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }
  function bytesToHex(bytes) {
    return "0x" + Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  setStatus("Loading XMTP module from esm.sh…");

  import("https://esm.sh/@xmtp/browser-sdk")
    .then(function (mod) {
      sdk = mod;
      setStatus("XMTP module loaded. Connect a wallet to activate an encrypted identity.", "ok");
      if (connectBtn) connectBtn.disabled = false;
    })
    .catch(function (err) {
      setStatus("Chat module unavailable in this browser session (" + (err && err.message ? err.message : "load failed") + "). Directory and scanning still work; try a wallet browser or check connection, then reload.", "bad");
    });

  function ensureClient() {
    if (client) return Promise.resolve(client);
    if (!sdk) return Promise.reject(new Error("XMTP module not loaded yet"));
    if (!window.ethereum) return Promise.reject(new Error("No wallet found. Open this page in a wallet browser or install a wallet extension."));
    return window.ethereum.request({ method: "eth_requestAccounts" }).then(function (accounts) {
      myAddress = accounts[0];
      var provider = window.ethereum;
      var signer = {
        type: "EOA",
        getIdentifier: function () {
          return { identifier: myAddress.toLowerCase(), identifierKind: sdk.IdentifierKind.Ethereum };
        },
        signMessage: function (message) {
          var text = typeof message === "string" ? message : bytesToHex(message);
          return provider.request({ method: "personal_sign", params: [text, myAddress] })
            .then(function (sig) { return hexToBytes(sig); });
        }
      };
      return sdk.Client.create(signer, { env: "production" }).then(function (c) {
        client = c;
        if (meEl) meEl.textContent = "Identity: " + myAddress;
        setStatus("XMTP identity active for " + short(myAddress) + ". Chats sync from XMTP network.", "ok");
        return client;
      });
    });
  }

  function renderConvos() {
    if (!client) return;
    client.conversations.sync().then(function () {
      return client.conversations.list();
    }).then(function (list) {
      convoEl.innerHTML = "";
      if (!list.length) {
        convoEl.innerHTML = '<p class="empty-note">No conversations yet. Start one from a holder profile.</p>';
        return;
      }
      list.forEach(function (conv) {
        var b = document.createElement("button");
        var label = conv.id ? conv.id.slice(0, 14) + "…" : "conversation";
        if (conv.peerAddress) label = short(conv.peerAddress);
        b.textContent = label;
        if (active && conv.id === active.id) b.className = "on";
        b.addEventListener("click", function () { openConvo(conv); });
        convoEl.appendChild(b);
      });
    }).catch(function (e) { setStatus("Sync failed: " + e.message, "bad"); });
  }

  function renderMsgs() {
    if (!active) return;
    active.messages().then(function (msgs) {
      msgsEl.innerHTML = "";
      msgs.forEach(function (m) {
        if (typeof m.content !== "string") return;
        var d = document.createElement("div");
        d.className = "msg " + (m.senderInboxId === client.inboxId ? "me" : "them");
        d.textContent = m.content;
        var t = document.createElement("time");
        try { t.textContent = new Date(Number(m.sentAtNs) / 1e6).toLocaleString(); } catch (e) {}
        d.appendChild(t);
        msgsEl.appendChild(d);
      });
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }).catch(function () {});
  }

  function openConvo(conv) {
    active = conv;
    if (peerLabel) peerLabel.textContent = conv.peerAddress ? ("Chat with " + short(conv.peerAddress)) : "Conversation";
    if (sendBtn) sendBtn.disabled = false;
    if (sendInput) sendInput.disabled = false;
    renderConvos();
    conv.sync().then(renderMsgs).catch(renderMsgs);
    if (poller) clearInterval(poller);
    poller = setInterval(renderMsgs, 7000);
  }

  if (connectBtn) connectBtn.addEventListener("click", function () {
    connectBtn.disabled = true;
    ensureClient().then(function () {
      connectBtn.textContent = "Wallet connected";
      renderConvos();
      var peer = new URLSearchParams(location.search).get("peer");
      if (peer && /^0x[0-9a-fA-F]{40}$/.test(peer)) startDm(peer);
    }).catch(function (e) {
      setStatus(e.message, "bad");
      connectBtn.disabled = false;
    });
  });

  function startDm(peer) {
    ensureClient().then(function (c) {
      return c.conversations.newDm(peer.toLowerCase());
    }).then(function (conv) {
      openConvo(conv);
    }).catch(function (e) { setStatus("Could not open chat: " + e.message, "bad"); });
  }

  if (newBtn) newBtn.addEventListener("click", function () {
    var v = (peerInput.value || "").trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(v)) { setStatus("Paste a full 0x wallet address first.", "bad"); return; }
    startDm(v);
  });

  function send() {
    if (!active || !sendInput.value.trim()) return;
    var text = sendInput.value.trim();
    sendInput.value = "";
    active.send(text).then(renderMsgs).catch(function (e) { setStatus("Send failed: " + e.message, "bad"); });
  }
  if (sendBtn) sendBtn.addEventListener("click", send);
  if (sendInput) sendInput.addEventListener("keydown", function (e) { if (e.key === "Enter") send(); });
})();
