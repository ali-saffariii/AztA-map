# مشارکت

1. `npm ci` و سپس `npm test` (واحد + API + واردسازی داده) و `npm run build` باید پاس شوند.
2. تست مرورگر: `npm run build:test` و `python3 tests/run_browser_tests.py` (نیازمند `pip install playwright` و `playwright install chromium`). فایل‌ها را جدا هم می‌توان اجرا کرد (مثلاً `tests/xss_smoke.py`).
3. هر رشته‌ی داده که وارد HTML می‌شود باید با `esc()` escape شود و در `tests/xss_smoke.py` پوشش داده شود.
4. داده هرگز داخل کد نباشد؛ داده‌ی شهر فقط در `public/data/<شهر>.json` مطابق `city.schema.json`. مقدار تأییدنشده `verified=false`/`null` بماند و در رابط «تخمینی» برچسب بخورد.
5. منبع و مجوز هر داده‌ی تازه را در `docs/HANDOFF-ASSETS.md` و `THIRD_PARTY_NOTICES.md` ثبت کنید.
