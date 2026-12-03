#!/usr/bin/env python3
"""وارد کردن ورودی/خروجی‌های OSM (railway=subway_entrance) به ایستگاه‌ها. ODbL؛ «© OpenStreetMap contributors».
انتساب فقط پیشنهاد مبتنی بر نزدیکی است (assignment_verified=false). اگر دو ایستگاه در ۱۵۰ متر باشند و اختلاف فاصله‌شان کمتر از ۴۰ متر،
ورودی مبهم است و وارد نمی‌شود (در گزارش می‌آید). جهت ورود/خروج معلوم نیست مگر در OSM آمده باشد.
اجرا: python3 tools/import_entrances.py [data-src/subway_entrances_osm.2026-12-02.geojson] [public/data/tehran.json]"""
import json, math, sys
src = sys.argv[1] if len(sys.argv) > 1 else 'data-src/subway_entrances_osm.2026-12-02.geojson'; cp = sys.argv[2] if len(sys.argv) > 2 else 'public/data/tehran.json'
def hav(a, b):
    R = 6371000.0; p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2-p1; dl = math.radians(b[1]-a[1])
    return 2*R*math.asin(math.sqrt(math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2))
city = json.load(open(cp, encoding='utf8')); S = city['metro']['stations']
for s in S: s.pop('entrances', None)
feats = json.load(open(src, encoding='utf8'))['features']; rep = {'total': len(feats), 'attached': 0, 'too_far': [], 'ambiguous': [], 'bad_geometry': []}
for f in feats:
    t = (f['properties'].get('tags') or {}); c = f.get('geometry', {}).get('coordinates') or []
    if len(c) != 2 or not (-180 <= c[0] <= 180 and -90 <= c[1] <= 90): rep['bad_geometry'].append(f['properties'].get('osm_id')); continue
    la, lo = c[1], c[0]; ds = sorted((hav((la, lo), (s['lat'], s['lon'])), i) for i, s in enumerate(S)); (d1, i1), (d2, i2) = ds[0], ds[1]
    oid = f['properties'].get('osm_id')
    if d1 > 150: rep['too_far'].append({'osm_id': oid, 'nearest': S[i1]['n'], 'distance_m': round(d1)}); continue
    if d2 <= 150 and d2 - d1 < 40: rep['ambiguous'].append({'osm_id': oid, 'a': S[i1]['n'], 'b': S[i2]['n'], 'distances_m': [round(d1), round(d2)]}); continue
    wc = t.get('wheelchair')
    S[i1].setdefault('entrances', []).append({'n': (t.get('name') or t.get('name:fa') or 'ورودی')[:80], 'lat': round(la, 7), 'lon': round(lo, 7), 'osm_id': oid, 'source_url': f['properties'].get('source_url'),
        'wheelchair': wc if wc in ('yes', 'no', 'limited') else None, 'assignment_verified': False, 'distance_m': round(d1, 1)}); rep['attached'] += 1
for s in S:
    if 'entrances' in s: s['entrances'].sort(key=lambda e: e['distance_m'])
city.setdefault('provenance', {})['entrances'] = {'source': '© OpenStreetMap contributors', 'license': 'ODbL-1.0', 'file': src.split('/')[-1], 'verified': False, 'caveat': 'نزدیک‌ترین ایستگاه صرفاً پیشنهاد است؛ پوشش کامل شبکه تأیید نشده.'}
json.dump(city, open(cp, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in rep.items()}, ensure_ascii=False)); json.dump(rep, open('data-src/entrances-import-report.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('stations with entrances:', sum(1 for s in S if s.get('entrances')))
