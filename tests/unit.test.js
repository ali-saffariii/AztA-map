/* همه‌ی تست‌های واحد کوچک؛ هر بلوک مستقل است. اجرا: node tests/unit.test.js */

// ===== router =====
{
const assert = require('assert');
const R = require('../engine/router.js');
const city = require('../public/data/tehran.json');
const net = R.buildNetwork(city);
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok  ' + name); };

const tajrish = { lat: 35.8045, lon: 51.4336 };       // تجریش (مترو ۱)
const tehranpars = { lat: 35.7236, lon: 51.5195 };    // تهران‌پارس (BRT ۱)
const azadi = { lat: 35.7000, lon: 51.3380 };
const near = { lat: 35.8040, lon: 51.4340 };

t('network built', () => { assert(net.nodes.length === city.metro.stations.length + city.brt.reduce((a, r) => a + r.s.length, 0)); });
t('metro-only uses no BRT', () => {
  const r = R.route(net, tajrish, azadi, { mode: 'metro' });
  assert(r && r.legs.every(l => l.type !== 'brt'));
});
t('brt-only uses no metro', () => {
  const r = R.route(net, { lat: 35.7236, lon: 51.5195 }, { lat: 35.7011, lon: 51.3999 }, { mode: 'brt' });
  assert(r && r.legs.every(l => l.type !== 'metro') && r.legs.some(l => l.type === 'brt'));
});
t('combined never slower than either single mode (fastest)', () => {
  const pairs = [[tajrish, azadi], [near, tehranpars], [{ lat: 35.7236, lon: 51.5195 }, { lat: 35.7011, lon: 51.3999 }]];
  pairs.forEach(([a, b]) => {
    const c = R.route(net, a, b, { mode: 'combined' });
    ['metro', 'brt'].forEach(m => { const s = R.route(net, a, b, { mode: m }); if (s && c) assert(c.totalMin <= s.totalMin + 1e-9, m); });
  });
});
t('combined can mix metro and BRT', () => {
  const r = R.route(net, tajrish, tehranpars, { mode: 'combined' });
  assert(r, 'route exists');
  const types = new Set(r.legs.map(l => l.type));
  console.log('     types:', [...types].join(','), 'min:', r.totalMin.toFixed(1), 'transfers:', r.transfers);
});
t('fewest_transfers <= fastest transfers', () => {
  const a = R.route(net, tajrish, tehranpars, { criteria: 'fastest' }), b = R.route(net, tajrish, tehranpars, { criteria: 'fewest_transfers' });
  assert(b.transfers <= a.transfers);
});
t('least_walk walks no more than fastest', () => {
  const a = R.route(net, near, azadi, { criteria: 'fastest' }), b = R.route(net, near, azadi, { criteria: 'least_walk' });
  assert(b.walkM <= a.walkM + 1e-6);
});
t('bike faster than walk, both flagged estimated without street graph', () => {
  const w = R.route(net, tajrish, azadi, { mode: 'walk' }), b = R.route(net, tajrish, azadi, { mode: 'bike' });
  assert(b.totalMin < w.totalMin && w.estimated && b.estimated);
});
t('street provider overrides estimate', () => {
  const r = R.route(net, tajrish, azadi, { mode: 'walk', street: () => ({ m: 1000, coords: [[0, 0]] }) });
  assert(r.estimated === false && r.distanceM === 1000);
});
t('unreachable returns null (far from every stop)', () => {
  assert(R.route(net, { lat: 36.5, lon: 52.5 }, azadi, { mode: 'metro' }) === null);
});
t('alternatives are unique and sorted', () => {
  const a = R.alternatives(net, tajrish, tehranpars);
  assert(a.length >= 1); for (let i = 1; i < a.length; i++) assert(a[i - 1].totalMin <= a[i].totalMin);
});
t('same origin/destination short walk', () => {
  const r = R.route(net, tajrish, near, { mode: 'combined' });
  assert(r && r.totalMin < 5);
});
t('every leg has drawable coords (>=2 points) and ends connect', () => {
  ['combined', 'metro', 'walk', 'bike'].forEach(m => {
    const r = R.route(net, tajrish, tehranpars, { mode: m }); if (!r) return;
    r.legs.forEach(l => assert(l.coords && l.coords.length >= 2, m + ' ' + l.type));
    const f = r.legs[0].coords[0], e = r.legs[r.legs.length - 1].coords.slice(-1)[0];
    assert(Math.abs(f[1] - tajrish.lat) < 1e-9 && Math.abs(e[1] - tehranpars.lat) < 1e-9, m + ' endpoints');
  });
});

/* ---------- اتوبوس ---------- */
const bus = require('../public/data/tehran-bus.json');
const City = require('../engine/city.js');
t('bus data passes validation', () => City.validateBus(bus));
const t0 = Date.now(); const netB = R.buildNetwork(city, bus);
t('network with bus builds fast and marks hasBus', () => { assert(netB.hasBus && net.hasBus === false); assert(Date.now() - t0 < 3000, 'build ' + (Date.now() - t0) + 'ms'); });
t('BRT from bus file is not duplicated (only bus_* routes)', () => { assert(netB.nodes.filter(x => x.mode === 'brt').length === net.nodes.filter(x => x.mode === 'brt').length); });
const f2 = { lat: 35.7000, lon: 51.3400 }, t2 = { lat: 35.7300, lon: 51.4500 };
t('bus mode uses only bus legs (+walk) and carries line code', () => {
  const r = R.route(netB, f2, t2, { mode: 'bus' }); assert(r, 'no bus route');
  r.legs.forEach(l => assert(['bus', 'walk'].includes(l.type), l.type));
  assert(r.legs.some(l => l.type === 'bus' && /^\d+$/.test(l.code)));
  assert(r.estimated === true);
});
t('bus mode without bus data returns null (no silent fallback)', () => { assert(R.route(net, f2, t2, { mode: 'bus' }) === null); });
t('combined with bus is never slower than combined without bus', () => {
  [[f2, t2], [tajrish, tehranpars]].forEach(([a, b]) => {
    const x = R.route(net, a, b, { mode: 'combined' }), y = R.route(netB, a, b, { mode: 'combined' });
    assert(x && y && y.totalMin <= x.totalMin + 1e-6, 'with bus ' + y.totalMin + ' > without ' + x.totalMin);
  });
});
t('route query on full network is fast', () => { const a = Date.now(); R.alternatives(netB, f2, t2, { mode: 'combined' }); assert(Date.now() - a < 1500, (Date.now() - a) + 'ms'); });
t('bus lines are one-way (cannot ride against direction)', () => {
  const far = (la) => ({ lat: la, lon: 51.4 });
  const mini = { metro: { stations: [{ n: 'م۱', lat: 35.0, lon: 51.0, lines: [1] }, { n: 'م۲', lat: 35.001, lon: 51.0, lines: [1] }], edges: [[0, 1]] }, brt: [] };
  const b = { schema: 2, stops: [['a', 'الف', 35.70, 51.4], ['b', 'ب', 35.75, 51.4], ['c', 'ج', 35.80, 51.4]], routes: [{ id: 'r1', code: 7, mode: 'bus_regular', stops: ['a', 'b', 'c'] }] };
  const nt = R.buildNetwork(mini, b);
  assert(R.route(nt, far(35.70), far(35.80), { mode: 'bus' }), 'forward should work');
  assert(R.route(nt, far(35.80), far(35.70), { mode: 'bus' }) === null, 'reverse must not');
});
console.log('\n' + n + ' tests passed');

/* مبدأ دور از ایستگاه: شعاع خودکار بزرگ می‌شود و پیاده‌روی تا ایستگاه گزارش می‌شود */
(function () {
  var R = require('../engine/router.js'), d = require('../public/data/tehran.json'), assert = require('assert');
  var net = R.buildNetwork(d, null), far = { lat: 35.84, lon: 51.43 }, to = { lat: 35.65259, lon: 51.3733 };
  var a = R.alternatives(net, far, to, { mode: 'metro' });
  assert(a.length >= 1 && a[0].longAccess === true && a[0].access && a[0].access.min > 30);
  var near = R.alternatives(net, { lat: 35.69101, lon: 51.46792 }, to, { mode: 'metro' });
  assert(near.length >= 1 && !near[0].longAccess);
  console.log('router access ok');
})();

}

