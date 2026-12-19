#!/usr/bin/env python3
"""دریافت داده‌ی خام OSM از Overpass روی سیستم خودتان (این محیط اینترنت ندارد). هیچ چیز حدس زده نمی‌شود؛ خروجی خام در data-src/ می‌ماند و بعد با ابزارهای واردسازی بررسی می‌شود.
اجرا:
  python3 tools/fetch_osm.py transit  --city Isfahan           # ایستگاه‌ها و خط‌های مترو/اتوبوس
  python3 tools/fetch_osm.py toilets  --city Tehran            # سرویس بهداشتی عمومی
  python3 tools/fetch_osm.py poi      --city Tehran            # tourism=attraction|museum با wikidata
گزینه‌ها: --admin-level N (اگر نام شهر با استان یکی است، مثل Tehran) یا --bbox S,W,N,E به‌جای نام.
مجوز داده ODbL است؛ انتساب «© OpenStreetMap contributors» را در THIRD_PARTY_NOTICES.md نگه دارید. """
import argparse, json, os, sys, urllib.parse, urllib.request
URL = 'https://overpass-api.de/api/interpreter'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data-src')

def scope(a):
    if a.bbox:
        return '', '(%s)' % a.bbox
    lvl = '["admin_level"="%s"]' % a.admin_level if a.admin_level else ''
    return 'area["name:en"="%s"]["boundary"="administrative"]%s->.a;\n' % (a.city, lvl), '(area.a)'

def query(kind, a):
    pre, flt = scope(a)
    body = {
        'transit': 'node["railway"="station"]["station"="subway"]%s;\nrelation["route"="subway"]%s;\nnode["highway"="bus_stop"]%s;\nrelation["route"="bus"]%s;' % ((flt,) * 4),
        'toilets': 'node["amenity"="toilets"]%s;\nway["amenity"="toilets"]%s;' % ((flt,) * 2),
        'poi': 'node["tourism"~"^(attraction|museum)$"]%s;\nway["tourism"~"^(attraction|museum)$"]%s;' % ((flt,) * 2),
    }[kind]
    tail = 'out body;\n>;\nout skel qt;' if kind == 'transit' else 'out center tags;'
    return '[out:json][timeout:90];\n%s(\n%s\n);\n%s' % (pre, body, tail)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('kind', choices=['transit', 'toilets', 'poi'])
    p.add_argument('--city', default='Tehran'); p.add_argument('--admin-level'); p.add_argument('--bbox')
    a = p.parse_args()
    q = query(a.kind, a)
    req = urllib.request.Request(URL, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'AztA-data-tool/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.load(r)
    os.makedirs(OUT, exist_ok=True)
    name = 'osm_%s_%s.json' % (a.city.lower() if not a.bbox else 'bbox', a.kind)
    path = os.path.join(OUT, name)
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
    n = len(data.get('elements', []))
    print('%s: %d عنصر' % (path, n))
    if a.kind == 'toilets':   # فقط عمومی: access=private و customers حذف می‌شود
        pub = [e for e in data['elements'] if (e.get('tags') or {}).get('access') not in ('private', 'customers')]
        print('عمومی (بدون private/customers): %d' % len(pub))
    if n == 0:
        print('خروجی خالی است: نام شهر/سطح اداری را بررسی کنید یا --bbox بدهید.', file=sys.stderr)

if __name__ == '__main__':
    main()
