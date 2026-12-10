"""ساخت build تست را سرو می‌کند و هر دو تست مرورگر را اجرا می‌کند. اجرا: npm run test:browser"""
import subprocess, sys, time, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', os.path.join(root, 'dist-test')],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
rc = 0
try:
    for t in ('ui_smoke.py', 'journey_smoke.py', 'prefs_ui_smoke.py', 'street_ui_smoke.py', 'offline_ui_smoke.py', 'extras_ui_smoke.py', 'viz_ui_smoke.py', 'xss_smoke.py', 'bus_ui_smoke.py', 'companion_ui_smoke.py', 'home_ui_smoke.py', 'robustness_smoke.py'):
        print('==', t)
        rc |= subprocess.call([sys.executable, os.path.join(root, 'tests', t)])
finally:
    srv.terminate()
sys.exit(rc)
