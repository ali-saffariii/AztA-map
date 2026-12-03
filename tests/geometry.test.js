const assert = require('assert');
const City = require('../engine/city.js');
const city = require('../public/data/tehran.json');
const tr = require('../public/data/tehran-tracks.json');
const n = city.metro.stations.length;
let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok  ' + name); };
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dp = (b[1] - a[1]) * r, dl = (b[0] - a[0]) * r;
  return 2 * R * Math.asin(Math.sqrt(Math.sin(dp / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dl / 2) ** 2)); };
const len = g => g.slice(1).reduce((s, p, i) => s + hav(g[i], p), 0);

ok('tracks file validates and keeps every edge', () => {
  const v = City.validateTracks(tr, n); assert.strictEqual(Object.keys(v).length, tr.stats.matched);
});
ok('each matched edge starts/ends at its stations and is not absurdly long', () => {
  Object.keys(tr.edges).forEach(k => { const [a, b] = k.split('-').map(Number), g = tr.edges[k], A = city.metro.stations[a], B = city.metro.stations[b];
    assert.deepStrictEqual(g[0], [A.lon, A.lat]); assert.deepStrictEqual(g[g.length - 1], [B.lon, B.lat]);
    assert(len(g) <= hav(g[0], g[g.length - 1]) * 1.6 + 200, k); });
});
ok('at least 75% of metro edges have real geometry; the rest are listed, not hidden', () => {
  assert(tr.stats.matched / tr.stats.edges >= 0.75); assert.strictEqual(tr.stats.fallback.length, tr.stats.edges - tr.stats.matched);
});
ok('edgeGeometry reverses for the opposite direction and falls back to straight', () => {
  const k = Object.keys(tr.edges)[0], [a, b] = k.split('-').map(Number), v = City.validateTracks(tr, n);
  assert.deepStrictEqual(City.edgeGeometry(v, b, a, null), v[k].slice().reverse());
  assert.deepStrictEqual(City.edgeGeometry({}, 1, 2, 'S'), 'S');
});
ok('hostile / corrupt tracks are dropped', () => {
  const bad = { schema: 1, edges: { '0-1': [[1e9, 0], [0, 0]], 'x': [[0, 0], [1, 1]], '999999-1': [[51, 35], [51.1, 35.1]], '0-2': 'oops' } };
  assert.deepStrictEqual(City.validateTracks(bad, n), {}); assert.deepStrictEqual(City.validateTracks(null, n), {});
});
console.log('\n' + t + ' tests passed');
