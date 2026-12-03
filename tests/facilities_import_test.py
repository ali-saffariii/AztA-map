import json, os, subprocess, sys, tempfile, shutil
root = os.path.join(os.path.dirname(__file__), '..'); d = tempfile.mkdtemp()
src = os.path.join(root, 'data-src/metro-facilities.review-2026-12-03.json'); city = os.path.join(root, 'public/data/tehran.json')
def run(s, c): return subprocess.run([sys.executable, os.path.join(root, 'tools/import_facilities.py'), s, c], capture_output=True, text=True, cwd=root)
# ۱) داده‌ی واقعی: ۱۵۰ مورد، بدون اتصال‌نشده
c1 = os.path.join(d, 'c1.json'); shutil.copy(city, c1); r = run(src, c1); out = json.loads(r.stdout.splitlines()[0]); assert out['matched'] == 150 and out['unmatched'] == 0 and out['ambiguous'] == 0, r.stdout; print('ok  real data joins 150/150 by name + <5 m')
# ۲) رکورد با نام یا مختصات ناسازگار حذف نمی‌شود، گزارش می‌شود و به ایستگاه دیگر نمی‌چسبد
f = json.load(open(src, encoding='utf8')); f['stations'][0]['name_fa'] = 'ایستگاه ناموجود'; f['stations'][1]['latitude'] += 0.01
bad = os.path.join(d, 'bad.json'); json.dump(f, open(bad, 'w', encoding='utf8'), ensure_ascii=False)
c2 = os.path.join(d, 'c2.json'); c = json.load(open(city, encoding='utf8'))
for s in c['metro']['stations']: s.pop('facilities', None); s.pop('facilitiesMeta', None)
json.dump(c, open(c2, 'w', encoding='utf8'), ensure_ascii=False); r = run(bad, c2); out = json.loads(r.stdout.splitlines()[0])
assert out['matched'] == 148 and out['unmatched'] == 2, r.stdout; res = json.load(open(c2, encoding='utf8'))['metro']['stations']
assert 'facilities' not in res[0] and 'facilities' not in res[1]; print('ok  mismatched name/coordinates listed as unmatched, not force-joined')
# ۳) هیچ مقداری «تأییدشده» نیست و null حفظ می‌شود
full = json.load(open(c1, encoding='utf8'))['metro']['stations']
assert all(s['facilitiesMeta']['verified'] is False for s in full) and all(s['facilities']['wheelchair'] is None for s in full); print('ok  nothing marked verified; wheelchair stays null')
