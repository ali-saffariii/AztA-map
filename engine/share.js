/* AztA Share — ساخت و خواندن لینک اشتراک مسیر (?o=lat,lon&d=lat,lon). بدون وابستگی.
 * فقط مختصات مبدأ و مقصد در لینک می‌آید؛ هیچ‌چیز به سرور فرستاده نمی‌شود.
 * ورودی نامعتبر یا خارج از محدوده‌ی شهر رد می‌شود. */
(function (root) {
  'use strict';
  function ok(la, lo) { return typeof la === 'number' && typeof lo === 'number' && isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180; }
  function parsePt(s) {
    if (typeof s !== 'string' || s.length > 40) return null;
    var m = /^(-?\d{1,2}(?:\.\d{1,7})?),(-?\d{1,3}(?:\.\d{1,7})?)$/.exec(s.trim());
    if (!m) return null;
    var la = +m[1], lo = +m[2];
    return ok(la, lo) ? { la: la, lo: lo } : null;
  }
  /* bounds: [west, south, east, north] — اختیاری؛ اگر داده شود نقطه‌های بیرون از آن رد می‌شوند */
  function parse(search, bounds) {
    var q; try { q = new URLSearchParams(search || ''); } catch (e) { return null; }
    var o = parsePt(q.get('o')), d = parsePt(q.get('d'));
    if (!o && !d) return null;
    if ((q.has('o') && !o) || (q.has('d') && !d)) return null; /* پارامتر موجود ولی خراب → کل لینک رد می‌شود */
    if (bounds) {
      var inb = function (p) { return !p || (p.lo >= bounds[0] && p.lo <= bounds[2] && p.la >= bounds[1] && p.la <= bounds[3]); };
      if (!inb(o) || !inb(d)) return null;
    }
    return { o: o, d: d };
  }
  function r5(x) { return (Math.round(x * 1e5) / 1e5).toString(); }
  function build(base, o, d, keep) {
    if (!o || !d || !ok(o.la, o.lo) || !ok(d.la, d.lo)) return null;
    var u = new URL(base), p = new URLSearchParams();
    if (keep) Object.keys(keep).forEach(function (k) { if (keep[k]) p.set(k, keep[k]); });
    p.set('o', r5(o.la) + ',' + r5(o.lo)); p.set('d', r5(d.la) + ',' + r5(d.lo));
    u.search = p.toString(); u.hash = '';
    return u.toString();
  }
  var api = { parse: parse, build: build, parsePt: parsePt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaShare = api;
})(typeof window !== 'undefined' ? window : this);
