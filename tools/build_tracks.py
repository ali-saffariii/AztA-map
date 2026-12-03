#!/usr/bin/env python3
"""ساخت public/data/tehran-tracks.json: هندسه‌ی واقعی ریل برای هر یال مترو.
ورودی: data/tehran.json و geojson/metro_tracks.geojson از «بسته‌ی داده‌ی حمل‌ونقل تهران» (OSM، ODbL).
روش: گراف از قطعه‌های railway=subway؛ هر ایستگاه به نزدیک‌ترین رأس گراف؛ کوتاه‌ترین مسیر برای هر یال.
قطعه‌ای که برچسب «Line N» دارد فقط برای خط N استفاده می‌شود. یالی که مسیر معتبر نداشته باشد خط مستقیم می‌ماند
و در گزارش (stats.fallback) می‌آید. هیچ هندسه‌ای ساخته یا حدس زده نمی‌شود.
اجرا: python3 tools/build_tracks.py <پوشه‌ی tehran-transport-data> [public/data/tehran.json]
"""
import heapq, json, math, re, sys, os, datetime
pkg = sys.argv[1]; city_p = sys.argv[2] if len(sys.argv) > 2 else 'public/data/tehran.json'
MAX_SNAP = 300.0   # متر؛ فاصله‌ی مجاز ایستگاه تا ریل
MAX_RATIO = 1.6    # طول مسیر ریل نسبت به خط مستقیم
SLACK = 200.0      # متر

def hav(a, b):
    R = 6371000.0; p1, p2 = math.radians(a[1]), math.radians(b[1])
    dp = p2 - p1; dl = math.radians(b[0] - a[0])
    h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(h))

city = json.load(open(city_p, encoding='utf8'))
S = city['metro']['stations']; ED = city['metro']['edges']
feats = json.load(open(os.path.join(pkg, 'geojson/metro_tracks.geojson'), encoding='utf8'))['features']

def way_line(t):
    m = re.search(r'(?:Line|خط)\s*([0-9۰-۹]+)', (t.get('name:en') or '') + ' ' + (t.get('name') or ''))
    return int(m.group(1).translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹', '0123456789'))) if m else None

key = lambda p: (round(p[0], 6), round(p[1], 6))
adj = {}      # رأس -> [(رأس، متر، خط|None)]
for f in feats:
    t = f['properties']['tags']
    if t.get('railway') != 'subway' or t.get('service') in ('siding', 'crossover'): continue
    ln = way_line(t); c = f['geometry']['coordinates']
    for p, q in zip(c, c[1:]):
        a, b = key(p), key(q)
        if a == b: continue
        d = hav(a, b)
        adj.setdefault(a, []).append((b, d, ln)); adj.setdefault(b, []).append((a, d, ln))
verts = list(adj)

# شکاف‌های کوچک بین قطعه‌های OSM (سرِ آزاد دو مؤلفه‌ی جدا، نزدیک به هم) با یال مجازی وصل می‌شوند و در گزارش می‌آیند.
GAP_M = 150.0
def components():
    comp = {}; n = 0
    for v in verts:
        if v in comp: continue
        st = [v]; comp[v] = n
        while st:
            u = st.pop()
            for w, _, _ in adj[u]:
                if w not in comp: comp[w] = n; st.append(w)
        n += 1
    return comp
comp = components()
ends = [v for v in verts if len(adj[v]) == 1]
GAPS = set()
for i, u in enumerate(ends):
    for w in ends[i+1:]:
        if comp[u] != comp[w]:
            d = hav(u, w)
            if d <= GAP_M:
                adj[u].append((w, d, None)); adj[w].append((u, d, None)); GAPS.add((u, w)); GAPS.add((w, u))

def nearest(pt):
    """چند رأس نزدیک (هر دو مسیر رفت و برگشت در یک ایستگاه)، تا مسیر روی ریل درست و متصل انتخاب شود."""
    ds = sorted(((hav(v, pt), v) for v in verts if abs(v[0]-pt[0]) < .01 and abs(v[1]-pt[1]) < .01))
    if not ds: return []
    lim = max(60.0, ds[0][0] * 1.5)
    return [(v, d) for d, v in ds[:8] if d <= lim]

def dijkstra(src, dst, line):
    dist = {src: 0.0}; prev = {}; pq = [(0.0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == dst: break
        if d > dist.get(u, 1e18): continue
        for v, w, ln in adj[u]:
            if ln is not None and ln != line: continue
            nd = d + w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    if dst not in dist: return None, None
    path = [dst]
    while path[-1] != src: path.append(prev[path[-1]])
    return path[::-1], dist[dst]

out = {}; fb = []; ok = 0; gapped = 0
snap = {}
for i, s in enumerate(S): snap[i] = nearest((s['lon'], s['lat']))
for a, b in ED:
    sa, sb = S[a], S[b]
    common = [l for l in sa['lines'] if l in sb['lines']]
    straight = hav((sa['lon'], sa['lat']), (sb['lon'], sb['lat']))
    res = None
    for l in common:
        best = None
        for va, da in snap[a]:
            for vb, db in snap[b]:
                if da > MAX_SNAP or db > MAX_SNAP or va == vb: continue
                path, d = dijkstra(va, vb, l)
                if path and (best is None or d + da + db < best[0]): best = (d + da + db, d, path)
        if best and best[1] <= straight * MAX_RATIO + SLACK:
            res = best[2]; break
    if res is None:
        fb.append({'edge': [a, b], 'from': sa['n'], 'to': sb['n'], 'snap_m': [round(snap[a][0][1]) if snap[a] else None, round(snap[b][0][1]) if snap[b] else None]}); continue
    if any((x, y) in GAPS for x, y in zip(res, res[1:])): gapped += 1
    pts = [[sa['lon'], sa['lat']]] + [[round(x, 5), round(y, 5)] for x, y in res[1:-1]] + [[sb['lon'], sb['lat']]]
    out['%d-%d' % (a, b)] = pts; ok += 1

doc = {'schema': 1, 'city': city['id'], 'generated': datetime.date.today().isoformat(),
       'source': 'OpenStreetMap contributors (ODbL) — geojson/metro_tracks.geojson', 'verified': False,
       'note': 'هندسه‌ی OSM؛ مسیر رسمی مهندسی نیست. یال‌های بدون تطبیق در stats.fallback‌اند و خط مستقیم رسم می‌شوند.',
       'stats': {'edges': len(ED), 'matched': ok, 'gap_links': len(GAPS)//2, 'edges_using_gap': gapped, 'fallback': fb}, 'edges': out}
json.dump(doc, open(os.path.join(os.path.dirname(city_p), city['id'] + '-tracks.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('edges', len(ED), 'matched', ok, 'fallback', len(fb))
for f in fb[:20]: print(' straight:', f['from'], '->', f['to'], f['snap_m'])
