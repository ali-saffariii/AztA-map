#!/usr/bin/env python3
"""وارد کردن امکانات ایستگاه‌های مترو از بسته‌ی بررسی داده (metro-facilities.json) به public/data/tehran.json.
- اتصال فقط وقتی پذیرفته می‌شود که نام فارسی برابر و فاصله‌ی مختصات کمتر از ۵ متر باشد؛ بقیه فهرست می‌شوند، حذف نمی‌شوند.
- null = نامعلوم؛ false = ادعای تأییدنشده‌ی منبع. هیچ مقداری تأییدشده فرض نمی‌شود (facilitiesMeta.verified=false).
- بدون بازنویسی ورودی/عکس موجود. اجرا: python3 tools/import_facilities.py [data-src/metro-facilities.review-2026-12-03.json] [public/data/tehran.json]"""
import json, math, sys
src = sys.argv[1] if len(sys.argv) > 1 else 'data-src/metro-facilities.review-2026-12-03.json'
cp = sys.argv[2] if len(sys.argv) > 2 else 'public/data/tehran.json'
KEYS = ('elevator', 'escalator', 'wheelchair', 'toilet', 'parking', 'bicycle_parking')
def hav(a, b):
    R = 6371000.0; p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2-p1; dl = math.radians(b[1]-a[1])
    return 2*R*math.asin(math.sqrt(math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2))
f = json.load(open(src, encoding='utf8')); city = json.load(open(cp, encoding='utf8')); S = city['metro']['stations']
rep = {'source_records': len(f['stations']), 'matched': 0, 'unmatched': [], 'ambiguous': []}
used = set()
for r in f['stations']:
    cand = [i for i, s in enumerate(S) if s['n'] == r['name_fa'] and hav((s['lat'], s['lon']), (r['latitude'], r['longitude'])) < 5]
    if len(cand) != 1 or cand[0] in used:
        (rep['ambiguous'] if len(cand) > 1 else rep['unmatched']).append({'id': r['id'], 'name_fa': r['name_fa'], 'candidates': cand}); continue
    i = cand[0]; used.add(i); fa = r.get('facilities') or {}
    S[i]['facilities'] = {k: (fa[k] if isinstance(fa.get(k), bool) else None) for k in KEYS}
    S[i]['facilitiesMeta'] = {'status': 'reported_unverified', 'verified': False, 'source': r.get('attribution') or f['attribution'], 'source_url': r['source_url'], 'license': r['license'],
                              'retrieved_on': r['retrieved_on'], 'upstream_disabled': r.get('upstream_disabled') if isinstance(r.get('upstream_disabled'), bool) else None}
    rep['matched'] += 1
city.setdefault('provenance', {})['facilities'] = {'source': f['attribution'], 'source_url': f['source_url'], 'license': f['license'], 'retrieved_on': f['retrieved_on'], 'verified': False, 'caveats': f['caveats']}
json.dump(city, open(cp, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in rep.items()}, ensure_ascii=False))
for k in ('unmatched', 'ambiguous'):
    for x in rep[k]: print(' ', k, x)
