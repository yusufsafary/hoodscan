/* HOODSCAN demo: sample room simulation, guided tour, floating demo
   panel. Every wallet and message here is a marked demonstration.
   Live readings remain on a registry board. */
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CLASSES = {
    SIGNAL: "#c8ff1e", ECHO: "#2dd4bf", PHANTOM: "#d6d3c4", ZERO: "#e8c15a"
  };

  var ROOMS = [
    {
      name: "StonkBrokers",
      script: [
        { kind: "event", text: "MINT · Token #4,102 entered a registry · blk 134,512,908" },
        { who: "0x539c…abf0", cls: "ZERO", text: "Census moved again. Holders catalogued across a registry passed five figures this week." },
        { who: "0x7a21…9d3e", cls: "ECHO", text: "Discover found three of my collections in one reading. Rooms opened without a single form." },
        { who: "0xc410…77aa", cls: "SIGNAL", text: "SIGNAL width suits me. One room, one collection, full attention." },
        { kind: "event", text: "MOVE · Token #812 changed hands · room access followed holdings" },
        { who: "0x539c…abf0", cls: "ZERO", text: "A sale closes access at once. Registry stays honest because chain decides." }
      ]
    },
    {
      name: "Cash Cats",
      script: [
        { kind: "event", text: "MINT · Token #2,940 entered a registry · blk 134,513,221" },
        { who: "0x91be…02f7", cls: "PHANTOM", text: "Ten rooms open under PHANTOM. I read across collections before I write anywhere." },
        { who: "0x3d8a…c6b1", cls: "ECHO", text: "Holder directory found a counterparty for my trade in minutes. DM over XMTP, no server between." },
        { who: "0xf002…8e19", cls: "SIGNAL", text: "Pass mint upcoming on OpenSea. Edition locked at 1,111, classes by hood and visor." },
        { kind: "event", text: "MOVE · Token #1,207 changed hands · census updated" }
      ]
    },
    {
      name: "Hooja",
      script: [
        { kind: "event", text: "MINT · Token #7,733 entered a registry · blk 134,514,006" },
        { who: "0x6b77…41dc", cls: "ECHO", text: "Supply reading on a board matched chain to a unit. No invented figures anywhere." },
        { who: "0xaa90…5c28", cls: "ZERO", text: "ZERO opens every tracked room plus a founding badge. Forty-four seats, no more." },
        { who: "0x1e5f…d904", cls: "SIGNAL", text: "Reading stays free without a Pass. Conversation asks for membership plus holdings." },
        { kind: "event", text: "MOVE · Token #3,318 changed hands · room access followed holdings" }
      ]
    }
  ];

  function badge(cls) {
    return '<span class="cls-badge" style="--cls:' + CLASSES[cls] + '">' + cls + "</span>";
  }
  function msgHTML(m) {
    if (m.kind === "event") return '<div class="dmsg event"><span>' + m.text + "</span></div>";
    return '<div class="dmsg"><div class="dmsg-head"><b>' + m.who + "</b>" + badge(m.cls) +
      '</div><p>' + m.text + "</p></div>";
  }
  function typingHTML(who, cls) {
    return '<div class="dmsg typing"><div class="dmsg-head"><b>' + who + "</b>" + badge(cls) +
      '</div><p class="dots"><i></i><i></i><i></i></p></div>';
  }

  /* ---- room simulation ---- */
  var feed = document.getElementById("demo-feed");
  var tabs = document.querySelectorAll(".room-tab");
  var roomIdx = 0, lineIdx = 0, timer = null, paused = false, started = false;

  function pushLine() {
    if (!feed || paused) return;
    var script = ROOMS[roomIdx].script;
    var m = script[lineIdx % script.length];
    lineIdx++;
    var show = function () {
      var t = feed.querySelector(".typing");
      if (t) t.remove();
      feed.insertAdjacentHTML("beforeend", msgHTML(m));
      while (feed.children.length > 5) feed.removeChild(feed.firstChild);
      feed.scrollTop = feed.scrollHeight;
      timer = setTimeout(pushLine, reduced ? 5200 : 3400);
    };
    if (m.kind !== "event" && !reduced) {
      feed.insertAdjacentHTML("beforeend", typingHTML(m.who, m.cls));
      feed.scrollTop = feed.scrollHeight;
      timer = setTimeout(show, 1100);
    } else {
      show();
    }
  }
  function startRoom(i) {
    roomIdx = i; lineIdx = 0;
    if (timer) clearTimeout(timer);
    if (feed) feed.innerHTML = "";
    document.querySelector(".demo-title").textContent = "ROOM · " + ROOMS[i].name.toUpperCase();
    tabs.forEach(function (t, j) { t.classList.toggle("on", i === j); });
    pushLine();
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { startRoom(parseInt(t.getAttribute("data-room"), 10)); });
  });
  var stage = document.getElementById("demo-stage");
  if (stage && feed) {
    stage.addEventListener("pointerenter", function () { paused = true; });
    stage.addEventListener("pointerleave", function () { paused = false; if (started) { clearTimeout(timer); timer = setTimeout(pushLine, 900); } });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !started) { started = true; startRoom(0); }
      });
    }, { threshold: 0.25 });
    io.observe(stage);
  }

  /* ---- guided tour ---- */
  var runBtn = document.getElementById("tour-run");
  var note = document.getElementById("tour-note");
  var stepEls = document.querySelectorAll("#tour-steps span");
  var TOUR = [
    "Sample wallet 0x539c…abf0 connects. One signature, no gas, no custody.",
    "Discover reads balances across 30 registry contracts. Holdings found: StonkBrokers ×3, Cash Cats ×1, Hooja ×2.",
    "Pass class ECHO unlocks three rooms, one per held collection. A sale would close access at once.",
    "Conversation opens in a StonkBrokers room. Messages pass wallet to wallet over XMTP."
  ];
  var touring = false;
  function setStep(i) {
    stepEls.forEach(function (el, j) {
      el.classList.toggle("on", j === i);
      el.classList.toggle("done", j < i);
    });
    if (note) note.textContent = TOUR[i];
  }
  if (runBtn) {
    runBtn.addEventListener("click", function () {
      if (touring) return;
      touring = true;
      runBtn.disabled = true;
      runBtn.textContent = "Demo running…";
      var i = 0;
      setStep(0);
      var iv = setInterval(function () {
        i++;
        if (i < TOUR.length) { setStep(i); return; }
        clearInterval(iv);
        stepEls.forEach(function (el) { el.classList.remove("on"); el.classList.add("done"); });
        if (note) note.textContent = "Tour complete. Open real chat, or run a demo again.";
        runBtn.disabled = false;
        runBtn.textContent = "Run guided demo";
        touring = false;
      }, reduced ? 2600 : 2400);
    });
  }

  /* ---- floating demo panel with sample holder answers ---- */
  var fab = document.getElementById("demo-fab");
  var panel = document.getElementById("demo-panel");
  var pFeed = document.getElementById("demo-panel-feed");
  var input = document.getElementById("demo-input");
  var sendBtn = document.getElementById("demo-send");
  var greeted = false;

  var ANSWERS = [
    { keys: ["pass", "class", "signal", "echo", "phantom", "zero", "edition"],
      text: "Pass is a membership card in an edition of 1,111: SIGNAL 611 opens one held collection room, ECHO 333 opens three, PHANTOM 123 opens ten, ZERO 44 opens every tracked room plus a founding badge." },
    { keys: ["mint", "price", "cost", "buy", "opensea", "gtd", "free"],
      text: "Mint opens on OpenSea through SeaDrop, status Upcoming. A free GTD stage runs for Mutant Lab holders; a paid public stage follows. Reading a registry stays free for everyone, Pass or none." },
    { keys: ["discover", "wallet", "connect", "holdings", "balance"],
      text: "Discover connects a wallet and reads balances across every registry contract in seconds. Holdings appear one by one, with a room beside each holding. Nothing moves and nothing signs beyond connection." },
    { keys: ["chat", "room", "xmtp", "message", "dm", "talk"],
      text: "Conversation runs over XMTP, wallet to wallet, end to end encrypted. DM stays open to any wallet; rooms ask for a Pass plus a token of a room collection in a same wallet. Sell a token and access closes at once." },
    { keys: ["registry", "collection", "scanner", "scan", "census", "holders", "supply"],
      text: "A registry tracks leading Robinhood Chain collections under verified contracts. Supply and activity read live from chain; holder counts arrive as full Transfer censuses complete, one collection at a time." },
    { keys: ["token", "coin", "airdrop"],
      text: "No fungible token exists or stands planned. Pass is a sole HOODSCAN asset, bound to holdings across tracked collections." },
    { keys: ["hello", "hi", "hey", "halo"],
      text: "Welcome to a demo room. Ask about Pass classes, mint, Discover, rooms, or a registry census." }
  ];
  var FALLBACK = "A sample holder answers on Pass, mint, Discover, rooms, and registry readings. Ask in those terms, or open real chat for live conversation.";

  function panelMsg(who, cls, text, mine) {
    var d = document.createElement("div");
    d.className = "dmsg" + (mine ? " mine" : "");
    d.innerHTML = '<div class="dmsg-head"><b></b>' + (cls ? badge(cls) : "") + "</div><p></p>";
    d.querySelector("b").textContent = who;
    d.querySelector("p").textContent = text;
    pFeed.appendChild(d);
    pFeed.scrollTop = pFeed.scrollHeight;
    return d;
  }
  function answer(q) {
    var low = q.toLowerCase();
    for (var i = 0; i < ANSWERS.length; i++) {
      for (var j = 0; j < ANSWERS[i].keys.length; j++) {
        if (low.indexOf(ANSWERS[i].keys[j]) >= 0) return ANSWERS[i].text;
      }
    }
    return FALLBACK;
  }
  function send() {
    var q = input.value.trim();
    if (!q) return;
    input.value = "";
    panelMsg("You · sample wallet", null, q, true);
    var t = panelMsg("0x539c…abf0", "ZERO", "…", false);
    setTimeout(function () {
      t.querySelector("p").textContent = answer(q);
      pFeed.scrollTop = pFeed.scrollHeight;
    }, reduced ? 300 : 900);
  }
  if (fab && panel) {
    fab.addEventListener("click", function () {
      panel.hidden = false;
      fab.hidden = true;
      if (!greeted) {
        greeted = true;
        panelMsg("0x539c…abf0", "ZERO", "Welcome to a demo room. Sample holders answer here; ask about Pass, mint, Discover, or rooms.", false);
      }
      input.focus();
    });
    document.getElementById("demo-close").addEventListener("click", function () {
      panel.hidden = true;
      fab.hidden = false;
    });
    sendBtn.addEventListener("click", send);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") send(); });
  }
})();
