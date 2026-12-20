/* AztA Street — مسیر پیاده/دوچرخه روی خیابان واقعی از طریق Valhalla یا OSRM (خودمیزبان).
 * interface: street(from,to,kind) -> Promise<{m,min,coords}|null> ؛ null یعنی «در دسترس نیست» و برنامه به برآورد قبلی (برچسب «تخمینی») برمی‌گردد. */
(function (root) {
  'use strict';
  function decode(str, prec) {            /* polyline با دقت 5 یا 6 */
    var i = 0, lat = 0, lon = 0, out = [], f = Math.pow(10, prec);
    while (i < str.length) {
      for (var k = 0; k < 2; k++) {
        var sh = 0, r = 0, b;
        do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32 && i <= str.length);
        var d = (r & 1) ? ~(r >> 1) : (r >> 1); if (k) lon += d; else lat += d;
      }
      out.push([lon / f, lat / f]);
    }
    return out;
  }
  var SPEED = { walk: 4.8, bike: 15, car: 28 };   /* km/h؛ فقط وقتی سرور زمان نداد (ماشین: میانگین شهری با ترافیک) */
  var HIGHWAY = /(اتوبان|بزرگراه|freeway|motorway|highway|expressway)/i;   /* نام جاده‌ی ممنوع برای دوچرخه */
  var CLIMB_MIN_PER_M = 0.04;                    /* هر ۱۰۰ متر صعود ≈ ۴ دقیقه‌ی بیشتر برای دوچرخه‌سوار عادی (برآورد) */   /* km/h؛ فقط وقتی سرور زمان نداد */
  function withTimeout(fetchFn, url, opt, ms) {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t;
    var p = Promise.race([fetchFn(url, Object.assign({ signal: ac && ac.signal }, opt)), new Promise(function (_, no) { t = setTimeout(function () { if (ac) ac.abort(); no(new Error('timeout')); }, ms); })]);
    return p.then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function create(cfg, fetchFn, extra) {
    var elevation = extra && extra.elevation;
    fetchFn = fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(root) : null);
    if (!cfg || !(cfg.url || (cfg.urls && (cfg.urls.walk || cfg.urls.bike))) || !fetchFn) return null;
    var base = String(cfg.url || (cfg.urls && (cfg.urls.walk || cfg.urls.bike))).replace(/\/+$/, ''), ms = cfg.timeoutMs || 6000, type = cfg.type === 'osrm' ? 'osrm' : 'valhalla';
    function ok(o, kind, minFromServer) {
      if (!o || !o.coords || o.coords.length < 2 || !isFinite(o.m)) return null;
      return { m: o.m, min: (typeof minFromServer === 'number' && isFinite(minFromServer)) ? minFromServer : o.m / 1000 / SPEED[kind] * 60, coords: o.coords, exact: true, names: o.names || [], steps: o.steps || [] };
    }
    /* دوچرخه: بین چند مسیر جایگزین، کم‌شیب‌ترین و بدون بزرگراه را انتخاب می‌کند (هزینه = زمان + جریمه‌ی صعود و شیب تند + بزرگراه) */
    function pickBike(cands) {
      if (!cands.length) return Promise.resolve(null);
      if (!elevation) return Promise.resolve(cands[0]);
      return Promise.all(cands.map(function (c) { return elevation(c.coords).then(function (p) { return { c: c, p: p }; }, function () { return { c: c, p: null }; }); })).then(function (rs) {
        var known = rs.filter(function (x) { return x.p; });
        if (!known.length) return rs[0].c;                     // ارتفاع در دسترس نیست: سریع‌ترین مسیر دوچرخه، بدون ادعای شیب
        var best = null, bs = Infinity;
        known.forEach(function (x) {
          var hw = x.c.names.some(function (n) { return HIGHWAY.test(n || ''); }) ? 15 : 0;
          var climb = x.p.ascent * CLIMB_MIN_PER_M, score = x.c.min + climb + x.p.steepM / 100 * 0.8 + hw;
          if (score < bs) { bs = score; best = { c: x.c, p: x.p, climb: climb }; }
        });
        var o = Object.assign({}, best.c, { min: best.c.min + best.climb, ascent: best.p.ascent, descent: best.p.descent, maxGrade: best.p.maxGrade, steepM: best.p.steepM });
        return o;
      });
    }
    return function street(from, to, kind) {
      kind = kind === 'bike' ? 'bike' : kind === 'car' ? 'car' : 'walk';
      if (type === 'valhalla') {
        var body = { locations: [{ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon }], costing: kind === 'bike' ? 'bicycle' : kind === 'car' ? 'auto' : 'pedestrian', directions_options: { units: 'kilometers' } };
        if (kind === 'bike') { body.alternates = 2; body.costing_options = { bicycle: { use_hills: 0.1, use_roads: 0.1 } }; }   // کم‌شیب و دور از جاده‌ی شلوغ
        return withTimeout(fetchFn, base + '/route', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, ms)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var trips = j && j.trip ? [j.trip].concat((j.alternates || []).map(function (a) { return a.trip; })) : [];
            var cs = trips.map(function (t) { var l = t && t.legs && t.legs[0], s = t && t.summary; return l && s ? ok({ m: s.length * 1000, coords: decode(l.shape, 6), names: [] }, kind, s.time / 60) : null; }).filter(Boolean);
            return kind === 'bike' ? pickBike(cs) : (cs[0] || null); })
          .catch(function () { return null; });
      }
      if (kind === 'car' && cfg.urls && !cfg.urls.car && !cfg.url) return Promise.resolve(null);   /* بدون آدرس ماشین، مسیر ماشین روی گراف پیاده/دوچرخه نمی‌افتد؛ برگشت به برآورد «تخمینی» */
      var kb = (cfg.urls && cfg.urls[kind]) ? String(cfg.urls[kind]).replace(/\/+$/, '') : base, prof = cfg.profile || (kind === 'bike' ? 'bike' : kind === 'car' ? 'car' : 'foot'), u = kb + '/route/v1/' + prof + '/' + from.lon + ',' + from.lat + ';' + to.lon + ',' + to.lat + '?overview=full&geometries=polyline6' + (kind === 'bike' ? '&alternatives=3&steps=true' : '&steps=true');
      return withTimeout(fetchFn, u, {}, ms).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var rs = j && j.code === 'Ok' && j.routes ? j.routes : []; if (!rs.length) return null;
          var cs = rs.map(function (r) {
            var names = [], steps = []; (r.legs || []).forEach(function (l) { (l.steps || []).forEach(function (s) { if (s.name) names.push(s.name); if (s.ref) names.push(s.ref); if (s.maneuver && s.maneuver.location) steps.push({ loc: s.maneuver.location, type: s.maneuver.type, mod: s.maneuver.modifier || '', name: s.name || '', d: s.distance }); }); });
            return ok({ m: r.distance, coords: decode(r.geometry, 6), names: names, steps: steps }, kind, (typeof r.duration === 'number' && (kind === 'car' || cfg.useServerTime)) ? r.duration / 60 * (kind === 'car' ? (cfg.carTraffic || 1.5) : 1) : null);
          }).filter(Boolean);
          return kind === 'bike' ? pickBike(cs) : (cs[0] || null);
        })
        .catch(function () { return null; });
    };
  }
  /* پاهای پیاده/دوچرخه‌ی یک مسیر را با خیابان واقعی جایگزین می‌کند؛ پای ناموفق همان تخمین می‌ماند. مسیر جدید برمی‌گرداند. */
  function refine(route, street) {
    var legs = route.legs.map(function (l) { return Object.assign({}, l); }), delta = 0, dm = 0, hits = 0;
    return Promise.all(legs.map(function (l) {
      if ((l.type !== 'walk' && l.type !== 'bike' && l.type !== 'car') || !l.coords || l.coords.length < 2) return null;
      var a = l.coords[0], b = l.coords[l.coords.length - 1];
      return street({ lat: a[1], lon: a[0] }, { lat: b[1], lon: b[0] }, l.type).then(function (r) {
        if (!r) return; delta += r.min - l.min; dm += r.m - l.m; hits++; l.min = r.min; l.m = r.m; l.coords = r.coords; l.exact = true; if (r.steps && r.steps.length) l.steps = r.steps; if (r.ascent != null) { l.ascent = r.ascent; l.maxGrade = r.maxGrade; l.steepM = r.steepM; }
      });
    })).then(function () {
      var o = Object.assign({}, route, { legs: legs, totalMin: route.totalMin + delta });
      if (route.walkMin != null) o.walkMin = Math.max(0, route.walkMin + (route.mode === 'bike' ? 0 : delta));
      if (route.walkM != null && route.mode !== 'bike') o.walkM = route.walkM + dm;
      if (route.distanceM != null) o.distanceM = route.distanceM + dm;
      var all = legs.every(function (l) { return (l.type !== 'walk' && l.type !== 'bike' && l.type !== 'car') || l.exact; });
      o.estimated = route.estimated && !(hits && all && (route.mode === 'walk' || route.mode === 'bike' || route.mode === 'car'));
      var bl = legs.filter(function (l) { return l.ascent != null; })[0]; if (bl) { o.ascent = bl.ascent; o.maxGrade = bl.maxGrade; }
      o.streetLegs = hits; return o;
    });
  }
  var api = { create: create, refine: refine, decode: decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaStreet = api;
})(typeof window !== 'undefined' ? window : this);
