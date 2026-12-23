/* ساخت بسته‌ی مکان‌های شهر از OpenStreetMap (ODbL):  node tools/fetch-pois.mjs
   خروجی: public/data/tehran-pois.json . اگر حتی یک دسته دریافت نشود، فایل قبلی دست نمی‌خورد. */
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, renameSync } from 'node:fs';
const require = createRequire(import.meta.url);
const P = require('../engine/poi.js');
const OUT = new URL('../public/data/tehran-pois.json', import.meta.url);
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const b = require('../public/data/tehran.json').offline.bbox; /* [غرب، جنوب، شرق، شمال] */
const bbox = [b[1], b[0], b[3], b[2]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(name) {
  const q = `[out:json][timeout:90][bbox:${bbox}];(${P.ALL[name].map((f) => `nwr${f};`).join('')});out center;`;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(HOSTS[i % 2], { method: 'POST', headers: { 'User-Agent': 'AztA-map poi builder' }, body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(100000) });
      if (r.ok) { const j = await r.json(); if (!j.remark) return j.elements; }
    } catch (e) { /* دوباره */ }
    await sleep(5000 * (i + 1));
  }
  throw new Error('دریافت نشد: ' + name);
}

/* هم‌نام‌های نزدیک‌تر از ۳۰ متر یک مکان‌اند (نقطه و ساختمان جداگانه ثبت شده) */
export function tidy(elements) {
  const out = [];
  for (const e of elements) {
    const t = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    if (la == null || t.access === 'private') continue;
    const n = (t['name:fa'] || t.name || '').trim();
    if (out.some((x) => x[2] === n && P.meters({ lat: la, lon: lo }, { lat: x[0], lon: x[1] }) < (n ? 30 : 10))) continue;
    out.push([+la.toFixed(5), +lo.toFixed(5), n]);
  }
  return out;
}

async function main() {
  const cats = {};
  for (const name of Object.keys(P.ALL)) { cats[name] = tidy(await get(name)); console.log(name, cats[name].length); await sleep(2000); }
  const count = (c) => Object.values(c).reduce((s, l) => s + l.length, 0);
  let old = null; try { old = JSON.parse(readFileSync(OUT, 'utf8')); } catch (e) { /* اولین بار */ }
  if (!count(cats) || (old && count(cats) < count(old.cats) * 0.7)) throw new Error('داده مشکوک است (خیلی کمتر از قبل)؛ ذخیره نشد.');
  const tmp = new URL(OUT.href + '.tmp');
  writeFileSync(tmp, JSON.stringify({ schema: 1, generated: new Date().toISOString().slice(0, 10), license: 'ODbL 1.0, © OpenStreetMap contributors', bbox, cats }));
  renameSync(tmp, OUT);
  console.log('ذخیره شد:', count(cats), 'مکان');
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) await main();
