/* ============================================================
   MyC — راهنمای نرم‌افزار
   شکلک شناور راهنما: جابه‌جایی با انگشت، رنگ/اندازه/شکل/شفافیت،
   انتخاب صفحه‌ها، پنهان‌کردن، و سه بخش:
   ۱) راهنمای کلی  ۲) راهنمای همین صفحه  ۳) راهنمای تعاملی هوشمند
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    on: true,
    x: null,
    y: null,
    size: 48,
    plus: 100,
    opacity: 92,
    shape: 'circle',
    color: '#7c3aed',
    plusColor: '#ffffff',
    all: true,
    home: true,
    calendar: true
  };

  var SHAPES = [['circle', 'دایره'], ['ellipse', 'بیضی'], ['square', 'مربع'], ['pill', 'مستطیل']];
  var COLORS = ['#7c3aed', '#4f46e5', '#0891b2', '#0f766e', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#475569', '#0b1220'];
  var PLUS = ['#ffffff', '#0b1220', '#fde68a', '#e0e7ff'];

  var btn = null, badge = null, drag = null, lastShow = null, interact = false;

  function fa(n) { try { return window.fa ? window.fa(n) : String(n); } catch (e) { return String(n); } }

  function cfg() {
    try {
      if (!S.d.settings.helpFab) S.d.settings.helpFab = {};
      var q = S.d.settings.helpFab;
      for (var k in DEFAULTS) {
        if (!DEFAULTS.hasOwnProperty(k)) continue;
        if (typeof q[k] === 'undefined') q[k] = DEFAULTS[k];
      }
      if (q.v !== 2) { q.v = 2; q.x = null; q.y = null; }

      return q;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULTS)); }
  }

  function saveCfg() { try { save(); } catch (e) { } }

  function dims(c) {
    var s = Math.max(34, Math.min(80, Number(c.size) || 48));
    switch (c.shape) {
      case 'ellipse': return { w: Math.round(s * 1.25), h: Math.round(s * 0.8), r: '50%' };
      case 'square': return { w: s, h: s, r: '16px' };
      case 'pill': return { w: Math.round(s * 1.45), h: Math.round(s * 0.64), r: '999px' };
      default: return { w: s, h: s, r: '50%' };
    }
  }

  /* ضریب بزرگ‌نمایی صفحه؛ مختصات ذخیره‌شده «چشمی» هستند و باید تقسیم شوند */
  function Z() {
    try {
      var z = parseFloat(getComputedStyle(document.documentElement).zoom);
      return (isFinite(z) && z > 0) ? z : 1;
    } catch (e) { return 1; }
  }

  function setXY(vx, vy) {
    if (!btn) return;
    var z = Z();
    btn.style.left = (vx / z) + 'px';
    btn.style.top = (vy / z) + 'px';
  }

  function getXY() {
    var z = Z();
    var r = btn.getBoundingClientRect();
    return { x: r.left * z, y: r.top * z };
  }

  function viewW() { return window.innerWidth / Z(); }
  function viewH() { return window.innerHeight / Z(); }

  function defaultPos(c) {
    var d = dims(c);
    return { x: 16, y: 215 };
  }

  function clampPos(c, p) {
    var d = dims(c);
    var maxX = Math.max(4, window.innerWidth - d.w - 4);
    var maxY = Math.max(100, window.innerHeight - d.h - 60);

    var x = (p && p.x != null && isFinite(Number(p.x))) ? Number(p.x) : 16;
    var y = (p && p.y != null && isFinite(Number(p.y))) ? Number(p.y) : 215;

    return {
      x: Math.round(Math.max(4, Math.min(maxX, x))),
      y: Math.round(Math.max(100, Math.min(maxY, y)))
    };
  }

  /* ---------------- محتوای راهنما ---------------- */
  var GENERAL = [
    ['🧾', 'ثبت تراکنش', 'با دکمهٔ + پایین صفحه، هزینه یا درآمد را با مبلغ، دسته، تاریخ و توضیح ثبت کن. همهٔ تراکنش‌ها در تب «تراکنش‌ها» دسته‌بندی می‌شوند.'],
    ['📑', 'تعهدات', 'چک، قسط، طلب و بدهی و یادآوری‌ها اینجا هستند. هر کدام تاریخ سررسیدشان را دارند و در «رویدادهای پیش رو» دیده می‌شوند.'],
    ['📝', 'یادداشت‌ها', 'یادداشت بنویس، عکس یا PDF پیوست کن و برایش یادآور بگذار. خروجی PDF و JPG هم می‌گیری.'],
    ['📊', 'گزارش هوشمند', 'نمودار ماهانه و سالانه، مقایسهٔ دوره‌ها و جمع درآمد و هزینه؛ با دکمهٔ «صادر کردن گزارش» هم می‌توانی خروجی بگیری.'],
    ['🕌', 'اوقات شرعی و تقویم', 'اوقات شرعی افق انتخابی‌ات همیشه بالای صفحهٔ اصلی است؛ تقویم جلالی با مناسبت‌ها و روزهای تعطیل.'],
    ['🎯', 'شکلک‌های شناور', 'دکمهٔ + برای یادآوری سریع و همین شکلک راهنما را می‌توانی هرجا خواستی ببری، رنگ و اندازه‌اش را عوض کنی یا پنهانش کنی.']
  ];

  var PAGES = {
    home: ['خانه', [
      ['📅', 'کارت تاریخ', 'تاریخ امروز، هفتهٔ جاری و مناسبت‌ها. روی هر روز بزنی، آن روز در تقویم باز می‌شود.'],
      ['🎵', 'فال حافظ، صفحهٔ قرآن، استخاره', 'هر کدام با یک لمس باز می‌شوند؛ نتیجه قابل اشتراک‌گذاری است.'],
      ['🎯', 'دایره‌های روزها', 'تعهدهای امروز، فردا، ۲ تا ۳ روز و ۴ تا ۵ روز آینده را یک‌جا نشان می‌دهد.'],
      ['🕌', 'اوقات شرعی', 'وقت بعدی و شمارش معکوس؛ با لمس آن، پنجرهٔ کامل اوقات شرعی باز می‌شود.'],
      ['☆', 'رویدادهای پیش رو', 'خلاصهٔ همهٔ چک‌ها، اقساط و یادآورهای نزدیک در یک منو.']
    ]],
    tx: ['تراکنش‌ها', [
      ['➕', 'ثبت تازه', 'دکمهٔ + پایین صفحه یک هزینه یا درآمد تازه اضافه می‌کند.'],
      ['🔎', 'جستجو و فیلتر', 'با نوار جستجو بر اساس دسته، مبلغ، توضیح یا تاریخ جستجو کن؛ فیلترها هم بالای فهرست هستند.'],
      ['📈', 'خلاصهٔ ماه', 'بالای صفحه جمع درآمد، هزینه و ماندهٔ همین ماه آمده است.']
    ]],
    obl: ['تعهدات', [
      ['🧾', 'چک‌ها', 'چک‌های صادره و دریافتی با تاریخ سررسید و وضعیت پرداخت.'],
      ['🏦', 'اقساط', 'هر وام را با تعداد اقساط ثبت کن؛ برنامهٔ پرداخت خودکار ساخته می‌شود.'],
      ['🤝', 'طلب و بدهی', 'پول‌هایی که باید بگیری یا بدهی را با شخص و تاریخ ثبت کن.'],
      ['⏰', 'یادآوری‌ها', 'یادآورها با تاریخ و ساعت، همراه با اعلان.']
    ]],
    notes: ['یادداشت‌ها', [
      ['✍️', 'یادداشت تازه', 'عنوان و متن بنویس؛ می‌توانی عکس یا PDF هم اضافه کنی.'],
      ['🔔', 'یادآور برای یادداشت', 'برای هر یادداشت یک زمان یادآوری بگذار.'],
      ['📤', 'خروجی', 'هر یادداشت را می‌شود PDF یا JPG گرفت و ایمیل/اشتراک کرد.']
    ]],
    report: ['گزارش', [
      ['📊', 'نوع گزارش', 'بین «گزارش» و «مقایسه» جابه‌جا شو؛ دوره را ماهانه یا سالانه انتخاب کن.'],
      ['📅', 'دوره', 'ماه و سال یا بازهٔ دلخواه را انتخاب کن تا نمودار همان دوره ساخته شود.'],
      ['📤', 'صادر کردن', 'با دکمهٔ «صادر کردن گزارش» خروجی PDF یا تصویر بگیر.']
    ]]
  };

  var DICT = {
    fab: ['افزودن', 'برای ثبت تراکنش، چک، قسط، یادداشت یا یادآور تازه؛ بسته به صفحه‌ای که هستی، فرم مناسب همان بخش باز می‌شود.'],
    qaFab: ['ثبت یادآوری سریع', 'پنجرهٔ «ثبت یادآوری» را باز می‌کند: یادآور تازه، ویرایش ظاهر دکمه و بستن.'],
    helpFab: ['راهنمای نرم‌افزار', 'همین دکمه: راهنمای کلی، راهنمای صفحه‌ای که هستی و راهنمای تعاملی.'],
    lockBtn: ['قفل ورود', 'با یک لمس، پرسیدن رمز در شروع برنامه را روشن یا خاموش می‌کند و پیام تأیید نشان می‌دهد.'],
    settingsBtn: ['تنظیمات', 'تم، فونت، پشتیبان‌گیری، رمز و ظاهر برنامه از اینجا تنظیم می‌شود.'],
    prayerCard: ['اوقات شرعی', 'وقت بعدی نماز و اوقات امروز افق انتخابی. با لمس آن، پنجرهٔ کامل با نمودار خورشید، قبله‌نما و آموزش باز می‌شود.'],
    srCardHost: ['گزارش هوشمند', 'نمودار و اعداد همان دوره. برای جزئیات بیشتر روی هر بخش بزن.'],
    'nav': ['نوار پایین', 'پنج بخش اصلی: خانه، تراکنش‌ها، تعهدات، یادداشت‌ها و گزارش.']
  };

  /* ---------------- ساخت دکمه ---------------- */
  function build() {
    if (btn) return btn;

    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'helpFab';
    btn.className = 'help-fab';
    btn.setAttribute('aria-label', 'راهنمای نرم‌افزار');

    var g = document.createElement('span');
    g.className = 'help-glyph';
    g.textContent = '؟';

    badge = document.createElement('span');
    badge.className = 'help-badge';
    badge.textContent = '';
    badge.style.display = 'none';

    btn.append(g, badge);
    document.body.appendChild(btn);

    bindDrag();
    btn.addEventListener('click', onTap);

    return btn;
  }

  function iconText() {
    return interact ? '◎' : '؟';
  }

  function style() {
    var c = cfg();
    if (!btn) return;
    var d = dims(c);

    btn.style.width = d.w + 'px';
    btn.style.height = d.h + 'px';
    btn.style.borderRadius = d.r;
    btn.style.opacity = String(Math.max(0.3, Math.min(1, (Number(c.opacity) || 92) / 100)));
    btn.style.background = 'linear-gradient(140deg,' + c.color + ',color-mix(in srgb,' + c.color + ' 60%,#000))';
    btn.style.boxShadow = '0 10px 24px color-mix(in srgb,' + c.color + ' 40%,transparent), 0 0 0 4px color-mix(in srgb,' + c.color + ' 13%,transparent)';

    var g = btn.querySelector('.help-glyph');
    if (g) {
      g.style.color = c.plusColor;
      g.style.fontSize = Math.round(d.h * 0.52 * (Math.max(50, Math.min(140, Number(c.plus) || 100)) / 100)) + 'px';
    }

    btn.classList.toggle('is-interact', !!interact);
  }

  function place() {
    var c = cfg();
    var p = clampPos(c, { x: c.x, y: c.y });
    if (!btn) return;
    var __r = (btn.style.right || '') + '|' + (btn.style.bottom || '');
    var __w = p.x + 'px|' + p.y + 'px';
    if (__r !== __w) {
      btn.style.left = 'auto';
      btn.style.top = 'auto';
      btn.style.right = p.x + 'px';
      btn.style.bottom = p.y + 'px';
    }

    /* اصلاح اگر دکمه از کادر صفحه بیرون زد */
    try {
      var r = btn.getBoundingClientRect();
      var W = window.innerWidth, H = window.innerHeight;
      var fx = 0, fy = 0;

      if (r.left < 6) fx = r.left - 6;
      else if (r.right > W - 6) fx = r.right - (W - 6);

      if (r.top < 6) fy = r.top - 6;
      else if (r.bottom > H - 6) fy = r.bottom - (H - 6);

      if (fx || fy) {
        c.x = Math.max(6, Math.min(W - r.width - 6, p.x + fx));
        c.y = Math.max(6, Math.min(H - r.height - 6, p.y + fy));
        saveCfg();
        btn.style.right = c.x + 'px';
        btn.style.bottom = c.y + 'px';
      }
    } catch (e) { }

    /* پرهیز از هم‌پوشانی: از موقعیت پایه محاسبه و فقط در صورت تغییر اعمال شود */
    try {
      var baseY = p.y;
      var blockers = ['fab', 'qaFab', 'globalBack'];
      var nav = document.querySelector('.nav');
      var chosen = baseY;
      for (var g = 0; g < 6; g++) {
        var testY = baseY + g * 56;
        var rr = { left: innerWidth - (parseFloat(btn.style.right) || 0) - btn.offsetWidth, right: innerWidth - (parseFloat(btn.style.right) || 0),
                   top: innerHeight - testY - btn.offsetHeight, bottom: innerHeight - testY };
        var hit = false;
        blockers.forEach(function (id) {
          var el2 = document.getElementById(id);
          if (!el2 || getComputedStyle(el2).display === 'none') return;
          var b2 = el2.getBoundingClientRect();
          var ix = Math.max(0, Math.min(rr.right, b2.right) - Math.max(rr.left, b2.left));
          var iy = Math.max(0, Math.min(rr.bottom, b2.bottom) - Math.max(rr.top, b2.top));
          if (ix * iy > 4) hit = true;
        });
        if (nav) {
          var nr = nav.getBoundingClientRect();
          var nx = Math.max(0, Math.min(rr.right, nr.right) - Math.max(rr.left, nr.left));
          var ny = Math.max(0, Math.min(rr.bottom, nr.top) - Math.max(rr.top, nr.top));
          if (nx * ny > 0) hit = true;
        }
        if (!hit) { chosen = testY; break; }
        chosen = testY;
      }
      var want = chosen + 'px';
      if (btn.style.bottom !== want) btn.style.bottom = want;
    } catch (e) { }
  }

  function anyDialog() {
    try {
      var list = document.querySelectorAll('dialog[open]');
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== 'helpCenterDlg' && list[i].id !== 'helpMsgDlg') return true;
      }
      return false;
    } catch (e) { return false; }
  }

  function visible() {
    var c = cfg();
    if (!c.on) return false;
    try {
      var lock = document.getElementById('lock');
      if (lock && !lock.classList.contains('hide')) return false;
    } catch (e) { }
    if (anyDialog()) return false;

    var cal = document.getElementById('dateDlg');
    if (cal && cal.open) return !!c.calendar;

    if (c.all) return true;
    if (S && S.tab === 'home' && c.home) return true;
    return false;
  }

  /* فاصلهٔ ایمن از دکمهٔ «+» تا لمس اشتباهی، راهنما را باز نکند */
  function avoidPlus() {
    try {
      var qa = document.getElementById('qaFab');
      if (!btn || !qa) return;

      var q = qa.getBoundingClientRect();
      if (!q.width) return;

      var gap = 26;

      function clashOf(r) {
        if (!r || !r.width) return true;
        return !(r.right + gap < q.left || q.right + gap < r.left ||
                 r.bottom + gap < q.top || q.bottom + gap < r.top);
      }

      var mine = btn.getBoundingClientRect();
      if (!clashOf(mine)) return;

      /* انتقال به بالا-چپ، دور از دکمهٔ + */
      var bw = mine.width || 48;
      var c = cfg();

      c.x = Math.max(6, window.innerWidth - bw - 20);   /* offset راست */
      c.y = 150;                                        /* offset پایین */
      saveCfg();
      place();

      mine = btn.getBoundingClientRect();
      if (clashOf(mine)) {
        c.x = 6;
        c.y = 150;
        saveCfg();
        place();
      }
    } catch (e) { }
  }

  function sync() {
    try {
      var c = cfg();
      build();
      var __sig = JSON.stringify(c) + '|' + window.innerWidth + 'x' + window.innerHeight;
      var __changed = (__sig !== window.__helpSig);
      if (__changed) { window.__helpSig = __sig; style(); if (!drag) avoidPlus(); }

      var show = visible();
      if (show !== lastShow) {
        btn.style.display = show ? 'grid' : 'none';
        lastShow = show;
      }
      if (!drag && __changed) avoidPlus();
      if (show && !drag && __changed) place();

      var g = btn.querySelector('.help-glyph');
      if (g && g.textContent !== iconText()) g.textContent = iconText();
    } catch (e) { }
  }

  /* ---------------- درگ ---------------- */
  function bindDrag() {
    var startX = 0, startY = 0, or = 0, ob = 0;

    btn.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;

      try { btn.setPointerCapture(ev.pointerId); } catch (e) { }

      var cs = getComputedStyle(btn);
      startX = ev.clientX;
      startY = ev.clientY;
      or = parseFloat(cs.right);
      ob = parseFloat(cs.bottom);
      if (!isFinite(or)) or = 16;
      if (!isFinite(ob)) ob = 150;

      drag = { moved: false, id: ev.pointerId, r: Math.round(or), b: Math.round(ob) };

      btn.classList.add('dragging');
      btn.style.transition = 'none';
      ev.preventDefault();
    });

    btn.addEventListener('pointermove', function (ev) {
      if (!drag || drag.id !== ev.pointerId) return;

      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) drag.moved = true;

      var c = cfg();
      var d = dims(c);
      var maxX = Math.max(4, window.innerWidth - d.w - 4);
      var maxY = Math.max(100, window.innerHeight - d.h - 60);

      var r = Math.max(4, Math.min(maxX, or - dx));
      var b = Math.max(100, Math.min(maxY, ob - dy));

      drag.r = Math.round(r);
      drag.b = Math.round(b);

      btn.style.left = 'auto';
      btn.style.top = 'auto';
      btn.style.right = drag.r + 'px';
      btn.style.bottom = drag.b + 'px';

      ev.preventDefault();
    });

    function end(ev) {
      if (!drag || drag.id !== ev.pointerId) return;

      try { btn.releasePointerCapture(ev.pointerId); } catch (e) { }

      btn.classList.remove('dragging');
      btn.style.transition = '';

      if (drag.moved && (Math.abs(drag.r - or) + Math.abs(drag.b - ob) > 1)) {
        var c = cfg();
        c.x = drag.r;
        c.y = drag.b;
        saveCfg();
        btn.dataset.moved = '1';
        setTimeout(function () { btn.dataset.moved = ''; }, 80);
      }

      drag = null;
    }

    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
  }

  function onTap(ev) {
    if (btn && btn.dataset.moved === '1') { ev.preventDefault(); return; }
    ev.preventDefault();
    ev.stopPropagation();
    open();
  }

  /* ---------------- پنجرهٔ راهنما ---------------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }

  function open() {
    try {
      var dlg = document.getElementById('helpCenterDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'helpCenterDlg';
        dlg.className = 'hp-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="hp-x" id="hpX" aria-label="بستن">✕</button>' +
          '<div class="hp-scroll">' +
          '  <div class="hp-hero">' +
          '    <div class="hp-hero-ico">؟</div>' +
          '    <div class="hp-hero-t">راهنمای MyC</div>' +
          '    <div class="hp-hero-s" id="hpHeroSub">همه‌چیز دربارهٔ این صفحه و برنامه</div>' +
          '  </div>' +
          '  <div class="hp-tabs" id="hpTabs">' +
          '    <button type="button" data-hp="general" class="on">راهنمای کلی</button>' +
          '    <button type="button" data-hp="page">این صفحه</button>' +
          '    <button type="button" data-hp="live">تعاملی</button>' +
          '  </div>' +
          '  <div class="hp-body" id="hpBody"></div>' +
          '  <div class="hp-edit">' +
          '    <button type="button" class="hp-editbtn" id="hpEditBtn">⚙️ ویرایش شکلک راهنما</button>' +
          '  </div>' +
          '</div>' +
          '<div class="hp-foot"><button type="button" class="hp-ok" id="hpOk">باشه، فهمیدم</button></div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#hpX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#hpOk').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#hpEditBtn').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(openEditor, 120);
        };

        dlg.querySelector('#hpTabs').addEventListener('click', function (ev) {
          var b = ev.target.closest('button[data-hp]');
          if (!b) return;
          setTab(b.dataset.hp);
        });
      }

      paint();
      setTab('general');

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* =========================================================
     راهنمای هر پنجره (شامل پنجره‌های تودرتو)
     ========================================================= */
  var DLG_TITLES = {
    settingsDlg: 'تنظیمات',
    remDlg: 'یادآور',
    chqDlg: 'چک',
    txDlg: 'تراکنش',
    loanDlg: 'قسط/وام',
    instDlg: 'قسط',
    accDlg: 'طلب و بدهی',
    dateDlg: 'تقویم و تاریخ',
    prayerDlg: 'اوقات شرعی',
    adhanDlg: 'پخش اذان',
    aboutDlg: 'دربارهٔ برنامه',
    helpDlg: 'راهنما',
    licDlg: 'پیام',
    mycConfirmDlg: 'تأیید',
    backupDlg: 'پشتیبان‌گیری',
    restoreDlg: 'بازیابی',
    renewDlg: 'تمدید',
    svcDlg: 'خدمات',
    occDlg: 'مناسبت‌ها',
    remListDlg: 'یادآوری‌ها',
    qaActiveDlg: 'یادآوری‌های فعال',
    qaRemListDlg: 'یادآوری‌ها',
    adhanPickDlg: 'انتخاب گوینده',
    cropDlg: 'برش تصویر',
    imgDlg: 'تصویر',
    ringDlg: 'دایرهٔ امروز',
    dayDlg: 'روز',
    falDlg: 'فال حافظ',
    ayahDlg: 'آیه',
    creatorDlg: 'دربارهٔ سازنده',
    dateSearch: 'جستجوی تاریخ',
    noteRemindDlg: 'یادآوری یادداشت',
    sideDlg: 'منو'
  };

  function niceDlgTitle(dlg) {
    try {
      if (!dlg) return 'این پنجره';
      var t = dlg.querySelector('h2, .hp-hero-t, .pr-htitle, .rn-title, .qal-ttx b, .qr-title');
      if (t && t.textContent && t.textContent.trim()) return t.textContent.trim();
      if (dlg.id && DLG_TITLES[dlg.id]) return DLG_TITLES[dlg.id];
      return 'این پنجره';
    } catch (e) { return 'این پنجره'; }
  }

  function labelOf(el2) {
    try {
      if (!el2) return '';

      var a = el2.getAttribute('aria-label');
      if (a) return a.trim();

      var ph = el2.getAttribute('placeholder');
      var t = (el2.textContent || '').replace(/\s+/g, ' ').trim();

      var lab = el2.closest('label');
      if (lab) {
        try {
          var clone = lab.cloneNode(true);
          clone.querySelectorAll('input, select, textarea, option, button, .rem-ico-prev, .dhb-glyph').forEach(function (n) { n.remove(); });
          var clean = (clone.textContent || '').replace(/\s+/g, ' ').trim();
          if (clean) return clean.slice(0, 46);
        } catch (e) { }
      }

      /* والد: متن بدون گزینه‌ها (مثل ردیف ساعت/دقیقه) */
      try {
        var par = el2.parentElement;
        if (par) {
          var pc = par.cloneNode(true);
          pc.querySelectorAll('input, select, textarea, option, button').forEach(function (n) { n.remove(); });
          var pt = (pc.textContent || '').replace(/\s+/g, ' ').trim();
          if (pt && !/^[\d۰-۹\s]+$/.test(pt)) return pt.slice(0, 40);
        }
      } catch (e) { }

      if (t && !/^[\d۰-۹\s]+$/.test(t)) return t.slice(0, 40);
      if (ph) return ph.slice(0, 40);

      if (el2.id) {
        var forLab = document.querySelector('label[for="' + el2.id + '"]');
        if (forLab) return (forLab.textContent || '').trim().slice(0, 46);
      }

      return '';
    } catch (e) { return ''; }
  }

  /* اقلام راهنما برای یک پنجره: اول داده‌های ثبت‌شده، بعد تولید خودکار */
  function itemsForDlg(dlg) {
    var out = [];

    try {
      dlg.querySelectorAll('[data-h-t]').forEach(function (x) {
        var t = x.getAttribute('data-h-t');
        var d = x.getAttribute('data-h-d');
        if (t && t.trim()) out.push(['◈', t.trim(), (d || '').trim()]);
      });
    } catch (e) { }

    if (out.length) return out;

    /* تولید خودکار از کنترل‌های قابل‌مشاهده */
    var ctrls = [];
    try {
      ctrls = Array.prototype.slice.call(
        dlg.querySelectorAll('button, input:not([type="hidden"]), select, textarea')
      ).filter(function (x) {
        try { return x.offsetParent !== null && !x.disabled; } catch (e) { return false; }
      }).slice(0, 14);
    } catch (e) { }

    ctrls.forEach(function (x) {
      var l = labelOf(x);
      if (!l) return;

      var kind = x.tagName === 'SELECT' ? 'فهرست انتخاب' :
        (x.type === 'checkbox' ? 'کلید روشن/خاموش' :
        (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA' ? 'کادر نوشتن' : 'دکمه'));

      var hint = '';

      if (x.type === 'checkbox') hint = 'برای روشن یا خاموش‌کردن همین گزینه بزن.';
      else if (x.tagName === 'SELECT') hint = 'با زدن روی آن، گزینه‌های موجود باز می‌شود و یکی را انتخاب کن.';
      else if (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA') hint = 'مقدار لازم را همین‌جا بنویس یا انتخاب کن.';
      else hint = 'این دکمه همین عمل را انجام می‌دهد؛ اگر نمی‌خواهی، منصرف شو.';

      if (!/^[\d۰-۹\s]+$/.test(l)) {
        var dup = false;
        for (var i = 0; i < out.length; i++) {
          if (out[i][1] === l) { dup = true; break; }
        }
        if (!dup) out.push(['•', l, kind + ' — ' + hint]);
      }
    });

    return out.slice(0, 10);
  }

  function topDialog() {
    try {
      var list = Array.prototype.slice.call(document.querySelectorAll('dialog[open]'));
      list = list.filter(function (d) { return d.id !== 'helpCenterDlg' && d.id !== 'helpMsgDlg'; });
      return list.length ? list[list.length - 1] : null;
    } catch (e) { return null; }
  }

  function setTab(name) {
    try {
      var dlg = document.getElementById('helpCenterDlg');
      if (!dlg) return;

      dlg.querySelectorAll('#hpTabs button').forEach(function (b) {
        b.classList.toggle('on', b.dataset.hp === name);
      });

      var body = dlg.querySelector('#hpBody');
      body.textContent = '';

      if (name === 'general') {
        GENERAL.forEach(function (x) {
          var card = el('div', 'hp-card');
          var ic = el('div', 'hp-card-ico', x[0]);
          var tx = el('div', 'hp-card-tx');
          tx.append(el('b', null, x[1]), el('p', null, x[2]));
          card.append(ic, tx);
          body.appendChild(card);
        });
      } else if (name === 'page') {
        var dCtx = topDialog();

        if (dCtx) {
          var dTitle = niceDlgTitle(dCtx);
          var dHead = el('div', 'hp-pagetag', 'راهنمای پنجرهٔ «' + dTitle + '»');
          body.appendChild(dHead);

          var dItems = itemsForDlg(dCtx);

          if (!dItems.length) {
            dItems = [['◈', dTitle, 'این پنجره برای ثبت و ویرایش همین بخش است؛ فیلدها را به‌ترتیب پر کن و در پایان «ذخیره» را بزن.']];
          }

          dItems.forEach(function (x) {
            var card = el('div', 'hp-card');
            var ic = el('div', 'hp-card-ico', x[0]);
            var tx = el('div', 'hp-card-tx');
            tx.append(el('b', null, x[1]), el('p', null, x[2]));
            card.append(ic, tx);
            body.appendChild(card);
          });

          var dTip = el('div', 'hp-tip', 'هیچ موردی اجباری نیست مگر همان‌هایی که با ستاره مشخص شده‌اند؛ تاریخ و ساعت پیش‌فرض خودشان پر هستند.');
          body.appendChild(dTip);
          return;
        }

        var tab = (S && S.tab) ? S.tab : 'home';
        var info = PAGES[tab] || PAGES.home;

        var head = el('div', 'hp-pagetag', 'راهنمای صفحهٔ «' + info[0] + '»');
        body.appendChild(head);

        info[1].forEach(function (x) {
          var card = el('div', 'hp-card');
          var ic = el('div', 'hp-card-ico', x[0]);
          var tx = el('div', 'hp-card-tx');
          tx.append(el('b', null, x[1]), el('p', null, x[2]));
          card.append(ic, tx);
          body.appendChild(card);
        });

        var tip = el('div', 'hp-tip', 'برای توضیح هر دکمه، سربرگ «تعاملی» را بزن و بعد روی همان دکمه بزن.');
        body.appendChild(tip);
      } else {
        var box = el('div', 'hp-live');
        box.append(
          el('div', 'hp-live-ico', '◎'),
          el('div', 'hp-live-t', 'راهنمای تعاملی'),
          el('div', 'hp-live-s', 'حالا هر دکمه یا منویی را لمس کنی، همان‌جا توضیحش را می‌بینی. برای خروج، دکمهٔ «پایان راهنما» پایین صفحه.')
        );

        var go = el('button', 'hp-live-go', 'شروع راهنمای تعاملی');
        go.type = 'button';
        go.onclick = function () {
          try { dlgUserClosed = true; document.getElementById('helpCenterDlg').close(); } catch (e) { }
          setTimeout(function () { startInteractive(); }, 160);
        };
        box.appendChild(go);
        body.appendChild(box);
      }
    } catch (e) { }
  }

  var dlgUserClosed = false;

  function paint() {
    try {
      var dlg = document.getElementById('helpCenterDlg');
      if (!dlg) return;
      var dCtx = topDialog();
      if (dCtx) {
        dlg.querySelector('#hpHeroSub').textContent = 'راهنمای پنجرهٔ «' + niceDlgTitle(dCtx) + '»';
      } else {
        var tab = (S && S.tab) ? S.tab : 'home';
        var nm = (PAGES[tab] || PAGES.home)[0];
        dlg.querySelector('#hpHeroSub').textContent = 'صفحهٔ فعلی: ' + nm;
      }
    } catch (e) { }
  }

  /* ---------------- راهنمای تعاملی ---------------- */
  function startInteractive() {
    if (interact) return;
    interact = true;
    try { annotate(); } catch (e) { }
    sync();

    var bar = document.getElementById('helpBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'helpBar';
      bar.className = 'help-bar';
      bar.innerHTML = '<span>◎ راهنمای تعاملی فعال است — روی هر دکمه بزن</span><button type="button" id="helpBarEnd">پایان راهنما</button>';
      document.body.appendChild(bar);

      bar.querySelector('#helpBarEnd').addEventListener('click', function (ev) {
        ev.stopPropagation();
        stopInteractive();
      });
    }

    bar.style.display = 'flex';

    document.addEventListener('click', captureClick, true);
    try { toast('راهنمای تعاملی روشن شد'); } catch (e) { }
  }

  function stopInteractive() {
    interact = false;
    sync();
    var bar = document.getElementById('helpBar');
    if (bar) bar.style.display = 'none';
    document.removeEventListener('click', captureClick, true);
    try { toast('راهنمای تعاملی خاموش شد'); } catch (e) { }
  }

  function textOf(node) {
    try {
      return (node.getAttribute('aria-label') || node.getAttribute('title') || node.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) { return ''; }
  }

  function lookup(node) {
    if (!node || !node.closest) return null;

    /* اگر خودِ عنصر یا نزدیک‌ترین والدش توضیح اختصاصی دارد، همان */
    var marked = node.closest('[data-h-t]');
    if (marked) {
      var mt = marked.getAttribute('data-h-t') || '';
      var md = marked.getAttribute('data-h-d') || '';
      if (mt || md) return { t: mt || 'راهنما', d: md };
    }

    return null;
  }

  /* توضیح جایگزین: فقط چیزهای قابل‌اثبات */
  function fallbackNote(node) {
    try {
      if (!node) return null;

      var el = node.closest ? node.closest('button, a, input, select, textarea, [role="button"]') : null;
      if (!el) return null;

      var tag = el.tagName.toLowerCase();
      var lbl = textOf(el).slice(0, 34);
      var sec = sectionOf(el);

      var isField = (tag === 'input' || tag === 'select' || tag === 'textarea');
      var kind = isField ? 'فیلد' : 'دکمه';

      var title = lbl ? (kind + ' «' + lbl + '»') : (kind + ' بی‌عنوان');

      var desc;
      if (isField) {
        desc = 'این ' + kind + ' برای وارد کردن یا انتخاب مقدار در' + (sec ? ' «' + sec + '» ' : ' همین صفحه ') + 'است.';
      } else {
        desc = 'این دکمه در' + (sec ? ' «' + sec + '» ' : ' همین صفحه ') + 'قرار دارد.';
      }

      return { t: title, d: desc };
    } catch (e) {
      return null;
    }
  }

  /* نام بخش جاری برای پیام جایگزین */
  function sectionOf(el) {
    try {
      var dlg = el.closest ? el.closest('dialog') : null;
      if (dlg) {
        var t = dlg.querySelector('.qa-title, .lic-title, .hp-hero-t, h1, h2, #helpTitle');
        var tx = t ? textOf(t) : '';
        if (tx) return tx.slice(0, 28);
        if (dlg.id) return dlg.id.replace(/Dlg$/, '');
      }

      var tab = (window.S && S.tab) ? S.tab : 'home';
      var names = { home: 'صفحهٔ اصلی', tx: 'تراکنش‌ها', obl: 'تعهدات', notes: 'یادداشت‌ها', report: 'گزارش' };
      return names[tab] || '';
    } catch (e) {
      return '';
    }
  }

  function captureClick(ev) {
    if (!interact) return;

    var t = ev.target;
    if (!t || (t.closest && t.closest('#helpBar'))) return;
    if (t.closest && t.closest('#helpMsgDlg')) return;

    ev.preventDefault();
    ev.stopPropagation();
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();

    var hit = lookup(t) || fallbackNote(t);

    if (!hit) {
      hit = {
        t: 'این بخش',
        d: 'این قسمت اطلاعات نمایشی است و دکمهٔ فعالی ندارد.'
      };
    }

    showMsg(hit);
  }

  function showMsg(hit) {
    try {
      var dlg = document.getElementById('helpMsgDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'helpMsgDlg';
        dlg.className = 'hp-msg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="hm-ico">💡</div>' +
          '<div class="hm-t" id="hmT"></div>' +
          '<div class="hm-d" id="hmD"></div>' +
          '<button type="button" class="hm-ok" id="hmOk">فهمیدم</button>' +
          '</form>';
        document.body.appendChild(dlg);
        dlg.querySelector('#hmOk').onclick = function () { try { dlg.close(); } catch (e) { } };
      }

      dlg.querySelector('#hmT').textContent = hit.t;
      dlg.querySelector('#hmD').textContent = hit.d;

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- ویرایش شکلک ---------------- */
  function openEditor() {
    try {
      var dlg = document.getElementById('helpEditDlg');

      if (!dlg) {
        var shapes = SHAPES.map(function (s) {
          return '<button type="button" class="qa-shape" data-shape="' + s[0] + '"><i class="qsh qsh-' + s[0] + '"></i><b>' + s[1] + '</b></button>';
        }).join('');

        var cols = COLORS.map(function (c) {
          return '<button type="button" class="qa-color" data-color="' + c + '" style="background:' + c + '"></button>';
        }).join('');

        var pl = PLUS.map(function (c) {
          return '<button type="button" class="qa-color small" data-plus="' + c + '" style="background:' + c + '"></button>';
        }).join('');

        dlg = document.createElement('dialog');
        dlg.id = 'helpEditDlg';
        dlg.className = 'qa-dlg qa-edit';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="qa-x" id="heX" aria-label="بستن">✕</button>' +
          '<div class="qa-scroll">' +
          '  <div class="qa-head small"><div class="qa-title">ویرایش شکلک راهنما</div><div class="qa-sub">ظاهر و جای شکلک را خودت تعیین کن</div></div>' +
          '  <div class="qa-stage"><div class="qa-prev" id="hePrev"><span>؟</span></div></div>' +
          '  <div class="qa-body">' +
          '    <div class="qa-f"><label>اندازه <b id="heSizeV">۴۸</b></label><input id="heSize" type="range" min="34" max="80" step="2"></div>' +
          '    <div class="qa-f"><label>اندازهٔ علامت <b id="hePlusV">۱۰۰٪</b></label><input id="hePlus" type="range" min="40" max="200" step="5"></div>' +
          '    <div class="qa-f"><label>شفافیت <b id="heOpV">۸٪</b></label><input id="heOp" type="range" min="0" max="70" step="2"></div>' +
          '    <div class="qa-f"><label>شکل</label><div class="qa-shapes">' + shapes + '</div></div>' +
          '    <div class="qa-f"><label>رنگ شکلک</label><div class="qa-colors">' + cols + '</div></div>' +
          '    <div class="qa-f"><label>رنگ علامت</label><div class="qa-colors">' + pl + '</div></div>' +
          '    <div class="qa-f"><label>نمایش</label>' +
          '      <label class="qa-check"><input id="heOn" type="checkbox"> نمایش شکلک روی صفحه</label>' +
          '      <label class="qa-check"><input id="heAll" type="checkbox"> در همهٔ صفحه‌ها</label>' +
          '      <label class="qa-check sub"><input id="heHome" type="checkbox"> در صفحهٔ اصلی</label>' +
          '      <label class="qa-check sub"><input id="heCal" type="checkbox"> در تقویم</label>' +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '<div class="qa-foot">' +
          '  <button type="button" class="qa-btn ghost" id="heReset">پیش‌فرض</button>' +
          '  <button type="button" class="qa-btn primary" id="heSave">ذخیره</button>' +
          '</div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#heX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#heSave').onclick = function () { try { dlg.close(); } catch (e) { } try { toast('شکلک راهنما ذخیره شد'); } catch (e) { } sync(); };
        dlg.querySelector('#heReset').onclick = function () {
          try {
            S.d.settings.helpFab = JSON.parse(JSON.stringify(DEFAULTS));
            saveCfg(); paintEditor(); sync();
            try { toast('به حالت پیش‌فرض برگشت'); } catch (e) { }
          } catch (e) { }
        };

        dlg.querySelectorAll('.qa-shape').forEach(function (b) {
          b.onclick = function () { cfg().shape = b.getAttribute('data-shape'); saveCfg(); paintEditor(); };
        });
        dlg.querySelectorAll('.qa-color[data-color]').forEach(function (b) {
          b.onclick = function () { cfg().color = b.getAttribute('data-color'); saveCfg(); paintEditor(); };
        });
        dlg.querySelectorAll('.qa-color[data-plus]').forEach(function (b) {
          b.onclick = function () { cfg().plusColor = b.getAttribute('data-plus'); saveCfg(); paintEditor(); };
        });

        var bind = function (id, key, fmt, valId) {
          var r = dlg.querySelector('#' + id);
          r.oninput = function () {
            var c = cfg(); c[key] = Number(r.value); saveCfg();
            var v = dlg.querySelector('#' + valId);
            if (v) v.textContent = fmt(r.value);
            paintEditor(); sync();
          };
        };

        bind('heSize', 'size', function (v) { return fa(v); }, 'heSizeV');
        bind('hePlus', 'plus', function (v) { return fa(v) + '٪'; }, 'hePlusV');
        /* شفافیت: ۰٪ مات، ۷۰٪ شفاف */
    (function () {
      var r = dlg.querySelector('#heOp');
      var v = dlg.querySelector('#heOpV');
      if (!r) return;
      r.oninput = function () {
        var c = cfg();
        c.opacity = 100 - Number(r.value);
        saveCfg();
        if (v) v.textContent = fa(r.value) + '٪';
        style();
        paintEditor();
      };
    })();

        var chk = function (id, key) {
          var cb = dlg.querySelector('#' + id);
          cb.onchange = function () { cfg()[key] = cb.checked; saveCfg(); paintEditor(); sync(); };
        };
        chk('heOn', 'on'); chk('heAll', 'all'); chk('heHome', 'home'); chk('heCal', 'calendar');
      }

      paintEditor();
      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  function paintEditor() {
    try {
      var dlg = document.getElementById('helpEditDlg');
      if (!dlg) return;

      var c = cfg();
      var d = dims(c);
      var prev = dlg.querySelector('#hePrev');

      prev.style.width = d.w + 'px';
      prev.style.height = d.h + 'px';
      prev.style.borderRadius = d.r;
      prev.style.opacity = String(Math.max(0.3, Math.min(1, (Number(c.opacity) || 92) / 100)));
      prev.style.background = 'linear-gradient(140deg,' + c.color + ',color-mix(in srgb,' + c.color + ' 60%,#000))';

      var sp = prev.querySelector('span');
      sp.style.color = c.plusColor;
      sp.style.fontSize = Math.round(d.h * 0.52 * (Math.max(50, Math.min(140, Number(c.plus) || 100)) / 100)) + 'px';

      dlg.querySelector('#heSize').value = c.size;
      dlg.querySelector('#heSizeV').textContent = fa(c.size);
      dlg.querySelector('#hePlus').value = c.plus;
      dlg.querySelector('#hePlusV').textContent = fa(c.plus) + '٪';
      dlg.querySelector('#heOp').value = String(100 - c.opacity);

      dlg.querySelector('#heOpV').textContent = fa(100 - c.opacity) + '٪';

      dlg.querySelectorAll('.qa-shape').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-shape') === c.shape);
      });
      dlg.querySelectorAll('.qa-color[data-color]').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-color').toLowerCase() === String(c.color).toLowerCase());
      });
      dlg.querySelectorAll('.qa-color[data-plus]').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-plus').toLowerCase() === String(c.plusColor).toLowerCase());
      });

      dlg.querySelector('#heOn').checked = !!c.on;
      dlg.querySelector('#heAll').checked = !!c.all;
      dlg.querySelector('#heHome').checked = !!c.home;
      dlg.querySelector('#heCal').checked = !!c.calendar;

      dlg.querySelectorAll('.qa-check.sub input').forEach(function (x) {
        x.disabled = !!c.all;
        x.parentElement.style.opacity = c.all ? '.5' : '1';
      });
    } catch (e) { }
  }

  /* =========================================================
     توضیح‌های اختصاصی؛ روی خودِ عنصر به‌صورت data-h-t / data-h-d
     (پنهان در رابط کاربری، فقط برای راهنمای تعاملی)
     ========================================================= */

  var HELP_BY_SELECTOR = {
    '#aboutBtn': ['دربارهٔ MyC', 'پنجرهٔ معرفی برنامه: نام، نسخه، سازنده و مسیر تمدید. با دو لمس پشت‌سرهم روی همین لوگو باز می‌شود.'],
    '#lockBtn': ['قفل ورود', 'با یک لمس، پرسیدن رمز هنگام باز شدن برنامه را روشن یا خاموش می‌کند؛ وضعیت فعلی روی همین دکمه نوشته شده است.'],
    '#settingsBtn': ['تنظیمات', 'تنظیمات برنامه: تم و ظاهر، تقویم و نمایش، داده‌ها و پشتیبان، امنیت و اعلان‌ها، نام و مشخصات.'],

    '#nav button[data-tab="home"]': ['تب خانه', 'صفحهٔ اصلی: تاریخ امروز، دایره‌های سررسید و دسترسی‌های سریع.'],
    '#nav button[data-tab="tx"]': ['تب تراکنش‌ها', 'فهرست هزینه‌ها و درآمدها با جستجو، فیلتر و مرتب‌سازی.'],
    '#nav button[data-tab="obl"]': ['تب تعهدات', 'چک‌ها، اقساط و طلب و بدهی در یک بخش.'],
    '#nav button[data-tab="notes"]': ['تب یادداشت‌ها', 'یادداشت‌های متنی با امکان یادآور و خروجی گرفتن.'],
    '#nav button[data-tab="report"]': ['تب گزارش', 'نمودار و مقایسهٔ درآمد و هزینه در دورهٔ انتخابی.'],

    '#fab': ['افزودن', 'بسته به صفحه‌ای که هستی، فرم ثبت همان بخش را باز می‌کند: تراکنش، چک، قسط، یادداشت یا یادآور.'],
    '#qaFab': ['ثبت یادآوری', 'فهرست یادآوری‌ها را باز می‌کند؛ از همان‌جا یادآور تازه بساز یا موجود را ویرایش و حذف کن.'],
    '#helpFab': ['راهنما', 'راهنمای کلی برنامه، راهنمای همین صفحه و راهنمای تعاملی.'],

    '#scrollUp': ['پیمایش سریع', 'یک پله به بالای صفحهٔ اصلی می‌رود.'],
    '#scrollDown': ['پیمایش سریع', 'یک پله به پایین صفحهٔ اصلی می‌رود.'],

    '.svc-btn': ['خدمات — سن / روز خاص', 'محاسبهٔ سن از تاریخ تولد و دیدن اطلاعات کامل یک روز مشخص.'],
    '.rings .ring.today': ['دایرهٔ امروز', 'تعداد سررسیدهای امروز و گذشته را نشان می‌دهد؛ با لمس، فهرست همان‌ها باز می‌شود.'],
    '.rings .ring.tomorrow': ['دایرهٔ فردا', 'سررسیدهای فردا؛ با لمس فهرست باز می‌شود.'],
    '.rings .ring.d23': ['دایرهٔ ۲ تا ۳ روز آینده', 'سررسیدهای دو تا سه روز آینده.'],
    '.rings .ring.d45': ['دایرهٔ ۴ تا ۵ روز آینده', 'سررسیدهای چهار تا پنج روز آینده.'],
    '#homeRenew': ['تمدید نرم‌افزار', 'بخش تمدید: نمایش کد دستگاه و ساخت درخواست تمدید.'],
    '#srTopic': ['موضوع گزارش', 'انتخاب اینکه گزارش دربارهٔ چه چیزی باشد: هزینه، درآمد، هر دو، چک‌ها، اقساط یا حساب‌ها.'],
    '#srType': ['نوع گزارش', 'گزارش ماهانه یا سالانه.'],
    '.st-cat': ['دستهٔ تنظیمات', 'یکی از گروه‌های تنظیمات را باز می‌کند.'],
    '.st-home-back': ['بازگشت', 'به فهرست اصلی تنظیمات برمی‌گردد.'],
    '#ab-mail': ['ایمیل پشتیبانی', 'نشانی رسمی تیم پشتیبانی برای تماس.'],
    '[id^="dp"] select': ['انتخاب تاریخ', 'روز، ماه و سال تاریخ را انتخاب کن.'],
    '.cal-cell': ['روز تقویم', 'با لمس هر روز، اطلاعات همان روز نمایش داده می‌شود؛ دو لمس پشت‌سرهم پنجرهٔ روز را باز می‌کند.'],
    '#calWeek': ['نوار هفته', 'روزهای همان هفته؛ با لمس، تاریخ انتخاب می‌شود.'],
    '#hpX': ['بستن راهنما', 'پنجرهٔ راهنما را می‌بندد.'],
    '#hpTabs button': ['بخش‌های راهنما', 'جابه‌جایی بین راهنمای کلی، راهنمای این صفحه و راهنمای تعاملی.'],
    '#hpEditBtn': ['ویرایش شکلک راهنما', 'رنگ، شکل، اندازه و شفافیت دکمهٔ راهنما.'],
    '#rnMake': ['ساخت فایل تمدید', 'فایل درخواست تمدید را می‌سازد تا برای پشتیبانی بفرستی.'],
    '#rnApply2': ['اعمال کد تمدید', 'کد دریافتی از پشتیبانی را اعمال می‌کند.'],
    '.rn-mail': ['ایمیل پشتیبانی', 'نشانی تیم پشتیبانی برای ارسال درخواست تمدید.'],
    '#rnKey': ['کد تمدید', 'کد فعال‌سازی که پشتیبانی برایت می‌فرستد.'],
    '#svcBack': ['بازگشت', 'به فهرست خدمات برمی‌گردد.'],
    '#astroMother': ['نام مادر', 'برای محاسبهٔ دقیق‌تر در بخش خدمات.'],
    '#svcClose': ['بستن خدمات', 'پنجرهٔ خدمات را می‌بندد.'],
    '.ab-mail': ['ایمیل پشتیبانی', 'نشانی رسمی تیم پشتیبانی برای تماس.'],
    '#cSayadOk': ['ثبت در صیاد', 'این چک در سامانهٔ صیاد ثبت شده است.'],
    '#qrLive': ['اسکن QR چک', 'دوربین را باز می‌کند تا بارکد یا QR چک خوانده شود.'],
    '#qrGal': ['انتخاب عکس از گالری', 'تصویر چک را از گالری انتخاب می‌کند.'],
    '#qrFile': ['فایل چک', 'انتخاب فایل تصویری چک.'],
    '#cSayadReg': ['شمارهٔ ثبت صیاد', 'شمارهٔ ثبت چک در سامانهٔ صیاد.'],
    '#cNid': ['کد ملی', 'کد ملی طرف حساب.'],
    '#cReason': ['علت چک', 'دلیل صدور چک.'],
    '#cDepBank': ['بانک واریز', 'بانکی که چک در آن واریز می‌شود.'],
    '#cAccount': ['حساب مرتبط', 'حسابی که این چک به آن وصل است.'],
    '#cIban': ['شمارهٔ شبا', 'شمارهٔ شبای حساب مرتبط.'],
    '#cRaw': ['متن خام', 'متن خوانده‌شده از تصویر چک.'],
    '#lTitle': ['عنوان وام', 'نام وام یا قسط برای شناسایی در فهرست.'],
    '#lNote': ['توضیح وام', 'یادداشت کوتاه دربارهٔ این وام.'],
    '#instForm select': ['تاریخ قسط', 'تاریخ سررسید این قسط.'],
    '.sr-bar select': ['انتخاب سال و ماه', 'دورهٔ گزارش را مشخص می‌کند.'],
    '.sr-field select': ['انتخاب دوره', 'بازهٔ زمانی گزارش را انتخاب می‌کند.'],
    '.dc-week button': ['روزهای هفته', 'روزهای همین هفته را نشان می‌دهد؛ با لمس هر روز، تقویم همان روز باز می‌شود.'],
    '.dc-week button.on': ['امروز در نوار هفته', 'روز جاری؛ با لمس، تقویم امروز باز می‌شود.'],
    '.sortbtn.dir': ['جهت مرتب‌سازی', 'بین نزولی و صعودی جابه‌جا می‌کند.'],
    '.chip.wide': ['بازهٔ دلخواه', 'انتخاب بازهٔ زمانی دلخواه برای فیلتر فهرست.'],

    '#searchField': ['نوع جستجو', 'مشخص می‌کند عبارت جستجو در کدام فیلد بررسی شود.'],
    '#searchInput': ['جستجو در تراکنش‌ها', 'عبارت را بنویس تا فهرست بر اساس آن فیلتر شود.'],
    '#searchClear': ['پاک کردن جستجو', 'عبارت جستجو و فیلتر آن را برمی‌دارد.'],

    '#remTitle': ['عنوان یادآور', 'نامی که در فهرست یادآوری‌ها و روی شکلک دیده می‌شود.'],
    '#remNote': ['توضیح یادآور (اختیاری)', 'توضیح کوتاه برای خودت؛ در اعلان هم دیده می‌شود.'],
    '#remBefore': ['چند روز قبل اعلان شود', 'اعلان چند روز پیش از تاریخ یادآوری فرستاده شود.'],
    '#remHour': ['ساعت یادآوری', 'ساعتی که یادآوری اطلاع می‌دهد؛ گزینهٔ «—» یعنی بدون ساعت.'],
    '#remMinute': ['دقیقهٔ یادآوری', 'دقیقهٔ ساعت اطلاع‌رسانی.'],
    '#remSoundSel': ['صدای آلارم', 'صدای اعلان این یادآور را انتخاب کن؛ با دکمهٔ «پخش» می‌توانی بشنوی.'],
    '#remSoundPrev': ['پخش صدا', 'صدای انتخاب‌شده را یک بار پخش می‌کند تا مطمئن شوی همان است.'],
    '#remIcoOn': ['شکلک روی صفحه با شمارنده', 'با تیک زدن، پس از ذخیره ویرایشگر شکلک باز می‌شود و شکلک با شمارنده روی صفحه می‌آید.'],
    '#remDelete': ['حذف یادآور', 'این یادآور را با تأیید پاک می‌کند.'],
    '#remCancel': ['انصراف', 'بستن فرم بدون ذخیره.'],

    '#txAmount': ['مبلغ تراکنش', 'مبلغ را وارد کن؛ مبلغ به تومان ذخیره می‌شود.'],
    '#txKindSeg': ['نوع تراکنش', 'انتخاب بین هزینه و درآمد.'],
    '#txCat': ['دسته', 'دستهٔ تراکنش برای گزارش‌گیری دقیق‌تر.'],
    '#txNote': ['توضیح تراکنش', 'توضیح کوتاه برای یادآوری خودت.'],
    '#txDelete': ['حذف تراکنش', 'این تراکنش را با تأیید پاک می‌کند.'],
    '#txCancel': ['انصراف', 'بستن فرم بدون ذخیره.'],

    '#lAmount': ['مبلغ وام', 'کل مبلغ وام یا قسط.'],
    '#lCount': ['تعداد اقساط', 'وام به این تعداد قسط تقسیم می‌شود.'],
    '#lPaid': ['پرداخت‌شده', 'مبلغی که تا حالا از این وام پرداخت شده است.'],
    '#loanCancel': ['انصراف', 'بستن فرم بدون ذخیره.'],
    '#iAmount': ['مبلغ قسط', 'مبلغ همین قسط.'],
    '#iPaid': ['قسط پرداخت شد', 'تیک بزن تا این قسط تسویه شود.'],
    '#instDelete': ['حذف قسط', 'این قسط را از برنامه پاک می‌کند.'],

    '#cAmount': ['مبلغ چک', 'مبلغ نوشته‌شده روی چک.'],
    '#cParty': ['طرف حساب', 'نام شخص یا شرکتی که چک به نام اوست.'],
    '#cNumber': ['شمارهٔ چک', 'شمارهٔ چک برای پیگیری.'],
    '#cBank': ['بانک', 'بانک صادرکنندهٔ چک.'],
    '#cStatus': ['وضعیت چک', 'در جریان، پاس‌شده یا برگشتی.'],
    '#cNote': ['توضیح چک', 'یادداشت کوتاه دربارهٔ این چک.'],
    '#chqPhotoBtn': ['افزودن عکس چک', 'گرفتن عکس یا انتخاب تصویر چک و پیوست آن.'],
    '#chqCancel': ['انصراف', 'بستن فرم بدون ذخیره.'],
    '#chqDelete': ['حذف چک', 'این چک را با تأیید پاک می‌کند.'],

    '#aName': ['نام حساب', 'نامی که برای این حساب یا صندوق انتخاب می‌کنی.'],
    '#aAmount': ['موجودی اولیه', 'موجودی حساب در آغاز کار.'],
    '#aNote': ['توضیح حساب', 'یادداشت کوتاه دربارهٔ این حساب.'],
    '#accCancel': ['انصراف', 'بستن فرم بدون ذخیره.'],
    '#accDelete': ['حذف حساب', 'این حساب را با تأیید پاک می‌کند.'],

    '#dpApp': ['تاریخ برنامه', 'تاریخ جاری برنامه را انتخاب کن.'],
    '#applyDate': ['اعمال تاریخ', 'تاریخ انتخاب‌شده را برای برنامه ثبت می‌کند.'],
    '#backToday': ['رفتن به امروز', 'تقویم را به امروز برمی‌گرداند.'],
    '#calPrev': ['ماه قبل', 'نمایش ماه قبلی در تقویم.'],
    '#calNext': ['ماه بعد', 'نمایش ماه بعد در تقویم.'],
    '#addRemBtn': ['یادآور تازه', 'فرم ساخت یادآور برای همین روز باز می‌شود.'],
    '#dateToday': ['امروز', 'رفتن به تاریخ امروز در تقویم.'],
    '#dateClose': ['بستن تقویم', 'پنجرهٔ تقویم را می‌بندد.'],

    '#userName': ['نام کاربر', 'نامی که برنامه در پیام‌ها با آن صدایت می‌کند.'],
    '#userNameSave': ['ذخیرهٔ نام', 'نام نوشته‌شده را ذخیره می‌کند.'],
    '#exportBtn': ['خروجی گرفتن', 'ساخت فایل پشتیبان از همهٔ اطلاعات.'],
    '#importBtn': ['بازیابی', 'بازگرداندن اطلاعات از فایل پشتیبان.'],
    '#shareBackupBtn': ['اشتراک پشتیبان', 'ارسال فایل پشتیبان به برنامه‌های دیگر.'],
    '#autoFileBtn': ['پشتیبان خودکار', 'ساخت خودکار نسخهٔ پشتیبان در پوشهٔ برنامه.'],
    '#dataDelBtn': ['پاک‌سازی داده‌ها', 'انتخاب بخش‌های داده برای حذف.'],
    '#resetDataBtn': ['بازنشانی کامل', 'پاک کردن همهٔ اطلاعات و شروع از نو.'],
    '#soundChk': ['صدا', 'پخش صدا برای اعلان‌ها.'],
    '#bioChk': ['ورود با اثر انگشت', 'امکان باز کردن برنامه با اثر انگشت.'],
    '#seasonChk': ['تغییر فصل', 'تغییر ظاهر صفحه با فصل‌های سال.'],
    '#fxChk': ['جلوه‌های تصویری', 'نمایش افکت‌های تزئینی روی صفحه.'],
    '#sharpChk': ['نمایش تیز', 'متون و خطوط واضح‌تر نمایش داده شوند.'],
    '#welcomeChk': ['پیام خوش‌آمد', 'نمایش پیام خوش‌آمد در شروع برنامه.'],
    '#scrollChk': ['دکمهٔ پیمایش', 'نمایش دکمه‌های رفتن به بالا و پایین صفحه.'],
    '#themeSeg': ['تم برنامه', 'انتخاب بین روشن، تاریک یا هماهنگ با سیستم.'],
    '#fsRange': ['اندازهٔ فونت', 'بزرگ و کوچک کردن متن برنامه.'],
    '#weatherBtn': ['آب‌وهوا', 'تنظیم نمایش آب‌وهوای شهر.'],
    '#dynamicCalChk': ['تقویم پویا', 'تاریخ با تغییر روز به‌روز شود.'],
    '#paletteGrid': ['پالت رنگ', 'رنگ اصلی برنامه را انتخاب کن.'],
    '#styleBtn': ['سبک ظاهری', 'انتخاب سبک کارت‌ها و دکمه‌ها.'],
    '#changePinBtn': ['تغییر رمز', 'رمز ورود برنامه را عوض می‌کند.'],
    '#changeMasterBtn': ['رمز بازیابی', 'تعیین رمز برای فراموشی رمز اصلی.'],
    '#settingsClose': ['بستن تنظیمات', 'پنجرهٔ تنظیمات را می‌بندد.'],
    '#chqDays': ['یادآوری چک', 'چند روز قبل از سررسید چک اطلاع بدهد.'],
    '#genDays': ['یادآوری اقساط', 'چند روز قبل از سررسید قسط اطلاع بدهد.'],

    '#aboutRenewBtn': ['تمدید نرم‌افزار', 'بخش تمدید و ساخت درخواست را باز می‌کند.'],
    '#aboutClose': ['بستن', 'پنجرهٔ درباره را می‌بندد.'],
    '#crPhoneBtn': ['راه‌های ارتباط', 'ایمیل و شمارهٔ تماس سازنده را نشان می‌دهد.'],
    '#crMailCopy': ['کپی ایمیل', 'ایمیل پشتیبانی را در حافظه کپی می‌کند.'],
    '#crMailSend': ['ارسال ایمیل', 'برنامهٔ ایمیل را با گیرندهٔ آماده باز می‌کند.'],
    '#crMailClose': ['بستن', 'این پنجره را می‌بندد.'],

    '#svcSeg': ['نوع محاسبه', 'انتخاب بین محاسبهٔ سن و بررسی یک روز خاص.'],
    '#astroName': ['نام', 'نام شخص برای محاسبه.'],
    '#dpBirth': ['تاریخ تولد', 'تاریخ تولد برای محاسبهٔ سن.'],
    '#dpSpecial': ['تاریخ موردنظر', 'تاریخی که می‌خواهی جزئیاتش را ببینی.'],
    '#svcCalc': ['محاسبه', 'نتیجه را بر اساس تاریخ‌های واردشده می‌سازد.'],

    '#edTitle': ['عنوان یادداشت', 'نام یادداشت؛ بدون نام ذخیره نمی‌شود.'],
    '#edSave': ['ذخیرهٔ یادداشت', 'متن و عنوان را ذخیره می‌کند.'],
    '#edClose': ['بستن', 'بدون ذخیره می‌بندد.'],
    '#edUndo': ['واگرد', 'آخرین تغییر را برمی‌گرداند.'],
    '#edRedo': ['ازنو', 'تغییر برگردانده‌شده را دوباره اعمال می‌کند.'],
    '#edImport': ['افزودن عکس', 'تصویر را به یادداشت اضافه می‌کند.'],
    '#edExport': ['خروجی یادداشت', 'خروجی متن یا تصویر از یادداشت.'],

    '#rnCode': ['کد دستگاه', 'کد یکتای این دستگاه برای درخواست تمدید.'],
    '#rnCopy': ['کپی کد', 'کد دستگاه را در حافظه کپی می‌کند.'],
    '#rnMail': ['ارسال به پشتیبانی', 'درخواست تمدید را با ایمیل می‌فرستد.'],
    '#rnApply': ['اعمال فایل تمدید', 'فایل دریافتی از پشتیبانی را اعمال می‌کند.'],
    '#rnClose': ['بستن', 'پنجرهٔ تمدید را می‌بندد.']
  };

  /* توضیح بر اساس متن دکمه (برای دکمه‌های تکرارشونده) */
  var HELP_BY_TEXT = {
    'خانه': ['تب خانه', 'صفحهٔ اصلی: تاریخ امروز، دایره‌های سررسید و دسترسی‌های سریع.'],
    'تراکنش‌ها': ['تب تراکنش‌ها', 'فهرست هزینه‌ها و درآمدها با جستجو و فیلتر.'],
    'تعهدات': ['تب تعهدات', 'چک‌ها، اقساط و طلب و بدهی.'],
    'یادداشت': ['تب یادداشت‌ها', 'یادداشت‌های متنی با یادآور و خروجی.'],
    'گزارش': ['تب گزارش', 'نمودار و مقایسهٔ درآمد و هزینه.'],

    'همه': ['همه', 'نمایش همهٔ موارد بدون فیلتر.'],
    'هزینه‌ها': ['هزینه‌ها', 'نمایش فقط هزینه‌ها.'],
    'درآمدها': ['درآمدها', 'نمایش فقط درآمدها.'],
    'این ماه': ['این ماه', 'محدود کردن فهرست به ماه جاری.'],
    'ماه قبل': ['ماه قبل', 'محدود کردن فهرست به ماه گذشته.'],
    'این سال': ['این سال', 'محدود کردن فهرست به سال جاری.'],
    'تاریخ': ['مرتب‌سازی بر اساس تاریخ', 'فهرست را بر اساس تاریخ می‌چیند.'],
    'مبلغ': ['مرتب‌سازی بر اساس مبلغ', 'فهرست را بر اساس مبلغ می‌چیند.'],
    'نام': ['مرتب‌سازی بر اساس نام', 'فهرست را بر اساس نام می‌چیند.'],

    'فال حافظ': ['فال حافظ', 'نمایش یک غزل فال با معنی.'],
    'قرآن': ['آیهٔ روز', 'نمایش آیهٔ قرآن با ترجمه.'],
    'استخاره': ['استخاره', 'استخاره با قرآن برای تصمیم‌گیری.'],
    'روزها': ['تقویم', 'باز کردن تقویم کامل با مناسبت‌ها و یادآوری‌ها.'],

    'ذخیره': ['ذخیره', 'اطلاعات این فرم را ثبت می‌کند.'],
    'انصراف': ['انصراف', 'بستن فرم بدون ذخیره.'],
    'بستن': ['بستن', 'بستن این پنجره.'],
    'حذف': ['حذف', 'حذف این مورد با تأیید.'],
    'فهمیدم': ['فهمیدم', 'بستن این پیام.'],
    'باشه': ['باشه', 'بستن این پیام.'],

    'چک‌ها': ['چک‌ها', 'فهرست چک‌های دریافتی و پرداختی.'],
    'اقساط': ['اقساط', 'فهرست اقساط و وام‌ها.'],
    'طلب و بدهی': ['طلب و بدهی', 'فهرست طلب‌ها و بدهی‌های اشخاص.'],

    'هزینه': ['هزینه', 'ثبت یک هزینهٔ تازه.'],
    'درآمد': ['درآمد', 'ثبت یک درآمد تازه.'],
    'چک': ['چک', 'ثبت چک تازه.'],
    'قسط': ['قسط', 'ثبت قسط یا وام تازه.'],
    'یادداشت جدید': ['یادداشت جدید', 'ساخت یادداشت تازه.'],
    'یادآوری جدید': ['یادآوری جدید', 'ساخت یادآور تازه.'],
    'دیروز': ['دیروز', 'تاریخ را روی دیروز می‌گذارد.'],
    'امروز': ['امروز', 'تاریخ را روی امروز می‌گذارد.'],
    'فردا': ['فردا', 'تاریخ را روی فردا می‌گذارد.'],
    'همهٔ یادآوری‌ها': ['همهٔ یادآوری‌ها', 'فهرست کامل یادآوری‌های پیش‌رو.'],
    'یادآوری‌های گذشته': ['یادآوری‌های گذشته', 'یادآوری‌هایی که تاریخشان گذشته است.'],
    'این روز': ['این روز', 'انتخاب همین روز برای ثبت.'],
    'باشه، فهمیدم': ['باشه، فهمیدم', 'بستن این پیام راهنما.'],
    'راهنمای کلی': ['راهنمای کلی', 'توضیح بخش‌های اصلی برنامه.'],
    'این صفحه': ['راهنمای این صفحه', 'توضیح کارهای همان صفحه‌ای که هستی.'],
    'تعاملی': ['راهنمای تعاملی', 'با روشن کردن آن، هر دکمه یا آیکون را لمس کنی توضیح خودش را می‌بینی.'],
    'A4 عمودی': ['اندازهٔ کاغذ', 'نوع و جهت کاغذ را انتخاب می‌کند.'],
    'A5 عمودی': ['اندازهٔ کاغذ', 'نوع و جهت کاغذ را انتخاب می‌کند.'],
    'A4 افقی': ['اندازهٔ کاغذ', 'نوع و جهت کاغذ را انتخاب می‌کند.'],
    'A5 افقی': ['اندازهٔ کاغذ', 'نوع و جهت کاغذ را انتخاب می‌کند.'],

    'سال قبل': ['سال قبل', 'محدود کردن فهرست به سال گذشته.'],
    'یادآوری‌ها': ['یادآوری‌ها', 'فهرست یادآوری‌های ثبت‌شده؛ ساخت، ویرایش و حذف.'],
    'دریافتی': ['چک‌های دریافتی', 'چک‌هایی که به نفع تو صادر شده‌اند.'],
    'صادره': ['چک‌های صادره', 'چک‌هایی که خودت صادر کرده‌ای.'],
    'پاس/دریافت شده': ['چک‌های تسویه‌شده', 'فقط چک‌های پاس‌شده یا دریافت‌شده را نشان می‌دهد.'],

    'مقایسه': ['بخش مقایسه', 'درآمد و هزینه را در دوره‌های مختلف با هم مقایسه می‌کند.'],
    'جزئیات': ['جزئیات گزارش', 'فهرست ریز اقلام همان دوره را نشان می‌دهد.'],
    'صادر کردن گزارش': ['صادر کردن گزارش', 'خروجی PDF یا تصویر از گزارش فعلی.']
  };

  /* اعمال توضیح‌ها روی عناصر (فقط وقتی لازم است) */
  function labelFor(el) {
    try {
      if (el.id) {
        var l = document.querySelector('label[for="' + el.id + '"]');
        if (l) return (l.textContent || '').trim();
      }
      var par = el.closest ? el.closest('label') : null;
      if (par) {
        var clone = par.cloneNode(true);
        clone.querySelectorAll('input, select, textarea').forEach(function (x) { x.remove(); });
        var t = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (t) return t;
      }
      var prev = el.previousElementSibling;
      if (prev && /^LABEL$/i.test(prev.tagName)) {
        var p2 = (prev.textContent || '').replace(/\s+/g, ' ').trim();
        if (p2) return p2;
      }
      var sib = el.parentElement ? el.parentElement.querySelector('label') : null;
      if (sib) {
        var p3 = (sib.textContent || '').replace(/\s+/g, ' ').trim();
        if (p3) return p3;
      }
    } catch (e) { }
    return '';
  }

  function annotate() {
    try {
      var k, list, i, el, v;

      for (k in HELP_BY_SELECTOR) {
        if (!HELP_BY_SELECTOR.hasOwnProperty(k)) continue;
        try {
          list = document.querySelectorAll(k);
          for (i = 0; i < list.length; i++) {
            el = list[i];
            if (el.hasAttribute('data-h-t')) continue;
            v = HELP_BY_SELECTOR[k];
            el.setAttribute('data-h-t', v[0]);
            el.setAttribute('data-h-d', v[1]);
          }
        } catch (e) { }
      }

      /* فیلدها بر اساس برچسب خودشان */
      var flds = document.querySelectorAll('input, select, textarea');
      for (i = 0; i < flds.length; i++) {
        el = flds[i];
        if (el.hasAttribute('data-h-t')) continue;
        if (el.closest && el.closest('[data-h-t]')) continue;

        var lab = labelFor(el);
        if (!lab || lab.length > 30) continue;

        el.setAttribute('data-h-t', lab);
        el.setAttribute('data-h-d', 'این فیلد («' + lab + '») مقدارش را در همین فرم ذخیره می‌کند.');
      }

      /* دکمه‌ها بر اساس متن */
      var btns = document.querySelectorAll('button, a');
      for (i = 0; i < btns.length; i++) {
        el = btns[i];
        if (el.hasAttribute('data-h-t')) continue;
        if (!el.offsetParent && el.tagName !== 'DIALOG') continue;

        var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 22) continue;

        v = HELP_BY_TEXT[txt];
        if (!v) continue;

        el.setAttribute('data-h-t', v[0]);
        el.setAttribute('data-h-d', v[1]);
      }
    } catch (e) { }
  }

  window.MYC_HELP_ANNOTATE = annotate;

  /* ---------------- راه‌اندازی ---------------- */
  window.MYC_HELP = {
    open: open,
    openPage: function () { try { open(); setTab('page'); } catch (e) { } },
    edit: openEditor,
    startInteractive: startInteractive,
    stopInteractive: stopInteractive,
    isInteractive: function () { return interact; },
    config: cfg,
    refresh: sync
  };

  build();
  sync();
  setInterval(sync, 900);
  window.addEventListener('resize', function () { place(); sync(); });
})();

