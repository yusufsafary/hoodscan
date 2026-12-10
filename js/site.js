/* HOODSCAN shared chrome: mobile menu, scroll reveal, hero radar sweep. */
(function () {
  var burger = document.querySelector(".burger");
  var menu = document.querySelector(".mmenu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      menu.classList.toggle("open");
    });
  }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* reveal on scroll, transform and opacity only, non-uniform stagger */
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduced) {
    var steps = [0, 55, 95, 150, 190];
    var batch = 0;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          el.style.transitionDelay = steps[batch % steps.length] + "ms";
          batch++;
          el.classList.add("in");
          setTimeout(function () { el.style.transitionDelay = ""; }, 600);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add("in"); });
  }

  /* radar sweep across hero card grid */
  var canvas = document.getElementById("radar");
  var stage = document.querySelector(".stage");
  if (!canvas || !stage) return;
  var ctx = canvas.getContext("2d");
  var cards = Array.prototype.slice.call(stage.querySelectorAll(".card"));
  var W = 0, H = 0, origin = { x: 0, y: 0 };

  function size() {
    var r = stage.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    origin = { x: W * 0.86, y: -H * 0.12 };
    cards.forEach(function (c) {
      var cr = c.getBoundingClientRect();
      var cx = cr.left - r.left + cr.width / 2;
      var cy = cr.top - r.top + cr.height / 2;
      c._ang = Math.atan2(cy - origin.y, cx - origin.x);
      c._dist = Math.hypot(cx - origin.x, cy - origin.y);
    });
  }
  size();
  window.addEventListener("resize", size);

  function drawSweep(ang) {
    ctx.clearRect(0, 0, W, H);
    var R = Math.hypot(W, H);
    var grad = ctx.createConicGradient ? ctx.createConicGradient(ang - 0.62, origin.x, origin.y) : null;
    if (grad) {
      grad.addColorStop(0, "rgba(200,255,30,0.16)");
      grad.addColorStop(0.08, "rgba(200,255,30,0.05)");
      grad.addColorStop(0.16, "rgba(200,255,30,0)");
      grad.addColorStop(1, "rgba(200,255,30,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.arc(origin.x, origin.y, R, ang - 0.62, ang);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(200,255,30,0.75)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(origin.x + R * Math.cos(ang), origin.y + R * Math.sin(ang));
    ctx.stroke();
  }

  function lightCards(ang) {
    cards.forEach(function (c) {
      if (c._dist === undefined) return;
      var d = Math.abs(((ang - c._ang) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      if (d < 0.09 && !c.classList.contains("lit")) {
        c.classList.add("lit");
        setTimeout(function () { c.classList.remove("lit"); }, 1100);
      }
    });
  }

  if (reduced) {
    drawSweep(2.2);
    return;
  }
  /* sweep runs only while a stage sits in view, so an idle page costs nothing */
  var stageVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      stageVisible = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(stage);
  }
  var start = null;
  function frame(ts) {
    if (start === null) start = ts;
    if (stageVisible) {
      var t = (ts - start) / 1000;
      var ang = (t * (Math.PI * 2) / 7.5) % (Math.PI * 2);
      drawSweep(ang);
      lightCards(ang);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
