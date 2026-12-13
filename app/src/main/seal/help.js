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
    btn.style.left = 'auto';
    btn.style.top = 'auto';
    btn.style.right = p.x + 'px';
    btn.style.bottom = p.y + 'px';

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
      style();

      var show = visible();
      if (show !== lastShow) {
        btn.style.display = show ? 'grid' : 'none';
        lastShow = show;
      }
      if (!drag) avoidPlus();
      if (show && !drag) place();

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
      var tab = (S && S.tab) ? S.tab : 'home';
      var nm = (PAGES[tab] || PAGES.home)[0];
      dlg.querySelector('#hpHeroSub').textContent = 'صفحهٔ فعلی: ' + nm;
    } catch (e) { }
  }

  /* ---------------- راهنمای تعاملی ---------------- */
  function startInteractive() {
    if (interact) return;
    interact = true;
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
    if (!node) return null;

    var cur = node;
    var depth = 0;

    while (cur && depth < 5) {
      var id = cur.id || '';
      if (id === 'helpFab' || id === 'helpBar' || (cur.closest && cur.closest('#helpBar'))) return null;

      if (id && DICT[id]) return { t: DICT[id][0], d: DICT[id][1] };

      if (cur.dataset && cur.dataset.tab && cur.dataset.tab.length) {
        var names = { home: 'خانه', tx: 'تراکنش‌ها', obl: 'تعهدات', notes: 'یادداشت‌ها', report: 'گزارش' };
        return { t: 'تب ' + (names[cur.dataset.tab] || cur.dataset.tab), d: 'با این تب به بخش «' + (names[cur.dataset.tab] || cur.dataset.tab) + '» می‌روی.' };
      }

      var label = textOf(cur);
      if (label && label.length <= 40 && cur !== document.body) {
        if (cur.tagName === 'BUTTON' || cur.tagName === 'A' || (cur.classList && (cur.classList.contains('card') || cur.classList.contains('chip')))) {
          return { t: label, d: 'این گزینه («' + label + '») در این صفحه قابل استفاده است؛ با یک لمس باز می‌شود.' };
        }
      }

      cur = cur.parentElement;
      depth++;
    }

    return null;
  }

  function captureClick(ev) {
    if (!interact) return;

    var t = ev.target;
    if (!t || (t.closest && t.closest('#helpBar'))) return;
    if (t.closest && t.closest('#helpMsgDlg')) return;

    ev.preventDefault();
    ev.stopPropagation();
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();

    var hit = lookup(t);

    if (!hit) {
      var lbl = textOf(t);
      hit = {
        t: lbl ? lbl.slice(0, 30) : 'این بخش',
        d: 'این قسمت اطلاعاتی از صفحهٔ فعلی است. برای عملکردهای اصلی، از دکمه‌های پایین صفحه یا دکمهٔ + استفاده کن.'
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

  /* ---------------- راه‌اندازی ---------------- */
  window.MYC_HELP = {
    open: open,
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