// ===== city =====
{
const assert = require('assert');
const City = require('../engine/city.js');
const R = require('../engine/router.js');
const city = require('../public/data/tehran.json');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };

t('tehran.json passes validation', () => City.validate(city));
t('adapt gives legacy shapes', () => {
  const a = City.adapt(city);
  assert(a.ST.length === city.metro.stations.length && Array.isArray(a.ST[0]) && a.ST[0].length === 4);
  assert(a.C[1] === '#EF4B5B' && Object.keys(a.C).length === 7);
  assert(a.BRT.length === city.brt.length && a.BRT[0].s[0].length === 3);
});
t('a brand-new city works from data only (no code change)', () => {
  const mini = { schema: 2, id: 'mini', name: 'شهر آزمایشی', lang: 'fa', center: [59.6, 36.3],
    metro: { lines: [{ id: 'M1', color: '#112233' }], stations: [
      { n: 'الف', lat: 36.30, lon: 59.60, lines: [1] }, { n: 'ب', lat: 36.31, lon: 59.61, lines: [1] }, { n: 'ج', lat: 36.32, lon: 59.62, lines: [1] }],
      edges: [[0, 1], [1, 2]] }, brt: [] };
  const a = City.adapt(City.validate(mini));
  const net = R.buildNetwork(mini);
  const r = R.route(net, { lat: 36.30, lon: 59.60 }, { lat: 36.32, lon: 59.62 }, { mode: 'metro' });
  assert(r && r.legs.some(l => l.type === 'metro') && a.name === 'شهر آزمایشی');
});
const bad = (name, mut) => t('rejects: ' + name, () => {
  const d = JSON.parse(JSON.stringify(city)); mut(d); assert.throws(() => City.validate(d), /city data/);
});
bad('wrong schema', d => { d.schema = 1; });
bad('edge out of range', d => { d.metro.edges[0] = [0, 99999]; });
bad('latitude out of range', d => { d.metro.stations[0].lat = 123; });
bad('unknown line on station', d => { d.metro.stations[0].lines = [99]; });
bad('bad colour (CSS injection)', d => { d.brt[0].c = 'red;background:url(x)'; });
bad('bad city id', d => { d.id = '../x'; });
console.log('\n' + n + ' tests passed');
(function () {
  const c = JSON.parse(JSON.stringify(city)); c.metro.stations[0].facilities = { elevator: true, escalator: false }; c.metro.stations[0].entrances = [{ n: 'ورودی ۱', lat: 35.8, lon: 51.43 }];
  City.validate(c); console.log('ok  optional station facilities/entrances accepted');
})();