/* =========================================================
   دکمهٔ راهنما در همهٔ پنجره‌ها (حتی پنجره‌های تودرتو)
   ========================================================= */
(function () {
  'use strict';

  var SKIP = { helpCenterDlg: 1, helpMsgDlg: 1, dateDlg: 1, adhanDlg: 1, wxSettingsDlg: 1, styleDlg: 1, settingsDlg: 1 };

  function makeBtn(dlg) {
    try {
      if (!dlg || !dlg.id || SKIP[dlg.id]) return;
      if (dlg.querySelector(':scope > .dlg-help-btn')) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dlg-help-btn';
      b.setAttribute('aria-label', 'راهنمای این پنجره');
      b.title = 'راهنمای این پنجره';
      b.innerHTML = '<span class="dhb-glyph">؟</span>';

      var hasX = dlg.querySelector('.pr-x, .qa-x, .hp-x, #hpX, #prX');
      if (hasX) b.classList.add('dlg-help-below');

      b.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) { }
        try {
          if (window.MYC_HELP && MYC_HELP.openPage) MYC_HELP.openPage();
          else if (window.MYC_HELP && MYC_HELP.open) MYC_HELP.open();
        } catch (e) { }
      });

      dlg.appendChild(b);
      bindPositioning();
      positionBtn(dlg, b);
      try { if (__helpDlgRO) { try { __helpDlgRO.observe(dlg, { box: 'border-box' }); } catch (e2) { __helpDlgRO.observe(dlg); } } } catch (e) { }
    } catch (e) { }
  }


  function overlapArea(a, b) {
    var x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    var y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return x * y;
  }

  function positionBtn(dlg, b) {
    try {
      if (!dlg || !b || !dlg.open) return;
      var d = dlg.getBoundingClientRect();
      if (d.width < 60 || d.height < 60) return;

      var S = 34, M = 6;
      var targets = [];
      [].forEach.call(dlg.querySelectorAll('button,input,select,textarea,.chip,.item,[role="button"],.pr-t,.te-color'), function (el) {
        if (el === b || b.contains(el) || el.contains(b)) return;
        var st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return;
        var r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return;
        targets.push(r);
      });

      /* نامزدها: گوشه‌ها و چند گام عمودی داخل کادر */
      var cands = [];
      var maxX = d.width - S - M, maxY = d.height - S - M;
      [M, Math.round(maxX)].forEach(function (x) {
        [M, Math.round(maxY)].forEach(function (y) {
          cands.push({ x: x, y: y });
        });
      });
      for (var yy = M; yy <= Math.min(maxY, M + 120); yy += 10) {
        cands.push({ x: M, y: yy });
        cands.push({ x: Math.round(maxX), y: yy });
      }

      var best = null;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        var abs = { left: d.left + c.x, top: d.top + c.y, right: d.left + c.x + S, bottom: d.top + c.y + S };
        if (abs.left < d.left + 2 || abs.right > d.right - 2 || abs.top < d.top + 2 || abs.bottom > d.bottom - 2) continue;
        if (abs.left < 4 || abs.top < 4 || abs.right > innerWidth - 4 || abs.bottom > innerHeight - 4) continue;

        var bad = 0;
        for (var k = 0; k < targets.length; k++) if (overlapArea(abs, targets[k]) > 8) { bad++; }
        var score = bad * 1000 + c.x + c.y;
        if (!best || score < best.score) best = { c: c, score: score, bad: bad };
        if (bad === 0) break;
      }

      if (!best) return;

      /* محدودسازی نهایی داخل کادر نمایشگر */
      var left = d.left + best.c.x;
      var top = d.top + best.c.y;
      var maxL = innerWidth - S - 4;
      var maxT = innerHeight - S - 4;
      if (left < 4) left = 4;
      if (left > maxL) left = maxL;
      if (top < 4) top = 4;
      if (top > maxT) top = maxT;
      /* اولویت با کادر نمایشگر */
      if (left > innerWidth - S - 4) left = innerWidth - S - 4;
      if (top > innerHeight - S - 4) top = innerHeight - S - 4;
      if (left < 4) left = 4;
      if (top < 4) top = 4;

      var L = Math.round(left) + 'px';
      var T = Math.round(top) + 'px';
      if (b.style.left === L && b.style.top === T) return;
      b.style.left = L;
      b.style.top = T;
      b.style.right = 'auto';
      b.style.insetInlineStart = 'auto';

      /* تصحیح نهایی بر اساس موقعیت واقعی روی صفحه */
      for (var pass = 0; pass < 2; pass++) {
        var rr = b.getBoundingClientRect();
        var dx = 0, dy = 0;
        if (rr.right > innerWidth - 4) dx = (innerWidth - 4) - rr.right;
        else if (rr.left < 4) dx = 4 - rr.left;
        if (rr.bottom > innerHeight - 4) dy = (innerHeight - 4) - rr.bottom;
        else if (rr.top < 4) dy = 4 - rr.top;
        if (!dx && !dy) break;
        b.style.left = (parseFloat(b.style.left || 0) + dx) + 'px';
        b.style.top = (parseFloat(b.style.top || 0) + dy) + 'px';
      }
    } catch (e) { }
  }

  var raf = 0;
  function repositionAll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      try {
        [].forEach.call(document.querySelectorAll('dialog[open] > .dlg-help-btn'), function (b) {
          positionBtn(b.parentElement, b);
        });
      } catch (e) { }
    });
  }

  var __helpDlgRO = null;
  try {
    if (window.ResizeObserver) {
      __helpDlgRO = new ResizeObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var dlg = entries[i].target;
          var hb = dlg.querySelector(':scope > .dlg-help-btn');
          if (hb && dlg.open) positionBtn(dlg, hb);
        }
      });
    }
  } catch (e) { }

  function bindPositioning() {
    if (window.__helpPosBound) return;
    window.__helpPosBound = true;
    window.addEventListener('resize', function () { setTimeout(repositionAll, 60); });
    window.addEventListener('orientationchange', function () { setTimeout(repositionAll, 120); });
    try {
      if (window.visualViewport) window.visualViewport.addEventListener('resize', repositionAll);
    } catch (e) { }
  }

  function scan() {
    try {
      var list = document.querySelectorAll('dialog[open]');
      for (var i = 0; i < list.length; i++) {
        var d = list[i];
        if (SKIP[d.id]) {
          /* اگر قبلاً دکمه‌ای تزریق شده بود (نسخه‌های قبلی) حذف شود */
          var old = d.querySelector(':scope > .dlg-help-btn');
          if (old) { try { old.remove(); } catch (e) { } }
          continue;
        }
        /* فقط ساخت؛ موقعیت هنگام ساخت (و تغییر اندازهٔ پنجره) تعیین می‌شود */
        makeBtn(d);
      }
    } catch (e) { }
  }

  try {
    var mo = new MutationObserver(function () { scan(); });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
  } catch (e) { }

  document.addEventListener('DOMContentLoaded', scan);
  setInterval(scan, 600);
  setTimeout(scan, 300);
})();

