/* AztA Geocode — جست‌وجوی آدرس/مکان از Photon (خودمیزبان). بدون سرور: null و برنامه فقط ایستگاه‌ها را جست‌وجو می‌کند. */
(function (root) {
  'use strict';
  function create(cfg, fetchFn) {
    fetchFn = fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(root) : null);
    if (!cfg || !cfg.url || !fetchFn) return null;
    var base = String(cfg.url).replace(/\/+$/, ''), ms = cfg.timeoutMs || 4000;
    return function search(q, near, bbox) {
      q = String(q || '').trim(); if (q.length < 2 || q.length > 100) return Promise.resolve([]);
      var u = base + '/api/?q=' + encodeURIComponent(q) + '&limit=6&lang=default' + (near ? '&lat=' + near.lat + '&lon=' + near.lon : '') + (bbox ? '&bbox=' + bbox.join(',') : '');
      var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t = setTimeout(function () { ac && ac.abort(); }, ms);
      return fetchFn(u, { signal: ac && ac.signal }).then(function (r) { clearTimeout(t); return r.ok ? r.json() : null; }).then(function (j) {
        var out = []; ((j && j.features) || []).forEach(function (f) {
          var c = f.geometry && f.geometry.coordinates, p = f.properties || {};
          if (!c || !(c[0] >= -180 && c[0] <= 180 && c[1] >= -90 && c[1] <= 90)) return;
          var name = [p.name, p.street && (p.street + (p.housenumber ? ' ' + p.housenumber : '')), p.district || p.suburb, p.city].filter(Boolean).join('، ');
          if (name) out.push({ name: name.slice(0, 120), lat: c[1], lon: c[0], kind: p.osm_value || p.type || 'place' });
        }); return out.slice(0, 6);
      }).catch(function () { clearTimeout(t); return []; });
    };
  }
  var api = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaGeocode = api;
})(typeof window !== 'undefined' ? window : this);