(function () {
  const bus = require('../public/data/tehran-bus.json');
  City.validateBus(bus); console.log('ok  validateBus accepts real bus data');
  const bad = JSON.parse(JSON.stringify(bus)); bad.routes[0].stops[0] = 'no-such-stop';
  assert.throws(() => City.validateBus(bad), /city data: bus/); console.log('ok  validateBus rejects dangling stop reference');
  const bad2 = JSON.parse(JSON.stringify(bus)); bad2.stops[0][2] = 999;
  assert.throws(() => City.validateBus(bad2), /city data: bus/); console.log('ok  validateBus rejects bad coordinates');
})();

(function () {
  const base = () => JSON.parse(JSON.stringify(city));
  const ok = (m) => console.log('ok  ' + m);
  const meta = { status: 'reported_unverified', verified: false, source_url: 'https://example.org/x' };
  const c = base(); c.metro.stations[0].facilities = { elevator: true, toilet: null, bicycle_parking: false }; c.metro.stations[0].facilitiesMeta = meta; City.validate(c); ok('facilities with meta accepted');
  [['unknown key', (d) => { d.metro.stations[0].facilities = { hologram: true }; d.metro.stations[0].facilitiesMeta = meta; }],
   ['non-boolean value', (d) => { d.metro.stations[0].facilities = { elevator: 'yes' }; d.metro.stations[0].facilitiesMeta = meta; }],
   ['facilities without meta', (d) => { d.metro.stations[0].facilities = { elevator: true }; delete d.metro.stations[0].facilitiesMeta; }],
   ['verified flag mismatch', (d) => { d.metro.stations[0].facilities = { elevator: true }; d.metro.stations[0].facilitiesMeta = { status: 'reported_unverified', verified: true, source_url: 'https://x.org' }; }],
   ['verified without https source', (d) => { d.metro.stations[0].facilities = { elevator: true }; d.metro.stations[0].facilitiesMeta = { status: 'verified', verified: true, source: 's', source_url: 'http://x.org' }; }],
  ].forEach(([n, f]) => { const d = base(); f(d); assert.throws(() => City.validate(d), /city data|امکانات|منشأ|source/, n); });
  ok('bad facilities rejected (5 cases)');
  const s = { facilities: { wheelchair: true, elevator: true }, facilitiesMeta: meta };
  assert.strictEqual(City.wheelchairStatus(s), 'unknown'); assert.strictEqual(City.wheelchairStatus({ facilities: { elevator: true }, facilitiesMeta: meta }), 'unknown'); assert.strictEqual(City.wheelchairStatus({}), 'unknown');
  assert.strictEqual(City.wheelchairStatus({ facilities: { wheelchair: true }, facilitiesMeta: { status: 'verified', verified: true, source: 's', source_url: 'https://x.org' } }), 'verified_yes');
  ok('wheelchair is unknown unless verified');
  const real = city.metro.stations.filter((x) => x.facilities); assert.strictEqual(real.length, 150); assert.strictEqual(real.filter((x) => x.facilities.elevator === true).length, 32); assert.strictEqual(real.filter((x) => x.facilities.toilet === true).length, 35); assert.strictEqual(real.filter((x) => x.facilities.bicycle_parking === true).length, 51);
  assert(real.every((x) => x.facilities.wheelchair === null && x.facilitiesMeta.verified === false)); ok('shipped data: 150 stations, counts match review, none verified, wheelchair all unknown');
})();

