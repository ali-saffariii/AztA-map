# اطلاعیه‌ی داده‌ها و نرم‌افزارهای ثالث

> نسخه‌ی کاری؛ تأیید حقوقی نهایی با مالک پروژه/وکیل است. جزئیات وابستگی‌های npm: [`docs/GUIDE.md`](docs/GUIDE.md). منشأ هر فایل داده: [`docs/GUIDE.md`](docs/GUIDE.md).

## داده
| داده | منبع | مجوز | یادداشت |
|---|---|---|---|
| ایستگاه‌ها و امکانات مترو | [mostafa-kheibary/tehran-metro-data](https://github.com/mostafa-kheibary/tehran-metro-data) (commit ثبت‌شده در `docs/sources/metro-license.md`) | ODbL 1.0 (متن: `docs/sources/metro-license.md`) | تأییدنشده؛ مشتق‌شده‌ها مشمول انتساب و share-alike |
| ورودی‌ها، ریل مترو | © OpenStreetMap contributors | ODbL 1.0 | `data-src/subway_entrances_osm.*.geojson`، `public/data/tehran-tracks.json` |
| ایستگاه‌ها و مسیرهای اتوبوس/BRT | [mosayeb-a/tehran-bus-data](https://github.com/mosayeb-a/tehran-bus-data) | **مجوز باید روشن شود** | قبل از انتشار عمومی یا فروش تکلیف حقوقی‌اش را مشخص کنید |

## سرویس‌های بیرونی (در زمان اجرا، رایگان و با استفاده‌ی منصفانه)
- نقشه‌ی پایه: [OpenFreeMap](https://openfreemap.org) با داده‌ی © OpenMapTiles و © OpenStreetMap contributors.
- مسیر پیاده/دوچرخه: سرویس عمومی FOSSGIS (`routing.openstreetmap.de`)؛ جست‌وجوی آدرس: [Photon](https://photon.komoot.io) (Komoot).
- برای تولید انبوه یا تجاری باید جایگزین (سرور خودمیزبان یا قرارداد) شود؛ فقط بخش `services` در داده‌ی شهر تغییر می‌کند.

## نرم‌افزار و فونت
- maplibre-gl (BSD-3-Clause)، افزونه‌ی RTL مپ‌باکس (ISC؛ متن: `src/vendor/mapbox-gl-«متن مجوز rtl-text» در انتهای همین فایل`)، fastify و ajv (MIT).

---

## متن مجوز mapbox-gl-rtl-text

mapbox-gl-rtl-text copyright (c) 2017 Mapbox.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

 - Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
 - Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

This source code is derived from the International Components for Unicode (ICU) library, available from [http://site.icu-project.org/](). ICU C++ code original license as follows:

COPYRIGHT AND PERMISSION NOTICE (ICU 58 and later)

Copyright © 1991-2016 Unicode, Inc. All rights reserved.
Distributed under the Terms of Use in http://www.unicode.org/copyright.html

Permission is hereby granted, free of charge, to any person obtaining
a copy of the Unicode data files and any associated documentation
(the "Data Files") or Unicode software and any associated documentation
(the "Software") to deal in the Data Files or Software
without restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, and/or sell copies of
the Data Files or Software, and to permit persons to whom the Data Files
or Software are furnished to do so, provided that either
(a) this copyright and permission notice appear with all copies
of the Data Files or Software, or
(b) this copyright and permission notice appear in associated
Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT OF THIRD PARTY RIGHTS.
IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS
NOTICE BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL
DAMAGES, OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE,
DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THE DATA FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder
shall not be used in advertising or otherwise to promote the sale,
use or other dealings in these Data Files or Software without prior
written authorization of the copyright holder.

## Open-Meteo (پیش‌بینی هوا)
- منبع: https://open-meteo.com — داده‌ی هواشناسی تحت CC BY 4.0 (ذکر منبع الزامی است؛ در دستیار نمایش داده می‌شود).
- API رایگان فقط برای استفاده‌ی غیرتجاری است؛ برای استفاده‌ی تجاری پلن پولی یا سرور خودمیزبان لازم است. آدرس در `services.weather.url` داده‌ی شهر قابل تغییر است.

