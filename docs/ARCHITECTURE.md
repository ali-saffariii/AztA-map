# معماری AztA v0.6

- **کلاینت** (Vite، بدون فریم‌ورک): `src/main.js` داده‌ی شهر را با `engine/city.js` می‌خواند و اعتبارسنجی می‌کند، سپس `src/app.js` (نقشه، UI)، `companion.js`، `prefs-ui.js`، `street-ui.js`، `offline-ui.js`، `extras-ui.js` را بارگذاری می‌کند.
- **engine/** (بدون وابستگی، هم مرورگر هم Node): `router.js` (مسیریاب یکتا برای همه‌ی حالت‌ها)، `city.js` (اعتبارسنجی/ورود داده)، `street.js` (Valhalla/OSRM)، `prefs.js` (ذخیره‌ی شخصی).
- **داده**: `public/data/<شهر>.json` (schema 2، `city.schema.json`)، `<شهر>-bus.json`، `<شهر>-tracks.json`. شهر جدید = افزودن فایل + `?city=`.
- **سرور** (اختیاری): `server/app.cjs` (Fastify، کلید API، rate limit، OpenAPI در `server/openapi.json`، ادمین با نسخه‌بندی در `/admin-ui`).
- **ابزار**: `tools/build_city_data.py`، `build_tracks.py`، `gtfs.py` (ورود/خروج + گزارش خطا).
- **تست**: `npm test` (واحد + API + GTFS)، `npm run test:browser` (playwright).

## اجرا
`npm install && npm run build` ؛ سرور: `AZTA_KEYS=... AZTA_ADMIN_KEYS=... node server/app.cjs`.
پیاده/دوچرخه خیابانی: در `data/<شهر>.json` بخش `services.street = {type:'valhalla'|'osrm', url}` و آدرس را به `connect-src` در CSP `index.html` اضافه کنید.

## سیاست زمان‌ها
همه‌ی زمان‌ها برآوردی‌اند و برچسب می‌خورند؛ داده‌ی زنده وجود ندارد. ضرایب اثر زیست‌محیطی (خودرو 0٫17، مترو 0٫035 kgCO₂e به‌ازای مسافر-کیلومتر) عمومی و تخمینی‌اند؛ منبع رسمی ندارند.
