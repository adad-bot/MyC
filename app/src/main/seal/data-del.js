/* =========================================================
   پنل «حذف داده‌ها» در تنظیمات — انتخاب چندگانه، رمز، واگرد
   ========================================================= */
(function () {
  'use strict';

  var GROUPS = [
    ['reminders', 'یادآوری‌ها', '⏰'],
    ['cheques', 'چک‌ها', '🧾'],
    ['loans', 'اقساط و وام‌ها', '📅'],
    ['accounts', 'طلب و بدهی', '⚖️'],
    ['tx', 'تراکنش‌ها', '💳'],
    ['notes', 'یادداشت‌ها', '📝'],
    ['occ', 'مناسبت‌ها و رویدادها', '🎉'],
    ['all', 'همهٔ بانک اطلاعاتی', '🗑']
  ];

  var picked = {};

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function openDataDlg() {
    var dlg = document.getElementById('dataDelDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'dataDelDlg';
      dlg.className = 'dd-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="dd-head"><button type="button" class="dd-x" id="ddX">‹</button>' +
        '  <div class="dd-t">حذف داده‌ها</div>' +
        '  <button type="button" class="dd-done" id="ddClose">بستن</button></div>' +
        '<div class="dd-scroll">' +
        '  <div class="dd-sub">هر بخش را که می‌خواهی پاک کن. بدون تأیید رمز، هیچ داده‌ای حذف نمی‌شود.</div>' +
        '  <div class="dd-list" id="ddList"></div>' +
        '  <button type="button" class="dd-del" id="ddGo">حذف موارد انتخاب‌شده</button>' +
        '</div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#ddX').onclick = function () { try { dlg.close(); } catch (e) { } };
      dlg.querySelector('#ddClose').onclick = function () { try { dlg.close(); } catch (e) { } };
      dlg.querySelector('#ddGo').onclick = askPinThenDelete;
    }

    var list = dlg.querySelector('#ddList');
    list.textContent = '';
    picked = {};

    GROUPS.forEach(function (g) {
      var b = el('button', 'dd-item');
      b.type = 'button';
      b.dataset.k = g[0];
      b.innerHTML = '<span class="dd-ico">' + g[2] + '</span><b>' + g[1] + '</b><span class="dd-chk">✓</span>';

      b.onclick = function () {
        if (g[0] === 'all') {
          var on = !picked.all;
          picked = {};
          if (on) picked.all = true;
        } else {
          if (picked[g[0]]) delete picked[g[0]];
          else picked[g[0]] = true;
          delete picked.all;
        }
        paint();
      };

      list.appendChild(b);
    });

    paint();

    function paint() {
      list.querySelectorAll('.dd-item').forEach(function (b) {
        var k = b.dataset.k;
        var on = !!picked[k];
        if (k !== 'all' && picked.all) on = false;
        b.classList.toggle('on', on);
        b.classList.toggle('muted', k !== 'all' && !!picked.all);
      });
    }

    if (!dlg.open) dlg.showModal();
  }

  function askPinThenDelete() {
    var keys = Object.keys(picked);
    if (!keys.length) { try { toast('اول یک بخش را انتخاب کن'); } catch (e) { } return; }

    var dlg = document.getElementById('dataDelDlg');
    try { dlg.close(); } catch (e) { }

    var needPin = false;
    try { needPin = !!(S.d.settings && S.d.settings.pinHash); } catch (e) { }

    if (needPin) {
      askPin(function (ok) {
        if (ok) doDelete(keys);
      });
    } else {
      confirmDelete(keys);
    }
  }

  /* ورود رمز — از همان رمز برنامه */
  function askPin(cb) {
    var d = document.getElementById('ddPin');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'ddPin';
      d.className = 'dd-dlg dd-pin';
      d.innerHTML =
        '<form method="dialog">' +
        '<div class="dd-head"><div class="dd-t">رمز ورود را بزن</div></div>' +
        '<div class="dd-scroll">' +
        '  <div class="dd-sub">برای حذف داده‌ها باید رمز برنامه را وارد کنی.</div>' +
        '  <input id="ddPinIn" class="dd-pin-in" type="password" inputmode="numeric" maxlength="12" placeholder="••••••">' +
        '  <div class="dd-err" id="ddPinErr"></div>' +
        '  <button type="button" class="dd-del" id="ddPinOk">تأیید رمز</button>' +
        '</div></form>';
      document.body.appendChild(d);
    }

    var inp = d.querySelector('#ddPinIn');
    var err = d.querySelector('#ddPinErr');
    inp.value = '';
    err.textContent = '';

    d.querySelector('#ddPinOk').onclick = function () {
      var v = (inp.value || '').trim();
      var ok = false;

      try {
        if (window.checkPin) ok = !!window.checkPin(v);
        else if (S.d.settings.pinHash) ok = pinHashOf(v) === S.d.settings.pinHash;
      } catch (e) { ok = false; }

      if (!ok) { err.textContent = 'رمز اشتباه است'; return; }

      try { d.close(); } catch (e) { }
      cb(true);
    };

    if (!d.open) d.showModal();
    setTimeout(function () { try { inp.focus(); } catch (e) { } }, 120);
  }

  function pinHashOf(v) {
    try {
      if (typeof window.pinHash === 'function') return window.pinHash(v);
      var h = 5381;
      for (var i = 0; i < v.length; i++) h = ((h << 5) + h + v.charCodeAt(i)) | 0;
      return 'x' + Math.abs(h);
    } catch (e) { return ''; }
  }

  /* تأیید نهایی با پیام زیبا */
  function confirmDelete(keys) {
    var names = GROUPS.filter(function (g) { return keys.indexOf(g[0]) >= 0; }).map(function (g) { return g[1]; });

    licDialog('حذف قطعی؟',
      '<div class="bk-file">' +
      '<div class="bk-row"><span>موارد</span><b>' + names.join('، ') + '</b></div>' +
      '</div>' +
      '<p class="lic-hint">این موارد برای همیشه پاک می‌شوند. تا چند ثانیه امکان بازگردانی هست.</p>',
      [
        { t: 'بله، حذف کن', primary: true, fn: function () { doDelete(keys); } },
        { t: 'منصرف شدم' }
      ],
      { icon: '⚠', tone: 'warn' });
  }

  /* حذف با امکان واگرد */
  function doDelete(keys) {
    var snapshot = {};
    var all = keys.indexOf('all') >= 0;

    function take(field) {
      try { snapshot[field] = JSON.parse(JSON.stringify(S.d[field] || [])); } catch (e) { snapshot[field] = []; }
      S.d[field] = [];
    }

    if (all) {
      ['reminders', 'cheques', 'loans', 'accounts', 'tx', 'notes'].forEach(take);
      try { snapshot.occ = JSON.parse(JSON.stringify(S.d.occ || [])); S.d.occ = []; } catch (e) { }
    } else {
      keys.forEach(function (k) {
        if (k === 'occ') { try { snapshot.occ = JSON.parse(JSON.stringify(S.d.occ || [])); S.d.occ = []; } catch (e) { } }
        else take(k);
      });
    }

    try { save(); } catch (e) { }
    try { render(); } catch (e) { }

    showUndo(snapshot);
  }

  /* نوار واگرد با دایرهٔ شمارش */
  function showUndo(snapshot) {
    var bar = document.getElementById('ddUndo');
    if (bar) bar.remove();

    bar = document.createElement('div');
    bar.id = 'ddUndo';
    bar.className = 'dd-undo';
    bar.innerHTML =
      '<div class="dd-undo-c"><svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="18"></circle><circle class="fg" cx="22" cy="22" r="18"></circle></svg><b id="ddUndoT">۵</b></div>' +
      '<div class="dd-undo-tx"><b>حذف شد</b><i>می‌خواهی برگردانی؟</i></div>' +
      '<button type="button" class="dd-undo-b" id="ddUndoBtn">واگرد</button>';

    document.body.appendChild(bar);

    var left = 8;
    var span = document.getElementById('ddUndoT');
    var fg = bar.querySelector('.fg');
    var total = 283;

    var iv = setInterval(function () {
      left--;
      span.textContent = String(left).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; });
      fg.style.strokeDashoffset = String(total * (1 - left / 8));

      if (left <= 0) {
        clearInterval(iv);
        bar.classList.remove('show');
        setTimeout(function () { bar.remove(); }, 300);
      }
    }, 1000);

    setTimeout(function () { bar.classList.add('show'); }, 30);

    document.getElementById('ddUndoBtn').onclick = function () {
      clearInterval(iv);
      Object.keys(snapshot).forEach(function (k) { S.d[k] = snapshot[k]; });
      try { save(); } catch (e) { }
      try { render(); } catch (e) { }
      bar.classList.remove('show');
      setTimeout(function () { bar.remove(); }, 300);
      try { toast('بازگردانی شد'); } catch (e) { }
    };
  }

  /* اتصال دکمه در تنظیمات */
  function bind() {
    var b = document.getElementById('dataDelBtn');
    if (!b || b.dataset.bound === '1') return;
    b.dataset.bound = '1';
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openDataDlg();
    });
  }

  bind();
  setTimeout(bind, 800);
  setInterval(bind, 2000);

  window.mycDataDelete = openDataDlg;
})();