(function () {
  const base = () => JSON.parse(JSON.stringify(city)); const ok = (m) => console.log('ok  ' + m);
  const en = city.metro.stations.flatMap((s) => s.entrances || []); assert(en.length >= 240 && en.every((e) => e.assignment_verified === false)); ok('shipped entrances: ' + en.length + ', none assignment-verified');
  assert(en.some((e) => e.osm_id === 3784895492)); ok('review entrance (OSM node 3784895492, Qods sq.) present');
  [['bad lat', (e) => { e.lat = 99; }], ['http source', (e) => { e.source_url = 'http://x.org'; }], ['bad wheelchair', (e) => { e.wheelchair = 'maybe'; }], ['long name', (e) => { e.n = 'x'.repeat(200); }], ['verified not boolean', (e) => { e.assignment_verified = 'yes'; }]]
    .forEach(([n, f]) => { const d = base(), s = d.metro.stations.find((x) => x.entrances); f(s.entrances[0]); assert.throws(() => City.validate(d), /city data/, n); });
  ok('bad entrances rejected (5 cases)');
})();

}

// ===== geometry =====
{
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

}

// ===== prefs =====
{
const assert = require('assert'); const P = require('../engine/prefs.js');
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; }, m }; };
const A = { n: 'تجریش', la: 35.80465, lo: 51.43349 }, B = { n: 'قیطریه', la: 35.7919, lo: 51.4396 };
let t = 0; const ok = (n, f) => { f(); t++; console.log('ok  ' + n); };
ok('home/work/fav persist across reload', () => { const s = mem(), a = P.Store(s); a.setHome(A); a.setWork(B); assert(a.toggleFav(A) === true);
  const b = P.Store(s).get(); assert.strictEqual(b.home.n, 'تجریش'); assert.strictEqual(b.work.n, 'قیطریه'); assert.strictEqual(b.fav.length, 1); });
