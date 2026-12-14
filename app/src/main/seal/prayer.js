/* ============================================================
   MyC — اوقات شرعی
   محاسبهٔ آفلاین اوقات شرعی (روش شیعه: فجر ۱۷٫۷°، مغرب ۴٫۵°)،
   انتخاب استان/شهر، کارت صفحهٔ اصلی، پنجرهٔ کامل با نمودار خورشید،
   آموزش تصویری و قبله‌نما. هماهنگ با تم برنامه.
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    prov: '',
    city: '',
    lat: null,
    lon: null,
    show: true,
    mode: 'full',
    sound: true,
    auto: false,
    rabbana: false,
    adhan: 'adhan-1.mp3',
    bgKind: 'solid',
    bgColor: '#F8FAFC',
    bgPattern: 'eslimi',
    vol: 100,
    vibrate: false,
    alarm: false,
    alarmMin: 5,
    pray: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    assign: {},
    rabbanaSet: {},
    fajrAngle: 17.7,
    maghribAngle: 4.5
  };

  /* استان → شهرها (نام، عرض، طول) */
  var PROVINCES = {
    'تهران': [['تهران', 35.6892, 51.3890], ['شهریار', 35.6590, 51.0580], ['ورامین', 35.3240, 51.6460], ['اسلامشهر', 35.5600, 51.2350], ['رباط‌کریم', 35.4650, 51.0780], ['پاکدشت', 35.4690, 51.6800], ['دماوند', 35.7170, 52.0650]],
    'البرز': [['کرج', 35.8355, 50.9915], ['فردیس', 35.7200, 50.9600], ['نظرآباد', 35.9520, 50.6070], ['هشتگرد', 35.9620, 50.6870]],
    'اصفهان': [['اصفهان', 32.6546, 51.6680], ['کاشان', 33.9831, 51.4364], ['نجف‌آباد', 32.6333, 51.3667], ['خمینی‌شهر', 32.6960, 51.5260], ['شاهین‌شهر', 32.6500, 51.2000], ['شهرضا', 32.0100, 51.8600]],
    'فارس': [['شیراز', 29.5918, 52.5837], ['مرودشت', 29.8750, 52.8020], ['کازرون', 29.6190, 51.6540], ['جهرم', 28.5000, 53.5600], ['فسا', 28.9380, 53.6480], ['لار', 27.6830, 54.3400]],
    'خراسان رضوی': [['مشهد', 36.2605, 59.6168], ['نیشابور', 36.2130, 58.7960], ['سبزوار', 36.2120, 57.6810], ['تربت حیدریه', 35.2740, 59.2190], ['قوچان', 37.1060, 58.5100], ['کاشمر', 35.2380, 58.4650]],
    'آذربایجان شرقی': [['تبریز', 38.0962, 46.2738], ['مراغه', 37.3890, 46.2390], ['مرند', 38.4320, 45.7740], ['اهر', 38.4750, 47.0700], ['بناب', 37.3400, 46.0560]],
    'آذربایجان غربی': [['ارومیه', 37.5527, 45.0761], ['خوی', 38.5500, 44.9520], ['میاندوآب', 36.9700, 46.1030], ['مهاباد', 36.7630, 45.7220], ['بوکان', 36.5210, 46.2090]],
    'خوزستان': [['اهواز', 31.3183, 48.6706], ['آبادان', 30.3390, 48.3040], ['دزفول', 32.3830, 48.4060], ['ماهشهر', 30.5580, 49.1980], ['بهبهان', 30.5960, 50.2420], ['شوشتر', 32.0450, 48.8560]],
    'قم': [['قم', 34.6416, 50.8746]],
    'کرمانشاه': [['کرمانشاه', 34.3142, 47.0650], ['اسلام‌آباد غرب', 34.1110, 46.5270], ['سنقر', 34.7800, 47.6000]],
    'گیلان': [['رشت', 37.2808, 49.5832], ['لاهیجان', 37.2010, 50.0040], ['انزلی', 37.4720, 49.4620], ['آستارا', 38.4220, 48.8720], ['تالش', 37.8000, 48.9000]],
    'سیستان و بلوچستان': [['زاهدان', 29.4963, 60.8629], ['چابهار', 25.2910, 60.6430], ['زابل', 31.0280, 61.4950], ['ایرانشهر', 27.2020, 60.6840]],
    'همدان': [['همدان', 34.7983, 48.5148], ['ملایر', 34.2960, 48.8230], ['نهاوند', 34.1880, 48.3760]],
    'کرمان': [['کرمان', 30.2839, 57.0834], ['رفسنجان', 30.4070, 55.9940], ['سیرجان', 29.4500, 55.6800], ['بم', 29.1060, 58.3570]],
    'یزد': [['یزد', 31.8974, 54.3569], ['میبد', 32.2500, 54.0160], ['اردکان', 32.3100, 54.0170]],
    'اردبیل': [['اردبیل', 38.2498, 48.2933], ['پارس‌آباد', 39.6480, 47.9170], ['خلخال', 37.6190, 48.5250]],
    'هرمزگان': [['بندرعباس', 27.1832, 56.2666], ['قشم', 26.9580, 56.2710], ['میناب', 27.1310, 57.0880], ['بندر لنگه', 26.5580, 54.8810]],
    'مرکزی': [['اراک', 34.0917, 49.6892], ['ساوه', 35.0210, 50.3560], ['خمین', 33.6430, 50.0800]],
    'قزوین': [['قزوین', 36.2797, 50.0049], ['تاکستان', 36.0700, 49.6960], ['آبیک', 36.0400, 50.5300]],
    'کردستان': [['سنندج', 35.3219, 46.9862], ['سقز', 36.2460, 46.2730], ['مریوان', 35.5220, 46.1760]],
    'زنجان': [['زنجان', 36.6736, 48.4787], ['ابهر', 36.1460, 49.2180], ['خرمدره', 36.2030, 49.1930]],
    'گلستان': [['گرگان', 36.8456, 54.4393], ['گنبد کاووس', 37.2500, 55.1670], ['بندر ترکمن', 36.9000, 54.0700], ['علی‌آباد', 36.9100, 54.8700]],
    'مازندران': [['ساری', 36.5633, 53.0601], ['بابل', 36.5511, 52.6789], ['آمل', 36.4696, 52.3500], ['قائم‌شهر', 36.4630, 52.8600], ['بهشهر', 36.6949, 53.5526], ['نکا', 36.6500, 53.3000], ['چالوس', 36.6550, 51.4200], ['نوشهر', 36.6485, 51.4960], ['رامسر', 36.9292, 50.6570], ['بابلسر', 36.7030, 52.6500]],
    'خراسان شمالی': [['بجنورد', 37.4747, 57.3290], ['شیروان', 37.4000, 57.9300], ['اسفراین', 37.0760, 57.5100]],
    'خراسان جنوبی': [['بیرجند', 32.8663, 59.2211], ['قائن', 33.7260, 59.1840], ['فردوس', 34.0190, 58.1730]],
    'بوشهر': [['بوشهر', 28.9234, 50.8203], ['برازجان', 29.2700, 51.2170], ['گناوه', 29.5800, 50.5200]],
    'لرستان': [['خرم‌آباد', 33.4878, 48.3558], ['بروجرد', 33.8970, 48.7520], ['دورود', 33.4940, 49.0700]],
    'ایلام': [['ایلام', 33.6374, 46.4227], ['دهلران', 32.6950, 47.2640]],
    'چهارمحال و بختیاری': [['شهرکرد', 32.3256, 50.8644], ['بروجن', 31.9660, 51.2900]],
    'کهگیلویه و بویراحمد': [['یاسوج', 30.6682, 51.5879], ['دوگنبدان', 30.3600, 50.8000]],
    'سمنان': [['سمنان', 35.5769, 53.3920], ['شاهرود', 36.4160, 54.9800], ['گرمسار', 35.2200, 52.3400]]
  };

  var NAMES = ['فجر', 'طلوع', 'ظهر', 'غروب', 'مغرب', 'عشاء', 'نیمه‌شب'];

  /* ---------------- ابزار ---------------- */
  function fa(n) {
    try { return window.fa ? window.fa(n) : String(n); } catch (e) { return String(n); }
  }

  var rad = Math.PI / 180;
  function sin(d) { return Math.sin(d * rad); }
  function cos(d) { return Math.cos(d * rad); }
  function tan(d) { return Math.tan(d * rad); }
  function asin(x) { return Math.asin(x) / rad; }
  function acos(x) { return Math.acos(x) / rad; }
  function atan2(y, x) { return Math.atan2(y, x) / rad; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function fixAngle(a) { return fix(a, 360); }
  function fixHour(a) { return fix(a, 24); }

  function cfg() {
    try {
      if (!S.d.settings.prayer) S.d.settings.prayer = {};
      var p = S.d.settings.prayer;

      /* یک‌بار: همهٔ پخش‌ها و هشدارها پیش‌فرض خاموش شوند */
      if (p.cfgV !== 2) {
        p.cfgV = 2;
        p.auto = false;
        p.alarm = false;
        p.rabbana = false;
        p.vibrate = false;

      }
      /* نمایش کارت: فلگ پایدار مستقل از تنظیمات */
      try {
        var pf = localStorage.getItem('myc_prayer_show');
        if (pf === '1') p.show = true;
        else if (pf === '0') p.show = false;
        else { localStorage.setItem('myc_prayer_show', '1'); p.show = true; }
      } catch (e) { }

      /* نسخهٔ ۳: کارت اوقات شرعی یک‌بار به‌صورت پیش‌فرض روشن شود */
      if (p.cfgV !== 3) {
        p.cfgV = 3;
        try { saveCfg(); } catch (e) { }
      }

      /* فلگ پایدار نمایش کارت (مقدم بر تنظیمات) */
      try {
        var pf2 = localStorage.getItem('myc_prayer_show');
        if (pf2 === '1') p.show = true;
        else if (pf2 === '0') p.show = false;
      } catch (e) { }

      /* اگر «پنهان» بدون انتخاب کاربر ثبت شده باشد، دوباره نمایش داده شود */
      if (p.show === false && !p.showSet) {
        p.show = true;
        try { saveCfg(); } catch (e) { }
      }

      for (var k in DEFAULTS) {
        if (!DEFAULTS.hasOwnProperty(k)) continue;
        if (typeof p[k] === 'undefined') p[k] = DEFAULTS[k];
      }

      /* یک‌بار: زمینهٔ پیش‌فرض کارت → سادهٔ روشن، بدون طرح */
      if (!p.bgV || p.bgV < 2) {
        p.bgKind = 'solid';
        p.bgColor = '#F8FAFC';
        if (!p.bgPattern) p.bgPattern = 'eslimi';
        p.bgV = 2;
        try { saveCfg(); } catch (e) { }
      }

      return p;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULTS)); }
  }

  function saveCfg() { try { save(); } catch (e) { } }

  function tzHours() {
    try { return -new Date().getTimezoneOffset() / 60; } catch (e) { return 3.5; }
  }

  /* ---------------- محاسبهٔ خورشید ---------------- */
  function sunPos(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    var decl = asin(sin(e) * sin(L));
    var eqt = q / 15 - RA;
    if (eqt > 12) eqt -= 24;
    if (eqt < -12) eqt += 24;
    return { decl: decl, eqt: eqt };
  }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function computeTimes(date, lat, lng) {
    var tz = tzHours();
    var jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    var sp = sunPos(jd);
    var decl = sp.decl;

    var dhuhr = fixHour(12 + tz - lng / 15 - sp.eqt);

    function angleTime(angle, before) {
      var c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (c < -1 || c > 1) return NaN;
      var t = acos(c) / 15;
      return before ? dhuhr - t : dhuhr + t;
    }

    var p = cfg();
    var fajrA = Math.max(10, Math.min(22, Number(p.fajrAngle) || 17.7));
    var maghA = Math.max(2, Math.min(8, Number(p.maghribAngle) || 4.5));

    var fajr = angleTime(fajrA, true);
    var sunrise = angleTime(0.833, true);
    var sunset = angleTime(0.833, false);
    var maghrib = angleTime(maghA, false);
    var isha = angleTime(14, false);
    var midnight = fixHour((sunset + fajr + 24) / 2);

    /* عصر: زمانی که سایهٔ هر جسم به اندازهٔ خودش می‌رسد (مبنای شیعه) */
    var asrA = -atan2(1, 1 + tan(Math.abs(lat - decl)));
    var asr = angleTime(asrA, false);

    return {
      fajr: fixHour(fajr), sunrise: fixHour(sunrise), dhuhr: fixHour(dhuhr),
      asr: fixHour(asr),
      sunset: fixHour(sunset), maghrib: fixHour(maghrib), isha: fixHour(isha),
      midnight: fixHour(midnight),
      decl: decl
    };
  }

  function hm(t) {
    if (!isFinite(t)) return '—';
    var h = Math.floor(t);
    var m = Math.round((t - h) * 60);
    if (m === 60) { m = 0; h = (h + 1) % 24; }
    return fa(String(h).padStart(2, '0')) + ':' + fa(String(m).padStart(2, '0'));
  }

  function todayTimes() {
    var c = cfg();
    if (c.lat == null || c.lon == null) return null;
    var now = new Date();
    return computeTimes(now, Number(c.lat), Number(c.lon));
  }

  function nextPrayer(t) {
    if (!t) return null;
    var now = new Date();
    var cur = now.getHours() + now.getMinutes() / 60;
    var list = [
      ['fajr', 'فجر'], ['sunrise', 'طلوع'], ['dhuhr', 'ظهر'],
      ['sunset', 'غروب'], ['maghrib', 'مغرب'], ['isha', 'عشاء']
    ];
    for (var i = 0; i < list.length; i++) {
      if (t[list[i][0]] > cur + 0.003) return { key: list[i][0], name: list[i][1], at: t[list[i][0]] };
    }
    return { key: 'fajr', name: 'فجر فردا', at: t.fajr + 24, tomorrow: true };
  }

  function remaining(at) {
    var now = new Date();
    var cur = now.getHours() + now.getMinutes() / 60;
    var d = at - cur;
    if (d < 0) d += 24;
    var h = Math.floor(d);
    var m = Math.round((d - h) * 60);
    if (m === 60) { m = 0; h += 1; }
    if (h === 0) return fa(m) + ' دقیقه';
    return fa(h) + ' ساعت' + (m ? ' و ' + fa(m) + ' دقیقه' : '');
  }

  function cityLabel() {
    var c = cfg();
    if (!c.city) return 'انتخاب شهر و افق';
    return c.city + (c.prov ? ' — ' + c.prov : '');
  }

  /* ---------------- زمینهٔ کارت ---------------- */
  var BG_PATTERNS = [['minaret', 'مناره'], ['eslimi', 'اسلیمی'], ['star', 'ستاره'], ['mihrab', 'محراب']];
  var BG_COLORS = ['#F8FAFC', '#FEF3C7', '#ECFDF5', '#EEF2FF', '#FDF2F8', '#F1F5F9'];

  /* ---------------- زمینهٔ کارت (SVG درون‌خطی) ---------------- */
  var BG_ART = {
    eslimi: { tile: '168px 168px', svg: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='COL' stroke-opacity='.30' stroke-width='1.7' stroke-linecap='round'><path d='M80 12c22 20 22 48 0 68-22-20-22-48 0-68z'/><path d='M80 148c-22-20-22-48 0-68 22 20 22 48 0 68z'/><path d='M12 80c20-22 48-22 68 0-20 22-48 22-68 0z'/><path d='M148 80c-20 22-48 22-68 0 20-22 48-22 68 0z'/><circle cx='80' cy='80' r='17'/><circle cx='80' cy='80' r='10'/><path d='M80 56v-9M80 113v-9M56 80h-9M113 80h-9'/><path d='M0 0c14 6 22 14 28 28'/><path d='M160 0c-14 6-22 14-28 28'/><path d='M0 160c14-6 22-14 28-28'/><path d='M160 160c-14-6-22-14-28-28'/></g><g fill='none' stroke='ACC' stroke-opacity='.18' stroke-width='1.7'><path d='M80 30c14 8 14 22 0 30-14-8-14-22 0-30z'/><path d='M80 130c-14-8-14-22 0-30 14 8 14 22 0 30z'/><path d='M30 80c8-14 22-14 30 0-8 14-22 14-30 0z'/><path d='M130 80c-8 14-22 14-30 0 8-14 22-14 30 0z'/></g></svg>" },
    minaret: { tile: '150px 112px', svg: "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='90' viewBox='0 0 120 90'><g fill='none' stroke='COL' stroke-opacity='.26' stroke-width='1.6'><path d='M20 90V44c0-8 4-12 4-18 0-6-4-8-4-14 0 6-4 8-4 14 0 6 4 10 4 18v46'/><path d='M28 90V50c0-6 3-9 3-14 0-5-3-7-3-12 0 5-3 7-3 12 0 5 3 8 3 14v40'/><circle cx='100' cy='30' r='14'/><circle cx='100' cy='30' r='8'/><path d='M60 90V30c0-10 8-16 16-16s16 6 16 16v60'/></g></svg>" },
    star: { tile: '72px 72px', svg: "<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'><g fill='none' stroke='COL' stroke-opacity='.26' stroke-width='1.5'><path d='M36 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L13 23l16-2z'/><path d='M36 20l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z'/></g></svg>" },
    mihrab: { tile: '140px 110px', svg: "<svg xmlns='http://www.w3.org/2000/svg' width='140' height='110' viewBox='0 0 140 110'><g fill='none' stroke='COL' stroke-opacity='.26' stroke-width='1.7'><path d='M30 110V50c0-16 13-28 30-28s30 12 30 28v60'/><path d='M40 110V54c0-12 9-22 20-22s20 10 20 22v56'/><path d='M70 12v-6M64 12h12'/><circle cx='120' cy='30' r='9'/></g></svg>" }
  };

  function bgArtFor(name, dark) {
    var a = BG_ART[name] || BG_ART.eslimi;
    var col = dark ? '#2DD4BF' : '#0F766E';
    var acc = dark ? '#F59E0B' : '#B45309';
    var raw = a.svg.split('COL').join(col).split('ACC').join(acc).split('#').join('%23');
    return { url: 'url("data:image/svg+xml;utf8,' + raw + '") ', tile: a.tile };
  }

  /* رنگ چیپ شهر = رنگ زمینهٔ ردیف خدمات (پیش‌فرض) */
  function paintCityChips(root) {
    try {
      var svc = (S.d && S.d.settings && S.d.settings.svc) || null;
      var bg = (svc && svc.bg) ? svc.bg : '#0F766E';
      var fg = (svc && svc.color) ? svc.color : '#ffffff';

      var chips = (root || document).querySelectorAll('.pr-city');
      for (var i = 0; i < chips.length; i++) {
        chips[i].style.background = bg;
        chips[i].style.color = fg;
        chips[i].style.borderColor = 'transparent';
        chips[i].style.boxShadow = '0 4px 12px rgba(15,118,110,.22)';
        chips[i].style.fontWeight = '900';
        chips[i].style.fontSize = '11.5px';
      }
    } catch (e) { }
  }

  function applyBg(node) {
    try {
      var c = cfg();
      var dark = (document.documentElement.getAttribute('data-theme') === 'dark');

      node.classList.remove('pr-bg-any', 'pr-bg-solid', 'pr-bg-minaret', 'pr-bg-eslimi', 'pr-bg-star', 'pr-bg-mihrab');
      node.style.backgroundImage = '';
      node.style.backgroundSize = '';
      node.style.backgroundColor = '';

      if (c.bgKind === 'none') return;

      node.classList.add('pr-bg-any');

      if (c.bgKind === 'solid') {
        node.classList.add('pr-bg-solid');
        node.style.backgroundColor = c.bgColor || '#F8FAFC';
        return;
      }
      node.classList.add('pr-bg-' + (c.bgPattern || 'eslimi'));

      var art = bgArtFor(c.bgPattern || 'eslimi', dark);
      node.style.backgroundImage = art.url;
      node.style.backgroundSize = art.tile;
      if (c.bgColor) node.style.backgroundColor = dark ? '#141a24' : c.bgColor;
    } catch (e) { }
  }

  /* ---------------- کارت صفحهٔ اصلی ---------------- */
  var ORDER = [
    ['fajr', 'صبح'], ['sunrise', 'طلوع'], ['dhuhr', 'ظهر'], ['asr', 'عصر'],
    ['sunset', 'غروب'], ['maghrib', 'مغرب'], ['isha', 'عشاء'], ['midnight', 'نیمه‌شب']
  ];

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* ---------------- اذان ---------------- */
  /* ---------------- پخش اذان و ربنا ---------------- */
  var ADHAN = [
    { f: 'adhan-1.mp3', t: 'حسین صبح‌دل', d: 353 },
    { f: 'adhan-2.mp3', t: 'راغب مصطفی غلوش', d: 299 },
    { f: 'adhan-3.mp3', t: 'عباس سلیمی', d: 273 },
    { f: 'adhan-4.mp3', t: 'محمد آقاتی', d: 281 },
    { f: 'adhan-5.mp3', t: 'موذن‌زاده اردبیلی', d: 263 },
    { f: 'adhan-6.mp3', t: 'نزار قطری', d: 292 },
    { f: 'adhan-7.mp3', t: 'کریم منصوری', d: 229 }
  ];

  var RABBANA = { f: 'rabbana.mp3', d: 265 };
  var audioEl = null;
  var lastFired = {};

  function stopAudio() {
    try {
      if (audioEl) { audioEl.pause(); audioEl.currentTime = 0; }
    } catch (e) { }
  }

  function playFile(file) {
    if (!file) return;
    stopAudio();
    try {
      audioEl = new Audio('audio/azan/' + file);
      try { audioEl.volume = Math.max(0.05, Math.min(1, (Number(cfg().vol) || 100) / 100)); } catch (e) { }
      var pr = audioEl.play();
      if (pr && pr.catch) pr.catch(function () { try { toast('پخش فایل صوتی ممکن نشد'); } catch (e) { } });
    } catch (e) {
      try { toast('پخش صدا در این دستگاه ممکن نیست'); } catch (e2) { }
    }
  }

  function adhanName(f) {
    var hit = ADHAN.filter(function (x) { return x.f === f; })[0];
    return hit ? hit.t : '';
  }

  function playAdhan(key) {
    playFile(key ? voiceFor(key) : (cfg().adhan || ADHAN[0].f));
  }

  function playRabbana() {
    playFile(RABBANA.f);
  }

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* خودکار: ربنا دقیقاً به اندازهٔ طول خودش قبل از اذان، و اذان رأس وقت */
  var alarmFired = {};

  function bannerFor(text, key) {
    try {
      if (alarmFired[key]) return;
      alarmFired[key] = 1;

      var b = document.getElementById('adhanBanner');
      if (!b) {
        b = document.createElement('div');
        b.id = 'adhanBanner';
        b.className = 'adh-banner';
        b.innerHTML = '<span class="adh-banner-ico">🕌</span><span class="adh-banner-tx" id="adhBannerTx"></span><button type="button" class="adh-banner-go" id="adhBannerGo">مشاهده</button>';
        document.body.appendChild(b);

        b.querySelector('#adhBannerGo').addEventListener('click', function (ev) {
          ev.stopPropagation();
          b.classList.remove('on');
          try { openAdhanDlg(); } catch (e) { }
        });
      }

      b.querySelector('#adhBannerTx').textContent = text;
      b.classList.add('on');

      setTimeout(function () { try { b.classList.remove('on'); } catch (e) { } }, 12000);

      if (cfg().vibrate && window.AndroidAqsat && typeof AndroidAqsat.vibrate === 'function') {
        try { AndroidAqsat.vibrate(500); } catch (e) { }
      }
    } catch (e) { }
  }

  function checkAuto() {
    var c = cfg();
    if (!c.auto) return;

    var t = todayTimes();
    if (!t) return;

    var now = new Date();
    var cur = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    var k0 = dayKey();
    var pray = c.pray || {};

    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
      var at = t[k] * 3600;
      if (!isFinite(at)) return;

      var kA = k0 + '|a|' + k;
      if (pray[k] !== false && cur >= at && cur < at + 40 && !lastFired[kA]) {
        lastFired[kA] = 1;
        playAdhan(k);
      }

      if (rabbanaOn(k)) {
        var st = at - RABBANA.d;
        var kR = k0 + '|r|' + k;
        if (pray[k] !== false && cur >= st && cur < st + 40 && !lastFired[kR]) {
          lastFired[kR] = 1;
          playRabbana();
        }
      }

      if (c.alarm && Number(c.alarmMin) > 0) {
        var mn = Math.max(1, Math.min(60, Number(c.alarmMin)));
        var ba = at - mn * 60;
        var kB = k0 + '|b|' + k;
        if (pray[k] !== false && cur >= ba && cur < ba + 40) {
          var prNames = { fajr: 'صبح', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء' };
          bannerFor('اذان ' + prNames[k] + ' تا ' + fa(mn) + ' دقیقهٔ دیگر', kB);
        }
      }
    });
  }

  setInterval(function () { try { checkAuto(); } catch (e) { } }, 15000);
  setTimeout(function () { try { checkAuto(); } catch (e) { } }, 2500);

  /* ---------------- ردیف زمان‌ها (۸ ستون) ---------------- */
  function timesRow(t, np) {
    var row = el('div', 'pr-bar');
    ORDER.forEach(function (x) {
      var cell = el('div', 'pr-b' + (np && x[0] === np.key ? ' on' : ''));
      cell.append(el('span', null, x[1]), el('b', null, hm(t[x[0]])));
      row.appendChild(cell);
    });
    return row;
  }

  /* ---------------- کارت صفحهٔ اصلی ---------------- */
  function card() {
    var c = cfg();
    if (!c.show) return null;

    var mode = (c.mode === 'bar' || c.mode === 'mini') ? c.mode : 'full';

    var box = el('div', 'card prayer-card mode-' + mode);
    box.id = 'prayerCard';
    applyBg(box);
    setTimeout(function () { paintCityChips(box); }, 0);

    var t = todayTimes();
    var np = t ? nextPrayer(t) : null;

    function soundBtn() {
      var b = el('button', 'pr-snd-chip');
      b.type = 'button';
      b.setAttribute('aria-label', 'پخش اذان');
      b.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="pr-snd-ic">' +
        '<path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5H4z"/>' +
        '<path d="M16 9.2a4 4 0 0 1 0 5.6"/>' +
        '<path d="M18.6 6.6a7.5 7.5 0 0 1 0 10.8"/>' +
        '</svg><span>پخش اذان</span>';
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        openAdhanDlg();
      });
      return b;
    }

    function modeBtn() {
      var b = el('button', 'pr-mini-btn', mode === 'mini' ? '⌃' : '⌄');
      b.type = 'button';
      b.setAttribute('aria-label', 'کوچک و بزرگ کردن');
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var q = cfg();
        q.mode = q.mode === 'mini' ? 'full' : 'mini';
        saveCfg();
        try { render(); } catch (e) { }
      });
      return b;
    }

    /* حالت «فقط زمان‌ها» */
    if (mode === 'mini' && t) {
      box.appendChild(timesRow(t, np));
      box.appendChild(modeBtn());
      return box;
    }

    if (mode === 'bar' && t) {
      var headBar = el('div', 'pr-head');
      headBar.append(el('span', 'pr-ico', '🌅'), el('span', 'pr-title', 'اوقات شرعی'), el('span', 'pr-city', cityLabel()));
      headBar.appendChild(modeBtn());
      box.appendChild(headBar);
      box.appendChild(timesRow(t, np));
      var footBar = el('div', 'pr-bar-foot');
      footBar.appendChild(soundBtn());
      footBar.appendChild(el('span', 'pr-bar-note', 'برای انتخاب افق و اذان، روی کارت بزن'));
      box.appendChild(footBar);
    } else {
      var head = el('div', 'pr-head');
      head.append(el('span', 'pr-ico', '🕌'), el('span', 'pr-title', 'اوقات شرعی'), el('span', 'pr-city', cityLabel()));
      box.appendChild(head);

      if (!t) {
        box.appendChild(el('div', 'pr-hint', 'برای دیدن اوقات شرعی، شهر و افقت را انتخاب کن'));
      } else {
        var row = el('div', 'pr-next');
        row.append(
          el('b', 'pr-next-name', np.name),
          el('span', 'pr-next-time', hm(np.tomorrow ? np.at - 24 : np.at)),
          el('span', 'pr-next-cd', remaining(np.at) + ' مانده')
        );
        box.appendChild(row);

        var grid = el('div', 'pr-grid');
        [['fajr', 'فجر'], ['sunrise', 'طلوع'], ['dhuhr', 'ظهر'], ['maghrib', 'مغرب'], ['isha', 'عشاء']].forEach(function (x) {
          var cell = el('div', 'pr-cell' + (x[0] === np.key ? ' on' : ''));
          cell.append(el('span', null, x[1]), el('b', null, hm(t[x[0]])));
          grid.appendChild(cell);
        });
        box.appendChild(grid);

        var foot = el('div', 'pr-bar-foot');
        foot.appendChild(soundBtn());
        foot.appendChild(el('span', 'pr-bar-note', 'صدا و نمایش را از همین‌جا تنظیم کن'));
        var mbtn = modeBtn();
        mbtn.textContent = '⌄';
        foot.appendChild(mbtn);
        box.appendChild(foot);
      }
    }

    box.addEventListener('click', function (ev) {
      ev.stopPropagation();
      open();
    });

    return box;
  }

  /* ---------------- پنجرهٔ کامل ---------------- */
  function arcSvg(t) {
    var W = 340, H = 150, padX = 18, base = 118;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'pr-arc');

    function pt(fr) {
      var a = Math.PI * fr;
      return { x: padX + (W - 2 * padX) * fr, y: base - Math.sin(a) * (base - 26) };
    }

    var d = '';
    for (var i = 0; i <= 60; i++) {
      var p = pt(i / 60);
      d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ';
    }

    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'var(--brand)');
    path.setAttribute('stroke-opacity', '.35');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-dasharray', '4 4');
    svg.appendChild(path);

    var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', padX); line.setAttribute('x2', W - padX);
    line.setAttribute('y1', base); line.setAttribute('y2', base);
    line.setAttribute('stroke', 'currentColor');
    line.setAttribute('stroke-opacity', '.25');
    svg.appendChild(line);

    /* نشانه‌ها: طلوع/ظهر/غروب */
    var marks = [
      [t.sunrise, 'طلوع'],
      [t.dhuhr, 'ظهر'],
      [t.sunset, 'غروب']
    ];
    var span = t.sunset - t.sunrise || 1;

    marks.forEach(function (m) {
      var fr = Math.max(0, Math.min(1, (m[0] - t.sunrise) / span));
      var q = pt(fr);
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', q.x); c.setAttribute('cy', q.y);
      c.setAttribute('r', '3.5');
      c.setAttribute('fill', 'var(--brand)');
      svg.appendChild(c);

      var tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      tx.setAttribute('x', q.x);
      tx.setAttribute('y', base + 14);
      tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('font-size', '8');
      tx.setAttribute('fill', 'currentColor');
      tx.setAttribute('opacity', '.7');
      tx.textContent = m[1];
      svg.appendChild(tx);
    });

    /* نشانگر لحظهٔ حال: خورشید در روز، ماه در شب */
    var now = new Date();
    var cur = now.getHours() + now.getMinutes() / 60;
    var dayNow = cur >= t.sunrise && cur <= t.sunset;

    if (dayNow) {
      var fr2 = (cur - t.sunrise) / span;
      var q2 = pt(fr2);
      var sun = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      sun.setAttribute('cx', q2.x); sun.setAttribute('cy', q2.y);
      sun.setAttribute('r', '6');
      sun.setAttribute('fill', '#f59e0b');
      sun.setAttribute('stroke', '#fff');
      sun.setAttribute('stroke-width', '1.5');
      svg.appendChild(sun);
    } else {
      var beforeDawn = cur < t.sunrise;
      var mx = beforeDawn ? padX : (W - padX);
      var moon = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      moon.setAttribute('cx', mx); moon.setAttribute('cy', base - 4);
      moon.setAttribute('r', '5');
      moon.setAttribute('fill', '#94a3b8');
      moon.setAttribute('opacity', '.85');
      svg.appendChild(moon);
    }

    return svg;
  }

  function open() {
    try { paintCityChips(); } catch (e) { }
    try {
      var dlg = document.getElementById('prayerDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'prayerDlg';
        dlg.className = 'pr-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<button type="button" class="pr-x" id="prX" aria-label="بستن">✕</button>' +
          '<div class="pr-scroll">' +
          '  <div class="pr-hero">' +
          '    <div class="pr-hico">🕌</div>' +
          '    <div class="pr-htitle">اوقات شرعی</div>' +
          '    <div class="pr-hsub" id="prHorizon">انتخاب شهر و افق</div>' +
          '  </div>' +
          '  <div class="pr-f">' +
          '    <label>استان</label><select id="prProv"></select>' +
          '  </div>' +
          '  <div class="pr-f">' +
          '    <label>شهر</label><select id="prCity"></select>' +
          '  </div>' +
          '  <div class="pr-note">مبنای محاسبه: فجر ۱۷٫۷°، مغرب ۴٫۵° (شیعه)</div>' +
          '  <div class="pr-f"><label>نمایش اوقات شرعی</label>' +
          '    <div class="pr-modes" id="prModes">' +
          '      <button type="button" data-mode="full">کامل</button>' +
          '      <button type="button" data-mode="bar">فشرده</button>' +
          '      <button type="button" data-mode="mini">فقط زمان‌ها</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="pr-f"><label>زمینهٔ کارت</label><div class="pr-bgsec" id="prBgSec"></div></div>' +
'  <div class="pr-f"><label>اذان</label>' +
          '    <div class="pr-adhan" id="prAdhan"></div>' +
          '  </div>' +
          '  <div class="pr-arcbox" id="prArcBox"></div>' +
          '  <div class="pr-times" id="prTimes"></div>' +
          '  <div class="pr-menu">' +
          '    <button type="button" class="pr-menurow" id="prAdhanMenu"><span class="pr-mi">🎧</span><span class="pr-mtx"><b>مدیریت پخش اذان</b><i>مؤذن، ربنا و پخش خودکار</i></span><span class="pr-ma">‹</span></button>' +
          '    <button type="button" class="pr-menurow" id="prTutMenu"><span class="pr-mi">📖</span><span class="pr-mtx"><b>آموزش اوقات شرعی</b><i>طلوع، ظهر، غروب، مغرب…</i></span><span class="pr-ma">‹</span></button>' +
          '    <button type="button" class="pr-menurow" id="prQiblaMenu"><span class="pr-mi">🧭</span><span class="pr-mtx"><b>قبله‌نما</b><i>جهت قبله با حسگر گوشی</i></span><span class="pr-ma">‹</span></button>' +
          '  </div>' +
          '  <label class="pr-hidechk"><input type="checkbox" id="prHideChk"><i></i><span>کارت اوقات شرعی در صفحه اصلی نمایش داده نشود</span></label>' +
          '</div>' +
          '<div class="pr-foot"><button type="button" class="pr-ok" id="prOk">بستن</button></div>' +
          '</form>';

        document.body.appendChild(dlg);

        var prov = dlg.querySelector('#prProv');
        var city = dlg.querySelector('#prCity');

        var fillProvinces = function () {
          var c = cfg();
          prov.textContent = '';
          var o0 = document.createElement('option');
          o0.value = ''; o0.textContent = 'انتخاب استان';
          prov.appendChild(o0);

          Object.keys(PROVINCES).forEach(function (name) {
            var o = document.createElement('option');
            o.value = name; o.textContent = name;
            prov.appendChild(o);
          });

          prov.value = c.prov || '';
        };

        var fillCities = function () {
          var c = cfg();
          city.textContent = '';
          var o0 = document.createElement('option');
          o0.value = ''; o0.textContent = 'انتخاب شهر';
          city.appendChild(o0);

          (PROVINCES[prov.value] || []).forEach(function (x) {
            var o = document.createElement('option');
            o.value = x[0]; o.textContent = x[0];
            city.appendChild(o);
          });

          city.value = c.city || '';
        };

        prov.onchange = function () {
          var c = cfg();
          c.prov = prov.value;
          c.city = '';
          c.lat = null;
          c.lon = null;
          saveCfg();
          fillCities();
          paint();
        };

        city.onchange = function () {
          var c = cfg();
          c.prov = prov.value;
          c.city = city.value;
          var list = PROVINCES[prov.value] || [];
          var hit = list.filter(function (x) { return x[0] === city.value; })[0];
          if (hit) { c.lat = hit[1]; c.lon = hit[2]; }
          saveCfg();
          paint();
          try { render(); } catch (e) { }
        };

        dlg.querySelector('#prX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#prOk').onclick = function () { try { dlg.close(); } catch (e) { } };

        dlg.querySelector('#prHideChk').onchange = function () {
          var c = cfg();
          c.show = !this.checked;
          c.showSet = true;
          try { localStorage.setItem('myc_prayer_show', c.show ? '1' : '0'); } catch (e) { }
          saveCfg();
          try { paint(); } catch (e) { }
          try { render(); } catch (e) { }
          try { toast(c.show ? 'کارت اوقات شرعی نمایش داده می‌شود' : 'کارت اوقات شرعی پنهان شد'); } catch (e) { }
        };

        dlg.querySelector('#prAdhanMenu').onclick = function () {
          try { openAdhanDlg(); } catch (e) { }
        };

        dlg.querySelector('#prTutMenu').onclick = function () {
          try { openTutorialDlg(); } catch (e) { }
        };

        dlg.querySelector('#prQiblaMenu').onclick = function () {
          try { openQiblaDlg(); } catch (e) { }
        };

        dlg.querySelector('#prModes').addEventListener('click', function (ev) {
          var b = ev.target.closest('button[data-mode]');
          if (!b) return;
          var c = cfg();
          c.mode = b.getAttribute('data-mode');
          saveCfg();
          paint();
          try { render(); } catch (e) { }
        });

        fillProvinces();
        fillCities();
      }

      var dlg2 = dlg;
      var pv = dlg2.querySelector('#prProv');
      var ct = dlg2.querySelector('#prCity');
      var c0 = cfg();

      pv.value = c0.prov || '';
      ct.textContent = '';
      var oo = document.createElement('option');
      oo.value = ''; oo.textContent = 'انتخاب شهر';
      ct.appendChild(oo);
      (PROVINCES[pv.value] || []).forEach(function (x) {
        var o = document.createElement('option');
        o.value = x[0]; o.textContent = x[0];
        ct.appendChild(o);
      });
      ct.value = c0.city || '';

      paint();
      if (!dlg2.open) dlg2.showModal();
    } catch (e) { }
  }

  function paint() {
    try {
      var dlg = document.getElementById('prayerDlg');
      if (!dlg) return;

      var c = cfg();
      var t = todayTimes();

      dlg.querySelector('#prHorizon').textContent = c.city ? (c.city + ' — ' + c.prov) : 'انتخاب شهر و افق';

      var box = dlg.querySelector('#prArcBox');
      box.textContent = '';
      if (t) box.appendChild(arcSvg(t));

      var times = dlg.querySelector('#prTimes');
      times.textContent = '';

      if (!t) {
        var e = document.createElement('div');
        e.className = 'pr-empty';
        e.textContent = 'ابتدا استان و شهر را انتخاب کن';
        times.appendChild(e);
      } else {
        var np = nextPrayer(t);
        var TDESC = {
          fajr: 'از طلوع فجر صادق تا طلوع آفتاب؛ وقت نماز صبح.',
          sunrise: 'لبهٔ بالای خورشید از افق شرقی پیدا می‌شود؛ پایان وقت نماز صبح.',
          dhuhr: 'خورشید از وسط آسمان می‌گذرد (زوال)؛ آغاز وقت ظهر.',
          asr: 'پایان وقت اختصاصی ظهر؛ وقت عصر تا غروب ادامه دارد.',
          sunset: 'قرص خورشید در افق غربی پنهان می‌شود.',
          maghrib: 'پس از از بین رفتن سرخی سمت مشرق؛ وقت نماز مغرب.',
          isha: 'پس از مغرب تا نیمه‌شب شرعی؛ وقت نماز عشاء.',
          midnight: 'میانهٔ مغرب تا فجر فردا؛ پایان وقت عشاء.'
        };

        var info = dlg.querySelector('#prTimeInfo');
        if (!info) {
          info = document.createElement('div');
          info.id = 'prTimeInfo';
          info.className = 'pr-timeinfo';
          times.parentNode.insertBefore(info, times.nextSibling);
        }
        info.textContent = 'روی هر وقت شرعی بزن تا توضیحش را ببینی.';

        [['fajr', 'صبح'], ['sunrise', 'طلوع'], ['dhuhr', 'ظهر'], ['asr', 'عصر'],
         ['sunset', 'غروب'], ['maghrib', 'مغرب'], ['isha', 'عشاء'], ['midnight', 'نیمه‌شب']].forEach(function (x) {
          var cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'pr-t' + (x[0] === np.key ? ' on' : '');
          var k = document.createElement('span');
          k.textContent = x[1];
          var v = document.createElement('b');
          v.textContent = hm(t[x[0]]);
          cell.append(k, v);

          cell.addEventListener('click', function () {
            dlg.querySelectorAll('#prTimes .pr-t').forEach(function (z) { z.classList.remove('sel'); });
            cell.classList.add('sel');
            info.textContent = x[1] + ' — ' + (TDESC[x[0]] || '') + ' (ساعت ' + hm(t[x[0]]) + ')';
          });

          times.appendChild(cell);
        });
      }

      /* کنترل نمایش کارت */
      try {
        dlg.querySelectorAll('#prModes button').forEach(function (b) {
          b.classList.toggle('on', b.getAttribute('data-mode') === (c.mode || 'full'));
        });
      } catch (e) { }

      /* زمینهٔ کارت */
      try {
        var bg = dlg.querySelector('#prBgSec');
        if (bg) {
          bg.textContent = '';

          var seg = el('div', 'pr-bgseg');
          [['solid', 'ساده'], ['pattern', 'طرح‌دار'], ['none', 'بدون']].forEach(function (x) {
            var b = el('button', 'pr-bgb' + ((c.bgKind || 'pattern') === x[0] ? ' on' : ''), x[1]);
            b.type = 'button';
            b.onclick = function () {
              var q = cfg(); q.bgKind = x[0]; saveCfg(); paint();
              try { render(); } catch (e) { }
            };
            seg.appendChild(b);
          });
          bg.appendChild(seg);

          if (c.bgKind !== 'none') {
            var cols = el('div', 'pr-bgcolors');
            BG_COLORS.forEach(function (col) {
              var b = el('button', 'pr-bgc' + ((c.bgColor || '#F8FAFC').toLowerCase() === col.toLowerCase() ? ' on' : ''));
              b.type = 'button';
              b.style.background = col;
              b.onclick = function () {
                var q = cfg(); q.bgColor = col; saveCfg(); paint();
                try { render(); } catch (e) { }
              };
              cols.appendChild(b);
            });
            bg.appendChild(cols);
          }

          if (c.bgKind === 'pattern') {
            var pats = el('div', 'pr-bgpats');
            BG_PATTERNS.forEach(function (x) {
              var b = el('button', 'pr-bgp pr-bg-' + x[0] + ((c.bgPattern || 'eslimi') === x[0] ? ' on' : ''));
              b.type = 'button';
              b.textContent = x[1];
              b.onclick = function () {
                var q = cfg(); q.bgPattern = x[0]; saveCfg(); paint();
                try { render(); } catch (e) { }
              };
              pats.appendChild(b);
            });
            bg.appendChild(pats);
          }
        }
      } catch (e) { }

      /* بخش اذان */
      try {
        var ad = dlg.querySelector('#prAdhan');
        if (ad) {
          ad.textContent = '';

          function swRow(labelTxt, checked, onChange, sub) {
            var lb = document.createElement('label');
            lb.className = 'adh-sw pr-adh-sw';

            var cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = !!checked;
            cb.onchange = onChange;

            var ii = document.createElement('i');
            var bb = document.createElement('b');
            bb.textContent = labelTxt;

            lb.append(cb, ii, bb);

            if (sub) {
              var em = document.createElement('em');
              em.textContent = sub;
              lb.appendChild(em);
            }

            return lb;
          }

          ad.appendChild(swRow('پخش خودکار اذان در وقت نماز', c.auto !== false, function () {
            var q = cfg(); q.auto = this.checked; saveCfg(); paint();
          }));

          ad.appendChild(swRow('ربنا قبل از اذان', !!c.rabbana, function () {
            var q = cfg(); q.rabbana = this.checked; saveCfg(); paint();
            try { toast(this.checked ? 'ربنا برای همهٔ اذان‌ها روشن شد' : 'ربنا خاموش شد'); } catch (e) { }
          }, 'استاد شجریان'));

          var hint = document.createElement('div');
          hint.className = 'pr-adhan-hint';
          hint.textContent = c.rabbana
            ? '«ربنا» ۴ دقیقه و ۲۵ ثانیه قبل از اذان شروع می‌شود تا دقیقاً رأس وقت تمام شود و اذان پخش شود.'
            : 'اگر روشن باشد، اذانِ انتخابی رأس وقت نماز به‌صورت خودکار پخش می‌شود.';
          ad.appendChild(hint);

          /* عنوان: گویندهٔ هر اذان */
          var h1 = document.createElement('div');
          h1.className = 'pr-adh-h';
          h1.textContent = 'گویندهٔ هر اذان و ربنا';
          ad.appendChild(h1);

          var list = document.createElement('div');
          list.className = 'pr-adh-list';

          ADH_ORDER.forEach(function (k) {
            var rec = reciterOf(voiceFor(k));

            var wrap = document.createElement('div');
            wrap.className = 'pr-adh-item';

            var row = document.createElement('button');
            row.type = 'button';
            row.className = 'pr-adh-row';

            var ic = document.createElement('span');
            ic.className = 'pr-adh-row-ic';
            ic.textContent = '🕌';

            var tx = document.createElement('span');
            tx.className = 'pr-adh-row-tx';

            var b1 = document.createElement('b');
            b1.textContent = 'اذان ' + ADH_NAMES[k];

            var i1 = document.createElement('i');
            i1.textContent = rec.t + (t ? ' · ' + hm(t[k]) : '');

            tx.append(b1, i1);

            var go = document.createElement('span');
            go.className = 'pr-adh-row-go';
            go.textContent = '‹';

            row.append(ic, tx, go);
            row.onclick = function () { openPick(k); };

            /* چیپ ربنا برای همین اذان */
            var rab = document.createElement('button');
            rab.type = 'button';
            rab.className = 'pr-adh-rab' + (rabbanaOn(k) ? ' on' : '');
            rab.textContent = rabbanaOn(k) ? 'ربنا ✓' : 'ربنا';
            rab.title = 'ربنا قبل از اذان ' + ADH_NAMES[k];
            rab.onclick = function (ev) {
              try { ev.stopPropagation(); } catch (e) { }
              var q = cfg();
              if (!q.rabbanaSet) q.rabbanaSet = {};
              q.rabbanaSet[k] = !rabbanaOn(k);
              if (q.rabbanaSet[k]) q.rabbana = true;
              saveCfg();
              paint();
              try { toast(q.rabbanaSet[k] ? ('ربنا برای اذان ' + ADH_NAMES[k] + ' روشن شد') : ('ربنا برای اذان ' + ADH_NAMES[k] + ' خاموش شد')); } catch (e) { }
            };

            wrap.append(row, rab);
            list.appendChild(wrap);
          });

          ad.appendChild(list);

          var allBtn = document.createElement('button');
          allBtn.type = 'button';
          allBtn.className = 'pr-adh-all';
          allBtn.textContent = 'یک گوینده برای همهٔ اذان‌ها';
          allBtn.onclick = function () { openPick('all'); };
          ad.appendChild(allBtn);

          /* پخش و توقف */
          var actions = document.createElement('div');
          actions.className = 'pr-adhan-actions';

          var p1 = document.createElement('button');
          p1.type = 'button';
          p1.className = 'pr-adhan-play';
          p1.textContent = '▶ پخش اذان';
          p1.onclick = function () {
            playAdhan();
            try { toast('پخش اذان: ' + (adhanName(c.adhan) || 'پیش‌فرض')); } catch (e) { }
          };
          actions.appendChild(p1);

          var p2 = document.createElement('button');
          p2.type = 'button';
          p2.className = 'pr-adhan-play ghost';
          p2.textContent = '▶ پخش ربنا';
          p2.onclick = function () {
            playRabbana();
            try { toast('پخش ربنا'); } catch (e) { }
          };
          actions.appendChild(p2);

          var p3 = document.createElement('button');
          p3.type = 'button';
          p3.className = 'pr-adhan-play ghost';
          p3.textContent = '■ توقف';
          p3.onclick = function () {
            stopAudio();
            try { toast('پخش متوقف شد'); } catch (e) { }
          };
          actions.appendChild(p3);

          ad.appendChild(actions);

          /* تنظیمات کامل پخش و هشدار */
          var more = document.createElement('button');
          more.type = 'button';
          more.className = 'pr-adh-more';
          more.textContent = 'تنظیمات پخش و هشدار اذان';
          more.onclick = function () { try { openAdhanDlg(); } catch (e) { } };
          ad.appendChild(more);

          var sel = document.createElement('div');
          sel.className = 'pr-adhan-note';
          var defRec = reciterOf(c.adhan || ADHAN[0].f);
          sel.textContent = 'اذان پیش‌فرض: ' + defRec.t + ' · برای هر اذان گوینده و ربنا را جدا انتخاب کن.';
          ad.appendChild(sel);
        }
      } catch (e) { }


      if (c.lat != null) {
        var b = qibla(Number(c.lat), Number(c.lon));
        qb.classList.add('on');
      }
    } catch (e) { }
  }

  function paintTutorial() {
    try {
      var body = document.getElementById('prTutBody');
      if (!body) return;

      if (body.dataset.done === '1') return;
      body.dataset.done = '1';

      function sky(kind, title, desc) {
        var wrap = document.createElement('div');
        wrap.className = 'pr-step';

        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 300 96');
        svg.setAttribute('class', 'pr-step-svg');

        /* آسمان */
        var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('x', '0'); bg.setAttribute('y', '0');
        bg.setAttribute('width', '300'); bg.setAttribute('height', '96');
        bg.setAttribute('rx', '12');
        bg.setAttribute('fill', kind === 'night' ? '#0f172a' : '#eff6ff');
        svg.appendChild(bg);

        /* خط افق */
        var hor = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        hor.setAttribute('x1', '14'); hor.setAttribute('y1', '74');
        hor.setAttribute('x2', '286'); hor.setAttribute('y2', '74');
        hor.setAttribute('stroke', kind === 'night' ? '#33456b' : '#c7d2fe');
        hor.setAttribute('stroke-width', '2');
        svg.appendChild(hor);

        /* خورشید یا ماه */
        var orb = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        var cx = kind === 'rise' ? 74 : kind === 'noon' ? 150 : 226;
        var cy = kind === 'rise' ? 76 : kind === 'noon' ? 26 : 76;
        orb.setAttribute('cx', String(cx));
        orb.setAttribute('cy', String(cy));
        orb.setAttribute('r', '13');
        orb.setAttribute('fill', kind === 'night' ? '#cbd5f5' : '#fbbf24');
        svg.appendChild(orb);

        /* پرتوها برای ظهر */
        if (kind === 'noon') {
          for (var a = 0; a < 8; a++) {
            var ang = (a * Math.PI) / 4;
            var l1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            l1.setAttribute('x1', String(150 + Math.cos(ang) * 18));
            l1.setAttribute('y1', String(26 + Math.sin(ang) * 18));
            l1.setAttribute('x2', String(150 + Math.cos(ang) * 25));
            l1.setAttribute('y2', String(26 + Math.sin(ang) * 25));
            l1.setAttribute('stroke', '#f59e0b');
            l1.setAttribute('stroke-width', '2');
            l1.setAttribute('stroke-linecap', 'round');
            svg.appendChild(l1);
          }
        }

        /* کمان مسیر */
        var arc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        arc.setAttribute('d', 'M 40 74 Q 150 ' + (kind === 'night' ? '30' : '6') + ' 260 74');
        arc.setAttribute('fill', 'none');
        arc.setAttribute('stroke', kind === 'night' ? '#3b4d75' : '#bfdbfe');
        arc.setAttribute('stroke-width', '2');
        arc.setAttribute('stroke-dasharray', '4 5');
        svg.appendChild(arc);

        wrap.appendChild(svg);

        var t = document.createElement('b');
        t.textContent = title;
        wrap.appendChild(t);

        var d = document.createElement('p');
        d.textContent = desc;
        wrap.appendChild(d);

        return wrap;
      }

      body.appendChild(sky('rise', 'طلوع', 'لبهٔ بالای خورشید از افق شرقی پیدا می‌شود؛ وقت نماز صبح تا این لحظه است.'));
      body.appendChild(sky('noon', 'ظهر شرعی', 'خورشید به بالاترین نقطهٔ آسمان می‌رسد و سایه کوتاه‌ترین حالت را دارد؛ وقت نماز ظهر و عصر از اینجا شروع می‌شود.'));
      body.appendChild(sky('night', 'غروب و مغرب', 'با پنهان‌شدن قرص خورشید، وقت فضیلت مغرب نزدیک می‌شود؛ مغرب شرعی وقتی است که سرخی سمت مشرق از بین برود (حدود ۱۵ دقیقه بعد).'));

      var note = document.createElement('div');
      note.className = 'pr-step-note';
      note.textContent = 'اوقات این برنامه بر پایهٔ فجر ۱۷٫۷ درجه و مغرب ۴٫۵ درجه (روش شیعه) و برای شهر انتخابی محاسبه می‌شود.';
      body.appendChild(note);

      /* انتخابگر آموزشی: هر وقت شرعی با توضیح مستقل */
      var TUT = [
        ['fajr', 'اذان صبح', 'از طلوع فجر صادق تا طلوع آفتاب؛ وقت نماز صبح.'],
        ['sunrise', 'طلوع آفتاب', 'لبهٔ بالای خورشید از افق شرقی پیدا می‌شود و وقت نماز صبح پایان می‌یابد.'],
        ['dhuhr', 'ظهر شرعی', 'خورشید از وسط آسمان می‌گذرد (زوال)؛ وقت نماز ظهر آغاز می‌شود.'],
        ['asr', 'عصر', 'پایان وقت اختصاصی ظهر؛ وقت نماز عصر تا غروب ادامه دارد.'],
        ['sunset', 'غروب آفتاب', 'قرص خورشید در افق غربی پنهان می‌شود.'],
        ['maghrib', 'اذان مغرب', 'پس از از بین رفتن سرخی سمت مشرق (حدود ۱۵ دقیقه بعد از غروب).'],
        ['isha', 'عشاء', 'پس از مغرب آغاز و تا نیمه‌شب شرعی ادامه دارد.'],
        ['midnight', 'نیمه‌شب شرعی', 'میانهٔ فاصلهٔ مغرب تا فجر فردا؛ پایان وقت عشاء.']
      ];

      var pick = document.createElement('div');
      pick.className = 'pr-tutpick';
      var info = document.createElement('div');
      info.className = 'pr-tutinfo';
      info.id = 'prTutInfo';
      info.textContent = 'یک وقت شرعی را انتخاب کن تا توضیح آن را ببینی.';

      TUT.forEach(function (row) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pr-tutchip';
        b.textContent = row[1];
        b.onclick = function () {
          pick.querySelectorAll('.pr-tutchip').forEach(function (x) { x.classList.toggle('on', x === b); });
          info.textContent = row[2];
        };
        pick.appendChild(b);
      });

      body.appendChild(pick);
      body.appendChild(info);
    } catch (e) { }
  }

  function qibla(lat, lon) {
    var kLat = 21.4225, kLon = 39.8262;
    var dL = (kLon - lon) * rad;
    var y = Math.sin(dL);
    var x = Math.cos(lat * rad) * Math.tan(kLat * rad) - Math.sin(lat * rad) * Math.cos(dL);
    var b = atan2(y, x);
    return (b + 360) % 360;
  }

  /* ---------------- راه‌اندازی ---------------- */
  /* ---------------- پنجرهٔ «پخش اذان» ---------------- */
  var ADH_NAMES = { fajr: 'صبح', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء' };
  var ADH_ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  /* ربنا برای هر اذان: مقدار اختصاصی، وگرنه کلید عمومی */
  function rabbanaOn(k) {
    var c = cfg();
    if (c.rabbanaSet && typeof c.rabbanaSet[k] === 'boolean') return c.rabbanaSet[k];
    return !!c.rabbana;
  }

  function voiceFor(k) {
    var c = cfg();
    var a = (c.assign && c.assign[k]) ? c.assign[k] : '';
    return a || c.adhan || ADHAN[0].f;
  }

  function reciterOf(file) {
    return ADHAN.filter(function (x) { return x.f === file; })[0] || ADHAN[0];
  }

  function mmss(sec) {
    sec = Math.round(sec);
    return fa(Math.floor(sec / 60)) + ':' + fa(String(sec % 60).padStart(2, '0'));
  }

  /* ---------------- پنجرهٔ انتخاب گوینده ---------------- */
  function openPick(pray) {
    try {
      var dlg = document.getElementById('adhanPickDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'adhanPickDlg';
        dlg.className = 'adh-pick';
        dlg.innerHTML =
          '<div class="apk-head">' +
          '  <button type="button" class="apk-x" id="apkX">‹</button>' +
          '  <div class="apk-t" id="apkT">انتخاب گوینده</div>' +
          '</div>' +
          '<div class="apk-list" id="apkList"></div>' +
          '<div class="apk-foot">' +
          '  <button type="button" class="apk-all" id="apkAll">برای همهٔ اذان‌ها</button>' +
          '</div>';

        document.body.appendChild(dlg);
        dlg.querySelector('#apkX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#apkAll').onclick = function () {
          var c = cfg();
          var cur = c.assign && c.assign[dlg.dataset.pray] ? c.assign[dlg.dataset.pray] : c.adhan;
          c.adhan = cur || ADHAN[0].f;
          c.assign = {};
          saveCfg();
          try { dlg.close(); } catch (e) { }
          try { adhPaint(); } catch (e) { }
          try { paint(); } catch (e) { }
          try { render(); } catch (e) { }
          try { toast('برای همهٔ اذان‌ها انتخاب شد'); } catch (e) { }
        };
      }

      dlg.dataset.pray = pray;
      dlg.querySelector('#apkT').textContent = pray === 'all' ? 'گویندهٔ اذان (همه)' : ('گویندهٔ اذان ' + ADH_NAMES[pray]);

      var list = dlg.querySelector('#apkList');
      list.textContent = '';

      var curFile = pray === 'all' ? (cfg().adhan || ADHAN[0].f) : voiceFor(pray);

      ADHAN.forEach(function (x) {
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'apk-row' + (x.f === curFile ? ' on' : '');

        var av = document.createElement('span');
        av.className = 'apk-av';
        av.textContent = x.t.slice(0, 1);

        var tx = document.createElement('span');
        tx.className = 'apk-tx';
        tx.innerHTML = '<b>' + x.t + '</b><i>' + mmss(x.d) + '</i>';

        var chk = document.createElement('span');
        chk.className = 'apk-chk';
        chk.textContent = x.f === curFile ? '✓' : '';

        row.append(av, tx, chk);

        row.onclick = function () {
          var c2 = cfg();
          if (pray === 'all') {
            c2.adhan = x.f;
            c2.assign = {};
          } else {
            if (!c2.assign) c2.assign = {};
            c2.assign[pray] = x.f;
          }
          saveCfg();
          try { dlg.close(); } catch (e) { }
          try { adhPaint(); } catch (e) { }
          try { paint(); } catch (e) { }
          try { render(); } catch (e) { }
          try { toast('«' + x.t + '» انتخاب شد'); } catch (e) { }
        };

        list.appendChild(row);
      });

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ---------------- پنجرهٔ «پخش اذان» ---------------- */
  function openAdhanDlg() {
    try {
      var dlg = document.getElementById('adhanDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'adhanDlg';
        dlg.className = 'adh-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="adh-head">' +
          '  <button type="button" class="adh-x" id="adhX" aria-label="بستن">‹</button>' +
          '  <div class="adh-ht">پخش اذان</div>' +
          '  <button type="button" class="adh-ok" id="adhOk">بستن</button>' +
          '</div>' +
          '<div class="adh-tabs" id="adhTabs">' +
          '  <button type="button" data-tab="play" class="on">پخش اذان</button>' +
          '  <button type="button" data-tab="alarm">هشدار اذان</button>' +
          '</div>' +
          '<div class="adh-scroll">' +
          '  <div class="adh-tab" data-pane="play">' +
          '    <div class="adh-card">' +
          '      <div class="adh-ct">وضعیت پخش</div>' +
          '      <label class="adh-sw"><input id="adhAuto" type="checkbox"><i></i><b>صدای اذان پخش شود</b></label>' +
          '      <label class="adh-sw"><input id="adhRab" type="checkbox"><i></i><b>ربنا قبل از اذان (استاد شجریان)</b></label>' +
          '      <label class="adh-sw"><input id="adhVib" type="checkbox"><i></i><b>لرزش گوشی هنگام اذان</b></label>' +
          '    </div>' +
          '    <div class="adh-card">' +
          '      <div class="adh-ct">گویندهٔ هر اذان</div>' +
          '      <div id="adhRows"></div>' +
          '      <button type="button" class="adh-allbtn" id="adhAllBtn">یک گوینده برای همهٔ اذان‌ها</button>' +
          '    </div>' +
          '    <div class="adh-card">' +
          '      <div class="adh-ct">صدای اذان</div>' +
          '      <div class="adh-now" id="adhNow"></div>' +
          '      <div class="adh-vol">' +
          '        <span>🔈</span><input id="adhVol" type="range" min="10" max="100" step="5"><span>🔊</span>' +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '  <div class="adh-tab hidden" data-pane="alarm">' +
          '    <div class="adh-card">' +
          '      <div class="adh-ct">یادآوری قبل از اذان</div>' +
          '      <label class="adh-sw"><input id="adhAlarm" type="checkbox"><i></i><b>نمایش هشدار قبل از اذان</b></label>' +
          '      <div class="adh-min" id="adhMin"></div>' +
          '      <div class="adh-hint">هنگام باز بودن برنامه، چند دقیقه قبل از هر اذان یک نوار آرام بالای صفحه می‌آید و اگر لرزش روشن باشد گوشی یک بار می‌لرزد.</div>' +
          '    </div>' +
          '    <div class="adh-card">' +
          '      <div class="adh-ct">وضعیت اذان‌های امروز</div>' +
          '      <div class="adh-status" id="adhStatus"></div>' +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#adhX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#adhOk').onclick = function () { try { dlg.close(); } catch (e) { } };

        dlg.querySelector('#adhTabs').addEventListener('click', function (ev) {
          var b = ev.target.closest('button[data-tab]');
          if (!b) return;
          var tab = b.getAttribute('data-tab');
          dlg.querySelectorAll('#adhTabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
          dlg.querySelectorAll('.adh-tab').forEach(function (p) {
            p.classList.toggle('hidden', p.getAttribute('data-pane') !== tab);
          });
        });

        dlg.querySelector('#adhAllBtn').onclick = function () { openPick('all'); };

        dlg.querySelector('#adhVol').oninput = function () {
          var c2 = cfg();
          c2.vol = Number(this.value);
          saveCfg();
          try { if (audioEl) audioEl.volume = Math.max(0.05, c2.vol / 100); } catch (e) { }
        };

        dlg.querySelector('#adhRab').onchange = function () { var q = cfg(); q.rabbana = this.checked; saveCfg(); adhPaint(); };
        dlg.querySelector('#adhVib').onchange = function () {
          var q = cfg(); q.vibrate = this.checked; saveCfg();
          if (q.vibrate) { try { AndroidAqsat.vibrate(200); } catch (e) { } }
        };
        dlg.querySelector('#adhAuto').onchange = function () { var q = cfg(); q.auto = this.checked; saveCfg(); adhPaint(); };
        dlg.querySelector('#adhAlarm').onchange = function () { var q = cfg(); q.alarm = this.checked; saveCfg(); adhPaint(); };
      }

      adhPaint();
      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  function adhPaint() {
    try {
      var dlg = document.getElementById('adhanDlg');
      if (!dlg) return;

      var c = cfg();
      var t = todayTimes();
      var off = c.auto === false;

      /* ردیف‌های هر اذان: نام اذان + گوینده + زمان */
      var rows = dlg.querySelector('#adhRows');
      rows.textContent = '';

      ADH_ORDER.forEach(function (k) {
        var rec = reciterOf(voiceFor(k));

        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'adh-row' + (off ? ' muted' : '');

        var ic = document.createElement('span');
        ic.className = 'adh-row-ic';
        ic.textContent = '🕌';

        var tx = document.createElement('span');
        tx.className = 'adh-row-tx';
        tx.innerHTML =
          '<b>اذان ' + ADH_NAMES[k] + '</b>' +
          '<i>' + rec.t + (t ? ' · ' + hm(t[k]) : '') + '</i>';

        var go = document.createElement('span');
        go.className = 'adh-row-go';
        go.textContent = '‹';

        row.append(ic, tx, go);
        row.onclick = function () { openPick(k); };
        rows.appendChild(row);
      });

      /* وضعیت صدا */
      var now = dlg.querySelector('#adhNow');
      now.textContent = '';

      var pbtn = document.createElement('button');
      pbtn.type = 'button';
      pbtn.className = 'adh-play';
      var playing = !!(audioEl && !audioEl.paused);
      pbtn.innerHTML = playing
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10-6.8a1 1 0 0 0 0-1.7l-10-6.8A1 1 0 0 0 8 5.2z"/></svg>';
      pbtn.onclick = function () {
        if (audioEl && !audioEl.paused) { stopAudio(); } else { playAdhan(); }
        setTimeout(adhPaint, 300);
      };
      now.appendChild(pbtn);

      var info = document.createElement('div');
      info.className = 'adh-now-tx';
      var cur = reciterOf(c.adhan || ADHAN[0].f);
      info.innerHTML = '<b>' + cur.t + '</b><span>' + mmss(cur.d) + ' · پیش‌فرض</span>';
      now.appendChild(info);

      dlg.querySelector('#adhVol').value = Number(c.vol) || 100;
      dlg.querySelector('#adhRab').checked = !!c.rabbana;
      dlg.querySelector('#adhVib').checked = !!c.vibrate;
      dlg.querySelector('#adhAuto').checked = !off;
      dlg.querySelector('#adhAlarm').checked = c.alarm !== false;

      /* دقایق هشدار */
      var mins = dlg.querySelector('#adhMin');
      mins.textContent = '';
      [5, 10, 15, 20, 30].forEach(function (m) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'adh-minb' + (Number(c.alarmMin) === m ? ' on' : '');
        b.textContent = fa(m) + ' دقیقه';
        b.onclick = function () { var q = cfg(); q.alarmMin = m; saveCfg(); adhPaint(); };
        mins.appendChild(b);
      });

      /* وضعیت امروز */
      var st = dlg.querySelector('#adhStatus');
      st.textContent = '';
      var np = t ? nextPrayer(t) : null;

      ADH_ORDER.forEach(function (k) {
        var row = document.createElement('div');
        row.className = 'adh-strow' + (np && np.key === k ? ' on' : '');

        var nm = document.createElement('span');
        nm.textContent = ADH_NAMES[k];

        var tm = document.createElement('b');
        tm.textContent = t ? hm(t[k]) : '—';

        var flag = document.createElement('em');
        var on = !off && !(c.pray && c.pray[k] === false);
        flag.textContent = on ? 'روشن' : 'خاموش';
        flag.className = on ? 'on' : 'off';

        row.append(nm, tm, flag);
        st.appendChild(row);
      });
    } catch (e) { }
  }

  /* با تغییر تم، زمینهٔ کارت دوباره ساخته شود */
  (function () {
    try {
      if (window.__mycThemeFxWatch) return;
      window.__mycThemeFxWatch = true;

      var last = document.documentElement.getAttribute('data-theme');

      var mo = new MutationObserver(function () {
        var cur = document.documentElement.getAttribute('data-theme');
        if (cur === last) return;
        last = cur;

        try {
          var card = document.getElementById('prayerCard');
          if (card) applyBg(card);
        } catch (e) { }
      });

      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) { }
  })();

  window.MYC_PRAYER = {
    card: card,
    open: open,
    config: cfg,
    refresh: function () { try { render(); } catch (e) { } },
    times: function () { return todayTimes(); },
    openAdhan: openAdhanDlg,
    banner: bannerFor,
    playAdhan: playAdhan,
    playRabbana: playRabbana,
    stop: stopAudio,
    checkAuto: checkAuto,
    audioState: function () {
      try {
        return audioEl ? { playing: !audioEl.paused, src: audioEl.src, t: Math.round(audioEl.currentTime) } : { playing: false, src: '' };
      } catch (e) { return { playing: false }; }
    }
  };

  /* کارت باید در همان اولین رندر صفحهٔ اصلی هم حاضر باشد؛
     چون این فایل بعد از app.js بارگذاری می‌شود، یک رندر سبک بعد از آماده‌شدن انجام می‌دهیم. */
  setTimeout(function () { try { if (typeof window.render === 'function') window.render(); } catch (e) { } }, 90);

  /* ================= آموزش گرافیکی اوقات شرعی ================= */
  function openTutorialDlg() {
    try {
      var dlg = document.getElementById('prTutDlg');
      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'prTutDlg';
        dlg.className = 'pr-tutdlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '  <div class="pr-subhead"><b>آموزش اوقات شرعی</b><button type="button" class="pr-x2" id="prTutX">✕</button></div>' +
          '  <div class="pr-tutpick" id="prTutPick"></div>' +
          '  <div class="pr-tutscene" id="prTutScene"></div>' +
          '  <div class="pr-tutinfo" id="prTutInfo"></div>' +
          '  <div class="pr-foot"><button type="button" class="pr-ok" id="prTutOk">بستن</button></div>' +
          '</form>';
        document.body.appendChild(dlg);
        dlg.querySelector('#prTutX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#prTutOk').onclick = function () { try { dlg.close(); } catch (e) { } };
      }

      var T = todayTimes() || {};
      var now = new Date();
      var nowMin = now.getHours() * 60 + now.getMinutes();

      var DEFS = [
        ['fajr', 'اذان صبح', 'dawn', 'از طلوع فجر صادق تا طلوع آفتاب؛ وقت نماز صبح.'],
        ['sunrise', 'طلوع آفتاب', 'rise', 'لبهٔ بالای خورشید از افق شرقی پیدا می‌شود؛ پایان وقت نماز صبح.'],
        ['dhuhr', 'ظهر شرعی', 'noon', 'خورشید از نصف‌النهار محلی می‌گذرد و سایه کوتاه‌ترین حالت را دارد؛ آغاز وقت ظهر.'],
        ['asr', 'عصر', 'afternoon', 'پایان وقت اختصاصی ظهر؛ وقت نماز عصر تا غروب ادامه دارد.'],
        ['sunset', 'غروب آفتاب', 'sunset', 'قرص خورشید در افق غربی پنهان می‌شود.'],
        ['maghrib', 'اذان مغرب', 'dusk', 'پس از از بین رفتن سرخی سمت مشرق (حدود ۱۵ دقیقه بعد از غروب).'],
        ['isha', 'عشاء', 'night', 'پس از مغرب آغاز و تا نیمه‌شب شرعی ادامه دارد.'],
        ['midnight', 'نیمه‌شب شرعی', 'mid', 'میانهٔ فاصلهٔ مغرب تا فجر فردا؛ پایان وقت عشاء.']
      ];

      function toMin(h) { return h == null ? null : Math.floor(h * 60); }

      /* نزدیک‌ترین وقت سپری‌شده */
      var best = null, bestMin = -1;
      DEFS.forEach(function (d) {
        var m = toMin(T[d[0]]);
        if (m != null && m <= nowMin && m > bestMin) { bestMin = m; best = d[0]; }
      });
      if (!best) best = 'midnight';

      var pick = dlg.querySelector('#prTutPick');
      var scene = dlg.querySelector('#prTutScene');
      var info = dlg.querySelector('#prTutInfo');

      function sceneFor(kind) {
        var sky = kind === 'night' || kind === 'mid' ? '#0b1220'
          : kind === 'dawn' ? '#fde68a'
          : kind === 'dusk' ? '#fca5a5'
          : kind === 'sunset' ? '#fdba74'
          : kind === 'rise' ? '#bae6fd'
          : kind === 'noon' ? '#93c5fd' : '#e0f2fe';
        var sunX = kind === 'rise' ? 60 : kind === 'noon' ? 150 : kind === 'afternoon' ? 190 : kind === 'sunset' ? 240 : kind === 'dawn' ? 40 : 150;
        var sunY = kind === 'noon' ? 24 : (kind === 'night' || kind === 'mid') ? 30 : (kind === 'rise' || kind === 'sunset' || kind === 'dusk' || kind === 'dawn') ? 76 : 60;
        var isNight = kind === 'night' || kind === 'mid' || kind === 'dawn';

        var g = '<svg viewBox="0 0 300 150" class="pr-scene">';
        g += '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
             '<stop offset="0" stop-color="' + sky + '"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient></defs>';
        g += '<rect x="0" y="0" width="300" height="150" rx="16" fill="url(#sky)"/>';

        if (isNight) {
          for (var i = 0; i < 14; i++) {
            var sx = 12 + (i * 37) % 280, sy = 10 + (i * 53) % 60;
            g += '<circle cx="' + sx + '" cy="' + sy + '" r="1.4" fill="#e2e8f0" opacity=".8"/>';
          }
        }

        g += '<line x1="14" y1="96" x2="286" y2="96" stroke="#64748b" stroke-width="2"/>';
        g += '<text x="14" y="112" font-size="9" fill="#475569">افق شرقی</text>';
        g += '<text x="240" y="112" font-size="9" fill="#475569">افق غربی</text>';

        if (isNight) {
          g += '<circle cx="' + sunX + '" cy="' + sunY + '" r="12" fill="#e2e8f0"/>';
        } else {
          g += '<circle cx="' + sunX + '" cy="' + sunY + '" r="14" fill="#fbbf24"/>';
          for (var a = 0; a < 8; a++) {
            var ang = a * Math.PI / 4;
            g += '<line x1="' + (sunX + Math.cos(ang) * 19) + '" y1="' + (sunY + Math.sin(ang) * 19) +
                 '" x2="' + (sunX + Math.cos(ang) * 26) + '" y2="' + (sunY + Math.sin(ang) * 26) +
                 '" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>';
          }
        }

        /* کمان حرکت خورشید */
        g += '<path d="M40 96 Q150 ' + (kind === 'noon' ? '6' : '20') + ' 260 96" fill="none" stroke="#93c5fd" stroke-width="2" stroke-dasharray="4 5"/>';
        g += '</svg>';
        return g;
      }

      function select(k) {
        var def = DEFS.filter(function (d) { return d[0] === k; })[0] || DEFS[0];
        var m = toMin(T[def[0]]);
        pick.querySelectorAll('.pr-tutchip').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
        scene.innerHTML = sceneFor(def[2]);
        info.textContent = def[1] + ' — ' + def[3] + (m != null ? ' (ساعت ' + hm(T[def[0]]) + ')' : '');
      }

      pick.textContent = '';
      DEFS.forEach(function (d) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pr-tutchip';
        b.setAttribute('data-k', d[0]);
        b.textContent = d[1];
        b.onclick = function () { select(d[0]); };
        pick.appendChild(b);
      });

      select(best);
      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  /* ================= قبله‌نما (حسگر واقعی) ================= */
  function openQiblaDlg() {
    try {
      var dlg = document.getElementById('qiblaDlg');
      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'qiblaDlg';
        dlg.className = 'qibla-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '  <div class="pr-subhead"><b>قبله‌نما</b><button type="button" class="pr-x2" id="qbX">✕</button></div>' +
          '  <div class="qb-wrap">' +
          '    <div class="qb-ring"><span class="qb-n">N</span><div class="qb-needle" id="qbNeedle"></div><div class="qb-dot"></div></div>' +
          '    <div class="qb-info" id="qbInfo">در حال دریافت حسگر…</div>' +
          '  </div>' +
          '  <div class="pr-foot"><button type="button" class="pr-ok" id="qbOk">بستن</button></div>' +
          '</form>';
        document.body.appendChild(dlg);
        dlg.querySelector('#qbX').onclick = function () { try { dlg.close(); } catch (e) { } };
        dlg.querySelector('#qbOk').onclick = function () { try { dlg.close(); } catch (e) { } };
      }

      var c = cfg();
      var lat = (c.lat == null) ? 35.6892 : Number(c.lat);
      var lon = (c.lon == null) ? 51.3890 : Number(c.lon);
      var bearing = qibla(lat, lon);
      var needle = dlg.querySelector('#qbNeedle');
      var info = dlg.querySelector('#qbInfo');
      var got = false;

      info.textContent = 'جهت قبله: ' + fa(Math.round(bearing)) + '° از شمال';

      function onOrient(ev) {
        var head = null;
        if (typeof ev.webkitCompassHeading === 'number') head = ev.webkitCompassHeading;
        else if (typeof ev.alpha === 'number') head = 360 - ev.alpha;
        if (head == null) return;
        got = true;
        needle.style.transform = 'rotate(' + (bearing - head) + 'deg)';
        info.textContent = 'جهت قبله: ' + fa(Math.round(bearing)) + '° از شمال · جهت گوشی: ' + fa(Math.round(head)) + '°';
      }

      function attach() {
        if (window.DeviceOrientationEvent) {
          window.addEventListener('deviceorientationabsolute', onOrient, true);
          window.addEventListener('deviceorientation', onOrient, true);
        }
        setTimeout(function () {
          if (!got) info.textContent = 'حسگر قطب‌نما در این دستگاه در دسترس نیست؛ جهت قبله ' + fa(Math.round(bearing)) + '° از شمال است.';
        }, 2500);
      }

      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') attach(); else info.textContent = 'مجوز حسگر جهت‌یابی داده نشد.'; }).catch(function () { info.textContent = 'دسترسی به حسگر ممکن نشد.'; });
      } else {
        attach();
      }

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  window.MYC_PRAYER_TUT = { open: openTutorialDlg };
  window.MYC_QIBLA = { open: openQiblaDlg };

})();
