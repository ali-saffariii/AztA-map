#!/usr/bin/env python3
"""(بعد از این، tools/build_tracks.py را اجرا کنید.) ساخت data/tehran.json (schema 2) و data/tehran-bus.json از «بسته‌ی داده‌ی حمل‌ونقل تهران».
اجرا:  python3 tools/build_city_data.py /path/to/tehran-transport-data
قواعد: هیچ داده‌ای ساخته یا حدس زده نمی‌شود؛ هر چه در منبع نیست null می‌ماند.
"""
import json, sys, os, re, datetime
SRC = sys.argv[1] if len(sys.argv) > 1 else 'tehran-transport-data'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
N = os.path.join(SRC, 'normalized')
load = lambda n: json.load(open(os.path.join(N, n), encoding='utf-8'))
r5 = lambda x: round(x, 5)

old = json.load(open(os.path.join(OUT, 'tehran.json'), encoding='utf-8'))
metro_old = old['metro']                       # edges و رنگ خطوط از نسخه‌ی قبلی حفظ می‌شود
metro = load('metro_stations.json')
assert len(metro) == len(metro_old['stations']), 'تعداد ایستگاه‌های مترو با لیست اتصال‌ها نمی‌خواند'
stations = []
for i, m in enumerate(metro):
    o = metro_old['stations'][i]
    assert o[0] == m['name_fa'], f'ترتیب ایستگاه {i} فرق دارد'
    stations.append({'n': m['name_fa'], 'en': m.get('name_en'), 'lat': r5(m['latitude']), 'lon': r5(m['longitude']),
                     'lines': m['lines']})

bus_stops = {s['id']: s for s in load('bus_stops.json')}
routes = load('bus_routes.json')
PAL = {101: '#E5484D', 102: '#FF8A3D', 103: '#B7D332', 104: '#27C4D8', 105: '#8E6CF0',
       106: '#E0569A', 107: '#2FA37A', 108: '#C9A227', 109: '#5B7CFA', 110: '#9A6B4F'}
def route_stops(r):
    out = []
    for s in sorted(r['stops'], key=lambda s: s['position']):
        b = bus_stops[s['stop_id']]
        out.append([b['name_fa'], r5(b['latitude']), r5(b['longitude']), b['id']])
    return out
by = {}
for r in routes:
    if r['mode_from_upstream_code_range'] == 'brt_day': by.setdefault(r['line_code'], []).append(r)
brt = []
for code in sorted(by):
    dirs = by[code]
    best = max(dirs, key=lambda r: (len(r['stops']), r['is_forward']))
    st = route_stops(best)
    brt.append({'id': f'B{code}', 'code': code, 'n': f"BRT {code} · {best['origin_name_fa'].strip()} تا {best['destination_name_fa'].strip()}",
                'c': PAL.get(code, '#888888'), 'mode': 'brt_day', 'dirs': len(dirs), 's': st})

center = old['center']
city = {
  'schema': 2, 'id': 'tehran', 'name': 'تهران', 'lang': 'fa', 'center': center, 'zoom': 11.3,
  'declination': 5.5, 'bounds': [51.05, 35.5, 51.75, 35.9],
  'offline': {'bbox': [51.05, 35.5, 51.75, 35.9], 'maxZoom': 14, 'label': 'نقشه تهران'},
  'files': {'bus': 'data/tehran-bus.json', 'tracks': 'data/tehran-tracks.json'},
  'metro': {'lines': metro_old['lines'], 'stations': stations, 'edges': metro_old['edges']},
  'brt': brt,
  'provenance': {
    'generated': datetime.date.today().isoformat(),
    'sources': ['mostafa-kheibary/tehran-metro-data', 'mosayeb-a/tehran-bus-data'],
    'note': 'زمان‌ها برآوردی‌اند؛ برنامه‌ی زمانی رسمی در منبع نبود. تأییدشده نیست (verified=false).'}}
json.dump(city, open(os.path.join(OUT, 'tehran.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# فایل اتوبوس (بارگذاری تنبل؛ هنوز به مسیریاب وصل نیست)
used = set()
for r in routes:
    for s in r['stops']: used.add(s['stop_id'])
bus = {'schema': 2, 'city': 'tehran',
       'stops': [[b['id'], b['name_fa'], r5(b['latitude']), r5(b['longitude'])] for b in bus_stops.values()],
       'routes': [{'id': r['id'], 'code': r['line_code'], 'fwd': r['is_forward'], 'mode': r['mode_from_upstream_code_range'],
                   'from': r['origin_name_fa'].strip(), 'to': r['destination_name_fa'].strip(),
                   'stops': [s['stop_id'] for s in sorted(r['stops'], key=lambda s: s['position'])]} for r in routes]}
json.dump(bus, open(os.path.join(OUT, 'tehran-bus.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('metro', len(stations), 'brt', len(brt), [(b['id'], len(b['s']), b['dirs']) for b in brt], 'bus stops', len(bus['stops']), 'routes', len(bus['routes']))
