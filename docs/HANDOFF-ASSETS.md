# فهرست دارایی‌ها، منشأ و مجوز (پیش‌نویس بسته‌ی واگذاری)

این سند وضعیت را همان‌طور که هست ثبت می‌کند. تأیید حقوقی با وکیل است، نه با این فایل.

| دارایی | فایل | منشأ | مجوز اعلام‌شده | وضعیت |
|---|---|---|---|---|
| ایستگاه و خطوط مترو | public/data/tehran.json | tehran-metro-data (mostafa-kheibary و مشارکت‌کنندگان) | ODbL 1.0 | منشأ اولیه و صحت میدانی تأیید نشده |
| BRT و اتوبوس | public/data/tehran.json، tehran-bus.json | tehran-bus-data (mosayeb-a) | ODbL 1.0 | منشأ اولیه تأیید نشده؛ BRT فقط ۱۰ خط روزانه‌ی ۱۰۱ تا ۱۱۰ |
| هندسه‌ی ریل | public/data/tehran-tracks.json | OpenStreetMap (ساخته‌ی tools/build_tracks.py) | ODbL 1.0 | مسیر رسمی مهندسی نیست؛ ۳۴ یال هنوز خط مستقیم‌اند (stats.fallback) |
| نقشه‌ی پایه و ارتفاع (زمان اجرا) | سرورهای OpenFreeMap و AWS | شخص ثالث | شرایط استفاده‌ی خودشان | برای محصول تجاری سرور یا قرارداد لازم است |
| فونت وزیرمتن | vazirmatn (npm) | Saber Rastikerdar | SIL OFL 1.1 | داخل بسته؛ attribution با خود فونت |
| MapLibre GL JS 5.24.1 | npm | MapLibre | BSD-3-Clause | داخل بسته |
| افزونه‌ی RTL متن | src/vendor | Mapbox | ISC | فایل و مجوز داخل پروژه |
| «همراه سفر» | src/companion.js، public/companion-data.json | کد خود پروژه؛ لینک به پلتفرم‌های ثالث | — | تصمیم ماندن یا حذف در بسته‌ی فروش با شما |

## نکات حقوقی که باید روشن شود
- داده‌ی مترو، اتوبوس و OSM همگی ODbL هستند. پایگاه‌داده‌ی مشتق‌شده (مثل tehran.json و tehran-tracks.json) تعهد انتشار با همان مجوز و نسبت‌دهی دارد. اینکه این تعهد در واگذاری تجاری به خریدار چه معنایی دارد را وکیل بررسی کند.
- مالکیت و منشأ اولیه‌ی داده‌ی ایستگاه‌ها تأیید نشده است؛ مهم‌ترین مانع واگذاری همین است.
- attribution نقشه‌ی داخل برنامه اکنون OpenFreeMap، OpenMapTiles و OpenStreetMap را نام می‌برد.

## وابستگی‌ها
`npm run audit` (npm audit --omit=dev) را پیش از واگذاری اجرا و خروجی را ضمیمه کنید. وابستگی‌های زمان اجرا: maplibre-gl، @mapbox/mapbox-gl-rtl-text، vazirmatn.


## افزوده‌ی v0.7 — داده‌ی اتوبوس
- `public/data/tehran-bus.json`: ۴۷۵۹ ایستگاه، ۴۷۴ مسیر جهت‌دار (۴۰۱ مسیر `bus_*` در مسیریاب). منبع: `mosayeb-a/tehran-bus-data` (وضعیت مجوز باید قبل از واگذاری روشن شود).
- مسیرهای `brt_special`، `brt_night` و ایستگاه‌های BRT که فقط در جهت مخالف هستند هنوز در مسیریاب نیستند.
- زمان‌ها و انتظار اتوبوس برآوردی است (بدون جدول زمانی رسمی).

## افزوده‌ی v0.9 — امکانات و ورودی‌های ایستگاه (۲۰۲۶-۱۲-۰۳)
| داده | فایل | منبع | مجوز | وضعیت |
|---|---|---|---|---|
| امکانات ۱۵۰ ایستگاه (آسانسور، سرویس بهداشتی، پارکینگ دوچرخه) | `public/data/tehran.json` (`facilities`، `facilitiesMeta`)، نسخه‌ی خام: `data-src/metro-facilities.review-2026-12-03.json` | mostafa-kheibary/tehran-metro-data، commit `28090ddc1f93e1ff381187d53fa837fe49996d34` (متن مجوز: `docs/sources/metro-license.md`) | ODbL 1.0 | تأییدنشده (`verified=false`). آسانسور ۳۲، سرویس بهداشتی ۳۵ (سه نامعلوم)، پارکینگ دوچرخه ۵۱ مثبت. پله‌برقی، ویلچر، پارکینگ خودرو: نامعلوم (null) |
| ورودی/خروجی ۲۴۵ مورد روی ۱۳۸ ایستگاه | `public/data/tehran.json` (`entrances`)، خام: `data-src/subway_entrances_osm.2026-12-02.geojson`، گزارش: `data-src/entrances-import-report.json` | OpenStreetMap (`railway=subway_entrance`) | ODbL 1.0، «© OpenStreetMap contributors» | انتساب به ایستگاه فقط نزدیکی (`assignment_verified=false`)؛ ۱۶ مورد دورتر از ۱۵۰ متر و ۳ مورد مبهم وارد نشدند؛ جهت ورود/خروج و پوشش کامل شبکه تأیید نشده |

ابزارها: `tools/import_facilities.py`، `tools/import_entrances.py` (ترتیب اجرا: import_facilities، import_entrances). هر دو گزارش اتصال‌نشده می‌دهند و چیزی را حذف یا حدس نمی‌زنند.
