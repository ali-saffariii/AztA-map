/* AztA Prefs — ذخیره‌ی شخصی (خانه/کار، علاقه‌مندی، تاریخچه، مسیر ذخیره‌شده، دسترس‌پذیری). بدون وابستگی.
 * همه‌چیز فقط روی دستگاه؛ هیچ‌چیز ارسال نمی‌شود. ورودی import اعتبارسنجی و محدود می‌شود. */
(function (root) {
  'use strict';
  var KEY = 'azta:prefs:v1', LIM = { fav: 30, hist: 20, saved: 20 };
  function empty() { return { v: 1, home: null, work: null, fav: [], hist: [], saved: [], a11y: { fs: 1, hc: false, rm: false } }; }
  var isN = function (x, a, b) { return typeof x === 'number' && isFinite(x) && x >= a && x <= b; };
  function place(p) {            /* {n:نام، la، lo} */
    if (!p || typeof p.n !== 'string' || !p.n || p.n.length > 80 || !isN(p.la, -90, 90) || !isN(p.lo, -180, 180)) return null;
    return { n: p.n, la: Math.round(p.la * 1e5) / 1e5, lo: Math.round(p.lo * 1e5) / 1e5 };
  }
  function clean(d) {
    var o = empty(); if (!d || typeof d !== 'object' || d.v !== 1) return o;
    o.home = place(d.home); o.work = place(d.work);
    o.fav = (Array.isArray(d.fav) ? d.fav : []).map(place).filter(Boolean).slice(0, LIM.fav);
    o.hist = (Array.isArray(d.hist) ? d.hist : []).map(function (h) { var a = place(h && h.a), b = place(h && h.b); return a && b ? { a: a, b: b, t: isN(h.t, 0, 4e12) ? h.t : 0 } : null; }).filter(Boolean).slice(0, LIM.hist);
    o.saved = (Array.isArray(d.saved) ? d.saved : []).map(function (h) { var a = place(h && h.a), b = place(h && h.b); return a && b ? { a: a, b: b, name: typeof h.name === 'string' ? h.name.slice(0, 60) : '' } : null; }).filter(Boolean).slice(0, LIM.saved);
    var a = d.a11y || {}; o.a11y = { fs: [1, 1.25, 1.5].indexOf(a.fs) >= 0 ? a.fs : 1, hc: a.hc === true, rm: a.rm === true };
    return o;
  }
  function same(p, q) { return p && q && p.n === q.n && Math.abs(p.la - q.la) < 1e-4 && Math.abs(p.lo - q.lo) < 1e-4; }
  function Store(storage) {
    var s = storage, st = empty();
    try { var raw = s && s.getItem(KEY); if (raw) st = clean(JSON.parse(raw)); } catch (e) { st = empty(); }
    function save() { try { s && s.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } }
    return {
      get: function () { return st; },
      setHome: function (p) { st.home = place(p); return save(); },
      setWork: function (p) { st.work = place(p); return save(); },
      toggleFav: function (p) { p = place(p); if (!p) return false; var i = st.fav.findIndex(function (x) { return same(x, p); });
        if (i >= 0) st.fav.splice(i, 1); else st.fav.unshift(p); st.fav = st.fav.slice(0, LIM.fav); save(); return i < 0; },
      isFav: function (p) { return st.fav.some(function (x) { return same(x, p); }); },
      record: function (a, b, t) { a = place(a); b = place(b); if (!a || !b || same(a, b)) return;
        st.hist = st.hist.filter(function (h) { return !(same(h.a, a) && same(h.b, b)); }); st.hist.unshift({ a: a, b: b, t: t || Date.now() }); st.hist = st.hist.slice(0, LIM.hist); save(); },
      saveRoute: function (a, b, name) { a = place(a); b = place(b); if (!a || !b) return false;
        st.saved = st.saved.filter(function (h) { return !(same(h.a, a) && same(h.b, b)); }); st.saved.unshift({ a: a, b: b, name: String(name || '').slice(0, 60) }); st.saved = st.saved.slice(0, LIM.saved); return save(); },
      removeSaved: function (i) { st.saved.splice(i, 1); save(); },
      clearHistory: function () { st.hist = []; save(); },
      setA11y: function (k, v) { var n = clean({ v: 1, a11y: Object.assign({}, st.a11y, (function () { var o = {}; o[k] = v; return o; })()) }); st.a11y = n.a11y; save(); },
      exportJSON: function () { return JSON.stringify(st, null, 2); },
      importJSON: function (txt) { if (typeof txt !== 'string' || txt.length > 200000) throw new Error('prefs: فایل نامعتبر'); var d = JSON.parse(txt); if (!d || d.v !== 1) throw new Error('prefs: نسخه‌ی نامعتبر'); st = clean(d); save(); return st; },
      clearAll: function () { st = empty(); try { s && s.removeItem(KEY); } catch (e) {} }
    };
  }
  var api = { Store: Store, clean: clean, KEY: KEY, empty: empty, LIM: LIM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaPrefs = api;
})(typeof window !== 'undefined' ? window : this);
