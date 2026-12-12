/* ============================================================
   MyC — افکت طبیعت و فصل‌ها (نسخهٔ گرافیکی کامل)
   leaf = برگریزان | snow = برف | petal = گلبرگ | sun = تلألو آفتاب
   API: HQWeatherFX.start(container, {type, density, speed, size})
   ============================================================ */
(function (global) {
  "use strict";

  var PALETTE = {
    leaf: ['#C2410C', '#B45309', '#D97706', '#92400E', '#A16207', '#7C2D12', '#CA8A04', '#B91C1C', '#9A3412', '#A3701C'],
    snow: ['#FFFFFF', '#F0F9FF', '#E0F2FE', '#DBEAFE'],
    petal: ['#F9A8D4', '#FBCFE8', '#FDA4AF', '#FECDD3', '#F472B6', '#FFF1F2', '#F5D0FE'],
    sun: ['#FDE68A', '#FCD34D', '#FDBA74', '#FFF7ED', '#F59E0B']
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------------- شکل‌ها ---------------- */
  function drawLeaf(ctx, r, kind, flip) {
    ctx.beginPath();

    if (kind === 0) {
      /* برگ بیضی با نوک */
      ctx.moveTo(0, -r * 1.5);
      ctx.bezierCurveTo(r * 1.05, -r * 0.8, r * 0.95, r * 0.9, 0, r * 1.5);
      ctx.bezierCurveTo(-r * 0.95, r * 0.9, -r * 1.05, -r * 0.8, 0, -r * 1.5);
    } else if (kind === 1) {
      /* برگ افرایی (پنج‌لوب) */
      var k = r * 1.45;
      ctx.moveTo(0, -k);
      ctx.lineTo(r * 0.55, -r * 0.45);
      ctx.lineTo(r * 1.35, -r * 0.6);
      ctx.lineTo(r * 0.8, r * 0.15);
      ctx.lineTo(r * 1.15, r * 1.0);
      ctx.lineTo(0, r * 0.55);
      ctx.lineTo(-r * 1.15, r * 1.0);
      ctx.lineTo(-r * 0.8, r * 0.15);
      ctx.lineTo(-r * 1.35, -r * 0.6);
      ctx.lineTo(-r * 0.55, -r * 0.45);
      ctx.closePath();
    } else if (kind === 2) {
      /* برگ باریک بید */
      ctx.moveTo(0, -r * 2.0);
      ctx.quadraticCurveTo(r * 0.75, 0, 0, r * 2.0);
      ctx.quadraticCurveTo(-r * 0.75, 0, 0, -r * 2.0);
    } else if (kind === 3) {
      /* برگ پهن کج */
      ctx.moveTo(-r * 1.25, -r * 0.35);
      ctx.quadraticCurveTo(0, -r * 1.5, r * 1.3, -r * 0.15);
      ctx.quadraticCurveTo(r * 0.5, r * 1.15, -r * 0.6, r * 0.95);
      ctx.quadraticCurveTo(-r * 1.45, r * 0.45, -r * 1.25, -r * 0.35);
    } else {
      /* برگ سه‌لوب */
      ctx.moveTo(0, -r * 1.6);
      ctx.bezierCurveTo(r * 1.2, -r * 0.4, r * 0.7, r * 0.6, 0, r * 1.35);
      ctx.bezierCurveTo(-r * 0.7, r * 0.6, -r * 1.2, -r * 0.4, 0, -r * 1.6);
    }

    ctx.closePath();
    ctx.fill();

    /* رگبرگ وسط */
    ctx.save();
    ctx.strokeStyle = "rgba(60,30,10,.28)";
    ctx.lineWidth = Math.max(0.7, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(0, -r * (kind === 1 ? 0.9 : 1.3) * flip);
    ctx.lineTo(0, r * (kind === 1 ? 0.5 : 1.1) * flip);
    ctx.stroke();
    ctx.restore();
  }

  function drawSnow(ctx, r, kind) {
    if (kind === 0) {
      /* دانهٔ نرم */
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
      g.addColorStop(0, "rgba(255,255,255,.95)");
      g.addColorStop(0.55, "rgba(255,255,255,.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 1) {
      /* دانهٔ بلوری شش‌پر */
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = Math.max(0.8, r * 0.28);
      ctx.lineCap = "round";
      for (var i = 0; i < 6; i++) {
        var a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.7);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
        ctx.lineTo(Math.cos(a + 0.5) * r * 1.45, Math.sin(a + 0.5) * r * 1.45);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      /* دانهٔ کوچک */
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPetal(ctx, r, kind) {
    if (kind === 0) {
      /* گلبرگ قطره‌ای */
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.6);
      ctx.bezierCurveTo(r * 1.25, -r * 0.5, r * 0.8, r * 1.1, 0, r * 1.55);
      ctx.bezierCurveTo(-r * 0.8, r * 1.1, -r * 1.25, -r * 0.5, 0, -r * 1.6);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 1) {
      /* گل پنج‌پر کوچک */
      for (var i = 0; i < 5; i++) {
        var a = (Math.PI * 2 / 5) * i;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.72, r * 0.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      /* گلبرگ بیضی */
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.5, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSun(ctx, r, tw) {
    var R = r * (1.5 + tw * 1.9);

    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
    g.addColorStop(0, "rgba(255,240,180," + (0.62 * tw).toFixed(3) + ")");
    g.addColorStop(0.45, "rgba(253,186,116," + (0.26 * tw).toFixed(3) + ")");
    g.addColorStop(1, "rgba(253,186,116,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R * 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255," + (0.8 * tw).toFixed(3) + ")";
    ctx.lineWidth = Math.max(0.8, r * 0.3);
    ctx.lineCap = "round";

    var L = R * 2.1;
    ctx.beginPath();
    ctx.moveTo(-L, 0); ctx.lineTo(L, 0);
    ctx.moveTo(0, -L); ctx.lineTo(0, L);
    ctx.stroke();
  }

  function start(container, opts) {
    if (!container) return null;

    var o = { type: "leaf", density: 30, speed: 1, size: 1 };
    for (var k in (opts || {})) o[k] = opts[k];

    var cv = document.createElement("canvas");
    cv.className = "hqw-canvas";
    container.appendChild(cv);

    var ctx = cv.getContext("2d");
    var parts = [], raf = 0, running = true, t0 = 0, dpr = global.devicePixelRatio || 1;

    function baseSize() {
      var t = o.type;
      if (t === "leaf") return 13 * o.size;
      if (t === "petal") return 10 * o.size;
      if (t === "snow") return 5 * o.size;
      return 6 * o.size;
    }

    function resize() {
      var r = container.getBoundingClientRect();
      dpr = global.devicePixelRatio || 1;
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      cv.style.width = r.width + "px";
      cv.style.height = r.height + "px";
      make();
    }

    function spawn(init) {
      var W = cv.width, H = cv.height;
      var B = baseSize() * dpr;
      var t = o.type;

      var scale = rnd(0.65, 1.9);
      if (t === "leaf") scale = rnd(0.5, 1.75);
      if (t === "snow") scale = rnd(0.55, 2.0);

      var p = {
        x: rnd(0, W),
        y: init ? rnd(-H * 0.15, H) : rnd(-H * 0.35, -20),
        r: B * scale,
        vy: rnd(1.1, 2.6) * (0.35 + o.speed * 1.5),
        vx: rnd(-0.35, 0.35),
        sway: rnd(0.4, 1.4),
        ph: rnd(0, Math.PI * 2),
        a: rnd(0.55, 0.95),
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.035, 0.035),
        kind: Math.floor(rnd(0, t === "leaf" ? 5 : 3)),
        col: pick(PALETTE[t] || PALETTE.leaf),
        pulse: rnd(0.5, 1.3)
      };

      if (t === "sun") {
        p.vy = -rnd(0.06, 0.22) * (0.4 + o.speed);
        p.vx = rnd(-0.12, 0.12);
        p.y = init ? rnd(0, H) : H + 20;
      }

      return p;
    }

    function make() {
      parts = [];
      var n = Math.round(o.density);
      for (var i = 0; i < n; i++) parts.push(spawn(true));
    }

    function draw(now) {
      if (!running) return;
      if (!t0) t0 = now;

      var W = cv.width, H = cv.height;
      var t = o.type;
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];

        p.y += p.vy * dpr;
        p.x += (p.vx + Math.sin(p.y / (70 * dpr) + p.ph) * p.sway * 0.9) * dpr;
        p.rot += p.vr;

        if (p.x < -60) p.x = W + 40;
        if (p.x > W + 60) p.x = -40;

        if (p.y > H + 80 || (t !== "sun" && p.y < -H * 0.55)) {
          var keepCol = p.col;
          var keepKind = p.kind;
          parts[i] = spawn(false);
          parts[i].col = keepCol;
          parts[i].kind = keepKind;
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (t === "snow") {
          drawSnow(ctx, p.r, p.kind);
        } else if (t === "petal") {
          ctx.fillStyle = p.col;
          drawPetal(ctx, p.r, p.kind);
        } else if (t === "sun") {
          var tw = 0.5 + 0.5 * Math.sin((now - t0) * 0.002 * p.pulse + p.ph);
          drawSun(ctx, p.r, tw);
        } else {
          ctx.fillStyle = p.col;
          drawLeaf(ctx, p.r, p.kind, 1);
        }

        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    }

    resize();
    raf = requestAnimationFrame(draw);

    var onR = function () { resize(); };
    global.addEventListener("resize", onR);

    return {
      stop: function () {
        running = false;
        cancelAnimationFrame(raf);
        global.removeEventListener("resize", onR);
        try { cv.remove(); } catch (e) { }
      },
      setDensity: function (n) { o.density = n; make(); },
      setType: function (n) { o.type = n; make(); }
    };
  }

  global.HQWeatherFX = { start: start };
})(window);
