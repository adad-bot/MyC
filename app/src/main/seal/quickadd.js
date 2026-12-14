/* ============================================================
   MyC — دکمهٔ شناور «ثبت یادآوری»
   دایرهٔ + روی صفحه، قابل جابه‌جایی با انگشت، مکان ماندگار،
   پنجرهٔ «ثبت یادآوری» و پنل «ویرایش دکمه» هماهنگ با تم.
   بدون دست‌زدن به رندر برنامه (بدون حلقهٔ رندر).
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    on: true,
    x: null,
    y: null,
    size: 56,
    plus: 100,
    opacity: 100,
    shape: 'circle',
    color: '#4f46e5',
    plusColor: '#ffffff',
    all: true,
    home: true,
    calendar: true
  };

  var SHAPES = [
    ['circle', 'دایره'],
    ['ellipse', 'بیضی'],
    ['square', 'مربع'],
    ['pill', 'مستطیل']
  ];

  var COLORS = ['#4f46e5', '#7c3aed', '#0e7490', '#0f766e', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#475569'];
  var PLUS_COLORS = ['#ffffff', '#0b1220', '#eef2ff', '#fde68a'];

  var btn = null;
  var badgeEl = null;
  var drag = null;
  var lastBadge = -1;
  var lastShow = null;

  function fa(n) {
    try { return window.fa ? window.fa(n) : String(n); } catch (e) { return String(n); }
  }

  function cfg() {
    try {
      if (!S.d.settings.quickAdd) S.d.settings.quickAdd = {};
      var q = S.d.settings.quickAdd;

      for (var k in DEFAULTS) {
        if (!DEFAULTS.hasOwnProperty(k)) continue;
        if (typeof q[k] === 'undefined') q[k] = DEFAULTS[k];
      }

      if (q.v !== 2) { q.v = 2; q.x = null; q.y = null; }

      return q;
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }

  function saveCfg() {
    try { save(); } catch (e) { }
  }

  /* ---------------- هندسه ---------------- */
  function dims(c) {
    var s = Math.max(36, Math.min(88, Number(c.size) || 56));

    switch (c.shape) {
      case 'ellipse': return { w: Math.round(s * 1.28), h: Math.round(s * 0.78), r: '50%' };
      case 'square': return { w: s, h: s, r: '18px' };
      case 'pill': return { w: Math.round(s * 1.5), h: Math.round(s * 0.62), r: '999px' };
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
    return { x: 16, y: 145 };
  }

  function clampPos(c, p) {
    var d = dims(c);
    var maxX = Math.max(4, window.innerWidth - d.w - 4);
    var maxY = Math.max(100, window.innerHeight - d.h - 60);

    var x = (p && p.x != null && isFinite(Number(p.x))) ? Number(p.x) : 16;
    var y = (p && p.y != null && isFinite(Number(p.y))) ? Number(p.y) : 145;

    return {
      x: Math.round(Math.max(4, Math.min(maxX, x))),
      y: Math.round(Math.max(100, Math.min(maxY, y)))
    };
  }

  /* ---------------- ساخت و ظاهر ---------------- */
  function build() {
    if (btn) return btn;

    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'qaFab';
    btn.className = 'qa-fab';
    btn.setAttribute('aria-label', 'ثبت یادآوری');

    var plus = document.createElement('span');
    plus.className = 'qa-plus';
    plus.textContent = '+';

    badgeEl = document.createElement('span');
    badgeEl.className = 'qa-badge';
    badgeEl.textContent = '';

    btn.append(plus, badgeEl);
    document.body.appendChild(btn);

    bindDrag();
    btn.addEventListener('click', onTap);

    return btn;
  }

  function style() {
    var c = cfg();
    if (!btn) return;

    var d = dims(c);

    btn.style.width = d.w + 'px';
    btn.style.height = d.h + 'px';
    btn.style.borderRadius = d.r;
    btn.style.opacity = String(Math.max(0.3, Math.min(1, (Number(c.opacity) || 100) / 100)));
    btn.style.background = 'linear-gradient(140deg,' + c.color + ',color-mix(in srgb,' + c.color + ' 62%,#000))';
    btn.style.boxShadow = '0 10px 24px color-mix(in srgb,' + c.color + ' 42%,transparent), 0 0 0 4px color-mix(in srgb,' + c.color + ' 14%,transparent)';

    var plus = btn.querySelector('.qa-plus');
    if (plus) {
      plus.style.color = c.plusColor;
      plus.style.fontSize = Math.round(Math.min(d.h * 0.58 * (Math.max(40, Math.min(200, Number(c.plus) || 100)) / 100), d.h * 0.86)) + 'px';
    }
  }

  function place() {
    var c = cfg();
    var p = clampPos(c, { x: c.x, y: c.y });
    if (!btn) return;
    btn.style.left = 'auto';
    btn.style.top = 'auto';
    btn.style.right = p.x + 'px';
    btn.style.bottom = p.y + 'px';
  }

  /* ---------------- نمایش/پنهان ---------------- */
  function anyDialog() {
    try { return !!document.querySelector('dialog[open]'); } catch (e) { return false; }
  }

  function onCalendar() {
    try {
      var d = document.getElementById('dateDlg');
      return !!(d && d.open);
    } catch (e) { return false; }
  }

  function visible() {
    var c = cfg();

    if (!c.on) return false;

    try {
      var lock = document.getElementById('lock');
      if (lock && !lock.classList.contains('hide')) return false;
      var app = document.getElementById('app');
      if (app && app.classList.contains('hidden')) return false;
    } catch (e) { }

    if (anyDialog()) return false;

    if (c.all) return true;
    if (onCalendar() && c.calendar) return true;
    if (S && S.tab === 'home' && c.home) return true;

    return false;
  }

  var q__lastSig = '';
  function sync() {
    try {
      var c = cfg();
      build();
      var __sig = JSON.stringify(c) + '|' + window.innerWidth + 'x' + window.innerHeight;
      var __changed = (__sig !== q__lastSig);
      if (__changed) { q__lastSig = __sig; style(); }

      var show = visible();

      if (show !== lastShow) {
        btn.style.display = show ? 'grid' : 'none';
        lastShow = show;
      }

      if (show && !drag && __changed) place();

      /* شمارندهٔ یادآورهای امروز روی خود دکمه */
      var n = 0;
      try { n = (S.d.reminders || []).length; } catch (e) { n = 0; }

      if (n !== lastBadge) {
        badgeEl.textContent = n > 0 ? fa(n) : '';
        badgeEl.style.display = n > 0 ? 'grid' : 'none';
        lastBadge = n;
      }
    } catch (e) { }
  }

  /* ---------------- درگ و لمس ---------------- */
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

    if (moveMode) { stopMoveMode(); return; }

    openRemListDialog();
  }

  /* ---------------- حالت جابجایی ---------------- */
  var moveMode = false;

  function startMoveMode() {
    if (moveMode) return;
    moveMode = true;

    try {
      btn.classList.add('move-mode');

      var bar = document.getElementById('qaMoveBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'qaMoveBar';
        bar.className = 'qa-move-bar';
        bar.innerHTML = '<span>دکمه را با انگشت بکش؛ هرجا رها کنی همان‌جا می‌ماند.</span>' +
          '<button type="button" id="qaMoveEnd">پایان</button>';
        document.body.appendChild(bar);

        bar.querySelector('#qaMoveEnd').addEventListener('click', function (ev) {
          ev.stopPropagation();
          stopMoveMode();
        });
      }
      bar.style.display = 'flex';

      try { toast('حالت جابجایی روشن شد'); } catch (e) { }
    } catch (e) { }
  }

  function stopMoveMode() {
    if (!moveMode) return;
    moveMode = false;

    try {
      btn.classList.remove('move-mode');
      var bar = document.getElementById('qaMoveBar');
      if (bar) bar.style.display = 'none';
      try { toast('مکان دکمه ذخیره شد'); } catch (e) { }
    } catch (e) { }
  }

  /* ---------------- پنجرهٔ «ثبت یادآوری» ---------------- */
  /* ---------------- فهرست یادآوری‌ها ---------------- */
  function remListRows() {
    var list = [];
    try { list = (S.d.reminders || []).slice(); } catch (e) { list = []; }

    list.sort(function (a, b) {
      try { return window.jdnOf(a) - window.jdnOf(b); } catch (e) { return 0; }
    });

    return list;
  }

  function activeRows() {
    return remListRows().filter(function (r) { return r.enabled !== false; });
  }

  function openRemListDialog() {
    try {
      var dlg = document.getElementById('qaRemListDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'qaRemListDlg';
        dlg.className = 'qa-dlg qa-rem-list';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="qa-x" id="qrX" aria-label="بستن">✕</button>' +
          '<div class="qr-head">' +
          '  <div class="qr-title">یادآوری‌ها</div>' +
          '  <div class="qr-sub" id="qrSub"></div>' +
          '</div>' +
          '<button type="button" class="qr-new" id="qrNew"><span class="qr-new-plus">+</span><span>یادآوری جدید</span></button>' +
          '<button type="button" class="qr-menu-row" id="qrActive">' +
          '  <span class="qr-menu-ico">🔔</span>' +
          '  <span class="qr-menu-tx"><b>یادآوری‌های فعال</b><i id="qrActiveSub">—</i></span>' +
          '  <span class="qr-menu-count" id="qrActiveCount">۰</span>' +
          '  <span class="qr-menu-go">‹</span>' +
          '</button>' +
          '<button type="button" class="qr-set-row" id="qrGear">' +
          '  <span class="qr-set-ico">⚙</span>' +
          '  <span class="qr-set-tx"><b>شکلک روی صفحه</b><i>اندازه، جای نمایش و شمارنده</i></span>' +
          '  <span class="qr-menu-go">‹</span>' +
          '</button>' +
          '' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#qrX').onclick = function () { try { dlg.close(); } catch (e) { } };
        

        dlg.querySelector('#qrGear').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(openMenu, 140);
        };

        dlg.querySelector('#qrActive').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(openActiveList, 120);
        };

        dlg.querySelector('#qrNew').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () {
            try {
              if (typeof window.openRem === 'function') window.openRem(null);
            } catch (e) { }
          }, 140);
        };
      }

      var rows = activeRows();
      var sub = dlg.querySelector('#qrSub');
      if (sub) sub.textContent = rows.length ? fa(rows.length) + ' یادآور ثبت شده' : 'هنوز یادآوری نداری';

      var cnt = dlg.querySelector('#qrActiveCount');
      if (cnt) cnt.textContent = fa(rows.length);

      /* اگر پنل باز بماند و یادآوری اضافه/حذف شود، شمارنده هم‌زمان به‌روز شود */
      try {
        if (!dlg.__countTimer) {
          dlg.__countTimer = setInterval(function () {
            try {
              if (!dlg.open) return;
              var n2 = activeRows().length;
              if (cnt && cnt.textContent !== fa(n2)) cnt.textContent = fa(n2);
            } catch (e) { }
          }, 900);
        }
      } catch (e) { }

      var asub = dlg.querySelector('#qrActiveSub');
      if (asub) {
        if (!rows.length) asub.textContent = 'هنوز یادآوری نداری';
        else {
          var nx = rows.slice().sort(function (a, b) {
            try { return window.jdnOf(a) - window.jdnOf(b); } catch (e) { return 0; }
          })[0];
          asub.textContent = 'نزدیک‌ترین: ' + ((nx && nx.title) ? nx.title : 'یادآور') + (nx && window.dateLabel ? ' · ' + window.dateLabel(nx) : '');
        }
      }

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- فهرست زیبای یادآوری‌های فعال ---------------- */
  function openActiveList() {
    try {
      var __d0 = document.getElementById('qaActiveDlg');
      if (__d0 && __d0.open) return;
      var dlg = document.getElementById('qaActiveDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'qaActiveDlg';
        dlg.className = 'qa-dlg qa-active-list';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="qal-head">' +
          '  <button type="button" class="qal-back" id="qalBack" aria-label="بازگشت">‹</button>' +
          '  <div class="qal-ttx"><b>یادآوری‌های فعال</b><i id="qalSub"></i></div>' +
          '  <button type="button" class="qal-new" id="qalNew" aria-label="یادآوری جدید">+</button>' +
          '</div>' +
          '<div class="qal-list" id="qalList"></div>' +
          '<div class="qal-foot"><button type="button" class="qal-close" id="qalClose">بستن</button></div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#qalBack').onclick = function () {
          try { dlg.close(); } catch (e) { }
          /* مبدأ این صفحه، پنل یادآوری‌هاست */
          setTimeout(function () {
            try { openRemListDialog(); } catch (e) { }
          }, 120);
        };

        dlg.querySelector('#qalClose').onclick = function () { try { dlg.close(); } catch (e) { } };

        dlg.querySelector('#qalNew').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () {
            try { if (typeof window.openRem === 'function') window.openRem(null); } catch (e) { }
          }, 140);
        };
      }

      var sigRows = activeRows();
      var sig = sigRows.map(function (r) { return r.id + '|' + (r.title || '') + '|' + r.jy + '/' + r.jm + '/' + r.jd + '|' + r.hour + ':' + r.minute + '|' + (r.repeat || '') + '|' + (r.enabled !== false); }).join('~');
      if (dlg.open && dlg.__sig === sig) return;
      dlg.__sig = sig;

      var list = dlg.querySelector('#qalList');
      list.textContent = '';

      var rows = activeRows();
      var subEl = dlg.querySelector('#qalSub');
      if (subEl) subEl.textContent = rows.length ? fa(rows.length) + ' یادآور' : 'خالی';

      if (!rows.length) {
        var e = document.createElement('div');
        e.className = 'qal-empty';
        e.innerHTML = '<b>یادآوری‌ای نداری</b><span>با دکمهٔ + یکی بساز</span>';
        list.appendChild(e);
      }

      var today = 0;
      try { today = (window.effToday ? effToday() : window.todayJdn()); } catch (e) { today = 0; }

      var REPEAT_T = { once: '', daily: 'هر روز', weekly: 'هر هفته', monthly: 'هر ماه' };

      function nextJdnOf(r) {
        try {
          if (typeof window.MYC_REM_NEXT === 'function') return MYC_REM_NEXT(r);
          return window.jdnOf(r);
        } catch (e) { return 0; }
      }

      function remCountdown(r) {
        try {
          var jd = nextJdnOf(r);
          var dd = jd - today;
          if (dd < 0) return { t: 'گذشته', cls: 'late' };
          if (dd === 0) return { t: 'امروز', cls: 'today' };
          if (dd === 1) return { t: 'فردا', cls: '' };
          if (dd <= 30) return { t: fa(dd) + ' روز مانده', cls: '' };
          return { t: fa(Math.round(dd / 30)) + ' ماه مانده', cls: '' };
        } catch (e) { return { t: '', cls: '' }; }
      }

      var PAGE = 40;
      var shown = Math.min(rows.length, PAGE);

      function paintRows() {
        list.textContent = '';

        if (!rows.length) {
          var e0 = document.createElement('div');
          e0.className = 'qal-empty';
          e0.innerHTML = '<b>یادآوری‌ای نداری</b><span>با دکمهٔ پایین یک یادآور بساز</span>';

          var add0 = document.createElement('button');
          add0.type = 'button';
          add0.className = 'qal-empty-add';
          add0.textContent = '+ یادآور جدید';
          add0.onclick = function () {
            try { dlg.close(); } catch (e) { }
            setTimeout(function () {
              try { if (typeof window.openRem === 'function') window.openRem(null); } catch (e) { }
            }, 140);
          };
          e0.appendChild(add0);

          list.appendChild(e0);
          return;
        }

        rows.slice(0, shown).forEach(function (r) {
          var row = document.createElement('div');
          row.className = 'qal-row';

          var ico = document.createElement('span');
          ico.className = 'qal-ico';
          ico.textContent = r.icon || '🔔';

          var tx = document.createElement('span');
          tx.className = 'qal-tx';

          var b = document.createElement('b');
          b.textContent = r.title || 'یادآور';
          tx.appendChild(b);

          var meta = document.createElement('i');
          var parts = [];
          try { if (window.dateLabel) parts.push(window.dateLabel(r)); } catch (e) { }
          if (r.hour != null) {
            parts.push(fa(String(r.hour).padStart(2, '0')) + ':' + fa(String(r.minute == null ? 0 : r.minute).padStart(2, '0')));
          }
          if (r.repeat && REPEAT_T[r.repeat]) parts.push(REPEAT_T[r.repeat]);
          meta.textContent = parts.join(' · ');
          tx.appendChild(meta);

          var pill = document.createElement('span');
          pill.className = 'qal-pill';
          var cd = remCountdown(r);
          pill.textContent = cd.t;
          if (cd.cls) pill.classList.add(cd.cls);

          if (r.repeat && r.repeat !== 'once') {
            pill.textContent = 'تکرار · ' + pill.textContent;
          }

          var go = document.createElement('span');
          go.className = 'qal-go';
          go.textContent = '‹';

          row.append(ico, tx, pill, go);

          row.onclick = function () {
            try { dlg.close(); } catch (e) { }
            setTimeout(function () {
              try { if (typeof window.openRem === 'function') window.openRem(r); } catch (e) { }
            }, 140);
          };

          list.appendChild(row);
        });

        if (rows.length > shown) {
          var more = document.createElement('button');
          more.type = 'button';
          more.className = 'qal-more';
          more.textContent = 'نمایش ' + fa(Math.min(PAGE, rows.length - shown)) + ' یادآور بیشتر';
          more.onclick = function () {
            shown = Math.min(rows.length, shown + PAGE);
            paintRows();
          };
          list.appendChild(more);
        }
      }

      paintRows();

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  function openMenu() {
    try {
      var dlg = document.getElementById('qaMenuDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'qaMenuDlg';
        dlg.className = 'qa-dlg qa-menu';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="qa-x" id="qaMenuX" aria-label="بستن">✕</button>' +
          '<div class="qa-head">' +
          '  <div class="qa-big"><span>+</span></div>' +
          '  <div class="qa-title">ثبت یادآوری</div>' +
          '  <div class="qa-sub" id="qaMenuSub">یادآور تازه بساز یا ظاهر دکمه را عوض کن</div>' +
          '</div>' +
          '<div class="qa-rows">' +
          '  <button type="button" class="qa-row primary" id="qaNew">+ یادآوری جدید</button>' +
          '  <button type="button" class="qa-row" id="qaEditBtn">ویرایش دکمه</button>' +
          '  <button type="button" class="qa-row" id="qaMoveBtn">جابجایی دکمه</button>' +
          '  <button type="button" class="qa-row ghost" id="qaCloseBtn">بستن</button>' +
          '</div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#qaMenuX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#qaCloseBtn').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#qaMoveBtn').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(startMoveMode, 140);
        };
        dlg.querySelector('#qaEditBtn').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(openEditor, 120);
        };
        dlg.querySelector('#qaNew').onclick = function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () {
            try {
              if (typeof window.openRem === 'function') window.openRem(null);
              else if (typeof window.fabAdd === 'function') window.fabAdd();
            } catch (e) { }
          }, 140);
        };
      }

      var sub = dlg.querySelector('#qaMenuSub');
      if (sub) {
        var n = 0;
        try { n = (S.d.reminders || []).length; } catch (e) { n = 0; }
        sub.textContent = n
          ? fa(n) + ' یادآور داری؛ تازه‌اش را بساز یا ظاهر دکمه را عوض کن'
          : 'هنوز یادآوری نداری؛ با یکی تازه شروع کن';
      }

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- پنل «ویرایش دکمه» ---------------- */
  function openEditor() {
    try {
      var c = cfg();
      var dlg = document.getElementById('qaEditDlg');

      if (!dlg) {
        var shapesHtml = SHAPES.map(function (s2) {
          return '<button type="button" class="qa-shape" data-shape="' + s2[0] + '"><i class="qsh qsh-' + s2[0] + '"></i><b>' + s2[1] + '</b></button>';
        }).join('');

        var colorsHtml = COLORS.map(function (col) {
          return '<button type="button" class="qa-color" data-color="' + col + '" style="background:' + col + '"></button>';
        }).join('');

        var plusHtml = PLUS_COLORS.map(function (col) {
          return '<button type="button" class="qa-color small" data-plus="' + col + '" style="background:' + col + '"></button>';
        }).join('');

        dlg = document.createElement('dialog');
        dlg.id = 'qaEditDlg';
        dlg.className = 'qa-dlg qa-edit';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="qa-x" id="qaEditX" aria-label="بستن">✕</button>' +
          '<div class="qa-scroll">' +
          '<div class="qa-head small">' +
          '  <div class="qa-title">ویرایش دکمه</div>' +
          '  <div class="qa-sub">ظاهر و جای دکمه را خودت تعیین کن</div>' +
          '</div>' +
          '<div class="qa-stage"><div class="qa-prev" id="qaPrev"><span>+</span></div></div>' +
          '<div class="qa-body">' +
          '  <div class="qa-f"><label>اندازه <b id="qaSizeV">۵۶</b></label>' +
          '    <input id="qaSize" type="range" min="36" max="88" step="2"></div>' +
          '  <div class="qa-f"><label>اندازهٔ علامت <b id="qaPlusV">۱۰۰٪</b></label>' +
          '    <input id="qaPlus" type="range" min="40" max="200" step="5"></div>' +
          '  <div class="qa-f"><label>شفافیت <b id="qaOpV">۰٪</b></label>' +
          '    <input id="qaOp" type="range" min="0" max="70" step="5"></div>' +
          '  <div class="qa-f"><label>شکل</label><div class="qa-shapes">' + shapesHtml + '</div></div>' +
          '  <div class="qa-f"><label>رنگ دکمه</label><div class="qa-colors">' + colorsHtml + '</div></div>' +
          '  <div class="qa-f"><label>رنگ علامت</label><div class="qa-colors">' + plusHtml + '</div></div>' +
          '  <div class="qa-f"><label>نمایش</label>' +
          '    <label class="qa-check"><input id="qaOn" type="checkbox"> نمایش دکمه روی صفحه</label>' +
          '    <label class="qa-check"><input id="qaAll" type="checkbox"> در همهٔ صفحه‌ها</label>' +
          '    <label class="qa-check sub"><input id="qaHome" type="checkbox"> در صفحهٔ اصلی</label>' +
          '    <label class="qa-check sub"><input id="qaCal" type="checkbox"> در تقویم</label>' +
          '  </div>' +
          '</div>' +
          '</div>' +
          '<div class="qa-foot">' +
          '  <button type="button" class="qa-btn ghost" id="qaReset">پیش‌فرض</button>' +
          '  <button type="button" class="qa-btn primary" id="qaSave">ذخیره</button>' +
          '</div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#qaEditX').onclick = function () { try { dlg.close(); } catch (e) { } };

        dlg.querySelectorAll('.qa-shape').forEach(function (b) {
          b.onclick = function () {
            var q = cfg();
            q.shape = b.getAttribute('data-shape');
            saveCfg();
            paintEditor();
          };
        });

        dlg.querySelectorAll('.qa-color[data-color]').forEach(function (b) {
          b.onclick = function () {
            var q = cfg();
            q.color = b.getAttribute('data-color');
            saveCfg();
            paintEditor();
          };
        });

        dlg.querySelectorAll('.qa-color[data-plus]').forEach(function (b) {
          b.onclick = function () {
            var q = cfg();
            q.plusColor = b.getAttribute('data-plus');
            saveCfg();
            paintEditor();
          };
        });

        var bindRange = function (id, key, fmt, valId) {
          var r = dlg.querySelector('#' + id);
          r.oninput = function () {
            var q = cfg();
            q[key] = Number(r.value);
            saveCfg();
            var v = dlg.querySelector('#' + valId);
            if (v) v.textContent = fmt(r.value);
            paintEditor();
            sync();
          };
        };

        bindRange('qaSize', 'size', function (v) { return fa(v); }, 'qaSizeV');
        bindRange('qaPlus', 'plus', function (v) { return fa(v) + '٪'; }, 'qaPlusV');
        /* شفافیت: ۰٪ کاملاً مات، ۷۰٪ بیشترین شفافیت */
        (function () {
          var r = dlg.querySelector('#qaOp');
          var v = dlg.querySelector('#qaOpV');
          r.oninput = function () {
            var q = cfg();
            q.opacity = 100 - Number(r.value);
            saveCfg();
            if (v) v.textContent = fa(r.value) + '٪';
            paintEditor();
            sync();
          };
        })();

        var bindCheck = function (id, key, after) {
          var cb = dlg.querySelector('#' + id);
          cb.onchange = function () {
            var q = cfg();
            q[key] = cb.checked;
            saveCfg();
            if (after) after(q);
            paintEditor();
            sync();
          };
        };

        bindCheck('qaOn', 'on');
        bindCheck('qaAll', 'all');
        bindCheck('qaHome', 'home');
        bindCheck('qaCal', 'calendar');

        dlg.querySelector('#qaReset').onclick = function () {
          try {
            S.d.settings.quickAdd = JSON.parse(JSON.stringify(DEFAULTS));
            saveCfg();
            paintEditor();
            sync();
            try { toast('دکمه به حالت پیش‌فرض برگشت'); } catch (e) { }
          } catch (e) { }
        };

        dlg.querySelector('#qaSave').onclick = function () {
          try { dlg.close(); } catch (e) { }
          try { toast('دکمه ذخیره شد'); } catch (e) { }
          sync();
        };
      }

      paintEditor();
      sync();

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  function paintEditor() {
    try {
      var dlg = document.getElementById('qaEditDlg');
      if (!dlg) return;

      var c = cfg();
      var d = dims(c);

      var prev = dlg.querySelector('#qaPrev');
      prev.style.width = d.w + 'px';
      prev.style.height = d.h + 'px';
      prev.style.borderRadius = d.r;
      prev.style.opacity = String(Math.max(0.3, Math.min(1, (Number(c.opacity) || 100) / 100)));
      prev.style.background = 'linear-gradient(140deg,' + c.color + ',color-mix(in srgb,' + c.color + ' 62%,#000))';
      prev.style.boxShadow = '0 12px 26px color-mix(in srgb,' + c.color + ' 40%,transparent), 0 0 0 5px color-mix(in srgb,' + c.color + ' 14%,transparent)';

      var sp = prev.querySelector('span');
      sp.style.color = c.plusColor;
      sp.style.fontSize = Math.round(Math.min(d.h * 0.58 * (Math.max(40, Math.min(200, Number(c.plus) || 100)) / 100), d.h * 0.86)) + 'px';

      dlg.querySelector('#qaSize').value = c.size;
      dlg.querySelector('#qaSizeV').textContent = fa(c.size);
      dlg.querySelector('#qaPlus').value = c.plus;
      dlg.querySelector('#qaPlusV').textContent = fa(c.plus) + '٪';
      dlg.querySelector('#qaOp').value = String(100 - c.opacity);

      dlg.querySelector('#qaOpV').textContent = fa(100 - c.opacity) + '٪';

      dlg.querySelectorAll('.qa-shape').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-shape') === c.shape);
      });

      dlg.querySelectorAll('.qa-color[data-color]').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-color').toLowerCase() === String(c.color).toLowerCase());
      });

      dlg.querySelectorAll('.qa-color[data-plus]').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-plus').toLowerCase() === String(c.plusColor).toLowerCase());
      });

      dlg.querySelector('#qaOn').checked = !!c.on;
      dlg.querySelector('#qaAll').checked = !!c.all;
      dlg.querySelector('#qaHome').checked = !!c.home;
      dlg.querySelector('#qaCal').checked = !!c.calendar;

      dlg.querySelectorAll('.qa-check.sub input').forEach(function (x) {
        x.disabled = !!c.all;
        x.parentElement.style.opacity = c.all ? '.5' : '1';
      });
    } catch (e) { }
  }

  /* ---------------- راه‌اندازی ---------------- */
  window.MYC_QUICKADD = {
    refresh: sync,
    menu: openMenu,
    edit: openEditor,
    config: cfg,
    openList: openRemListDialog,
    openActive: openActiveList
  };

  build();
  sync();

  setInterval(sync, 900);
  window.addEventListener('resize', function () { place(); sync(); });
  window.addEventListener('orientationchange', function () { place(); sync(); });
})();
