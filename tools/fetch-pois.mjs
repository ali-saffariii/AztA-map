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
/* کمی کمتر از مهلت ۱۵ دقیقه‌ای مرحله، تا آنچه گرفته‌ایم ذخیره شود */
const END = Date.now() + 12 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* سرور عمومی درخواست‌های پشت‌سرهم را محدود می‌کند (429/504)؛ پس هر بار بیشتر صبر می‌کنیم. */
async function get(name, tries) {
  const q = `[out:json][timeout:90][bbox:${bbox}];(${P.ALL[name].map((f) => `nwr${f};`).join('')});out center;`;
  for (let i = 0; i < tries && Date.now() < END; i++) {
    let why = '';
    try {
      const r = await fetch(HOSTS[i % HOSTS.length], { method: 'POST', headers: { 'User-Agent': 'AztA-map poi builder (https://github.com/ali-saffariii/AztA-map)' }, body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(100000) });
      if (r.ok) { const j = await r.json(); if (!j.remark) return j.elements; why = j.remark; } else why = 'HTTP ' + r.status;
    } catch (e) { why = e.message; }
    console.log('  تلاش دوباره برای', name, '-', why);
    if (i < tries - 1) await sleep(15000 * (i + 1));
  }
  return null;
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
  /* فایل قبلی پایه است: دسته‌های جامانده اول گرفته می‌شوند و هر اجرا بسته را کامل‌تر می‌کند */
  let old = null; try { old = JSON.parse(readFileSync(OUT, 'utf8')); } catch (e) { /* اولین بار */ }
  const cats = { ...(old ? old.cats : {}) };
  const first = ['پمپ بنزین', 'سرویس بهداشتی', 'پارکینگ', 'بیمارستان', 'بانک', 'خودپرداز'];
  const rank = (n) => (cats[n] ? 100 : first.includes(n) ? first.indexOf(n) : 50);
  let todo = Object.keys(P.ALL).sort((x, y) => rank(x) - rank(y));
  /* دور دوم فقط برای دسته‌هایی که در دور اول نیامدند */
  for (let round = 0; round < 2 && todo.length; round++) {
    const failed = [];
    for (const name of todo) {
      const found = Date.now() < END ? await get(name, 3) : null;
      if (found) { const list = tidy(found); if (list.length || !cats[name]) cats[name] = list; console.log(name, cats[name].length); } else failed.push(name);
      if (Date.now() < END) await sleep(5000);
    }
    todo = failed;
  }
  /* دسته‌ی جامانده در بسته نیست و اپ آن را آنلاین جست‌وجو می‌کند */
  if (todo.length) console.log('دریافت نشد (آنلاین می‌ماند):', todo.join('، '));
  const count = (c) => Object.values(c).reduce((s, l) => s + l.length, 0);
  console.log('دسته‌های موجود:', Object.keys(cats).length, 'از', Object.keys(P.ALL).length);
  if (!count(cats) || (old && !todo.length && count(cats) < count(old.cats) * 0.7)) throw new Error('داده مشکوک است (خیلی کمتر از قبل)؛ ذخیره نشد.');
  const tmp = new URL(OUT.href + '.tmp');
  writeFileSync(tmp, JSON.stringify({ schema: 1, generated: new Date().toISOString().slice(0, 10), license: 'ODbL 1.0, © OpenStreetMap contributors', bbox, cats }));
  renameSync(tmp, OUT);
  console.log('ذخیره شد:', count(cats), 'مکان');
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) await main();
