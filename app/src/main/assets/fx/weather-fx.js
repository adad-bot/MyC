/* ============================================================
   MyC — افکت طبیعت و فصل‌ها
   leaf = برگریزان پاییز | snow = برف زمستان
   petal = گلبرگ بهار   | sun  = تلألو آفتاب تابستان
   API: HQWeatherFX.start(container, {type, density, speed, size})
   ============================================================ */
(function (global) {
  "use strict";

  function start(container, opts) {
    if (!container) return null;

    var o = { type: "leaf", density: 40, speed: 1, size: 1 };
    for (var k in (opts || {})) o[k] = opts[k];

    var cv = document.createElement("canvas");
    cv.className = "hqw-canvas";
    container.appendChild(cv);

    var ctx = cv.getContext("2d");
    var parts = [], raf = 0, running = true, t0 = 0;

    function resize() {
      var r = container.getBoundingClientRect();
      var dpr = global.devicePixelRatio || 1;
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      cv.style.width = r.width + "px";
      cv.style.height = r.height + "px";
      make();
    }

    function make() {
      parts = [];
      var n = Math.round(o.density);
      for (var i = 0; i < n; i++) parts.push(spawn(true));
    }

    function spawn(init) {
      var W = cv.width, H = cv.height;
      var t = o.type;

      var p = {
        x: Math.random() * W,
        y: init ? Math.random() * H : -(20 + Math.random() * 60),
        r: (1.6 + Math.random() * 2.6) * o.size,
        vy: (0.4 + Math.random() * 1.1) * o.speed,
        vx: (Math.random() - 0.5) * 0.6,
        a: 0.35 + Math.random() * 0.55,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.03,
        hue: Math.random()
      };

      if (t === "sun") {
        p.y = init ? Math.random() * H : H + 20;
        p.vy = -(0.05 + Math.random() * 0.18) * o.speed;
        p.r = (2.2 + Math.random() * 3.4) * o.size;
        p.phase = Math.random() * Math.PI * 2;
        p.pulse = 0.6 + Math.random() * 0.9;
      }

      return p;
    }

    function drawLeaf(p) {
      var col = p.hue > 0.66 ? "#C2410C" : (p.hue > 0.33 ? "#C77B3A" : "#B45309");
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.7, p.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,53,15,.35)";
      ctx.lineWidth = Math.max(0.6, p.r * 0.18);
      ctx.beginPath();
      ctx.moveTo(-p.r * 1.6, 0);
      ctx.lineTo(p.r * 1.6, 0);
      ctx.stroke();
    }

    function drawSnow(p) {
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.6);
      g.addColorStop(0, "rgba(255,255,255,.95)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawPetal(p) {
      var light = p.hue > 0.5 ? "#FDE7F0" : "#FBCFE8";
      var deep = p.hue > 0.5 ? "#F9A8D4" : "#F472B6";

      var g = ctx.createLinearGradient(-p.r, -p.r, p.r, p.r);
      g.addColorStop(0, light);
      g.addColorStop(1, deep);

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.8, p.r * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(190,24,93,.22)";
      ctx.lineWidth = Math.max(0.5, p.r * 0.14);
      ctx.beginPath();
      ctx.moveTo(-p.r * 1.5, 0);
      ctx.quadraticCurveTo(0, p.r * 0.5, p.r * 1.5, 0);
      ctx.stroke();
    }

    function drawSun(p, t) {
      var tw = 0.55 + 0.45 * Math.sin(t * 0.0018 * p.pulse + p.phase);
      var R = p.r * (1.6 + tw * 1.6);

      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.4);
      g.addColorStop(0, "rgba(255,236,170," + (0.55 * tw).toFixed(3) + ")");
      g.addColorStop(0.45, "rgba(253,186,116," + (0.22 * tw).toFixed(3) + ")");
      g.addColorStop(1, "rgba(253,186,116,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255," + (0.75 * tw).toFixed(3) + ")";
      ctx.lineWidth = Math.max(0.7, p.r * 0.22);
      ctx.lineCap = "round";

      var L = R * 1.9;
      ctx.beginPath();
      ctx.moveTo(-L, 0); ctx.lineTo(L, 0);
      ctx.moveTo(0, -L); ctx.lineTo(0, L);
      ctx.stroke();
    }

    function draw(now) {
      if (!running) return;
      if (!t0) t0 = now;

      var W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];

        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y / 60) * 0.25;
        p.rot += p.vr;

        if (p.y > H + 40 || (o.type !== "sun" && p.y < -80)) {
          var keepHue = p.hue;
          parts[i] = spawn(false);
          parts[i].hue = keepHue;
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (o.type === "snow") drawSnow(p);
        else if (o.type === "petal") drawPetal(p);
        else if (o.type === "sun") drawSun(p, now - t0);
        else drawLeaf(p);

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
      setType: function (t) { o.type = t; make(); }
    };
  }

  global.HQWeatherFX = { start: start };
})(window);
