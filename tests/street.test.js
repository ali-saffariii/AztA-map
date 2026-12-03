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
  console.log('\n' + t + ' tests passed');
})();