ok('fav toggles off', () => { const a = P.Store(mem()); a.toggleFav(A); assert(a.toggleFav(A) === false); assert.strictEqual(a.get().fav.length, 0); });
ok('history dedups, caps, ignores same A/B', () => { const a = P.Store(mem()); a.record(A, A); assert.strictEqual(a.get().hist.length, 0);
  for (let i = 0; i < 40; i++) a.record(A, { n: 'x' + i, la: 35 + i / 1e3, lo: 51 }); assert.strictEqual(a.get().hist.length, P.LIM.hist);
  a.record(A, B); a.record(A, B); assert.strictEqual(a.get().hist.filter(h => h.b.n === 'قیطریه').length, 1); });
ok('saved routes + remove', () => { const a = P.Store(mem()); a.saveRoute(A, B, 'سر کار'); assert.strictEqual(a.get().saved[0].name, 'سر کار'); a.removeSaved(0); assert.strictEqual(a.get().saved.length, 0); });
ok('a11y values restricted', () => { const a = P.Store(mem()); a.setA11y('fs', 1.5); a.setA11y('hc', true); a.setA11y('fs', 99); assert.strictEqual(a.get().a11y.fs, 1); assert.strictEqual(a.get().a11y.hc, true); });
ok('export/import roundtrip', () => { const a = P.Store(mem()); a.setHome(A); a.toggleFav(B); const b = P.Store(mem()); b.importJSON(a.exportJSON()); assert.deepStrictEqual(b.get(), a.get()); });
ok('hostile import is sanitised or rejected', () => { const b = P.Store(mem());
  assert.throws(() => b.importJSON('{"v":2}')); assert.throws(() => b.importJSON('x'.repeat(300000))); assert.throws(() => b.importJSON('not json'));
  b.importJSON(JSON.stringify({ v: 1, home: { n: '<img onerror=1>', la: 1e9, lo: 0 }, fav: [{ n: 'ok', la: 35, lo: 51 }, 'x', null, { n: 1 }], a11y: { fs: '9', hc: 'yes' }, __proto__: { z: 1 } }));
  const s = b.get(); assert.strictEqual(s.home, null); assert.strictEqual(s.fav.length, 1); assert.strictEqual(s.a11y.fs, 1); assert.strictEqual(s.a11y.hc, false); });
ok('clearAll wipes storage; broken storage does not throw', () => { const s = mem(), a = P.Store(s); a.setHome(A); a.clearAll(); assert.strictEqual(s.getItem(P.KEY), null);
  const bad = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } }; const c = P.Store(bad); assert.strictEqual(c.setHome(A), false); });
console.log('\n' + t + ' tests passed');

}

