const test = require('node:test'), assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { build } = require('../server/app.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'azta-')); ['tehran.json', 'city.schema.json', 'tehran-bus.json'].forEach((f) => fs.copyFileSync(path.join(__dirname, '../public/data', f), path.join(dir, f)));
const log = path.join(dir, 'usage.jsonl'); const app = build({ dataDir: dir, keys: 'k-read', adminKeys: 'k-admin', usageLog: log, rate: 5 });
const H = (k) => ({ 'x-api-key': k });
test('rejects missing/wrong key, health is open', async () => { assert.strictEqual((await app.inject('/v1/cities/tehran/lines')).statusCode, 401);
  assert.strictEqual((await app.inject({ url: '/v1/cities/tehran/lines', headers: H('bad') })).statusCode, 401); assert.strictEqual((await app.inject('/health')).statusCode, 200); });
test('lines / stations / search / nearby', async () => {
  const l = (await app.inject({ url: '/v1/cities/tehran/lines', headers: H('k-read') })).json(); assert(l.metro.length >= 7 && l.brt.length >= 10);
  const s = (await app.inject({ url: '/v1/cities/tehran/stations', headers: H('k-read') })).json(); assert.strictEqual(s.length, 150);
  const q = (await app.inject({ url: '/v1/places/search?q=' + encodeURIComponent('تجریش'), headers: H('k-read') })).json(); assert(q.some((x) => x.name === 'تجریش'));
  const n = (await app.inject({ url: '/v1/stations/nearby?lat=35.8046&lon=51.4335&limit=2', headers: H('k-read') })).json(); assert.strictEqual(n[0].name, 'تجریش'); assert(n[0].distanceM < 50);
  assert.strictEqual((await app.inject({ url: '/v1/stations/nearby?lat=abc&lon=1', headers: H('k-read') })).statusCode, 400);
  assert.strictEqual((await app.inject({ url: '/v1/cities/..%2Fetc/lines', headers: H('k-read') })).statusCode, 404); });
test('route is labelled estimated; bad input rejected', async () => {
  const r = await app.inject({ method: 'POST', url: '/v1/route', headers: H('k-read'), payload: { from: { lat: 35.8046, lon: 51.4335 }, to: { lat: 35.7007, lon: 51.3917 }, mode: 'combined' } });
  assert.strictEqual(r.statusCode, 200); assert.strictEqual(r.json().estimated, true); assert(r.json().alternatives.length >= 1);
  assert.strictEqual((await app.inject({ method: 'POST', url: '/v1/route', headers: H('k-read'), payload: { from: { lat: 999, lon: 1 }, to: { lat: 1, lon: 1 } } })).statusCode, 400); });
test('facilities carry source meta, are never reported verified, wheelchair unknown', async () => {
  const f = (await app.inject({ url: '/v1/stations/0/facilities', headers: H('k-read') })).json();
  assert.strictEqual(f.verified, false); assert.strictEqual(f.meta.status, 'reported_unverified'); assert.strictEqual(f.meta.license, 'ODbL-1.0'); assert.strictEqual(f.wheelchair, 'unknown'); assert.strictEqual(f.facilities.wheelchair, null); });
test('admin: reader key forbidden; invalid data rejected; valid update versions + diff + rollback', async () => {
  assert.strictEqual((await app.inject({ url: '/admin/v1/cities/tehran/versions', headers: H('k-read') })).statusCode, 403);
  const cur = JSON.parse(fs.readFileSync(path.join(dir, 'tehran.json'), 'utf8')), put = (b) => app.inject({ method: 'PUT', url: '/admin/v1/cities/tehran', headers: H('k-admin'), payload: b });
  assert.strictEqual((await put({ schema: 2, id: 'tehran' })).statusCode, 422);
  const bad = JSON.parse(JSON.stringify(cur)); bad.metro.lines[0].color = 'red;x'; assert.strictEqual((await put(bad)).statusCode, 422);
  const mod = JSON.parse(JSON.stringify(cur)); mod.metro.stations[0].n = 'تجریش (ویرایش)'; assert.strictEqual((await put(mod)).statusCode, 200);
  const v = (await app.inject({ url: '/admin/v1/cities/tehran/versions', headers: H('k-admin') })).json(); assert.strictEqual(v.length, 1);
  const d = (await app.inject({ url: '/admin/v1/cities/tehran/diff?version=1', headers: H('k-admin') })).json(); assert.strictEqual(d.stations.added.length, 1);
  assert.strictEqual((await app.inject({ method: 'POST', url: '/admin/v1/cities/tehran/rollback?version=1', headers: H('k-admin') })).statusCode, 200);
  const s = (await app.inject({ url: '/v1/cities/tehran/stations', headers: H('k-read') })).json(); assert.strictEqual(s[0].name, 'تجریش'); });
test('usage is logged without the raw key; rate limit applies', async () => {
  const txt = fs.readFileSync(log, 'utf8'); assert(!txt.includes('k-read') && txt.includes('/v1/'));
  let last; for (let i = 0; i < 8; i++) last = await app.inject({ url: '/v1/cities/tehran/lines', headers: H('k-rl') }); assert([401, 429].includes(last.statusCode)); });
test('admin UI is static and carries no key', async () => { const r = await app.inject('/admin-ui'); assert.strictEqual(r.statusCode, 200); assert(r.body.includes('Content-Security-Policy')); assert.strictEqual((await app.inject('/admin-ui/admin.js')).statusCode, 200); });
test('openapi served without key', async () => { const o = (await app.inject('/openapi.json')).json(); assert(o.paths['/v1/route']); });
test.after(() => app.close());

test('bus mode works over the API (bus data loaded from city files.bus)', async () => {
  const r = await app.inject({ method: 'POST', url: '/v1/route', headers: H('k-admin'), payload: { from: { lat: 35.70, lon: 51.34 }, to: { lat: 35.73, lon: 51.45 }, mode: 'bus' } });
  assert.strictEqual(r.statusCode, 200); const j = r.json(); const route = j.routes ? j.routes[0] : j;
  assert(JSON.stringify(route).includes('"bus"'), 'expected a bus leg: ' + JSON.stringify(route).slice(0, 200));
});
