/* AztA Drive — تحلیل مسیر ماشین برای کارت راهبری: موقعیت روی مسیر، پیچ بعدی، فاصله‌ی باقی‌مانده. بدون وابستگی.
 * ورودی: coords = [[lng,lat],...]، pos = [lng,lat] یا null (پیش‌نمایش از ابتدای مسیر). */
(function (root) {
  'use strict';
  var R = 6371000, D2R = Math.PI / 180;
  function hav(a, b) { var p = (b[1] - a[1]) * D2R, l = (b[0] - a[0]) * D2R, x = Math.sin(p / 2) * Math.sin(p / 2) + Math.cos(a[1] * D2R) * Math.cos(b[1] * D2R) * Math.sin(l / 2) * Math.sin(l / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); }
  function bearing(a, b) { var y = Math.sin((b[0] - a[0]) * D2R) * Math.cos(b[1] * D2R), x = Math.cos(a[1] * D2R) * Math.sin(b[1] * D2R) - Math.sin(a[1] * D2R) * Math.cos(b[1] * D2R) * Math.cos((b[0] - a[0]) * D2R); return (Math.atan2(y, x) / D2R + 360) % 360; }
  function build(coords) {
    var pts = [], cum = [0];
    (coords || []).forEach(function (c) { if (c && isFinite(c[0]) && isFinite(c[1])) { var p = pts[pts.length - 1]; if (!p || p[0] !== c[0] || p[1] !== c[1]) pts.push([+c[0], +c[1]]); } });
    for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hav(pts[i - 1], pts[i]));
    return { pts: pts, cum: cum, total: cum[cum.length - 1] || 0 };
  }
  function pointAt(L, s) {
    s = Math.max(0, Math.min(L.total, s)); var i = 1; while (i < L.pts.length - 1 && L.cum[i] < s) i++;
    var a = L.pts[i - 1], b = L.pts[i], d = (L.cum[i] - L.cum[i - 1]) || 1, t = (s - L.cum[i - 1]) / d; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  /* نزدیک‌ترین نقطه‌ی روی مسیر: فاصله‌ی پیموده‌شده s و فاصله‌ی جانبی off */
  function project(L, pos) {
    var best = { s: 0, off: Infinity }, k = Math.cos(pos[1] * D2R);
    for (var i = 1; i < L.pts.length; i++) {
      var a = L.pts[i - 1], b = L.pts[i], ax = (a[0] - pos[0]) * k, ay = a[1] - pos[1], bx = (b[0] - pos[0]) * k, by = b[1] - pos[1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      var px = ax + t * dx, py = ay + t * dy, off = Math.sqrt(px * px + py * py) * 111320;
      if (off < best.off) best = { s: L.cum[i - 1] + t * (L.cum[i] - L.cum[i - 1]), off: off };
    }
    return best;
  }
  var norm = function (d) { return ((d + 540) % 360) - 180; };
  /* پیچ بعدی: تغییر جهت بیش از ۳۵° در بازه‌ی ۲۰ متر؛ تا ۳ کیلومتر جلوتر جست‌وجو می‌شود */
  function nextTurn(L, s0, maxAhead) {
    maxAhead = maxAhead || 3000; var W = 20;
    for (var s = s0 + 6; s < Math.min(L.total - W, s0 + maxAhead); s += 6) {
      var d = norm(bearing(pointAt(L, s), pointAt(L, s + W)) - bearing(pointAt(L, s - W), pointAt(L, s)));
      if (Math.abs(d) >= 35) {
        var bs = s, bd = d;
        for (var t = s; t < s + 40 && t < L.total - W; t += 4) { var d2 = norm(bearing(pointAt(L, t), pointAt(L, t + W)) - bearing(pointAt(L, t - W), pointAt(L, t))); if (Math.abs(d2) > Math.abs(bd)) { bd = d2; bs = t; } }
        var a = Math.abs(bd), kind = a >= 150 ? 'uturn' : a >= 100 ? 'sharp' : a >= 60 ? 'turn' : 'slight';
        return { dist: Math.max(0, bs - s0), at: pointAt(L, bs), side: bd > 0 ? 'right' : 'left', kind: kind, angle: Math.round(bd), s: bs };
      }
    }
    return null;
  }
  function analyze(coords, pos, totalMin) {
    var L = build(coords); if (L.pts.length < 2) return null;
    var pr = pos ? project(L, pos) : { s: 0, off: 0 }, left = Math.max(0, L.total - pr.s), turn = nextTurn(L, pr.s);
    return { total: L.total, done: pr.s, left: left, off: pr.off, next: turn, heading: bearing(pointAt(L, pr.s), pointAt(L, Math.min(L.total, pr.s + 15))), pos: pointAt(L, pr.s),
      minLeft: totalMin ? Math.max(1, Math.round(totalMin * (left / (L.total || 1)))) : null, arrived: left < 25 };
  }
  var api = { build: build, project: project, nextTurn: nextTurn, analyze: analyze, pointAt: pointAt, bearing: bearing, hav: hav };
  if (typeof window !== 'undefined') window.AztaDrive = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
