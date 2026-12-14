/* ============================================================
   MyC — افکت طبیعت و فصل‌ها (موتور مشترک و سبک)
   petal = بهار (گلبرگ/گل + پروانه)
   leaf  = پاییز (برگ‌ریزان)
   snow  = زمستان (برف‌ریزان)
   summer = تابستان روز (پروانه + ذرات نور)
   firefly = تابستان شب (کرم شب‌تاب)
   API: HQWeatherFX.start(container, {type, density, speed, size})
   ============================================================ */
(function (global) {
  "use strict";

  /* سرعت پیش‌فرض همهٔ افکت‌ها: نصف */
  var SPEED_SCALE = 0.5;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickEq(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ------------- دارایی‌ها ------------- */
  var PETAL = {
    1: 'flowers/petals/mohammadi-01.svg',
    2: 'flowers/petals/mohammadi-02.svg',
    3: 'flowers/petals/mohammadi-03.svg',
    4: 'flowers/petals/rose-04.svg',
    5: 'flowers/petals/rose-05.svg',
    6: 'flowers/petals/rose-06.svg',
    7: 'flowers/petals/viola-07.svg',
    8: 'flowers/petals/viola-08.svg',
    9: 'flowers/petals/viola-09.svg'
  };
  var FLOWER = [
    'flowers/blooms/mohammadi-bloom.svg',
    'flowers/blooms/rose-bloom.svg',
    'flowers/blooms/viola-bloom.svg'
  ];
  var LEAF = {};
  [6, 8, 10, 11, 12, 13, 14, 15, 18].forEach(function (id) {
    LEAF[id] = 'fx/leaves/leaf-' + (id < 10 ? '0' + id : id) + '.png';
  });
  var SNOW = {};
  for (var si = 1; si <= 12; si++) SNOW[si] = 'fx/snow/snow-' + (si < 10 ? '0' + si : si) + '.png';

  var BUTTERFLY = [
    'insects/butterflies2/bfly-01-orange-blue.svg',
    'insects/butterflies2/bfly-02-blue-orange.svg',
    'insects/butterflies2/bfly-03-morpho-blue.svg',
    'insects/butterflies2/bfly-04-gold-blue.svg'
  ];
  var FIREFLY = {
    1: 'insects/fireflies/firefly-01-zard.svg',
    2: 'insects/fireflies/firefly-02-sabz.svg',
    3: 'insects/fireflies/firefly-03-anbari.svg',
    5: 'insects/fireflies/firefly-05-anarsabz.svg',
    8: 'insects/fireflies/firefly-08-pestari.svg'
  };
  var LIGHT = [
    'light/light-01-soft-dot.svg',
    'light/light-02-spark-small.svg',
    'light/light-03-spark-glow.svg',
    'light/light-04-bokeh-ring.svg',
    'light/light-05-twin-dots.svg',
    'light/light-06-dust.svg'
  ];

  var IMG = {};
  function img(path) {
    if (!path) return null;
    if (IMG[path]) return IMG[path];
    var im = new Image();
    im.decoding = 'async';
    im.onerror = function () { im.__bad = true; };
    im.src = path;
    IMG[path] = im;
    return im;
  }
  function preload(type) {
    if (type === 'petal') { Object.keys(PETAL).forEach(function (k) { img(PETAL[k]); }); FLOWER.forEach(img); BUTTERFLY.forEach(img); }
    else if (type === 'leaf') { Object.keys(LEAF).forEach(function (k) { img(LEAF[k]); }); }
    else if (type === 'snow') { Object.keys(SNOW).forEach(function (k) { img(SNOW[k]); }); }
    else if (type === 'summer') { BUTTERFLY.forEach(img); LIGHT.forEach(img); }
    else if (type === 'firefly') { Object.keys(FIREFLY).forEach(function (k) { img(FIREFLY[k]); }); }
  }

  /* ------------- انتخاب تصادفی وزنی (دو مرحله‌ای) ------------- */
  function weighted(groups) {
    var r = Math.random(), acc = 0;
    for (var i = 0; i < groups.length; i++) {
      acc += groups[i].w;
      if (r < acc) return groups[i];
    }
    return groups[groups.length - 1];
  }
  function pickLeafId() {
    var g = weighted([
      { w: 0.65, ids: [8, 10] },
      { w: 0.15, ids: [12] },
      { w: 0.10, ids: [13, 14] },
      { w: 0.07, ids: [14, 15] },
      { w: 0.03, ids: [6, 11] }
    ]);
    return pickEq(g.ids);
  }
  function pickSnowId() {
    var g = weighted([
      { w: 0.80, ids: [7, 11, 5, 8] },
      { w: 0.15, ids: [2, 1, 10] },
      { w: 0.05, ids: [4, 9] }
    ]);
    return pickEq(g.ids);
  }
  function pickSpring() {
    var g = weighted([
      { w: 0.80, kind: 'petal', ids: [1, 5, 7] },
      { w: 0.14, kind: 'petal', ids: [3, 8, 9] },
      { w: 0.06, kind: 'flower' }
    ]);
    if (g.kind === 'flower') return { kind: 'flower', id: Math.floor(Math.random() * 3) };
    return { kind: 'petal', id: pickEq(g.ids) };
  }
  function pickButterfly() { return Math.floor(Math.random() * BUTTERFLY.length); }
  function pickFirefly() { return pickEq([1, 2, 3, 5, 8]); }

  /* ------------- موتور ------------- */
  function normType(t) {
    if (t === 'sun') return 'summer';
    return t;
  }

  function start(container, opts) {
    if (!container) return null;

    var o = { type: 'leaf', density: 40, speed: 0.4, size: 1 };
    for (var k in (opts || {})) o[k] = opts[k];
    var type = normType(o.type);

    var cv = document.createElement('canvas');
    cv.className = 'hqw-canvas';
    container.appendChild(cv);
    var ctx = cv.getContext('2d');

    var W = 1, H = 1, dpr = 1;
    var parts = [];          /* گلبرگ/برگ/برف + ذرات نور */
    var flyers = [];         /* پروانه */
    var glow = [];           /* کرم شب‌تاب */
    var raf = 0, running = true, paused = false, last = 0, t0 = 0, clock = 0;
    var bound = false;

    function speedK() { return (0.35 + (Number(o.speed) || 0.4) * 1.7) * SPEED_SCALE; }
    function sK() { return speedK(); }

    function screenFactor() { return W < 360 ? 0.72 : (W > 700 ? 1.15 : 1); }
    function densityN() {
      var d = Number(o.density) || 25;
      var k = screenFactor();
      if (type === 'snow') return clamp(Math.round((4 + d * 0.9) * k), 4, 40);
      if (type === 'leaf') return clamp(Math.round((4 + d * 0.85) * k), 4, 36);
      if (type === 'petal') return clamp(Math.round((3 + d * 0.8) * k), 4, 32);
      if (type === 'summer') return clamp(Math.round((6 + d * 0.8) * k), 6, 34);
      return 0;
    }

    function resize(init) {
      var r = container.getBoundingClientRect();
      var nw = Math.max(1, r.width), nh = Math.max(1, r.height);
      dpr = global.devicePixelRatio || 1;
      cv.width = Math.max(1, Math.round(nw * dpr));
      cv.height = Math.max(1, Math.round(nh * dpr));
      cv.style.width = nw + 'px';
      cv.style.height = nh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!init && W > 1 && H > 1) {
        var kx = nw / W, ky = nh / H;
        parts.forEach(function (p) { p.x *= kx; p.y *= ky; });
        flyers.forEach(function (p) { p.x *= kx; p.y *= ky; });
        glow.forEach(function (p) { p.x *= kx; p.y *= ky; });
      }
      W = nw; H = nh;
      if (init) buildAll();
    }

    /* ---------- ساخت ذرات ---------- */
    function newFall() {
      var kind = type, asset, w, vy, amp, freq, vr;
      if (kind === 'petal') {
        var s = pickSpring();
        asset = s.kind === 'flower' ? FLOWER[s.id] : PETAL[s.id];
        w = (s.kind === 'flower' ? rnd(28, 42) : rnd(13, 26)) * o.size;
        vy = rnd(52, 96);
        amp = rnd(16, 42);
        freq = rnd(0.5, 1.2);
        vr = rnd(-0.7, 0.7);
      } else if (kind === 'leaf') {
        asset = LEAF[pickLeafId()];
        w = rnd(15, 33) * o.size;
        vy = rnd(52, 98);
        amp = rnd(18, 46);
        freq = rnd(0.35, 0.85);
        vr = rnd(-1.0, 1.0);
      } else {
        asset = SNOW[pickSnowId()];
        w = rnd(11, 26) * o.size;
        vy = rnd(38, 78);
        amp = rnd(10, 28);
        freq = rnd(0.25, 0.6);
        vr = rnd(-0.3, 0.3);
      }
      var f = sK();
      return {
        asset: asset,
        img: img(asset),
        x: rnd(-30, W + 30),
        y: rnd(-H * 0.25, H),
        w: w,
        vy: vy * f,
        vx: rnd(-9, 9) * f,
        amp: amp,
        freq: freq,
        ph: rnd(0, Math.PI * 2),
        ph2: rnd(0, Math.PI * 2),
        wind: rnd(8, 22) * f,
        rot: rnd(-0.8, 0.8),
        vr: vr,
        flut: rnd(0.6, 1.6),
        alpha: rnd(0.62, 0.95)
      };
    }

    function newMote() {
      var f = sK();
      var asset = pickEq(LIGHT);
      return {
        asset: asset,
        img: img(asset),
        x: rnd(0, W),
        y: rnd(0, H),
        w: rnd(12, 34) * o.size,
        vy: rnd(7, 18) * f,
        vx: rnd(-5, 5) * f,
        amp: rnd(12, 34),
        freq: rnd(0.25, 0.6),
        ph: rnd(0, Math.PI * 2),
        rate: rnd(0.35, 0.85),
        base: rnd(0.4, 0.85)
      };
    }

    function newFlyer(wait) {
      return { img: null, w: rnd(26, 40) * o.size, x: 0, y: 0, dir: 1, vy: 0, ph: rnd(0, Math.PI * 2), freq: rnd(0.25, 0.55), flapF: rnd(0.5, 0.8), speed: 0, wait: wait === undefined ? rnd(1, 7) : wait, active: false };
    }

    function activateFlyer(p) {
      var f = sK();
      var idx = pickButterfly();
      p.img = img(BUTTERFLY[idx]);
      p.asset = BUTTERFLY[idx];
      p.dir = Math.random() < 0.5 ? 1 : -1;
      p.x = p.dir > 0 ? -(p.w + 20) : W + p.w + 20;
      p.y = rnd(0.18 * H, 0.82 * H);
      p.speed = rnd(52, 80) * f;
      p.vy = rnd(-16, 16) * f;
      p.rot = rnd(-0.25, 0.25);
      p.active = true;
    }

    function newGlow(wait) {
      var p = { img: null, asset: '', w: rnd(18, 32) * o.size, x: 0, y: 0, vx: 0, vy: 0, dir: 1, ph: rnd(0, Math.PI * 2), freq: rnd(0.3, 0.7), rate: rnd(0.35, 0.8), wait: wait === undefined ? rnd(0.5, 5) : wait, active: false, base: rnd(0.7, 1) };
      return p;
    }
    function activateGlow(p) {
      var f = sK();
      var id = pickFirefly();
      p.asset = FIREFLY[id];
      p.img = img(p.asset);
      var side = Math.floor(Math.random() * 4); /* 0L 1R 2T 3B */
      var m = 30;
      if (side === 0) { p.x = -m; p.y = rnd(0.1 * H, 0.9 * H); p.vx = rnd(10, 22) * f; p.vy = rnd(-10, 10) * f; }
      else if (side === 1) { p.x = W + m; p.y = rnd(0.1 * H, 0.9 * H); p.vx = -rnd(10, 22) * f; p.vy = rnd(-10, 10) * f; }
      else if (side === 2) { p.x = rnd(0.1 * W, 0.9 * W); p.y = -m; p.vx = rnd(-14, 14) * f; p.vy = rnd(8, 18) * f; }
      else { p.x = rnd(0.1 * W, 0.9 * W); p.y = H + m; p.vx = rnd(-14, 14) * f; p.vy = -rnd(8, 18) * f; }
      p.active = true;
    }

    function buildAll() {
      parts = []; flyers = []; glow = [];
      if (type === 'summer') {
        var n = densityN();
        for (var i = 0; i < n; i++) parts.push(newMote());
        for (var j = 0; j < 2; j++) flyers.push(newFlyer(j === 0 ? rnd(0.5, 2.5) : rnd(4, 10)));
      } else if (type === 'firefly') {
        var gn = clamp(Math.round((Number(o.density) || 25) / 5.5), 2, 5);
        for (var g = 0; g < gn; g++) glow.push(newGlow(rnd(0.1, 2.2)));
      } else if (type === 'petal' || type === 'leaf' || type === 'snow') {
        var n2 = densityN();
        for (var q = 0; q < n2; q++) parts.push(newFall());
        if (type === 'petal') {
          for (var b = 0; b < 2; b++) flyers.push(newFlyer(b === 0 ? rnd(1, 4) : rnd(6, 13)));
        }
      }
      t0 = 0; last = 0; clock = 0;
    }

    function syncCounts() {
      if (type === 'summer') {
        var n = densityN();
        while (parts.length < n) parts.push(newMote());
        if (parts.length > n) parts.length = n;
      } else if (type === 'petal' || type === 'leaf' || type === 'snow') {
        var n2 = densityN();
        while (parts.length < n2) parts.push(newFall());
        if (parts.length > n2) parts.length = n2;
      } else if (type === 'firefly') {
        var gn = clamp(Math.round((Number(o.density) || 25) / 5.5), 2, 5);
        while (glow.length < gn) glow.push(newGlow(rnd(0.1, 2)));
        if (glow.length > gn) glow.length = gn;
      }
    }

    /* ---------- حرکت ---------- */
    function stepFall(p, dt) {
      p.y += p.vy * dt;
      p.x += (p.vx + p.amp * p.freq * Math.cos(clock * p.freq + p.ph) + p.wind) * dt;
      p.rot += (p.vr + Math.sin(clock * p.freq * 0.8 + p.ph2) * (type === 'snow' ? 0.25 : p.flut)) * dt;
      var m = p.w + 40;
      if (p.y > H + m) { Object.assign(p, newFall()); p.y = -m; }
      else if (p.x < -m) { p.x = -m; p.vx = Math.abs(p.vx); }
      else if (p.x > W + m) { p.x = W + m; p.vx = -Math.abs(p.vx); }
    }

    function stepMote(p, dt) {
      p.y -= p.vy * dt;
      p.x += (p.vx + p.amp * p.freq * Math.cos(clock * p.freq + p.ph)) * dt;
      if (p.y < -40) {
        var m = newMote();
        p.x = m.x; p.y = H + rnd(10, 60); p.vy = m.vy; p.vx = m.vx; p.amp = m.amp; p.freq = m.freq; p.ph = m.ph; p.rate = m.rate; p.base = m.base;
        p.asset = m.asset; p.img = m.img; p.w = m.w;
      }
      if (p.x < -50) p.x = W + 40;
      if (p.x > W + 50) p.x = -40;
      p.alpha = p.base * (0.22 + 0.78 * (0.5 + 0.5 * Math.sin(clock * p.rate + p.ph)));
    }

    function stepFlyer(p, dt) {
      if (!p.active) {
        p.wait -= dt;
        if (p.wait <= 0) activateFlyer(p);
        return;
      }
      p.x += p.dir * p.speed * dt;
      p.y += (p.vy + Math.sin(clock * p.freq * 2 + p.ph) * 22 * sK()) * dt;
      var m = p.w + 60;
      if (p.x < -m || p.x > W + m || p.y < -m || p.y > H + m) {
        p.active = false;
        p.wait = rnd(3, 9);
      }
    }

    function stepGlow(p, dt) {
      if (!p.active) {
        p.wait -= dt;
        if (p.wait <= 0) activateGlow(p);
        return;
      }
      p.x += (p.vx + Math.sin(clock * p.freq + p.ph) * 8 * sK()) * dt;
      p.y += (p.vy + Math.cos(clock * p.freq * 0.8 + p.ph) * 8 * sK()) * dt;
      var m = 60;
      if (p.x < -m || p.x > W + m || p.y < -m || p.y > H + m) {
        p.active = false;
        p.wait = rnd(1, 3.5);
      }
      p.alpha = p.base * (0.2 + 0.8 * (0.5 + 0.5 * Math.sin(clock * p.rate + p.ph)));
    }

    /* ---------- ترسیم ---------- */
    function drawImage(p, w, alpha, sx, rot) {
      var im = p.img;
      if (!im || im.__bad || !im.complete || !im.naturalWidth) {
        if (type === 'snow' || type === 'summer' || type === 'firefly') {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.75);
          if (type === 'snow') { rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); }
          else { rg.addColorStop(0, 'rgba(255,240,180,.85)'); rg.addColorStop(1, 'rgba(255,220,140,0)'); }
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(0, 0, w * 0.75, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        return;
      }
      var h = w * (im.naturalHeight / im.naturalWidth);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      if (rot) ctx.rotate(rot);
      if (sx !== undefined && sx !== 1) ctx.scale(sx, 1);
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    function frame(now) {
      if (!running) return;
      if (!t0) { t0 = now; last = now; }
      var dt = (now - last) / 1000;
      last = now;
      if (!isFinite(dt) || dt <= 0) dt = 1 / 60;
      dt = Math.min(dt, 0.034);
      clock += dt;
      ctx.clearRect(0, 0, W, H);

      if (type === 'summer') {
        for (var i = 0; i < parts.length; i++) { stepMote(parts[i], dt); drawImage(parts[i], parts[i].w, parts[i].alpha || 0.5); }
        for (var f = 0; f < flyers.length; f++) {
          var b = flyers[f]; stepFlyer(b, dt);
          if (b.active) {
            var flap = 0.38 + 0.62 * Math.abs(Math.cos(clock * b.flapF * Math.PI * 2 + b.ph));
            drawImage(b, b.w, 0.92, flap, Math.sin(clock * 0.8 + b.ph) * 0.16);
          }
        }
      } else if (type === 'firefly') {
        for (var g = 0; g < glow.length; g++) {
          var q = glow[g]; stepGlow(q, dt);
          if (q.active) {
            drawImage(q, q.w, q.alpha || 0.8, 1, Math.sin(clock * q.freq + q.ph) * 0.2);
            /* هالهٔ گرم اضافه برای حس شب */
            ctx.save();
            ctx.globalAlpha = (q.alpha || 0.8) * 0.28;
            ctx.translate(q.x, q.y);
            var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, q.w * 1.25);
            rg.addColorStop(0, 'rgba(255,244,170,.75)');
            rg.addColorStop(1, 'rgba(255,220,120,0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(0, 0, q.w * 1.25, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      } else {
        for (var k = 0; k < parts.length; k++) {
          var p = parts[k]; stepFall(p, dt);
          var rot = p.rot;
          if (type === 'snow') rot *= 0.5;
          drawImage(p, p.w, p.alpha, 1, rot);
        }
        if (type === 'petal') {
          for (var f2 = 0; f2 < flyers.length; f2++) {
            var b2 = flyers[f2]; stepFlyer(b2, dt);
            if (b2.active) {
              var flap2 = 0.38 + 0.62 * Math.abs(Math.cos(clock * b2.flapF * Math.PI * 2 + b2.ph));
              drawImage(b2, b2.w, 0.9, flap2, Math.sin(clock * 0.8 + b2.ph) * 0.16);
            }
          }
        }
      }
      raf = requestAnimationFrame(frame);
    }

    /* ---------- چرخهٔ حیات ---------- */
    function onResize() { try { resize(false); } catch (e) { } }
    function onVis() {
      if (document.hidden) {
        paused = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else if (running && paused) {
        paused = false; last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    preload(type);
    resize(true);
    raf = requestAnimationFrame(frame);
    global.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    bound = true;

    return {
      stop: function () {
        running = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (bound) {
          global.removeEventListener('resize', onResize);
          document.removeEventListener('visibilitychange', onVis);
          bound = false;
        }
        try { cv.remove(); } catch (e) { }
      },
      __debug: function () {
        return {
          type: type, w: W, h: H,
          parts: parts.map(function (p) { return { x: p.x, y: p.y, asset: p.asset, w: p.w, vy: p.vy }; }),
          flyers: flyers.map(function (p) { return { x: p.x, y: p.y, active: p.active, asset: p.asset, w: p.w }; }),
          glow: glow.map(function (p) { return { x: p.x, y: p.y, active: p.active, asset: p.asset, alpha: p.alpha, w: p.w }; }),
          speedK: sK()
        };
      },
      setDensity: function (n) { o.density = n; syncCounts(); },
      setSpeed: function (v) { o.speed = v; },
      setType: function (t) { type = normType(t); preload(type); buildAll(); },
      setSize: function (v) { o.size = v; buildAll(); }
    };
  }

  global.HQWeatherFX = {
    start: start,
    __speedScale: SPEED_SCALE,
    __pickLeafId: pickLeafId,
    __pickSnowId: pickSnowId,
    __pickSpring: pickSpring,
    __pickButterfly: pickButterfly,
    __pickFirefly: pickFirefly,
    __assets: { PETAL: PETAL, FLOWER: FLOWER, LEAF: LEAF, SNOW: SNOW, BUTTERFLY: BUTTERFLY, FIREFLY: FIREFLY, LIGHT: LIGHT }
  };
})(window);
