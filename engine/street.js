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
  var SPEED = { walk: 4.8, bike: 15 };   /* km/h؛ فقط وقتی سرور زمان نداد */
  function withTimeout(fetchFn, url, opt, ms) {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t;
    var p = Promise.race([fetchFn(url, Object.assign({ signal: ac && ac.signal }, opt)), new Promise(function (_, no) { t = setTimeout(function () { if (ac) ac.abort(); no(new Error('timeout')); }, ms); })]);
    return p.then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function create(cfg, fetchFn) {
    fetchFn = fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(root) : null);
    if (!cfg || !(cfg.url || (cfg.urls && (cfg.urls.walk || cfg.urls.bike))) || !fetchFn) return null;
    var base = String(cfg.url || (cfg.urls && (cfg.urls.walk || cfg.urls.bike))).replace(/\/+$/, ''), ms = cfg.timeoutMs || 6000, type = cfg.type === 'osrm' ? 'osrm' : 'valhalla';
    function ok(o, kind, minFromServer) {
      if (!o || !o.coords || o.coords.length < 2 || !isFinite(o.m)) return null;
      return { m: o.m, min: (typeof minFromServer === 'number' && isFinite(minFromServer)) ? minFromServer : o.m / 1000 / SPEED[kind] * 60, coords: o.coords, exact: true };
    }
    return function street(from, to, kind) {
      kind = kind === 'bike' ? 'bike' : 'walk';
      if (type === 'valhalla') {
        var body = { locations: [{ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon }], costing: kind === 'bike' ? 'bicycle' : 'pedestrian', directions_options: { units: 'kilometers' } };
        return withTimeout(fetchFn, base + '/route', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, ms)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { var l = j && j.trip && j.trip.legs && j.trip.legs[0], s = j && j.trip && j.trip.summary;
            return l && s ? ok({ m: s.length * 1000, coords: decode(l.shape, 6) }, kind, s.time / 60) : null; })
          .catch(function () { return null; });
      }
      var kb = (cfg.urls && cfg.urls[kind]) ? String(cfg.urls[kind]).replace(/\/+$/, '') : base, prof = cfg.profile || (kind === 'bike' ? 'bike' : 'foot'), u = kb + '/route/v1/' + prof + '/' + from.lon + ',' + from.lat + ';' + to.lon + ',' + to.lat + '?overview=full&geometries=polyline6';
      return withTimeout(fetchFn, u, {}, ms).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { var r = j && j.code === 'Ok' && j.routes && j.routes[0]; return r ? ok({ m: r.distance, coords: decode(r.geometry, 6) }, kind, null) : null; })
        .catch(function () { return null; });
    };
  }
  /* پاهای پیاده/دوچرخه‌ی یک مسیر را با خیابان واقعی جایگزین می‌کند؛ پای ناموفق همان تخمین می‌ماند. مسیر جدید برمی‌گرداند. */
  function refine(route, street) {
    var legs = route.legs.map(function (l) { return Object.assign({}, l); }), delta = 0, dm = 0, hits = 0;
    return Promise.all(legs.map(function (l) {
      if ((l.type !== 'walk' && l.type !== 'bike') || !l.coords || l.coords.length < 2) return null;
      var a = l.coords[0], b = l.coords[l.coords.length - 1];
      return street({ lat: a[1], lon: a[0] }, { lat: b[1], lon: b[0] }, l.type).then(function (r) {
        if (!r) return; delta += r.min - l.min; dm += r.m - l.m; hits++; l.min = r.min; l.m = r.m; l.coords = r.coords; l.exact = true;
      });
    })).then(function () {
      var o = Object.assign({}, route, { legs: legs, totalMin: route.totalMin + delta });
      if (route.walkMin != null) o.walkMin = Math.max(0, route.walkMin + (route.mode === 'bike' ? 0 : delta));
      if (route.walkM != null && route.mode !== 'bike') o.walkM = route.walkM + dm;
      if (route.distanceM != null) o.distanceM = route.distanceM + dm;
      var all = legs.every(function (l) { return (l.type !== 'walk' && l.type !== 'bike') || l.exact; });
      o.estimated = route.estimated && !(hits && all && (route.mode === 'walk' || route.mode === 'bike'));
      o.streetLegs = hits; return o;
    });
  }
  var api = { create: create, refine: refine, decode: decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaStreet = api;
})(typeof window !== 'undefined' ? window : this);
