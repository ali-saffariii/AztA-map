#!/usr/bin/env python3
"""مبدل GTFS <-> data/<شهر>.json (schema 2) با گزارش خطای داده. فقط کتابخانه‌ی استاندارد.
  export:  python3 tools/gtfs.py export public/data/tehran.json out.zip
  import:  python3 tools/gtfs.py import feed.zip public/data/newcity.json --id newcity --name "شهر" [--bbox w s e n]
زمان‌های خروجی «برآوردی» است (سرعت ثابت، فاصله‌ی هوایی)؛ feed_version آن را مشخص می‌کند.
گزارش: <خروجی>.report.json — ایستگاه تکراری، مختصات خارج محدوده، ایستگاه بدون سفر، خط بدون ایستگاه، یال بدون خط.
"""
import argparse, csv, io, json, math, sys, zipfile, re, datetime
from collections import defaultdict

SPEED = {'metro': 33.0, 'brt': 22.0}  # km/h برآورد
def hav(a, b):
    R = 6371000.0; p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2-p1; dl = math.radians(b[1]-a[1])
    h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2; return 2*R*math.asin(math.sqrt(h))
def hhmmss(sec): sec = int(round(sec)); return '%02d:%02d:%02d' % (sec//3600, sec % 3600//60, sec % 60)
def parse_t(t):
    h, m, s = (int(x) for x in t.strip().split(':')); return h*3600+m*60+s
def csvtxt(rows, cols):
    o = io.StringIO(); w = csv.DictWriter(o, cols, lineterminator='\n'); w.writeheader()
    for r in rows: w.writerow(r)
    return o.getvalue()

def line_order(stations, edges, line):
    """ایستگاه‌های یک خط به‌ترتیب. اگر خط شاخه دارد، طولانی‌ترین مسیر؛ شاخه‌ها در گزارش می‌آیند."""
    ids = [i for i, s in enumerate(stations) if line in s['lines']]; S = set(ids); adj = defaultdict(list)
    for a, b in edges:
        if a in S and b in S: adj[a].append(b); adj[b].append(a)
    def far(src):
        d = {src: 0}; q = [src]; prev = {}
        for u in q:
            for v in adj[u]:
                if v not in d: d[v] = d[u]+1; prev[v] = u; q.append(v)
        t = max(d, key=lambda k: d[k]); return t, prev
    if not ids: return [], []
    a, _ = far(ids[0]); b, prev = far(a); path = [b]
    while path[-1] != a: path.append(prev[path[-1]])
    return path, [i for i in ids if i not in path]

def export(city, out):
    st = city['metro']['stations']; ed = city['metro']['edges']; rep = {'warnings': []}
    stops, routes, trips, times, freqs, shapes = [], [], [], [], [], []
    for i, s in enumerate(st):
        stops.append({'stop_id': 'M%d' % i, 'stop_name': s['n'], 'stop_lat': s['lat'], 'stop_lon': s['lon']})
    lines = [(l['id'], l['color'], 'metro') for l in city['metro']['lines']]
    for lid, color, kind in lines:
        n = int(lid[1:]); path, off = line_order(st, ed, n)
        if not path: rep['warnings'].append({'kind': 'line_without_stations', 'line': lid}); continue
        if off: rep['warnings'].append({'kind': 'branch_not_exported', 'line': lid, 'stations': [st[i]['n'] for i in off]})
        routes.append({'route_id': lid, 'route_short_name': str(n), 'route_long_name': 'خط %d' % n, 'route_type': 1, 'route_color': color[1:]})
        for d, seq in (('0', path), ('1', path[::-1])):
            tid = '%s_%s' % (lid, d); trips.append({'route_id': lid, 'service_id': 'ALL', 'trip_id': tid, 'direction_id': d}); t = 6*3600
            for k, i in enumerate(seq):
                if k: t += hav((st[seq[k-1]]['lat'], st[seq[k-1]]['lon']), (st[i]['lat'], st[i]['lon'])) / (SPEED[kind]/3.6) + 25
                times.append({'trip_id': tid, 'arrival_time': hhmmss(t), 'departure_time': hhmmss(t+25), 'stop_id': 'M%d' % i, 'stop_sequence': k}); t += 0
            freqs.append({'trip_id': tid, 'start_time': '06:00:00', 'end_time': '23:00:00', 'headway_secs': 600, 'exact_times': 0})
    for r in city.get('brt', []):
        rid = 'B' + r['id']; routes.append({'route_id': rid, 'route_short_name': r['id'], 'route_long_name': r['n'], 'route_type': 3, 'route_color': r['c'][1:]})
        tid = rid + '_0'; trips.append({'route_id': rid, 'service_id': 'ALL', 'trip_id': tid, 'direction_id': '0'}); t = 6*3600
        for k, s in enumerate(r['s']):
            sid = 'B%s_%d' % (r['id'], k); stops.append({'stop_id': sid, 'stop_name': s[0], 'stop_lat': s[1], 'stop_lon': s[2]})
            if k: p = r['s'][k-1]; t += hav((p[1], p[2]), (s[1], s[2])) / (SPEED['brt']/3.6) + 20
            times.append({'trip_id': tid, 'arrival_time': hhmmss(t), 'departure_time': hhmmss(t+20), 'stop_id': sid, 'stop_sequence': k})
        freqs.append({'trip_id': tid, 'start_time': '06:00:00', 'end_time': '22:00:00', 'headway_secs': 480, 'exact_times': 0})
    files = {
      'agency.txt': csvtxt([{'agency_id': city['id'], 'agency_name': city['name'], 'agency_url': 'https://example.invalid', 'agency_timezone': 'Asia/Tehran' if city['id'] == 'tehran' else 'UTC', 'agency_lang': city.get('lang', 'fa')}], ['agency_id', 'agency_name', 'agency_url', 'agency_timezone', 'agency_lang']),
      'stops.txt': csvtxt(stops, ['stop_id', 'stop_name', 'stop_lat', 'stop_lon']), 'routes.txt': csvtxt(routes, ['route_id', 'route_short_name', 'route_long_name', 'route_type', 'route_color']),
      'trips.txt': csvtxt(trips, ['route_id', 'service_id', 'trip_id', 'direction_id']), 'stop_times.txt': csvtxt(times, ['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence']),
      'frequencies.txt': csvtxt(freqs, ['trip_id', 'start_time', 'end_time', 'headway_secs', 'exact_times']),
      'calendar.txt': csvtxt([{'service_id': 'ALL', **{d: 1 for d in 'monday tuesday wednesday thursday friday saturday sunday'.split()}, 'start_date': '20260101', 'end_date': '20261231'}], ['service_id', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'start_date', 'end_date']),
      'feed_info.txt': csvtxt([{'feed_publisher_name': 'AztA export', 'feed_publisher_url': 'https://example.invalid', 'feed_lang': city.get('lang', 'fa'), 'feed_version': 'ESTIMATED-TIMES ' + datetime.date.today().isoformat()}], ['feed_publisher_name', 'feed_publisher_url', 'feed_lang', 'feed_version'])}
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for n, c in files.items(): z.writestr(n, c)
    rep.update({'stops': len(stops), 'routes': len(routes), 'trips': len(trips), 'note': 'زمان‌ها و فاصله‌ی حرکت برآوردی‌اند، نه جدول رسمی.'})
    json.dump(rep, open(out + '.report.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); return rep

def rd(z, name):
    try: return list(csv.DictReader(io.TextIOWrapper(z.open(name), encoding='utf-8-sig')))
    except KeyError: return None

def import_gtfs(src, cid, name, bbox=None):
    z = zipfile.ZipFile(src); rep = {'errors': [], 'warnings': []}
    need = ['stops.txt', 'routes.txt', 'trips.txt', 'stop_times.txt']; T = {n: rd(z, n) for n in need}
    for n in need:
        if T[n] is None: rep['errors'].append({'kind': 'missing_file', 'file': n})
    if rep['errors']: return None, rep
    stops = {}; 
    for r in T['stops.txt']:
        try: la, lo = float(r['stop_lat']), float(r['stop_lon'])
        except (ValueError, KeyError): rep['errors'].append({'kind': 'bad_coordinates', 'stop_id': r.get('stop_id')}); continue
        if not (-90 <= la <= 90 and -180 <= lo <= 180) or (bbox and not (bbox[0] <= lo <= bbox[2] and bbox[1] <= la <= bbox[3])):
            rep['errors'].append({'kind': 'coordinates_out_of_area', 'stop_id': r['stop_id'], 'lat': la, 'lon': lo}); continue
        stops[r['stop_id']] = {'n': r.get('stop_name') or r['stop_id'], 'lat': la, 'lon': lo}
    trips = {r['trip_id']: r for r in T['trips.txt']}; seqs = defaultdict(list)
    for r in T['stop_times.txt']:
        if r['trip_id'] in trips: seqs[r['trip_id']].append((int(r['stop_sequence']), r['stop_id']))
    byroute = defaultdict(list)
    for tid, s in seqs.items(): byroute[trips[tid]['route_id']].append([x[1] for x in sorted(s)])
    used = set(); metro_lines = []; stations = []; edges = []; brt = []; sidx = {}
    def station(sid, line):
        if sid not in sidx: sidx[sid] = len(stations); stations.append(dict(stops[sid], en=None, lines=[]))
        if line not in stations[sidx[sid]]['lines']: stations[sidx[sid]]['lines'].append(line)
        return sidx[sid]
    palette = ['#EF4B5B', '#3D8BFD', '#F5A524', '#34C38F', '#A06CF0', '#22B8CF', '#E5484D', '#8E99B8']
    for r in T['routes.txt']:
        rid = r['route_id']; col = '#' + (r.get('route_color') or '').strip('#') if re.fullmatch(r'#?[0-9A-Fa-f]{6}', r.get('route_color') or '') else palette[len(metro_lines)+len(brt) % 8]
        seq = max(byroute.get(rid, [[]]), key=len); seq = [s for s in seq if s in stops]
        if len(seq) < 2: rep['warnings'].append({'kind': 'route_without_usable_stops', 'route_id': rid}); continue
        used.update(seq)
        if r['route_type'] == '3':
            brt.append({'id': re.sub(r'\W', '', r.get('route_short_name') or rid) or rid, 'n': r.get('route_long_name') or r.get('route_short_name') or rid, 'c': col, 's': [[stops[s]['n'], stops[s]['lat'], stops[s]['lon']] for s in seq]})
        else:
            ln = len(metro_lines) + 1; metro_lines.append({'id': 'M%d' % ln, 'color': col}); ids = [station(s, ln) for s in seq]
            edges += [[a, b] for a, b in zip(ids, ids[1:]) if a != b]
    for sid in stops:
        if sid not in used: rep['warnings'].append({'kind': 'stop_without_trips', 'stop_id': sid, 'name': stops[sid]['n']})
    pts = sorted(stops.items(), key=lambda kv: kv[1]['lat'])
    for i, (a, A) in enumerate(pts):
        for b, B in pts[i+1:i+8]:
            if A['n'] == B['n'] and hav((A['lat'], A['lon']), (B['lat'], B['lon'])) < 30: rep['warnings'].append({'kind': 'duplicate_stop', 'a': a, 'b': b, 'name': A['n']})
    lat = [s['lat'] for s in stops.values()]; lon = [s['lon'] for s in stops.values()]
    city = {'schema': 2, 'id': cid, 'name': name, 'lang': 'fa', 'center': [sum(lon)/len(lon), sum(lat)/len(lat)], 'zoom': 11, 'declination': 0, 'bounds': [min(lon), min(lat), max(lon), max(lat)], 'files': {},
            'metro': {'lines': metro_lines, 'stations': stations, 'edges': edges}, 'brt': brt, 'provenance': {'source': 'GTFS import', 'verified': False}}
    for l in metro_lines:
        if not any(l['id'] == 'M%d' % k for s in stations for k in s['lines']): rep['warnings'].append({'kind': 'line_without_stations', 'line': l['id']})
    for a, b in edges:
        if not set(stations[a]['lines']) & set(stations[b]['lines']): rep['errors'].append({'kind': 'edge_without_common_line', 'edge': [a, b]})
    rep['counts'] = {'stations': len(stations), 'metro_lines': len(metro_lines), 'brt_routes': len(brt), 'edges': len(edges)}
    return city, rep

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
    e = sp.add_parser('export'); e.add_argument('city'); e.add_argument('out')
    i = sp.add_parser('import'); i.add_argument('zip'); i.add_argument('out'); i.add_argument('--id', required=True); i.add_argument('--name', required=True); i.add_argument('--bbox', nargs=4, type=float)
    a = ap.parse_args()
    if a.cmd == 'export': r = export(json.load(open(a.city, encoding='utf8')), a.out); print(json.dumps(r, ensure_ascii=False)[:400])
    else:
        c, r = import_gtfs(a.zip, a.id, a.name, a.bbox); json.dump(r, open(a.out + '.report.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        if c: json.dump(c, open(a.out, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        print(json.dumps(r.get('counts') or r, ensure_ascii=False)); print('errors', len(r['errors']), 'warnings', len(r['warnings']))
