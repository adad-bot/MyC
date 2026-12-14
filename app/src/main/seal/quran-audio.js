/* ============================================================
   MyC — ترتیل قرآن کریم (ماژول مستقل)
   دادهٔ منابع: quran-audio-data.js (استخراج‌شده از softgozar)
   ذخیره‌سازی: IndexedDB (Blob) + localStorage برای وضعیت
   هیچ بخش دیگری از برنامه تغییر نمی‌کند؛ اتصال فقط از طریق
   دو عنصر تزریقی داخل پنجرهٔ قرآن.
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.MYC_QURAN_AUDIO_DATA;
  if (!DATA) { console.warn('quran-audio-data missing'); return; }

  var LS_KEY = 'myc_quran_audio_v1';
  var SPEEDS = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

  var S = {
    reciter: 'parhizgar',
    unit: 1,
    speed: 1,
    repeat: false,
    autoNext: false,
    wifiOnly: false,
    open: false,
    lastPos: {}
  };

  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    for (var k in saved) if (Object.prototype.hasOwnProperty.call(saved, k)) S[k] = saved[k];
  } catch (e) { }

  function saveState() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { }
  }

  function reciter() {
    for (var i = 0; i < DATA.reciters.length; i++) if (DATA.reciters[i].id === S.reciter) return DATA.reciters[i];
    return DATA.reciters[0];
  }

  function unitList(r) {
    if (r.type === 'surah') return DATA.surahs;
    return DATA.juz;
  }

  function unitName(r, n) {
    var list = unitList(r);
    for (var i = 0; i < list.length; i++) if (list[i].n === n) return list[i].name;
    return (r.type === 'surah' ? 'سوره ' : 'جزء ') + n;
  }

  function unitUrl(r, n) {
    return r.files[n] || '';
  }

  /* ---------------- IndexedDB ---------------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var req = indexedDB.open('myc_quran_audio_db', 1);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
        if (!d.objectStoreNames.contains('partials')) d.createObjectStore('partials');
      };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error); };
    });
    return dbp;
  }

  function idbGet(store, key) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readonly');
        var rq = t.objectStore(store).get(key);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  function idbPut(store, key, val) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readwrite');
        t.objectStore(store).put(val, key);
        t.oncomplete = function () { res(true); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }

  function idbDel(store, key) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readwrite');
        t.objectStore(store).delete(key);
        t.oncomplete = function () { res(true); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }

  function idbKeys(store) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readonly');
        var rq = t.objectStore(store).getAllKeys();
        rq.onsuccess = function () { res(rq.result || []); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  function idbAll(store) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readonly');
        var rq = t.objectStore(store).getAll();
        rq.onsuccess = function () { res(rq.result || []); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  function keyOf(r, n) { return r.id + '/' + r.type + '/' + n; }

  /* ---------------- دانلود ---------------- */
  var dl = { key: '', ctrl: null, paused: false, active: false, written: 0, total: 0, url: '' };

  function fmtSize(b) {
    if (!b) return '—';
    if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' کیلوبایت';
    return (b / (1024 * 1024)).toFixed(1) + ' مگابایت';
  }

  function fmtTime(s) {
    s = Math.max(0, Math.floor(s || 0));
    var m = Math.floor(s / 60), ss = s % 60;
    return ('0' + m).slice(-2) + ':' + ('0' + ss).slice(-2);
  }

  function isWifi() {
    try {
      var c = navigator.connection || navigator.webkitConnection;
      if (!c) return true;
      if (c.type === 'wifi' || c.type === 'ethernet') return true;
      if (c.effectiveType && c.effectiveType.indexOf('4g') >= 0) return true;
      return false;
    } catch (e) { return true; }
  }

  function dlStatusText() {
    if (!dl.active) return '';
    if (dl.paused) return 'متوقف';
    return 'در حال دانلود…';
  }

  function startDownload(r, n, thenPlay, onDone) {
    var url = unitUrl(r, n);
    var key = keyOf(r, n);

    if (!url) { toast('برای این مورد لینک صوتی موجود نیست'); return; }

    if (dl.active && dl.key !== key) { toast('یک دانلود دیگر در جریان است'); return; }

    var confirmStart = function () {
      dl.key = key;
      dl.url = url;
      dl.active = true;
      dl.paused = false;
      dl.ctrl = new AbortController();
      paintAll();

      var p = idbGet('partials', key).catch(function () { return null; });

      p.then(function (part) {
        var start = 0;
        var chunks = [];
        if (part && part.chunks && part.chunks.length) {
          chunks = part.chunks;
          for (var i = 0; i < chunks.length; i++) start += chunks[i].byteLength;
        }

        dl.chunks = chunks;

        var headers = { 'User-Agent': 'Mozilla/5.0' };
        if (start > 0) headers['Range'] = 'bytes=' + start + '-';

        return fetch(url, { headers: headers, signal: dl.ctrl.signal, cache: 'no-store' })
          .then(function (res) {
            if (!res.ok && res.status !== 206) throw new Error('HTTP ' + res.status);
            var len = Number(res.headers.get('content-length') || 0);
            dl.total = start + (len || 0);
            dl.written = start;

            var reader = res.body.getReader();
            var t0 = Date.now(), startBytes = start;

            function pump() {
              return reader.read().then(function (step) {
                if (step.done) {
                  var blob = new Blob(chunks, { type: 'audio/mpeg' });
                  return idbPut('files', key, blob)
                    .then(function () { return idbDel('partials', key); })
                    .then(function () {
                      dl.active = false;
                      paintAll();
                      toast('دانلود کامل شد');
                      if (onDone) onDone(true);
                      if (thenPlay) playUnit(r, n, true);
                    });
                }

                chunks.push(step.value);
                dl.written += step.value.byteLength;

                /* ذخیرهٔ موقت هر ۲ ثانیه برای ادامهٔ دانلود */
                var now = Date.now();
                if (now - t0 > 2000) {
                  t0 = now;
                  try {
                    idbPut('partials', key, { chunks: chunks.slice(), url: url, at: now });
                  } catch (e) { }
                }

                paintProgress();
                return pump();
              });
            }

            return pump();
          });
      }).catch(function (err) {
        try {
          if (dl.chunks && dl.chunks.length) {
            idbPut('partials', dl.key, { chunks: dl.chunks.slice(), url: dl.url, at: Date.now() });
          }
        } catch (e) { }
        dl.active = false;
        if (err && err.name === 'AbortError') {
          toast(dl.cancelled ? 'دانلود لغو شد' : 'دانلود متوقف شد');
        } else {
          toast('دانلود ناموفق بود؛ دوباره تلاش کن');
        }
        paintAll();
      });
    };

    if (S.wifiOnly && !isWifi()) {
      if (typeof window.mycConfirm === 'function') {
        window.mycConfirm('دانلود فقط با Wi-Fi فعال است. با دادهٔ همراه دانلود شود؟',
          confirmStart, null, { title: 'دانلود با دادهٔ همراه', icon: '📶', yes: 'دانلود کن' });
      }
      return;
    }

    confirmStart();
  }

  function stopDownload(cancel) {
    try {
      dl.cancelled = !!cancel;
      if (dl.ctrl) dl.ctrl.abort();
    } catch (e) { }
    if (cancel) {
      var key = dl.key;
      dl.active = false;
      try { idbDel('partials', key); } catch (e) { }
      try { paintAll(); } catch (e) { }
    } else {
      dl.paused = true;
      paintAll();
    }
  }

  /* ---------------- پخش ---------------- */
  var audio = new Audio();
  audio.preload = 'auto';
  var currentUrl = null;
  var playing = { reciter: null, unit: null };

  function blobUrlFor(r, n) {
    return idbGet('files', keyOf(r, n)).then(function (blob) {
      if (!blob) return '';
      if (currentUrl) { try { URL.revokeObjectURL(currentUrl); } catch (e) { } currentUrl = null; }
      currentUrl = URL.createObjectURL(blob);
      return currentUrl;
    });
  }

  function setMediaSession(r, n) {
    try {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: unitName(r, n),
        artist: r.name,
        album: 'ترتیل قرآن کریم — MyC'
      });
      navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
      navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { stepUnit(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { stepUnit(1); });
      navigator.mediaSession.setActionHandler('seekbackward', function () { seekBy(-10); });
      navigator.mediaSession.setActionHandler('seekforward', function () { seekBy(10); });
    } catch (e) { }
  }

  function playUnit(r, n, force) {
    var key = keyOf(r, n);
    return idbGet('files', key).then(function (blob) {
      if (!blob) {
        if (!force) { askDownload(r, n); return; }
        return;
      }
      playing.reciter = r; playing.unit = n;
      blobUrlFor(r, n).then(function (u) {
        if (!u) return;
        audio.src = u;
        audio.playbackRate = Number(S.speed) || 1;
        try { audio.preservesPitch = true; audio.webkitPreservesPitch = true; } catch (e) { }
        var pos = Number((S.lastPos || {})[key] || 0);
        if (pos > 1) { try { audio.currentTime = pos; } catch (e) { } }
        audio.play().catch(function () { });
        setMediaSession(r, n);
        S.lastUnit = n;
        S.lastReciter = r.id;
        saveState();
        paintAll();
      });
    });
  }

  function stepUnit(dir) {
    var r = reciter();
    var list = unitList(r);
    var n = playing.unit || S.unit;
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].n === n) idx = i;
    var ni = idx + dir;
    if (ni < 0 || ni >= list.length) return;
    var nn = list[ni].n;
    S.unit = nn; saveState();
    idbGet('files', keyOf(r, nn)).then(function (b) {
      if (!b) { askDownload(r, nn); return; }
      playUnit(r, nn, true);
    });
  }

  function seekBy(sec) {
    try { audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + sec)); } catch (e) { }
  }

  /* ---------------- پرسش دانلود قبل از پخش ---------------- */
  function askDownload(r, n) {
    var dlg = document.getElementById('qaAskDlg');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'qaAskDlg';
      dlg.className = 'qa-audio-ask';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="qaa-ico">🎧</div>' +
        '<h2>دانلود ترتیل</h2>' +
        '<p class="qaa-tx">برای پخش آفلاین ترتیل قرآن با صدای قاری انتخاب‌شده، ابتدا لازم است فایل صوتی موردنظر دانلود شود.</p>' +
        '<div class="qaa-rows" id="qaaRows"></div>' +
        '<div class="qaa-btns">' +
        '  <button type="button" class="primary" id="qaaPlay">دانلود و پخش</button>' +
        '  <button type="button" class="btn" id="qaaDl">دانلود</button>' +
        '  <button type="button" id="qaaNo">انصراف</button>' +
        '</div></form>';
      document.body.appendChild(dlg);

      dlg.querySelector('#qaaNo').onclick = function () { try { dlg.close(); } catch (e) { } };
    }

    dlg.querySelector('#qaaRows').innerHTML =
      '<div class="qaa-row"><span>قاری</span><b>' + r.name + '</b></div>' +
      '<div class="qaa-row"><span>' + (r.type === 'surah' ? 'سوره' : 'جزء') + '</span><b>' + unitName(r, n) + '</b></div>' +
      '<div class="qaa-row"><span>وضعیت</span><b>دانلود نشده</b></div>';

    dlg.querySelector('#qaaPlay').onclick = function () { try { dlg.close(); } catch (e) { } startDownload(r, n, true, null); };
    dlg.querySelector('#qaaDl').onclick = function () { try { dlg.close(); } catch (e) { } startDownload(r, n, false, null); };

    if (!dlg.open) dlg.showModal();
  }

  /* ---------------- رابط کاربری ---------------- */
  var ui = {};
  var built = false;

  function toast(msg) {
    try { if (window.toast) window.toast(msg); } catch (e) { }
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function build() {
    if (built) return;
    var dlg = document.getElementById('ayahDlg');
    if (!dlg) return;

    var form = dlg.querySelector('form');
    if (!form) return;

    /* دکمهٔ ورود */
    var btnRow = el('div', 'qa-audio-entry');
    var btn = el('button', 'qa-audio-btn');
    btn.type = 'button';
    btn.innerHTML = '<span class="qab-ico">🎧</span><span>ترتیل قرآن کریم</span>';
    btn.addEventListener('click', function () { togglePanel(true); });
    btnRow.appendChild(btn);

    var ref = dlg.querySelector('#ayahRef');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(btnRow, ref.nextSibling);
    else form.insertBefore(btnRow, form.firstChild);

    /* پنل */
    var panel = el('div', 'qa-audio-panel');
    panel.id = 'qaAudioPanel';
    panel.innerHTML =
      '<div class="qap-head">' +
      '  <button type="button" class="qap-collapse" id="qapCollapse" aria-label="جمع کردن">⌃</button>' +
      '  <div class="qap-title">ترتیل قرآن کریم</div>' +
      '  <button type="button" class="qap-settings" id="qapSettings" aria-label="تنظیمات">⚙</button>' +
      '</div>' +
      '<div class="qap-body" id="qapBody">' +
      '  <div class="qap-row"><label>قاری</label><select id="qapReciter"></select></div>' +
      '  <div class="qap-row"><label id="qapUnitLbl">سوره</label><select id="qapUnit"></select></div>' +
      '  <div class="qap-meta" id="qapMeta"></div>' +
      '  <div class="qap-bar"><i id="qapBar"></i></div>' +
      '  <div class="qap-progress-tx" id="qapProgTx"></div>' +
      '  <div class="qap-actions">' +
      '    <button type="button" class="primary" id="qapPlayBtn">▶ پخش</button>' +
      '    <button type="button" class="btn" id="qapDlBtn">⬇ دانلود</button>' +
      '    <button type="button" class="btn" id="qapDelBtn">حذف فایل</button>' +
      '  </div>' +
      '  <div class="qap-player" id="qapPlayer">' +
      '    <div class="qpp-title" id="qppTitle">—</div>' +
      '    <input type="range" id="qppSeek" min="0" max="1000" value="0" step="1">' +
      '    <div class="qpp-times"><span id="qppCur">00:00</span><span id="qppDur">00:00</span></div>' +
      '    <div class="qpp-ctrls">' +
      '      <button type="button" data-a="prev">⏮</button>' +
      '      <button type="button" data-a="back">−۱۰</button>' +
      '      <button type="button" data-a="restart">↺</button>' +
      '      <button type="button" data-a="stop">■</button>' +
      '      <button type="button" class="qpp-play" data-a="play">▶</button>' +
      '      <button type="button" data-a="fwd">+۱۰</button>' +
      '      <button type="button" data-a="next">⏭</button>' +
      '    </div>' +
      '    <div class="qpp-opts">' +
      '      <label>سرعت <select id="qppSpeed"></select></label>' +
      '      <label class="qpp-chk"><input type="checkbox" id="qppRepeat"> تکرار</label>' +
      '      <label class="qpp-chk"><input type="checkbox" id="qppAuto"> پخش بعدی</label>' +
      '      <label class="qpp-chk"><input type="checkbox" id="qppWifi"> فقط Wi-Fi</label>' +
      '    </div>' +
      '  </div>' +
      '  <div class="qap-manage">' +
      '    <button type="button" class="qap-mgr-toggle" id="qapMgrBtn">مدیریت صوت‌های دانلودشده</button>' +
      '    <div class="qap-mgr" id="qapMgr"></div>' +
      '  </div>' +
      '</div>';

    form.insertBefore(panel, form.querySelector('.dact'));

    ui.panel = panel;
    ui.reciter = panel.querySelector('#qapReciter');
    ui.unit = panel.querySelector('#qapUnit');
    ui.unitLbl = panel.querySelector('#qapUnitLbl');
    ui.meta = panel.querySelector('#qapMeta');
    ui.bar = panel.querySelector('#qapBar');
    ui.progTx = panel.querySelector('#qapProgTx');
    ui.playBtn = panel.querySelector('#qapPlayBtn');
    ui.dlBtn = panel.querySelector('#qapDlBtn');
    ui.delBtn = panel.querySelector('#qapDelBtn');
    ui.title = panel.querySelector('#qppTitle');
    ui.seek = panel.querySelector('#qppSeek');
    ui.cur = panel.querySelector('#qppCur');
    ui.dur = panel.querySelector('#qppDur');
    ui.speed = panel.querySelector('#qppSpeed');
    ui.repeat = panel.querySelector('#qppRepeat');
    ui.auto = panel.querySelector('#qppAuto');
    ui.wifi = panel.querySelector('#qppWifi');
    ui.mgr = panel.querySelector('#qapMgr');
    ui.mgrBtn = panel.querySelector('#qapMgrBtn');

    DATA.reciters.forEach(function (r) {
      var o = document.createElement('option');
      o.value = r.id; o.textContent = r.name;
      ui.reciter.appendChild(o);
    });

    SPEEDS.forEach(function (v) {
      var o = document.createElement('option');
      o.value = String(v);
      o.textContent = String(v).replace('.', '٫') + '×';
      ui.speed.appendChild(o);
    });

    ui.reciter.value = S.reciter;
    ui.speed.value = String(S.speed || 1);
    ui.repeat.checked = !!S.repeat;
    ui.auto.checked = !!S.autoNext;
    ui.wifi.checked = !!S.wifiOnly;

    fillUnits();

    ui.reciter.onchange = function () {
      S.reciter = ui.reciter.value;
      S.unit = 1;
      saveState();
      fillUnits();
      paintAll();
    };

    ui.unit.onchange = function () {
      S.unit = Number(ui.unit.value);
      saveState();
      paintAll();
    };

    ui.playBtn.onclick = function () {
      var r = reciter();
      idbGet('files', keyOf(r, S.unit)).then(function (b) {
        if (!b) askDownload(r, S.unit);
        else playUnit(r, S.unit, true);
      });
    };

    ui.dlBtn.onclick = function () {
      if (dl.active && !dl.paused) { stopDownload(false); return; }
      if (dl.active && dl.paused) { startDownload(reciter(), S.unit, false, null); return; }
      startDownload(reciter(), S.unit, false, null);
    };

    ui.delBtn.onclick = function () {
      var r = reciter();
      var doDel = function () {
        idbDel('files', keyOf(r, S.unit)).then(function () { paintAll(); toast('فایل حذف شد'); });
      };

      if (typeof window.mycConfirm === 'function') {
        window.mycConfirm('فایل «' + unitName(r, S.unit) + '» از ' + r.name + ' حذف شود؟',
          doDel, null, { danger: true, title: 'حذف فایل صوتی', icon: '🗑', yes: 'حذف کن' });
      }
    };

    panel.querySelector('#qapCollapse').onclick = function () { togglePanel(false); };

    panel.querySelectorAll('.qpp-ctrls button').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a');
        if (a === 'play') { if (audio.paused) audio.play().catch(function () { }); else audio.pause(); }
        else if (a === 'stop') { audio.pause(); try { audio.currentTime = 0; } catch (e) { } }
        else if (a === 'restart') { try { audio.currentTime = 0; audio.play().catch(function () { }); } catch (e) { } }
        else if (a === 'back') seekBy(-10);
        else if (a === 'fwd') seekBy(10);
        else if (a === 'prev') stepUnit(-1);
        else if (a === 'next') stepUnit(1);
        paintPlayer();
      };
    });

    ui.speed.onchange = function () {
      S.speed = Number(ui.speed.value) || 1;
      audio.playbackRate = S.speed;
      try { audio.preservesPitch = true; audio.webkitPreservesPitch = true; } catch (e) { }
      saveState();
      toast('سرعت پخش: ' + ui.speed.value);
    };

    ui.repeat.onchange = function () { S.repeat = ui.repeat.checked; saveState(); };
    ui.auto.onchange = function () { S.autoNext = ui.auto.checked; saveState(); };
    ui.wifi.onchange = function () { S.wifiOnly = ui.wifi.checked; saveState(); };

    ui.seek.oninput = function () {
      try {
        if (!audio.duration) return;
        audio.currentTime = (Number(ui.seek.value) / 1000) * audio.duration;
      } catch (e) { }
    };

    ui.mgrBtn.onclick = function () { paintManager(true); };

    audio.addEventListener('timeupdate', function () {
      paintPlayer();
      if (playing.reciter && playing.unit != null) {
        S.lastPos[keyOf(playing.reciter, playing.unit)] = audio.currentTime;
      }
    });

    audio.addEventListener('play', paintPlayer);
    audio.addEventListener('pause', paintPlayer);

    audio.addEventListener('ended', function () {
      if (S.repeat) { audio.currentTime = 0; audio.play().catch(function () { }); return; }
      if (S.autoNext) { stepUnit(1); return; }
      paintPlayer();
    });

    built = true;
  }

  function fillUnits() {
    var r = reciter();
    var list = unitList(r);
    ui.unitLbl.textContent = r.type === 'surah' ? 'سوره' : 'جزء';
    ui.unit.textContent = '';
    list.forEach(function (u2) {
      var o = document.createElement('option');
      o.value = String(u2.n);
      o.textContent = r.type === 'surah' ? (u2.n + '. ' + u2.name) : u2.name;
      ui.unit.appendChild(o);
    });

    var exists = list.some(function (x) { return x.n === S.unit; });
    if (!exists) S.unit = 1;
    ui.unit.value = String(S.unit);
  }

  function togglePanel(open) {
    build();
    if (!ui.panel) return;
    S.open = (open != null) ? !!open : !S.open;
    ui.panel.classList.toggle('open', S.open);
    if (S.open) { paintAll(); }
    saveState();
  }

  function paintMeta() {
    var r = reciter();
    var key = keyOf(r, S.unit);
    ui.meta.textContent = '';
    idbGet('files', key).then(function (b) {
      var row = el('div', 'qap-meta-row');
      row.appendChild(el('span', null, r.name + ' — ' + unitName(r, S.unit)));
      row.appendChild(el('b', null, b ? 'آمادهٔ پخش (دانلودشده)' : 'دانلود نشده'));
      if (b) row.appendChild(el('i', null, fmtSize(b.size)));
      ui.meta.appendChild(row);
    });
    paintReciterCounts(r);
    paintProgress();
  }

  function paintReciterCounts(r) {
    idbKeys('files').then(function (keys) {
      var mine = keys.filter(function (k) { return k.indexOf(r.id + '/') === 0; });
      var total = unitList(r).length;
      var tag = document.getElementById('qapReciterStatus');
      if (!tag) {
        tag = el('div', 'qap-rec-status');
        tag.id = 'qapReciterStatus';
        ui.reciter.parentNode.appendChild(tag);
      }
      tag.textContent = 'دانلودشده: ' + mine.length + ' از ' + total;
    });
  }

  function paintProgress() {
    if (!ui.bar) return;
    if (!dl.active) {
      ui.bar.style.width = '0%';
      ui.progTx.textContent = dl.paused ? 'دانلود متوقف شده — برای ادامه «دانلود» را بزن' : '';
      ui.dlBtn.textContent = dl.paused ? '▶ ادامهٔ دانلود' : '⬇ دانلود';
      return;
    }
    var pct = dl.total ? Math.min(100, Math.round(dl.written / dl.total * 100)) : 0;
    ui.bar.style.width = pct + '%';
    ui.progTx.textContent = pct + '٪ — ' + fmtSize(dl.written) + (dl.total ? ' از ' + fmtSize(dl.total) : '');
    ui.dlBtn.textContent = '⏸ توقف';
  }

  function paintPlayer() {
    if (!ui.title) return;
    var r = playing.reciter || reciter();
    var n = playing.unit != null ? playing.unit : S.unit;
    ui.title.textContent = r.name + ' — ' + unitName(r, n);
    var d = audio.duration || 0;
    ui.cur.textContent = fmtTime(audio.currentTime);
    ui.dur.textContent = fmtTime(d);
    if (d && document.activeElement !== ui.seek) {
      ui.seek.value = String(Math.round(audio.currentTime / d * 1000));
    }
    var pb = ui.panel.querySelector('[data-a="play"]');
    if (pb) pb.textContent = audio.paused ? '▶' : '❚❚';
  }

  function paintManager(force) {
    if (!ui.mgr) return;
    if (!force && !ui.mgr.classList.contains('open')) return;
    ui.mgr.classList.toggle('open', true);

    idbKeys('files').then(function (keys) {
      ui.mgr.textContent = '';
      var by = {};
      keys.forEach(function (k) {
        var p = k.split('/');
        by[p[0]] = by[p[0]] || [];
        by[p[0]].push(k);
      });

      var totalBytes = 0;
      idbAll('files').then(function (blobs) {
        blobs.forEach(function (b) { totalBytes += (b && b.size) || 0; });

        var head = el('div', 'qap-mgr-head', 'حجم کل ترتیل: ' + fmtSize(totalBytes));
        ui.mgr.appendChild(head);

        DATA.reciters.forEach(function (r) {
          var list = by[r.id] || [];
          var row = el('div', 'qap-mgr-row');
          var info = el('div', 'qap-mgr-info');
          info.appendChild(el('b', null, r.name));
          info.appendChild(el('i', null, list.length + ' فایل'));
          row.appendChild(info);

          var delB = el('button', 'qap-mgr-del', 'حذف');
          delB.type = 'button';
          delB.onclick = function () {
            var go = function () {
              Promise.all(list.map(function (k) { return idbDel('files', k); })).then(function () {
                paintAll();
                toast('فایل‌های قاری حذف شد');
              });
            };
            if (typeof window.mycConfirm === 'function') {
              window.mycConfirm('همهٔ فایل‌های ' + r.name + ' حذف شود؟', go, null,
                { danger: true, title: 'حذف فایل‌های قاری', icon: '🗑', yes: 'حذف کن' });
            }
          };
          row.appendChild(delB);
          ui.mgr.appendChild(row);
        });

        var all = el('button', 'qap-mgr-all', 'حذف تمام فایل‌های ترتیل');
        all.type = 'button';
        all.onclick = function () {
          var goAll = function () {
            Promise.all(keys.map(function (k) { return idbDel('files', k); })).then(function () {
              paintAll();
              toast('همهٔ فایل‌ها حذف شد');
            });
          };
          if (typeof window.mycConfirm === 'function') {
            window.mycConfirm('تمام فایل‌های دانلودشدهٔ ترتیل حذف شود؟', goAll, null,
              { danger: true, title: 'حذف همهٔ فایل‌ها', icon: '🗑', yes: 'حذف کن' });
          }
        };
        ui.mgr.appendChild(all);
      });
    });
  }

  function paintAll() {
    try {
      if (!built && !document.getElementById('ayahDlg')) return;
      build();
      if (!ui.panel) return;
      paintMeta();
      paintPlayer();
      paintProgress();
      ui.repeat.checked = !!S.repeat;
      ui.auto.checked = !!S.autoNext;
      ui.wifi.checked = !!S.wifiOnly;
      ui.speed.value = String(S.speed || 1);
      paintManager(false);
    } catch (e) { }
  }

  /* ---------------- اتصال به پنجرهٔ قرآن ---------------- */
  function attach() {
    try {
      build();
      var dlg = document.getElementById('ayahDlg');
      if (dlg && !dlg.__qaHooked) {
        dlg.__qaHooked = true;
        dlg.addEventListener('close', function () {
          try { audio.pause(); } catch (e) { }
        });
      }
    } catch (e) { }
  }

  document.addEventListener('DOMContentLoaded', attach);
  setInterval(attach, 1500);

  window.MYC_QURAN_AUDIO = {
    open: function () { togglePanel(true); attach(); },
    close: function () { togglePanel(false); },
    play: function (reciterId, unit, thenPlay) {
      var r = reciter();
      for (var i = 0; i < DATA.reciters.length; i++) if (DATA.reciters[i].id === reciterId) r = DATA.reciters[i];
      S.reciter = r.id; S.unit = Number(unit) || 1; saveState();
      if (thenPlay) return playUnit(r, S.unit, true);
      startDownload(r, S.unit, false, null);
    },
    status: function () {
      return { reciter: reciter().id, unit: S.unit, speed: S.speed, data: !!DATA };
    },
    _db: { get: idbGet, put: idbPut, del: idbDel, keys: idbKeys },
    _debug: function () {
      return {
        readyState: audio.readyState,
        duration: audio.duration || 0,
        paused: audio.paused,
        currentTime: audio.currentTime || 0,
        rate: audio.playbackRate,
        src: audio.currentSrc ? audio.currentSrc.slice(0, 30) : '',
        playing: playing
      };
    }
  };
})();
