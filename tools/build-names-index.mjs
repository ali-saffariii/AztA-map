// همه‌ی نام‌های نقشه‌ی تهران (خیابان، کوچه، میدان، مکان‌ها + old_name) از OSM → public/data/tehran-names.json
import fs from 'node:fs';
const b = '35.5,51.05,35.9,51.75';
const q = `[out:json][timeout:600][maxsize:1073741824][bbox:${b}];(way[highway][name];nwr[amenity][name];nwr[shop][name];nwr[leisure][name];nwr[tourism][name];nwr[place][name];nwr[historic][name];nwr[office][name];nwr[building][name];node[highway][name];);out tags center;`;
const res = await fetch(process.env.OVERPASS || 'https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'AztA-build' }, body: new URLSearchParams({ data: q }) });
if (!res.ok) throw new Error('Overpass ' + res.status);
const by = new Map();
for (const e of (await res.json()).elements) {
  const t = e.tags || {}, c = e.center || e, name = t['name:fa'] || t.name; if (!name || c.lat == null) continue;
  const alt = [t.name, t.old_name, t['old_name:fa'], t.alt_name, t['alt_name:fa'], t.loc_name, t['name:en']].flatMap((x) => (x ? x.split(';') : [])).filter((x) => x && x !== name);
  const list = by.get(name) || []; by.set(name, list);
  if (list.length < 6 && !list.some((r) => Math.hypot(r[1] - c.lat, r[2] - c.lon) < 0.015)) list.push([name, +c.lat.toFixed(5), +c.lon.toFixed(5), [...new Set(alt)]]);
}
const rows = [...by.values()].flat();
fs.writeFileSync(new URL('../public/data/tehran-names.json', import.meta.url), JSON.stringify(rows));
console.log(rows.length, 'names');
