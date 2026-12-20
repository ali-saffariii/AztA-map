# AztA

اپ وب/PWA فارسی (RTL) برای مسیریابی حمل‌ونقل عمومی شهری — فعلاً تهران: **مترو، BRT، اتوبوس، پیاده و دوچرخه**، با حالت سفر گام‌به‌گام، AR، راهنمای صوتی فارسی، آفلاین و پنل ادمین/API.

> *English:* a Persian (RTL) PWA for urban public-transport routing (Tehran: metro, BRT, bus, walk, bike) with turn-by-turn journey mode, AR, voice guidance, offline maps and an admin/API server. City data lives in a single JSON file, so adding a city needs no code change.

## وضعیت
نسخه‌ی کاری (`0.12`)؛ **همه‌ی زمان‌ها برآوردی‌اند** و در رابط «تخمینی» برچسب می‌خورند (جدول زمانی رسمی در دسترس نیست). امکانات ایستگاه‌ها از منبع باز و **تأییدنشده** است و مسیر ویلچر فعال نیست. فهرست کامل کمبودهای داده: [`docs/GUIDE.md`](docs/GUIDE.md) و [`docs/GUIDE.md`](docs/GUIDE.md). AR، GPS، قطب‌نما و صدای فارسی فقط با مرورگر headless تست شده‌اند؛ تست روی گوشی واقعی انجام نشده است.

صفحه‌ی معرفی و نصب: `public/welcome.html` (بدون اسکرین‌شات؛ اسکرین‌شات‌ها باید از گوشی واقعی گرفته شوند). آمار بازدید تا زمانی که `src/analytics-config.js` پر نشود خاموش است.

> **آپلود در GitHub:** تعداد فایل‌های مخزن عمداً زیر ۱۰۰ نگه داشته شده تا بشود یک‌جا آپلود کرد. فایل‌ها را قبل از افزودن چیز تازه بشمارید: `find . -type f -not -path "./node_modules/*" -not -path "./dist*/*" -not -path "./.git/*" | wc -l`

## اجرا
نیازمند Node ≥ 20.
```bash
npm ci
npm run dev        # توسعه (Vite)
npm run build      # خروجی در dist/ (مسیرها نسبی‌اند؛ روی هر زیرمسیری از جمله GitHub Pages کار می‌کند)
npm run preview    # پیش‌نمایش روی http://localhost:8765
```
نقشه و سرویس‌های رایگان از اینترنت می‌آیند؛ بدون اینترنت فقط نقشه‌ی دانلودشده‌ی آفلاین نمایش داده می‌شود.

## تست
```bash
npm test                  # واحد + API + واردسازی داده
npm run test:browser      # Playwright (نیاز: pip install playwright && playwright install chromium)
python3 tests/browser_smoke.py a11y_audit  # ممیزی خودکار کنتراست و اندازه‌ی هدف لمسی (روی dist-test)
npm run audit             # بررسی وابستگی‌ها
```
تست‌های مرورگر طولانی‌اند (چند دقیقه)؛ فایل‌ها را می‌توان جدا اجرا کرد. جزئیات و نکته‌های اجرا: [`docs/GUIDE.md`](docs/GUIDE.md).

## سرور API و پنل ادمین (اختیاری)
```bash
AZTA_KEYS=کلید-خواندن AZTA_ADMIN_KEYS=کلید-ادمین npm run start:server
# → http://127.0.0.1:8787  (/openapi.json، /admin-ui)
```
بدون تنظیم کلید سرور بالا نمی‌آید؛ هیچ کلیدی در مخزن نیست. متغیرها: `AZTA_DATA_DIR`، `PORT`، `HOST`.

## ساختار
| مسیر | محتوا |
|---|---|
| `src/` | رابط کاربری (app، همراه سفر، آفلاین، شخصی‌سازی، وارسی…) |
| `engine/` | مسیریاب و کتابخانه‌های بدون وابستگی (router, city, street, geocode, prefs) |
| `public/data/` | داده‌ی شهر (`tehran.json`، اتوبوس، ریل) و `city.schema.json` |
| `server/` | API (Fastify، OpenAPI، کلید، rate limit، نسخه‌بندی داده) و پنل ادمین |
| `tools/`، `data-src/` | واردسازی داده (GTFS، امکانات، ورودی‌ها) و داده‌ی خام با منبع |
| `docs/` | معماری، API، امنیت، حریم خصوصی (پیش‌نویس)، وابستگی‌ها، واگذاری |

شهر جدید: یک فایل `public/data/<id>.json` مطابق `city.schema.json` و باز کردن `?city=<id>`.

## داده و مجوز
- داده‌ی مترو و اتوبوس از منابع باز است و **ODbL** (انتساب + share-alike) یا مجوزِ نامشخص دارد؛ منبع هر فایل در [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) و `docs/GUIDE.md` آمده. داده‌ی اتوبوس **مجوز روشن ندارد**؛ پیش از انتشار عمومی/فروش بررسی شود.
- سرویس‌های رایگان نقشه، مسیر پیاده/دوچرخه و جست‌وجوی آدرس استفاده‌ی منصفانه دارند و برای ترافیک تجاری انبوه مناسب نیستند.
- مجوز کد هنوز انتخاب نشده است (`UNLICENSED` در `package.json`): تا مالک مجوزی اضافه نکند، همه‌ی حقوق محفوظ است.

تاریخچه‌ی نسخه‌ها: [`CHANGELOG.md`](CHANGELOG.md).
