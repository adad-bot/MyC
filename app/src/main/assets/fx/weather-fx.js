/* ============================================================
   Weather FX — بارش برف / برگ روی کل صفحهٔ تقویم
   API: const fx = HQWeatherFX.start(container, { type:'snow'|'leaf', density:40 });
        fx.stop();  fx.setDensity(60);
   نکته: container باید position:relative یا fixed داشته باشد.
   ============================================================ */
(function (global) {
  "use strict";

  function start(container, opts) {
    if (!container) return null;
    var o = { type: "snow", density: 40, speed: 1, size: 1 };
    for (var k in (opts || {})) o[k] = opts[k];

    var cv = document.createElement("canvas");
    cv.className = "hqw-canvas";
    container.appendChild(cv);
    var ctx = cv.getContext("2d");
    var parts = [], raf = 0, running = true;

    function resize() {
      var r = container.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * (global.devicePixelRatio || 1)));
      cv.height = Math.max(1, Math.round(r.height * (global.devicePixelRatio || 1)));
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
      return {
        x: Math.random() * W,
        y: init ? Math.random() * H : -20,
        r: (1.5 + Math.random() * 2.5) * o.size,
        vy: (0.4 + Math.random() * 1.1) * o.speed,
        vx: (Math.random() - 0.5) * 0.6,
        a: 0.35 + Math.random() * 0.55,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.03
      };
    }

    function draw() {
      if (!running) return;
      var W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy; p.x += p.vx + Math.sin(p.y / 60) * 0.25; p.rot += p.vr;
        if (p.y > H + 20) { parts[i] = spawn(false); continue; }
        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (o.type === "leaf") {
          ctx.fillStyle = "#C77B3A";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.6, p.r, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    }

    resize();
    draw();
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
      setType: function (t) { o.type = t; }
    };
  }

  global.HQWeatherFX = { start: start };
})(window);
