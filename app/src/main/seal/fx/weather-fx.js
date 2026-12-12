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
    var hot = Math.random() < 0.90;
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
        vy: rnd(0.35, 1.15) * (0.4 + o.speed * 1.6),
        vx: rnd(-0.25, 0.25),
        sway: rnd(0.2, 0.7),
        ph: rnd(0, Math.PI * 2),
        a: rnd(0.45, 0.9),
        rot: rnd(-0.5, 0.5),
        vr: rnd(-0.004, 0.004),
        col: pick(PALETTE[t] || PALETTE.leaf),
        col2: pick(PALETTE[t] || PALETTE.leaf),
        img: t === 'leaf' ? pickLeaf() : null,
        pulse: rnd(0.6, 1.4)
      };

      if (t === "sun") {
        p.vy = -rnd(0.04, 0.16) * (0.4 + o.speed);
        p.vx = rnd(-0.1, 0.1);
        p.y = init ? rnd(0, H) : H + 15;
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
        p.x += (p.vx + Math.sin(p.y / (60 * dpr) + p.ph) * p.sway) * dpr;
        p.rot += p.vr;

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
          var tw = 0.5 + 0.5 * Math.sin((now - t0) * 0.0018 * p.pulse + p.ph);
          var R = p.r * (1.6 + tw * 1.6);

          var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.4);
          g2.addColorStop(0, "rgba(255,236,170," + (0.5 * tw).toFixed(3) + ")");
          g2.addColorStop(0.45, "rgba(253,186,116," + (0.2 * tw).toFixed(3) + ")");
          g2.addColorStop(1, "rgba(253,186,116,0)");
          ctx.fillStyle = g2;
          ctx.beginPath();
          ctx.arc(0, 0, R * 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "rgba(255,255,255," + (0.7 * tw).toFixed(3) + ")";
          ctx.lineWidth = Math.max(0.6, p.r * 0.2);
          ctx.lineCap = "round";
          var L = R * 1.7;
          ctx.beginPath();
          ctx.moveTo(-L, 0); ctx.lineTo(L, 0);
          ctx.moveTo(0, -L); ctx.lineTo(0, L);
          ctx.stroke();
        } else {
          /* برگ افرایی پاییزی */
                    /* برگ واقعی؛ اگر هنوز لود نشده، شکل نرم جایگزین */
          if (p.img && p.img.complete && p.img.naturalWidth > 0) {
            var wpx = p.r * 3.7;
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
      setDensity: function (n) { o.density = n; make(); },
      setType: function (n) { o.type = n; make(); }
    };
  }

  global.HQWeatherFX = { start: start };
})(window);
