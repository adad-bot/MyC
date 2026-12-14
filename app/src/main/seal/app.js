'use strict';

/* نمایش فهرست پرداخت‌ها   MyC — دفتر مالی شخصی
   ========================================================= */

/* ---------------------------------------------------------
   ⚠️ حالت موقت «اصلاح سریع»
   تا پایان کار اصلاحات: رمز ورود و پیام‌های اولیه نمایش داده نمی‌شوند.
   برای برگرداندن دقیقاً همان رفتار قبلی، فقط مقدار زیر را false کن.
   --------------------------------------------------------- */
var MYC_DEV_NO_GATE = false;

/* ---------- ۱) تقویم جلالی ---------- */
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
                1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

function jalCal(jy, withoutLeap) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14, jp = BREAKS[0], jm, jump = 0, leap = 0, leapG, march, n, i;
  for (i = 1; i < bl; i += 1) {
    jm = BREAKS[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (!withoutLeap) {
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
  }
  return { leap: leap, gy: gy, march: march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
        + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy: gy, gm: gm, gd: gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy, false);
  const jdn1f = g2d(gy, 3, r.march);
  let jd, jm, k;
  k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy: jy, jm: jm, jd: jd }; }
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
  return { jy: jy, jm: jm, jd: jd };
}

const isLeapJalali = jy => jalCal(jy, false).leap === 0;

function monthLen(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalali(jy) ? 30 : 29;
}

function todayJdn() {
  const n = new Date();
  return g2d(n.getFullYear(), n.getMonth() + 1, n.getDate());
}
function todayJalali() { return d2j(todayJdn()); }

/* تاریخ نمایشی موقت (با بستن اپ به تاریخ سیستم برمی‌گردد) */
let VIEW_DATE = null;
const effToday = () => VIEW_DATE || todayJdn();

function addMonths(jy, jm, jd, n) {
  const total = jy * 12 + (jm - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return { jy: ny, jm: nm, jd: Math.min(jd, monthLen(ny, nm)) };
}

/* ---------- ۲) کمک‌تابع‌ها ---------- */
const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
                'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const NUM = new Intl.NumberFormat('fa-IR');

const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const money = n => NUM.format(Math.round(n || 0)) + ' تومان';
const jdnOf = d => j2d(d.jy, d.jm, d.jd);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dateLabel = d => fa(d.jd) + ' ' + MONTHS[d.jm - 1] + ' ' + fa(d.jy);
const monthKey = d => d.jy * 100 + d.jm;

function daysLabel(n) {
  if (n === 0) return 'امروز';
  if (n === 1) return 'فردا';
  if (n === -1) return 'دیروز';
  if (n > 1) return fa(n) + ' روز مانده';
  return fa(-n) + ' روز گذشته';
}

function hash(str) {
  let h1 = 0x811c9dc5, h2 = 0x1000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = (h1 ^ c) * 0x01000193 >>> 0;
    h2 = (h2 + c * (i + 7)) >>> 0;
  }
  return (h1.toString(36) + h2.toString(36)).slice(0, 16);
}

const $ = id => document.getElementById(id);
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

/* ---------- ۳) داده ---------- */
const KEY = 'myc_v3';

/* وضعیت منوی رویدادهای پیش رو (قبل از boot تعریف می‌شود) */
var EV = { cat: 'all', range: 'month', date: null };

/* ================= ذخیره‌سازی نامحدود (IndexedDB) ================= */
const IDB = (function () {
  const NAME = 'myc_db';
  const STORE = 'kv';
  let dbp = null;

  function open() {
    if (dbp) return dbp;

    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no-idb')); return; }

      const req = indexedDB.open(NAME, 1);

      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };

      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error || new Error('idb-error')); };
    });

    return dbp;
  }

  function get(k) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        const tx = db.transaction(STORE, 'readonly');
        const rq = tx.objectStore(STORE).get(k);
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  function set(k, v) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(v, k);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
        tx.onabort = function () { rej(tx.error || new Error('aborted')); };
      });
    });
  }

  return { open: open, get: get, set: set };
})();

let saveTimer = null;
let pendingJson = '';

function flushPending() {
  if (!pendingJson) return;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  persistData(pendingJson);
}

try {
  window.addEventListener('pagehide', flushPending);
  window.addEventListener('beforeunload', flushPending);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flushPending();
  });
} catch (e) { /* */ }
let savePending = false;
let quotaAlerted = false;

function storageFullDialog() {
  if (quotaAlerted) return;
  quotaAlerted = true;

  const nm = (typeof userName === 'function' ? userName() : '') || '';

  licDialog(
    (nm ? nm + ' جان، ' : '') + 'حافظهٔ دستگاه پر شد',
    '<p>فضای ذخیره‌سازی این دستگاه برای نوشتن دادهٔ جدید کافی نیست.</p>' +
    '<p class="lic-hint">برای آزاد کردن فضا: عکس‌های اضافی گالری را پاک کن یا یک پشتیبان بگیر و سپس داده‌های قدیمی را حذف کن.</p>',
    [{ t: 'متوجه شدم', primary: true }]
  );
}

/* نوشتن بدون محدودیت در IndexedDB */
function persistData(json) {
  return IDB.set('data', json).then(function () {
    return true;
  }).catch(function (err) {
    const name = String((err && (err.name || err.message)) || '');
    const isQuota = /quota|QuotaExceeded/i.test(name);

    /* پر شدن حافظه: مرحله‌به‌مرحله سبک‌سازی کن و دوباره بنویس */
    if (isQuota) {
      try {
        var changed = false;

        /* مرحله ۱: حذف تصاویر چک‌های قدیمی‌تر از ۹۰ روز */
        var today = effToday();
        (S.d.cheques || []).forEach(function (c) {
          if (!c.photo) return;
          var d = 0;
          try { d = today - jdnOf(c); } catch (e) { d = 0; }
          if (d > 90) { c.photo = ''; changed = true; }
        });

        if (changed) {
          toast('برای آزادکردن حافظه، تصویر چک‌های قدیمی حذف شد');
          return IDB.set('data', JSON.stringify(S.d)).then(function () { return true; }).catch(function () {
            storageFullDialog();
            return false;
          });
        }

        /* مرحله ۲: حذف نیمی از تصاویر (قدیمی‌ترها) */
        var withPhoto = (S.d.cheques || []).filter(function (c) { return c.photo; })
          .sort(function (a, b) { return jdnOf(a) - jdnOf(b); });

        if (withPhoto.length) {
          var half = Math.ceil(withPhoto.length / 2);
          for (var i = 0; i < half; i++) withPhoto[i].photo = '';

          toast('برای آزادکردن حافظه، برخی تصاویر چک حذف شد');

          return IDB.set('data', JSON.stringify(S.d)).then(function () { return true; }).catch(function () {
            storageFullDialog();
            return false;
          });
        }
      } catch (e) { }

      storageFullDialog();
      return false;
    }

    toast('ذخیره در حافظهٔ داخلی انجام نشد');
    return false;
  });
}
const LEGACY2 = 'aqsat_v2';
const LEGACY1 = 'aqsat_v1';

const DEFAULT_SETTINGS = {
  pinHash: '', masterHash: hash('563570'), hijriOffset: 0,
  sound: true, chqDays: 1, genDays: 3, theme: 'light', fontScale: 5, requirePin: true,
  biometric: true,
  fails: 0, lockUntil: 0, lastBackup: null
};

const S = {
  d: null,
  chqFilter: 'in',
  chqSort: 'date',
  chqDir: -1,
  chqQuery: '',
  loanSort: 'date',
  loanDir: -1,
  loanSettled: false,
  accFilter: 'all',
  accSort: 'date',
  accDir: -1,
  accQuery: '',
  tab: 'home',
  oblTab: 'cheques',
  txKind: 'expense',
  txFilter: 'all',
  txSort: 'date',
  txDir: -1,
  txQuery: '',
  txRange: 'all',
  sel: { chq: 'all', tx: 'all', acc: 'all', loan: 'all' },
  loanQuery: '',
  chqRange: 'all',
  loanRange: 'all',
  accRange: 'all',
  detailLoan: null,
  reportYm: null
};

function blankData() {
  return { v: 3, settings: Object.assign({}, DEFAULT_SETTINGS), loans: [], cheques: [], accounts: [], tx: [], notes: [], reminders: [] };
}

function normalizeLoan(raw) {
  const inst = (raw.installments || []).map(i => ({
    id: String(i.id || uid()),
    amount: Math.max(0, Math.round(Number(i.amount) || 0)),
    jy: Number(i.jy), jm: Number(i.jm), jd: Number(i.jd),
    paid: !!i.paid, custom: !!i.custom
  })).filter(i => Number.isInteger(i.jy) && Number.isInteger(i.jm) && Number.isInteger(i.jd));

  inst.sort((a, b) => jdnOf(a) - jdnOf(b));
  return {
    id: String(raw.id || uid()),
    title: String(raw.title || 'بدون عنوان'),
    note: String(raw.note || ''),
    defaultAmount: Math.max(0, Math.round(Number(raw.defaultAmount) || (inst[0] ? inst[0].amount : 0))),
    installments: inst
  };
}

function migrateFromLegacy() {
  try {
    const v2 = localStorage.getItem(LEGACY2);
    if (v2) {
      const data = JSON.parse(v2);
      if (Array.isArray(data.loans) && data.loans.length) {
        const out = blankData();
        out.loans = data.loans.map(normalizeLoan);
        return out;
      }
    }
  } catch (e) { /* */ }

  try {
    const v1 = localStorage.getItem(LEGACY1);
    if (v1) {
      const data = JSON.parse(v1);
      const items = Array.isArray(data) ? data : data.items;
      if (Array.isArray(items) && items.length) {
        const groups = new Map();
        for (const it of items) {
          if (!it || !Number.isFinite(it.amount)) continue;
          const k = String(it.title || 'بدون عنوان').trim();
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k).push(it);
        }
        const loans = [];
        for (const [title, list] of groups) {
          list.sort((a, b) => j2d(a.jy, a.jm, a.jd) - j2d(b.jy, b.jm, b.jd));
          const freq = new Map();
          for (const x of list) freq.set(x.amount, (freq.get(x.amount) || 0) + 1);
          let def = list[0].amount, best = 0;
          for (const [a, n] of freq) if (n > best) { best = n; def = a; }
          loans.push(normalizeLoan({
            id: uid(), title: title, note: list[0].note || '', defaultAmount: def,
            installments: list.map(x => ({
              id: x.id, amount: x.amount, jy: x.jy, jm: x.jm, jd: x.jd,
              paid: !!x.paid, custom: x.amount !== def
            }))
          }));
        }
        const out = blankData();
        out.loans = loans;
        return out;
      }
    }
  } catch (e) { /* */ }

  return null;
}

function loadData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.loans)) {
        d.settings = Object.assign({}, DEFAULT_SETTINGS, d.settings || {});
        d.cheques = d.cheques || [];
        d.accounts = d.accounts || [];
        d.tx = d.tx || [];
        d.notes = d.notes || [];
        d.reminders = d.reminders || [];
        return d;
      }
    }
  } catch (e) { /* */ }

  const migrated = migrateFromLegacy();
  if (migrated) return migrated;
  const fresh = blankData();
  seedDemo(fresh);
  return fresh;
}

/* دادهٔ نمونه برای تست اولیه */
function seedDemo(d) {
  /* دادهٔ نمونه حذف شده است — هیچ داده‌ای ساخته نمی‌شود */
  try { d.settings = d.settings || {}; d.settings.demo = false; } catch (e) { }
  return;

  const t = todayJalali();
  const tJ = jdnOf(t);
  const plus = n => d2j(tJ + n);
  const at = m => addMonths(t.jy, t.jm, 1, m);

  d.settings.demo = true;

  /* ---------- وام‌ها ---------- */
  function mkLoan(id, title, note, amount, count, startMonth, paidCount) {
    const list = [];
    for (let i = 0; i < count; i++) {
      const dt = at(startMonth + i);
      list.push({
        id: id + '-i' + i, amount: amount,
        jy: dt.jy, jm: dt.jm, jd: Math.min(5 + (i % 20), monthLen(dt.jy, dt.jm)),
        paid: i < paidCount, custom: false
      });
    }
    d.loans.push(normalizeLoan({
      id: id, title: title, note: note, defaultAmount: amount, installments: list
    }));
  }

  mkLoan('demo-l1', 'وام خرید مسکن', 'بانک ملی', 4500000, 24, -20, 20);
  mkLoan('demo-l2', 'قسط خودرو', 'بانک ملت', 3200000, 18, -9, 9);
  mkLoan('demo-l3', 'قسط لوازم خانگی', 'بانک رفاه', 1800000, 12, 1, 0);
  mkLoan('demo-l4', 'وام تعمیر خانه', 'بانک مسکن', 2500000, 10, -3, 3);

  /* ---------- چک‌ها ---------- */
  const chq = (id, kind, amount, offset, party, number, bank, reason, status) => {
    const dt = plus(offset);
    d.cheques.push({
      id: id, kind: kind, amount: amount,
      jy: dt.jy, jm: dt.jm, jd: dt.jd,
      party: party, number: number, bank: bank, nid: '',
      reason: reason, status: status, depBank: '', confirmed: true,
      iban: '', raw: '', note: ''
    });
  };

  chq('demo-c1', 'in', 12000000, -300, 'آقای رضایی', '452189', 'ملت', 'فروش کالا', 'cleared');
  chq('demo-c2', 'out', 8000000, -260, 'شرکت پارس', '781233', 'صادرات', 'خرید مواد', 'cleared');
  chq('demo-c3', 'in', 9800000, -120, 'شرکت آریا', '993311', 'رفاه', 'تسویه فاکتور', 'cleared');
  chq('demo-c4', 'out', 7000000, -45, 'آقای کریمی', '990012', 'ملی', 'اجاره', 'cleared');
  chq('demo-c5', 'in', 15000000, 2, 'شرکت آریا', '221144', 'رفاه', 'فاکتور جدید', 'open');
  chq('demo-c6', 'out', 6000000, 1, 'آقای کریمی', '551122', 'ملی', 'اجاره', 'open');
  chq('demo-c7', 'out', 4500000, 9, 'مهندس صادقی', '552211', 'سامان', 'خرید تجهیزات', 'open');
  chq('demo-c8', 'in', 22000000, 15, 'آقای موسوی', '110233', 'پاسارگاد', 'فروش خودرو', 'open');
  chq('demo-c9', 'out', 3500000, 24, 'شرکت پارس', '778899', 'صادرات', 'حمل بار', 'open');

  /* ---------- طلب و بدهی ---------- */
  const acc = (id, name, amount, kind, dueOffset, settled, note) => {
    const due = plus(dueOffset);
    d.accounts.push({
      id: id, name: name, amount: amount, kind: kind,
      jy: t.jy, jm: t.jm, jd: t.jd,
      due: { jy: due.jy, jm: due.jm, jd: due.jd },
      settled: !!settled, note: note || ''
    });
  };

  acc('demo-a1', 'حسین محمدی', 3000000, 'receivable', 3, false, 'قرض');
  acc('demo-a2', 'مریم احمدی', 1500000, 'payable', -2, false, 'خرید لوازم');
  acc('demo-a3', 'شرکت پارس', 9000000, 'receivable', 12, false, 'فاکتور ۱۰۲');
  acc('demo-a4', 'آقای نوری', 2500000, 'payable', 20, false, '');
  acc('demo-a5', 'خانم رضایی', 1200000, 'receivable', -15, true, 'تسویه شد');
  acc('demo-a6', 'شرکت آریا', 5000000, 'payable', 5, false, 'بابت حمل');
  acc('demo-a7', 'دایی رضا', 2000000, 'receivable', 30, false, '');

  /* ---------- تراکنش‌ها: ۳۶ ماه (سه سال) ---------- */
  const expCats = ['خوراک', 'قبض', 'حمل‌ونقل', 'اجاره', 'درمان', 'پوشاک',
                   'تفریح', 'آموزش', 'خانه', 'هدیه', 'اینترنت', 'سوخت'];
  let seq = 0;

  for (let m = 0; m < 36; m++) {
    const dt = at(-m);
    const dim = monthLen(dt.jy, dt.jm);

    // حقوق (هر ماه، با رشد سالانه)
    d.tx.push({
      id: 'demo-tx-s' + m, type: 'income',
      amount: 22000000 + (m % 12) * 900000 + Math.floor(m / 12) * 3000000,
      jy: dt.jy, jm: dt.jm, jd: 1, cat: 'حقوق', note: ''
    });

    // درآمد جانبی
    if (m % 2 === 0) {
      d.tx.push({
        id: 'demo-tx-x' + m, type: 'income', amount: 3500000 + (m % 5) * 1800000,
        jy: dt.jy, jm: dt.jm, jd: Math.min(12, dim), cat: 'فروش', note: ''
      });
    }
    if (m % 7 === 0) {
      d.tx.push({
        id: 'demo-tx-y' + m, type: 'income', amount: 2000000 + (m % 3) * 700000,
        jy: dt.jy, jm: dt.jm, jd: Math.min(20, dim), cat: 'سود بانکی', note: ''
      });
    }

    // هزینه‌ها: ۵ تا ۸ مورد در هر ماه
    const n = 5 + (m % 4);
    for (let i = 0; i < n; i++) {
      const cat = expCats[(m * 5 + i * 3) % expCats.length];
      const amount = 90000 + ((m * 11 + i * 17) % 40) * 55000;
      const day = Math.min(dim, 2 + ((m * 7 + i * 5) % (dim - 2)));
      d.tx.push({
        id: 'demo-tx-' + (seq++), type: 'expense', amount: amount,
        jy: dt.jy, jm: dt.jm, jd: day, cat: cat, note: ''
      });
    }
  }

  /* ---------- یادداشت‌ها ---------- */
  const note = (id, title, w, h) => {
    d.notes.push({
      id: id, title: title,
      page: { w: w, h: h }, pages: [{ strokes: [] }], thumb: '', reminder: null
    });
  };
  note('demo-n1', 'فهرست خرید', 794, 1123);
  note('demo-n2', 'یادآوری جلسه', 794, 559);
  note('demo-n3', 'طرح ایده‌ها', 559, 794);
  note('demo-n4', 'گزارش دستی', 1123, 794);

  /* ---------- یادآورها ---------- */
  const rem = (id, title, offset, before, sound) => {
    const dt = plus(offset);
    d.reminders.push({
      id: id, title: title, note: '', jy: dt.jy, jm: dt.jm, jd: dt.jd,
      daysBefore: before, sound: sound
    });
  };

  rem('demo-r1', 'پرداخت اجاره خانه', 3, 1, true);
  rem('demo-r2', 'تمدید بیمه خودرو', 6, 3, true);
  rem('demo-r3', 'جلسه با حسابدار', 1, 0, false);
  rem('demo-r4', 'تسویه قبض برق', 9, 2, true);
  rem('demo-r5', 'سالگرد ازدواج', 20, 7, true);
}

let lastSnapAt = 0;

function save() {
  let json = '';

  try { S.d.__ts = Date.now(); } catch (e) { }

  try {
    json = JSON.stringify(S.d);
  } catch (e) {
    toast('ذخیره نشد؛ دادهٔ نامعتبر');
    return;
  }

  pendingJson = json;

  if (saveTimer) clearTimeout(saveTimer);

  saveTimer = setTimeout(function () {
    saveTimer = null;
    persistData(pendingJson);
  }, 250);

  /* آینهٔ سبک در localStorage — فقط تا وقتی کوچک است */
  try {
    if (json.length < 3500000) localStorage.setItem(KEY, json);
    else { try { localStorage.removeItem(KEY); } catch (e) { } }
  } catch (e) { /* پر بودن localStorage مهم نیست */ }

  if (Date.now() - lastSnapAt > 10 * 60 * 1000) {
    let made = false;
    try { made = autoSnapshot(); } catch (e) { made = false; }
    if (made) lastSnapAt = Date.now();
  }
}

/* ---------- ۴) قفل ---------- */
const lockEl = $('lock');
const dotsEl = $('dots');
const padEl = $('pad');
const lockErr = $('lockErr');
let lockMode = '';     // unlock | setup1 | setup2 | master | new1 | new2
let buf = '';
let firstPin = '';
let failCount = 0;
let lockTimer = null;

const LOCK_TITLE = {
  unlock: 'رمز ورود را وارد کن',
  setup1: 'یک رمز ۶ رقمی تعیین کن',
  setup2: 'رمز را دوباره وارد کن',
  master: 'کد مادر را وارد کن',
  new1: 'رمز جدید را وارد کن',
  new2: 'رمز جدید را تکرار کن'
};

function buildPad() {
  padEl.textContent = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del'];
  for (const k of keys) {
    const b = document.createElement('button');
    b.type = 'button';
    if (k === 'clear') { b.textContent = 'پاک'; b.className = 'fn'; }
    else if (k === 'del') { b.textContent = '⌫'; b.className = 'fn'; }
    else b.textContent = fa(k);
    b.addEventListener('click', () => onPad(k));
    padEl.appendChild(b);
  }
}

function drawDots() {
  dotsEl.textContent = '';
  for (let i = 0; i < 6; i++) {
    const d = document.createElement('i');
    if (i < buf.length) d.className = 'f';
    dotsEl.appendChild(d);
  }
}

function biometricAvailable() {
  try {
    return !!(window.AndroidAqsat && AndroidAqsat.hasBiometric && AndroidAqsat.hasBiometric());
  } catch (e) { return false; }
}

function showPinWelcome() {
  try {
    if (!document.body) return;

    var old = document.getElementById('pinWelcomeDlg');
    if (old && old.open) return;

    var d = old;
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'pinWelcomeDlg';
      d.className = 'pin-welcome';
      d.innerHTML =
        '<form method="dialog">' +
        '  <div class="pw-hero"><div class="pw-ico">🔐</div></div>' +
        '  <h2 class="pw-title">به MyC خوش آمدید</h2>' +
        '  <p class="pw-body">به نرم‌افزار مالی و روزانهٔ MyC خوش آمدید.</p>' +
        '  <p class="pw-body">برای حفاظت از داده‌های شما، احراز هویت الزامی است.</p>' +
        '  <p class="pw-body">برای جلوگیری از دسترسی دیگران به اطلاعات مالی و تقویمی شما، لطفاً یک رمز عبور شش‌رقمی تعریف کنید.</p>' +
        '  <div class="pw-sign">با تقدیم احترام<br><b>گروه فناوری و امنیت کرانه</b></div>' +
        '  <div class="dact"><button type="button" class="primary" id="pwClose">بستن</button></div>' +
        '</form>';
      document.body.appendChild(d);

      d.querySelector('#pwClose').addEventListener('click', function () {
        try { d.close(); } catch (e) { }
      });

      /* لمس بیرون پنجره هم ببندد */
      d.addEventListener('click', function (ev) {
        if (ev.target === d) { try { d.close(); } catch (e) { } }
      });
    }

    d.showModal();

    /* حالا که واقعاً نمایش داده شد، ثبت کن */
    try {
      if (!(S.d.settings && S.d.settings.pinWelcomeDone)) {
        S.d.settings.pinWelcomeDone = true;
        save();
      }
    } catch (e) { }
  } catch (e) { }
}

function startLock(mode) {
  lockMode = mode;
  buf = '';
  $('lockTitle').textContent = LOCK_TITLE[mode] || 'رمز';
  const sub = mode === 'master' ? 'کد بازیابی (کد مادر)'
    : mode === 'setup1' ? 'مرحلهٔ ۱ از ۲ — یک رمز ۶ رقمی انتخاب کن'
      : mode === 'setup2' ? 'مرحلهٔ ۲ از ۲ — همان رمز را تکرار کن'
        : 'رمز ۶ رقمی';
  $('lockSub').textContent = sub;
  $('forgotBtn').classList.toggle('hidden', mode !== 'unlock');

  const fp = $('fpBtn');
  const canFp = mode === 'unlock' && S.d.settings.biometric !== false && biometricAvailable();
  fp.classList.toggle('hidden', !canFp);

  lockErr.textContent = '';
  drawDots();
  lockEl.classList.remove('hide');
  $('app').classList.add('hidden');
  checkLockTimer();

  /* پیام خوش‌آمد و امنیت، فقط بار اول و فقط در حالت «تعیین رمز» */
  try {
    if (mode === 'setup1' && !(S.d.settings && S.d.settings.pinWelcomeDone) && !window.__pinWelcomeTimer) {
      window.__pinWelcomeTimer = setTimeout(function () {
        window.__pinWelcomeTimer = null;
        try {
          if (lockMode === 'setup1') showPinWelcome();
        } catch (e) { }
      }, 1000);
    }
  } catch (e) { }

  // اجرای خودکار اثر انگشت در اولین نمایش قفل
  if (canFp && !bioAutoDone) {
    bioAutoDone = true;
    setTimeout(() => {
      if (lockMode !== 'unlock') return;
      try { AndroidAqsat.askBiometric(); } catch (e) { /* */ }
    }, 450);
  }
}

$('fpBtn').addEventListener('click', () => {
  if (!biometricAvailable()) { lockErr.textContent = 'این گوشی اثر انگشت ندارد'; return; }
  try { AndroidAqsat.askBiometric(); } catch (e) { lockErr.textContent = 'اثر انگشت باز نشد'; }
});

/* ---------- دکمهٔ قفل بالای صفحه: روشن/خاموش کردن قفل ورود ---------- */
(function () {
  var b = document.getElementById('lockBtn');
  if (!b) return;

  var ICON_LOCKED = '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>';
  var ICON_OPEN = '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.6-1.6"/>';

  function askOn() {
    try { return !(S.d && S.d.settings && S.d.settings.requirePin === false); } catch (e) { return true; }
  }

  function syncIcon() {
    var on = askOn();
    var svg = b.querySelector('svg');
    if (svg) {
      var st = on ? 'locked' : 'open';
      if (svg.dataset.st !== st) {
        svg.innerHTML = on ? ICON_LOCKED : ICON_OPEN;
        svg.dataset.st = st;
      }
    }
    b.classList.toggle('lock-off', !on);
    b.setAttribute('aria-label', on ? 'قفل ورود روشن است' : 'قفل ورود خاموش است');
    b.title = on ? 'قفل ورود روشن است — برای خاموش کردن بزن' : 'قفل ورود خاموش است — برای روشن کردن بزن';
  }

  function lockMsg(off) {
    try {
      var dlg = document.getElementById('lockMsgDlg');

      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'lockMsgDlg';
        dlg.className = 'lk-dlg';
        dlg.innerHTML =
          '<form method="dialog">' +
          '<div class="lk-badge" id="lkBadge">🔓</div>' +
          '<div class="lk-title" id="lkTitle">قفل ورود خاموش شد</div>' +
          '<div class="lk-sub" id="lkSub"></div>' +
          '<div class="lk-note" id="lkNote"></div>' +
          '<button type="button" class="lk-ok" id="lkOk">باشه</button>' +
          '</form>';

        document.body.appendChild(dlg);

        dlg.querySelector('#lkOk').onclick = function () { try { dlg.close(); } catch (e) { } };
      }

      dlg.querySelector('#lkBadge').textContent = off ? '🔓' : '🔒';
      dlg.querySelector('#lkTitle').textContent = off ? 'قفل ورود خاموش شد' : 'قفل ورود روشن شد';
      dlg.querySelector('#lkSub').textContent = off
        ? 'از این به بعد با باز کردن برنامه، دیگر رمز ۶ رقمی پرسیده نمی‌شود.'
        : 'از این به بعد هر بار که برنامه را باز کنی، رمز ۶ رقمی پرسیده می‌شود.';
      dlg.querySelector('#lkNote').textContent = off
        ? 'هر وقت خواستی، همین دکمهٔ قفل را دوباره بزن تا روشن شود.'
        : 'برای اینکه دوباره رمز پرسیده نشود، همین دکمهٔ قفل را بزن.';
      dlg.querySelector('#lkOk').textContent = off ? 'باشه، ممنون' : 'باشه';

      if (!dlg.open) dlg.showModal();
    } catch (e) { }
  }

  b.addEventListener('click', function (ev) {
    try { ev.preventDefault(); } catch (e) { }

    if (!(S.d && S.d.settings && S.d.settings.pinHash)) {
      toast('اول در تنظیمات یک رمز ۶ رقمی بگذار');
      return;
    }

    var wasOn = askOn();
    S.d.settings.requirePin = !wasOn;
    save();

    syncIcon();
    lockMsg(wasOn);   /* wasOn=true  یعنی الان خاموش شد */
  });

  window.mycLockSync = syncIcon;
  syncIcon();
})();

window.onBiometricOk = function () {
  if (lockMode !== 'unlock') return;
  buf = '';
  S.d.settings.fails = 0;
  save();
  endLock();
  toast('خوش آمدی');
};

window.onBiometricFail = function () {
  if (lockMode !== 'unlock') return;

  bioTries++;
  if (bioTries >= 2) {
    $('fpBtn').classList.add('hidden');
    lockErr.textContent = 'اثر انگشت شناسایی نشد — رمز ۶ رقمی را وارد کن';
    return;
  }

  lockErr.textContent = 'اثر انگشت شناسایی نشد (' + fa(bioTries) + ' از ۲)';
};

function endLock() {
  lockEl.classList.add('hide');

  try { if (window.__mycHealLicense) window.__mycHealLicense(); } catch (e) { }
  if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }

  try { licInit(); } catch (e) { }

  /* اگر اعتبار تمام شده یا دستکاری شده: فقط پیام پایان اعتبار، بدون هیچ صفحه‌ای */
  try {
    var inf1 = licInfo();
    if (inf1 && (inf1.expired || inf1.tamper)) {
      try { $('app').classList.add('hidden'); } catch (e) { }
      try { document.documentElement.classList.add('exp-hard-lock'); } catch (e) { }
      if (window.mycExpiredShield) mycExpiredShield();
      return;
    }
  } catch (e) { }

  $('app').classList.remove('hidden');
  render();

  let inf0 = null;
  try { inf0 = licInfo(); } catch (e) { inf0 = null; }

  /* ---------- صف پیام‌ها: همیشه یکی‌یکی ---------- */


  const steps = [];

  if (inf0 && (inf0.tamper || inf0.expired)) {
    steps.push(function () { try { licBlock(); } catch (e) { } });
  } else {
    if (!userName()) {
      steps.push(function () { try { askName(true); } catch (e) { } });
    }

      /* در نخستین اجرا پیام خوش‌آمد نمایش داده نمی‌شود */
      var __firstRun = false;

      try {
        if (inf0 && inf0.state) {
          __firstRun = !inf0.state.welcomed;
          if (__firstRun) { inf0.state.welcomed = true; licSave(inf0.state); }
        }
      } catch (e) { }

      if (!__firstRun) { steps.push(function () { try { licWelcome(); } catch (e) { } }); }

    steps.push(function () { try { licWarnIfNeeded(); } catch (e) { } });
    steps.push(function () { try { notifPromptAfterUnlock(); } catch (e) { } });
    /* یادآوری پشتیبان از پیام‌های اولیه حذف شد */
  }

  window.__POPUP_STEPS = steps;

  /* حالت اصلاح سریع: هیچ پیام اولیه‌ای نمایش داده نشود */
  if (MYC_DEV_NO_GATE) {
    window.__POPUP_STEPS = [];
    return;
  }

  setTimeout(function () { runPopupStep(0); }, 700);

  if (pendingResetAsk) {
    pendingResetAsk = false;
    setTimeout(askResetData, 500);
  }
}

/* اجرای مرحله‌به‌مرحلهٔ پیام‌ها: هر پیام بعد از بسته‌شدن قبلی */
function runPopupStep(i) {
  var steps = window.__POPUP_STEPS || [];
  if (i >= steps.length) { window.__POPUP_DONE = true; return; }

  /* تا وقتی پنجره‌ای باز است، جلو نرو */
  var busy = false;
  try { busy = !!document.querySelector('dialog[open]'); } catch (e) { }

  if (busy) {
    setTimeout(function () { runPopupStep(i); }, 400);
    return;
  }

  /* هر مرحله فقط یک‌بار */
  window.__POPUP_RUN = window.__POPUP_RUN || {};
  if (window.__POPUP_RUN[i]) { setTimeout(function () { runPopupStep(i + 1); }, 300); return; }
  window.__POPUP_RUN[i] = true;

  try { steps[i](); } catch (e) { }

  /* صبر کن تا پنجرهٔ همین مرحله بسته شود */
  setTimeout(function waitClose() {
    var open = false;
    try { open = !!document.querySelector('dialog[open]'); } catch (e) { }

    if (open) { setTimeout(waitClose, 400); return; }
    runPopupStep(i + 1);
  }, 400);
}


function shakeLock() {
  lockEl.classList.remove('shake');
  void lockEl.offsetWidth;
  lockEl.classList.add('shake');
  setTimeout(() => lockEl.classList.remove('shake'), 420);
}

function checkLockTimer() {
  if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
  const left = (S.d.settings.lockUntil || 0) - Date.now();
  if (left <= 0) return;

  const tick = () => {
    const ms = (S.d.settings.lockUntil || 0) - Date.now();
    if (ms <= 0) {
      lockErr.textContent = '';
      clearInterval(lockTimer);
      lockTimer = null;
      return;
    }
    const s = Math.ceil(ms / 1000);
    lockErr.textContent = 'ورود قفل است — ' + fa(Math.floor(s / 60)) + ':' + fa(String(s % 60).padStart(2, '0'));
  };
  tick();
  lockTimer = setInterval(tick, 500);
}

function onPad(k) {
  if ((S.d.settings.lockUntil || 0) > Date.now()) return;

  if (k === 'clear') { buf = ''; drawDots(); return; }
  if (k === 'del') { buf = buf.slice(0, -1); drawDots(); return; }
  if (buf.length >= 6) return;

  buf += k;
  drawDots();
  if (buf.length === 6) setTimeout(submitPin, 90);
}

function submitPin() {
  const st = S.d.settings;
  const code = buf;

  if (lockMode === 'setup1' || lockMode === 'new1') {
    firstPin = code; buf = ''; drawDots();
    startLock(lockMode === 'setup1' ? 'setup2' : 'new2');
    return;
  }

  if (lockMode === 'setup2' || lockMode === 'new2') {
    if (code !== firstPin) {
      lockErr.textContent = 'رمزها یکسان نبودند';
      buf = ''; firstPin = ''; drawDots();
      startLock(lockMode === 'setup2' ? 'setup1' : 'new1');
      return;
    }
    st.pinHash = hash(code);
    st.fails = 0;
    st.lockUntil = 0;
    save();

    const isFirstRun = !userName();

    endLock();
    toast('رمز ذخیره شد');

    return;
  }

  if (lockMode === 'master') {
    if (hash(code) === st.masterHash) {
      lockErr.textContent = '';
      startLock('new1');
    } else {
      lockErr.textContent = 'کد مادر اشتباه است';
      buf = ''; drawDots();
    }
    return;
  }

  // unlock
  if (hash(code) === st.pinHash) {
    st.fails = 0;
    st.lockUntil = 0;
    save();
    endLock();
    return;
  }

  st.fails = (st.fails || 0) + 1;
  buf = '';
  drawDots();
  shakeLock();

  if (st.fails === 2) {
    try {
      showHelp('رمز را فراموش کرده‌ای؟',
        'رمز ۶ رقمی است که خودت هنگام نصب انتخاب کردی.\n\n' +
        '• دقت کن اعداد فارسی/انگلیسی با هم فرقی ندارند.\n' +
        '• اگر سه بار اشتباه بزنی، ورود ۳ دقیقه قفل می‌شود.\n' +
        '• اگر رمزت را فراموش کردی، دکمهٔ «فراموشی رمز» را بزن و برای بازیابی با پشتیبانی تماس بگیر.\n' +
        '• اگر اثر انگشت فعال است، دکمهٔ پایین صفحه را بزن.');
    } catch (e) { /* */ }
  }

  if (st.fails >= 3) {
    st.fails = 0;
    st.lockUntil = Date.now() + 3 * 60 * 1000;
    save();
    lockErr.textContent = 'سه بار اشتباه — ۳ دقیقه قفل شد';
    checkLockTimer();
  } else {
    save();
    lockErr.textContent = 'رمز اشتباه است (' + fa(st.fails) + ' از ۳)';
  }
}

/* ---------- ۵) انتخاب تاریخ ---------- */
function fillDays(y, m, d, keep) {
  const len = monthLen(+y.value, +m.value);
  const cur = clamp(keep || +d.value || 1, 1, len);
  d.textContent = '';
  for (let i = 1; i <= len; i++) d.add(new Option(fa(i), String(i)));
  d.value = String(cur);
}

function mountDP(box, backYears, fwdYears) {
  box.textContent = '';
  const y = document.createElement('select');
  const m = document.createElement('select');
  const d = document.createElement('select');
  const now = todayJalali().jy;
  const back = (backYears === undefined) ? 10 : backYears;
  const fwd = (fwdYears === undefined) ? 20 : fwdYears;
  for (let yy = now - back; yy <= now + fwd; yy++) y.add(new Option(fa(yy), String(yy)));
  MONTHS.forEach((nm, i) => m.add(new Option(nm, String(i + 1))));
  y.addEventListener('change', () => fillDays(y, m, d));
  m.addEventListener('change', () => fillDays(y, m, d));
  box.append(d, m, y);
  box._y = y; box._m = m; box._d = d;
  fillDays(y, m, d);
}

function setDP(box, dt) {
  box._y.value = String(dt.jy);
  box._m.value = String(dt.jm);
  fillDays(box._y, box._m, box._d, dt.jd);
  box._d.value = String(Math.min(dt.jd, box._d.options.length));
}

function getDP(box) {
  return { jy: +box._y.value, jm: +box._m.value, jd: +box._d.value };
}

/* ---------- ۶) توست ---------- */
const toastEl = $('toast');
let toastTimer = null;
let undoFn = null;

function toast(msg, undo) {
  const host = document.getElementById('toastHost');
  if (!host) return;

  /* حداکثر ۳ پیام هم‌زمان */
  while (host.children.length >= 3) host.removeChild(host.firstChild);

  const card = document.createElement('div');
  card.className = 'toast-card';

  const top = document.createElement('div');
  top.className = 'tc-top';

  const badge = document.createElement('span');
  badge.className = 'tc-badge';
  badge.textContent = 'MyC';
  top.appendChild(badge);

  const nm = (typeof userName === 'function') ? userName() : '';
  const title = document.createElement('span');
  title.className = 'tc-title';
  title.textContent = nm ? (nm + ' جان') : 'MyC';
  top.appendChild(title);

  card.appendChild(top);

  const body = document.createElement('div');
  body.className = 'tc-msg';
  body.textContent = msg;
  card.appendChild(body);

  if (undo) {
    const b = document.createElement('button');
    b.className = 'tc-undo';
    b.textContent = 'بازگردانی';
    b.addEventListener('click', () => {
      try { undo(); } catch (e) { /* */ }
      card.classList.remove('show');
      setTimeout(() => card.remove(), 260);
    });
    card.appendChild(b);
  }

  host.appendChild(card);

  card.classList.add('show');

  const life = undo ? 6000 : 2800;

  setTimeout(() => {
    card.classList.remove('show');
    setTimeout(() => card.remove(), 300);
  }, life);
}

/* ---------- ۷) محاسبات ---------- */
function dueItems() {
  const t = effToday();
  const out = [];

  for (const loan of S.d.loans) {
    for (const inst of loan.installments) {
      if (inst.paid) continue;
      out.push({ kind: 'loan', label: 'قسط', loan: loan, inst: inst, amount: inst.amount, j: jdnOf(inst), date: inst });
    }
  }
  for (const c of S.d.cheques) {
    if (c.status !== 'open' && c.status !== 'deposited') continue;
    out.push({
      kind: 'cheque', label: c.kind === 'in' ? 'چک دریافتی' : 'چک صادره',
      cheque: c, amount: c.amount, j: jdnOf(c), date: c
    });
  }
  for (const a of S.d.accounts) {
    if (a.settled || !a.due) continue;
    out.push({
      kind: 'account', label: a.kind === 'receivable' ? 'طلب' : 'بدهی',
      account: a, amount: a.amount, j: jdnOf(a.due), date: a.due
    });
  }

  for (const x of out) x.days = x.j - t;
  out.sort((a, b) => a.days - b.days);
  return out;
}

function bucketOf(days) {
  if (days < 0) return null;
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days <= 3) return 'd23';
  if (days <= 5) return 'd45';
  return null;
}

/* ==========================================================
   پروندهٔ تفصیلی مناسبت‌ها (اشخاص، اعیاد، مناسبت‌های ملی)
   ========================================================== */
const OCC_INFO = {
  'امام محمد باقر': {
    kind: 'امام شیعه',
    born: { d: '۱ رجب ۵۷ هجری قمری', c: 'مدینه' },
    father: 'امام علی بن الحسین (سجاد)',
    mother: 'فاطمه (اُم‌فروه) دختر امام حسن مجتبی',
    life: 'لقبش «باقرالعلوم» یعنی شکافندهٔ دانش است. در دوران امامت خود مکتب علمی شیعه را بنیاد گذاشت، شاگردان بسیاری تربیت کرد و زمینه را برای نهضت علمی امام صادق (ع) فراهم ساخت.',
    death: { d: '۷ ذی‌الحجه ۱۱۴ هجری قمری', c: 'مدینه', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور هشام بن عبدالملک' },
    tomb: { c: 'مدینه', p: 'قبرستان بقیع' }
  },
  'امام جعفر صادق': {
    kind: 'امام شیعه',
    born: { d: '۱۷ ربیع‌الاول ۸۳ هجری قمری', c: 'مدینه' },
    father: 'امام محمد باقر (ع)',
    mother: 'اُم‌فروه (فاطمه) دختر قاسم بن محمد بن ابی‌بکر',
    life: 'بنیان‌گذار فقه جعفری و بزرگ‌ترین مدرسهٔ حدیثی شیعه؛ در دوران امامتش بیش از چهار هزار شاگرد از جمله جابر بن حیان و هشام بن حکم پرورش یافت.',
    death: { d: '۲۵ شوال ۱۴۸ هجری قمری', c: 'مدینه', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور منصور عباسی' },
    tomb: { c: 'مدینه', p: 'قبرستان بقیع' }
  },
  'امام علی': {
    kind: 'امام اول شیعه',
    born: { d: '۱۳ رجب، حدود ۳۰ سال پس از عام‌الفیل (۲۳ سال پیش از هجرت)', c: 'مکه، داخل کعبه' },
    father: 'ابوطالب بن عبدالمطلب',
    mother: 'فاطمه بنت اسد',
    life: 'نخستین ایمان‌آورنده به پیامبر (ص)، پسرعمو و داماد او و همسر حضرت فاطمه (س). در جنگ‌های بدر، احد و خندق پرچم‌دار اسلام بود و در سال ۳۵ هجری به خلافت رسید.',
    death: { d: '۲۱ رمضان ۴۰ هجری قمری', c: 'کوفه، محراب مسجد', why: 'با ضربت شمشیر عبدالرحمن بن ملجم مرادی (خوارج) به شهادت رسید' },
    tomb: { c: 'عراق', p: 'نجف اشرف' }
  },
  'امام حسن مجتبی': {
    kind: 'امام دوم شیعه',
    born: { d: '۱۵ رمضان ۳ هجری قمری', c: 'مدینه' },
    father: 'امام علی (ع)',
    mother: 'حضرت فاطمه (س)',
    life: 'نخستین فرزند امام علی و حضرت فاطمه؛ پس از شهادت پدر در سال ۴۰ هجری به امامت رسید و برای جلوگیری از خون‌ریزی، صلح با معاویه را پذیرفت.',
    death: { d: '۲۸ صفر ۵۰ هجری قمری', c: 'مدینه', why: 'مسموم شد؛ بنا بر منابع شیعی به تحریک معاویه و به دست همسرش جَعده' },
    tomb: { c: 'مدینه', p: 'قبرستان بقیع' }
  },
  'امام حسین': {
    kind: 'امام سوم شیعه',
    born: { d: '۳ شعبان ۴ هجری قمری', c: 'مدینه' },
    father: 'امام علی (ع)',
    mother: 'حضرت فاطمه (س)',
    life: 'سالار شهیدان؛ در سال ۶۱ هجری در برابر بیعت با یزید قیام کرد و با ۷۲ تن از یارانش در دشت کربلا ایستاد.',
    death: { d: '۱۰ محرم ۶۱ هجری قمری', c: 'کربلا', why: 'در نبرد با سپاه یزید به فرماندهی عمر بن سعد به شهادت رسید' },
    tomb: { c: 'عراق', p: 'حرم امام حسین، کربلا' }
  },
  'امام سجاد': {
    kind: 'امام چهارم شیعه',
    born: { d: '۵ شعبان ۳۸ هجری قمری', c: 'مدینه' },
    father: 'امام حسین (ع)',
    mother: 'شهربانو (بنا بر روایات مشهور)',
    life: 'در واقعهٔ کربلا حاضر بود و پس از آن امامت شیعه را بر عهده گرفت. «صحیفهٔ سجادیه» و «رسالهٔ حقوق» از آثار اوست.',
    death: { d: '۲۵ محرم ۹۵ هجری قمری', c: 'مدینه', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور ولید بن عبدالملک' },
    tomb: { c: 'مدینه', p: 'قبرستان بقیع' }
  },
  'امام رضا': {
    kind: 'امام هشتم شیعه',
    born: { d: '۱۱ ذی‌القعده ۱۴۸ هجری قمری', c: 'مدینه' },
    father: 'امام موسی کاظم (ع)',
    mother: 'نجمه (طاهره)',
    life: 'به دستور مأمون عباسی از مدینه به خراسان آورده شد و ولایتعهدی را با شروطی پذیرفت. مناظرات علمی او با دانشمندان ادیان دیگر مشهور است.',
    death: { d: '۳۰ صفر ۲۰۳ هجری قمری', c: 'سناباد (مشهد)', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور مأمون عباسی' },
    tomb: { c: 'ایران', p: 'حرم امام رضا، مشهد' }
  },
  'امام موسی کاظم': {
    kind: 'امام هفتم شیعه',
    born: { d: '۷ صفر ۱۲۸ هجری قمری', c: 'ابواء (میان مکه و مدینه)' },
    father: 'امام جعفر صادق (ع)',
    mother: 'حمیده مصفا',
    life: 'به «کاظم» یعنی فروخورندهٔ خشم مشهور است. در دوران خلافت هارون عباسی سال‌ها در زندان بصره و بغداد بود و شاگردان بسیاری تربیت کرد.',
    death: { d: '۲۵ رجب ۱۸۳ هجری قمری', c: 'بغداد، زندان', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور هارون الرشید' },
    tomb: { c: 'عراق', p: 'حرم کاظمین، بغداد' }
  },
  'امام محمد تقی': {
    kind: 'امام نهم شیعه (جوادالائمه)',
    born: { d: '۱۰ رجب ۱۹۵ هجری قمری', c: 'مدینه' },
    father: 'امام علی بن موسی الرضا (ع)',
    mother: 'سبیکه (خَیزُران)',
    life: 'در هفت سالگی به امامت رسید و به «جواد» یعنی بخشنده مشهور شد. مناظرات علمی او در کودکی با دانشمندان دربار مأمون مشهور است.',
    death: { d: '۲۹ ذی‌القعده ۲۲۰ هجری قمری', c: 'بغداد', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور معتصم عباسی' },
    tomb: { c: 'عراق', p: 'حرم کاظمین، بغداد' }
  },
  'امام علی النقی': {
    kind: 'امام دهم شیعه (هادی)',
    born: { d: '۱۵ ذی‌الحجه ۲۱۲ هجری قمری (بنا بر روایتی ۵ رجب)', c: 'صریا، نزدیک مدینه' },
    father: 'امام محمد تقی (ع)',
    mother: 'سَمَانه',
    life: 'به «هادی» و «نقی» مشهور است. در سامرا زیر نظر خلفای عباسی زندگی کرد و زیارت «جامعهٔ کبیره» از او نقل شده است.',
    death: { d: '۳ رجب ۲۵۴ هجری قمری', c: 'سامرا', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور معتز عباسی' },
    tomb: { c: 'عراق', p: 'حرم عسکریین، سامرا' }
  },
  'امام حسن عسکری': {
    kind: 'امام یازدهم شیعه',
    born: { d: '۸ ربیع‌الثانی ۲۳۲ هجری قمری', c: 'مدینه' },
    father: 'امام علی النقی (ع)',
    mother: 'حدیث (سوسن)',
    life: 'به «عسکری» مشهور است چون در سامرا (اردوگاه نظامی) زیر نظر خلفا زندگی می‌کرد. بیشتر عمرش در تقیه گذشت و پدر امام زمان (عج) است.',
    death: { d: '۸ ربیع‌الاول ۲۶۰ هجری قمری', c: 'سامرا', why: 'مسموم شد؛ بنا بر منابع شیعی به دستور معتمد عباسی' },
    tomb: { c: 'عراق', p: 'حرم عسکریین، سامرا' }
  },
  'امام مهدی': {
    kind: 'امام دوازدهم شیعه',
    born: { d: '۱۵ شعبان ۲۵۵ هجری قمری', c: 'سامرا' },
    father: 'امام حسن عسکری (ع)',
    mother: 'نرجس خاتون',
    life: 'در پنج سالگی پس از شهادت پدر به امامت رسید؛ غیبت صغری (۲۶۰ تا ۳۲۹ هجری) و سپس غیبت کبری آغاز شد.',
    death: null,
    tomb: null,
    note: 'بنا بر اعتقاد شیعه، زنده است و در غیبت به سر می‌برد.'
  },
  'حضرت فاطمه': {
    kind: 'دختر پیامبر (ص)',
    born: { d: '۲۰ جمادی‌الثانی ۵ هجری قمری (بنا بر روایت شیعه)', c: 'مکه' },
    father: 'حضرت محمد (ص)',
    mother: 'حضرت خدیجه (س)',
    life: 'همسر امام علی (ع) و مادر امام حسن و امام حسین (ع)؛ زنان مدینه را آموزش می‌داد و در دفاع از ولایت ایستاد.',
    death: { d: '۳ جمادی‌الثانی ۱۱ هجری قمری (بنا بر روایت شیعه)', c: 'مدینه', why: 'بنا بر منابع شیعی بر اثر آسیب‌های واردشده در واقعهٔ هجوم به خانه‌اش' },
    tomb: { c: 'مدینه', p: 'قبر او بنا بر روایات پنهان است؛ بقیع یا خانهٔ خودش' }
  },
  'حضرت خدیجه': {
    kind: 'همسر پیامبر (ص)',
    born: { d: 'حدود ۶۸ سال پیش از هجرت', c: 'مکه' },
    father: 'خویلد بن اسد',
    mother: 'فاطمه بنت زائده',
    life: 'نخستین همسر پیامبر (ص) و نخستین زنی که اسلام آورد؛ تمام ثروتش را در راه گسترش اسلام بخشید.',
    death: { d: '۱۰ رمضان ۳ سال پیش از هجرت (عام‌الحزن)', c: 'مکه', why: 'در محاصرهٔ شعب ابی‌طالب بیمار شد و درگذشت' },
    tomb: { c: 'مکه', p: 'قبرستان حَجون (جنت‌المعلی)' }
  },
  'حضرت محمد': {
    kind: 'پیامبر اسلام',
    born: { d: '۱۷ ربیع‌الاول عام‌الفیل (۵۳ سال پیش از هجرت)', c: 'مکه' },
    father: 'عبدالله بن عبدالمطلب (پیش از تولد درگذشت)',
    mother: 'آمنه بنت وهب',
    life: 'در چهل‌سالگی در غار حرا به پیامبری رسید؛ قرآن بر او نازل شد و در سال ۶۲۲ میلادی به مدینه هجرت کرد.',
    death: { d: '۲۸ صفر ۱۱ هجری قمری', c: 'مدینه', why: 'پس از بیماری درگذشت' },
    tomb: { c: 'مدینه', p: 'مسجدالنبی، خانهٔ خود پیامبر' }
  },
  'حضرت عباس': {
    kind: 'یار امام حسین (ع)',
    born: { d: '۴ شعبان ۲۶ هجری قمری', c: 'مدینه' },
    father: 'امام علی (ع)',
    mother: 'اُمّ‌البنین',
    life: 'پرچم‌دار سپاه امام حسین (ع) در کربلا و مسئول آوردن آب برای کودکان؛ به «ابوالفضل» و «قمر بنی‌هاشم» مشهور است.',
    death: { d: '۱۰ محرم ۶۱ هجری قمری', c: 'کربلا', why: 'در نبرد با سپاه یزید به شهادت رسید' },
    tomb: { c: 'عراق', p: 'حرم حضرت عباس، کربلا' }
  },
  'حضرت زینب': {
    kind: 'خواهر امام حسین (ع)',
    born: { d: '۵ جمادی‌الاول ۶ هجری قمری (بنا بر روایات)', c: 'مدینه' },
    father: 'امام علی (ع)',
    mother: 'حضرت فاطمه (س)',
    life: 'در واقعهٔ کربلا اسیر شد و خطبهٔ معروفش در کوفه و شام، پیام عاشورا را زنده نگه داشت.',
    death: { d: '۱۵ رجب ۶۲ هجری قمری (بنا بر روایتی)', c: 'دمشق', why: 'پس از بازگشت از اسارت درگذشت' },
    tomb: { c: 'سوریه', p: 'حرم حضرت زینب، دمشق (بنا بر روایت مشهور)' }
  },
  'مرتضی مطهری': {
    kind: 'استاد و اندیشمند',
    born: { d: '۱۳ بهمن ۱۲۹۸ هجری شمسی', c: 'فریمان، خراسان' },
    father: 'شیخ محمدحسین مطهری',
    mother: 'سکینه (از خانوادهٔ روحانی فریمان)',
    life: 'استاد فلسفه و کلام اسلامی در دانشگاه تهران و از یاران نزدیک امام خمینی. آثار او مانند «مسئلهٔ حجاب»، «عدل الهی» و «انسان و سرنوشت» از منابع مهم اندیشهٔ اسلامی معاصر است.',
    death: { d: '۱۲ اردیبهشت ۱۳۵۸ هجری شمسی', c: 'تهران', why: 'توسط گروه فرقان ترور شد' },
    note: 'مناسبت «روز معلم» به یاد او نام‌گذاری شده است.'
  },
  'محمد مفتح': {
    kind: 'روحانی و اندیشمند',
    born: { d: '۱۳۰۷ هجری شمسی', c: 'همدان' },
    life: 'از روحانیان مبارز و استاد دانشگاه تهران؛ در شکل‌گیری نهضت اسلامی و وحدت حوزه و دانشگاه نقش داشت.',
    death: { d: '۲۷ آذر ۱۳۵۸ هجری شمسی', c: 'تهران', why: 'توسط گروه فرقان ترور شد' },
    note: 'روز وحدت حوزه و دانشگاه به یاد او نام‌گذاری شده است.'
  },
  'روز صنعت مس': {
    kind: 'مناسبت ملی',
    life: 'روز صنعت مس، مناسبتی ملی برای بزرگداشت یکی از صنایع پایهٔ کشور است. مس در صنایع برق، ساختمان، خودرو و فناوری کاربرد گسترده دارد و ایران با معادن بزرگ مانند سرچشمه و مس شهید باهنر از تولیدکنندگان مهم این فلز است. این روز فرصتی برای قدردانی از کارکنان این صنعت و آشنایی با نقش آن در اقتصاد کشور است.',
    note: 'مناسبت تقویمی؛ مربوط به یک شخص نیست.'
  },
  'روز ملی شدن صنعت نفت ایران': {
    kind: 'مناسبت ملی',
    life: 'در ۲۹ اسفند ۱۳۲۹، مجلس شورای ملی قانون ملی شدن صنعت نفت ایران را تصویب کرد؛ نقطة عطفی در تاریخ ایران که با تلاش دکتر محمد مصدق و همراهی مردم به نتیجه رسید.',
    note: 'مناسبت تقویمی؛ مربوط به یک شخص نیست.'
  },
  'حضرت معصومه': {
    kind: 'دختر امام کاظم (ع)',
    born: { d: '۱ ذی‌القعده ۱۷۳ هجری قمری', c: 'مدینه' },
    father: 'امام موسی کاظم (ع)',
    mother: 'نجمه',
    life: 'برای دیدار برادرش امام رضا (ع) به ایران آمد و در قم بیمار شد و درگذشت.',
    death: { d: '۱۰ ربیع‌الثانی ۲۰۱ هجری قمری', c: 'قم', why: 'در سفر به ایران بیمار شد و درگذشت' },
    tomb: { c: 'ایران', p: 'حرم حضرت معصومه، قم' }
  }
};

/* نام شخص را از عنوان مناسبت بیرون می‌کشد */
function occPersonKey(title) {
  try {
    var t = String(title || '').trim();
    t = t.replace(/^\(?(ولادت|تولد|میلاد|شهادت|رحلت|وفات|سالروز|شب)\s*/, '');
    t = t.replace(/\s*\(ع\)/g, '').replace(/\s*\(س\)/g, '').replace(/\s*\(ص\)/g, '');
    t = t.replace(/\s*(امام|حضرت)\s*/g, '$1 ').trim();
    t = t.replace(/\s*علیه‌السلام.*$/, '').trim();
    return t;
  } catch (e) { return ''; }
}

function normOccTitle(t) {
  try {
    var x = String(t || '');
    x = x.replace(/[«»"']/g, ' ');
    x = x.replace(/\([^)]*\)/g, ' ');
    x = x.replace(/\bه‍?\.?ق\.?/g, ' ');
    x = x.replace(/\s+/g, ' ').trim();
    x = x.replace(/^حضرت\s+/, '');
    x = x.replace(/^امام\s+/, 'امام ');
    x = x.replace(/«[^»]*»/g, ' ');
    return x;
  } catch (e) { return String(t || ''); }
}

var OCC_ALIAS = {
  'محمد تقی': 'امام محمد تقی',
  'جواد': 'امام محمد تقی',
  'جوادالائمه': 'امام محمد تقی',
  'علی النقی': 'امام علی النقی',
  'هادی': 'امام علی النقی',
  'نقی': 'امام علی النقی',
  'حسن عسکری': 'امام حسن عسکری',
  'عسکری': 'امام حسن عسکری',
  'موسی کاظم': 'امام موسی کاظم',
  'کاظم': 'امام موسی کاظم',
  'محمد باقر': 'امام محمد باقر',
  'باقر': 'امام محمد باقر',
  'جعفر صادق': 'امام جعفر صادق',
  'صادق': 'امام جعفر صادق',
  'علی بن موسی الرضا': 'امام رضا',
  'رضا': 'امام رضا',
  'حسن مجتبی': 'امام حسن مجتبی',
  'حسین': 'امام حسین',
  'سجاد': 'امام سجاد',
  'زین‌العابدین': 'امام سجاد',
  'مهدی': 'امام مهدی',
  'محمدرضا': 'امام مهدی',
  'فاطمه زهرا': 'حضرت فاطمه',
  'زهرا': 'حضرت فاطمه',
  'خدیجه': 'حضرت خدیجه',
  'محمد': 'حضرت محمد',
  'رسول خدا': 'حضرت محمد',
  'عباس': 'حضرت عباس',
  'ابوالفضل': 'حضرت عباس',
  'زینب': 'حضرت زینب',
  'معصومه': 'حضرت معصومه'
};

function occInfoFor(o) {
  try {
    if (!o) return null;

    var raw = String(o.t || '');
    var cands = [];

    cands.push(normOccTitle(raw));
    cands.push(normOccTitle(occPersonKey(raw)));

    /* حذف پیشوندهای مناسبت */
    var stripped = normOccTitle(raw)
      .replace(/^(ولادت|تولد|میلاد|شهادت|رحلت|وفات|سالروز|شب|عید)\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();

    cands.push(stripped);

    /* نام‌های خاص داخل عنوان */
    var m = stripped.match(/امام\s+[^\s]+(\s+[^\s]+)?/);
    if (m) cands.push(m[0]);

    var m2 = stripped.match(/حضرت\s+[^\s]+/);
    if (m2) cands.push(m2[0]);

    var keys = Object.keys(OCC_INFO);

    for (var i = 0; i < cands.length; i++) {
      var c = (cands[i] || '').trim();
      if (!c) continue;

      if (OCC_INFO[c]) return OCC_INFO[c];

      /* مطابقت مستقیم با کلید */
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (c === k || c.indexOf(k) >= 0 || k.indexOf(c) >= 0) return OCC_INFO[k];
      }

      /* مطابقت با نام کوتاه: فقط برابری یا شروع عبارت (نه هر جای متن) */
      var ak = Object.keys(OCC_ALIAS);
      for (var n = 0; n < ak.length; n++) {
        var al = ak[n];
        var hit = (c === al) || (c.indexOf(al + ' ') === 0);
        if (hit && OCC_INFO[OCC_ALIAS[al]]) return OCC_INFO[OCC_ALIAS[al]];
      }
    }
  } catch (e) { }
  return null;
}

function isRedOcc(o) {
  return !!o.h || /شهادت|ولادت/.test(o.t);
}

/* ---------- صفحهٔ تفصیلی مناسبت ---------- */
function occDateLine(jdn) {
  try {
    var j = d2j(jdn);
    var jal = fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy);
    var hij = hLabel(jdn);
    var gre = gLabel(jdn);
    return { jal: jal, hij: hij, gre: gre };
  } catch (e) {
    return { jal: '', hij: '', gre: '' };
  }
}

function occFact(icon, label, value) {
  if (!value) return null;
  var row = document.createElement('div');
  row.className = 'occ-fact';

  var i = document.createElement('span');
  i.className = 'occ-fact-ic';
  i.textContent = icon;

  var t = document.createElement('div');
  t.className = 'occ-fact-tx';

  var l = document.createElement('b');
  l.textContent = label;

  var v = document.createElement('span');
  v.textContent = value;

  t.append(l, v);
  row.append(i, t);
  return row;
}

function showOccDetail(o, jdn) {
  try {
    var dlg = $('occDlg');
    if (!dlg) return;

    var info = occInfoFor(o);
    var day = (typeof jdn === 'number' && jdn) ? jdn : (typeof calSel === 'number' && calSel ? calSel : effToday());

    /* عنوان */
    var title = (info && info.title) || o.t || 'مناسبت';
    $('occTitle').textContent = title;

    /* آیکون سرصفحه */
    try {
      var hIco = $('occHeroIco');
      if (hIco) hIco.textContent = /امام|حضرت|پیامبر|شهادت|ولادت|رحلت|وفات|عید/.test(title) ? '🕌' : '✨';
      dlg.classList.toggle('red', isRedOcc(o));
    } catch (e) { }

    /* تاریخ‌ها */
    var dl = occDateLine(day);
    var dates = $('occDates');
    if (dates) {
      dates.textContent = '';

      if (dl.jal) {
        var c1 = document.createElement('span');
        c1.className = 'occ-chip';
        c1.textContent = '☀ ' + dl.jal;
        dates.appendChild(c1);
      }
      if (dl.hij) {
        var c2 = document.createElement('span');
        c2.className = 'occ-chip hij';
        c2.textContent = '🌙 ' + dl.hij;
        dates.appendChild(c2);
      }
      if (dl.gre) {
        var c3 = document.createElement('span');
        c3.className = 'occ-chip gre';
        c3.textContent = dl.gre;
        dates.appendChild(c3);
      }
    }

    /* متن */
    var body = $('occBody');
    body.textContent = '';

    var lead = document.createElement('p');
    lead.className = 'occ-lead';

    if (info && info.kind) {
      var tag = document.createElement('span');
      tag.className = 'occ-kind';
      tag.textContent = info.kind;
      body.appendChild(tag);
    }

    lead.textContent = (info && info.life) || o.d || 'توضیحی برای این مناسبت ثبت نشده است.';
    body.appendChild(lead);

    if (o.d && info && info.life && o.d !== info.life) {
      var note = document.createElement('p');
      note.className = 'occ-note';
      note.textContent = o.d;
      body.appendChild(note);
    }

    /* کارت اطلاعات */
    var facts = $('occFacts');
    if (facts) {
      facts.textContent = '';

      if (info) {
        if (info.born) facts.appendChild(occFact('🎂', 'تولد', info.born.d + (info.born.c ? ' — ' + info.born.c : '')));
        if (info.father) facts.appendChild(occFact('👨', 'پدر', info.father));
        if (info.mother) facts.appendChild(occFact('👩', 'مادر', info.mother));

        if (info.death) {
          var lbl = (/شهادت/.test(o.t || '') || /مسموم|شهید|به شهادت/.test(info.death.why || '')) ? 'شهادت' : 'وفات';
          var dv = info.death.d + (info.death.c ? ' — ' + info.death.c : '');
          if (info.death.why) dv += ' · ' + info.death.why;
          facts.appendChild(occFact('🕯', lbl, dv));
        } else if (info.note) {
          facts.appendChild(occFact('ℹ', 'توضیح', info.note));
        }

        if (info.tomb) facts.appendChild(occFact('🕌', 'مدفن', info.tomb.p + (info.tomb.c ? ' — ' + info.tomb.c : '')));
      }

      /* مناسبت‌های غیرشخصی: توضیح کوتاه */
      if (!info && o.d) {
        facts.appendChild(occFact('📌', 'دربارهٔ این روز', o.d));
      }

      if (!facts.children.length) facts.classList.add('hidden');
      else facts.classList.remove('hidden');
    }

    /* حدیث */
    var hs = o.hadiths || (o.hadith ? [o.hadith] : []);
    var hbox = $('occHadith');
    if (hbox) {
      if (hs.length) {
        hbox.textContent = '«' + hs[Math.floor(Math.random() * hs.length)] + '»';
        hbox.classList.remove('hidden');
      } else {
        hbox.classList.add('hidden');
      }
    }

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}

function openOcc(o) {
  showOccDetail(o, (typeof calSel === 'number' && calSel) ? calSel : effToday());
}

function openOccDay(jdn) {
  var list = allOcc(jdn);
  if (!list.length) return;

  /* یک مناسبت: مستقیم صفحهٔ توضیح */
  if (list.length === 1) {
    showOccDetail(list[0], jdn);
    return;
  }

  /* چند مناسبت: فهرست قابل انتخاب */
  var dlg = $('occDlg');
  $('occTitle').textContent = 'مناسبت‌های ' + dateLabel(d2j(jdn));

  var dl = occDateLine(jdn);
  var dates = $('occDates');
  if (dates) {
    dates.textContent = '';

    if (dl.jal) {
      var c1 = document.createElement('span');
      c1.className = 'occ-chip';
      c1.textContent = '☀ ' + dl.jal;
      dates.appendChild(c1);
    }
    if (dl.hij) {
      var c2 = document.createElement('span');
      c2.className = 'occ-chip hij';
      c2.textContent = '🌙 ' + dl.hij;
      dates.appendChild(c2);
    }
  }

  var body = $('occBody');
  body.textContent = '';

  var hint = document.createElement('p');
  hint.className = 'occ-note';
  hint.textContent = 'برای دیدن توضیح هر مناسبت، روی آن بزن:';
  body.appendChild(hint);

  var listBox = document.createElement('div');
  listBox.className = 'occ-list';

  list.forEach(function (o) {
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'occ-item' + (isRedOcc(o) ? ' red' : '');

    var ico = document.createElement('span');
    ico.className = 'occ-item-ic';
    ico.textContent = isRedOcc(o) ? '🕌' : '✨';

    var tx = document.createElement('span');
    tx.className = 'occ-item-tx';

    var b = document.createElement('b');
    b.textContent = o.t || 'مناسبت';
    tx.appendChild(b);

    if (o.d) {
      var sm = document.createElement('i');
      sm.textContent = o.d;
      tx.appendChild(sm);
    }

    var go = document.createElement('span');
    go.className = 'occ-item-go';
    go.textContent = '‹';

    row.append(ico, tx, go);
    row.onclick = function () { showOccDetail(o, jdn); };

    listBox.appendChild(row);
  });

  body.appendChild(listBox);

  var facts = $('occFacts');
  if (facts) { facts.textContent = ''; facts.classList.add('hidden'); }

  var hbox = $('occHadith');
  if (hbox) { hbox.textContent = ''; hbox.classList.add('hidden'); }

  if (!dlg.open) dlg.showModal();
}

$('occOk').addEventListener('click', () => $('occDlg').close());

/* ---------- پرسش ثبت یادآور ---------- */
let askRemJdn = 0;

function askRemind(jdn) {
  askRemJdn = jdn;
  $('askRemBody').textContent = 'برای ' + dateLabel(d2j(jdn)) + ' یک یادآور بسازم؟';
  $('askRemDlg').showModal();
}

$('askRemNo').addEventListener('click', () => $('askRemDlg').close());

$('askSetDate').addEventListener('click', () => {
  $('askRemDlg').close();
  VIEW_DATE = askRemJdn;
  calSel = askRemJdn;
  applySeason();
  renderCal();
  renderDateInfo();
  render();
  toast('تاریخ برنامه تغییر کرد');
});

function applyAppDate() {
  const dt = getDP($('dpApp'));
  VIEW_DATE = jdnOf(dt);
  calY = dt.jy;
  calM = dt.jm;
  calSel = VIEW_DATE;
  applySeason();
  renderCal();
  renderDateInfo();
  render();
  toast('تاریخ برنامه: ' + dateLabel(dt));
}

$('applyDate').addEventListener('click', applyAppDate);

$('backToday').addEventListener('click', () => {
  VIEW_DATE = null;
  const j = todayJalali();
  calY = j.jy;
  calM = j.jm;
  calSel = todayJdn();
  applySeason();
  renderCal();
  renderDateInfo();
  render();
  toast('به امروز برگشت');
});

$('askRemYes').addEventListener('click', () => {
  $('askRemDlg').close();
  calSel = askRemJdn;
  renderCal();
  renderDateInfo();
  openRem(null);
  setTimeout(() => { try { $('remTitle').focus(); } catch (e) { } }, 200);
});

/* ---------- یادآورهای تقویم ---------- */
let remEditId = null;

function remForDay(jdn) {
  return (S.d.reminders || []).filter(r => jdnOf(r) === jdn);
}



function openRem(r) {
  try { S.remOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  remEditId = r ? r.id : null;
  $('remTitleH').textContent = r ? 'ویرایش یادآور' : 'یادآور جدید';
  $('remTitle').value = r ? r.title : '';
  $('remNote').value = r ? (r.note || '') : '';
  $('remBefore').value = String(r ? (r.daysBefore || 0) : 0);
  try {
    var rp = r ? (r.repeat || 'once') : 'once';
    document.querySelectorAll('#remRepeat .ae-chip').forEach(function (c) {
      c.classList.toggle('on', c.getAttribute('data-rep') === rp);
      c.onclick = function () {
        document.querySelectorAll('#remRepeat .ae-chip').forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on');
      };
    });
  } catch (e) { }

  fillAlarmSelect($('remSoundSel'), r ? (r.soundKey || (r.sound === false ? 'none' : defaultAlarmKey())) : defaultAlarmKey());
  try { paintAlarmHint(); } catch (e) { }

  try {
    fillRemTime();
    var now = new Date();
    $('remHour').value = String(r && r.hour != null ? r.hour : 10);
    $('remMinute').value = String(r && r.minute != null ? r.minute : 10);
  } catch (e) { }
  $('remDelete').classList.toggle('hidden', !r);
  remIcon = (r && r.icon) || '🔔';
  try { if ($('remEnabled')) $('remEnabled').checked = r ? (r.enabled !== false) : true; } catch (e) { }

  try {
    var _cb = $('remIcoOn');
    if (_cb) _cb.checked = !!(r && r.tagOn === true);
  } catch (e) { }

  try { paintRemIcons(); } catch (e) { }
  try { paintRemIcoPrev(); } catch (e) { }

  $('remDlg').showModal();
  setTimeout(() => $('remTitle').focus(), 80);
}

/* ---------- تکرار یادآور ---------- */
function remNextJdn(r, anchorJdn) {
  try {
    var base = jdnOf(r);
    var rep2 = r && r.repeat;
    if (!rep2 || rep2 === 'once') return base;

    var today = anchorJdn || effToday();
    var j = base;
    var guard = 0;

    while (j < today && guard++ < 4000) {
      if (rep2 === 'daily') j += 1;
      else if (rep2 === 'weekly') j += 7;
      else if (rep2 === 'monthly') {
        var d = d2j(j);
        var nx = addMonths(d.jy, d.jm, d.jd, 1);
        j = jdnOf({ jy: nx.jy, jm: nx.jm, jd: nx.jd });
      } else break;
    }
    return j;
  } catch (e) { return 0; }
}
window.MYC_REM_NEXT = remNextJdn;

/* ---------- صداهای آلارم ---------- */
var ALARM_SOUNDS = [
  { k: 'system', t: 'صدای سیستم' },
  { k: 'a1', t: 'زنگ نرم' },
  { k: 'a2', t: 'یادآور ملایم' },
  { k: 'a3', t: 'بوق دوتایی' },
  { k: 'a4', t: 'آلارم کلاسیک' },
  { k: 'a5', t: 'آلارم تدریجی' },
  { k: 'a6', t: 'زنگ دیجیتال' },
  { k: 'a7', t: 'ملودی صبح' },
  { k: 'a8', t: 'هشدار فوری' },
  { k: 'none', t: 'بی‌صدا' }
];

function alarmTitleOf(k) {
  for (var i = 0; i < ALARM_SOUNDS.length; i++) if (ALARM_SOUNDS[i].k === k) return ALARM_SOUNDS[i].t;
  return 'صدای سیستم';
}

var __alarmAudio = null;

function playAlarmSound(k) {
  try {
    if (k === 'none') { stopAlarmSound(); return; }

    if (window.AndroidAqsat && typeof window.AndroidAqsat.playAlarm === 'function') {
      window.AndroidAqsat.playAlarm(k === 'system' ? 'system' : k);
      return;
    }

    /* در مرورگر: پخش فایل همراه */
    if (k && k.charAt(0) === 'a') {
      stopAlarmSound();
      __alarmAudio = new Audio('audio/alarm_' + k.slice(1) + '.mp3');
      __alarmAudio.play().catch(function () { });
    }
  } catch (e) { }
}

function stopAlarmSound() {
  try {
    if (window.AndroidAqsat && typeof window.AndroidAqsat.stopAlarm === 'function') window.AndroidAqsat.stopAlarm();
  } catch (e) { }
  try {
    if (__alarmAudio) { __alarmAudio.pause(); __alarmAudio = null; }
  } catch (e) { }
}

function fillAlarmSelect(sel, current) {
  try {
    if (!sel) return;
    sel.textContent = '';
    ALARM_SOUNDS.forEach(function (x) {
      var o = document.createElement('option');
      o.value = x.k;
      o.textContent = x.t;
      if (x.k === current) o.selected = true;
      sel.appendChild(o);
    });
    if (!sel.value) sel.value = 'system';
  } catch (e) { }
}

function defaultAlarmKey() {
  try {
    var k = S.d.settings && S.d.settings.alarmSound;
    if (k && alarmTitleOf(k)) return k;
  } catch (e) { }
  return 'system';
}

/* وضعیت اجازهٔ اعلان در فرم یادآور */
function paintAlarmHint() {
  try {
    var el2 = document.getElementById('remNotifHint');
    if (!el2) return;

    var granted = true;
    try {
      if (window.AndroidAqsat && typeof window.AndroidAqsat.hasNotifPermission === 'function') {
        granted = !!window.AndroidAqsat.hasNotifPermission();
      }
    } catch (e) { granted = true; }

    if (granted) {
      el2.textContent = 'برای شنیدن صدا، دکمهٔ «پخش» را بزن.';
      el2.classList.remove('warn');
    } else {
      el2.textContent = 'اجازهٔ اعلان داده نشده؛ بدون آن آلارم نمایش داده نمی‌شود. برای اجازه بزن.';
      el2.classList.add('warn');
      el2.onclick = function () {
        try {
          if (window.AndroidAqsat && window.AndroidAqsat.requestNotifPermission) {
            window.AndroidAqsat.requestNotifPermission();
          }
        } catch (e) { }
      };
    }
  } catch (e) { }
}

/* ---------- شکلک یادآور ---------- */
function paintRemIcoPrev() {
  try {
    var el = document.getElementById('remIcoPrev');
    if (el) el.textContent = remIcon || '🔔';
  } catch (e) { }
}

var remIcon = '🔔';
var REM_ICONS = ['⏰','🔔','🎂','🎉','💊','💧','📞','✈️','🛒','💰','📚','🏃','❤️','🏠','🚗','⚠️'];

function paintRemIcons() {
  var box = document.getElementById('remIconPick');
  if (!box) return;
  box.textContent = '';

  REM_ICONS.forEach(function (ic) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rem-ico-btn' + (remIcon === ic ? ' on' : '');
    b.textContent = ic;
    b.addEventListener('click', function () {
      remIcon = ic;
      paintRemIcons();
      paintRemIcoPrev();
    });
    box.appendChild(b);
  });
}

$('addRemBtn').addEventListener('click', () => openRem(null));

/* تیک «شکلک روی صفحه»: پس از ذخیره، ویرایشگر شکلک باز می‌شود */
$('remCancel').addEventListener('click', () => $('remDlg').close());

$('remFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const title = $('remTitle').value.trim();
  if (!title) { toast('عنوان یادآور را بنویس'); return; }

  const rec = {
    id: remEditId || uid(),
    title: title,
    note: $('remNote').value.trim(),
    jy: remDateVal().jy,
    jm: remDateVal().jm,
    jd: remDateVal().jd,
    daysBefore: parseInt($('remBefore').value, 10) || 0,
    hour: (function () {
      var v = parseInt($('remHour') ? $('remHour').value : '10', 10);
      return (isFinite(v) && v >= 0 && v <= 23) ? v : null;
    })(),
    minute: (function () {
      var v = parseInt($('remMinute') ? $('remMinute').value : '10', 10);
      return (isFinite(v) && v >= 0 && v <= 59) ? v : null;
    })(),
    enabled: ($('remEnabled') ? !!$('remEnabled').checked : true),
    tagOn: !!($('remIcoOn') && $('remIcoOn').checked),
    iconOn: !!($('remIcoOn') && $('remIcoOn').checked),
    icon: (remIcon || '🔔'),
    repeat: (function () {
      try {
        var on = document.querySelector('#remRepeat .ae-chip.on');
        return on ? on.getAttribute('data-rep') : 'once';
      } catch (e) { return 'once'; }
    })(),
    sound: ($('remSoundSel') ? $('remSoundSel').value : 'system') !== 'none',
    soundKey: ($('remSoundSel') ? $('remSoundSel').value : 'system')
  };

  if (remEditId) {
    const i = S.d.reminders.findIndex(x => x.id === remEditId);
    if (i >= 0) S.d.reminders[i] = rec;
  } else {
    S.d.reminders.push(rec);
  }

  save();
  $('remDlg').close();

  /* ویرایشگر شکلک روی صفحه */
  try {
    if (rec.tagOn) {
      var _tid = rec.id;
      setTimeout(function () {
        try { if (window.MYC_TAGS && MYC_TAGS.editor) MYC_TAGS.editor(_tid); } catch (e) { }
      }, 320);
    } else {
      var _tg = (S.d.settings && S.d.settings.tags) || {};
      _tg.hidden = _tg.hidden || {};
      _tg.hidden[rec.id] = true;
      save();
    }
  } catch (e) { }

  scheduleNotifications();

  /* بازگشت دقیق به نقطهٔ مبدأ (صفحه، فیلتر، تقویم و اسکرول) */
  try { MYC_ORIGIN.restore(S.remOrigin); } catch (e2) { }
  try { renderCal(); } catch (e2) { }
  try { renderDayRem(); } catch (e2) { }

  try {
    licDialog('یادآوری ثبت شد ✅',
      '<div class="bk-file">' +
      '<div class="bk-row"><span>عنوان</span><b>' + (rec.title || '—') + '</b></div>' +
      '<div class="bk-row"><span>تاریخ</span><b>' + dateLabel(rec) + '</b></div>' +
      '<div class="bk-row"><span>ساعت</span><b>' + (rec.hour == null || rec.minute == null ? '—' :
        (fa(String(rec.hour).padStart(2, '0')) + ':' + fa(String(rec.minute).padStart(2, '0')))) + '</b></div>' +
      '<div class="bk-row"><span>پیش‌اعلان</span><b>' + (rec.daysBefore ? fa(rec.daysBefore) + ' روز قبل' : 'همان روز') + '</b></div>' +
      '</div>', [{ t: 'باشه', primary: true }]);
  } catch (e) { toast('یادآور ذخیره شد'); }
});

if ($('remSoundPrev')) $('remSoundPrev').addEventListener('click', function () {
  try {
    var sel = $('remSoundSel');
    var k = sel ? sel.value : 'system';
    if (k === 'none') { toast('این یادآور بی‌صدا است'); return; }
    playAlarmSound(k);
    toast('در حال پخش: ' + alarmTitleOf(k));
  } catch (e) { }
});

$('remDelete').addEventListener('click', () => {
  const i = S.d.reminders.findIndex(x => x.id === remEditId);
  if (i < 0) return;

  mycConfirm('این یادآور حذف شود؟', function () {
    S.d.reminders.splice(i, 1);

    /* پاک‌سازی تنظیمات شکلک همین یادآور */
    try {
      var tg = (S.d.settings && S.d.settings.tags) || null;
      if (tg) {
        ['positions', 'hidden', 'colors', 'shapes', 'textModes', 'customTexts', 'sizes', 'icons'].forEach(function (k) {
          try { if (tg[k]) delete tg[k][remEditId]; } catch (e) { }
        });
      }
    } catch (e) { }

    save();
    $('remDlg').close();

    scheduleNotifications();

    try { MYC_ORIGIN.restore(S.remOrigin); } catch (e2) { }
    try { renderCal(); } catch (e2) { }
    try { renderDayRem(); } catch (e2) { }

    toast('حذف شد');
  }, null, { danger: true, title: 'حذف یادآور', icon: '🗑', yes: 'حذف کن', no: 'انصراف' });
});

function markSeen(x) {
  if (!x) return;
  const base = baseIdOf(x);
  S.d.settings.notifSeen = S.d.settings.notifSeen || {};
  for (const s of NOTIF_SLOTS) {
    S.d.settings.notifSeen[base + '-d' + s.d + '-h' + s.h] = 1;
    S.d.settings.notifSeen[base + '-day'] = 1;
    S.d.settings.notifSeen[base + '-lead'] = 1;
  }
  save();
  scheduleNotifications();
}

/* کد بانک از روی شبا (IR + ۲ رقم کنترلی + ۳ رقم کد بانک) */
const IBAN_BANKS = {
  '010': 'بانک مرکزی', '011': 'بانک صنعت و معدن', '012': 'بانک ملت',
  '013': 'بانک رفاه کارگران', '014': 'بانک مسکن', '015': 'بانک سپه',
  '016': 'بانک کشاورزی', '017': 'بانک ملی', '018': 'بانک تجارت',
  '019': 'بانک صادرات', '020': 'بانک توسعه صادرات', '021': 'پست بانک',
  '022': 'بانک توسعه تعاون', '054': 'بانک پارسیان', '055': 'بانک پاسارگاد',
  '056': 'بانک سامان', '057': 'بانک پاسارگاد', '058': 'بانک سرمایه',
  '059': 'بانک سینا', '061': 'بانک شهر', '062': 'بانک آینده',
  '063': 'بانک انصار', '069': 'بانک ایران زمین', '070': 'بانک رسالت',
  '078': 'بانک دی', '079': 'بانک مهر ایران'
};

function bankFromIban(iban) {
  if (!iban || iban.length < 7) return '';
  return IBAN_BANKS[iban.slice(4, 7)] || '';
}

/* ---------- تصویر چک ---------- */
let chqPhotoData = '';

/* ---------- تاریخچهٔ ویرایش تصویر چک ---------- */
let photoHist = [];
let photoPos = -1;

function photoSyncHist() {
  const row = $('photoHistRow');
  const u = $('photoUndo');
  const r = $('photoRedo');

  if (!row) return;

  const has = photoHist.length > 1;
  row.classList.toggle('hidden', !has);

  if (u) u.classList.toggle('hidden', !(has && photoPos > 0));
  if (r) r.classList.toggle('hidden', !(has && photoPos < photoHist.length - 1));
}

function photoRecord(prev) {
  if (prev === undefined) prev = chqPhotoData;
  if (!prev) return;

  photoHist = photoHist.slice(0, photoPos + 1);

  if (photoHist[photoHist.length - 1] !== prev) {
    photoHist.push(prev);
  }

  if (photoHist.length > 15) photoHist.shift();

  photoPos = photoHist.length - 1;
  setTimeout(photoSyncHist, 30);
}

function photoReset(data) {
  photoHist = [];
  photoPos = -1;
  setChqPhoto(data || '', false);
  photoSyncHist();
}

$('photoUndo').addEventListener('click', () => {
  if (!photoHist.length || photoPos <= 0) return;
  photoPos -= 1;
  setChqPhoto(photoHist[photoPos], false);
  photoSyncHist();
  toast('به حالت قبل برگشت');
});

$('photoRedo').addEventListener('click', () => {
  if (photoPos >= photoHist.length - 1) return;
  photoPos += 1;
  setChqPhoto(photoHist[photoPos], false);
  photoSyncHist();
  toast('به حالت بعد رفت');
});

function setChqPhoto(data, record) {
  if (record !== false && chqPhotoData) photoRecord(chqPhotoData);

  chqPhotoData = data || '';

  if (data && record !== false) {
    if (photoHist[photoHist.length - 1] !== data) {
      photoHist = photoHist.slice(0, photoPos + 1);
      photoHist.push(data);
      if (photoHist.length > 15) photoHist.shift();
      photoPos = photoHist.length - 1;
    }
  }

  if (data) setTimeout(photoSyncHist, 30);
  const wrap = $('chqPhotoPrev');
  if (!wrap) return;
  if (chqPhotoData) {
    $('chqPhotoImg').src = chqPhotoData;
    wrap.classList.remove('hidden');
  } else {
    $('chqPhotoImg').removeAttribute('src');
    wrap.classList.add('hidden');
  }
}

$('chqPhotoBtn').addEventListener('click', () => {
  try {
    if (window.AndroidAqsat && AndroidAqsat.capturePhoto) { AndroidAqsat.capturePhoto(); return; }
  } catch (e) { /* */ }
  $('chqPhotoFile').click();
});

function compressPhoto(src, maxW, quality, cb) {
  const img = new Image();
  img.onload = () => {
    let w = img.width, h = img.height;
    if (Math.max(w, h) > maxW) {
      const k = maxW / Math.max(w, h);
      w = Math.round(w * k);
      h = Math.round(h * k);
    }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    cb(c.toDataURL('image/jpeg', quality));
  };
  img.onerror = () => cb(src);
  img.src = src;
}

window.onPhotoResult = function (b64) {
  if (!b64) { toast('عکسی گرفته نشد'); return; }
  compressPhoto('data:image/jpeg;base64,' + b64, 820, 0.55, out => {
    setChqPhoto(out);
    toast('تصویر چک اضافه شد');
  });
};
$('chqPhotoDel').addEventListener('click', () => setChqPhoto(''));

$('chqPhotoImg').addEventListener('click', () => {
  if (chqPhotoData) openImage(chqPhotoData);
});

let photoRot = 0;
let photoBusy = false;

function photoTransform(opts) {
  if (!chqPhotoData || photoBusy) return;
  photoBusy = true;

  const img = new Image();

  img.onload = () => {
    try {
      const out = redrawPhoto(
        img, img.width, img.height,
        opts.filter || '',
        opts.rot || 0,
        opts.cropPct || 0,
        opts.rect || null
      );
      setChqPhoto(out);
    } catch (e) {
      toast('ویرایش تصویر ممکن نشد');
    }
    photoBusy = false;
  };

  img.onerror = () => { photoBusy = false; };
  img.src = chqPhotoData;
}

function redrawPhoto(img, w, h, filter, rot, cropPct, rect) {
  let sw = w, sh = h, sx = 0, sy = 0;

  if (rect && rect.w > 8 && rect.h > 8) {
    sx = Math.max(0, Math.round(rect.x));
    sy = Math.max(0, Math.round(rect.y));
    sw = Math.min(w - sx, Math.round(rect.w));
    sh = Math.min(h - sy, Math.round(rect.h));
  } else if (cropPct > 0) {
    sw = Math.round(w * (1 - cropPct * 2));
    sh = Math.round(h * (1 - cropPct * 2));
    sx = Math.round(w * cropPct);
    sy = Math.round(h * cropPct);
  }

  const rot90 = (rot % 180) !== 0;
  const c = document.createElement('canvas');
  c.width = rot90 ? sh : sw;
  c.height = rot90 ? sw : sh;

  const g = c.getContext('2d');
  if (filter) { try { g.filter = filter; } catch (e) { /* */ } }
  g.translate(c.width / 2, c.height / 2);
  g.rotate(rot * Math.PI / 180);
  g.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  return c.toDataURL('image/jpeg', 0.55);
}

function editPhoto(filter, cropPct) {
  photoTransform({ filter: filter, rot: 0, cropPct: cropPct || 0 });
}

$('photoBright').addEventListener('click', () => editPhoto('brightness(1.18)', 0));
$('photoDark').addEventListener('click', () => editPhoto('brightness(0.85)', 0));
$('photoRot').addEventListener('click', () => photoTransform({ rot: 90 }));
$('photoCrop').addEventListener('click', () => editPhoto('', 0.06));

$('chqPhotoFile').addEventListener('change', ev => {
  const f = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!f) return;

  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 700;
      let w = img.width, h = img.height;
      if (Math.max(w, h) > max) {
        const k = max / Math.max(w, h);
        w = Math.round(w * k); h = Math.round(h * k);
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      setChqPhoto(c.toDataURL('image/jpeg', 0.5));
      toast('تصویر چک اضافه شد');
    };
    img.src = String(fr.result);
  };
  fr.readAsDataURL(f);
});

function openImage(data) {
  if (!data) { toast('تصویری برای این چک ثبت نشده'); return; }
  $('imgDlgPic').src = data;
  imgHist = [data];
  imgHistPos = 0;
  paintHist();
  resetZoom();
  $('imgDlg').showModal();
}

var __imgCloseBtn = $('imgDlgClose'); if (__imgCloseBtn) __imgCloseBtn.addEventListener('click', () => $('imgDlg').close());
/* ---------- تاریخچهٔ ویرایش تصویر (Undo / Redo) ---------- */
let imgHist = [];
let imgHistPos = -1;

function imgPush(src) {
  if (!src) return;
  imgHist = imgHist.slice(0, imgHistPos + 1);
  imgHist.push(src);
  imgHistPos = imgHist.length - 1;
  paintHist();
}

function paintHist() {
  const u = $('imgUndo');
  const r = $('imgRedo');
  if (u) u.disabled = imgHistPos <= 0;
  if (r) r.disabled = imgHistPos >= imgHist.length - 1;
}

function imgGo(delta) {
  const p = imgHistPos + delta;
  if (p < 0 || p >= imgHist.length) return;
  imgHistPos = p;
  $('imgDlgPic').src = imgHist[p];
  paintHist();
}




var __ic2 = $('imgDlgClose'); if (__ic2) __ic2.addEventListener('click', () => { imgHist = []; imgHistPos = -1; });

$('imgFull').addEventListener('click', () => {
  $('imgDlg').classList.toggle('full');
  $('imgFull').textContent = $('imgDlg').classList.contains('full') ? '⛶' : '⛶';
});

function rotateDataUrl(data, deg, cb) {
  const img = new Image();
  img.onload = () => {
    const rad = deg * Math.PI / 180;
    const cos = Math.abs(Math.cos(rad)), sin = Math.abs(Math.sin(rad));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * cos + img.height * sin);
    c.height = Math.round(img.width * sin + img.height * cos);
    const g = c.getContext('2d');
    g.translate(c.width / 2, c.height / 2);
    g.rotate(rad);
    g.drawImage(img, -img.width / 2, -img.height / 2);
    cb(c.toDataURL('image/jpeg', 0.85));
  };
  img.src = data;
}

$('imgRotR').addEventListener('click', () => {
  rotateDataUrl($('imgDlgPic').src, 90, out => { $('imgDlgPic').src = out; imgPush(out); resetZoom(); });
});
$('imgRotL').addEventListener('click', () => {
  rotateDataUrl($('imgDlgPic').src, -90, out => { $('imgDlgPic').src = out; imgPush(out); resetZoom(); });
});

/* ---------- زوم دو انگشتی و جابه‌جایی ---------- */
let zoomScale = 1, panX = 0, panY = 0, startDist = 0, startScale = 1;
let startPan = null;

function applyZoom() {
  const img = $('imgDlgPic');
  if (!img) return;
  img.style.transform = 'scale(' + zoomScale + ') translate(' + panX + 'px,' + panY + 'px)';
  img.style.transformOrigin = 'center center';
}

function resetZoom() {
  zoomScale = 1; panX = 0; panY = 0;
  applyZoom();
}

(function bindZoom() {
  const stage = $('imgStage');
  if (!stage) return;

  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  stage.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse' && ev.buttons !== 1) return;
    stage._pts = stage._pts || [];
    stage._pts.push(ev);

    if (stage._pts.length === 2) {
      startDist = dist(stage._pts);
      startScale = zoomScale;
    } else if (zoomScale > 1) {
      startPan = { x: ev.clientX - panX, y: ev.clientY - panY };
    }
  }, { passive: true });

  stage.addEventListener('pointermove', ev => {
    const pts = stage._pts || [];
    if (pts.length === 2) {
      const i = pts.findIndex(p => p.pointerId === ev.pointerId);
      if (i >= 0) pts[i] = ev;
      if (startDist > 0) {
        zoomScale = Math.min(5, Math.max(1, startScale * dist(pts) / startDist));
        applyZoom();
      }
    } else if (pts.length === 1 && startPan && zoomScale > 1) {
      panX = ev.clientX - startPan.x;
      panY = ev.clientY - startPan.y;
      applyZoom();
    }
  }, { passive: true });

  const clear = ev => {
    const pts = stage._pts || [];
    stage._pts = pts.filter(p => p.pointerId !== ev.pointerId);
    if (stage._pts.length < 2) startDist = 0;
    if (!stage._pts.length) startPan = null;
  };

  stage.addEventListener('pointerup', clear);
  stage.addEventListener('pointercancel', clear);

  stage.addEventListener('dblclick', () => {
    zoomScale = zoomScale > 1 ? 1 : 2.2;
    if (zoomScale === 1) { panX = 0; panY = 0; }
    applyZoom();
  });
})();

$('imgDlgSave').addEventListener('click', () => {
  const src = $('imgDlgPic').src || '';
  if (!src) { toast('تصویری نیست'); return; }

  const name = 'MyC-cheque-' + Date.now() + '.jpg';
  const b64 = src.split(',')[1] || '';

  const bridge = !!(window.AndroidAqsat && window.AndroidAqsat.saveImage);
  if (!bridge && !/^https?:/.test(location.protocol)) {
    // داخل اپ هستیم ولی پل بومی نیست → نسخهٔ قدیمی
    try {
      showHelp('ذخیرهٔ تصویر ممکن نشد',
        'نسخهٔ نصب‌شدهٔ اپ قدیمی است و قابلیت ذخیرهٔ تصویر را ندارد.\n\n' +
        'آخرین نسخه را نصب کن؛ بعد از آن دکمهٔ «ذخیرهٔ تصویر» کار می‌کند.');
    } catch (e) { toast('نسخهٔ اپ قدیمی است'); }
    return;
  }

  // ۱) اپ اندروید
  try {
    if (window.AndroidAqsat && AndroidAqsat.saveImage && b64) {
      const where = AndroidAqsat.saveImage(b64, name);

      if (where && String(where).length) {
        toast('تصویر ذخیره شد: ' + where);
        return;
      }
    }
  } catch (e) { /* */ }

  // ۲) دانلود مرورگر
  try {
    const a = document.createElement('a');
    a.href = src;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('دانلود شروع شد');
    return;
  } catch (e) { /* */ }

  // ۳) اشتراک‌گذاری
  try {
    if (window.AndroidAqsat && AndroidAqsat.shareImage && b64) {
      if (AndroidAqsat.shareImage(b64, name)) { toast('پنجرهٔ ذخیره/ارسال باز شد'); return; }
    }
  } catch (e) { /* */ }

  try {
    showHelp('ذخیرهٔ تصویر ممکن نشد',
      'هیچ‌کدام از مسیرهای ذخیره باز نشد.\n\n' +
      '۱) دکمهٔ «اشتراک/ذخیره در گالری» را بزن و از پنجرهٔ سیستم ذخیره کن.\n' +
      '۲) یا از تصویر اسکرین‌شات بگیر.');
  } catch (e) {
    toast('ذخیره نشد؛ از دکمهٔ «اشتراک» استفاده کن');
  }
});

$('imgShare').addEventListener('click', () => {
  const src = $('imgDlgPic').src || '';
  const b64 = src.split(',')[1] || '';
  if (!b64) { toast('تصویری نیست'); return; }

  const name = 'MyC-cheque-' + Date.now() + '.jpg';

  try {
    if (window.AndroidAqsat && AndroidAqsat.shareImage) {
      if (AndroidAqsat.shareImage(b64, name)) return;
    }
  } catch (e) { /* */ }

  // مرورگر
  try {
    const a = document.createElement('a');
    a.href = src;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) {
    toast('اشتراک‌گذاری ممکن نشد');
  }
});

/* ---------- خواندن اطلاعات چک از QR ---------- */
function applyQrText(txt) {
  const t = (txt || '').trim();

  if (t.startsWith('ERR:')) {
    const code = t.slice(4);
    const map = {
      CANCELLED: 'اسکن لغو شد',
      NOIMAGE: 'عکسی گرفته نشد',
      NOCAMERA: 'دوربین در دسترس نیست',
      TIMEOUT: 'چیزی خوانده نشد — دوربین را نزدیک‌تر بگیر یا از دکمهٔ «عکس بگیر» استفاده کن'
    };
    if (code.startsWith('NOTFOUND')) {
      toast('در تصویر QR پیدا نشد — نزدیکتر و واضحتر عکس بگیر');
    } else {
      toast(map[code] || ('خطای اسکن: ' + code));
    }
    return;
  }

  if (!t) { toast('QR خوانده نشد؛ عکس واضحتری بگیر'); return; }

  let obj = null;
  try { obj = JSON.parse(t); } catch (e) { obj = null; }

  const set = (id, v) => { if (v !== undefined && v !== null && String(v) !== '') $(id).value = String(v); };

  if (obj && typeof obj === 'object') {
    set('cParty', obj.party || obj.name || obj.owner || obj.در_وجه || obj.طرف_حساب);
    set('cNumber', obj.number || obj.no || obj.serial || obj.شماره);
    set('cBank', obj.bank || obj.بانک);
    set('cNid', obj.nid || obj.nationalId || obj.کد_ملی);
    set('cReason', obj.reason || obj.بابت);
    const amt = obj.amount || obj.value || obj.مبلغ;
    if (amt) {
      const n = Number(String(amt).replace(/[^\d]/g, ''));
      if (n > 0) { try { window.mycMoneySet('cAmount', n); } catch (e) { $('cAmount').value = String(n); } }
    }
    toast('اطلاعات چک از QR خوانده شد');
    return;
  }

  /* --- QR استاندارد چک صیادی (چند خط یا با فاصله) ---
     نمونهٔ واقعی:
     01
     1
     2093406950
     IR300190000000102092051006
     19_1900128
     801394
     3734010204848394
  */
  const tokens = t.split(/\s+/).map(x => x.trim()).filter(x => x.length);

  if (tokens.length >= 5) {
    let nid = '';
    let iban = '';
    let sayad = '';
    let chq = '';
    const extras = [];

    for (const tk of tokens) {
      if (/^IR[0-9]{24}$/i.test(tk)) { iban = tk.toUpperCase(); continue; }
      if (/^[0-9]{16}$/.test(tk)) { sayad = tk; continue; }
      if (/^[0-9]{10}$/.test(tk)) { nid = tk; continue; }
      if (/^[0-9]{5,9}$/.test(tk)) { if (!chq) chq = tk; continue; }
      if (/^[0-9]{1,2}$/.test(tk)) continue;
      if (tk.length >= 3) extras.push(tk);
    }

    let filled = 0;

    if (nid) { $('cNid').value = nid; filled++; }
    if (chq) { $('cNumber').value = chq; filled++; }

    if (iban) {
      $('cIban').value = iban;
      const bankName = bankFromIban(iban);
      if (bankName) $('cBank').value = bankName;

      const acc = iban.slice(7);
      if (acc && $('cAccount')) $('cAccount').value = acc;

      filled++;
    }

    const reasonParts = [];
    if (sayad) reasonParts.push('شناسه صیاد: ' + sayad);
    for (const ex of extras) reasonParts.push(ex);
    if (reasonParts.length) {
      $('cReason').value = reasonParts.join(' · ').slice(0, 80);
      filled++;
    }

    $('cParty').value = '';

    if ($('cRaw')) $('cRaw').value = tokens.join(' ').slice(0, 160);

    if (filled) return;
  }

  /* حالت نامشخص: هیچ‌چیز در «نام طرف حساب» نوشته نمی‌شود */
  const ibanOnly = (t.match(/IR[0-9]{24}/i) || [])[0] || '';
  $('cParty').value = '';

  if (ibanOnly) {
    const ib = ibanOnly.toUpperCase();
    $('cIban').value = ib;
    const bn2 = bankFromIban(ib);
    if (bn2) $('cBank').value = bn2;

    // شمارهٔ چک: عدد ۶ رقمی کنار شبا
    const num6 = (t.replace(ib, ' ').match(/[0-9]{6}/g) || [])[0];
    if (num6) $('cNumber').value = num6;

    $('cRaw').value = t.replace(/\s+/g, ' ').slice(0, 160);
    toast('شبا و اطلاعات چک از QR خوانده شد');
    return;
  }

  openOcc({ t: 'متن خوانده‌شده از QR', d: t });
}

function onQrFile(ev) {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const b64 = String(fr.result).split(',')[1] || '';
      if (!window.AndroidAqsat || !AndroidAqsat.decodeQrBase64) {
        toast('اسکن QR در این دستگاه ممکن نیست؛ می‌توانی اطلاعات را دستی وارد کنی. ثبت چک به QR نیاز ندارد.');
        return;
      }
      const txt = AndroidAqsat.decodeQrBase64(b64);
      applyQrText(txt);
    } catch (e) {
      toast('خطا در خواندن تصویر');
    }
  };
  fr.readAsDataURL(f);
  ev.target.value = '';
}

$('qrLive').addEventListener('click', () => {
  try {
    if (window.AndroidAqsat && AndroidAqsat.scanQr) { AndroidAqsat.scanQr(); return; }
  } catch (e) { /* */ }
  $('qrFile').click();
});

$('qrGal').addEventListener('click', () => $('qrFile').click());

window.onQrResult = function (text) {
  applyQrText(text || '');
};

$('qrFile').addEventListener('change', onQrFile);

/* ---------- بررسی نسخه و تصمیم دربارهٔ دادهٔ قبلی ---------- */
const APP_VER = 9;
const BUILD_TAG = '58';
let pendingResetAsk = false;
let bioTries = 0;
let bioAutoDone = false;

function backupToDocs() {
  const stamp = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify({ v: 3, app: 'MyC', savedAt: new Date().toISOString(), data: S.d }, null, 1);
  try {
    if (window.AndroidAqsat && AndroidAqsat.saveDocs) {
      return AndroidAqsat.saveDocs('Back_Miaad.json', json);
    }
    if (window.AndroidAqsat && AndroidAqsat.saveFile) {
      return AndroidAqsat.saveFile('Back_Miaad.json', json);
    }
  } catch (e) { /* */ }
  return false;
}

function wipeAllData() {
  const st = S.d.settings;
  st.seenVersion = APP_VER;
  S.d = {
    v: 3, settings: st,
    loans: [], cheques: [], accounts: [], tx: [], notes: [], reminders: []
  };
  S.tab = 'home';
  save();
  render();
}

let rstStep = 0, rstTimer = null;

if (document.getElementById('demoSeedBtn')) document.getElementById('demoSeedBtn').addEventListener('click', () => {
  askPinGate('بارگذاری دادهٔ نمونه', () => {
    mycConfirm('دادهٔ نمونه برای تست اضافه شود؟', function () {
      if ((S.d.loans || []).some(l => l.id === 'demo-l1')) {
        toast('دادهٔ نمونه قبلاً اضافه شده است');
        return;
      }
      seedDemo(S.d);
      save();
      $('settingsDlg').close();
      render();
      toast('دادهٔ نمونه اضافه شد');
    }, null, { title: 'دادهٔ نمونه', icon: '✨', yes: 'اضافه کن', no: 'انصراف' });
  });
});

$('resetDataBtn').addEventListener('click', () => {
  askPinGate('پاک کردن داده‌های قبلی', () => {
    $('settingsDlg').close();
    askResetData();
  });
});

function askResetData() {
  rstStep = 1;
  $('rstTitle').textContent = 'داده‌های نسخهٔ قبل';
  $('rstBody').textContent = 'داده‌های قبلی روی این گوشی وجود دارد. می‌خواهی بمانند یا پاک شوند؟';
  $('rstYes').textContent = 'پاک شود';
  $('rstNo').textContent = 'بماند';
  $('rstNo').classList.remove('hidden');
  $('resetDlg').showModal();
}

$('rstNo').addEventListener('click', () => {
  if (rstStep === 3) {
    clearTimeout(rstTimer);
    S.d.settings.seenVersion = APP_VER;
    save();
    $('resetDlg').close();
    toast('داده‌های قبلی حفظ شد');
    return;
  }
  S.d.settings.seenVersion = APP_VER;
  save();
  $('resetDlg').close();
  toast('داده‌ها حفظ شدند');
});

$('rstYes').addEventListener('click', () => {
  if (rstStep === 0) return;
  if (rstStep === 1) {
    rstStep = 2;
    $('rstTitle').textContent = 'تأیید پاک‌کردن';
    $('rstBody').textContent = 'همهٔ اطلاعات قبلی (وام، چک، حساب، تراکنش، یادداشت و یادآورها) پاک می‌شود. مطمئنی؟';
    $('rstYes').textContent = 'بله، پاک کن';
    $('rstNo').textContent = 'خیر';
    return;
  }

  if (rstStep === 2) {
    rstStep = 3;
    $('rstTitle').textContent = 'در حال پاک‌کردن…';
    $('rstBody').textContent = 'داده‌های قبلی پاک می‌شوند.';
    $('rstYes').textContent = 'واگرد داده‌های قبلی';
    $('rstNo').classList.add('hidden');

    clearTimeout(rstTimer);
    rstTimer = setTimeout(() => {
      const ok = backupToDocs();
      wipeAllData();
      $('resetDlg').close();
      toast(ok ? 'پشتیبان‌گیری انجام شد' : 'داده‌ها پاک شدند ولی پشتیبان ساخته نشد');
    }, 5000);
    return;
  }

  // واگرد
  clearTimeout(rstTimer);
  S.d.settings.seenVersion = APP_VER;
  save();
  $('resetDlg').close();
  toast('پاک‌کردن لغو شد — داده‌ها سر جایشان هستند');
});

function arrowSvg(incoming) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '3.4');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');

  s.innerHTML = incoming
    // سبز: از بالا-راست به پایین-چپ
    ? '<line x1="17" y1="7" x2="9.5" y2="14.5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<polygon points="6,18 6,9.6 14.4,18" fill="currentColor"/>'
    // قرمز: از پایین-چپ به بالا-راست
    : '<line x1="7" y1="17" x2="14.5" y2="9.5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<polygon points="18,6 18,14.4 9.6,6" fill="currentColor"/>';
  return s;
}



/* ---------- دروازهٔ رمز برای عملیات حساس ---------- */
let pinGateCb = null;

function askPinGate(title, cb) {
  pinGateCb = cb;
  $('pinGateTitle').textContent = title;
  $('pinGateInput').value = '';
  $('pinGateDlg').showModal();
  setTimeout(() => { try { $('pinGateInput').focus(); } catch (e) { } }, 150);
}

$('pinGateCancel').addEventListener('click', () => { pinGateCb = null; $('pinGateDlg').close(); });

$('pinGateFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const code = $('pinGateInput').value.trim();

  if (!/^\d{6}$/.test(code)) { toast('رمز باید ۶ رقم باشد'); return; }
  if (hash(code) !== S.d.settings.pinHash) {
    $('pinGateInput').value = '';
    toast('رمز درست نیست');
    return;
  }

  const cb = pinGateCb;
  pinGateCb = null;
  $('pinGateDlg').close();
  if (cb) cb();
});

/* ---------- راهنمای فیلدهای لازم (بعد از دو تلاش) ---------- */
const formFails = {};

function showHelp(title, lines) {
  try {
    var dlg = $('helpDlg');
    if (!dlg) return;

    $('helpTitle').textContent = title;
    $('helpBody').textContent = lines;

    /* اگر از قبل باز است، همان را به‌روز کن (پیام تکراری ساخته نشود) */
    if (dlg.open) return;

    dlg.showModal();
  } catch (e) { }
}

$('helpOk').addEventListener('click', () => $('helpDlg').close());

function formError(key, title, lines, short, opts) {
  try {
    formFails[key] = (formFails[key] || 0) + 1;

    var n = formFails[key];
    var repeat = n >= 2;
    var o = opts || {};
    var items = (o.items && o.items.length) ? o.items : [];
    var steps = String(lines || "").split(/\n+/).map(function (x) {
      return x.trim().replace(/^[\u06F0-\u06F9\d]+\s*[\)\.\-–]\s*/, '');
    }).filter(Boolean);

    var body = "";

    if (repeat) {
      body += '<p class="lic-hint">باز هم چیزی جا مانده؛ این‌ها را یک‌بار چک کن:</p>';
      body += '<div class="fx-list">';
      steps.forEach(function (t, k) {
        body += '<div class="fx-step"><span class="fx-n">' + fa(k + 1) + '</span><span class="fx-t">' + t + '</span></div>';
      });
      body += '</div>';
      body += '<p class="lic-hint">اگر باز هم ذخیره نشد، مقدار فیلد را پاک کن و دوباره بنویس.</p>';
    } else {
      if (items.length) {
        body += '<div class="fx-list">';
        items.forEach(function (t) {
          body += '<div class="fx-item bad"><span class="fx-ico">!</span><span class="fx-t">' + t + '</span></div>';
        });
        body += '</div>';
      }
      body += '<p class="lic-hint">' + (short || "اطلاعات ناقص است") + '</p>';
    }

    var focusId = o.focus || null;

    licDialog(
      repeat ? "راهنمای سریع" : (title || "چیزی جا افتاده"),
      body,
      [{
        t: repeat ? "متوجه شدم" : "باشه، پر می‌کنم",
        primary: true,
        fn: function () {
          try {
            if (focusId) {
              var el2 = document.getElementById(focusId);
              if (el2) {
                el2.classList.add("field-error");
                setTimeout(function () { el2.classList.remove("field-error"); }, 2200);
                try { el2.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { }
                setTimeout(function () { try { el2.focus(); } catch (e) { } }, 260);
              }
            }
          } catch (e) { }
        }
      }],
      { icon: repeat ? "💡" : "⚠", tone: repeat ? "info" : "warn", force: true }
    );
  } catch (e) {
    try { toast(short || "اطلاعات ناقص است"); } catch (e2) { }
  }
}

function formOk(key) { formFails[key] = 0; }


/* ---------- گرافیک فصلی دائمی روی کارت تاریخ ---------- */
function addSeasonFx(card, season) {
  try {
    if (!S.d || !S.d.settings) return;
    if (S.d.settings.seasonal === false || S.d.settings.fx === false) return;

    /* افکت canvas تنها منبع است: لایهٔ ایموجی ساخته نشود */
    try {
      var w = S.d.settings.weather || { enabled: true };
      if (w.enabled !== false) return;
    } catch (e) { return; }

    const fx = document.createElement('div');
    fx.className = 'season-fx ' + season;

    const icons = {
      spring: ['🌸', '🌷', '❀'],
      summer: ['☀', '✷', '✦'],
      autumn: ['🍂', '🍁', '🍃'],
      winter: ['❄', '❅', '✻']
    }[season] || [];

    const n = season === 'summer' ? 8 : 12;

    for (let i = 0; i < n; i++) {
      const it = document.createElement('i');
      it.textContent = icons[i % icons.length];
      it.style.left = (Math.random() * 96).toFixed(1) + '%';
      it.style.fontSize = (10 + Math.random() * 10).toFixed(0) + 'px';
      it.style.animationDuration = (7 + Math.random() * 8).toFixed(1) + 's';
      it.style.animationDelay = (-Math.random() * 10).toFixed(1) + 's';
      it.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
      fx.appendChild(it);
    }

    card.appendChild(fx);
  } catch (e) { /* */ }
}



/* ---------- لیست درآمد/هزینه با مرتب‌سازی و جستجو ---------- */
const LIST = { kind: 'income', sort: 'date', dir: -1, query: '', y: 0, m: 0, period: 'month' };

function openTxList(kind, y, m, period) {
  LIST.kind = kind;
  LIST.y = y; LIST.m = m; LIST.period = period;
  LIST.sort = 'date';
  LIST.dir = -1;
  LIST.query = '';

  $('listTitle').textContent = kind === 'income' ? 'لیست درآمدها' : 'لیست هزینه‌ها';
  $('listSearch').value = '';
  renderTxList();
  $('listDlg').showModal();
}

function renderTxList() {
  const kind = LIST.kind;

  let items = S.d.tx.filter(x => x.type === kind);
  if (LIST.period === 'month') {
    items = items.filter(x => x.jy === LIST.y && x.jm === LIST.m);
  } else {
    items = items.filter(x => x.jy === LIST.y);
  }

  if (LIST.query.trim()) {
    const q = LIST.query.trim();
    items = items.filter(x => (x.cat || '').includes(q) || (x.note || '').includes(q));
  }

  if (LIST.sort === 'amount') items.sort(sortBy(LIST.dir, x => x.amount));
  else items.sort(sortBy(LIST.dir, x => jdnOf(x)));

  const bar = $('listSort');
  bar.textContent = '';
  [['date', 'تاریخ'], ['amount', 'مبلغ']].forEach(([k, lbl]) => {
    const b = el('button', 'sortbtn' + (LIST.sort === k ? ' on' : ''), lbl);
    b.type = 'button';
    b.addEventListener('click', () => { LIST.sort = k; renderTxList(); });
    bar.appendChild(b);
  });

  const dir = el('button', 'sortbtn dir ' + (LIST.dir > 0 ? 'asc' : 'desc'),
    LIST.dir > 0 ? '↑ نمایش صعودی' : '↓ نمایش نزولی');
  dir.type = 'button';
  dir.addEventListener('click', () => {
    LIST.dir = -LIST.dir;
    renderTxList();
  });
  bar.appendChild(dir);

  const body = $('listBody');
  body.textContent = '';

  if (!items.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>موردی نیست</b>فیلتر یا جستجو را عوض کن.';
    body.appendChild(e);
    return;
  }

  const total = items.reduce((s2, x) => s2 + x.amount, 0);
  const sum = el('div', 'hint');
  sum.style.margin = '0 0 8px';
  sum.textContent = fa(items.length) + ' مورد · جمع: ' + money(total);
  body.appendChild(sum);

  for (const x of items) {
    const row = el('div', 'item');
    const ico = el('div', 'ico arrow ' + (kind === 'income' ? 'green' : 'red'));
    ico.appendChild(arrowSvg(kind === 'income'));

    const main = el('div', 'main');
    main.appendChild(el('div', 't', (x.cat || 'بدون دسته') + (x.note ? ' — ' + x.note : '')));
    const m2 = el('div', 'm');
    m2.appendChild(el('span', null, dateLabel(x)));
    main.appendChild(m2);

    const amt = el('div', 'amt ' + (kind === 'income' ? 'green' : 'red'), NUM.format(x.amount));
    row.append(ico, main, amt);
    row.addEventListener('click', () => { $('listDlg').close(); openTx(x); });

    body.appendChild(row);
  }
}

$('listSearch').addEventListener('input', () => { LIST.query = $('listSearch').value; renderTxList(); });
$('listClose').addEventListener('click', () => $('listDlg').close());


/* ---------- جستجوی هوشمند ---------- */
function normDigits(v) {
  return String(v == null ? '' : v)
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660));
}

/* آیا متن، الگوی تاریخ است؟ ستاره یعنی هر مقدار */
function isDatePattern(q) {
  const t = normDigits(String(q || '')).trim();
  if (t.indexOf('/') < 0) return false;
  return /^[0-9*]+\/[0-9*]+\/[0-9*]+$/.test(t);
}

/* تطبیق تاریخ با الگوی جزئی (ستاره = هر مقدار) */
function datePatternMatch(pat, value) {
  const pp = normDigits(String(pat || '')).split('/');
  if (pp.length !== 3) return false;

  const m = normDigits(String(value || '')).match(/([0-9]{2,4})\/([0-9]{1,2})\/([0-9]{1,2})/);
  if (!m) return false;

  const vy = Number(m[1]), vm = Number(m[2]), vd = Number(m[3]);
  const ok = (x, v) => (x === '*' || x === '' || Number(x) === v);

  return ok(pp[0], vy) && ok(pp[1], vm) && ok(pp[2], vd);
}

function normText(v) {
  return normDigits(String(v == null ? '' : v))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[\u200c\u200d]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

function qMatch(q, values) {
  const nq = normText(q).replace(/\s+/g, ' ').trim();
  if (!nq) return true;

  if (isDatePattern(nq)) return values.some(v => datePatternMatch(nq, v));

  const parts = nq.split(' ');
  return values.some(v => {
    const nv = normText(v);
    return parts.every(pp => nv.includes(pp));
  });
}

function jDateStr(x) {
  return x ? (x.jy + '/' + x.jm + '/' + x.jd) : '';
}

/* کش ورودی جستجو (برای حفظ فوکوس و کیبورد) */
const SEARCH_CACHE = {};
const SEARCH_CFG = {};
const SEARCH_POS = {};
/* ردیف تعداد فقره‌ها */
function listSum(n, suffix) {
  const d = el('div', 'listsum');
  d.appendChild(el('b', null, fa(n)));
  d.appendChild(document.createTextNode(' ' + (suffix || 'فقره')));
  return d;
}

/* حفظ فوکوس جستجو بعد از رندر */
var searchFocus = null;

function rememberSearch(inp) {
  searchFocus = { key: inp.dataset.key || '', pos: inp.selectionStart || 0 };
}

function restoreSearchFocus() {
  if (!searchFocus) return;

  const inp = document.querySelector('#view .listtools input[type="search"]');
  if (!inp) { searchFocus = null; return; }

  try {
    inp.focus({ preventScroll: true });
    const pos = Math.min(searchFocus.pos, inp.value.length);
    inp.setSelectionRange(pos, pos);
  } catch (e) { /* */ }

  searchFocus = null;
}



/* ================= گزارش‌ساز (کومبو) ================= */
function reportTypeList() {
  return [
    ['expense', 'هزینه‌ها'],
    ['income', 'درآمدها'],
    ['cheques', 'چک‌ها'],
    ['loans', 'اقساط'],
    ['accounts', 'تعهدات']
  ];
}

function reportSubList(type) {
  if (type === 'expense' || type === 'income') {
    return [['month', 'ماهانه'], ['year', 'سالیانه']];
  }
  if (type === 'cheques') {
    return [['in', 'چک‌های دریافتی'], ['out', 'چک‌های صادره'], ['past', 'چک‌های تاریخ‌گذشته'], ['all', 'همهٔ چک‌ها']];
  }
  if (type === 'loans') {
    return [['all', 'همهٔ قسط/وام‌ها'], ['open', 'قسط/وام‌های جاری'], ['settled', 'قسط/وام‌های تسویه‌شده']];
  }
  if (type === 'accounts') {
    return [['all', 'همه'], ['receivable', 'طلب‌ها'], ['payable', 'بدهی‌ها']];
  }
  return [['all', 'همه']];
}

function reportItems(type, sub) {
  const now = todayJalali();
  const ym = S.reportYm || monthKey(now);
  const y = Math.floor(ym / 100);
  const m = ym % 100;

  const rows = [];
  let title = '';

  if (type === 'expense' || type === 'income') {
    const isYear = sub === 'year';
    title = (type === 'expense' ? 'گزارش هزینه' : 'گزارش درآمد') + ' — ' + (isYear ? ('سال ' + fa(y)) : (MONTHS[m - 1] + ' ' + fa(y)));

    for (const x of S.d.tx) {
      if (x.type !== type) continue;
      if (isYear ? x.jy !== y : !(x.jy === y && x.jm === m)) continue;
      rows.push({ t: (x.cat || 'بدون دسته'), s: (x.note || ''), a: x.amount, d: x });
    }
  }

  if (type === 'cheques') {
    const t = todayJdn();
    title = 'گزارش چک‌ها';

    for (const c of S.d.cheques) {
      if (sub === 'in' && c.kind !== 'in') continue;
      if (sub === 'out' && c.kind !== 'out') continue;
      if (sub === 'past' && !(jdnOf(c) < t)) continue;

      rows.push({
        t: (c.party || 'بدون نام') + ' — ' + (c.kind === 'in' ? 'دریافتی' : 'صادره'),
        s: (CHQ_STATUS[c.status] || '') + (c.bank ? (' • ' + c.bank) : ''),
        a: c.amount,
        d: c
      });
    }
  }

  if (type === 'loans') {
    title = 'گزارش اقساط';

    for (const l of S.d.loans) {
      const inst = l.installments || [];
      const settled = inst.length > 0 && inst.every(i => i.paid);
      if (sub === 'settled' && !settled) continue;
      if (sub === 'open' && settled) continue;

      const remain = inst.filter(i => !i.paid).reduce((s2, i) => s2 + i.amount, 0);
      rows.push({
        t: l.title,
        s: (l.note || '') + ' • ' + fa(inst.filter(i => i.paid).length) + '/' + fa(inst.length) + ' پرداخت‌شده',
        a: remain,
        d: l
      });
    }
  }

  if (type === 'accounts') {
    title = 'گزارش تعهدات';

    for (const a of S.d.accounts) {
      if (sub === 'receivable' && a.kind !== 'receivable') continue;
      if (sub === 'payable' && a.kind !== 'payable') continue;

      rows.push({
        t: a.name,
        s: (a.kind === 'receivable' ? 'طلب' : 'بدهی') + (a.settled ? ' • تسویه‌شده' : ''),
        a: a.amount,
        d: a
      });
    }
  }

  rows.sort((a, b) => b.a - a.a);
  const total = rows.reduce((s2, r) => s2 + r.a, 0);

  return { title, rows, total };
}

function reportComboBar() {
  const wrap = el('div', 'rep-combo');

  const typeSel = document.createElement('select');
  reportTypeList().forEach(([v, t]) => typeSel.add(new Option(t, v)));
  typeSel.value = S.repType || 'expense';

  const subSel = document.createElement('select');

  const fillSub = () => {
    subSel.textContent = '';
    reportSubList(typeSel.value).forEach(([v, t]) => subSel.add(new Option(t, v)));
    subSel.value = (S.repSub && reportSubList(typeSel.value).some(x => x[0] === S.repSub)) ? S.repSub : reportSubList(typeSel.value)[0][0];
  };

  fillSub();

  typeSel.addEventListener('change', () => {
    S.repType = typeSel.value;
    S.repSub = null;
    fillSub();
    render();
  });

  subSel.addEventListener('change', () => {
    S.repSub = subSel.value;
    render();
  });

  wrap.append(typeSel, subSel);
  return wrap;
}

function reportSummaryCard() {
  const type = S.repType || 'expense';
  const sub = S.repSub || reportSubList(type)[0][0];
  const data = reportItems(type, sub);

  const card = el('div', 'card pad rep-sum');

  const h = el('div', 'rep-sum-title', data.title);
  card.appendChild(h);

  const cnt = el('div', 'rep-sum-count');
  cnt.appendChild(el('b', null, fa(data.rows.length)));
  cnt.appendChild(document.createTextNode(' مورد وجود دارد'));
  card.appendChild(cnt);

  if (data.rows.length) {
    const tot = el('div', 'rep-sum-total', 'جمع: ' + money(data.total));
    card.appendChild(tot);
  }

  const btns = el('div', 'row-btns');
  btns.style.marginTop = '8px';

  const bDet = el('button', 'btn', 'مشاهدهٔ جزئیات');
  bDet.type = 'button';
  bDet.addEventListener('click', () => openReportDetails(type, sub));

  const bWord = el('button', 'btn primary', 'خروجی ورد');
  bWord.type = 'button';
  bWord.addEventListener('click', () => exportReportWord3(type, sub));

  btns.append(bDet, bWord);
  card.appendChild(btns);

  return card;
}

function openReportDetails(type, sub) {
  const data = reportItems(type, sub);

  let dlg = document.getElementById('repDetDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'repDetDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 style="text-align:center" id="repDetTitle"></h2>' +
      '<div id="repDetList" class="ev-list"></div>' +
      '<div class="dact"><button type="button" class="primary" id="repDetClose">بستن</button></div>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#repDetClose').addEventListener('click', () => dlg.close());
  }

  dlg.querySelector('#repDetTitle').textContent = data.title + ' — ' + fa(data.rows.length) + ' مورد';

  const list = dlg.querySelector('#repDetList');
  list.textContent = '';

  if (!data.rows.length) {
    list.appendChild(el('div', 'empty', 'موردی ثبت نشده است'));
  }

  data.rows.forEach((r, idx) => {
    const row = el('div', 'ev-item');
    const t = el('div', 'ev-t');
    t.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + r.t));
    if (r.s) t.appendChild(el('div', 'ev-meta', r.s));
    row.append(t, el('div', 'ev-amt', NUM.format(r.a)));
    list.appendChild(row);
  });

  dlg.showModal();
}

function exportReportWord3(type, sub) {
  const data = reportItems(type, sub);

  const rowsHtml = data.rows.map((r, i) =>
    '<tr><td align="center">' + (i + 1) + '</td><td>' + r.t + '</td><td>' + (r.s || '') + '</td>' +
    '<td align="center">' + r.a.toLocaleString('fa-IR') + '</td></tr>'
  ).join('');

  const html =
    '<html dir="rtl"><head><meta charset="utf-8"><title>' + data.title + '</title></head>' +
    '<body style="font-family:Tahoma;direction:rtl;padding:24px">' +
    '<div style="text-align:center">' +
    '<img src="' + (window.__LOGO__ || '') + '" width="72" height="72" style="border-radius:16px">' +
    '<h1 style="margin:6px 0 0;color:#4f46e5">MyC</h1>' +
    '<div style="font-size:10pt;color:#666">دفتر مالی شخصی</div></div>' +
    '<h2 style="text-align:center;margin:16px 0 4px">' + data.title + '</h2>' +
    '<div style="text-align:center;color:#555;font-size:10pt">' + fa(data.rows.length) + ' مورد — جمع: ' +
    data.total.toLocaleString('fa-IR') + ' تومان</div>' +
    '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-family:Tahoma;font-size:11pt;margin-top:12px">' +
    '<tr style="background:#334155;color:#fff"><th>#</th><th>عنوان</th><th>توضیح</th><th>مبلغ (تومان)</th></tr>' +
    rowsHtml +
    '<tr style="font-weight:bold;background:#f3f4f6"><td colspan="3">جمع</td>' +
    '<td align="center">' + data.total.toLocaleString('fa-IR') + '</td></tr>' +
    '</table>' +
    '<p style="margin-top:18px;font-size:9pt;color:#888;text-align:center">MyC — KARANEH SEC TECH — گروه فناوری و امنیت کرانه</p>' +
    '</body></html>';

  const name = 'MyC-report-' + type + '-' + Date.now() + '.doc';
  saveWordFile(name, html);
}


/* ---------- ذخیرهٔ فایل ورد ---------- */
function wordPath() {
  const p = (S.d && S.d.settings && S.d.settings.wordPath) || '';
  return (p && p.trim()) || 'Download/MyC';
}

function showWordSaved(path, userName2) {
  let dlg = document.getElementById('wordSavedDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'wordSavedDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="wel-head"><div class="wel-title" id="wsTitle">فایل وورد ذخیره شد ✅</div></div>' +
      '<div class="ws-body" id="wsBody"></div>' +
      '<div class="dact"><button type="button" class="primary block" id="wsClose">بستن</button></div>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#wsClose').addEventListener('click', () => dlg.close());
  }

  const nm = userName2 || userName();
  dlg.querySelector('#wsTitle').textContent = nm ? (nm + ' جان، فایل وورد ذخیره شد ✅') : 'فایل وورد ذخیره شد ✅';
  dlg.querySelector('#wsBody').textContent = 'محل ذخیره: ' + path + ' — می‌توانی مسیر را در تنظیمات تغییر دهی.';

  dlg.showModal();
  clearTimeout(dlg._t);
  dlg._t = setTimeout(() => { try { dlg.close(); } catch (e) { } }, 3000);
}

function saveWordFile(name, html) {
  const path = wordPath();

  // ۱) اپ اندروید
  try {
    if (window.AndroidAqsat && AndroidAqsat.saveDocs) {
      const ok = AndroidAqsat.saveDocs(name, html);
      if (ok) { showWordSaved('Documents/MyC/' + name); return true; }
    }
  } catch (e) { /* */ }

  // ۲) مرورگر
  try {
    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();

    showWordSaved(path);
    return true;
  } catch (e) {
    toast('ذخیرهٔ فایل ممکن نشد');
    return false;
  }
}

/* ================= گزارش متنی و خروجی ورد ================= */
function reportCollect(kind, y, m, isYear) {
  const map = new Map();
  let total = 0;

  for (const x of S.d.tx) {
    if (x.type !== kind) continue;
    if (isYear ? x.jy !== y : !(x.jy === y && x.jm === m)) continue;
    const k = x.cat || 'سایر';
    map.set(k, (map.get(k) || 0) + x.amount);
    total += x.amount;
  }

  const rows = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  return { rows, total };
}

function reportRangeTitle(y, m, period) {
  return period === 'year' ? ('سال ' + fa(y)) : (MONTHS[m - 1] + ' ' + fa(y));
}

function reportCmpPeriod(y, m, period) {
  const mode = S.repCmp || 'prevMonth';

  if (period === 'year') {
    return mode === 'prevYear' ? { y: y - 1, m: m, title: 'سال ' + fa(y - 1) } : { y: y - 1, m: m, title: 'سال ' + fa(y - 1) };
  }

  if (mode === 'prevYear') return { y: y - 1, m: m, title: MONTHS[m - 1] + ' ' + fa(y - 1) };

  const pm = m === 1 ? 12 : m - 1;
  const py = m === 1 ? y - 1 : y;
  return { y: py, m: pm, title: MONTHS[pm - 1] + ' ' + fa(py) };
}

function buildReportText(which) {
  const now = todayJalali();
  const ym = S.reportYm || monthKey(now);
  const y = Math.floor(ym / 100);
  const m = ym % 100;
  const period = S.repPeriod || 'month';
  const isYear = period === 'year';

  const inc = reportCollect('income', y, m, isYear);
  const exp = reportCollect('expense', y, m, isYear);
  const cmp = reportCmpPeriod(y, m, period);
  const incP = reportCollect('income', cmp.y, cmp.m, isYear);
  const expP = reportCollect('expense', cmp.y, cmp.m, isYear);

  const lines = [];
  const title = which === 'income' ? 'گزارش درآمد' : (which === 'expense' ? 'گزارش هزینه' : 'گزارش کلی');

  lines.push(title + ' — ' + reportRangeTitle(y, m, period));
  lines.push('تاریخ تهیه: ' + WEEK_NAMES[weekIndex(todayJdn())] + ' ' + fa(now.jd) + ' ' + MONTHS[now.jm - 1] + ' ' + fa(now.jy));
  lines.push('');

  const add = (label, data, sign) => {
    lines.push(label + ' — جمع: ' + data.total.toLocaleString('fa-IR') + ' تومان');
    if (!data.rows.length) lines.push('  (موردی ثبت نشده)');
    data.rows.forEach(([k, v], i) => {
      const pct = data.total ? Math.round(v / data.total * 100) : 0;
      lines.push('  ' + (i + 1) + ') ' + k + ' — ' + v.toLocaleString('fa-IR') + ' تومان (' + pct + '٪)');
    });
    lines.push('');
  };

  if (which === 'expense' || which === 'all') add('هزینه‌ها', exp);
  if (which === 'income' || which === 'all') add('درآمدها', inc);

  if (which === 'all') {
    const net = inc.total - exp.total;
    lines.push('ماندهٔ دوره: ' + net.toLocaleString('fa-IR') + ' تومان');
    lines.push('');
  }

  lines.push('مقایسه با ' + cmp.title + ':');
  const dInc = inc.total - incP.total;
  const dExp = exp.total - expP.total;
  lines.push('  درآمد: ' + incP.total.toLocaleString('fa-IR') + ' → ' + inc.total.toLocaleString('fa-IR') +
    ' (' + (dInc >= 0 ? '+' : '') + dInc.toLocaleString('fa-IR') + ')');
  lines.push('  هزینه: ' + expP.total.toLocaleString('fa-IR') + ' → ' + exp.total.toLocaleString('fa-IR') +
    ' (' + (dExp >= 0 ? '+' : '') + dExp.toLocaleString('fa-IR') + ')');

  return { text: lines.join('\n'), title, y, m, period, inc, exp, cmp, incP, expP, isYear };
}

function openReportText(which) {
  const data = buildReportText(which);

  let dlg = document.getElementById('repTextDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'repTextDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 style="text-align:center" id="repTextTitle">گزارش</h2>' +
      '<pre id="repTextBody" class="rep-pre"></pre>' +
      '<div class="dact" style="flex-direction:column;gap:8px">' +
      '<button type="button" class="primary block" id="repTextWord">📄 خروجی ورد</button>' +
      '<button type="button" class="block" id="repTextCopy">کپی متن</button>' +
      '<button type="button" class="block" id="repTextClose">بستن</button>' +
      '</div></form>';
    document.body.appendChild(dlg);
  }

  dlg.querySelector('#repTextTitle').textContent = data.title;
  dlg.querySelector('#repTextBody').textContent = data.text;

  dlg.querySelector('#repTextClose').onclick = () => dlg.close();

  dlg.querySelector('#repTextCopy').onclick = () => {
    navigator.clipboard && navigator.clipboard.writeText(data.text);
    toast('متن گزارش کپی شد');
  };

  dlg.querySelector('#repTextWord').onclick = () => exportReportWord(which);

  dlg.showModal();
}

function reportWordHtml(data) {
  const rows = [];

  const table = (title, d, color) => {
    if (!d.rows.length) return '';
    return (
      '<h3 style="color:' + color + ';margin:14px 0 6px">' + title + '</h3>' +
      '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-family:Tahoma;font-size:11pt">' +
      '<tr style="background:' + color + ';color:#fff">' +
      '<th>#</th><th>دسته</th><th>مبلغ (تومان)</th><th>سهم</th></tr>' +
      d.rows.map(([k, v], i) =>
        '<tr><td align="center">' + (i + 1) + '</td><td>' + k + '</td>' +
        '<td align="center">' + v.toLocaleString('fa-IR') + '</td>' +
        '<td align="center">' + Math.round(v / (d.total || 1) * 100) + '٪</td></tr>'
      ).join('') +
      '<tr style="font-weight:bold;background:#f3f4f6"><td colspan="2">جمع</td>' +
      '<td align="center">' + d.total.toLocaleString('fa-IR') + '</td><td></td></tr>' +
      '</table>'
    );
  };

  const dInc = data.inc.total - data.incP.total;
  const dExp = data.exp.total - data.expP.total;

  return '<html dir="rtl"><head><meta charset="utf-8"><title>' + data.title + '</title></head>' +
    '<body style="font-family:Tahoma;direction:rtl;padding:24px;color:#111">' +
    '<div style="text-align:center;margin-bottom:10px">' +
    '<img src="' + (window.__LOGO__ || '') + '" width="72" height="72" alt="MyC" style="border-radius:16px">' +
    '<h1 style="margin:6px 0 0;color:#4f46e5">MyC</h1>' +
    '<div style="font-size:10pt;color:#666">دفتر مالی شخصی</div></div>' +
    '<h2 style="text-align:center;margin:16px 0 4px">' + data.title + '</h2>' +
    '<div style="text-align:center;color:#555;font-size:10pt">' + reportRangeTitle(data.y, data.m, data.period) + '</div>' +
    table('درآمدها', data.inc, '#0e7490') +
    table('هزینه‌ها', data.exp, '#b91c1c') +
    '<h3 style="margin:16px 0 6px">مقایسه با ' + data.cmp.title + '</h3>' +
    '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-family:Tahoma;font-size:11pt">' +
    '<tr style="background:#334155;color:#fff"><th>عنوان</th><th>' + data.cmp.title + '</th><th>دورهٔ جاری</th><th>اختلاف</th></tr>' +
    '<tr><td>درآمد</td><td align="center">' + data.incP.total.toLocaleString('fa-IR') + '</td>' +
    '<td align="center">' + data.inc.total.toLocaleString('fa-IR') + '</td>' +
    '<td align="center">' + (dInc >= 0 ? '+' : '') + dInc.toLocaleString('fa-IR') + '</td></tr>' +
    '<tr><td>هزینه</td><td align="center">' + data.expP.total.toLocaleString('fa-IR') + '</td>' +
    '<td align="center">' + data.exp.total.toLocaleString('fa-IR') + '</td>' +
    '<td align="center">' + (dExp >= 0 ? '+' : '') + dExp.toLocaleString('fa-IR') + '</td></tr>' +
    '</table>' +
    '<p style="margin-top:18px;font-size:9pt;color:#888;text-align:center">' +
    'ساخته‌شده با MyC — گروه فناوری و امنیت کرانه</p>' +
    '</body></html>';
}

function exportReportWord(which) {
  const data = buildReportText(which);
  const html = reportWordHtml(data);

  const name = 'MyC-report-' + data.y + '-' + data.m + '.doc';

  try {
    if (window.AndroidAqsat && AndroidAqsat.saveDocs) {
      if (AndroidAqsat.saveDocs(name, html)) {
        toast('گزارش ورد ذخیره شد');
        return;
      }
    }
  } catch (e) { /* */ }

  try {
    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('فایل گزارش دانلود شد');
  } catch (e) {
    toast('ساخت فایل ممکن نشد');
  }
}

/* ---------- نوار ابزار لیست‌ها (فیلتر، مرتب‌سازی، جستجو) ---------- */


/* ---------- بازهٔ تاریخ مشترک ---------- */
function rangeOf(mode, custom) {
  const t = todayJalali();
  const tJ = todayJdn();

  if (mode === 'custom' && custom && custom.from && custom.to) {
    return { from: jdnOf(custom.from), to: jdnOf(custom.to), mode: mode };
  }
  if (mode === 'month') {
    return { from: j2d(t.jy, t.jm, 1), to: j2d(t.jy, t.jm, monthLen(t.jy, t.jm)), mode: mode };
  }
  if (mode === 'prevMonth') {
    const p = addMonths(t.jy, t.jm, 1, -1);
    return { from: j2d(p.jy, p.jm, 1), to: j2d(p.jy, p.jm, monthLen(p.jy, p.jm)), mode: mode };
  }
  if (mode === 'year') {
    return { from: j2d(t.jy, 1, 1), to: j2d(t.jy, 12, monthLen(t.jy, 12)), mode: mode };
  }
  if (mode === 'prevYear') {
    return { from: j2d(t.jy - 1, 1, 1), to: j2d(t.jy - 1, 12, monthLen(t.jy - 1, 12)), mode: mode };
  }
  return { from: -9999999, to: 9999999, mode: 'all' };
}

function inRangeJ(jdn, r) {
  if (!r || r.mode === 'all') return true;
  return jdn >= r.from && jdn <= r.to;
}

/* پنجرهٔ بازهٔ دلخواه */
let rangeTarget = 'tx';

function openRangeDlg(target) {
  rangeTarget = target;
  mountDP($('dpFrom'), 110, 5);
  mountDP($('dpTo'), 110, 5);

  const t = todayJalali();
  setDP($('dpFrom'), addMonths(t.jy, t.jm, 1, -1));
  setDP($('dpTo'), t);
  $('rangeDlg').showModal();
}

$('rangeCancel').addEventListener('click', () => $('rangeDlg').close());

$('rangeApply').addEventListener('click', () => {
  const from = getDP($('dpFrom'));
  const to = getDP($('dpTo'));

  /* بازهٔ نامعتبر پذیرفته نمی‌شود و فیلتر قبلی دست‌نخورده می‌ماند */
  try {
    if (jdnOf(from) > jdnOf(to)) {
      toast('بازهٔ نامعتبر است: تاریخ شروع بعد از تاریخ پایان است');
      return;
    }
  } catch (e) { }

  const custom = { from: from, to: to };

  if (rangeTarget === 'tx') { S.txRange = 'custom'; S.txCustom = custom; }
  if (rangeTarget === 'chq') { S.chqRange = 'custom'; S.chqCustom = custom; }
  if (rangeTarget === 'loan') { S.loanRange = 'custom'; S.loanCustom = custom; }
  if (rangeTarget === 'acc') { S.accRange = 'custom'; S.accCustom = custom; }

  $('rangeDlg').close();
  render();
  toast('بازه اعمال شد');
});

const RANGE_CHIPS = [
  ['all', 'همه'],
  ['month', 'این ماه'],
  ['prevMonth', 'ماه قبل'],
  ['year', 'این سال'],
  ['prevYear', 'سال قبل']
];

function rangeChips(target, current) {
  const row = el('div', 'rangerow');

  for (const [key, label] of RANGE_CHIPS) {
    const b = el('button', 'chip' + (current === key ? ' on' : ''), label);
    b.type = 'button';
    onTap(b, () => {
      if (target === 'tx') S.txRange = key;
      if (target === 'chq') S.chqRange = key;
      if (target === 'loan') S.loanRange = key;
      if (target === 'acc') S.accRange = key;
      render();
    });
    row.appendChild(b);
  }

  const cb = el('button', 'chip wide' + (current === 'custom' ? ' on' : ''), 'بازهٔ دلخواه (از تاریخ تا تاریخ)');
  cb.type = 'button';
  cb.addEventListener('click', () => openRangeDlg(target));
  row.appendChild(cb);

  return row;
}

/* ---------- نمایش لحظه‌ای «صعودی/نزولی» ---------- */
function flashDirText(row, text) {
  try {
    const sp = document.createElement('span');
    sp.className = 'dirflash ' + (text === 'صعودی' ? 'asc' : 'desc');
    sp.textContent = text;
    row.appendChild(sp);
    setTimeout(() => sp.remove(), 950);
  } catch (e) { /* */ }
}

function listTools(cfg) {
  const box = el('div', 'listtools');

  if (cfg.segs) {
    const seg = el('div', 'seg');

    for (const [val, label] of cfg.segs) {
      const b = el('button', cfg.value === val ? 'on' : '', label);
      b.type = 'button';
      b.dataset.seg = val;

      b.addEventListener('click', () => {
        for (const x of seg.children) x.classList.toggle('on', x.dataset.seg === val);
        cfg.onSeg(val);
      });

      seg.appendChild(b);
    }

    box.appendChild(seg);
  }

  if (cfg.sorts) {
    const row = el('div', 'sortrow');
    let curSort = cfg.sort;

    const paintSorts = () => {
      for (const b of row.querySelectorAll('button[data-sort]')) {
        b.classList.toggle('on', b.dataset.sort === curSort);
      }
    };

    for (const [val, label] of cfg.sorts) {
      const b = el('button', 'sortbtn' + (cfg.sort === val ? ' on' : ''), label);
      b.type = 'button';
      b.dataset.sort = val;

      b.addEventListener('click', () => {
        curSort = val;
        paintSorts();
        cfg.onSort(val);
      });

      row.appendChild(b);
    }

    let curDir = cfg.dir;

    const paintDir = () => {
      dir.className = 'sortbtn dir ' + (curDir > 0 ? 'asc' : 'desc');
      dir.textContent = '';
      const ar = el('span', 'ar', curDir > 0 ? '↑' : '↓');
      const lb = el('span', 'lbl', curDir > 0 ? 'نمایش صعودی' : 'نمایش نزولی');
      dir.append(ar, lb);
    };

    const dir = el('button', 'sortbtn dir ' + (cfg.dir > 0 ? 'asc' : 'desc'), '');
    dir.type = 'button';
    paintDir();

    dir.addEventListener('click', () => {
      curDir = -curDir;
      paintDir();
      cfg.onDir();
    });
    row.appendChild(dir);

    box.appendChild(row);
  }

  if (cfg.range) box.appendChild(cfg.range);

  if (cfg.search) {
    const key = cfg.searchKey || 'q';
    const wasFocused = SEARCH_CACHE[key] && document.activeElement === SEARCH_CACHE[key];

    let inp = SEARCH_CACHE[key];

    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'search';
      inp.dataset.key = key;

      inp.addEventListener('input', () => {
        const cfgNow = SEARCH_CFG[key];
        SEARCH_POS[key] = inp.selectionStart || 0;
        if (cfgNow) cfgNow.onSearch(inp.value);
      });

      inp.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
          inp.value = '';
          const cfgNow = SEARCH_CFG[key];
          if (cfgNow) cfgNow.onSearch('');
        }
      });

      SEARCH_CACHE[key] = inp;
    }

    SEARCH_CFG[key] = cfg;
    inp.placeholder = cfg.placeholder || 'جستجو…';

    const q = cfg.query || '';
    if (inp.value !== q) inp.value = q;

    box.appendChild(inp);

    if (wasFocused) {
      setTimeout(() => {
        try {
          inp.focus({ preventScroll: true });
          const pos = Math.min(SEARCH_POS[key] || inp.value.length, inp.value.length);
          inp.setSelectionRange(pos, pos);
        } catch (e) { /* */ }
      }, 0);
    }
  }

  if (cfg.toggle) {
    const l = el('label', 'chk');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!cfg.toggleValue;
    cb.addEventListener('change', () => cfg.onToggle(cb.checked));
    l.appendChild(cb);
    l.appendChild(document.createTextNode(' ' + cfg.toggleLabel));
    box.appendChild(l);
  }

  return box;
}

function sortBy(dir, fn) { return (a, b) => dir * (fn(a) - fn(b)); }

/* ---------- گزارش طلب / بدهی ---------- */
let sideExpanded = false, sideKind = 'r';

function sideItems(kind) {
  const items = [];
  const t = effToday();

  for (const a of S.d.accounts) {
    if (a.settled) continue;
    if (kind === 'r' && a.kind !== 'receivable') continue;
    if (kind === 'p' && a.kind !== 'payable') continue;
    const date = a.due || { jy: a.jy, jm: a.jm, jd: a.jd };
    items.push({
      kind: 'account', account: a, amount: a.amount, date: date,
      days: a.due ? jdnOf(a.due) - t : 0,
      label: a.kind === 'receivable' ? 'طلب' : 'بدهی'
    });
  }

  for (const c of S.d.cheques) {
    if (c.status !== 'open' && c.status !== 'deposited') continue;
    if (kind === 'r' && c.kind !== 'in') continue;
    if (kind === 'p' && c.kind !== 'out') continue;
    items.push({
      kind: 'cheque', cheque: c, amount: c.amount, date: c,
      days: jdnOf(c) - t,
      label: c.kind === 'in' ? 'چک دریافتی' : 'چک صادره'
    });
  }

  items.sort((a, b) => jdnOf(a.date) - jdnOf(b.date));
  return items;
}

function sideMoneyRow(x) {
  const row = el('div', 'item');
  const isIn = (x.kind === 'cheque' && x.cheque.kind === 'in') ||
    (x.kind === 'account' && x.account.kind === 'receivable');
  const ico = el('div', 'ico ' + (x.kind === 'cheque' ? 'chq' : 'acc arrow ' + (isIn ? 'green' : 'red')));
  if (x.kind !== 'cheque') ico.appendChild(arrowSvg(isIn));
  const main = el('div', 'main');
  main.appendChild(el('div', 't', x.kind === 'cheque' ? x.cheque.party : x.account.name));
  const m = el('div', 'm');
  m.appendChild(el('span', null, dateLabel(x.date)));
  m.appendChild(el('span', 'pill info', x.label));
  if (x.kind === 'cheque') m.appendChild(el('span', null, CHQ_STATUS[x.cheque.status] || ''));
  main.appendChild(m);
  const amt = el('div', 'amt ' + (isIn ? 'green' : 'red'), NUM.format(x.amount));
  row.append(ico, main, amt);
  return row;
}

function openSide(kind, expanded) {
  sideKind = kind;
  sideExpanded = !!expanded;

  const items = sideItems(kind);
  $('sideTitle').textContent = kind === 'r' ? 'طلب‌های من' : 'بدهی‌های من';
  $('sideMore').textContent = sideExpanded ? 'خلاصه' : 'توضیح کامل';
  $('sideMore').disabled = !items.length;

  const list = $('sideList');
  list.textContent = '';

  if (!items.length) {
    const e = el('div', 'empty');
    e.innerHTML = kind === 'r' ? '<b>طلبی نداری</b>حساب طلب یا چک دریافتی باز نیست.' : '<b>بدهی نداری</b>حساب بدهی یا چک صادرهٔ باز نیست.';
    list.appendChild(e);
  }

  for (const x of items) list.appendChild(sideExpanded ? expandedCard(x) : sideMoneyRow(x));

  if (!$('sideDlg').open) $('sideDlg').showModal();
}

$('sideMore').addEventListener('click', () => openSide(sideKind, !sideExpanded));
$('sideClose').addEventListener('click', () => $('sideDlg').close());

/* ---------- گزارش تعهدهای امروز ---------- */
let todayExpanded = false;

function infoRow(k, v) {
  const r = el('div', 'inforow');
  r.appendChild(el('span', 'k', k));
  r.appendChild(el('span', 'vv', v));
  return r;
}

function expandedCard(x) {
  const card = el('div', 'card pad');
  card.style.marginBottom = '8px';

  const head = el('div');
  head.style.fontWeight = '800';
  head.style.marginBottom = '6px';
  head.style.fontSize = '13.5px';
  const name = x.kind === 'loan' ? x.loan.title : x.kind === 'cheque' ? x.cheque.party : x.account.name;
  head.textContent = name + ' — ' + x.label;
  card.appendChild(head);

  card.appendChild(infoRow('مبلغ', money(x.amount)));
  card.appendChild(infoRow('تاریخ', dateLabel(x.date) + '  (' + daysLabel(x.days) + ')'));

  if (x.kind === 'loan') {
    const idx = x.loan.installments.findIndex(i => i.id === x.inst.id) + 1;
    card.appendChild(infoRow('قسط', fa(idx) + ' از ' + fa(x.loan.installments.length)));
    card.appendChild(infoRow('وضعیت', x.inst.paid ? 'پرداخت‌شده' : 'پرداخت‌نشده'));
    if (x.loan.note) card.appendChild(infoRow('یادداشت', x.loan.note));
  } else if (x.kind === 'cheque') {
    const c = x.cheque;
    card.appendChild(infoRow('نوع چک', c.kind === 'in' ? 'دریافتی' : 'صادره'));
    if (c.number) card.appendChild(infoRow('شماره چک', c.number));
    if (c.bank) card.appendChild(infoRow('بانک', c.bank));
    if (c.reason) card.appendChild(infoRow('بابت', c.reason));
    card.appendChild(infoRow('وضعیت', CHQ_STATUS[c.status] || c.status));
  } else {
    const a = x.account;
    card.appendChild(infoRow('نوع', a.kind === 'receivable' ? 'طلب من' : 'بدهی من'));
    if (a.note) card.appendChild(infoRow('یادداشت', a.note));
  }
  return card;
}

function openToday(expanded) {
  todayExpanded = !!expanded;
  const items = dueItems().filter(x => x.days === 0);

  const list = $('todayList');
  list.textContent = '';

  $('todayMore').textContent = todayExpanded ? 'خلاصه' : 'توضیح کامل';
  $('todayMore').disabled = !items.length;

  if (!items.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>امروز تعهدی نیست</b>سررسیدی برای امروز ثبت نشده است.';
    list.appendChild(e);
  }

  for (const x of items) {
    list.appendChild(todayExpanded ? expandedCard(x) : dueRow(x));
  }

  if (!$('todayDlg').open) $('todayDlg').showModal();
}

$('todayMore').addEventListener('click', () => openToday(!todayExpanded));
$('todayClose').addEventListener('click', () => $('todayDlg').close());
const FMT_G = new Intl.DateTimeFormat('fa-IR-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const FMT_W = new Intl.DateTimeFormat('fa-IR', { weekday: 'long' });
let FMT_H = null;
try {
  FMT_H = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-umalqura',
    { day: 'numeric', month: 'long', year: 'numeric' });
} catch (e) { FMT_H = null; }

function toDate(jdn) { const g = d2g(jdn); return new Date(g.gy, g.gm - 1, g.gd); }
function gLabel(jdn) { return FMT_G.format(toDate(jdn)); }
function hLabel(jdn) { return FMT_H ? FMT_H.format(toDate(jdn - hijriOffsetDays())) : ''; }
function wLabel(jdn) { return FMT_W.format(toDate(jdn)); }

const OCCASIONS = {
  '1-1': [{ t: 'نوروز', d: 'آغاز سال نو خورشیدی؛ بزرگترین جشن ملی ایرانیان که با تحویل سال، سفرهٔ هفت‌سین و دیدوبازدید برگزار می‌شود.' }],
  '1-2': [{ t: 'عید نوروز', d: 'دومین روز جشن‌های نوروزی؛ زمان دیدوبازدید و سفرهای کوتاه خانوادگی.' }],
  '1-3': [{ t: 'عید نوروز', d: 'سومین روز جشن‌های نوروزی و ادامهٔ آیین‌های دیدوبازدید.' }],
  '1-4': [{ t: 'عید نوروز', d: 'چهارمین روز جشن‌های نوروزی؛ در تقویم رسمی تعطیل است.' }],
  '1-12': [{ t: 'روز جمهوری اسلامی', d: 'سالروز رأی مردم ایران به نظام جمهوری اسلامی در ۱۲ فروردین ۱۳۵۸.' }],
  '1-13': [{ t: 'سیزده‌به‌در', d: 'آخرین روز جشن نوروز و «روز طبیعت»؛ ایرانیان این روز را در دامان طبیعت می‌گذرانند.' }],
  '2-12': [{ t: 'روز معلم', d: 'سالروز شهادت مرتضی مطهری و بزرگداشت مقام معلم و استاد.' }],
  '11-22': [{ t: 'پیروزی انقلاب اسلامی', d: 'سالروز پیروزی انقلاب اسلامی در ۲۲ بهمن ۱۳۵۷ و پایان نظام پادشاهی.' }],
  '12-29': [{ t: 'روز ملی شدن صنعت نفت', d: 'سالروز ملی شدن صنعت نفت ایران در ۲۹ اسفند ۱۳۲۹ به رهبری دکتر مصدق.' }]
};

/* مناسبت‌های قمری (کلید: ماه-روز قمری) */
const HIJRI_OCCASIONS = {
  '1-9': [{ t: 'تاسوعای حسینی', h: true, d: 'نهم محرم؛ روز بزرگداشت حضرت ابوالفضل العباس و یاران امام حسین (ع).' }],
  '1-10': [{ t: 'عاشورای حسینی', h: true, d: 'دهم محرم؛ سالروز شهادت امام حسین (ع) و یارانشان در کربلا.' }],

  '2-20': [{ t: 'اربعین حسینی', d: 'بیستم صفر؛ چهلمین روز شهادت امام حسین (ع) و یارانش.' }],
  '2-28': [{ t: 'رحلت پیامبر (ص)', h: true, d: 'بیست‌وهشتم صفر؛ سالروز رحلت حضرت محمد (ص) و شهادت امام حسن مجتبی (ع).' }],
  '2-30': [{ t: 'شهادت امام رضا (ع)', h: true, d: 'سی‌ام صفر؛ سالروز شهادت امام علی بن موسی الرضا (ع).' }],
  '3-12': [{ t: 'ولادت پیامبر (ص)', d: 'دوازدهم ربیع‌الاول؛ سالروز ولادت حضرت محمد (ص) و امام جعفر صادق (ع) در روایتی.' }],
  '3-17': [{ t: 'ولادت امام جعفر صادق (ع)', d: 'هفدهم ربیع‌الاول؛ سالروز ولادت امام جعفر صادق (ع).' }],
  '6-3': [{ t: 'شهادت حضرت فاطمه (س)', d: 'سوم جمادی‌الثانی؛ سالروز شهادت حضرت فاطمه زهرا (س) در روایتی.' }],
  '7-13': [{ t: 'ولادت امام علی (ع)', d: 'سیزدهم رجب؛ سالروز ولادت امام علی (ع) در کعبه.' }],
  '7-27': [{ t: 'مبعث پیامبر (ص)', h: true, d: 'بیست‌وهفتم رجب؛ سالروز بعثت حضرت محمد (ص).' }],
  '8-15': [{ t: 'ولادت امام مهدی (عج)', d: 'پانزدهم شعبان؛ سالروز ولادت حضرت مهدی (عج).' }],
  '9-1': [{ t: 'عید سعید فطر', h: true, d: 'اول شوال؛ پایان ماه رمضان و عید فطر.' }],
  '9-10': [{ t: 'وفات حضرت خدیجه (س)', d: 'دهم رمضان؛ سالروز وفات حضرت خدیجه (س)، همسر پیامبر (ص).' }],
  '9-21': [{ t: 'شهادت امام علی (ع)', h: true, d: 'بیست‌ویکم رمضان؛ سالروز شهادت امام علی (ع) در محراب کوفه.' }],
  '10-25': [{ t: 'شهادت امام جعفر صادق (ع)', h: true, d: 'بیست‌وپنجم شوال؛ سالروز شهادت امام جعفر صادق (ع).' }],
  '12-10': [{ t: 'عید سعید قربان', h: true, d: 'دهم ذی‌الحجه؛ عید قربان و روز حج.' }],
  '12-18': [{ t: 'عید غدیر خم', h: true, d: 'هجدهم ذی‌الحجه؛ سالروز واقعهٔ غدیر خم.' }],
  '12-24': [{ t: 'مباهله', d: 'بیست‌وچهارم ذی‌الحجه؛ سالروز واقعهٔ مباهله پیامبر (ص) با مسیحیان نجران.' }]
};

/* HIJRI_FIXED_V1 — اصلاح و تکمیل مناسبت‌های قمری */
Object.assign(HIJRI_OCCASIONS, {
  '1-1': [{ t: 'آغاز سال هجری قمری', d: 'اول محرم؛ آغاز سال ۱۴۴۷ هجری قمری.' }],
  '2-25': [{ t: 'شهادت امام سجاد (ع)', d: 'بیست‌وپنجم صفر؛ سالروز شهادت امام زین‌العابدین (ع) بنا بر منابع شیعی.' }],






  '3-8': [{ t: 'شهادت امام حسن عسکری (ع)', d: 'هشتم ربیع‌الاول؛ سالروز شهادت امام حسن عسکری (ع).' }],

  '4-8': [{ t: 'ولادت امام حسن عسکری (ع)', d: 'هشتم ربیع‌الثانی؛ سالروز ولادت امام حسن عسکری (ع).' }],

  '7-1': [{ t: 'ولادت امام محمد باقر (ع)', d: 'اول رجب؛ سالروز ولادت امام محمد باقر (ع).' }],
  '7-3': [{ t: 'شهادت امام علی النقی (ع)', d: 'سوم رجب؛ سالروز شهادت امام علی النقی (ع).' }],
  '7-10': [{ t: 'ولادت امام محمد تقی (ع)', d: 'دهم رجب؛ سالروز ولادت امام محمد تقی جوادالائمه (ع).' }],
  '7-15': [{ t: 'وفات حضرت زینب (س)', d: 'پانزدهم رجب؛ سالروز وفات حضرت زینب (س) بنا بر روایتی.' }],
  '7-25': [{ t: 'شهادت امام موسی کاظم (ع)', d: 'بیست‌وپنجم رجب؛ سالروز شهادت امام موسی کاظم (ع).' }],

  '8-3': [{ t: 'ولادت امام حسین (ع)', d: 'سوم شعبان؛ سالروز ولادت سالار شهیدان امام حسین (ع).' }],
  '8-4': [{ t: 'ولادت حضرت عباس (ع)', d: 'چهارم شعبان؛ سالروز ولادت قمر بنی‌هاشم حضرت عباس (ع).' }],
  '8-5': [{ t: 'ولادت امام سجاد (ع)', d: 'پنجم شعبان؛ سالروز ولادت امام سجاد (ع).' }],

  '10-29': [{ t: 'شهادت امام محمد تقی (ع)', d: 'بیست‌ونهم ذی‌القعده؛ سالروز شهادت امام جواد (ع).' }],

  '11-11': [{ t: 'ولادت امام رضا (ع)', d: 'یازدهم ذی‌القعده؛ سالروز ولادت امام علی بن موسی الرضا (ع).' }],

  '12-7': [{ t: 'شهادت امام محمد باقر (ع)', d: 'هفتم ذی‌الحجه؛ سالروز شهادت امام محمد باقر (ع).' }],
  '12-15': [{ t: 'ولادت امام علی النقی (ع)', d: 'پانزدهم ذی‌الحجه؛ سالروز ولادت امام علی النقی (ع) بنا بر روایتی.' }]
});

/* حدیث کوتاه برای مناسبت‌های ولادت و شهادت */
const HADITHS = {
  '1-10': 'امام حسین (ع): «اگر دین ندارید، لااقل آزاده باشید.»',
  '6-3': 'پیامبر (ص): «فاطمه پارهٔ تن من است؛ هر که او را بیازارد، مرا آزرده است.»',
  '9-1': 'امام علی (ع): «عید کسی است که خداوند طاعتش را بپذیرد.»',
  '12-18': 'پیامبر (ص): «هر که من مولای او هستم، علی مولای اوست.»',
  '7-27': 'خداوند: «اقرأ باسم ربک الذی خلق» — آغاز بعثت پیامبر (ص).'
};

/* احادیث تکمیلی برای انتخاب تصادفی */
const MORE_HADITHS = {
  '1-9': ['امام حسین (ع): «من را به‌جز خدا پناهی نیست.»'],
  '1-10': ['امام حسین (ع): «من برای اصلاح امت جدم قیام کردم.»', 'امام حسین (ع): «مرگ در راه عزت، از زندگی در خواری بهتر است.»'],
  '1-12': ['امام سجاد (ع): «حق کسی که به تو نیکی می‌کند، آن است که سپاسش گویی.»'],
  '2-20': ['امام حسین (ع): «هر کس مرا زیارت کند، گویا خدا را در عرش زیارت کرده است.»'],
  '2-30': ['امام رضا (ع): «هر کس به زیارت من بیاید، خداوند او را از آتش نجات می‌دهد.»'],
  '3-17': ['امام صادق (ع): «هر کس دو روزش برابر باشد، مغبون است.»'],
  '6-3': ['حضرت فاطمه (س): «خداوند نماز را برای پاک‌شدن از تکبر واجب کرد.»'],
  '7-13': ['امام علی (ع): «ارزش هر کس به اندازهٔ دانش اوست.»', 'امام علی (ع): «عدالت، مایهٔ پایداری مردمان است.»'],
  '8-15': ['امام مهدی (عج): «من مایهٔ امنیت اهل زمین هستم.»'],
  '9-10': ['پیامبر (ص): «خدیجه بهترین یار من در رساندن پیام خدا بود.»'],
  '9-21': ['امام علی (ع): «دنیا را سه طلاقه کن و از آن فقط به‌قدر آب شتر بساز.»'],
  '10-25': ['امام صادق (ع): «کسی که دوست ما اهل بیت را شاد کند، گویا پیامبر را شاد کرده است.»'],
  '12-10': ['امام علی (ع): «تقوا، نگهبان دین است.»']
};

for (const k in HADITHS) {
  if (HIJRI_OCCASIONS[k] && HIJRI_OCCASIONS[k][0]) {
    HIJRI_OCCASIONS[k][0].hadiths = [HADITHS[k]].concat(MORE_HADITHS[k] || []);
  }
}

let FMT_HMD = null;
try {
  FMT_HMD = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' });
} catch (e) { /* */ }

/* اختلاف اختیاری کاربر برای تاریخ قمری (روز) */
function hijriOffsetDays() {
  try {
    var v = (S && S.d && S.d.settings) ? Number(S.d.settings.hijriOffset) : 0;
    if (!isFinite(v)) return 0;
    return Math.max(-2, Math.min(2, Math.round(v)));
  } catch (e) { return 0; }
}

function hijriParts(jdn) {
  if (!FMT_HMD) return null;
  try {
    const parts = FMT_HMD.formatToParts(toDate(jdn - hijriOffsetDays()));
    let m = 0, d = 0;
    for (const p of parts) {
      if (p.type === 'month') m = parseInt(p.value, 10);
      if (p.type === 'day') d = parseInt(p.value, 10);
    }
    return { m: m, d: d };
  } catch (e) { return null; }
}

function hijriOcc(jdn) {
  const p = hijriParts(jdn);
  if (!p) return [];
  return HIJRI_OCCASIONS[p.m + '-' + p.d] || [];
}

/* ---------- توضیح خودکار برای مناسبت‌های بدون متن ---------- */
function autoOccDesc(title) {
  try {
    var t = String(title || '').trim();
    if (!t) return '';

    var core = t
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\s*«[^»]*»\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    var isDay = /^روز\s+/.test(core);
    var subject = core.replace(/^روز\s+/, '').trim();

    if (isDay) {
      /* صنعت‌ها و حرفه‌ها */
      if (/^صنعت\s+/.test(subject)) {
        var ind = subject.replace(/^صنعت\s+/, '').replace(/\s+و.*$/, '').trim();
        return 'روز بزرگداشت صنعت ' + ind + ' و فعالان آن در ایران است؛ فرصتی برای آشنایی با نقش این صنعت در تولید، اشتغال و اقتصاد کشور و قدردانی از کارکنان و متخصصان آن.';
      }

      if (/^(دفاتر|بازارس|کارشناس|حسابدار|آرایشگر|ویراستار|مشاور|معلم|پزشک|پرستار|مهندس|وکیل|قاضی|راننده|کشاورز|کارگر)/.test(subject)) {
        return 'روزی برای بزرگداشت ' + subject + ' و قدردانی از تلاش و خدمات آن‌ها به جامعه است.';
      }

      if (/^(جهانی|بین‌المللی)/.test(subject)) {
        return 'مناسبتی بین‌المللی برای ' + subject + ' که با هدف آگاهی‌بخشی و همکاری جهانی گرامی داشته می‌شود.';
      }

      return 'مناسبتی برای بزرگداشت ' + (subject || t) + ' و آگاهی‌بخشی دربارهٔ آن در تقویم رسمی کشور ثبت شده است.';
    }

    /* مناسبت‌های تاریخی و مذهبی */
    if (/^(سالروز|شهادت|ولادت|تولد|رحلت|وفات|آغاز|پایان|پیروزی|فتح|هجوم|قیام|انفجار)/.test(core)) {
      return 'این مناسبت یادآور ' + core + ' است و هر سال در تقویم رسمی گرامی داشته می‌شود.';
    }

    return 'مناسبت «' + core + '»؛ برای دیدن جزئیات بیشتر دربارهٔ این روز، از منابع معتبر تاریخی استفاده کن.';
  } catch (e) { return ''; }
}

/* یکسان‌سازی عنوان برای حذف مناسبت‌های تکراری */
function occDedupeKey(t) {
  try {
    var x = String(t || '');
    x = x.replace(/\([^)]*\)/g, ' ').replace(/[«»"'،.:؛\-–—]/g, ' ');
    x = x.replace(/حضرت|امام|علیه‌السلام|سلام‌الله‌علیه/g, ' ');
    x = x.replace(/ابوالفضل|قمر بنی‌هاشم/g, 'عباس');
    x = x.replace(/زین‌العابدین/g, 'سجاد');
    x = x.replace(/جوادالائمه/g, 'جواد');
    x = x.replace(/ه‍?\.?ق\.?/g, ' ');
    x = x.replace(/\s+/g, ' ').trim();

    x = x.replace(/سعید|مبارک|بزرگ|عزیز|خجسته/g, ' ').replace(/\s+/g, ' ').trim();

    var ev = (x.match(/ولادت|شهادت|رحلت|وفات|میلاد|تولد|عید|شب|روز|مبعث|غدیر|مباهله|اربعین/) || [''])[0];
    var name = x.replace(/ولادت|شهادت|رحلت|وفات|میلاد|تولد|عید|شب|روز|مبعث|غدیر|مباهله|اربعین/g, ' ')
      .replace(/\s+/g, ' ').trim();

    /* واژه‌های تکراری حذف و دو واژهٔ نخست نگه داشته شود */
    var toks = name.split(' ').filter(Boolean).map(function (w) {
      return w.replace(/^ال/, '');
    });
    var uniq = [];
    toks.forEach(function (w) { if (w && uniq.indexOf(w) < 0) uniq.push(w); });
    name = uniq.slice(0, 2).join(' ');

    return (ev || 'x') + '|' + (name || 'x');
  } catch (e) { return String(t || ''); }
}

function dedupeOccList(list) {
  try {
    var seen = {};
    var out = [];

    list.forEach(function (o) {
      if (!o) return;
      var k = occDedupeKey(o.t);

      if (!seen[k]) {
        seen[k] = o;
        out.push(o);
        return;
      }

      /* اگر نسخهٔ تازه‌تر توضیح کامل‌تری دارد، همان بماند */
      var prev = seen[k];
      if ((o.d || '').length > (prev.d || '').length) {
        prev.d = o.d;
        if (o.h) prev.h = true;
      }
    });

    return out;
  } catch (e) { return list; }
}

function allOcc(jdn) {
  const j = d2j(jdn);
  const list = occList(j.jm, j.jd).concat(hijriOcc(jdn)).concat(worldOcc(jdn));

  /* هر مناسبت باید توضیح داشته باشد */
  list.forEach(function (o) {
    try {
      if (o && !o.d) {
        var info = occInfoFor(o);
        o.d = (info && info.life) ? info.life : autoOccDesc(o.t);
      }
    } catch (e) { }
  });

  return dedupeOccList(list);
}

/* مناسبت‌های رسمی و تکمیلی (h = تعطیل رسمی) */
Object.assign(OCCASIONS, {
  '1-1': [{ t: 'نوروز', h: true, d: 'آغاز سال نو خورشیدی؛ بزرگ‌ترین جشن ملی ایرانیان با سفرهٔ هفت‌سین و دیدوبازدید.' }],
  '1-2': [{ t: 'عید نوروز', h: true, d: 'دومین روز جشن‌های نوروزی؛ زمان دیدوبازدید خانوادگی.' }],
  '1-3': [{ t: 'عید نوروز', h: true, d: 'سومین روز جشن‌های نوروزی و ادامهٔ آیین‌های نوروز.' }],
  '1-4': [{ t: 'عید نوروز', h: true, d: 'چهارمین روز جشن‌های نوروزی؛ تعطیل رسمی.' }],
  '1-12': [{ t: 'روز جمهوری اسلامی', h: true, d: 'سالروز رأی مردم ایران به نظام جمهوری اسلامی در ۱۲ فروردین ۱۳۵۸.' }],
  '1-13': [{ t: 'سیزده‌به‌در', h: true, d: 'آخرین روز جشن نوروز و «روز طبیعت»؛ ایرانیان این روز را در دامان طبیعت می‌گذرانند.' }],
  '2-11': [{ t: 'روز کارگر', d: 'بزرگداشت کار و کارگر؛ روز جهانی کارگر در تقویم ایران.' }],
  '2-12': [{ t: 'روز معلم', d: 'سالروز شهادت مرتضی مطهری و بزرگداشت مقام معلم و استاد.' }],
  '8-13': [{ t: 'روز دانش‌آموز', d: 'سالروز ۱۳ آبان؛ روز مبارزه با استکبار و روز دانش‌آموز.' }],
  '11-22': [{ t: 'پیروزی انقلاب اسلامی', h: true, d: 'سالروز پیروزی انقلاب اسلامی در ۲۲ بهمن ۱۳۵۷ و پایان نظام پادشاهی.' }],
  '12-29': [{ t: 'روز ملی شدن صنعت نفت', h: true, d: 'سالروز ملی شدن صنعت نفت ایران در ۲۹ اسفند ۱۳۲۹ به رهبری دکتر مصدق.' }]
});

function occList(jm, jd) { return OCCASIONS[jm + '-' + jd] || []; }

const WEEK_NAMES = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
const WEEK_NAMES_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const DECOR = {
  spring: '<svg class="dc-deco" viewBox="0 0 120 120"><circle cx="92" cy="24" r="13" fill="#ffe066" opacity=".95"/><path d="M6 100 Q38 70 74 88" stroke="#2f7d4f" stroke-width="3" fill="none"/><circle cx="34" cy="84" r="5" fill="#ff8fab"/><circle cx="56" cy="80" r="4.5" fill="#ff8fab"/><circle cx="70" cy="86" r="4" fill="#ff8fab"/></svg>',
  summer: '<svg class="dc-deco" viewBox="0 0 120 120"><circle cx="90" cy="26" r="16" fill="#ffcf40" opacity=".95"/><path d="M0 104 Q40 88 80 100" stroke="#e08b2f" stroke-width="3" fill="none"/></svg>',
  autumn: '<svg class="dc-deco" viewBox="0 0 120 120"><circle cx="90" cy="26" r="14" fill="#ffb347" opacity=".9"/><path d="M8 98 Q40 66 76 86" stroke="#b5651d" stroke-width="3" fill="none"/><path d="M40 78 q6 -10 14 -4 q-2 10 -14 4z" fill="#e07a5f"/><path d="M62 86 q8 -9 15 -2 q-4 10 -15 2z" fill="#d96a3f"/></svg>',
  winter: '<svg class="dc-deco" viewBox="0 0 120 120"><circle cx="90" cy="26" r="13" fill="#cfe3ff" opacity=".95"/><path d="M10 100 Q40 78 74 92" stroke="#7fa7cf" stroke-width="3" fill="none"/><circle cx="30" cy="60" r="2.5" fill="#ffffff"/><circle cx="52" cy="44" r="2" fill="#ffffff"/><circle cx="70" cy="62" r="2.2" fill="#ffffff"/></svg>'
};

function seasonOf(jm) {
  if (jm <= 3) return 'spring';
  if (jm <= 6) return 'summer';
  if (jm <= 9) return 'autumn';
  return 'winter';
}

function weekIndex(jdn) {
  // شنبه = ۰
  const g = toDate(jdn);
  return (g.getDay() + 1) % 7;
}

const G_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
const G_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let FMT_HM = null;
try {
  FMT_HM = new Intl.DateTimeFormat('fa-u-ca-islamic-umalqura', { month: 'long', year: 'numeric' });
} catch (e) { /* */ }

function hijriDayNum(jdn) {
  if (!FMT_HD) return '';
  try { return fa(FMT_HD.format(toDate(jdn))); } catch (e) { return ''; }
}

function hijriMonthLabel(jdn) {
  if (!FMT_HM) return '';
  try { return FMT_HM.format(toDate(jdn)); } catch (e) { return ''; }
}

/* ---------- آفتاب / ماه پشت ابر ---------- */
/* ---------- موقعیت خورشید روی نیم‌دایرهٔ بالایی بر پایهٔ اوقات شرعی ---------- */
/* ---------- موتور زمان‌های آسمان: خورشید، گرگ‌ومیش، شب و سپیده ---------- */
function skyTimes() {
  var t = null;
  try { t = (window.MYC_PRAYER && window.MYC_PRAYER.times) ? window.MYC_PRAYER.times() : null; } catch (e) { }
  return t;
}

function hourToDate(h, base) {
  var d = new Date(base.getTime());
  var hh = Math.floor(h);
  var mm = Math.round((h - hh) * 60);
  d.setHours(hh, mm, 0, 0);
  return d;
}

/* فاز نجومی ماه: طول دایرةالبروجی خورشید و ماه (تقریب میوس) */
function moonPhase(date) {
  var D2R = Math.PI / 180;
  var J = date.getTime() / 86400000 + 2440587.5;
  var T = (J - 2451545.0) / 36525.0;

  function n360(x) { x = x % 360; return x < 0 ? x + 360 : x; }

  var L0 = n360(280.46646 + 36000.76983 * T);
  var Ms = n360(357.52911 + 35999.05029 * T);
  var C = (1.914602 - 0.004817 * T) * Math.sin(Ms * D2R) +
          0.019993 * Math.sin(2 * Ms * D2R) +
          0.000289 * Math.sin(3 * Ms * D2R);
  var sunLon = n360(L0 + C);

  var Lp = n360(218.3164477 + 481267.88123421 * T);
  var Dd = n360(297.8501921 + 445267.1114034 * T);
  var Mp = n360(134.9633964 + 477198.8675055 * T);
  var F = n360(93.2720950 + 483202.0175233 * T);

  var moonLon = n360(Lp
    + 6.288774 * Math.sin(Mp * D2R)
    - 1.274027 * Math.sin((2 * Dd - Mp) * D2R)
    + 0.658314 * Math.sin(2 * Dd * D2R)
    + 0.213618 * Math.sin(2 * Mp * D2R)
    - 0.185116 * Math.sin(Ms * D2R)
    - 0.114332 * Math.sin(2 * F * D2R));

  var elong = n360(moonLon - sunLon);
  var K = (1 - Math.cos(elong * D2R)) / 2;
  var P = 29.530588853;
  var age = (((J - 2451550.1) % P) + P) % P;

  return {
    elong: elong,
    K: Math.max(0, Math.min(1, K)),
    illumPct: K * 100,
    waxing: elong < 180,
    age: age,
    phaseAngle: elong
  };
}

/* وضعیت خورشید: مسیر نیم‌دایره از طلوع تا غروب */
function sunState() {
  var t = skyTimes();
  var now = new Date();
  var cur = now.getHours() + now.getMinutes() / 60;

  if (!t || t.sunrise == null || t.sunset == null || t.dhuhr == null) {
    return { mode: 'day', p: 0.5, x: 0.85, y: 0.12, sx: -7, sy: 9, op: 1 };
  }

  var sr = t.sunrise, noon = t.dhuhr, ss = t.sunset;
  var mg = (t.maghrib != null) ? t.maghrib : ss + 0.25;
  var fj = (t.fajr != null) ? t.fajr : sr - 1.2;

  var mode;
  if (cur >= sr && cur < ss) mode = 'day';
  else if (cur >= ss && cur < mg) mode = 'twilight';
  else if (cur >= mg || cur < fj) mode = 'night';
  else mode = 'dawn';

  var p;
  if (cur <= noon) p = 0.5 * (cur - sr) / Math.max(0.01, noon - sr);
  else p = 0.5 + 0.5 * (cur - noon) / Math.max(0.01, ss - noon);
  p = Math.max(0, Math.min(1, p));

  var th = Math.PI * p;
  var x = 0.5 + 0.525 * Math.cos(th);
  var y = 0.5 - 0.525 * Math.sin(th);

  var sx = +((0.5 - x) * 20).toFixed(1);
  var sy = +(6 + Math.max(0, 0.5 - y) * 8).toFixed(1);

  var frac = (cur - sr) / Math.max(0.01, ss - sr);
  var op = frac > 0.94 ? Math.max(0, (1 - frac) / 0.06) : 1;

  return { mode: mode, p: p, x: x, y: y, sx: sx, sy: sy, op: Math.max(0, Math.min(1, op)) };
}

/* وضعیت ماه: شب از اذان مغرب تا اذان صبح روز بعد */
function moonState() {
  var t = skyTimes();
  var now = new Date();
  if (!t || t.maghrib == null || t.fajr == null) return null;

  var fajrToday = hourToDate(t.fajr, now);
  var maghribToday = hourToDate(t.maghrib, now);

  var start, end;
  if (now < fajrToday) {
    start = new Date(maghribToday.getTime() - 86400000);
    end = fajrToday;
  } else if (now >= maghribToday) {
    start = maghribToday;
    end = new Date(fajrToday.getTime() + 86400000);
  } else {
    return null;
  }

  var span = Math.max(60000, end.getTime() - start.getTime());
  var p = (now.getTime() - start.getTime()) / span;
  p = Math.max(0, Math.min(1, p));

  var th = Math.PI * p;
  var x = 0.5 + 0.525 * Math.cos(th);
  var y = 0.5 - 0.525 * Math.sin(th);

  var ph = moonPhase(now);
  var K = ph.K;

  /* سایهٔ ابرها: از ماه به سمت مرکز دایره */
  var vx = 0.5 - x, vy = 0.5 - y;
  var len = Math.sqrt(vx * vx + vy * vy) || 1;
  var L = 12;
  var shx = +((vx / len) * L).toFixed(1);
  var shy = +((vy / len) * L).toFixed(1);

  /* محو شدن در پایان شب */
  var op = p > 0.92 ? Math.max(0, (1 - p) / 0.08) : 1;

  return {
    p: p, x: x, y: y, K: K, waxing: ph.waxing, illumPct: ph.illumPct, age: ph.age,
    sx: shx, sy: shy, shadowOp: +(0.12 * K).toFixed(3), op: Math.max(0, Math.min(1, op))
  };
}

/* اعمال متغیرهای CSS برای موقعیت و سایه */
function __sunModeSafe() {
  try { return sunState().mode; } catch (e) { return 'day'; }
}

function applySunVars() {
  try {
    var circles = document.querySelectorAll('.dc-circle');
    if (!circles.length) return;

    var st = sunState();
    var mn = (st.mode === 'night') ? moonState() : null;

    [].forEach.call(circles, function (c) {
      try {
        if (st.mode === 'night' && mn) {
          c.style.setProperty('--sun-x', mn.x.toFixed(4));
          c.style.setProperty('--sun-y', mn.y.toFixed(4));
          c.style.setProperty('--sun-op', mn.op.toFixed(3));
          c.style.setProperty('--sh-x', mn.sx + 'px');
          c.style.setProperty('--sh-y', mn.sy + 'px');
          c.style.setProperty('--sh-op', mn.shadowOp.toFixed(3));
          c.style.setProperty('--moon-glow', (0.25 * mn.K).toFixed(3));
        } else {
          c.style.setProperty('--sun-x', st.x.toFixed(4));
          c.style.setProperty('--sun-y', st.y.toFixed(4));
          c.style.setProperty('--sun-op', (st.mode === 'day' ? st.op : 0).toFixed(3));
          c.style.setProperty('--sh-x', st.sx + 'px');
          c.style.setProperty('--sh-y', st.sy + 'px');
          c.style.setProperty('--sh-op', '0.30');
          c.style.setProperty('--moon-glow', '0');
        }
      } catch (e) { }
    });
  } catch (e) { }
}

/* ---------- قرص خورشید (بدون تغییر شکل) ---------- */
function sunBodyHtml() {
  return '<defs>' +
    '<radialGradient id="sh-g" cx="50%" cy="50%" r="50%">' +
    '<stop offset="54%" stop-color="#FFF4B8" stop-opacity=".95"/>' +
    '<stop offset="74%" stop-color="#FDE68A" stop-opacity=".5"/>' +
    '<stop offset="100%" stop-color="#FDE68A" stop-opacity="0"/>' +
    '</radialGradient>' +
    '<radialGradient id="sh-c" cx="42%" cy="38%" r="62%">' +
    '<stop offset="0" stop-color="#FFFAE0"/>' +
    '<stop offset="45%" stop-color="#FDE047"/>' +
    '<stop offset="100%" stop-color="#F5B70B"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<circle cx="50" cy="50" r="49" fill="url(#sh-g)"/>' +
    '<g stroke="#F8C835" stroke-width="3.4" stroke-linecap="round">' +
    '<path d="M50 3v9M50 88v9M3 50h9M88 50h9"/>' +
    '<path d="M16.5 16.5l6.4 6.4M83.5 16.5l-6.4 6.4M16.5 83.5l6.4-6.4M83.5 83.5l-6.4-6.4"/>' +
    '</g>' +
    '<circle cx="50" cy="50" r="28.5" fill="url(#sh-c)"/>' +
    '<circle cx="50" cy="50" r="28.5" fill="none" stroke="#FDD34A" stroke-width="1.1" opacity=".75"/>';
}

/* ---------- قرص ماه با فاز نجومی: یک قرص ثابت + ماسک روشنایی ---------- */
function moonBodyHtml(K, waxing, uid) {
  /* ---------------------------------------------------------
     ماه: پنج لایه (سایه، قرص تاریک، بخش روشن، بافت، حاشیه)
     همهٔ اندازه‌ها نسبت به قطر ماه: M = 2R
     R ثابت قبلی است؛ مسیر، اندازه و فاز تغییر نمی‌کند.
     --------------------------------------------------------- */
  var R = 28.5;
  var M = 2 * R;
  var rimW = 0.025 * M;
  var shDy = 0.035 * M;
  var shBlur = 0.04 * M;          /* 0.08M محوشدگی ≈ 2×stdDeviation */

  var k = Math.max(0, Math.min(1, K));
  var c = 1 - 2 * k;
  var rx = Math.abs(c) * R;
  if (rx < 0.02) rx = 0.02;
  var sweep2 = (c >= 0) ? 0 : 1;

  /* مرز روشنایی: نیم‌دایرهٔ راست + کمان ترمیناتور؛ برای کاهنده آینه می‌شود */
  var lit = 'M0,-' + R +
            ' A ' + R + ',' + R + ' 0 0 1 0,' + R +
            ' A ' + rx.toFixed(2) + ',' + R + ' 0 0 ' + sweep2 + ' 0,-' + R + ' Z';

  var flip = waxing ? '' : ' scale(-1,1)';
  var u = uid;

  var gLit = 'mL' + u;      /* گرادیان بخش روشن */
  var gDark = 'mD' + u;     /* گرادیان قرص تاریک */
  var fSh = 'mS' + u;       /* سایهٔ خارجی */
  var fTx = 'mT' + u;       /* بافت سطح */
  var cDisc = 'mC' + u;     /* ماسک قرص */
  var cLit = 'mCl' + u;     /* ماسک بخش روشن */

  var darkOp = k < 0.04 ? 0.32 : (k < 0.10 ? 0.75 : 1);      /* در محاق: قرص تاریک کم‌نور و محو */
  var litOp = k < 0.005 ? 0 : 1;
  var glowOp = 0.10 + 0.35 * k;

  var body = '<defs>' +

    /* گرادیان بخش روشن */
    '<radialGradient id="' + gLit + '" cx="42%" cy="36%" r="68%">' +
      '<stop offset="0" stop-color="#FFFBDB"/>' +
      '<stop offset="52%" stop-color="#FFE27A"/>' +
      '<stop offset="100%" stop-color="#F2B705"/>' +
    '</radialGradient>' +

    /* گرادیان قرص تاریک */
    '<radialGradient id="' + gDark + '" cx="46%" cy="42%" r="64%">' +
      '<stop offset="0" stop-color="#5A5133"/>' +
      '<stop offset="100%" stop-color="#332C18"/>' +
    '</radialGradient>' +

    /* سایهٔ خارجی */
    '<filter id="' + fSh + '" x="-60%" y="-60%" width="220%" height="220%">' +
      '<feDropShadow dx="0" dy="' + shDy.toFixed(2) + '" stdDeviation="' + shBlur.toFixed(2) +
        '" flood-color="#263244" flood-opacity="0.25"/>' +
    '</filter>' +

    /* بافت خاکستری سطح ماه (رویهٔ نویزی، بدون تصویر خارجی) */
    '<filter id="' + fTx + '" x="0" y="0" width="100%" height="100%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" result="n"/>' +
      '<feColorMatrix in="n" type="saturate" values="0"/>' +
      '<feComponentTransfer>' +
        '<feFuncR type="linear" slope="0.16" intercept="0.84"/>' +
        '<feFuncG type="linear" slope="0.16" intercept="0.84"/>' +
        '<feFuncB type="linear" slope="0.16" intercept="0.84"/>' +
        '<feFuncA type="linear" slope="1" intercept="0"/>' +
      '</feComponentTransfer>' +
    '</filter>' +

    /* فیلتر محو برای هالهٔ طلایی */
    '<filter id="mB' + u + '" x="-45%" y="-45%" width="190%" height="190%">' +
      '<feGaussianBlur stdDeviation="2.8"/>' +
    '</filter>' +

    '<clipPath id="' + cDisc + '"><circle cx="50" cy="50" r="' + R + '"/></clipPath>' +
    '<clipPath id="' + cLit + '"><path d="' + lit + '" transform="translate(50 50)' + flip + '"/></clipPath>' +
  '</defs>' +

  /* ۰) هالهٔ طلایی درخشان */
  '<circle class="moon-halo" cx="50" cy="50" r="' + (R * 1.32).toFixed(2) +
    '" fill="#FFD54A" opacity="' + (0.10 + 0.30 * k).toFixed(3) +
    '" filter="url(#mB' + u + ')"/>' +

  /* ۰-۲) هالهٔ بسیار ملایم در تم شب (در تم روشن عملاً دیده نمی‌شود) */
  '<circle class="moon-glow" cx="50" cy="50" r="' + (R + rimW * 2).toFixed(2) +
    '" fill="#FFD54A" opacity="' + glowOp.toFixed(3) + '"/>' +

  /* ۱) قرص تاریک + سایهٔ خارجی */
  '<circle cx="50" cy="50" r="' + R + '" fill="url(#' + gDark + ')" opacity="' + darkOp +
    '" filter="url(#' + fSh + ')"/>' +

  /* ۲) بافت روی قسمت تاریک (۸٪) */
  '<rect x="' + (50 - R) + '" y="' + (50 - R) + '" width="' + M + '" height="' + M +
    '" filter="url(#' + fTx + ')" clip-path="url(#' + cDisc + ')" opacity="' +
    (0.08 * darkOp).toFixed(3) + '" style="mix-blend-mode:multiply"/>' +

  /* ۳) بخش روشن مطابق فاز + ۴) بافت روی بخش روشن (۲۵٪) */
  '<g opacity="' + litOp + '">' +
    '<path d="' + lit + '" transform="translate(50 50)' + flip + '" fill="url(#' + gLit + ')"/>' +
    '<rect x="' + (50 - R) + '" y="' + (50 - R) + '" width="' + M + '" height="' + M +
      '" filter="url(#' + fTx + ')" clip-path="url(#' + cLit + ')" opacity="0.12" style="mix-blend-mode:multiply"/>' +
  '</g>' +

  /* ۵) حاشیهٔ ظریف خارجی */
  '<circle class="moon-rim" cx="50" cy="50" r="' + (R - rimW / 2).toFixed(2) + '" fill="none" stroke="#E6B400" stroke-width="' +
    rimW.toFixed(2) + '" opacity="' + (k < 0.04 ? 0.5 : 0.85).toFixed(2) + '"/>';

  return body;
}

function skyIconHtml() {
  var st = sunState();
  var mode = st.mode;

  if (mode === 'twilight' || mode === 'dawn') return '';

  if (mode === 'day') {
    return '<svg class="dc-sky" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" data-day="1">' + sunBodyHtml() + '</svg>';
  }

  var mn = moonState();
  if (!mn) return '';

  var K = mn.K;
  var waxFlg = mn.waxing;
  var uid = String(Date.now() % 100000) + String(Math.floor(Math.random() * 1000));

  return '<svg class="dc-sky is-moon" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" data-day="0" data-illum="' + mn.illumPct.toFixed(1) + '">' + moonBodyHtml(K, waxFlg, uid) + '</svg>';
}

/* ابرِ گذری + سایهٔ روی عدد */
function cloudSvg(size, uid) {
  /* ابر سه‌بخشی با حجم و لبهٔ مشخص — viewBox ثابت 100x62 */
  return '<svg viewBox="0 0 100 62" preserveAspectRatio="none">' +
    '<defs>' +
    '<linearGradient id="cl' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#FFFFFF"/>' +
    '<stop offset="55%" stop-color="#FBFCFE"/>' +
    '<stop offset="100%" stop-color="#E6EBF3"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M14 52 a14 14 0 0 1 1-27 a19 19 0 0 1 33-14 a17 17 0 0 1 30 8 a14 14 0 0 1 12 33 z" ' +
    '  fill="url(#cl' + uid + ')" stroke="#D7DEE9" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<path d="M18 46 a12 12 0 0 1 9-21" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M6 56 h90" stroke="#DCE3ED" stroke-width="2" stroke-linecap="round" opacity=".9"/>' +
    '</svg>';
}

/* ---------- ابرها: یک وضعیت مشترک برای دایرهٔ خانه و تقویم ---------- */
var __cloudTimer = null;
var __cloudSpec = null;
var __cloudPrefixSeq = 0;

function cloudLayerChoose() {
  /* خورشید در بالا-راست است؛ ابر در لایهٔ بالا می‌تواند از جلوی آن بگذرد */
  return Math.random() < 0.5 ? 'top' : 'bottom';
}

function makeCloudSpec() {
  var r = Math.random();
  var count = r < 0.18 ? 0 : (r < 0.55 ? 1 : (r < 0.85 ? 2 : 3));
  var arr = [];
  for (var k = 0; k < count; k++) {
    var rr = Math.random();
    var size = rr < 0.45 ? 'cl-s' : (rr < 0.82 ? 'cl-m' : 'cl-l');
    arr.push({ size: size, layer: cloudLayerChoose(), dur: +(18 + Math.random() * 10).toFixed(1) });
  }
  return arr;
}

/* HTML ابرها برای یک دایره؛ ساختار از مشخصات مشترک و فاز انیمیشن از ساعت مطلق */
function cloudHtmlForCircle(circle) {
  if (!__cloudSpec) __cloudSpec = makeCloudSpec();
  if (!circle) return '';
  if (!circle.__cldPrefix) circle.__cldPrefix = 'd' + (++__cloudPrefixSeq);
  var nowS = Date.now() / 1000;
  var html = '';
  for (var k = 0; k < __cloudSpec.length; k++) {
    var sp = __cloudSpec[k];
    var cls = 'dc-cloud dc-cloud-' + sp.layer + ' ' + sp.size;
    var uid = circle.__cldPrefix + 'c' + k;
    var delay = (-(nowS % sp.dur)).toFixed(2);
    html += '<div class="' + cls + '" style="animation-duration:' + sp.dur + 's;animation-delay:' + delay + 's" aria-hidden="true">' + cloudSvg(sp.size, uid) + '</div>';
  }
  return html;
}

function skyCloudHtml() {
  if (!__cloudSpec) __cloudSpec = makeCloudSpec();
  var tmpPrefix = 's' + (++__cloudPrefixSeq);
  var nowS = Date.now() / 1000;
  var html = '';
  for (var k = 0; k < __cloudSpec.length; k++) {
    var sp = __cloudSpec[k];
    var cls = 'dc-cloud dc-cloud-' + sp.layer + ' ' + sp.size;
    var uid = tmpPrefix + 'c' + k;
    var delay = (-(nowS % sp.dur)).toFixed(2);
    html += '<div class="' + cls + '" style="animation-duration:' + sp.dur + 's;animation-delay:' + delay + 's" aria-hidden="true">' + cloudSvg(sp.size, uid) + '</div>';
  }
  return html;
}

/* بازتولید دوره‌ای ابرها با فواصل تصادفی (۱۴ تا ۲۴ ثانیه) — همهٔ دایره‌ها هم‌زمان و یکسان */
var __cloudGen = function () {
  try {
    __cloudSpec = makeCloudSpec();
    var boxes = document.querySelectorAll('.dc-circle.dc-dyn');
    [].forEach.call(boxes, function (box) {
      try {
        box.querySelectorAll('.dc-cloud').forEach(function (n) { n.remove(); });
        var html = cloudHtmlForCircle(box);
        if (html) box.insertAdjacentHTML('beforeend', html);
      } catch (e) { }
    });
  } catch (e) { }
  __cloudTimer = setTimeout(__cloudGen, 14000 + Math.random() * 10000);
};

function startCloudCycle() {
  try {
    if (typeof dynamicCalOn === 'function' && !dynamicCalOn()) return;
    if (__cloudTimer) return;
    if (!__cloudSpec) __cloudSpec = makeCloudSpec();
    __cloudTimer = setTimeout(__cloudGen, 14000 + Math.random() * 10000);
  } catch (e) { }
}

function stopCloudCycle() {
  try { if (__cloudTimer) { clearTimeout(__cloudTimer); __cloudTimer = null; } } catch (e) { }
}


/* به‌روزرسانی سبک آیکن بدون رندر کل صفحه */
function refreshSkyIcon() {
  try {
    var circles = document.querySelectorAll('.dc-circle');
    if (!circles.length) return;

    try { applySunVars(); } catch (e) { }

    var st = sunState();

    [].forEach.call(circles, function (box) {
      try {
        var old = box.querySelector('.dc-sky');
        var html = skyIconHtml();

        if (old) {
          if (html) old.outerHTML = html; else old.remove();
        } else if (html) {
          box.insertAdjacentHTML('afterbegin', html);
        }

        var neo = box.querySelector('.dc-sky');
        if (neo && st.mode !== 'day') neo.classList.add('is-moon');
      } catch (e) { }
    });
  } catch (e) { }
}

/* ---------- شاخه و بلبل: لایه‌های مستقل با تزیینات فصلی ---------- */
function branchBirdHtml(jdn) {
  /* فصل از ماه شمسی: ۱-۳ بهار، ۴-۶ تابستان، ۷-۹ پاییز، ۱۰-۱۲ زمستان */
  var jm = 1;
  try { jm = d2j(typeof jdn === 'number' ? jdn : effToday()).jm; } catch (e) { }
  var season = jm <= 3 ? 'spring' : jm <= 6 ? 'summer' : jm <= 9 ? 'autumn' : 'winter';
  /* Layer 1: شاخهٔ چوبی (بدون تغییر از نسخهٔ تأییدشده) */
  var L1 =
    '<path d="M1 21 C 24 19, 48 17, 70 15 S 94 12, 100 11" fill="none" stroke="#8A5A31" stroke-width="2.8" stroke-linecap="round"/>' +
    '<path d="M42 18 C 50 21, 58 24, 68 26" fill="none" stroke="#8A5A31" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M76 14 C 82 15, 87 17, 91 19" fill="none" stroke="#8A5A31" stroke-width="1.4" stroke-linecap="round"/>';
  /* Layer 2: جوانه‌ها (۰.۰۱D تا ۰.۰۲D) */
  var L2 = '';
  /* Layer 3: برگ‌های کوچک (طول ۰.۰۲D تا ۰.۰۴D) */
  var L3 = '';
  /* Layer 4: شکوفه‌ها (قطر ۰.۰۲D تا ۰.۰۳D) */
  var L4 = '';
  /* Layer 5: برف شاخه */
  var L5 = '';
  if (season === 'spring') {
    /* ۴ مجموعه کوچک: ۲ جوانه + ۲ شکوفه */
    L2 ='<ellipse cx="22" cy="19.2" rx="0.9" ry="1.15" fill="#9BD48A" transform="rotate(-18 22 19.2)"/>' +
       '<ellipse cx="58" cy="16.6" rx="0.85" ry="1.1" fill="#9BD48A" transform="rotate(-12 58 16.6)"/>';
    L3 ='<ellipse cx="34" cy="18.4" rx="1.5" ry="0.7" fill="#7EC46F" transform="rotate(-24 34 18.4)"/>' +
       '<ellipse cx="70" cy="14.6" rx="1.4" ry="0.65" fill="#8FD07C" transform="rotate(-16 70 14.6)"/>';
    L4 ='<g transform="translate(46 20.6) scale(.26)"><ellipse cx="0" cy="-3.8" rx="2.3" ry="3.2" fill="#FCE7EF"/><ellipse cx="3.6" cy="-1.2" rx="2.3" ry="3.2" fill="#FCE7EF" transform="rotate(72)"/><ellipse cx="2.3" cy="3.1" rx="2.3" ry="3.2" fill="#FCE7EF" transform="rotate(144)"/><ellipse cx="-2.3" cy="3.1" rx="2.3" ry="3.2" fill="#FCE7EF" transform="rotate(216)"/><ellipse cx="-3.6" cy="-1.2" rx="2.3" ry="3.2" fill="#FCE7EF" transform="rotate(288)"/><circle r="1.3" fill="#F3AEC0"/></g>' +
       '<g transform="translate(87 17.2) scale(.23)"><ellipse cx="0" cy="-3.8" rx="2.3" ry="3.2" fill="#FDE3EA"/><ellipse cx="3.6" cy="-1.2" rx="2.3" ry="3.2" fill="#FDE3EA" transform="rotate(72)"/><ellipse cx="2.3" cy="3.1" rx="2.3" ry="3.2" fill="#FDE3EA" transform="rotate(144)"/><ellipse cx="-2.3" cy="3.1" rx="2.3" ry="3.2" fill="#FDE3EA" transform="rotate(216)"/><ellipse cx="-3.6" cy="-1.2" rx="2.3" ry="3.2" fill="#FDE3EA" transform="rotate(288)"/><circle r="1.3" fill="#F3AEC0"/></g>';
  } else if (season === 'summer') {
    /* ۶ برگ + ۲ جوانه، بدون تراکم */
    L2 ='<ellipse cx="26" cy="18.8" rx="0.9" ry="1.15" fill="#8FC97C" transform="rotate(-18 26 18.8)"/>' +
       '<ellipse cx="74" cy="14.4" rx="0.85" ry="1.1" fill="#8FC97C" transform="rotate(-12 74 14.4)"/>';
    L3 ='<ellipse cx="18" cy="19" rx="1.6" ry="0.72" fill="#5C9E4E" transform="rotate(-22 18 19)"/>' +
       '<ellipse cx="34" cy="17.4" rx="1.5" ry="0.68" fill="#6BB35A" transform="rotate(-16 34 17.4)"/>' +
       '<ellipse cx="52" cy="16.4" rx="1.5" ry="0.68" fill="#5C9E4E" transform="rotate(-12 52 16.4)"/>' +
       '<ellipse cx="68" cy="14.6" rx="1.4" ry="0.64" fill="#6BB35A" transform="rotate(-10 68 14.6)"/>' +
       '<ellipse cx="86" cy="12.6" rx="1.35" ry="0.6" fill="#5C9E4E" transform="rotate(-8 86 12.6)"/>' +
       '<ellipse cx="62" cy="24.6" rx="1.4" ry="0.62" fill="#6BB35A" transform="rotate(14 62 24.6)"/>';
  } else if (season === 'winter') {
    /* برف: ۳ تکهٔ کوتاه روی سطح بالایی شاخه */
    L5 ='<path d="M8 20.1 q7 -1.5 15 -2.1" fill="none" stroke="#FFFFFF" stroke-width="1.15" stroke-linecap="round" opacity=".95"/>' +
       '<path d="M40 17.6 q5 -1.1 10 -1.5" fill="none" stroke="#FFFFFF" stroke-width="1.15" stroke-linecap="round" opacity=".95"/>' +
       '<path d="M78 14 q5 -.9 9 -1.2" fill="none" stroke="#FFFFFF" stroke-width="1.15" stroke-linecap="round" opacity=".95"/>';
  }
  /* Layer 6: بلبل — بدون تغییر */
  var BIRD =
    '<g transform="translate(11 2)">' +
    '  <ellipse cx="8" cy="11" rx="8.6" ry="6.6" fill="#EFCF54"/>' +
    '  <ellipse cx="7" cy="13.4" rx="6.2" ry="3.6" fill="#F7E68D"/>' +
    '  <circle cx="15" cy="7" r="5.4" fill="#22385A"/>' +
    '  <path d="M15 4.4 a5.2 5.2 0 0 0 -2.4 8.6 z" fill="#EFCF54"/>' +
    '  <circle cx="12.7" cy="7.6" r="2.1" fill="#FFFFFF"/>' +
    '  <circle cx="12.7" cy="7.6" r="0.95" fill="#101828"/>' +
    '  <path d="M19.7 7.6 l5 1.1 -4.8 1.3 z" fill="#22385A"/>' +
    '  <path d="M8 9.6 C 3 10.8, 1.4 14.8, 4.6 17.4 C 7 15.6, 8.6 13, 8 9.6 Z" fill="#3E6FA3"/>' +
    '  <path d="M2 15.4 C -1.4 17, -0.6 20.4, 2.6 20.4 C 4.2 18.8, 3.4 16.8, 2 15.4 Z" fill="#22385A"/>' +
    '  <path d="M6.4 16.4 l-.5 3" stroke="#9C7B2E" stroke-width="1.3" stroke-linecap="round"/>' +
    '  <path d="M9.6 17 l.3 2.9" stroke="#9C7B2E" stroke-width="1.3" stroke-linecap="round"/>' +
    '</g>';
  /* Layer 7: برف روی بلبل (زمستان) */
  var L7 = '';
  if (season === 'winter') {
    L7 ='<ellipse cx="14.4" cy="2.4" rx="1.15" ry="0.34" fill="#FFFFFF" opacity=".95"/>' +
       '<ellipse cx="6.2" cy="7.1" rx="1.5" ry="0.42" fill="#FFFFFF" opacity=".9" transform="rotate(-14 6.2 7.1)"/>' +
       '<ellipse cx="8.4" cy="9.4" rx="1.1" ry="0.34" fill="#FFFFFF" opacity=".85" transform="rotate(-8 8.4 9.4)"/>';
  }
  return '<svg class="dc-branch" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">' +
    '<g class="br-layer br-branch">' + L1 + '</g>' +
    (L2 ? '<g class="br-layer br-buds">' + L2 + '</g>' : '') +
    (L3 ? '<g class="br-layer br-leaves">' + L3 + '</g>' : '') +
    (L4 ? '<g class="br-layer br-blooms">' + L4 + '</g>' : '') +
    (L5 ? '<g class="br-layer br-snow">' + L5 + '</g>' : '') +
    '<g class="br-layer br-bird">' + BIRD + '</g>' +
    (L7 ? '<g class="br-layer br-birdsnow">' + L7 + '</g>' : '') +
  '</svg>';
}

function buildDateHeader(jdn) {
  const j = d2j(jdn);
  const g = d2g(jdn);
  const season = seasonOf(j.jm);

  const row = el('div', 'dc-row');

  const right = el('div', 'dc-right');
  right.appendChild(el('div', 'dc-month', MONTHS[j.jm - 1]));
  right.appendChild(el('div', 'dc-gmonth', G_MONTHS[g.gm - 1] + ' ' + g.gy));
  right.appendChild(el('div', 'dc-subnum latin', String(g.gd)));

  const circle = el('div', 'dc-circle');
  var __dyn = dynamicCalOn();

  if (__dyn) {
    circle.classList.add('dc-dyn');
    var __sky = "";
    try { __sky = skyIconHtml(); } catch (e) { __sky = ''; }
    var __cloud = '';
    try { __cloud = cloudHtmlForCircle(circle); } catch (e) { __cloud = ''; }
    var __branch = "";
    try { __branch = branchBirdHtml(jdn); } catch (e) { __branch = ''; }

    circle.innerHTML =
      (__sky || "") +
      __cloud +
      '<span class="dc-day">' + fa(j.jd) + '</span>' +
      __branch +
      '<span class="dc-y">' + fa(j.jy) + '</span>';

    try {
      var __mm = sunState().mode;
      var __sk = circle.querySelector('.dc-sky');
      if (__sk && __mm !== 'day') __sk.classList.add('is-moon');
    } catch (e) { }
  } else {
    /* نمای ساده و ثابت */
    circle.classList.add('dc-static');
    circle.innerHTML =
      '<span class="dc-day">' + fa(j.jd) + '</span>' +
      '<span class="dc-y">' + fa(j.jy) + '</span>';
  }

  const left = el('div', 'dc-left');
  left.appendChild(el('div', 'dc-weekday', wLabel(jdn)));
  left.appendChild(el('div', 'dc-hijri', hijriMonthLabel(jdn)));
  left.appendChild(el('div', 'dc-subnum arab', hijriDayNum(jdn)));

  row.append(right, circle, left);
  return row;
}

function buildDateCard() {
  const jdn = effToday();
  const j = d2j(jdn);
  const season = seasonOf(j.jm);

  const card = el('div', 'datecard ' + season);
  addSeasonFx(card, season);

  const row = buildDateHeader(jdn);
  card.appendChild(row);

  // مناسبت‌ها به کارت «مناسبت امروز» بالای رویدادهای پیش رو منتقل شد

  // یادآور نزدیک (تا یک هفته) با رنگ فوریت
  const rems = (S.d.reminders || [])
    .map(r => ({ r: r, d: jdnOf(r) - effToday() }))
    .filter(x => x.d >= 0 && x.d <= 7)
    .sort((a, b) => a.d - b.d);

  if (rems.length) {
    const x = rems[0];
    const u = x.d <= 1 ? 'u-red' : x.d <= 3 ? 'u-yellow' : 'u-orange';
    const __ico = (x.r.iconOn && x.r.icon) ? (x.r.icon + ' ') : '';
    const chip = el('div', 'dc-occ rem ' + u, __ico + x.r.title + (x.d === 0 ? ' امروز' : ' · ' + fa(x.d) + ' روز'));
    chip.addEventListener('click', ev => { ev.stopPropagation(); openDateDlg(jdnOf(x.r)); });
    const w = el('div', 'dc-occ-wrap');
    w.appendChild(chip);
    card.appendChild(w);
  }

  const idx = weekIndex(jdn);
  const start = jdn - idx;
  const strip = el('div', 'dc-week');
  for (let i = 0; i < 7; i++) {
    const d = start + i;
    const jd = d2j(d);
    const b = document.createElement('button');
    b.type = 'button';
    if (i === idx) b.className = 'on';
    if (WEEK_NAMES[i] === 'جمعه') b.classList.add('fri');
    const gg2 = d2g(d);
    b.innerHTML = '<span class="wn">' + WEEK_NAMES[i] + '</span>' +
      '<span class="wd">' + fa(jd.jd) + '</span>' +
      '<span class="wh">' + hijriDayNum(d) + '</span>' +
      '<span class="wg">' + gg2.gd + '</span>';
    b.addEventListener('click', ev => { ev.stopPropagation(); openDateDlg(d); });
    strip.appendChild(b);
  }
  card.appendChild(strip);

  const act = el('div', 'dc-act');

  /* آیکن‌های خطی، هم‌رنگ تم */
  const IC_FAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M8 7.5h7M8 11h5"/><path d="M17.5 15.5 21 19"/></svg>';
  const IC_QUR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 4.8 7.6 4 4.5 4v13c3.1 0 5.5.8 7.5 2.5 2-1.7 4.4-2.5 7.5-2.5V4c-3.1 0-5.5.8-7.5 2.5z"/><path d="M12 6.5v13"/></svg>';
  const IC_EST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.6" r="1.9"/><circle cx="17.6" cy="7.4" r="1.9"/><circle cx="19.4" cy="13" r="1.9"/><circle cx="6.4" cy="7.4" r="1.9"/><circle cx="4.6" cy="13" r="1.9"/><path d="M12 8.2v4.4M12 12.6l3.4 3.2M12 12.6l-3.4 3.2"/><path d="M9.4 19.6a3.4 3.4 0 0 0 5.2 0"/></svg>';
  const IC_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="2.6"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/><circle cx="8.5" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="15.5" cy="14" r="1"/></svg>';

  function actBtn(icon, label, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dca';
    b.innerHTML = '<span class="dca-ic">' + icon + '</span><span class="dca-lbl">' + label + '</span>';
    b.addEventListener('click', ev => { ev.stopPropagation(); handler(); });
    return b;
  }

  const IC_ALARM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.2"/><path d="M12 9.6V13l2.4 1.6"/><path d="M5 4.6 3.2 6.4M19 4.6l1.8 1.8"/></svg>';

  act.append(
    actBtn(IC_FAL, 'فال حافظ', () => openFal()),
    actBtn(IC_QUR, 'قرآن', () => { try { window.mycOpenAyah(); } catch (e) { } }),
    actBtn(IC_EST, 'استخاره', () => { try { window.mycOpenIstikhara(); } catch (e) { } }),
    actBtn(IC_ALARM, 'بیدار باش', () => { try { window.MYC_ALARMS.open(); } catch (e) { } })
  );

  const svcSet = (S.d && S.d.settings && S.d.settings.svc) ? S.d.settings.svc : {};
  if (svcSet.show !== false) {
    const svcRow = el('div', 'svc-row');
    const svcBtn = el('button', 'svc-btn');
    svcBtn.type = 'button';
    svcBtn.innerHTML =
      '<span class="svc-ico">🧮</span>' +
      '<span class="svc-lbl">خدمات — سن / یک روز خاص</span>' +
      '<span class="svc-go">‹</span>';

    try {
      if (svcSet.bg) svcBtn.style.background = svcSet.bg;
      if (svcSet.color) svcBtn.style.color = svcSet.color;
    } catch (e) { }

    onTap(svcBtn, ev => { ev.stopPropagation(); openSvc(); });
    svcRow.appendChild(svcBtn);
    card.appendChild(svcRow);
  }
  card.appendChild(act);

  return card;
}

/* ---------- کارت «مناسبت امروز» (بالای رویدادهای پیش رو) ---------- */
function buildTodayOccCard() {
  const jdn = effToday();
  let occs = [];
  try { occs = allOcc(jdn).slice(0, 3); } catch (e) { occs = []; }
  if (!occs.length) return null;

  const card = el('div', 'card occ-today');

  const head = el('div', 'oc-head');
  const ico = el('span', 'oc-ico', '🕯');
  const title = el('span', 'oc-title', 'مناسبت امروز');
  const date = el('span', 'oc-date', dateLabel(d2j(jdn)));
  head.append(ico, title, date);
  card.appendChild(head);

  occs.forEach(function (o) {
    const row = el('div', 'oc-item' + (isRedOcc(o) ? ' hol' : ''), o.t || 'مناسبت');
    row.addEventListener('click', function (ev) {
      ev.stopPropagation();
      try { openOccDay(jdn); } catch (e) { }
    });
    card.appendChild(row);
  });

  /* کل کارت (نه فقط ردیف‌ها) کلیک‌پذیر باشد */
  card.addEventListener('click', function () {
    try { openOccDay(jdn); } catch (e) { }
  });

  return card;
}

let homeCalTap = 0;
let calY = 0, calM = 0, calSel = 0;

/* افزودن یادآور برای روز انتخاب‌شده در تقویم */
function calAddReminder() {
  try {
    S.remFromCal = true;
    var sel = (typeof calSel === 'number' && calSel) ? calSel : effToday();
    var j = d2j(sel);

    openRem(null);

    setTimeout(function () {
      try {
        var y = document.getElementById('remDYear');
        var m = document.getElementById('remDMon');
        var d = document.getElementById('remDDay');

        if (y) { y.value = String(j.jy); y.dispatchEvent(new Event('change', { bubbles: true })); }
        if (m) { m.value = String(j.jm); m.dispatchEvent(new Event('change', { bubbles: true })); }
        if (d) { d.value = String(j.jd); d.dispatchEvent(new Event('change', { bubbles: true })); }

        try { toast('یادآور برای ' + fa(j.jd) + ' ' + MONTHS[j.jm - 1]); } catch (e) { }
      } catch (e) { }
    }, 180);
  } catch (e) { }
}

/* ساخت دکمهٔ + در سرصفحهٔ یادآوری‌های روز */
function ensureCalAddBtn() {
  try {
    var dlg = document.getElementById('dateDlg');
    if (!dlg) return;

    if (dlg.querySelector('#calAddRemBtn')) return;

    var head = dlg.querySelector('#calRemHead');
    var row = head ? head.closest('.mhead') : null;
    if (!row) return;

    row.classList.add('cal-rem-head-row');

    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'calAddRemBtn';
    b.className = 'cal-add-rem';
    b.innerHTML = '<span class="car-plus">＋</span><span>یادآور</span>';
    b.setAttribute('aria-label', 'افزودن یادآور برای این روز');
    b.addEventListener('click', function (ev) {
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) { }
      calAddReminder();
    });

    row.appendChild(b);
  } catch (e) { }
}

function openDateDlg(jdn) {
  try { mountDP($('dpApp')); setDP($('dpApp'), d2j(jdn)); } catch (e) { /* */ }
  const j = d2j(jdn);
  calY = j.jy;
  calM = j.jm;
  calSel = jdn;
  renderCal();
  renderDateInfo();
  if (!$('dateDlg').open) $('dateDlg').show();
  try { if (dynamicCalOn()) startCloudCycle(); } catch (e) { }

  try { ensureCalAddBtn(); } catch (e) { }
}

/* بستن تقویم: اگر روی صفحهٔ خانه نیستیم، چرخهٔ ابرها متوقف شود */
try {
  var __calDlg0 = document.getElementById('dateDlg');
  if (__calDlg0 && !window.__calCloudCloseBound) {
    window.__calCloudCloseBound = true;
    __calDlg0.addEventListener('close', function () {
      try { if (!(S && S.tab === 'home')) stopCloudCycle(); } catch (e) { }
    });
  }
} catch (e) { }

let FMT_HD = null;
try {
  FMT_HD = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric' });
} catch (e) { FMT_HD = null; }

function hijriDay(jdn) {
  if (!FMT_HD) return '';
  try { return fa(FMT_HD.format(toDate(jdn))); } catch (e) { return ''; }
}

let CAL_REM_MODE = 'day';

function renderDayRem() {
  const list = $('dayRemList');
  if (!list) return;

  list.textContent = '';

  const sel = (typeof calSel === 'number' && calSel) ? calSel : effToday();
  const dd = d2j(sel);
  const head = $('calRemHead');

  if (head) {
    head.textContent = CAL_REM_MODE === 'upto'
      ? ('یادآوری‌ها تا ' + fa(dd.jd) + ' ' + MONTHS[dd.jm - 1] + ' ' + fa(dd.jy))
      : ('یادآوری‌های ' + fa(dd.jd) + ' ' + MONTHS[dd.jm - 1] + ' ' + fa(dd.jy));
  }

  const all = (S.d.reminders || []).slice();

  const items = all.filter(function (r) {
    const j = jdnOf(r);
    return CAL_REM_MODE === 'upto' ? j <= sel : j === sel;
  }).sort(function (x, y) { return jdnOf(x) - jdnOf(y); });

  if (!items.length) {
    const e = el('div', 'hint');
    e.textContent = CAL_REM_MODE === 'upto'
      ? 'یادآوری‌ای تا این تاریخ ثبت نشده است.'
      : 'برای این روز یادآوری ثبت نشده است.';
    e.style.padding = '4px 6px';
    list.appendChild(e);
    return;
  }

  const now = todayJdn();

  items.forEach(function (r) {
    const j = jdnOf(r);
    const diff = j - now;

    const row = el('div', 'item');

    const ico = (r.iconOn && r.icon) ? el('div', 'ico', r.icon) : null;

    const main = el('div', 'main');
    main.appendChild(el('div', 't', r.title || 'یادآوری'));

    const m = el('div', 'm');
    m.appendChild(el('span', null, dateLabel(r)));

    const tag = diff === 0 ? 'امروز' : diff > 0 ? (fa(diff) + ' روز مانده') : (fa(-diff) + ' روز گذشته');
    m.appendChild(el('span', 'pill ' + (diff === 0 ? 'late' : diff > 0 ? 'ok' : 'info'), tag));

    if (r.note) m.appendChild(el('span', null, r.note));
    main.appendChild(m);

    if (ico) row.append(ico, main); else row.append(main);
    row.style.cursor = 'pointer';
    row.addEventListener('click', function () {
      try { S.remFromCal = true; openRem(r); } catch (e) { }
    });

    list.appendChild(row);
  });

  /* شمارنده */
  const cnt = el('div', 'hint');
  cnt.style.padding = '4px 6px';
  cnt.textContent = fa(items.length) + ' مورد — برای ویرایش یا حذف روی آن بزن';
  list.appendChild(cnt);
}

/* تعویض حالت روز / تا تاریخ */
(function bindCalRemMode() {
  const seg = $('calRemSeg');
  if (!seg || seg.dataset.bound === '1') return;
  seg.dataset.bound = '1';

  seg.addEventListener('click', function (ev) {
    const b = ev.target.closest('button[data-rem]');
    if (!b) return;

    CAL_REM_MODE = b.dataset.rem;

    Array.from(seg.querySelectorAll('button')).forEach(function (x) {
      x.classList.toggle('on', x === b);
    });

    renderDayRem();
  });
})();

/* بازسازی فهرست بعد از ویرایش/حذف */
try {
  const rd = $('remDlg');
  if (rd) rd.addEventListener('close', function () {
    try { renderDayRem(); renderCal(); } catch (e) { }
  });
} catch (e) { /* */ }


function renderCal() {
  try {
    if (!calY || !calM) {
      var __j0 = d2j(effToday());
      calY = __j0.jy;
      calM = __j0.jm;
    }
  } catch (e) { }

  $('calTitle').textContent = MONTHS[calM - 1] + ' ' + fa(calY);

  /* نام ماه قبل و بعد در دو باکس کناری */
  try {
    var pm = calM - 1, py = calY;
    if (pm < 1) { pm = 12; py = calY - 1; }

    var nm = calM + 1, ny = calY;
    if (nm > 12) { nm = 1; ny = calY + 1; }

    var pe = $('calPrevName');
    var ne = $('calNextName');

    if (pe) pe.textContent = MONTHS[pm - 1] + ' ' + fa(py);
    if (ne) ne.textContent = MONTHS[nm - 1] + ' ' + fa(ny);
  } catch (e) { }

  const wk = $('calWeek');
  if (!wk.children.length) {
    WEEK_NAMES.forEach(function (n, wi) {
      const c = el('div', wi === 6 ? 'cal-wd fri' : 'cal-wd', n);
      c.style.textAlign = 'center';
      c.style.whiteSpace = 'nowrap';
      wk.appendChild(c);
    });
  }

  const grid = $('calGrid');
  grid.textContent = '';

  const first = j2d(calY, calM, 1);
  const startIdx = weekIndex(first);
  const len = monthLen(calY, calM);
  const todayJ = todayJdn();

  // زیرنویس: ماه میلادی و قمری (ممکن است هر کدام دو ماه باشند)
  const g1 = d2g(first), g2 = d2g(first + len - 1);

  const gName = (g) => G_MONTHS[g.gm - 1];
  const gYearTxt = (g1.gy === g2.gy) ? String(g1.gy) : (g1.gy + '–' + g2.gy);
  const gNamesTxt = (g1.gm === g2.gm) ? gName(g1) : (gName(g1) + ' – ' + gName(g2));
  const gTxt = gNamesTxt + ' ' + gYearTxt;

  const hName = (jdn) => {
    const full = hijriMonthLabel(jdn) || '';
    return full.replace(/[\u06F0-\u06F9\d]+\s*$/, '').trim();
  };
  const hYear = (jdn) => {
    const full = hijriMonthLabel(jdn) || '';
    const m = full.match(/([\u06F0-\u06F9\d]+)\s*$/);
    return m ? m[1] : '';
  };

  const h1n = hName(first), h2n = hName(first + len - 1);
  const h1y = hYear(first), h2y = hYear(first + len - 1);

  const hNamesTxt = (h1n === h2n) ? h1n : (h1n + ' – ' + h2n);
  const hYearTxt = (h1y === h2y) ? h1y : (h1y + '–' + h2y);
  const hTxt = hNamesTxt + (hYearTxt ? ' ' + hYearTxt : '');

  $('calSub').textContent = gTxt + '   ·   ' + hTxt;

  for (let i = 0; i < startIdx; i++) grid.appendChild(el('div', 'cal-cell empty'));

  for (let d = 1; d <= len; d++) {
    const jdn = first + d - 1;
    const jj = d2j(jdn);
    const gg = d2g(jdn);

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cal-cell';
    b.dataset.jdn = String(jdn);

    const isFri = weekIndex(jdn) === 6;
    const isHol = isFri || allOcc(jdn).some(o => o.h);
    if (isHol) b.classList.add('hol');
    if (isFri) b.classList.add('fri');
    if (jdn === todayJ) b.classList.add('today');
    if (jdn === calSel) b.classList.add('sel');

    b.appendChild(el('span', 'cd', fa(d)));

    const num = el('span', 'cnum');
    num.appendChild(el('span', 'cg', String(gg.gd)));
    const hd = hijriDayNum(jdn);
    if (hd === '۱') b.classList.add('hnew');
    if (remForDay(jdn).length) b.classList.add('hasrem');
    num.appendChild(el('span', 'ch', hd));
    b.appendChild(num);

    // برچسب تغییر ماه میلادی/قمری
    const tags = [];
    const nextG = d2g(jdn + 1);
    const nextH = hijriDayNum(jdn + 1);
    const isGEnd = nextG.gm !== gg.gm;
    if (gg.gd === 1) tags.push({ k: 'g', t: G_ABBR[gg.gm - 1] });
    else if (isGEnd) tags.push({ k: 'g', t: G_ABBR[gg.gm - 1] });

    const hmName = hijriMonthLabel(jdn).split(' ')[0] || '';
    if (hd === '۱') tags.push({ k: 'h', t: hmName });
    else if (nextH === '۱') tags.push({ k: 'h', t: hmName });

    if (tags.length) {
      const tag = el('span', 'ctag');
      for (const x of tags) tag.appendChild(el('span', x.k === 'g' ? 'tg' : 'th', x.t));
      b.appendChild(tag);
    }

    let clicks = 0, clickTimer = null;


    grid.appendChild(b);
  }

  renderDayRem();
  renderDayRem();
  bindCalGrid(grid);
}

/* ---------- تعامل با خانه‌های تقویم (سطح گرید، پایدار) ---------- */
let calHold = null;
let calLastTap = { jdn: 0, t: 0 };

function bindCalGrid(grid) {
  if (grid.dataset.bound === '1') return;
  grid.dataset.bound = '1';

  const cellOf = ev => {
    const c = ev.target.closest('.cal-cell');
    if (!c || c.classList.contains('empty') || !c.dataset.jdn) return null;
    return c;
  };

  grid.addEventListener('pointerdown', ev => {
    const c = cellOf(ev);
    if (!c) return;

    if (calHold) { clearTimeout(calHold); calHold = null; }

    calHold = setTimeout(() => {
      calHold = null;
      const j = Number(c.dataset.jdn);
      calSel = j;
      applySeason();
      renderCal();
      renderDateInfo();
      askRemind(j);
    }, 1000);
  });

  const cancelHold = () => {
    if (calHold) { clearTimeout(calHold); calHold = null; }
  };

  grid.addEventListener('pointerup', cancelHold);
  grid.addEventListener('pointercancel', cancelHold);
  grid.addEventListener('pointerleave', cancelHold);

  grid.addEventListener('click', ev => {
    const c = cellOf(ev);
    if (!c) return;

    const j = Number(c.dataset.jdn);
    const now = Date.now();

    if (calLastTap.jdn === j && now - calLastTap.t < 480) {
      calLastTap = { jdn: 0, t: 0 };
      calSel = j;
      applySeason();
      renderCal();
      renderDateInfo();
      askRemind(j);
      return;
    }

    calLastTap = { jdn: j, t: now };
    calSel = j;
    renderCal();
    renderDateInfo();
  });
}


/* ---------- سرصفحهٔ روز انتخاب‌شده (شبیه کارت خانه) ---------- */
function renderCalHero() {
  const box = $('calHero');
  if (!box) return;

  const j = d2j(calSel);
  const season = seasonOf(j.jm);

  box.textContent = '';

  const card = el('div', 'datecard ' + season);
  addSeasonFx(card, season);
  card.appendChild(buildDateHeader(calSel));

  box.appendChild(card);
  try { applySunVars(); } catch (e) { }
}

/* گرافیک فصلی برای کل صفحهٔ تقویم */
function renderCalFx() {
  const fx = $('calFx');
  if (!fx) return;

  const j = d2j(calSel);
  const season = seasonOf(j.jm);

  fx.textContent = '';

  if (!S.d || !S.d.settings) return;
  if (S.d.settings.seasonal === false || S.d.settings.fx === false) return;

  const tmp = document.createElement('div');
  addSeasonFx(tmp, season);

  while (tmp.firstChild) fx.appendChild(tmp.firstChild);
}

function renderDateInfo() {
  renderCalHero();
  renderCalFx();

  /* باکس «مناسبت این روز» */
  try { renderOccDayBox(); } catch (e) { }
}

/* ---------- باکس زیبای «مناسبت این روز» ---------- */
function renderOccDayBox() {
  const box = $('occDayBox');
  if (!box) return;

  const list = allOcc(calSel) || [];
  box.textContent = '';

  if (!list.length) {
    box.classList.add('hidden');
    return;
  }

  box.classList.remove('hidden');

  const j = d2j(calSel);
  const first = list[0];
  const red = isRedOcc(first);

  const head = el('div', 'occ-day-head');
  head.appendChild(el('span', 'occ-day-ico', red ? '🕌' : '✨'));
  head.appendChild(el('span', 'occ-day-lbl', 'مناسبت این روز'));
  box.appendChild(head);

  const title = el('div', 'occ-day-title' + (red ? ' red' : ''), first.t);
  box.appendChild(title);

  if (list.length > 1) {
    const more = el('div', 'occ-day-more', 'و ' + fa(list.length - 1) + ' مناسبت دیگر');
    box.appendChild(more);
  }

  var _h = '';
  try { _h = hLabel(calSel) ? ' (' + hLabel(calSel) + ')' : ''; } catch (e) { }

  const sub = el('div', 'occ-day-sub',
    fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy) + _h + ' — برای توضیح بزن');
  box.appendChild(sub);

  box.appendChild(el('span', 'occ-day-go', '‹'));

  box.onclick = function () { try { openOccDay(calSel); } catch (e) { } };
}

$('calPrev').addEventListener('click', () => {
  const n = addMonths(calY, calM, 1, -1);
  calY = n.jy; calM = n.jm;
  renderCal();
});

$('calNext').addEventListener('click', () => {
  const n = addMonths(calY, calM, 1, 1);
  calY = n.jy; calM = n.jm;
  renderCal();
});

$('datePick').addEventListener('click', () => {
  VIEW_DATE = calSel;
  $('dateDlg').close();
  render();
  const j = d2j(calSel);
  toast('تاریخ نمایش: ' + fa(j.jd) + ' ' + MONTHS[j.jm - 1]);
});

$('dateToday').addEventListener('click', () => {
  VIEW_DATE = null;
  const j = d2j(todayJdn());
  calY = j.jy; calM = j.jm; calSel = todayJdn();
  renderCal();
  renderDateInfo();
  $('dateDlg').close();
  render();
  toast('به تاریخ امروز برگشت');
});

$('dateClose').addEventListener('click', () => $('dateDlg').close());

/* ---------- فال حافظ ---------- */
const FAL = [
  ['الا یا ایها الساقی ادر کأساً و ناولها', 'که عشق آسان نمود اول ولی افتاد مشکل‌ها',
    'کار تازه‌ات آغاز آسانی دارد، اما برای رسیدن باید سختی‌ها را به جان بخری.'],
  ['دلا بسوز که سوز تو کارها بکند', 'نیاز نیم‌شبی دفع صد بلا بکند',
    'دل‌سوزی و اخلاص تو اثر می‌کند؛ از دعای خالصانه غافل نشو.'],
  ['هر آن که جانب اهل خدا نگه دارد', 'خداش در همه حال از بلا نگه دارد',
    'حق‌شناسی و همراهی با نیکان، تو را از آسیب‌ها دور می‌کند.'],
  ['رسید مژده که ایام غم نخواهد ماند', 'چنان نماند چنین نیز هم نخواهد ماند',
    'سختی دیر نمی‌ماند؛ به پایان این دوره امیدوار باش.'],
  ['صلاح کار کجا و من خراب کجا', 'ببین تفاوت ره کز کجاست تا به کجا',
    'مسیرت را بازبینی کن؛ فاصلهٔ تصمیم‌های امروز با هدف اصلی‌ات زیاد شده است.'],
  ['یوسف گم‌گشته بازآید به کنعان غم مخور', 'کلبهٔ احزان شود روزی گلستان غم مخور',
    'چیزی که از دست داده‌ای برمی‌گردد؛ اندوه را طولانی نکن.'],
  ['دوش وقت سحر از غصه نجاتم دادند', 'واندر آن ظلمت شب آب حیاتم دادند',
    'گشایش نزدیک است؛ در سخت‌ترین لحظه‌ها هم راهی باز می‌شود.'],
  ['به ملازمان سلطان که رساند این دعا را', 'که به شکر پادشاهی ز نظر مران گدا را',
    'وفاداری‌ات دیده می‌شود؛ از بزرگان و اهل کرم ناامید نشو.'],
  ['گر چه راهیست پر از بیم ز ما تا بر دوست', 'رفتن آسان بود ار واقف منزل باشی',
    'راهت روشن است اگر مقصد را بدانی؛ تردید، سخت‌تر از خودِ راه است.'],
  ['ما در پیاله عکس رخ یار دیده‌ایم', 'ای بی‌خبر ز لذت شرب مدام ما',
    'لذت واقعی در چیزهای ساده است؛ نگاهت را به داشته‌هایت بدوز.']
];

function openFal() {
  showFal();
  $('falDlg').showModal();
}

function showFal() {
  const data = window.FAL_DATA || [];
  const box = $('falText');
  const note = $('falNote');
  box.textContent = '';
  if (note) note.textContent = '';

  if (!data.length) {
    box.appendChild(el('div', 'beyt', 'دادهٔ فال در دسترس نیست.'));
    return;
  }

  const item = data[Math.floor(Math.random() * data.length)];
  const verses = item.v || [];
  verses.forEach(line => box.appendChild(el('div', 'beyt', line)));

  if (note) {
    note.textContent = (item.t || '') || ('غزل شمارهٔ ' + String(item.n).replace(/\d/g, function (q) { return '۰۱۲۳۴۵۶۷۸۹'[+q]; }) + ' از دیوان حافظ');
  }
}

/* ---------- آیهٔ قرآن ---------- */
function showAyah() {
  const data = window.QURAN_DATA || [];
  if (!data.length) { toast('دادهٔ قرآن در دسترس نیست'); return; }

  const a = data[Math.floor(Math.random() * data.length)];
  $('ayahAr').textContent = a.ar;
  $('ayahFa').textContent = a.fa;
  $('ayahRef').textContent = a.s + ' — آیهٔ ' + fa(a.n);
}

function openAyah() {
  showAyah();
  $('ayahDlg').showModal();
}

$('falAgain').addEventListener('click', showFal);
$('falClose').addEventListener('click', () => $('falDlg').close());
$('ayahAgain').addEventListener('click', showAyah);
$('ayahClose').addEventListener('click', () => $('ayahDlg').close());


/* ---------- خدمات: سن و روز خاص ---------- */
const ANIMALS = ['موش', 'گاو', 'پلنگ', 'خرگوش', 'نهنگ', 'مار',
                 'اسب', 'گوسفند', 'میمون', 'مرغ', 'سگ', 'خوک'];

const ANIMAL_DESC = {
  'موش': 'نماد هوشمندی، زیرکی و سازگاری سریع با شرایط است.',
  'گاو': 'نماد صبر، پشتکار و تلاش آرام ولی پیوسته است.',
  'پلنگ': 'نماد شجاعت، جسارت و قدرت رهبری است.',
  'خرگوش': 'نماد مهربانی، احتیاط و آرامش‌طلبی است.',
  'نهنگ': 'نماد بزرگی، عمق اندیشه و آرامش در طوفان است.',
  'مار': 'نماد فراست، خرد پنهان و تغییر هوشمندانه است.',
  'اسب': 'نماد آزادی، انرژی، سفر و پیشرفت است.',
  'گوسفند': 'نماد مهر، همراهی و آرامش در زندگی است.',
  'میمون': 'نماد خلاقیت، بازیگوشی و یادگیری سریع است.',
  'مرغ': 'نماد بیداری، نظم و آغاز به‌موقع است.',
  'سگ': 'نماد وفاداری، مسئولیت‌پذیری و نگهبانی است.',
  'خوک': 'نماد رفاه، کوشش در تأمین معاش و بخشندگی است.'
};

const MONTH_NOTE = [
  'فروردین: آغاز سال و بیداری؛ معمولاً پرانرژی و پیش‌قدم در کارها.',
  'اردیبهشت: فصل اعتدال؛ اهل نظم و وفاداری در روابط.',
  'خرداد: فصل گرما؛ پرشور و مصمم، ولی گاهی عجول.',
  'تیر: اوج تابستان؛ پایدار و مقاوم در سختی‌ها.',
  'مرداد: گرم و پربار؛ اهل عمل و نتیجه‌گیری.',
  'شهریور: پایان تابستان؛ دقیق، صبور و اهل محاسبه.',
  'مهر: شروع پاییز؛ مهربان، مهرطلب و اهل یادگیری.',
  'آبان: میانهٔ پاییز؛ درون‌گرا، خلاق و اهل اندیشه.',
  'آذر: سردی و سکوت؛ اهل تمرکز و تصمیم‌های جدی.',
  'دی: شب‌های بلند؛ صبور، عمیق و اهل خانواده.',
  'بهمن: نزدیک به بهار؛ امیدوار و اهل تغییر.',
  'اسفند: پایان و آغاز؛ اهل خانه‌تکانی و آمادهٔ شروع تازه.'
];

function animalOfYear(jy) {
  const idx = ((jy - 1399) % 12 + 12) % 12;
  return ANIMALS[idx];
}

function ageYMD(fromJdn, toJdn) {
  const a = d2j(fromJdn);
  const b = d2j(toJdn);

  let y = b.jy - a.jy;
  let m = b.jm - a.jm;
  let d = b.jd - a.jd;

  if (d < 0) {
    m -= 1;
    const pm = b.jm === 1 ? 12 : b.jm - 1;
    const py = b.jm === 1 ? b.jy - 1 : b.jy;
    d += monthLen(py, pm);
  }
  if (m < 0) { y -= 1; m += 12; }

  return { y: y, m: m, d: d };
}

function noonDate(jdn) {
  const g = d2g(jdn);
  return new Date(g.gy, g.gm - 1, g.gd, 12, 0, 0);
}

function openSvc() {
  const j = todayJalali();

  /* اول پنجره باز شود تا لمس اول کند نباشد */
  $('svcOut').textContent = '';
  $('svcOut').classList.remove('show');
  svcMode = 'age';
  setSvcMode('age');
  $('svcDlg').showModal();

  /* سپس تقویم‌ها در فریم بعد ساخته شوند */
  requestAnimationFrame(function () {
    try {
      mountDP($('dpBirth'), 110, 0);
      mountDP($('dpSpecial'), 110, 5);
      setDP($('dpBirth'), addMonths(j.jy, j.jm, j.jd, -30 * 12));
      setDP($('dpSpecial'), j);
    } catch (e) { }
  });
}

let svcMode = 'age';

function setSvcMode(mode) {
  svcMode = mode;
  for (const b of $('svcSeg').children) {
    b.classList.toggle('on', b.dataset.svc === mode);
  }
  $('svcAge').classList.toggle('hidden', mode !== 'age');
  $('svcDay').classList.toggle('hidden', mode !== 'day');
}

$('svcSeg').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-svc]');
  if (!b) return;
  setSvcMode(b.dataset.svc);
});

$('svcClose').addEventListener('click', () => $('svcDlg').close());
  $('svcBack').addEventListener('click', () => { try { if (window.mycBack && window.mycBack()) return; } catch (e) { } try { $('svcDlg').close(); } catch (e) { } });

$('svcCalc').addEventListener('click', () => {
  const box = $('svcOut');
  box.textContent = '';
  box.classList.add('show');

  const dt = svcMode === 'age' ? getDP($('dpBirth')) : getDP($('dpSpecial'));
  const fromJdn = jdnOf(dt);

  if (fromJdn > todayJdn()) {
    box.appendChild(el('div', 'svc-line', 'تاریخ انتخابی در آینده است.'));
    return;
  }

  const now = new Date();
  const start = noonDate(fromJdn);
  const ms = now - start;
  const days = Math.floor(ms / 86400000);
  const age = ageYMD(fromJdn, todayJdn());

  const totalSec = Math.floor(ms / 1000);
  const totalMin = Math.floor(totalSec / 60);

  const mk = (k, v) => {
    const row = el('div', 'svc-line');
    row.appendChild(el('span', 'svc-k', k));
    row.appendChild(el('span', 'svc-v', v));
    return row;
  };

  const title = el('div', 'svc-title');
  title.textContent = svcMode === 'age'
    ? 'سن شما'
    : 'گذشته از ' + dateLabel(dt);
  box.appendChild(title);

  if (svcMode === 'age') {
    box.appendChild(mk('سن', fa(age.y) + ' سال و ' + fa(age.m) + ' ماه و ' + fa(age.d) + ' روز'));
  } else {
    box.appendChild(mk('مدت', fa(age.y) + ' سال و ' + fa(age.m) + ' ماه و ' + fa(age.d) + ' روز'));
  }

  box.appendChild(mk('روزها', NUM.format(days) + ' روز'));
  box.appendChild(mk('دقیقه‌ها', NUM.format(totalMin) + ' دقیقه'));
  box.appendChild(mk('ثانیه‌ها', NUM.format(totalSec) + ' ثانیه'));

  if (svcMode === 'age') {
    const leap = isLeapJalali(dt.jy);
    const animal = animalOfYear(dt.jy);

    const info = el('div', 'svc-info');
    info.appendChild(el('div', 'svc-info-t', 'دربارهٔ سال تولد'));
    info.appendChild(el('div', null,
      'سال ' + fa(dt.jy) + (leap ? ' کبیسه بود (۳۶۶ روز).' : ' کبیسه نبود (۳۶۵ روز).')));
    info.appendChild(el('div', null, 'نماد سال در گاه‌شماری ایرانی: ' + animal));
    info.appendChild(el('div', 'svc-small', ANIMAL_DESC[animal] || ''));
    info.appendChild(el('div', 'svc-small', MONTH_NOTE[dt.jm - 1] || ''));
    box.appendChild(info);

    /* ---------- طالع و شخصیت ---------- */
    try {
      var ab = astroBlock(fromJdn);

      if (ab) {
        var ttl = el('div', 'svc-info-t');
        ttl.textContent = 'طالع و شخصیت';
        ttl.style.marginTop = '12px';
        box.appendChild(ttl);
        box.appendChild(ab);
      }

      var nm = (($('astroName') || {}).value || '').trim();
      var mm = (($('astroMother') || {}).value || '').trim();

      if (nm && mm) {
        var r2 = astroByName(nm, mm);

        if (r2) {
          var c = el('div', 'astro-card name-astro');
          c.appendChild(el('div', 'astro-name', 'طالع اسمی: ' + r2.sign.name));
          c.appendChild(el('p', 'astro-p',
            'بر پایهٔ حساب ابجد، عدد نام شما و مادرتان ' + fa(r2.total) +
            ' است و طالع اسمی شما را ' + r2.sign.name + ' نشان می‌دهد.'));

          c.appendChild(el('p', 'astro-p', r2.sign.p1));
          c.appendChild(el('p', 'astro-p', r2.sign.p2));
          box.appendChild(c);
        }
      } else if (nm || mm) {
        var hint = el('div', 'svc-small');
        hint.textContent = 'برای محاسبهٔ طالع اسمی، هم نام خود و هم نام مادر را وارد کن.';
        box.appendChild(hint);
      }
    } catch (e) { }
  } else {
    const info = el('div', 'svc-info');
    info.appendChild(el('div', 'svc-info-t', 'یادآوری'));
    info.appendChild(el('div', 'svc-small',
      'مبنا: ساعت ۱۲ ظهر همان روز. زمان طی‌شده با همین مبنا محاسبه شده است.'));
    box.appendChild(info);
  }
});



/* ---------- مخفی‌کردن دکمهٔ + هنگام خواندن گزارش ---------- */
(function () {
  let t = null;

  const show = () => {
    const f = $('fab');
    if (f) f.classList.remove('hidden-fab');
  };

  const hide = () => {
    const f = $('fab');
    if (f) f.classList.add('hidden-fab');
  };

  document.addEventListener('pointerdown', ev => {
    if (ev.target.closest('#fab')) return;

    t = setTimeout(hide, 320);
  }, { passive: true });

  document.addEventListener('pointerup', () => {
    if (t) { clearTimeout(t); t = null; }
    show();
  }, { passive: true });

  document.addEventListener('pointercancel', () => {
    if (t) { clearTimeout(t); t = null; }
    show();
  }, { passive: true });

  document.addEventListener('scroll', show, { passive: true });
})();


/* ---------- ستارهٔ الزامی: بعد از عنوان، کمی بالاتر ---------- */
(function () {
  const place = (el, star) => {
    // اولین گرهٔ متنیِ خودِ label/legend را پیدا کن و ستاره را بعدش بگذار
    let node = null;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) { node = n; break; }
    }
    if (node) {
      el.insertBefore(star, node.nextSibling);
    } else {
      el.insertBefore(star, el.firstChild);
    }
  };

  document.querySelectorAll('label, legend').forEach(el => {
    let r = el.querySelector('.req');

    if (!r) {
      // ستارهٔ متنی بدون کلاس
      for (const n of Array.from(el.childNodes)) {
        if (n.nodeType === 3 && n.nodeValue && n.nodeValue.indexOf('*') >= 0) {
          n.nodeValue = n.nodeValue.replace('*', '');
          r = document.createElement('span');
          r.className = 'req';
          r.textContent = '*';
          break;
        }
      }
    }

    if (r) place(el, r);
  });
})();


/* ---------- حالت لمس: تک یا دو کلیک ---------- */
function dblTapOn() {
  if (S.d && S.d.settings && S.d.settings.tapMode) return S.d.settings.tapMode !== 'single';
  return false; /* پیش‌فرض: تک کلیک */
}

function onTap(el, fn) {
  if (!el) return;

  let last = 0;

  el.addEventListener('click', ev => {
    if (!dblTapOn()) { fn(ev); return; }

    const now = Date.now();

    if (now - last < 420) {
      last = 0;
      fn(ev);
      return;
    }

    last = now;
    maybeSuggestSingleTap(el);
  });
}


/* ---------- جستجوی پایدار (کیبورد و فوکوس حفظ می‌شود) ---------- */
var SEARCH_CTX = null;
var DATE_PANEL_OPEN = false;

/* متن پرس‌وجوی تاریخ از سه گزینش‌گر: ۱۴۰۴/۵/۱۲ */
function dateParts() {
  const y = $('dsY'), m = $('dsM'), d = $('dsD');
  return {
    y: (y && y.value) ? String(Number(y.value)) : '',
    m: (m && m.value) ? String(Number(m.value)) : '',
    d: (d && d.value) ? String(Number(d.value)) : ''
  };
}

function dateQueryText() {
  const p = dateParts();
  if (!p.y && !p.m && !p.d) return "";

  const mm = p.m || "*";
  const dd = p.d || "*";

  return (p.y || "*") + "/" + mm + "/" + dd;
}

function datePatternLabel() {
  const p = dateParts();
  if (!p.y && !p.m && !p.d) return "";

  const out = [];
  out.push(p.y ? fa(p.y) : 'هر سال');
  out.push(p.m ? MONTHS[Number(p.m) - 1] : 'هر ماه');
  if (p.d) out.push(fa(p.d));

  return out.join(' / ');
}

/* برچسب چیپ تاریخ + وضعیت رنگی آن */
function updateDateChip(fallback) {
  const lbl = $('dsLbl');
  const chip = $('dsOpen');
  if (!lbl) return;

  const q = dateQueryText() || String(fallback || '');

  if (q || datePatternLabel()) {
    lbl.textContent = datePatternLabel() || fa(q);
    if (chip) chip.classList.add('on');
  } else {
    lbl.textContent = 'انتخاب تاریخ';
    if (chip) chip.classList.remove('on');
  }
}

function openDatePanel(open) {
  DATE_PANEL_OPEN = !!open;
  const p = $('dsPanel');
  if (p) p.classList.toggle('hidden', !DATE_PANEL_OPEN);
}

function resetDateSelects() {
  ['dsY', 'dsM', 'dsD'].forEach(id => {
    const s = $(id);
    if (s) s.selectedIndex = 0;
  });
  updateDateChip();
}

/* دکمهٔ «پاک» فقط وقتی چیزی برای پاک کردن هست دیده می‌شود */
function syncSearchClear() {
  const inp = $('searchInput');
  const clr = $('searchClear');
  if (!inp || !clr) return;

  const has = String(inp.value || '').trim().length > 0;
  clr.classList.toggle('on', has);
}

function useSearch(key, placeholder, onChange, fields) {
  const bar = $('searchBar');
  const inp = $('searchInput');
  const sel = $('searchField');

  if (!bar || !inp) return;

  SEARCH_CTX = { key: key, onChange: onChange, fields: fields || [] };

  bar.classList.remove('hidden');

  const isDate = (S.sel[key] || 'all') === 'date';
  const ds = $('dateSearch');
  const panel = $('dsPanel');

  if (ds) ds.classList.toggle('hidden', !isDate);

  inp.readOnly = isDate;
  inp.placeholder = isDate ? 'تاریخی انتخاب نشده' : (placeholder || 'جستجو…');

  if (isDate) {
    if (panel) panel.classList.toggle('hidden', !DATE_PANEL_OPEN);
  } else {
    if (panel) panel.classList.add('hidden');
  }

  if (sel) {
    const list = [{ v: 'all', t: 'همه فیلدها' }].concat(fields || []);
    const sig = list.map(x => x.v).join(',');

    if (sel.dataset.sig !== sig) {
      sel.textContent = '';
      list.forEach(f => {
        const o = document.createElement('option');
        o.value = f.v;
        o.textContent = f.t;
        sel.appendChild(o);
      });
      sel.dataset.sig = sig;
    }

    sel.value = S.sel[key] || 'all';
  }

  const cur = {
    chq: S.chqQuery, tx: S.txQuery, acc: S.accQuery, loan: S.loanQuery, rems: S.remQuery
  }[key] || '';

  const disp = isDate ? (datePatternLabel() || fa(cur)) : cur;
  if (inp.value !== disp) inp.value = disp;

  if (isDate) updateDateChip(cur);
  syncSearchClear();
}

/* انتخاب فیلد → اعمال دوبارهٔ جستجو */
function initSearchField() {
  const sel = $('searchField');
  if (!sel) return;

  sel.addEventListener('change', () => {
    if (!SEARCH_CTX) return;

    const prev = S.sel[SEARCH_CTX.key] || 'all';
    const isDate = sel.value === 'date';
    const wasDate = prev === 'date';

    S.sel[SEARCH_CTX.key] = sel.value;

    const ds = $('dateSearch');
    const inp = $('searchInput');

    if (ds) ds.classList.toggle('hidden', !isDate);
    if (inp) inp.readOnly = isDate;

    if (isDate) {
      if (inp) inp.value = '';
      openDatePanel(false);
      updateDateChip('');
      syncSearchClear();
      SEARCH_CTX.onChange('');
      return;
    }

    openDatePanel(false);

    if (wasDate) {
      if (inp) inp.value = '';
      resetDateSelects();
      syncSearchClear();
      SEARCH_CTX.onChange('');
    } else {
      syncSearchClear();
      SEARCH_CTX.onChange(inp ? inp.value : '');
    }
  });
}

function hideSearch() {
  const bar = $('searchBar');
  if (bar) bar.classList.add('hidden');
  SEARCH_CTX = null;
}

initSearchField();

function initSearchBar() {
  const inp = $('searchInput');
  const clr = $('searchClear');
  if (!inp) return;

  inp.addEventListener('input', () => {
    syncSearchClear();
    if (!SEARCH_CTX) return;
    SEARCH_CTX.onChange(inp.value);
  });

  if (clr) {
    clr.addEventListener('click', () => {
      inp.value = '';
      resetDateSelects();
      openDatePanel(false);
      updateDateChip('');
      syncSearchClear();
      if (SEARCH_CTX) SEARCH_CTX.onChange('');
      inp.focus();
    });
  }

  const dsOpen = $('dsOpen');
  if (dsOpen) {
    dsOpen.addEventListener('click', () => openDatePanel(!DATE_PANEL_OPEN));
  }

  syncSearchClear();
}

initSearchBar();


/* ---------- پالت رنگی ---------- */
const PALETTES = [
  ['standard', 'استاندارد', '#4f46e5', '#7c3aed'],
  ['ocean', 'اقیانوس', '#0e7490', '#0284c7'],
  ['emerald', 'زمرد', '#047857', '#16a34a'],
  ['sunset', 'غروب', '#c2410c', '#f59e0b'],
  ['violet', 'بنفش', '#6d28d9', '#a855f7'],
  ['turquoise', 'فیروزه', '#0f766e', '#06b6d4'],
  ['wine', 'شرابی', '#9f1239', '#e11d48'],
  ['slate', 'خاکستری', '#334155', '#64748b']
];

function applyPalette() {
  const name = (S.d && S.d.settings && S.d.settings.palette) || 'standard';
  document.documentElement.setAttribute('data-palette', name);

  // اگر رنگ‌بندی فصلی روشن باشد، فصل اولویت دارد مگر تم «استاندارد» انتخاب شده باشد
  if (typeof applySeason === 'function') applySeason();
}

function renderPaletteGrid() {
  const box = $('paletteGrid');
  if (!box) return;

  const cur = (S.d && S.d.settings && S.d.settings.palette) || 'standard';
  box.textContent = '';

  for (const [id, label, c1, c2] of PALETTES) {
    const b = el('button', 'pal-swatch' + (cur === id ? ' on' : ''));
    b.type = 'button';
    b.style.background = 'linear-gradient(135deg,' + c1 + ',' + c2 + ')';
    b.appendChild(el('span', null, label));

    b.addEventListener('click', () => {
      S.d.settings.palette = id;
      save();
      applyPalette();
      renderPaletteGrid();
      render();
      toast('تم «' + label + '» انتخاب شد');
    });

    box.appendChild(b);
  }
}

/* ---------- حالت کلیک (تک/دو) ---------- */
function tapMode() {
  return (S.d && S.d.settings && S.d.settings.tapMode) || 'single';
}

function setTapModeUI() {
  const seg = $('tapModeSeg');
  if (!seg) return;

  for (const b of seg.children) {
    b.classList.toggle('on', b.dataset.tap === tapMode());
  }
}

/* پیشنهاد تک‌کلیکی بعد از سه تلاش */
let tapTries = { el: null, n: 0, t: 0 };

function maybeSuggestSingleTap(el) {
  if (tapMode() !== 'double') return;
  if (!S.d || !S.d.settings || S.d.settings.tapHint === false) return;

  const now = Date.now();

  if (tapTries.el !== el || now - tapTries.t > 2600) {
    tapTries = { el: el, n: 0, t: now };
  }

  tapTries.n += 1;
  tapTries.t = now;

  if (tapTries.n >= 3) {
    tapTries = { el: null, n: 0, t: 0 };
    showTapHint();
  }
}

function showTapHint() {
  let dlg = document.getElementById('tapHintDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'tapHintDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 style="text-align:center">یک کلیک کافی باشد؟</h2>' +
      '<p class="hint" style="text-align:center">به نظر می‌رسد چند بار تک‌کلیک کردی. ' +
      'می‌خواهی منوها با یک کلیک باز شوند؟</p>' +
      '<div class="dact" style="flex-direction:column;gap:8px">' +
      '<button type="button" class="primary block" id="tapYes">بله، تک‌کلیک کن</button>' +
      '<button type="button" class="block" id="tapNo">نه، دو کلیک بماند</button>' +
      '<button type="button" class="block" id="tapDont">دیگر پیشنهاد نده</button>' +
      '</div></form>';
    document.body.appendChild(dlg);

    dlg.querySelector('#tapYes').addEventListener('click', () => {
      S.d.settings.tapMode = 'single';
      save(); setTapModeUI(); dlg.close();
      toast('از این به بعد با یک کلیک باز می‌شود');
    });

    dlg.querySelector('#tapNo').addEventListener('click', () => dlg.close());

    dlg.querySelector('#tapDont').addEventListener('click', () => {
      S.d.settings.tapHint = false;
      save();
      const c = $('tapHintChk');
      if (c) c.checked = false;
      dlg.close();
      toast('پیشنهاد غیرفعال شد');
    });
  }

  dlg.showModal();
}



/* ================= نام کاربر ================= */
function userName() {
  return (S.d && S.d.settings && S.d.settings.name) ? String(S.d.settings.name).trim() : '';
}

/* پرسیدن نام در اولین اجرا (اجباری) */
function askName(firstTime) {
  let dlg = document.getElementById('nameDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'nameDlg';
    dlg.className = 'name-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="nm-hero" aria-hidden="true">👋</div>' +
      '<div class="wel-title">به MyC خوش آمدی</div>' +
      '<div class="wel-date">نام خودت را بنویس تا در پیام‌ها با نام تو سلام کنم.</div>' +
      '<input id="nameInput" type="text" maxlength="24" placeholder="نام شما" autocomplete="off" enterkeyhint="done">' +
      '<div class="dact">' +
      '<button type="button" class="primary block" id="nameOk">ذخیره و ادامه</button>' +
      '</div></form>';
    document.body.appendChild(dlg);

    const submitName = () => {
      const inpEl = dlg.querySelector('#nameInput');
      const v = (inpEl.value || '').trim();

      if (v.length < 2) {
        toast('نام را کامل بنویس');
        try { inpEl.focus(); } catch (e) { }
        return;
      }

      /* ابتدا ذخیره، سپس بستن؛ تا هیچ بازرندری پنجره را برنگرداند */
      try { S.d.settings.name = v; save(); } catch (e) { }
      try { dlg.close(); } catch (e) { }
      try { toast('خوش آمدی ' + v + ' جان'); } catch (e) { }
    };

    const ok = dlg.querySelector('#nameOk');

    /* pointerdown: اولین لمس کار کند (بستن کیبورد لمس اول را نمی‌بلعد) */
    ok.addEventListener('pointerdown', function (ev) {
      try { ev.preventDefault(); } catch (e) { }
      submitName();
    });

    ok.addEventListener('click', function (ev) {
      /* اگر pointerdown اجرا نشده باشد (پشتیبانی قدیمی) */
      try { ev.preventDefault(); } catch (e) { }
      if (!dlg.open) return;
      submitName();
    });

    const inpEl = dlg.querySelector('#nameInput');
    inpEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); submitName(); }
    });
  }

  /* اگر پنجره از قبل باز است، همان را جلو بیاور (تکرار جلوگیری شود) */
  if (dlg.open) {
    try { dlg.focus(); } catch (e) { }
    return;
  }

  const inp = dlg.querySelector('#nameInput');
  inp.value = userName();

  dlg.showModal();
  setTimeout(() => { try { inp.focus(); } catch (e) { } }, 220);
}

/* ================= پیام خوش‌آمد ================= */
function welcomeItems() {
  const t = todayJdn();
  const list = [];

  for (const c of (S.d.cheques || [])) {
    if (c.status === 'cleared' || c.status === 'bounced' || c.status === 'void') continue;
    const d = jdnOf(c) - t;
    if (d < 0 || d > 1) continue;
    list.push({
      kind: 'cheque',
      jdn: jdnOf(c),
      d: d,
      title: (c.kind === 'in' ? 'چک دریافتی' : 'چک صادره') + ' — ' + (c.party || ''),
      amount: c.amount,
      ref: c
    });
  }

  for (const l of (S.d.loans || [])) {
    for (const inst of (l.installments || [])) {
      if (inst.paid) continue;
      const d = jdnOf(inst) - t;
      if (d < 0 || d > 1) continue;
      list.push({
        kind: 'loan',
        jdn: jdnOf(inst),
        d: d,
        title: 'قسط ' + l.title,
        amount: inst.amount,
        ref: l
      });
    }
  }

  return list.sort((a, b) => a.d - b.d);
}

function showWelcome() {
  if (!S.d || !S.d.settings) return;
  if (S.d.settings.welcome === false) return;

  const items = welcomeItems();
  if (!items.length) return;

  const dlg = $('welcomeDlg');
  if (!dlg) return;

  const nm = userName();
  const nmEl = $('welName');
  if (nmEl) nmEl.textContent = nm ? (nm + ' جان 👋') : '👋';

  const j = d2j(todayJdn());
  $('welDate').textContent = WEEK_NAMES[weekIndex(todayJdn())] + ' • ' + fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy);

  const box = $('welList');
  box.textContent = '';

  for (const it of items.slice(0, 6)) {
    const row = el('div', 'wel-item ' + (it.d === 0 ? 'today' : 'tomorrow'));
    const dot = el('span', 'wel-dot', it.d === 0 ? 'امروز' : 'فردا');
    const t = el('div', 'wel-t', it.title);
    const a = el('div', 'wel-a', NUM.format(it.amount));
    row.append(dot, t, a);
    box.appendChild(row);
  }

  $('welShow').onclick = () => {
    dlg.close();
    S.tab = 'obl';
    S.oblTab = items[0].kind === 'cheque' ? 'cheques' : 'loans';
    render();
  };

  $('welClose').onclick = () => dlg.close();

  dlg.showModal();
}

/* ================= فلش‌های اسکرول ================= */
function scrollHost() {
  const v = $('view');
  if (v && v.scrollHeight > v.clientHeight + 40) return v;
  return document.scrollingElement || document.documentElement;
}

function updateScrollNav() {
  const nav = $('scrollNav');
  if (!nav) return;

  if (!S.d || !S.d.settings || S.d.settings.scrollHint === false) {
    nav.classList.add('hidden');
    return;
  }

  const host = scrollHost();
  const top = host.scrollTop || window.scrollY || 0;
  const max = (host.scrollHeight - host.clientHeight) || 1;

  const canUp = top > 20;
  const canDown = top < max - 20;

  $('scrollUp').classList.toggle('hidden', !canUp);
  $('scrollDown').classList.toggle('hidden', !canDown);

  nav.classList.toggle('hidden', !(canUp || canDown));
}

function bindScrollNav() {
  const up = $('scrollUp');
  const down = $('scrollDown');
  if (!up || !down) return;

  const host = () => scrollHost();

  up.addEventListener('click', () => {
    const h2 = host();
    (h2 === document.documentElement ? window : h2).scrollBy({ top: -420, behavior: 'smooth' });
    setTimeout(updateScrollNav, 450);
  });

  down.addEventListener('click', () => {
    const h2 = host();
    (h2 === document.documentElement ? window : h2).scrollBy({ top: 420, behavior: 'smooth' });
    setTimeout(updateScrollNav, 450);
  });

  const onScroll = () => updateScrollNav();

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });

  const v = $('view');
  if (v) v.addEventListener('scroll', onScroll, { passive: true });

  const dlg = $('dateDlg');
  if (dlg) {
    const f = dlg.querySelector('form');
    if (f) f.addEventListener('scroll', onScroll, { passive: true });
  }

  setInterval(onScroll, 1200);
}

/* ================= جستجوی تاریخ ================= */
function buildDateSearch() {
  const y = $('dsY'), m = $('dsM'), d = $('dsD');
  if (!y || !m || !d) return;

  const now = todayJalali().jy;

  y.textContent = '';
  y.add(new Option('سال: همه', ''));
  for (let i = now + 1; i >= now - 30; i--) y.add(new Option(fa(i), String(i)));

  m.textContent = '';
  m.add(new Option('ماه: همه', ''));
  MONTHS.forEach((n, i) => m.add(new Option(n, String(i + 1))));

  const fill = () => {
    const yv = Number(y.value || 0);
    const mv = Number(m.value || 0);

    d.textContent = '';
    d.add(new Option('روز: همه', ''));

    const len = (yv && mv) ? monthLen(yv, mv) : 31;
    for (let i = 1; i <= len; i++) d.add(new Option(fa(i), String(i)));
  };

  fill();
  y.onchange = () => { fill(); applyDateSearch(); };
  m.onchange = () => { fill(); applyDateSearch(); };
  d.onchange = applyDateSearch;

  const today = $('dsToday');
  if (today) {
    today.onclick = () => {
      const j = todayJalali();
      y.value = String(j.jy);
      fill();
      m.value = String(j.jm);
      fill();
      d.value = String(j.jd);
      applyDateSearch();
    };
  }
}

function applyDateSearch() {
  if (!SEARCH_CTX) return;

  const q = dateQueryText();
  const inp = $('searchInput');

  if (inp) inp.value = q ? (datePatternLabel() || fa(q)) : '';

  updateDateChip('');
  syncSearchClear();

  SEARCH_CTX.onChange(q);

  /* تاریخ کامل شد؟ پنل را ببند تا جای بیشتری باز شود */
  if (q && q.indexOf('*') < 0) openDatePanel(false);
}

/* ---------- رنگ نوار سیستم (دکمه‌های پایین) ---------- */
function syncSystemBars() {
  try {

    var cs = getComputedStyle(document.documentElement);
    var brand = (cs.getPropertyValue('--brand') || '#4f46e5').trim();
    var bg = (cs.getPropertyValue('--bg') || '#f5f6fa').trim();
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';

    /* تم روشن: نوار بنفش با آیکن سفید
       تم شب: نوار خیلی تیره با آیکن روشن */
    var barColor = dark ? '#0d1017' : brand;

    if (window.AndroidAqsat && AndroidAqsat.setBars) {
      try { AndroidAqsat.setBars(barColor, false); } catch (e) { }
    }

    /* متاتگ رنگ نوار برای مرورگر/وب‌ویوهای قدیمی */
    try {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.appendChild(meta);
      }
      meta.content = barColor;
    } catch (e) { }
  } catch (e) { }
}

bindScrollNav();
buildDateSearch();
updateScrollNav();

/* ---------- اندازهٔ فونت ---------- */
function applyFontScale() {
  const v = clamp(parseInt(S.d.settings.fontScale, 10) || 5, 1, 10);
  const zoom = 0.86 + (v - 1) * (0.42 / 9);
  document.documentElement.style.zoom = zoom.toFixed(3);
}

/* ---------- ۸) رندر ---------- */
const view = $('view');

function render() {
  /* کلاس تب روی body برای قواعد نمایش عناصر شناور */
  try {
    if (!window.__tabClassSet) window.__tabClassSet = true;
    ['home','tx','obl','notes','report'].forEach(function (t) { document.body.classList.remove('tab-' + t); });
    document.body.classList.add('tab-' + (S.tab || 'home'));
  } catch (e) { }

  /* اگر صفحه/زیرصفحه عوض شده باشد، از بالای صفحه شروع می‌کنیم؛
     وگرنه موقعیت اسکرول حفظ می‌شود تا صفحه نپرد */
  var key = (S.tab || '') + '|' + (S.oblTab || '') + '|' + (S.detailLoan ? '1' : '0');
  var isNav = (key !== window.__lastPageKey);
  window.__lastPageKey = key;

  var sy = 0, st = 0, bs = 0;
  try {
    sy = window.scrollY || document.documentElement.scrollTop || 0;
    st = view ? (view.scrollTop || 0) : 0;
    bs = document.body ? (document.body.scrollTop || 0) : 0;
  } catch (e) { }

  /* بازگشت هوشمند: اگر استک ناوبری مقصد اسکرول داده، همان را بازگردان */
  try {
    var pend = window.__mycPendingScroll;
    if (pend) {
      window.__mycPendingScroll = null;
      isNav = false;
      sy = pend.w || 0;
      st = pend.v || 0;
      bs = pend.b || 0;
    }
  } catch (e) { }

  try { renderCore(); } finally { restoreSearchFocus(); }

  try {
    if (isNav) {
      window.scrollTo(0, 0);
      if (view) view.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    } else {
      if (sy > 0) window.scrollTo(0, sy);
      if (st > 0 && view) view.scrollTop = st;
      if (bs > 0 && document.body) document.body.scrollTop = bs;
    }
  } catch (e) { }

  setTimeout(function () { try { updateScrollNav(); } catch (e) { } }, 60);
  /* ابرها: چرخهٔ تصادفی فقط در صفحهٔ خانه و نمای پویا */
  try {
    if (S.tab === 'home' && dynamicCalOn()) startCloudCycle(); else stopCloudCycle();
    try { applySunVars(); } catch (e) { }
  } catch (e) { }
}

function renderCore() {
  hideSearch();

  try {
    const fab = $('fab');
    if (fab) fab.style.display = (S.tab === 'report') ? 'none' : '';
  } catch (e) { /* */ }
  if (S.tab === 'home') renderHome();
  else if (S.tab === 'tx') renderTx();
  else if (S.tab === 'obl') renderObl();
  else if (S.tab === 'notes') renderNotes();
  else renderReport();

  for (const b of $('nav').children) b.classList.toggle('on', b.dataset.tab === S.tab);
  updateFloatNav();
  scheduleNotifications();
}

function updateFloatNav() {
  const home = $('fnHome');
  if (!home) return;
  if (!home) return;
  home.style.opacity = (S.tab === 'home' && !S.detailLoan) ? '.45' : '1';
}

function ringRow(label, cls, count) {
  const wrap = el('button', 'ring ' + cls);
  wrap.type = 'button';

  const circle = el('span', 'ring-circle');
  const hole = el('span', 'ring-hole');
  circle.appendChild(hole);

  if (typeof count === 'number') {
    const cnt = el('span', 'ring-count', count > 0 ? fa(count) : '');
    circle.appendChild(cnt);
  }

  const lbl = el('span', 'ring-label', label);

  wrap.append(circle, lbl);

  return { wrap: wrap, circle: circle, lbl: lbl, count: count };
}

let currentRingBucket = 'today';

function closeRing() {
  if ($('ringDlg').open) $('ringDlg').close();
  $('ringOverlay').classList.add('hidden');
}

$('ringOverlay').addEventListener('click', closeRing);
$('ringClose').addEventListener('click', closeRing);

function dueRow(x, withActs) {
  const row = el('div', 'item');
  const ico = el('div', 'ico ' + (x.kind === 'cheque' ? 'chq' : x.kind === 'loan' ? 'loan' : 'acc'),
    x.kind === 'cheque' ? '🧾' : x.kind === 'loan' ? '📄' : '👤');
  const main = el('div', 'main');
  const t = el('div', 't', x.kind === 'loan' ? x.loan.title : x.kind === 'cheque' ? x.cheque.party : x.account.name);
  const m = el('div', 'm');
  m.appendChild(el('span', null, dateLabel(x.date)));
  const pill = el('span', 'pill ' + (x.days < 0 ? 'late' : x.days <= 3 ? 'due' : 'ok'), daysLabel(x.days));
  m.appendChild(pill);
  m.appendChild(el('span', null, x.label));
  main.append(t, m);
  const amt = el('div', 'amt', NUM.format(x.amount));
  amt.appendChild(el('small', null, ' تومان'));
  const acts = el('div', 'rowacts');

  const bSeen = el('button', 'mini', '✓');
  bSeen.title = 'دیده شد';
  bSeen.addEventListener('click', ev => {
    ev.stopPropagation();
    markSeen(x);
    if ($('ringDlg').open) closeRing();
    toast('این مورد دیگر اعلان نمی‌دهد');
  });

  S.d.settings.muted = S.d.settings.muted || {};
  const mutedNow = !!S.d.settings.muted[baseIdOf(x)];

  const bMute = el('button', 'mini' + (mutedNow ? ' off' : ''), mutedNow ? '🔔' : '🔕');
  bMute.title = mutedNow ? 'روشن کردن اعلان' : 'خاموش کردن اعلان';
  bMute.addEventListener('click', ev => {
    ev.stopPropagation();

    const key = baseIdOf(x);
    if (S.d.settings.muted[key]) {
      delete S.d.settings.muted[key];
      toast('اعلان این مورد روشن شد');
    } else {
      S.d.settings.muted[key] = 1;
      toast('اعلان این مورد خاموش شد');
    }

    save();
    scheduleNotifications();

    if ($('ringDlg').open) openRing(currentRingBucket);
  });

  if (withActs) {
    acts.append(bSeen, bMute);
    main.appendChild(acts);
  }
  row.append(ico, main, amt);

  row.addEventListener('click', () => {
    closeRing();
    markSeen(x);
    if (x.kind === 'loan') { S.tab = 'obl'; S.oblTab = 'loans'; S.detailLoan = x.loan.id; render(); }
    else if (x.kind === 'cheque') { S.tab = 'obl'; S.oblTab = 'cheques'; render(); openCheque(x.cheque); }
    else { S.tab = 'obl'; S.oblTab = 'accounts'; render(); openAccount(x.account); }
  });
  return row;
}

function renderHome() {
  view.textContent = '';

  view.appendChild(buildDateCard());

  /* کارت اوقات شرعی — بالای دایره‌ها و زیر دکمه‌های فال/قرآن */
  try {
    if (window.MYC_PRAYER && typeof window.MYC_PRAYER.card === 'function') {
      var prCard = window.MYC_PRAYER.card();
      if (prCard) view.appendChild(prCard);
    }
  } catch (e) { }

  view.appendChild(buildRings());

  const occCard = buildTodayOccCard();
  if (occCard) view.appendChild(occCard);

  view.appendChild(buildEventsMenu());

  const t = effToday();

  view.appendChild(buildTodayCard());
}

function renderTx() {
  useSearch('tx', 'جستجو در تراکنش‌ها…', v => { S.txQuery = v; S.txPage = 0; render(); }, [
    { v: 'cat', t: 'موضوع / دسته' },
    { v: 'note', t: 'توضیحات' },
    { v: 'amount', t: 'مبلغ' },
    { v: 'date', t: 'تاریخ' },
    { v: 'kind', t: 'نوع (درآمد/هزینه)' }
  ]);
  view.textContent = '';

  view.appendChild(listTools({
    segs: [['all', 'همه'], ['expense', 'هزینه‌ها'], ['income', 'درآمدها']],
    value: S.txFilter,
    onSeg: v => { S.txFilter = v; S.txPage = 0; render(); },
    sorts: [['date', 'تاریخ'], ['amount', 'مبلغ'], ['cat', 'نام']],
    sort: S.txSort,
    dir: S.txDir,
    onSort: v => { S.txSort = v; S.txPage = 0; render(); },
    onDir: () => { S.txDir = -S.txDir; render(); },
    search: false,
    range: rangeChips('tx', S.txRange)
  }));

  const now = todayJalali();
  const mk = monthKey(now);
  let inc = 0, exp = 0;
  for (const x of S.d.tx) {
    if (monthKey(x) !== mk) continue;
    if (x.type === 'income') inc += x.amount; else exp += x.amount;
  }

  const stats = el('div', 'stats');
  const s1 = el('div', 'stat');
  s1.append(el('div', 'k', 'درآمد ماه'), el('div', 'v green', NUM.format(inc)));
  const s2 = el('div', 'stat');
  s2.append(el('div', 'k', 'هزینهٔ ماه'), el('div', 'v red', NUM.format(exp)));
  const s3 = el('div', 'stat');
  s3.append(el('div', 'k', 'مانده'), el('div', 'v ' + (inc - exp >= 0 ? 'green' : 'red'), NUM.format(inc - exp)));
  stats.append(s1, s2, s3);
  view.appendChild(stats);

  try {
    var cap = el('div', 'stats-cap', 'کارت‌ها همیشه مربوط به ماه جاری‌اند (مستقل از فیلتر زمانی)');
    view.appendChild(cap);
  } catch (e) { }

  let items = S.d.tx.slice();

  if (S.txFilter !== 'all') items = items.filter(x => x.type === S.txFilter);

  const txR = rangeOf(S.txRange, S.txCustom);
  items = items.filter(x => inRangeJ(jdnOf(x), txR));

  if (S.txQuery && S.txQuery.trim()) {
    items = items.filter(x => {
      const map = {
        cat: x.cat, note: x.note, amount: x.amount,
        date: jDateStr(x) + ' ' + dateLabel(x),
        kind: x.type === 'income' ? 'درآمد' : 'هزینه'
      };
      const selKey = S.sel.tx || 'all';
      const vals = selKey === 'all' ? Object.values(map) : [map[selKey]];
      return qMatch(S.txQuery, vals);
    });
  }

  const catKey = x => String(x.cat || '');

  items = items.map(function (x, i) { return { x: x, i: i }; });

  items = items.sort(function (a, b) {
    var d = 0;
    if (S.txSort === 'amount') d = (a.x.amount - b.x.amount) * S.txDir;
    else if (S.txSort === 'cat') d = catKey(a.x).localeCompare(catKey(b.x), 'fa') * S.txDir;
    else d = (jdnOf(a.x) - jdnOf(b.x)) * S.txDir;

    if (d !== 0) return d;
    return a.i - b.i;   /* ترتیب پایدار برای مقادیر مساوی */
  }).map(function (o) { return o.x; });

  view.appendChild(listSum(items.length, 'فقره'));

  if (!items.length) {
    const e = el('div', 'empty');
    const hasAny = (S.d.tx || []).length > 0;
    const hasQuery = !!(S.txQuery && S.txQuery.trim());

    if (!hasAny) {
      e.innerHTML = '<b>هنوز تراکنشی ثبت نکرده‌ای</b>با دکمهٔ + اولین هزینه یا درآمد را ثبت کن.';
    } else if (hasQuery) {
      e.innerHTML = '<b>نتیجه‌ای برای این جست‌وجو نیست</b>عبارت را عوض کن یا پاک کن.';
    } else {
      e.innerHTML = '<b>تراکنشی با این فیلتر نیست</b>نوع تراکنش یا بازهٔ زمانی را عوض کن.';
    }

    view.appendChild(e);
    return;
  }

  const PAGE = 60;
  const shown = Math.min(items.length, ((S.txPage || 0) + 1) * PAGE);

  let lastDay = null;
  let container = null;
  for (const x of items.slice(0, shown)) {
    const key = jdnOf(x);
    if (key !== lastDay) {
      lastDay = key;
      const h = el('div', 'mhead');
      h.append(el('span', null, dateLabel(x)), el('span', null, daysLabel(key - todayJdn())));
      view.appendChild(h);

      container = el('div', 'list');
      view.appendChild(container);
    }
    container.appendChild(txRow(x));
  }

  if (items.length > shown) {
    const more = el('button', 'btn block', 'نمایش بیشتر (' + fa(items.length - shown) + ' فقره)');
    more.type = 'button';
    more.style.marginTop = '10px';
    more.addEventListener('click', function () {
      S.txPage = (S.txPage || 0) + 1;
      render();
    });
    view.appendChild(more);
  }
}

function txRow(x) {
  const row = el('div', 'item');
  const isIn = x.type === 'income';
  const ico = el('div', 'ico arrow ' + (isIn ? 'green' : 'red'));
  ico.appendChild(arrowSvg(isIn));
  const main = el('div', 'main');
  const t = el('div', 't', x.cat + (x.note ? ' — ' + x.note : ''));
  const m = el('div', 'm');
  m.appendChild(el('span', null, fa(x.jd) + ' ' + MONTHS[x.jm - 1]));
  main.append(t, m);
  const amt = el('div', 'amt ' + (x.type === 'income' ? 'green' : 'red'), (x.type === 'income' ? '+' : '−') + NUM.format(x.amount));
  amt.dir = 'ltr';
  amt.style.textAlign = 'left';
  row.append(ico, main, amt);
  row.addEventListener('click', () => openTx(x));
  return row;
}

/* آیکن‌های منوی تعهدات */
const OBL_ICO = {
  cheques: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3 10h18"/><path d="M6.6 14.6h4.2"/></svg>',
  loans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="5" width="17.2" height="15.4" rx="3"/><path d="M8 3.2v3.6M16 3.2v3.6M3.4 10.2h17.2"/><path d="M8.2 14.3h3.1"/></svg>',
  accounts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.2v15.6"/><path d="M6.4 7.4h11.2"/><path d="M6.4 7.4 2.9 14.4h7z"/><path d="M17.6 7.4l-3.5 7h7z"/></svg>',
  rems: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 16.4V11a6 6 0 1 0-12 0v5.4L4.4 19h15.2z"/><path d="M9.9 21.4a2.3 2.3 0 0 0 4.2 0"/></svg>'
};

function renderObl() {
  view.textContent = '';

  if (S.detailLoan) { renderLoanDetail(); return; }

  const seg = el('div', 'seg obl-menu');
  const defs = [
    ['cheques', 'چک‌ها'],
    ['loans', 'اقساط'],
    ['accounts', 'طلب و بدهی'],
    ['rems', 'یادآوری‌ها']
  ];

  for (const [k, lbl] of defs) {
    const b = el('button', S.oblTab === k ? 'on' : '');
    b.type = 'button';

    const ico = el('span', 'oi');
    ico.innerHTML = OBL_ICO[k] || '';

    b.appendChild(ico);
    b.appendChild(el('span', 'ol', lbl));

    b.addEventListener('click', () => { S.oblTab = k; render(); });
    seg.appendChild(b);
  }

  view.appendChild(seg);

  /* دکمهٔ «یادآوری‌ها» همان‌جا در رندر ساخته می‌شود تا بعداً
     به‌صورت تأخیری اضافه نشود و صفحه بپرد */
  if (S.oblTab === 'rems') {
    const rl = el('button', 'btn rem-list-btn', 'یادآوری‌ها');
    rl.type = 'button';
    rl.id = 'remListBtn';
    rl.addEventListener('click', function (ev) {
      ev.preventDefault();
      try {
        if (typeof window.openRemList === 'function') window.openRemList();
        else toast('این بخش آماده نشده');
      } catch (e) { }
    });
    view.appendChild(rl);
  }

  if (S.oblTab === 'loans') renderLoans();
  else if (S.oblTab === 'accounts') renderAccounts();
  else if (S.oblTab === 'rems') renderReminders();
  else renderCheques();
}


/* ================= یادآوری‌ها ================= */
function renderReminders() {
  const t = todayJdn();

  const all = (S.d.reminders || []).slice().sort((a, b) => jdnOf(a) - jdnOf(b));

  /* فیلتر جستجو بر اساس فیلد انتخاب‌شده */
  var fld = (S.sel && S.sel.rems) ? S.sel.rems : 'all';
  var q = String(S.remQuery || '').trim();

  var match = function (r) {
    if (fld === 'all') return true;

    if (fld === 'date') {
      if (!q) return true;
      return (typeof qMatch === 'function') ? qMatch(q, [jDateStr(r)]) : jDateStr(r).indexOf(q) >= 0;
    }

    if (!q) return true;

    var pool = [];
    if (fld === 'title') pool = [r.title || ''];
    else if (fld === 'note') pool = [r.note || ''];
    else pool = [r.title || '', r.note || '', jDateStr(r)];

    return (typeof qMatch === 'function') ? qMatch(q, pool) : pool.join(' ').indexOf(q) >= 0;
  };

  const future = all.filter(r => jdnOf(r) >= t && match(r));

  const past = all.filter(r => jdnOf(r) < t && match(r)).reverse();

  const tools = el('div', 'row-btns');
  tools.style.margin = '0 0 10px';

  const addBtn = el('button', 'btn primary', '+ یادآوری جدید');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => openRem(null));

  tools.appendChild(addBtn);
  view.appendChild(tools);

  const sum = el('div', 'listsum');
  sum.appendChild(el('b', null, fa(future.length)));
  sum.appendChild(document.createTextNode(' یادآوری پیش رو'));
  view.appendChild(sum);

  if (!future.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>یادآوری پیش رو نداری</b>با دکمهٔ بالا یکی بساز.';
    view.appendChild(e);
  }

  const list = el('div', 'list');

  future.forEach(r => {
    const d = jdnOf(r) - t;

    const row = el('div', 'item');
    const ico = el('div', 'ico', '⏰');

    const main = el('div', 'main');
    main.appendChild(el('div', 't', r.title || 'یادآوری'));

    const m = el('div', 'm');
    m.appendChild(el('span', null, dateLabel(r)));
    m.appendChild(el('span', 'pill ' + (d === 0 ? 'late' : d <= 3 ? 'info' : 'ok'),
      d === 0 ? 'امروز' : (fa(d) + ' روز مانده')));
    if (r.note) m.appendChild(el('span', null, r.note));
    main.appendChild(m);

    row.append(ico, main);
    row.addEventListener('click', () => openRem(r));
    list.appendChild(row);
  });

  if (future.length) view.appendChild(list);

  if (past.length) {
    const h = el('div', 'mhead');
    h.style.marginTop = '12px';
    h.appendChild(el('span', null, 'گذشته'));
    view.appendChild(h);

    const ol = el('div', 'list');

    past.slice(0, 20).forEach(r => {
      const row = el('div', 'item');
      const ico = el('div', 'ico', '🗓');
      const main = el('div', 'main');
      main.appendChild(el('div', 't', r.title || 'یادآوری'));
      const m = el('div', 'm');
      m.appendChild(el('span', null, dateLabel(r)));
      main.appendChild(m);

      row.append(ico, main);
      row.style.opacity = '.6';
      row.addEventListener('click', () => openRem(r));
      ol.appendChild(row);
    });

    view.appendChild(ol);
  }

  /* جستجو */
  useSearch('rems', 'جستجوی یادآوری…', v => { S.remQuery = v; render(); }, [
    { v: 'title', t: 'عنوان' },
    { v: 'note', t: 'توضیح' },
    { v: 'date', t: 'تاریخ' }
  ]);
}

function renderLoans() {
  useSearch('loan', 'جستجو در اقساط…', v => { S.loanQuery = v; render(); }, [
    { v: 'title', t: 'نام قسط/وام' },
    { v: 'bank', t: 'بانک' },
    { v: 'amount', t: 'مبلغ' },
    { v: 'date', t: 'تاریخ قسط' }
  ]);
  view.appendChild(listTools({
    sorts: [['date', 'تاریخ شروع'], ['amount', 'مبلغ'], ['end', 'تاریخ پایان'], ['bank', 'بانک']],
    sort: S.loanSort,
    dir: S.loanDir,
    onSort: v => { S.loanSort = v; S.loanPage = 0; render(); },
    onDir: () => { S.loanDir = -S.loanDir; render(); },
    toggle: true,
    toggleLabel: 'فقط قسط/وام‌های تسویه‌شده',
    toggleValue: S.loanSettled,
    onToggle: v => { S.loanSettled = v; render(); },
    search: false,
    range: rangeChips('loan', S.loanRange)
  }));

  if (!S.d.loans.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>قسط/وامی ثبت نشده</b>با دکمهٔ + اولین قسط/وام را بساز.';
    view.appendChild(e);
    return;
  }
  let loans = S.d.loans.slice();

  if (S.loanQuery && S.loanQuery.trim()) {
    loans = loans.filter(l => qMatch(S.loanQuery, [
      l.title, l.note, l.bank,
      (l.installments || []).reduce((s2, i) => s2 + i.amount, 0),
      (l.installments || []).map(i => jDateStr(i)).join(' ')
    ]));
  }

  const info = l => {
    const inst = l.installments || [];
    const startJ = inst.length ? Math.min.apply(null, inst.map(jdnOf)) : 0;
    const endJ = inst.length ? Math.max.apply(null, inst.map(jdnOf)) : 0;
    const totalAmt = inst.reduce((s2, i) => s2 + i.amount, 0);
    const settled = inst.length > 0 && inst.every(i => i.paid);
    const bank = (l.bank || l.note || "").trim();
    return { startJ: startJ, endJ: endJ, totalAmt: totalAmt, settled: settled, bank: bank };
  };

  if (S.loanSettled) loans = loans.filter(l => info(l).settled);

  const loanR = rangeOf(S.loanRange, S.loanCustom);
  if (loanR.mode !== 'all') loans = loans.filter(l => inRangeJ(info(l).startJ, loanR) || inRangeJ(info(l).endJ, loanR));

  if (S.loanSort === "amount") loans.sort(sortBy(S.loanDir, l => info(l).totalAmt));
  else if (S.loanSort === "end") loans.sort(sortBy(S.loanDir, l => info(l).endJ));
  else if (S.loanSort === "bank") loans.sort((a, b) => (String(info(a).bank).localeCompare(String(info(b).bank), 'fa') * S.loanDir));
  else loans.sort(sortBy(S.loanDir, l => info(l).startJ));

  const __pageSize = 40;
  const __shown = Math.min(loans.length, ((S.loanPage || 0) + 1) * __pageSize);

  view.appendChild(listSum(loans.length, 'قسط/وام'));

  if (!loans.length) {
    const e = el("div", "empty");
    e.innerHTML = "<b>قسط/وامی با این فیلتر نیست</b>فیلتر یا مرتب‌سازی را عوض کن.";
    view.appendChild(e);
    return;
  }

  for (const loan of loans.slice(0, __shown)) {
    const total = loan.installments.length;
    const paid = loan.installments.filter(i => i.paid);
    const remain = loan.installments.filter(i => !i.paid).reduce((s, i) => s + i.amount, 0);
    const next = loan.installments.filter(i => !i.paid).sort((a, b) => jdnOf(a) - jdnOf(b))[0];

    const paidAmt = paid.reduce((s2, i) => s2 + i.amount, 0);
    const pct = total ? Math.round(paidAmt / Math.max(1, paidAmt + remain) * 100) : 0;
    const settled = total > 0 && paid.length === total;

    const card = el('article', 'loan-card' + (settled ? ' settled' : ''));

    /* سرصفحه: آیکون + عنوان + شمارنده */
    const top = el('div', 'lc-top');

    const ico = el('span', 'lc-ico', settled ? '✅' : '🏦');

    const tx = el('div', 'lc-tx');
    tx.appendChild(el('b', 'lc-title', loan.title || 'قسط/وام'));

    const sub = el('i', 'lc-sub',
      'هر قسط ' + money(loan.defaultAmount || (loan.installments[0] ? loan.installments[0].amount : 0)) +
      (loan.note ? ' · ' + loan.note : ''));
    tx.appendChild(sub);

    const badge = el('span', 'lc-badge', fa(paid.length) + ' از ' + fa(total));

    top.append(ico, tx, badge);
    card.appendChild(top);

    /* مبلغ مانده */
    const amt = el('div', 'lc-amount');
    amt.appendChild(el('span', null, settled ? 'تسویه شد' : 'مانده'));
    const big = el('b');
    big.textContent = NUM.format(Math.round(remain || 0));
    const unit = el('em', null, 'تومان');
    big.appendChild(unit);
    amt.appendChild(big);
    card.appendChild(amt);

    /* نوار پیشرفت */
    const prog = el('div', 'lc-progress');
    const track = el('div', 'lc-track');
    const fill = el('i');
    fill.style.width = '0%';
    track.appendChild(fill);
    prog.appendChild(track);

    const pm = el('div', 'lc-prog-meta');
    pm.appendChild(el('span', null, fa(pct) + '٪ پرداخت‌شده'));
    pm.appendChild(el('span', null, settled ? 'همهٔ اقساط پرداخت شد' : (fa(total - paid.length) + ' قسط مانده')));
    prog.appendChild(pm);

    card.appendChild(prog);
    requestAnimationFrame(function () { fill.style.width = Math.max(2, pct) + '%'; });

    /* پاصفحه: قسط بعدی */
    const foot = el('div', 'lc-foot');
    const nx = el('span', 'lc-next');

    if (next) {
      var dleft = jdnOf(next) - effToday();
      var lab = dleft < 0 ? (fa(Math.abs(dleft)) + ' روز گذشته') :
        (dleft === 0 ? 'امروز' : (dleft === 1 ? 'فردا' : (fa(dleft) + ' روز مانده')));

      nx.appendChild(document.createTextNode((dleft < 0 ? 'معوق‌ترین قسط: ' : 'قسط بعدی: ') + dateLabel(next) + ' '));
      var em = el('em', null, '· ' + lab);
      if (dleft < 0) em.classList.add('late');
      nx.appendChild(em);
    } else {
      nx.textContent = 'قسط بعدی ندارد — همه پرداخت شده';
    }

    foot.append(nx, el('span', 'lc-go', '‹'));
    card.appendChild(foot);

    card.addEventListener('click', () => {
      try { S.loanListOrigin = MYC_ORIGIN.capture(); } catch (e) { }
      S.detailLoan = loan.id;
      render();
    });
    view.appendChild(card);
  }

  if (loans.length > __shown) {
    const more = el('button', 'btn block', 'نمایش بیشتر (' + fa(loans.length - __shown) + ' وام)');
    more.type = 'button';
    more.style.marginTop = '10px';
    more.addEventListener('click', function () {
      S.loanPage = (S.loanPage || 0) + 1;
      render();
    });
    view.appendChild(more);
  }
}

function renderLoanDetail() {
  const loan = S.d.loans.find(l => l.id === S.detailLoan);
  if (!loan) { S.detailLoan = null; render(); return; }

  const head = el('div', 'mhead');
  const back = el('button', 'btn ghost', 'بازگشت');
  back.style.padding = '4px 10px';
  back.style.fontSize = '11px';
  back.addEventListener('click', () => {
    var __lo = S.loanListOrigin;
    S.loanListOrigin = null;
    S.detailLoan = null;
    /* بازگشت به نقطهٔ مبدأ با همان اسکرول (بدون پرش) */
    try {
      if (__lo && window.MYC_ORIGIN && MYC_ORIGIN.restore) { MYC_ORIGIN.restore(__lo); return; }
    } catch (e) { }
    render();
  });
  head.append(back, el('span', null, loan.title));
  view.appendChild(head);

  const paid = loan.installments.filter(i => i.paid).length;
  const remain = loan.installments.filter(i => !i.paid).reduce((s, i) => s + i.amount, 0);

  const st = el('div', 'stats');
  const s1 = el('div', 'stat');
  s1.append(el('div', 'k', 'پرداخت‌شده'), el('div', 'v', fa(paid) + '/' + fa(loan.installments.length)));
  const s2 = el('div', 'stat');
  s2.append(el('div', 'k', 'مانده'), el('div', 'v red', NUM.format(remain)));
  const s3 = el('div', 'stat');
  s3.append(el('div', 'k', 'هر قسط'), el('div', 'v', NUM.format(loan.defaultAmount)));
  st.append(s1, s2, s3);
  view.appendChild(st);

  /* نمودار میله‌ای: پرداخت‌شده (سبز) و روزهای مانده تا قسط بعد (قرمز) */
  const total = loan.installments.length || 1;
  const nextUnpaid = loan.installments
    .filter(i => !i.paid)
    .sort((a, b) => jdnOf(a) - jdnOf(b))[0];
  const daysLeft = nextUnpaid ? Math.max(0, jdnOf(nextUnpaid) - effToday()) : 0;

  const barsCard = el('div', 'card pad');
  const bh = el('div', 'mhead');
  bh.style.margin = '0 0 8px';
  bh.appendChild(el('span', null, 'وضعیت اقساط'));
  barsCard.appendChild(bh);

  const mkBar = (label, value, max, cls, extra) => {
    const line = el('div', 'cmpbar');
    line.appendChild(el('span', 'cmpl', label));
    const track = el('div', 'cmp-track');
    const fill = el('i', 'cmp-fill ' + cls);
    fill.style.width = '0%';
    track.appendChild(fill);
    line.appendChild(track);
    line.appendChild(el('span', 'cmpv', extra));
    barsCard.appendChild(line);
    const pct = Math.max(2, Math.min(100, Math.round(value / max * 100)));
    requestAnimationFrame(() => { fill.style.width = pct + '%'; });
  };

  mkBar('اقساط پرداخت‌شده', paid, total, 'in', fa(paid) + ' از ' + fa(total));
  mkBar('روز تا قسط بعدی', Math.min(daysLeft, 30), 30, 'out', nextUnpaid ? fa(daysLeft) + ' روز' : '—');

  view.appendChild(barsCard);

  const btns = el('div', 'row-btns');
  const bEdit = el('button', 'btn', 'ویرایش');
  bEdit.addEventListener('click', () => openLoan(loan));
  const bAdd = el('button', 'btn', 'افزودن قسط');
  bAdd.addEventListener('click', () => {
    const last = loan.installments[loan.installments.length - 1];
    const d = last ? addMonths(last.jy, last.jm, last.jd, 1) : todayJalali();
    loan.installments.push({ id: uid(), amount: loan.defaultAmount, jy: d.jy, jm: d.jm, jd: d.jd, paid: false, custom: false });
    save(); render(); toast('قسط اضافه شد');
  });
  const bDel = el('button', 'btn danger', 'حذف');
  bDel.addEventListener('click', () => {
    mycConfirm('قسط/وام «' + loan.title + '» با همهٔ اقساطش حذف شود؟', function () {
      const idx = S.d.loans.indexOf(loan);
      S.d.loans.splice(idx, 1);
      save();
      S.detailLoan = null;
      render();
      toast('قسط/وام حذف شد', () => { S.d.loans.splice(idx, 0, loan); save(); render(); });
    }, null, { danger: true, title: 'حذف قسط/وام', icon: '🗑', yes: 'حذف کن' });
  });
  btns.append(bEdit, bAdd, bDel);
  view.appendChild(btns);

  const t = todayJdn();
  const list = el('div', 'list');
  loan.installments.forEach((inst, idx) => {
    const row = el('div', 'item' + (inst.paid ? '' : (jdnOf(inst) - t < 0 ? ' warn' : '')));
    const chk = el('button', 'ico ' + (inst.paid ? 'in' : ''), inst.paid ? '✓' : '');
    chk.style.border = '2px solid var(--line)';
    chk.style.borderRadius = '50%';
    chk.style.width = '30px';
    chk.style.height = '30px';
    chk.style.padding = '0';
    chk.addEventListener('click', ev => {
      ev.stopPropagation();
      inst.paid = !inst.paid;
      if (inst.paid) inst.paidAt = Date.now(); else delete inst.paidAt;
      save(); render();
    });
    const main = el('div', 'main');
    main.appendChild(el('div', 't', 'قسط ' + fa(idx + 1) + ' از ' + fa(loan.installments.length)));
    const m = el('div', 'm');
    m.appendChild(el('span', null, dateLabel(inst)));
    if (!inst.paid) m.appendChild(el('span', 'pill ' + (jdnOf(inst) - t < 0 ? 'late' : (jdnOf(inst) - t <= 3 ? 'due' : 'ok')), daysLabel(jdnOf(inst) - t)));
    if (inst.custom) m.appendChild(el('span', null, 'مبلغ متفاوت'));
    main.appendChild(m);
    const amt = el('div', 'amt', NUM.format(inst.amount));


    row.append(chk, main, amt);
    row.addEventListener('click', () => openInst(loan, inst));
    list.appendChild(row);
  });
  view.appendChild(list);
}

const CHQ_STATUS = {
  open: 'در جریان', deposited: 'خوابانده در حساب', cleared: 'پاس شد',
  bounced: 'برگشت خورد', void: 'باطل شد'
};

function renderCheques() {
  const listBox = el('div', 'listbox');

  const draw = () => {
    let items = S.d.cheques.slice();

    var clearedSt = function (c) { return c.status === 'cleared' || c.status === 'deposited' || c.cleared === true; };

    if (S.chqFilter === 'cleared') {
      /* فقط پاس/دریافت‌شده‌ها */
      items = items.filter(clearedSt);
    } else if (S.chqFilter === 'all') {
      /* همهٔ چک‌ها: باز و پاس‌شده، دریافتی و صادره */
    } else {
      /* تب نوع: همهٔ چک‌های همان نوع، چه باز چه پاس‌شده */
      items = items.filter(c => c.kind === S.chqFilter);
    }

    const chqR = rangeOf(S.chqRange, S.chqCustom);
    items = items.filter(c => inRangeJ(jdnOf(c), chqR));

    if (S.chqQuery && S.chqQuery.trim()) {
      items = items.filter(c => {
        const map = {
          party: c.party, number: c.number, bank: c.bank, amount: c.amount,
          date: jDateStr(c) + ' ' + dateLabel(c), reason: c.reason,
          sayad: c.sayad, iban: c.iban, account: c.account, nid: c.nid,
          status: (c.status === 'cleared' || c.status === 'deposited' || c.cleared) ? 'پاس شده دریافت شد' : (CHQ_STATUS[c.status] || '')
        };
        const selKey = S.sel.chq || 'all';
        const vals = selKey === 'all' ? Object.values(map) : [map[selKey]];
        return qMatch(S.chqQuery, vals);
      });
    }

    const byDate = c => jdnOf(c);
    const byAmount = c => c.amount;
    const byName = c => (c.party || '').charCodeAt(0) || 0;

    if (S.chqSort === 'amount') items.sort(sortBy(S.chqDir, byAmount));
    else if (S.chqSort === 'party') items.sort(sortBy(S.chqDir, byName));
    else items.sort(sortBy(S.chqDir, byDate));

    const __pageSize = 40;
    const __shownCount = Math.min(items.length, ((S.chqPage || 0) + 1) * __pageSize);

    listBox.textContent = '';
    listBox.appendChild(listSum(items.length, 'فقره چک'));

    if (!items.length) {
      const e = el('div', 'empty');
      e.innerHTML = '<b>چکی با این فیلتر نیست</b>فیلتر، بازه یا جستجو را عوض کن.';
      listBox.appendChild(e);
      return;
    }

    const t = todayJdn();

    for (const c of items.slice(0, __shownCount)) {
      const d = jdnOf(c) - t;

      let dueCls = '';
      if (c.status === 'open' || c.status === 'deposited') {
        if (d < 0) dueCls = ' due-past';
        else if (d === 0) dueCls = ' due-today';
        else if (d === 1) dueCls = ' due-1';
        else if (d <= 3) dueCls = ' due-23';
        else if (d <= 5) dueCls = ' due-45';
      }

      const row = el('div', 'item' + dueCls);

      const ico = el('div', 'ico arrow ' + (c.kind === 'in' ? 'green' : 'red'));
      ico.appendChild(arrowSvg(c.kind === 'in'));

      const main = el('div', 'main');
      main.appendChild(el('div', 't', c.party));

      const m = el('div', 'm');
      m.appendChild(el('span', null, dateLabel(c)));

      const kindPill = el('span', 'pill ' + (c.kind === 'in' ? 'ok' : 'late'), c.kind === 'in' ? 'دریافتی' : 'صادره');
      kindPill.style.fontWeight = '800';
      m.appendChild(kindPill);
      var __cleared = (c.status === 'cleared' || c.status === 'deposited' || c.cleared === true);
      if (__cleared) {
        var __ok = el('span', 'pill ok chq-done', '✔ ' + (c.kind === 'in' ? 'دریافت شد' : 'پاس شد'));
        m.appendChild(__ok);
      } else {
        m.appendChild(el('span', 'pill info', CHQ_STATUS[c.status] || c.status));
      }
      if (c.status === 'open') m.appendChild(el('span', null, daysLabel(d)));
      main.appendChild(m);

      const amt = el('div', 'amt', NUM.format(c.amount));
      row.append(ico, main, amt);

      const cam = el('span', 'camico' + (c.photo ? ' has' : ' no'), '📷');
      cam.title = c.photo ? 'تصویر چک موجود است' : 'تصویر چک ندارد';
      if (c.photo) {
        cam.addEventListener('click', ev => { ev.stopPropagation(); openImage(c.photo); });
      } else if (c.photoPath) {
        cam.classList.add('has');
        cam.addEventListener('click', ev => {
          ev.stopPropagation();
          try {
            MYC_CHEQ.photoUrl(c, function (url) {
              if (url) openImage(url);
              else toast('تصویر چک پیدا نشد');
            });
          } catch (e) { }
        });
      }
      row.appendChild(cam);

      var sayadNeed = !c.sayadReg || (c.kind === 'in' && c.sayadReg && !c.sayadOk);

      if (sayadNeed) {
        const w = el('span', 'warnico', '⚠');
        w.title = !c.sayadReg ? 'در سامانهٔ صیاد ثبت نشده است' : 'تأیید گیرنده در سامانهٔ صیاد انجام نشده است';
        w.addEventListener('click', ev => {
          ev.stopPropagation();
          toast(!c.sayadReg ? 'این چک در سامانهٔ صیاد ثبت نشده است' : 'تأیید گیرنده در سامانهٔ صیاد انجام نشده است');
        });
        row.appendChild(w);
      } else if (c.sayadReg) {
        const okIco = el('span', 'warnico sayad-done', '✓');
        okIco.title = 'در سامانهٔ صیاد ثبت و تأیید شده است';
        row.appendChild(okIco);
      }

      row.addEventListener('click', () => openCheque(c));
      listBox.appendChild(row);
    }

    if (items.length > __shownCount) {
      const more = el('button', 'btn block', 'نمایش بیشتر (' + NUM.format(items.length - __shownCount) + ' فقره)');
      more.type = 'button';
      more.style.marginTop = '10px';
      more.addEventListener('click', function () {
        S.chqPage = (S.chqPage || 0) + 1;
        draw();
      });
      listBox.appendChild(more);
    }
  };

  view.appendChild(listTools({
    segs: [['in', 'دریافتی'], ['out', 'صادره'], ['cleared', 'پاس/دریافت شده'], ['all', 'همه']],
    value: S.chqFilter,
    onSeg: v => { S.chqFilter = v; S.chqPage = 0; S.chqRange = (v === 'all' ? 'all' : S.chqRange); draw(); },
    sorts: [['date', 'تاریخ'], ['amount', 'مبلغ'], ['party', 'نام']],
    sort: S.chqSort,
    dir: S.chqDir,
    onSort: v => { S.chqSort = v; draw(); },
    onDir: () => { S.chqDir = -S.chqDir; draw(); },
    search: false,
    range: rangeChips('chq', S.chqRange, draw)
  }));

  useSearch('chq', 'جستجو در چک‌ها…', v => { S.chqQuery = v; S.chqPage = 0; draw(); }, [
    { v: 'party', t: 'نام طرف حساب' },
    { v: 'number', t: 'شماره چک' },
    { v: 'bank', t: 'بانک' },
    { v: 'amount', t: 'مبلغ' },
    { v: 'date', t: 'تاریخ' },
    { v: 'reason', t: 'توضیحات / بابت' },
    { v: 'sayad', t: 'شناسهٔ صیاد' },
    { v: 'status', t: 'وضعیت / پاس‌شده' },
    { v: 'iban', t: 'شبا' },
    { v: 'account', t: 'شماره حساب' },
    { v: 'nid', t: 'کد ملی' }
  ]);

  view.appendChild(listBox);
  draw();
}

/* ---------- پرداخت‌های طلب/بدهی ---------- */
function accSums(a) {
  var r = { receive: 0, pay: 0 };
  try {
    (a.payments || []).forEach(function (p2) {
      if (!p2) return;
      if (p2.acc && p2.acc !== a.id) return;
      var t = p2.type === 'pay' ? 'pay' : (p2.type === 'receive' ? 'receive' : (a.kind === 'payable' ? 'pay' : 'receive'));
      r[t] += Number(p2.amt) || 0;
    });
  } catch (e) { }
  return r;
}

function accPaid(a) {
  try {
    if (!a) return 0;
    var s2 = accSums(a);
    var paid = (a.kind === 'payable') ? s2.pay : s2.receive;
    return Math.max(0, Math.min(Number(a.amount) || 0, paid));
  } catch (e) { return 0; }
}

function accRemain(a) {
  try {
    if (!a) return 0;
    var base = Number(a.amount) || 0;
    var s2 = accSums(a);
    if (a.kind === 'payable') return Math.max(0, base + s2.receive - s2.pay);
    return Math.max(0, base + s2.pay - s2.receive);
  } catch (e) { return 0; }
}

function renderAccounts() {
  useSearch('acc', 'جستجو در طلب و بدهی…', v => { S.accQuery = v; render(); }, [
    { v: 'name', t: 'نام' },
    { v: 'amount', t: 'مبلغ اولیه' },
    { v: 'paid', t: 'پرداخت‌شده' },
    { v: 'remain', t: 'مانده' },
    { v: 'date', t: 'تاریخ وعده' },
    { v: 'note', t: 'توضیحات' }
  ]);
  view.appendChild(listTools({
    segs: [['all', 'همه'], ['receivable', 'طلب‌ها'], ['payable', 'بدهی‌ها'], ['settled', 'تسویه‌شده']],
    value: S.accFilter,
    onSeg: v => { S.accFilter = v; render(); },
    sorts: [['date', 'تاریخ'], ['amount', 'مبلغ'], ['name', 'نام']],
    sort: S.accSort,
    dir: S.accDir,
    onSort: v => { S.accSort = v; render(); },
    onDir: () => { S.accDir = -S.accDir; render(); },
    search: false,
    range: rangeChips('acc', S.accRange)
  }));

  let items = S.d.accounts.slice();

  if (S.accFilter === 'settled') items = items.filter(a => !!a.settled);
  else if (S.accFilter !== 'all') items = items.filter(a => a.kind === S.accFilter);

  const accR = rangeOf(S.accRange, S.accCustom);
  items = items.filter(a => inRangeJ(a.due ? jdnOf(a.due) : jdnOf(a), accR));

  if (S.accQuery) {
    items = items.filter(a => {
      const map = {
        name: a.name, note: a.note, amount: a.amount,
        paid: accPaid(a), remain: accRemain(a),
        date: (a.due ? jDateStr(a.due) + ' ' + dateLabel(a.due) : '')
      };
      const selKey = S.sel.acc || 'all';
      const vals = selKey === 'all' ? Object.values(map) : [map[selKey]];
      return qMatch(S.accQuery, vals);
    });
  }

  const dueJ = a => (a.due ? jdnOf(a.due) : 0);
  const nameKey = a => String(a.name || '');

  if (S.accSort === 'amount') items.sort(sortBy(S.accDir, a => accRemain(a)));
  else if (S.accSort === 'name') items.sort((a, b) => (nameKey(a).localeCompare(nameKey(b), 'fa') * S.accDir));
  else items.sort(sortBy(S.accDir, dueJ));

  view.appendChild(listSum(items.length, 'فقره'));

  if (!items.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>حسابی ثبت نشده</b>طلب یا بدهی خود را با دکمهٔ + اضافه کن.';
    view.appendChild(e);
    return;
  }

  const totalR = S.d.accounts.filter(a => a.kind === 'receivable').reduce((s, a) => s + accRemain(a), 0);
  const totalP = S.d.accounts.filter(a => a.kind === 'payable').reduce((s, a) => s + accRemain(a), 0);

  const st = el('div', 'stats');
  const s1 = el('div', 'stat');
  s1.append(el('div', 'k', 'طلب من'), el('div', 'v green', NUM.format(totalR)));
  const s2 = el('div', 'stat');
  s2.append(el('div', 'k', 'بدهی من'), el('div', 'v red', NUM.format(totalP)));
  const s3 = el('div', 'stat');
  s3.append(el('div', 'k', 'مانده'), el('div', 'v', NUM.format(totalR - totalP)));
  st.append(s1, s2, s3);
  view.appendChild(st);

  const list = el('div', 'list');
  for (const a of items) {
    const row = el('div', 'item');
    const ico = el('div', 'ico acc arrow ' + (a.kind === 'receivable' ? 'green' : 'red'));
    ico.appendChild(arrowSvg(a.kind === 'receivable'));
    const main = el('div', 'main');
    main.appendChild(el('div', 't', a.name));
    const m = el('div', 'm');
    m.appendChild(el('span', null, a.due ? 'وعده: ' + dateLabel(a.due) : 'بدون وعده'));
    m.appendChild(el('span', 'pill ' + (a.settled ? 'info' : (a.kind === 'receivable' ? 'ok' : 'due')), a.settled ? 'تسویه' : (a.kind === 'receivable' ? 'طلب' : 'بدهی')));
    main.appendChild(m);
    const remainA = accRemain(a);
    const amt = el('div', 'amt ' + (a.kind === 'receivable' ? 'green' : 'red'),
      remainA <= 0 ? 'تسویه شد' : NUM.format(remainA));
    if (accPaid(a) > 0) {
      const sub = el('span', 'acc-paid-sub', 'از ' + NUM.format(a.amount));
      amt.appendChild(sub);
    }
    if (remainA <= 0) {
      const ok = el('span', 'chq-done', '✔');
      ok.title = 'تسویه شده';
      amt.appendChild(ok);
    }
    row.append(ico, main, amt);
    row.addEventListener('click', () => openAccount(a));
    list.appendChild(row);
  }
  view.appendChild(list);
}


/* ================= سیستم هوشمند گزارش‌ها (نسخهٔ ۳) ================= */
const SVG_NS = 'http://www.w3.org/2000/svg';
const SR_PALETTE = ['#4f46e5', '#0e7490', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#65a30d'];

const SR = {
  topic: 'expense',      // expense | income | both | cheques | loans | accounts
  type: 'month',         // month | year | cmp
  y: 0, m: 0,            // دوره A
  y2: 0, m2: 0,          // دوره B (مقایسه)
  cmpYearly: false,      // مقایسهٔ سالانه
  chqSub: 'all',
  loanSub: 'unpaid',
  accSub: 'all'
};

function srInit() {
  const now = todayJalali();
  if (!SR.y) { SR.y = now.jy; SR.m = now.jm; }
  if (!SR.y2) {
    const pm = SR.m === 1 ? 12 : SR.m - 1;
    const py = SR.m === 1 ? SR.y - 1 : SR.y;
    SR.y2 = py; SR.m2 = pm;
  }
}

/* ---------- محاسبهٔ داده ---------- */
function srMonthDays(y, m) { return monthLen(y, m); }

function srTxSeries(kind, y, m, isYear) {
  const out = [];

  if (isYear) {
    for (let mm = 1; mm <= 12; mm++) out.push({ label: MONTHS[mm - 1].slice(0, 4), v: 0 });
    for (const x of S.d.tx) {
      if (x.type !== kind || x.jy !== y) continue;
      out[x.jm - 1].v += x.amount;
    }
  } else {
    const len = srMonthDays(y, m);
    for (let d = 1; d <= len; d++) out.push({ label: String(d), v: 0 });
    for (const x of S.d.tx) {
      if (x.type !== kind || x.jy !== y || x.jm !== m) continue;
      out[x.jd - 1].v += x.amount;
    }
  }

  return out;
}

function srTxTotal(kind, y, m, isYear) {
  let t = 0;
  for (const x of S.d.tx) {
    if (x.type !== kind) continue;
    if (isYear ? x.jy === y : (x.jy === y && x.jm === m)) t += x.amount;
  }
  return t;
}

function srTxCount(kind, y, m, isYear) {
  let n = 0;
  for (const x of S.d.tx) {
    if (x.type !== kind) continue;
    if (isYear ? x.jy === y : (x.jy === y && x.jm === m)) n++;
  }
  return n;
}

function srInPeriod(jdn, y, m, isYear) {
  const j = d2j(jdn);
  return isYear ? (j.jy === y) : (j.jy === y && j.jm === m);
}

function srChequeRows(y, m, isYear, sub) {
  const t = todayJdn();
  const rows = [];

  for (const c of S.d.cheques) {
    if (sub === 'in' && c.kind !== 'in') continue;
    if (sub === 'out' && c.kind !== 'out') continue;

    /* وضعیت مستقل از نوع: پاس‌شده / در انتظار وصول */
    if (sub === 'cleared' && !(c.status === 'cleared' || c.status === 'deposited')) continue;
    if (sub === 'open' && !(c.status === 'open' || !c.status)) continue;

    if (sub === 'past' && !(jdnOf(c) < t)) continue;

    if (y && !srInPeriod(jdnOf(c), y, m, isYear)) continue;

    rows.push(c);
  }

  return rows.sort((a, b) => jdnOf(a) - jdnOf(b));
}

function srLoanRows(y, m, isYear, sub) {
  const rows = [];

  for (const l of S.d.loans) {
    const inst = l.installments || [];
    const settled = inst.length > 0 && inst.every(i => i.paid);

    if (sub === 'settled' && !settled) continue;
    if (sub === 'open' && settled) continue;

    const inPeriod = (i) => (y ? srInPeriod(jdnOf(i), y, m, isYear) : true);

    if (sub === 'paid') {
      const paid = inst.filter(i => i.paid && inPeriod(i));
      if (!paid.length) continue;
      rows.push({ loan: l, amount: paid.reduce((s2, i) => s2 + i.amount, 0), count: paid.length });
      continue;
    }

    if (sub === 'settled') {
      /* وام تسویه‌شده: کل پرداختی‌های همان دوره */
      const paid = inst.filter(i => i.paid && inPeriod(i));
      if (!paid.length && y) continue;
      rows.push({ loan: l, amount: paid.reduce((s2, i) => s2 + i.amount, 0), count: paid.length });
      continue;
    }

    const due = inst.filter(i => !i.paid && inPeriod(i));
    if (y && !due.length) continue;

    const remain = due.reduce((s2, i) => s2 + i.amount, 0);
    rows.push({ loan: l, amount: remain, count: due.length });
  }

  return rows;
}

function srAccountRows(y, m, isYear, sub) {
  const rows = [];

  for (const a of S.d.accounts) {
    if (sub === 'receivable' && a.kind !== 'receivable') continue;
    if (sub === 'payable' && a.kind !== 'payable') continue;

    /* در بازهٔ زمانی، فقط رکوردهایی که سررسیدشان داخل بازه است */
    if (y) {
      if (!a.due) continue;
      if (!srInPeriod(jdnOf(a.due), y, m, isYear)) continue;
    }

    /* ماندهٔ واقعی، نه مبلغ اولیه */
    var rem = accRemain(a);
    if (!(rem > 0)) continue;

    rows.push({ id: a.id, name: a.name, kind: a.kind, due: a.due, amount: rem, paid: accPaid(a), original: a.amount });
  }

  return rows;
}

/* ---------- نقشهٔ دسته‌ها ---------- */
function srCatMap(kind, y, m, isYear) {
  const map = new Map();
  for (const x of S.d.tx) {
    if (x.type !== kind) continue;
    if (isYear ? x.jy !== y : !(x.jy === y && x.jm === m)) continue;
    const k = (x.cat || 'سایر').trim() || 'سایر';
    map.set(k, (map.get(k) || 0) + x.amount);
  }
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
}

/* ---------- نمودار خطی با محور ---------- */
function srLineChart(series, height) {
  const W = 340, H = height || 150;
  const padL = 6, padR = 6, padT = 10, padB = 22;

  const n = Math.max.apply(null, series.map(s2 => s2.data.length)) || 1;
  let max = 1;
  series.forEach(s2 => s2.data.forEach(d => { if (d.v > max) max = d.v; }));

  const x = idx => padL + (idx * (W - padL - padR)) / Math.max(1, n - 1);
  const y = v => H - padB - (v / max) * (H - padT - padB);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'sr-chart');

  /* خط پایه */
  const base = document.createElementNS(SVG_NS, 'line');
  base.setAttribute('x1', padL); base.setAttribute('x2', W - padR);
  base.setAttribute('y1', H - padB); base.setAttribute('y2', H - padB);
  base.setAttribute('stroke', 'rgba(0,0,0,.18)');
  base.setAttribute('stroke-width', '1');
  svg.appendChild(base);

  /* شبکهٔ افقی */
  for (let g2 = 1; g2 <= 3; g2++) {
    const gy = H - padB - (g2 / 4) * (H - padT - padB);
    const l = document.createElementNS(SVG_NS, 'line');
    l.setAttribute('x1', padL); l.setAttribute('x2', W - padR);
    l.setAttribute('y1', gy); l.setAttribute('y2', gy);
    l.setAttribute('stroke', 'rgba(0,0,0,.06)');
    svg.appendChild(l);
  }

  /* برچسب‌های محور X */
  const labels = series[0].data;
  const step = Math.max(1, Math.ceil(n / 12));

  labels.forEach((d, idx) => {
    if (idx % step !== 0 && idx !== n - 1) return;

    const t = document.createElementNS(SVG_NS, 'text');
    t.setAttribute('x', x(idx));
    t.setAttribute('y', H - 6);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-size', '7.5');
    t.setAttribute('fill', '#6b7280');
    t.textContent = d.label;
    svg.appendChild(t);
  });

  /* خطوط */
  series.forEach(s2 => {
    const path = s2.data.map((d, idx) => (idx ? 'L' : 'M') + x(idx).toFixed(1) + ' ' + y(d.v).toFixed(1)).join(' ');
    const pth = document.createElementNS(SVG_NS, 'path');
    pth.setAttribute('d', path);
    pth.setAttribute('fill', 'none');
    pth.setAttribute('stroke', s2.color);
    pth.setAttribute('stroke-width', '2.2');
    pth.setAttribute('stroke-linejoin', 'round');
    pth.setAttribute('stroke-linecap', 'round');
    svg.appendChild(pth);
  });

  return svg;
}

/* ---------- دونات ---------- */
function srDonut(entries, size) {
  const R = 42, C = 2 * Math.PI * R;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 110 110');
  svg.setAttribute('class', 'donut');

  const bg = document.createElementNS(SVG_NS, 'circle');
  bg.setAttribute('cx', 55); bg.setAttribute('cy', 55); bg.setAttribute('r', R);
  bg.setAttribute('class', 'donut-bg');
  svg.appendChild(bg);

  const total = entries.reduce((s2, e) => s2 + e[1], 0) || 1;
  let acc = 0;

  entries.slice(0, 7).forEach(([k, v], idx) => {
    const frac = v / total;
    const arc = document.createElementNS(SVG_NS, 'circle');
    arc.setAttribute('cx', 55); arc.setAttribute('cy', 55); arc.setAttribute('r', R);
    arc.setAttribute('stroke', SR_PALETTE[idx % SR_PALETTE.length]);
    arc.setAttribute('class', 'donut-arc');
    arc.setAttribute('stroke-dasharray', (frac * C).toFixed(2) + ' ' + C.toFixed(2));
    arc.setAttribute('stroke-dashoffset', (-acc * C).toFixed(2));
    arc.setAttribute('transform', 'rotate(-90 55 55)');
    svg.appendChild(arc);
    acc += frac;
  });

  return svg;
}

function srLegend(entries) {
  const box = el('div', 'sr-legend small');
  entries.slice(0, 7).forEach(([k, v], idx) => {
    const it = el('span', 'lg');
    const dot = el('i');
    dot.style.background = SR_PALETTE[idx % SR_PALETTE.length];
    it.appendChild(dot);
    it.appendChild(document.createTextNode(k));
    box.appendChild(it);
  });
  return box;
}

/* ---------- انتخاب‌گر دوره ---------- */
function srPeriodPickers(label, y, m, isYear, onChange) {
  const row = el('div', 'sr-bar');

  const yf = el('div', 'sr-field');
  yf.appendChild(el('div', 'sr-lbl', label + ' — سال'));
  const ys = document.createElement('select');
  const now = todayJalali().jy;
  for (let i = now; i >= now - 10; i--) ys.add(new Option(fa(i), String(i)));
  ys.value = String(y);
  ys.addEventListener('change', () => onChange(Number(ys.value), m));
  yf.appendChild(ys);
  row.appendChild(yf);

  if (!isYear) {
    const mf = el('div', 'sr-field');
    mf.appendChild(el('div', 'sr-lbl', 'ماه'));
    const ms = document.createElement('select');
    MONTHS.forEach((nm, idx) => ms.add(new Option(nm, String(idx + 1))));
    ms.value = String(m);
    ms.addEventListener('change', () => onChange(y, Number(ms.value)));
    mf.appendChild(ms);
    row.appendChild(mf);
  }

  return row;
}

/* ---------- رندر ---------- */
function renderSmartReport() {
  srInit();
  view.textContent = '';

  const head = el('div', 'sr-head');
  head.appendChild(el('div', 'sr-title', 'سیستم هوشمند گزارش‌ها'));
  head.appendChild(el('div', 'sr-sub', 'موضوع و دوره را انتخاب کن؛ نمودارها خودکار رسم می‌شوند'));

  try {
    var bb2 = el('button', 'sr-back-btn', '‹');
    bb2.type = 'button';
    bb2.setAttribute('aria-label', 'بازگشت');
    bb2.addEventListener('click', function () {
      try { if (window.mycBack) window.mycBack(); } catch (e) { }
    });
    head.appendChild(bb2);
  } catch (e) { }

  try {
    var hb = el('button', 'sr-help-btn', '؟');
    hb.type = 'button';
    hb.setAttribute('aria-label', 'راهنمای گزارش‌ها');
    hb.addEventListener('click', function () {
      try { if (window.MYC_HELP && MYC_HELP.openPage) MYC_HELP.openPage(); else if (window.MYC_HELP) MYC_HELP.open(); } catch (e) { }
    });
    head.appendChild(hb);
  } catch (e) { }
  view.appendChild(head);

  /* تب حالت */
  const modeSeg = el('div', 'seg sr-mode');
  [['report', 'گزارش'], ['cmp', 'مقایسه']].forEach(([v, t]) => {
    const b = el('button', (SR.type === 'cmp' ? 'cmp' : 'report') === v ? 'on' : '', t);
    b.type = 'button';
    b.dataset.mode = v;

    b.addEventListener('click', () => {
      for (const x of modeSeg.children) x.classList.toggle('on', x.dataset.mode === v);
      SR.type = (v === 'cmp') ? 'cmp' : (SR.type === 'cmp' ? 'month' : SR.type);
      render();
    });

    modeSeg.appendChild(b);
  });
  view.appendChild(modeSeg);

  /* دکمهٔ صادر کردن در پایین کارت گزارش */

  /* موضوع */
  const bar1 = el('div', 'sr-bar');

  const tf = el('div', 'sr-field');
  tf.appendChild(el('div', 'sr-lbl', 'انتخاب موضوع'));
  const ts = document.createElement('select');
  [
    ['expense', 'هزینه'], ['income', 'درآمد'], ['both', 'هزینه و درآمد'],
    ['cheques', 'چک‌ها'], ['loans', 'اقساط'], ['accounts', 'تعهدات']
  ].forEach(([v, t]) => ts.add(new Option(t, v)));
  try { ts.id = 'srTopic'; } catch (e) { }
  ts.value = SR.topic;
  ts.addEventListener('change', () => {
    const prev = SR.topic;
    SR.topic = ts.value;

    /* موضوع چک‌ها یک گزینش‌گر اضافه دارد؛ برای اضافه/حذف آن رندر کامل لازم است */
    if (SR.topic === 'cheques' || prev === 'cheques') { render(); return; }

    srPaintCard();
  });
  tf.appendChild(ts);

  if (SR.type !== 'cmp') {
    const gf = el('div', 'sr-field');
    gf.appendChild(el('div', 'sr-lbl', 'نوع گزارش'));
    const gs = document.createElement('select');
    [['month', 'ماهیانه'], ['year', 'سالیانه']].forEach(([v, t]) => gs.add(new Option(t, v)));
    try { gs.id = 'srType'; } catch (e) { }
    gs.value = SR.type === 'year' ? 'year' : 'month';
    gs.addEventListener('change', () => { SR.type = gs.value; render(); });
    gf.appendChild(gs);
    bar1.append(tf, gf);
  } else {
    bar1.append(tf);
  }
  view.appendChild(bar1);

  const isYear = SR.type === 'year' || (SR.type === 'cmp' && SR.cmpYearly);

  /* انتخاب دوره‌ها */
  if (SR.type === 'cmp') {
    const cw = el('div', 'sr-field');
    cw.appendChild(el('div', 'sr-lbl', 'مقایسه'));
    const cs = document.createElement('select');
    [['0', 'ماه با ماه'], ['1', 'سال با سال']].forEach(([v, t]) => cs.add(new Option(t, v)));
    cs.value = SR.cmpYearly ? '1' : '0';
    cs.addEventListener('change', () => { SR.cmpYearly = cs.value === '1'; render(); });
    cw.appendChild(cs);
    view.appendChild(cw);

    view.appendChild(srPeriodPickers('دورهٔ اول', SR.y, SR.m, SR.cmpYearly, (yy, mm) => { SR.y = yy; SR.m = mm; srPaintCard(); }));
    view.appendChild(srPeriodPickers('دورهٔ دوم', SR.y2, SR.m2, SR.cmpYearly, (yy, mm) => { SR.y2 = yy; SR.m2 = mm; render(); }));
  } else if (isYear) {
    view.appendChild(srPeriodPickers('سال', SR.y, SR.m, true, (yy) => { SR.y = yy; srPaintCard(); }));
  } else {
    view.appendChild(srPeriodPickers('دوره', SR.y, SR.m, false, (yy, mm) => { SR.y = yy; SR.m = mm; srPaintCard(); }));
  }

  /* زیرنوع چک */
  if (SR.topic === 'cheques') {
    const cf = el('div', 'sr-field');
    cf.appendChild(el('div', 'sr-lbl', 'نوع چک'));
    const cs = document.createElement('select');
    [['all', 'همهٔ چک‌ها'], ['in', 'دریافتی'], ['out', 'صادره'], ['cleared', 'پاس‌شده / وصول‌شده'], ['open', 'در انتظار وصول'], ['past', 'تاریخ‌گذشته']].forEach(([v, t]) => cs.add(new Option(t, v)));
    cs.value = SR.chqSub;
    cs.addEventListener('change', () => { SR.chqSub = cs.value; srPaintCard(); });
    cf.appendChild(cs);
    view.appendChild(cf);
  }

  /* زیرنوع اقساط */
  if (SR.topic === 'loans') {
    const lf = el('div', 'sr-field');
    lf.appendChild(el('div', 'sr-lbl', 'وضعیت اقساط'));
    const ls = document.createElement('select');
    [['unpaid', 'پرداخت‌نشده'], ['paid', 'پرداخت‌شده'], ['settled', 'وام تسویه‌شده'], ['all', 'همه']].forEach(([v, t]) => ls.add(new Option(t, v)));
    ls.value = SR.loanSub;
    ls.addEventListener('change', () => { SR.loanSub = ls.value; srPaintCard(); });
    lf.appendChild(ls);
    view.appendChild(lf);
  }

  /* زیرنوع تعهدات */
  if (SR.topic === 'accounts') {
    const af = el('div', 'sr-field');
    af.appendChild(el('div', 'sr-lbl', 'نوع تعهد'));
    const as = document.createElement('select');
    [['all', 'همه'], ['receivable', 'طلب'], ['payable', 'بدهی']].forEach(([v, t]) => as.add(new Option(t, v)));
    as.value = SR.accSub;
    as.addEventListener('change', () => { SR.accSub = as.value; srPaintCard(); });
    af.appendChild(as);
    view.appendChild(af);
  }

  /* ---------- کارت (بدون رندر دوبارهٔ کل صفحه) ---------- */
  const cardHost = el('div', 'sr-card-host');
  cardHost.id = 'srCardHost';
  view.appendChild(cardHost);

  srPaintCard();
}

/* رسم/به‌روزرسانی فقط کارت گزارش — منوها دست‌نخورده می‌مانند */
function srPaintCard() {
  const host = document.getElementById('srCardHost');
  if (!host) return;

  host.textContent = '';

  const isYear = SR.type === 'year' || (SR.type === 'cmp' && SR.cmpYearly);
  const card = el('div', 'card pad sr-card');

  const periodLabel = (y, m, yearly) => yearly ? ('سال ' + fa(y)) : (MONTHS[m - 1] + ' ' + fa(y));

  const titleText = (() => {
    const t = { expense: 'هزینه', income: 'درآمد', both: 'هزینه و درآمد', cheques: 'چک‌ها', loans: 'اقساط', accounts: 'تعهدات' }[SR.topic];
    if (SR.type === 'cmp') {
      return 'مقایسهٔ ' + t + ' — ' + periodLabel(SR.y, SR.m, SR.cmpYearly) + ' با ' + periodLabel(SR.y2, SR.m2, SR.cmpYearly);
    }
    if (isYear) return t + ' سالیانه — ' + periodLabel(SR.y, SR.m, true);
    return t + ' ماهیانه — ' + periodLabel(SR.y, SR.m, false);
  })();

  card.appendChild(el('div', 'sr-card-title', titleText));

  const chartBox = el('div', 'sr-chart-box');

  const drawMoney = (kind, y, m, yearly, label, color) => {
    const ser = srTxSeries(kind, y, m, yearly);
    const tot = srTxTotal(kind, y, m, yearly);
    const cnt = srTxCount(kind, y, m, yearly);

    const head2 = el('div', 'sr-block');
    head2.appendChild(el('div', 'sr-block-t', label));
    head2.appendChild(el('div', 'sr-count', fa(cnt) + ' مورد — جمع ' + money(tot)));
    chartBox.appendChild(head2);

    if (!cnt && !tot) {
      const empty = el('div', 'sr-empty-note', 'در این بازه زمانی اطلاعاتی ثبت نشده است');
      chartBox.appendChild(empty);
      return { total: 0, count: 0, empty: true };
    }

    chartBox.appendChild(srLineChart([{ data: ser, color: color }], 150));

    const cats = srCatMap(kind, y, m, yearly);
    if (cats.length) {
      const dd = el('div', 'sr-donut-wrap');
      dd.appendChild(srDonut(cats));
      const right = el('div', 'sr-donut-side');
      right.appendChild(srLegend(cats));
      dd.appendChild(right);
      chartBox.appendChild(dd);
    }

    return { total: tot, count: cnt };
  };

  if (SR.type === 'cmp') {
    if (SR.topic === 'expense' || SR.topic === 'income') {
      const a = srTxSeries(SR.topic, SR.y, SR.m, SR.cmpYearly);
      const b = srTxSeries(SR.topic, SR.y2, SR.m2, SR.cmpYearly);

      chartBox.appendChild(srLineChart([
        { data: b, color: '#dc2626' },
        { data: a, color: '#16a34a' }
      ], 160));

      const lg = el('div', 'sr-legend');
      const l1 = el('span', 'lg red'); l1.appendChild(el('i')); l1.appendChild(document.createTextNode(periodLabel(SR.y2, SR.m2, SR.cmpYearly)));
      const l2 = el('span', 'lg green'); l2.appendChild(el('i')); l2.appendChild(document.createTextNode(periodLabel(SR.y, SR.m, SR.cmpYearly)));
      lg.append(l1, l2);
      chartBox.appendChild(lg);

      const ta = srTxTotal(SR.topic, SR.y, SR.m, SR.cmpYearly);
      const tb = srTxTotal(SR.topic, SR.y2, SR.m2, SR.cmpYearly);

      card.appendChild(chartBox);

      const diff = ta - tb;

      const diffEl = el('div', 'sr-diff ' + (diff >= 0 ? 'up' : 'down'));
      if (tb > 0) {
        const pct = Math.round(diff / tb * 100);
        diffEl.textContent = (diff >= 0 ? '▲ ' : '▼ ') + fa(Math.abs(pct)) + '٪ ' +
          (diff >= 0 ? 'افزایش' : 'کاهش') + ' نسبت به دورهٔ دوم';
      } else if (ta > 0) {
        diffEl.textContent = 'دورهٔ دوم خالی است؛ درصد تغییر قابل محاسبه نیست';
      } else {
        diffEl.textContent = 'هر دو دوره خالی‌اند';
      }
      card.appendChild(diffEl);

      const row = el('div', 'donut-row');
      [[SR.y2, SR.m2, 'دورهٔ دوم'], [SR.y, SR.m, 'دورهٔ اول']].forEach(([yy, mm, lab]) => {
        const blk = el('div', 'donut-block');
        blk.appendChild(el('div', 'donut-cap', lab + ' · ' + periodLabel(yy, mm, SR.cmpYearly)));
        blk.appendChild(srDonut(srCatMap(SR.topic, yy, mm, SR.cmpYearly)));
        row.appendChild(blk);
      });
      card.appendChild(row);
    } else {
      const rowsA = SR.topic === 'cheques' ? srChequeRows(SR.y, SR.m, SR.cmpYearly, SR.chqSub)
        : SR.topic === 'loans' ? srLoanRows(SR.y, SR.m, SR.cmpYearly, SR.loanSub)
          : srAccountRows(SR.y, SR.m, SR.cmpYearly, SR.accSub);

      const rowsB = SR.topic === 'cheques' ? srChequeRows(SR.y2, SR.m2, SR.cmpYearly, SR.chqSub)
        : SR.topic === 'loans' ? srLoanRows(SR.y2, SR.m2, SR.cmpYearly, SR.loanSub)
          : srAccountRows(SR.y2, SR.m2, SR.cmpYearly, SR.accSub);

      const sum = arr => arr.reduce((s2, r) => s2 + r.amount, 0);

      const ta = sum(rowsA);
      const tb = sum(rowsB);

      /* نمودار مقایسهٔ دو دوره */
      chartBox.appendChild(srLineChart([
        { data: [{ label: 'دوره ۲', v: tb }, { label: 'دوره ۱', v: ta }], color: '#4f46e5' }
      ], 140));

      const lg = el('div', 'sr-legend');
      const l1 = el('span', 'lg red'); l1.appendChild(el('i')); l1.appendChild(document.createTextNode(periodLabel(SR.y2, SR.m2, SR.cmpYearly)));
      const l2 = el('span', 'lg green'); l2.appendChild(el('i')); l2.appendChild(document.createTextNode(periodLabel(SR.y, SR.m, SR.cmpYearly)));
      lg.append(l1, l2);
      chartBox.appendChild(lg);

      card.appendChild(chartBox);

      card.appendChild(el('div', 'sr-count', 'دورهٔ اول (' + periodLabel(SR.y, SR.m, SR.cmpYearly) + '): ' + fa(rowsA.length) + ' مورد — ' + money(ta)));
      card.appendChild(el('div', 'sr-count', 'دورهٔ دوم (' + periodLabel(SR.y2, SR.m2, SR.cmpYearly) + '): ' + fa(rowsB.length) + ' مورد — ' + money(tb)));

      const diff2 = ta - tb;
      const diffEl2 = el('div', 'sr-diff ' + (diff2 >= 0 ? 'up' : 'down'));
      if (tb > 0) {
        const pct2 = Math.round(diff2 / tb * 100);
        diffEl2.textContent = (diff2 >= 0 ? '▲ ' : '▼ ') + fa(Math.abs(pct2)) + '٪ ' +
          (diff2 >= 0 ? 'افزایش' : 'کاهش') + ' نسبت به دورهٔ دوم';
      } else if (ta > 0) {
        diffEl2.textContent = 'دورهٔ دوم خالی است؛ درصد تغییر قابل محاسبه نیست';
      } else {
        diffEl2.textContent = 'هر دو دوره خالی‌اند';
      }
      card.appendChild(diffEl2);

      const listA = el('div', 'ev-list');
      rowsA.slice(0, 8).forEach((r, idx) => {
        const row = el('div', 'ev-item');
        const t = el('div', 'ev-t');
        t.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + (r.party || r.loan && r.loan.title || r.name || 'مورد')));
        row.append(t, el('div', 'ev-amt', NUM.format(r.amount)));
        listA.appendChild(row);
      });
      card.appendChild(el('div', 'sr-block-t', 'اقلام دورهٔ اول'));
      card.appendChild(listA);
    }
  } else if (SR.topic === 'both') {
    const incSer = srTxSeries('income', SR.y, SR.m, isYear);
    const expSer = srTxSeries('expense', SR.y, SR.m, isYear);

    chartBox.appendChild(srLineChart([
      { data: expSer, color: '#dc2626' },
      { data: incSer, color: '#16a34a' }
    ], 160));

    const lg = el('div', 'sr-legend');
    const l1 = el('span', 'lg red'); l1.appendChild(el('i')); l1.appendChild(document.createTextNode('هزینه'));
    const l2 = el('span', 'lg green'); l2.appendChild(el('i')); l2.appendChild(document.createTextNode('درآمد'));
    lg.append(l1, l2);
    chartBox.appendChild(lg);

    card.appendChild(chartBox);

    const iT = srTxTotal('income', SR.y, SR.m, isYear);
    const eT = srTxTotal('expense', SR.y, SR.m, isYear);
    card.appendChild(el('div', 'sr-count', 'درآمد: ' + money(iT) + ' — هزینه: ' + money(eT)));
    card.appendChild(el('div', 'sr-total', 'مانده: ' + money(iT - eT)));

    const row = el('div', 'donut-row');
    [['درآمد', 'income'], ['هزینه', 'expense']].forEach(([lab, kind]) => {
      const blk = el('div', 'donut-block');
      blk.appendChild(el('div', 'donut-cap', lab));
      blk.appendChild(srDonut(srCatMap(kind, SR.y, SR.m, isYear)));
      row.appendChild(blk);
    });
    card.appendChild(row);
  } else if (SR.topic === 'expense' || SR.topic === 'income') {
    const r = drawMoney(SR.topic, SR.y, SR.m, isYear,
      SR.topic === 'expense' ? 'هزینه‌ها' : 'درآمدها',
      SR.topic === 'expense' ? '#dc2626' : '#16a34a');

    card.appendChild(chartBox);
    card.appendChild(el('div', 'sr-total', 'جمع کل: ' + money(r.total)));
  } else {
    card.appendChild(chartBox);

    if (SR.topic === 'cheques') {
      const rows = srChequeRows(SR.y, SR.m, isYear, SR.chqSub);
      const total = rows.reduce((s2, c) => s2 + c.amount, 0);

      if (!rows.length) {
        card.appendChild(el('div', 'sr-empty-note', 'در این بازه زمانی چکی ثبت نشده است'));
      }
      card.appendChild(el('div', 'sr-count', fa(rows.length) + ' چک در این دوره'));
      card.appendChild(el('div', 'sr-total', 'جمع: ' + money(total)));

      const list = el('div', 'ev-list');
      rows.slice(0, 15).forEach((c, idx) => {
        const row = el('div', 'ev-item');
        const tt = el('div', 'ev-t');
        tt.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + (c.party || 'بدون نام')));
        tt.appendChild(el('div', 'ev-meta', dateLabel(c) + ' • ' + (c.kind === 'in' ? 'دریافتی' : 'صادره')));
        row.append(tt, el('div', 'ev-amt', NUM.format(c.amount)));
        list.appendChild(row);
      });
      card.appendChild(list);
    }

    if (SR.topic === 'loans') {
      const rows = srLoanRows(SR.y, SR.m, isYear, SR.loanSub);
      const total = rows.reduce((s2, r) => s2 + r.amount, 0);

      if (!rows.length) {
        card.appendChild(el('div', 'sr-empty-note', 'در این بازه زمانی قسطی ثبت نشده است'));
      }
      card.appendChild(el('div', 'sr-count', fa(rows.length) + ' قسط/وام در این دوره'));
      card.appendChild(el('div', 'sr-total', 'جمع اقساط: ' + money(total)));

      const list = el('div', 'ev-list');
      rows.slice(0, 15).forEach((r, idx) => {
        const row = el('div', 'ev-item');
        const tt = el('div', 'ev-t');
        tt.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + r.loan.title));
        tt.appendChild(el('div', 'ev-meta', fa(r.count) + ' قسط در این دوره'));
        row.append(tt, el('div', 'ev-amt', NUM.format(r.amount)));
        list.appendChild(row);
      });
      card.appendChild(list);
    }

    if (SR.topic === 'accounts') {
      const rows = srAccountRows(SR.y, SR.m, isYear, SR.accSub);
      const total = rows.reduce((s2, a) => s2 + a.amount, 0);

      if (!rows.length) {
        card.appendChild(el('div', 'sr-empty-note', 'در این بازه زمانی تعهدی ثبت نشده است'));
      }
      card.appendChild(el('div', 'sr-count', fa(rows.length) + ' مورد'));
      card.appendChild(el('div', 'sr-total', 'جمع: ' + money(total)));

      const list = el('div', 'ev-list');
      rows.slice(0, 15).forEach((a, idx) => {
        const row = el('div', 'ev-item');
        const tt = el('div', 'ev-t');
        tt.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + a.name));
        tt.appendChild(el('div', 'ev-meta', (a.kind === 'receivable' ? 'طلب' : 'بدهی') + (a.due ? (' • ' + dateLabel(a.due)) : '')));
        row.append(tt, el('div', 'ev-amt', NUM.format(a.amount)));
        list.appendChild(row);
      });
      card.appendChild(list);
    }
  }

  const btns = el('div', 'row-btns');
  btns.style.marginTop = '12px';

  const bDet = el('button', 'btn', 'جزئیات');
  bDet.type = 'button';
  bDet.addEventListener('click', () => openSmartDetails());

  const bWord = el('button', 'btn primary sr-export', 'صادر کردن گزارش');
  bWord.type = 'button';
  bWord.dataset.exp = '1';
  bWord.addEventListener('click', function (ev) {
    ev.preventDefault();
    try { if (typeof window.mycOpenExportMenu === 'function') window.mycOpenExportMenu(); } catch (e) { }
  });

  btns.append(bDet, bWord);
  card.appendChild(btns);

  host.appendChild(card);
}

function renderReport() { renderSmartReport(); }

function renderReportLegacy() {
  view.textContent = '';

  const now = todayJalali();
  const ym = S.reportYm || monthKey(now);

  const y = Math.floor(ym / 100);
  const m = ym % 100;

  const period = S.repPeriod || 'month';   // month | year
  const mode = S.repMode || 'none';        // none | cmp

  /* ---------- گزارش‌ساز ---------- */
  view.appendChild(reportComboBar());
  view.appendChild(reportSummaryCard());

  /* ---------- دکمه‌های گزارش ---------- */
  const repBtns = el('div', 'row-btns');
  repBtns.style.margin = '0 0 8px';

  const bText = el('button', 'btn ghost', '📝 گزارش متنی');
  bText.type = 'button';
  bText.addEventListener('click', () => openReportText('all'));

  const bWord = el('button', 'btn ghost', '📄 خروجی ورد');
  bWord.type = 'button';
  bWord.addEventListener('click', () => exportReportWord('all'));

  repBtns.append(bText, bWord);
  view.appendChild(repBtns);

  /* ---------- سرصفحه ---------- */
  const nav = el('div', 'mhead rep-head');

  const monthSel = document.createElement('select');
  MONTHS.forEach((mn, idx) => monthSel.add(new Option(mn, String(idx + 1))));
  monthSel.value = String(m);
  monthSel.disabled = period === 'year';

  const yearsSet = new Set(S.d.tx.map(x => x.jy));
  yearsSet.add(now.jy);
  const yearOpts = Array.from(yearsSet).sort((a, b) => b - a);
  const yearSel = document.createElement('select');
  yearOpts.forEach(v => yearSel.add(new Option(fa(v), String(v))));
  yearSel.value = String(y);

  const go = () => { S.reportYm = (+yearSel.value) * 100 + (+monthSel.value); render(); };
  monthSel.addEventListener('change', go);
  yearSel.addEventListener('change', go);

  const prev = el('button', 'navarrow', '‹');
  prev.addEventListener('click', () => { S.reportYm = shiftYm(ym, -1); render(); });
  const next = el('button', 'navarrow', '›');
  next.addEventListener('click', () => { S.reportYm = shiftYm(ym, 1); render(); });

  nav.append(prev, yearSel, monthSel, next);
  view.appendChild(nav);

  /* ---------- انتخاب بازه و حالت ---------- */
  const perSeg = el('div', 'seg');
  [['month', 'ماهانه'], ['year', 'سالانه']].forEach(([k, lbl]) => {
    const b = el('button', period === k ? 'on' : '', lbl);
    b.type = 'button';
    b.addEventListener('click', () => { S.repPeriod = k; render(); });
    perSeg.appendChild(b);
  });
  view.appendChild(perSeg);

  const modeSeg = el('div', 'seg');
  const modeBtn = el('button', mode === 'cmp' ? 'on' : '', mode === 'cmp' ? 'با مقایسه' : 'بدون مقایسه');
  modeBtn.type = 'button';
  modeBtn.style.width = '100%';
  modeBtn.addEventListener('click', () => {
    S.repMode = mode === 'cmp' ? 'none' : 'cmp';
    render();
  });
  modeSeg.appendChild(modeBtn);
  view.appendChild(modeSeg);

  /* ---------- جمع‌ها ---------- */
  const inRange = (x, yy, mm) => x.jy === yy && (mm === null || x.jm === mm);

  function totals(pred) {
    let inc = 0, exp = 0;
    for (const x of S.d.tx) {
      if (!pred(x)) continue;
      if (x.type === 'income') inc += x.amount; else exp += x.amount;
    }
    return { inc, exp };
  }

  const cmpYm = period === 'month' ? shiftYm(ym, -12) : ym - 100;
  const cmpY = Math.floor(cmpYm / 100);
  const cmpM = cmpYm % 100;

  const cur = totals(x => period === 'month' ? inRange(x, y, m) : inRange(x, y, null));
  const old = mode === 'cmp'
    ? totals(x => period === 'month' ? inRange(x, cmpY, cmpM) : inRange(x, cmpY, null))
    : { inc: 0, exp: 0 };

  const st = el('div', 'stats');
  const s1 = el('div', 'stat');
  s1.append(el('div', 'k', 'درآمد'), el('div', 'v green', NUM.format(cur.inc)));
  const s2 = el('div', 'stat');
  s2.append(el('div', 'k', 'هزینه'), el('div', 'v red', NUM.format(cur.exp)));
  const s3 = el('div', 'stat');
  s3.append(el('div', 'k', 'مانده'), el('div', 'v ' + (cur.inc - cur.exp >= 0 ? 'green' : 'red'), NUM.format(cur.inc - cur.exp)));
  st.append(s1, s2, s3);
  view.appendChild(st);

  if (mode === 'cmp') {
    const dInc = old.inc ? Math.round((cur.inc - old.inc) / old.inc * 100) : 0;
    const dExp = old.exp ? Math.round((cur.exp - old.exp) / old.exp * 100) : 0;
    const sum = el('div', 'hint');
    sum.style.textAlign = 'center';
    sum.textContent = 'در برابر ' + (period === 'month' ? MONTHS[cmpM - 1] + ' ' + fa(cmpY) : 'سال ' + fa(cmpY)) +
      ' · درآمد ' + fa(Math.abs(dInc)) + '٪ ' + (dInc >= 0 ? 'بیشتر' : 'کمتر') +
      ' · هزینه ' + fa(Math.abs(dExp)) + '٪ ' + (dExp >= 0 ? 'بیشتر' : 'کمتر');
    view.appendChild(sum);
  }

  /* ---------- ساخت نقاط ---------- */
  let points = [];
  let labels = [];

  if (period === 'month') {
    const len = monthLen(y, m);
    for (let d = 1; d <= len; d++) {
      labels.push(d % 5 === 0 || d === 1 ? fa(d) : '');
      points.push({
        x: d,
        inc: totals(x => inRange(x, y, m) && x.jd === d).inc,
        exp: totals(x => inRange(x, y, m) && x.jd === d).exp,
        inc2: mode === 'cmp' ? totals(x => inRange(x, cmpY, cmpM) && x.jd === d).inc : 0,
        exp2: mode === 'cmp' ? totals(x => inRange(x, cmpY, cmpM) && x.jd === d).exp : 0
      });
    }
  } else {
    for (let mm = 1; mm <= 12; mm++) {
      labels.push(MONTHS[mm - 1].slice(0, 4));
      points.push({
        x: mm,
        inc: totals(x => inRange(x, y, mm)).inc,
        exp: totals(x => inRange(x, y, mm)).exp,
        inc2: mode === 'cmp' ? totals(x => inRange(x, cmpY, mm)).inc : 0,
        exp2: mode === 'cmp' ? totals(x => inRange(x, cmpY, mm)).exp : 0
      });
    }
  }

  /* ---------- نمودار خطی ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const LW = 340, LH = 160, PAD = 22;
  const many = points.length;
  const pxOf = idx => PAD + idx * (LW - PAD * 2) / Math.max(1, many - 1);

  let maxV = 1;
  for (const p of points) {
    maxV = Math.max(maxV, p.inc, p.exp, p.inc2, p.exp2);
  }
  const pyOf = v => LH - PAD - (v / maxV) * (LH - PAD * 2);

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + LW + ' ' + LH);
  svg.setAttribute('class', 'linechart');

  for (let g = 0; g <= 3; g++) {
    const gy = PAD + g * (LH - PAD * 2) / 3;
    const ln = document.createElementNS(NS, 'line');
    ln.setAttribute('x1', PAD); ln.setAttribute('x2', LW - PAD);
    ln.setAttribute('y1', gy); ln.setAttribute('y2', gy);
    ln.setAttribute('class', 'gridline');
    svg.appendChild(ln);
  }

  function addPath(key, cls, dash) {
    const d = points.map((p, idx) => (idx ? 'L' : 'M') + pxOf(idx).toFixed(1) + ' ' + pyOf(p[key]).toFixed(1)).join(' ');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'spark ' + cls);
    if (dash) path.setAttribute('stroke-dasharray', '4 4');
    svg.appendChild(path);
    return path;
  }

  const paths = [];
  if (mode === 'cmp') {
    paths.push(addPath('inc2', 'incPrev', true));
    paths.push(addPath('exp2', 'expPrev', true));
  }
  paths.push(addPath('inc', 'in'));
  paths.push(addPath('exp', 'out'));

  points.forEach((p, idx) => {
    if (many > 16 && idx % 2) return;
    const c1 = document.createElementNS(NS, 'circle');
    c1.setAttribute('cx', pxOf(idx)); c1.setAttribute('cy', pyOf(p.inc));
    c1.setAttribute('r', 2.2); c1.setAttribute('class', 'dot in');
    svg.appendChild(c1);

    const c2 = document.createElementNS(NS, 'circle');
    c2.setAttribute('cx', pxOf(idx)); c2.setAttribute('cy', pyOf(p.exp));
    c2.setAttribute('r', 2.2); c2.setAttribute('class', 'dot out');
    svg.appendChild(c2);
  });

  points.forEach((p, idx) => {
    if (!labels[idx]) return;
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', pxOf(idx)); t.setAttribute('y', LH - 5);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'axlabel');
    t.textContent = labels[idx];
    svg.appendChild(t);
  });

  const chartBox = el('div', 'card pad chartbox');
  chartBox.appendChild(svg);
  view.appendChild(chartBox);

  requestAnimationFrame(() => {
    for (const p of paths) {
      try {
        const len = p.getTotalLength();
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
        requestAnimationFrame(() => {
          p.style.transition = 'stroke-dashoffset 1s ease';
          p.style.strokeDashoffset = '0';
        });
      } catch (e) { /* */ }
    }
  });

  const lg = el('div', 'legend');
  if (mode === 'cmp') {
    lg.append(
      el('span', 'lg-in', 'درآمد این دوره'),
      el('span', 'lg-out', 'هزینهٔ این دوره'),
      el('span', 'lg-incprev', 'درآمد دورهٔ قبل'),
      el('span', 'lg-expprev', 'هزینهٔ دورهٔ قبل')
    );
  } else {
    lg.append(el('span', 'lg-in', 'درآمد'), el('span', 'lg-out', 'هزینه'));
  }
  view.appendChild(lg);

  /* ---------- حقایق ---------- */
  const daysCount = period === 'month' ? monthLen(y, m) : 365;
  const facts = el('div', 'stats');
  const f1 = el('div', 'stat');
  f1.append(el('div', 'k', 'میانگین هزینهٔ روزانه'), el('div', 'v', NUM.format(Math.round(cur.exp / Math.max(1, daysCount)))));
  const f2 = el('div', 'stat');
  f2.append(el('div', 'k', 'درآمد روزانه'), el('div', 'v green', NUM.format(Math.round(cur.inc / Math.max(1, daysCount)))));
  const f3 = el('div', 'stat');
  f3.append(el('div', 'k', 'مانده'), el('div', 'v', NUM.format(cur.inc - cur.exp)));
  facts.append(f1, f2, f3);
  view.appendChild(facts);

  /* ---------- نمودار دایره‌ای ---------- */
  const PALETTE = ['#4f46e5', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#a855f7', '#64748b'];

  function donutFor(kind, yy, mm, isYear) {
    const map = new Map();
    for (const x of S.d.tx) {
      if (x.type !== kind) continue;
      if (isYear ? x.jy !== yy : !(x.jy === yy && x.jm === mm)) continue;
      const k = (x.cat || 'سایر').trim() || 'سایر';
      map.set(k, (map.get(k) || 0) + x.amount);
    }

    const all = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    if (!all.length) return null;

    const top = all.slice(0, 6);
    const restSum = all.slice(6).reduce((s2, e) => s2 + e[1], 0);
    if (restSum > 0) top.push(['سایر', restSum]);

    const total = top.reduce((s2, e) => s2 + e[1], 0) || 1;

    const R = 42, C = 2 * Math.PI * R;
    const dsvg = document.createElementNS(NS, 'svg');
    dsvg.setAttribute('viewBox', '0 0 120 120');
    dsvg.setAttribute('class', 'donut');

    const bgc = document.createElementNS(NS, 'circle');
    bgc.setAttribute('cx', 60); bgc.setAttribute('cy', 60); bgc.setAttribute('r', R);
    bgc.setAttribute('class', 'donut-bg');
    dsvg.appendChild(bgc);

    let acc = 0;
    top.forEach(([name, val], idx) => {
      const frac = val / total;
      const arc = document.createElementNS(NS, 'circle');
      arc.setAttribute('cx', 60); arc.setAttribute('cy', 60); arc.setAttribute('r', R);
      arc.setAttribute('stroke', PALETTE[idx % PALETTE.length]);
      arc.setAttribute('class', 'donut-arc');
      arc.setAttribute('stroke-dasharray', (frac * C).toFixed(2) + ' ' + C.toFixed(2));
      arc.setAttribute('stroke-dashoffset', (-acc * C).toFixed(2));
      arc.setAttribute('transform', 'rotate(-90 60 60)');
      dsvg.appendChild(arc);
      acc += frac;
    });

    const leg = el('div', 'donut-legend');
    top.forEach(([name, val], idx) => {
      const row = el('div', 'dleg-row');
      const dot = el('i', 'dleg-dot');
      dot.style.background = PALETTE[idx % PALETTE.length];
      row.appendChild(dot);
      row.appendChild(el('span', 'dleg-name', name));
      row.appendChild(el('span', 'dleg-val', Math.round(val / total * 100) + '٪'));
      leg.appendChild(row);
    });

    return { svg: dsvg, legend: leg };
  }

  function donutChart(kind, title) {
    const isYear = period === 'year';
    const cur = donutFor(kind, y, m, isYear);
    const prev = mode === 'cmp' ? donutFor(kind, cmpY, cmpM, isYear) : null;

    if (!cur && !prev) return;

    const card = el('div', 'card pad');
    const h = el('div', 'mhead');
    h.style.margin = '0 0 6px';
    h.appendChild(el('span', null, title));
    card.appendChild(h);

    const rowWrap = el('div', 'donut-row');

    const mkBlock = (data, label) => {
      if (!data) return null;
      const blk = el('div', 'donut-block');
      if (label) blk.appendChild(el('div', 'donut-cap', label));
      blk.appendChild(data.svg);
      blk.appendChild(data.legend);
      return blk;
    };

    const curLabel = isYear ? ('سال ' + fa(y)) : (MONTHS[m - 1] + ' ' + fa(y));
    const prevLabel = isYear ? ('سال ' + fa(cmpY)) : (MONTHS[cmpM - 1] + ' ' + fa(cmpY));

    const b1 = mkBlock(cur, mode === 'cmp' ? curLabel : '');
    if (b1) rowWrap.appendChild(b1);

    const b2 = mkBlock(prev, prevLabel);
    if (b2) rowWrap.appendChild(b2);

    card.appendChild(rowWrap);

    const btn = el('button', 'btn block', kind === 'income' ? 'لیست درآمدها' : 'لیست هزینه‌ها');
    btn.type = 'button';
    btn.style.marginTop = '10px';
    btn.addEventListener('click', () => openTxList(kind, y, m, period));
    card.appendChild(btn);

    view.appendChild(card);
  }

  donutChart('expense', 'سهم هزینه‌ها');
  donutChart('income', 'سهم درآمدها');

  /* ---------- بایگانی سالانه ---------- */
  const years = new Map();
  for (const x of S.d.tx) {
    if (!years.has(x.jy)) years.set(x.jy, { inc: 0, exp: 0 });
    const o = years.get(x.jy);
    if (x.type === 'income') o.inc += x.amount; else o.exp += x.amount;
  }

  if (years.size) {
    const mhead = el('div', 'mhead');
    mhead.appendChild(el('span', null, 'بایگانی سالانه'));
    view.appendChild(mhead);

    for (const [yy, o] of Array.from(years.entries()).sort((a, b) => b[0] - a[0])) {
      const row = el('div', 'card pad');
      row.style.marginBottom = '8px';
      row.style.cursor = 'pointer';

      const top2 = el('div');
      top2.style.display = 'flex';
      top2.style.justifyContent = 'space-between';
      top2.style.fontWeight = '800';
      top2.appendChild(el('span', null, 'سال ' + fa(yy)));
      top2.appendChild(el('span', null, NUM.format(o.inc - o.exp)));
      row.appendChild(top2);

      const line = el('div', 'm');
      line.style.fontSize = '11px';
      line.style.color = 'var(--muted)';
      line.textContent = 'درآمد ' + NUM.format(o.inc) + ' · هزینه ' + NUM.format(o.exp);
      row.appendChild(line);

      row.addEventListener('click', () => {
        S.reportYm = yy * 100 + 1;
        S.repPeriod = 'year';
        render();
      });

      view.appendChild(row);
    }
  }
}

function shiftYm(ym, delta) {
  let y = Math.floor(ym / 100), m = ym % 100;
  m += delta;
  while (m > 12) { m -= 12; y += 1; }
  while (m < 1) { m += 12; y -= 1; }
  return y * 100 + m;
}

/* ---------- ۹) فرم‌ها ---------- */
function openTx(existing) {
  try { S.txOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  try { refreshSmartLists(); } catch (e) { /* */ }
  const dlg = $('txDlg');
  $('txTitle').textContent = existing
    ? (existing.type === 'income' ? 'ویرایش درآمد' : 'ویرایش هزینه')
    : (S.txKind === 'income' ? 'درآمد جدید' : 'هزینهٔ جدید');
  $('txDelete').classList.toggle('hidden', !existing);

  S.editTx = existing ? existing.id : null;
  setSeg($('txKindSeg'), existing ? existing.type : S.txKind);
  $('txAmount').value = existing ? String(existing.amount) : '';
  $('txNote').value = existing ? existing.note : '';
  fillCats(existing ? existing.type : S.txKind, existing ? existing.cat : null);
  setDP($('dpTx'), existing ? existing : todayJalali());
  $('txAmountHint').textContent = existing ? money(existing.amount) : '';
  dlg.showModal();
}

function setSeg(seg, kind) {
  for (const b of seg.children) b.classList.toggle('on', b.dataset.kind === kind);
}

function segValue(seg) {
  const b = Array.from(seg.children).find(x => x.classList.contains('on'));
  return b ? b.dataset.kind : null;
}


/* ---------- پیشنهاد هوشمند متن‌ها ---------- */
function fillDatalist(id, values) {
  const dl = document.getElementById(id);
  if (!dl) return;

  dl.textContent = '';

  for (const v of Array.from(new Set((values || []).filter(Boolean)))) {
    const o = document.createElement('option');
    o.value = v;
    dl.appendChild(o);
  }
}

function refreshSmartLists() {
  fillDatalist('dlChqParty', S.d.cheques.map(c => c.party));
  fillDatalist('dlChqReason', S.d.cheques.map(c => c.reason));
  fillDatalist('dlAccName', S.d.accounts.map(a => a.name));
  fillDatalist('dlLoanTitle', S.d.loans.map(l => l.title));
  fillDatalist('dlLoanBank', S.d.loans.map(l => l.note));
  fillDatalist('dlTxNote', S.d.tx.map(x => x.note));
}

const CATS = {
  expense: ['خوراک', 'حمل‌ونقل', 'خانه', 'سلامت', 'پوشاک', 'تفریح', 'قبض', 'سایر'],
  income: ['حقوق', 'فروش', 'هدیه', 'سود', 'سایر']
};

function fillCats(kind, selected) {
  const inp = $('txCat');
  const dl = $('dlTxCat');
  if (!inp || !dl) return;

  inp.value = selected || '';

  const used = new Set();
  for (const x of S.d.tx) {
    if (x.type === kind && x.cat) used.add(x.cat);
  }

  const all = Array.from(new Set([].concat(CATS[kind] || [], Array.from(used))));

  dl.textContent = '';
  for (const c of all) {
    const o = document.createElement('option');
    o.value = c;
    dl.appendChild(o);
  }

  $('catLbl').textContent = kind === 'income' ? 'درآمد' : 'هزینه';
}

$('txKindSeg').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-kind]');
  if (!b) return;
  setSeg($('txKindSeg'), b.dataset.kind);
  fillCats(b.dataset.kind, null);

  if (!S.editTx) {
    $('txTitle').textContent = b.dataset.kind === 'income' ? 'درآمد جدید' : 'هزینهٔ جدید';
  }
});

$('chqKindSeg').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-kind]');
  if (!b) return;
  setSeg($('chqKindSeg'), b.dataset.kind);
});

$('txFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const amount = mycAmountOf('txAmount');
  if (!Number.isFinite(amount) || amount <= 0) {
    formError('tx', 'برای ثبت تراکنش چه چیزهایی لازم است؟',
      '۱) مبلغ را با عدد بنویس (فقط رقم)\n' +
      '۲) بقیهٔ موارد اختیاری‌اند؛ نوع، دسته و تاریخ پیش‌فرض دارند.\n\n' +
      'برای مبلغ بزرگ، بدون جداکننده بنویس؛ خود اپ جدا می‌کند.',
      'مبلغ را درست وارد کن');
    return;
  }
  formOk('tx');

  const type = segValue($('txKindSeg'));
  const dt = getDP($('dpTx'));
  const rec = {
    id: S.editTx || uid(), type: type, amount: amount,
    jy: dt.jy, jm: dt.jm, jd: dt.jd,
    cat: $('txCat').value, note: $('txNote').value.trim()
  };

  if (S.editTx) {
    const i = S.d.tx.findIndex(x => x.id === S.editTx);
    S.d.tx[i] = rec;
  } else {
    S.d.tx.push(rec);
  }
  save(); $('txDlg').close(); render();

  if (!S.editTx) {
    try {
      licDialog('تراکنش ثبت شد ✅',
        '<div class="bk-file">' +
        '<div class="bk-row"><span>نوع</span><b>' + (type === 'income' ? 'درآمد' : 'هزینه') + '</b></div>' +
        '<div class="bk-row"><span>عنوان</span><b>' + (rec.cat || '—') + '</b></div>' +
        '<div class="bk-row"><span>مبلغ</span><b>' + money(amount) + ' تومان</b></div>' +
        '<div class="bk-row"><span>به حروف</span><b>' + (window.mycWords ? window.mycWords(amount) : '') + ' تومان</b></div>' +
        '</div>',
        [{ t: 'عالی', primary: true }]
      );
    } catch (e) { toast('ثبت شد'); }
  } else {

    mycSmartSaved({
      title: 'تراکنش ویرایش شد',
      rows: [
        { k: 'عنوان', v: rec.cat || '—' },
        { k: 'مبلغ', v: money(mycAmountOf('txAmount')) + ' تومان' },
        { k: 'به حروف', v: (window.mycWords ? window.mycWords(mycAmountOf('txAmount')) : '') + ' تومان' },
        { k: 'تاریخ', v: dateLabel(dt) }
      ]
    });
    S.editTx = null;
    return;
  }

  S.editTx = null;
});

$('txCancel').addEventListener('click', () => $('txDlg').close());
$('txDelete').addEventListener('click', () => {
  const i = S.d.tx.findIndex(x => x.id === S.editTx);
  if (i < 0) return;
  const rec = S.d.tx[i];
  S.d.tx.splice(i, 1);
  save(); $('txDlg').close(); render();
  toast('حذف شد', () => { S.d.tx.splice(i, 0, rec); save(); render(); });
});

$('txAmount').addEventListener('input', () => {
  const v = mycAmountOf('txAmount');
  $('txAmountHint').textContent = v > 0 ? money(v) : '';
});

/* وام */
function openLoan(loan) {
  try { S.loanOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  S.editLoan = loan ? loan.id : null;
  $('loanTitle').textContent = loan ? 'ویرایش قسط/وام' : 'قسط/وام جدید';
  $('lApplyWrap').classList.toggle('hidden', !loan);
  $('lApplyAll').checked = false;
  $('lTitle').value = loan ? loan.title : '';
  $('lAmount').value = loan ? String(loan.defaultAmount) : '';
  $('lCount').value = loan ? String(loan.installments.length) : '12';
  $('lNote').value = loan ? loan.note : '';
  if ($('lBank')) $('lBank').value = loan ? (loan.bank || '') : '';
  $('lAmountHint').textContent = loan ? money(loan.defaultAmount) : '';
  const first = loan && loan.installments.length ? loan.installments[0] : todayJalali();
  setDP($('dpLoan'), first);
  $('lPaidWrap').classList.toggle('hidden', !!loan);
  $('lPaid').value = '0';
  mycOpenDlgSafe('loanDlg');
}

$('lAmount').addEventListener('input', () => {
  const v = mycAmountOf('lAmount');
  $('lAmountHint').textContent = v > 0 ? money(v) : '';
});

$('loanFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const title = $('lTitle').value.trim();
  const amount = mycAmountOf('lAmount');
  const count = clamp(parseInt($('lCount').value, 10) || 1, 1, 360);
  if (!title || !(amount > 0)) {
    formError('loan', 'برای ثبت قسط/وام چه چیزهایی لازم است؟',
      '۱) عنوان قسط/وام (مثلاً قسط خرید یخچال)\n' +
      '۲) مبلغ هر قسط به تومان\n' +
      'بقیهٔ موارد اختیاری‌اند؛ تعداد و تاریخ پیش‌فرض دارند.\n\n' +
      'اگر قسط/وام قبلاً شروع شده، تعداد اقساط پرداخت‌شده را هم وارد کن.',
      'عنوان و مبلغ قسط لازم است');
    return;
  }
  formOk('loan');

  const start = getDP($('dpLoan'));
  const note = $('lNote').value.trim();
  const bank = ($('lBank') ? $('lBank').value.trim() : '');

  if (S.editLoan) {
    const loan = S.d.loans.find(l => l.id === S.editLoan);
    if (loan) {
      const applyAll = $('lApplyAll').checked;
      const unpaid = loan.installments.filter(i => !i.paid).sort((a, b) => jdnOf(a) - jdnOf(b));
      const paid = loan.installments.filter(i => i.paid);
      const target = Math.max(0, count - paid.length);
      const applyEdit = function () {
      const next = [];
      for (let i = 0; i < target; i++) {
        const prev = unpaid[i];
        const d = addMonths(start.jy, start.jm, start.jd, paid.length + i);
        const amt = prev ? ((applyAll || !prev.custom) ? amount : prev.amount) : amount;
        next.push({
          id: prev ? prev.id : uid(), amount: amt, jy: d.jy, jm: d.jm, jd: d.jd,
          paid: false, custom: prev ? (prev.custom && !applyAll) : false
        });
      }
      loan.title = title; loan.note = note; loan.defaultAmount = amount;
    loan.bank = bank;
      loan.installments = paid.concat(next).sort((a, b) => jdnOf(a) - jdnOf(b));
      save(); $('loanDlg').close(); render(); mycSmartSaved({
      title: 'قسط/وام ویرایش شد',
      rows: [
        { k: 'عنوان', v: (loan && loan.title) ? loan.title : '—' },
        { k: 'مبلغ کل', v: money(loan ? loan.defaultAmount : 0) + ' تومان' },
        { k: 'به حروف', v: (window.mycWords ? window.mycWords(loan ? loan.defaultAmount : 0) : '') + ' تومان' }
      ]
    });
      };

      if (unpaid.length > target) {
        mycConfirm('تعداد اقساط کم می‌شود؛ ' + fa(unpaid.length - target) + ' قسط حذف خواهد شد. مطمئنی؟',
          applyEdit, null,
          { danger: true, title: 'کاهش تعداد اقساط', icon: '⚠', yes: 'ادامه بده' });
      } else {
        applyEdit();
      }
    }
    return;
  }

  const installments = [];
  const paidCount = S.editLoan ? 0 : clamp(parseInt($('lPaid').value, 10) || 0, 0, count - 1);
  for (let i = 0; i < count; i++) {
    const d = addMonths(start.jy, start.jm, start.jd, i);
    installments.push({
      id: uid(), amount: amount, jy: d.jy, jm: d.jm, jd: d.jd,
      paid: i < paidCount, custom: false
    });
  }
  S.d.loans.push(normalizeLoan({ id: uid(), title: title, note: note, bank: bank, defaultAmount: amount, installments: installments }));
  save(); $('loanDlg').close(); S.oblTab = 'loans'; render();
  toast(paidCount
    ? 'قسط/وام ثبت شد؛ ' + fa(paidCount) + ' قسط پرداخت‌شده و ' + fa(count - paidCount) + ' قسط باقی‌مانده'
    : fa(count) + ' قسط ساخته شد');
});

$('loanCancel').addEventListener('click', () => $('loanDlg').close());

/* قسط */
function openInst(loan, inst) {
  try { S.instOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  S.editInstLoan = loan.id;
  S.editInst = inst.id;
  $('iAmount').value = String(inst.amount);
  /* مبلغ قسط با money.js نمایش داده می‌شود */
  $('iPaid').checked = !!inst.paid;
  setDP($('dpInst'), inst);
  $('instDlg').showModal();
}

$('iAmount').addEventListener('input', () => {
  const v = mycAmountOf('iAmount');
  /* مبلغ قسط با money.js نمایش داده می‌شود */
});

$('instFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const loan = S.d.loans.find(l => l.id === S.editInstLoan);
  if (!loan) return;
  const inst = loan.installments.find(i => i.id === S.editInst);
  if (!inst) return;

  const amount = mycAmountOf('iAmount');
  if (!(amount > 0)) {
    formError('inst', 'برای ثبت قسط چه چیزهایی لازم است؟',
      '۱) مبلغ قسط به تومان (بزرگ‌تر از صفر)\n' +
      'تاریخ و وضعیت پرداخت پیش‌فرض دارند و اختیاری‌اند.\n\n' +
      'اگر مبلغ این قسط با بقیه فرق دارد، همان‌جا تغییرش بده.',
      'مبلغ قسط لازم است');
    return;
  }
  formOk('inst');
  const dt = getDP($('dpInst'));

  if (amount !== loan.defaultAmount) inst.custom = true;
  inst.amount = amount;
  inst.jy = dt.jy; inst.jm = dt.jm; inst.jd = dt.jd;
  inst.paid = $('iPaid').checked;
  if (inst.paid) { if (!inst.paidAt) inst.paidAt = Date.now(); } else delete inst.paidAt;

  save(); $('instDlg').close(); render(); mycSmartSaved({
      title: 'قسط ذخیره شد',
      rows: [
        { k: 'مبلغ قسط', v: money(mycAmountOf('iAmount')) + ' تومان' },
        { k: 'به حروف', v: (window.mycWords ? window.mycWords(mycAmountOf('iAmount')) : '') + ' تومان' },
        { k: 'تاریخ', v: (function(){ try { return dateLabel(getDP($('dpInst'))); } catch (e) { return '—'; } })() }
      ]
    });
});

$('instCancel').addEventListener('click', () => $('instDlg').close());
$('instDelete').addEventListener('click', () => {
  const loan = S.d.loans.find(l => l.id === S.editInstLoan);
  if (!loan) return;
  mycConfirm('این قسط حذف شود؟', function () {
    const idx = loan.installments.findIndex(i => i.id === S.editInst);
    const rec = loan.installments[idx];
    loan.installments.splice(idx, 1);
    save(); $('instDlg').close(); render();
    toast('حذف شد', () => { loan.installments.splice(idx, 0, rec); save(); render(); });
  }, null, { danger: true, title: 'حذف قسط', icon: '🗑', yes: 'حذف کن' });
});

/* چک */
function openCheque(c) {
  try { S.chqOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  S.editChq = c ? c.id : null;
  $('chqTitle').textContent = c ? 'ویرایش چک' : 'چک جدید';
  $('chqDelete').classList.toggle('hidden', !c);
  setSeg($('chqKindSeg'), c ? c.kind : 'in');

  /* اگر تصویر در فایل ذخیره شده، به‌صورت غیرهمزمان بارگذاری شود */
  if (c && !c.photo && c.photoPath) {
    try {
      MYC_CHEQ.photoUrl(c, function (url) {
        if (url) { try { setChqPhoto(url); } catch (e) { } }
      });
    } catch (e) { }
  }
  $('cAmount').value = c ? String(c.amount) : '';
  try { if (window.mycMoneySet) window.mycMoneySet('cAmount', c ? c.amount : ''); } catch (e) { }
  $('cParty').value = c ? c.party : '';
  $('cNumber').value = c ? c.number : '';
  $('cBank').value = c ? c.bank : '';
  $('cNid').value = c ? c.nid : '';
  $('cReason').value = c ? c.reason : '';
  $('cStatus').value = c ? c.status : 'open';
  $('cDepBank').value = c ? c.depBank : '';
  try {
    if ($('cSayadReg')) $('cSayadReg').checked = c ? !!c.sayadReg : false;
    if ($('cSayadOk')) $('cSayadOk').checked = c ? !!c.sayadOk : false;
    syncSayad();
  } catch (e) { }
  $('cNote').value = c ? c.note : '';
  $('cRaw').value = c ? (c.raw || '') : '';
  $('cIban').value = c ? (c.iban || '') : '';
  if ($('cAccount')) $('cAccount').value = c ? (c.account || '') : '';
  photoReset(c ? (c.photo || '') : '');
  setDP($('dpChq'), c || todayJalali());
  mycOpenDlgSafe('chqDlg');
}


/* ================= سامانهٔ صیاد: ثبت و تأیید ================= */
function syncSayad() {
  try {
    var kindEl = $('chqKindSeg');
    var kind = kindEl ? (typeof segValue === 'function' ? segValue(kindEl) : 'in') : 'in';
    var isIn = kind === 'in';

    var reg = $('cSayadReg');
    var ok = $('cSayadOk');
    var okBox = $('sayadOkBox');
    var regWarn = $('sayadRegWarn');
    var okWarn = $('sayadOkWarn');

    if (!reg || !ok) return;

    /* گزینهٔ تأیید گیرنده فقط برای دریافتی */
    if (okBox) okBox.style.display = isIn ? '' : 'none';

    /* هیچ اجباری نیست؛ هر دو گزینه آزادند */
    ok.disabled = false;

    try { ok.closest('.sayad-chk').classList.remove('sayad-disabled'); } catch (e) { }

    if (regWarn) regWarn.style.display = 'none';
    if (okWarn) okWarn.style.display = 'none';
  } catch (e) { }
}

function sayadBlockedMessage() {
  try {
    mycConfirm(
      'این چک از سوی صاحب چک در سامانهٔ صیاد ثبت نگردیده است؛ بنابراین امکان تأیید آن توسط گیرنده وجود ندارد.\n\nاول باید صادرکننده چک را در سامانهٔ صیاد ثبت کند، سپس شما تأیید کنید.',
      null,
      null,
      {
        title: 'امکان تأیید وجود ندارد',
        icon: '⚠',
        yes: 'متوجه شدم',
        no: '',
        danger: true
      }
    );
  } catch (e) {
    try { toast('ابتدا چک باید در سامانهٔ صیاد ثبت شود'); } catch (e2) { }
  }
}

try {
  if ($('cSayadReg')) {
    $('cSayadReg').addEventListener('change', function () {
      syncSayad();
    });
  }

  if ($('cSayadOk')) {
    $('cSayadOk').addEventListener('change', function () {
      syncSayad();
    });
  }

  if ($('chqKindSeg')) {
    $('chqKindSeg').addEventListener('click', function () {
      setTimeout(syncSayad, 30);
    });
  }
} catch (e) { }

$('chqFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const amount = mycAmountOf('cAmount');
  const party = $('cParty').value.trim();
  var missItems = [];
  if (!(amount > 0)) missItems.push('مبلغ چک');
  if (!party) missItems.push('نام طرف حساب');

  if (missItems.length) {
    formError('chq',
      missItems.length > 1 ? 'دو مورد لازم است' : 'یک مورد لازم است',
      '۱) مبلغ چک را با عدد بنویس (مثلاً ۵٬۰۰۰٬۰۰۰)\n' +
      '۲) نام صاحب چک یا در وجه را کامل بنویس\n' +
      'بقیهٔ موارد (شماره چک، بانک، صیاد، شبا، QR) همه اختیاری‌اند.',
      missItems.join(' و ') + ' را باید وارد کنی',
      { items: missItems, focus: (!(amount > 0) ? 'cAmount' : 'cParty') }
    );
    return;
  }

  formOk('chq');

  const dt = getDP($('dpChq'));
  const rec = {
    id: S.editChq || uid(),
    kind: segValue($('chqKindSeg')),
    amount: amount, jy: dt.jy, jm: dt.jm, jd: dt.jd,
    party: party,
    number: $('cNumber').value.trim(),
    bank: $('cBank').value.trim(),
    nid: $('cNid').value.trim(),
    reason: $('cReason').value.trim(),
    status: $('cStatus').value,
    depBank: $('cDepBank').value.trim(),
    confirmed: false,
    sayadReg: ($('cSayadReg') ? $('cSayadReg').checked : false),
    sayadOk: ($('cSayadOk') ? $('cSayadOk').checked : false),
    iban: $('cIban').value.trim(),
    account: ($('cAccount') ? $('cAccount').value.trim() : ''),
    photo: chqPhotoData || '',
    raw: $('cRaw').value.trim(),
    note: $('cNote').value.trim()
  };

  /* ذخیره در پایگاه داده؛ پیام موفقیت فقط پس از تأیید ذخیره */
  var __savedOk = false;
  try {
    MYC_CHEQ.save(rec, function (ok) { __savedOk = !!ok; });
  } catch (e) { __savedOk = false; }

  if (!__savedOk) {
    try { toast('ذخیرهٔ چک انجام نشد؛ دوباره تلاش کن'); } catch (e) { }
    return;
  }

  $('chqDlg').close();

  /* بازگشت دقیق به نقطهٔ مبدأ */
  try { MYC_ORIGIN.restore(S.chqOrigin); } catch (e) { }
  /* پیام هوشمند ذخیرهٔ چک */
  (function () {
    try {
      var nm = '';
      try { nm = userName() || ''; } catch (e) { }

      var kindLbl = rec.kind === 'in' ? 'چک دریافتی' : 'چک صادره';
      var act = S.editChq ? 'ویرایش شد' : 'ثبت شد';

      var lines2 = [];
      lines2.push('<div class="bk-row"><span>نوع</span><b>' + kindLbl + '</b></div>');
      lines2.push('<div class="bk-row"><span>مبلغ</span><b>' + money(rec.amount) + ' تومان</b></div>');
      lines2.push('<div class="bk-row"><span>به حروف</span><b>' + (window.mycWords ? window.mycWords(rec.amount) : '') + ' تومان</b></div>');
      lines2.push('<div class="bk-row"><span>طرف حساب</span><b>' + (rec.party || '—') + '</b></div>');
      lines2.push('<div class="bk-row"><span>سررسید</span><b>' + dateLabel(rec) + '</b></div>');

      var sayadTxt = '';

      if (rec.sayadReg) {
        sayadTxt = 'در سامانهٔ صیاد ثبت شده است';
        if (rec.kind === 'in' && rec.sayadOk) {
          sayadTxt += ' و تأیید گیرنده انجام شده است';
        }
      } else {
        sayadTxt = 'در سامانهٔ صیاد ثبت نشده است';
      }

      lines2.push('<div class="bk-row"><span>صیاد</span><b>' + sayadTxt + '</b></div>');

      var yes = !!rec.sayadReg && (rec.kind !== 'in' || !!rec.sayadOk);

      licDialog(
        (nm ? nm + ' جان، ' : '') + kindLbl + ' ' + act + ' ✅',
        '<div class="bk-file">' + lines2.join('') + '</div>' +
        '<p class="lic-hint">' + (yes ? '✅ در سامانهٔ صیاد ثبت و تأیید شده است.' : 'ثبت در سامانهٔ صیاد اختیاری است و برای ذخیرهٔ چک لازم نیست.') + '</p>',
        [{ t: 'عالی', primary: true }]
      );
    } catch (e) {
      toast(S.editChq ? 'چک ویرایش شد' : 'چک ثبت شد');
    }
  })();
  S.editChq = null;
});

$('chqCancel').addEventListener('click', () => $('chqDlg').close());
$('chqDelete').addEventListener('click', () => {
  const i = S.d.cheques.findIndex(x => x.id === S.editChq);
  if (i < 0) return;
  const rec = S.d.cheques[i];

  mycConfirm('این چک حذف شود؟', function () {
    var ok = false;
    try { MYC_CHEQ.remove(rec.id, function (r) { ok = !!r; }); } catch (e) { ok = false; }

    if (!ok) { toast('حذف انجام نشد'); return; }

    $('chqDlg').close();
    try { MYC_ORIGIN.restore(S.chqOrigin); } catch (e) { }

    toast('حذف شد', function () {
      try { MYC_CHEQ.save(rec, function () { render(); }); } catch (e) { }
    });
  }, null, { danger: true, title: 'حذف چک', icon: '🗑', yes: 'حذف کن' });
});

/* حساب */
/* گارد سراسری: باز شدن هر <dialog> نباید اسکرول صفحه را جابه‌جا کند */
(function () {
  try {
    if (!window.HTMLDialogElement || window.__mycShowModalGuard) return;
    window.__mycShowModalGuard = true;
    var orig = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
      var y = document.body ? document.body.scrollTop : 0;
      /* هر بار باز شدن فرم، مهر زمانی ضدثبت‌تکراری همان فرم پاک شود تا ثبت جدید سریع مسدود نشود */
      try { this.querySelectorAll('form').forEach(function (f) { try { f.dataset.lastSubmit = '0'; } catch (e) { } }); } catch (e) { }
      var r = orig.apply(this, arguments);
      var restore = function () { try { if (document.body && Math.abs(document.body.scrollTop - y) > 0.5) document.body.scrollTop = y; } catch (e) { } };
      try { requestAnimationFrame(restore); } catch (e) { }
      setTimeout(restore, 120);
      setTimeout(restore, 320);
      return r;
    };
  } catch (e) { }
})();

function mycOpenDlgSafe(dlgOrId) {
  var dlg = (typeof dlgOrId === 'string') ? document.getElementById(dlgOrId) : dlgOrId;
  if (!dlg) return;
  try {
    if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1');
    dlg.showModal();
    /* فوکوس خودکار مرورگر ممکن است روی یک ورودی بیفتد و کیبورد/اسکرول را باز کند؛
       فوکوس را بدون اسکرول روی خود پنجره قرار می‌دهیم */
    try {
      var ae = document.activeElement;
      if (ae && ae !== dlg && dlg.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
        try { ae.blur(); } catch (e) { }
      }
      dlg.focus({ preventScroll: true });
    } catch (e) { try { dlg.focus(); } catch (e2) { } }
  } catch (e) { }
}

function openAccount(a) {
  try { S.accOrigin = MYC_ORIGIN.capture(); } catch (e) { }
  S.editAcc = a ? a.id : null;
  $('accTitle').textContent = a ? 'ویرایش طلب/بدهی' : 'طلب/بدهی جدید';
  $('accDelete').classList.toggle('hidden', !a);
  setSeg($('accKindSeg'), a ? a.kind : 'receivable');
  S.accPayType = (a && a.kind === 'payable') ? 'pay' : 'receive';
  $('aName').value = a ? a.name : '';
  try { window.mycMoneySet('aAmount', a ? a.amount : ''); } catch (e) { $('aAmount').value = a ? String(a.amount) : ''; }
  $('aAmountHint').textContent = a ? money(a.amount) : '';
  $('aNote').value = a ? (a.note || '') : '';
  $('aSettled').checked = a ? !!a.settled : false;
  setDP($('dpAcc'), a ? a : todayJalali());
  S.accDue = a && a.due ? a.due : todayJalali();
  S.accNoDue = a ? !a.due : false;
  setDP($('dpAccDue'), S.accDue);
  $('accNoDue').textContent = S.accNoDue ? 'بدون وعده ✓' : 'بدون وعده';
  S.accPayments = a && Array.isArray(a.payments) ? a.payments.slice() : [];
  paintAccPayments();
  try { paintAccType(); } catch (e) { }
  mycOpenDlgSafe('accDlg');
}

/* نمایش فهرست پرداخت‌ها و مانده */
function paintAccType() {
  var box = document.getElementById('accPayType');
  if (!box) return;
  box.querySelectorAll('button[data-t]').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-t') === S.accPayType);
  });
}

function paintAccPayments() {
  try {
    var box = document.getElementById('accPayList');
    var sumEl = document.getElementById('accPaySum');
    var hint = document.getElementById('accPayHint');
    if (!box) return;

    var amount = 0;
    try { amount = mycAmountOf('aAmount'); } catch (e) { amount = 0; }

    var kind = 'receivable';
    try { kind = segValue($('accKindSeg')); } catch (e) { }

    var list = S.accPayments || [];
    var sumR = 0, sumP = 0;
    list.forEach(function (p2) {
      var t = p2.type === 'pay' ? 'pay' : (p2.type === 'receive' ? 'receive' : (kind === 'payable' ? 'pay' : 'receive'));
      if (t === 'pay') sumP += Number(p2.amt) || 0; else sumR += Number(p2.amt) || 0;
    });

    var reduceSum = (kind === 'payable') ? sumP : sumR;
    var remain = (kind === 'payable')
      ? Math.max(0, amount + sumR - sumP)
      : Math.max(0, amount + sumP - sumR);

    box.textContent = '';

    if (!list.length) box.appendChild(el('div', 'acc-pay-empty', 'هنوز دریافت یا پرداختی ثبت نشده است'));

    list.forEach(function (p2) {
      var row = el('div', 'acc-pay-row');
      var isPay = (p2.type === 'pay') || (!p2.type && kind === 'payable');
      row.appendChild(el('span', 'acc-pay-tag ' + (isPay ? 'pay' : 'recv'), isPay ? 'پرداخت' : 'دریافت'));
      row.appendChild(el('span', 'acc-pay-amt', (isPay ? '−' : '+') + NUM.format(p2.amt)));
      row.appendChild(el('span', 'acc-pay-date', p2.date ? dateLabel(p2.date) : ''));

      var del = el('button', 'acc-pay-del', '✕');
      del.type = 'button';
      del.setAttribute('aria-label', 'حذف تراکنش');
      del.addEventListener('click', function () {
        var i = S.accPayments.indexOf(p2);
        if (i >= 0) S.accPayments.splice(i, 1);
        paintAccPayments();
        toast('تراکنش حذف شد');
      });
      row.appendChild(del);
      box.appendChild(row);
    });

    if (sumEl) sumEl.textContent = NUM.format(sumR) + ' / ' + NUM.format(sumP);
    if (hint) {
      hint.textContent = 'مانده: ' + money(remain) +
        (remain <= 0 && amount > 0 ? ' — تسویه‌شده' : '') +
        ' (دریافت: ' + money(sumR) + ' · پرداخت: ' + money(sumP) + ')';
    }

    try {
      var chk = document.getElementById('aSettled');
      if (chk) chk.checked = (amount > 0 && remain <= 0);
    } catch (e) { }
  } catch (e) { }
}

$('aAmount').addEventListener('input', function () { try { paintAccPayments(); } catch (e) { } });



$('accPayAdd').addEventListener('click', function () {
  try {
    var v = mycAmountOf('accPayAmt');
    if (!(v > 0)) { toast('مبلغ پرداخت/دریافت را وارد کن'); return; }
    var kindNow = segValue($('accKindSeg'));
    var amountNow = mycAmountOf('aAmount');
    var sumsNow = { r: 0, p: 0 };
    (S.accPayments || []).forEach(function (p2) {
      var t = p2.type === 'pay' ? 'pay' : (p2.type === 'receive' ? 'receive' : (kindNow === 'payable' ? 'pay' : 'receive'));
      if (t === 'pay') sumsNow.p += Number(p2.amt) || 0; else sumsNow.r += Number(p2.amt) || 0;
    });
    var reduce = (S.accPayType === 'pay') ? (kindNow === 'payable') : (kindNow === 'receivable');
    var remainNow = (kindNow === 'payable') ? (amountNow + sumsNow.r - sumsNow.p) : (amountNow + sumsNow.p - sumsNow.r);
    if (reduce && v > remainNow + 0.5) {
      try { toast('مبلغ واردشده از مانده (' + money(remainNow) + ') بیشتر است'); } catch (e) { }
      return;
    }
    S.accPayments = S.accPayments || [];
    S.accPayments.push({ id: uid(), amt: v, date: todayJalali(), type: S.accPayType, acc: S.editAcc || null });
    document.getElementById('accPayAmt').value = '';
    paintAccPayments();
    toast('پرداخت ثبت شد');
  } catch (e) { }
});

$('accNoDue').addEventListener('click', () => {
  S.accNoDue = !S.accNoDue;
  $('accNoDue').textContent = S.accNoDue ? 'بدون وعده ✓' : 'بدون وعده';
});

$('accKindSeg').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-kind]');
  if (b) setSeg($('accKindSeg'), b.dataset.kind);
});

$('aAmount').addEventListener('input', () => {
  const v = mycAmountOf('aAmount');
  $('aAmountHint').textContent = v > 0 ? money(v) : '';
});

$('accFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const name = $('aName').value.trim();
  const amount = mycAmountOf('aAmount');
  if (!name || !(amount > 0)) {
    formError('acc', 'برای ثبت طلب یا بدهی چه چیزهایی لازم است؟',
      '۱) نام شخص یا شرکت\n' +
      '۲) مبلغ به تومان\n' +
      'بقیهٔ موارد اختیاری‌اند؛ نوع و وعدهٔ تسویه پیش‌فرض دارند.\n\n' +
      'طلب = پولی که باید بگیری، بدهی = پولی که باید بدهی.',
      'نام و مبلغ لازم است');
    return;
  }
  formOk('acc');

  const dt = getDP($('dpAcc'));
  const due = S.accNoDue ? null : getDP($('dpAccDue'));
  const kind = segValue($('accKindSeg'));
  const recId = S.editAcc || uid();

  var payments = (S.accPayments || []).map(function (p2) {
    return { id: p2.id || uid(), amt: Number(p2.amt) || 0, date: p2.date || todayJalali(), type: p2.type || ((kind === 'payable') ? 'pay' : 'receive'), acc: recId, auto: !!p2.auto };
  });

  function sumsOf(arr) {
    var r = 0, p = 0;
    arr.forEach(function (x) {
      var t = x.type === 'pay' ? 'pay' : (x.type === 'receive' ? 'receive' : (kind === 'payable' ? 'pay' : 'receive'));
      if (t === 'pay') p += x.amt; else r += x.amt;
    });
    return { r: r, p: p };
  }
  function remainOf(arr) {
    var s2 = sumsOf(arr);
    return (kind === 'payable') ? Math.max(0, amount + s2.r - s2.p) : Math.max(0, amount + s2.p - s2.r);
  }

  /* تیک «تسویه» = ثبت یک تراکنش برای باقی‌مانده */
  var wantSettled = $('aSettled').checked;
  if (wantSettled && remainOf(payments) > 0) {
    payments.push({ id: uid(), amt: remainOf(payments), date: todayJalali(), type: (kind === 'payable' ? 'pay' : 'receive'), acc: recId, auto: true });
  }
  if (!wantSettled) payments = payments.filter(function (p2) { return !p2.auto; });

  var sums = sumsOf(payments);
  var remainFinal = remainOf(payments);

  const rec = {
    id: recId,
    name: name, amount: amount, kind: kind,
    jy: dt.jy, jm: dt.jm, jd: dt.jd,
    due: due,
    payments: payments,
    paid: (kind === 'payable') ? sums.p : sums.r,
    settled: remainFinal <= 0,
    note: $('aNote').value.trim()
  };

  if (S.editAcc) {
    const i = S.d.accounts.findIndex(x => x.id === S.editAcc);
    S.d.accounts[i] = rec;
  } else {
    S.d.accounts.push(rec);
  }
  save(); $('accDlg').close(); S.oblTab = 'accounts'; render();
  toast(S.editAcc ? 'ویرایش شد' : 'حساب ثبت شد');
  S.editAcc = null;
});

$('accCancel').addEventListener('click', () => $('accDlg').close());
$('accDelete').addEventListener('click', () => {
  const i = S.d.accounts.findIndex(x => x.id === S.editAcc);
  if (i < 0) return;
  const rec = S.d.accounts[i];
  S.d.accounts.splice(i, 1);
  save(); $('accDlg').close(); render();
  toast('حذف شد', () => { S.d.accounts.splice(i, 0, rec); save(); render(); });
});

/* ---------- ۱۰) پیامک ---------- */
function parseSms(text) {
  const t = String(text || '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  let amount = 0;
  const m = t.match(/([0-9][0-9,٬.\s]{3,})\s*(ریال|تومان|تومن)/);
  if (m) amount = Number(m[1].replace(/[^0-9]/g, ''));

  let date = null;
  const dm = t.match(/(1[34][0-9]{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (dm) {
    const y = +dm[1], mo = +dm[2], d = +dm[3];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) date = { jy: y, jm: mo, jd: d };
  }

  let type = 'expense';
  if (/(واریز|دریافت|به حساب شما|افزایش موجودی)/.test(t)) type = 'income';

  return { amount: amount, date: date, type: type };
}

$('smsFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  const r = parseSms($('smsText').value);
  if (!r.amount) { toast('مبلغی در متن پیدا نشد'); return; }
  $('smsDlg').close();
  S.txKind = r.type;
  openTx(null);
  $('txAmount').value = String(r.amount);
  $('txAmountHint').textContent = money(r.amount);
  setSeg($('txKindSeg'), r.type);
  fillCats(r.type, null);
  if (r.date) setDP($('dpTx'), r.date);
});

$('smsCancel').addEventListener('click', () => $('smsDlg').close());

/* ---------- ۱۱) ناوبری ---------- */
$('nav').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-tab]');
  if (!b) return;

  if (typeof closeRing === 'function') closeRing();
  S.tab = b.dataset.tab;
  S.detailLoan = null;
  render();
});

if ($('fnHome')) $('fnHome').addEventListener('click', () => {
  closeRing();
  if (!$('editor').classList.contains('hide')) closeEditor();
  S.detailLoan = null;
  S.tab = 'home';
  render();
});

if ($('fnBack')) $('fnBack').addEventListener('click', () => {
  if (window.onAndroidBack) window.onAndroidBack();
});

/* ---------- درباره ---------- */
function openAbout() {
  try {
    const bt = $('buildTag');
    if (bt) bt.textContent = '۲.۰ (' + BUILD_TAG + ')';
  } catch (e) { /* */ }

  const wrap = $('demoWrap');
  if (wrap) wrap.classList.toggle('hidden', !S.d.settings.demo);
  $('aboutDlg').showModal();
}

if ($('demoReset')) $('demoReset').addEventListener('click', () => {
  mycConfirm('همهٔ داده‌های آزمایشی پاک شود؟ این کار قابل بازگشت نیست.', function () {
    S.d.loans = [];
    S.d.cheques = [];
    S.d.accounts = [];
    S.d.tx = [];
    S.d.notes = [];
    S.d.settings.demo = false;
    save();
    render();
    $('aboutDlg').close();
    toast('داده‌های تست پاک شد — آمادهٔ استفاده');
  }, null, { danger: true, title: 'پاک‌کردن دادهٔ آزمایشی', icon: '🗑', yes: 'پاک کن' });
});
let logoTimer = null;

$('aboutBtn').addEventListener('click', () => {
  const btn = $('aboutBtn');
  btn.classList.remove('boom');
  void btn.offsetWidth;
  btn.classList.add('boom');

  try { petalShower(); } catch (e) { /* */ }

  if (logoTimer) {
    clearTimeout(logoTimer);
    logoTimer = null;
    openAbout();
    return;
  }

  logoTimer = setTimeout(() => { logoTimer = null; }, 420);
});
$('titleWrap').addEventListener('click', openAbout);
$('aboutClose').addEventListener('click', () => $('aboutDlg').close());
if ($('aboutRenewBtn')) $('aboutRenewBtn').addEventListener('click', () => { try { $('aboutDlg').close(); openRenewal(); } catch (e) { } });

let navTap = {};
let fabTap = 0;

try { $('fab').setAttribute('aria-label', 'ثبت تراکنش'); } catch (e) { }
$('fab').addEventListener('click', () => {
  fabAdd();
});

function fabAdd() {
  /* صفحهٔ اصلی: پنل یادآوری‌ها (یادآوری‌های فعال + یادآور جدید) */
  if (S.tab === 'home') {
    try {
      if (window.MYC_QUICKADD && typeof MYC_QUICKADD.openList === 'function') {
        MYC_QUICKADD.openList();
        return;
      }
    } catch (e) { }
    openRem(null);
    return;
  }

  if (S.tab === 'notes') newNote();

  else if (S.tab === 'tx') {
    if (S.txFilter === 'income') S.txKind = 'income';
    else if (S.txFilter === 'expense') S.txKind = 'expense';
    openTx(null);
  }

  else if (S.tab === 'obl') {
    if (S.oblTab === 'cheques') openCheque(null);
    else if (S.oblTab === 'loans') openLoan(null);
    else if (S.oblTab === 'rems') openRem(null);
    else openAccount(null);
  }

  else if (S.tab === 'report') openTx(null);
  else openTx(null);
}

function doBackup() {
  const payload = backupPayload();

  let saved = false;
  let where = '';

  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.saveDocs === 'function') {
      AndroidAqsat.saveDocs(backupName(), payload);
      saved = true;
      where = 'Documents/MyC';
    }
  } catch (e) { }

  if (!saved) {
    try {
      if (window.AndroidAqsat && typeof AndroidAqsat.saveFile === 'function') {
        saved = AndroidAqsat.saveFile(backupName(), payload) === true;
        if (saved) where = 'Download';
      }
    } catch (e) { }
  }

  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.autoBackup === 'function') {
      const nm = AndroidAqsat.autoBackup(payload);
      if (nm && !saved) { saved = true; where = 'Documents/MyC'; }
    }
  } catch (e) { }

  if (!saved && !window.AndroidAqsat) {
    try {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = backupName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      saved = true;
      where = 'Download';
    } catch (e) { }
  }

  if (saved) {
    const t = todayJalali();
    S.d.settings.lastBackup = fa(t.jd) + ' ' + MONTHS[t.jm - 1];
    save();
  }

  const nm2 = userName();

  licDialog(
    saved ? ((nm2 ? nm2 + ' جان، ' : '') + 'پشتیبان شما آماده است ✅') : 'پشتیبان‌گیری انجام نشد',
    saved
      ? '<p>نسخهٔ پشتیبان با موفقیت ساخته شد.</p>' +
        '<div class="bk-file">' +
        '<div class="bk-row"><span>نام فایل</span><b dir="ltr">' + backupName() + '</b></div>' +
        '<div class="bk-row"><span>محل ذخیره</span><b dir="ltr">' + where + '</b></div>' +
        '<div class="bk-row"><span>تعداد رکورد</span><b>' + fa(backupCount()) + '</b></div>' +
        '</div>' +
        '<p class="lic-hint">این فایل در حافظهٔ گوشی توست و با حذف برنامه پاک نمی‌شود. برای جلوگیری از شلوغی، همیشه فقط ۳ نسخهٔ آخر نگه داشته می‌شود.</p>'
      : '<p>ذخیرهٔ فایل ممکن نشد. لطفاً دوباره تلاش کن یا از گزینهٔ «ارسال پشتیبان» استفاده کن.</p>',
    saved
      ? [
          { t: 'ارسال به ایمیل/تلگرام', fn: function () { try { shareBackup(); } catch (e) { } } },
          { t: 'عالی', primary: true }
        ]
      : [{ t: 'تلاش دوباره', primary: true, fn: function () { setTimeout(doBackup, 300); } }]
  );
}

$('exportBtn').addEventListener('click', () => { doBackup(); });
$('closeBackupBtn').addEventListener('click', () => $('backupDlg').close());
$('shareBackupBtn').addEventListener('click', () => shareBackup());
$('autoRestoreBtn').addEventListener('click', () => autoRestore());
if ($('autoFileBtn')) $('autoFileBtn').addEventListener('click', () => autoListDialog());
$('copyBackupBtn').addEventListener('click', async () => {
  const box = $('backupText');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(box.value);
      toast('کپی شد'); return;
    }
  } catch (e) { /* */ }
  box.focus(); box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  toast(ok ? 'کپی شد' : 'متن انتخاب شد');
});

$('importBtn').addEventListener('click', () => {
  try { $('settingsDlg').close(); } catch (e) { }
  const txt = $('restoreText');
  if (txt) txt.value = '';
  const dlg = $('restoreDlg');
  if (dlg && dlg.showModal) dlg.showModal();
  else $('importFile').click();
});

$('pickFileBtn').addEventListener('click', () => $('importFile').click());
$('closeRestoreBtn').addEventListener('click', () => $('restoreDlg').close());

function applyImport(raw) {
  const obj = JSON.parse(String(raw));

  // پشتیبان نسخهٔ قدیمی: فهرست قسط‌های تکی
  if (Array.isArray(obj.items) && obj.items.length) {
    return { loans: migrateV1Items(obj.items), cheques: [], accounts: [], tx: [] };
  }

  const d = (obj.data && Array.isArray(obj.data.loans)) ? obj.data : obj;
  if (!d || (!Array.isArray(d.loans) && !Array.isArray(d.cheques) && !Array.isArray(d.tx))) {
    throw new Error('bad');
  }
  return {
    loans: (d.loans || []).map(normalizeLoan),
    cheques: d.cheques || [],
    accounts: d.accounts || [],
    tx: d.tx || [],
    notes: d.notes || [],
    reminders: d.reminders || []
  };
}

function migrateV1Items(items) {
  const groups = new Map();
  for (const it of items) {
    if (!it || !Number.isFinite(it.amount)) continue;
    const k = String(it.title || 'بدون عنوان').trim();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  const loans = [];
  for (const [title, list] of groups) {
    list.sort((a, b) => j2d(a.jy, a.jm, a.jd) - j2d(b.jy, b.jm, b.jd));
    const freq = new Map();
    for (const x of list) freq.set(x.amount, (freq.get(x.amount) || 0) + 1);
    let def = list[0].amount, best = 0;
    for (const [a, n] of freq) if (n > best) { best = n; def = a; }
    loans.push(normalizeLoan({
      id: uid(), title: title, note: list[0].note || '', defaultAmount: def,
      installments: list.map(x => ({
        id: x.id, amount: x.amount, jy: x.jy, jm: x.jm, jd: x.jd,
        paid: !!x.paid, custom: x.amount !== def
      }))
    }));
  }
  return loans;
}

function restoreFrom(raw, onDone) {
  let data;

  try {
    data = applyImport(raw);
  } catch (e) {
    toast('فایل یا متن پشتیبان معتبر نیست');
    return false;
  }

  const count = data.loans.length + data.cheques.length + data.accounts.length +
    data.tx.length + (data.notes || []).length + (data.reminders || []).length;

  if (!count) { toast('این پشتیبان خالی است'); return false; }

  mycConfirm('همهٔ داده‌های فعلی با ' + fa(count) + ' رکورد این پشتیبان جایگزین شود؟', function () {
    S.d.loans = data.loans;
    S.d.cheques = data.cheques;
    S.d.accounts = data.accounts;
    S.d.tx = data.tx;
    S.d.notes = data.notes || [];
    S.d.reminders = data.reminders || [];

    try { S.d.__ts = Date.now(); } catch (e) { }

    save();
    render();

    toast('بازیابی شد: ' + fa(count) + ' رکورد');

    if (typeof onDone === 'function') onDone(true);
  }, function () {
    if (typeof onDone === 'function') onDone(false);
  }, { danger: true, title: 'بازیابی پشتیبان', icon: '♻', yes: 'جایگزین کن', no: 'انصراف' });

  return true;
}

$('restoreFrm').addEventListener('submit', ev => {
  ev.preventDefault();
  try {
    restoreFrom($('restoreText').value, function (done) {
      if (done) { try { $('restoreDlg').close(); } catch (e) { } }
    });
  } catch (e) { toast('متن پشتیبان معتبر نیست'); }
});

$('importFile').addEventListener('change', ev => {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      restoreFrom(reader.result, function (done) {
        if (done && $('restoreDlg').open) { try { $('restoreDlg').close(); } catch (e) { } }
      });
    } catch (e) { toast('فایل معتبر نیست'); }
  };
  reader.readAsText(file);
  ev.target.value = '';
});

/* ---------- ۱۳.۵) یادداشت‌های دست‌نویس ---------- */
const PAGE_SIZES = {
  a4p: { w: 595, h: 842, label: 'A4 عمودی' },
  a5p: { w: 420, h: 595, label: 'A5 عمودی' },
  a4l: { w: 842, h: 595, label: 'A4 افقی' },
  a5l: { w: 595, h: 420, label: 'A5 افقی' }
};

const ED = {
  note: null, pageIdx: 0, tool: 'pen', color: '#111827', width: 4,
  drawing: false, cur: null, scale: 1, zoom: 1, panning: null,
  fill: false, redo: [], shapeStart: null
};

function renderNotes() {
  view.textContent = '';

  const list = S.d.notes.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));

  if (!list.length) {
    const e = el('div', 'empty');
    e.innerHTML = '<b>یادداشتی نیست</b>با دکمهٔ + یک صفحهٔ دست‌نویس بساز (مناسب جلسه و قلم).';
    view.appendChild(e);
    return;
  }

  for (const n of list) {
    const card = el('div', 'note');

    if (n.thumb) {
      const img = document.createElement('img');
      img.className = 'thumb';
      img.src = n.thumb;
      card.appendChild(img);
    }

    const info = el('div', 'info');
    const left = el('div');
    const t = el('div', 't', n.title || 'بدون عنوان');
    const d = el('div', 'd');
    const when = n.reminder ? 'یادآور: ' + dateLabel(n.reminder) : 'بدون یادآور';
    d.textContent = fa(n.pages.length) + ' صفحه · ' + when;
    left.append(t, d);

    const del = el('button', 'btn danger', 'حذف');
    del.style.padding = '5px 10px';
    del.style.fontSize = '11px';
    del.addEventListener('click', ev => {
      ev.stopPropagation();
      mycConfirm('یادداشت «' + (n.title || 'بدون عنوان') + '» حذف شود؟', function () {
        const idx = S.d.notes.indexOf(n);
        S.d.notes.splice(idx, 1);
        save(); render();
        toast('حذف شد', () => { S.d.notes.splice(idx, 0, n); save(); render(); });
      }, null, { danger: true, title: 'حذف یادداشت', icon: '🗑', yes: 'حذف کن' });
    });

    info.append(left, del);
    card.appendChild(info);
    card.addEventListener('click', () => openEditor(n));
    view.appendChild(card);
  }
}

function newNote() { $('pageDlg').showModal(); }

$('pageCancel').addEventListener('click', () => $('pageDlg').close());
$('pageDlg').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-page]');
  if (!b) return;
  const size = PAGE_SIZES[b.dataset.page];
  const note = {
    id: uid(), title: '', created: Date.now(), updated: Date.now(),
    page: { w: size.w, h: size.h },
    pages: [{ strokes: [] }],
    thumb: '', reminder: null
  };
  S.d.notes.push(note);
  save();
  $('pageDlg').close();
  openEditor(note);
});

/* ---------- ویرایشگر ---------- */
const canvas = $('edCanvas');
const ctx = canvas.getContext('2d');

function currentStrokes() {
  return ED.note.pages[ED.pageIdx].strokes;
}

function drawStroke(g, s, scale) {
  if (!s.pts.length) return;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = s.c;

  if (s.pts.length === 1) {
    const p = s.pts[0];
    g.beginPath();
    g.arc(p.x * scale, p.y * scale, Math.max(0.6, (p.w || s.w) * scale / 2), 0, Math.PI * 2);
    g.fillStyle = s.c;
    g.fill();
    return;
  }

  for (let i = 1; i < s.pts.length; i++) {
    const a = s.pts[i - 1], b = s.pts[i];
    g.beginPath();
    g.lineWidth = Math.max(0.5, ((a.w || s.w) + (b.w || s.w)) / 2 * scale);
    g.moveTo(a.x * scale, a.y * scale);
    g.lineTo(b.x * scale, b.y * scale);
    g.stroke();
  }
}

function drawItem(g, s, scale) {
  /* متن */
  if (s && s.text != null) {
    try {
      var fs2 = Math.max(6, (s.fs || 28) * scale);
      g.save();
      g.fillStyle = s.c || '#111827';
      g.font = (s.bold ? '700 ' : '400 ') + fs2 + 'px sans-serif';
      g.textBaseline = 'top';
      g.textAlign = 'right';

      var x0 = (s.x || 60) * scale;
      var y0 = (s.y || 60) * scale;
      var lineH = fs2 * 1.7;

      String(s.text).split('\n').forEach(function (line, li) {
        g.fillText(line, x0, y0 + li * lineH);
      });

      g.restore();
    } catch (e) { }
    return;
  }

  if (!s.shape) { drawStroke(g, s, scale); return; }

  const a = { x: s.a.x * scale, y: s.a.y * scale };
  const b = { x: s.b.x * scale, y: s.b.y * scale };
  g.lineWidth = Math.max(1, s.w * scale);
  g.strokeStyle = s.c;
  g.fillStyle = s.c;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (s.shape === 'line') {
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  } else if (s.shape === 'rect') {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (s.fill) g.fillRect(x, y, w, h); else g.strokeRect(x, y, w, h);
  } else if (s.shape === 'ellipse') {
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
    g.beginPath();
    g.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    if (s.fill) g.fill(); else g.stroke();
  }
}

function edRender() {
  const page = ED.note.page;
  const wrapW = ($('edWrap').clientWidth || 360) - 20;
  const base = Math.max(220, Math.min(wrapW, 560));
  const cssW = Math.min(base * (ED.zoom || 1), 1600);
  const cssH = cssW * page.h / page.w;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';

  ED.scale = canvas.width / page.w;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bgUrl = ED.note.pages[ED.pageIdx] && ED.note.pages[ED.pageIdx].bg;

  if (bgUrl) {
    if (!ED.bgImg || ED.bgImg.src !== bgUrl) {
      const im = new Image();
      im.onload = function () { ED.bgImg = im; try { edRender(); } catch (e) { } };
      im.src = bgUrl;
      ED.bgImg = im;
    }
    if (ED.bgImg && ED.bgImg.complete && ED.bgImg.naturalWidth) {
      ctx.drawImage(ED.bgImg, 0, 0, canvas.width, canvas.height);
    }
  }

  for (const s of currentStrokes()) drawItem(ctx, s, ED.scale);
}

function updatePageLbl() {
  $('edPageLbl').textContent = fa(ED.pageIdx + 1) + ' از ' + fa(ED.note.pages.length);
}

function openEditor(note) {
  ED.note = note;
  ED.pageIdx = 0;
  $('edTitle').value = note.title || '';
  $('editor').classList.remove('hide');
  updatePageLbl();
  setTimeout(edRender, 30);

  /* عکس لحظهٔ شروع برای تشخیص تغییرات ذخیره‌نشده */
  try {
    ED.orig = JSON.parse(JSON.stringify(note));
    ED.snap = edSig();
  } catch (e) { ED.orig = null; ED.snap = null; }
}

/* امضای وضعیت فعلی دفترچه */
function edSig() {
  try {
    var n = ED.note;
    if (!n) return '';
    var st = 0;
    (n.pages || []).forEach(function (pg) { st += (pg.strokes ? pg.strokes.length : 0); });
    return [($('edTitle').value || '').trim(), (n.pages || []).length, st].join('|');
  } catch (e) { return ''; }
}

function edDirty() {
  if (!ED.note || ED.snap == null) return false;
  return edSig() !== ED.snap;
}

function closeEditor(silent) {
  /* بدون نام ذخیره نمی‌شود */
  try {
    if (ED.note) {
      var title = ($('edTitle').value || '').trim();
      var strokes = ED.note.pages && ED.note.pages[0] ? ED.note.pages[0].strokes.length : 0;

      /* یادداشت کاملاً خالی → نگه ندار */
      if (!title && strokes === 0) {
        var ix = (S.d.notes || []).findIndex(function (n) { return n.id === ED.note.id; });
        if (ix >= 0) S.d.notes.splice(ix, 1);
        ED.note = null;
        save();
        $('editor').classList.add('hide');
        if (!silent) render();
        return;
      }

      /* نام ندارد → ذخیره نکن و بمان */
      if (!title) {
        try { mycNoteNeedTitle(); } catch (e) { toast("اول نام یادداشت را بنویس"); }
        try {
          var ti = $('edTitle');
          if (ti) { ti.classList.add('need'); setTimeout(function () { ti.classList.remove('need'); }, 1800); ti.focus(); }
        } catch (e) { }
        return;
      }

      ED.note.title = title;
      ED.note.updated = Date.now();
      ED.note.thumb = makeThumb(ED.note);
      save();
    }
  } catch (e) { }

  $('editor').classList.add('hide');
  if (!silent) render();
}

/* ---------------- خروج از دفترچه با پیام طراحی‌شده ---------------- */
function edExitDialog(onSave, onDiscard, onStay) {
  var dlg = document.getElementById('edExitDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'edExitDlg';
    dlg.className = 'discard-dlg ed-exit-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="dc-hero mc-warn">' +
      '  <div class="dc-ico">✎</div>' +
      '  <div class="dc-title">تغییرات ذخیره نشده</div>' +
      '  <div class="dc-sub">یادداشت را ذخیره کنم یا بدون ذخیره ببندم؟</div>' +
      '</div>' +
      '<div class="dc-body" style="flex-direction:column;gap:8px">' +
      '  <button type="button" class="dc-btn primary block" id="edExSave">ذخیره و بستن</button>' +
      '  <button type="button" class="dc-btn block" id="edExDiscard">بستن بدون ذخیره</button>' +
      '  <button type="button" class="dc-btn block" id="edExStay">ادامهٔ ویرایش</button>' +
      '</div>' +
      '</form>';
    document.body.appendChild(dlg);
  }

  var bS = dlg.querySelector('#edExSave');
  var bD = dlg.querySelector('#edExDiscard');
  var bT = dlg.querySelector('#edExStay');

  bS.onclick = function () { try { dlg.close(); } catch (e) { } if (onSave) onSave(); };
  bD.onclick = function () { try { dlg.close(); } catch (e) { } if (onDiscard) onDiscard(); };
  bT.onclick = function () { try { dlg.close(); } catch (e) { } if (onStay) onStay(); };

  if (!dlg.open) dlg.showModal();
}

function requestCloseEditor() {
  try {
    var ed = $('editor');
    if (!ED.note) { if (ed) ed.classList.add('hide'); return; }

    var title = ($('edTitle').value || '').trim();
    var parts = edSig().split('|');
    var strokes = Number(parts[2] || 0);

    /* خالی → بدون پرسش ببند */
    if (!edDirty() || (!title && strokes === 0)) {
      closeEditor(true);
      return;
    }

    edExitDialog(
      function () {
        /* ذخیره و بستن — بدون نام ممنوع */
        try {
          if (!ED.note) return;

          var t2 = ('#edTitle' && document.getElementById('edTitle') ? document.getElementById('edTitle').value : '').trim();

          if (!t2) {
            try { mycNoteNeedTitle(); } catch (e) { }
            try {
              var ti = document.getElementById('edTitle');
              if (ti) { ti.classList.add('need'); setTimeout(function () { ti.classList.remove('need'); }, 1800); ti.focus(); }
            } catch (e) { }
            return;
          }

          ED.note.title = t2;
          ED.note.updated = Date.now();
          ED.note.thumb = makeThumb(ED.note);
          save();
        } catch (e) { }
        closeEditor(true);
        try { render(); } catch (e) { }
        try { toast('یادداشت ذخیره شد'); } catch (e) { }
      },
      function () {
        /* بستن بدون ذخیره */
        try {
          var arr = S.d.notes || [];
          var idx = arr.findIndex(function (n) { return ED.note && n.id === ED.note.id; });

          if (ED.orig && idx >= 0) arr[idx] = JSON.parse(JSON.stringify(ED.orig));
          else if (idx >= 0) arr.splice(idx, 1);
          save();
        } catch (e) { }
        ED.note = null;
        $('editor').classList.add('hide');
        try { render(); } catch (e) { }
        try { toast('تغییرات دور انداخته شد'); } catch (e) { }
      },
      function () {
        try { edRender(); } catch (e) { }
      }
    );
  } catch (e) { }
}

/* در دسترس بودن برای دکمهٔ بستن و کلید بازگشت */
try { window.requestCloseEditor = requestCloseEditor; } catch (e) { }
try { window.edSig = edSig; } catch (e) { }
try { window.edDirty = edDirty; } catch (e) { }

function makeThumb(note) {
  try {
    const p = note.page;
    const tw = 260;
    const th = Math.round(tw * p.h / p.w);
    const c = document.createElement('canvas');
    c.width = tw; c.height = th;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, tw, th);
    const sc = tw / p.w;
    for (const s of note.pages[0].strokes) drawItem(g, s, sc);
    return c.toDataURL('image/jpeg', 0.55);
  } catch (e) { return ''; }
}

function evPoint(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) / r.width * ED.note.page.w;
  const y = (ev.clientY - r.top) / r.height * ED.note.page.h;
  const pr = (ev.pointerType === 'pen' && ev.pressure > 0) ? ev.pressure : 0.5;
  var __sens = (ED.pressSens == null ? 0.55 : ED.pressSens); return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(ED.width * (1 - __sens * (1 - pr) * 2) * 10) / 10 };
}

canvas.addEventListener('pointerdown', ev => {
  if (!ED.note) return;
  ev.preventDefault();
  ev.stopPropagation();

  // ابزار جابه‌جایی: صفحه را با انگشت حرکت بده
  if (ED.tool === 'pan') {
    const wrap = $('edWrap');
    ED.panning = { x: ev.clientX, y: ev.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop };
    return;
  }

  try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* */ }

  // ابزارهای شکل: خط، مستطیل، دایره
  if (ED.tool === 'line' || ED.tool === 'rect' || ED.tool === 'ellipse') {
    ED.shapeStart = evPoint(ev);
    ED.drawing = true;
    return;
  }

  ED.drawing = true;
  ED.cur = {
    c: ED.tool === 'eraser' ? '#ffffff' : ED.color,
    w: ED.tool === 'eraser' ? ED.width * 2.4 : ED.width,
    pts: []
  };
  if (ED.tool === 'eraser') ED.cur.w = Math.max(ED.cur.w, 14);
  const p = evPoint(ev);
  ED.cur.pts.push(p);
  drawStroke(ctx, { c: ED.cur.c, w: ED.cur.w, pts: [p] }, ED.scale);
});

canvas.addEventListener('pointermove', ev => {
  if (ED.panning) {
    const wrap = $('edWrap');
    const dx = ev.clientX - ED.panning.x;
    const dy = ev.clientY - ED.panning.y;
    const rtl = getComputedStyle(wrap).direction === 'rtl';
    wrap.scrollLeft = rtl ? ED.panning.sl + dx : ED.panning.sl - dx;
    wrap.scrollTop = ED.panning.st - dy;
    return;
  }
  if (!ED.drawing || !ED.cur) {
    if (ED.drawing && ED.shapeStart) {
      ev.preventDefault();
      const p = evPoint(ev);
      edRender();
      drawItem(ctx, {
        shape: ED.tool, a: ED.shapeStart, b: p,
        c: ED.color, w: ED.width, fill: ED.fill
      }, ED.scale);
      ED.shapeEnd = p;
    }
    return;
  }
  ev.preventDefault();
  const p = evPoint(ev);
  const prev = ED.cur.pts[ED.cur.pts.length - 1];
  ED.cur.pts.push(p);
  drawStroke(ctx, { c: ED.cur.c, w: ED.cur.w, pts: [prev, p] }, ED.scale);
});

function setTool(name) {
  ED.tool = name;
  for (const b of document.querySelectorAll('.ed-tools [data-tool]')) {
    b.classList.toggle('on', b.dataset.tool === name);
  }
}

function endStroke() {
  const wasPan = !!ED.panning;
  ED.panning = null;
  if (wasPan) return;
  if (!ED.drawing) return;
  ED.drawing = false;

  if (ED.shapeStart && ED.shapeEnd) {
    const a = ED.shapeStart, b = ED.shapeEnd;
    if (Math.abs(a.x - b.x) > 3 || Math.abs(a.y - b.y) > 3) {
      currentStrokes().push({
        shape: ED.tool, a: a, b: b, c: ED.color, w: ED.width, fill: ED.fill
      });
      ED.redo = [];
    }
    ED.shapeStart = null;
    ED.shapeEnd = null;
    edRender();
    return;
  }

  if (ED.cur && ED.cur.pts.length) {
    currentStrokes().push(ED.cur);
    ED.redo = [];
  }
  ED.cur = null;
}
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointerleave', endStroke);
canvas.addEventListener('pointercancel', endStroke);

$('edTools')?.addEventListener('click', () => {});

$('editor').addEventListener('click', ev => {
  const tool = ev.target.closest('button[data-tool]');
  if (tool) {
    setTool(tool.dataset.tool);
    return;
  }
  const sw = ev.target.closest('button.sw');
  if (sw) {
    ED.color = sw.dataset.color;
    for (const b of document.querySelectorAll('.ed-tools .sw')) b.classList.toggle('on', b === sw);
    setTool('pen');
    return;
  }
  const w = ev.target.closest('button[data-width]');
  if (w) {
    ED.width = parseInt(w.dataset.width, 10);
    for (const b of document.querySelectorAll('.ed-tools [data-width]')) b.classList.toggle('on', b === w);
  }
});

$('edZoomIn').addEventListener('click', () => {
  if (!ED.note) return;
  ED.zoom = Math.min(6, (ED.zoom || 1) + 0.25);
  edRender();
  toast('بزرگ‌نمایی ' + fa(Math.round(ED.zoom * 100)) + '٪');
});

$('edZoomOut').addEventListener('click', () => {
  if (!ED.note) return;
  ED.zoom = Math.max(0.6, (ED.zoom || 1) - 0.25);
  edRender();
  toast(ED.zoom === 1 ? 'اندازهٔ عادی' : 'بزرگ‌نمایی ' + fa(Math.round(ED.zoom * 100)) + '٪');
});

if ($('edUndo')) $('edUndo').addEventListener('click', () => {
  if (!ED.note) return;
  const s = currentStrokes().pop();
  if (s) { ED.redo.push(s); edRender(); }
});

if ($('edRedo')) $('edRedo').addEventListener('click', () => {
  if (!ED.note) return;
  const s = ED.redo.pop();
  if (s) { currentStrokes().push(s); edRender(); }
});

$('edCustomColor').addEventListener('input', ev => {
  ED.color = ev.target.value;
  for (const b of document.querySelectorAll('.ed-tools .sw')) b.classList.remove('on');
  $('edColorBtn').classList.add('on');
  setTool('pen');
});

$('edFill').addEventListener('click', () => {
  ED.fill = !ED.fill;
  $('edFill').classList.toggle('on', ED.fill);
  toast(ED.fill ? 'پرکردن روشن' : 'پرکردن خاموش');
});

$('edPrev').addEventListener('click', () => {
  if (!ED.note || ED.pageIdx === 0) return;
  ED.pageIdx -= 1;
  updatePageLbl();
  edRender();
});

$('edNext').addEventListener('click', () => {
  if (!ED.note || ED.pageIdx >= ED.note.pages.length - 1) return;
  ED.pageIdx += 1;
  updatePageLbl();
  edRender();
});

$('edAddPage').addEventListener('click', () => {
  if (!ED.note) return;
  ED.note.pages.push({ strokes: [] });
  ED.pageIdx = ED.note.pages.length - 1;
  updatePageLbl();
  edRender();
  toast('صفحه اضافه شد');
});

$('edSave').addEventListener('click', () => {
  var __t = (document.getElementById('edTitle') || {}).value || '';
  var __title = String(__t).trim();

  if (!__title) {
    try { mycNoteNeedTitle(); } catch (e) { toast('اول نام یادداشت را بنویس'); }
    try {
      var ti = document.getElementById('edTitle');
      if (ti) {
        ti.classList.add('need');
        setTimeout(function () { ti.classList.remove('need'); }, 1800);
      }
    } catch (e) { }
    return;
  }

  closeEditor();

  try { mycNoteSaved(__title); } catch (e) { toast('یادداشت «' + __title + '» ذخیره شد'); }
});

$('edImport').addEventListener('click', () => openNoteImportMenu());
$('edFile').addEventListener('change', function () {
  const f = this.files && this.files[0];
  if (f) edImportFile(f);
  this.value = '';
});
$('edExport').addEventListener('click', () => openNoteExportMenu());

$('edRemind').addEventListener('click', () => {
  if (!ED.note) return;
  setDP($('dpNoteRemind'), ED.note.reminder || todayJalali());

  var tEl = $('noteRemindTime');
  if (tEl) tEl.value = ED.note.reminderTime || '09:00';

  $('noteRemindDlg').showModal();
});

$('remindSet').addEventListener('click', () => {
  if (!ED.note) return;

  ED.note.reminder = getDP($('dpNoteRemind'));

  var tEl = $('noteRemindTime');
  var tv = tEl ? String(tEl.value || '') : '';

  ED.note.reminderTime = /^\d{1,2}:\d{2}$/.test(tv) ? tv : '09:00';

  save();
  $('noteRemindDlg').close();
  toast('یادآور برای ' + jDateStr(ED.note.reminder) + ' ساعت ' + ED.note.reminderTime);
  scheduleNotifications();
});

$('remindClear').addEventListener('click', () => {
  if (!ED.note) return;
  ED.note.reminder = null;
  ED.note.reminderTime = null;
  save();
  $('noteRemindDlg').close();
  toast('یادآور حذف شد');
  scheduleNotifications();
});

/* ---------- ۱۴) اعلان‌ها ---------- */
function noteReminders() {
  const out = [];
  for (const n of S.d.notes || []) {
    if (!n.reminder) continue;
    out.push({
      id: 'note-' + n.id,
      title: 'یادآوری یادداشت',
      body: n.title || 'یادداشت',
      sound: true,
      soundKey: defaultAlarmKey(),
      at: reminderTimeAt(n.reminder, 0, n.reminderTime)
    });
  }
  return out;
}

function reminderTime(date, daysBefore) {
  const jdn = jdnOf(date) - daysBefore;
  const g = d2g(jdn);
  return new Date(g.gy, g.gm - 1, g.gd, 9, 0, 0).getTime();
}


/* زمان دقیق با ساعت دلخواه (HH:MM) */
function reminderTimeAt(date, daysBefore, hhmm) {
  const jdn = jdnOf(date) - daysBefore;
  const g = d2g(jdn);

  let hh = 9;
  let mm = 0;

  try {
    const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);

    if (m) {
      hh = Math.max(0, Math.min(23, parseInt(m[1], 10)));
      mm = Math.max(0, Math.min(59, parseInt(m[2], 10)));
    }
  } catch (e) { }

  return new Date(g.gy, g.gm - 1, g.gd, hh, mm, 0).getTime();
}

/* زمان دقیق یک نوبت اعلان در ساعت مشخص */
function slotTime(date, daysBefore, hour) {
  const jdn = jdnOf(date) - daysBefore;
  const g = d2g(jdn);
  return new Date(g.gy, g.gm - 1, g.gd, hour, 0, 0).getTime();
}

/* نوبت‌های اعلان: دو روز قبل ۱۱ و ۱۸، روز قبل ۹ و ۱۱ و ۱۵ و ۱۸، روز موعد ۹ */
const NOTIF_SLOTS = [
  { d: 2, h: 11 }, { d: 2, h: 18 },
  { d: 1, h: 9 }, { d: 1, h: 11 }, { d: 1, h: 15 }, { d: 1, h: 18 },
  { d: 0, h: 9 }
];

function baseIdOf(x) {
  return x.kind + '-' + (x.loan || x.cheque || x.account).id;
}

function nameOf(x) {
  return x.kind === 'loan' ? x.loan.title : x.kind === 'cheque' ? x.cheque.party : x.account.name;
}

function upcomingReminders() {
  const out = [];
  const seen = S.d.settings.notifSeen || {};

  const muted = S.d.settings.muted || {};

  for (const x of dueItems()) {
    if (x.days < 0) continue;
    if (x.days > 14) continue;

    const base = baseIdOf(x);
    if (muted[base]) continue;
    const name = nameOf(x);
    const when = dateLabel(x.date);

    for (const s of NOTIF_SLOTS) {
      const id = base + '-d' + s.d + '-h' + s.h;
      if (seen[id]) continue;

      const at = slotTime(x.date, s.d, s.h);
      if (at <= Date.now()) continue;

      const prefix = s.d === 0 ? 'سررسید امروز' : s.d === 1 ? 'فردا سررسید' : 'دو روز تا سررسید';
      out.push({
        id: id,
        title: prefix + ' — ' + x.label,
        body: name + ' · ' + money(x.amount) + ' · ' + when,
        sound: true,
        soundKey: defaultAlarmKey(),
        at: at
      });
    }
  }
  return out;
}

function scheduleNotifications() {
  if (notifTimer) clearTimeout(notifTimer);
  notifTimer = setTimeout(doScheduleNotifications, 900);
}

let notifTimer = null;
let notifSig = '';

function calReminders() {
  return (S.d.reminders || []).filter(r => r.enabled !== false).map(r => ({
    id: 'cal-' + r.id,
    title: 'یادآور تقویم',
    body: r.title + (r.note ? ' — ' + r.note : ''),
    sound: r.sound !== false && (r.soundKey || 'system') !== 'none',
    soundKey: r.soundKey || 'system',
    at: reminderTimeAt(
      d2j(remNextJdn(r)),
      r.daysBefore || 0,
      (String(r.hour == null ? 9 : r.hour).padStart(2, '0') + ':' + String(r.minute == null ? 0 : r.minute).padStart(2, '0'))
    )
  }));
}

function doScheduleNotifications() {
  try {
    if (!window.AndroidAqsat || typeof window.AndroidAqsat.schedule !== 'function') return;

    let list = upcomingReminders().concat(noteReminders()).concat(calReminders());

    /* فقط آینده؛ سپس نزدیک‌ترین ۶۰ مورد (سقف ALARM_MAX در اندروید) */
    list = list.filter(function (x) { return x && x.at > Date.now(); })
      .sort(function (a, b) { return a.at - b.at; })
      .slice(0, 60);
    const sig = list.map(r => r.id + '@' + r.at + '~' + (r.soundKey || '-')).join('|') +
      '#' + (S.d.settings.sound !== false ? 1 : 0) +
      '#' + defaultAlarmKey();
    if (sig === notifSig) return;
    notifSig = sig;

    setTimeout(() => {
      try {
        window.AndroidAqsat.schedule(JSON.stringify({
          sound: S.d.settings.sound !== false,
          soundKey: defaultAlarmKey(),
          items: list
        }));
      } catch (e) { /* */ }
    }, 0);
  } catch (e) { /* */ }
}

/* ---------- کشیدن انگشت (سوایپ) ---------- */
let swipeStart = null;

function shiftCalMonth(dir) {
  const n = addMonths(calY, calM, 1, dir);
  calY = n.jy;
  calM = n.jm;
  renderCal();
}

function spinRings(dir, node) {
  const el2 = node || $('rings');
  if (!el2) return;
  const cls = dir > 0 ? 'cyl-r' : 'cyl-l';
  el2.classList.remove('cyl-r', 'cyl-l');
  void el2.offsetWidth;
  el2.classList.add(cls);
  setTimeout(() => el2.classList.remove(cls), 700);
}

function handleSwipe(dir, target) {
  if ($('chqDlg') && $('chqDlg').open) {
    const seg = $('chqKindSeg');
    if (seg) {
      const cur = segValue(seg);
      setSeg(seg, cur === 'in' ? 'out' : 'in');
      toast(cur === 'in' ? 'چک صادره' : 'چک دریافتی');
    }
    return;
  }

  if ($('dateDlg').open) { shiftCalMonth(dir); return; }
  if ($('sideDlg').open || $('todayDlg').open) return;
  if (!$('editor').classList.contains('hide')) return;

  // جابه‌جایی بین سربرگ‌ها با سوایپ
  if (S.tab === 'obl' && !S.detailLoan) {
    const order = ['cheques', 'loans', 'accounts', 'rems'];
    let idx = order.indexOf(S.oblTab);
    if (idx < 0) idx = 0;
    S.oblTab = order[(idx + (dir > 0 ? 1 : -1) + 4) % 4];
    render();
    return;
  }

  if (S.tab === 'tx') {
    const order = ['all', 'expense', 'income'];
    const idx = Math.max(0, order.indexOf(S.txFilter || 'all'));
    S.txFilter = order[(idx + (dir > 0 ? 1 : -1) + 3) % 3];
    render();
    return;
  }

  if (S.tab === 'report') {
    var cmpmode = (typeof SR !== 'undefined' && SR.type === 'cmp');

    if (dir > 0) { if (cmpmode) { SR.type = 'month'; render(); } }
    else { if (!cmpmode) { SR.type = 'cmp'; render(); } }

    return;
  }

  if (S.tab === 'home') {
    const rings = target.closest('.rings');
    if (rings) { spinRings(dir, rings); return; }

    const card = target.closest('.datecard');
    if (card) { spinRings(dir, card); return; }

    const grid = target.closest('.grid2');
    if (grid) { spinRings(dir, grid); }
  }
}

document.addEventListener('touchstart', ev => {
  if (ev.touches.length !== 1) { swipeStart = null; return; }
  const t = ev.touches[0];
  swipeStart = { x: t.clientX, y: t.clientY, target: ev.target };
}, { passive: true });

document.addEventListener('touchend', ev => {
  if (!swipeStart) return;
  const t = ev.changedTouches[0];
  const dx = t.clientX - swipeStart.x;
  const dy = t.clientY - swipeStart.y;
  const target = swipeStart.target;
  swipeStart = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  handleSwipe(dx > 0 ? 1 : -1, target);
}, { passive: true });


/* ---------- نشانگر ادامهٔ صفحه ---------- */
function updateScrollHint() {
  const h = $('scrollHint');
  if (!h) return;
  const el2 = $('view');
  const more = el2 && (el2.scrollHeight - el2.scrollTop - el2.clientHeight > 40);
  const bodyMore = document.documentElement.scrollHeight - window.scrollY - window.innerHeight > 40;
  h.classList.toggle('hidden', !(more || bodyMore));
}

window.addEventListener('scroll', updateScrollHint, { passive: true });

try {
  const vv = view;
  if (vv && window.MutationObserver) {
    new MutationObserver(() => setTimeout(updateScrollHint, 90)).observe(vv, { childList: true, subtree: true });
  }
} catch (e) { /* */ }
window.addEventListener('resize', updateScrollHint);

/* ---------- ریزش گل روی لوگو ---------- */
function petalShower() {
  const logo = $('aboutBtn');
  if (!logo) return;
  const r = logo.getBoundingClientRect();

  const icons = ['🌹', '🌸', '🌺', '🍃', '❀'];
  const total = 46;

  for (let i = 0; i < total; i++) {
    const p = document.createElement('span');
    p.className = 'petal';
    p.textContent = icons[i % icons.length];
    p.style.left = (r.left + r.width / 2 + (Math.random() * 40 - 20)) + 'px';
    p.style.top = (r.top + r.height / 2) + 'px';
    p.style.setProperty('--dx', (Math.random() * 340 - 170).toFixed(0) + 'px');
    const dur = 2 + Math.random() * 2;
    p.style.setProperty('--dur', dur.toFixed(2) + 's');
    p.style.setProperty('--delay', (Math.random() * 1.2).toFixed(2) + 's');
    p.style.fontSize = (12 + Math.random() * 14).toFixed(0) + 'px';
    document.body.appendChild(p);
    setTimeout(() => p.remove(), (dur + 1.4) * 1000);
  }
}

/* ---------- ۱۵) شروع ---------- */
function syncFromIdb() {
  IDB.get('data').then(function (raw) {
    if (!raw) {
      IDB.set('data', JSON.stringify(S.d)).catch(function () { });
      return;
    }

    var d = (typeof raw === 'string') ? JSON.parse(raw) : raw;
    if (!d || !Array.isArray(d.loans)) return;

    var localTs = (S.d && S.d.__ts) || 0;
    var idbTs = d.__ts || 0;

    if (idbTs > localTs) {
      d.settings = Object.assign({}, DEFAULT_SETTINGS, d.settings || {});
      d.cheques = d.cheques || [];
      d.accounts = d.accounts || [];
      d.tx = d.tx || [];
      d.notes = d.notes || [];
      d.reminders = d.reminders || [];

      S.d = d;
      try { render(); } catch (e) { }
    }
  }).catch(function () { });
}

function boot() {
  if (!S.d) S.d = loadData();
  S.d = loadData();
  applyTheme();
  applyFontScale();
  buildPad();
  renderLockIcon();

  // نسخه‌بندی: پرسش دربارهٔ دادهٔ قبلی فقط پس از به‌روزرسانی
  const anyData = ['loans', 'cheques', 'accounts', 'tx', 'notes', 'reminders']
    .some(k => (S.d[k] || []).length > 0);

  if (!S.d.settings.seenVersion) {
    S.d.settings.seenVersion = APP_VER;
    save();
  } else if (S.d.settings.seenVersion !== APP_VER && anyData) {
    pendingResetAsk = true;
  }

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if ((S.d.settings.theme || 'system') === 'system') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  if (MYC_DEV_NO_GATE) {
    /* حالت اصلاح سریع: بدون قفل ورود */
    try {
      lockEl.classList.add('hide');
      $('app').classList.remove('hidden');
      render();
    } catch (e) { }
  } else if (!S.d.settings.pinHash) {
    startLock('setup1');
  } else if ((S.d.settings.lockUntil || 0) > Date.now()) {
    startLock('unlock');
  } else if (S.d.settings.requirePin === false) {
    lockEl.classList.add('hide');
    $('app').classList.remove('hidden');
    render();
  } else {
    startLock('unlock');
  }

  // ذخیرهٔ خودکار روزانه
  const t = todayJalali();
  const todayKey = t.jy + '-' + t.jm + '-' + t.jd;
  if (S.d.settings.lastAuto !== todayKey) {
    S.d.settings.lastAuto = todayKey;
    save();
  }

  try { if (typeof window.mycLockSync === 'function') window.mycLockSync(); } catch (e) { }

  $('forgotBtn').addEventListener('click', () => startLock('master'));

  // انتخاب‌گرها
  mountDP($('dpTx'));
  mountDP($('dpLoan'));
  mountDP($('dpInst'));
  mountDP($('dpChq'));
  mountDP($('dpAcc'));
  mountDP($('dpAccDue'));
  mountDP($('dpNoteRemind'));

  // امروز/دیروز در فرم تراکنش
  document.querySelectorAll('[data-quick]').forEach(b => {
    b.addEventListener('click', () => {
      var q = b.dataset.quick;
      if (q === 'today') setDP($('dpTx'), todayJalali());
      else if (q === 'tomorrow') setDP($('dpTx'), d2j(todayJdn() + 1));
      else setDP($('dpTx'), d2j(todayJdn() - 1));
    });
  });
}

boot();

/* ارتقا به IndexedDB در پس‌زمینه (بدون تأخیر در اجرا) */
syncFromIdb();

/* ================= ویرایش هوشمند تصویر چک ================= */

function loadPhotoImage(cb) {
  if (!chqPhotoData) return;
  const img = new Image();
  img.onload = () => cb(img);
  img.src = chqPhotoData;
}

function imgToCanvas(img, maxW) {
  const k = Math.min(1, maxW / img.width);
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* زاویهٔ کجی را از هیستوگرام گرادیان پیدا می‌کند */
function detectSkew(img) {
  const c = imgToCanvas(img, 320);
  const ctx = c.getContext('2d');
  const { width: W, height: H } = c;
  const data = ctx.getImageData(0, 0, W, H).data;

  const gray = new Float32Array(W * H);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }

  const bins = 361;
  const hist = new Float32Array(bins);

  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = gray[i - 1] - gray[i + 1];
      const gy = gray[i - W] - gray[i + W];
      const mag = Math.hypot(gx, gy);
      if (mag < 40) continue;

      let a = Math.atan2(gy, gx) * 180 / Math.PI;
      a = ((a % 180) + 180) % 180;
      hist[Math.round(a)] += mag;
    }
  }

  let best = 0, bestVal = 0;
  for (let a = 0; a <= 180; a++) {
    const v = hist[a] + hist[(a + 1) % 180] + hist[(a + 179) % 180];
    if (v > bestVal) { bestVal = v; best = a; }
  }

  // زاویهٔ خطوط افقی: نزدیک 0 یا 180
  let skew = best > 90 ? best - 180 : best;
  if (Math.abs(skew) > 20) skew = 0;

  return skew;
}

function rotateCanvas(src, deg) {
  const rad = deg * Math.PI / 180;
  const c = document.createElement('canvas');
  const cos = Math.abs(Math.cos(rad)), sin = Math.abs(Math.sin(rad));

  c.width = Math.round(src.width * cos + src.height * sin);
  c.height = Math.round(src.width * sin + src.height * cos);

  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(rad);
  g.drawImage(src, -src.width / 2, -src.height / 2);

  return c;
}

function autoStraighten() {
  loadPhotoImage(img => {
    const skew = detectSkew(img);
    if (!skew || Math.abs(skew) < 0.6) { toast('تصویر از قبل صاف است'); return; }

    const full = document.createElement('canvas');
    full.width = img.width;
    full.height = img.height;
    full.getContext('2d').drawImage(img, 0, 0);

    const rotated = rotateCanvas(full, -skew);
    setChqPhoto(rotated.toDataURL('image/jpeg', 0.7));
    toast('تصویر ' + skew.toFixed(1) + ' درجه صاف شد');
  });
}

function detectChequeBox(img) {
  const c = imgToCanvas(img, 340);
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const data = ctx.getImageData(0, 0, W, H).data;

  const lum = new Float32Array(W * H);
  for (let i2 = 0, j = 0; i2 < data.length; i2 += 4, j++) {
    lum[j] = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
  }

  /* ۱) روشنایی مرکز تصویر */
  const cw = Math.max(4, Math.round(W * 0.12));
  const ch = Math.max(4, Math.round(H * 0.12));
  const cx0 = Math.round((W - cw) / 2);
  const cy0 = Math.round((H - ch) / 2);

  let sum = 0, n = 0;
  for (let y = cy0; y < cy0 + ch; y++) {
    for (let x = cx0; x < cx0 + cw; x++) { sum += lum[y * W + x]; n++; }
  }
  const center = sum / Math.max(1, n);

  /* ۲) از مرکز به بیرون؛ اولین جایی که روشنایی به‌شدت عوض شود = لبهٔ چک */
  const TH = 32;

  function rowMean(y) {
    let t = 0;
    for (let x = 0; x < W; x++) t += lum[y * W + x];
    return t / W;
  }

  function colMean(x) {
    let t = 0;
    for (let y = 0; y < H; y++) t += lum[y * W + x];
    return t / H;
  }

  let top = 0, bottom = H - 1, left = 0, right = W - 1;

  const cy = Math.round(H / 2);
  for (let y = cy; y > 0; y--) {
    if (Math.abs(rowMean(y) - center) > TH) { top = y; break; }
  }
  for (let y = cy; y < H - 1; y++) {
    if (Math.abs(rowMean(y) - center) > TH) { bottom = y; break; }
  }

  const cx = Math.round(W / 2);
  for (let x = cx; x > 0; x--) {
    if (Math.abs(colMean(x) - center) > TH) { left = x; break; }
  }
  for (let x = cx; x < W - 1; x++) {
    if (Math.abs(colMean(x) - center) > TH) { right = x; break; }
  }

  const bw = right - left;
  const bh = bottom - top;

  if (bw < W * 0.35 || bh < H * 0.2) return null;

  const kx = img.width / W;
  const ky = img.height / H;
  const padX = img.width * 0.012;
  const padY = img.height * 0.012;

  return {
    x: Math.max(0, left * kx - padX),
    y: Math.max(0, top * ky - padY),
    w: Math.min(img.width, bw * kx + padX * 2),
    h: Math.min(img.height, bh * ky + padY * 2)
  };
}

function autoCropCheque() {
  if (!chqPhotoData) { toast('اول عکس چک را بگیر'); return; }

  loadPhotoImage(img => {
    try {
      let box = null;

      try { box = detectChequeBox(img); } catch (e) { box = null; }

      if (!box || box.w < img.width * 0.3 || box.h < img.height * 0.15) {
        try { box = detectBrightBox(img); } catch (e) { box = null; }
      }

      let usedFallback = false;

      if (!box || box.w < img.width * 0.3 || box.h < img.height * 0.15) {
        box = {
          x: img.width * 0.05,
          y: img.height * 0.05,
          w: img.width * 0.90,
          h: img.height * 0.90
        };
        usedFallback = true;
      }

      photoTransform({ rect: box });

      toast(usedFallback ? 'برش مرکزی انجام شد' : 'قالب چک جدا شد ✅');
    } catch (e) {
      toast('برش ممکن نشد');
    }
  });
}

/* ---------- برش دستی ---------- */
let cropRect = null;

function openCropDlg() {
  loadPhotoImage(img => {
    let dlg = document.getElementById('cropDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'cropDlg';
      dlg.innerHTML = [
        '<form method="dialog">',
        '  <h2 style="text-align:center">برش دستی تصویر</h2>',
        '  <div class="crop-hint">' +
        '    ۱) انگشت/موس را روی گوشهٔ چک بگذار و بکش.<br>' +
        '    ۲) کادر زردی که می‌بینی همان ناحیهٔ برش است.<br>' +
        '    ۳) دکمهٔ «برش بزن» را لمس کن.' +
        '  </div>',
        '  <div id="cropWrap" style="position:relative;display:inline-block;max-width:100%"></div>',
        '  <div class="dact">',
        '    <button type="button" class="primary" id="cropApply">برش بزن</button>',
        '    <button type="button" id="cropCancel">انصراف</button>',
        '  </div>',
        '</form>'
      ].join('');
      document.body.appendChild(dlg);
    }

    const wrap = dlg.querySelector('#cropWrap');
    wrap.innerHTML = '';

    const canvas = document.createElement('canvas');
    const maxW = Math.min(340, window.innerWidth - 60);
    const k = Math.min(1, maxW / img.width);
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.style.display = 'block';
    canvas.style.borderRadius = '12px';
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    wrap.appendChild(canvas);

    const sel = document.createElement('div');
    sel.style.cssText = 'position:absolute;border:2px dashed #ffd400;background:rgba(255,212,0,.16);display:block;pointer-events:none;box-shadow:0 0 0 9999px rgba(0,0,0,.28)';
    wrap.appendChild(sel);

    ['tl', 'tr', 'bl', 'br'].forEach(k => {
      const h = document.createElement('i');
      h.className = 'crop-handle crop-' + k;
      h.style.cssText += ';' + (
        k === 'tl' ? 'left:-7px;top:-7px' :
        k === 'tr' ? 'right:-7px;top:-7px' :
        k === 'bl' ? 'left:-7px;bottom:-7px' : 'right:-7px;bottom:-7px'
      );
      sel.appendChild(h);
    });

    // کادر پیش‌فرض ۹۰٪ تصویر
    cropRect = {
      x: canvas.width * 0.05,
      y: canvas.height * 0.05,
      w: canvas.width * 0.9,
      h: canvas.height * 0.9
    };
    sel.style.left = cropRect.x + 'px';
    sel.style.top = cropRect.y + 'px';
    sel.style.width = cropRect.w + 'px';
    sel.style.height = cropRect.h + 'px';

    let start = null;

    const pos = ev => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(canvas.width, ev.clientX - r.left)),
        y: Math.max(0, Math.min(canvas.height, ev.clientY - r.top))
      };
    };

    canvas.addEventListener('pointerdown', ev => {
      start = pos(ev);
      sel.style.display = 'block';
      cropRect = null;
      sel.style.left = start.x + 'px';
      sel.style.top = start.y + 'px';
      sel.style.width = '0px';
      sel.style.height = '0px';
      canvas.setPointerCapture(ev.pointerId);
    });

    canvas.addEventListener('pointermove', ev => {
      if (!start) return;
      const p = pos(ev);
      const x = Math.min(start.x, p.x), y = Math.min(start.y, p.y);
      const w = Math.abs(p.x - start.x), h = Math.abs(p.y - start.y);
      sel.style.left = x + 'px';
      sel.style.top = y + 'px';
      sel.style.width = w + 'px';
      sel.style.height = h + 'px';
      cropRect = { x: x, y: y, w: w, h: h };
    });

    canvas.addEventListener('pointerup', () => { start = null; });

    dlg.querySelector('#cropApply').onclick = () => {
      if (!cropRect || cropRect.w < 12 || cropRect.h < 12) { toast('کادر برش خیلی کوچک است'); return; }

      const scale = img.width / canvas.width;
      const rect = {
        x: cropRect.x * scale,
        y: cropRect.y * scale,
        w: cropRect.w * scale,
        h: cropRect.h * scale
      };

      photoTransform({ rect: rect });
      dlg.close();
      toast('برش انجام شد');
    };

    dlg.querySelector('#cropCancel').onclick = () => dlg.close();
    dlg.showModal();
  });
}

document.getElementById('photoStraighten').addEventListener('click', autoStraighten);
document.getElementById('photoAutoCrop').addEventListener('click', autoCropCheque);
document.getElementById('photoManualCrop').addEventListener('click', openCropDlg);

/* ================= موتور اسکن هوشمند چک ================= */

/* تاری جعبه‌ای جداشدنی (برای تخمین نور و نرم‌کردن) */
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const d = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    let sum = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / d;
      const xa = Math.min(w - 1, x + r + 1);
      const xr = Math.max(0, x - r);
      sum += src[row + xa] - src[row + xr];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = sum / d;
      const ya = Math.min(h - 1, y + r + 1);
      const yr = Math.max(0, y - r);
      sum += tmp[ya * w + x] - tmp[yr * w + x];
    }
  }

  return out;
}

/* اصلاح نور موضعی (سایه‌ها) + کنتراست + تیزکردن */
function enhanceDocument(canvas) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const img = g.getImageData(0, 0, W, H);
  const d = img.data;

  /* ۱) نقشهٔ روشنایی */
  const lum = new Float32Array(W * H);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    lum[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }

  /* ۲) نور پس‌زمینه (سایه = نور کم موضعی) */
  const radius = Math.max(6, Math.round(Math.min(W, H) / 14));
  const bg = boxBlur(lum, W, H, radius);

  let bgMean = 0;
  for (let i = 0; i < bg.length; i++) bgMean += bg[i];
  bgMean /= bg.length;
  if (bgMean < 1) bgMean = 1;

  /* ۳) تقسیم بر نور موضعی (سایه روشن می‌شود، نه یکنواخت‌سازی کامل) */
  const norm = new Float32Array(W * H);
  for (let i = 0; i < lum.length; i++) {
    const f = bgMean / (bg[i] + 1);
    const damp = 1 + (Math.min(f, 3) - 1) * 0.82;   // ملایم‌سازی
    norm[i] = Math.min(255, lum[i] * damp);
  }

  /* ۴) کشش کنتراست بر پایهٔ صدک‌ها */
  const sample = [];
  for (let i = 0; i < norm.length; i += 7) sample.push(norm[i]);
  sample.sort((a, b) => a - b);
  const lo = sample[Math.floor(sample.length * 0.02)];
  const hi = sample[Math.floor(sample.length * 0.98)];
  const span = Math.max(1, hi - lo);

  const stretched = new Float32Array(W * H);
  for (let i = 0; i < norm.length; i++) {
    stretched[i] = Math.min(255, Math.max(0, (norm[i] - lo) * 255 / span));
  }

  /* ۵) تیزکردن (اختیاری و تطبیقی: لبه‌ها بیشتر، نواحی صاف کمتر) */
  const wantSharp = !!(S.d && S.d.settings && S.d.settings.docSharpen);
  const soft = boxBlur(stretched, W, H, 3);
  const soft2 = boxBlur(stretched, W, H, 1);

  for (let j = 0, i = 0; j < stretched.length; j++, i += 4) {
    const v = stretched[j];
    let vv = v;

    if (wantSharp) {
      const detail = v - soft[j];
      const absD = Math.abs(detail);

      let mask = (absD - 3) / 10;
      mask = mask < 0 ? 0 : (mask > 1 ? 1 : mask);

      const cap = 32;
      let d2 = detail * (absD > cap ? cap / absD : 1);

      const fine = Math.abs(v - soft2[j]);
      if (fine < 2) d2 *= 0.35;

      const amount = 0.08 + 0.34 * mask;
      vv = v + amount * d2;
      vv = vv < 0 ? 0 : (vv > 255 ? 255 : vv);
    }

    /* انتقال جزئی به کانال‌های رنگی برای حفظ رنگ */
    const ratio = lum[j] > 1 ? (vv / lum[j]) : 1;
    const r2 = Math.min(255, d[i] * ratio);
    const g2 = Math.min(255, d[i + 1] * ratio);
    const b2 = Math.min(255, d[i + 2] * ratio);

    d[i] = r2; d[i + 1] = g2; d[i + 2] = b2; d[i + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  return canvas;
}

function enhancePhoto() {
  loadPhotoImage(img => {
    const k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);

    enhanceDocument(c);
    setChqPhoto(c.toDataURL('image/jpeg', 0.78));
    toast('نور و وضوح تصویر اصلاح شد');
  });
}

/* اسکن کامل: برش هوشمند → صاف‌کردن → اصلاح نور و تیز کردن */
function smartScan() {
  if (!chqPhotoData) { toast('اول عکس چک را بگیر'); return; }

  toast('در حال پردازش چک…');

  loadPhotoImage(img => {
    try {
      /* ۱) برش اولیه */
      let box = null;

      try { box = detectChequeBox(img); } catch (e) { box = null; }

      if (!box || box.w < img.width * 0.3 || box.h < img.height * 0.15) {
        try { box = detectBrightBox(img); } catch (e) { box = null; }
      }

      if (!box || box.w < img.width * 0.3 || box.h < img.height * 0.15) {
        box = {
          x: img.width * 0.04,
          y: img.height * 0.04,
          w: img.width * 0.92,
          h: img.height * 0.92
        };
      }

      const c1 = document.createElement('canvas');
      c1.width = Math.round(box.w);
      c1.height = Math.round(box.h);
      c1.getContext('2d').drawImage(img, box.x, box.y, box.w, box.h, 0, 0, c1.width, c1.height);

      /* ۲) صاف‌کردن کجی (فقط اگر واقعاً کج باشد) */
      let work = c1;

      try {
        const skew = detectSkew(c1);

        if (skew && Math.abs(skew) >= 0.8 && Math.abs(skew) <= 12) {
          work = rotateCanvas(c1, -skew);
        }
      } catch (e) { work = c1; }

      /* ۳) برش دوم فقط اگر خیلی بزرگ باشد (جلوگیری از برش اضافه) */
      try {
        const box2 = detectChequeBox(work);

        if (box2 && box2.w > work.width * 0.6 && box2.h > work.height * 0.5) {
          const c2 = document.createElement('canvas');
          c2.width = Math.round(box2.w);
          c2.height = Math.round(box2.h);
          c2.getContext('2d').drawImage(work, box2.x, box2.y, box2.w, box2.h, 0, 0, c2.width, c2.height);
          work = c2;
        }
      } catch (e) { }

      /* ۴) اندازهٔ نهایی و بهبود نور */
      const k = Math.min(1, 1000 / Math.max(work.width, work.height));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(work.width * k));
      out.height = Math.max(1, Math.round(work.height * k));
      out.getContext('2d').drawImage(work, 0, 0, out.width, out.height);

      try { enhanceDocument(out); } catch (e) { }

      setChqPhoto(out.toDataURL('image/jpeg', 0.72));
      toast('اسکن هوشمند انجام شد ✅');
    } catch (err) {
      toast('اسکن ممکن نشد؛ دوباره تلاش کن');
    }
  });
}

document.getElementById('photoSmart').addEventListener('click', smartScan);
document.getElementById('photoEnhance') &&
  document.getElementById('photoEnhance').addEventListener('click', enhancePhoto);

/* لوگو برای خروجی ورد */
(function () {
  try {
    fetch('icons/icon-192.png')
      .then(r => r.blob())
      .then(b => new Promise(res => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(b);
      }))
      .then(u => { window.__LOGO__ = u; })
      .catch(() => {});
  } catch (e) { /* */ }
})();


/* ================= خروجی DOCX واقعی با نمودار ================= */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function strBytes(str) {
  return new TextEncoder().encode(str);
}

/* ساخت ZIP بدون فشرده‌سازی */
function makeZip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = strBytes(f.name);
    const data = f.data;
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0, true);
    dv.setUint16(8, 0, true);
    dv.setUint16(10, 0, true);
    dv.setUint16(12, 0, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, data.length, true);
    dv.setUint32(22, data.length, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    chunks.push(local, data);

    const cen = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(nameBytes, 46);
    central.push(cen);

    offset += local.length + data.length;
  }

  let centralSize = 0;
  for (const c of central) centralSize += c.length;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, central.length, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + centralSize + 22;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  for (const c of central) { out.set(c, pos); pos += c.length; }
  out.set(end, pos);

  return out;
}

/* تبدیل SVG نمودار به PNG */
function svgToPng(svg, scale, cb) {
  try {
    const clone = svg.cloneNode(true);
    const vb = (svg.getAttribute('viewBox') || '0 0 320 120').split(' ');
    const w = Number(vb[2]) || 320, h = Number(vb[3]) || 120;

    clone.setAttribute('width', w);
    clone.setAttribute('height', h);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('style', 'background:#ffffff');

    const xml = new XMLSerializer().serializeToString(clone);
    const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml)));

    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * (scale || 2);
      c.height = h * (scale || 2);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/png'));
    };
    img.onerror = () => cb('');
    img.src = url;
  } catch (e) { cb(''); }
}

function b64ToBytes(b64) {
  const bin = atob(b64.split(',')[1] || '');
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function xmlEsc(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* پاراگراف راست‌به‌چپ */
function wPara(text, opts) {
  const o = opts || {};
  const sz = o.size ? ('<w:sz w:val="' + o.size + '"/><w:szCs w:val="' + o.size + '"/>') : '';
  const bold = o.bold ? '<w:b/><w:bCs/>' : '';
  const color = o.color ? ('<w:color w:val="' + o.color + '"/>') : '';

  return '<w:p><w:pPr><w:bidi/><w:jc w:val="right"/><w:spacing w:after="80"/></w:pPr>' +
    '<w:r><w:rPr>' + bold + sz + color + '<w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:cs="Tahoma"/><w:rtl/></w:rPr>' +
    '<w:t xml:space="preserve">' + xmlEsc(text) + '</w:t></w:r></w:p>';
}

function wImage(relId, cx, cy, id) {
  return '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing>' +
    '<wp:inline distT="0" distB="0" distL="0" distR="0">' +
    '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
    '<wp:docPr id="' + id + '" name="Chart' + id + '"/>' +
    '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
    '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
    '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
    '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="chart' + id + '.png"/><pic:cNvPicPr/></pic:nvPicPr>' +
    '<pic:blipFill><a:blip r:embed="' + relId + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>' +
    '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}

/* ساخت DOCX */
function buildDocx(opts) {
  const images = opts.images || [];
  const paragraphs = opts.paragraphs || [];

  let body = '';
  paragraphs.forEach(t => { body += t; });

  const media = [];
  images.forEach((im, idx) => {
    if (!im.data) return;
    const relId = 'rId' + (100 + idx);
    body += wImage(relId, 5486400, 2743200, idx + 1);
    media.push({ idx: idx, relId: relId, data: im.data, name: 'chart' + (idx + 1) + '.png' });
  });

  const document = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
    '<w:body>' + body +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>' +
    '</w:body></w:document>';

  const contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Default Extension="png" ContentType="image/png"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '</Types>';

  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';

  let docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';

  media.forEach(m => {
    docRels += '<Relationship Id="' + m.relId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + m.name + '"/>';
  });
  docRels += '</Relationships>';

  const files = [
    { name: '[Content_Types].xml', data: strBytes(contentTypes) },
    { name: '_rels/.rels', data: strBytes(rels) },
    { name: 'word/document.xml', data: strBytes(document) },
    { name: 'word/_rels/document.xml.rels', data: strBytes(docRels) }
  ];

  media.forEach(m => {
    files.push({ name: 'word/media/' + m.name, data: b64ToBytes(m.data) });
  });

  return new Blob([makeZip(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* خروجی گزارش فعلی به DOCX همراه نمودارها */

/* ---------- جزئیات بر اساس انتخاب فعلی ---------- */
function srPeriodText(y, m, yearly) {
  return yearly ? ('سال ' + fa(y)) : (MONTHS[m - 1] + ' ' + fa(y));
}

function srDetailRows() {
  const isYear = SR.type === 'year' || (SR.type === 'cmp' && SR.cmpYearly);
  const rows = [];
  let title = '';

  const tName = { expense: 'هزینه', income: 'درآمد', both: 'هزینه و درآمد', cheques: 'چک‌ها', loans: 'اقساط', accounts: 'تعهدات' }[SR.topic];

  if (SR.type === 'cmp') {
    const A = { y: SR.y, m: SR.m };
    const B = { y: SR.y2, m: SR.m2 };

    if (SR.topic === 'expense' || SR.topic === 'income') {
      title = 'مقایسهٔ ' + tName + ' — ' + srPeriodText(A.y, A.m, isYear) + ' با ' + srPeriodText(B.y, B.m, isYear);

      for (const x of S.d.tx) {
        if (x.type !== SR.topic) continue;
        const ja = isYear ? x.jy === A.y : (x.jy === A.y && x.jm === A.m);
        const jb = isYear ? x.jy === B.y : (x.jy === B.y && x.jm === B.m);
        if (!ja && !jb) continue;
        rows.push({
          title: (x.cat || 'بدون دسته'),
          meta: (ja ? srPeriodText(A.y, A.m, isYear) : srPeriodText(B.y, B.m, isYear)) + (x.note ? (' • ' + x.note) : ''),
          amount: x.amount
        });
      }
    } else if (SR.topic === 'cheques') {
      title = 'مقایسهٔ چک‌ها — ' + srPeriodText(A.y, A.m, isYear) + ' با ' + srPeriodText(B.y, B.m, isYear);
      srChequeRows(A.y, A.m, isYear, SR.chqSub).concat(srChequeRows(B.y, B.m, isYear, SR.chqSub)).forEach(c => {
        rows.push({ title: c.party || 'بدون نام', meta: dateLabel(c) + ' • ' + (c.kind === 'in' ? 'دریافتی' : 'صادره'), amount: c.amount });
      });
    } else if (SR.topic === 'loans') {
      title = 'مقایسهٔ اقساط — ' + srPeriodText(A.y, A.m, isYear) + ' با ' + srPeriodText(B.y, B.m, isYear);
      srLoanRows(A.y, A.m, isYear, SR.loanSub).concat(srLoanRows(B.y, B.m, isYear, SR.loanSub)).forEach(r => {
        rows.push({ title: r.loan.title, meta: fa(r.count) + ' قسط', amount: r.amount });
      });
    } else {
      title = 'مقایسهٔ تعهدات — ' + srPeriodText(A.y, A.m, isYear) + ' با ' + srPeriodText(B.y, B.m, isYear);
      srAccountRows(A.y, A.m, isYear, SR.accSub).concat(srAccountRows(B.y, B.m, isYear, SR.accSub)).forEach(a => {
        rows.push({ title: a.name, meta: (a.kind === 'receivable' ? 'طلب' : 'بدهی'), amount: a.amount });
      });
    }

    return { title: title, rows: rows };
  }

  title = tName + ' — ' + srPeriodText(SR.y, SR.m, isYear);

  if (SR.topic === 'expense' || SR.topic === 'income' || SR.topic === 'both') {
    for (const x of S.d.tx) {
      if (SR.topic !== 'both' && x.type !== SR.topic) continue;
      if (isYear ? x.jy !== SR.y : !(x.jy === SR.y && x.jm === SR.m)) continue;

      rows.push({
        title: (x.cat || 'بدون دسته') + (SR.topic === 'both' ? (x.type === 'income' ? ' (درآمد)' : ' (هزینه)') : ''),
        meta: dateLabel(x) + (x.note ? (' • ' + x.note) : ''),
        amount: x.amount
      });
    }
  }

  if (SR.topic === 'cheques') {
    srChequeRows(SR.y, SR.m, isYear, SR.chqSub).forEach(c => {
      rows.push({
        title: c.party || 'بدون نام',
        meta: dateLabel(c) + ' • ' + (c.kind === 'in' ? 'دریافتی' : 'صادره') + (c.bank ? (' • ' + c.bank) : ''),
        amount: c.amount
      });
    });
  }

  if (SR.topic === 'loans') {
    srLoanRows(SR.y, SR.m, isYear, SR.loanSub).forEach(r => {
      rows.push({ title: r.loan.title, meta: fa(r.count) + ' قسط در این دوره', amount: r.amount });
    });
  }

  if (SR.topic === 'accounts') {
    srAccountRows(SR.y, SR.m, isYear, SR.accSub).forEach(a => {
      rows.push({ title: a.name, meta: (a.kind === 'receivable' ? 'طلب' : 'بدهی') + (a.due ? (' • ' + dateLabel(a.due)) : ''), amount: a.amount });
    });
  }

  return { title: title, rows: rows };
}

function openSmartDetails() {
  const data = srDetailRows();

  let dlg = document.getElementById('srDetDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'srDetDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 style="text-align:center" id="srDetTitle"></h2>' +
      '<div id="srDetSum" class="sr-det-sum"></div>' +
      '<div id="srDetList" class="ev-list"></div>' +
      '<div class="dact" style="flex-direction:column;gap:8px">' +
      '<button type="button" class="btn primary block" id="srDetWord">خروجی وورد</button>' +
      '<button type="button" class="block" id="srDetClose">بستن</button>' +
      '</div></form>';
    document.body.appendChild(dlg);

    dlg.querySelector('#srDetClose').addEventListener('click', () => dlg.close());
    dlg.querySelector('#srDetWord').addEventListener('click', () => exportSmartReportDocx());
  }

  dlg.querySelector('#srDetTitle').textContent = data.title;

  const total = data.rows.reduce((s2, r) => s2 + r.amount, 0);
  dlg.querySelector('#srDetSum').textContent = fa(data.rows.length) + ' مورد — جمع ' + money(total);

  const list = dlg.querySelector('#srDetList');
  list.textContent = '';

  if (!data.rows.length) {
    list.appendChild(el('div', 'empty', 'در این دوره موردی ثبت نشده است'));
  }

  const sorted = data.rows.slice().sort((a, b) => b.amount - a.amount);
  const PAGE = 100;
  let shown = Math.min(sorted.length, PAGE);

  const paint = function () {
    list.textContent = '';
    sorted.slice(0, shown).forEach((r, idx) => {
      const row = el('div', 'ev-item');
      const t = el('div', 'ev-t');
      t.appendChild(el('div', 'ev-name', fa(idx + 1) + '. ' + r.title));
      if (r.meta) t.appendChild(el('div', 'ev-meta', r.meta));
      row.append(t, el('div', 'ev-amt', NUM.format(r.amount)));
      list.appendChild(row);
    });

    if (sorted.length > shown) {
      const more = el('button', 'btn block', 'نمایش ' + fa(Math.min(PAGE, sorted.length - shown)) + ' مورد بیشتر');
      more.type = 'button';
      more.style.marginTop = '8px';
      more.addEventListener('click', function () { shown = Math.min(sorted.length, shown + PAGE); paint(); });
      list.appendChild(more);
    }
  };

  paint();
  dlg.showModal();
}

function exportSmartReportDocx() {
  const cards = document.querySelectorAll('#view .sr-card');
  const svgEls = Array.from(document.querySelectorAll('#view .sr-chart'));

  const build = (imgs) => {
    const title = (document.querySelector('#view .sr-card-title') || {}).textContent || 'گزارش';
    const diff = (document.querySelector('#view .sr-diff') || {}).textContent || '';

    const det = srDetailRows();
    const detTotal = det.rows.reduce((s2, r) => s2 + r.amount, 0);

    /* برای آزمون‌های خودکار */
    try {
      window.__lastExport = { title: title, rows: det.rows.length, total: detTotal };
    } catch (e) { }

    const paras = [
      wPara('MyC', { bold: true, size: 36, color: '4F46E5' }),
      wPara('دفتر مالی شخصی', { size: 18, color: '666666' }),
      wPara(title, { bold: true, size: 30 }),
      wPara(fa(det.rows.length) + ' مورد — جمع ' + money(detTotal), { size: 22 }),
      diff ? wPara(diff, { size: 20, color: 'B91C1C' }) : '',
      wPara('تاریخ تهیه: ' + (WEEK_NAMES[weekIndex(todayJdn())] || '') + ' ' + fa(todayJalali().jd) + ' ' + MONTHS[todayJalali().jm - 1] + ' ' + fa(todayJalali().jy), { size: 18, color: '777777' }),
      wPara(' ', { size: 12 })
    ];

    det.rows.forEach((r, idx) => {
      paras.push(wPara((idx + 1) + '. ' + r.title + '  —  ' + (r.meta || '') + '  —  ' + NUM.format(r.amount) + ' تومان', { size: 18 }));
    });

    const blob = buildDocx({ paragraphs: paras, images: imgs });
    const name = 'MyC-report-' + Date.now() + '.docx';
    saveBlobFile(blob, name);
  };

  if (!svgEls.length) { build([]); return; }

  const out = [];
  let pending = svgEls.length;

  svgEls.forEach((svg, i) => {
    svgToPng(svg, 2, dataUrl => {
      if (dataUrl) out.push({ data: dataUrl });
      pending -= 1;
      if (pending === 0) build(out);
    });
  });
}

function saveBlobFile(blob, name) {
  const path = wordPath();

  try {
    if (window.AndroidAqsat && window.AndroidAqsat.saveBase64File) {
      const fr = new FileReader();
      fr.onload = () => {
        const b64 = String(fr.result).split(',')[1] || '';
        const ok = AndroidAqsat.saveBase64File(b64, name);
        if (ok) showWordSaved('Documents/MyC/' + name);
        else fallbackBlob(blob, name, path);
      };
      fr.readAsDataURL(blob);
      return;
    }
  } catch (e) { /* */ }

  fallbackBlob(blob, name, path);
}

function fallbackBlob(blob, name, path) {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showWordSaved(path);
  } catch (e) {
    toast('ذخیرهٔ فایل ممکن نشد');
  }
}



/* ================= پشتیبان‌گیری هوشمند ================= */

/* snapshot خودکار: ۳ نسخهٔ آخر در حافظهٔ اپ */
const AUTO_KEY = 'myc_auto_snaps';

function autoSnapshot() {
  try {
    const raw = JSON.stringify(S.d);
    if (!raw || raw.length < 50) return false;

    const count = (S.d.tx || []).length + (S.d.cheques || []).length +
      (S.d.accounts || []).length + (S.d.loans || []).length;

    if (count === 0) return false;

    let list = [];
    try { list = JSON.parse(localStorage.getItem(AUTO_KEY) || '[]'); } catch (e) { list = []; }

    const last = list[0];
    const today = new Date().toISOString().slice(0, 10);

    if (last && last.day === today) {
      last.json = raw;
      last.at = new Date().toISOString();
    } else {
      list.unshift({ day: today, at: new Date().toISOString(), json: raw });
    }

    list = list.slice(0, 3);
    localStorage.setItem(AUTO_KEY, JSON.stringify(list));
    return true;
  } catch (e) { return false; }
}

function autoList() {
  try { return JSON.parse(localStorage.getItem(AUTO_KEY) || '[]'); } catch (e) { return []; }
}

function autoRestore() {
  const list = autoList();

  if (!list.length) {
    toast('نسخهٔ خودکاری موجود نیست');
    return;
  }

  let dlg = document.getElementById('autoDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'autoDlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 style="text-align:center">بازیابی از نسخهٔ خودکار</h2>' +
      '<div id="autoList" class="ev-list"></div>' +
      '<div class="dact"><button type="button" id="autoClose">بستن</button></div>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#autoClose').addEventListener('click', () => dlg.close());
  }

  const box = dlg.querySelector('#autoList');
  box.textContent = '';

  list.forEach((it, idx) => {
    const row = el('div', 'ev-item');
    const t = el('div', 'ev-t');
    t.appendChild(el('div', 'ev-name', 'نسخهٔ ' + fa(idx + 1)));

    let cnt = 0;
    try {
      const d = JSON.parse(it.json);
      cnt = (d.tx || []).length + (d.cheques || []).length;
    } catch (e) { /* */ }

    t.appendChild(el('div', 'ev-meta', it.day + ' • ' + fa(cnt) + ' رکورد'));

    const btn = el('button', 'btn', 'بازیابی');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      try {
        const d = JSON.parse(it.json);
        S.d = d;
        save();
        dlg.close();
        render();
        toast('از نسخهٔ ' + it.day + ' بازیابی شد');
      } catch (e) {
        toast('بازیابی ممکن نشد');
      }
    });

    row.append(t, btn);
    box.appendChild(row);
  });

  dlg.showModal();
}

/* یادآوری پشتیبان‌گیری هر ۷ روز */
function backupReminder() {
  try {
    if (!S.d || !S.d.tx || !S.d.tx.length) return;

    const st = S.d.settings;
    const last = st.lastBackup ? new Date(st.lastBackup).getTime() : 0;
    const days = Math.floor((Date.now() - last) / 86400000);

    if (last && days < 7) return;

    const today = new Date().toISOString().slice(0, 10);
    if (st.backupReminded === today) return;

    st.backupReminded = today;
    save();

    setTimeout(() => {
      licDialog(
        (userName() ? userName() + ' جان، ' : '') + 'پشتیبان بگیر',
        '<p>اگر گوشی گم شود یا بشکند، داده‌ها با پشتیبان قابل بازگشت است.</p>' +
        '<p class="lic-hint">آخرین پشتیبان: ' + (last ? ('‎' + fa(days) + ' روز پیش') : 'هنوز نگرفته‌ای') + '</p>',
        [
          { t: 'همین حالا پشتیبان بگیر', primary: true, fn: () => { try { doBackup(); } catch (e) { } } },
          { t: 'ارسال به ایمیل/تلگرام', fn: () => { try { shareBackup(); } catch (e) { } } },
          { t: 'بعداً' }
        ]
      );
    }, 1600);
  } catch (e) { /* */ }
}

/* ارسال پشتیبان با پنجرهٔ اشتراک */
function shareBackup() {
  try {
    const payload = backupPayload();
    const name = backupName();

    if (window.AndroidAqsat && AndroidAqsat.shareFileText) {
      if (AndroidAqsat.shareFileText(name, payload, 'application/json')) return;
    }

    // مرورگر
    const blob = new Blob([payload], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('فایل پشتیبان دانلود شد');
  } catch (e) {
    toast('ارسال پشتیبان ممکن نشد');
  }
}

/* ================= لایسنس و دورهٔ رایگان ================= */
const LIC = {
  KEY: 'myc_lic_v1',
  TRIAL_DAYS: 30,
  WARN_DAYS: 7,
  SECRET: 'MyC-2026-KARANE-MANDEGAR',
  EMAIL: 'Karaneh.SecTech@mail.ir',
  ORG: 'گروه فناوری و امنیت کرانه',
  BRAND_EN: 'KARANEH SEC TECH',
  TAGLINE: 'فناوری هوشمند، آینده امن'
};

/* لینک ایمیل تمدید با متن آماده */
function licMailto(deviceCode) {
  const nm = (typeof userName === 'function' ? userName() : '') || '';
  const subject = encodeURIComponent('درخواست تمدید MyC');
  const body = encodeURIComponent(
    'سلام،\n' +
    'درخواست تمدید نسخهٔ MyC را دارم.\n\n' +
    'کد دستگاه: ' + deviceCode + '\n' +
    (nm ? ('نام: ' + nm + '\n') : '') +
    '\n' + LIC.ORG
  );

  return 'mailto:' + LIC.EMAIL + '?subject=' + subject + '&body=' + body;
}

let LIC_STATE = null;

/* ---------- ذخیره‌سازی پایدار ---------- */
function licLoad() {
  let raw = '';

  try {
    if (window.AndroidAqsat && AndroidAqsat.readLic) raw = AndroidAqsat.readLic() || '';
  } catch (e) { /* */ }

  if (!raw) {
    try { raw = localStorage.getItem(LIC.KEY) || ''; } catch (e) { raw = ''; }
  }

  try { return JSON.parse(raw) || null; } catch (e) { return null; }
}

function licSave(obj) {
  const txt = JSON.stringify(obj);

  try { localStorage.setItem(LIC.KEY, txt); } catch (e) { /* */ }

  try {
    if (window.AndroidAqsat && AndroidAqsat.saveLic) AndroidAqsat.saveLic(txt);
  } catch (e) { /* */ }
}

/* ---------- هش و کد ---------- */
function licHash(str) {
  let h1 = 0x811c9dc5, h2 = 0x1000193;

  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = (h1 ^ c) * 16777619 >>> 0;
    h2 = ((h2 << 5) - h2 + c) >>> 0;
  }

  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

function licDeviceSeed() {
  const nav = (navigator.userAgent || '') + '|' + (screen.width || 0) + 'x' + (screen.height || 0) +
    '|' + (navigator.language || '') + '|' + (navigator.hardwareConcurrency || 0);

  return licHash(nav);
}

function licFormatCode(str) {
  const s2 = str.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const parts = [];
  for (let i = 0; i < 12 && i < s2.length; i += 4) parts.push(s2.slice(i, i + 4));
  return parts.join('-');
}

function licDeviceCode(state) {
  return 'MYC-' + licFormatCode(licHash(licDeviceSeed() + '|' + (state.installDate || '')));
}

/* ---------- پلتفرم لایسنس چندمحصولی ---------- */
const LIC_PRODUCTS = {
  MC: { name: 'MyC', prefix: 'MYC', secret: 'MyC-2026-KARANE-MANDEGAR' }
};

const LIC_DEFAULT_PRODUCT = 'MC';

/* دوره‌های تمدید: کد → ماه */
const LIC_TERMS = {
  M1: 1, M3: 3, M6: 6,
  Y1: 12, Y2: 24, Y3: 36, Y5: 60
};

const LIC_TERM_DAYS = {
  M1: 30, M3: 90, M6: 180,
  Y1: 365, Y2: 730, Y3: 1095, Y5: 1825
};

const LIC_TERM_LABEL = {
  M1: 'یک ماه', M3: 'سه ماه', M6: 'شش ماه',
  Y1: 'یک سال', Y2: 'دو سال', Y3: 'سه سال', Y5: 'پنج سال'
};

/* محصول از روی پیشوند کد دستگاه */
function licProductOf(deviceCode) {
  const raw = String(deviceCode || '').toUpperCase();

  for (const id of Object.keys(LIC_PRODUCTS)) {
    const pr = LIC_PRODUCTS[id];
    if (raw.startsWith(pr.prefix + '-')) return id;
  }

  return LIC_DEFAULT_PRODUCT;
}

/* مدت به روز */
function licTermDays(term) {
  if (LIC_TERM_DAYS[term]) return LIC_TERM_DAYS[term];

  if (/^D[0-9A-Z]{3}$/.test(term)) {
    const n = parseInt(term.slice(1), 36);
    if (n > 0 && n <= 3650) return n;
  }

  return 365;
}

function licTermText(term) {
  if (LIC_TERM_LABEL[term]) return LIC_TERM_LABEL[term];
  if (/^D[0-9A-Z]{3}$/.test(term)) return fa(licTermDays(term)) + ' روز';
  return 'یک سال';
}

/* ساخت کلید: MYC-Y1-XXXX-XXXX-XXXX */
/* اثر انگشت پایدار دستگاه (برای تمدید پس از نصب مجدد) */
function licFP() {
  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.fingerprint === 'function') {
      var f = AndroidAqsat.fingerprint();
      if (f) return String(f).toUpperCase();
    }
  } catch (e) { }
  return '';
}

function licMakeKey(deviceCode, term) {
  const code = String(deviceCode || '').toUpperCase();
  const pid = licProductOf(code);
  const pr = LIC_PRODUCTS[pid] || LIC_PRODUCTS[LIC_DEFAULT_PRODUCT];
  const t = (LIC_TERMS[term] || /^D[0-9A-Z]{3}$/.test(term)) ? term : 'Y1';

  const sig = licFormatCode(licHash(code + '|' + t + '|' + pr.secret));

  return pr.prefix + '-' + t + '-' + sig;
}

/* تجزیهٔ کلید: پشتیبانی از کلید قدیمی بدون دوره */
/* تجزیهٔ کلید: نسخهٔ ۲ (محصول-دوره-امضا) + نسخهٔ ۱ */
function licParseKey(input) {
  const raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  let pid = LIC_DEFAULT_PRODUCT;
  let body = raw;

  for (const id of Object.keys(LIC_PRODUCTS)) {
    const pr = LIC_PRODUCTS[id];
    if (body.startsWith(pr.prefix)) { pid = id; body = body.slice(pr.prefix.length); break; }
  }

  const m = body.match(/^(M1|M3|M6|Y1|Y2|Y3|Y5|D[0-9A-Z]{3})/);

  if (m) return { product: pid, term: m[1], hash: body.slice(m[1].length) };

  return { product: pid, term: 'Y1', hash: body };
}

/* ---------- وضعیت ---------- */
function licDaysLeft(state) {
  const end = state.licensedUntil || (new Date(state.installDate).getTime() + LIC.TRIAL_DAYS * 86400000);
  return Math.ceil((end - Date.now()) / 86400000);
}














function licInit() {
  let st = licLoad();

  /* دادهٔ نمونه غیرفعال شد */
  if (!st) {
    st = {
      installDate: new Date().toISOString(),
      trialStart: 0,
      lastSeen: Date.now(),
      licensedUntil: 0,
      welcomed: false,
      warnDate: '',
      warnCount: 0
    };
    licSave(st);
  }

  /* ---------- تشخیص دستکاری ساعت/تاریخ ---------- */
  var nowMs = Date.now();

  if (st.lastSeen && nowMs + 120000 < st.lastSeen) {
    st.tamper = true;
    st.tamperWhy = 'clock-back';
  }

  try {
    var inst = new Date(st.installDate).getTime();
    if (isFinite(inst) && nowMs + 86400000 < inst) {
      st.tamper = true;
      st.tamperWhy = st.tamperWhy || 'install-future';
    }
  } catch (e) { }

  if (st.lastSeen && nowMs - st.lastSeen > 400 * 86400000) {
    st.tamper = true;
    st.tamperWhy = st.tamperWhy || 'clock-jump';
  }

  if (!st.tamper) st.lastSeen = nowMs;

  licSave(st);










  LIC_STATE = st;

  return st;
}

function licInfo() {
  const st = LIC_STATE || licInit();
  const start = st.trialStart || new Date(st.installDate).getTime();
  const end = st.licensedUntil || (start + LIC.TRIAL_DAYS * 86400000);
  const msLeft = end - Date.now();
  const left = Math.max(0, Math.ceil(msLeft / 86400000));

  return {
    state: st,
    end: end,
    msLeft: msLeft,
    daysLeft: left,
    expired: msLeft <= 0,
    licensed: !!st.licensedUntil && st.licensedUntil > Date.now(),
    tamper: !!st.tamper,
    deviceCode: licDeviceCode(st)
  };
}

/* ---------- پیام‌های زیبا ---------- */
function licDialog(title, bodyHtml, buttons, opts) {
  let dlg = document.getElementById('licDlg');
  var __forceOver = !!(opts && (opts.force || opts.forceOverDialog));

  /* اگر پنجرهٔ دیگری باز است، پیام لایسنس به بعد از بسته‌شدن آن موکول می‌شود؛
     اما پیام اعتبارسنجی فرم‌ها (force) باید همان لحظه روی فرم نمایش داده شود. */
  try {
    const others = [...document.querySelectorAll('dialog[open]')].filter(d => d.id !== 'licDlg');
    if (others.length && !__forceOver) {
      const top = others[others.length - 1];
      const run = function () {
        try { top.removeEventListener('close', run); } catch (e) { }
        setTimeout(function () {
          if (!document.querySelector('dialog[open]')) {
            try { licDialog(title, bodyHtml, buttons, opts); } catch (e) { }
          }
        }, 150);
      };
      top.addEventListener('close', run);
      return dlg;
    }
  } catch (e) { }

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'licDlg';
    dlg.className = 'lic-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="lic-hero"><div class="lic-icon">✦</div></div>' +
      '<h2 class="lic-title" id="licTitle"></h2>' +
      '<div class="lic-body" id="licBody"></div>' +
      '<div class="dact" style="flex-direction:column;gap:8px" id="licActs"></div>' +
      '</form>';
    document.body.appendChild(dlg);
  }

  var __ic = (opts && opts.icon) || '✦';
  var __tone = (opts && opts.tone) || '';
  try {
    var icEl = dlg.querySelector('.lic-icon');
    if (icEl) {
      icEl.textContent = __ic;
      icEl.className = 'lic-icon' + (__tone ? ' tone-' + __tone : '');
    }
  } catch (e) { }

  dlg.querySelector('#licTitle').textContent = title;
  dlg.querySelector('#licBody').innerHTML = bodyHtml || '';

  const acts = dlg.querySelector('#licActs');
  acts.textContent = '';

  (buttons || [{ t: 'متوجه شدم', primary: true }]).forEach(b => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = (b.primary ? 'primary ' : '') + 'block';
    btn.textContent = b.t;
    btn.addEventListener('click', () => {
      dlg.close();
      if (typeof b.fn === 'function') b.fn();
    });
    acts.appendChild(btn);
  });

  if (!dlg.open) dlg.showModal();
  return dlg;
}

function licWelcome() {
  const inf = licInfo();
  if (inf.state.welcomed) return;

  const nm = userName();

  licDialog(
    (nm ? nm + ' جان، خوش آمدی 👋' : 'خوش آمدی 👋'),
    '<p>این نرم‌افزار از امروز به مدت <b>' + fa(LIC.TRIAL_DAYS) + ' روز رایگان</b> در اختیار توست.</p>' +
    '<p class="lic-end">پایان دورهٔ رایگان: <b>' + licEndLabel(inf.end) + '</b></p>' +
    '<p class="lic-hint">برای تمدید، از منوی «تمدید نرم‌افزار» در پایین صفحه استفاده کن.</p>' +
    '<div class="lic-contact"><div class="lic-contact-t">تماس برای تمدید</div>' +
    '<a class="lic-mail" dir="ltr" href="' + licMailto(licDeviceCode(inf.state)) + '">' + LIC.EMAIL + '</a>' +
    '<div class="lic-org">' + LIC.ORG + '</div></div>',
    [
      { t: 'شروع استفاده', primary: true },
      { t: 'صفحهٔ تمدید', fn: () => { try { openRenewal(); } catch (e) { } } }
    ]
  );

  inf.state.welcomed = true;
  licSave(inf.state);
}

function licEndLabel(ms) {
  const d = new Date(ms);
  const j = d2j(g2d(d.getFullYear(), d.getMonth() + 1, d.getDate()));
  return fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy);
}

/* هشدار روزانه (دو بار در روز) در هفت روز آخر */
function licWarnIfNeeded() {
  const inf = licInfo();
  if (inf.expired || inf.tamper) return;

  if (inf.daysLeft > LIC.WARN_DAYS) return;

  const today = new Date().toISOString().slice(0, 10);

  if (inf.state.warnDate !== today) {
    inf.state.warnDate = today;
    inf.state.warnCount = 0;
  }

  if (inf.state.warnCount >= 2) return;

  inf.state.warnCount += 1;
  licSave(inf.state);

  const nm = userName();

  toast((nm ? nm + ' جان، ' : '') + 'تنها ' + fa(inf.daysLeft) + ' روز از دورهٔ رایگان مانده است');

  setTimeout(() => {
    licDialog(
      'یادآوری پایان دوره',
      '<p>دورهٔ رایگان تو در <b>' + licEndLabel(inf.end) + '</b> به پایان می‌رسد.</p>' +
      '<p class="lic-hint">برای ادامهٔ استفاده، از «تنظیمات → تمدید نرم‌افزار» کد دستگاه را برای پشتیبانی بفرست.</p>',
      [
        { t: 'تمدید نرم‌افزار', primary: true, fn: () => { try { openRenewal(); } catch (e) { } } },
        { t: 'ارسال ایمیل تمدید', fn: () => { try { location.href = licMailto(inf.deviceCode); } catch (e) { } } },
        { t: 'بعداً' }
      ]
    );
  }, 900);
}

/* ================= پشتیبان خودکار در حافظهٔ عمومی ================= */

let autoBakCount = 0;
let autoBakDay = '';

function autoFileBackup(force) {
  try {
    if (!window.AndroidAqsat || typeof AndroidAqsat.autoBackup !== 'function') return;

    var today = new Date().toISOString().slice(0, 10);

    autoBakCount++;

    /* هر ۱۰ تغییر یا یک بار در روز */
    if (!force && autoBakCount < 10 && autoBakDay === today) return;

    autoBakCount = 0;
    autoBakDay = today;

    var payload = backupPayload();

    AndroidAqsat.autoBackup(payload);
  } catch (e) { }
}

function autoListDialog() {
  var files = [];

  try {
    if (!window.AndroidAqsat || typeof AndroidAqsat.listAuto !== 'function') {
      toast('این قابلیت فقط در نسخهٔ نصب‌شده کار می‌کند');
      return;
    }

    files = JSON.parse(AndroidAqsat.listAuto() || '[]');
  } catch (e) { files = []; }

  var dlg = document.getElementById('autoFileDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'autoFileDlg';
    dlg.className = 'auto-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<h2 class="auto-title">پشتیبان‌های خودکار</h2>' +
      '<p class="auto-sub">این فایل‌ها در Documents/MyC هستند و با حذف اپ پاک نمی‌شوند.</p>' +
      '<div id="autoFileList" class="auto-list"></div>' +
      '<div class="dact"><button type="button" class="primary" id="autoFileClose">بستن</button></div>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#autoFileClose').addEventListener('click', function () { dlg.close(); });
  }

  var list = dlg.querySelector('#autoFileList');
  list.textContent = '';

  if (!files.length) {
    var e = document.createElement('div');
    e.className = 'auto-empty';
    e.innerHTML = '<b>هنوز نسخهٔ خودکاری نیست</b>اپ روزی یک بار و هر ۱۰ تغییر، خودش پشتیبان می‌سازد.';
    list.appendChild(e);
  } else {
    files.forEach(function (f) {
      var row = document.createElement('div');
      row.className = 'auto-row';

      var name = String(f.name || '').replace('auto-', '').replace('.json', '');
      var kb = Math.round((f.size || 0) / 1024);

      row.innerHTML = '<div class="auto-info"><b>' + name + '</b><span>' + kb + ' کیلوبایت</span></div>';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'auto-btn';
      btn.textContent = 'بازیابی';

      btn.addEventListener('click', function () {
        try {
          var raw = AndroidAqsat.readAuto(f.name);

          if (!raw) { toast('خواندن فایل ممکن نشد'); return; }

          applyImport(raw);
          dlg.close();
        } catch (err) { toast('بازیابی ناموفق بود'); }
      });

      row.appendChild(btn);
      list.appendChild(row);
    });
  }

  dlg.showModal();
}

/* ================= یادآوری‌ها: منوی کامل تقویم ================= */
const REM_ALL = { mode: 'day', date: null };

function remAllItems() {
  var sel = REM_ALL.date || todayJdn();
  var today = todayJdn();
  var list = (S.d.reminders || []).slice();

  return list.filter(function (r) {
    var j = jdnOf(r);
    if (REM_ALL.mode === 'past') return j < today;
    if (REM_ALL.mode === 'upto') return j <= sel;
    return j === sel;
  }).sort(function (a, b) { return jdnOf(a) - jdnOf(b); });
}

function remAllRender() {
  var box = $('remAllList');
  if (!box) return;

  box.textContent = '';

  var sel = d2j(REM_ALL.date || todayJdn());
  var head = $('remAllHead');

  if (head) {
    head.textContent = REM_ALL.mode === 'past'
      ? 'یادآوری‌های گذشته'
      : ((REM_ALL.mode === 'upto' ? 'یادآوری‌ها تا ' : 'یادآوری‌های ') +
        fa(sel.jd) + ' ' + MONTHS[sel.jm - 1] + ' ' + fa(sel.jy));
  }

  var items = remAllItems();

  if (!items.length) {
    var e = el('div', 'hint');
    e.textContent = 'یادآوری‌ای برای این تاریخ نیست.';
    e.style.padding = '8px';
    box.appendChild(e);
    return;
  }

  items.forEach(function (r) {
    var row = el('div', 'item');
    var ico = el('div', 'ico', '⏰');
    var main = el('div', 'main');

    main.appendChild(el('div', 't', r.title || 'یادآوری'));

    var m = el('div', 'm');
    m.appendChild(el('span', null, dateLabel(r)));
    if (r.note) m.appendChild(el('span', null, r.note));
    main.appendChild(m);

    row.append(ico, main);
    row.style.cursor = 'pointer';
    row.addEventListener('click', function () { try { openRem(r); } catch (e) { } });

    box.appendChild(row);
  });

  var cnt = el('div', 'hint');
  cnt.style.padding = '6px 4px';
  cnt.textContent = fa(items.length) + ' مورد — برای ویرایش یا حذف روی آن بزن';
  box.appendChild(cnt);
}

function remAllOpen() {
  var dlg = $('remAllDlg');
  if (!dlg) return;

  try {
    mountDP($('dpRemAll'));
    setDP($('dpRemAll'), d2j(REM_ALL.date || todayJdn()));
  } catch (e) { }

  document.querySelectorAll('#remAllSeg button').forEach(function (b) {
    b.classList.toggle('on', b.dataset.mode === REM_ALL.mode);
  });

  REM_ALL.date = jdnOf(getDP($('dpRemAll')));
  remAllRender();
  dlg.showModal();
}

try {
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    if (t.id === 'calRemAllBtn') { remAllOpen(); return; }

    if (t.closest && t.closest('#remAllSeg button')) {
      var b = t.closest('button');
      REM_ALL.mode = b.dataset.mode;
      document.querySelectorAll('#remAllSeg button').forEach(function (x) { x.classList.toggle('on', x === b); });
      remAllRender();
      return;
    }

    if (t.closest && t.closest('#dpRemAll')) {
      setTimeout(function () {
        try { REM_ALL.date = jdnOf(getDP($('dpRemAll'))); remAllRender(); } catch (e) { }
      }, 80);
      return;
    }

    if (t.id === 'remAllClose') { try { $('remAllDlg').close(); } catch (e) { } }
  });

  var rd = document.getElementById('remDlg');
  if (rd) rd.addEventListener('close', function () { try { remAllRender(); } catch (e) { } });
} catch (e) { }

/* ================= دوبار کلیک روی خانه → تقویم ================= */
try {
  var lastHomeTap = 0;

  document.addEventListener('click', function (ev) {
    try {
      if (!S || !S.d || S.tab !== 'home') return;

      var t = ev.target;
      if (t.closest && t.closest('button, a, input, textarea, select, .item, .ev-menu, #homeRenew')) return;

      var now = Date.now();

      if (now - lastHomeTap < 420) {
        lastHomeTap = 0;
        openDateDlg(todayJdn());
      } else {
        lastHomeTap = now;
      }
    } catch (e) { }
  });
} catch (e) { }

/* ================= راهنمای اولین اجرا (مرحله‌به‌مرحله) ================= */
function showOnboarding(replay, tries) {
  tries = tries || 0;

  /* اگر پنجرهٔ نام باز است، صبر کن تا بسته شود */
  var nameDlg = document.getElementById('lkNameDlg');

  if (nameDlg && nameDlg.classList.contains('lk-open') && tries < 40) {
    setTimeout(function () { showOnboarding(replay, tries + 1); }, 500);
    return;
  }

  /* بستن هر پنجرهٔ باز دیگر تا پیام‌ها قاطی نشوند */
  try {
    document.querySelectorAll('dialog[open]').forEach(function (d) {
      if (d.id !== 'onbDlg') { try { d.close(); } catch (e) { } }
    });
  } catch (e) { }

  window.__ONB_ACTIVE = true;

  var steps = [
    {
      icon: '👋',
      title: (userName() ? userName() + ' جان، خوش آمدی' : 'خوش آمدی'),
      body: 'به <b>MyC</b> خوش آمدی؛ دفتر مالی شخصی و آفلاین شما.<br>در چند قدم کوتاه با محیط آشنا می‌شوی.'
    },
    {
      icon: '🎁',
      title: 'دورهٔ رایگان ۳۰ روزه',
      body: 'این نسخه از امروز <b>۳۰ روز رایگان</b> است.<br>برای تمدید: پایین صفحهٔ اصلی ← «تمدید نرم‌افزار» یا تنظیمات.'
    },
    {
      icon: '📅',
      title: 'تقویم و یادآوری‌ها',
      body: 'با دوبار کلیک روی صفحهٔ اصلی، تقویم باز می‌شود.<br>روزهایی که یادآوری دارند، نقطه‌دار هستند.'
    },
    {
      icon: '🧾',
      title: 'چک‌ها و اقساط',
      body: 'چک صادره و دریافتی، اقساط و طلب/بدهی را ثبت کن؛<br>همه در منوی «رویدادهای پیش رو» دیده می‌شوند.'
    },
    {
      icon: '🛡',
      title: 'پشتیبان‌گیری خودکار',
      body: 'هر روز خودکار در <b>Documents/MyC</b> پشتیبان ساخته می‌شود.<br>با حذف اپ یا خرابی گوشی، داده‌ها از دست نمی‌روند.'
    }
  ];

  var i = 0;

  function paint() {
    var dlg = $('onbDlg');
    if (!dlg) return;

    var st = steps[i];
    dlg.querySelector('#onbIcon').textContent = st.icon;
    dlg.querySelector('#onbTitle').textContent = st.title;
    dlg.querySelector('#onbBody').innerHTML = st.body;
    dlg.querySelector('#onbStep').textContent = fa(i + 1) + ' از ' + fa(steps.length);
    dlg.querySelector('#onbNext').textContent = (i === steps.length - 1) ? 'شروع استفاده' : 'بعدی';
  }

  function next() {
    if (i < steps.length - 1) { i++; paint(); return; }

    try { $('onbDlg').close(); } catch (e) { }
    S.d.settings.onboarded = true;
    save();
    try { showWelcome(); } catch (e) { }
  }

  var dlg = $('onbDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'onbDlg';
    dlg.className = 'onb-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="onb-icon" id="onbIcon">👋</div>' +
      '<h2 class="onb-title" id="onbTitle"></h2>' +
      '<div class="onb-body" id="onbBody"></div>' +
      '<div class="onb-step" id="onbStep"></div>' +
      '<button type="button" class="primary block" id="onbNext">بعدی</button>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#onbNext').addEventListener('click', next);
  }

  paint();
  dlg.showModal();
}

/* ================= صفحهٔ تمدید ================= */
function licSetStatus() {
  const inf = licInfo();
  const el = $('rnStatus');
  if (!el) return;

  const end = licEndLabel(inf.end);

  if (inf.tamper) {
    el.innerHTML = '<b class="bad">ساعت سیستم تغییر کرده است.</b> <span>برای رفع مشکل با پشتیبانی تماس بگیرید.</span>';
  } else if (inf.expired) {
    el.innerHTML = '<b class="bad">اعتبار نرم‌افزار تمام شده است.</b> <span>برای ادامهٔ استفاده، کد تمدید را وارد کنید.</span>';
  } else {
    el.innerHTML = '<span>تا تاریخ</span> <b>' + end + '</b> <span>این نرم‌افزار اعتبار دارد.</span>' +
      '<i>' + fa(inf.daysLeft) + ' روز باقی مانده</i>';
  }
}

function licCopyCode() {
  const txt = ($('rnCode') && $('rnCode').textContent) || '';
  const done = () => toast('کد دستگاه کپی شد');

  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      done();
    } catch (e) {
      toast('کپی نشد؛ کد را دستی انتخاب کنید');
    }
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(fallback);
  } else fallback();
}

function openRenewal() {
  const inf = licInfo();

  $('rnCode').textContent = inf.deviceCode;
  $('rnErr').textContent = '';
  $('rnErr').classList.remove('on');
  $('rnKey').value = '';

  const mail = $('rnMail');
  if (mail) mail.href = licMailto(inf.deviceCode);

  licSetStatus();

  try { $('renewDlg').showModal(); } catch (e) { }
}

function licApplyKey(input, onErr, onOk) {
  const inf = licInfo();
  const parsed = licParseKey(input);

  if (!parsed.hash) { onErr && onErr('کد را وارد کنید'); return; }

  const expected = licMakeKey(inf.deviceCode, parsed.term);
  const expectedHash = expected.split('-').slice(2).join('');

  if (parsed.hash.replace(/[^A-Z0-9]/g, '') !== expectedHash.replace(/[^A-Z0-9]/g, '')) {
    inf.state.badKeys = (inf.state.badKeys || 0) + 1;
    licSave(inf.state);

    if (inf.state.badKeys >= 5) {
      licFatal();
      onErr && onErr('کد اشتباه است. تعداد تلاش‌ها تمام شد.');
      return;
    }

    onErr && onErr('کد وارد شده اشتباه است — ' + fa(5 - inf.state.badKeys) + ' تلاش دیگر باقی مانده');
    return;
  }

  inf.state.badKeys = 0;

  const days = licTermDays(parsed.term);
  const base2 = Math.max(Date.now(), inf.state.licensedUntil || 0);
  inf.state.licensedUntil = base2 + days * 86400000;
  inf.state.tamper = false;
  licSave(inf.state);

  const nm = userName();

  try { $('renewDlg').close(); } catch (e) { }

  licDialog(
    (nm ? nm + ' جان، تبریک 🎉' : 'تبریک 🎉'),
    '<p>نرم‌افزار شما به مدت <b>' + licTermText(parsed.term) + '</b> (' + fa(days) + ' روز) تمدید شد.</p>' +
    '<p>اعتبار تا تاریخ <b>' + licEndLabel(inf.state.licensedUntil) + '</b></p>' +
    '<p class="lic-hint">' + LIC.ORG + '</p>',
    [{ t: 'عالی', primary: true }]
  );

  onOk && onOk(true);
}

function licFatal() {
  const overlay = document.createElement('div');
  overlay.className = 'lic-block';
  overlay.innerHTML =
    '<div class="lic-block-in">' +
    '<div class="lic-icon">⛔</div>' +
    '<h2>دسترسی مسدود شد</h2>' +
    '<p>پنج بار کد اشتباه وارد شد. برای ادامه، نرم‌افزار را حذف و دوباره نصب کنید یا با پشتیبانی تماس بگیرید.</p>' +
    '<div class="lic-contact"><div class="lic-contact-t">پشتیبانی</div>' +
    '<a class="lic-mail" dir="ltr" href="mailto:' + LIC.EMAIL + '">' + LIC.EMAIL + '</a>' +
    '<div class="lic-org">' + LIC.ORG + '</div></div>' +
    '</div>';
  document.body.appendChild(overlay);
}

function licBlock() {
  /* فقط پیام پایان اعتبار؛ هیچ صفحهٔ دیگری باز نشود */
  try {
    document.documentElement.classList.add('exp-hard-lock');
    var appEl = document.getElementById('app');
    if (appEl) appEl.classList.add('hidden');
  } catch (e) { }

  try { if (window.mycExpiredShield) mycExpiredShield(); } catch (e) { }
}

function licRefreshBox() {
  /* اطلاعات تمدید فقط در صفحهٔ تمدید نمایش داده می‌شود */
}

try {
  document.addEventListener('click', ev => {
    if (ev.target && ev.target.id === 'licCopy') {
      try { navigator.clipboard.writeText($('licCode').textContent); toast('کد کپی شد'); } catch (e) { }
    }
    if (ev.target && ev.target.id === 'licApply') {
      licApplyKey($('licKeyInput').value, m => toast(m), () => { $('licKeyInput').value = ''; });
    }
  });
} catch (e) { /* */ }

/* بررسی دوره‌ای انقضا در حین استفاده */
(function () {
  setInterval(function () {
    try {
      if (!window.S || !S.d) return;
      const inf = licInfo();
      if (inf.tamper || inf.expired) {
        if (!document.querySelector('.lic-block')) licBlock();
        return;
      }
      licWarnIfNeeded();
    } catch (e) { /* */ }
  }, 10 * 60 * 1000);
})();

/* ================= امکانات یادداشت: زوم، ورود تصویر/PDF، خروجی ================= */

function bindPinchZoom() {
  var wrap = $('edWrap');
  if (!wrap) return;

  var startDist = 0;
  var startZoom = 1;

  function dist(t) {
    var dx = t[0].clientX - t[1].clientX;
    var dy = t[0].clientY - t[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  wrap.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      startDist = dist(e.touches);
      startZoom = ED.zoom || 1;
      e.preventDefault();
    }
  }, { passive: false });

  wrap.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2 && startDist > 0) {
      var z = startZoom * (dist(e.touches) / startDist);
      ED.zoom = Math.max(0.6, Math.min(6, z));
      edRender();
      e.preventDefault();
    }
  }, { passive: false });

  wrap.addEventListener('touchend', function () { startDist = 0; });

  wrap.addEventListener('wheel', function (e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    ED.zoom = Math.max(0.6, Math.min(6, (ED.zoom || 1) - e.deltaY / 300));
    edRender();
  }, { passive: false });
}

bindPinchZoom();

try {
  if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
  }
} catch (e) { }

/* ---------- ورود تصویر / PDF به عنوان صفحه ---------- */
function edImportFile(file) {
  if (!file || !ED.note) return;

  var isPdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name);

  if (isPdf) {
    edPdfToPage(file).then(function (ok) {
      if (!ok) toast('برای PDF به نسخهٔ بعدی نیاز است');
    });
    return;
  }

  var reader = new FileReader();

  reader.onload = function () {
    ED.note.pages.push({ strokes: [], bg: reader.result });
    ED.pageIdx = ED.note.pages.length - 1;
    updatePageLbl();
    edRender();
    save();
    toast('تصویر به عنوان صفحه اضافه شد');
  };

  reader.readAsDataURL(file);
}


function edPdfToPage(file) {
  return new Promise(function (finish) {
    var done = false;

    function doneOnce(v) {
      if (done) return;
      done = true;
      finish(v);
    }

    setTimeout(function () { doneOnce(false); }, 9000);

    try {
      if (!window.pdfjsLib) { doneOnce(false); return; }

      var fr = new FileReader();

      fr.onload = function () {
        pdfjsLib.getDocument({ data: new Uint8Array(fr.result) }).promise.then(function (pdf) {
          return pdf.getPage(1).then(function (pg) {
            var vp = pg.getViewport({ scale: 2 });
            var c = document.createElement('canvas');
            c.width = vp.width;
            c.height = vp.height;

            var g = c.getContext('2d');
            g.fillStyle = '#fff';
            g.fillRect(0, 0, c.width, c.height);

            return pg.render({ canvasContext: g, viewport: vp }).promise.then(function () {
              ED.note.page = { w: c.width, h: c.height };
              ED.note.pages.push({ strokes: [], bg: c.toDataURL('image/jpeg', 0.85) });
              ED.pageIdx = ED.note.pages.length - 1;
              updatePageLbl();
              edRender();
              save();
              toast('صفحه‌ٔ PDF اضافه شد');
              doneOnce(true);
            });
          });
        }).catch(function () { doneOnce(false); });
      };

      fr.readAsArrayBuffer(file);
    } catch (e) { doneOnce(false); }
  });
}
/* ---------- رندر یک صفحه روی کانواس ---------- */
function edPageCanvas(idx) {
  return new Promise(function (res) {
    var page = ED.note.page;
    var pg = ED.note.pages[idx] || { strokes: [] };

    var c = document.createElement('canvas');
    c.width = Math.round(page.w * 2);
    c.height = Math.round(page.h * 2);

    var g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);

    function strokes() {
      var k = c.width / page.w;
      (pg.strokes || []).forEach(function (st) { drawItem(g, st, k); });
      res(c);
    }

    if (pg.bg) {
      var im = new Image();
      im.onload = function () { g.drawImage(im, 0, 0, c.width, c.height); strokes(); };
      im.onerror = strokes;
      im.src = pg.bg;
    } else strokes();
  });
}

/* ---------- خروجی: تصاویر + PDF (در پنل صادر کردن یادداشت) ---------- */
function edDownload(url, name) {
  var a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function edDownloadBlob(blob, name) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function blobToBase64(blob) {
  return new Promise(function (res) {
    var fr = new FileReader();
    fr.onload = function () { res(String(fr.result).split(',')[1] || ''); };
    fr.readAsDataURL(blob);
  });
}

/* ساخت PDF از تصاویر JPEG */
function edBuildPdf(canvases) {
  var enc = new TextEncoder();
  var chunks = [];
  var len = 0;

  function pushStr(str) {
    var b = enc.encode(str);
    chunks.push(b);
    len += b.length;
    return b.length;
  }

  function pushBin(arr) {
    chunks.push(arr);
    len += arr.length;
  }

  var pageW = canvases[0].width;
  var pageH = canvases[0].height;

  var jpegs = canvases.map(function (c) {
    var b64 = c.toDataURL('image/jpeg', 0.85).split(',')[1];
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  });

  var n = canvases.length;
  var pagesId = 2;
  var firstPageId = 3;
  var pageIds = [];
  for (var i = 0; i < n; i++) pageIds.push(firstPageId + i * 3);

  var imgIds = pageIds.map(function (id) { return id + 1; });
  var contIds = pageIds.map(function (id) { return id + 2; });

  var total = firstPageId + n * 3 - 1;

  pushStr('%PDF-1.4\n');

  var offsets = {};
  var pos = len;

  function obj(id, body) {
    offsets[id] = pos;
    pos += pushStr(id + ' 0 obj\n' + body + '\nendobj\n');
    return len;
  }

  function rawObj(id, head, bytes) {
    offsets[id] = pos;
    pos += pushStr(id + ' 0 obj\n' + head + 'stream\n');
    pushBin(bytes);
    pos += bytes.length;
    pos += pushStr('\nendstream\nendobj\n');
  }

  obj(1, '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
  obj(pagesId, '<< /Type /Pages /Count ' + n + ' /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] >>');

  for (var i = 0; i < n; i++) {
    obj(pageIds[i], '<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH + '] ' +
      '/Resources << /XObject << /Im' + (i + 1) + ' ' + imgIds[i] + ' 0 R >> >> /Contents ' + contIds[i] + ' 0 R >>');

    var content = 'q ' + pageW + ' 0 0 ' + pageH + ' 0 0 cm /Im' + (i + 1) + ' Do Q';
    obj(contIds[i], '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
  }

  for (var j = 0; j < n; j++) {
    rawObj(imgIds[j],
      '<< /Type /XObject /Subtype /Image /Width ' + canvases[j].width + ' /Height ' + canvases[j].height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpegs[j].length + ' >>\n',
      jpegs[j]);
  }

  var xrefPos = pos;
  var xref = 'xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n';

  for (var k = 1; k <= total; k++) {
    xref += String(offsets[k] || 0).padStart(10, '0') + ' 00000 n \n';
  }

  pushStr(xref);
  pushStr('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF');

  var out = new Uint8Array(len);
  var p2 = 0;
  chunks.forEach(function (c) { out.set(c, p2); p2 += c.length; });

  return new Blob([out], { type: 'application/pdf' });
}


/* ================= طالع بینی ================= */
function zodiacOf(gm, gd) {
  var list = (window.MYC_ASTRO && MYC_ASTRO.signs) || [];
  if (!list.length) return null;

  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    var from = s.from, to = s.to;

    if (from[0] === to[0]) {
      if (gm === from[0] && gd >= from[1] && gd <= to[1]) return s;
      continue;
    }

    if (gm === from[0] && gd >= from[1]) return s;
    if (gm === to[0] && gd <= to[1]) return s;
  }

  return list[0];
}

function abjadValue(str) {
  var map = (window.MYC_ASTRO && MYC_ASTRO.abjad) || {};
  var sum = 0;

  String(str || '').split('').forEach(function (ch) {
    if (map[ch]) sum += map[ch];
  });

  return sum;
}

function astroBlock(jdn) {
  var g = d2g(jdn);
  var sign = zodiacOf(g.gm, g.gd);
  if (!sign) return null;

  var box = el('div', 'astro-card');

  var head = el('div', 'astro-head');
  head.appendChild(el('div', 'astro-icon', '✦'));
  var ht = el('div', 'astro-head-t');
  ht.appendChild(el('div', 'astro-name', sign.name));
  ht.appendChild(el('div', 'astro-sub', 'عنصر ' + sign.element + ' · سیارهٔ ' + sign.planet));
  head.appendChild(ht);
  box.appendChild(head);

  box.appendChild(el('p', 'astro-p', sign.p1));
  box.appendChild(el('p', 'astro-p', sign.p2));

  var facts = el('div', 'astro-facts');
  facts.appendChild(el('span', null, 'سنگ خوش‌یمن: ' + sign.stone));
  facts.appendChild(el('span', null, 'رنگ خوش‌یمن: ' + sign.color));
  facts.appendChild(el('span', null, 'اعداد خوش‌یمن: ' + fa(sign.lucky.join(' · '))));
  box.appendChild(facts);

  var comp = el('div', 'astro-comp');
  comp.appendChild(el('div', null, 'سازگارتر: ' + sign.good));
  comp.appendChild(el('div', null, 'کم‌سازگار: ' + sign.bad));
  box.appendChild(comp);

  return box;
}

function astroByName(name, mother) {
  if (!name || !mother) return null;

  var total = abjadValue(name) + abjadValue(mother);
  var idx = total % 12;
  var list = (window.MYC_ASTRO && MYC_ASTRO.signs) || [];

  if (!list.length) return null;

  return { sign: list[idx], total: total };
}

/* ================= منوی رویدادهای پیش رو ================= */
/* EV در بالای فایل تعریف شده است */

function evLimits() {
  const t = todayJalali();
  const monthEnd = j2d(t.jy, t.jm, monthLen(t.jy, t.jm));
  const nm = addMonths(t.jy, t.jm, 1, 1);
  const nextEnd = j2d(nm.jy, nm.jm, monthLen(nm.jy, nm.jm));

  if (EV.range === 'next') return { from: todayJdn(), to: nextEnd };
  if (EV.range === 'custom') return { from: todayJdn(), to: EV.date || monthEnd };
  if (EV.range === 'day') { const d = EV.date || todayJdn(); return { from: d, to: d }; }

  return { from: todayJdn(), to: monthEnd };
}

function evCollect() {
  const lim = evLimits();
  const out = [];

  for (const r of (S.d.reminders || [])) {
    out.push({
      kind: 'rem', id: r.id, title: r.title || 'یادآوری',
      j: jdnOf(r), ref: r, amount: null,
      sub: r.note || '', tag: 'یادآوری'
    });
  }

  for (const x of dueItems()) {
    if (x.kind === 'cheque') {
      out.push({
        kind: 'cheque', id: x.cheque.id, title: (x.cheque.party || 'چک'),
        j: x.j, ref: x.cheque, amount: x.amount,
        sub: (x.cheque.bank || '') + (x.cheque.no ? (' — ' + x.cheque.no) : ''),
        tag: x.cheque.kind === 'in' ? 'چک دریافتی' : 'چک صادره'
      });
    } else if (x.kind === 'loan') {
      const idx = (x.loan.installments || []).indexOf(x.inst) + 1;
      out.push({
        kind: 'loan', id: x.inst.id, title: x.loan.title || 'قسط',
        j: x.j, ref: { loan: x.loan, inst: x.inst }, amount: x.amount,
        sub: 'قسط ' + fa(idx) + ' از ' + fa((x.loan.installments || []).length) +
          (x.loan.bank ? (' — ' + x.loan.bank) : ''),
        tag: 'قسط'
      });
    } else if (x.kind === 'account') {
      out.push({
        kind: 'account', id: x.account.id,
        title: x.account.name || (x.account.kind === 'receivable' ? 'طلب' : 'بدهی'),
        j: x.j, ref: x.account, amount: x.amount,
        sub: x.account.note || '',
        tag: x.account.kind === 'receivable' ? 'طلب' : 'بدهی'
      });
    }
  }

  return out
    .filter(e => e.j >= lim.from && e.j <= lim.to && (EV.cat === 'all' || e.kind === EV.cat))
    .sort((p, q) => p.j - q.j);
}

function evDateOf(e) {
  if (e.kind === 'account') return e.ref.due || e.ref;
  if (e.kind === 'loan') return e.ref.inst;
  return e.ref;
}

function evRow(e) {
  const t = todayJdn();
  const diff = e.j - t;

  const row = el('div', 'ev-row');

  const ico = el('div', 'ev-ico',
    e.kind === 'rem' ? '⏰' : e.kind === 'cheque' ? '🧾' : e.kind === 'loan' ? '📆' : e.kind === 'tx' ? '💸' : '🤝');

  const main = el('div', 'ev-main');
  main.appendChild(el('div', 'ev-name', e.title));

  const meta = el('div', 'ev-meta');
  meta.appendChild(el('span', null, dateLabel(evDateOf(e))));
  if (e.sub) meta.appendChild(el('span', null, e.sub));
  main.appendChild(meta);

  const side = el('div', 'ev-side');
  if (e.amount) side.appendChild(el('div', 'ev-amt', money(e.amount)));

  const badge = diff === 0 ? 'امروز' : diff > 0 ? (fa(diff) + ' روز') : (fa(-diff) + ' روز گذشته');
  side.appendChild(el('span', 'pill ' + (diff < 0 ? 'late' : diff === 0 ? 'info' : 'ok'), badge));

  row.append(ico, main, side);

  row.addEventListener('click', function () {
    try {
      if (e.kind === 'rem') openRem(e.ref);
      else if (e.kind === 'cheque') openCheque(e.ref);
      else if (e.kind === 'loan') openInst(e.ref.loan, e.ref.inst);
      else if (e.kind === 'account') openAccount(e.ref);
    } catch (err) { }
  });

  return row;
}

function evRender() {
  const list = $('evList');
  if (!list) return;

  list.textContent = '';

  const items = evCollect();

  const sum = $('evSum');
  if (sum) {
    const total = items.reduce(function (acc, x) { return acc + (x.amount || 0); }, 0);
    sum.textContent = items.length
      ? (fa(items.length) + ' رویداد' + (total ? ' — جمع ' + money(total) : ''))
      : 'رویدادی در این بازه نیست';
  }

  if (!items.length) {
    const e = el('div', 'ev-empty');
    e.innerHTML = '<b>خالی است</b>برای این دسته و بازه، رویدادی پیدا نشد.';
    list.appendChild(e);
    return;
  }

  items.forEach(function (it) { list.appendChild(evRow(it)); });
}

function buildEventsMenu() {
  const items = evCollect();

  const box = el('section', 'ev-menu');
  box.id = 'evMenu';

  const head = el('div', 'ev-menu-head');
  head.appendChild(el('div', 'ev-menu-ico', '✦'));

  const txt = el('div', 'ev-menu-txt');
  txt.appendChild(el('div', 'ev-menu-title', 'رویدادهای پیش رو'));

  const counts = {};
  items.forEach(function (i) { counts[i.kind] = (counts[i.kind] || 0) + 1; });

  const parts = [];
  if (counts.rem) parts.push(fa(counts.rem) + ' یادآوری');
  if (counts.cheque) parts.push(fa(counts.cheque) + ' چک');
  if (counts.loan) parts.push(fa(counts.loan) + ' قسط');
  if (counts.account) parts.push(fa(counts.account) + ' طلب/بدهی');
  if (counts.tx) parts.push(fa(counts.tx) + ' تراکنش');

  txt.appendChild(el('div', 'ev-menu-sub', parts.length ? parts.join(' · ') : 'رویدادی تا آخر ماه نیست'));

  head.append(txt);
  head.appendChild(el('div', 'ev-menu-arrow', '‹'));

  box.appendChild(head);

  box.addEventListener('click', function () {
    EV.cat = 'all';
    EV.range = 'month';
    EV.date = null;
    evOpen();
  });

  return box;
}

function evOpen() {
  const dlg = $('evDlg');
  if (!dlg) return;

  try {
    mountDP($('dpEvDate'));
    setDP($('dpEvDate'), d2j(EV.date || todayJdn()));
  } catch (e) { }

  document.querySelectorAll('#evCats button').forEach(function (b) {
    b.classList.toggle('on', b.dataset.cat === EV.cat);
  });

  document.querySelectorAll('#evRange button').forEach(function (b) {
    b.classList.toggle('on', b.dataset.range === EV.range);
  });

  $('evDateWrap').style.display = (EV.range === 'custom' || EV.range === 'day') ? '' : 'none';

  evRender();
  dlg.showModal();
}

/* ---------- رویدادها ---------- */
try {
  document.addEventListener('click', function (ev) {
    const t = ev.target;

    if (t.closest && t.closest('#evCats button')) {
      const b = t.closest('button');
      EV.cat = b.dataset.cat;
      document.querySelectorAll('#evCats button').forEach(function (x) { x.classList.toggle('on', x === b); });
      evRender();
      return;
    }

    if (t.closest && t.closest('#evRange button')) {
      const b = t.closest('button');
      EV.range = b.dataset.range;
      document.querySelectorAll('#evRange button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('evDateWrap').style.display = (EV.range === 'custom' || EV.range === 'day') ? '' : 'none';

      if (EV.range === 'custom' || EV.range === 'day') {
        EV.date = jdnOf(getDP($('dpEvDate')));
      }

      evRender();
      return;
    }

    if (t.id === 'evClose') { try { $('evDlg').close(); } catch (e) { } }
  });

  document.addEventListener('click', function (ev) {
    if (!ev.target.closest || !ev.target.closest('#dpEvDate')) return;

    setTimeout(function () {
      try {
        EV.date = jdnOf(getDP($('dpEvDate')));
        if (EV.range === 'custom' || EV.range === 'day') evRender();
      } catch (e) { }
    }, 80);
  });

  ['remDlg', 'chqDlg', 'loanDlg', 'instDlg', 'accDlg'].forEach(function (id) {
    const d = document.getElementById(id);
    if (d) d.addEventListener('close', function () {
      try { evRender(); } catch (e) { }
    });
  });
} catch (e) { }


/* ================= مناسبت‌های تکمیلی (ملی، مذهبی، جهانی) ================= */
function worldOcc(jdn) {
  if (!window.MYC_WORLD) return [];
  var g = d2g(jdn);
  var key = g.gm + '-' + g.gd;
  return (window.MYC_WORLD[key] || []).map(function (o) {
    return { t: o.t, d: o.d, w: true };
  });
}

(function mergeOcc() {
  function mergeInto(target, map) {
    if (!map) return;

    Object.keys(map).forEach(function (k) {
      var list = target[k] || (target[k] = []);

      (map[k] || []).forEach(function (item) {
        if (!item || !item.t) return;

        var dupIdx = -1;

        var normOcc = function (t) {
          try {
            var x = String(t || '');
            x = x.replace(/[«»"']/g, ' ');
            x = x.replace(/\([^)]*\)/g, ' ');
            x = x.replace(/حضرت|امام|علیه‌السلام|\(ع\)|\(س\)|\(ص\)/g, ' ');
            x = x.replace(/ه‍?\.?ق\.?/g, ' ');
            x = x.replace(/\s+/g, ' ').trim();
            return x;
          } catch (e) { return String(t || ''); }
        };

        var ni = normOcc(item.t);

        for (var i = 0; i < list.length; i++) {
          if (!list[i] || !list[i].t) continue;

          if (list[i].t.trim() === item.t.trim()) { dupIdx = i; break; }

          /* تکراری با عنوان متفاوت ولی همان شخص و همان رخداد */
          var nl = normOcc(list[i].t);
          if (nl && ni && (nl === ni || ni.indexOf(nl) === 0 || nl.indexOf(ni) === 0)) { dupIdx = i; break; }
        }

        if (dupIdx < 0) list.push(item);
        else if (item.h) list[dupIdx].h = true;
      });
    });
  }

  if (window.MYC_OCC) {
    mergeInto(OCCASIONS, MYC_OCC.national);
    mergeInto(HIJRI_OCCASIONS, MYC_OCC.hijri);
    window.MYC_WORLD = MYC_OCC.world;
  }

  if (window.MYC_OCC_IRAN) {
    mergeInto(OCCASIONS, MYC_OCC_IRAN.national);
    mergeInto(HIJRI_OCCASIONS, MYC_OCC_IRAN.hijri);
  }
})();

/* ================= اجازهٔ اعلان + آلارم (با تعویق ۳ روزه) ================= */
const NOTIF_ASK_GAP = 3 * 86400000;

function notifGranted() {
  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.hasNotifPermission === 'function') {
      return AndroidAqsat.hasNotifPermission() === true;
    }
  } catch (e) { }
  return true; /* در مرورگر فرض می‌کنیم دارد */
}

function exactAlarmOk() {
  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.hasExactAlarm === 'function') {
      return AndroidAqsat.hasExactAlarm() === true;
    }
  } catch (e) { }
  return true;
}

/* نزدیک‌ترین رویداد آینده (یادآوری/چک/قسط/طلب) */
function nearestEventAt() {
  var best = 0;

  (S.d.reminders || []).forEach(function (r) {
    var j = jdnOf(r);
    if (j >= todayJdn() && (!best || j < best)) best = j;
  });

  dueItems().forEach(function (x) {
    if (x.j >= todayJdn() && (!best || x.j < best)) best = x.j;
  });

  return best;
}

function notifAskDialog() {
  var needNotif = !notifGranted();
  var needExact = !exactAlarmOk();

  var title = needNotif ? 'یادآوری‌ها به تو نیاز دارند' : 'یک اجازهٔ کوچک برای اعلان به‌موقع';

  var body = needNotif
    ? '<p>برای اینکه چک‌ها، اقساط و یادآوری‌ها <b>سر وقت</b> به تو اطلاع داده شوند، اجازهٔ اعلان این نرم‌افزار را فعال کن.</p>' +
      '<p class="lic-hint">بدون این اجازه هیچ اعلانی نمایش داده نمی‌شود.</p>'
    : '<p>اعلان فعال است، اما برای اجرای <b>دقیق</b> آلارم‌ها اجازهٔ «آلارم دقیق» را هم بده.</p>' +
      '<p class="lic-hint">بدون آن ممکن است اعلان چند دقیقه دیرتر بیاید.</p>';

  var dlg = licDialog(
    title,
    body,
    [
      {
        t: needNotif ? 'فعال کردن اعلان' : 'فعال کردن آلارم دقیق',
        primary: true,
        fn: function () {
          S.d.settings.notifAskAt = Date.now();
          save();

          try {
            if (needNotif && window.AndroidAqsat && AndroidAqsat.requestNotifPermission) {
              AndroidAqsat.requestNotifPermission();
            } else if (!needNotif && window.AndroidAqsat && AndroidAqsat.openExactAlarmSettings) {
              AndroidAqsat.openExactAlarmSettings();
            }
          } catch (e) { }
        }
      },
      {
        t: 'فعلاً نه',
        fn: function () {
          S.d.settings.notifAskAt = Date.now();
          save();
          toast('تا ۳ روز دیگر دوباره یادآوری می‌کنم');
        }
      }
    ]
  );

  if (dlg) {
    dlg.addEventListener('close', function () {
      try {
        if (!S.d.settings.notifAskAt) { S.d.settings.notifAskAt = Date.now(); save(); }
      } catch (e) { }
    });
  }
}

/* بررسی: فقط وقتی آلارمی نزدیک است و ۳ روز از درخواست قبلی گذشته */
function checkNotifPermission() {
  try {
    if (!S.d || !S.d.settings) return;
    if (notifGranted() && exactAlarmOk()) return;

    var last = S.d.settings.notifAskAt || 0;
    if (Date.now() - last < NOTIF_ASK_GAP) return;

    var near = nearestEventAt();
    if (!near) return;

    var days = near - todayJdn();
    if (days > 3) return;   /* فقط وقتی آلارم نزدیک است */

    notifAskDialog();
  } catch (e) { }
}

/* نتیجهٔ اجازه از سمت اندروید */
window.onNotifPermission = function (granted) {
  try {
    if (granted) {
      toast('اعلان فعال شد ✅');
      scheduleNotifications();

      if (!exactAlarmOk()) {
        setTimeout(function () {
          licDialog(
            'یک قدم دیگر',
            '<p>برای اینکه آلارم دقیقاً سر ساعت اجرا شود، اجازهٔ <b>آلارم دقیق</b> را هم فعال کن.</p>',
            [
              { t: 'باز کردن تنظیمات', primary: true, fn: function () { try { AndroidAqsat.openExactAlarmSettings(); } catch (e) { } } },
              { t: 'بعداً' }
            ]
          );
        }, 600);
      }
    } else {
      S.d.settings.notifAskAt = Date.now();
      save();
      toast('اجازه داده نشد؛ ۳ روز دیگر دوباره می‌پرسم');
    }
  } catch (e) { }
};

/* اجرای بررسی هنگام ورود و هر ساعت */
try {

  setInterval(checkNotifPermission, 60 * 60 * 1000);
} catch (e) { }

/* ================= دایره‌ها + منوی رویدادها (نسخهٔ جدید) ================= */

function ringEvents() {
  var out = [];
  var t = todayJdn();

  (S.d.reminders || []).forEach(function (r) {
    out.push({
      kind: 'rem', title: r.title || 'یادآوری', j: remNextJdn(r, t), ref: r,
      amount: null, sub: r.note || ''
    });
  });

  dueItems().forEach(function (x) {
    if (x.kind === 'cheque') {
      out.push({
        kind: 'cheque', title: (x.cheque.party || 'چک'), j: x.j, ref: x.cheque,
        amount: x.amount, sub: (x.cheque.bank || '')
      });
    } else if (x.kind === 'loan') {
      out.push({
        kind: 'loan', title: (x.loan.title || 'قسط'), j: x.j,
        ref: { loan: x.loan, inst: x.inst }, amount: x.amount,
        sub: 'قسط'
      });
    } else if (x.kind === 'account') {
      out.push({
        kind: 'account', title: (x.account.name || 'حساب'), j: x.j, ref: x.account,
        amount: x.amount, sub: (x.account.kind === 'receivable' ? 'طلب' : 'بدهی')
      });
    }
  });

  out.forEach(function (e) { e.days = e.j - t; });

  return out.sort(function (a, b) { return a.j - b.j; });
}

function ringBucketOf(days) {
  /* کارهای گذشته در دایره‌ها نمی‌آیند (فقط در فهرست «گذشته») */
  if (days < 0) return null;
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days <= 3) return 'd23';
  if (days <= 5) return 'd45';
  return null;
}

/* تنها منبع شمارش چهار دایره؛ در ساخت و به‌روزرسانی در جا استفاده می‌شود */
function ringCounts() {
  var counts = { today: 0, tomorrow: 0, d23: 0, d45: 0 };
  ringEvents().forEach(function (x) {
    var b = ringBucketOf(x.days);
    if (b) counts[b] += 1;
  });
  return counts;
}

function ringOpenItem(e) {
  try {
    if (e.kind === 'rem') openRem(e.ref);
    else if (e.kind === 'cheque') openCheque(e.ref);
    else if (e.kind === 'loan') openInst(e.ref.loan, e.ref.inst);
    else if (e.kind === 'account') openAccount(e.ref);
  } catch (err) { }
}

function ringEventRow(e, dlg) {
  var row = el('div', 'ev-row');

  var ico = el('div', 'ev-ico',
    e.kind === 'rem' ? '⏰' : e.kind === 'cheque' ? '🧾' : e.kind === 'loan' ? '📆' : '🤝');

  var main = el('div', 'ev-main');
  main.appendChild(el('div', 'ev-name', e.title));

  var meta = el('div', 'ev-meta');
  meta.appendChild(el('span', null, dateLabel(d2j(e.j))));

  if (e.sub) meta.appendChild(el('span', null, e.sub));
  main.appendChild(meta);

  var side = el('div', 'ev-side');
  if (e.amount) side.appendChild(el('div', 'ev-amt', money(e.amount)));
  side.appendChild(el('span', 'pill ' + (e.days < 0 ? 'late' : e.days === 0 ? 'info' : 'ok'),
    e.days < 0 ? (fa(-e.days) + ' روز گذشته') : e.days === 0 ? 'امروز' : (fa(e.days) + ' روز')));

  row.append(ico, main, side);

  row.style.cursor = 'pointer';
  row.setAttribute('role', 'button');

  row.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();

    try { if (dlg && dlg.open) dlg.close(); } catch (err) { }

    setTimeout(function () {
      try { ringOpenItem(e); }
      catch (err) { toast('باز کردن ممکن نشد: ' + err.message); }
    }, 120);
  });

  return row;
}

function buildRings() {
  var box = el('section', 'rings');
  box.id = 'rings';

  var counts = ringCounts();

  var row = el('div', 'rings-row');
  row.setAttribute('dir', 'rtl');

  var defs = [
    ['today', 'امروز'],
    ['tomorrow', 'فردا'],
    ['d23', '۲ تا ۳ روز'],
    ['d45', '۴ تا ۵ روز']
  ];

  defs.forEach(function (d) {
    var bucket = d[0];
    var r = ringRow(d[1], bucket, counts[bucket] || 0);

    if (!counts[bucket]) r.wrap.classList.add('is-empty');

    r.wrap.addEventListener('click', function () { openRing(bucket); });

    row.appendChild(r.wrap);
  });

  box.appendChild(row);

  return box;
}

function openRing(bucket) {
  var all = ringEvents();

  var list, title, sub;

  if (bucket === 'past') {
    list = all.filter(function (x) { return x.days < 0; });
    title = 'رویدادهای گذشته';
    sub = fa(list.length) + ' مورد';
  } else {
    list = all.filter(function (x) { return ringBucketOf(x.days) === bucket; });
    title = bucket === 'today' ? 'رویدادهای امروز'
      : bucket === 'tomorrow' ? 'رویدادهای فردا'
      : bucket === 'd23' ? '۲ تا ۳ روز آینده'
      : '۴ تا ۵ روز آینده';
    sub = fa(list.length) + ' رویداد';
  }

  if (!list.length) { toast('در این گروه موردی نیست'); return; }

  var dlg = document.getElementById('ringEventsDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'ringEventsDlg';
    dlg.className = 'ring-ev-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="re-head"><div class="re-title" id="reTitle"></div><div class="re-sub" id="reSub"></div></div>' +
      '<div class="ev-chips" id="reChips">' +
      '  <button type="button" data-b="today" class="on">امروز</button>' +
      '  <button type="button" data-b="tomorrow">فردا</button>' +
      '  <button type="button" data-b="d23">۲ تا ۳ روز</button>' +
      '  <button type="button" data-b="d45">۴ تا ۵ روز</button>' +
      '  <button type="button" data-b="past">گذشته</button>' +
      '</div>' +
      '<div class="ev-list" id="reList"></div>' +
      '<div class="dact"><button type="button" class="primary" id="reClose">بستن</button></div>' +
      '</form>';

    document.body.appendChild(dlg);

    dlg.querySelector('#reClose').addEventListener('click', function () { dlg.close(); });

    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('#reChips button');
      if (!b) return;

      dlg.close();
      openRing(b.dataset.b);
    });
  }

  dlg.querySelector('#reTitle').textContent = title;
  dlg.querySelector('#reSub').textContent = sub;

  dlg.querySelectorAll('#reChips button').forEach(function (b) {
    b.classList.toggle('on', b.dataset.b === bucket);
  });

  var box = dlg.querySelector('#reList');
  box.textContent = '';

  list.forEach(function (e) { box.appendChild(ringEventRow(e, dlg)); });

  dlg.showModal();
}

/* ================= وصلهٔ نهایی رابط کاربری ================= */
(function () {
  'use strict';

  /* ۱) دکمه‌های منوی یادآوری تقویم */
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    if (t && t.id === 'crmAll') { REM_ALL.mode = 'day'; remAllOpen(); return; }
    if (t && t.id === 'crmPast') { REM_ALL.mode = 'past'; remAllOpen(); return; }
  });

  /* ۲) حالت گذشتهٔ یادآوری‌ها */
  try {
    var _remItems = remAllItems;

    remAllItems = function () {
      if (REM_ALL.mode !== 'past') return _remItems();

      var today = todayJdn();
      return (S.d.reminders || []).filter(function (r) { return jdnOf(r) < today; })
        .sort(function (a, b) { return jdnOf(a) - jdnOf(b); });
    };
  } catch (e) { }

  /* ۳) حالت گذشتهٔ رویدادها */
  try {
    var _evCollect = evCollect;

    evCollect = function () {
      if (EV.cat !== 'past') return _evCollect();

      var today = todayJdn();

      return ringEvents()
        .filter(function (e) { return e.j < today; })
        .map(function (e) {
          return {
            kind: e.kind, title: e.title, j: e.j, ref: e.ref,
            amount: e.amount, sub: e.sub, tag: ''
          };
        })
        .sort(function (a, b) { return b.j - a.j; });
    };
  } catch (e) { }

  /* ۴) پنهان کردن دکمهٔ + در صفحهٔ اصلی */
  var _render = render;

  render = function () {
    _render();

    try {
      var fab = document.getElementById('fab');
      if (fab) {
        /* دکمهٔ + در همهٔ صفحه‌ها (به‌جز گزارش) دیده می‌شود */
        fab.style.display = (S.tab === 'report') ? 'none' : '';
        fab.setAttribute('aria-label', S.tab === 'home' ? 'یادآور جدید' : 'افزودن');
        fab.title = S.tab === 'home' ? 'یادآور جدید' : 'افزودن';
      }
    } catch (e) { }
  };

  /* اجرای اولیه */
  try { render(); } catch (e) { }
})();


/* ================= دادهٔ نمونه و آموزش ================= */

function hasDemoData() {
  try {
    if (!S.d || !S.d.settings) return false;
    if (S.d.settings.demoRemoved) return false;
    return S.d.settings.demo === true;
  } catch (e) {
    return false;
  }
}

function refreshDemoTools() {
  const box = document.getElementById('demoTools');
  const btn = document.getElementById('demoClearBtn');

  if (!box) return;

  box.style.display = hasDemoData() ? '' : 'none';
  if (btn) btn.style.display = hasDemoData() ? '' : 'none';
}

function clearDemoData() {
  licDialog(
    'حذف داده‌های آمادهٔ تست',
    '<p>همهٔ داده‌های نمونه (چک، قسط، تراکنش، یادداشت و یادآوری) پاک می‌شوند.</p>' +
    '<p class="lic-hint">تنظیمات، رمز و نام تو حفظ می‌شود. این کار قابل بازگشت نیست.</p>',
    [
      {
        t: 'پاک کن و شروع کن',
        primary: true,
        fn: function () {
          S.d.loans = [];
          S.d.cheques = [];
          S.d.accounts = [];
          S.d.tx = [];
          S.d.notes = [];
          S.d.reminders = [];
          S.d.settings.demo = false;
          S.d.settings.demoRemoved = true;
          save();
          render();
          refreshDemoTools();
          toast('داده‌های آماده پاک شد — از همین حالا شروع کن');
        }
      },
      { t: 'انصراف' }
    ]
  );
}

function openOnboardingReplay() {
  try { showOnboarding(true); } catch (e) { }
}

try {
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.id) return;

    if (t.id === 'demoClearBtn') { clearDemoData(); }
    if (t.id === 'onbReplayBtn') { openOnboardingReplay(); }
  });
} catch (e) { }

/* ================= پیام‌های تمدید و راهنما ================= */
(function () {
  'use strict';

  var trialShown = false;

  /* متن مشترک حمایت */
  function supportText() {
    return '<p>این نرم‌افزار پس از <b>ماه‌ها تلاش</b> تیم توسعهٔ کرانه ساخته شده است.</p>' +
      '<p>تمدید شما «هزینه» نیست؛ <b>حمایت از ساختن نرم‌افزارهای بهتر</b> برای شماست.</p>' +
      '<p class="lic-hint">با سپاس — گروه فناوری و امنیت کرانه</p>';
  }

  /* پیام دورهٔ رایگان هنگام ورود به تنظیمات */
  function showTrialNotice() {
    if (trialShown) return;

    try {
      var inf = licInfo();
      if (inf.expired || inf.tamper) return;
      if (inf.licensed) return;

      trialShown = true;

      licDialog(
        (userName() ? userName() + ' جان، ' : '') + 'دورهٔ رایگان شما',
        '<p>نرم‌افزار تا تاریخ <b>' + licEndLabel(inf.end) + '</b> به‌صورت <b>رایگان</b> قابل استفاده است.</p>' +
        '<p>پس از این تاریخ، برای ادامهٔ استفاده کد تمدید لازم است.</p>' +
        '<p class="lic-hint">تمدید از همین بخش: «تمدید نرم‌افزار»</p>',
        [
          { t: 'مشاهدهٔ بخش تمدید', primary: true, fn: function () { try { openRenewal(); } catch (e) { } } },
          { t: 'بستن' }
        ]
      );
    } catch (e) { }
  }

  /* پیام پایان دوره و درخواست حمایت */
  function showExpiredThanks() {
    try {
      var inf = licInfo();
      if (!inf.expired && !inf.tamper) return;

      var nm = userName();

      licDialog(
        (nm ? nm + ' جان، ' : '') + 'مهلت استفاده از نرم‌افزار به پایان رسید',
        '<p>مهلت استفادهٔ شما از <b>MyC</b> به پایان رسیده است. از اینکه در این مدت همراه ما بودید سپاسگزاریم.</p>' +
        '<p>برای ادامهٔ همراهی، کافی است نرم‌افزار را تمدید کنید:</p>' +
        '<div class="lic-steps">' +
        '  <div class="lic-step"><span>۱</span> از منوی «<b>راهنمای تمدید</b>» را انتخاب کنید</div>' +
        '  <div class="lic-step"><span>۲</span> سپس گزینهٔ «<b>تمدید نرم‌افزار</b>» را بزنید</div>' +
        '  <div class="lic-step"><span>۳</span> فایل تمدید را بسازید و برای پشتیبانی بفرستید</div>' +
        '</div>' +
        '<div class="lic-mailbox"><div class="lic-mailbox-t">ایمیل تیم پشتیبانی</div>' +
        '<a class="lic-mail" dir="ltr" href="' + licMailto(inf.deviceCode) + '">' + LIC.EMAIL + '</a>' +
        '<div class="lic-org">' + LIC.ORG + '</div></div>',
        [
          { t: 'تمدید نرم‌افزار', primary: true, fn: function () { try { openRenewal(); } catch (e) { } } },
          { t: 'راهنمای تمدید', fn: function () { renewalGuide(); } },
        ]
      );
    } catch (e) { }
  }

  /* راهنمای گام‌به‌گام تمدید */
  function renewalGuide() {
    licDialog(
      'راهنمای تمدید نرم‌افزار',
      '<div class="guide-step"><b>۱.</b> از منوی «<b>تمدید نرم‌افزار</b>» گزینهٔ «ساخت فایل تمدید نرم‌افزار (MyCRenew)» را بزنید.</div>' +
      '<div class="guide-step"><b>۲.</b> فایل <b>MyCRenew.zip</b> ساخته می‌شود؛ بدون هیچ تغییری آن را برای تیم پشتیبانی به ایمیل <span dir="ltr">' + LIC.EMAIL + '</span> بفرستید.</div>' +
      '<div class="guide-step"><b>۳.</b> پس از بررسی، کد تمدید برای شما ارسال می‌شود.</div>' +
      '<div class="guide-step"><b>۴.</b> کد تمدید را در کادر «کد دریافتی از پشتیبانی» وارد و «اعمال کد» را بزنید.</div>' +
      '<div class="guide-step"><b>۵.</b> پیام موفقیت با تاریخ اعتبار جدید نمایش داده می‌شود.</div>' +
      '<p class="lic-hint">تمدید جمع می‌شود؛ اگر هنوز اعتبار دارید، به آن اضافه می‌شود.</p>',
      [
        { t: 'رفتن به بخش تمدید', primary: true, fn: function () { try { openRenewal(); } catch (e) { } } },
        { t: 'بستن' }
      ]
    );
  }

  /* دکمهٔ راهنما در صفحهٔ تمدید */
  var dlg = document.getElementById('renewDlg');
  if (dlg && !document.getElementById('rnGuide')) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'rnGuide';
    btn.className = 'btn block';
    btn.textContent = 'راهنمای تمدید';
    btn.style.marginTop = '8px';

    var closeBtn = document.getElementById('rnClose');
    if (closeBtn && closeBtn.parentNode) closeBtn.parentNode.insertBefore(btn, closeBtn);
    else dlg.querySelector('form').appendChild(btn);

    btn.addEventListener('click', function (e) { e.preventDefault(); renewalGuide(); });
  }

  /* پیام پایان دوره هنگام باز شدن برنامه */
  setTimeout(function () {
    try {
      var inf = licInfo();
      if (inf.expired || inf.tamper) showExpiredThanks();
    } catch (e) { }
  }, 2500);

  /* پیام دورهٔ رایگان هنگام ورود به تنظیمات */
  var _openSettings = window.openSettings;

  if (typeof _openSettings === 'function') {
    window.openSettings = function () {
      _openSettings.apply(null, arguments);
      setTimeout(showTrialNotice, 450);
    };
  }

  /* پیام موفقیت پشتیبان‌گیری */
  var _doBackup = window.doBackup;

  if (typeof _doBackup === 'function') {
    window.doBackup = function () {
      _doBackup.apply(null, arguments);
    };
  }

  window.renewalGuide = renewalGuide;
  window.showExpiredThanks = showExpiredThanks;
  window.showTrialNotice = showTrialNotice;
})();


/* نمایش منوی تمدید فقط در صفحهٔ خانه */
function syncHomeRenew() {
  try {
    var el2 = document.getElementById('homeRenew');
    if (!el2) return;
    el2.style.display = (S.tab === 'home') ? '' : 'none';
  } catch (e) { }
}

try {
  var _r = render;
  render = function () { _r(); syncHomeRenew(); };
} catch (e) { }


/* ---------- هماهنگی پیام‌های خودکار با راهنمای اولیه ---------- */
window.__ONB_ACTIVE = false;
window.__AUTO_QUEUE = [];

function runWhenFree(fn) {
  var busy = !!window.__ONB_ACTIVE;

  try {
    if (document.querySelector('dialog[open]')) busy = true;
  } catch (e) { }

  if (busy) {
    window.__AUTO_QUEUE.push(fn);

    setTimeout(function () {
      try {
        if (!window.__ONB_ACTIVE && !document.querySelector('dialog[open]')) drainQueue();
      } catch (e) { }
    }, 1500);

    return;
  }

  try { fn(); } catch (e) { }
}

function drainQueue() {
  if (window.__ONB_ACTIVE) return;

  var q = window.__AUTO_QUEUE.slice();
  window.__AUTO_QUEUE = [];

  q.forEach(function (fn, i) {
    setTimeout(function () { try { fn(); } catch (e) { } }, i * 700);
  });
}

/* ================= تنظیمات دسته‌بندی‌شده ================= */
(function () {
  'use strict';

  function ready() {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;
    if (dlg.dataset.menu === '1') return;

    var form = dlg.querySelector('form') || dlg;
    var h2 = form.querySelector('h2');
    var closeRow = form.querySelector('.dact');

    /* جمع‌آوری کنترل‌ها بر اساس شناسه */
    var map = {
      backup: ['backupStatus', 'exportBtn', 'importBtn', 'shareBackupBtn', 'autoFileBtn', 'autoRestoreBtn', 'bkManagerBtn', 'dataDelBtn', 'resetDataBtn'],
      calendar: ['dynamicCalChk', 'dynCalHint', 'seasonChk', 'fxChk', 'scrollChk', 'welcomeChk'],
      appearance: ['weatherBtn', 'styleBtn', 'sharpChk', 'wordPath', 'tapModeSeg', 'tapHintChk', 'paletteGrid', 'fsRange', 'themeSeg'],
      security: ['changePinBtn', 'changeMasterBtn', 'bioRow', 'demoSeedBtn', 'chqDays', 'genDays', 'soundChk'],
      renew: ['renewFooter'],
      learn: ['demoTools'],
      profile: ['userName', 'userNameSave']
    };

    var groups = { backup: [], calendar: [], appearance: [], security: [], renew: [], learn: [], profile: [] };

    Object.keys(map).forEach(function (key) {
      map[key].forEach(function (id) {
        var el2 = document.getElementById(id);
        if (!el2) return;

        /* بالاترین ردیف قابل جابه‌جایی */
        var row = el2;
        while (row && row.parentNode && row.parentNode !== form && row.parentNode !== dlg) {
          row = row.parentNode;
        }
        if (!row || row === form || row === dlg) return;
        if (row === closeRow) return;
        if (groups[key].indexOf(row) >= 0) return;

        groups[key].push(row);
      });
    });

    /* حذف تکراری‌ها از گروه‌های دیگر */
    var seen = [];

    Object.keys(groups).forEach(function (k) {
      groups[k] = groups[k].filter(function (el2) {
        if (seen.indexOf(el2) >= 0) return false;
        seen.push(el2);
        return true;
      });
    });

    /* مخفی کردن همهٔ ردیف‌ها */
    seen.forEach(function (el2) { el2.classList.add('st-hidden'); });

    /* ساخت منوی دسته‌ها */
    var menu = document.createElement('div');
    menu.className = 'st-menu';
    menu.id = 'stMenu';

    var cats = [
      ['calendar', '🗓', 'تقویم و نمایش', 'نمای پویا، فصل‌ها، انیمیشن و اسکرول'],
      ['appearance', '🎨', 'ظاهر و تم', 'رنگ‌ها، فونت، طرح و لمس'],
      ['backup', '💾', 'داده‌ها و پشتیبان', 'پشتیبان‌گیری، بازیابی و حذف داده'],
      ['security', '🔐', 'امنیت و اعلان‌ها', 'رمز، اثر انگشت و هشدارها'],
      ['profile', '👤', 'نام و مشخصات', 'نام نمایشی و تنظیمات پایه']
    ];

    var panes = {};

    cats.forEach(function (c) {
      var key = c[0];

      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'st-cat';
      card.dataset.cat = key;
      card.innerHTML = '<span class="st-cat-ico">' + c[1] + '</span>' +
        '<span class="st-cat-txt"><b>' + c[2] + '</b><i>' + c[3] + '</i></span>' +
        '<span class="st-cat-arrow">‹</span>';

      card.addEventListener('click', function () { openPane(key); });
      menu.appendChild(card);

      var pane = document.createElement('div');
      pane.className = 'st-pane';
      pane.dataset.pane = key;

      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'st-back';
      back.innerHTML = 'بازگشت به تنظیمات';
      back.addEventListener('click', showMenu);

      var title = document.createElement('div');
      title.className = 'st-pane-title';
      title.textContent = c[2];

      pane.appendChild(back);
      pane.appendChild(title);

      groups[key].forEach(function (el2) {
        el2.classList.remove('st-hidden');
        el2.classList.add('st-in-pane');
        pane.appendChild(el2);
      });

      panes[key] = pane;
      form.insertBefore(pane, closeRow);
    });

    form.insertBefore(menu, closeRow);

    function reorderBackup() {
      var bp = panes.backup;
      if (!bp) return;
      var dd = bp.querySelector('#dataDelBtn');
      var rd = bp.querySelector('#resetDataBtn');
      if (!dd) return;

      function topIn(el) {
        var r = el;
        while (r && r.parentNode && r.parentNode !== bp) r = r.parentNode;
        return r;
      }

      var sub = bp.querySelector('.st-sub-move');
      if (!sub) {
        sub = document.createElement('div');
        sub.className = 'st-sub st-sub-move';
        sub.textContent = 'پاک‌سازی داده‌ها';
      }

      bp.appendChild(sub);
      bp.appendChild(topIn(dd));
      if (rd) bp.appendChild(topIn(rd));
    }

    function showMenu() {
      menu.style.display = '';
      Object.keys(panes).forEach(function (k) { panes[k].classList.remove('on'); });
      if (h2) h2.style.display = '';
    }

    function openPane(key) {
      menu.style.display = 'none';
      if (h2) h2.style.display = 'none';

      Object.keys(panes).forEach(function (k) {
        panes[k].classList.toggle('on', k === key);
      });

      if (key === 'backup') { setTimeout(function () { try { reorderBackup(); } catch (e) { } }, 60); }

      var box = panes[key];
      if (box) box.scrollTop = 0;

      try { dlg.scrollTop = 0; } catch (e) { }
    }

    /* دکمهٔ تمدید داخل پنل تمدید، پنل را باز می‌کند */
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.id === 'renewFooter') {
        setTimeout(function () { try { openPane('renew'); } catch (e) { } }, 60);
      }
    });

    try {
      var _dd = document.getElementById('dataDelBtn');
      if (_dd) _dd.classList.add('sty-danger');
    } catch (e) { }

    dlg.dataset.menu = '1';
    showMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(ready, 200); });
  } else {
    setTimeout(ready, 200);
  }
})();

/* اصلاح چرخهٔ تنظیمات: همیشه از منو شروع شود و دکمهٔ بازگشت داشته باشد */
(function () {
  'use strict';

  function resetToMenu() {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    var menu = dlg.querySelector('#stMenu');
    var panes = dlg.querySelectorAll('.st-pane');
    var h2 = dlg.querySelector('h2');

    if (menu) menu.style.display = '';
    panes.forEach(function (p) { p.classList.remove('on'); });
    if (h2) h2.style.display = '';
    try { dlg.scrollTop = 0; } catch (e) { }
  }

  var dlg = document.getElementById('settingsDlg');

  if (dlg) {
    /* هر بار که بسته می‌شود، به حالت منو برگرد */
    dlg.addEventListener('close', function () { setTimeout(resetToMenu, 30); });

    /* اگر از دکمهٔ چرخ‌دنده باز شد، از منو شروع کن */
    var gear = document.getElementById('settingsBtn');
    if (gear) {
      gear.addEventListener('click', function () { setTimeout(resetToMenu, 20); });
    }
  }

  /* دکمهٔ بازگشت روی هر پنل */
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    if (t && t.classList && t.classList.contains('st-back')) {
      ev.preventDefault();
      resetToMenu();
    }
  });

  /* دکمهٔ بستن تنظیمات */
  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.id === 'settingsClose') {
      try { document.getElementById('settingsDlg').close(); } catch (e) { }
    }
  });
})();

/* ================= مدیریت پشتیبان‌ها ================= */
(function () {
  'use strict';

  function fmtSize(bytes) {
    var kb = Math.round((bytes || 0) / 1024);
    return kb < 1024 ? (kb + ' کیلوبایت') : ((Math.round(kb / 1024 * 10) / 10) + ' مگابایت');
  }

  function prettyName(name) {
    var m = String(name).match(/^MyC-(\d{4})(\d{2})(\d{2})\.json$/);

    if (m) {
      return 'پشتیبان دستی — ' + fa(Number(m[3])) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + fa(Number(m[1]));
    }

    var a = String(name).match(/^auto-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})\.json$/);

    if (a) {
      return 'خودکار — ' + fa(Number(a[3])) + ' ' + MONTHS[Number(a[2]) - 1] + ' · ساعت ' + a[4] + ':' + a[5];
    }

    return name;
  }

  function backupManager() {
    var files = [];

    try {
      if (!window.AndroidAqsat || typeof AndroidAqsat.listBackups !== 'function') {
        toast('این بخش فقط در نسخهٔ نصب‌شده کار می‌کند');
        return;
      }
      files = JSON.parse(AndroidAqsat.listBackups() || '[]');
    } catch (e) { files = []; }

    var dlg = document.getElementById('bkMgrDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'bkMgrDlg';
      dlg.className = 'bk-mgr';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<h2 class="bk-title">پشتیبان‌های من</h2>' +
        '<p class="bk-sub">هر پشتیبان با تاریخ همان روز ساخته می‌شود. برنامه همیشه ۳ نسخهٔ آخر را نگه می‌دارد و قدیمی‌ترها خودکار پاک می‌شوند.</p>' +
        '<div class="bk-list" id="bkList"></div>' +
        '<div class="dact"><button type="button" class="primary" id="bkClose">بستن</button></div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#bkClose').addEventListener('click', function () { dlg.close(); });
    }

    var list = dlg.querySelector('#bkList');
    list.textContent = '';

    if (!files.length) {
      var em = document.createElement('div');
      em.className = 'bk-empty';
      em.innerHTML = '<b>هنوز پشتیبانی نداری</b>از تنظیمات ← پشتیبان‌گیری، اولین نسخه را بساز.';
      list.appendChild(em);
    }

    files.forEach(function (f) {
      var row = document.createElement('div');
      row.className = 'bk-item';

      var info = document.createElement('div');
      info.className = 'bk-info';
      info.innerHTML = '<b>' + prettyName(f.name) + '</b><span dir="ltr">' + f.name + ' · ' + fmtSize(f.size) + '</span>';

      var actions = document.createElement('div');
      actions.className = 'bk-actions';

      var rest = document.createElement('button');
      rest.type = 'button';
      rest.className = 'bk-mini';
      rest.textContent = 'بازیابی';
      rest.addEventListener('click', function () {
        try {
          var raw = AndroidAqsat.readAuto(f.name);
          if (!raw) { toast('خواندن فایل ممکن نشد'); return; }
          if (restoreFrom(raw)) dlg.close();
        } catch (e) { toast('بازیابی ناموفق بود'); }
      });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'bk-mini danger';
      del.textContent = 'حذف';
      del.addEventListener('click', function () {
        mycConfirm('این پشتیبان حذف شود؟', function () {
          try {
            if (AndroidAqsat.deleteBackup(f.name)) {
              row.remove();
              toast('حذف شد');
            } else toast('حذف ممکن نشد');
          } catch (e) { toast('حذف ممکن نشد'); }
        }, null, { danger: true, title: 'حذف پشتیبان', icon: '🗑', yes: 'حذف کن' });
      });

      actions.append(rest, del);
      row.append(info, actions);
      list.appendChild(row);
    });

    dlg.showModal();
  }

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.id === 'bkManagerBtn') {
      ev.preventDefault();
      backupManager();
    }
  });

  window.backupManager = backupManager;
})();

/* ================= پشتیبان خودکار ۳ نسخه‌ای ================= */
(function () {
  'use strict';

  var KEEP = 3;

  /* بعد از پشتیبان دستی هم نسخه‌های قدیمی پاک شوند */
  var _doBackup = window.doBackup;

  if (typeof _doBackup === 'function') {
    window.doBackup = function () {
      var r = _doBackup.apply(null, arguments);

      setTimeout(function () {
        try {
          if (window.AndroidAqsat && AndroidAqsat.pruneBackups) AndroidAqsat.pruneBackups(KEEP);
        } catch (e) { }
      }, 1200);

      return r;
    };
  }

  /* شمارش تغییرات: هر ۱۰ تغییر یک پشتیبان */
  window.__changeCount = window.__changeCount || 0;

  var _save = window.save;

  if (typeof _save === 'function') {
    window.save = function () {
      try {
        window.__changeCount++;
      } catch (e) { }

      return _save.apply(null, arguments);
    };
  }

  /* پشتیبان روزانه هنگام باز شدن برنامه */
  setTimeout(function () {
    try {
      var t = todayJalali();
      var today = t.jy + '-' + t.jm + '-' + t.jd;

      if (S.d.settings.lastAutoBackupDay !== today) {
        S.d.settings.lastAutoBackupDay = today;
        _save();

        var payload = backupPayload();

        if (window.AndroidAqsat && AndroidAqsat.autoBackup) AndroidAqsat.autoBackup(payload);
        if (window.AndroidAqsat && AndroidAqsat.pruneBackups) AndroidAqsat.pruneBackups(KEEP);
      }
    } catch (e) { }
  }, 6000);
})();


/* پیش‌گرم کردن تقویم‌های فرم خدمات تا اولین باز شدن، ریپ نزند */
function warmSvc() {
  try {
    if (window.__svcWarm) return;
    window.__svcWarm = true;

    const a = $('dpBirth');
    const b = $('dpSpecial');
    if (a) mountDP(a, 110, 0);
    if (b) mountDP(b, 110, 5);
  } catch (e) { }
}

try {
  setTimeout(warmSvc, 1800);
  setTimeout(warmSvc, 5000);
} catch (e) { }


/* ================= کارت اعتبار در تنظیمات ================= */
(function () {
  'use strict';

  function renderLicCard() {
    var form = document.querySelector('#settingsDlg form');
    if (!form) return;

    var old = document.getElementById('stLicCard');
    if (old) old.remove();

    var inf;
    try { inf = licInfo(); } catch (e) { return; }

    var card = document.createElement('div');
    card.id = 'stLicCard';
    card.className = 'st-lic';

    var txt;
    var cls = 'ok';

    if (inf.tamper) {
      txt = 'ساعت سیستم تغییر کرده است. برای رفع مشکل با پشتیبانی تماس بگیرید.';
      cls = 'bad';
    } else if (inf.expired) {
      txt = 'اعتبار نرم‌افزار به پایان رسیده است. برای ادامه، تمدید کنید.';
      cls = 'bad';
    } else if (inf.licensed) {
      txt = 'این نرم‌افزار تا تاریخ ' + licEndLabel(inf.end) + ' اعتبار دارد.';
    } else {
      txt = 'دورهٔ رایگان تا ' + licEndLabel(inf.end) + ' است؛ پس از آن برای ادامه باید تمدید کنید.';
      if (inf.daysLeft <= 30) cls = 'warn';
    }

    card.innerHTML = '<div class="st-lic-txt ' + cls + '">' + txt + '</div>' +
      '<button type="button" class="st-lic-btn" id="stLicBtn">تمدید نرم‌افزار</button>';

    card.querySelector('#stLicBtn').addEventListener('click', function () {
      try { document.getElementById('settingsDlg').close(); } catch (e) { }
      setTimeout(function () { try { openRenewal(); } catch (e) { } }, 200);
    });

    form.insertBefore(card, form.firstChild);
  }

  var dlg = document.getElementById('settingsDlg');
  if (dlg) dlg.addEventListener('close', function () { /* reset handled elsewhere */ });

  var gear = document.getElementById('settingsBtn');
  if (gear) gear.addEventListener('click', function () { setTimeout(renderLicCard, 60); });
})();

/* همهٔ دکمه‌های داخل تنظیمات از بسته‌شدن ناخواستهٔ دیالوگ جلوگیری کنند */
(function () {
  function forceButtonTypes() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      dlg.querySelectorAll('button').forEach(function (b) {
        if (!b.getAttribute('type')) b.setAttribute('type', 'button');
      });
    } catch (e) { }
  }

  var dlg = document.getElementById('settingsDlg');
  if (dlg) {
    var obs = new MutationObserver(forceButtonTypes);
    obs.observe(dlg, { childList: true, subtree: true });
  }

  setTimeout(forceButtonTypes, 600);
  setTimeout(forceButtonTypes, 2000);
})();
/* ================= ساعت زنده و طالع‌های تکمیلی در خدمات ================= */
(function () {
  'use strict';

  var timer = null;

  function fa2(n) { return String(n).padStart(2, '0').replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }

  function clockText() {
    var d = new Date();
    return fa2(d.getHours()) + ':' + fa2(d.getMinutes()) + ':' + fa2(d.getSeconds());
  }

  function stopClock() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function startClock(baseJdn, isAge) {
    stopClock();

    var box = document.getElementById('svcClock');
    if (!box) return;

    var start = new Date();

    timer = setInterval(function () {
      try {
        box.querySelector('.clock-now').textContent = clockText();

        var sec = Math.floor((Date.now() - start.getTime()) / 1000) + (box.dataset.base || 0);
        var live = box.querySelector('.clock-live');

        if (isAge) {
          live.textContent = fa(Number(box.dataset.base || 0) + sec) + ' ثانیه از عمر';
        } else {
          live.textContent = fa(sec) + ' ثانیه در این صفحه';
        }
      } catch (e) { }
    }, 1000);
  }

  /* افزودن ساعت و بلوک طالع‌های تکمیلی پس از محاسبه */
  var _calc = window.svcCalcHandler;

  document.addEventListener('click', function (ev) {
    if (!ev.target || ev.target.id !== 'svcCalc') return;

    setTimeout(function () {
      try {
        var box = document.getElementById('svcOut');
        if (!box) return;

        var dt = svcMode === 'age' ? getDP($('dpBirth')) : getDP($('dpSpecial'));
        var fromJdn = jdnOf(dt);

        /* --- ساعت زنده --- */
        var old = document.getElementById('svcClock');
        if (old) old.remove();

        var clock = document.createElement('div');
        clock.id = 'svcClock';
        clock.className = 'svc-clock';

        var secAll = Math.max(0, Math.floor((Date.now() - new Date(d2g(fromJdn).gy, d2g(fromJdn).gm - 1, d2g(fromJdn).gd, 12, 0, 0).getTime()) / 1000));
        clock.dataset.base = String(secAll);

        clock.innerHTML =
          '<div class="clock-row"><span>ساعت سیستم</span><b class="clock-now">' + clockText() + '</b></div>' +
          '<div class="clock-row"><span>شمارندهٔ زنده</span><b class="clock-live">—</b></div>';

        box.insertBefore(clock, box.firstChild);
        startClock(fromJdn, svcMode === 'age');

        /* --- طالع‌های تکمیلی --- */
        if (window.__svcAstroAdded) return;

        var g = d2g(fromJdn);

        var extra = document.createElement('div');
        extra.className = 'astro-extra';

        var cn = window.mycChineseAnimal ? mycChineseAnimal(g.gy) : null;
        var nat = window.mycNativeTotem ? mycNativeTotem(g.gm, g.gd) : null;

        var html = '<div class="astro-extra-t">طالع‌های تکمیلی</div><ul class="astro-bullets">';

        if (cn) {
          html += '<li><b>طالع چینی (' + fa(g.gy) + '):</b> ' + cn[0] + ' — ' + cn[1] + '</li>';
        }

        if (nat) {
          html += '<li><b>طالع سرخپوستی:</b> ' + nat.name + ' — ' + nat.d + '</li>';
        }

        html += '</ul>';

        extra.innerHTML = html;
        box.appendChild(extra);

        window.__svcAstroAdded = true;
      } catch (e) { }
    }, 60);
  });

  /* توقف شمارنده هنگام بستن پنجره */
  var dlg = document.getElementById('svcDlg');
  if (dlg) dlg.addEventListener('close', function () { stopClock(); window.__svcAstroAdded = false; });
})();

/* ================= اصلاحات تنظیمات، تمدید و سن ================= */
(function () {
  'use strict';

  /* ---------- ۱) دکمهٔ بازگشت مطمئن در تنظیمات ---------- */
  function showSettingsMenu() {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    var menu = dlg.querySelector('#stMenu');
    var panes = dlg.querySelectorAll('.st-pane');
    var h2 = dlg.querySelector('h2');

    if (menu) menu.style.display = '';
    panes.forEach(function (p) { p.classList.remove('on'); });
    if (h2) h2.style.display = '';
    try { dlg.scrollTop = 0; } catch (e) { }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t) return;

    if (t.classList && t.classList.contains('st-back')) {
      ev.preventDefault();
      ev.stopPropagation();
      showSettingsMenu();
    }
  }, true);

  /* ---------- ۲) تنها نوار اعتبار: licBar (فقط صفحهٔ اصلی) ---------- */
  function placeLicenseBanner() {
    /* بنر سراسری حذف شد: پیام اعتبار فقط از licBar و فقط در صفحهٔ اصلی می‌آید */
    try {
      var stale = document.getElementById('homeLicBanner');
      if (stale) stale.remove();
    } catch (e) { }
    return;

    /* eslint-disable no-unreachable */
    if (window.__ONE_BANNER) return;
    var app = document.getElementById('app');
    var bar = document.querySelector('.topbar');
    if (!app || !bar) return;

    var old = document.querySelector('#stLicCard');
    if (old) old.remove();

    var inf;
    try { inf = licInfo(); } catch (e) { return; }

    var b = document.getElementById('homeLicBanner');
    if (b) b.remove();

    b = document.createElement('div');
    b.id = 'homeLicBanner';
    b.className = 'lic-banner';

    var txt, cls = 'ok';

    if (inf.tamper) { txt = 'ساعت سیستم تغییر کرده؛ برای رفع مشکل با پشتیبانی تماس بگیر.'; cls = 'bad'; }
    else if (inf.expired) { txt = 'اعتبار نرم‌افزار تمام شده؛ برای ادامه تمدید کن.'; cls = 'bad'; }
    else if (inf.licensed) { txt = 'اعتبار تا ' + licEndLabel(inf.end); }
    else {
      txt = 'دورهٔ رایگان تا ' + licEndLabel(inf.end) + ' · ' + fa(inf.daysLeft) + ' روز';
      if (inf.daysLeft <= 30) cls = 'warn';
    }

    b.innerHTML = '<span class="lic-banner-ico">✦</span>' +
      '<span class="lic-banner-txt ' + cls + '">' + txt + '</span>' +
      '<span class="lic-banner-btn">تمدید</span>';

    b.addEventListener('click', function () { try { openRenewal(); } catch (e) { } });

    bar.insertAdjacentElement('afterend', b);
  }

  var _render = window.render;
  if (typeof _render === 'function') {
    window.render = function () { _render.apply(null, arguments); try { placeLicenseBanner(); } catch (e) { } };
  }

  placeLicenseBanner();

  /* ---------- ۳) ساعت زنده بدون «شمارنده» و با ثانیهٔ زنده ---------- */
  function patchSvcLive() {
    var out = document.getElementById('svcOut');
    if (!out) return;

    var live = out.querySelector('.clock-live');
    if (live) live.parentNode.remove();

    var secRow = null;
    out.querySelectorAll('.svc-line').forEach(function (row) {
      var k = row.querySelector('.svc-k');
      if (k && k.textContent.indexOf('ثانیه') >= 0) secRow = row.querySelector('.svc-v');
    });

    var dt = svcMode === 'age' ? getDP(document.getElementById('dpBirth')) : getDP(document.getElementById('dpSpecial'));
    var j = jdnOf(dt);
    var g = d2g(j);
    var startMs = new Date(g.gy, g.gm - 1, g.gd, 12, 0, 0).getTime();

    if (window.__svcTimer) clearInterval(window.__svcTimer);

    window.__svcTimer = setInterval(function () {
      var el2 = document.querySelector('#svcClock .clock-now');
      if (el2) el2.textContent = new Date().toLocaleTimeString('en-GB');

      if (secRow) {
        var s = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        secRow.textContent = fa(Number(s).toLocaleString('en-US'));
      }
    }, 1000);
  }

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.id === 'svcCalc') setTimeout(patchSvcLive, 200);
  });

  var svc = document.getElementById('svcDlg');
  if (svc) svc.addEventListener('close', function () {
    if (window.__svcTimer) { clearInterval(window.__svcTimer); window.__svcTimer = null; }
  });

  /* ---------- ۴) نام پیش‌فرض برای طالع ---------- */
  function fillAstroName() {
    var inp = document.getElementById('astroName');
    if (!inp) return;
    if (!inp.value) { try { inp.value = userName() || ''; } catch (e) { } }
  }

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.id === 'svcCalc') {
      fillAstroName();
      setTimeout(fillAstroName, 120);
    }
  });
})();


/* ---------- دکمهٔ بازگشت شناور در بخش‌های تنظیمات ---------- */
(function () {
  function addBack() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var old = dlg.querySelector('.st-back-fixed');
      if (old) old.remove();

      var pane = dlg.querySelector('.st-pane.on');
      if (!pane) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'st-back-fixed';
      b.innerHTML = '→ تنظیمات';
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();

        dlg.querySelectorAll('.st-pane').forEach(function (p) { p.classList.remove('on'); });
        var menu = dlg.querySelector('#stMenu');
        var h2 = dlg.querySelector('h2');
        if (menu) menu.style.display = '';
        if (h2) h2.style.display = '';
        try { dlg.scrollTop = 0; } catch (e) { }
        b.remove();
      });

      pane.appendChild(b);
    } catch (e) { }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t) return;

    if (t.closest && t.closest('.st-cat')) addBack();
    if (t.classList && t.classList.contains('st-back')) addBack();
  }, true);

  /* فلش بازگشت هم‌زمان با باز شدن پنل ساخته شود (بدون تأخیر دیداری) */
  function watchPanes() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg || dlg.__backObs) return;

      dlg.__backObs = new MutationObserver(function () { addBack(); });
      dlg.__backObs.observe(dlg, { subtree: true, attributes: true, attributeFilter: ['class'] });

      addBack();
    } catch (e) { }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest('.st-cat')) setTimeout(watchPanes, 0);
  }, true);

  setTimeout(watchPanes, 500);
  setInterval(watchPanes, 1500);
})();

/* ================= مرتب‌سازی بخش پشتیبان‌گیری ================= */
(function () {
  'use strict';

  function groupBackupPane() {
    return; /* چیدمان اصلی HTML مرتب است؛ گروه‌بندی دستی غیرفعال شد */
    var pane = document.querySelector('.st-pane[data-pane="backup"]');
    if (!pane || pane.dataset.grouped === '1') return;

    var defs = [
      { title: 'ساخت پشتیبان', icon: '💾', ids: ['exportBtn', 'shareBackupBtn'] },
      { title: 'بازیابی داده‌ها', icon: '♻️', ids: ['importBtn', 'autoRestoreBtn'] },
      { title: 'مدیریت نسخه‌ها', icon: '🗂', ids: ['bkManagerBtn', 'autoFileBtn'] },
      { title: 'نگهداری', icon: '📁', ids: ['backupStatus'] }
    ];

    var host = document.createElement('div');
    host.className = 'bk-groups';

    defs.forEach(function (d) {
      var sec = document.createElement('div');
      sec.className = 'bk-group';

      var h = document.createElement('div');
      h.className = 'bk-group-t';
      h.innerHTML = '<span>' + d.icon + '</span> ' + d.title;
      sec.appendChild(h);

      var body = document.createElement('div');
      body.className = 'bk-group-body';

      d.ids.forEach(function (id) {
        var el2 = pane.querySelector('#' + id);
        if (!el2) return;

        /* ردیف بالاتر (row-btns) را جابه‌جا کن */
        var row = el2.closest('.row-btns') || el2;
        if (row && !body.contains(row)) body.appendChild(row);
        else if (!body.contains(el2)) body.appendChild(el2);
      });

      sec.appendChild(body);
      host.appendChild(sec);
    });

    pane.appendChild(host);
    pane.dataset.grouped = '1';
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest('.st-cat')) setTimeout(groupBackupPane, 80);
  }, true);

  setTimeout(groupBackupPane, 1200);
})();


/* تشخیص مکمل: بزرگ‌ترین ناحیهٔ روشن (چک روی میز تیره) */
function detectBrightBox(img) {
  try {
    const c = imgToCanvas(img, 320);
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    const data = ctx.getImageData(0, 0, W, H).data;

    const lum = new Float32Array(W * H);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      lum[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }

    const sorted = Array.from(lum).sort((a, b) => a - b);
    const p10 = sorted[Math.floor(sorted.length * 0.10)];
    const p90 = sorted[Math.floor(sorted.length * 0.90)];
    const th = (p10 + p90) / 2;

    let minX = W, minY = H, maxX = 0, maxY = 0, count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (lum[y * W + x] >= th) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (count < W * H * 0.15) return null;

    const bw = maxX - minX, bh = maxY - minY;
    if (bw < W * 0.35 || bh < H * 0.18) return null;

    const kx = img.width / W;
    const ky = img.height / H;

    return {
      x: Math.max(0, minX * kx),
      y: Math.max(0, minY * ky),
      w: Math.min(img.width, bw * kx),
      h: Math.min(img.height, bh * ky)
    };
  } catch (e) {
    return null;
  }
}


/* ================= کارت امروز ================= */
function todayItems() {
  var t = todayJdn();
  var out = [];

  dueItems().forEach(function (x) {
    if (x.j !== t) return;

    if (x.kind === 'cheque') {
      out.push({ kind: 'cheque', title: x.cheque.party || 'چک', ref: x.cheque, amount: x.amount, sub: x.cheque.bank || '' });
    } else if (x.kind === 'loan') {
      out.push({ kind: 'loan', title: x.loan.title || 'قسط', ref: { loan: x.loan, inst: x.inst }, amount: x.amount, sub: 'قسط' });
    } else if (x.kind === 'account') {
      out.push({ kind: 'account', title: x.account.name || 'حساب', ref: x.account, amount: x.amount,
        sub: x.account.kind === 'receivable' ? 'طلب' : 'بدهی' });
    }
  });

  (S.d.reminders || []).forEach(function (r) {
    if (jdnOf(r) !== t) return;
    out.push({ kind: 'rem', title: r.title || 'یادآوری', ref: r, amount: null, sub: r.note || '' });
  });


  (S.d.tx || []).forEach(function (x) {
    if (jdnOf(x) !== t) return;
    out.push({
      kind: 'tx', title: x.cat || 'تراکنش', ref: x, amount: x.amount,
      sub: (x.type === 'income' ? 'درآمد' : 'هزینه') + (x.note ? (' — ' + x.note) : '')
    });
  });
  return out;
}

function buildTodayCard() {
  var items = todayItems();
  var t = todayJalali();

  var card = el('section', 'today-card');
  card.id = 'todayCard';

  var head = el('div', 'tc-head');
  head.appendChild(el('div', 'tc-ico', '📌'));

  var txt = el('div', 'tc-txt');
  txt.appendChild(el('div', 'tc-title', 'امروز — ' + dateLabel(t)));

  var counts = { cheque: 0, loan: 0, rem: 0, account: 0, tx: 0 };
  items.forEach(function (i) { counts[i.kind] = (counts[i.kind] || 0) + 1; });

  var parts = [];
  if (counts.cheque) parts.push(fa(counts.cheque) + ' چک');
  if (counts.loan) parts.push(fa(counts.loan) + ' قسط');
  if (counts.rem) parts.push(fa(counts.rem) + ' یادآوری');
  if (counts.account) parts.push(fa(counts.account) + ' طلب/بدهی');

  txt.appendChild(el('div', 'tc-sub', parts.length ? parts.join(' · ') : 'امروز کاری ثبت نشده — برای دیدن همهٔ رویدادها بزن'));

  head.append(txt);
  head.appendChild(el('div', 'tc-arrow', '‹'));

  card.appendChild(head);
  card.addEventListener('click', function () { openTodaySheet(); });

  return card;
}

function openTodaySheet() {
  var items = todayItems();
  var t = todayJalali();

  var dlg = document.getElementById('todaySheet');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'todaySheet';
    dlg.className = 'today-sheet';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="ts-head"><div class="ts-title" id="tsTitle"></div>' +
      '<div class="ts-sub" id="tsSub"></div></div>' +
      '<div class="ev-list" id="tsList"></div>' +
      '<div class="dact"><button type="button" class="primary" id="tsClose">بستن</button></div>' +
      '</form>';

    document.body.appendChild(dlg);
    dlg.querySelector('#tsClose').addEventListener('click', function () { dlg.close(); });
  }

  dlg.querySelector('#tsTitle').textContent = 'رویدادهای ' + dateLabel(t);
  dlg.querySelector('#tsSub').textContent = items.length
    ? (fa(items.length) + ' مورد برای امروز')
    : 'امروز چیزی ثبت نشده';

  var box = dlg.querySelector('#tsList');
  box.textContent = '';

  if (!items.length) {
    var e = document.createElement('div');
    e.className = 'ev-empty';
    e.innerHTML = '<b>امروز خالی است</b>می‌توانی از دکمه‌های پایین، چک یا یادآوری جدید ثبت کنی.';
    box.appendChild(e);
  }

  items.forEach(function (it) {
    var row = el('div', 'ev-row');

    var ico = el('div', 'ev-ico',
      it.kind === 'cheque' ? '🧾' : it.kind === 'loan' ? '📆' : it.kind === 'rem' ? '⏰' : it.kind === 'tx' ? '💸' : '🤝');

    var main = el('div', 'ev-main');
    main.appendChild(el('div', 'ev-name', it.title));

    var meta = el('div', 'ev-meta');
    if (it.sub) meta.appendChild(el('span', null, it.sub));
    main.appendChild(meta);

    var side = el('div', 'ev-side');
    if (it.amount) side.appendChild(el('div', 'ev-amt', money(it.amount)));

    row.append(ico, main, side);

    row.addEventListener('click', function () {
      try { dlg.close(); } catch (e) { }

      setTimeout(function () {
        try {
          if (it.kind === 'rem') openRem(it.ref);
          else if (it.kind === 'cheque') openCheque(it.ref);
          else if (it.kind === 'loan') openInst(it.ref.loan, it.ref.inst);
          else if (it.kind === 'account') openAccount(it.ref);
          else if (it.kind === 'tx') openTx(it.ref);
        } catch (e) { }
      }, 120);
    });

    box.appendChild(row);
  });

  dlg.showModal();
}


/* بنر اعتبار فقط داخل تنظیمات */
(function () {
  function bannerForSettings() {
    var form = document.querySelector('#settingsDlg form');
    if (!form) return;

    var old = document.getElementById('homeLicBanner');
    if (old) old.remove();

    var old2 = document.getElementById('stLicTop');
    if (old2) old2.remove();

    var inf;
    try { inf = licInfo(); } catch (e) { return; }

    var txt, cls = 'ok';

    if (inf.tamper) { txt = 'ساعت سیستم تغییر کرده؛ با پشتیبانی تماس بگیر.'; cls = 'bad'; }
    else if (inf.expired) { txt = 'اعتبار تمام شده؛ برای ادامه تمدید کن.'; cls = 'bad'; }
    else if (inf.licensed) { txt = 'این نرم‌افزار تا ' + licEndLabel(inf.end) + ' اعتبار دارد.'; }
    else { txt = 'دورهٔ رایگان تا ' + licEndLabel(inf.end) + ' — ' + fa(inf.daysLeft) + ' روز'; if (inf.daysLeft <= 30) cls = 'warn'; }

    var b = document.createElement('div');
    b.id = 'stLicTop';
    b.className = 'st-lic';
    b.innerHTML = '<div class="st-lic-txt ' + cls + '">' + txt + '</div>' +
      '<button type="button" class="st-lic-btn" id="stLicBtn">تمدید نرم‌افزار</button>';

    b.querySelector('#stLicBtn').addEventListener('click', function () {
      try { document.getElementById('settingsDlg').close(); } catch (e) { }
      setTimeout(function () { try { openRenewal(); } catch (e) { } }, 200);
    });

    var menu = form.querySelector('#stMenu');
    form.insertBefore(b, menu || form.firstChild);
  }

  var gear = document.getElementById('settingsBtn');
  if (gear) gear.addEventListener('click', function () { setTimeout(bannerForSettings, 80); });
})();

/* یادآوری یک‌هفته‌ای بالای تقویم در خانه */
(function () {
  function weekBanner() {
    if (window.__ONE_BANNER) return;
    try {
      var inf = licInfo();
      if (inf.licensed && inf.daysLeft > 7) return;
      if (!inf.expired && inf.daysLeft > 7) return;

      var card = document.querySelector('#view .datecard');
      if (!card) return;

      var old = document.getElementById('weekBanner');
      if (old) old.remove();

      var b = document.createElement('div');
      b.id = 'weekBanner';
      b.className = 'week-banner ' + (inf.expired ? 'bad' : 'warn');
      b.innerHTML = '<b>' + (inf.expired ? 'اعتبار نرم‌افزار تمام شده' : 'کمتر از یک هفته تا پایان اعتبار') + '</b>' +
        '<span>' + (inf.expired ? 'برای ادامه، تمدید کن' : ('تا ' + licEndLabel(inf.end) + ' — ' + fa(inf.daysLeft) + ' روز')) + '</span>' +
        '<i>تمدید</i>';

      b.addEventListener('click', function () { try { openRenewal(); } catch (e) { } });
      card.parentNode.insertBefore(b, card);
    } catch (e) { }
  }

  var _r = window.render;
  if (typeof _r === 'function') {
    window.render = function () { _r.apply(null, arguments); };
  }
})();

/* ================= اصلاحات نهایی تنظیمات، بنر، پشتیبان اولیه ================= */
(function () {
  'use strict';

/* باز کردن تنظیمات — باید پیش از استفاده hoist شود */
function openSettings() {
  var dlg = document.getElementById('settingsDlg');
  if (!dlg) return;

  try {
    dlg.querySelectorAll('.st-pane').forEach(function (p2) { p2.classList.remove('on'); });

    var menu = dlg.querySelector('#stMenu');
    var h2 = dlg.querySelector('h2');

    if (menu) menu.style.display = '';
    if (h2) h2.style.display = '';
    dlg.scrollTop = 0;
  } catch (e) { }

  if (!dlg.open) dlg.showModal();

  try { if (window.mycRefreshSettings) window.mycRefreshSettings(); } catch (e) { }
  try { if (window.mycSyncPaneRenew) window.mycSyncPaneRenew(); } catch (e) { }
}


  /* ---------- ۱) بنر اعتبار: فقط ≤ ۱۴ روز در بالای صفحه‌ها ---------- */
  function dayBanner() {
    if (window.__ONE_BANNER) return;
    try {
      var hb = document.getElementById('homeLicBanner'); if (hb) hb.remove();
      var inf = licInfo();
      var old = document.getElementById('weekBanner');
      if (old) old.remove();

      var sdlg = document.getElementById('settingsDlg');
      var show = (inf.expired || inf.daysLeft <= 14) && !(sdlg && sdlg.open);
      if (!show) return;

      var host = document.querySelector('#view .datecard') || document.querySelector('#view');
      if (!host) return;

      var b = document.createElement('div');
      b.id = 'weekBanner';
      b.className = 'week-banner ' + (inf.expired ? 'bad' : 'warn');

      var title = inf.expired
        ? 'اعتبار نرم‌افزار تمام شده است'
        : (inf.daysLeft <= 7 ? 'کمتر از یک هفته تا پایان اعتبار' : 'کمتر از دو هفته تا پایان اعتبار');

      var sub = inf.expired
        ? 'برای ادامهٔ استفاده، نرم‌افزار را تمدید کنید'
        : ('این نرم‌افزار تا ' + licEndLabel(inf.end) + ' اعتبار دارد — ' + fa(inf.daysLeft) + ' روز مانده');

      b.innerHTML = '<b>' + title + '</b><span>' + sub + '</span><i>تمدید</i>';
      b.addEventListener('click', function () { try { openRenewal(); } catch (e) { } });

      if (host.classList && host.classList.contains('datecard')) {
        host.parentNode.insertBefore(b, host);
      } else {
        host.insertBefore(b, host.firstChild);
      }
    } catch (e) { }
  }

  var _render = window.render;
  if (typeof _render === 'function') {
    window.render = function () {
      _render.apply(null, arguments);
    };
  }

  /* ---------- ۲) تنظیمات: حذف درباره/سازنده و فوتر جدید ---------- */
  function cleanSettings() {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    /* حذف کارت سازنده و «درباره» داخل تنظیمات */
    dlg.querySelectorAll('.creator, .cr-main, #aboutCard, .about-mini').forEach(function (x) {
      var p = x.closest('.creator') || x;
      try { p.remove(); } catch (e) { }
    });

    /* حذف منوی تمدید از همهٔ پنل‌ها به‌جز پشتیبان‌گیری */
    dlg.querySelectorAll('.st-pane').forEach(function (pane) {
      pane.querySelectorAll('#renewFooter, .renew-footer, .rn-guide, .renew-row').forEach(function (x) {
        x.remove();
      });
    });

    /* حذف دکمهٔ شناور «تنظیمات» (متن‌دار) */
    dlg.querySelectorAll('.st-back-fixed').forEach(function (x) { x.remove(); });

    /* افزودن فلش بازگشت بزرگ در پایین-چپ هر پنل */
    var pane = dlg.querySelector('.st-pane.on');
    if (pane && !pane.querySelector('.st-arrow-back')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'st-arrow-back';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style="transform:none"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg>';
      b.style.alignSelf = 'flex-end';
      b.style.marginRight = 'auto';
      b.style.marginLeft = '0';
      b.setAttribute('aria-label', 'بازگشت به تنظیمات');

      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        dlg.querySelectorAll('.st-pane').forEach(function (p) { p.classList.remove('on'); });
        var menu = dlg.querySelector('#stMenu');
        var h2 = dlg.querySelector('h2');
        if (menu) menu.style.display = '';
        if (h2) h2.style.display = '';
        try { dlg.scrollTop = 0; } catch (e) { }
        b.remove();
      });

      pane.appendChild(b);
    }

    /* فوتر سازنده حذف شد */
    var form = dlg.querySelector('form');
    if (false && form && !form.querySelector('.st-maker')) {
      var f = document.createElement('div');
      f.className = 'st-maker';
      f.innerHTML = '<div class="st-maker-t">گروه فناوری و امنیت کرانه</div>' +
        '<div class="st-maker-e" dir="ltr">Karaneh Sec Tech</div>';

      f.addEventListener('click', function () { try { showMaker(); } catch (e) { } });
      form.appendChild(f);
    }
  }

  /* صفحهٔ زیبای «دربارهٔ ما» */
  function showMaker() {
    var d = document.getElementById('makerDlg');

    if (!d) {
      d = document.createElement('dialog');
      d.id = 'makerDlg';
      d.className = 'maker-dlg';
      d.innerHTML =
        '<form method="dialog">' +
        '<div class="mk-logo">M</div>' +
        '<div class="mk-slogan">فناوری هوشمند، آیندهٔ امن</div>' +
        '<div class="mk-name">گروه فناوری و امنیت کرانه</div>' +
        '<div class="mk-en" dir="ltr">KARANEH SEC TECH</div>' +
        '<p class="mk-body">ما گروهی از مهندسان نرم‌افزار و امنیت هستیم که ابزارهای کاربردی، امن و زیبا برای زندگی روزمره می‌سازیم. MyC یکی از محصولات ماست؛ دفتر مالی شخصی که داده‌های شما را روی گوشی خودتان نگه می‌دارد و هیچ اطلاعاتی را به سرور نمی‌فرستد.</p>' +
        '<p class="mk-body">برای پشتیبانی، پیشنهاد یا گزارش مشکل با ما در تماس باشید.</p>' +
        '<a class="mk-mail" dir="ltr" href="mailto:Karaneh.SecTech@mail.ir">Karaneh.SecTech@mail.ir</a>' +
        '<div class="dact"><button type="button" class="primary" id="mkClose">بستن</button></div>' +
        '</form>';

      document.body.appendChild(d);
      d.querySelector('#mkClose').addEventListener('click', function () { d.close(); });
    }

    d.showModal();
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t) return;
    if (t.closest && (t.closest('.st-cat') || t.closest('.st-back') || t.closest('#settingsBtn'))) {
      setTimeout(cleanSettings, 90);
    }
  }, true);

  var gear = document.getElementById('settingsBtn');
  if (gear) gear.addEventListener('click', function () { setTimeout(cleanSettings, 120); });

  /* ---------- ۳) پشتیبان اولیه هنگام نصب ---------- */
  function initialBackup() {
    try {
      if (!S.d.settings.installBackup) {
        S.d.settings.installBackup = true;
        save();

        var t = todayJalali();
        var name = 'Miad-' + t.jy + String(t.jm).padStart(2, '0') + String(t.jd).padStart(2, '0') + '.json';

        var payload = JSON.stringify({ app: 'MyC', at: Date.now(), data: S.d });

        if (window.AndroidAqsat && AndroidAqsat.saveFile) {
          try { AndroidAqsat.saveFile(name, payload); } catch (e) { }
        }
      }
    } catch (e) { }
  }

  setTimeout(initialBackup, 4000);

  window.mycRefreshSettings = cleanSettings;
  window.mycAfterPane = cleanSettings;
  window.__showMaker = showMaker;
  window.mycDayBanner = function () {
    try {
      var w = document.getElementById('weekBanner'); if (w) w.remove();
      var h = document.getElementById('homeLicBanner'); if (h) h.remove();
    } catch (e) { }
  };
})();

/* ================= اتصال مطمئن تنظیمات ================= */
(function () {
  'use strict';

  function openSettingsSafe() {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    try {
      dlg.querySelectorAll('.st-pane').forEach(function (p) { p.classList.remove('on'); });

      var menu = dlg.querySelector('#stMenu');
      var h2 = dlg.querySelector('h2');

      if (menu) menu.style.display = '';
      if (h2) h2.style.display = '';
      dlg.scrollTop = 0;
    } catch (e) { }

    if (!dlg.open) dlg.showModal();

    try { if (window.mycCenterSettings) window.mycCenterSettings(); } catch (e) { }
    try { if (window.mycRefreshSettings) window.mycRefreshSettings(); } catch (e) { }
  }

  window.mycOpenSettings = openSettingsSafe;
  try { window.openSettings = openSettingsSafe; } catch (e) { }

  var gear = document.getElementById('settingsBtn');
  if (gear) {
    gear.addEventListener('click', function (ev) {
      ev.preventDefault();
      openSettingsSafe();
    });
  }

  /* دکمه‌های دسته‌ها */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var cat = t.closest('.st-cat');
    if (cat) {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var name = cat.dataset.cat;
      dlg.querySelectorAll('.st-pane').forEach(function (p) {
        p.classList.toggle('on', p.dataset.pane === name);
      });

      var menu = dlg.querySelector('#stMenu');
      var h2 = dlg.querySelector('h2');
      if (menu) menu.style.display = 'none';
      if (h2) h2.style.display = 'none';

      setTimeout(function () { try { window.mycAfterPane && window.mycAfterPane(); } catch (e) { } try { window.mycSyncPaneRenew && window.mycSyncPaneRenew(); } catch (e) { } }, 60);
    }
  }, true);
})();

/* ---------- توابع بازیابی‌شده ---------- */

function applyTheme() {
  try {
    var st = (S && S.d && S.d.settings) ? S.d.settings : {};
    var th = st.theme || 'light';
    var root = document.documentElement;

    if (th === 'system') {
      var dark = false;
      try { dark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { }
      root.setAttribute('data-theme', dark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', th === 'dark' ? 'dark' : 'light');
    }

    if (st.palette) root.setAttribute('data-palette', st.palette);
    else root.removeAttribute('data-palette');

    if (st.fx) root.setAttribute('data-fx', 'on');
    else root.removeAttribute('data-fx');

    /* هماهنگ‌کردن نوار سیستم (مثلث / دایره / مربع) */
    try { setTimeout(syncSystemBars, 40); } catch (e) { }

    /* اندازهٔ فونت با fontScale و در ماژول تنظیمات اعمال می‌شود */
  } catch (e) { }
}

/* ---------- توابع بازیابی‌شده (۲) ---------- */

function applySeason() {
  try {
    var st = (S && S.d && S.d.settings) ? S.d.settings : {};
    var card = document.querySelector('#view .datecard');
    if (!card) return;

    var season = st.season || '';
    if (!season) {
      var m = todayJalali().jm;
      season = (m >= 1 && m <= 3) ? 'spring' : (m >= 4 && m <= 6) ? 'summer' : (m >= 7 && m <= 9) ? 'autumn' : 'winter';
    }

    card.classList.remove('spring', 'summer', 'autumn', 'winter');
    card.classList.add(season);
  } catch (e) { }
}

function backupPayload() {
  try {
    return JSON.stringify({ app: 'MyC', v: 3, at: Date.now(), data: S.d });
  } catch (e) {
    return '{}';
  }
}

/* شمارش کل رکوردهای کاربر برای نمایش در پیام پشتیبان */
function backupCount() {
  try {
    var d = (S && S.d) ? S.d : {};
    var n = 0;
    n += (d.tx || []).length;
    n += (d.cheques || []).length;
    n += (d.accounts || []).length;
    n += (d.notes || []).length;
    n += (d.reminders || []).length;

    (d.loans || []).forEach(function (l) {
      n += 1;
      try { n += (l.installments || []).length; } catch (e) { }
    });

    return n;
  } catch (e) {
    return 0;
  }
}

function backupName() {
  try {
    var t = todayJalali();
    return 'MyC-' + t.jy + String(t.jm).padStart(2, '0') + String(t.jd).padStart(2, '0') + '.json';
  } catch (e) {
    return 'MyC-backup.json';
  }
}

function renderLockIcon() {
  try {
    var el2 = document.querySelector('.lock-logo') || document.querySelector('#lock .logo');
    if (el2) el2.setAttribute('data-lock', '1');
  } catch (e) { }
}

/* گزینه‌های ساعت و دقیقهٔ یادآوری */
function fillRemTime() {
  var hh = document.getElementById('remHour');
  var mm = document.getElementById('remMinute');
  if (!hh || !mm) return;

  if (!hh.options.length) {
    for (var i = 0; i < 24; i++) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = String(i).padStart(2, '0');
      hh.appendChild(o);
    }
  }

  if (!mm.options.length) {
    for (var j = 0; j < 60; j += 5) {
      var p = document.createElement('option');
      p.value = String(j);
      p.textContent = String(j).padStart(2, '0');
      mm.appendChild(p);
    }
  }
}

/* ===== بنر واحد اعتبار (بدون پرش) ===== */
(function () {
  'use strict';

  window.__ONE_BANNER = true;

  function licBarEnsure() {
    try {
      var bar = document.getElementById('licBar');
      var tb = document.querySelector('.topbar');

      if (!tb) return;

      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'licBar';
        bar.className = 'lic-bar';
        bar.addEventListener('click', function () { try { openRenewal(); } catch (e) { } });
        tb.insertAdjacentElement('afterend', bar);
      }

      var inf;
      try { inf = licInfo(); } catch (e) { return; }

      var sdlg = document.getElementById('settingsDlg');
      /* پیام اعتبار فقط در صفحهٔ اصلی، بالای محتوا */
      var show = (inf.expired || inf.daysLeft <= 14) && !(sdlg && sdlg.open) && S.tab === 'home';

      if (!show) {
        if (bar.style.display !== 'none') bar.style.display = 'none';
        bar.innerHTML = '';
        bar.dataset.txt = '';
        return;
      }

      var txt = inf.expired
        ? 'اعتبار نرم‌افزار تمام شده — برای ادامه تمدید کنید'
        : 'این نرم‌افزار تا ' + licEndLabel(inf.end) + ' اعتبار دارد — ' + (licHumanLeft(inf) || fa(inf.daysLeft) + ' روز') + ' مانده';

      var html = '<span class="lic-dot"></span><span class="lic-txt">' + txt + '</span><span class="lic-go">تمدید</span>';

      if (bar.dataset.txt !== txt || !bar.firstChild) {
        bar.innerHTML = html;
        bar.dataset.txt = txt;
      }

      bar.style.display = '';
    } catch (e) { }
  }

  var _r = window.render;
  if (typeof _r === 'function') {
    window.render = function () {
      _r.apply(null, arguments);
      licBarEnsure();
    };
  }

  setTimeout(licBarEnsure, 1200);
  window.licBarEnsure = licBarEnsure;
})();

/* پیام زیبای فعال‌سازی اعلان، بعد از ورود به برنامه */
function notifPromptAfterUnlock() {
  try {
    if (notifGranted()) return;

    var last = (S.d.settings && S.d.settings.notifAskAt) || 0;
    if (Date.now() - last < 3 * 24 * 60 * 60 * 1000) return;

    S.d.settings.notifAskAt = Date.now();
    save();

    licDialog('یادآوری رویدادها را فعال کن 🔔',
      '<p>برای اینکه <b>چک‌ها</b>، <b>اقساط</b> و <b>یادآوری‌ها</b> را در زمان خودشان به تو اطلاع دهیم، ' +
      'اجازهٔ اعلان را از طریق سیستم فعال کن.</p>' +
      '<p class="lic-hint">اگر الان نخواستی، هر ۳ روز یک‌بار دیگر یادآوری می‌کنیم.</p>',
      [
        { t: 'فعال‌کردن اعلان', primary: true, fn: function () { try { AndroidAqsat.requestNotifPermission(); } catch (e) { } } },
        { t: 'بعداً' }
      ]);
  } catch (e) { }
}

/* ================= یادآوری‌ها: تاریخ الزامی، ساعت اختیاری، منوی بازه ================= */
(function () {
  'use strict';

  /* ---------- ۱) تاریخ و ساعت در فرم یادآوری ---------- */
  function decorateRemForm() {
    var dlg = document.getElementById('remDlg');
    if (!dlg || dlg.dataset.decorated === '1') return;

    var form = dlg.querySelector('form');
    if (!form) return;

    /* انتخابگر تاریخ */
    if (!document.getElementById('remDP')) {
      var lab = document.createElement('label');
      lab.textContent = 'تاریخ یادآوری (الزامی)';
      var box = document.createElement('div');
      box.id = 'remDP';
      lab.appendChild(box);

      var first = form.querySelector('label');
      form.insertBefore(lab, first);
    }

    /* گزینهٔ «بدون ساعت» */
    var hh = document.getElementById('remHour');
    var mm = document.getElementById('remMinute');

    if (hh && !hh.dataset.none) {
      hh.dataset.none = '1';
      var o1 = document.createElement('option');
      o1.value = '-1';
      o1.textContent = '—';
      hh.insertBefore(o1, hh.firstChild);
    }

    if (mm && !mm.dataset.none) {
      mm.dataset.none = '1';
      var o2 = document.createElement('option');
      o2.value = '-1';
      o2.textContent = '—';
      mm.insertBefore(o2, mm.firstChild);
    }

    dlg.dataset.decorated = '1';
  }

  /* مقدار تاریخ یادآوری؛ اگر انتخابگر آماده نبود، از تقویم */
  window.remDateVal = function () {
    try {
      var dp = document.getElementById('remDP');
      if (dp && typeof getDP === 'function') {
        var v = getDP(dp);
        if (v && v.jy) return v;
      }
    } catch (e) { }
    try { return d2j(calSel); } catch (e) { return todayJalali(); }
  };

  /* ---------- ۲) مقدار تقویم هنگام باز شدن فرم ---------- */
  var _openRem = window.openRem;

  if (typeof _openRem === 'function') {
    window.openRem = function (r) {
      decorateRemForm();

      try {
        var dp = document.getElementById('remDP');
        if (dp && !dp.dataset.mounted) {
          if (typeof mountDP === 'function') mountDP(dp, 130, 0);
          dp.dataset.mounted = '1';
        }
        if (dp && typeof setDP === 'function') {
          setDP(dp, r ? { jy: r.jy, jm: r.jm, jd: r.jd } : d2j(calSel));
        }
      } catch (e) { }

      var out = _openRem.apply(null, arguments);

      /* ساعت: پیش‌فرض ۱۰:۱۰ برای یادآور جدید */
      try {
        var hh = document.getElementById('remHour');
        var mm = document.getElementById('remMinute');

        if (hh && mm) {
          if (r) {
            if (r.hour == null) { hh.value = '-1'; mm.value = '-1'; }
            else { hh.value = String(r.hour); mm.value = String(r.minute == null ? 0 : r.minute); }
          } else {
            hh.value = '10';
            mm.value = '10';
            setTimeout(function () {
              try {
                var h2 = document.getElementById('remHour');
                var m2 = document.getElementById('remMinute');
                if (h2 && m2 && h2.value === '-1') { h2.value = '10'; m2.value = '10'; }
              } catch (e) { }
            }, 60);
          }
        }
      } catch (e) { }

      return out;
    };
  }

  /* ---------- ۳) منوی «یادآوری‌ها» با بازه ---------- */
  function openRemList() {
    var dlg = document.getElementById('remListDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'remListDlg';
      dlg.className = 'rem-list-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<h2 class="rl-title">یادآوری‌ها</h2>' +
        '<div class="seg rl-seg" id="rlSeg">' +
        '  <button type="button" data-m="month" class="on">تا آخر این ماه</button>' +
        '  <button type="button" data-m="next">تا آخر ماه بعد</button>' +
        '  <button type="button" data-m="date">تا تاریخ</button>' +
        '  <button type="button" data-m="day">در یک روز</button>' +
        '</div>' +
        '<div id="rlDP" class="rl-dp"></div>' +
        '<div class="ev-list" id="rlList"></div>' +
        '<div class="dact"><button type="button" class="primary" id="rlClose">بستن</button></div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#rlClose').addEventListener('click', function () { dlg.close(); });
    }

    var seg = dlg.querySelector('#rlSeg');
    var dpBox = dlg.querySelector('#rlDP');
    var list = dlg.querySelector('#rlList');
    var mode = 'month';

    if (!dpBox.dataset.mounted && typeof mountDP === 'function') {
      mountDP(dpBox, 130, 0);
      dpBox.dataset.mounted = '1';
    }

    function jdnOf2(x) {
      try { return jdnOf(x); } catch (e) { return todayJdn(); }
    }

    function lastDayOfMonth(jy, jm) {
      try { return jdnOf({ jy: jy, jm: jm, jd: monthLen(jy, jm) }); } catch (e) { return todayJdn(); }
    }

    function paint() {
      dpBox.style.display = (mode === 'date' || mode === 'day') ? '' : 'none';

      var t = todayJalali();
      var from = todayJdn();
      var to = from;

      if (mode === 'month') {
        to = lastDayOfMonth(t.jy, t.jm);
      } else if (mode === 'next') {
        var nm = t.jm + 1, ny = t.jy;
        if (nm > 12) { nm = 1; ny += 1; }
        to = lastDayOfMonth(ny, nm);
      } else {
        var sel = { jy: t.jy, jm: t.jm, jd: t.jd };
        try { sel = getDP(dpBox); } catch (e) { }

        if (typeof setDP === 'function') setDP(dpBox, sel);

        var d = jdnOf(sel);
        from = d;
        to = (mode === 'day') ? d : d;
      }

      var items = (S.d.reminders || []).filter(function (r) {
        var j = jdnOf2(r);
        return mode === 'date' ? (j >= todayJdn() && j <= to) : (j >= from && j <= to);
      }).sort(function (a, b) { return jdnOf2(a) - jdnOf2(b); });

      list.textContent = '';

      if (!items.length) {
        var e = document.createElement('div');
        e.className = 'ev-empty';
        e.innerHTML = '<b>یادآوری‌ای نیست</b>در این بازه چیزی ثبت نشده است.';
        list.appendChild(e);
        return;
      }

      var title = document.createElement('div');
      title.className = 'rl-count';
      title.textContent = fa(items.length) + ' یادآوری';
      list.appendChild(title);

      items.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'ev-row';

        var ico = document.createElement('div');
        ico.className = 'ev-ico';
        ico.textContent = '⏰';

        var main = document.createElement('div');
        main.className = 'ev-main';

        var nm = document.createElement('div');
        nm.className = 'ev-name';
        nm.textContent = r.title || 'یادآوری';

        var meta = document.createElement('div');
        meta.className = 'ev-meta';

        var dlab = (typeof dateLabel === 'function') ? dateLabel(r) : '';
        var tlab = (r.hour != null ? String(r.hour).padStart(2, '0') + ':' + String(r.minute || 0).padStart(2, '0') + ' · ' : '');
        meta.textContent = tlab + dlab;

        main.append(nm, meta);
        row.append(ico, main);

        row.addEventListener('click', function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () { try { openRem(r); } catch (e) { } }, 120);
        });

        list.appendChild(row);
      });
    }

    seg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        seg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        mode = b.dataset.m;
        if (typeof setDP === 'function' && (mode === 'date' || mode === 'day')) setDP(dpBox, todayJalali());
        paint();
      });
    });

    dlg.addEventListener('close', function () { });
    paint();
    dlg.showModal();
  }

  window.openRemList = openRemList;

  /* ---------- ۴) دکمه در صفحهٔ تعهدات ---------- */
  function addRemListButton() {
    try {
      if (S.tab !== 'obl' || S.oblTab !== 'rems') return;

      var host = document.getElementById('view');
      if (!host || document.getElementById('remListBtn')) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'remListBtn';
      b.className = 'rem-list-btn';
      b.textContent = 'یادآوری‌ها تا یک تاریخ…';
      b.addEventListener('click', openRemList);

      var seg = host.querySelector('.seg');
      if (seg && seg.parentNode) seg.parentNode.insertBefore(b, seg.nextSibling);
      else host.insertBefore(b, host.firstChild);
    } catch (e) { }
  }

  var _render = window.render;
  if (typeof _render === 'function') {
    window.render = function () {
      _render.apply(null, arguments);
      addRemListButton();
    };
  }

  document.addEventListener('click', function () { addRemListButton(); });
})();

function licHumanLeft(inf) {
  try {
    var ms = inf.msLeft != null ? inf.msLeft : (inf.end - Date.now());
    if (ms <= 0) return '';

    var totalMin = Math.floor(ms / 60000);
    var d = Math.floor(totalMin / 1440);
    var h = Math.floor((totalMin % 1440) / 60);
    var m = totalMin % 60;

    var parts = [];
    if (d) parts.push(fa(d) + ' روز');
    if (h) parts.push(fa(h) + ' ساعت');
    if (m || !parts.length) parts.push(fa(m) + ' دقیقه');

    return parts.join(' و ');
  } catch (e) { return ''; }
}

/* ================= سپر پایان اعتبار ================= */
(function () {
  'use strict';

  var ID = 'expShield';

  function build() {
    var el = document.getElementById(ID);
    if (el) return el;

    el = document.createElement('div');
    el.id = ID;
    el.className = 'exp-shield';

    el.innerHTML =
      '<div class="exp-card">' +
      '  <div class="exp-badge">✦</div>' +
      '  <h1 class="exp-title">پایان اعتبار نرم‌افزار؛ فرصتی برای ادامهٔ همراهی</h1>' +
      '  <div class="exp-body">' +
      '    <p class="exp-hi">کاربر گرامی،</p>' +
      '    <p>اعتبار نرم‌افزار شما به پایان رسیده است. افتخار ماست که در این مدت همراه شما بوده‌ایم و توانسته‌ایم در حد توان خود، خدمتی شایسته تقدیمتان کنیم.</p>' +
      '    <p>این نرم‌افزار حاصل ماه‌ها تلاش، دانش و پشتکار جمعی از جوانان متخصص و متعهد است. حمایت ارزشمند و سخاوتمندانهٔ شما، مایهٔ دلگرمی تیم توسعه و پشتوانه‌ای برای ارتقای این نرم‌افزار و خلق محصولات کاربردی دیگر خواهد بود.</p>' +
      '    <p>اطمینان داشته باشید که تمامی اطلاعات و داده‌های شما محفوظ بوده و پس از تمدید اعتبار، مجدداً در دسترس خواهند بود.</p>' +
      '    <p>برای ادامهٔ همراهی، لطفاً از منوی «تمدید»، گزینهٔ «تمدید نرم‌افزار» را انتخاب فرمایید.</p>' +
      '    <p class="exp-sign">با سپاس از اعتماد و همراهی ارزشمند شما<br><b>گروه فناوری و امنیت کرانه</b></p>' +
      '  </div>' +
      '  <button type="button" class="exp-btn" id="expRenewBtn">تمدید نرم‌افزار</button>' +
      '</div>';

    document.body.appendChild(el);

    el.querySelector('#expRenewBtn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      try { openRenewal(); } catch (e) { }
    });

    /* کلیک بیرون کارت بی‌اثر */
    el.addEventListener('click', function (ev) { if (!ev.target.closest('.exp-card')) { ev.stopPropagation(); ev.preventDefault(); } }, false);

    return el;
  }

  function show() {
    try {
      var inf = licInfo();
      var el = document.getElementById(ID);

      if (!inf.expired) {
        if (el) el.remove();
        return;
      }

      if (!el) {
        el = build();
        document.body.classList.add('exp-locked');
      }

      if (el.style.display === 'none') el.style.display = '';
      if (document.body.lastElementChild !== el) document.body.appendChild(el);
    } catch (e) { }
  }

  function hide() {
    var el = document.getElementById(ID);
    if (el) el.remove();
    document.body.classList.remove('exp-locked');
  }

  /* مسدودکردن عملکردها */
  function guard(fnName) {
    var orig = window[fnName];
    if (typeof orig !== 'function' || orig.__guarded) return;

    var wrapped = function () {
      try {
        if (licInfo().expired) { show(); return; }
      } catch (e) { }
      return orig.apply(this, arguments);
    };

    wrapped.__guarded = true;
    window[fnName] = wrapped;
  }

  ['fabAdd', 'openCheque', 'openLoan', 'openAccount', 'openRem', 'openTx', 'newNote', 'doBackup', 'exportSmartReportDocx'].forEach(guard);

  var _render = window.render;
  if (typeof _render === 'function') {
    window.render = function () {
      _render.apply(null, arguments);
      show();
    };
  }

  setInterval(show, 4000);
  setTimeout(show, 1500);

  window.mycExpiredShield = show;
  window.mycHideExpiredShield = hide;
})();

/* حذف هرگونه بلوک «درباره/کرانه» و پیام تمدید از داخل تنظیمات */
function nukeSettingsExtras() {
  try {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    dlg.querySelectorAll('.st-maker, .st-lic, #stLicTop, .creator, .cr-title, .cr-main, .cr-sub, .about-mini, #homeLicBanner').forEach(function (x) {
      try { x.remove(); } catch (e) { }
    });

    /* بنر بالای صفحه فقط وقتی تنظیمات باز است پنهان می‌شود؛
       در بقیهٔ حالت‌ها مالک نمایش آن licBarEnsure است */
    try {
      var sdlg = document.getElementById('settingsDlg');
      var bar = document.getElementById('licBar');
      if (bar && sdlg && sdlg.open) bar.style.display = 'none';
    } catch (e) { }
  } catch (e) { }
}

window.mycNukeSettingsExtras = nukeSettingsExtras;

/* اجرا هنگام باز شدن تنظیمات و هر تغییر در آن */
(function () {
  var dlg = document.getElementById('settingsDlg');
  if (!dlg) return;

  var obs = new MutationObserver(function () { nukeSettingsExtras(); });
  obs.observe(dlg, { childList: true, subtree: true });

  dlg.addEventListener('close', function () {
    try { if (typeof window.licBarEnsure === 'function') window.licBarEnsure(); } catch (e) { }
  });
})();

setTimeout(nukeSettingsExtras, 1500);
setTimeout(nukeSettingsExtras, 4000);

/* دکمهٔ تمدید فقط داخل پنل پشتیبان‌گیری */
function syncPaneRenew() {
  try {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    dlg.querySelectorAll('.pane-renew').forEach(function (x) { x.remove(); });

    var pane = dlg.querySelector('.st-pane.on');
    if (!pane || pane.dataset.pane !== 'backup') return;

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pane-renew';
    b.innerHTML = '<span>✦</span> تمدید نرم‌افزار';
    b.addEventListener('click', function () {
      try { dlg.close(); } catch (e) { }
      setTimeout(function () { try { openRenewal(); } catch (e) { } }, 150);
    });
    pane.appendChild(b);
  } catch (e) { }
}

window.mycSyncPaneRenew = syncPaneRenew;

/* مرکز و اندازهٔ قطعی دیالوگ تنظیمات (inline + important) */
function centerSettingsDlg() {
  try {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    var w = Math.min(430, Math.max(260, window.innerWidth - 16));

    dlg.style.setProperty('position', 'fixed', 'important');
    dlg.style.setProperty('inset', '0', 'important');
    dlg.style.setProperty('margin', 'auto', 'important');
    dlg.style.setProperty('transform', 'none', 'important');
    dlg.style.setProperty('width', w + 'px', 'important');
    dlg.style.setProperty('max-width', w + 'px', 'important');
    dlg.style.setProperty('height', 'fit-content', 'important');
    dlg.style.setProperty('max-height', '86vh', 'important');
    dlg.style.setProperty('overflow', 'auto', 'important');
    dlg.style.setProperty('box-sizing', 'border-box', 'important');
  } catch (e) { }
}

window.mycCenterSettings = centerSettingsDlg;

/* اطلاعات تکمیلی در پنل «نام و مشخصات» */
function fillProfilePane() {
  try {
    var dlg = document.getElementById('settingsDlg');
    if (!dlg) return;

    var pane = dlg.querySelector('.st-pane[data-pane="profile"]');
    if (!pane) return;

    if (pane.querySelector('.pf-info')) return;

    var inf = null;
    try { inf = licInfo(); } catch (e) { }

    var box = document.createElement('div');
    box.className = 'pf-info';

    var rows = [];

    try {
      rows.push(['نسخهٔ نرم‌افزار', (document.getElementById('buildTag') ? document.getElementById('buildTag').textContent : '۱.۳')]);
    } catch (e) { }

    if (inf) {
      var endTxt = '—';
      try { endTxt = licEndLabel(inf.end); } catch (e) { }

      rows.push([inf.expired ? 'اعتبار' : 'اعتبار تا', endTxt]);

      if (inf.deviceCode) {
        rows.push(['کد دستگاه', String(inf.deviceCode).slice(0, 18) + '…']);
      }
    }

    try {
      var dev = mycDeviceInfo();

      if (dev.model) {
        rows.push(['مدل گوشی', dev.model + (dev.brand && dev.brand !== dev.model ? (' · ' + dev.brand) : '')]);
      }
      if (dev.android) {
        rows.push(['اندروید', 'نسخهٔ ' + dev.android + (dev.sdk ? (' (API ' + dev.sdk + ')') : '')]);
      }
    } catch (e) { }

    rows.push(['داده‌ها', 'روی همین گوشی ذخیره می‌شوند']);

    var html = '<div class="pf-title">مشخصات</div>';
    rows.forEach(function (r) {
      var isLtr = (r[0] === 'کد دستگاه' || r[0] === 'نسخهٔ نرم‌افزار');
      html += '<div class="pf-row"><span>' + r[0] + '</span><b dir="' + (isLtr ? 'ltr' : 'rtl') + '">' + r[1] + '</b></div>';
    });

    box.innerHTML = html;
    var arrow = pane.querySelector('.st-arrow-back');
    if (arrow) pane.insertBefore(box, arrow); else pane.appendChild(box);
  } catch (e) { }
}

window.mycFillProfilePane = fillProfilePane;

var _after = window.mycAfterPane;
window.mycAfterPane = function () {
  if (typeof _after === 'function') { try { _after(); } catch (e) { } }
  fillProfilePane();
};

/* اطلاعات دستگاه: ابتدا از Bridge اندروید، در غیر این صورت از User-Agent */
function mycDeviceInfo() {
  var out = { model: '', brand: '', android: '', sdk: '' };

  try {
    if (window.AndroidAqsat && typeof AndroidAqsat.deviceInfo === 'function') {
      var raw = AndroidAqsat.deviceInfo();

      if (raw) {
        var j = JSON.parse(raw);
        if (j && j.model) {
          out.model = j.model;
          out.brand = j.brand || '';
          out.android = j.android || '';
          out.sdk = j.sdk ? String(j.sdk) : '';
          return out;
        }
      }
    }
  } catch (e) { }

  try {
    var ua = navigator.userAgent || '';

    var a = ua.match(/Android\s+([0-9.]+)/i);
    if (a) out.android = a[1];

    var m = ua.match(/;\s*([^;()]+?)\s+Build\//);
    if (m) out.model = m[1].trim();

    if (!out.model) {
      var m2 = ua.match(/\(Linux;\s*Android[^;]*;\s*([^;)]+)/i);
      if (m2) out.model = m2[1].trim();
    }

    if (out.model) {
      out.brand = out.model.split(/[\s-]/)[0];
    }

    var sdk = ua.match(/wv\).*Chrome\/(\d+)/);
    if (sdk) out.sdk = '';
  } catch (e) { }

  return out;
}

window.mycDeviceInfo = mycDeviceInfo;

/* ================= چیدمان زیبای پنل پشتیبان‌گیری ================= */
(function () {
  'use strict';

  var TILES = [
    { id: 'exportBtn', icon: '💾', t: 'پشتیبان‌گیری', s: 'ساخت نسخهٔ جدید' },
    { id: 'importBtn', icon: '♻️', t: 'بازیابی', s: 'از فایل پشتیبان' },
    { id: 'shareBackupBtn', icon: '📤', t: 'ارسال پشتیبان', s: 'ایمیل یا تلگرام' },
    { id: 'bkManagerBtn', icon: '🗂', t: 'مدیریت نسخه‌ها', s: 'دیدن و حذف' },
    { id: 'autoFileBtn', icon: '🕓', t: 'پشتیبان‌های خودکار', s: 'نسخه‌های روزانه' },
    { id: 'autoRestoreBtn', icon: '⚡', t: 'بازیابی سریع', s: 'آخرین نسخه' }
  ];

  function decorateBackupPane() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var pane = dlg.querySelector('.st-pane[data-pane="backup"]');
      if (!pane) return;

      if (pane.dataset.tiled === '1') { updateLicLine(pane); return; }

      /* ۱) شبکه را اول در صفحه بگذار تا دکمه‌ها گم نشوند */
      var grid = document.createElement('div');
      grid.className = 'bk-grid';
      var renewAnchor = pane.querySelector('.pane-renew');
      if (renewAnchor) pane.insertBefore(grid, renewAnchor); else pane.appendChild(grid);

      /* ۲) انتقال دکمه‌ها به کارت‌ها */
      var found = 0;

      TILES.forEach(function (d) {
        var b = pane.querySelector('#' + d.id);
        if (!b) return;
        found++;

        b.classList.add('bk-tile');
        b.innerHTML = '<span class="bk-tile-ico">' + d.icon + '</span>' +
          '<span class="bk-tile-txt"><b>' + d.t + '</b><i>' + d.s + '</i></span>';

        grid.appendChild(b);
      });

      if (!found) { grid.remove(); return; }

      /* ۳) پاک‌سازی ردیف‌های خالی */
      pane.querySelectorAll('.row-btns').forEach(function (r) {
        if (!r.querySelector('button')) r.remove();
      });

      var status = pane.querySelector('#backupStatus');
      if (status) {
        var wrap = document.createElement('div');
        wrap.className = 'bk-status';
        status.parentNode.insertBefore(wrap, status);
        wrap.appendChild(status);
      }

      pane.dataset.tiled = '1';
      updateLicLine(pane);

      var renew = pane.querySelector('.pane-renew');
      if (renew) pane.appendChild(renew);
    } catch (e) { }
  }

  function updateLicLine(pane) {
    try {
      var old = pane.querySelector('.bk-lic');
      if (old) old.remove();

      var inf;
      try { inf = licInfo(); } catch (e) { return; }

      var leftTxt = '';
      try {
        var ms = (inf.msLeft != null) ? inf.msLeft : (inf.end - Date.now());
        var days = Math.ceil(ms / 86400000);
        if (days > 0) leftTxt = fa(days) + ' روز مانده';
      } catch (e) { }

      var head, tail, cls = 'ok';

      if (inf.expired) {
        head = 'اعتبار این نرم‌افزار به پایان رسیده';
        tail = 'تمدید کنید';
        cls = 'bad';
      } else if (inf.licensed) {
        head = 'این نرم‌افزار تا تاریخ ' + licEndLabel(inf.end) + ' اعتبار دارد';
        tail = leftTxt || 'فعال';
      } else {
        head = 'دورهٔ رایگان تا ' + licEndLabel(inf.end) + ' اعتبار دارد';
        tail = leftTxt || (fa(inf.daysLeft) + ' روز مانده');
        if (inf.daysLeft <= 30) cls = 'warn';
      }

      var box = document.createElement('div');
      box.className = 'bk-lic ' + cls;

      box.innerHTML =
        '<div class="bk-lic-row">' +
        '  <span class="bk-lic-ico">✦</span>' +
        '  <span class="bk-lic-head">' + head + '</span>' +
        '</div>' +
        (tail ? '<div class="bk-lic-tail">' + tail + '</div>' : '');

      var renew = pane.querySelector('.pane-renew');
      if (renew) pane.insertBefore(box, renew);
      else pane.appendChild(box);
    } catch (e) { }
  }

  window.mycDecorateBackup = decorateBackupPane;

  var _after = window.mycAfterPane;
  window.mycAfterPane = function () {
    if (typeof _after === 'function') { try { _after(); } catch (e) { } }
    decorateBackupPane();
  };
})();

/* فلش بازگشت همیشه آخرین عنصر پنل باشد */
function keepArrowLast() {
  try {
    var pane = document.querySelector('.st-pane[data-pane="backup"].on');
    if (!pane) return;
    var arrow = pane.querySelector('.st-arrow-back');
    if (arrow && arrow.nextElementSibling) pane.appendChild(arrow);
  } catch (e) { }
}

setInterval(keepArrowLast, 1200);
setTimeout(keepArrowLast, 2000);
/* نمایش مسیر ذخیرهٔ فایل پشتیبان در پنل */
function bkPathLine() {
  try {
    var pane = document.querySelector('.st-pane[data-pane="backup"]');
    if (!pane) return;

    var old = pane.querySelector('.bk-path');
    if (old) old.remove();

    var name = 'MyC-backup.json';
    try { name = backupName(); } catch (e) { }

    var box = document.createElement('div');
    box.className = 'bk-path';
    box.setAttribute('role', 'button');
    box.setAttribute('tabindex', '0');

    box.innerHTML =
      '<span class="bk-path-ico">📁</span>' +
      '<span class="bk-path-txt"><b>مسیر ذخیره — برای دیدن بزن</b>' +
      '<i dir="ltr">Documents/MyC/' + name + '</i></span>' +
      '<span class="bk-path-go">باز کردن</span>';

    box.addEventListener('click', function () {
      try {
        if (window.AndroidAqsat && typeof AndroidAqsat.openDocsFolder === 'function') {
          var ok = AndroidAqsat.openDocsFolder();
          if (!ok) toast('پوشه باز نشد؛ مسیر را دستی برو');
        } else {
          toast('این بخش روی گوشی کار می‌کند');
        }
      } catch (e) { toast('باز کردن پوشه ممکن نشد'); }
    });

    var renew = pane.querySelector('.pane-renew');
    var lic = pane.querySelector('.bk-lic');

    if (lic && lic.parentNode === pane) pane.insertBefore(box, lic);
    else if (renew && renew.parentNode === pane) pane.insertBefore(box, renew);
    else pane.appendChild(box);
  } catch (e) { }
}

window.mycBkPath = bkPathLine;

setInterval(function () {
  try {
    if (document.getElementById('settingsDlg') && document.getElementById('settingsDlg').open) bkPathLine();
  } catch (e) { }
}, 1500);
setTimeout(bkPathLine, 2500);
/* ================= انتقال مسیر ورد، زیرنویس تم، پیام خوش‌آمد ================= */
(function () {
  'use strict';

  /* ---------- ۱) انتقال «محل ذخیرهٔ ورد» به پنل پشتیبان‌گیری ---------- */
  function moveWordPath() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var input = dlg.querySelector('#wordPath');
      if (!input) return;

      var label = input.closest('label');
      var target = dlg.querySelector('.st-pane[data-pane="backup"]');
      if (!label || !target) return;

      if (label.parentNode === target) return;

      var first = label.querySelector('span.req');
      if (first) first.remove();

      /* برچسب جدید */
      var textNode = Array.from(label.childNodes).find(function (n) {
        return n.nodeType === 3 && n.textContent.trim().length > 0;
      });
      if (textNode) textNode.textContent = ' محل ذخیرهٔ گزارش ورد در قالب ورد ';

      label.classList.add('bk-wordpath');
      input.placeholder = 'Download/MyC';

      var anchor = target.querySelector('.bk-path') || target.querySelector('.bk-lic') || target.querySelector('.pane-renew');
      if (anchor) target.insertBefore(label, anchor);
      else target.appendChild(label);
    } catch (e) { }
  }

  /* ---------- ۲) زیرنویس زیر «ظاهر اپ» ---------- */
  function addThemeHint() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var seg = dlg.querySelector('#themeSeg');
      if (!seg) return;

      var host = seg.closest('label') || seg.parentNode;
      if (!host || host.querySelector('.theme-hint')) return;

      var h = document.createElement('div');
      h.className = 'hint theme-hint';
      h.textContent = 'حالت شب (تیره) و روز (روشن) نرم‌افزار';

      if (host === seg.parentNode && seg.nextSibling) host.insertBefore(h, seg.nextSibling);
      else host.appendChild(h);
    } catch (e) { }
  }

  function decorate() {
    moveWordPath();
    addThemeHint();
  }

  var _after = window.mycAfterPane;
  window.mycAfterPane = function () {
    if (typeof _after === 'function') { try { _after(); } catch (e) { } }
    setTimeout(decorate, 80);
  };

  setInterval(function () {
    try {
      var d = document.getElementById('settingsDlg');
      if (d && d.open) decorate();
    } catch (e) { }
  }, 1400);

  /* ---------- ۳) پیام خوش‌آمد زیبا در صفحهٔ اصلی ---------- */
  window.mycWelcomeBanner = function () {
    try {
      if (S && S.d && S.d.settings && S.d.settings.welcome === false) return;

      var old = document.getElementById('welcomeToast');
      if (old) old.remove();

      var nm = '';
      try { nm = userName() || ''; } catch (e) { }

      var t = document.createElement('div');
      t.id = 'welcomeToast';
      t.className = 'welcome-toast';
      t.innerHTML =
        '<span class="wt-ico">✦</span>' +
        '<span class="wt-txt">' + (nm ? (nm + ' جان، ') : '') + 'به <b>MyC</b> خوش آمدی</span>' +
        '<button type="button" class="wt-close" aria-label="بستن">×</button>';

      document.body.appendChild(t);

      var close = function () {
        t.classList.add('out');
        setTimeout(function () { try { t.remove(); } catch (e) { } }, 320);
      };

      t.querySelector('.wt-close').addEventListener('click', close);
      setTimeout(close, 3000);
    } catch (e) { }
  };
})();

/* خوش‌آمد: بنر شناور به‌جای دیالوگ */
(function () {
  window.__welcomePatched = true;

  var orig = window.showWelcome;

  window.showWelcome = function () {
    try {
      if (S && S.d && S.d.settings && S.d.settings.welcome === false) return;
      if (window.mycWelcomeBanner) { window.mycWelcomeBanner(); return; }
    } catch (e) { }

    if (typeof orig === 'function') return orig.apply(null, arguments);
  };
})();
/* ================= بازطراحی پنل امنیت و قفل ================= */
(function () {
  'use strict';

  function decorateSecurity() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var pane = dlg.querySelector('.st-pane[data-pane="security"]');
      if (!pane) return;

      /* ۱) حذف «هشدار چک صادره» و «هشدار بقیه» */
      ['chqDays', 'genDays'].forEach(function (id) {
        var inp = pane.querySelector('#' + id);
        if (!inp) return;
        var lab = inp.closest('label') || inp.parentNode;
        if (lab) lab.remove();
      });

      /* حذف ردیف خالی grid2 */
      pane.querySelectorAll('.grid2').forEach(function (g) {
        if (!g.querySelector('input, select, button')) g.remove();
      });

      /* ۲) کارت‌های زیبا برای تغییر رمز و کد مادر */
      var pin = pane.querySelector('#changePinBtn');
      var master = pane.querySelector('#changeMasterBtn');

      if (pin && !pin.dataset.sec) {
        pin.dataset.sec = '1';
        pin.classList.add('sec-tile');
        pin.innerHTML = '<span class="sec-ico">🔑</span>' +
          '<span class="sec-txt"><b>تغییر رمز</b><i>رمز ۶ رقمی ورود به برنامه</i></span>';
      }

      if (master && !master.dataset.sec) {
        master.dataset.sec = '1';
        master.classList.add('sec-tile');
        master.innerHTML = '<span class="sec-ico">🛡</span>' +
          '<span class="sec-txt"><b>تغییر کد مادر</b><i>برای بازیابی رمز فراموش‌شده استفاده می‌شود</i></span>';
      }

      /* ۳) توضیح زیر کد مادر */
      if (master && !pane.querySelector('.sec-master-hint')) {
        var h = document.createElement('div');
        h.className = 'hint sec-master-hint';
        h.textContent = 'کد مادر، کلید نجات توست: اگر رمزت را فراموش کردی، با آن می‌توانی رمز تازه بگذاری.';
        master.parentNode.insertBefore(h, master.nextSibling);
      }

      /* ۴) توضیح پاک‌سازی داده‌ها */
      var reset = pane.querySelector('#resetDataBtn');

      if (reset && !reset.dataset.sec) {
        reset.dataset.sec = '1';
        reset.classList.add('sec-danger-tile');
      }

      if (reset && !pane.querySelector('.sec-reset-hint')) {
        var r = document.createElement('div');
        r.className = 'hint sec-reset-hint';
        r.textContent = 'همهٔ چک‌ها، اقساط، طلب و بدهی، یادآوری‌ها، تراکنش‌ها و یادداشت‌ها پاک می‌شوند.';
        reset.parentNode.insertBefore(r, reset.nextSibling);
      }
    } catch (e) { }
  }

  /* ۵) پیام توضیحی قبل از پاک‌کردن داده‌ها */
  var asked = {};

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var btn = t.closest('#resetDataBtn');
    if (!btn) return;

    if (asked.resetOk) { asked.resetOk = false; return; }

    ev.preventDefault();
    ev.stopImmediatePropagation();

    try {
      licDialog('پاک‌کردن همهٔ داده‌ها',
        '<p><b>این کار قابل بازگشت نیست.</b></p>' +
        '<p>با ادامه، همهٔ این موارد از بین می‌روند:</p>' +
        '<ul class="hint" style="text-align:right;padding-inline-start:16px">' +
        '<li>چک‌ها و اقساط</li>' +
        '<li>طلب و بدهی‌ها</li>' +
        '<li>تراکنش‌ها و یادداشت‌ها</li>' +
        '<li>یادآوری‌ها و تنظیمات</li>' +
        '</ul>' +
        '<p class="lic-hint">اگر پشتیبان داری، بعداً می‌توانی بازیابی کنی.</p>',
        [
          {
            t: 'پاک کن', primary: true, fn: function () {
              asked.resetOk = true;
              setTimeout(function () { try { btn.click(); } catch (e) { } }, 120);
            }
          },
          { t: 'انصراف' }
        ]);
    } catch (e) { }
  }, true);

  /* اجرا در هر ورود به پنل امنیت */
  var _after = window.mycAfterPane;
  window.mycAfterPane = function () {
    if (typeof _after === 'function') { try { _after(); } catch (e) { } }
    setTimeout(decorateSecurity, 80);
  };

  setInterval(function () {
    try {
      var d = document.getElementById('settingsDlg');
      if (d && d.open) decorateSecurity();
    } catch (e) { }
  }, 1400);
})();

/* ================= بازگشت به صفحه اصلی از منوی تنظیمات ================= */
(function () {
  'use strict';

  function addHomeBack() {
    try {
      var dlg = document.getElementById('settingsDlg');
      if (!dlg) return;

      var menu = dlg.querySelector('#stMenu');
      var menuVisible = menu && menu.style.display !== 'none';

      var old = dlg.querySelector('.st-home-back');

      if (!menuVisible) {
        if (old) old.remove();
        return;
      }

      if (old) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'st-home-back';
      b.setAttribute('aria-label', 'بازگشت به صفحهٔ اصلی');
      b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg>';

      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();

        try { dlg.close(); } catch (e) { }
        try { S.tab = 'home'; render(); } catch (e) { }
      });

      var form = dlg.querySelector('form');
      var dact = form ? form.querySelector('.dact') : null;
      if (dact) form.insertBefore(b, dact);
      else (form || dlg).appendChild(b);
    } catch (e) { }
  }

  var _after = window.mycAfterPane;
  window.mycAfterPane = function () {
    if (typeof _after === 'function') { try { _after(); } catch (e) { } }
    setTimeout(addHomeBack, 90);
  };

  setInterval(function () {
    try {
      var d = document.getElementById('settingsDlg');
      if (d && d.open) addHomeBack();
    } catch (e) { }
  }, 1300);

  setTimeout(addHomeBack, 2200);
})();

/* دکمهٔ back گوشی/ناوبری: بستن پنجره‌ها، بازگشت به خانه، سپس خروج */
window.onAndroidBack = function () {
  try {
    /* ۱) پنجره‌های باز */
    var dialogs = Array.from(document.querySelectorAll('dialog[open]'));
    if (dialogs.length) {
      var top = dialogs[dialogs.length - 1];
      try { top.close(); } catch (e) { }

      /* اگر تنظیمات بسته شد، به خانه برگرد */
      if (top.id === 'settingsDlg') {
        try { S.tab = 'home'; render(); } catch (e) { }
      }
      return;
    }

    /* ۲) ادیتور */
    var ed = document.getElementById('editor');
    if (ed && !ed.classList.contains('hide')) {
      try { closeEditor(); } catch (e) { try { ed.classList.add('hide'); } catch (e2) { } }
      return;
    }

    /* ۳) بازگشت به صفحهٔ اصلی */
    if (S && S.tab && S.tab !== 'home') {
      S.tab = 'home';
      try { S.detailLoan = null; } catch (e) { }
      render();
      return;
    }

    /* ۴) خروج */
    try {
      if (window.AndroidAqsat && typeof AndroidAqsat.exitApp === 'function') {
        AndroidAqsat.exitApp();
        return;
      }
    } catch (e) { }

    try { window.close(); } catch (e) { }
  } catch (e) { }
};
/* ================= منوی یادآوری‌ها با انتخاب تاریخ سطری ================= */
(function () {
  'use strict';

  function opts(sel, from, to, cur, labeler) {
    sel.textContent = '';
    for (var i = from; i <= to; i++) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = labeler ? labeler(i) : String(i);
      if (i === cur) o.selected = true;
      sel.appendChild(o);
    }
  }

  function buildDateRow(host, init) {
    host.textContent = '';

    var row = document.createElement('div');
    row.className = 'rl-daterow';

    var d = document.createElement('select');
    d.id = 'rlDay';
    var m = document.createElement('select');
    m.id = 'rlMon';
    var y = document.createElement('select');
    y.id = 'rlYear';

    [d, m, y].forEach(function (s) {
      s.className = 'rl-sel';
      row.appendChild(s);
    });

    host.appendChild(row);

    var t = init || todayJalali();

    opts(m, 1, 12, t.jm, function (i) { return MONTHS[i - 1]; });
    opts(y, t.jy - 1, t.jy + 3, t.jy, function (i) { return fa(i); });
    opts(d, 1, monthLen(t.jy, t.jm), t.jd, function (i) { return fa(i); });

    m.addEventListener('change', function () {
      var len = monthLen(Number(y.value), Number(m.value));
      var cur = Math.min(Number(d.value) || 1, len);
      opts(d, 1, len, cur, function (i) { return fa(i); });
    });

    y.addEventListener('change', function () {
      var len = monthLen(Number(y.value), Number(m.value));
      var cur = Math.min(Number(d.value) || 1, len);
      opts(d, 1, len, cur, function (i) { return fa(i); });
    });

    return {
      get: function () {
        return { jy: Number(y.value), jm: Number(m.value), jd: Number(d.value) };
      }
    };
  }

  function openRemList() {
    var dlg = document.getElementById('remListDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'remListDlg';
      dlg.className = 'rem-list-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<h2 class="rl-title">یادآوری‌ها</h2>' +
        '<div class="seg rl-seg" id="rlSeg">' +
        '  <button type="button" data-m="month" class="on">این ماه</button>' +
        '  <button type="button" data-m="next">ماه بعد</button>' +
        '  <button type="button" data-m="date">تا تاریخ</button>' +
        '  <button type="button" data-m="day">روز خاص</button>' +
        '</div>' +
        '<div id="rlDP" class="rl-dp"></div>' +
        '<div class="rl-search">' +
        '  <select id="rlField" class="rl-field">' +
        '    <option value="title">عنوان</option>' +
        '    <option value="note">توضیح</option>' +
        '    <option value="date">تاریخ</option>' +
        '    <option value="all">همهٔ فیلدها</option>' +
        '  </select>' +
        '  <input id="rlQuery" type="search" placeholder="جستجو…" autocomplete="off">' +
        '</div>' +
        '<div class="rl-datesearch" id="rlDateSearch" style="display:none">' +
        '  <div class="rl-daterow" id="rlDateSearchRow"></div>' +
        '</div>' +
        '<div class="ev-list" id="rlList"></div>' +
        '<div class="dact"><button type="button" class="primary" id="rlClose">بستن</button></div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#rlClose').addEventListener('click', function () { dlg.close(); });
    }

    var seg = dlg.querySelector('#rlSeg');
    var dpBox = dlg.querySelector('#rlDP');
    var list = dlg.querySelector('#rlList');
    var mode = 'month';
    var picker = null;

    function ensurePicker() {
      if (!picker) picker = buildDateRow(dpBox, todayJalali());
      return picker;
    }

    function lastDayOfMonth(jy, jm) {
      try { return jdnOf({ jy: jy, jm: jm, jd: monthLen(jy, jm) }); }
      catch (e) { return todayJdn(); }
    }

    function paint() {
      var showDate = (mode === 'date' || mode === 'day');
      dpBox.style.display = showDate ? '' : 'none';

      var p = showDate ? ensurePicker().get() : null;

      var t = todayJalali();
      var from = todayJdn();
      var to;

      if (mode === 'month') to = lastDayOfMonth(t.jy, t.jm);
      else if (mode === 'next') {
        var nm = t.jm + 1, ny = t.jy;
        if (nm > 12) { nm = 1; ny++; }
        to = lastDayOfMonth(ny, nm);
      } else {
        var j = jdnOf(p);
        from = (mode === 'day') ? j : todayJdn();
        to = j;
      }

      var items = (S.d.reminders || []).filter(function (r) {
        var rj = jdnOf(r);
        return rj >= from && rj <= to;
      }).sort(function (a, b) { return jdnOf(a) - jdnOf(b); });

      /* فیلتر جستجوی پویا */
      var fld = document.getElementById('rlField');
      var qEl = document.getElementById('rlQuery');
      var field = fld ? fld.value : 'title';
      var q = qEl ? String(qEl.value || '').trim() : '';

      if (field === 'date') {
        var dpick = window.__rlDatePick ? window.__rlDatePick() : null;
        if (dpick) {
          items = items.filter(function (r) {
            return r.jy === dpick.jy && r.jm === dpick.jm && r.jd === dpick.jd;
          });
        }
      } else if (q) {
        var nq = (typeof normDigits === 'function' ? normDigits(q) : q).toLowerCase();
        items = items.filter(function (r) {
          var pool = [];
          if (field === 'title' || field === 'all') pool.push(r.title || '');
          if (field === 'note' || field === 'all') pool.push(r.note || '');
          if (field === 'all') pool.push(String(r.amount || ''), String(r.jd), String(r.jm), String(r.jy), r.title || '');
          return pool.some(function (x) { return String(x).toLowerCase().indexOf(nq) >= 0; });
        });
      }

      list.textContent = '';

      if (!items.length) {
        var e = document.createElement('div');
        e.className = 'ev-empty';
        e.innerHTML = '<b>یادآوری‌ای نیست</b>در این بازه چیزی ثبت نشده است.';
        list.appendChild(e);
        return;
      }

      var c = document.createElement('div');
      c.className = 'rl-count';
      c.textContent = fa(items.length) + ' یادآوری';
      list.appendChild(c);

      items.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'ev-row';

        var ico = document.createElement('div');
        ico.className = 'ev-ico';
        ico.textContent = '⏰';

        var main = document.createElement('div');
        main.className = 'ev-main';

        var nm = document.createElement('div');
        nm.className = 'ev-name';
        nm.textContent = r.title || 'یادآوری';

        var meta = document.createElement('div');
        meta.className = 'ev-meta';

        var tlab = (r.hour != null && r.hour >= 0)
          ? (String(r.hour).padStart(2, '0') + ':' + String(r.minute || 0).padStart(2, '0') + ' · ')
          : '';
        meta.textContent = tlab + (typeof dateLabel === 'function' ? dateLabel(r) : '');

        main.append(nm, meta);
        row.append(ico, main);

        row.addEventListener('click', function () {
          try { dlg.close(); } catch (e) { }
          setTimeout(function () { try { openRem(r); } catch (e) { } }, 120);
        });

        list.appendChild(row);
      });
    }

    /* ---------- جستجوی پویا ---------- */
    (function () {
      var fld = dlg.querySelector('#rlField');
      var qEl = dlg.querySelector('#rlQuery');
      var dateBox = dlg.querySelector('#rlDateSearch');
      var dateRowBox = dlg.querySelector('#rlDateSearchRow');

      var dpick = null;

      function ensureDatePick() {
        if (!dpick && dateRowBox && typeof buildDateRow === 'function') {
          dpick = buildDateRow(dateRowBox, todayJalali());
        }
        return dpick;
      }

      window.__rlDatePick = function () {
        try { return ensureDatePick() ? ensureDatePick().get() : null; } catch (e) { return null; }
      };

      if (fld) {
        fld.addEventListener('change', function () {
          var isDate = fld.value === 'date';
          if (dateBox) dateBox.style.display = isDate ? '' : 'none';
          if (qEl) { qEl.style.display = isDate ? 'none' : ''; qEl.value = ''; }
          if (isDate) ensureDatePick();
          paint();
        });
      }

      if (qEl) {
        qEl.addEventListener('input', function () { paint(); });
      }
    })();

    seg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        seg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        mode = b.dataset.m;
        paint();
      });
    });

    paint();
    dlg.showModal();
  }

  window.openRemList = openRemList;

  /* دکمهٔ صفحهٔ یادآوری‌ها */
  function fixButton() {
    try {
      var b = document.getElementById('remListBtn');
      if (!b) return;
      if (b.textContent.trim() !== 'یادآوری‌ها') b.textContent = 'یادآوری‌ها';
    } catch (e) { }
  }

  var _r = window.render;
  if (typeof _r === 'function') {
    window.render = function () { _r.apply(null, arguments); fixButton(); };
  }

  setInterval(fixButton, 1500);
})();

/* ================= زیباسازی لیست یادآوری‌های پیش رو ================= */
(function () {
  'use strict';

  function beautify() {
    try {
      if (!S || S.tab !== 'obl' || S.oblTab !== 'rems') return;

      var view = document.getElementById('view');
      if (!view) return;

      var list = view.querySelector('.list');
      if (!list) return;

      list.classList.add('rem-beauty');

      var today = todayJdn();

      Array.from(list.children).forEach(function (row) {
        if (!row.classList.contains('item')) return;
        if (row.dataset.beauty === '1') return;

        row.dataset.beauty = '1';
        row.classList.add('rem-card');

        var pill = row.querySelector('.pill');
        var cls = 'ok';

        if (pill) {
          var txt = pill.textContent.trim();
          if (txt.indexOf('امروز') >= 0) cls = 'today';
          else {
            var n = parseInt(txt.replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, function (d) {
              return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d);
            }), 10);
            if (!isNaN(n) && n <= 3) cls = 'soon';
          }
        }

        row.classList.add('rem-' + cls);

        var ico = row.querySelector('.ico');
        if (ico) ico.innerHTML = '<span>⏰</span>';
      });
    } catch (e) { }
  }

  var _r = window.render;
  if (typeof _r === 'function') {
    window.render = function () { _r.apply(null, arguments); setTimeout(beautify, 50); };
  }

  setInterval(beautify, 1400);
})();

/* ================= فرم یادآوری: تاریخ و ساعت سطری ================= */
(function () {
  'use strict';

  function buildRow(host, prefix, withDay) {
    host.textContent = '';

    var row = document.createElement('div');
    row.className = 'rem-row';

    function mk(id) {
      var s = document.createElement('select');
      s.id = id;
      s.className = 'rem-sel';
      row.appendChild(s);
      return s;
    }

    var d = withDay ? mk(prefix + 'Day') : null;
    var m = mk(prefix + 'Mon');
    var y = mk(prefix + 'Year');

    host.appendChild(row);

    var t = todayJalali();

    m.textContent = '';
    for (var i = 1; i <= 12; i++) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = MONTHS[i - 1];
      if (i === t.jm) o.selected = true;
      m.appendChild(o);
    }

    y.textContent = '';
    for (var j = t.jy - 2; j <= t.jy + 8; j++) {
      var p = document.createElement('option');
      p.value = String(j);
      p.textContent = fa(j);
      if (j === t.jy) p.selected = true;
      y.appendChild(p);
    }

    function fillDays(cur) {
      if (!d) return;
      d.textContent = '';
      var len = monthLen(Number(y.value), Number(m.value));
      for (var k = 1; k <= len; k++) {
        var q = document.createElement('option');
        q.value = String(k);
        q.textContent = fa(k);
        if (k === cur) q.selected = true;
        d.appendChild(q);
      }
      if (!d.value) d.value = '1';
    }

    fillDays(t.jd);

    m.addEventListener('change', function () { fillDays(Number(d && d.value) || 1); });
    y.addEventListener('change', function () { fillDays(Number(d && d.value) || 1); });

    return {
      set: function (v) {
        if (!v) return;
        y.value = String(v.jy);
        m.value = String(v.jm);
        fillDays(v.jd);
        if (d) d.value = String(v.jd);
      },
      get: function () {
        return {
          jy: Number(y.value),
          jm: Number(m.value),
          jd: d ? Number(d.value) : 1
        };
      }
    };
  }

  var dateRow = null;
  var timeRow = null;

  function decorate() {
    var dlg = document.getElementById('remDlg');
    if (!dlg) return;

    var form = dlg.querySelector('form');
    if (!form) return;

    /* حذف تقویم قدیمی و برچسب تکراری */
    var oldDP = document.getElementById('remDP');
    if (oldDP) {
      var oldLab = oldDP.closest('label');
      if (oldLab) oldLab.remove(); else oldDP.remove();
    }

    Array.from(form.querySelectorAll('label')).forEach(function (l) {
      if (l.textContent.indexOf('الزامی') >= 0 && !l.querySelector('select')) l.remove();
    });

    /* پر کردن ساعت و دقیقه در صورت خالی بودن */
    (function () {
      var h = document.getElementById('remHour');
      var m = document.getElementById('remMinute');
      if (!h || !m) return;

      if (!h.options.length) {
        for (var a = 0; a < 24; a++) {
          var o1 = document.createElement('option');
          o1.value = String(a);
          o1.textContent = String(a).padStart(2, '0');
          h.appendChild(o1);
        }
      }

      if (!m.options.length) {
        for (var b = 0; b < 60; b += 5) {
          var o2 = document.createElement('option');
          o2.value = String(b);
          o2.textContent = String(b).padStart(2, '0');
          m.appendChild(o2);
        }
      }

      var now = new Date();
      if (h.value === '') h.value = String(now.getHours());
      if (m.value === '') m.value = String(Math.floor(now.getMinutes() / 5) * 5);
    })();

    var title = document.getElementById('remTitle');
    if (!title) return;

    var titleLabel = title.closest('label');

    /* ۱) تاریخ سطری بعد از عنوان */
    if (!document.getElementById('remDateRow')) {
      var lab = document.createElement('label');
      lab.textContent = 'تاریخ یادآوری';

      var host = document.createElement('div');
      host.id = 'remDateRow';
      lab.appendChild(host);

      dateRow = buildRow(host, 'remD', true);

      if (titleLabel && titleLabel.parentNode) titleLabel.parentNode.insertBefore(lab, titleLabel.nextSibling);
      else form.insertBefore(lab, form.firstChild);
    }

    /* ۲) ساعت و دقیقه در یک ردیف */
    var hSel = document.getElementById('remHour');
    var mSel = document.getElementById('remMinute');

    if (hSel && mSel && !document.getElementById('remTimeRow')) {
      var host2 = document.createElement('div');
      host2.id = 'remTimeRow';
      host2.className = 'rem-row';

      var hLab = hSel.closest('label');
      var mLab = mSel.closest('label');

      if (hLab) hLab.remove();
      if (mLab) mLab.remove();

      var hWrap = document.createElement('div');
      hWrap.className = 'rem-time-field';

      var hLab2 = document.createElement('span');
      hLab2.className = 'rt-lab';
      hLab2.textContent = 'ساعت';

      hWrap.appendChild(hLab2);
      hWrap.appendChild(hSel);

      var mWrap = document.createElement('div');
      mWrap.className = 'rem-time-field';

      var mLab2 = document.createElement('span');
      mLab2.className = 'rt-lab';
      mLab2.textContent = 'دقیقه';

      mWrap.appendChild(mLab2);
      mWrap.appendChild(mSel);

      host2.appendChild(hWrap);
      host2.appendChild(mWrap);

      var wrap = document.createElement('div');
      wrap.className = 'rem-time-wrap';
      wrap.appendChild(host2);

      var before = document.getElementById('remBefore');
      var beforeLab = before ? before.closest('label') : null;

      if (beforeLab) beforeLab.parentNode.insertBefore(wrap, beforeLab);
      else form.appendChild(wrap);
    }
  }

  /* مقدار پیش‌فرض: تاریخ و ساعت سیستم */
  function prefill() {
    try {
      var t = todayJalali();
      if (dateRow) dateRow.set(t);

      var now = new Date();
      var h = document.getElementById('remHour');
      var m = document.getElementById('remMinute');

      if (h && m) {
        h.value = String(now.getHours());
        var mm = Math.floor(now.getMinutes() / 5) * 5;
        m.value = String(mm);
      }
    } catch (e) { }
  }

  var _open = window.openRem;

  window.openRem = function () {
    decorate();

    var out = (typeof _open === 'function') ? _open.apply(null, arguments) : null;

    var r = arguments[0];
    if (r && dateRow) dateRow.set({ jy: r.jy, jm: r.jm, jd: r.jd });
    else prefill();

    if (r) {
      try {
        var h = document.getElementById('remHour');
        var m = document.getElementById('remMinute');
        if (h && m && r.hour != null) {
          h.value = String(r.hour);
          m.value = String(r.minute || 0);
        }
      } catch (e) { }
    }

    return out;
  };

  window.remDateVal = function () {
    try {
      if (dateRow) return dateRow.get();
    } catch (e) { }
    return todayJalali();
  };

  setInterval(function () {
    try {
      var d = document.getElementById('remDlg');
      if (d && d.open) decorate();
    } catch (e) { }
  }, 1200);
})();

/* ================= مرکز خروجی گزارش‌ها ================= */
(function () {
  'use strict';

  var SAVE_DIR = 'Download/MyC';

  function reportText() {
    try {
      if (typeof currentReportText === 'function') return currentReportText();
    } catch (e) { }

    try {
      var t = todayJalali();
      var lines = [];
      var inc = 0, exp = 0;

      (S.d.tx || []).forEach(function (x) {
        var j = d2j(jdnOf(x));
        if (j.jy === t.jy && j.jm === t.jm) {
          if (x.type === 'income') inc += x.amount; else exp += x.amount;
        }
      });

      lines.push('گزارش مالی MyC');
      lines.push('تاریخ: ' + fa(t.jd) + ' ' + MONTHS[t.jm - 1] + ' ' + fa(t.jy));
      lines.push('');
      lines.push('درآمد ماه: ' + money(inc));
      lines.push('هزینهٔ ماه: ' + money(exp));
      lines.push('مانده: ' + money(inc - exp));
      lines.push('');
      lines.push('— چک‌ها —');

      (S.d.cheques || []).forEach(function (c) {
        var j = d2j(jdnOf(c));
        lines.push('· ' + (c.party || '—') + ' | ' + money(c.amount) + ' | ' +
          (c.kind === 'in' ? 'دریافتی' : 'صادره') + ' | ' + fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy));
      });

      lines.push('');
      lines.push('— اقساط —');

      (S.d.loans || []).forEach(function (l) {
        (l.installments || []).forEach(function (it) {
          if (it.paid) return;
          var j = d2j(jdnOf(it));
          lines.push('· ' + (l.title || 'قسط') + ' | ' + money(it.amount) + ' | ' +
            fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy));
        });
      });

      lines.push('');
      lines.push('— طلب و بدهی —');

      (S.d.accounts || []).forEach(function (a) {
        lines.push('· ' + (a.name || '—') + ' | ' + money(a.amount) + ' | ' +
          (a.kind === 'receivable' ? 'طلب' : 'بدهی'));
      });

      lines.push('');
      lines.push('— یادآوری‌ها —');

      (S.d.reminders || []).forEach(function (r) {
        var j = d2j(jdnOf(r));
        lines.push('· ' + (r.title || '—') + ' | ' + fa(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + fa(j.jy));
      });

      lines.push('');
      lines.push('گروه فناوری و امنیت کرانه');

      return lines.join('\n');
    } catch (e) {
      return 'گزارش MyC';
    }
  }

  function fileName(ext) {
    try {
      var t = todayJalali();
      return 'MyC-report-' + t.jy + String(t.jm).padStart(2, '0') + String(t.jd).padStart(2, '0') + '.' + ext;
    } catch (e) {
      return 'MyC-report.' + ext;
    }
  }

  function saveText(name, text) {
    try {
      if (window.AndroidAqsat && AndroidAqsat.saveFile) return AndroidAqsat.saveFile(name, text);
    } catch (e) { }
    return false;
  }

  function saveImage(name, dataUrl) {
    try {
      if (window.AndroidAqsat && AndroidAqsat.saveBase64File) {
        return AndroidAqsat.saveBase64File(dataUrl, name);
      }

      if (window.AndroidAqsat && AndroidAqsat.saveImage) {
        return AndroidAqsat.saveImage(dataUrl, name);
      }
    } catch (e) { }

    return false;
  }

  function successDialog(kind, name, mime) {
    try {
      var dir = SAVE_DIR || 'Download/MyC';
      var full = dir + '/' + name;

      var body = '';
      body += '<div class="bk-file">';
      body += '<div class="bk-row"><span>نوع</span><b>' + kind + '</b></div>';
      body += '<div class="bk-row"><span>نام فایل</span><b dir="ltr">' + name + '</b></div>';
      body += '</div>';
      body += '<div class="bk-path" dir="ltr">' + full + '</div>';
      body += '<p class="lic-hint">برای دیدن فایل، دکمهٔ زیر را بزن.</p>';

      licDialog('فایل ذخیره شد ✅', body, [
        {
          t: 'باز کردن فایل',
          primary: true,
          fn: function () {
            try {
              if (window.AndroidAqsat && AndroidAqsat.openFile) {
                var ok = AndroidAqsat.openFile(name, mime || '');
                if (!ok) toast('برنامه‌ای برای باز کردن این فایل نیست');
              } else {
                toast('باز کردن روی گوشی ممکن است');
              }
            } catch (e) { toast('باز کردن ناموفق'); }
          }
        },
        { t: 'بستن' }
      ]);
    } catch (e) { toast('ذخیره شد: ' + name); }
  }

  function openExportMenu() {
    try {
      document.querySelectorAll('dialog[open]').forEach(function (d) {
        if (d.id && d.id !== 'expMenu') { try { d.close(); } catch (e) { } }
      });
    } catch (e) { }

    var dlg = document.getElementById('expMenu');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'expMenu';
      dlg.className = 'nx-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="nx-band"></div>' +
        '<div class="nx-head">' +
        '  <div class="nx-ico">' +
        '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v12"/><path d="m7 10.5 5 5 5-5"/><path d="M5 20.5h14"/></svg>' +
        '  </div>' +
        '  <h2 class="nx-title">صادر کردن گزارش</h2>' +
        '  <p class="nx-sub">قالب خروجی را انتخاب کن</p>' +
        '</div>' +
        '<div class="nx-opts nx-opts-4">' +
        '  <button type="button" class="nx-opt nx-opt-sm" data-x="img">' +
        '    <span class="nx-ic nx-ic-img"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2.6"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="m4.2 17.4 5.1-5.1a2 2 0 0 1 2.8 0l5.7 5.7"/></svg></span>' +
        '    <b>تصویر</b><i>PNG</i></button>' +
        '  <button type="button" class="nx-opt nx-opt-sm" data-x="pdf">' +
        '    <span class="nx-ic nx-ic-pdf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg></span>' +
        '    <b>PDF</b><i>سند چاپی</i></button>' +
        '  <button type="button" class="nx-opt nx-opt-sm" data-x="docx">' +
        '    <span class="nx-ic nx-ic-docx"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m8.5 12 1.2 5 1.4-3.4 1.4 3.4 1.2-5"/></svg></span>' +
        '    <b>ورد</b><i>DOCX</i></button>' +
        '  <button type="button" class="nx-opt nx-opt-sm" data-x="txt">' +
        '    <span class="nx-ic nx-ic-txt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/></svg></span>' +
        '    <b>متن</b><i>TXT</i></button>' +
        '</div>' +
        '<div class="dact nx-acts">' +
        '  <button type="button" class="block nx-cancel" id="expCancel">انصراف</button>' +
        '</div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#expCancel').addEventListener('click', function () { dlg.close(); });

      dlg.querySelectorAll('.nx-opt').forEach(function (b) {
        b.addEventListener('click', function () {
          var kind = b.getAttribute('data-x');
          try { dlg.close(); } catch (e) { }
          setTimeout(function () { doExport(kind); }, 150);
        });
      });
    }

    dlg.showModal();
  }

  function doExport(kind) {
    if (kind === 'txt') {
      var n1 = fileName('txt');
      var okTxt = saveText(n1, reportText());
      if (okTxt) successDialog('فایل متنی (TXT)', n1, 'text/plain'); else toast('ذخیرهٔ فایل متنی ناموفق بود');
      return;
    }

    if (kind === 'docx') {
      try {
        /* پیام موفقیت فقط پس از ذخیرهٔ واقعی فایل (showWordSaved) نمایش داده می‌شود */
        exportSmartReportDocx();
      } catch (e) { toast('صدور ورد ممکن نشد'); }
      return;
    }

    if (kind === 'img') {
      try {
        var srcCanvas = document.querySelector('#view canvas');
        var canvas = null;

        /* کپی سبک از نمودار با اندازهٔ محدود */
        if (srcCanvas && srcCanvas.width) {
          try {
            var maxW = 1100;
            var k = Math.min(1, maxW / srcCanvas.width);
            canvas = document.createElement('canvas');
            canvas.width = Math.round(srcCanvas.width * k);
            canvas.height = Math.round(srcCanvas.height * k);
            var gc = canvas.getContext('2d');
            gc.fillStyle = '#ffffff';
            gc.fillRect(0, 0, canvas.width, canvas.height);
            gc.drawImage(srcCanvas, 0, 0, canvas.width, canvas.height);
          } catch (e) { canvas = null; }
        }

        /* اگر نموداری نیست، تصویر از متن گزارش ساخته شود */
        if (!canvas) {
          var txt = '';
          try { txt = reportText(); } catch (e) { txt = 'گزارش MyC'; }

          canvas = document.createElement('canvas');
          canvas.width = 900;
          canvas.height = 1400;

          var g2 = canvas.getContext('2d');
          g2.fillStyle = '#ffffff';
          g2.fillRect(0, 0, canvas.width, canvas.height);

          g2.fillStyle = '#4f46e5';
          g2.font = 'bold 34px sans-serif';
          g2.textAlign = 'center';
          g2.fillText('MyC — گزارش', canvas.width / 2, 70);

          g2.fillStyle = '#111827';
          g2.font = '22px sans-serif';
          g2.textAlign = 'right';
          g2.direction = 'rtl';

          var rows = String(txt).split('\n');
          var y = 130;

          for (var ri = 0; ri < rows.length && y < canvas.height - 40; ri++) {
            var line = rows[ri];
            g2.fillText(line.slice(0, 80), canvas.width - 50, y);
            y += 34;
          }
        }

        if (!canvas) { toast('نموداری برای تصویر نیست'); return; }

        var url = canvas.toDataURL('image/jpeg', 0.86);
        var n3 = fileName('png');
        saveImage(n3, url);
        successDialog('تصویر (PNG)', n3, 'image/png');
      } catch (e) { toast('صدور تصویر ممکن نشد'); }
      return;
    }

    if (kind === 'pdf') {
      try {
        if (window.AndroidAqsat && typeof AndroidAqsat.printPdf === 'function') {
          var okPdf = false;
          try { okPdf = AndroidAqsat.printPdf(fileName('pdf')); } catch (e) { okPdf = false; }
          if (okPdf) toast('پنجرهٔ چاپ باز شد — از آنجا PDF بگیر'); else toast('باز کردن پنجرهٔ چاپ ناموفق بود');
        } else {
          toast('این بخش روی گوشی کار می‌کند');
        }
      } catch (e) { toast('صدور PDF ممکن نشد'); }
    }
  }

  /* تغییر دکمهٔ خروجی ورد به «فایل / صادر کردن» + مسیر دائمی */
  function decorateReport() {
    try {
      if (!S || S.tab !== 'report') return;

      var view = document.getElementById('view');
      if (!view) return;

      Array.from(view.querySelectorAll('button')).forEach(function (b) {
        if (b.classList.contains('sr-export')) return;

        var t = (b.textContent || '').trim();
        if (t.indexOf('خروجی') >= 0 || t.indexOf('ورد') >= 0 || t.indexOf('صادر') >= 0) {
          b.textContent = 'فایل / صادر کردن';
          b.classList.add('exp-open');
          if (!b.dataset.exp) {
            b.dataset.exp = '1';
            b.addEventListener('click', function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              openExportMenu();
            }, true);
          }
        }
      });

      /* مسیر ذخیره در پیام صادر کردن نشان داده می‌شود */
    } catch (e) { }
  }

  var _r = window.render;
  if (typeof window.render === 'function') {
    window.render = function () {
      _r.apply(null, arguments);
      decorateReport();
    };
  }

  setInterval(decorateReport, 1500);

  window.mycOpenExportMenu = openExportMenu;
  window.mycReportText = reportText;
})();

/* ================= بازطراحی خروجی خدمات سن ================= */
(function () {
  'use strict';

  function two(n) { return String(n).padStart(2, '0'); }

  function faNum(s) { return String(s).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }

  /* ---------- ساعت پایدار + ثانیهٔ عمر همزمان ---------- */
  function startClock() {
    if (window.__svcTick) { clearInterval(window.__svcTick); window.__svcTick = null; }

    try {
      var dt = svcMode === 'age' ? getDP(document.getElementById('dpBirth')) : getDP(document.getElementById('dpSpecial'));
      var j = jdnOf(dt);
      var g = d2g(j);
      var startMs = new Date(g.gy, g.gm - 1, g.gd, 12, 0, 0).getTime();
      window.__svcStartMs = startMs;
    } catch (e) { window.__svcStartMs = Date.now(); }

    window.__svcTick = setInterval(function () {
      var now = new Date();

      var clk = document.querySelector('#svcClock .clock-now');
      if (clk) clk.textContent = two(now.getHours()) + ':' + two(now.getMinutes()) + ':' + two(now.getSeconds());

      var live = document.querySelector('#svcClock .clock-live');
      if (live) {
        var sec = Math.max(0, Math.floor((Date.now() - window.__svcStartMs) / 1000));
        live.textContent = faNum(sec.toLocaleString('en-US')) + ' ثانیه از عمر';
      }
    }, 1000);
  }

  window.mycSvcClock = startClock;

  /* ---------- ساخت همهٔ طالع‌ها ---------- */
  function buildAstro() {
    try {
      var out = document.getElementById('svcOut');
      if (!out || !out.classList.contains('show')) return;

      /* پاک‌سازی خروجی‌های قبلی طالع */
      out.querySelectorAll('.astro-extra, .name-astro, .astro-extra-t, .astro-hint-mother, .astro-wrap').forEach(function (x) { x.remove(); });

      var dt = svcMode === 'age' ? getDP(document.getElementById('dpBirth')) : getDP(document.getElementById('dpSpecial'));
      var g = d2g(jdnOf(dt));

      var wrap = document.createElement('div');
      wrap.className = 'astro-wrap';

      /* چینی */
      try {
        if (window.mycChineseAnimal) {
          var cn = mycChineseAnimal(g.gy);
          if (cn) {
            var c1 = document.createElement('div');
            c1.className = 'astro-card mini';
            c1.innerHTML = '<div class="astro-mini-h"><span>🐉</span><b>طالع چینی</b><i dir="rtl">' + cn[0] + '</i></div>' +
              '<p class="astro-p">' + cn[1] + '</p>';
            wrap.appendChild(c1);
          }
        }
      } catch (e) { }

      /* سرخپوستی */
      try {
        if (window.mycNativeTotem) {
          var nat = mycNativeTotem(g.gm, g.gd);
          if (nat) {
            var c2 = document.createElement('div');
            c2.className = 'astro-card mini';
            c2.innerHTML = '<div class="astro-mini-h"><span>🪶</span><b>طالع سرخپوستی</b><i>' + nat.name + '</i></div>' +
              '<p class="astro-p">' + nat.d + '</p>';
            wrap.appendChild(c2);
          }
        }
      } catch (e) { }

      /* اسمی (ابجد) */
      var nm = '';
      var mm = '';
      try {
        nm = (document.getElementById('astroName') || {}).value || '';
        mm = (document.getElementById('astroMother') || {}).value || '';
      } catch (e) { }

      nm = String(nm).trim();
      mm = String(mm).trim();

      if (nm && mm) {
        try {
          var r = astroByName(nm, mm);
          if (r) {
            var c3 = document.createElement('div');
            c3.className = 'astro-card mini name-astro';
            c3.innerHTML = '<div class="astro-mini-h"><span>🔮</span><b>طالع اسمی (ابجد)</b><i>' + r.sign.name + '</i></div>' +
              '<p class="astro-p">عدد ابجد نام و نام مادر: <b>' + fa(r.total) + '</b></p>' +
              '<p class="astro-p">' + r.sign.p1 + '</p>' +
              '<p class="astro-p">' + r.sign.p2 + '</p>';
            wrap.appendChild(c3);
          }
        } catch (e) { }
      } else {
        var hint = document.createElement('div');
        hint.className = 'astro-hint-mother';
        hint.innerHTML = '<b>طالع اسمی (ابجد)</b><span>برای محاسبهٔ طالع اسمی، نام مادر را هم وارد کن.</span>';
        wrap.appendChild(hint);
      }

      out.appendChild(wrap);
    } catch (e) { }
  }

  window.mycBuildAstro = buildAstro;

  /* ---------- اجرا پس از هر محاسبه ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || t.id !== 'svcCalc') return;

    setTimeout(function () {
      var out = document.getElementById('svcOut');
      if (!out) return;

      /* حذف کارت ساعت قدیمی و ساخت کارت تازه و پایدار */
      var old = document.getElementById('svcClock');
      if (old) old.remove();

      var clock = document.createElement('div');
      clock.id = 'svcClock';
      clock.className = 'svc-clock';
      clock.innerHTML =
        '<div class="clock-big"><span class="clock-now">' + two(new Date().getHours()) + ':' + two(new Date().getMinutes()) + ':' + two(new Date().getSeconds()) + '</span></div>' +
        '<div class="clock-live">—</div>';

      out.insertBefore(clock, out.firstChild);

      startClock();
      buildAstro();
      setTimeout(buildAstro, 500);
      setTimeout(startClock, 500);
      setTimeout(function () { try { window.mycSvcActions(); } catch (e) { } }, 560);
    }, 500);
  });

  var svc = document.getElementById('svcDlg');
  if (svc) svc.addEventListener('close', function () {
    if (window.__svcTick) { clearInterval(window.__svcTick); window.__svcTick = null; }
  });
})();

/* دکمهٔ بستن وسط و فلش بازگشت در نتیجهٔ خدمات */
function svcResultActions() {
  try {
    var out = document.getElementById('svcOut');
    if (!out) return;

    var old = out.querySelector('.svc-actions');
    if (old) old.remove();

    var box = document.createElement('div');
    box.className = 'svc-actions';

    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'svc-back';
    back.setAttribute('aria-label', 'بازگشت');
    back.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg>';
    back.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      try {
        if (window.__svcTick) { clearInterval(window.__svcTick); window.__svcTick = null; }
        out.textContent = '';
        out.classList.remove('show');
      } catch (e) { }
    });

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'svc-close-btn';
    close.textContent = 'بستن';
    close.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      try { document.getElementById('svcDlg').close(); } catch (e) { }
    });

    box.appendChild(back);
    box.appendChild(close);
    out.appendChild(box);
  } catch (e) { }
}

window.mycSvcActions = svcResultActions;
/* ================= استخاره ================= */
(function () {
  'use strict';

  var NA = [
    'خوب است؛ در آن کار خیر و برکت است. توکل کن و پیش برو.',
    'نیکوست؛ گشایشی در آن است، ولی شکیبایی و راستگویی را از دست نده.',
    'میانه است؛ نه به‌سرعت و نه با تردید؛ با مشورت و احتیاط پیش برو.',
    'میانه‌رو است؛ در آن سود و زیان هر دو هست. با تدبیر و صبر آغاز کن.',
    'به‌ظاهر سخت است، ولی در پایان گشایشی دارد. با توکل ادامه بده.',
    'خوب است و پایانی نیکو دارد؛ اگر در آن راست باشی، به خیر می‌رسی.'
  ];

  var BAD = [
    'به‌صلاح نیست؛ در آن کار شتاب مکن و از آن دست بکش.',
    'در آن کار خیری نیست؛ صبر کن تا وقت دیگر یا شرایط بهتر.',
    'نیک نیست؛ مشورت و تأمل بیشتر لازم است.'
  ];

  var GOOD = [
    'خوب و مبارک است؛ در آن گشایش و خیر است. با نام خدا آغاز کن.',
    'نیکوست و به خیر می‌انجامد؛ با توکل و پشتکار پیش برو.',
    'پسندیده است؛ در آن برکت است. با نیت خالص اقدام کن.'
  ];

  var MID = [
    'میانه است؛ با مشورت و احتیاط پیش برو.',
    'میان خوب و بد است؛ در آن تعجیل مکن و با تدبیر حرکت کن.',
    'نه خوب و نه بد؛ شرایط را بسنج و بعد تصمیم بگیر.'
  ];

  var QGOOD = ['رحمت', 'فضل', 'مغفرت', 'توبه', 'هدایت', 'نور', 'برکت', 'رزق', 'صبر', 'تقوا', 'ایمان', 'صلح', 'خیر', 'نصر', 'فتح', 'رحیم', 'غفور', 'ودود', 'رزاق'];
  var QBAD = ['عذاب', 'لعنت', 'جهنم', 'خسر', 'ضلال', 'غضب', 'کفر', 'نار', 'هلاک', 'لعنه', 'سلاسل', 'آتش', 'نفق', 'تخریب'];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function quranIstikhara() {
    var data = window.QURAN_DATA || [];
    if (!data.length) return { header: 'قرآن کریم', text: 'آیه‌ای در دسترس نیست.', verdict: 'میانه است.' };

    var i = Math.floor(Math.random() * data.length);
    var item = data[i];

    var fa = (item.fa || '') + ' ' + (item.ar || '');
    var good = QGOOD.filter(function (w) { return fa.indexOf(w) >= 0; }).length;
    var bad = QBAD.filter(function (w) { return fa.indexOf(w) >= 0; }).length;

    var verdict;
    if (good > bad) verdict = 'خوب است. ' + pick(GOOD);
    else if (bad > good) verdict = 'نیک نیست. ' + pick(BAD);
    else verdict = pick(MID);

    return {
      header: item.s + ' — آیهٔ ' + item.n,
      ar: item.ar || '',
      text: item.fa || '',
      verdict: verdict
    };
  }

  function tasbihIstikhara() {
    var r = Math.floor(Math.random() * 3);
    if (r === 0) return { header: 'استخاره با تسبیح', verdict: 'خوب است. ' + pick(GOOD), mark: 'good' };
    if (r === 1) return { header: 'استخاره با تسبیح', verdict: 'میانه است. ' + pick(MID), mark: 'mid' };
    return { header: 'استخاره با تسبیح', verdict: 'به‌صلاح نیست. ' + pick(BAD), mark: 'bad' };
  }

  function buildDialog() {
    var d = document.getElementById('nasibDlg');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'nasibDlg';
    d.className = 'nasib-dlg';
    d.innerHTML =
      '<form method="dialog">' +
      '<div class="ns-head"><div class="ns-ico">✦</div><h2 class="ns-title">استخاره</h2></div>' +

      '<div class="ns-body" id="nsBody">' +
      '  <p class="ns-p">استخاره، دل سپردن به خدا در کارهایِ سرگردان است. در روایات، پیامبر (ص) و امامان (ع) اصحاب را به استخاره در کارهای مهم سفارش کرده‌اند و آن را «تسلیمِ خیر به خدای دانا» دانسته‌اند.</p>' +
      '  <p class="ns-p">استخاره جای اندیشه و مشورت را نمی‌گیرد؛ پس از سنجش و مشورت، برای آرامشِ دل و پیدا کردن راهِ خیر انجام می‌شود.</p>' +

      '  <div class="ns-grid">' +
      '    <button type="button" class="ns-tile" data-x="quran"><span class="ns-tile-ico">📖</span><b>استخاره با قرآن</b><i>باز کردن قرآن و خواندن آیه</i></button>' +
      '    <button type="button" class="ns-tile" data-x="tasbih"><span class="ns-tile-ico">📿</span><b>استخاره با تسبیح</b><i>شمارش دانه‌ها و نتیجه</i></button>' +
      '  </div>' +

      '  <div class="ns-adab" id="nsAdab" style="display:none">' +
      '    <div class="ns-adab-t">آداب کوتاه</div>' +
      '    <ul>' +
      '      <li>نیت کن: موضوع را روشن و دقیق در دل بگذران.</li>' +
      '      <li>با وضو باش و نام خدا را بر زبان آر.</li>' +
      '      <li>دل را از هوس خالی کن و خیر را از خدا بخواه.</li>' +
      '      <li>پس از نتیجه، به آن تنش نزن؛ تصمیم نهایی با اندیشه و مشورت است.</li>' +
      '    </ul>' +
      '    <button type="button" class="ns-go" id="nsGo">نیت کردم، استخاره بگیر</button>' +
      '  </div>' +

      '  <div class="ns-result" id="nsResult" style="display:none"></div>' +
      '</div>' +

      '<div class="dact"><button type="button" class="primary" id="nsClose">بستن</button></div>' +
      '</form>';

    document.body.appendChild(d);
    d.querySelector('#nsClose').addEventListener('click', function () { d.close(); });

    /* فلش بازگشت: مرحلهٔ قبل، و در مرحلهٔ اول بستن */
    var nsBack = document.createElement('button');
    nsBack.type = 'button';
    nsBack.className = 'ns-back';
    nsBack.setAttribute('aria-label', 'بازگشت');
    nsBack.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg>';

    nsBack.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();

      var adabEl = d.querySelector('#nsAdab');
      var resEl = d.querySelector('#nsResult');

      var inStep = (adabEl && adabEl.style.display !== 'none') || (resEl && resEl.style.display !== 'none');

      if (inStep) {
        if (adabEl) adabEl.style.display = 'none';
        if (resEl) resEl.style.display = 'none';
        d.querySelectorAll('.ns-tile').forEach(function (x) { x.classList.remove('on'); });

        var go = d.querySelector('#nsGo');
        if (go) { go.disabled = false; go.textContent = 'نیت کردم، استخاره بگیر'; }
      } else {
        d.close();
      }
    });

    var dact = d.querySelector('.dact');
    if (dact) dact.insertBefore(nsBack, dact.firstChild);
    else d.querySelector('form').appendChild(nsBack);

    var mode = 'quran';

    d.querySelectorAll('.ns-tile').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.x;

        d.querySelectorAll('.ns-tile').forEach(function (x) { x.classList.toggle('on', x === b); });

        var adab = d.querySelector('#nsAdab');
        adab.style.display = '';
        adab.scrollIntoView({ block: 'nearest' });

        d.querySelector('#nsResult').style.display = 'none';
      });
    });

    d.querySelector('#nsGo').addEventListener('click', function () {
      var btn = d.querySelector('#nsGo');
      var res = d.querySelector('#nsResult');

      btn.disabled = true;
      btn.textContent = 'لحظه‌ای صبر کن…';

      res.style.display = 'none';

      setTimeout(function () {
        var out = (mode === 'tasbih') ? tasbihIstikhara() : quranIstikhara();
        var cls = 'mid';
        var v = out.verdict || '';
        if (v.indexOf('خوب') >= 0 || v.indexOf('نیک') >= 0 || v.indexOf('مبارک') >= 0) cls = 'good';
        else if (v.indexOf('به‌صلاح نیست') >= 0 || v.indexOf('نیک نیست') >= 0 || v.indexOf('خیری نیست') >= 0) cls = 'bad';

        res.className = 'ns-result show ' + cls;
        res.innerHTML =
          '<div class="ns-res-h">' + (out.header || '') + '</div>' +
          (out.ar ? '<div class="ns-ar" dir="rtl">' + out.ar + '</div>' : '') +
          (out.text ? '<div class="ns-fa">' + out.text + '</div>' : '') +
          '<div class="ns-verdict">' + out.verdict + '</div>' +
          '<div class="ns-note">تصمیم نهایی را با اندیشه، مشورت و توکل بگیر.</div>';

        res.style.display = '';
        res.scrollIntoView({ block: 'nearest' });

        btn.disabled = false;
        btn.textContent = 'استخارهٔ دیگر';
      }, 1600);
    });

    return d;
  }

  window.mycOpenIstikhara = function () {
    var d = buildDialog();
    d.querySelector('#nsAdab').style.display = 'none';
    d.querySelector('#nsResult').style.display = 'none';
    if (!d.open) d.showModal();
  };
})();

/* ================= فلش بازگشت سراسری ================= */
(function () {
  'use strict';

  var INTERNAL = ['svcDlg', 'nasibDlg', 'settingsDlg', 'expShield'];

  function dlgOpen(id) {
    var d = document.getElementById(id);
    if (!d) return false;
    if (id === 'expShield') return !!d;
    return !!d.open;
  }

  function needBack() {
    /* اگر پنجره‌ای باز است که فلش داخلی دارد → فلش سراسری لازم نیست */
    for (var i = 0; i < INTERNAL.length; i++) {
      if (dlgOpen(INTERNAL[i])) return false;
    }

    /* پنجره‌ای باز است؟ */
    var any = document.querySelector('dialog[open]');
    if (any) return true;

    /* تب غیر خانه؟ */
    try { if (S && S.tab && S.tab !== 'home') return true; } catch (e) { }

    return false;
  }

  function goBack() {
    try {
      /* ۱) بستن بالاترین پنجره */
      var dialogs = Array.from(document.querySelectorAll('dialog[open]'));
      if (dialogs.length) {
        var top = dialogs[dialogs.length - 1];
        try { top.close(); } catch (e) { }
        if (top.id === 'settingsDlg') { try { S.tab = 'home'; render(); } catch (e) { } }
        return;
      }

      /* ۲) ادیتور */
      var ed = document.getElementById('editor');
      if (ed && !ed.classList.contains('hide')) {
        try { closeEditor(); } catch (e) { try { ed.classList.add('hide'); } catch (e2) { } }
        return;
      }

      /* ۳) بازگشت به خانه */
      if (S && S.tab && S.tab !== 'home') {
        S.tab = 'home';
        try { S.detailLoan = null; } catch (e) { }
        render();
      }
    } catch (e) { }
  }

  function make() {
    var b = document.getElementById('globalBack');
    if (b) return b;

    b = document.createElement('button');
    b.id = 'globalBack';
    b.type = 'button';
    b.className = 'global-back';
    b.setAttribute('aria-label', 'بازگشت');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg>';

    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      goBack();
    });

    document.body.appendChild(b);
    return b;
  }

  function sync() {
    try {
      var b = make();
      b.style.display = needBack() ? '' : 'none';
    } catch (e) { }
  }

  window.mycGlobalBack = goBack;

  var _r = window.render;
  if (typeof _r === 'function') {
    window.render = function () { _r.apply(null, arguments); setTimeout(sync, 60); };
  }

  setInterval(sync, 900);
  setTimeout(sync, 1600);
})();

/* ================= صفحه از قرآن ================= */
(function () {
  'use strict';

  var state = {
    idx: 0,
    mode: 'both',      /* arabic | farsi | both */
    font: 'vazir',     /* vazir | nastaliq | kufi */
    size: 22,
    ink: '#1f2937',
    bg: '#fbfaf5',
    random: false
  };

  var SHIFA = 'وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِلْمُؤْمِنِينَ';
  var SHIFA_FA = 'و از قرآن، آنچه را که برای مؤمنان شفا و رحمت است، نازل می‌کنیم.';

  function data() { return window.QURAN_DATA || []; }

  var INKS = ['#1f2937', '#7c2d12', '#134e4a', '#3b0764', '#0f172a'];
  var BGS = ['#fbfaf5', '#fff7ed', '#ecfdf5', '#f5f3ff', '#0f172a'];

  function build() {
    var d = document.getElementById('ayahPage');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'ayahPage';
    d.className = 'ayah-page';

    d.innerHTML =
      '<form method="dialog">' +
      '<div class="ap-head">' +
      '  <div class="ap-shifa" dir="rtl">' + SHIFA + '</div>' +
      '  <div class="ap-shifa-fa">' + SHIFA_FA + '</div>' +
      '</div>' +

      '<div class="ap-tools">' +
      '  <div class="seg ap-mode">' +
      '    <button type="button" data-m="arabic">عربی</button>' +
      '    <button type="button" data-m="farsi">فارسی</button>' +
      '    <button type="button" data-m="both" class="on">عربی + فارسی</button>' +
      '  </div>' +
      '  <div class="ap-row">' +
      '    <select id="apFont" class="ap-sel">' +
      '      <option value="vazir">فونت وزیر</option>' +
      '      <option value="nastaliq">فونت نستعلیق</option>' +
      '      <option value="kufi">فونت کوفی</option>' +
      '    </select>' +
      '    <select id="apSize" class="ap-sel">' +
      '      <option value="18">کوچک</option>' +
      '      <option value="22" selected>متوسط</option>' +
      '      <option value="28">بزرگ</option>' +
      '      <option value="34">خیلی بزرگ</option>' +
      '    </select>' +
      '  </div>' +
      '  <div class="ap-row" id="apInk"></div>' +
      '  <div class="ap-row" id="apBg"></div>' +
      '</div>' +

      '<div class="ap-paper" id="apPaper">' +
      '  <div class="ap-meta" id="apMeta"></div>' +
      '  <div class="ap-ar" id="apAr" dir="rtl"></div>' +
      '  <div class="ap-fa" id="apFa"></div>' +
      '</div>' +

      '<label class="chk ap-rand"><input type="checkbox" id="apRandom"> نمایش تصادفی (در غیر این صورت به ترتیب)</label>' +

      '<div class="ap-actions">' +
      '  <button type="button" class="ap-back" id="apBack" aria-label="بازگشت"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg></button>' +
      '  <button type="button" class="ap-study" id="apStudy">مطالعه</button>' +
      '  <button type="button" class="ap-next" id="apNext">آیهٔ بعد</button>' +
      '  <button type="button" class="ap-close" id="apClose">بستن</button>' +
      '</div>' +
      '</form>';

    document.body.appendChild(d);

    /* رنگ‌ها */
    var inkBox = d.querySelector('#apInk');
    INKS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ap-dot' + (i === 0 ? ' on' : '');
      b.style.background = c;
      b.dataset.c = c;
      b.addEventListener('click', function () {
        state.ink = c;
        inkBox.querySelectorAll('.ap-dot').forEach(function (x) { x.classList.toggle('on', x === b); });
        paint();
      });
      inkBox.appendChild(b);
    });

    var bgBox = d.querySelector('#apBg');
    BGS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ap-dot sq' + (i === 0 ? ' on' : '');
      b.style.background = c;
      b.dataset.c = c;
      b.addEventListener('click', function () {
        state.bg = c;
        bgBox.querySelectorAll('.ap-dot').forEach(function (x) { x.classList.toggle('on', x === b); });
        paint();
      });
      bgBox.appendChild(b);
    });

    d.querySelectorAll('.ap-mode button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.mode = b.dataset.m;
        d.querySelectorAll('.ap-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
        paint();
      });
    });

    d.querySelector('#apFont').addEventListener('change', function (e) { state.font = e.target.value; paint(); });
    d.querySelector('#apSize').addEventListener('change', function (e) { state.size = Number(e.target.value); paint(); });
    d.querySelector('#apRandom').addEventListener('change', function (e) { state.random = e.target.checked; });

    d.querySelector('#apNext').addEventListener('click', function () { next(); });

    d.querySelector('#apStudy').addEventListener('click', function () {
      d.classList.toggle('reading');
      var on = d.classList.contains('reading');
      d.querySelector('#apStudy').textContent = on ? 'خروج از مطالعه' : 'مطالعه';
      try { d.scrollTop = 0; } catch (e) { }
    });
    d.querySelector('#apClose').addEventListener('click', function () { d.close(); });
    d.querySelector('#apBack').addEventListener('click', function () {
      try { d.close(); } catch (e) { }
    });

    return d;
  }

  function next() {
    var list = data();
    if (!list.length) return;

    if (state.random) {
      state.idx = Math.floor(Math.random() * list.length);
    } else {
      state.idx = (state.idx + 1) % list.length;
    }

    paint();
  }

  function paint() {
    var d = document.getElementById('ayahPage');
    var list = data();
    if (!d) return;

    var item = list[state.idx] || { s: '', n: '', ar: SHIFA, fa: SHIFA_FA };

    var paper = d.querySelector('#apPaper');
    paper.style.background = state.bg;
    paper.style.color = state.ink;

    var dark = (state.bg === '#0f172a');
    paper.classList.toggle('dark', dark);

    d.querySelector('#apMeta').textContent = (item.s || '') + (item.n ? (' — آیهٔ ' + item.n) : '');

    var ar = d.querySelector('#apAr');
    var fa = d.querySelector('#apFa');

    ar.style.display = (state.mode === 'farsi') ? 'none' : '';
    fa.style.display = (state.mode === 'arabic') ? 'none' : '';

    ar.textContent = item.ar || '';
    fa.textContent = item.fa || '';

    ar.style.fontSize = state.size + 'px';
    ar.style.fontFamily = (state.font === 'nastaliq')
      ? 'Tahoma, "Iranian Sans", serif'
      : (state.font === 'kufi' ? 'Tahoma, Arial, sans-serif' : 'inherit');

    ar.style.fontWeight = (state.font === 'kufi') ? '700' : '500';
    ar.style.lineHeight = (state.size + 14) + 'px';

    fa.style.fontSize = Math.max(11, Math.round(state.size * 0.55)) + 'px';
    fa.style.lineHeight = (Math.max(11, Math.round(state.size * 0.55)) + 9) + 'px';

    ar.style.color = state.ink;
    fa.style.color = state.ink;
    fa.style.opacity = '.9';
    d.querySelector('#apMeta').style.color = state.ink;
    d.querySelector('#apMeta').style.opacity = '.7';
  }

  window.mycOpenAyah = function () {
    var d = build();
    paint();
    if (!d.open) d.showModal();
  };
})();

/* ================= صفحهٔ قرآن (نسخهٔ صفحه‌ای) ================= */
(function () {
  'use strict';

  var st = {
    page: 0,
    per: 6,
    mode: 'both',
    font: 'vazir',
    size: 22,
    ink: '#111827',
    bg: '#ffffff',
    harakat: '#dc2626',
    random: false
  };

  var INKS = ['#111827', '#ffffff', '#facc15', '#22c55e', '#3b82f6', '#ef4444', '#1e3a8a', '#7c2d12', '#134e4a', '#7e22ce'];
  var BGS = ['#ffffff', '#fbfaf5', '#fff7ed', '#ecfdf5', '#f5f3ff', '#0f172a', '#fef9c3', '#e0f2fe', '#fce7f3', '#1e293b'];
  var HAR = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#db2777', '#7e22ce', '#111827', '#ffffff', '#0f766e', '#c2410c'];

  var SHIFA = 'وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِلْمُؤْمِنِينَ';
  var SHIFA_FA = 'و از قرآن، آنچه را که برای مؤمنان شفا و رحمت است، نازل می‌کنیم.';

  function list() { return window.QURAN_DATA || []; }

  function withHarakatColor(txt, color) {
    var out = '';
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/.test(ch)) {
        out += '<span class="har" style="color:' + color + '">' + ch + '</span>';
      } else {
        out += (ch === '<' ? '&lt;' : (ch === '>' ? '&gt;' : ch));
      }
    }
    return out;
  }

  function build() {
    var d = document.getElementById('ayahPage2');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'ayahPage2';
    d.className = 'ayah-page ayah2';

    d.innerHTML =
      '<form method="dialog">' +
      '<div class="ap-head">' +
      '  <div class="ap-shifa" dir="rtl">' + SHIFA + '</div>' +
      '  <div class="ap-shifa-fa">' + SHIFA_FA + '</div>' +
      '</div>' +

      '<div class="ap-tools">' +
      '  <div class="seg ap-mode">' +
      '    <button type="button" data-m="arabic">عربی</button>' +
      '    <button type="button" data-m="farsi">فارسی</button>' +
      '    <button type="button" data-m="both" class="on">عربی + فارسی</button>' +
      '  </div>' +

      '  <div class="ap-row">' +
      '    <select id="apFont2" class="ap-sel">' +
      '      <option value="vazir">فونت وزیر</option>' +
      '      <option value="nastaliq">فونت نستعلیق</option>' +
      '      <option value="kufi">فونت کوفی</option>' +
      '      <option value="naskh">نسخ</option>' +
      '      <option value="tahriri">تحریری</option>' +
      '      <option value="bold">درشت (خوانا)</option>' +
      '    </select>' +
      '    <select id="apSize2" class="ap-sel">' +
      '      <option value="18">کوچک</option>' +
      '      <option value="22" selected>متوسط</option>' +
      '      <option value="27">بزرگ</option>' +
      '      <option value="32">خیلی بزرگ</option>' +
      '    </select>' +
      '  </div>' +

      '  <div class="ap-row ap-colors">' +
      '    <div class="ap-cgroup"><span>متن</span><div id="apInk2" class="ap-dots"></div></div>' +
      '    <div class="ap-cgroup"><span>زمینه</span><div id="apBg2" class="ap-dots"></div></div>' +
      '    <div class="ap-cgroup"><span>اعراب</span><div id="apHar2" class="ap-dots"></div></div>' +
      '  </div>' +
      '</div>' +

      '<div class="ap-paper" id="apPaper2">' +
      '  <div class="ap-meta" id="apMeta2"></div>' +
      '  <div id="apBody2"></div>' +
      '</div>' +

      '<label class="chk ap-rand"><input type="checkbox" id="apRandom2"> صفحهٔ تصادفی (در غیر این صورت به ترتیب)</label>' +

      '<div class="ap-actions">' +
      '  <button type="button" class="ap-back" id="apBack2" aria-label="بازگشت"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4 L6 12 L16 20 Z" fill="currentColor"/></svg></button>' +
      '  <button type="button" class="ap-study" id="apStudy2">مطالعه</button>' +
      '  <button type="button" class="ap-next" id="apNext2">صفحهٔ بعد</button>' +
      '  <button type="button" class="ap-close" id="apClose2">بستن</button>' +
      '</div>' +
      '</form>';

    document.body.appendChild(d);

    function dots(host, arr, key) {
      arr.forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ap-dot sq' + (i === 0 ? ' on' : '');
        b.style.background = c;
        b.addEventListener('click', function () {
          st[key] = c;
          host.querySelectorAll('.ap-dot').forEach(function (x) { x.classList.toggle('on', x === b); });
          paint();
        });
        host.appendChild(b);
      });
    }

    dots(d.querySelector('#apInk2'), INKS, 'ink');
    dots(d.querySelector('#apBg2'), BGS, 'bg');
    dots(d.querySelector('#apHar2'), HAR, 'harakat');

    d.querySelectorAll('.ap-mode button').forEach(function (b) {
      b.addEventListener('click', function () {
        st.mode = b.dataset.m;
        d.querySelectorAll('.ap-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
        paint();
      });
    });

    d.querySelector('#apFont2').addEventListener('change', function (e) { st.font = e.target.value; paint(); });
    d.querySelector('#apSize2').addEventListener('change', function (e) { st.size = Number(e.target.value); paint(); });
    d.querySelector('#apRandom2').addEventListener('change', function (e) { st.random = e.target.checked; });

    d.querySelector('#apNext2').addEventListener('click', function () { next(); });
    d.querySelector('#apClose2').addEventListener('click', function () { d.close(); });
    d.querySelector('#apBack2').addEventListener('click', function () { try { d.close(); } catch (e) { } });

    d.querySelector('#apStudy2').addEventListener('click', function () {
      d.classList.toggle('reading');
      d.querySelector('#apStudy2').textContent = d.classList.contains('reading') ? 'خروج از مطالعه' : 'مطالعه';
      try { d.scrollTop = 0; } catch (e) { }
    });

    return d;
  }

  function pageCount() {
    var n = list().length;
    return Math.max(1, Math.ceil(n / st.per));
  }

  function next() {
    if (st.random) st.page = Math.floor(Math.random() * pageCount());
    else st.page = (st.page + 1) % pageCount();
    paint();
  }

  function paint() {
    var d = document.getElementById('ayahPage2');
    if (!d) return;

    var all = list();
    var start = st.page * st.per;
    var slice = all.slice(start, start + st.per);

    var paper = d.querySelector('#apPaper2');
    paper.style.background = st.bg;
    paper.classList.toggle('dark', st.bg === '#0f172a');

    var meta = d.querySelector('#apMeta2');
    meta.style.color = st.ink;

    if (slice.length) {
      meta.textContent = (slice[0].s || '') + ' — صفحهٔ ' + (st.page + 1) + ' از ' + pageCount();
    } else {
      meta.textContent = 'قرآن کریم';
    }

    var body = d.querySelector('#apBody2');
    body.textContent = '';

    var fs = st.size;
    var FF = {
      vazir: 'inherit',
      nastaliq: '"IranNastaliq", "Noto Nastaliq Urdu", Tahoma, serif',
      kufi: '"Kufi", Tahoma, Arial, sans-serif',
      naskh: '"Noto Naskh Arabic", "Traditional Arabic", Tahoma, serif',
      tahriri: '"Aref Ruqaa", "Scheherazade New", Tahoma, serif',
      bold: 'Tahoma, Arial, sans-serif'
    };
    var ff = FF[st.font] || 'inherit';

    slice.forEach(function (item) {
      var block = document.createElement('div');
      block.className = 'ap-ayah';

      if (st.mode !== 'farsi') {
        var ar = document.createElement('div');
        ar.className = 'ap-ar';
        ar.dir = 'rtl';
        ar.style.fontSize = fs + 'px';
        ar.style.lineHeight = (fs + 16) + 'px';
        ar.style.fontFamily = ff;
        ar.style.fontWeight = (st.font === 'kufi') ? '700' : '500';
        ar.innerHTML = withHarakatColor(item.ar || '', st.harakat) +
          '<span class="ap-num" style="color:' + st.harakat + '">﴿' + String(item.n).replace(/\d/g, function (q) { return '۰۱۲۳۴۵۶۷۸۹'[+q]; }) + '﴾</span>';
        block.appendChild(ar);
      }

      if (st.mode !== 'arabic') {
        var fa = document.createElement('div');
        fa.className = 'ap-fa';
        fa.style.fontSize = Math.max(11, Math.round(fs * 0.56)) + 'px';
        fa.style.lineHeight = (Math.max(11, Math.round(fs * 0.56)) + 9) + 'px';
        fa.style.color = st.ink;
        fa.textContent = item.fa || '';
        block.appendChild(fa);
      }

      body.appendChild(block);
    });

    paper.style.color = st.ink;
  }

  window.mycOpenAyah = function () {
    var d = build();
    paint();
    if (!d.open) d.showModal();
  };
})();

/* ================= جستجو و انتخاب در صفحهٔ قرآن ================= */
(function () {
  'use strict';

  function list() { return window.QURAN_DATA || []; }

  function surahs() {
    var m = new Map();
    list().forEach(function (x) {
      if (!m.has(x.s)) m.set(x.s, []);
      m.get(x.s).push(x);
    });
    return Array.from(m.entries());
  }

  function norm(t) {
    return String(t || '')
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[يى]/g, 'ی')
      .replace(/ة/g, 'ه')
      .replace(/ک/g, 'ک')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildPanel(d) {
    if (d.querySelector('.aq-searchbar')) return;

    var box = document.createElement('div');
    box.className = 'aq-searchbar';

    box.innerHTML =
      '<div class="aq-row aq-scope-row">' +
      '  <select id="aqScope" class="ap-sel">' +
      '    <option value="both" selected>هر دو (عربی + فارسی)</option>' +
      '    <option value="ar">متن عربی</option>' +
      '    <option value="fa">ترجمهٔ فارسی</option>' +
      '  </select>' +
      '</div>' +
      '<div class="aq-row">' +
      '  <input id="aqInput" type="search" placeholder="جستجوی کلمه در قرآن…" autocomplete="off">' +
      '</div>' +
      '<div class="aq-row">' +
      '  <select id="aqSura" class="ap-sel"></select>' +
      '  <select id="aqAyah" class="ap-sel"></select>' +
      '</div>' +
      '<div id="aqResults" class="aq-results"></div>';

    var tools = d.querySelector('.ap-tools');
    if (tools) tools.insertBefore(box, tools.firstChild);
    else d.querySelector('form').insertBefore(box, d.querySelector('.ap-paper'));

    /* سوره‌ها */
    var sura = box.querySelector('#aqSura');
    var ayah = box.querySelector('#aqAyah');

    var su = surahs();

    sura.innerHTML = '<option value="">همهٔ سوره‌ها</option>';
    su.forEach(function (pair, i) {
      var o = document.createElement('option');
      o.value = pair[0];
      o.textContent = pair[0].replace('سُورَةُ ', '') + ' (' + pair[1].length + ')';
      sura.appendChild(o);
    });

    function fillAyah() {
      var s = sura.value;
      ayah.innerHTML = '<option value="">همهٔ آیه‌ها</option>';

      var rows = s ? list().filter(function (x) { return x.s === s; }) : [];

      rows.forEach(function (x) {
        var o = document.createElement('option');
        o.value = String(x.n);
        o.textContent = 'آیهٔ ' + x.n;
        ayah.appendChild(o);
      });
    }

    fillAyah();
    sura.addEventListener('change', function () { fillAyah(); render(); });

    var input = box.querySelector('#aqInput');
    var results = box.querySelector('#aqResults');

    var timer = null;

    input.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(render, 140);
    });

    /* ---------- هایلایت عبارت جست‌وجو ---------- */
    function normCharOf(ch) {
      var code = ch.charCodeAt(0);
      if (code >= 0x064B && code <= 0x0652) return '';
      if (code === 0x0670 || (code >= 0x06D6 && code <= 0x06ED) || code === 0x0640) return '';
      if ('أإآٱ'.indexOf(ch) >= 0) return 'ا';
      if (ch === 'ي' || ch === 'ى') return 'ی';
      if (ch === 'ة') return 'ه';
      if (ch === 'ؤ') return 'و';
      if (ch === 'ئ') return 'ی';
      return ch;
    }

    function markHtml(text, query) {
      try {
        var q = (window.MYC_QURAN_SEARCH ? MYC_QURAN_SEARCH.normalize(query) : query) || '';
        q = q.replace(/\s+/g, ' ').trim();
        if (!q) return esc(text);

        var src = String(text || '');
        var norm = '', map = [];
        for (var i = 0; i < src.length; i++) {
          var c = normCharOf(src[i]);
          if (!c) continue;
          if (c === ' ' && norm.slice(-1) === ' ') continue;
          norm += c;
          map.push(i);
        }

        var ranges = [];
        var idx = 0;
        while ((idx = norm.indexOf(q, idx)) >= 0) {
          var a = map[idx];
          var b = map[idx + q.length - 1];
          if (a != null && b != null) ranges.push([a, b + 1]);
          idx += q.length;
        }
        if (!ranges.length) return esc(src);

        var html = '', pos = 0;
        ranges.forEach(function (r) {
          if (r[0] < pos) return;
          html += esc(src.slice(pos, r[0])) + '<mark class="q-hit">' + esc(src.slice(r[0], r[1])) + '</mark>';
          pos = r[1];
        });
        html += esc(src.slice(pos));
        return html;
      } catch (e) { return esc(text); }
    }

    /* ---------- نمایش آیه در پنجرهٔ مستقل (بازگشت = همان نتایج) ---------- */
    function jump(item) {
      try {
        var all = list();
        var found = null, idx = -1;
        for (var i = 0; i < all.length; i++) {
          if (all[i].s === item.s && Number(all[i].n) === Number(item.n)) { found = all[i]; idx = i; break; }
        }
        if (!found) return;

        var per = 6;
        var page = Math.floor(idx / per);
        var pageRows = all.slice(page * per, page * per + per);

        var scopeEl2 = box.querySelector('#aqScope');
        var scope2 = scopeEl2 ? scopeEl2.value : 'both';
        var qraw = input.value.trim();

        var dlg = document.getElementById('qAyahDlg');
        if (!dlg) {
          dlg = document.createElement('dialog');
          dlg.id = 'qAyahDlg';
          dlg.className = 'qa-ayah-dlg';
          dlg.setAttribute('data-own-back', '1');
          dlg.innerHTML =
            '<form method="dialog">' +
            '  <div class="qav-head"><b id="qavTitle"></b><button type="button" class="qav-x" id="qavX">✕</button></div>' +
            '  <div class="qav-sub" id="qavSub"></div>' +
            '  <div class="qav-body" id="qavBody"></div>' +
            '  <div class="qav-foot"><button type="button" class="qav-close" id="qavClose">بستن و بازگشت به نتایج</button></div>' +
            '</form>';
          document.body.appendChild(dlg);
          dlg.querySelector('#qavX').onclick = function () { try { dlg.close(); } catch (e) { } };
          dlg.querySelector('#qavClose').onclick = function () { try { dlg.close(); } catch (e) { } };
        }

        dlg.querySelector('#qavTitle').textContent = String(found.s).replace('سُورَةُ ', '');
        dlg.querySelector('#qavSub').textContent = 'صفحهٔ ' + fa(page + 1) + ' از ' + fa(Math.ceil(all.length / per)) +
          ' · آیهٔ ' + fa(found.n) + (qraw ? ' · جست‌وجو: «' + qraw + '»' : '');

        var body = dlg.querySelector('#qavBody');
        body.textContent = '';

        pageRows.forEach(function (r) {
          var isHit = (r === found);
          var card = document.createElement('div');
          card.className = 'qav-ayah' + (isHit ? ' hit' : '');

          if (scope2 !== 'fa') {
            var ar = document.createElement('div');
            ar.className = 'qav-ar';
            ar.dir = 'rtl';
            ar.innerHTML = markHtml(r.ar, qraw) + ' <span class="qav-num">﴿' + fa(r.n) + '﴾</span>';
            card.appendChild(ar);
          }
          if (scope2 !== 'ar') {
            var faEl = document.createElement('div');
            faEl.className = 'qav-fa';
            faEl.innerHTML = markHtml(r.fa, qraw);
            card.appendChild(faEl);
          }

          body.appendChild(card);
        });

        if (!dlg.open) dlg.showModal();

        /* اسکرول به آیهٔ هدف */
        setTimeout(function () {
          try {
            var hit = dlg.querySelector('.qav-ayah.hit');
            if (hit) hit.scrollIntoView({ block: 'center', behavior: 'smooth' });
          } catch (e) { }
        }, 120);
      } catch (e) { }
    }

    function esc(t) {
      return String(t == null ? '' : t).replace(/[&<>]/g, function (c) {
        return c === '&' ? '&amp;' : (c === '<' ? '&lt;' : '&gt;');
      });
    }

    function snippet(t, q) {
      var txt = String(t || '');
      if (!txt) return '';
      var cut = txt.length > 180 ? txt.slice(0, 180) + '…' : txt;
      return esc(cut);
    }

    function render() {
      var raw = input.value.trim();
      var sName = sura.value;
      var aNum = ayah.value;

      results.innerHTML = '';

      if (!raw && !sName && !aNum) return;

      var scopeEl = box.querySelector('#aqScope');
      var scope = scopeEl ? scopeEl.value : 'both';

      var eng = window.MYC_QURAN_SEARCH;
      if (!eng) {
        results.innerHTML = '<div class="aq-empty">موتور جست‌وجو در دسترس نیست</div>';
        return;
      }

      var res = eng.search(raw, {
        scope: scope,
        surahName: sName || '',
        ayah: aNum ? Number(aNum) : 0,
        limit: 0
      });

      var head = document.createElement('div');
      head.className = 'aq-count';
      var scopeTxt = scope === 'ar' ? 'متن عربی' : (scope === 'fa' ? 'ترجمهٔ فارسی' : 'عربی + فارسی');
      head.innerHTML = '<b>' + fa(res.total) + '</b> نتیجه · ' +
        'دقیق: ' + fa(res.exactCount) + ' · مشابه: ' + fa(res.similarCount) +
        ' <span class="aq-ms">' + fa(res.ms) + 'ms</span>' +
        '<i class="aq-scope">' + scopeTxt + '</i>';
      results.appendChild(head);

      if (!res.total) {
        var empty = document.createElement('div');
        empty.className = 'aq-empty';
        empty.innerHTML = res.suggestion
          ? 'نتیجه‌ای برای «' + esc(raw) + '» پیدا نشد. شاید منظورت «<b>' + esc(res.suggestion) + '</b>» بوده؟'
          : 'نتیجه‌ای برای «' + esc(raw) + '» پیدا نشد';
        results.appendChild(empty);

        if (res.suggestion) {
          var ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'aq-suggest';
          ch.textContent = 'جست‌وجوی «' + res.suggestion + '»';
          ch.onclick = function () { input.value = res.suggestion; input.dispatchEvent(new Event('input', { bubbles: true })); };
          results.appendChild(ch);
        }
        return;
      }

      if (res.suggestion && raw && res.suggestion !== eng.normalize(raw)) {
        var sug = document.createElement('button');
        sug.type = 'button';
        sug.className = 'aq-suggest';
        sug.textContent = 'منظورت «' + res.suggestion + '» بود؟';
        sug.onclick = function () { input.value = res.suggestion; input.dispatchEvent(new Event('input', { bubbles: true })); };
        results.appendChild(sug);
      }

      function group(title, list2, isSimilar) {
        if (!list2.length) return;
        var h = document.createElement('div');
        h.className = 'aq-group' + (isSimilar ? ' sim' : '');
        h.textContent = title + ' (' + fa(list2.length) + ')';
        results.appendChild(h);

        list2.slice(0, 5).forEach(function (h2) {
          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'aq-item' + (isSimilar ? ' sim' : '');
          var txt = scope === 'ar' ? h2.ar : (scope === 'fa' ? h2.fa : (h2.ar + ' — ' + h2.fa));
          var badges = (h2.inAr ? '<span class="aq-b">ع</span>' : '') + (h2.inFa ? '<span class="aq-b f">ف</span>' : '');
          row.innerHTML = '<b>' + esc(String(h2.name).replace('سُورَةُ ', '')) + ' · آیهٔ ' + fa(h2.ayah) + '</b>' + badges +
            '<i dir="rtl">' + snippet(txt, raw) + '</i>';
          row.addEventListener('click', function () { jump({ s: h2.name, n: h2.ayah }); });
          results.appendChild(row);
        });
      }

      group('نتایج دقیق', res.exact, false);
      group('نتایج مشابه', res.similar, true);

      var allHits = res.exact.concat(res.similar).map(function (h) {
        return { s: h.name, n: h.ayah, ar: h.ar, fa: h.fa };
      });

      var openAll = document.createElement('button');
      openAll.type = 'button';
      openAll.className = 'aq-openall';
      openAll.innerHTML = '<span>مشاهدهٔ همهٔ نتایج</span><b>' + fa(allHits.length) + '</b>';
      openAll.addEventListener('click', function () { mycQuranResults(allHits, jump, scope); });
      results.appendChild(openAll);
    }

    ayah.addEventListener('change', render);

    var scopeSel = box.querySelector('#aqScope');
    if (scopeSel) scopeSel.addEventListener('change', render);

    /* ناپدید شدن فلش با نگه‌داشتن انگشت */
    var back = d.querySelector('#apBack2');
    if (back && !back.dataset.hold) {
      back.dataset.hold = '1';

      var hide = function () { back.classList.add('dim'); };
      var show = function () { back.classList.remove('dim'); };

      d.addEventListener('pointerdown', hide);
      d.addEventListener('pointerup', show);
      d.addEventListener('pointercancel', show);
      d.addEventListener('pointerleave', show);

      back.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { d.close(); } catch (e) { }
      });
    }
  }

  var _open = window.mycOpenAyah;

  window.mycOpenAyah = function () {
    var out = _open.apply(null, arguments);

    try {
      var d = document.getElementById('ayahPage2');
      if (d) buildPanel(d);
      if (window.__aqRandomStart) window.__aqRandomStart();
    } catch (e) { }

    return out;
  };

  window.__aqPageOf = function (item) {
    var all = list();
    var i = all.indexOf(item);
    if (i < 0) return 0;
    return Math.floor(i / st.per);
  };

  window.__aqGo = function (page) {
    st.page = Math.max(0, Math.min(pageCount() - 1, page | 0));
    paint();
  };

  window.__aqRandomStart = function () {
    var n0 = list().length;
    if (n0) st.page = Math.floor(Math.random() * Math.ceil(n0 / st.per));
    paint();
  };

})();

/* جلوگیری از باز شدن هر صفحه‌ای وقتی قفل فعال است */
function lockActive() {
  try {
    var l = document.getElementById('lock');
    return !!(l && !l.classList.contains('hide'));
  } catch (e) { return false; }
}

['openDateDlg', 'openFal', 'openAyah', 'openSvc', 'openRenewal', 'openTx', 'openCheque', 'openLoan', 'openAccount', 'openRem', 'fabAdd'].forEach(function (name) {
  try {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__lockGuard) return;
    var w = function () {
      if (lockActive()) return;
      return orig.apply(this, arguments);
    };
    w.__lockGuard = true;
    window[name] = w;
  } catch (e) { }
});
/* ================= صفحهٔ واحد تمدید نرم‌افزار ================= */
(function () {
  'use strict';

  var CODE = '';

  function dev() {
    var o = { model: '', brand: '', android: '', sdk: '', code: '', name: '', at: '' };

    try { o.code = (licInfo().deviceCode || ''); } catch (e) { }
    try { o.name = (userName() || (S && S.d && S.d.settings && S.d.settings.name) || ''); } catch (e) { }
    try {
      var d = new Date();
      o.at = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' +
        String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) { }

    try {
      if (window.AndroidAqsat && typeof AndroidAqsat.deviceInfo === 'function') {
        var j = JSON.parse(AndroidAqsat.deviceInfo() || '{}');
        o.model = j.model || '';
        o.brand = j.brand || '';
        o.android = j.android || '';
        o.sdk = j.sdk ? String(j.sdk) : '';
      }
    } catch (e) { }

    if (!o.model) {
      try {
        var ua = navigator.userAgent || '';
        var m = ua.match(/;\s*([^;()]+?)\s+Build\//);
        if (m) o.model = m[1].trim();
        var a = ua.match(/Android\s+([0-9.]+)/i);
        if (a) o.android = a[1];
      } catch (e) { }
    }

    return o;
  }

  function simpleHash(str) {
    var h1 = 0x811c9dc5, h2 = 0x1000193;

    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      h1 = (h1 ^ c) * 16777619 >>> 0;
      h2 = (h2 + c * (i + 7)) >>> 0;
    }

    var out = h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');

    for (var k = 0; k < 3; k++) {
      var h3 = 0;
      for (var j = 0; j < str.length; j++) h3 = (h3 * 31 + str.charCodeAt(j) + k) >>> 0;
      out += h3.toString(16).padStart(8, '0');
    }

    return out.toUpperCase();
  }

  function sha256(str) {
    return new Promise(function (resolve) {
      try {
        if (window.crypto && crypto.subtle && crypto.subtle.digest) {
          var enc = new TextEncoder().encode(str);
          crypto.subtle.digest('SHA-256', enc).then(function (buf) {
            var arr = Array.from(new Uint8Array(buf));
            resolve(arr.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').toUpperCase());
          }).catch(function () { resolve(simpleHash(str)); });
          return;
        }
      } catch (e) { }
      resolve(simpleHash(str));
    });
  }

  var IP = '—';

  function fetchIp() {
    try {
      fetch('https://api.ipify.org?format=json', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ip) {
            IP = j.ip;
            var el = document.querySelector('#rnHashInfo .rn-ip');
            if (el) el.textContent = IP;
          }
        })
        .catch(function () { });
    } catch (e) { }
  }

  function payload(info) {
    return [
      'درخواست تمدید نرم‌افزار MyC',
      'کد هش درخواست: ' + CODE,
      '',
      '— مشخصات —',
      'نام کاربر: ' + (info.name || '—'),
      'کد دستگاه: ' + (info.code || '—'),
      'مدل گوشی: ' + (info.model || '—'),
      'برند: ' + (info.brand || '—'),
      'اندروید: ' + (info.android || '—') + (info.sdk ? (' (API ' + info.sdk + ')') : ''),
      'آدرس IP: ' + IP,
      'تاریخ درخواست: ' + (info.at || '—'),
      '',
      'گروه فناوری و امنیت کرانه — Karaneh.SecTech@mail.ir'
    ].join('\n');
  }

  function copyText(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast('کپی شد ✅'); })
          .catch(function () { legacyCopy(txt); });
        return;
      }
    } catch (e) { }
    legacyCopy(txt);
  }

  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      toast(ok ? 'کپی شد ✅' : 'کپی نشد؛ متن را دستی بردار');
    } catch (e) { toast('کپی نشد'); }
  }

  function build() {
    var d = document.getElementById('rnUnified');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'rnUnified';
    d.className = 'rn-unified';

    d.innerHTML =
      '<form method="dialog">' +
      '<div class="rn-hero"><div class="rn-ico">✦</div>' +
      '<div class="rn-title">تمدید نرم‌افزار</div>' +
      '<div class="rn-sub">برای ادامهٔ همراهی، کد زیر را برای تیم پشتیبانی بفرست</div></div>' +

      '<div class="rn-body">' +
      '  <div class="rn-hashbox">' +
      '    <div class="rn-hash-label">کد هش درخواست</div>' +
      '    <div class="rn-hash" id="rnHash">— — —</div>' +
      '    <div class="rn-hash-note">این کد از مشخصات دستگاه تو ساخته شده و قابل تغییر نیست.</div>' +
      '  </div>' +

      '  <div class="rn-hashinfo" id="rnHashInfo">' +
      '    <div class="rn-hrow"><span>نام</span><b class="rn-name">—</b></div>' +
      '    <div class="rn-hrow"><span>کد دستگاه</span><b dir="ltr" class="rn-code">—</b></div>' +
      '    <div class="rn-hrow"><span>مدل گوشی</span><b dir="ltr" class="rn-model">—</b></div>' +
      '    <div class="rn-hrow"><span>اندروید</span><b dir="ltr" class="rn-android">—</b></div>' +
      '    <div class="rn-hrow"><span>آدرس IP</span><b dir="ltr" class="rn-ip">—</b></div>' +
      '    <div class="rn-hrow"><span>تاریخ</span><b class="rn-at">—</b></div>' +
      '  </div>' +

      '  <div class="rn-actions">' +
      '    <button type="button" class="rn-btn" id="rnCopy">کپی متن درخواست</button>' +
      '    <button type="button" class="rn-btn" id="rnSave">ذخیرهٔ فایل</button>' +
      '    <button type="button" class="rn-btn primary" id="rnSend">ارسال به پشتیبانی</button>' +
      '  </div>' +

      '  <div class="rn-path"><span>📁 مسیر ذخیره:</span><b dir="ltr">Documents/MyC</b></div>' +

      '  <label class="rn-field">کد فعال‌سازی' +
      '    <input id="rnKey" type="text" dir="ltr" placeholder="MYC-M3-XXXX-XXXX-XXXX" autocomplete="off">' +
      '  </label>' +
      '  <button type="button" class="rn-apply" id="rnApply">اعمال کد</button>' +
      '  <div class="rn-status" id="rnStatus"></div>' +

      '  <div class="rn-recover" id="rnRecover">' +
      '    <b>گوشی جدید یا نصب مجدد؟</b>' +
      '    <span>همین فایل را دوباره بساز و بفرست. کد تمدید قبلی هم روی همان گوشی و همان برنامه معتبر می‌ماند؛ فقط دوباره نصب کن و کد را وارد کن.</span>' +
      '  </div>' +

      '  <a class="rn-mail" href="mailto:Karaneh.SecTech@mail.ir">Karaneh.SecTech@mail.ir</a>' +
      '</div>' +

      '<div class="dact"><button type="button" class="rn-close" id="rnClose">بستن</button></div>' +
      '</form>';

    document.body.appendChild(d);

    var info = dev();

    d.querySelector('.rn-name').textContent = info.name || '—';
    d.querySelector('.rn-code').textContent = info.code || '—';
    d.querySelector('.rn-model').textContent = (info.model || '—') + (info.brand ? (' · ' + info.brand) : '');
    d.querySelector('.rn-android').textContent = info.android ? (info.android + (info.sdk ? (' (API ' + info.sdk + ')') : '')) : '—';
    d.querySelector('.rn-at').textContent = info.at || '—';

    sha256([info.code, info.model, info.brand, info.android, info.sdk, info.name, info.at].join('|')).then(function (h) {
      CODE = h;
      d.querySelector('#rnHash').textContent = h.slice(0, 8) + '-' + h.slice(8, 16) + '-' + h.slice(16, 24);
    });

    fetchIp();

    d.querySelector('#rnCopy').addEventListener('click', function () {
      var txt = payload(dev()).replace('— مشخصات —', '— مشخصات —');
      copyText(txt);
    });

    d.querySelector('#rnSave').addEventListener('click', function () {
      var name = 'MyC-renewal.txt';
      var txt = payload(dev());
      var ok = false;

      try {
        if (window.AndroidAqsat && AndroidAqsat.saveFile) ok = AndroidAqsat.saveFile(name, txt);
      } catch (e) { }

      licDialog('فایل درخواست ذخیره شد ✅',
        '<div class="bk-file">' +
        '<div class="bk-row"><span>نام فایل</span><b dir="ltr">' + name + '</b></div>' +
        '<div class="bk-row"><span>محل ذخیره</span><b dir="ltr">Documents/MyC/' + name + '</b></div>' +
        '</div>',
        [{ t: 'عالی', primary: true }]);
    });

    d.querySelector('#rnSend').addEventListener('click', function () {
      var name = 'MyC-renewal.txt';
      var txt = payload(dev());

      try {
        if (window.AndroidAqsat && AndroidAqsat.shareFileText) {
          AndroidAqsat.shareFileText(name, txt, 'text/plain');
          return;
        }
      } catch (e) { }

      try { window.location.href = 'mailto:Karaneh.SecTech@mail.ir?subject=' + encodeURIComponent('تمدید نرم‌افزار MyC') + '&body=' + encodeURIComponent(txt); }
      catch (e) { copyText(txt); }
    });

    d.querySelector('#rnClose').addEventListener('click', function () { d.close(); });

    d.querySelector('#rnApply').addEventListener('click', function () {
      var v = (d.querySelector('#rnKey').value || '').trim();
      var st = d.querySelector('#rnStatus');

      if (!v) { st.textContent = 'کد را وارد کن'; return; }

      try {
        var r = licApplyKey(v);
        if (r && r.ok) {
          st.textContent = 'فعال شد تا ' + licEndLabel(r.end);
          st.className = 'rn-status ok';
          if (window.mycExpiredShield) mycExpiredShield();
        } else {
          st.textContent = 'کد معتبر نیست';
          st.className = 'rn-status bad';
        }
      } catch (e) { st.textContent = 'کد معتبر نیست'; st.className = 'rn-status bad'; }
    });

    return d;
  }

  window.mycOpenRenewal = function () {
    var d = build();
    var h = d.querySelector('#rnHash');
    if (CODE) h.textContent = CODE.slice(0, 8) + '-' + CODE.slice(8, 16) + '-' + CODE.slice(16, 24);
    if (!d.open) d.showModal();
  };

  /* همهٔ دکمه‌های تمدید به این صفحه بروند */
  window.openRenewal = function () { window.mycOpenRenewal(); };

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var b = t.closest('[data-renew], .home-renew-btn, #renewBtn, .pane-renew, #renewFooter');
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    window.mycOpenRenewal();
  }, true);
})();

/* ================= صفحهٔ تمدید ساده ================= */
(function () {
  'use strict';

  function collect() {
    var o = {
      app: 'MyC',
      model: '', brand: '', android: '', sdk: '', mac: '', ip: '', phones: [], code: '', name: '', at: ''
    };

    try { o.code = (licInfo().deviceCode || ''); } catch (e) { }
    try { o.name = (userName() || (S && S.d && S.d.settings && S.d.settings.name) || ''); } catch (e) { }

    try {
      var d = new Date();
      o.at = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' +
        String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) { }

    try {
      if (window.AndroidAqsat && typeof AndroidAqsat.deviceInfo === 'function') {
        var j = JSON.parse(AndroidAqsat.deviceInfo() || '{}');
        o.model = j.model || '';
        o.brand = j.brand || '';
        o.android = j.android || '';
        o.sdk = j.sdk ? String(j.sdk) : '';
        o.mac = j.mac || '';
        o.ip = j.ip || '';
        o.phones = j.phones || [];
        o.serial = j.serial || '';
        o.imei = j.imei || '';
      }
    } catch (e) { }

    return o;
  }

  /* رمزگذاری سادهٔ XOR + Base64 (قابل رمزگشایی توسط تیم) */
  var KEY = 'MyC-Renew-2026-Karaneh';

  function encrypt(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));

    for (var i = 0; i < bytes.length; i++) {
      bytes[i] = bytes[i] ^ KEY.charCodeAt(i % KEY.length);
    }

    var bin = '';

    for (var k = 0; k < bytes.length; k++) bin += String.fromCharCode(bytes[k]);

    try { return btoa(bin); } catch (e) { return ''; }
  }

  function build() {
    var d = document.getElementById('rnSimple');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'rnSimple';
    d.className = 'rn-unified rn-simple';

    d.innerHTML =
      '<form method="dialog">' +
      '<div class="rn-hero"><div class="rn-ico">✦</div>' +
      '<div class="rn-title">تمدید نرم‌افزار</div>' +
      '<div class="rn-sub">برای ادامهٔ همراهی، فایل تمدید را بساز و برای تیم پشتیبانی بفرست</div></div>' +

      '<div class="rn-body">' +

      '  <button type="button" class="rn-make" id="rnMake">' +
      '    <span class="rn-make-ico">📦</span>' +
      '    <span class="rn-make-txt"><b>ساخت فایل تمدید نرم‌افزار (MyCRenew)</b>' +
      '<i>بدون هیچ تغییری در فایل، آن را برای تمدید به آدرس ایمیل زیر برای تیم پشتیبانی بفرستید.</i>' +
      '<em dir="ltr">Karaneh.SecTech@mail.ir</em></span>' +
      '  </button>' +

      '  <div class="rn-out" id="rnOut" style="display:none">' +
      '    <div class="rn-out-h">فایل ساخته شد ✅</div>' +
      '    <div class="rn-out-row"><span>نام فایل</span><b dir="ltr">MyCRenew.zip</b></div>' +
      '    <div class="rn-out-row"><span>مسیر</span><b dir="ltr">Documents/MyC/MyCRenew.zip</b></div>' +
      '    <div class="rn-out-note">این فایل را بدون هیچ تغییری برای پشتیبانی ایمیل کن. پس از تأیید، کد تمدید برایت فرستاده می‌شود.</div>' +
      '    <div class="rn-out-btns">' +
      '      <button type="button" class="rn-copy" id="rnCopyPath">کپی مسیر</button>' +
      '      <button type="button" class="rn-send" id="rnSendFile">ارسال به پشتیبانی</button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="rn-divider"></div>' +

      '  <label class="rn-field">کد دریافتی از پشتیبانی' +
      '    <input id="rnKey2" type="text" dir="ltr" placeholder="MYC-M3-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text">' +
      '  </label>' +
      '  <button type="button" class="rn-apply" id="rnApply2">اعمال کد</button>' +
      '  <div class="rn-status" id="rnStatus2"></div>' +

            '  <div class="rn-recover">' +
      '    <b>گوشی جدید یا نصب مجدد؟</b>' +
      '    <span>همین فایل را دوباره بساز و بفرست. کد تمدید روی همان دستگاه معتبر می‌ماند؛ روی گوشی جدید برنامه را نصب کن، فایل را بفرست و کد تازه بگیر.</span>' +
      '  </div>' +

'  <a class="rn-mail" href="mailto:Karaneh.SecTech@mail.ir">Karaneh.SecTech@mail.ir</a>' +
      '</div>' +

      '<div class="dact"><button type="button" class="rn-close" id="rnClose2">بستن</button></div>' +
      '</form>';

    document.body.appendChild(d);

    d.querySelector('#rnMake').addEventListener('click', function () {
      var data = collect();
      var enc = encrypt(data);
      var path = '';

      try {
        if (window.AndroidAqsat && AndroidAqsat.makeRenewZip) path = AndroidAqsat.makeRenewZip(enc);
      } catch (e) { }

      d.querySelector('#rnOut').style.display = '';

      if (path) {
        d.querySelector('#rnOut .rn-out-row:nth-child(2) b').textContent = path.split('/').pop();
        d.querySelector('#rnOut .rn-out-row:nth-child(3) b').textContent = path;
      }

      /* ردیف مسیر: کلیک → باز کردن پوشه */
      var rowPath = d.querySelector('#rnOut .rn-out-row:nth-child(3)');
      if (rowPath && !rowPath.dataset.click) {
        rowPath.dataset.click = '1';
        rowPath.style.cursor = 'pointer';
        rowPath.addEventListener('click', function () {
          try {
            if (window.AndroidAqsat && AndroidAqsat.openDocsFolder) {
              if (!AndroidAqsat.openDocsFolder()) toast('پوشه باز نشد');
            } else toast('روی گوشی پوشه باز می‌شود');
          } catch (e) { }
        });
      }
    });

    if (d.querySelector('#rnCopyPath')) {
      d.querySelector('#rnCopyPath').addEventListener('click', function () {
        var txt2 = 'Documents/MyC/MyCRenew.zip';

        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt2).then(function () { toast('مسیر کپی شد'); });
          } else {
            var ta = document.createElement('textarea');
            ta.value = txt2;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            toast('مسیر کپی شد');
          }
        } catch (e) { toast('کپی نشد'); }
      });
    }

    d.querySelector('#rnSendFile').addEventListener('click', function () {
      try {
        if (window.AndroidAqsat && AndroidAqsat.shareRenewZip) {
          var ok = AndroidAqsat.shareRenewZip();
          if (!ok) toast('فایل پیدا نشد؛ دوباره بساز');
          return;
        }
      } catch (e) { }
      toast('ارسال روی گوشی ممکن است');
    });

    d.querySelector('#rnClose2').addEventListener('click', function () { d.close(); });

    d.querySelector('#rnApply2').addEventListener('click', function () {
      var v = (d.querySelector('#rnKey2').value || '').trim();
      var st = d.querySelector('#rnStatus2');

      if (!v) { st.textContent = 'کد را وارد کن'; st.className = 'rn-status'; return; }

      try {
        licApplyKey(v,
          function (msg) {
            st.textContent = msg || 'کد معتبر نیست';
            st.className = 'rn-status bad';
          },
          function () {
            st.textContent = 'فعال شد ✅';
            st.className = 'rn-status ok';

            try {
              var sh = document.getElementById('expShield');
              if (sh) sh.remove();
            } catch (e) { }
          });
      } catch (e) {
        st.textContent = 'کد معتبر نیست';
        st.className = 'rn-status bad';
      }
    });

    return d;
  }

  window.mycOpenRenewal = function () {
    var d = build();
    if (!d.open) d.showModal();
  };

  /* فوکوس خودکار روی ورودی کد + آزاد کردن سپر */
  (function () {
    var orig = window.mycOpenRenewal;

    window.mycOpenRenewal = function () {
      try {
        var sh = document.getElementById('expShield');
        if (sh) sh.style.pointerEvents = 'none';
      } catch (e) { }

      var r = orig.apply(this, arguments);

      setTimeout(function () {
        try {
          var inp = document.getElementById('rnKey2');
          if (inp) { inp.removeAttribute('readonly'); inp.focus(); }
        } catch (e) { }
      }, 200);

      return r;
    };
  })();

  window.openRenewal = function () { window.mycOpenRenewal(); };
})();

/* ================= منوی ورود و صادر کردن یادداشت ================= */
var NX_KIND = 'pdf';
var NX_IMP = 'img';

var NX_SVG = {
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v12"/><path d="m7 10.5 5 5 5-5"/><path d="M5 20.5h14"/></svg>',
  in: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5v-12"/><path d="m7 8.5 5-5 5 5"/><path d="M5 20.5h14"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2.6"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="m4.2 17.4 5.1-5.1a2 2 0 0 1 2.8 0l5.7 5.7"/></svg>',
  pick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.4h7a2 2 0 0 1 2 2v8.6a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M12 12v5"/><path d="m9.6 14.4 2.4 2.4 2.4-2.4"/></svg>'
};

function nxRefreshName() {
  var el = document.getElementById('nxName');
  if (!el) return;

  var base = noteFileBase();
  var many = !!(ED.note && ED.note.pages && ED.note.pages.length > 1);

  el.textContent = (NX_KIND === 'img')
    ? base + (many ? '-1.jpg …' : '.jpg')
    : base + '.pdf';
}

function nxTile(kind, attr, icoCls, svg, title, sub) {
  return '<button type="button" class="nx-opt' + (kind ? ' on' : '') + '" ' + attr + '>' +
    '<span class="nx-ic ' + icoCls + '">' + svg + '</span>' +
    '<b>' + title + '</b>' +
    '<i>' + sub + '</i>' +
    '<span class="nx-check">✓</span>' +
    '</button>';
}

function openNoteExportMenu() {
  if (!ED.note) { toast('یادداشت باز نیست'); return; }

  var noteTitle = String((document.getElementById('edTitle') || {}).value ||
    (ED.note && ED.note.title) || 'یادداشت').trim();
  var pages = (ED.note.pages || []).length;

  var dlg = document.getElementById('noteExpMenu');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'noteExpMenu';
    dlg.className = 'nx-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="nx-band"></div>' +
      '<div class="nx-head">' +
      '  <div class="nx-ico nx-ico-out">' + NX_SVG.out + '</div>' +
      '  <h2 class="nx-title">صادر کردن یادداشت</h2>' +
      '  <p class="nx-sub" id="nxSub"></p>' +
      '</div>' +
      '<div class="nx-opts">' +
      nxTile(true, 'data-nx="pdf"', 'nx-ic-pdf', NX_SVG.pdf, 'فایل PDF', 'همهٔ صفحه‌ها در یک سند') +
      nxTile(false, 'data-nx="img"', 'nx-ic-img', NX_SVG.img, 'تصویر', 'برای هر صفحه یک عکس') +
      '</div>' +
      '<div class="nx-file">' +
      '  <span>نام فایل</span>' +
      '  <b id="nxName" dir="ltr"></b>' +
      '</div>' +
      '<div class="dact nx-acts">' +
      '  <button type="button" class="primary block nx-go" id="nxGo">صادر کردن</button>' +
      '  <button type="button" class="block nx-cancel" id="nxCancel">انصراف</button>' +
      '</div>' +
      '</form>';

    document.body.appendChild(dlg);

    dlg.querySelectorAll('.nx-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        dlg.querySelectorAll('.nx-opt').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        NX_KIND = b.getAttribute('data-nx') || 'pdf';
        nxRefreshName();
      });
    });

    dlg.querySelector('#nxCancel').addEventListener('click', function () { try { dlg.close(); } catch (e) { } });

    dlg.querySelector('#nxGo').addEventListener('click', function () {
      var kind = NX_KIND;
      try { dlg.close(); } catch (e) { }
      setTimeout(function () { exportNoteAs(kind); }, 160);
    });
  }

  var sub = dlg.querySelector('#nxSub');
  if (sub) sub.innerHTML = 'یادداشت <b>' + noteEsc(noteTitle) + '</b> در ' + fa(pages) + ' صفحه';

  nxRefreshName();

  if (!dlg.open) dlg.showModal();
}

/* ---------- منوی آوردن فایل به یادداشت ---------- */
function openNoteImportMenu() {
  if (!ED.note) { toast('یادداشت باز نیست'); return; }

  var noteTitle = String((document.getElementById('edTitle') || {}).value ||
    (ED.note && ED.note.title) || 'یادداشت').trim();

  var dlg = document.getElementById('noteImpMenu');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'noteImpMenu';
    dlg.className = 'nx-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="nx-band"></div>' +
      '<div class="nx-head">' +
      '  <div class="nx-ico nx-ico-in">' + NX_SVG.in + '</div>' +
      '  <h2 class="nx-title">آوردن فایل به یادداشت</h2>' +
      '  <p class="nx-sub" id="impSub"></p>' +
      '</div>' +
      '<div class="nx-opts">' +
      nxTile(true, 'data-imp="img"', 'nx-ic-img', NX_SVG.img, 'تصویر', 'عکس از گالری گوشی') +
      nxTile(false, 'data-imp="pdf"', 'nx-ic-pdf', NX_SVG.pdf, 'فایل PDF', 'صفحه‌های سند را بیاور') +
      '</div>' +
      '<div class="nx-tip">' + NX_SVG.pick + '<span>فایل انتخابی به‌صورت یک صفحهٔ جدید به همین یادداشت اضافه می‌شود.</span></div>' +
      '<div class="dact nx-acts">' +
      '  <button type="button" class="primary block nx-go" id="impGo">انتخاب فایل</button>' +
      '  <button type="button" class="block nx-cancel" id="impCancel">انصراف</button>' +
      '</div>' +
      '</form>';

    document.body.appendChild(dlg);

    dlg.querySelectorAll('.nx-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        dlg.querySelectorAll('.nx-opt').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        NX_IMP = b.getAttribute('data-imp') || 'img';
      });
    });

    dlg.querySelector('#impCancel').addEventListener('click', function () { try { dlg.close(); } catch (e) { } });

    dlg.querySelector('#impGo').addEventListener('click', function () {
      var kind = NX_IMP;
      try { dlg.close(); } catch (e) { }

      var f = document.getElementById('edFile');
      if (!f) { toast('انتخاب فایل ممکن نشد'); return; }

      f.accept = (kind === 'pdf') ? 'application/pdf' : 'image/*';
      try { f.click(); } catch (e) { toast('انتخاب فایل ممکن نشد'); }
    });
  }

  var sub = dlg.querySelector('#impSub');
  if (sub) sub.innerHTML = 'فایل مورد نظر برای یادداشت <b>' + noteEsc(noteTitle) + '</b>';

  if (!dlg.open) dlg.showModal();
}

function noteAllPages() {
  var out = [];
  var note = ED.note;
  if (!note) return out;

  var pages = note.pages || [];

  pages.forEach(function (pg) {
    try {
      var c = document.createElement('canvas');
      c.width = pg.w;
      c.height = pg.h;

      var g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, pg.w, pg.h);

      (pg.strokes || []).forEach(function (s) { try { drawItem(g, s, 1); } catch (e) { } });

      out.push(c.toDataURL('image/png'));
    } catch (e) { }
  });

  return out;
}

function noteFileBase() {
  var j = todayJalali();
  var d = new Date();
  var hh = String(d.getHours()).padStart(2, '0');
  var mm = String(d.getMinutes()).padStart(2, '0');

  return 'MyC-Yaddasht-' + j.jy + '-' + String(j.jm).padStart(2, '0') + '-' +
    String(j.jd).padStart(2, '0') + '-' + hh + mm;
}

function exportNoteAs(kind) {
  try {
    var base = noteFileBase();
    var noteTitle = String((document.getElementById('edTitle') || {}).value ||
      (ED.note && ED.note.title) || 'یادداشت').trim();
    var count = (ED.note && ED.note.pages) ? ED.note.pages.length : 0;

    try { window.__lastPages = noteAllPages(); window.__lastBase = base; window.__lastTitle = noteTitle; } catch (e) { }

    if (!count) { toast('صفحه‌ای برای صادر کردن نیست'); return; }

    toast('در حال ساخت فایل…');

    var list = [];
    var chain = Promise.resolve();

    for (var i = 0; i < count; i++) {
      (function (idx) {
        chain = chain.then(function () {
          return edPageCanvas(idx).then(function (c) { list.push(c); });
        });
      })(i);
    }

    chain.then(function () {
      if (!list.length) { noteExportResult(kind, noteTitle, base, [], count); return; }

      if (kind === 'img') {
        var names = [];

        list.forEach(function (c, i) {
          var name = base + (list.length > 1 ? '-' + (i + 1) : '') + '.jpg';
          var url = '';
          var ok = false;

          try { url = c.toDataURL('image/jpeg', 0.92); } catch (e) { url = ''; }
          if (!url) return;

          try {
            if (window.AndroidAqsat && AndroidAqsat.saveBase64File) ok = AndroidAqsat.saveBase64File(url, name);
            else if (window.AndroidAqsat && AndroidAqsat.saveImage) ok = AndroidAqsat.saveImage(url, name);
            else { edDownload(url, name); ok = true; }
          } catch (e) { ok = false; }

          if (ok) names.push(name);
        });

        noteExportResult('img', noteTitle, base, names, count);
        return;
      }

      var blob = edBuildPdf(list);

      blobToBase64(blob).then(function (b64) {
        var name = base + '.pdf';
        var ok = false;

        try {
          if (window.AndroidAqsat && AndroidAqsat.saveBase64File) ok = AndroidAqsat.saveBase64File(b64, name);
          else { edDownloadBlob(blob, name); ok = true; }
        } catch (e) { ok = false; }

        noteExportResult('pdf', noteTitle, base, ok ? [name] : [], count);
      }).catch(function () {
        noteExportResult('pdf', noteTitle, base, [], count);
      });

    }).catch(function () { toast('صادر کردن ناموفق بود'); });

  } catch (e) { toast('صادر کردن ناموفق بود'); }
}

/* ================= پیام زیبای نتیجهٔ صادر کردن یادداشت ================= */
function noteExportResult(kind, noteTitle, base, names, total) {
  try {
    var nm = '';
    try { nm = userName() || ''; } catch (e) { }

    var isPdf = kind === 'pdf';
    var label = isPdf ? 'PDF' : 'تصویر';
    var ok = !!(names && names.length);

    var dir = isPdf ? 'Documents/MyC' : 'Pictures/MyC';
    var first = ok ? names[0] : (base + (isPdf ? '.pdf' : '.jpg'));
    var full = dir + '/' + first;

    var body = '';
    body += '<div class="nx-line">یادداشت <b>' + noteEsc(noteTitle) + '</b> به‌صورت <b>' +
      label + '</b> ' + (ok ? 'صادر شد' : 'صادر نشد') + '</div>';

    body += '<div class="bk-file">';
    body += '<div class="bk-row"><span>قالب</span><b>' + label + '</b></div>';
    body += '<div class="bk-row"><span>نام فایل</span><b dir="ltr">' + noteEsc(first) + '</b></div>';
    body += '<div class="bk-row"><span>صفحه‌ها</span><b>' + fa(total || 0) + '</b></div>';
    if (ok && names.length > 1) {
      body += '<div class="bk-row"><span>تعداد فایل</span><b>' + fa(names.length) + ' فایل</b></div>';
    }
    body += '</div>';

    body += '<div class="bk-path" dir="ltr">' + noteEsc(full) + '</div>';

    var acts = [];

    if (ok) {
      acts.push({
        t: 'باز کردن فایل', primary: true, fn: function () {
          try {
            if (window.AndroidAqsat && AndroidAqsat.openFile) {
              var mime = isPdf ? 'application/pdf' : 'image/jpeg';
              if (!AndroidAqsat.openFile(first, mime)) toast('برنامه‌ای برای باز کردن این فایل نیست');
            } else toast('باز کردن فایل روی گوشی ممکن است');
          } catch (e) { }
        }
      });

      acts.push({
        t: 'مکان فایل', fn: function () {
          try {
            if (window.AndroidAqsat && typeof AndroidAqsat.openFolder === 'function') {
              if (AndroidAqsat.openFolder(dir)) return;
            }
            if (window.AndroidAqsat && AndroidAqsat.openDocsFolder) {
              AndroidAqsat.openDocsFolder();
              return;
            }
          } catch (e) { }
          toast('پوشه: ' + dir);
        }
      });

      acts.push({ t: 'ویرایش روی فایل', fn: function () { try { mycReeditPages(); } catch (e) { } } });
      acts.push({ t: 'بستن' });
    } else {
      acts.push({ t: 'باشه', primary: true });
    }

    var d = licDialog((nm ? nm + ' جان، ' : '') + (ok ? 'فایل یادداشت صادر شد' : 'صادر کردن ناموفق بود'), body, acts);

    try {
      var hero = d.querySelector('.lic-icon');
      if (hero) {
        hero.textContent = ok ? '✓' : '!';
        if (!ok) hero.classList.add('lic-warn');
      }
    } catch (e0) { }
  } catch (e) {
    toast('صادر شد');
  }
}


/* ================= ویرایش روی فایل صادرشده ================= */
function mycReeditPages() {
  try {
    var pages = window.__lastPages || [];

    if (!pages.length) { toast('صفحه‌ای برای ویرایش نیست'); return; }

    var note = {
      id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6),
      title: (window.__lastTitle || 'یادداشت') + ' — ویرایش',
      updated: Date.now(),
      page: { w: 1240, h: 1754 },
      pages: pages.map(function (d) { return { strokes: [], bg: d }; }),
      thumb: ''
    };

    S.d.notes.unshift(note);
    save();

    ED.note = note;
    ED.pageIdx = 0;

    var t = document.getElementById('edTitle');
    if (t) t.value = note.title;

    document.getElementById('editor').classList.remove('hide');

    try { updatePageLbl(); } catch (e) { }
    try { edRender(); } catch (e) { }

    setTimeout(function () {
      try { edRender(); } catch (e) { }
    }, 120);
  } catch (e) { toast('باز کردن برای ویرایش ممکن نشد'); }
}

/* ================= حساسیت فشار قلم در یادداشت ================= */
function mycPressurePanel() {
  try {
    var dlg = document.getElementById('pressDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'pressDlg';
      dlg.className = 'press-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="pr-h">حساسیت فشار قلم</div>' +
        '<p class="pr-s">هرچه بیشتر باشد، فشار دست خط را نازک‌تر یا کلفت‌تر می‌کند.</p>' +
        '<input type="range" id="prRange" min="0" max="100" step="5">' +
        '<div class="pr-val" id="prVal">۵۵٪</div>' +
        '<div class="dact"><button type="button" class="primary" id="prOk">تأیید</button></div>' +
        '</form>';
      document.body.appendChild(dlg);
    }

    var range = dlg.querySelector('#prRange');
    var val = dlg.querySelector('#prVal');

    var cur = (typeof ED !== 'undefined' && ED.pressSens != null) ? ED.pressSens : 0.55;

    range.value = String(Math.round(cur * 100));
    val.textContent = fa(Math.round(cur * 100)) + '٪';

    range.oninput = function () {
      var v = Number(range.value) / 100;
      if (typeof ED !== 'undefined') ED.pressSens = v;
      try { localStorage.setItem('myc_press_sens', String(v)); } catch (e) { }
      val.textContent = fa(Math.round(v * 100)) + '٪';
    };

    dlg.querySelector('#prOk').onclick = function () { try { dlg.close(); } catch (e) { } };

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}

try {
  var pb = document.getElementById('edPressure');
  if (pb) {
    pb.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      mycPressurePanel();
    }, true);
  }

  var stored = 0.55;
  try { stored = Number(localStorage.getItem('myc_press_sens') || '0.55'); } catch (e) { }
  if (isFinite(stored)) { /* در ED بعد از شروع ادیتور اعمال می‌شود */ window.__pressSens = stored; }
} catch (e) { }


/* ================= صفحهٔ مجزای نتایج جستجوی قرآن ================= */
function mycQuranResults(hits, jumpFn, scope) {
  try {
    var dlg = document.getElementById('aqResDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'aqResDlg';
      dlg.className = 'aq-res-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="aqr-hero">' +
        '  <div class="aqr-ico">🔍</div>' +
        '  <div class="aqr-title">نتایج جستجو</div>' +
        '  <div class="aqr-sub" id="aqrSub"></div>' +
        '</div>' +
        '<div class="aqr-list" id="aqrList"></div>' +
        '<div class="aqr-foot"><button type="button" class="aqr-back" id="aqrClose" aria-label="بازگشت"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg></button></div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#aqrClose').onclick = function () { try { dlg.close(); } catch (e) { } };
    }

    var sub = dlg.querySelector('#aqrSub');
    var list = dlg.querySelector('#aqrList');

    if (sub) sub.textContent = fa(hits.length) + ' آیه پیدا شد — یکی را انتخاب کن';

    if (list) {
      list.innerHTML = '';

      hits.forEach(function (x) {
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'aqr-item';
        var __body = (scope === 'ar') ? (x.ar || '') : (x.fa || '');
        row.innerHTML =
          '<span class="aqr-badge">' + fa(x.n) + '</span>' +
          '<span class="aqr-main">' +
          '  <b>' + x.s.replace('سُورَةُ ', '') + '</b>' +
          '  <i dir="rtl">' + __body.slice(0, 90) + '…</i>' +
          '</span>';
        row.onclick = function () {
          try { dlg.close(); } catch (e) { }
          try { jumpFn(x); } catch (e) { }
        };

        list.appendChild(row);
      });
    }

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}

/* انتخاب فوری ابزار با یک لمس (بدون نیاز به دوبار کلیک) */
(function () {
  window.__toolInstant = true;

  document.addEventListener('pointerdown', function (ev) {
    try {
      var t = ev.target;
      if (!t || !t.closest) return;

      var btn = t.closest('button[data-tool]');
      if (btn && btn.classList.contains('tl')) {
        var name = btn.dataset.tool;

        if (typeof ED !== 'undefined' && ED && ED.note) {
          ED.tool = name;

          var all = document.querySelectorAll('.ed-tools button[data-tool]');
          for (var i = 0; i < all.length; i++) {
            all[i].classList.toggle('on', all[i] === btn);
          }
        }
      }

      var sw = t.closest('button.sw');
      if (sw && sw.dataset.color) {
        if (typeof ED !== 'undefined' && ED) ED.color = sw.dataset.color;
        var sws = document.querySelectorAll('.ed-tools button.sw');
        for (var j = 0; j < sws.length; j++) sws[j].classList.toggle('on', sws[j] === sw);
      }

      var wb = t.closest('button[data-width]');
      if (wb) {
        if (typeof ED !== 'undefined' && ED) ED.width = parseInt(wb.dataset.width, 10);
        var wbs = document.querySelectorAll('.ed-tools button[data-width]');
        for (var k = 0; k < wbs.length; k++) wbs[k].classList.toggle('on', wbs[k] === wb);
      }
    } catch (e) { }
  }, true);
})();
/* اطمینان از وجود منوی محدودهٔ جستجوی قرآن */
(function () {
  window.__ensureScope = true;

  function ensure() {
    try {
      var bar = document.querySelector('#ayahPage2 .aq-searchbar');
      if (!bar) return;

      if (!bar.querySelector('#aqScope')) {
        var row = document.createElement('div');
        row.className = 'aq-row aq-scope-row';
        row.innerHTML =
          '<select id="aqScope" class="ap-sel">' +
          '  <option value="both" selected>هر دو (عربی + فارسی)</option>' +
          '  <option value="ar">متن عربی</option>' +
          '  <option value="fa">ترجمهٔ فارسی</option>' +
          '</select>';

        bar.insertBefore(row, bar.firstChild);

        var s2 = row.querySelector('#aqScope');
        s2.addEventListener('change', function () {
          var inp = document.getElementById('aqInput');
          if (inp) inp.dispatchEvent(new Event('input'));
        });
      }
    } catch (e) { }
  }

  setInterval(ensure, 900);
  setTimeout(ensure, 400);
})();


/* ================= اصلاح خودکار تایپ فارسی ================= */
function fixFa(t) {
  if (t == null) return '';
  var s = String(t);

  /* ۱) ی و ک عربی → فارسی */
  s = s.replace(/\u064A/g, 'ی').replace(/\u0649/g, 'ی').replace(/\u0643/g, 'ک');

  /* ۲) حذف اعراب و علامت‌های اضافی */
  s = s.replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, '');
  s = s.replace(/[\u06D6-\u06ED]/g, '');

  /* ۳) ارقام عربی → فارسی */
  s = s.replace(/[\u0660-\u0669]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d.charCodeAt(0) - 0x0660]; });

  /* ۴) فاصله‌های اضافی */
  s = s.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();

  /* ۵) نیم‌فاصله: می/نمی + فعل */
  s = s.replace(/(^|[\s(])می\s+([آ-ی])/g, '$1می‌$2');
  s = s.replace(/(^|[\s(])نمی\s+([آ-ی])/g, '$1نمی‌$2');

  /* ۶) ها/های جمع */
  /* ۶) ها/های جمع با نیم‌فاصله */
  s = s.replace(/([آ-ی])\s+(های|ها)(\s|$)/g, function (m, a, b, c) { return a + '\u200C' + b + c; });

  /* ۷) "ه" به‌جای "هٔ" */
  return s;
}

/* اعمال اصلاح روی فیلدهای متنی هنگام خروج از فیلد */
(function () {
  window.__faFixBound = true;

  function attach() {
    try {
      document.querySelectorAll('input[type="text"], input[type="search"], textarea').forEach(function (el2) {
        if (el2.dataset.faFix === '1') return;
        if (el2.id === 'aqInput' || el2.id === 'edTitle') { /* عنوان هم اصلاح می‌شود */ }
        el2.dataset.faFix = '1';

        el2.addEventListener('blur', function () {
          try {
            var before = el2.value;
            var after = fixFa(before);

            if (after !== before && after) {
              el2.value = after;
              el2.dispatchEvent(new Event('input', { bubbles: true }));
            }
          } catch (e) { }
        });
      });
    } catch (e) { }
  }

  setInterval(attach, 1200);
  setTimeout(attach, 600);
})();

/* ================= حالت متن در ادیتور یادداشت ================= */
function mycNoteText() {
  try {
    var dlg = document.getElementById('noteTextDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'noteTextDlg';
      dlg.className = 'note-text-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="nt-hero">' +
        '  <div class="nt-title">نوشتن متن روی صفحه</div>' +
        '  <div class="nt-sub">فارسی درست تایپ می‌شود؛ ی/ک عربی و اعراب خودکار اصلاح می‌شوند.</div>' +
        '</div>' +
        '<div class="nt-body">' +
        '  <textarea id="ntArea" placeholder="متن یادداشت را اینجا بنویس…"></textarea>' +
        '  <div class="nt-row">' +
        '    <button type="button" class="nt-btn" id="ntFix">اصلاح فارسی</button>' +
        '    <button type="button" class="nt-btn primary" id="ntInsert">درج روی صفحه</button>' +
        '  </div>' +
        '</div>' +
        '<div class="nt-foot"><button type="button" class="nt-close" id="ntClose">بستن</button></div>' +
        '</form>';

      document.body.appendChild(dlg);

      dlg.querySelector('#ntClose').onclick = function () { try { dlg.close(); } catch (e) { } };

      /* اصلاح کامل هنگام خروج از کادر متن */
      var __area = dlg.querySelector('#ntArea');

      if (__area && __area.dataset.fullFix !== '1') {
        __area.dataset.fullFix = '1';

        __area.addEventListener('blur', function () {
          try {
            var before = __area.value;
            var after = fixFa(before);

            if (after && after !== before) {
              __area.value = after;
              __area.dispatchEvent(new Event('input', { bubbles: true }));
            }
          } catch (e) { }
        });
      }

      dlg.querySelector('#ntFix').onclick = function () {
        var a = dlg.querySelector('#ntArea');
        a.value = fixFa(a.value);
      };

      dlg.querySelector('#ntInsert').onclick = function () {
        try {
          var txt = fixFa(dlg.querySelector('#ntArea').value);

          if (!txt) { toast('متنی نوشته نشده'); return; }
          if (typeof ED === 'undefined' || !ED.note) { toast('یادداشتی باز نیست'); return; }

          var st = ED.note.pages[ED.pageIdx];
          var maxChars = 46;

          /* شکستن خطوط بلند */
          var outLines = [];

          txt.split('\n').forEach(function (line) {
            if (line.length <= maxChars) { outLines.push(line); return; }

            var cur = '';

            line.split(' ').forEach(function (w) {
              if ((cur + ' ' + w).trim().length > maxChars && cur) { outLines.push(cur); cur = w; }
              else { cur = (cur ? cur + ' ' : '') + w; }
            });

            if (cur) outLines.push(cur);
          });

          st.strokes.push({
            text: outLines.join('\n'),
            c: ED.color || '#111827',
            fs: Math.max(11, Math.round((ED.note.page.w || 420) / 20)),
            x: (ED.note.page.w || 420) - Math.round((ED.note.page.w || 420) * 0.06),
            y: 40 + (st.strokes.length % 8) * 34
          });

          try { save(); } catch (e) { }

          dlg.querySelector('#ntArea').value = '';
          try { dlg.close(); } catch (e) { }
          setTimeout(function () { try { edRender(); } catch (e) { } }, 120);
          toast('متن روی صفحه درج شد');
        } catch (e) { toast('درج متن ممکن نشد'); }
      };
    }

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}

/* دکمهٔ متن در نوار ابزار */
try {
  var __ntBtn = document.getElementById('edTextBtn');
  if (__ntBtn) {
    __ntBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      mycNoteText();
    }, true);
  }
} catch (e) { }


/* ================= اصلاح زندهٔ کاراکترهای فارسی ================= */
/* فقط تبدیل‌های امن: بدون تغییر طول متن و بدون جابه‌جایی مکان‌نما */
function fixFaChar(t) {
  return String(t == null ? '' : t)
    .replace(/\u064A/g, 'ی')
    .replace(/\u0649/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064B-\u0652\u0670\u0653-\u0655]/g, '')
    .replace(/[\u06D6-\u06ED]/g, '')
    .replace(/[\u0660-\u0669]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d.charCodeAt(0) - 0x0660]; });
}

/* اتصال اصلاح زنده به همهٔ فیلدهای متنی */
(function () {
  window.__faLiveBound = true;

  function liveFix(el) {
    try {
      var before = el.value;
      if (before == null) return;

      var after = fixFaChar(before);
      if (after === before) return;

      var caret = el.selectionStart;
      var distFromEnd = (before.length - (caret == null ? before.length : caret));

      el.value = after;

      try {
        var pos = Math.max(0, after.length - distFromEnd);
        el.selectionStart = el.selectionEnd = pos;
      } catch (e) { }
    } catch (e) { }
  }

  function bind(el) {
    if (!el || el.dataset.faLive === '1') return;
    el.dataset.faLive = '1';

    el.addEventListener('input', function () {
      liveFix(el);
    }, true);

    el.addEventListener('paste', function () {
      setTimeout(function () { liveFix(el); }, 0);
    }, true);
  }

  function scan() {
    try {
      document.querySelectorAll('input[type="text"], input[type="search"], input:not([type]), textarea').forEach(bind);
    } catch (e) { }
  }

  var mo = null;

  try {
    mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) { }

  setInterval(scan, 1000);
  setTimeout(scan, 400);
})();


/* ================= تشخیص متن از تصویر (OCR فارسی) ================= */
var __ocrWorker = null;
var __ocrBusy = false;

function mycOcrStatus(msg) {
  try {
    var el = document.getElementById('ocrStatus');
    if (el) el.textContent = msg;
  } catch (e) { }
}

function mycOcrPage() {
  if (__ocrBusy) { toast('در حال تشخیص… کمی صبر کن'); return; }
  if (typeof ED === 'undefined' || !ED.note) { toast('یادداشتی باز نیست'); return; }

  var canvasEl = document.getElementById('edCanvas') || document.querySelector('#editor canvas');
  if (!canvasEl) { toast('صفحه‌ای پیدا نشد'); return; }

  __ocrBusy = true;

  var dlg = document.getElementById('ocrDlg');

  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'ocrDlg';
    dlg.className = 'note-text-dlg ocr-dlg';
    dlg.innerHTML =
      '<form method="dialog">' +
      '<div class="nt-hero">' +
      '  <div class="nt-title">تشخیص متن از تصویر</div>' +
      '  <div class="nt-sub">متن چاپی فارسی خوانده می‌شود؛ دست‌نویس دقت کمتری دارد.</div>' +
      '</div>' +
      '<div class="nt-body">' +
      '  <div class="ocr-status" id="ocrStatus">در حال آماده‌سازی…</div>' +
      '  <textarea id="ocrText" placeholder="متن تشخیص‌داده‌شده اینجا می‌آید…"></textarea>' +
      '  <div class="nt-row">' +
      '    <button type="button" class="nt-btn" id="ocrFix">اصلاح فارسی</button>' +
      '    <button type="button" class="nt-btn primary" id="ocrInsert">درج روی صفحه</button>' +
      '  </div>' +
      '</div>' +
      '<div class="nt-foot"><button type="button" class="nt-close" id="ocrClose">بستن</button></div>' +
      '</form>';
    document.body.appendChild(dlg);

    dlg.querySelector('#ocrClose').onclick = function () { try { dlg.close(); } catch (e) { } };

    dlg.querySelector('#ocrFix').onclick = function () {
      var a = dlg.querySelector('#ocrText');
      a.value = fixFa(a.value);
    };

    dlg.querySelector('#ocrInsert').onclick = function () {
      try {
        var txt = fixFa(dlg.querySelector('#ocrText').value);
        if (!txt) { toast('متنی برای درج نیست'); return; }

        var st = ED.note.pages[ED.pageIdx];
        var pw = ED.note.page.w || 420;
        var maxChars = 40;
        var outLines = [];

        txt.split('\n').forEach(function (line) {
          line = line.trim();
          if (!line) { outLines.push(''); return; }
          if (line.length <= maxChars) { outLines.push(line); return; }
          var cur = '';
          line.split(' ').forEach(function (w) {
            if ((cur + ' ' + w).trim().length > maxChars && cur) { outLines.push(cur); cur = w; }
            else { cur = (cur ? cur + ' ' : '') + w; }
          });
          if (cur) outLines.push(cur);
        });

        st.strokes.push({
          text: outLines.join('\n'),
          c: ED.color || '#111827',
          fs: Math.max(11, Math.round(pw / 20)),
          x: pw - Math.round(pw * 0.06),
          y: 40 + (st.strokes.length % 8) * 34
        });

        try { save(); } catch (e) { }
        setTimeout(function () { try { edRender(); } catch (e) { } }, 120);

        try { dlg.close(); } catch (e) { }
        toast('متن روی صفحه درج شد');
      } catch (e) { toast('درج متن ممکن نشد'); }
    };
  }

  var statusEl = dlg.querySelector('#ocrStatus');
  var textEl = dlg.querySelector('#ocrText');

  if (statusEl) statusEl.textContent = 'در حال آماده‌سازی موتور تشخیص…';
  if (textEl) textEl.value = '';

  if (!dlg.open) dlg.showModal();

  /* تصویر صفحهٔ فعلی */
  var dataUrl;
  try {
    var tmp = document.createElement('canvas');
    tmp.width = canvasEl.width;
    tmp.height = canvasEl.height;
    var tg = tmp.getContext('2d');
    tg.fillStyle = '#ffffff';
    tg.fillRect(0, 0, tmp.width, tmp.height);
    tg.drawImage(canvasEl, 0, 0);
    dataUrl = tmp.toDataURL('image/png');
  } catch (e) { __ocrBusy = false; toast('تصویرگیری ناموفق بود'); return; }

  function finish(text) {
    __ocrBusy = false;

    try {
      text = String(text || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
    } catch (e) { }

    if (!text) {
      if (statusEl) statusEl.textContent = 'متنی تشخیص داده نشد.';
      if (textEl) textEl.value = '';
      toast('متنی تشخیص داده نشد');
      return;
    }

    if (statusEl) statusEl.textContent = 'تشخیص انجام شد — ' + fa(text.length) + ' کاراکتر';
    if (textEl) textEl.value = text;
  }

  try {
    if (!window.Tesseract) { __ocrBusy = false; toast('موتور تشخیص بارگذاری نشد'); return; }

    var base = location.pathname.replace(/[^/]*$/, '') + 'ocr/';

    var opts = {
      workerPath: base + 'tesseract-worker.min.js',
      corePath: base + 'tesseract-core-simd.wasm.js',
      langPath: base,
      gzip: false,
      logger: function (m) {
        try {
          if (!m) return;
          if (m.status === 'recognizing text') {
            mycOcrStatus('تشخیص: ' + fa(Math.round((m.progress || 0) * 100)) + '٪');
          } else if (m.status === 'loading language traineddata') {
            mycOcrStatus('بارگذاری زبان فارسی…');
          } else if (m.status === 'initializing api') {
            mycOcrStatus('آماده‌سازی…');
          }
        } catch (e) { }
      }
    };

    Tesseract.recognize(dataUrl, 'fas', opts)
      .then(function (res) {
        finish(res && res.data ? res.data.text : '');
      })
      .catch(function (e) {
        __ocrBusy = false;
        if (statusEl) statusEl.textContent = 'خطا در تشخیص';
        toast('تشخیص متن ناموفق بود');
      });
  } catch (e) {
    __ocrBusy = false;
    toast('تشخیص متن ممکن نشد');
  }
}

try {
  var __ocrBtn = document.getElementById('edOcrBtn');
  if (__ocrBtn) {
    __ocrBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      mycOcrPage();
    }, true);
  }
} catch (e) { }

/* ================= افکت برف / برگ روی کارت تاریخ صفحهٔ اصلی ================= */
var __mycWeatherFX = null;
var __mycWxPreview = null;
var __mycWxT1 = 0, __mycWxT2 = 0;

/* ================= افکت آب‌وهوا: تنظیمات + رندر ================= */
/* تنظیم «نمای پویای تقویم» */
function dynamicCalOn() {
  try {
    var st = S.d.settings;
    if (typeof st.dynamicCal === 'undefined') { st.dynamicCal = true; try { save(); } catch (e) { } }
    return st.dynamicCal !== false;
  } catch (e) { return true; }
}

function setDynamicCal(on) {
  try {
    S.d.settings.dynamicCal = !!on;
    try { save(); } catch (e) { }
    try { render(); } catch (e) { }
    try { if (on) startCloudCycle(); else stopCloudCycle(); } catch (e) { }
  } catch (e) { }
}


function mycWeatherCfg() {
  var DEF = {
    enabled: true,
    type: 'auto',
    speed: 40,
    density: 25,
    scope: 'page',
    cfgV: 3
  };

  try {
    if (!S.d.settings.weather) S.d.settings.weather = {};
    var w = S.d.settings.weather;

    /* یک‌بار: مقیاس سبک (پیش‌فرض ۲۵ از ۱۰۰) */
    if (w.cfgV !== 3) {
      w.density = 25;
      w.cfgV = 3;
      if (!w.scope) w.scope = 'page';
      try { save(); } catch (e) { }
    }

    for (var k in DEF) {
      if (!DEF.hasOwnProperty(k)) continue;
      if (typeof w[k] === 'undefined') w[k] = DEF[k];
    }

    if (!w.scope) w.scope = 'page';

    return w;
  } catch (e) {
    return { enabled: true, type: 'auto', speed: 40, density: 25, scope: 'page', cfgV: 3 };
  }
}

/* فصل جاری → نوع افکت */
function mycWeatherSeason() {
  try {
    /* اولویت: تاریخ نمایش‌داده‌شده در برنامه (همان فصلی که روی کارت دیده می‌شود) */
    var j = null;

    try {
      if (typeof VIEW_DATE !== 'undefined' && VIEW_DATE) j = d2j(VIEW_DATE);
    } catch (e) { j = null; }

    if (!j) {
      try { j = (typeof todayJalali === 'function') ? todayJalali() : null; } catch (e) { j = null; }
    }

    if (!j) return 'leaf';

    var m = Number(j.jm) || 1;

    if (m >= 1 && m <= 3) return 'petal';   /* بهار: گلبرگ */
    if (m >= 4 && m <= 6) return 'sun';     /* تابستان: تلألو آفتاب */
    if (m >= 7 && m <= 9) return 'leaf';    /* پاییز: برگریزان */
    return 'snow';                          /* زمستان: برف */
  } catch (e) {
    return 'leaf';
  }
}

function mycWeatherType() {
  var c = mycWeatherCfg();
  if (c.type === 'auto') return mycWeatherSeason();
  return c.type;
}

function mycIsDay() {
  try {
    var t = (window.MYC_PRAYER && window.MYC_PRAYER.times) ? window.MYC_PRAYER.times() : null;
    if (!t || !isFinite(t.sunrise) || !isFinite(t.sunset)) return true;
    var now = new Date();
    var cur = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    return cur >= t.sunrise && cur <= t.sunset;
  } catch (e) { return true; }
}

function mycWeatherResolvedType() {
  var raw = mycWeatherType();
  if (raw === 'sun') return mycIsDay() ? 'summer' : 'firefly';
  return raw;
}

function mycWeatherMaybeSwitch() {
  try {
    if (!S || S.tab !== 'home') return;
    var c = mycWeatherCfg();
    if (!c.enabled || c.type === 'none') return;
    var t = mycWeatherResolvedType();
    if (!t || t === 'none') return;
    if (window.__mycWeatherCur !== t) mycWeatherRefresh();
  } catch (e) { }
}

function mycWeatherSave() {
  try { save(); } catch (e) { }
}

function mycWeatherRefresh() {

  try {
    if (!window.HQWeatherFX) return;

    var card = document.querySelector('#app .datecard') || document.querySelector('.datecard');

    if (__mycWeatherFX && __mycWeatherFX.stop) {
      try { __mycWeatherFX.stop(); } catch (e) { }
      __mycWeatherFX = null;
    }

    var c = mycWeatherCfg();

    if (!c.enabled || c.type === 'none') return;

    var type = mycWeatherResolvedType();
    if (!type || type === 'none') return;
    window.__mycWeatherCur = type;

    var sp = (Number(c.speed) || 40) / 100;
    var speed = 0.12 + sp * 0.63;

    var dens = Math.round(6 + ((Number(c.density) || 25) / 100) * 34);

    /* گستره: کل صفحه (پیش‌فرض) یا فقط کارت تقویم */
    if ((c.scope || 'page') === 'page') {
      var layer = document.getElementById('fxLayer');
      if (!layer) {
        layer = document.createElement('div');
        layer.id = 'fxLayer';
        layer.className = 'fx-layer';
        document.body.appendChild(layer);
      }

      layer.innerHTML = '';

      __mycWeatherFX = HQWeatherFX.start(layer, {
        type: type,
        density: dens,
        speed: speed,
        size: 0.95
      });

      return;
    }

    var oldLayer = document.getElementById('fxLayer');
    if (oldLayer) oldLayer.remove();

    if (!card) return;
    if (!card.style.position) card.style.position = 'relative';

    __mycWeatherFX = HQWeatherFX.start(card, {
      type: type,
      density: dens,
      speed: speed,
      size: 0.85
    });
  } catch (e) { }
}

function mycWeatherSettings() {
  try {
    var c = mycWeatherCfg();
    var dlg = document.getElementById('wxSettingsDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'wxSettingsDlg';
      dlg.className = 'wx-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="wx-head"><button type="button" class="wx-x" id="wxX">‹</button>' +
        '  <div class="wx-t">طبیعت و فصل‌ها</div>' +
        '  <button type="button" class="wx-done" id="wxClose">بستن</button></div>' +
        '<div class="wx-scroll">' +
        '  <div class="wx-sub">افکت هر فصل، همان حال‌وهوای خودش را دارد؛ انتخاب کن یا خودکار بگذار.</div>' +
        '  <div class="wx-grid" id="wxGrid"></div>' +
        '  <div class="wx-lbl">گسترهٔ افکت</div>' +
        '  <div class="wx-seg" id="wxScope"></div>' +
        '  <div class="wx-preview" id="wxPreview"></div>' +
        '  <label class="wx-sw"><input id="wxEnabled" type="checkbox"><i></i><b>نمایش افکت فصل</b></label>' +
        '  <div class="wx-range"><label>سرعت <b id="wxSpeedVal">40</b></label><input id="wxSpeed" type="range" min="10" max="100" step="5"></div>' +
        '  <div class="wx-range"><label>تعداد <b id="wxDensVal">45</b></label><input id="wxDens" type="range" min="10" max="100" step="5"></div>' +
        '</div>' +
        '</form>';

      document.body.appendChild(dlg);
      var stopPrev = function () { try { if (__mycWxPreview && __mycWxPreview.stop) __mycWxPreview.stop(); } catch (e) { } __mycWxPreview = null; try { if (typeof __mycWxT1 !== 'undefined' && __mycWxT1) clearTimeout(__mycWxT1); if (typeof __mycWxT2 !== 'undefined' && __mycWxT2) clearTimeout(__mycWxT2); __mycWxT1 = __mycWxT2 = 0; } catch (e) { } };
      dlg.querySelector('#wxX').onclick = function () { stopPrev(); try { dlg.close(); } catch (e) { } };
      dlg.querySelector('#wxClose').onclick = function () { stopPrev(); try { dlg.close(); } catch (e) { } };
      dlg.addEventListener('close', stopPrev);
    }

    var SEASONS = [
      ['auto', 'خودکار', 'فصل جاری', '🍃'],
      ['petal', 'بهار', 'گلبرگ محمدی', '🌸'],
      ['sun', 'تابستان', 'پروانه و تلألو نور', '☀️'],
      ['leaf', 'پاییز', 'برگریزان', '🍂'],
      ['snow', 'زمستان', 'برف', '❄️']
    ];

    var grid = dlg.querySelector('#wxGrid');
    grid.textContent = '';

    SEASONS.forEach(function (s0) {
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.className = 'wx-card' + ((c.type || 'auto') === s0[0] ? ' on' : '');
      b2.dataset.k = s0[0];
      b2.innerHTML = '<span class="wx-ico">' + s0[3] + '</span><b>' + s0[1] + '</b><i>' + s0[2] + '</i>';

      b2.onclick = function () {
        c.type = s0[0];
        mycWeatherSave();
        grid.querySelectorAll('.wx-card').forEach(function (x) { x.classList.remove('on'); });
        b2.classList.add('on');
        mycWeatherRefresh();
        wxPreview();
      };

      grid.appendChild(b2);
    });

    /* گسترهٔ افکت: کل صفحه یا فقط تقویم */
    var scopeBox = dlg.querySelector('#wxScope');
    if (scopeBox) {
      scopeBox.textContent = '';

      [['page', 'کل صفحه'], ['card', 'فقط تقویم']].forEach(function (o) {
        var b3 = document.createElement('button');
        b3.type = 'button';
        b3.textContent = o[1];
        if ((c.scope || 'page') === o[0]) b3.classList.add('on');

        b3.onclick = function () {
          c.scope = o[0];
          mycWeatherSave();
          scopeBox.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
          b3.classList.add('on');
          mycWeatherRefresh();
          wxPreview();
        };

        scopeBox.appendChild(b3);
      });
    }

    function wxPreview() {
      try {
        if (!dlg.open) return;
        var box = dlg.querySelector('#wxPreview');
        box.textContent = '';

        if (!window.HQWeatherFX) return;
        try { if (__mycWxPreview && __mycWxPreview.stop) __mycWxPreview.stop(); } catch (e) { }
        __mycWxPreview = null;

        var type = mycWeatherResolvedType();
        if (!type || type === 'none') return;

        var sp = (Number(c.speed) || 40) / 100;
        var ds = Math.round(10 + ((Number(c.density) || 45) / 100) * 26);

        __mycWxPreview = HQWeatherFX.start(box, {
          type: type,
          density: ds,
          speed: 0.12 + sp * 0.63,
          size: 1
        });
      } catch (e) { }
    }

    var en = dlg.querySelector('#wxEnabled');
    en.checked = !!c.enabled;
    en.onchange = function () { c.enabled = en.checked; mycWeatherSave(); try { if (!c.enabled && __mycWxPreview && __mycWxPreview.stop) { __mycWxPreview.stop(); __mycWxPreview = null; } } catch (e) { } mycWeatherRefresh(); };

    var sp = dlg.querySelector('#wxSpeed');
    var spv = dlg.querySelector('#wxSpeedVal');
    sp.value = c.speed || 40;
    spv.textContent = fa(sp.value);
    sp.oninput = function () {
      c.speed = Number(sp.value); spv.textContent = fa(sp.value); mycWeatherSave();
      var v = 0.12 + (Number(c.speed) || 40) / 100 * 0.63;
      try { if (__mycWeatherFX && __mycWeatherFX.setSpeed) __mycWeatherFX.setSpeed(v); else mycWeatherRefresh(); } catch (e) { }
      try { if (__mycWxPreview && __mycWxPreview.setSpeed) __mycWxPreview.setSpeed(v); } catch (e) { }
    };

    var dn = dlg.querySelector('#wxDens');
    var dnv = dlg.querySelector('#wxDensVal');
    dn.value = c.density || 45;
    dnv.textContent = fa(dn.value);
    dn.oninput = function () {
      c.density = Number(dn.value); dnv.textContent = fa(dn.value); mycWeatherSave();
      var v = Math.round(6 + ((Number(c.density) || 25) / 100) * 34);
      var pv = Math.round(10 + ((Number(c.density) || 25) / 100) * 26);
      try { if (__mycWeatherFX && __mycWeatherFX.setDensity) __mycWeatherFX.setDensity(v); else mycWeatherRefresh(); } catch (e) { }
      try { if (__mycWxPreview && __mycWxPreview.setDensity) __mycWxPreview.setDensity(pv); } catch (e) { }
    };

    if (!dlg.open) dlg.showModal();
    /* پیش‌نمایش باید بعد از باز شدن ساخته شود تا اندازه داشته باشد */
    try { if (__mycWxT1) clearTimeout(__mycWxT1); if (__mycWxT2) clearTimeout(__mycWxT2); } catch (e) { }
    __mycWxT1 = setTimeout(wxPreview, 120);
    __mycWxT2 = setTimeout(wxPreview, 420);
  } catch (e) { }
}

/* ================= زمینه‌ها و طرح‌ها ================= */
function mycSvcCfg() {
  try {
    if (!S.d.settings.svc) S.d.settings.svc = { show: true, color: '#ffffff', bg: '#0F766E' };
    var v = S.d.settings.svc;
    if (typeof v.show === 'undefined') v.show = true;
    if (!v.color) v.color = '#ffffff';
    if (!v.bg) v.bg = '#0F766E';
    return v;
  } catch (e) {
    return { show: true, color: '#ffffff', bg: '#0F766E' };
  }
}

function mycPrayerBg() {
  try {
    if (!S.d.settings.prayer) S.d.settings.prayer = {};
    var p = S.d.settings.prayer;
    if (!p.bgKind) p.bgKind = 'solid';
    if (!p.bgColor) p.bgColor = '#F8FAFC';
    if (!p.bgPattern) p.bgPattern = 'eslimi';
    return p;
  } catch (e) {
    return { bgKind: 'solid', bgColor: '#F8FAFC', bgPattern: 'eslimi' };
  }
}

function mycStyleSettings() {
  try {
    var dlg = document.getElementById('styleDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'styleDlg';
      dlg.className = 'sty-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="sty-head"><button type="button" class="x" id="styX">‹</button>' +
        '  <div class="t">زمینه‌ها و طرح‌ها</div>' +
        '  <button type="button" class="ok" id="styOk">بستن</button></div>' +
        '<div class="sty-scroll">' +
        '  <div class="sty-card">' +
        '    <div class="sty-ct">🕌 زمینهٔ کارت اوقات شرعی</div>' +
        '    <div class="sty-lbl">نوع زمینه</div>' +
        '    <div class="sty-seg" id="styKind"></div>' +
        '    <div class="sty-lbl">رنگ زمینه</div>' +
        '    <div class="sty-colors" id="styBgCols"></div>' +
        '    <div class="sty-lbl">طرح اسلامی</div>' +
        '    <div class="sty-pats" id="styPats"></div>' +
        '  </div>' +
        '  <div class="sty-card">' +
        '    <div class="sty-ct">🧮 ردیف «خدمات»</div>' +
        '    <label class="sty-sw"><input id="stySvcShow" type="checkbox"><span>نمایش ردیف خدمات</span></label>' +
        '    <div class="sty-lbl">رنگ متن</div>' +
        '    <div class="sty-colors" id="stySvcText"></div>' +
        '    <div class="sty-lbl">رنگ زمینه</div>' +
        '    <div class="sty-colors" id="stySvcBg"></div>' +
        '  </div>' +
        '</div>' +
        '</form>';

      document.body.appendChild(dlg);
      dlg.querySelector('#styX').onclick = function () { try { dlg.close(); } catch (e) { } };
      dlg.querySelector('#styOk').onclick = function () { try { dlg.close(); } catch (e) { } };
      dlg.querySelector('#stySvcShow').onchange = function () {
        mycSvcCfg().show = this.checked;
        save();
        try { render(); } catch (e) { }
      };
    }

    var PATS = [['minaret', 'مناره'], ['eslimi', 'اسلیمی'], ['star', 'ستاره'], ['mihrab', 'محراب']];
    var COLORS = ['#F8FAFC', '#FEF3C7', '#ECFDF5', '#EEF2FF', '#FDF2F8', '#F1F5F9'];
    var TCOL = ['#ffffff', '#0b1220', '#FEF3C7', '#ECFDF5'];
    var BCOL = ['#0F766E', '#7C3AED', '#4F46E5', '#B45309', '#0B7285', '#334155'];

    var pbg = mycPrayerBg();
    var svc = mycSvcCfg();

    /* نوع زمینه */
    var kind = dlg.querySelector('#styKind');
    kind.textContent = '';
    [['solid', 'ساده'], ['pattern', 'طرح‌دار'], ['none', 'بدون']].forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = x[1];
      if ((pbg.bgKind || 'pattern') === x[0]) b.classList.add('on');
      b.onclick = function () {
        pbg.bgKind = x[0];
        save();
        try { render(); } catch (e) { }
        mycStyleSettings();
      };
      kind.appendChild(b);
    });

    /* رنگ زمینهٔ کارت */
    var bgCols = dlg.querySelector('#styBgCols');
    bgCols.textContent = '';
    COLORS.forEach(function (c2) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sty-c' + ((pbg.bgColor || '').toLowerCase() === c2.toLowerCase() ? ' on' : '');
      b.style.background = c2;
      b.onclick = function () {
        pbg.bgColor = c2;
        save();
        try { render(); } catch (e) { }
        mycStyleSettings();
      };
      bgCols.appendChild(b);
    });

    /* طرح‌ها */
    var pats = dlg.querySelector('#styPats');
    pats.textContent = '';
    PATS.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sty-pat pr-bg-' + x[0] + ((pbg.bgPattern || 'eslimi') === x[0] ? ' on' : '');
      b.innerHTML = '<i class="pr-bg-' + x[0] + '"></i>' + x[1];
      b.onclick = function () {
        pbg.bgKind = 'pattern';
        pbg.bgPattern = x[0];
        save();
        try { render(); } catch (e) { }
        mycStyleSettings();
      };
      pats.appendChild(b);
    });

    /* خدمات */
    dlg.querySelector('#stySvcShow').checked = svc.show !== false;

    var stx = dlg.querySelector('#stySvcText');
    stx.textContent = '';
    TCOL.forEach(function (c2) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sty-c' + ((svc.color || '').toLowerCase() === c2.toLowerCase() ? ' on' : '');
      b.style.background = c2;
      b.onclick = function () {
        svc.color = c2;
        save();
        try { render(); } catch (e) { }
        mycStyleSettings();
      };
      stx.appendChild(b);
    });

    var sbg = dlg.querySelector('#stySvcBg');
    sbg.textContent = '';
    BCOL.forEach(function (c2) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sty-c' + ((svc.bg || '').toLowerCase() === c2.toLowerCase() ? ' on' : '');
      b.style.background = c2;
      b.onclick = function () {
        svc.bg = c2;
        save();
        try { render(); } catch (e) { }
        mycStyleSettings();
      };
      sbg.appendChild(b);
    });

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}

window.mycStyleSettings = mycStyleSettings;

/* ---------- لمس دکمه‌های عملیات: اول کیبورد بسته شود، بعد همان لمس اجرا شود ---------- */
(function () {
  if (window.__mycDactGuard) return;
  window.__mycDactGuard = true;

  document.addEventListener('pointerdown', function (ev) {
    try {
      var el2 = ev.target && ev.target.closest ? ev.target.closest('dialog .dact button') : null;
      if (!el2) return;

      var ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
        try { ae.blur(); } catch (e) { }
      }
    } catch (e) { }
  }, true);
})();

window.mycWeatherSettings = mycWeatherSettings;

(function () {
  /* هر بار که صفحهٔ اصلی رندر شد، افکت را دوباره بساز */
  if (typeof window.render === 'function') {
    var _r = window.render;

    window.render = function () {
      var out = _r.apply(this, arguments);

      try {
        if (S && S.tab === 'home') setTimeout(mycWeatherRefresh, 90);
        else if (__mycWeatherFX && __mycWeatherFX.stop) { __mycWeatherFX.stop(); __mycWeatherFX = null; }
      } catch (e) { }

      return out;
    };
  }

  setTimeout(mycWeatherRefresh, 1200);
})();
/* ================= پنل یادآور پیشرفته (HQReminders) ================= */
(function () {
  window.__mycHQRemInit = true;

  function init() {
    try {
      if (!window.HQReminders) return;

      HQReminders.configure({
        storageKey: 'myc_hq_reminders',
        toJalali: function (d) {
          try {
            var j = d2j(jdnOf(d));
            return { jy: j.jy, jm: j.jm, jd: j.jd };
          } catch (e) { return { jy: 0, jm: 0, jd: 0 }; }
        },
        toDate: function (y, m, d) { return { jy: y, jm: m, jd: d }; },
        onToast: function (msg) { try { toast(msg); } catch (e) { } }
      }).mount();
    } catch (e) { }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 900); });
  } else {
    setTimeout(init, 900);
  }
})();

/* ================= پیام تأیید زیبا (جای confirm بومی) ================= */
function mycConfirm(message, onYes, onNo, opts) {
  try {
    var o = opts || {};
    var dlg = document.getElementById('mycConfirmDlg');

    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'mycConfirmDlg';
      dlg.className = 'discard-dlg myc-confirm-dlg';
      dlg.innerHTML =
        '<form method="dialog">' +
        '<div class="dc-hero" id="mcHero">' +
        '  <div class="dc-ico" id="mcIco">؟</div>' +
        '  <div class="dc-title" id="mcTitle">تأیید</div>' +
        '  <div class="dc-sub" id="mcSub"></div>' +
        '</div>' +
        '<div class="dc-body">' +
        '  <button type="button" class="dc-btn primary" id="mcYes">بله</button>' +
        '  <button type="button" class="dc-btn" id="mcNo">انصراف</button>' +
        '</div>' +
        '</form>';
      document.body.appendChild(dlg);
    }

    var hero = dlg.querySelector('#mcHero');
    var ico = dlg.querySelector('#mcIco');
    var title = dlg.querySelector('#mcTitle');
    var sub = dlg.querySelector('#mcSub');
    var btnYes = dlg.querySelector('#mcYes');
    var btnNo = dlg.querySelector('#mcNo');

    /* ظاهر: danger یا normal */
    var danger = !!o.danger;

    if (hero) {
      hero.className = 'dc-hero ' + (danger ? 'mc-danger' : 'mc-normal');
    }
    if (ico) ico.textContent = o.icon || (danger ? '!' : '؟');
    if (title) title.textContent = o.title || 'تأیید';
    if (sub) sub.textContent = message || '';
    if (btnYes) btnYes.textContent = o.yes || 'بله';
    if (btnNo) btnNo.textContent = o.no || 'انصراف';

    btnYes.onclick = function () {
      try { dlg.close(); } catch (e) { }
      if (onYes) onYes();
    };

    btnNo.onclick = function () {
      try { dlg.close(); } catch (e) { }
      if (onNo) onNo();
    };

    if (!dlg.open) dlg.showModal();
  } catch (e) { }
}


/* ---------- دکمهٔ «بستن» دفترچهٔ یادداشت + کلید بازگشت ---------- */
(function () {
  try {
    if (window.__mycNoteExit) return;
    window.__mycNoteExit = true;

    function bind() {
      var b = document.getElementById('edClose');
      if (!b || b.dataset.bound === '1') return;
      b.dataset.bound = '1';
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { (window.requestCloseEditor || requestCloseEditor)(); } catch (e) { }
      });
    }

    bind();
    setTimeout(bind, 800);
    setInterval(bind, 2000);

    /* کلید بازگشت: اگر دفترچه باز است، اول همان مسیر */
    var prevBack = window.onAndroidBack;
    window.onAndroidBack = function () {
      try {
        var ed = document.getElementById('editor');
        if (ed && !ed.classList.contains('hide')) {
          requestCloseEditor();
          return;
        }
      } catch (e) { }

      if (typeof prevBack === 'function') return prevBack.apply(this, arguments);
    };
  } catch (e) { }
})();

/* ---------- گزینهٔ «نمای پویای تقویم» ---------- */
(function () {
  try {
    if (window.__mycDynCal) return;
    window.__mycDynCal = true;

    function bind() {
      var el2 = document.getElementById('dynamicCalChk');
      if (!el2 || el2.dataset.bound === '1') return;
      el2.dataset.bound = '1';

      try { el2.checked = dynamicCalOn(); } catch (e) { }

      el2.addEventListener('change', function () {
        try { setDynamicCal(el2.checked); } catch (e) { }
      });
    }

    bind();
    setTimeout(bind, 800);
    setInterval(bind, 2000);
  } catch (e) { }
})();

/* ================= ناوبری با استک (بازگشت هوشمند) ================= */
var __mycNavStack = [];
var __mycNavLast = null;
var __mycNavBusy = 0;

/* ترتیب باز شدن دیالوگ‌ها تا «بازگشت» همیشه آخرین پنجره را ببندد */
(function () {
  try {
    var proto = window.HTMLDialogElement && HTMLDialogElement.prototype;
    if (!proto || proto.__mycOrderHooked) return;

    var order = [];
    window.__mycDlgOrder = order;

    var pushOne = function (el) {
      var i = order.indexOf(el);
      if (i >= 0) order.splice(i, 1);
      order.push(el);
    };

    var sm = proto.showModal;
    var sh = proto.show;
    var cl = proto.close;

    proto.showModal = function () { pushOne(this); return sm.apply(this, arguments); };
    proto.show = function () { pushOne(this); return sh.apply(this, arguments); };

    proto.close = function () {
      var i = order.indexOf(this);
      if (i >= 0) order.splice(i, 1);
      return cl.apply(this, arguments);
    };

    proto.__mycOrderHooked = true;
  } catch (e) { }
})();

/* کلیدهای state که ناوبری را می‌سازند */
var __NAV_KEYS = [
  'tab', 'oblTab', 'detailLoan', 'reportYm', 'reportTab',
  'chqFilter', 'accFilter', 'txFilter', 'txRange', 'chqRange', 'loanRange', 'accRange',
  'loanSettled', 'loanQuery', 'chqQuery', 'accQuery', 'txQuery', 'txSort', 'txDir',
  'chqSort', 'chqDir', 'loanSort', 'loanDir', 'accSort', 'accDir',
  'chqPage', 'txPage', 'accPage', 'loanPage', 'chqCustom', 'accCustom',
  'calY', 'calM', 'calSel', 'txKind', 'txMonth', 'notesQuery', 'notesSort'
];

/* اسکرول را در همان لحظه‌ای که کاربر دست می‌زند ثبت کن */
var __mycScrollAtAction = null;

(function () {
  if (window.__mycScrollHook) return;
  window.__mycScrollHook = true;

  var grab = function () {
    try {
      var v0 = document.getElementById('view');
      __mycScrollAtAction = {
        w: (window.scrollY || window.pageYOffset || 0),
        v: v0 ? (v0.scrollTop || 0) : 0,
        b: (document.body && document.body.scrollTop) || 0,
        d: (document.documentElement && document.documentElement.scrollTop) || 0,
        t: Date.now()
      };
    } catch (e) { }
  };

  document.addEventListener('pointerdown', grab, true);
  document.addEventListener('touchstart', grab, { capture: true, passive: true });
  document.addEventListener('keydown', grab, true);
})();


function __navSnap() {
  var o = {};

  for (var i = 0; i < __NAV_KEYS.length; i++) {
    var k = __NAV_KEYS[i];
    if (typeof S[k] !== 'undefined') o[k] = S[k];
  }

  try {
    o.__sel = JSON.stringify(S.sel || {});
  } catch (e) { o.__sel = ''; }

  try {
    var v0 = document.getElementById('view');
    var __sc = null;

    try {
      if (__mycScrollAtAction && (Date.now() - __mycScrollAtAction.t) < 2500) {
        __sc = { w: __mycScrollAtAction.w, v: __mycScrollAtAction.v, b: __mycScrollAtAction.b, d: __mycScrollAtAction.d };
      }
    } catch (e) { }

    if (!__sc) {
      __sc = {
        w: (window.scrollY || window.pageYOffset || 0),
        v: (function () { var v0 = document.getElementById('view'); return v0 ? (v0.scrollTop || 0) : 0; })(),
        b: (document.body && document.body.scrollTop) || 0,
        d: (document.documentElement && document.documentElement.scrollTop) || 0
      };
    }

    o.__scroll = JSON.stringify(__sc);
  } catch (e) { o.__scroll = ''; }

  return o;
}

function __navKey(o) {
  var parts = [];

  for (var k in o) {
    if (!o.hasOwnProperty(k)) continue;
    if (k === '__scroll') continue;
    parts.push(k + '=' + String(o[k]));
  }

  return parts.sort().join('|');
}

/* قبل از هر رندر: اگر state تغییر کرده، حالت قبلی را ذخیره کن */
function __navTick() {
  try {
    var cur = __navSnap();
    var curKey = __navKey(cur);

    if (__mycNavLast && __mycNavLast.key !== curKey) {
      /* اسکرول لحظهٔ خروج را در همان ورودی ذخیره کن (نه اسکرول رندر قبلی) */
      try { __mycNavLast.state.__scroll = cur.__scroll; } catch (e) { }

      __mycNavStack.push(__mycNavLast);
      /* بدون سقف مصنوعی؛ فقط برای امنیت حافظه در حد بسیار بالا */
      if (__mycNavStack.length > 500) __mycNavStack.shift();
    }

    __mycNavLast = { key: curKey, state: cur };
  } catch (e) { }
}

/* اعمال یک حالت ذخیره‌شده */
/* بازگردانی دقیق اسکرول با چند تلاش (بعد از چیدمان و فونت/تصویر) */
function __mycRestoreScroll(sc) {
  if (!sc) return;

  var apply = function () {
    try {
      if (sc.w) { try { window.scrollTo(0, sc.w); } catch (e) { } }
      var v = document.getElementById('view');
      if (v && sc.v) v.scrollTop = sc.v;
      if (sc.b && document.body) document.body.scrollTop = sc.b;
      if (sc.d && document.documentElement) document.documentElement.scrollTop = sc.d;
    } catch (e) { }
  };

  apply();
  try { requestAnimationFrame(apply); } catch (e) { }
  [70, 170, 340, 620].forEach(function (ms) { setTimeout(apply, ms); });
}


function __navApply(entry) {
  if (!entry || !entry.state) return false;

  var st = entry.state;

  try {
    for (var k in st) {
      if (!st.hasOwnProperty(k)) continue;
      if (k === '__scroll') continue;

      if (k === '__sel') {
        try { S.sel = JSON.parse(st[k]); } catch (e) { }
        continue;
      }

      if (typeof S[k] !== 'undefined') S[k] = st[k];
    }
  } catch (e) { }

  try { render(); } catch (e) { }

  /* بازگرداندن دقیق جای اسکرول (ویو، بدنه و پنجره) */
  try {
    var scRead = function () {
      var sc = null;
      try { sc = JSON.parse(st.__scroll); } catch (e) { sc = null; }
      if (sc === null || typeof sc !== 'object') {
        var n = Number(st.__scroll) || 0;
        sc = { w: n, v: n, b: n, d: n };
      }
      return sc;
    };

    var sc1 = scRead();
    window.__mycPendingScroll = sc1;
    try { render(); } catch (e) { }

    __mycRestoreScroll(sc1);
  } catch (e) { }

  return true;
}

/* آیا دیالوگ بازی هست؟ (آخرین بازشده = بالاترین) */
function __navOpenDialog() {
  try {
    var order = window.__mycDlgOrder || [];
    for (var i = order.length - 1; i >= 0; i--) {
      var d = order[i];
      if (d && d.open) return d;
    }

    var list = document.querySelectorAll('dialog[open]');
    return list.length ? list[list.length - 1] : null;
  } catch (e) { return null; }
}

/* هستهٔ بازگشت: خروجی true یعنی هندل شد */
function __mycBack() {
  if (__mycNavBusy) return true;

  __mycNavBusy = 1;

  try {
    /* ۱) دیالوگ باز → ببند */
    var dlg = __navOpenDialog();

    if (dlg) {
      try { dlg.close(); } catch (e) { }
      __mycNavBusy = 0;
      return true;
    }

    /* ۲) استک → یک مرحله عقب */
    if (__mycNavStack.length) {
      var entry = __mycNavStack.pop();

      /* آخرین حالت هم باید عقب برود تا تکرار نشود */
      __mycNavLast = entry;

      __mycNavBusy = 0;
      __applyNavAsync(entry);
      return true;
    }

    /* ۳) تب غیر خانه → خانه */
    if (S.tab !== 'home' || S.detailLoan) {
      S.tab = 'home';
      S.detailLoan = null;
      __mycNavLast = null;

      try { render(); } catch (e) { }

      __mycNavBusy = 0;
      return true;
    }

    __mycNavBusy = 0;
    return false;
  } catch (e) {
    __mycNavBusy = 0;
    return false;
  }
}

/* اعمال حالت بدون قفل */
function __applyNavAsync(entry) {
  __mycNavBusy = 1;

  try {
    __navApply(entry);
  } catch (e) { }

  setTimeout(function () { __mycNavBusy = 0; }, 60);
}

/* دکمهٔ فیزیکی بازگشت اندروید */
window.onAndroidBack = function () {
  try {
    if (__mycBack()) return;

    try {
      if (window.AndroidAqsat && typeof AndroidAqsat.exitApp === 'function') {
        AndroidAqsat.exitApp();
        return;
      }
    } catch (e) { }

    try { window.close(); } catch (e) { }
  } catch (e) { }
};

window.mycBack = __mycBack;

/* تازه‌سازی آفتاب/ماه هر دقیقه */
setInterval(function () {
  try {
    if (!S) return;
    var __calOpen = false;
    try { var __dd = document.getElementById('dateDlg'); __calOpen = !!(__dd && __dd.open); } catch (e) { }
    if ((S.tab === 'home' || __calOpen) && dynamicCalOn()) {
      applySunVars();
      refreshSkyIcon();
    }
    if (S.tab === 'home' && typeof mycWeatherMaybeSwitch === 'function') mycWeatherMaybeSwitch();
    try { if (typeof window.mycRingDayCheck === 'function') window.mycRingDayCheck(); } catch (e) { }
  } catch (e) { }
}, 60000);


/* ثبت snapshot قبل از هر رندر */
(function () {
  function hook() {
    try {
      if (typeof window.render === 'function' && !window.render.__navHooked) {
        var orig = window.render;

        var wrapped = function () {
          try { __navTick(); } catch (e) { }
          return orig.apply(this, arguments);
        };

        wrapped.__navHooked = true;
        window.render = wrapped;

        try { render = wrapped; } catch (e) { }

        return true;
      }
    } catch (e) { }

    return false;
  }

  hook();
  setInterval(hook, 1500);
})();

/* ================= صادر کردن توابع پایه برای ماژول‌های بیرونی ================= */
(function () {
  window.__mycGlobalsExported = true;

  var names = ['fa', 'jdnOf', 'effToday', 'todayJdn', 'todayJalali', 'd2j', 'd2g',
               'dateLabel', 'uid', 'toast', 'mycConfirm', 'licDialog', 'renderCal',
               'renderDayRem', 'scheduleNotifications', 'save', 'MONTHS', 'save'];

  names.forEach(function (n) {
    try {
      if (typeof window[n] === 'undefined' && typeof eval('typeof ' + n) !== 'undefined') {
        window[n] = eval(n);
      }
    } catch (e) { }
  });

  /* تابع‌های خاص */
  try { if (typeof window.fa === 'undefined') window.fa = fa; } catch (e) { }
  try { if (typeof window.jdnOf === 'undefined') window.jdnOf = jdnOf; } catch (e) { }
  try { if (typeof window.effToday === 'undefined') window.effToday = effToday; } catch (e) { }
  try { if (typeof window.dateLabel === 'undefined') window.dateLabel = dateLabel; } catch (e) { }
  try { if (typeof window.uid === 'undefined') window.uid = uid; } catch (e) { }
  try { if (typeof window.toast === 'undefined') window.toast = toast; } catch (e) { }
  try { if (typeof window.renderCal === 'undefined') window.renderCal = renderCal; } catch (e) { }
  try { if (typeof window.renderDayRem === 'undefined') window.renderDayRem = renderDayRem; } catch (e) { }
  try { if (typeof window.scheduleNotifications === 'undefined') window.scheduleNotifications = scheduleNotifications; } catch (e) { }
})();
/* دکمهٔ «زمینه‌ها و طرح‌ها» در تنظیمات اصلی */
(function () {
  function bind() {
    var b = document.getElementById('styleBtn');
    if (!b || b.dataset.bound === '1') return;
    b.dataset.bound = '1';
    b.addEventListener('click', function () {
      try { if (window.mycStyleSettings) window.mycStyleSettings(); } catch (e) { }
    });
  }
  bind();
  setTimeout(bind, 800);
  setInterval(bind, 2000);
})();

/* دکمهٔ تنظیمات افکت آب‌وهوا در تنظیمات اصلی */
(function () {
  function bind() {
    try {
      var b = document.getElementById('weatherBtn');
      if (!b || b.dataset.bound === '1') return;
      b.dataset.bound = '1';

      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { if (window.mycWeatherSettings) window.mycWeatherSettings(); } catch (e) { }
      });
    } catch (e) { }
  }

  setInterval(bind, 1200);
  setTimeout(bind, 600);
})();

/* ================= خواندن مبلغ با ویرگول ================= */
function mycAmountOf(id) {
  try {
    var el = document.getElementById(id);
    if (!el) return 0;

    var raw = String(el.value || '').replace(/[^\d]/g, '');
    return Math.round(Number(raw) || 0);
  } catch (e) {
    return 0;
  }
}

/* نگهبان وضعیت صیاد: هر بار دیالوگ چک باز است همگام شود */
(function () {
  window.__sayadWatch = true;

  setInterval(function () {
    try {
      var d = document.getElementById('chqDlg');
      if (!d || !d.open) return;
      if (typeof syncSayad === 'function') syncSayad();
    } catch (e) { }
  }, 700);
})();


/* ================= پیام هوشمند «چه کاری انجام شد» ================= */
function mycSmartSaved(opts) {
  try {
    var o = opts || {};
    var nm = '';
    try { nm = userName() || ''; } catch (e) { }

    var rows = [];

    (o.rows || []).forEach(function (r) {
      if (!r || !r.k || !r.v) return;
      rows.push('<div class="bk-row"><span>' + r.k + '</span><b>' + r.v + '</b></div>');
    });

    var title = (nm ? nm + ' جان، ' : '') + (o.title || 'ثبت شد') + ' ✅';

    licDialog(
      title,
      '<div class="bk-file">' + rows.join('') + '</div>' +
      (o.note ? '<p class="lic-hint">' + o.note + '</p>' : ''),
      [{ t: o.btn || 'عالی', primary: true }]
    );

    return true;
  } catch (e) {
    try { toast(opts && opts.title ? opts.title : 'ثبت شد'); } catch (e2) { }
    return false;
  }
}

/* ---------- پیام‌های زیبای بخش یادداشت ---------- */
function noteEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function mycNoteSaved(noteTitle) {
  var nm = '';
  try { nm = userName() || ''; } catch (e) { }

  var t = String(noteTitle || '').trim() || 'بدون نام';

  var html =
    '<div class="note-msg ok">' +
    '<div class="note-main">یادداشت به نام <b>' + noteEsc(t) + '</b> ذخیره شد</div>' +
    '<div class="note-sub">هر وقت خواستی از فهرست یادداشت‌ها بازش کن و ادامه بده.</div>' +
    '</div>';

  try {
    var d = licDialog((nm ? nm + ' جان، ' : '') + 'یادداشت ذخیره شد', html, [{ t: 'عالی', primary: true }]);
    try {
      var hero = d.querySelector('.lic-icon');
      if (hero) hero.textContent = '✓';
    } catch (e0) { }
    return true;
  } catch (e) {
    toast('یادداشت «' + t + '» ذخیره شد');
    return false;
  }
}

function mycNoteNeedTitle() {
  var nm = '';
  try { nm = userName() || ''; } catch (e) { }

  var html =
    '<div class="note-msg warn">' +
    '<div class="note-main">' + (nm ? noteEsc(nm) + ' جان، ' : '') +
    'حتماً نام یادداشت را قبل از ذخیره وارد کن</div>' +
    '<div class="note-sub">بدون نام، یادداشت ذخیره نمی‌شود.</div>' +
    '</div>';

  try {
    var d = licDialog('نام یادداشت خالی است', html, [
      {
        t: 'نوشتن نام', primary: true, fn: function () {
          try {
            var el2 = document.getElementById('edTitle');
            if (el2) el2.focus();
          } catch (e) { }
        }
      },
      { t: 'بستن' }
    ]);
    try {
      var hero = d.querySelector('.lic-icon');
      if (hero) { hero.textContent = '!'; hero.classList.add('lic-warn'); }
    } catch (e0) { }
    return true;
  } catch (e) {
    toast('اول نام یادداشت را بنویس');
    return false;
  }
}

/* هماهنگ‌سازی نوار سیستم در هر تغییر صفحه/تم */
(function () {
  window.__barsHooked = true;

  function sync() {
    try { if (typeof syncSystemBars === 'function') syncSystemBars(); } catch (e) { }
  }

  sync();
  setTimeout(sync, 800);
  setTimeout(sync, 2200);

  setInterval(sync, 4000);

  try {
    if (typeof window.render === 'function' && !window.render.__barsWrapped) {
      var orig = window.render;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        setTimeout(sync, 60);
        return r;
      };
      wrapped.__barsWrapped = true;
      window.render = wrapped;
      try { render = wrapped; } catch (e) { }
    }
  } catch (e) { }
})();

/* ---------- افکت‌های نوری لوگو: توقف پردازش وقتی دیده نمی‌شود ---------- */
(function () {
  try {
    if (window.__logoFxObserver) return;
    var logo = document.getElementById('aboutBtn');
    if (!logo) return;

    var setPaused = function (p) { try { logo.classList.toggle('lf-paused', !!p); } catch (e) { } };

    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { setPaused(!en.isIntersecting); });
      }, { threshold: 0 });
      io.observe(logo);
      window.__logoFxObserver = io;
    }

    document.addEventListener('visibilitychange', function () {
      setPaused(!!document.hidden);
    });
  } catch (e) { }
})();


/* ---------- پاسخ مخفی: پنج کلیک روی لوگو یا متن پایین «درباره» ---------- */
(function () {
  function init() {
    if (window.__creatorEgg) return;
    window.__creatorEgg = true;

    var about = document.getElementById('aboutDlg');
    var cr = document.getElementById('creatorDlg');
    if (!about || !cr) return;

    var count = 0;
    var last = 0;
    var timer = null;

    function reset() {
      count = 0;
      if (timer) { clearTimeout(timer); timer = null; }
    }

    function bump() {
      var now = Date.now();
      if (now - last > 1500) count = 0;
      last = now;
      count += 1;

      if (timer) clearTimeout(timer);
      timer = setTimeout(reset, 1500);

      if (count >= 5) {
        reset();
        try { about.close(); } catch (e) { }
        setTimeout(function () { try { cr.showModal(); } catch (e) { } }, 90);
      }
    }

    ['ab-logo', 'ab-brand', 'ab-brand-sub', 'ab-mail'].forEach(function (cls) {
      var el = about.querySelector('.' + cls);
      if (!el) return;
      el.style.cursor = 'default';
      el.addEventListener('click', function (ev) {
        try { ev.stopPropagation(); } catch (e) { }
        bump();
      });
    });

    var cb = document.getElementById('creatorClose');
    if (cb) {
      cb.addEventListener('click', function () {
        try { cr.close(); } catch (e) { }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


/* ---------- پیش‌فرض ساعت ۱۰:۱۰ برای یادآور جدید ---------- */
(function () {
  try {
    var dlg = document.getElementById('remDlg');
    if (!dlg || window.__remDefaultTime) return;
    window.__remDefaultTime = true;

    function apply() {
      try {
        var editing = (typeof remEditId !== 'undefined') && remEditId;
        if (editing) return;
        var hh = document.getElementById('remHour');
        var mm = document.getElementById('remMinute');
        if (!hh || !mm) return;
        hh.value = '10';
        mm.value = '10';
      } catch (e) { }
    }

    var orig = dlg.showModal ? dlg.showModal.bind(dlg) : null;
    if (orig) {
      dlg.showModal = function () {
        var r = orig.apply(dlg, arguments);
        apply();
        setTimeout(apply, 80);
        setTimeout(apply, 260);
        return r;
      };
    }
  } catch (e) { }
})();


/* ---------- افکت نوار و صیقل روی همهٔ لوگوهای برنامه ---------- */
(function () {
  if (window.__logoDecoAll) return;
  window.__logoDecoAll = true;

  var SEL = [
    '.topbar .logo',
    '.lock-logo',
    '#lock .logo',
    '.lock .logo',
    '.ab-logo',
    '.splash .logo',
    '.dl-logo',
    '#splash .logo',
    '#lock .badge',
    '.lock .badge',
    '.lock-mini'
  ].join(',');

  function beamSvg(rx) {
    return '<svg class="lf-beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<filter id="lfH' + rx + '" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
      '<filter id="lfC' + rx + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.28"/></filter>' +
      '</defs>' +
      '<rect class="lf-l lf-halo" x="1.5" y="1.5" width="97" height="97" rx="' + rx + '" ry="' + rx + '" pathLength="100" filter="url(#lfH' + rx + ')" style="stroke:#FFD54F;stroke-width:4.4;opacity:.34"/>' +
      '<rect class="lf-l lf-mid" x="1.5" y="1.5" width="97" height="97" rx="' + rx + '" ry="' + rx + '" pathLength="100" style="stroke:#FFD93B;stroke-width:2.8;opacity:.38;stroke-dasharray:18 82"/>' +
      '<rect class="lf-l lf-core" x="1.5" y="1.5" width="97" height="97" rx="' + rx + '" ry="' + rx + '" pathLength="100" filter="url(#lfC' + rx + ')" style="stroke:#FFE45C;stroke-width:1.3;opacity:1"/>' +
      '</svg>';
  }

  function decorate(el) {
    try {
      if (!el || el.dataset.lfHost === '1') return;
      if (el.querySelector(':scope > .lf-clip')) { el.dataset.lfHost = '1'; return; }

      var r = el.getBoundingClientRect();
      var cs = getComputedStyle(el);
      var rad = parseFloat(cs.borderTopLeftRadius) || 0;

      /* عناصر مخفی (دیالوگ بسته) هم آرایش می‌شوند؛ شعاع تقریبی ۳۰٪ */
      var ratio;
      if (r.width > 0) ratio = Math.max(0, Math.min(50, (rad / r.width) * 100));
      else if (/badge/.test(el.className)) ratio = 50;
      else ratio = 30;

      var rx = Math.round(ratio * 100) / 100;

      el.dataset.lfHost = '1';
      el.classList.add('lf-host');

      var clip = document.createElement('span');
      clip.className = 'lf-clip';
      clip.setAttribute('aria-hidden', 'true');
      clip.innerHTML = '<i class="lf-shine"></i>';
      el.appendChild(clip);

      var wrap = document.createElement('div');
      wrap.innerHTML = beamSvg(rx);
      el.appendChild(wrap.firstChild);
    } catch (e) { }
  }

  function scan() {
    try { document.querySelectorAll(SEL).forEach(decorate); } catch (e) { }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { scan(); setTimeout(scan, 700); });
  } else {
    scan(); setTimeout(scan, 700);
  }
  setTimeout(scan, 1800);
  setTimeout(scan, 3500);
  setInterval(scan, 2200);

  try { new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
})();


/* ---------- پنجرهٔ ایمیل دکتر علی دادمان ---------- */
(function () {
  if (window.__crMailWired) return;
  window.__crMailWired = true;

  var MAIL = 'alidad.org@gmail.com';

  function dlgEl() { return document.getElementById('crMailDlg'); }

  function open() {
    var d = dlgEl();
    if (!d) return;
    try { if (!d.open) d.showModal(); } catch (e) { }
  }

  function copyMail() {
    try {
      var done = function () { try { toast('ایمیل کپی شد'); } catch (e) { } };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(MAIL).then(done, function () { fallback(); });
      } else fallback();
    } catch (e) { fallback(); }

    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = MAIL;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-200px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        try { toast('ایمیل کپی شد'); } catch (e) { }
      } catch (e) {
        try { toast(MAIL); } catch (e2) { }
      }
    }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    if (t.closest('#crPhoneBtn')) {
      ev.preventDefault();
      open();
      return;
    }

    if (t.closest('#crMailClose')) {
      try { dlgEl().close(); } catch (e) { }
      return;
    }

    if (t.closest('#crMailCopy')) {
      copyMail();
      return;
    }

    if (t.closest('#crMailSend')) {
      try { window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('MyC'); } catch (e) { }
      return;
    }
  }, true);
})();


/* =========================================================
   دروازهٔ پایان اعتبار + تمدید مخفی
   ========================================================= */
(function () {
  if (window.__mycGate) return;
  window.__mycGate = true;

  var SUPPORT_MAIL = 'Karaneh.SecTech@mail.ir';

  /* هش کدهای تمدید — خودِ کدها هیچ‌جا نوشته نشده‌اند */
  var H1 = 'b212929d17f865c2f665f3cd305c8b7441875d9422e9631da29aee8ceff5a718';
  var H3 = '759b412fedc46db9a93e6fe3f4c06f2fb0c2ff21f3bc0151eb67a8748655e030';
  var HL = '27bf4892d9383a09055d7db42e31d3da11fd9790547019b3c2ada445080492d4';

  var expired = !!window.__MYC_LOCKED__;

  /* ---------- SHA-256 کوچک (بدون نیاز به WebCrypto) ---------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }

    var mathPow = Math.pow, maxWord = mathPow(2, 32), result = '';
    var words = [], asciiBitLength = ascii.length * 8;
    var hash = sha256.h = sha256.h || [];
    var k = sha256.k = sha256.k || [];
    var primeCounter = k.length;

    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      var j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);

    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16);
      var oldHash = hash;
      hash = hash.slice(0, 8);

      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7]
          + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  /* ---------- تشخیص وضعیت ---------- */
  function nativeState() {
    try {
      if (window.AndroidAqsat && AndroidAqsat.licenseState) return String(AndroidAqsat.licenseState());
    } catch (e) { }
    return null;
  }

  var CUTOFF_JDN = 2461490;

  function g2jdn(gy, gm, gd) {
    var a = Math.floor((14 - gm) / 12);
    var y = gy + 4800 - a;
    var m = gm + 12 * a - 3;
    return gd + Math.floor((153 * m + 2) / 5) + 365 * y +
      Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  }

  function todayJdn() {
    var n = new Date();
    return g2jdn(n.getFullYear(), n.getMonth() + 1, n.getDate());
  }

  function localExpired() {
    try {
      var seen = parseInt(localStorage.getItem('myc_guard_jdn') || '0', 10) || 0;
      var ext = parseInt(localStorage.getItem('myc_ext_end') || '0', 10) || 0;
      var t = todayJdn();
      var eff = Math.max(t, seen);
      if (eff > seen) localStorage.setItem('myc_guard_jdn', String(eff));
      return eff >= Math.max(CUTOFF_JDN, ext);
    } catch (e) {
      return false;
    }
  }

  /* همگام‌سازی وضعیت لایسنس داخلی با وضعیت نیتیو */
  function syncAppLicense() {
    try {
      var st = nativeState();
      if (st === null) return;

      var want;
      if (st === 'ok' || st === 'life') want = Date.now() + 3650 * 86400000;
      else if (st === 'expired') want = 1;
      else return;

      var raw = '';
      try { raw = localStorage.getItem('myc_lic_v1') || ''; } catch (e) { raw = ''; }

      var obj = null;
      try { obj = JSON.parse(raw); } catch (e) { obj = null; }
      if (!obj) obj = {};

      var cur = Number(obj.licensedUntil) || 0;
      var isOk = (st === 'ok' || st === 'life');
      if (isOk && cur > Date.now() + 86400000) return;
      if (!isOk && cur === 1) return;

      obj.licensedUntil = want;
      if (isOk) obj.licensed = true;

      var txt = JSON.stringify(obj);
      try { localStorage.setItem('myc_lic_v1', txt); } catch (e) { }
      try { if (window.AndroidAqsat && AndroidAqsat.saveLic) AndroidAqsat.saveLic(txt); } catch (e) { }
    } catch (e) { }
  }

  function refresh() {
    var st = nativeState();
    if (st === 'ok' || st === 'life') expired = false;
    else if (st === 'expired') expired = true;
    else if (st === null) expired = localExpired();
    else expired = !!window.__MYC_LOCKED__;

    syncAppLicense();
    return expired;
  }

  /* اگر نسخه در لایهٔ نیتیو معتبر است، اثر «دستکاری ساعت» در وضعیت داخلی پاک شود
     تا صفحهٔ برنامه پس از ورود، سیاه و مسدود نماند */
  window.__mycHealLicense = function () {
    try {
      var st = nativeState();
      if (st !== 'ok' && st !== 'life') return false;

      var raw = '';
      try { raw = localStorage.getItem('myc_lic_v1') || ''; } catch (e) { raw = ''; }

      var o = null;
      try { o = JSON.parse(raw); } catch (e) { o = null; }
      if (!o) o = {};

      o.tamper = false;
      try { delete o.tamperWhy; } catch (e) { }
      o.lastSeen = Date.now();

      if (st === 'life') {
        o.licensedUntil = Date.now() + 36500 * 86400000;
        o.licensed = true;
      } else if (!(Number(o.licensedUntil) > Date.now())) {
        o.licensedUntil = Date.now() + 3650 * 86400000;
        o.licensed = true;
      }

      var txt = JSON.stringify(o);
      try { localStorage.setItem('myc_lic_v1', txt); } catch (e) { }
      try { if (window.AndroidAqsat && AndroidAqsat.saveLic) AndroidAqsat.saveLic(txt); } catch (e) { }

      return true;
    } catch (e) {
      return false;
    }
  };

  window.__mycExpired = function () { expired = true; showMsg(); };
  window.__mycReloadLicense = function () { if (!refresh()) hideAll(); };

  /* ---------- پنجره‌ها ---------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function msgDlg() {
    var d = document.getElementById('mycExpMsg');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'mycExpMsg';
    d.className = 'exp-dlg';
    d.innerHTML =
      '<form method="dialog">' +
      '  <div class="exp-hero"><div class="exp-ico">⏳</div></div>' +
      '  <h2 class="exp-title">زمان استفاده به پایان رسید</h2>' +
      '  <p class="exp-body">دورهٔ اعتبار این نسخه از MyC به پایان رسیده است. برای ادامهٔ استفاده، لطفاً نرم‌افزار را تمدید کنید.</p>' +
      '  <div class="exp-card">' +
      '    <div class="exp-row"><span>پشتیبانی</span><b dir="ltr">' + SUPPORT_MAIL + '</b></div>' +
      '    <div class="exp-hint">برای هماهنگی تمدید با ما تماس بگیرید؛ در اسرع وقت پاسخ می‌دهیم.</div>' +
      '  </div>' +
      '  <div class="dact">' +
      '    <button type="button" class="primary" id="expMailBtn">تماس با پشتیبانی</button>' +
      '    <button type="button" id="expCloseBtn">بستن</button>' +
      '  </div>' +
      '</form>';
    document.body.appendChild(d);

    d.querySelector('#expCloseBtn').onclick = function () { try { d.close(); } catch (e) { } };
    d.querySelector('#expMailBtn').onclick = function () {
      try { window.location.href = 'mailto:' + SUPPORT_MAIL + '?subject=' + encodeURIComponent('تمدید MyC'); } catch (e) { }
    };

    return d;
  }

  function showMsg() {
    /* اگر برنامه پیام پایان دورهٔ خودش را دارد، همان نمایش داده شود */
    try {
      if (typeof window.showExpiredThanks === 'function') {
        window.showExpiredThanks();
        return;
      }
    } catch (e) { }

    var d = msgDlg();
    if (d.open) return;
    try { d.showModal(); } catch (e) { }
  }

  function hideAll() {
    ['mycExpMsg', 'mycCodeDlg', 'mycGrantDlg'].forEach(function (id) {
      var d = document.getElementById(id);
      if (d && d.open) { try { d.close(); } catch (e) { } }
    });
  }

  /* ---------- پنجرهٔ کد ---------- */
  function codeDlg() {
    var d = document.getElementById('mycCodeDlg');
    if (d) return d;

    d = document.createElement('dialog');
    d.id = 'mycCodeDlg';
    d.className = 'code-dlg';
    d.innerHTML =
      '<form method="dialog">' +
      '  <div class="code-hero">🔑</div>' +
      '  <h2 class="code-title">کد فعال‌سازی</h2>' +
      '  <p class="code-sub">کد دریافتی از پشتیبانی را وارد کنید.</p>' +
      '  <input id="mycCodeInput" class="code-input" type="password" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="••••••••">' +
      '  <div class="code-err" id="mycCodeErr"></div>' +
      '  <div class="dact">' +
      '    <button type="button" class="primary" id="mycCodeOk">تأیید</button>' +
      '    <button type="button" id="mycCodeNo">انصراف</button>' +
      '  </div>' +
      '</form>';
    document.body.appendChild(d);

    d.querySelector('#mycCodeNo').onclick = function () { try { d.close(); } catch (e) { } };
    d.querySelector('#mycCodeOk').onclick = submitCode;

    var inp = d.querySelector('#mycCodeInput');
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); submitCode(); }
    });

    return d;
  }

  function showCode() {
    var d = codeDlg();
    if (d.open) return;
    try { d.showModal(); } catch (e) { }
    var inp = d.querySelector('#mycCodeInput');
    if (inp) { inp.value = ''; setTimeout(function () { try { inp.focus(); } catch (e) { } }, 200); }
    var err = d.querySelector('#mycCodeErr');
    if (err) err.textContent = '';
  }

  function submitCode() {
    var d = codeDlg();
    var inp = d.querySelector('#mycCodeInput');
    var err = d.querySelector('#mycCodeErr');
    var code = (inp && inp.value ? inp.value : '').replace(/[^0-9]/g, '');

    if (code.length < 6) {
      if (err) err.textContent = 'رمز تمدید را کامل وارد کنید.';
      return;
    }

    var h = sha256(code);
    var kind = (h === H1) ? '1m' : (h === H3) ? '3m' : (h === HL) ? 'life' : 'bad';

    /* اگر پل جاوا موجود است، همان‌جا هم اعتبارسنجی و ذخیره می‌شود */
    var native = 'bad';
    try {
      if (window.AndroidAqsat && AndroidAqsat.licenseExtend) native = String(AndroidAqsat.licenseExtend(code));
    } catch (e) { native = 'bad'; }

    if (native === 'bad' && kind === 'bad') {
      if (err) err.textContent = 'رمز تمدید واردشده معتبر نیست.';
      try { if (inp) inp.value = ''; } catch (e) { }
      return;
    }

    var granted = (native !== 'bad') ? native : kind;

    /* ذخیرهٔ محلی برای حالت بدون پل */
    try {
      if (granted === 'life') {
        localStorage.setItem('myc_ext_end', '9999999');
      } else {
        var seenNow = parseInt(localStorage.getItem('myc_guard_jdn') || '0', 10) || 0;
        var base = Math.max(todayJdn(), Math.max(CUTOFF_JDN, seenNow));
        localStorage.setItem('myc_ext_end', String(base + (granted === '1m' ? 30 : 90)));
      }
    } catch (e) { }

    expired = false;
    window.__MYC_LOCKED__ = false;
    try { syncAppLicense(); } catch (e) { }
    try { document.documentElement.removeAttribute('data-locked'); } catch (e) { }

    try { d.close(); } catch (e) { }
    grantMsg(granted);
  }

  /* ---------- پیام نتیجهٔ تمدید ---------- */
  function grantMsg(kind) {
    var d = document.getElementById('mycGrantDlg');

    if (!d) {
      d = document.createElement('dialog');
      d.id = 'mycGrantDlg';
      d.className = 'exp-dlg';
      d.innerHTML =
        '<form method="dialog">' +
        '  <div class="exp-hero"><div class="exp-ico ok">✓</div></div>' +
        '  <h2 class="exp-title" id="grantTitle"></h2>' +
        '  <p class="exp-body" id="grantBody"></p>' +
        '  <div class="exp-card" id="grantCard"></div>' +
        '  <div class="dact"><button type="button" class="primary" id="grantOk">باشه</button></div>' +
        '</form>';
      document.body.appendChild(d);

      d.querySelector('#grantOk').onclick = function () {
        try { d.close(); } catch (e) { }
        try { location.reload(); } catch (e) { }
      };
    }

    var t = d.querySelector('#grantTitle');
    var b = d.querySelector('#grantBody');
    var c = d.querySelector('#grantCard');

    if (kind === 'life') {
      t.textContent = 'تمدید مادام‌العمر فعال شد';
      b.textContent = 'از این پس این نسخه بدون محدودیت زمانی کار می‌کند و نیازی به تمدید دوباره ندارد.';
      c.innerHTML = '<div class="exp-row"><span>وضعیت</span><b>مادام‌العمر</b></div>';
    } else if (kind === '3m') {
      t.textContent = 'سه ماه تمدید شد';
      b.textContent = 'لطفاً در این مدت با پشتیبانی تماس بگیرید تا وضعیت نسخهٔ شما نهایی شود.';
      c.innerHTML = '<div class="exp-row"><span>پشتیبانی</span><b dir="ltr">' + SUPPORT_MAIL + '</b></div>';
    } else {
      t.textContent = 'یک ماه تمدید شد';
      b.textContent = 'لطفاً در این مدت با پشتیبانی تماس بگیرید تا وضعیت نسخهٔ شما نهایی شود.';
      c.innerHTML = '<div class="exp-row"><span>پشتیبانی</span><b dir="ltr">' + SUPPORT_MAIL + '</b></div>';
    }

    try { d.showModal(); } catch (e) { }
  }

  /* ---------- روش جدید فعال‌سازی صفحهٔ کد تمدید ----------
     ۱۲ کلیک روی دایرهٔ مرکزی تقویم صفحهٔ اصلی، با فاصلهٔ > ۵۰۰ms (ساعت یکنواخت).
     دایرهٔ صفحهٔ اختصاصی تقویم و سایر کنترل‌ها شمرده نمی‌شوند. */
  var __codeTapCount = 0;
  var __codeTapLast = 0;
  var __ptrActive = 0;
  var __ptrMulti = false;

  try {
    document.addEventListener('pointerdown', function (ev) {
      try {
        if (typeof ev.pointerType !== 'undefined') {
          if (ev.isPrimary === false) __ptrMulti = true;
          __ptrActive += 1;
          if (__ptrActive > 1) __ptrMulti = true;
        }
      } catch (e) { }
    }, true);
    document.addEventListener('pointerup', function (ev) {
      try { __ptrActive = Math.max(0, __ptrActive - 1); if (__ptrActive === 0) setTimeout(function () { __ptrMulti = false; }, 0); } catch (e) { }
    }, true);
    document.addEventListener('pointercancel', function (ev) {
      try { __ptrActive = Math.max(0, __ptrActive - 1); if (__ptrActive === 0) setTimeout(function () { __ptrMulti = false; }, 0); } catch (e) { }
    }, true);
  } catch (e) { }

  function countCodeTap(ev) {
    try {
      if (__ptrMulti) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var circle = t.closest('.dc-circle');
      if (!circle) return;
      /* فقط دایرهٔ خانه؛ دایرهٔ صفحهٔ اختصاصی تقویم و هر پنجرهٔ باز دیگر شمرده نشود */
      if (circle.closest('#dateDlg') || circle.closest('dialog')) return;
      var codeD = document.getElementById('mycCodeDlg');
      if (codeD && codeD.open) return;
      var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (__codeTapLast && (now - __codeTapLast) <= 500) return; /* کلیک سریع نامعتبر؛ شمارنده تغییر نمی‌کند */
      __codeTapLast = now;
      __codeTapCount += 1;
      if (expired) { ev.preventDefault(); ev.stopPropagation(); }
      if (__codeTapCount >= 12) {
        __codeTapCount = 0;
        __codeTapLast = 0;
        showCode();
      }
    } catch (e) { }
  }

  /* شنونده در فاز capture تا در حالت انقضا هم قابل استفاده باشد و با دوبارکلیک عادی تداخل نکند */
  document.addEventListener('click', countCodeTap, true);

  /* ---------- گرفتن همهٔ لمس‌ها در حالت انقضا ---------- */
  function insideOurDlg(t) {
    return !!(t && t.closest && t.closest('#mycExpMsg, #mycCodeDlg, #mycGrantDlg, #licDlg'));
  }

  document.addEventListener('click', function (ev) {
    if (!expired) return;
    var t = ev.target;
    if (insideOurDlg(t)) return;

    /* روش‌های قدیمی (تنظیمات/بلبل/حلقه) حذف شدند؛ فقط دایرهٔ مرکزی خانه برای روش جدید آزاد است */
    if (t.closest && t.closest('.dc-circle') && !t.closest('#dateDlg')) {
      return; /* شمارش در countCodeTap انجام می‌شود */
    }

    ev.preventDefault();
    ev.stopPropagation();
    showMsg();
  }, true);

  /* ---------- پنهان‌کردن قفل رمز در حالت انقضا ---------- */
  function hideLock() {
    if (!expired) return;
    try {
      var lk = document.getElementById('lock');
      if (lk && !lk.classList.contains('hide')) lk.classList.add('hide');
    } catch (e) { }
  }

  /* ---------- راه‌اندازی ---------- */
  setTimeout(function () {
    if (refresh()) {
      setTimeout(showMsg, 900);
      setInterval(hideLock, 700);
    }
    hideLock();
  }, 600);

  setInterval(function () {
    if (!expired) { refresh(); }
    hideLock();
  }, 1500);
})();


/* ---------- به‌روزرسانی در جای دایره‌های صفحهٔ اصلی (بدون بازسازی صفحه) ---------- */
(function () {
  if (window.__mycRingSync) return;
  window.__mycRingSync = true;

  var BUCKETS = ['today', 'tomorrow', 'd23', 'd45'];

  function refresh() {
    try {
      if (typeof S === 'undefined' || !S || S.tab !== 'home') return;
      var box = document.getElementById('rings');
      if (!box) return;
      var counts = ringCounts();
      var rings = box.querySelectorAll('.ring');
      for (var i = 0; i < rings.length; i++) {
        var row = rings[i];
        var bucket = null;
        for (var k = 0; k < BUCKETS.length; k++) {
          if (row.classList.contains(BUCKETS[k])) { bucket = BUCKETS[k]; break; }
        }
        if (!bucket) continue;
        var n = counts[bucket] || 0;
        var cnt = row.querySelector('.ring-count');
        if (cnt) cnt.textContent = n > 0 ? fa(n) : '';
        row.classList.toggle('is-empty', n === 0);
      }
    } catch (e) { }
  }

  function dayCheck() {
    try {
      var d = todayJdn();
      if (d !== window.__mycRingDay) {
        window.__mycRingDay = d;
        refresh();
      }
    } catch (e) { }
  }

  /* هر ذخیره فقط دایره‌ها را در جا به‌روز می‌کند؛ صفحه بازسازی نمی‌شود. */
  try {
    var _save = window.save;
    if (typeof _save === 'function' && !_save.__mycRingWrapped) {
      var wrapped = function () {
        var r = _save.apply(this, arguments);
        try { refresh(); } catch (e) { }
        return r;
      };
      wrapped.__mycRingWrapped = true;
      window.save = wrapped;
    }
  } catch (e) { }

  /* روزِ جدید: یک زمان‌بند دقیق برای نیمه‌شب + بررسی در تیک دقیقه‌ای موجود و بازگشت به برنامه */
  window.__mycRingDay = (function () { try { return todayJdn(); } catch (e) { return 0; } })();

  function scheduleMidnight() {
    try {
      var now = new Date();
      var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 80);
      var ms = Math.max(1000, next.getTime() - now.getTime());
      setTimeout(function () {
        dayCheck();
        scheduleMidnight();
      }, ms);
    } catch (e) { }
  }
  scheduleMidnight();

  try {
    document.addEventListener('visibilitychange', function () { if (!document.hidden) dayCheck(); });
    window.addEventListener('focus', dayCheck);
  } catch (e) { }

  window.mycRefreshRings = refresh;
  window.mycRingDayCheck = dayCheck;

  /* اگر همین حالا روی صفحهٔ خانه هستیم، همگام‌سازی اولیه */
  try { refresh(); } catch (e) { }
})();


/* ---------- دکمهٔ «ذخیره» یادآور: اولین لمس هم ثبت شود ---------- */
(function () {
  if (window.__mycRemSaveTap) return;
  window.__mycRemSaveTap = true;

  function ready() {
    var frm = document.getElementById('remFrm');
    if (!frm) return;
    if (frm.dataset.saveTap === '1') return;
    frm.dataset.saveTap = '1';

    /* لمس روی نوار دکمه‌ها: فوکوس/بلور مزاحم را کنار بزن و ذخیره کن */
    var bar = frm.querySelector('.dact');
    if (!bar) return;

    bar.addEventListener('pointerdown', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button[type="submit"]') : null;
      if (!b) return;

      try {
        var ae = document.activeElement;
        if (ae && ae !== b && typeof ae.blur === 'function') ae.blur();
      } catch (e) { }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }
  setTimeout(ready, 800);
  setTimeout(ready, 2000);
})();

/* =========================================================
   اتصال کنترل‌های تنظیمات (تم، فونت، چک‌باکس‌ها، حالت کلیک)
   ========================================================= */
(function () {
  'use strict';

  function st() {
    try {
      if (typeof S !== 'undefined' && S && S.d && S.d.settings) return S.d.settings;
    } catch (e) { }
    return null;
  }
  function save2() { try { save(); } catch (e) { } }

  function applyFont(scale) {
    var k = Math.max(1, Math.min(10, Number(scale) || 5));
    var zoom = 0.90 + k * 0.022;
    zoom = Math.round(zoom * 1000) / 1000;
    try { document.body.style.zoom = String(zoom); } catch (e) { }
    var v = document.getElementById('fsVal');
    if (v) { try { v.textContent = fa(k); } catch (e) { v.textContent = String(k); } }
  }

  function sync() {
    var s = st(); if (!s) return;
    var dlg = document.getElementById('settingsDlg'); if (!dlg) return;

    dlg.querySelectorAll('#themeSeg button').forEach(function (b) {
      b.classList.toggle('on', (s.theme || 'system') === b.getAttribute('data-theme'));
    });

    dlg.querySelectorAll('#tapModeSeg button').forEach(function (b) {
      b.classList.toggle('on', (s.tapMode || 'single') === b.getAttribute('data-tap'));
    });

    var fs = dlg.querySelector('#fsRange');
    if (fs) fs.value = String(s.fontScale || 5);

    var map = { seasonChk: 'seasonal', fxChk: 'fx', scrollChk: 'scrollHint', welcomeChk: 'welcome', soundChk: 'sound', tapHintChk: 'tapHint', dynamicCalChk: 'dynamicCal' };
    Object.keys(map).forEach(function (id) {
      var el = dlg.querySelector('#' + id); if (!el) return;
      var val = s[map[id]];
      el.checked = (val === undefined) ? el.defaultChecked : !!val;
    });

    applyFont(s.fontScale || 5);
  }

  function wire() {
    var s = st(); if (!s) return;
    var dlg = document.getElementById('settingsDlg'); if (!dlg) return;

    if (dlg.dataset.wired === '1') { sync(); return; }
    dlg.dataset.wired = '1';

    /* تم */
    dlg.querySelectorAll('#themeSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        s.theme = b.getAttribute('data-theme');
        save2();
        try { applyTheme(); } catch (e) { }
        sync();
        try {
          var t = b.textContent.trim();
          toast(t === 'تیره' ? 'حالت تیره فعال شد' : (t === 'روشن' ? 'حالت روشن فعال شد' : 'هماهنگ با سیستم'));
        } catch (e) { }
      });
    });

    /* اندازهٔ فونت */
    var fs = dlg.querySelector('#fsRange');
    if (fs) {
      fs.addEventListener('input', function () {
        s.fontScale = Number(fs.value) || 5;
        applyFont(s.fontScale);
        save2();
      });
      fs.addEventListener('change', function () { sync(); });
    }

    /* حالت فعال‌سازی */
    dlg.querySelectorAll('#tapModeSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        s.tapMode = b.getAttribute('data-tap');
        save2(); sync();
        try { toast(s.tapMode === 'double' ? 'حالت دو کلیک فعال شد' : 'حالت تک کلیک فعال شد'); } catch (e) { }
      });
    });

    /* چک‌باکس‌ها */
    var map = { seasonChk: 'seasonal', fxChk: 'fx', scrollChk: 'scrollHint', welcomeChk: 'welcome', soundChk: 'sound', tapHintChk: 'tapHint', dynamicCalChk: 'dynamicCal' };
    Object.keys(map).forEach(function (id) {
      var el = dlg.querySelector('#' + id); if (!el) return;
      el.addEventListener('change', function () {
        s[map[id]] = !!el.checked;
        save2();
        try {
          if (id === 'seasonChk' || id === 'fxChk') {
            try { applyTheme(); } catch (e) { }
            try { if (typeof applySeason === 'function') applySeason(); } catch (e) { }
          }
          if (id === 'dynamicCalChk') { try { if (typeof applySeason === 'function') applySeason(); } catch (e) { } }
        } catch (e) { }
        try { render(); } catch (e) { }
      });
    });

    /* نمایش کارت اوقات شرعی */
    var pc = dlg.querySelector('#prayerShowChk');
    if (pc && !pc.dataset.wired) {
      pc.dataset.wired = '1';
      pc.addEventListener('change', function () {
        try {
          if (!s.prayer) s.prayer = {};
          s.prayer.show = !!pc.checked;
          s.prayer.showSet = true;
          save2();
          try { render(); } catch (e) { }
          try { toast(pc.checked ? 'کارت اوقات شرعی نمایش داده می‌شود' : 'کارت اوقات شرعی پنهان شد'); } catch (e) { }
        } catch (e) { }
      });
    }

    if (pc) {
      try {
        var pv = (s.prayer && typeof s.prayer.show !== 'undefined') ? !!s.prayer.show : true;
        pc.checked = pv;
      } catch (e) { pc.checked = true; }
    }

    /* تنظیم تاریخ قمری */
    var hOff = dlg.querySelector('#hijriOffsetSel');
    if (hOff && !hOff.dataset.wired) {
      hOff.dataset.wired = '1';
      hOff.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-off]');
        if (!b) return;
        var v = Number(b.getAttribute('data-off')) || 0;
        s.hijriOffset = Math.max(-2, Math.min(2, v));
        save2();
        hOff.querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('on', Number(x.getAttribute('data-off')) === s.hijriOffset);
        });
        try { renderCal(); } catch (e) { }
        try { render(); } catch (e) { }
        try { toast('تاریخ قمری ' + (v === 0 ? 'پیش‌فرض' : (v > 0 ? '+' + v : String(v)) + ' روز')); } catch (e) { }
      });
    }

    if (hOff) {
      hOff.querySelectorAll('button').forEach(function (x) {
        x.classList.toggle('on', Number(x.getAttribute('data-off')) === Number(s.hijriOffset || 0));
      });
    }

    /* گزینهٔ بی‌اثر «تیزکردن تصویر» پنهان شود */
    var sharp = dlg.querySelector('#sharpChk');
    if (sharp) { var lb = sharp.closest('label'); if (lb) lb.style.display = 'none'; }

    sync();
  }

  window.mycWireSettings = wire;

  document.addEventListener('DOMContentLoaded', function () { setTimeout(wire, 300); });
  setInterval(function () {
    var d = document.getElementById('settingsDlg');
    if (d && d.open) { try { wire(); } catch (e) { } }
  }, 900);
  setTimeout(function () { try { wire(); } catch (e) { } }, 700);

  try { applyFont((st() || {}).fontScale || 5); } catch (e) { }
})();

/* نگهبان: دکمهٔ + یادآور در تقویم همیشه موجود باشد */
setInterval(function () {
  try {
    var d = document.getElementById('dateDlg');
    if (d && d.open) ensureCalAddBtn();
  } catch (e) { }
}, 900);

/* =========================================================
   ثبت با یک لمس (رفع نیاز به دو بار زدن دکمه‌های ذخیره)
   - اگر مرورگر/کیبورد اولین کلیک را بخورد، لمس همان دکمه
     مستقیماً فرم را ارسال می‌کند.
   - ارسال دوباره در فاصلهٔ کوتاه مسدود می‌شود.
   ========================================================= */
(function () {
  'use strict';
  if (window.__mycFastSubmit) return;
  window.__mycFastSubmit = true;

  var pending = null;

  function isSubmitBtn(el) {
    try {
      if (!el || !el.closest) return null;
      return el.closest('button[type="submit"], button[data-submit="1"]');
    } catch (e) { return null; }
  }

  function formOf(btn) {
    try {
      if (btn.form) return btn.form;
      var f = btn.closest('form');
      return f || null;
    } catch (e) { return null; }
  }

  /* جلوگیری از ذخیرهٔ تکراری */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.dataset) return;

    var now = Date.now();
    var last = Number(f.dataset.lastSubmit || 0);

    if (now - last < 700) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }

    f.dataset.lastSubmit = String(now);
  }, true);

  /* لمس دکمه: اگر کلیک بعدی نیاید، خودمان فرم را می‌فرستیم */
  document.addEventListener('touchend', function (ev) {
    var b = isSubmitBtn(ev.target);
    if (!b || b.disabled) return;

    var f = formOf(b);
    if (!f) return;

    if (pending && pending.timer) clearTimeout(pending.timer);

    pending = {
      btn: b,
      form: f,
      at: Date.now(),
      timer: setTimeout(function () {
        if (!pending || pending.btn !== b) return;

        try {
          if (typeof f.requestSubmit === 'function') f.requestSubmit(b);
          else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        } catch (e) { }

        pending = null;
      }, 450)
    };
  }, { passive: true });

  /* اگر کلیک طبیعی رسید، تایمر را لغو کن تا دوبار ثبت نشود */
  document.addEventListener('click', function (ev) {
    if (!pending) return;

    var b = isSubmitBtn(ev.target);
    if (!b) return;

    if (pending.btn === b) {
      if (pending.timer) clearTimeout(pending.timer);
      pending = null;
    }
  }, true);
})();

/* =========================================================
   همگام‌سازی انتخاب صدای آلارم (تنظیمات + فرم یادآور)
   ========================================================= */
(function () {
  'use strict';

  var bound = false;
  var lastSig = '';

  function bindOnce() {
    if (bound) return;
    bound = true;

    var sel = document.getElementById('defAlarmSel');
    if (sel) {
      sel.addEventListener('change', function () {
        try {
          S.d.settings.alarmSound = sel.value;
          save();
          scheduleNotifications();
          toast('صدای پیش‌فرض: ' + alarmTitleOf(sel.value));
        } catch (e) { }
      });
    }

    var prev = document.getElementById('defAlarmPrev');
    if (prev) {
      prev.addEventListener('click', function () {
        try {
          var k = sel ? sel.value : 'system';
          if (k === 'none') { toast('بی‌صدا انتخاب شده است'); return; }
          playAlarmSound(k);
          toast('در حال پخش: ' + alarmTitleOf(k));
        } catch (e) { }
      });
    }
  }

  /* بدون تغییر DOM وقتی لازم نیست (جلوگیری از حلقهٔ MutationObserver) */
  function syncAlarmUI() {
    try {
      bindOnce();

      var cur = (S.d.settings && S.d.settings.alarmSound) || 'system';

      var sel = document.getElementById('defAlarmSel');
      if (sel) {
        if (sel.options.length !== ALARM_SOUNDS.length) fillAlarmSelect(sel, cur);
        else if (sel.value !== cur) sel.value = cur;
      }

      var rsel = document.getElementById('remSoundSel');
      if (rsel && rsel.options.length !== ALARM_SOUNDS.length) fillAlarmSelect(rsel, defaultAlarmKey());

      lastSig = cur;
    } catch (e) { }
  }

  window.mycSyncAlarmUI = syncAlarmUI;

  setInterval(syncAlarmUI, 1200);
  setTimeout(syncAlarmUI, 500);
})();

/* =========================================================
   بیدار باش — ساعت زنگ‌دار کامل (MYC_ALARMS_V1)
   ========================================================= */
(function () {
  'use strict';

  var WAKE_SOUNDS = [
    { k: 'system', t: 'صدای سیستم' },
    { k: 'w1', t: 'سپیدهٔ نرم' },
    { k: 'w2', t: 'زنگ صبح' },
    { k: 'w3', t: 'آواز پرنده' },
    { k: 'w4', t: 'بیدارباش کلاسیک' },
    { k: 'w5', t: 'دیجیتال خروشان' },
    { k: 'w6', t: 'بیدارباش قوی' },
    { k: 'custom', t: 'از موسیقی گوشی…' }
  ];

  var ICONS = ['⏰', '🌅', '☕', '🏃', '💊', '📚', '🕌', '💼', '🎯', '🌙', '🔔', '⏳'];

  var DAYS = [
    { d: 6, t: 'شنبه' }, { d: 0, t: 'یکشنبه' }, { d: 1, t: 'دوشنبه' },
    { d: 2, t: 'سه‌شنبه' }, { d: 3, t: 'چهارشنبه' }, { d: 4, t: 'پنجشنبه' }, { d: 5, t: 'جمعه' }
  ];

  function fa2(n) { try { return window.fa ? fa(n) : String(n); } catch (e) { return String(n); } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function alarms() {
    try {
      if (!Array.isArray(S.d.alarms)) S.d.alarms = [];
      return S.d.alarms;
    } catch (e) { return []; }
  }

  function saveAlarms() {
    try { save(); } catch (e) { }
    try { scheduleAlarms(); } catch (e) { }
    try { renderAlarmPage(); } catch (e) { }
    try { paintAlarmHome(); } catch (e) { }
  }

  function soundTitle(k) {
    for (var i = 0; i < WAKE_SOUNDS.length; i++) if (WAKE_SOUNDS[i].k === k) return WAKE_SOUNDS[i].t;
    if (k && k.indexOf('content://') === 0) return 'آهنگ انتخابی گوشی';
    return 'صدای سیستم';
  }

  /* ---------- محاسبهٔ زمان بعدی ---------- */
  function nextAt(a, fromTs) {
    try {
      var now = new Date(fromTs || Date.now());
      var hh = a.hour | 0, mm = a.minute | 0;

      var days = Array.isArray(a.days) ? a.days.slice() : [];
      if (!days.length) {
        var t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
        if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
        return t.getTime();
      }

      for (var i = 0; i < 8; i++) {
        var d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh, mm, 0, 0);
        if (d2.getTime() <= now.getTime()) continue;
        if (days.indexOf(d2.getDay()) >= 0) return d2.getTime();
      }
      return 0;
    } catch (e) { return 0; }
  }

  function countdownParts(ms) {
    if (!ms || ms <= 0) return { d: 0, h: 0, m: 0, s: 0 };
    var t = Math.max(0, Math.floor(ms / 1000));
    return {
      d: Math.floor(t / 86400),
      h: Math.floor((t % 86400) / 3600),
      m: Math.floor((t % 3600) / 60),
      s: t % 60
    };
  }

  function countdownText(ms) {
    var c = countdownParts(ms);
    if (!c.d && !c.h && !c.m && !c.s) return 'همین حالا';
    var parts = [];
    if (c.d) parts.push(fa2(c.d) + ' روز');
    if (c.h) parts.push(fa2(c.h) + ' ساعت');
    if (c.m) parts.push(fa2(c.m) + ' دقیقه');
    if (!c.d && !c.h && c.m === 0) parts.push(fa2(c.s) + ' ثانیه');
    return parts.join(' و ');
  }

  function daysText(days) {
    if (!days || !days.length) return 'بدون تکرار (یک‌بار)';
    if (days.length === 7) return 'هر روز هفته';
    return days.slice().sort().map(function (d) {
      for (var i = 0; i < DAYS.length; i++) if (DAYS[i].d === d) return DAYS[i].t;
      return '';
    }).filter(Boolean).join('، ');
  }

  /* ---------- پخش صدا ---------- */
  var __wakeAudio = null;

  function playWakeSound(k) {
    try {
      if (window.AndroidAqsat && typeof window.AndroidAqsat.playWakeSound === 'function') {
        window.AndroidAqsat.playWakeSound(k || 'system');
        return;
      }
      if (k && k.charAt(0) === 'w') {
        if (__wakeAudio) { try { __wakeAudio.pause(); } catch (e) { } }
        __wakeAudio = new Audio('audio/wake_' + k.slice(1) + '.mp3');
        __wakeAudio.play().catch(function () { });
      }
    } catch (e) { }
  }

  function stopWakeSound() {
    try {
      if (window.AndroidAqsat && typeof window.AndroidAqsat.stopWakeSound === 'function') window.AndroidAqsat.stopWakeSound();
    } catch (e) { }
    try { if (__wakeAudio) { __wakeAudio.pause(); __wakeAudio = null; } } catch (e) { }
  }

  /* ---------- زمان‌بندی در اندروید ---------- */
  var lastSig = '';

  function scheduleAlarms() {
    try {
      if (!window.AndroidAqsat || typeof window.AndroidAqsat.scheduleAlarms !== 'function') return;

      var items = [];
      alarms().forEach(function (a) {
        if (a.enabled === false) return;
        var at = nextAt(a, Date.now());
        if (!at) return;
        items.push({
          id: a.id,
          at: at,
          hour: a.hour | 0,
          minute: a.minute | 0,
          label: a.label || 'بیدار باش',
          soundKey: a.soundKey || 'system',
          customUri: a.customUri || '',
          vibrate: a.vibrate !== false,
          snoozeMin: a.snoozeMin || 5,
          dismiss: a.dismiss || 'math',
          icon: a.icon || '⏰'
        });
      });

      var sig = JSON.stringify(items);
      if (sig === lastSig) return;
      lastSig = sig;

      window.AndroidAqsat.scheduleAlarms(JSON.stringify({ items: items }));
    } catch (e) { }
  }

  /* =========================================================
     صفحهٔ بیدار باش
     ========================================================= */
  function ensurePage() {
    var dlg = document.getElementById('alarmPageDlg');
    if (dlg) return dlg;

    dlg = document.createElement('dialog');
    dlg.id = 'alarmPageDlg';
    dlg.className = 'alarm-page-dlg';
    dlg.innerHTML =
      '<div class="ap-wrap">' +
      '  <div class="ap-top">' +
      '    <button type="button" class="ap-close" id="apClose" aria-label="بستن">✕</button>' +
      '    <div class="ap-title"><b>بیدار باش</b><i>ساعت زنگ‌دار هوشمند</i></div>' +
      '    <button type="button" class="ap-help" id="apHelp" aria-label="راهنما">؟</button>' +
      '  </div>' +
      '  <div class="ap-hero" id="apHero"></div>' +
      '  <div class="ap-list" id="apList"></div>' +
      '  <div class="ap-foot">' +
      '    <button type="button" class="ap-add" id="apAdd">+ بیدار باش جدید</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(dlg);

    dlg.querySelector('#apClose').onclick = function () { try { dlg.close(); } catch (e) { } };
    dlg.querySelector('#apHelp').onclick = function () {
      try { if (window.MYC_HELP && MYC_HELP.openPage) MYC_HELP.openPage(); } catch (e) { }
    };
    dlg.querySelector('#apAdd').onclick = function () { openAlarmEditor(null); };

    return dlg;
  }

  function renderAlarmPage() {
    var dlg = document.getElementById('alarmPageDlg');
    if (!dlg || !dlg.open) return;

    var hero = dlg.querySelector('#apHero');
    var list = dlg.querySelector('#apList');

    var arr = alarms().slice().sort(function (a, b) {
      var x = nextAt(a, Date.now()) || 0;
      var y = nextAt(b, Date.now()) || 0;
      return x - y;
    });

    var enabled = arr.filter(function (a) { return a.enabled !== false; });
    var next = null, nextTs = 0;

    enabled.forEach(function (a) {
      var t = nextAt(a, Date.now());
      if (t && (!nextTs || t < nextTs)) { nextTs = t; next = a; }
    });

    hero.textContent = '';

    if (next) {
      var big = document.createElement('div');
      big.className = 'ap-hero-big';
      big.textContent = fa2(pad2(next.hour | 0)) + ':' + fa2(pad2(next.minute | 0));

      var lb = document.createElement('div');
      lb.className = 'ap-hero-lb';
      lb.textContent = next.label || 'بیدار باش';

      var cd = document.createElement('div');
      cd.className = 'ap-hero-cd';
      cd.id = 'apHeroCd';
      cd.textContent = countdownText(nextTs - Date.now()) + ' دیگر';

      var meta = document.createElement('div');
      meta.className = 'ap-hero-meta';
      meta.textContent = daysText(next.days) + ' · ' + soundTitle(next.soundKey);

      hero.append(big, lb, cd, meta);
    } else {
      var e = document.createElement('div');
      e.className = 'ap-hero-empty';
      e.innerHTML = '<b>هنوز بیدار باشی نداری</b><span>با دکمهٔ پایین یکی بساز تا صبح‌ها سر وقت بیدار شوی.</span>';
      hero.appendChild(e);
    }

    list.textContent = '';

    if (!arr.length) return;

    arr.forEach(function (a) {
      var on = a.enabled !== false;
      var ts = on ? nextAt(a, Date.now()) : 0;

      var card = document.createElement('div');
      card.className = 'ap-card' + (on ? '' : ' off');

      var ico = document.createElement('button');
      ico.type = 'button';
      ico.className = 'ap-ico';
      ico.textContent = a.icon || '⏰';
      ico.title = 'تغییر علامت';
      ico.onclick = function (ev) { ev.stopPropagation(); pickIcon(a); };

      var mid = document.createElement('button');
      mid.type = 'button';
      mid.className = 'ap-mid';

      var t = document.createElement('b');
      t.className = 'ap-time';
      t.textContent = fa2(pad2(a.hour | 0)) + ':' + fa2(pad2(a.minute | 0));

      var sub = document.createElement('i');
      sub.className = 'ap-sub';
      sub.textContent = (a.label || 'بیدار باش') + ' · ' + daysText(a.days);

      var cd2 = document.createElement('span');
      cd2.className = 'ap-cd';
      cd2.textContent = on ? (countdownText(ts - Date.now()) + ' دیگر') : 'خاموش';

      mid.append(t, sub, cd2);
      mid.onclick = function () { openAlarmEditor(a); };

      var sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'ap-switch' + (on ? ' on' : '');
      sw.setAttribute('aria-label', 'روشن/خاموش');
      sw.innerHTML = '<span class="ap-knob"></span>';
      sw.onclick = function (ev) {
        ev.stopPropagation();
        a.enabled = !on;
        saveAlarms();
        toast(on ? 'بیدار باش خاموش شد' : 'بیدار باش روشن شد');
      };

      card.append(ico, mid, sw);
      list.appendChild(card);
    });
  }

  function tickHero() {
    var dlg = document.getElementById('alarmPageDlg');
    if (!dlg || !dlg.open) return;

    var el2 = document.getElementById('apHeroCd');
    if (!el2) return;

    var arr = alarms().filter(function (a) { return a.enabled !== false; });
    var nextTs = 0;
    arr.forEach(function (a) {
      var t = nextAt(a, Date.now());
      if (t && (!nextTs || t < nextTs)) nextTs = t;
    });

    if (nextTs) el2.textContent = countdownText(nextTs - Date.now()) + ' دیگر';
  }

  /* ---------- انتخاب علامت ---------- */
  function pickIcon(a) {
    var dlg = document.getElementById('alarmIconDlg');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'alarmIconDlg';
      dlg.className = 'alarm-icon-dlg';
      dlg.innerHTML = '<form method="dialog">' +
        '<h2>علامت بیدار باش</h2>' +
        '<div class="ap-icons" id="apIcons"></div>' +
        '<div class="dact"><button type="button" id="apIconClose">بستن</button></div>' +
        '</form>';
      document.body.appendChild(dlg);
      dlg.querySelector('#apIconClose').onclick = function () { try { dlg.close(); } catch (e) { } };
    }

    var box = dlg.querySelector('#apIcons');
    box.textContent = '';

    ICONS.forEach(function (ic) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ap-icon-opt' + ((a.icon || '⏰') === ic ? ' on' : '');
      b.textContent = ic;
      b.onclick = function () {
        a.icon = ic;
        try { dlg.close(); } catch (e) { }
        saveAlarms();
        toast('علامت تغییر کرد');
      };
      box.appendChild(b);
    });

    if (!dlg.open) dlg.showModal();
  }

  /* =========================================================
     ویرایشگر بیدار باش
     ========================================================= */
  function ensureEditor() {
    var dlg = document.getElementById('alarmEditDlg');
    if (dlg) return dlg;

    dlg = document.createElement('dialog');
    dlg.id = 'alarmEditDlg';
    dlg.className = 'alarm-edit-dlg';
    dlg.innerHTML =
      '<form id="alarmFrm">' +
      '  <h2 id="alarmEditTitle">بیدار باش جدید</h2>' +
      '  <div class="ae-time">' +
      '    <select id="aeHour" aria-label="ساعت"></select>' +
      '    <span class="ae-colon">:</span>' +
      '    <select id="aeMinute" aria-label="دقیقه"></select>' +
      '  </div>' +
      '  <label>برچسب <input type="text" id="aeLabel" maxlength="40" placeholder="مثلاً بیدار شدن برای نماز"></label>' +
      '  <div class="ae-sec">' +
      '    <div class="ae-sec-t">تکرار</div>' +
      '    <div class="ae-days" id="aeDays"></div>' +
      '    <div class="ae-repeat">' +
      '      <button type="button" class="ae-chip" data-rep="once">یک‌بار</button>' +
      '      <button type="button" class="ae-chip" data-rep="daily">هر روز</button>' +
      '      <button type="button" class="ae-chip" data-rep="custom">روزهای خاص</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="ae-row"><span>علامت</span><button type="button" class="ae-ico" id="aeIcon">⏰</button></div>' +
      '  <div class="alarm-pick">' +
      '    <div class="alarm-pick-head">' +
      '      <span class="alarm-pick-ico">🔔</span><span class="alarm-pick-tt">زنگ بیدار باش</span>' +
      '      <button type="button" class="alarm-prev" id="aePlay">▶ پخش</button>' +
      '    </div>' +
      '    <select id="aeSound" aria-label="زنگ بیدار باش"></select>' +
      '  </div>' +
      '  <div class="ae-row"><span>ویبره</span><button type="button" class="ae-toggle" id="aeVib">روشن</button></div>' +
      '  <div class="ae-row"><span>تعویق (اسنوز)</span>' +
      '    <select id="aeSnooze"><option value="5">۵ دقیقه</option><option value="10">۱۰ دقیقه</option><option value="15">۱۵ دقیقه</option><option value="20">۲۰ دقیقه</option></select>' +
      '  </div>' +
      '  <div class="ae-row"><span>روش خاموش‌کردن</span>' +
      '    <select id="aeDismiss"><option value="math">حل مسئلهٔ ریاضی</option><option value="tap">لمس دکمه (نگه‌داشتن)</option></select>' +
      '  </div>' +
      '  <div class="ae-row"><span>نمایش روی صفحهٔ اصلی</span><button type="button" class="ae-toggle" id="aeHome">روشن</button></div>' +
      '  <div class="dact">' +
      '    <button type="submit" class="primary">ذخیره</button>' +
      '    <button type="button" id="aeCancel">انصراف</button>' +
      '    <button type="button" id="aeDelete" class="danger hidden">حذف</button>' +
      '  </div>' +
      '</form>';

    document.body.appendChild(dlg);

    for (var hh = 0; hh < 24; hh++) {
      var o = document.createElement('option');
      o.value = hh;
      o.textContent = (typeof fa === 'function' ? fa(pad2(hh)) : pad2(hh));
      dlg.querySelector('#aeHour').appendChild(o);
    }
    for (var mm = 0; mm < 60; mm++) {
      var o2 = document.createElement('option');
      o2.value = mm;
      o2.textContent = (typeof fa === 'function' ? fa(pad2(mm)) : pad2(mm));
      dlg.querySelector('#aeMinute').appendChild(o2);
    }

    dlg.querySelectorAll('.ae-chip').forEach(function (c) {
      c.onclick = function () {
        var mode = c.getAttribute('data-rep');
        var days = [];

        if (mode === 'daily') {
          days = [0, 1, 2, 3, 4, 5, 6];
        } else if (mode === 'custom') {
          days = JSON.parse(dlg.dataset.days || '[]');
        }

        paintDays(dlg, days);
      };
    });

    dlg.querySelector('#aeCancel').onclick = function () { try { dlg.close(); } catch (e) { } };
    dlg.querySelector('#aeDelete').onclick = function () {
      var id = dlg.dataset.id;
      mycConfirm('این بیدار باش حذف شود؟', function () {
        var arr = alarms();
        for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { arr.splice(i, 1); break; }
        try { dlg.close(); } catch (e) { }
        saveAlarms();
        toast('حذف شد');
      }, null, { danger: true, title: 'حذف بیدار باش', icon: '🗑', yes: 'حذف کن' });
    };

    dlg.querySelector('#aeSound').onchange = function () {
      var v = dlg.querySelector('#aeSound').value;
      if (v === 'custom') {
        try {
          if (window.AndroidAqsat && window.AndroidAqsat.pickAlarmSound) {
            window.AndroidAqsat.pickAlarmSound();
          } else {
            toast('انتخاب آهنگ فقط در برنامه ممکن است');
            dlg.querySelector('#aeSound').value = dlg.dataset.lastSound || 'system';
          }
        } catch (e) { }
      }
    };

    dlg.querySelector('#aePlay').onclick = function () {
      var v = dlg.querySelector('#aeSound').value;
      if (v === 'custom' && dlg.dataset.customUri) {
        try { if (window.AndroidAqsat && window.AndroidAqsat.playWakeSound) window.AndroidAqsat.playWakeSound(dlg.dataset.customUri); } catch (e) { }
        return;
      }
      playWakeSound(v);
      toast('در حال پخش: ' + soundTitle(v));
    };

    dlg.querySelector('#alarmFrm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var id = dlg.dataset.id;
      var arr = alarms();
      var rec = null;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) rec = arr[i];

      if (!rec) {
        rec = { id: 'al' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) };
        arr.push(rec);
      }

      rec.hour = parseInt(dlg.querySelector('#aeHour').value, 10) || 0;
      rec.minute = parseInt(dlg.querySelector('#aeMinute').value, 10) || 0;
      rec.label = (dlg.querySelector('#aeLabel').value || '').trim();
      rec.days = JSON.parse(dlg.dataset.days || '[]');
      rec.icon = dlg.dataset.icon || '⏰';
      rec.soundKey = dlg.querySelector('#aeSound').value;
      rec.customUri = dlg.dataset.customUri || '';
      rec.vibrate = dlg.dataset.vib !== '0';
      rec.snoozeMin = parseInt(dlg.querySelector('#aeSnooze').value, 10) || 5;
      rec.dismiss = dlg.querySelector('#aeDismiss').value;
      rec.showOnHome = dlg.dataset.home !== '0';
      rec.enabled = true;

      try { dlg.close(); } catch (e) { }
      saveAlarms();
      toast('بیدار باش ذخیره شد');
    });

    fillWakeSoundSelect(dlg.querySelector('#aeSound'), 'system');

    return dlg;
  }

  function fillWakeSoundSelect(sel, cur) {
    try {
      if (!sel) return;
      sel.textContent = '';
      WAKE_SOUNDS.forEach(function (x) {
        var o = document.createElement('option');
        o.value = x.k;
        o.textContent = x.t;
        if (x.k === cur) o.selected = true;
        sel.appendChild(o);
      });
      sel.value = cur;
    } catch (e) { }
  }

  function aeChipSync(dlg, days) {
    try {
      var mode = days.length === 0 ? 'once' : (days.length === 7 ? 'daily' : 'custom');
      dlg.querySelectorAll('.ae-chip').forEach(function (c) {
        c.classList.toggle('on', c.getAttribute('data-rep') === mode);
      });
    } catch (e) { }
  }

  function paintDays(dlg, days) {
    var box = dlg.querySelector('#aeDays');
    box.textContent = '';

    DAYS.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ae-day' + (days.indexOf(x.d) >= 0 ? ' on' : '');
      b.textContent = x.t;
      b.onclick = function () {
        var i = days.indexOf(x.d);
        if (i >= 0) days.splice(i, 1); else days.push(x.d);
        dlg.dataset.days = JSON.stringify(days);
        paintDays(dlg, days);
      };
      box.appendChild(b);
    });

    dlg.dataset.days = JSON.stringify(days);
    aeChipSync(dlg, days);
  }

  function openAlarmEditor(a) {
    var dlg = ensureEditor();
    var now = new Date();

    dlg.dataset.id = a ? a.id : '';
    dlg.querySelector('#alarmEditTitle').textContent = a ? 'ویرایش بیدار باش' : 'بیدار باش جدید';

    dlg.querySelector('#aeHour').value = a ? (a.hour | 0) : now.getHours();
    dlg.querySelector('#aeMinute').value = a ? (a.minute | 0) : (now.getMinutes() < 30 ? 30 : 0);
    dlg.querySelector('#aeLabel').value = a ? (a.label || '') : '';

    var days = a && Array.isArray(a.days) ? a.days.slice() : [];
    paintDays(dlg, days);

    dlg.dataset.icon = a ? (a.icon || '⏰') : '⏰';
    dlg.querySelector('#aeIcon').textContent = dlg.dataset.icon;
    dlg.querySelector('#aeIcon').onclick = function () {
      /* انتخاب سریع با چرخش بین علامت‌ها */
      var i = ICONS.indexOf(dlg.dataset.icon);
      i = (i + 1) % ICONS.length;
      dlg.dataset.icon = ICONS[i];
      dlg.querySelector('#aeIcon').textContent = ICONS[i];
    };

    fillWakeSoundSelect(dlg.querySelector('#aeSound'), a ? (a.soundKey || 'system') : 'system');
    dlg.dataset.customUri = a ? (a.customUri || '') : '';
    dlg.dataset.lastSound = a ? (a.soundKey || 'system') : 'system';

    dlg.dataset.vib = (a ? (a.vibrate !== false) : true) ? '1' : '0';
    dlg.querySelector('#aeVib').textContent = dlg.dataset.vib === '1' ? 'روشن' : 'خاموش';
    dlg.querySelector('#aeVib').onclick = function () {
      dlg.dataset.vib = dlg.dataset.vib === '1' ? '0' : '1';
      dlg.querySelector('#aeVib').textContent = dlg.dataset.vib === '1' ? 'روشن' : 'خاموش';
    };

    dlg.dataset.home = (a ? (a.showOnHome !== false) : true) ? '1' : '0';
    dlg.querySelector('#aeHome').textContent = dlg.dataset.home === '1' ? 'روشن' : 'خاموش';
    dlg.querySelector('#aeHome').onclick = function () {
      dlg.dataset.home = dlg.dataset.home === '1' ? '0' : '1';
      dlg.querySelector('#aeHome').textContent = dlg.dataset.home === '1' ? 'روشن' : 'خاموش';
    };

    dlg.querySelector('#aeSnooze').value = String(a ? (a.snoozeMin || 5) : 5);
    dlg.querySelector('#aeDismiss').value = a ? (a.dismiss || 'math') : 'math';

    dlg.querySelector('#aeDelete').classList.toggle('hidden', !a);

    if (!dlg.open) dlg.showModal();
  }

  /* =========================================================
     کارت روی صفحهٔ اصلی
     ========================================================= */
  function paintAlarmHome() {
    try {
      var host = document.querySelector('#view');
      if (!host) return;

      var existing = document.getElementById('alarmHomeCard');

      if (S.tab !== 'home') {
        if (existing) existing.remove();
        return;
      }

      var arr = alarms().filter(function (a) { return a.enabled !== false && a.showOnHome !== false; });
      arr.sort(function (x, y) { return (nextAt(x) || 0) - (nextAt(y) || 0); });

      if (!arr.length) {
        var entry = existing;
        if (!entry) {
          entry = document.createElement('button');
          entry.type = 'button';
          entry.id = 'alarmHomeCard';
          entry.className = 'alarm-home-card is-empty';
          entry.onclick = function () { openAlarmPage(); };
          var host0 = document.querySelector('#view');
          var anc0 = host0 ? (host0.querySelector('.datecard') || host0.firstChild) : null;
          if (host0) {
            if (anc0 && anc0.nextSibling) host0.insertBefore(entry, anc0.nextSibling);
            else host0.appendChild(entry);
          }
        }
        entry.innerHTML =
          '<span class="ahc-ico">⏰</span>' +
          '<span class="ahc-tx"><b>بیدار باش</b><i>هنوز زنگی نساخته‌ای — یکی بساز</i></span>' +
          '<span class="ahc-go">‹</span>';
        return;
      }

      var next = arr[0];
      var ts = nextAt(next);
      var txt = ts ? (countdownText(ts - Date.now()) + ' تا ' + (next.label || 'بیدار باش')) : 'زمان‌بندی‌نشده';

      var card = existing;
      if (!card) {
        card = document.createElement('button');
        card.type = 'button';
        card.id = 'alarmHomeCard';
        card.className = 'alarm-home-card';
        card.onclick = function () { openAlarmPage(); };
      }

      var __ahc = '<span class="ahc-ico-wrap">' +
        '  <span class="ahc-ico">' + (next.icon || '⏰') + '</span>' +
        '  <span class="ahc-count" aria-label="تعداد بیدار باش">' + fa(arr.length) + '</span>' +
        '</span>' +
        '<span class="ahc-tx"><b>' + fa2(pad2(next.hour | 0)) + ':' + fa2(pad2(next.minute | 0)) + ' · ' + (next.label || 'بیدار باش') + '</b>' +
        '<i>' + txt + (arr.length > 1 ? ' · ' + fa(arr.length) + ' زنگ فعال' : '') + '</i></span>' +
        '<span class="ahc-go">‹</span>';
      /* فقط اگر محتوا واقعاً تغییر کرده باشد بازنویسی شود */
      if (card.__ahcHtml !== __ahc) { card.__ahcHtml = __ahc; card.innerHTML = __ahc; }

      var anchor = host.querySelector('.datecard') || host.firstChild;
      if (!card.parentNode) {
        if (anchor && anchor.nextSibling) host.insertBefore(card, anchor.nextSibling);
        else host.appendChild(card);
      }
    } catch (e) { }
  }

  /* =========================================================
     باز کردن صفحه
     ========================================================= */
  function openAlarmPage() {
    var dlg = ensurePage();
    try { if (!dlg.open) dlg.showModal(); } catch (e) { }
    renderAlarmPage();
  }

  window.MYC_ALARMS = {
    open: openAlarmPage,
    editor: openAlarmEditor,
    list: alarms,
    nextAt: nextAt,
    schedule: scheduleAlarms,
    render: renderAlarmPage,
    home: paintAlarmHome,
    sounds: function () { return WAKE_SOUNDS; }
  };

  /* به‌روزرسانی شمارش معکوس */
  setInterval(function () {
    try { if (document.getElementById('alarmPageDlg') && document.getElementById('alarmPageDlg').open) { tickHero(); } } catch (e) { }
    try { paintAlarmHome(); } catch (e) { }
  }, 1000);

  /* کلید صدا از گوشی */
  window.onWakeSoundPicked = function (uri, title) {
    try {
      var dlg = document.getElementById('alarmEditDlg');
      if (!dlg) return;
      dlg.dataset.customUri = uri || '';
      var sel = dlg.querySelector('#aeSound');
      sel.value = 'custom';
      toast('زنگ انتخاب شد: ' + (title || 'آهنگ گوشی'));
    } catch (e) { }
  };

  /* نقاشی سریع کارت خانه پس از هر تعامل */
  var paintTimer = null;
  function mycPaintAlarmSoon() {
    if (paintTimer) clearTimeout(paintTimer);
    paintTimer = setTimeout(function () { try { paintAlarmHome(); } catch (e) { } }, 180);
  }
  document.addEventListener('click', mycPaintAlarmSoon, true);
  window.addEventListener('focus', mycPaintAlarmSoon);

  setTimeout(function () { try { scheduleAlarms(); } catch (e) { } }, 1200);
})();

/* =========================================================
   ناوبری واحد (MYC_NAV_V2)
   یک پیاده‌سازی: __mycNavStack (state) + __mycDlgOrder (پنجره‌ها)
   - بازگشت: آخرین پنجرهٔ باز → یک لایهٔ state → خانه
   - فقط یک دکمهٔ بازگشت تزریقی، فقط برای پنجره‌های بدون کنترل اختصاصی
   ========================================================= */
(function () {
  'use strict';

  if (window.__mycNavV2) return;
  window.__mycNavV2 = true;

  function ownBack(dlg) {
    try {
      if (!dlg) return true;
      if (dlg.hasAttribute('data-own-back')) return true;
      if (dlg.querySelector('.pr-x, .ap-back, .ap-close, .dlg-back, #svcBack, #apkX, .apk-x, .dd-x, #ddX, [data-nav-back]')) return true;
      /* پنجره‌هایی که دکمهٔ بستن/بازگشت اختصاصی دارند */
      if (dlg.querySelector('button[id$="Close"], .adh-x, #adhX, .st-home-back, #settingsClose, #dateClose, #imgBack, .qa-x')) return true;
      return false;
    } catch (e) { return true; }
  }

  var __backRO = null;
  try {
    if (window.ResizeObserver) {
      __backRO = new ResizeObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var d = entries[i].target;
          var bb = d.querySelector(':scope > .dlg-back-btn');
          if (bb && d.open) positionBackBtn(d, bb);
        }
      });
    }
  } catch (e) { }

  function positionBackBtn(dlg, b) {
    try {
      if (!dlg || !b || !dlg.open) return;
      var d = dlg.getBoundingClientRect();
      if (d.width < 60 || d.height < 60) return;
      var S = b.offsetWidth || 30;
      var left = Math.round(d.right - 8 - S);
      if (left < 4) left = 4;
      if (left > innerWidth - S - 4) left = innerWidth - S - 4;
      var top = Math.round(d.top + 8);
      if (top < 4) top = 4;
      if (top > innerHeight - S - 4) top = innerHeight - S - 4;
      var L = left + 'px', T = top + 'px';
      if (b.style.left === L && b.style.top === T) return;
      b.style.left = L;
      b.style.top = T;
      b.style.right = 'auto';
      b.style.insetInlineStart = 'auto';
    } catch (e) { }
  }

  function ensureBack(dlg) {
    try {
      if (!dlg || !dlg.id) return;
      if (dlg.id === 'dateDlg') return;
      if (ownBack(dlg)) {
        /* اگر قبلاً دکمهٔ تزریقی ساخته شده، حذفش کن تا دکمهٔ تکراری نماند */
        var inj = dlg.querySelector(':scope > .dlg-back-btn');
        if (inj && dlg.querySelector('button[id$="Close"], .adh-x, #adhX, .st-home-back, #settingsClose, #dateClose, #imgBack, .qa-x, .pr-x, .ap-back, .ap-close, .dlg-back, #svcBack, #apkX, .apk-x, .dd-x, #ddX, [data-nav-back]')) {
          try { inj.remove(); } catch (e) { }
        }
        return;
      }
      var __existingBack = dlg.querySelector(':scope > .dlg-back-btn');
      if (__existingBack) { positionBackBtn(dlg, __existingBack); return; }

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dlg-back-btn';
      b.setAttribute('aria-label', 'بازگشت');
      b.title = 'بازگشت';
      b.innerHTML = '<span class="dbb-glyph">‹</span>';
      b.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) { }
        try { window.mycBack && window.mycBack(); } catch (e) { }
      });
      dlg.appendChild(b);
      positionBackBtn(dlg, b);
      try { requestAnimationFrame(function () { positionBackBtn(dlg, b); }); } catch (e) { }
      try { if (__backRO) { try { __backRO.observe(dlg, { box: 'border-box' }); } catch (e2) { __backRO.observe(dlg); } } } catch (e) { }
    } catch (e) { }
  }

  try {
    if (!window.__backResizeBound) {
      window.__backResizeBound = true;
      window.addEventListener('resize', function () {
        try {
          [].forEach.call(document.querySelectorAll('dialog[open] > .dlg-back-btn'), function (b) {
            var d = b.parentElement; if (d && d.open) positionBackBtn(d, b);
          });
        } catch (e) { }
      });
    }
  } catch (e) { }

  /* یک ناظر: هر پنجرهٔ تازه‌بازشده حداکثر یک دکمهٔ بازگشت می‌گیرد */
  try {
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var t = list[i].target;
        if (t && t.tagName === 'DIALOG' && t.open) ensureBack(t);
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  } catch (e) { }

  /* Esc فقط از مسیر واحد */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    var any = document.querySelector('dialog[open]');
    if (!any) return;
    ev.preventDefault();
    ev.stopPropagation();
    try { window.mycBack && window.mycBack(); } catch (e) { }
  }, true);

  window.MYC_NAV = {
    depth: function () {
      try { return (window.__mycDlgOrder || []).filter(function (d) { return d && d.open; }).length; } catch (e) { return 0; }
    },
    back: function () { return window.mycBack ? window.mycBack() : false; },
    top: function () {
      try {
        var l = (window.__mycDlgOrder || []).filter(function (d) { return d && d.open; });
        return l.length ? l[l.length - 1].id : '';
      } catch (e) { return ''; }
    }
  };
})();

/* =========================================================
   لایهٔ دادهٔ چک‌ها (MYC_CHEQ_V1)
   - اندروید: SQLite پایدار با شاخص و صفحه‌بندی
   - مرورگر: همان API روی آرایهٔ محلی (برای آزمون)
   ========================================================= */
(function () {
  'use strict';

  function bridge() {
    try { return window.AndroidAqsat || null; } catch (e) { return null; }
  }

  function hasDb() {
    var b = bridge();
    return !!(b && typeof b.chequeQuery === 'function');
  }

  function localList() {
    try {
      if (!Array.isArray(S.d.cheques)) S.d.cheques = [];
      return S.d.cheques;
    } catch (e) { return []; }
  }

  /* ---------- مهاجرت یک‌بارهٔ داده‌های قبلی به SQLite ---------- */
  function migrate(cb) {
    try {
      if (!hasDb()) { if (cb) cb(0); return; }
      if (S.d.settings && S.d.settings.cheqMigrated) { if (cb) cb(0); return; }

      var arr = localList().map(function (c) {
        var j = 0;
        try { j = jdnOf(c); } catch (e) { j = 0; }
        return {
          id: c.id, kind: c.kind, status: c.status || 'open',
          amount: c.amount || 0, jdn: j, jy: c.jy, jm: c.jm, jd: c.jd,
          party: c.party || '', number: c.number || '', bank: c.bank || '',
          sayad: c.sayad || '', iban: c.iban || '', account: c.account || '',
          nid: c.nid || '', reason: c.reason || '', note: c.note || '',
          photo: c.photoPath || '', extra: '',
          created: c.created || Date.now(), updated: c.updated || Date.now()
        };
      });

      if (!arr.length) {
        S.d.settings.cheqMigrated = true; save();
        if (cb) cb(0);
        return;
      }

      var n = 0;
      try { n = bridge().chequeBulk(JSON.stringify(arr)); } catch (e) { n = -1; }

      if (n >= 0) {
        S.d.settings.cheqMigrated = true;
        save();
      }
      if (cb) cb(n);
    } catch (e) { if (cb) cb(-1); }
  }

  /* ---------- ذخیره ---------- */
  function save(rec, cb) {
    try {
      rec.updated = Date.now();
      if (!rec.created) rec.created = rec.updated;

      var j = 0;
      try { j = jdnOf(rec); } catch (e) { j = 0; }
      rec.jdn = j;

      var list = localList();
      var idx = -1;
      for (var i = 0; i < list.length; i++) if (list[i].id === rec.id) { idx = i; break; }

      var prev = idx >= 0 ? list[idx] : null;

      /* مسیر تصویر */
      if (rec.photo && rec.photo.indexOf('data:') === 0 && hasDb()) {
        try {
          var b64 = rec.photo.split(',')[1];
          var rel = bridge().chequePhotoSave(rec.id, b64);
          if (rel) { rec.photoPath = rel; rec.photo = ''; }
        } catch (e) { }
      }

      if (idx >= 0) list[idx] = rec; else list.push(rec);

      if (hasDb()) {
        var payload = {
          id: rec.id, kind: rec.kind, status: rec.status || 'open',
          amount: rec.amount || 0, jdn: j, jy: rec.jy, jm: rec.jm, jd: rec.jd,
          party: rec.party || '', number: rec.number || '', bank: rec.bank || '',
          sayad: rec.sayad || '', iban: rec.iban || '', account: rec.account || '',
          nid: rec.nid || '', reason: rec.reason || '', note: rec.note || '',
          photo: rec.photoPath || '', extra: '',
          created: rec.created, updated: rec.updated
        };

        var ok = false;
        try { ok = bridge().chequeUpsert(JSON.stringify(payload)); } catch (e) { ok = false; }

        if (!ok) {
          if (idx >= 0) list[idx] = prev || rec; else list.pop();
          if (cb) cb(false); return;
        }
      } else {
        /* مرورگر: ذخیره و بررسی واقعی نوشتن */
        try { save(); } catch (e) { }
      }

      try { save(); } catch (e) { }

      if (cb) cb(true);
    } catch (e) { if (cb) cb(false); }
  }

  function remove(id, cb) {
    try {
      var list = localList();
      var idx = -1;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) { idx = i; break; }

      var rec = idx >= 0 ? list[idx] : null;

      if (hasDb()) {
        var ok = false;
        try { ok = bridge().chequeDelete(id); } catch (e) { ok = false; }
        if (!ok) { if (cb) cb(false); return; }
        if (rec && rec.photoPath) { try { bridge().chequePhotoDelete(rec.photoPath); } catch (e) { } }
      }

      if (idx >= 0) list.splice(idx, 1);
      try { save(); } catch (e) { }
      if (cb) cb(true);
    } catch (e) { if (cb) cb(false); }
  }

  /* ---------- پرس‌وجو ---------- */
  function query(opts, cb) {
    var o = opts || {};
    try {
      if (hasDb()) {
        var out = bridge().chequeQuery(JSON.stringify(o));
        var parsed = {};
        try { parsed = JSON.parse(out || '{}'); } catch (e) { parsed = {}; }
        if (cb) cb(parsed.items || [], parsed.total || 0);
        return;
      }
    } catch (e) { }

    /* مرورگر */
    var items = localList().slice();

    if (o.kind && o.kind !== 'all') {
      if (o.kind === 'cleared') items = items.filter(function (c) { return c.status === 'cleared' || c.status === 'deposited'; });
      else items = items.filter(function (c) { return c.kind === o.kind; });
    }

    if (o.status && o.status !== 'all') items = items.filter(function (c) { return c.status === o.status; });

    if (o.from) items = items.filter(function (c) { try { return jdnOf(c) >= o.from; } catch (e) { return true; } });
    if (o.to) items = items.filter(function (c) { try { return jdnOf(c) <= o.to; } catch (e) { return true; } });

    if (o.search) {
      var q = String(o.search).toLowerCase();
      items = items.filter(function (c) {
        return [c.party, c.number, c.bank, c.reason, c.note, c.sayad, c.iban, c.account, c.nid]
          .some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
      });
    }

    var sort = o.sort || 'date';
    var dir = (o.dir || -1) < 0 ? -1 : 1;

    items.sort(function (a, b) {
      if (sort === 'amount') return (a.amount - b.amount) * dir;
      if (sort === 'party') return String(a.party || '').localeCompare(String(b.party || '')) * dir;
      try { return (jdnOf(a) - jdnOf(b)) * dir; } catch (e) { return 0; }
    });

    var total = items.length;
    var limit = o.limit || 40;
    var offset = o.offset || 0;

    if (cb) cb(items.slice(offset, offset + limit), total);
  }

  function counts(cb) {
    try {
      if (hasDb()) {
        var c = {};
        try { c = JSON.parse(bridge().chequeCounts() || '{}'); } catch (e) { c = {}; }
        if (cb) cb(c);
        return;
      }
    } catch (e) { }

    var list = localList();
    if (cb) cb({
      all: list.length,
      in: list.filter(function (x) { return x.kind === 'in'; }).length,
      out: list.filter(function (x) { return x.kind === 'out'; }).length,
      cleared: list.filter(function (x) { return x.status === 'cleared' || x.status === 'deposited'; }).length,
      open: list.filter(function (x) { return x.status === 'open'; }).length
    });
  }

  function photoUrl(rec, cb) {
    try {
      if (rec.photo) { if (cb) cb(rec.photo); return; }
      if (rec.photoPath && hasDb()) {
        var b64 = '';
        try { b64 = bridge().chequePhotoRead(rec.photoPath); } catch (e) { }
        if (b64) { if (cb) cb('data:image/jpeg;base64,' + b64); return; }
      }
      if (cb) cb('');
    } catch (e) { if (cb) cb(''); }
  }

  window.MYC_CHEQ = {
    hasDb: hasDb,
    migrate: migrate,
    save: save,
    remove: remove,
    query: query,
    counts: counts,
    photoUrl: photoUrl,
    local: localList
  };

  setTimeout(function () { try { migrate(); } catch (e) { } }, 1500);
})();

/* =========================================================
   مبدأ عملیات (MYC_ORIGIN_V1)
   هر فرم، صفحه/فیلتر/تقویم/اسکرول مبدأ را نگه می‌دارد و
   پس از ذخیره یا حذف دقیقاً همان‌جا برمی‌گردد.
   ========================================================= */
(function () {
  'use strict';

  function viewScroll() {
    try {
      var b = document.body ? (document.body.scrollTop || 0) : 0;
      var w = (typeof window !== 'undefined' && window.scrollY) ? window.scrollY : 0;
      return Math.max(b, w);
    } catch (e) { return 0; }
  }

  function capture() {
    var cal = document.getElementById('dateDlg');
    return {
      tab: (typeof S !== 'undefined' ? S.tab : 'home'),
      oblTab: (typeof S !== 'undefined' ? S.oblTab : null),
      txFilter: (typeof S !== 'undefined' ? S.txFilter : null),
      chqFilter: (typeof S !== 'undefined' ? S.chqFilter : null),
      chqRange: (typeof S !== 'undefined' ? S.chqRange : null),
      chqQuery: (typeof S !== 'undefined' ? S.chqQuery : ''),
      chqPage: (typeof S !== 'undefined' ? S.chqPage : 0),
      accFilter: (typeof S !== 'undefined' ? S.accFilter : null),
      cal: {
        open: !!(cal && cal.open),
        y: (typeof calY !== 'undefined' ? calY : null),
        m: (typeof calM !== 'undefined' ? calM : null),
        sel: (typeof calSel !== 'undefined' ? calSel : null)
      },
      scroll: viewScroll(),
      at: Date.now()
    };
  }

  function restore(o) {
    if (!o) return false;

    try {
      S.tab = o.tab;
      if (o.oblTab != null) S.oblTab = o.oblTab;
      if (o.txFilter != null) S.txFilter = o.txFilter;
      if (o.chqFilter != null) S.chqFilter = o.chqFilter;
      if (o.chqRange != null) S.chqRange = o.chqRange;
      if (o.chqQuery != null) S.chqQuery = o.chqQuery;
      if (o.chqPage != null) S.chqPage = o.chqPage;
      if (o.accFilter != null) S.accFilter = o.accFilter;
    } catch (e) { }

    try {
      var cal = document.getElementById('dateDlg');

      if (o.cal && o.cal.open) {
        if (cal && !cal.open) {
          try { openDateDlg(o.cal.sel != null ? o.cal.sel : effToday()); } catch (e) { }
        }
        if (o.cal.y != null && o.cal.m != null) {
          try { calY = o.cal.y; calM = o.cal.m; if (o.cal.sel != null) calSel = o.cal.sel; renderCal(); } catch (e) { }
        }
      } else if (cal && cal.open) {
        try { cal.close(); } catch (e) { }
      }
    } catch (e) { }

    try { render(); } catch (e) { }

    try {
      var target = o.scroll || 0;
      var apply = function () {
        try { if (document.body) document.body.scrollTop = target; } catch (e) { }
        try { if (typeof window.scrollTo === 'function') window.scrollTo(0, target); } catch (e) { }
        try { var v = document.getElementById('view'); if (v && v.scrollTop !== target) v.scrollTop = target; } catch (e) { }
      };
      apply();
      requestAnimationFrame(apply);
      setTimeout(apply, 120);
      setTimeout(apply, 320);
    } catch (e) { }

    return true;
  }

  window.MYC_ORIGIN = { capture: capture, restore: restore };
})();



/* =========================================================
   حالت صفحهٔ گزارش: مخفی‌کردن عناصر شناور مزاحم
   ========================================================= */
(function () {
  'use strict';
  function sync() {
    try {
      var on = (typeof S !== 'undefined' && S.tab === 'report');
      document.body.classList.toggle('tab-report', !!on);
      document.body.classList.toggle('tab-obl', (typeof S !== 'undefined' && S.tab === 'obl'));
      document.body.classList.toggle('tab-home', (typeof S !== 'undefined' && S.tab === 'home'));

      /* شکلک‌های یادآور روی صفحه با !important مخفی می‌شوند */
      /* شکلک‌های یادآور فقط روی صفحهٔ اصلی دیده شوند */
      var home = (typeof S !== 'undefined' && S.tab === 'home');
      var tags = document.querySelectorAll('.myc-tag');
      for (var i = 0; i < tags.length; i++) {
        if (!home) tags[i].style.setProperty('display', 'none', 'important');
        else tags[i].style.removeProperty('display');
      }
    } catch (e) { }
  }
  setInterval(sync, 700);
  setTimeout(sync, 300);
  /* بلافاصله پس از هر رندر */
  try {
    var orig = window.render;
    if (typeof orig === 'function' && !orig.__reportHooked) {
      var w = function () { var r = orig.apply(this, arguments); sync(); return r; };
      w.__reportHooked = true;
      window.render = w;
      try { render = w; } catch (e) { }
    }
  } catch (e) { }
})();

/* بایند یک‌بارهٔ نوع دریافت/پرداخت */
(function () {
  if (window.__accTypeBound) return;
  window.__accTypeBound = true;
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('#accPayType button[data-t]') : null;
    if (!b) return;
    S.accPayType = b.getAttribute('data-t');
    try { paintAccType(); } catch (e) { }
    try { paintAccPayments(); } catch (e) { }
  }, true);
})();
