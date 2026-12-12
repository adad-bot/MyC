/* ============================================================
   MyC — مبلغ هوشمند: جداکنندهٔ هزارگان + نوشتار حروفی فارسی
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- عدد به حروف فارسی ---------------- */
  var YEKAN = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
  var DAHGAN = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
  var DAHYEK = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
  var SADGAN = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
  var SCALES = ['', ' هزار', ' میلیون', ' میلیارد', ' هزار میلیارد'];

  function threeDigit(x) {
    var parts = [];
    var s = Math.floor(x / 100);
    var rem = x % 100;

    if (s > 0) parts.push(SADGAN[s]);

    if (rem >= 10 && rem < 20) {
      parts.push(DAHYEK[rem - 10]);
    } else {
      var d = Math.floor(rem / 10);
      var y = rem % 10;
      if (d > 0) parts.push(DAHGAN[d]);
      if (y > 0) parts.push(YEKAN[y]);
    }

    return parts.join(' و ');
  }

  function numToWordsFa(input) {
    var n = Math.round(Number(input) || 0);

    if (n === 0) return 'صفر';
    if (n < 0) return 'منفی ' + numToWordsFa(-n);

    var groups = [];
    var i = 0;

    while (n > 0) {
      var chunk = n % 1000;

      if (chunk > 0) {
        groups.unshift(threeDigit(chunk) + (SCALES[i] || ''));
      }

      n = Math.floor(n / 1000);
      i++;
    }

    var out = groups.join(' و ');

    /* فارسی: «یک هزار» → «هزار» */
    out = out.replace(/^یک هزار/, 'هزار');
    out = out.replace(/ و یک هزار/g, ' و هزار');

    return out;
  }

  /* ---------------- جدا کردن هزارگان ---------------- */
  function digitsOnly(v) {
    return String(v == null ? '' : v).replace(/[^\d]/g, '').slice(0, 15);
  }

  function group3(v) {
    var s = digitsOnly(v);
    if (!s) return '';

    var out = '';
    var c = 0;

    for (var i = s.length - 1; i >= 0; i--) {
      out = s[i] + out;
      c++;
      if (c % 3 === 0 && i > 0) out = ',' + out;
    }

    return out;
  }

  function valueOf(el) {
    return Number(digitsOnly(el.value) || 0);
  }

  /* ---------------- فیلدهای مبلغ ---------------- */
  var MONEY_FIELDS = ['txAmount', 'lAmount', 'iAmount', 'cAmount', 'aAmount'];

  function ensureHint(id) {
    try {
      var el = document.getElementById(id);
      if (!el) return null;

      var hintId = id + 'Words';
      var hint = document.getElementById(hintId);

      if (!hint) {
        hint = document.createElement('div');
        hint.id = hintId;
        hint.className = 'money-words';
        hint.textContent = 'صفر تومان';

        var parent = el.closest('label') || el.parentNode;
        if (parent) parent.insertBefore(hint, el.nextSibling);
      }

      return hint;
    } catch (e) {
      return null;
    }
  }

  function syncField(el) {
    try {
      var hint = ensureHint(el.id);
      var n = valueOf(el);

      if (hint) {
        hint.textContent = (n > 0 ? numToWordsFa(n) : 'صفر') + ' تومان';
      }
    } catch (e) { }
  }

  function bindField(id) {
    try {
      var el = document.getElementById(id);
      if (!el || el.dataset.moneyBound === '1') return;

      el.dataset.moneyBound = '1';

      /* تبدیل type=number به text تا ویرگول مجاز باشد */
      if (el.type === 'number') {
        try {
          el.type = 'text';
          el.setAttribute('inputmode', 'numeric');
          el.setAttribute('autocomplete', 'off');
        } catch (e) { }
      }

      el.addEventListener('input', function () {
        var rawBefore = digitsOnly(el.value);
        var caret = el.selectionStart == null ? rawBefore.length : el.selectionStart;

        /* تعداد ارقام قبل از مکان‌نما */
        var leftDigits = digitsOnly(el.value.slice(0, caret)).length;

        var grouped = group3(rawBefore);

        el.value = grouped;

        /* جای‌گذاری مکان‌نما بعد از همان تعداد رقم */
        try {
          var pos = 0;
          var seen = 0;

          while (pos < grouped.length && seen < leftDigits) {
            if (/\d/.test(grouped[pos])) seen++;
            pos++;
          }

          el.selectionStart = el.selectionEnd = pos;
        } catch (e) { }

        syncField(el);
      });

      el.addEventListener('blur', function () {
        el.value = group3(el.value);
        syncField(el);
      });

      /* مقدار اولیه */
      if (el.value) {
        el.value = group3(el.value);
      }

      syncField(el);
    } catch (e) { }
  }

  function scan() {
    MONEY_FIELDS.forEach(bindField);
  }

  /* ---------------- تبدیل به عدد برای ذخیره ---------------- */
  function moneyNumber(id) {
    try {
      var el = document.getElementById(id);
      return el ? valueOf(el) : 0;
    } catch (e) {
      return 0;
    }
  }

  /* ---------------- API ---------------- */
  window.mycWords = numToWordsFa;
  window.mycMoneyGroup = group3;
  window.mycMoneyNumber = moneyNumber;
  window.mycMoneySet = function (id, value) {
    try {
      var el = document.getElementById(id);
      if (!el) return;
      el.value = value ? group3(String(value)) : '';
      syncField(el);
    } catch (e) { }
  };

  /* ---------------- راه‌اندازی ---------------- */
  setInterval(scan, 1200);
  setTimeout(scan, 400);

  try {
    document.addEventListener('DOMContentLoaded', scan);
  } catch (e) { }
})();
