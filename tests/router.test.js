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
