/* ============================================================
   Reminder Kit — جعبه‌ابزار یادآوری (مستقل از اپ)
   نسخه ۱.۰ — وابسته به هیچ فریم‌ورکی نیست
   API:
     HQReminders.configure({...})
     HQReminders.mount()
   ============================================================ */
(function (global) {
  "use strict";

  var DEF = {
    storageKey: "hq.reminders",
    cfgKey: "hq.reminderStyle",
    posKey: "hq.reminderPos",
    faNum: function (n) { return String(n).replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }); },
    months: ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"],
    toJalali: null,   // function(Date) -> {jy,jm,jd}
    toDate: null,     // function(jy,jm,jd) -> Date
    onToast: null,
    parent: document.body
  };

  var C = {};
  var state = { reminders: [], editing: null, badge: null, open: false };
  var tick = null;
  var drag = null;

  function extend(a, b) { var o = {}; for (var k in a) o[k] = a[k]; for (var k2 in b) o[k2] = b[k2]; return o; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function num(n) { return C.faNum(n); }

  function store(key, val) {
    if (val === undefined) {
      try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    }
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
  }

  function style() {
    var s = store(C.cfgKey) || {};
    return {
      on: s.on !== false,
      opacity: typeof s.opacity === "number" ? s.opacity : 0.5,
      bg: s.bg || "",
      ink: s.ink || "",
      shape: s.shape || "pill",
      font: s.font || "",
      mode: s.mode || "dayhour",     // dayhour | hour | day
      label: s.label || ""
    };
  }
  function saveStyle(s) { store(C.cfgKey, s); }

  function warn(msg) {
    if (typeof C.onToast === "function") C.onToast(msg);
    else if (global.console) console.log(msg);
  }

  function keyOfDate(d) {
    var p = C.toJalali ? C.toJalali(d) : { jy: d.getFullYear(), jm: d.getMonth() + 1, jd: d.getDate() };
    return p.jy + "-" + (p.jm < 10 ? "0" + p.jm : p.jm) + "-" + (p.jd < 10 ? "0" + p.jd : p.jd);
  }
  function dateOfKey(k) {
    var p = String(k).split("-");
    if (C.toDate) return C.toDate(+p[0], +p[1], +p[2]);
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function list() {
    state.reminders = store(C.storageKey) || [];
    return state.reminders;
  }
  function save(arr) { state.reminders = arr; store(C.storageKey, arr); render(); emit(); }

  function emit() {
    if (typeof C.onChange === "function") { try { C.onChange(list()); } catch (e) { } }
  }

  /* ---------- محاسبهٔ نزدیک‌ترین ---------- */
  function nearest() {
    var now = Date.now(), best = null;
    list().forEach(function (r) {
      var base = dateOfKey(r.d);
      var hm = String(r.time || "09:00").split(":");
      var offs = (r.off && r.off.length) ? r.off : [0];
      offs.forEach(function (o) {
        var dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - o, +hm[0] || 9, +hm[1] || 0, 0, 0);
        var ms = dt.getTime();
        if (ms > now && (!best || ms < best.ms)) best = { ms: ms, r: r };
      });
    });
    return best;
  }

  function textOf(msLeft) {
    var s = style();
    var m = Math.max(1, Math.floor(msLeft / 60000));
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    var lead = s.label ? s.label + " • " : "";
    if (s.mode === "hour") return lead + (h + d * 24 > 0 ? num(h + d * 24) + " ساعت مانده" : num(mi) + " دقیقه مانده");
    if (s.mode === "day") {
      if (d > 0) return lead + num(d) + " روز مانده";
      if (h > 0) return lead + num(h) + " ساعت مانده";
      return lead + num(mi) + " دقیقه مانده";
    }
    if (d > 0) return lead + num(d) + " روز و " + num(h) + " ساعت مانده";
    if (h > 0) return lead + num(h) + " ساعت و " + num(mi) + " دقیقه مانده";
    return lead + num(mi) + " دقیقه مانده";
  }

  /* ---------- نشان ---------- */
  function ensureBadge() {
    if (state.badge) return state.badge;
    var b = el("button", "hqr-badge");
    b.type = "button";
    b.hidden = true;
    b.addEventListener("pointerdown", onDown);
    b.addEventListener("pointermove", onMove);
    b.addEventListener("pointerup", onUp);
    b.addEventListener("pointercancel", function () { drag = null; });
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); }, true);
    C.parent.appendChild(b);
    state.badge = b;
    var p = store(C.posKey);
    if (p && typeof p.x === "number") {
      b.style.left = p.x + "px"; b.style.top = p.y + "px";
      b.style.right = "auto"; b.style.bottom = "auto";
    }
    return b;
  }

  function render() {
    var b = ensureBadge();
    var s = style();
    var n = nearest();
    if (!s.on || !n) { b.hidden = true; b.textContent = ""; return; }
    b.hidden = false;
    b.textContent = textOf(n.ms - Date.now());
    b.style.opacity = String(s.opacity);
    b.style.borderRadius = s.shape === "rect" ? "12px" : (s.shape === "square" ? "14px" : "99px");
    b.style.background = s.bg || "";
    b.style.color = s.ink || "";
    b.style.fontFamily = s.font || "";
    b.title = "برای مدیریت یادآوری‌ها بزنید";
  }

  function onDown(e) {
    var b = state.badge, r = b.getBoundingClientRect();
    drag = { sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false, id: e.pointerId };
    try { b.setPointerCapture(e.pointerId); } catch (er) { }
  }
  function onMove(e) {
    if (!drag) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 22) drag.moved = true;
    if (!drag.moved) return;
    var b = state.badge;
    var x = Math.max(4, Math.min(innerWidth - b.offsetWidth - 4, drag.ox + dx));
    var y = Math.max(4, Math.min(innerHeight - b.offsetHeight - 4, drag.oy + dy));
    b.style.left = x + "px"; b.style.top = y + "px";
    b.style.right = "auto"; b.style.bottom = "auto";
    if (e.cancelable) e.preventDefault();
  }
  function onUp() {
    if (!drag) return;
    var moved = drag.moved, b = state.badge;
    drag = null;
    if (moved) store(C.posKey, { x: parseInt(b.style.left, 10), y: parseInt(b.style.top, 10) });
    else openPanel();
  }

  /* ---------- پنل مدیریت ---------- */
  function ensurePanel() {
    var p = $("#hqrPanel");
    if (p) return p;
    p = el("div", "hqr-overlay");
    p.id = "hqrPanel";
    p.hidden = true;
    p.innerHTML =
      "<div class='hqr-card'>" +
        "<div class='hqr-head'><b>یادآوری‌ها</b><button class='hqr-x' type='button'>✕</button></div>" +
        "<div class='hqr-body'>" +
          "<div class='hqr-list' id='hqrList'></div>" +
          "<button class='hqr-add' id='hqrAdd' type='button'>＋ یادآوری جدید</button>" +
          "<div class='hqr-form' id='hqrForm' hidden></div>" +
          "<div class='hqr-actions'><button class='hqr-btn' id='hqrStyle' type='button'>تنظیمات نمایش نشان</button></div>" +
        "</div>" +
      "</div>";
    C.parent.appendChild(p);
    $(".hqr-x", p).addEventListener("click", function () { p.hidden = true; });
    p.addEventListener("click", function (e) { if (e.target === p) p.hidden = true; });
    $("#hqrAdd", p).addEventListener("click", function () { editForm(null); });
    $("#hqrStyle", p).addEventListener("click", openStyle);
    return p;
  }

  function openPanel() {
    var p = ensurePanel();
    p.hidden = false;
    renderList();
  }

  function renderList() {
    var box = $("#hqrList");
    if (!box) return;
    var arr = list().slice().sort(function (a, b) { return (a.d + (a.time || "")) < (b.d + (b.time || "")) ? -1 : 1; });
    if (!arr.length) { box.innerHTML = "<div class='hqr-empty'>هنوز یادآوری‌ای نداری.</div>"; return; }
    box.innerHTML = arr.map(function (r, i) {
      return "<div class='hqr-row' data-i='" + i + "'>" +
        "<div class='hqr-row-t'><b>" + (r.t || "یادآوری") + "</b>" +
        "<span>" + r.d + (r.time ? " • " + r.time : "") + "</span></div>" +
        "<button class='hqr-edit' type='button' data-edit='" + i + "'>ویرایش</button>" +
        "<button class='hqr-del' type='button' data-del='" + i + "'>حذف</button>" +
      "</div>";
    }).join("");
    box.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () { editForm(arr[+b.getAttribute("data-edit")]); });
    });
    box.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = arr[+b.getAttribute("data-del")];
        var all = list().filter(function (x) { return x.id !== r.id; });
        save(all); renderList(); warn("یادآوری حذف شد");
      });
    });
  }

  function editForm(rem) {
    var f = $("#hqrForm");
    if (!f) return;
    var r = rem || { id: Date.now(), d: keyOfDate(new Date()), time: "09:00", t: "", off: [0], scope: ["all"] };
    var today = C.toJalali ? C.toJalali(new Date()) : { jy: new Date().getFullYear(), jm: new Date().getMonth() + 1, jd: new Date().getDate() };
    var p = String(r.d).split("-");
    var y = +p[0] || today.jy, m = +p[1] || today.jm, d = +p[2] || today.jd;
    var hm = String(r.time || "09:00").split(":");
    var yO = "", mO = "", dO = "", hO = "", miO = "";
    for (var i = today.jy - 1; i <= today.jy + 3; i++) yO += "<option value='" + i + "'" + (i === y ? " selected" : "") + ">" + num(i) + "</option>";
    for (var j = 1; j <= 12; j++) mO += "<option value='" + j + "'" + (j === m ? " selected" : "") + ">" + C.months[j - 1] + "</option>";
    for (var k = 1; k <= 31; k++) dO += "<option value='" + k + "'" + (k === d ? " selected" : "") + ">" + num(k) + "</option>";
    for (var h = 0; h < 24; h++) hO += "<option value='" + h + "'" + (+hm[0] === h ? " selected" : "") + ">" + num(h < 10 ? "0" + h : h) + "</option>";
    for (var mi = 0; mi < 60; mi += 5) { var mm = (mi < 10 ? "0" : "") + mi; miO += "<option value='" + mi + "'" + (+hm[1] === mi ? " selected" : "") + ">" + num(mm) + "</option>"; }
    f.hidden = false;
    f.innerHTML =
      "<div class='hqr-lbl'>عنوان یادآوری</div>" +
      "<input class='hqr-input' id='hqrT' placeholder='مثلاً دعای عهد' value='" + String(r.t || "").replace(/'/g, "&#39;") + "'>" +
      "<div class='hqr-lbl'>تاریخ</div>" +
      "<div class='hqr-date'><span>سال</span><select id='hqrY'>" + yO + "</select>" +
      "<span>ماه</span><select id='hqrM'>" + mO + "</select>" +
      "<span>روز</span><select id='hqrD'>" + dO + "</select></div>" +
      "<div class='hqr-date'><span>ساعت</span><select id='hqrH'>" + hO + "</select>" +
      "<span>دقیقه</span><select id='hqrMi'>" + miO + "</select></div>" +
      "<div class='hqr-actions'><button class='hqr-btn primary' id='hqrSave' type='button'>ذخیره</button>" +
      "<button class='hqr-btn' id='hqrCancel' type='button'>بستن</button></div>";
    $("#hqrCancel", f).addEventListener("click", function () { f.hidden = true; });
    $("#hqrSave", f).addEventListener("click", function () {
      var yy = +$("#hqrY", f).value, mm2 = +$("#hqrM", f).value, dd = +$("#hqrD", f).value;
      var hh = +$("#hqrH", f).value, mi2 = +$("#hqrMi", f).value;
      var all = list();
      var item = {
        id: r.id,
        d: yy + "-" + (mm2 < 10 ? "0" + mm2 : mm2) + "-" + (dd < 10 ? "0" + dd : dd),
        time: (hh < 10 ? "0" + hh : hh) + ":" + (mi2 < 10 ? "0" + mi2 : mi2),
        t: $("#hqrT", f).value.trim(),
        off: [0],
        scope: r.scope || ["all"]
      };
      var idx = all.map(function (x) { return x.id; }).indexOf(r.id);
      if (idx >= 0) all[idx] = item; else all.push(item);
      save(all); f.hidden = true; renderList(); warn("یادآوری ذخیره شد");
    });
  }

  /* ---------- تنظیمات ظاهر ---------- */
  function openStyle() {
    var s = style();
    var p = $("#hqrPanel");
    var box = el("div", "hqr-style");
    var colors = ["", "#0E6249", "#C9A227", "#B3261E", "#2A56A8", "#1C1C1C"];
    box.innerHTML =
      "<div class='hqr-lbl'>شفافیت</div><input type='range' id='hqrOp' min='10' max='100' step='5' value='" + Math.round(s.opacity * 100) + "'>" +
      "<div class='hqr-lbl'>متن نشان</div><input class='hqr-input' id='hqrLbl' value='" + (s.label || "").replace(/'/g, "&#39;") + "'>" +
      "<div class='hqr-lbl'>حالت</div><div class='hqr-chips' id='hqrMode'>" +
        "<button data-v='dayhour' type='button'>روز و ساعت</button><button data-v='hour' type='button'>فقط ساعت</button><button data-v='day' type='button'>روز</button></div>" +
      "<div class='hqr-lbl'>رنگ</div><div class='hqr-chips' id='hqrBg'>" +
        colors.map(function (c, i) { return "<button data-v='" + i + "' type='button' style='background:" + (c || "#fff") + "'></button>"; }).join("") + "</div>" +
      "<div class='hqr-actions'><button class='hqr-btn primary' id='hqrStySave' type='button'>ذخیره</button>" +
      "<button class='hqr-btn' id='hqrStyOff' type='button'>خاموش‌کردن نشان</button>" +
      "<button class='hqr-btn' id='hqrStyClose' type='button'>بستن</button></div>";
    p.querySelector(".hqr-body").appendChild(box);
    box.querySelectorAll("#hqrMode button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-v") === s.mode);
      b.addEventListener("click", function () {
        box.querySelectorAll("#hqrMode button").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on"); s.mode = b.getAttribute("data-v");
      });
    });
    box.querySelectorAll("#hqrBg button").forEach(function (b) {
      b.addEventListener("click", function () {
        s.bg = colors[+b.getAttribute("data-v")] || "";
        box.querySelectorAll("#hqrBg button").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
      });
    });
    $("#hqrStySave", box).addEventListener("click", function () {
      s.opacity = (+$("#hqrOp", box).value || 50) / 100;
      s.label = $("#hqrLbl", box).value.trim();
      saveStyle(s); render(); box.remove(); warn("ظاهر نشان ذخیره شد");
    });
    $("#hqrStyOff", box).addEventListener("click", function () {
      s.on = false; saveStyle(s); render(); box.remove(); warn("نشان خاموش شد");
    });
    $("#hqrStyClose", box).addEventListener("click", function () { box.remove(); });
  }

  /* ---------- API ---------- */
  var HQReminders = {
    configure: function (opts) { C = extend(DEF, opts || {}); return this; },
    mount: function () {
      ensureBadge(); ensurePanel(); render();
      if (tick) clearInterval(tick);
      tick = setInterval(render, 30000);
      return this;
    },
    list: function () { return list().slice(); },
    add: function (r) { var a = list(); a.push(r); save(a); return r; },
    remove: function (id) { save(list().filter(function (x) { return x.id !== id; })); },
    open: openPanel,
    refresh: render
  };

  global.HQReminders = HQReminders;
})(window);
