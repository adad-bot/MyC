/* ============================================================
   MyC — تگ‌های شناور یادآور
   تگ روی صفحه، قابل جابه‌جایی، رنگ/شکل/شفافیت/متن قابل تنظیم،
   شمارندهٔ معکوس، ویرایش و حذف با کلیک.
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    enabled: true,
    showOn: 'all',
    opacity: 0.92,
    shape: 'circle',
    textMode: 'title',
    size: 76,
    fontSize: 11,
    defaultColor: '#0e9f8f',
    positions: {},
    hidden: {},
    colors: {},
    shapes: {},
    textModes: {},
    customTexts: {},
    sizes: {}
  };

  var SHAPES = ['circle', 'square', 'ellipse', 'pill', 'hexagon', 'blob'];

  /* پالت تازه: رنگ اول، پیش‌فرض زیبا و هماهنگ با تم */
  var PALETTE = [
    '#0e9f8f', '#6366f1', '#8b5cf6', '#e11d48', '#f97316',
    '#eab308', '#16a34a', '#0ea5e9', '#db2777', '#475569'
  ];

  /* روشن‌کردن رنگ برای گرادیان ملایم */
  function lighten(hex, amt) {
    try {
      var h = String(hex || '').replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return hex;

      var k = Math.max(0, Math.min(1, amt == null ? 0.22 : amt));
      r = Math.round(r + (255 - r) * k);
      g = Math.round(g + (255 - g) * k);
      b = Math.round(b + (255 - b) * k);

      return '#' + [r, g, b].map(function (v) {
        var t = v.toString(16);
        return t.length === 1 ? '0' + t : t;
      }).join('');
    } catch (e) { return hex; }
  }

  function cfg() {
    try {
      if (!S.d.settings.tags) S.d.settings.tags = {};
      var t = S.d.settings.tags;

      for (var k in DEFAULTS) {
        if (!DEFAULTS.hasOwnProperty(k)) continue;
        if (typeof t[k] === 'undefined') t[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
      }

      return t;
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }

  function saveCfg() {
    try { save(); } catch (e) { }
  }

  function fa(n) {
    try { return window.fa ? window.fa(n) : String(n); } catch (e) { return String(n); }
  }

  function uid() {
    try { return window.uid ? window.uid() : ('t' + Date.now() + Math.floor(Math.random() * 999)); }
    catch (e) { return 't' + Date.now(); }
  }

  /* ---------------- محاسبهٔ شمارنده ---------------- */
  function countdown(rem) {
    try {
      var jdn = window.jdnOf(rem);
      var today = window.effToday ? window.effToday() : window.todayJdn();
      var days = jdn - today;

      var hh = 9, mm = 0;
      try {
        if (typeof rem.hour === 'number') hh = rem.hour;
        if (typeof rem.minute === 'number') mm = rem.minute;
      } catch (e) { }

      if (days > 1) return fa(days) + ' روز مانده';
      if (days === 1) return 'فردا';
      if (days === 0) {
        var now = new Date();
        var target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
        var diffH = Math.round((target.getTime() - now.getTime()) / 3600000);

        if (diffH > 0) return fa(diffH) + ' ساعت مانده';
        if (diffH === 0) return 'همین حالا';
        return 'گذشته';
      }

      if (days === -1) return 'دیروز';
      return fa(Math.abs(days)) + ' روز گذشته';
    } catch (e) {
      return '';
    }
  }

  /* ---------------- متن تگ ---------------- */
  function tagText(rem, c) {
    var mode = c.textModes[rem.id] || c.textMode || 'title';

    if (mode === 'custom') {
      var ct = c.customTexts[rem.id];
      if (ct && ct.trim()) return ct.trim().slice(0, 24);
    }

    if (mode === 'summary') {
      var s = (rem.note || '').trim();
      if (s) return s.slice(0, 22);
      return (rem.title || '').slice(0, 22);
    }

    return (rem.title || 'یادآور').slice(0, 22);
  }

  /* ---------------- رنگ و شکل ---------------- */
  function tagColor(rem, c, idx) {
    return c.colors[rem.id] || PALETTE[idx % PALETTE.length] || c.defaultColor;
  }

  function tagShape(rem, c) {
    var sh = c.shapes[rem.id] || c.shape || 'circle';
    return SHAPES.indexOf(sh) >= 0 ? sh : 'circle';
  }

  function shapeCss(shape, size) {
    var s = size || 76;

    switch (shape) {
      case 'square': return 'width:' + s + 'px;height:' + s + 'px;border-radius:16px';
      case 'ellipse': return 'width:' + Math.round(s * 1.35) + 'px;height:' + Math.round(s * 0.78) + 'px;border-radius:50%';
      case 'pill': return 'width:' + Math.round(s * 1.5) + 'px;height:' + Math.round(s * 0.62) + 'px;border-radius:99px';
      case 'hexagon': return 'width:' + s + 'px;height:' + s + 'px;border-radius:22px;transform:rotate(45deg)';
      case 'blob': return 'width:' + s + 'px;height:' + s + 'px;border-radius:60% 40% 55% 45% / 45% 55% 45% 55%';
      default: return 'width:' + s + 'px;height:' + s + 'px;border-radius:50%';
    }
  }

  /* ---------------- یادآورهای فعال ---------------- */
  function activeReminders() {
    try {
      var list = (S.d.reminders || []).filter(function (r) {
        if (!r) return false;
        if (r.tagOn === true) return true;          /* تیک خورده */
        if (r.tagOn === false) return false;        /* صریحاً خاموش */
        return true;                                /* یادآورهای قدیمی: مثل قبل */
      });

      list.sort(function (a, b) {
        try { return window.jdnOf(a) - window.jdnOf(b); } catch (e) { return 0; }
      });

      return list.slice(0, 10);
    } catch (e) {
      return [];
    }
  }

  /* ---------------- باید نمایش داده شود؟ ---------------- */
  function shouldShow() {
    var c = cfg();

    if (!c.enabled) return false;
    if (c.showOn === 'none') return false;
    if (c.showOn === 'home' && S.tab !== 'home') return false;
    if (c.showOn === 'calendar') {
      var cal = document.getElementById('dateDlg');
      if (!cal || !cal.open) return false;
    }

    return true;
  }

  /* ---------------- لایه ---------------- */
  function layer() {
    var el = document.getElementById('mycTagLayer');

    if (!el) {
      el = document.createElement('div');
      el.id = 'mycTagLayer';
      el.className = 'tag-layer';
      document.body.appendChild(el);
    }

    return el;
  }

  /* ---------------- رندر ---------------- */
  var nodes = {};

  function render() {
    try {
      var el = layer();
      var c = cfg();

      if (!shouldShow()) {
        /* فقط پنهان شود؛ عناصر حفظ می‌شوند تا بازگشت بدون ساخت مجدد و بدون چشمک باشد */
        el.style.display = 'none';
        return;
      }

      el.style.display = 'block';

      var rems = activeReminders();
      var W = window.innerWidth;
      var H = window.innerHeight;
      var keep = {};

      rems.forEach(function (rem, idx) {
        if (c.hidden[rem.id]) return;
        keep[rem.id] = 1;

        var size = c.sizes[rem.id] || c.size || 76;
        var pos = c.positions[rem.id];

        if (!pos) {
          var col = idx % 2;
          var row = Math.floor(idx / 2);
          pos = { x: W - 20 - size - col * (size + 14), y: 150 + row * (size + 16) };
        }

        var shape = tagShape(rem, c);
        var color = tagColor(rem, c, idx);
        var tag = nodes[rem.id];

        /* ساخت فقط یک‌بار برای هر شناسه */
        if (!tag) {
          tag = document.createElement('div');
          tag.className = 'myc-tag shape-' + shape;
          tag.dataset.id = rem.id;
          tag.style.cssText =
            'position:fixed;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
            'gap:2px;padding:6px;cursor:grab;touch-action:none;color:#fff;font-family:inherit;text-align:center;' +
            'overflow:hidden;user-select:none;-webkit-user-select:none;' +
            'box-shadow:0 8px 22px rgba(15,23,42,.28), inset 0 0 0 1px rgba(255,255,255,.18);';

          var titleEl = document.createElement('div');
          titleEl.className = 'tag-title';
          titleEl.style.cssText = 'font-weight:900;line-height:1.35;max-width:100%;word-break:break-word';

          var cdEl = document.createElement('div');
          cdEl.className = 'tag-cd';
          cdEl.style.cssText = 'font-weight:700;opacity:.9;line-height:1.3';

          tag.append(titleEl, cdEl);
          bindDrag(tag, rem.id);
          bindTap(tag, rem.id);
          el.appendChild(tag);
          nodes[rem.id] = tag;

          /* انیمیشن ورود فقط برای بار اول */
          tag.classList.add('tag-in');
          setTimeout(function () { try { tag.classList.remove('tag-in'); } catch (e) { } }, 320);
        }

        /* به‌روزرسانی درجا و فقط در صورت تغییر */
        var left = pos.x + 'px', top = pos.y + 'px';
        if (tag.style.left !== left) tag.style.left = left;
        if (tag.style.top !== top) tag.style.top = top;

        var wantBg = 'linear-gradient(145deg, ' + lighten(color, 0.26) + ' 0%, ' + color + ' 62%, ' + color + ' 100%)';
        if (tag.style.background !== wantBg) tag.style.background = wantBg;

        if (tag.dataset.shape !== shape) {
          tag.dataset.shape = shape;
          tag.className = 'myc-tag shape-' + shape;
          tag.style.cssText = tag.style.cssText;
        }

        var op = String(c.opacity == null ? 0.92 : c.opacity);
        if (tag.style.opacity !== op) tag.style.opacity = op;

        var titleEl2 = tag.querySelector('.tag-title');
        var cdEl2 = tag.querySelector('.tag-cd');
        var fs2 = (c.fontSize || 11) + 'px';

        var txt = tagText(rem, c), cd = countdown(rem);
        if (titleEl2 && titleEl2.textContent !== txt) titleEl2.textContent = txt;
        if (cdEl2 && cdEl2.textContent !== cd) cdEl2.textContent = cd;

        if (titleEl2 && titleEl2.style.fontSize !== fs2) titleEl2.style.fontSize = fs2;
        var fs3 = Math.max(8, (c.fontSize || 11) - 2) + 'px';
        if (cdEl2 && cdEl2.style.fontSize !== fs3) cdEl2.style.fontSize = fs3;

        var rot = shape === 'hexagon' ? 'rotate(-45deg)' : '';
        if (titleEl2 && titleEl2.style.transform !== rot) titleEl2.style.transform = rot;
        if (cdEl2 && cdEl2.style.transform !== rot) cdEl2.style.transform = rot;
      });

      Object.keys(nodes).forEach(function (id) {
        if (keep[id]) return;
        try { nodes[id].remove(); } catch (e) { }
        delete nodes[id];
      });
    } catch (e) { }
  }

  /* ---------------- درگ ---------------- */
  function bindDrag(tag, id) {
    var startX = 0, startY = 0, origX = 0, origY = 0, moved = false;

    tag.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;

      tag.dataset.moved = '0';
      ev.preventDefault();
      ev.stopPropagation();

      try { tag.setPointerCapture(ev.pointerId); } catch (e) { }

      var r = tag.getBoundingClientRect();
      startX = ev.clientX;
      startY = ev.clientY;
      origX = r.left;
      origY = r.top;
      moved = false;

      tag.style.cursor = 'grabbing';
      tag.style.transition = 'none';
    });

    tag.addEventListener('pointermove', function (ev) {
      if (!tag.hasPointerCapture || !tag.hasPointerCapture(ev.pointerId)) return;

      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;

      if (Math.abs(dx) > 9 || Math.abs(dy) > 9) moved = true;

      var W = window.innerWidth;
      var H = window.innerHeight;
      var w = tag.offsetWidth;
      var h = tag.offsetHeight;

      var nx = Math.max(2, Math.min(W - w - 2, origX + dx));
      var ny = Math.max(2, Math.min(H - h - 2, origY + dy));

      tag.style.left = nx + 'px';
      tag.style.top = ny + 'px';
    });

    tag.addEventListener('pointerup', function (ev) {
      try { tag.releasePointerCapture(ev.pointerId); } catch (e) { }

      tag.style.cursor = 'grab';

      if (moved) {
        var c = cfg();
        c.positions[id] = {
          x: Math.round(parseFloat(tag.style.left) || 0),
          y: Math.round(parseFloat(tag.style.top) || 0)
        };
        saveCfg();
      }

      tag.dataset.moved = moved ? '1' : '0';
    });

    tag.addEventListener('pointercancel', function () {
      tag.style.cursor = 'grab';
    });
  }

  /* ---------------- کلیک ---------------- */
  function bindTap(tag, id) {
    tag.addEventListener('click', function (ev) {
      if (tag.dataset.moved === '1') {
        tag.dataset.moved = '0';
        return;
      }

      ev.preventDefault();
      ev.stopPropagation();

      openEditor(id);
    });
  }

  /* ---------------- پنل ویرایش تگ ---------------- */
  function openEditor(id) {
    try {
      var rem = (S.d.reminders || []).find(function (x) { return x.id === id; });
      if (!rem) return;

      var c = cfg();
      var dlg = document.getElementById('tagEditDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'tagEditDlg';
        dlg.className = 'tag-edit-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="te-hero">' +
          '  <div class="te-title" id="teTitle">ویرایش تگ</div>' +
          '  <div class="te-sub" id="teCountdown"></div>' +
          '</div>' +
          '<div class="te-body">' +
          '  <div class="te-group"><label>رنگ</label><div class="te-colors" id="teColors"></div>' +
          '    <div class="te-custom-row">' +
          '      <label class="te-custom-lbl">رنگ دلخواه' +
          '        <input type="color" id="teCustomColor" value="#0e9f8f">' +
          '      </label>' +
          '      <button type="button" class="te-btn ghost" id="teColorReset">رنگ پیش‌فرض</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="te-group"><label>شکل</label><div class="te-shapes" id="teShapes"></div></div>' +
          '  <div class="te-group"><label>متن</label>' +
          '    <select id="teTextMode">' +
          '      <option value="title">عنوان یادآور</option>' +
          '      <option value="summary">خلاصهٔ یادآور</option>' +
          '      <option value="custom">متن دلخواه</option>' +
          '    </select>' +
          '    <input id="teCustom" type="text" maxlength="24" placeholder="متن دلخواه">' +
          '  </div>' +
          '  <div class="te-group"><label>شفافیت <b id="teOpVal">۸٪</b></label>' +
          '    <input id="teOpacity" type="range" min="0" max="70" step="2">' +
          '  </div>' +
          '  <div class="te-group"><label>اندازه <b id="teSizeVal">۷۶</b></label>' +
          '    <input id="teSize" type="range" min="52" max="120" step="2">' +
          '  </div>' +
          '  <div class="te-group"><label class="te-check"><input id="teHide" type="checkbox"> نمایش نده</label></div>' +
          '</div>' +
          '<div class="te-foot">' +
          '  <button type="button" class="te-btn primary" id="teEditRem">ویرایش یادآور</button>' +
          '  <button type="button" class="te-btn" id="teHideBtn">عدم نمایش</button>' +
          '  <button type="button" class="te-btn danger" id="teDelete">حذف یادآور</button>' +
          '  <button type="button" class="te-btn" id="teClose">بستن</button>' +
          '</div>' +
          '</form>';

        document.body.appendChild(dlg);
      }

      var colorsBox = dlg.querySelector('#teColors');
      colorsBox.textContent = '';

      PALETTE.forEach(function (col) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'te-color';
        b.style.background = col;
        b.dataset.color = col;

        if ((c.colors[id] || '') === col) b.classList.add('on');
        if (c.colors[id] && PALETTE.indexOf(c.colors[id]) < 0) b.classList.remove('on');

        b.onclick = function () {
          c.colors[id] = col;
          saveCfg();
          colorsBox.querySelectorAll('.te-color').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          render();
        };

        colorsBox.appendChild(b);
      });

      /* رنگ دلخواه */
      var customColor = dlg.querySelector('#teCustomColor');
      var resetBtn = dlg.querySelector('#teColorReset');

      if (customColor) {
        var curCol = c.colors[id] || PALETTE[0];

        try {
          customColor.value = /^#[0-9a-f]{6}$/i.test(curCol) ? curCol : PALETTE[0];
        } catch (e) { }

        customColor.oninput = function () {
          c.colors[id] = customColor.value;
          saveCfg();
          colorsBox.querySelectorAll('.te-color').forEach(function (x) { x.classList.remove('on'); });
          render();
        };
      }

      if (resetBtn) {
        resetBtn.onclick = function () {
          try { delete c.colors[id]; } catch (e) { }
          saveCfg();
          if (customColor) {
            try { customColor.value = PALETTE[0]; } catch (e) { }
          }
          colorsBox.querySelectorAll('.te-color').forEach(function (x) { x.classList.remove('on'); });
          render();
          try { if (window.toast) toast('رنگ پیش‌فرض برگشت'); } catch (e) { }
        };
      }

      var shapesBox = dlg.querySelector('#teShapes');
      shapesBox.textContent = '';

      SHAPES.forEach(function (sh) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'te-shape';
        b.dataset.shape = sh;
        b.innerHTML = '<span class="shp shp-' + sh + '"></span>';

        var cur = c.shapes[id] || c.shape || 'circle';
        if (cur === sh) b.classList.add('on');

        b.onclick = function () {
          c.shapes[id] = sh;
          saveCfg();
          shapesBox.querySelectorAll('.te-shape').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          render();
        };

        shapesBox.appendChild(b);
      });

      var modeSel = dlg.querySelector('#teTextMode');
      modeSel.value = c.textModes[id] || c.textMode || 'title';

      var customInput = dlg.querySelector('#teCustom');
      customInput.value = c.customTexts[id] || '';
      customInput.style.display = modeSel.value === 'custom' ? 'block' : 'none';

      modeSel.onchange = function () {
        c.textModes[id] = modeSel.value;
        saveCfg();
        customInput.style.display = modeSel.value === 'custom' ? 'block' : 'none';
        render();
      };

      customInput.oninput = function () {
        c.customTexts[id] = customInput.value;
        saveCfg();
        render();
      };

      var op = dlg.querySelector('#teOpacity');
      var opVal = dlg.querySelector('#teOpVal');
      op.value = String(Math.round((1 - (c.opacity == null ? 0.92 : c.opacity)) * 100));
      opVal.textContent = fa(op.value) + '٪';

      op.oninput = function () {
        c.opacity = 1 - Number(op.value) / 100;
        opVal.textContent = fa(op.value) + '٪';
        saveCfg();
        render();
      };

      var sz = dlg.querySelector('#teSize');
      var szVal = dlg.querySelector('#teSizeVal');
      sz.value = c.sizes[id] || c.size || 76;
      szVal.textContent = fa(sz.value);

      sz.oninput = function () {
        c.sizes[id] = Number(sz.value);
        szVal.textContent = fa(sz.value);
        saveCfg();
        render();
      };

      var hide = dlg.querySelector('#teHide');
      hide.checked = !!c.hidden[id];

      hide.onchange = function () {
        if (hide.checked) c.hidden[id] = true;
        else delete c.hidden[id];

        saveCfg();
        render();
      };

      dlg.querySelector('#teTitle').textContent = rem.title || 'یادآور';
      dlg.querySelector('#teCountdown').textContent = countdown(rem) + ' · ' + (window.dateLabel ? window.dateLabel(rem) : '');

      dlg.querySelector('#teClose').onclick = function () { try { dlg.close(); } catch (e) { } };

      /* ویرایش خود یادآور */
      var edBtn = dlg.querySelector('#teEditRem');
      if (edBtn) {
        edBtn.onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () {
            try { if (typeof openRem === 'function') openRem(rem); } catch (e) { }
          }, 120);
        };
      }

      /* عدم نمایش شکلک روی صفحه */
      var hideBtn = dlg.querySelector('#teHideBtn');
      if (hideBtn) {
        hideBtn.onclick = function () {
          try {
            c.hidden[id] = true;
            rem.tagOn = false;
            saveCfg();
            try { save(); } catch (e) { }
            render();
            try { dlg.close(); } catch (e) { }
            toast('شکلک این یادآور پنهان شد');
          } catch (e) { }
        };
      }

      dlg.querySelector('#teDelete').onclick = function () {
        mycConfirm('این یادآور حذف شود؟', function () {
          try {
            var i = S.d.reminders.findIndex(function (x) { return x.id === id; });
            if (i >= 0) S.d.reminders.splice(i, 1);

            delete c.positions[id];
            delete c.hidden[id];
            delete c.colors[id];
            delete c.shapes[id];
            delete c.textModes[id];
            delete c.customTexts[id];
            delete c.sizes[id];

            saveCfg();
            try { scheduleNotifications(); } catch (e) { }
            try { dlg.close(); } catch (e) { }

            render();
            try { renderCal(); } catch (e) { }
            try { renderDayRem(); } catch (e) { }

            toast('یادآور حذف شد');
          } catch (e) { }
        }, null, { danger: true, title: 'حذف یادآور', yes: 'حذف کن' });
      };

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- تنظیمات کلی ---------------- */
  function openSettings() {
    try {
      var c = cfg();
      var dlg = document.getElementById('tagSettingsDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'tagSettingsDlg';
        dlg.className = 'tag-edit-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="te-hero"><div class="te-title">تنظیمات تگ‌ها</div><div class="te-sub">نمایش و ظاهر تگ‌های یادآور</div></div>' +
          '<div class="te-body">' +
          '  <div class="te-group"><label class="te-check"><input id="tsEnabled" type="checkbox"> نمایش تگ‌ها</label></div>' +
          '  <div class="te-group"><label>نمایش در</label>' +
          '    <select id="tsShowOn">' +
          '      <option value="all">همهٔ صفحه‌ها</option>' +
          '      <option value="home">فقط صفحهٔ اصلی</option>' +
          '      <option value="calendar">فقط تقویم</option>' +
          '      <option value="none">هیچ‌کجا</option>' +
          '    </select>' +
          '  </div>' +
          '  <div class="te-group"><label>شکل پیش‌فرض</label><div class="te-shapes" id="tsShapes"></div></div>' +
          '  <div class="te-group"><label>متن پیش‌فرض</label>' +
          '    <select id="tsTextMode">' +
          '      <option value="title">عنوان</option>' +
          '      <option value="summary">خلاصه</option>' +
          '      <option value="custom">متن دلخواه</option>' +
          '    </select>' +
          '  </div>' +
          '  <div class="te-group"><label>شفافیت <b id="tsOpVal">۸٪</b></label><input id="tsOpacity" type="range" min="0" max="70" step="2"></div>' +
          '  <div class="te-group"><label>اندازه <b id="tsSizeVal">۷۶</b></label><input id="tsSize" type="range" min="52" max="120" step="2"></div>' +
          '  <div class="te-group">' +
          '    <label>دکمهٔ «ثبت یادآوری»</label>' +
          '    <label class="te-check"><input id="tsQaOn" type="checkbox"> نمایش دکمهٔ + روی صفحه</label>' +
          '    <button type="button" class="te-btn" id="tsQaEdit" style="margin-top:8px;width:100%">ویرایش دکمه (اندازه، شکل، رنگ، شفافیت)</button>' +
          '  </div>' +
          '</div>' +
          '<div class="te-foot">' +
          '  <button type="button" class="te-btn" id="tsReset">بازنشانی موقعیت‌ها</button>' +
          '  <button type="button" class="te-btn" id="tsClose">بستن</button>' +
          '</div>' +
          '</form>';
        document.body.appendChild(dlg);
      }

      var en = dlg.querySelector('#tsEnabled');
      en.checked = !!c.enabled;
      en.onchange = function () { c.enabled = en.checked; saveCfg(); render(); };

      var so = dlg.querySelector('#tsShowOn');
      so.value = c.showOn || 'all';
      so.onchange = function () { c.showOn = so.value; saveCfg(); render(); };

      var shapesBox = dlg.querySelector('#tsShapes');
      shapesBox.textContent = '';

      SHAPES.forEach(function (sh) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'te-shape';
        b.innerHTML = '<span class="shp shp-' + sh + '"></span>';
        if ((c.shape || 'circle') === sh) b.classList.add('on');

        b.onclick = function () {
          c.shape = sh;
          saveCfg();
          shapesBox.querySelectorAll('.te-shape').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          render();
        };

        shapesBox.appendChild(b);
      });

      var tm = dlg.querySelector('#tsTextMode');
      tm.value = c.textMode || 'title';
      tm.onchange = function () { c.textMode = tm.value; saveCfg(); render(); };

      var op = dlg.querySelector('#tsOpacity');
      var opVal = dlg.querySelector('#tsOpVal');
      op.value = String(Math.round((1 - (c.opacity == null ? 0.92 : c.opacity)) * 100));
      opVal.textContent = fa(op.value) + '٪';
      op.oninput = function () { c.opacity = 1 - Number(op.value) / 100; opVal.textContent = fa(op.value) + '٪'; saveCfg(); render(); };

      var sz = dlg.querySelector('#tsSize');
      var szVal = dlg.querySelector('#tsSizeVal');
      sz.value = c.size || 76;
      szVal.textContent = fa(sz.value);
      sz.oninput = function () { c.size = Number(sz.value); szVal.textContent = fa(sz.value); saveCfg(); render(); };

      dlg.querySelector('#tsReset').onclick = function () {
        c.positions = {};
        saveCfg();
        render();
        toast('موقعیت تگ‌ها بازنشانی شد');
      };

      dlg.querySelector('#tsClose').onclick = function () { try { dlg.close(); } catch (e) { } };

      /* دکمهٔ + (quickadd.js) */
      var qaOn = dlg.querySelector('#tsQaOn');
      var qaEdit = dlg.querySelector('#tsQaEdit');

      if (qaOn) {
        try {
          qaOn.checked = !(S.d.settings.quickAdd && S.d.settings.quickAdd.on === false);
        } catch (e) { qaOn.checked = true; }

        qaOn.onchange = function () {
          try {
            if (!S.d.settings.quickAdd) S.d.settings.quickAdd = {};
            S.d.settings.quickAdd.on = qaOn.checked;
            saveCfg();
            if (window.MYC_QUICKADD) window.MYC_QUICKADD.refresh();
          } catch (e) { }
        };
      }

      if (qaEdit) {
        qaEdit.onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () {
            try { if (window.MYC_QUICKADD) window.MYC_QUICKADD.edit(); } catch (e) { }
          }, 140);
        };
      }

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- هوک رندر ---------------- */
  var t = null;

  function schedule() {
    if (t) clearTimeout(t);
    t = setTimeout(render, 120);
  }

  function hook() {
    /* عمداً رندر اپ را دور نمی‌زنیم؛ وگرنه هر رندر اپ یک رندر تازه
       برنامه‌ریزی می‌کند و صفحه در حلقهٔ بی‌پایان می‌افتد.
       تگ‌ها با تایمر سبک پایین به‌روز می‌شوند. */
    return false;
  }

  window.MYC_TAGS = {
    render: render,
    refresh: render,
    settings: openSettings,
    editor: openEditor,
    config: cfg
  };

  hook();
  setInterval(function () { hook(); schedule(); }, 2000);

  setTimeout(function () { hook(); render(); }, 1200);

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);

  try {
    document.addEventListener('click', function () { setTimeout(render, 60); }, true);
  } catch (e) { }
})();
