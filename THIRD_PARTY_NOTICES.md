# اطلاعیه‌ی داده‌ها و نرم‌افزارهای ثالث

> نسخه‌ی کاری؛ تأیید حقوقی نهایی با مالک پروژه/وکیل است. جزئیات وابستگی‌های npm: [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md). منشأ هر فایل داده: [`docs/HANDOFF-ASSETS.md`](docs/HANDOFF-ASSETS.md).

## داده
| داده | منبع | مجوز | یادداشت |
|---|---|---|---|
| ایستگاه‌ها و امکانات مترو | [mostafa-kheibary/tehran-metro-data](https://github.com/mostafa-kheibary/tehran-metro-data) (commit ثبت‌شده در `docs/sources/metro-commit.json`) | ODbL 1.0 (متن: `docs/sources/metro-license.md`) | تأییدنشده؛ مشتق‌شده‌ها مشمول انتساب و share-alike |
| ورودی‌ها، ریل مترو | © OpenStreetMap contributors | ODbL 1.0 | `data-src/subway_entrances_osm.*.geojson`، `public/data/tehran-tracks.json` |
| ایستگاه‌ها و مسیرهای اتوبوس/BRT | [mosayeb-a/tehran-bus-data](https://github.com/mosayeb-a/tehran-bus-data) | **مجوز باید روشن شود** | قبل از انتشار عمومی یا فروش تکلیف حقوقی‌اش را مشخص کنید |

## سرویس‌های بیرونی (در زمان اجرا، رایگان و با استفاده‌ی منصفانه)
- نقشه‌ی پایه: [OpenFreeMap](https://openfreemap.org) با داده‌ی © OpenMapTiles و © OpenStreetMap contributors.
- مسیر پیاده/دوچرخه/ماشین: سرویس عمومی FOSSGIS (`routing.openstreetmap.de`)؛ ارتفاع برای مسیر دوچرخه: کاشی‌های Terrarium روی AWS (Mapzen/Tilezen و منابع DEM؛ انتساب: [Terrain Tiles sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))؛ جست‌وجوی آدرس: [Photon](https://photon.komoot.io) (Komoot).
- برای تولید انبوه یا تجاری باید جایگزین (سرور خودمیزبان یا قرارداد) شود؛ فقط بخش `services` در داده‌ی شهر تغییر می‌کند.

## نرم‌افزار و فونت
- maplibre-gl (BSD-3-Clause)، افزونه‌ی RTL مپ‌باکس (ISC؛ متن: `src/vendor/mapbox-gl-rtl-text.LICENSE.md`)، فونت Vazirmatn (SIL OFL 1.1)، fastify و ajv (MIT).
