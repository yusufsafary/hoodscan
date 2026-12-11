/* HOODSCAN chat. Wallet to wallet messaging over XMTP, browser SDK
   pinned at 6.1.0 (later majors change signer shape). Collection
   rooms bind to live balanceOf holdings; Pass class width runs as
   a labelled simulation until a Pass contract exists. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $("chat-status"), dotEl = $("chat-dot");
  var connectBtn = $("connect-btn"), meEl = $("me-addr");
  var convoEl = $("convo-list"), msgsEl = $("msgs");
  var peerInput = $("peer-input"), newBtn = $("new-chat-btn");
  var sendInput = $("send-input"), sendBtn = $("send-btn");
  var peerLabel = $("peer-label");
  var roomGrid = $("room-grid"), roomNote = $("room-note"), roomPanel = $("room-panel");
  var reg = (window.HOOD_REGISTRY || []).slice().sort(function (a, b) { return a.rank - b.rank; });
  var CLASSES = [
    { cls: "SIGNAL", width: 1 }, { cls: "ECHO", width: 3 },
    { cls: "PHANTOM", width: 10 }, { cls: "ZERO", width: 29 }
  ];
  var sdk = null, client = null, myAddress = null, active = null, poller = null;
  var holdings = null, simClass = null;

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
  function classFor(count) {
    for (var i = 0; i < CLASSES.length; i++) if (count <= CLASSES[i].width) return CLASSES[i];
    return CLASSES[3];
  }
  function snap(c) {
    var s = window.HOODSCAN_SNAPSHOT;
    return s && s.data ? s.data[c.contract.toLowerCase()] : null;
  }

  /* ---------- rooms ---------- */
  function heldList() {
    if (!holdings) return [];
    return reg.filter(function (c) { return holdings[c.id] > 0; });
  }
  function roomState(c) {
    if (!holdings) return { label: "CONNECT TO READ", open: false };
    if (!(holdings[c.id] > 0)) return { label: "NO TOKEN HELD", open: false };
    var held = heldList();
    var idx = held.indexOf(c);
    var k = simClass || classFor(held.length);
    if (idx < k.width) return { label: "OPEN · " + k.cls + " SIM", open: true };
    return { label: "BEYOND " + k.cls + " WIDTH", open: false };
  }
  function renderRooms() {
    if (!roomGrid) return;
    roomGrid.innerHTML = "";
    reg.forEach(function (c) {
      var st = roomState(c);
      var s = snap(c);
      var d = document.createElement("button");
      d.type = "button";
      d.className = "room" + (st.open ? " open" : "");
      d.innerHTML = '<span class="rname"></span><span class="rmeta"></span><span class="pill"></span>';
      d.querySelector(".rname").textContent = "#" + c.rank + " " + c.name;
      d.querySelector(".rmeta").textContent = s
        ? s.holders.toLocaleString("en-US") + " holders · census " + window.HOODSCAN_SNAPSHOT.date
        : "census pending";
      var pill = d.querySelector(".pill");
      pill.textContent = st.label;
      if (st.open) pill.className = "pill live";
      d.addEventListener("click", function () { openRoom(c, st); });
      roomGrid.appendChild(d);
    });
    if (roomNote) {
      if (!holdings) {
        roomNote.textContent = "Rooms read holdings live after a wallet connects. Pass width runs as simulation until a Pass contract deploys.";
      } else {
        var held = heldList();
        var k = simClass || classFor(Math.max(held.length, 1));
        roomNote.textContent = "SIMULATION · " + short(myAddress) + " holds " + held.length +
          " tracked collections. Class preview " + k.cls + " opens " + Math.min(k.width, held.length) +
          " of those rooms. Pick a class chip to preview another width; a deployed Pass will read class from chain instead.";
      }
    }
    document.querySelectorAll(".sim-chip").forEach(function (chip) {
      var activeCls = (simClass || (holdings ? classFor(Math.max(heldList().length, 1)) : null));
      chip.classList.toggle("on", !!activeCls && chip.dataset.cls === activeCls.cls);
    });
  }
  function openRoom(c, st) {
    if (!roomPanel) return;
    var s = snap(c);
    roomPanel.hidden = false;
    var held = holdings && holdings[c.id] > 0;
    roomPanel.innerHTML =
      '<p class="eyebrow">HOLDER ROOM · #' + c.rank + '</p>' +
      '<h3></h3><p class="room-desc"></p>' +
      '<p class="mono room-facts"></p>' +
      '<div class="room-actions"><a class="btn" target="_blank" rel="noopener">Collection on OpenSea</a>' +
      '<a class="btn" href="collection">Directory and census</a></div>' +
      '<p class="empty-note room-honest"></p>';
    roomPanel.querySelector("h3").textContent = c.name + " room";
    roomPanel.querySelector(".room-desc").textContent = c.blurb;
    roomPanel.querySelector(".room-facts").textContent =
      (s ? "Supply " + s.supply.toLocaleString("en-US") + " · " + s.holders.toLocaleString("en-US") + " holders · " + s.transfers.toLocaleString("en-US") + " transfers · census " + window.HOODSCAN_SNAPSHOT.date : "Census pending") +
      (holdings ? " · your balance " + (holdings[c.id] || 0) : "");
    roomPanel.querySelector(".room-actions a").href = c.osUrl;
    roomPanel.querySelector(".room-honest").textContent = st.open
      ? "Room gate reads open under simulated Pass width. Group conversation over XMTP opens with Pass launch; DM to any holder works today from a directory entry or an address above."
      : held
        ? "A token rests in this wallet, yet simulated class width leaves this room closed. Preview a wider class above."
        : "This room asks for a token of " + c.name + " in a connected wallet, plus a Pass at launch. DM remains open to any wallet today.";
    roomPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  document.querySelectorAll(".sim-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      simClass = CLASSES.filter(function (k) { return k.cls === chip.dataset.cls; })[0] || null;
      renderRooms();
    });
  });
  function readHoldings(wallet) {
    holdings = {};
    var jobs = reg.map(function (c) {
      return HoodScan.balanceOf(c.contract, wallet).then(function (n) {
        holdings[c.id] = n;
      }).catch(function () { holdings[c.id] = 0; });
    });
    return Promise.all(jobs).then(renderRooms);
  }
  renderRooms();

  /* ---------- XMTP ---------- */
  setStatus("Loading XMTP module…");
  import("https://esm.sh/@xmtp/browser-sdk@6.1.0")
    .then(function (mod) {
      sdk = mod;
      setStatus("XMTP module loaded. Connect a wallet to activate an encrypted identity.", "ok");
      if (connectBtn) connectBtn.disabled = false;
    })
    .catch(function (err) {
      setStatus("Chat module unavailable in this browser session (" + (err && err.message ? err.message : "load failed") + "). Rooms and directory still read holdings; try a wallet browser, then reload.", "bad");
    });

  function ensureClient() {
    if (client) return Promise.resolve(client);
    if (!sdk) return Promise.reject(new Error("XMTP module not loaded yet"));
    if (!window.ethereum) return Promise.reject(new Error("No wallet found. Open this page in a wallet browser or install a wallet extension."));
    return window.ethereum.request({ method: "eth_requestAccounts" }).then(function (accounts) {
      myAddress = accounts[0].toLowerCase();
      var provider = window.ethereum;
      var signer = {
        type: "EOA",
        getIdentifier: function () {
          return { identifier: myAddress, identifierKind: sdk.IdentifierKind.Ethereum };
        },
        signMessage: function (message) {
          return provider.request({ method: "personal_sign", params: [message, myAddress] })
            .then(function (sig) { return hexToBytes(sig); });
        }
      };
      setStatus("Sign in a wallet to activate an XMTP identity…");
      return sdk.Client.create(signer, { env: "production", appVersion: "hoodscan/1.0" }).then(function (c) {
        client = c;
        if (meEl) meEl.textContent = "Identity: " + myAddress + " · inbox " + String(c.inboxId).slice(0, 10) + "…";
        setStatus("XMTP identity active for " + short(myAddress) + ". Reading room holdings…", "ok");
        return readHoldings(myAddress).then(function () {
          setStatus("XMTP identity active for " + short(myAddress) + ". Rooms read from live holdings; Pass width simulated.", "ok");
          return client;
        });
      });
    });
  }

  function convoLabel(conv) {
    if (conv.name) return conv.name;
    return "Conversation " + String(conv.id).slice(0, 8) + "…";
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
        b.textContent = convoLabel(conv);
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
    if (peerLabel) peerLabel.textContent = convoLabel(conv);
    if (sendBtn) sendBtn.disabled = false;
    if (sendInput) sendInput.disabled = false;
    renderConvos();
    conv.sync().then(renderMsgs).catch(renderMsgs);
    if (poller) clearInterval(poller);
    poller = setInterval(function () { conv.sync().then(renderMsgs).catch(function () {}); }, 7000);
  }
  function startDm(peer) {
    ensureClient().then(function (c) {
      return c.conversations.createDmWithIdentifier({
        identifier: peer.toLowerCase(), identifierKind: sdk.IdentifierKind.Ethereum
      });
    }).then(function (conv) {
      if (peerLabel) peerLabel.textContent = "Chat with " + short(peer);
      openConvo(conv);
      if (peerLabel) peerLabel.textContent = "Chat with " + short(peer);
    }).catch(function (e) {
      setStatus("Could not open chat: " + e.message + " A recipient may need one XMTP activation first.", "bad");
    });
  }
  if (connectBtn) connectBtn.addEventListener("click", function () {
    connectBtn.disabled = true;
    ensureClient().then(function () {
      connectBtn.textContent = "Wallet connected";
      renderConvos();
      var params = new URLSearchParams(location.search);
      var peer = params.get("peer");
      var room = params.get("room");
      if (peer && /^0x[0-9a-fA-F]{40}$/.test(peer)) startDm(peer);
      if (room) {
        var c = reg.filter(function (x) { return x.id === room; })[0];
        if (c) openRoom(c, roomState(c));
      }
    }).catch(function (e) {
      setStatus(e.message, "bad");
      connectBtn.disabled = false;
    });
  });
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
