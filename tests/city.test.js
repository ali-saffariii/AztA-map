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