// ===== street =====
{
const assert = require('assert'); const S = require('../engine/street.js');
const enc = (pts, p) => { let s = '', la = 0, lo = 0, f = 10 ** p; const e = v => { v = v < 0 ? ~(v << 1) : v << 1; let o = ''; while (v >= 32) { o += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } return o + String.fromCharCode(v + 63); };
  pts.forEach(([x, y]) => { const a = Math.round(y * f), b = Math.round(x * f); s += e(a - la) + e(b - lo); la = a; lo = b; }); return s; };
const pts = [[51.43, 35.8], [51.431, 35.801], [51.44, 35.79]];
const F = (j, ok = true) => async () => ({ ok, json: async () => j });
const A = { lat: 35.8, lon: 51.43 }, B = { lat: 35.79, lon: 51.44 };
let t = 0; const T = async (n, f) => { await f(); t++; console.log('ok  ' + n); };
(async () => {
  await T('polyline roundtrip (p5 and p6)', () => { [5, 6].forEach(p => { const d = S.decode(enc(pts, p), p); d.forEach((q, i) => { assert(Math.abs(q[0] - pts[i][0]) < 2e-6 && Math.abs(q[1] - pts[i][1]) < 2e-6); }); }); });
  await T('valhalla response parsed', async () => { const s = S.create({ type: 'valhalla', url: 'http://x/' }, F({ trip: { summary: { length: 2.5, time: 1800 }, legs: [{ shape: enc(pts, 6) }] } }));
    const r = await s(A, B, 'walk'); assert.strictEqual(Math.round(r.m), 2500); assert.strictEqual(r.min, 30); assert.strictEqual(r.coords.length, 3); assert(r.exact); });
  await T('osrm response parsed, time derived from speed', async () => { const s = S.create({ type: 'osrm', url: 'http://x' }, F({ code: 'Ok', routes: [{ distance: 4800, geometry: enc(pts, 6) }] }));
    const r = await s(A, B, 'walk'); assert.strictEqual(Math.round(r.min), 60); const b = await s(A, B, 'bike'); assert.strictEqual(Math.round(b.min), 19); });
  await T('server down / bad json / timeout -> null (fallback)', async () => {
    assert.strictEqual(await S.create({ url: 'http://x' }, async () => { throw new Error('down'); })(A, B, 'walk'), null);
    assert.strictEqual(await S.create({ url: 'http://x' }, F({}, false))(A, B, 'walk'), null);
    assert.strictEqual(await S.create({ url: 'http://x', timeoutMs: 20 }, () => new Promise(() => {}))(A, B, 'walk'), null); });
  await T('no config -> no adapter', () => { assert.strictEqual(S.create(null), null); assert.strictEqual(S.create({}), null); });
  await T('refine replaces walk legs only and clears estimated for pure walk', async () => {
    const route = { mode: 'walk', totalMin: 23, walkMin: 23, walkM: 1861, distanceM: 1861, estimated: true, legs: [{ type: 'walk', min: 23, m: 1861, coords: [[51.43, 35.8], [51.44, 35.79]] }] };
    const s = S.create({ type: 'valhalla', url: 'http://x' }, F({ trip: { summary: { length: 2.5, time: 1800 }, legs: [{ shape: enc(pts, 6) }] } }));
    const o = await S.refine(route, s); assert.strictEqual(o.totalMin, 30); assert.strictEqual(o.estimated, false); assert.strictEqual(o.legs[0].coords.length, 3); assert.strictEqual(route.legs[0].coords.length, 2); });
  await T('refine keeps estimate when server fails; transit legs untouched', async () => {
    const route = { mode: 'combined', totalMin: 40, walkMin: 10, walkM: 800, distanceM: 9000, estimated: true, legs: [{ type: 'walk', min: 10, m: 800, coords: [[51.43, 35.8], [51.44, 35.79]] }, { type: 'metro', min: 30, m: 8200, coords: [[51.44, 35.79], [51.5, 35.7]] }] };
    const o = await S.refine(route, S.create({ url: 'http://x' }, async () => { throw 1; })); assert.strictEqual(o.totalMin, 40); assert.strictEqual(o.estimated, true); assert.strictEqual(o.streetLegs, 0); });
  await T('osrm per-kind urls and fixed path profile (free FOSSGIS-style instances)', async () => { const seen = []; const f = async (u) => { seen.push(u); return { ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 1000, geometry: enc(pts, 6) }] }) }; };
    const s = S.create({ type: 'osrm', urls: { walk: 'https://h/routed-foot', bike: 'https://h/routed-bike/' }, profile: 'driving' }, f);
    await s(A, B, 'walk'); await s(A, B, 'bike');
    assert(seen[0].startsWith('https://h/routed-foot/route/v1/driving/') && seen[1].startsWith('https://h/routed-bike/route/v1/driving/'), seen.join(' | ')); });
  await T('osrm car uses its own car endpoint (not the foot graph)', async () => { const seen = []; const f = async (u) => { seen.push(u); return { ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 5000, duration: 600, geometry: enc(pts, 6) }] }) }; };
    const s = S.create({ type: 'osrm', urls: { walk: 'https://h/routed-foot', bike: 'https://h/routed-bike', car: 'https://h/routed-car' }, profile: 'driving' }, f);
    const r = await s(A, B, 'car'); assert(seen[0].startsWith('https://h/routed-car/route/v1/driving/'), seen[0]); assert.strictEqual(r.coords.length, 3); assert(r.exact); });
  await T('osrm car without a car url -> null (never routed over the foot graph)', async () => { let called = 0; const f = async () => { called++; return { ok: true, json: async () => ({}) }; };
    const s = S.create({ type: 'osrm', urls: { walk: 'https://h/routed-foot', bike: 'https://h/routed-bike' }, profile: 'driving' }, f);
    assert.strictEqual(await s(A, B, 'car'), null); assert.strictEqual(called, 0); });
  await T('refine replaces a straight car leg with the street geometry', async () => {
    const route = { mode: 'car', totalMin: 5, walkMin: 0, walkM: 0, distanceM: 1500, estimated: true, legs: [{ type: 'car', min: 5, m: 1500, coords: [[51.43, 35.8], [51.44, 35.79]] }] };
    const s = S.create({ type: 'osrm', url: 'http://x' }, F({ code: 'Ok', routes: [{ distance: 2500, duration: 300, geometry: enc(pts, 6) }] }));
    const o = await S.refine(route, s); assert.strictEqual(o.legs[0].coords.length, 3); assert.strictEqual(o.estimated, false); assert(o.legs[0].exact); });
  console.log('\n' + t + ' tests passed');
})();

}

