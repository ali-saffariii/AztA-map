import json, os, sys, tempfile, zipfile, io
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools')); import gtfs
root = os.path.join(os.path.dirname(__file__), '..'); city = json.load(open(os.path.join(root, 'public/data/tehran.json'), encoding='utf8'))
d = tempfile.mkdtemp(); z = os.path.join(d, 'f.zip'); rep = gtfs.export(city, z)
ok = lambda n: print('ok  ' + n)
assert rep['routes'] >= 15 and rep['trips'] >= 20; ok('export builds routes/trips')
c, r2 = gtfs.import_gtfs(z, 'rt', 'RT'); assert c and len(c['metro']['lines']) == len(city['metro']['lines']) - len([w for w in rep['warnings'] if w['kind'] == 'line_without_stations']); ok('roundtrip keeps metro lines')
assert len(c['brt']) == len(city['brt']); ok('roundtrip keeps BRT routes')
import importlib.util
sys.path.insert(0, os.path.join(root, 'tests'))
# خروجی ایمپورت باید از اعتبارسنج برنامه رد شود
json.dump(c, open(os.path.join(d, 'rt.json'), 'w', encoding='utf8'))
import subprocess; out = subprocess.run(['node', '-e', "const C=require('%s/engine/city.js');C.validate(require('%s/rt.json'));console.log('valid')" % (root, d)], capture_output=True, text=True); assert 'valid' in out.stdout, out.stderr; ok('imported JSON passes city validator')
# فید خراب
bad = os.path.join(d, 'bad.zip')
with zipfile.ZipFile(bad, 'w') as zz:
    zz.writestr('stops.txt', 'stop_id,stop_name,stop_lat,stop_lon\na,A,35.7,51.4\nb,A,35.70001,51.40001\nc,C,999,51\nd,D,35.8,51.5\ne,E,35.9,51.6\n')
    zz.writestr('routes.txt', 'route_id,route_short_name,route_long_name,route_type,route_color\nr1,1,L1,1,ZZZZZZ\n'); zz.writestr('trips.txt', 'route_id,service_id,trip_id\nr1,s,t1\n')
    zz.writestr('stop_times.txt', 'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nt1,06:00:00,06:00:00,a,1\nt1,06:05:00,06:05:00,d,2\n')
c2, r3 = gtfs.import_gtfs(bad, 'bad', 'Bad'); kinds = {x['kind'] for x in r3['errors'] + r3['warnings']}
assert {'coordinates_out_of_area', 'duplicate_stop', 'stop_without_trips'} <= kinds, kinds; ok('bad feed produces data-error report: ' + ', '.join(sorted(kinds)))
miss = os.path.join(d, 'm.zip'); zipfile.ZipFile(miss, 'w').writestr('stops.txt', 'stop_id\n'); c3, r4 = gtfs.import_gtfs(miss, 'm', 'M'); assert c3 is None and r4['errors'][0]['kind'] == 'missing_file'; ok('missing required files rejected')
