/* AztA Router — موتور مسیریابی چندوجهی (مترو، BRT، پیاده، دوچرخه)
 * بدون وابستگی. در مرورگر: window.AztaRouter ، در Node: require().
 * شهر از روی JSON (data/tehran.json) ساخته می‌شود؛ هیچ داده‌ای داخل کد نیست.
 */
(function (root) {
  'use strict';
  var RAD = Math.PI / 180;
  function hav(a, b, c, d) {
    var dLa = (c - a) * RAD, dLo = (d - b) * RAD;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  var CFG = {
    walkMpm: 80, bikeMpm: 250, carMpm: 450, detour: 1.3,        // سرعت (متر بر دقیقه) و ضریب پیچ‌وخم خیابان
    metroMpm: 600, metroDwell: 0.6, metroWait: 4,  // مترو (همان مدل برنامه‌ی فعلی)
    brtMpm: 400, brtDwell: 0.5, brtWait: 6,
    busMpm: 250, busDwell: 0.4, busWait: 9,        // اتوبوس: سرعت عملیاتی و انتظار برآوردی (جدول زمانی رسمی در دسترس نیست)
    busLinkM: 250, maxLinks: 8,                     // تعویض پیاده‌ی اتوبوس↔اتوبوس و سقف همسایه‌ها برای مهار حجم گراف
    linkWalkM: 400,                                // حداکثر پیاده‌روی بین دو ایستگاه (تعویض مترو↔BRT)
    accessWalkM: 1200                              // حداکثر پیاده‌روی از مبدأ / تا مقصد
  };
  var PROFILES = {
    fastest: { walkW: 1, transferPen: 0 },
    fewest_transfers: { walkW: 1, transferPen: 12 },
    least_walk: { walkW: 3, transferPen: 2 }
  };

  /* ---------- ساخت شبکه ---------- */
  function buildNetwork(city, bus) {
    var nodes = [], adj = [], link = [];
    city.metro.stations.forEach(function (s, i) {
      if (!Array.isArray(s)) s = [s.n, s.lat, s.lon, s.lines];   // schema 2 (شیء) یا شکل قدیمی (آرایه)
      nodes.push({ name: s[0], lat: s[1], lon: s[2], mode: 'metro', lines: s[3].map(function (l) { return 'M' + l; }) });
    });
    var base = nodes.length, brtIdx = {};
    (city.brt || []).forEach(function (r) {
      brtIdx[r.id] = [];
      r.s.forEach(function (s) { brtIdx[r.id].push(nodes.length); nodes.push({ name: s[0], lat: s[1], lon: s[2], mode: 'brt', lines: [r.id], route: r.n }); });
    });
    var busEdges = [], hasBus = false;
    if (bus && bus.stops && bus.routes) {          // اتوبوس: هر ایستگاه فیزیکی یک گره؛ هر مسیر (جهت‌دار) یال‌های یک‌طرفه
      var sid = {};
      bus.stops.forEach(function (s) { sid[s[0]] = s; });
      var nid = {};
      bus.routes.forEach(function (r) {
        if ((String(r.mode).indexOf('bus') !== 0 && r.mode !== 'brt_special') || !r.stops || r.stops.length < 2) return;   // brt_day از city.brt می‌آید؛ brt_night عمداً خارج است (فقط شبانه)
        var line = 'U' + r.code + '#' + r.id, prev = null;
        r.stops.forEach(function (id) {
          var s = sid[id]; if (!s) { prev = null; return; }
          if (nid[id] == null) { nid[id] = nodes.length; nodes.push({ name: s[1], lat: s[2], lon: s[3], mode: 'bus', lines: [] }); }
          var n = nid[id]; if (nodes[n].lines.indexOf(line) < 0) nodes[n].lines.push(line);
          if (prev != null) busEdges.push([prev, n, line, String(r.code)]);
          prev = n;
        });
      });
      hasBus = busEdges.length > 0;
    }
    nodes.forEach(function () { adj.push([]); link.push([]); });
    busEdges.forEach(function (e) {
      var A = nodes[e[0]], B = nodes[e[1]], m = hav(A.lat, A.lon, B.lat, B.lon);
      adj[e[0]].push({ to: e[1], line: e[2], code: e[3], mode: 'bus', min: m / CFG.busMpm + CFG.busDwell, m: m });
    });
    function add(a, b, line, mode, m) {
      var min = mode === 'metro' ? m / CFG.metroMpm + CFG.metroDwell : m / CFG.brtMpm + CFG.brtDwell;
      adj[a].push({ to: b, line: line, mode: mode, min: min, m: m });
      adj[b].push({ to: a, line: line, mode: mode, min: min, m: m });
    }
    city.metro.edges.forEach(function (e) {
      var a = e[0], b = e[1], A = nodes[a], B = nodes[b];
      A.lines.forEach(function (l) { if (B.lines.indexOf(l) >= 0) add(a, b, l, 'metro', hav(A.lat, A.lon, B.lat, B.lon)); });
    });
    Object.keys(brtIdx).forEach(function (id) {
      var ix = brtIdx[id];
      for (var k = 1; k < ix.length; k++) { var A = nodes[ix[k - 1]], B = nodes[ix[k]]; add(ix[k - 1], ix[k], id, 'brt', hav(A.lat, A.lon, B.lat, B.lon)); }
    });
    // پیاده‌روی تعویضی (شبکه‌ی مکانی به‌جای حلقه‌ی O(N²)): مترو↔BRT↔اتوبوس و مسیرهای متفاوت
    var CELL = 0.004, grid = {}, cellKey = function (x, y) { return x + ',' + y; };
    nodes.forEach(function (n, i) { var k = cellKey(Math.floor(n.lon / CELL), Math.floor(n.lat / CELL)); (grid[k] = grid[k] || []).push(i); });
    var seen = {};
    nodes.forEach(function (P, i) {
      var cx = Math.floor(P.lon / CELL), cy = Math.floor(P.lat / CELL), cand = [];
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) (grid[cellKey(cx + dx, cy + dy)] || []).forEach(function (j) {
        if (j === i) return;
        var Q = nodes[j];
        if (P.mode === Q.mode && (P.mode === 'metro' || P.lines[0] === Q.lines[0])) return;
        var lim = (P.mode === 'bus' && Q.mode === 'bus') ? CFG.busLinkM : CFG.linkWalkM, d = hav(P.lat, P.lon, Q.lat, Q.lon);
        if (d <= lim) cand.push([j, d]);
      });
      cand.sort(function (x, y) { return x[1] - y[1]; });
      cand.slice(0, CFG.maxLinks).forEach(function (c) {
        var a = Math.min(i, c[0]), b = Math.max(i, c[0]), k = a + '_' + b;
        if (seen[k]) return; seen[k] = 1;
        link[i].push({ to: c[0], m: c[1] }); link[c[0]].push({ to: i, m: c[1] });
      });
    });
    return { nodes: nodes, adj: adj, link: link, base: base, hasBus: hasBus };
  }

  /* ---------- هیپ ---------- */
  function Heap() { this.a = []; }
  Heap.prototype.push = function (x) { var a = this.a; a.push(x); var i = a.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } };
  Heap.prototype.pop = function () { var a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; var i = 0; for (;;) { var m = i, c = 2 * i + 1, d = c + 1; if (c < a.length && a[c][0] < a[m][0]) m = c; if (d < a.length && a[d][0] < a[m][0]) m = d; if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m; } } return top; };

  /* ---------- مسیر مستقیم پیاده / دوچرخه ---------- */
  function direct(from, to, kind, opt) {
    var st = opt.street && opt.street(from, to, kind), estimated = !st;
    var m = st ? st.m : hav(from.lat, from.lon, to.lat, to.lon) * CFG.detour;
    var mpm = kind === 'bike' ? CFG.bikeMpm : kind === 'car' ? CFG.carMpm : CFG.walkMpm, min = st && st.min != null ? st.min : m / mpm;
    return { mode: kind, criteria: opt.criteria || 'fastest', totalMin: min, walkMin: kind === 'walk' ? min : 0, walkM: kind === 'walk' ? m : 0,
      distanceM: m, transfers: 0, estimated: estimated, legs: [{ type: kind, from: 'مبدأ', to: 'مقصد', min: min, m: m, coords: (st && st.coords) || [[from.lon, from.lat], [to.lon, to.lat]] }] };
  }

  /* ---------- مسیر عمومی ---------- */
  function route(net, from, to, opt) {
    opt = opt || {};
    var mode = opt.mode || 'combined', crit = opt.criteria || 'fastest';
    if (mode === 'walk' || mode === 'bike' || mode === 'car') return direct(from, to, mode, opt);
    var PR = PROFILES[crit]; if (!PR) throw new Error('criteria?');
    if (mode === 'bus' && !net.hasBus) return null;   // داده‌ی اتوبوس بارگذاری نشده
    var allow = mode === 'metro' ? { metro: 1 } : mode === 'brt' ? { brt: 1 } : mode === 'bus' ? { bus: 1 } : net.hasBus ? { metro: 1, brt: 1, bus: 1 } : { metro: 1, brt: 1 };
    var N = net.nodes.length, O = N, D = N + 1, maxA = opt.accessWalkM || CFG.accessWalkM;
    var wMin = function (m) { return m * CFG.detour / CFG.walkMpm; };
    var access = [], egress = [];
    net.nodes.forEach(function (n, i) {
      if (!allow[n.mode]) return;
      var a = hav(from.lat, from.lon, n.lat, n.lon), b = hav(to.lat, to.lon, n.lat, n.lon);
      if (a <= maxA) access.push([i, a]);
      if (b <= maxA) egress[i] = b;
    });
    var key = function (u, l) { return u + '|' + l; };
    var dist = new Map(), par = new Map(), H = new Heap();
    function relax(k, c, p, mv) { if (!dist.has(k) || c < dist.get(k)) { dist.set(k, c); par.set(k, [p, mv]); H.push([c, k]); } }
    dist.set(key(O, ''), 0); H.push([0, key(O, '')]);
    var goal = null, done = new Set();
    while (H.a.length) {
      var top = H.pop(), c = top[0], k = top[1];
      if (done.has(k)) continue; done.add(k);
      var sp = k.split('|'), u = +sp[0], line = sp[1];
      if (u === D) { goal = k; break; }
      if (u === O) {
        access.forEach(function (x) { relax(key(x[0], ''), c + wMin(x[1]) * PR.walkW, k, { t: 'walk', to: x[0], m: x[1], min: wMin(x[1]) }); });
        var dd = hav(from.lat, from.lon, to.lat, to.lon);
        if (dd <= maxA) relax(key(D, ''), c + wMin(dd) * PR.walkW, k, { t: 'walk', to: D, m: dd, min: wMin(dd) });
        continue;
      }
      if (line === '') {               // روی پیاده‌رو/سکو
        if (egress[u] != null) relax(key(D, ''), c + wMin(egress[u]) * PR.walkW, k, { t: 'walk', to: D, m: egress[u], min: wMin(egress[u]) });
        net.link[u].forEach(function (w) { if (allow[net.nodes[w.to].mode]) relax(key(w.to, ''), c + wMin(w.m) * PR.walkW, k, { t: 'walk', to: w.to, m: w.m, min: wMin(w.m) }); });
        net.adj[u].forEach(function (e) {   // سوار شدن
          if (!allow[e.mode]) return;
          var wait = e.mode === 'metro' ? CFG.metroWait : e.mode === 'bus' ? CFG.busWait : CFG.brtWait;
          relax(key(e.to, e.line), c + wait + e.min + PR.transferPen, k, { t: 'ride', to: e.to, line: e.line, code: e.code, mode: e.mode, m: e.m, min: e.min, wait: wait });
        });
      } else {                         // داخل وسیله
        relax(key(u, ''), c, k, { t: 'alight', to: u });
        net.adj[u].forEach(function (e) { if (e.line === line) relax(key(e.to, line), c + e.min, k, { t: 'ride', to: e.to, line: line, code: e.code, mode: e.mode, m: e.m, min: e.min, wait: 0 }); });
      }
    }
    if (!goal) return null;
    var mv = []; for (var k2 = goal; par.has(k2);) { var p = par.get(k2); mv.unshift([p[0], p[1]]); k2 = p[0]; }
    return toResult(net, from, to, mv, mode, crit);
  }

  function nm(net, i, from, to) { return i === net.nodes.length ? 'مبدأ' : i === net.nodes.length + 1 ? 'مقصد' : net.nodes[i].name; }
  function toResult(net, from, to, mv, mode, crit) {
    var legs = [], cur = null, N = net.nodes.length;
    var pt = function (i) { return i === N ? [from.lon, from.lat] : i === N + 1 ? [to.lon, to.lat] : [net.nodes[i].lon, net.nodes[i].lat]; };
    mv.forEach(function (x) {
      var m = x[1], src = +x[0].split('|')[0];
      if (m.t === 'alight') { cur = null; return; }
      if (m.t === 'walk') {
        if (cur && cur.type === 'walk') { cur.to = nm(net, m.to); cur.min += m.min; cur.m += m.m; cur.coords.push(pt(m.to)); }
        else { cur = { type: 'walk', from: nm(net, src), to: nm(net, m.to), min: m.min, m: m.m, coords: [pt(src), pt(m.to)] }; legs.push(cur); }
      } else {
        if (cur && cur.type === m.mode && cur.line === m.line) { cur.to = nm(net, m.to); cur.min += m.min; cur.m += m.m; cur.stops.push(nm(net, m.to)); cur.coords.push(pt(m.to)); }
        else { cur = { type: m.mode, line: m.line, code: m.code, from: nm(net, src), to: nm(net, m.to), min: m.min, wait: m.wait, m: m.m, stops: [nm(net, src), nm(net, m.to)], coords: [pt(src), pt(m.to)] }; legs.push(cur); }
      }
    });
    legs = legs.filter(function (l) { return l.type !== 'walk' || l.m >= 3; });   // پیاده‌روی بی‌معنی (کمتر از ۳ متر) حذف
    var rides = legs.filter(function (l) { return l.type === 'metro' || l.type === 'brt' || l.type === 'bus'; });
    var r = { mode: mode, criteria: crit, legs: legs, transfers: Math.max(0, rides.length - 1), estimated: true };
    r.walkMin = legs.filter(function (l) { return l.type === 'walk'; }).reduce(function (s, l) { return s + l.min; }, 0);
    r.walkM = legs.filter(function (l) { return l.type === 'walk'; }).reduce(function (s, l) { return s + l.m; }, 0);
    r.totalMin = legs.reduce(function (s, l) { return s + l.min + (l.wait || 0); }, 0);
    r.distanceM = legs.reduce(function (s, l) { return s + l.m; }, 0);
    var isRide = function (l) { return l && (l.type === 'metro' || l.type === 'brt' || l.type === 'bus'); };
    if (legs.length > 1 && legs[0].type === 'walk' && isRide(legs[1])) r.access = { station: legs[0].to, m: legs[0].m, min: legs[0].min };
    var lw = legs[legs.length - 1];
    if (legs.length > 1 && lw.type === 'walk' && isRide(legs[legs.length - 2])) r.egress = { station: lw.from, m: lw.m, min: lw.min };
    return r;
  }

  /* چند مسیر جایگزین: معیارهای مختلف، بدون تکرار.
   * اگر با شعاع پیش‌فرض (۱٫۲ کیلومتر) مسیری نبود، شعاع پیاده‌روی تا ایستگاه خودکار بزرگ می‌شود (۳ و بعد ۶ کیلومتر)
   * و نتیجه با longAccess برچسب می‌خورد تا رابط به کاربر بگوید پیاده‌روی تا ایستگاه طولانی است. */
  var ACCESS_STEPS = [0, 3000, 6000];
  function alternatives(net, from, to, opt) {
    opt = opt || {};
    var steps = opt.accessWalkM ? [opt.accessWalkM] : ACCESS_STEPS;
    for (var si = 0; si < steps.length; si++) {
      var out = [], seen = {}, maxA = steps[si] || undefined;
      Object.keys(PROFILES).forEach(function (cr) {
        var r = route(net, from, to, { mode: opt.mode, criteria: cr, accessWalkM: maxA, street: opt.street });
        if (!r) return;
        if (si > 0) r.longAccess = true;
        var sig = r.legs.map(function (l) { return l.type + (l.line || '') + l.from + l.to; }).join('>');
        if (!seen[sig]) { seen[sig] = 1; out.push(r); }
      });
      if (out.length) return out.sort(function (a, b) { return a.totalMin - b.totalMin; });
    }
    return [];
  }

  /* نزدیک‌ترین ایستگاهِ مجاز برای یک نقطه (برای پیام خطای دقیق و پیشنهاد جایگزین) */
  function nearestStop(net, pt, mode) {
    var allow = mode === 'metro' ? { metro: 1 } : mode === 'brt' ? { brt: 1 } : mode === 'bus' ? { bus: 1 } : { metro: 1, brt: 1, bus: 1 };
    var best = null;
    net.nodes.forEach(function (n, i) {
      if (!allow[n.mode]) return;
      var d = hav(pt.lat, pt.lon, n.lat, n.lon);
      if (!best || d < best.m) best = { i: i, name: n.name, m: d, mode: n.mode, min: d * CFG.detour / CFG.walkMpm };
    });
    return best;
  }

  var api = { CFG: CFG, PROFILES: PROFILES, hav: hav, buildNetwork: buildNetwork, route: route, alternatives: alternatives, nearestStop: nearestStop };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaRouter = api;
})(typeof window !== 'undefined' ? window : this);
