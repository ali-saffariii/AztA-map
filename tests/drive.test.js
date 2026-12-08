const assert = require('assert'); const D = require('../engine/drive.js');
let t = 0; const ok = (n, f) => { f(); t++; console.log('ok  ' + n); };
const o = [51.4, 35.7], dN = (m) => m / 110540, dE = (m) => m / (111320 * Math.cos(35.7 * Math.PI / 180));
/* ۱۰۰۰ متر شمال، سپس ۱۰۰۰ متر شرق (پیچ به راست) */
const route = [o, [o[0], o[1] + dN(500)], [o[0], o[1] + dN(1000)], [o[0] + dE(500), o[1] + dN(1000)], [o[0] + dE(1000), o[1] + dN(1000)]];
ok('total length', () => { const L = D.build(route); assert(Math.abs(L.total - 2000) < 25, L.total); });
ok('right turn found about 1000 m ahead from start', () => { const a = D.analyze(route, null, 10); assert(a.next && a.next.side === 'right', JSON.stringify(a.next)); assert(Math.abs(a.next.dist - 1000) < 40, a.next.dist); assert(['turn', 'sharp'].includes(a.next.kind)); });
ok('distance to turn shrinks as we advance', () => { const a = D.analyze(route, [o[0], o[1] + dN(700)], 10); assert(Math.abs(a.next.dist - 300) < 40, a.next.dist); assert(Math.abs(a.left - 1300) < 40); });
ok('left turn detected', () => { const r = [o, [o[0], o[1] + dN(800)], [o[0] - dE(800), o[1] + dN(800)]]; assert.strictEqual(D.analyze(r, null).next.side, 'left'); });
ok('straight road has no turn; remaining minutes scale', () => { const r = [o, [o[0], o[1] + dN(2000)]]; const a = D.analyze(r, [o[0], o[1] + dN(1000)], 20); assert.strictEqual(a.next, null); assert(Math.abs(a.minLeft - 10) <= 1, a.minLeft); });
ok('arrival and bad input', () => { assert(D.analyze(route, route[4], 10).arrived); assert.strictEqual(D.analyze([o], null), null); assert.strictEqual(D.analyze(null, null), null); });
ok('off-route distance reported', () => { const a = D.analyze(route, [o[0] + dE(60), o[1] + dN(300)], 10); assert(a.off > 45 && a.off < 75, a.off); });
console.log(t + ' tests passed');
