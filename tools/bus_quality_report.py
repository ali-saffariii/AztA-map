#!/usr/bin/env python3
"""گزارش کیفیت داده‌ی اتوبوس (بدون تغییر داده): یال‌های طولانی، ایستگاه‌های بدون مسیر، مسیرهای خیلی کوتاه، ایستگاه‌های خارج محدوده.
خروجی: docs/DATA-QUALITY.md   اجرا: python3 tools/bus_quality_report.py"""
import json, math, os, collections
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
b = json.load(open(os.path.join(root, 'public/data/tehran-bus.json'), encoding='utf-8'))
city = json.load(open(os.path.join(root, 'public/data/tehran.json'), encoding='utf-8'))
S = {s[0]: s for s in b['stops']}
def hav(a, c):
    p1, p2 = math.radians(a[2]), math.radians(c[2]); dl = math.radians(c[3] - a[3]); dp = p2 - p1
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))
used = set(); long_edges = []; short = []; modes = collections.Counter(r['mode'] for r in b['routes'])
for r in b['routes']:
    ids = [i for i in r['stops'] if i in S]; used.update(ids)
    if len(ids) < 3: short.append((r['id'], r['code'], len(ids)))
    for x, y in zip(ids, ids[1:]):
        d = hav(S[x], S[y])
        if d > 5000: long_edges.append((round(d), r['code'], r['mode'], S[x][1], S[y][1]))
bb = city.get('bounds') or [50.9, 35.4, 51.9, 36.0]
out = [s for s in b['stops'] if not (35.4 <= s[2] <= 36.0 and 50.9 <= s[3] <= 51.9)]
unused = [s for s in b['stops'] if s[0] not in used]
L = ['# کیفیت داده‌ی اتوبوس (خودکار، `tools/bus_quality_report.py`)', '', 'داده‌ی منبع دست‌نخورده است؛ این‌ها فقط موارد نیازمند بررسی با منبع‌اند.', '',
     f'- ایستگاه‌ها: {len(b["stops"])}، مسیرها: {len(b["routes"])} — حالت‌ها: ' + '، '.join(f'{k}={v}' for k, v in modes.most_common()),
     f'- ایستگاه بدون هیچ مسیر: {len(unused)}', f'- ایستگاه خارج از محدوده‌ی تهران بزرگ (۳۵٫۴–۳۶٫۰، ۵۰٫۹–۵۱٫۹): {len(out)}',
     f'- مسیر با کمتر از ۳ ایستگاه معتبر: {len(short)}', f'- یال بیش از ۵ کیلومتر: {len(long_edges)}', '', '## یال‌های بیش از ۵ کیلومتر', '', '| فاصله (م) | خط | حالت | از | تا |', '|---|---|---|---|---|']
for d, c, m, a, z in sorted(long_edges, reverse=True): L.append(f'| {d} | {c} | {m} | {a} | {z} |')
L += ['', '## ایستگاه‌های خارج محدوده', ''] + [f'- {s[1]} ({s[2]}, {s[3]})' for s in out]
L += ['', '## مسیرهای کوتاه', ''] + [f'- {i} (خط {c}): {n} ایستگاه' for i, c, n in short[:50]]
open(os.path.join(root, 'docs/DATA-QUALITY.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('unused', len(unused), 'out', len(out), 'short', len(short), 'long', len(long_edges))
