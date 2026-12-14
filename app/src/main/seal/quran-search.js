/* ============================================================
   MyC — موتور جست‌وجوی قرآن (ماژول مستقل، آفلاین)
   ورودی: window.QURAN_DATA
   خروجی: MYC_QURAN_SEARCH.search(query, opts)
   ============================================================ */
(function () {
  'use strict';

  var IDX = null;

  function baseClean(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0653-\u0655\u0640]/g, '')
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/[يى]/g, 'ی')
      .replace(/ک/g, 'ک')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ی')
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripMarks(s) { return baseClean(s); }

  /* نسخهٔ دوم: الف خنجری به الف کامل تبدیل می‌شود */
  function stripA(s) { return baseClean(String(s || '').replace(/\u0670/g, 'ا')); }

  function tokens(s) {
    return stripMarks(s).split(' ').filter(Boolean);
  }

  function build() {
    if (IDX) return IDX;
    var data = window.QURAN_DATA || [];
    var out = { rows: [], vocabAr: new Map(), vocabFa: new Map(), byFirstAr: new Map(), surahs: [] };

    var lastS = null, surahNo = 0;
    for (var i = 0; i < data.length; i++) {
      var x = data[i];
      if (x.s !== lastS) { lastS = x.s; surahNo++; out.surahs.push({ no: surahNo, name: x.s }); }
      var ar = x.ar || '', fa = x.fa || '';
      var nar = stripMarks(ar), nfa = stripMarks(fa);
      var narA = stripA(ar);
      var row = {
        i: i, s: x.s, surah: surahNo, ayah: x.n, ar: ar, fa: fa,
        nar: nar, narA: narA, nfa: nfa,
        tar: nar.split(' ').concat(narA.split(' ')), tfa: nfa.split(' ')
      };
      out.rows.push(row);

      row.tar.forEach(function (t) {
        if (!t) return;
        out.vocabAr.set(t, (out.vocabAr.get(t) || 0) + 1);
      });
      row.tfa.forEach(function (t) {
        if (!t) return;
        out.vocabFa.set(t, (out.vocabFa.get(t) || 0) + 1);
      });
    }

    IDX = out;
    return out;
  }

  /* ---------- Damerau–Levenshtein (OSA) با cutoff ---------- */
  function dist(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    if (la === 0) return lb;
    if (lb === 0) return la;

    var prev2 = null, prev = [], cur = [];
    for (var j = 0; j <= lb; j++) prev[j] = j;

    for (var i = 1; i <= la; i++) {
      cur = [i];
      var best = i;
      for (var j2 = 1; j2 <= lb; j2++) {
        var cost = a[i - 1] === b[j2 - 1] ? 0 : 1;
        var v = Math.min(prev[j2] + 1, cur[j2 - 1] + 1, prev[j2 - 1] + cost);
        if (prev2 && i > 1 && j2 > 1 && a[i - 1] === b[j2 - 2] && a[i - 2] === b[j2 - 1]) {
          v = Math.min(v, prev2[j2 - 2] + 1);
        }
        cur[j2] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[lb];
  }

  function maxDistFor(t) {
    if (t.length <= 2) return 0;
    if (t.length <= 4) return 1;
    if (t.length <= 7) return 2;
    return 3;
  }

  function fuzzyToken(tok, vocab, firstMap) {
    var best = null, bestD = 99;
    var md = maxDistFor(tok);
    if (!md) return null;

    /* کاندیدها: واژه‌های با طول نزدیک */
    var keys = [];
    var byLen = firstMap && firstMap.byLen ? firstMap.byLen : null;

    if (byLen) {
      for (var L = tok.length - md; L <= tok.length + md; L++) {
        var arr = byLen[L];
        if (arr && arr.length) keys = keys.concat(arr);
      }
    }

    if (!keys.length) keys = Array.from(vocab.keys());

    var bestFreq = -1;
    for (var i = 0; i < keys.length; i++) {
      var w = keys[i];
      if (Math.abs(w.length - tok.length) > md) continue;
      var d = dist(tok, w, md);
      var fr = vocab.get(w) || 0;
      if (d < bestD || (d === bestD && fr > bestFreq)) { bestD = d; best = w; bestFreq = fr; }
    }
    if (!best || bestD > md) return null;
    return { word: best, d: bestD };
  }

  function firstCharMap(vocab) {
    var m = new Map();
    var byLen = {};
    vocab.forEach(function (_v, k) {
      var c = k[0];
      if (!m.has(c)) m.set(c, []);
      m.get(c).push(k);
      if (!byLen[k.length]) byLen[k.length] = [];
      byLen[k.length].push(k);
    });
    m.byLen = byLen;
    return m;
  }

  function scoreRow(row, q, qt, scope) {
    var textAr = row.nar + ' ' + (row.narA || ''), textFa = row.nfa;
    var exactPhrase = false, allTokens = false, prefix = false, substr = false;
    var matchedAr = false, matchedFa = false;

    if (scope === 'ar' || scope === 'both') {
      if (q && textAr.indexOf(q) >= 0) exactPhrase = true;
    }
    if (scope === 'fa' || scope === 'both') {
      if (q && textFa.indexOf(q) >= 0) exactPhrase = true;
    }
    if (exactPhrase) return { score: 0, ar: (scope !== 'fa' && textAr.indexOf(q) >= 0), fa: (scope !== 'ar' && textFa.indexOf(q) >= 0) };

    var toks = (scope === 'ar' || scope === 'both') ? row.tar.slice() : [];
    if (scope === 'fa' || scope === 'both') toks = toks.concat(row.tfa);

    var hay = toks.join(' ');

    var all = true;
    var pref = false;
    var sub = false;

    for (var i = 0; i < qt.length; i++) {
      var t = qt[i];
      if (t.length < 2) { all = false; break; }
      if (hay.indexOf(t) < 0) {
        var foundPrefix = false, foundSub = false;
        for (var k = 0; k < toks.length; k++) {
          if (toks[k].indexOf(t) === 0) { foundPrefix = true; break; }
          if (toks[k].indexOf(t) >= 0) { foundSub = true; }
        }
        if (!foundPrefix && !foundSub) { all = false; break; }
        if (foundPrefix) pref = true;
        if (foundSub) sub = true;
      } else {
        all = true;
      }
    }

    if (all) {
      /* هم‌ترتیبی */
      var seq = qt.join(' ');
      if (hay.indexOf(seq) >= 0) return { score: 0.5, ar: true, fa: false };
      return { score: 2, ar: true, fa: false };
    }
    if (pref) return { score: 3, ar: true, fa: false };
    if (sub) return { score: 4, ar: true, fa: false };

    return null;
  }

  function search(query, opts) {
    var t0 = (performance && performance.now) ? performance.now() : Date.now();
    var o = opts || {};
    var scope = o.scope || 'both';
    var limit = o.limit || 0;

    var q = stripMarks(query);
    if (!q) return { exact: [], similar: [], total: 0, ms: 0, suggestion: null };

    var idx = build();
    var qt = q.split(' ').filter(Boolean);

    var exact = [], similar = [];
    var seen = new Set();

    for (var i = 0; i < idx.rows.length; i++) {
      var row = idx.rows[i];
      if (o.surah && row.surah !== o.surah) continue;
      if (o.surahName && row.s !== o.surahName) continue;
      if (o.ayah && row.ayah !== o.ayah) continue;

      var sc = scoreRow(row, q, qt, scope);
      if (sc) {
        if (seen.has(row.i)) continue;
        seen.add(row.i);
        exact.push({ row: row, score: sc.score, ar: sc.ar, fa: sc.fa });
      }
    }

    /* تقریبی: برای کلمات بلندتر از ۲ حرف */
    var suggestion = null;

    if (qt.length && (scope === 'ar' || scope === 'both')) {
      var vocab = idx.vocabAr;
      var fm = idx.firstMapAr || (idx.firstMapAr = firstCharMap(vocab));
      var fz = fuzzyToken(qt[0], vocab, fm);
      if (fz) suggestion = fz.word;
    }
    if (!suggestion && qt.length && (scope === 'fa' || scope === 'both')) {
      var vocab2 = idx.vocabFa;
      var fm2 = idx.firstMapFa || (idx.firstMapFa = firstCharMap(vocab2));
      var fz2 = fuzzyToken(qt[0], vocab2, fm2);
      if (fz2) suggestion = fz2.word;
    }

    if (suggestion) {
      var sq = suggestion;
      for (var r2 = 0; r2 < idx.rows.length; r2++) {
        var row2 = idx.rows[r2];
        if (seen.has(row2.i)) continue;
        if (o.surah && row2.surah !== o.surah) continue;
        if (o.surahName && row2.s !== o.surahName) continue;
        if (o.ayah && row2.ayah !== o.ayah) continue;

        var hay = (scope === 'fa') ? row2.nfa : ((scope === 'ar') ? row2.nar : row2.nar + ' ' + row2.nfa);
        if (hay.indexOf(sq) >= 0) {
          seen.add(row2.i);
          similar.push({ row: row2, score: 5, ar: true, fa: false, suggestion: sq });
          if (limit && similar.length >= limit) break;
        }
      }
    }

    exact.sort(function (a, b) {
      if (a.score !== b.score) return a.score - b.score;
      if (a.row.surah !== b.row.surah) return a.row.surah - b.row.surah;
      return a.row.ayah - b.row.ayah;
    });

    var total = exact.length + similar.length;
    var outE = exact, outS = similar;
    if (limit) { outE = exact.slice(0, limit); outS = similar.slice(0, Math.max(0, limit - outE.length)); }

    var ms = ((performance && performance.now) ? performance.now() : Date.now()) - t0;

    return {
      exact: outE.map(function (h) { return { surah: h.row.surah, name: h.row.s, ayah: h.row.ayah, ar: h.row.ar, fa: h.row.fa, score: h.score, inAr: h.ar, inFa: h.fa }; }),
      similar: outS.map(function (h) { return { surah: h.row.surah, name: h.row.s, ayah: h.row.ayah, ar: h.row.ar, fa: h.row.fa, score: h.score, suggestion: h.suggestion }; }),
      total: total,
      exactCount: exact.length,
      similarCount: similar.length,
      suggestion: suggestion,
      ms: Math.round(ms),
      normalized: q
    };
  }

  function ensure() { build(); return true; }

  window.MYC_QURAN_SEARCH = {
    ensure: ensure,
    search: search,
    normalize: stripMarks,
    tokens: tokens,
    stats: function () {
      var idx = build();
      return { ayahs: idx.rows.length, surahs: idx.surahs.length, vocabAr: idx.vocabAr.size, vocabFa: idx.vocabFa.size };
    }
  };
})();