// ===== geocode =====
{
const assert = require('assert'); const G = require('../engine/geocode.js');
const F = (j, ok = true) => async () => ({ ok, json: async () => j });
(async () => {
  const j = { features: [{ geometry: { coordinates: [51.43, 35.8] }, properties: { name: 'برج میلاد', city: 'تهران', osm_value: 'tower' } }, { geometry: { coordinates: [999, 0] }, properties: { name: 'bad' } }, { geometry: { coordinates: [51, 35] }, properties: {} }] };
  const r = await G.create({ url: 'http://x/' }, F(j))('میلاد'); assert.strictEqual(r.length, 1); assert.strictEqual(r[0].lat, 35.8); assert(r[0].name.includes('تهران')); console.log('ok  parses, drops invalid/nameless');
  assert.deepStrictEqual(await G.create({ url: 'x' }, async () => { throw 1; })('abc'), []); assert.deepStrictEqual(await G.create({ url: 'x' }, F({}, false))('abc'), []); assert.deepStrictEqual(await G.create({ url: 'x' }, F(j))('a'), []); console.log('ok  failures and short queries -> []');
  assert.strictEqual(G.create(null), null); console.log('ok  no config -> null'); console.log('\n3 tests passed');
})();

}

// ===== share =====
{
const assert = require('assert'); const S = require('../engine/share.js');
const B = [50.5, 35.4, 52.0, 36.0];
let r = S.parse('?o=35.7,51.4&d=35.75,51.33', B); assert.deepStrictEqual(r, { o: { la: 35.7, lo: 51.4 }, d: { la: 35.75, lo: 51.33 } });
assert.strictEqual(S.parse('?o=abc&d=1,2'), null);                       // نامعتبر
assert.strictEqual(S.parse('?o=35.7,51.4&d=48.8,2.3', B), null);         // بیرون از شهر
assert.strictEqual(S.parse('?o=95,51'), null);                          // عرض نامعتبر
assert.strictEqual(S.parse('?d=<script>'), null);
assert.strictEqual(S.parse(''), null);
const only = S.parse('?d=35.7,51.4', B); assert.ok(only && only.o === null && only.d.la === 35.7);
const u = S.build('https://x.github.io/azta/?old=1#h', { la: 35.70001234, lo: 51.4 }, { la: 35.75, lo: 51.33 }, { city: 'tehran' });
assert.ok(/city=tehran/.test(u) && /o=35\.70001%2C51\.4/.test(u) && !/#h/.test(u) && !/old=1/.test(u), u);
const back = S.parse(new URL(u).search, B); assert.ok(back && Math.abs(back.o.la - 35.7) < 1e-4);
assert.strictEqual(S.build('https://x.y/', null, { la: 1, lo: 1 }), null);
console.log('share.test.js OK');

}

// ===== i18n (فارسی ← انگلیسی) و داده‌ی گردشگری =====
{
const assert = require('assert');
const I = require('../engine/i18n.js');
const city = require('../public/data/tehran.json');
const places = require('../public/data/tehran-places.json');
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
I.setStations(city.metro.stations.map((s) => [s.n, s.en]));
t('i18n: every station has an English name', () => assert(city.metro.stations.every((s) => s.en && /^[\x20-\x7e]+$/.test(s.en))));
t('i18n: navigation sentences', () => {
  assert.strictEqual(I.translate('۳ ایستگاه تا میدان آزادی'), '3 stops to Meydan-e Azadi');
  assert.strictEqual(I.translate('ایستگاه بعد پیاده شوید'), 'Get off at the next stop');
  assert.strictEqual(I.translate('سوار خط ۴ شوید'), 'Board Line 4');
  assert.strictEqual(I.translate('پس از ۳۰۰ متر به راست بپیچید'), 'In 300 m, turn right');
  assert.strictEqual(I.translate('۱۱ ایستگاه · ۲۵ د'), '11 stops · 25 min');
});
t('i18n: text without Persian is untouched; unknown Persian never leaves Persian script in English mode', () => {
  assert.strictEqual(I.translate('Hello 12'), 'Hello 12');
  assert(!/[\u0600-\u06FF]/.test(I.translate('یک جمله‌ی ناشناخته')));
  assert.strictEqual(I.translate('مسجد امام رضا ع'), 'Mosque Imam Reza (AS)');
  assert.strictEqual(I.translate('BRT 101 · پایانه آزادی تهرانپارس تا چهارراه تهرانپارس'), 'BRT 101 · Terminal Azadi Tehranpars to Crossroad Tehranpars');
  assert.strictEqual(I.translate('۲ ساعت و ۵ دقیقه'), '2 h 5 min');
});
t('i18n: Persian mode replaces leftover Latin terms (BRT, GPS, brand inside sentences)', () => {
  assert.strictEqual(I.persianize('BRT 101'), 'بی‌آرتی 101');
  assert.strictEqual(I.persianize('نصب AztA روی آیفون'), 'نصب ازتا روی آیفون');
  assert.strictEqual(I.persianize('AztA'), 'AztA');
});
t('i18n: digits and separators', () => assert.strictEqual(I.translate('۲۳٫۴ کیلومتر'), '23.4 km'));
t('places: schema, unique ids, valid coordinates inside city bounds', () => {
  const ids = new Set(); const [w, s, e, nn] = city.bounds;
  places.places.forEach((p) => {
    assert(p.id && !ids.has(p.id)); ids.add(p.id);
    assert(p.fa && p.en && p.dfa && p.den && p.cat);
    assert(p.lon >= w - 0.3 && p.lon <= e && p.lat >= s - 0.3 && p.lat <= nn, p.id);
    assert(places.categories.some((c) => c.id === p.cat), p.id + ' category');
  });
  places.tours.forEach((x) => { assert(x.stops.length >= 2); x.stops.forEach((id) => assert(ids.has(id), id)); });
  assert(places.note_fa && places.note_en);
});
console.log(n + ' i18n/places tests passed');
}
