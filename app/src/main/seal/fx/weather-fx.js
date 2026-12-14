/* ============================================================
   MyC — افکت طبیعت و فصل‌ها (نسخهٔ سبک و ظریف)
   leaf = برگریزان | snow = برف | petal = گلبرگ | sun = تلألو
   API: HQWeatherFX.start(container, {type, density, speed, size})
   ============================================================ */
(function (global) {
  "use strict";

  var PALETTE = {
    leaf: ['#C77B3A', '#B45309', '#D97706', '#92400E', '#A16207', '#C2410C'],
    snow: ['#FFFFFF', '#F0F9FF', '#E0F2FE'],
    petal: ['#F9A8D4', '#FBCFE8', '#FDA4AF', '#F472B6'],
    sun: ['#FDE68A', '#FCD34D', '#FDBA74']
  };


  /* ---------------- برگ پهن نرم با رگبرگ ---------------- */
  function drawMaple(ctx, r, col, col2) {
    var sc = r * 1.25;

    var g = ctx.createLinearGradient(-sc, -sc, sc, sc);
    g.addColorStop(0, col);
    g.addColorStop(1, col2 || col);
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(0, -sc * 1.45);
    ctx.bezierCurveTo(sc * 1.75, -sc * 0.85, sc * 1.62, sc * 0.75, 0, sc * 1.35);
    ctx.bezierCurveTo(-sc * 1.62, sc * 0.75, -sc * 1.75, -sc * 0.85, 0, -sc * 1.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(120,55,20,.16)";
    ctx.lineWidth = Math.max(0.4, r * 0.06);
    ctx.stroke();

    /* رگبرگ میانی + کناری */
    ctx.strokeStyle = "rgba(90,45,15,.28)";
    ctx.lineWidth = Math.max(0.45, r * 0.11);
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(0, -sc * 1.15);
    ctx.lineTo(0, sc * 1.05);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -sc * 0.35); ctx.lineTo(sc * 0.78, sc * 0.05);
    ctx.moveTo(0, -sc * 0.35); ctx.lineTo(-sc * 0.78, sc * 0.05);
    ctx.moveTo(0, sc * 0.25); ctx.lineTo(sc * 0.6, sc * 0.75);
    ctx.moveTo(0, sc * 0.25); ctx.lineTo(-sc * 0.6, sc * 0.75);
    ctx.stroke();
  }

  /* سرعت پیش‌فرض همهٔ افکت‌های فصلی: نصف مقدار قبلی */
  var SPEED_SCALE = 0.5;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------------- برگ‌های واقعی پاییزی ---------------- */
  var LEAF_IDS = [6, 8, 10, 11, 12, 13, 14, 15, 18];
  var LEAF_HOT = [8, 10, 12, 13, 14, 15];   /* بیشتر استفاده شوند */
  var LEAF_IMG = {};

  function leafPath(id) {
    return 'fx/leaves/leaf-' + (id < 10 ? '0' + id : id) + '.png';
  }

  function preloadLeaves() {
    LEAF_IDS.forEach(function (id) {
      if (LEAF_IMG[id]) return;
      var im = new Image();
      im.onerror = function () { try { delete LEAF_IMG[id]; } catch (e) { LEAF_IMG[id] = null; } };
      im.src = leafPath(id);
      LEAF_IMG[id] = im;
    });
  }

  function pickLeaf() {
    var hot = Math.random() < 0.95;
    var pool = hot ? LEAF_HOT : LEAF_IDS.filter(function (x) { return LEAF_HOT.indexOf(x) < 0; });
    var id = pool[Math.floor(Math.random() * pool.length)];
    return LEAF_IMG[id] || null;
  }

  function start(container, opts) {
    if (!container) return null;

    var o = { type: "leaf", density: 40, speed: 1, size: 1 };
    for (var k in (opts || {})) o[k] = opts[k];

    var cv = document.createElement("canvas");
    cv.className = "hqw-canvas";
    container.appendChild(cv);

    var ctx = cv.getContext("2d");
    var parts = [], raf = 0, running = true, t0 = 0, dpr = global.devicePixelRatio || 1;

    function baseSize() {
      var t = o.type;
      if (t === "leaf") return 2.55 * o.size;
      if (t === "petal") return 2.0 * o.size;
      if (t === "snow") return 1.9 * o.size;
      return 2.4 * o.size;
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

      var p = {
        x: rnd(0, W),
        y: init ? rnd(-H * 0.1, H) : rnd(-60, -12),
        r: B * rnd(0.7, 1.9),
        vy: rnd(0.35, 1.15) * (0.4 + o.speed * 1.6) * SPEED_SCALE,
        vx: rnd(-0.22, 0.22) * SPEED_SCALE,
        sway: rnd(0.18, 0.55),
        ph: rnd(0, Math.PI * 2),
        ph2: rnd(0, Math.PI * 2),
        wind: rnd(0.15, 0.55) * SPEED_SCALE,
        a: rnd(0.5, 0.9),
        rot: rnd(-0.5, 0.5),
        vr: rnd(-0.0022, 0.0022) * SPEED_SCALE,
        flutter: rnd(0.8, 2.0),
        col: pick(PALETTE[t] || PALETTE.leaf),
        col2: pick(PALETTE[t] || PALETTE.leaf),
        img: t === 'leaf' ? pickLeaf() : null,
        pulse: rnd(0.6, 1.4)
      };

      if (t === "sun") {
        /* تابستان: خیز بسیار آرام به سمت بالا و شناوری نرم */
        p.vy = -rnd(0.03, 0.10) * (0.4 + o.speed) * SPEED_SCALE;
        p.vx = rnd(-0.06, 0.06) * SPEED_SCALE;
        p.sway = rnd(0.10, 0.28);
        p.vr = 0;
        p.y = init ? rnd(0, H) : H + 18;
      }

      return p;
    }

    function make() {
      parts = [];
      var n = Math.round(o.density);
      for (var i = 0; i < n; i++) parts.push(spawn(true));
    }

    var last = 0;

    function draw(now) {
      if (!running) return;
      if (!t0) t0 = now;

      /* گام زمانی نرمال‌شده به ۶۰ فریم؛ محدود تا پرش نداشته باشیم */
      var dt = last ? (now - last) : 16.667;
      last = now;
      if (!isFinite(dt) || dt <= 0) dt = 16.667;
      dt = Math.min(dt, 34) / 16.667;

      var W = cv.width, H = cv.height;
      var t = o.type;
      var sec = (now - t0) / 1000;

      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];

        if (t === "snow") {
          /* برف: ریزش آرام با باد ملایم و نوسان نرم */
          p.y += p.vy * dpr * dt;
          p.x += (p.vx + Math.sin(sec * 0.55 + p.ph) * p.sway * 0.7 + p.wind * 0.35) * dpr * dt;
          p.rot += p.vr * 0.35 * dt;
        } else if (t === "petal") {
          p.y += p.vy * dpr * dt;
          p.x += (p.vx + Math.sin(sec * 0.8 + p.ph) * p.sway * 0.85 + p.wind * 0.5) * dpr * dt;
          p.rot += p.vr * dt;
        } else if (t === "sun") {
          p.y += p.vy * dpr * dt;
          p.x += (p.vx + Math.sin(sec * 0.35 + p.ph) * 0.12) * dpr * dt;
        } else {
          /* برگ: سقوط با بال‌زدن طبیعی (دو موج با فاز مستقل) */
          p.y += p.vy * dpr * dt;
          p.x += (p.vx
            + Math.sin(sec * p.flutter + p.ph) * p.sway
            + Math.sin(sec * 0.28 + p.ph2) * 0.25
            + p.wind) * dpr * dt;
          p.rot += (p.vr + Math.sin(sec * p.flutter * 0.7 + p.ph2) * 0.0016) * dt;
        }

        if (p.x < -30) p.x = W + 20;
        if (p.x > W + 30) p.x = -20;

        if (p.y > H + 30 || (t !== "sun" && p.y < -H * 0.4)) {
          var keepCol = p.col;
          parts[i] = spawn(false);
          parts[i].col = keepCol;
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (t === "snow") {
          var g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.4);
          g.addColorStop(0, "rgba(255,255,255,.95)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (t === "petal") {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (t === "sun") {
          /* تابستان: هالهٔ طلایی نرم، نبض آرام و درخشش ملایم */
          var tw = 0.5 + 0.5 * Math.sin(sec * 0.55 * (0.6 + p.pulse * 0.35) + p.ph);

          var R = p.r * (2.4 + tw * 1.1);

          var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.2);
          g2.addColorStop(0, "rgba(255,241,180," + (0.20 + 0.16 * tw).toFixed(3) + ")");
          g2.addColorStop(0.42, "rgba(253,206,120," + (0.10 + 0.08 * tw).toFixed(3) + ")");
          g2.addColorStop(1, "rgba(253,186,116,0)");
          ctx.fillStyle = g2;
          ctx.beginPath();
          ctx.arc(0, 0, R * 2.2, 0, Math.PI * 2);
          ctx.fill();

          /* هستهٔ درخشان کوچک */
          var g3 = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 1.15);
          g3.addColorStop(0, "rgba(255,255,240," + (0.10 + 0.14 * tw).toFixed(3) + ")");
          g3.addColorStop(1, "rgba(255,255,240,0)");
          ctx.fillStyle = g3;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 1.15, 0, Math.PI * 2);
          ctx.fill();
        } else {
          /* برگ افرایی پاییزی */
                    /* برگ واقعی؛ اگر هنوز لود نشده، شکل نرم جایگزین */
          if (p.img && p.img.complete && p.img.naturalWidth > 0) {
            var wpx = p.r * 4.6;
            var hpx = wpx * (p.img.naturalHeight / p.img.naturalWidth);
            ctx.drawImage(p.img, -wpx / 2, -hpx / 2, wpx, hpx);
          } else {
            drawMaple(ctx, p.r, p.col, p.col2 || p.col);
          }
        }

        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    }

    preloadLeaves();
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
      __debug: function () { return parts.map(function (p) { return { x: p.x, y: p.y, r: p.r, vy: p.vy, rot: p.rot }; }); },
      setDensity: function (n) { o.density = n; make(); },
      setType: function (n) { o.type = n; make(); }
    };
  }

  global.HQWeatherFX = {
    start: start,
    __speedScale: SPEED_SCALE
  };
})(window);
