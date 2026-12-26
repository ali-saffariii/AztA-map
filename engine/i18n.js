/* AztA i18n — ترجمه‌ی فارسی ← انگلیسی برای گردشگران. بدون وابستگی و بدون DOM (قابل‌تست در Node).
 * روش: رابط برنامه فارسی نوشته شده؛ این ماژول متن‌های فارسی را موقع نمایش/خواندن صوتی به انگلیسی برمی‌گرداند:
 *   ۱) تبدیل رقم فارسی به لاتین  ۲) الگوهای جمله‌ی کامل (ترتیب کلمات انگلیسی)  ۳) عبارت‌های کوتاه (بلندترین اول)
 *   ۴) نام ایستگاه‌ها از فیلد en داده‌ی شهر.
 * هر متنی که ترجمه‌اش را نداریم دست‌نخورده (فارسی) می‌ماند؛ هیچ چیز حدس زده نمی‌شود. */
(function (root) {
  'use strict';
  var Z = /\u200c/g, FA = /[\u0600-\u06FF]/, PL = '[^\\u0600-\\u06FF]';
  var norm = function (s) { return String(s).replace(Z, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک'); };
  var latin = function (s) {
    return String(s).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/٫/g, '.').replace(/٬/g, ',');
  };
  var punct = function (s) { return s.replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?'); };
  var digits = function (s) { return punct(latin(s)); };

  /* عبارت‌ها (کلید فارسی ← انگلیسی). کلیدها هنگام بارگذاری نرمال می‌شوند (نیم‌فاصله حذف). */
  var PH = {
    'رستوران': 'Restaurant',
    'کافه': 'Café',
    'سوپرمارکت': 'Supermarket',
    'داروخانه': 'Pharmacy',
    'پمپ بنزین': 'Gas station',
    'دندان پزشکی': 'Dentist',
    'سرویس بهداشتی': 'Restroom',
    'فعلا نه': 'Not now',
    'اجازه دسترسی': 'Allow access',
    'کجا می‌ری؟': 'Where to?',
    'برای مسیریابی، اجازه بده مکانت دیده بشه': 'Allow location to get directions',
    'خانه': 'Home',
    'محل کار': 'Work',
    'املای دیگری را امتحان کنید یا نام ایستگاه یا میدان نزدیک را بنویسید.': 'Try another spelling, or type a nearby station or square.',
    'موقعیت مکانی مجاز نیست؛ مبدأ را با جست‌وجوی ایستگاه انتخاب کنید': 'Location is not allowed; choose your origin by searching for a station.',
    'اینترنت وصل شد': 'Back online',

    /* نام‌های خاص و واژه‌های شهری رایج (فقط واژه‌نامه؛ آوانویسی حدسی نیست) */
    'ورودی شمالی': 'North Entrance',
    'ورودی جنوبی': 'South Entrance',
    'ورودی شرقی': 'East Entrance',
    'ورودی غربی': 'West Entrance',
    'ورودی شمال شرقی': 'Northeast Entrance',
    'ورودی شمال غربی': 'Northwest Entrance',
    'ورودی جنوب شرقی': 'Southeast Entrance',
    'ورودی جنوب غربی': 'Southwest Entrance',
    'ورودی اصلی': 'Main Entrance',
    'آسانسور': 'Elevator Access',
    'میدان': 'Sq.',
    'پایانه': 'Terminal',
    'ترمینال': 'Terminal',
    'چهارراه': 'Crossroad',
    'سه‌راه': '3-Way Jct.',
    'پل': 'Bridge',
    'بلوار': 'Blvd.',
    'خیابان': 'St.',
    'کوچه': 'Alley',
    'بوستان': 'Park',
    'پارک': 'Park',
    'دانشگاه': 'University',
    'بیمارستان': 'Hospital',
    'بزرگراه': 'Expy.',
    'اتوبان': 'Hwy.',
    'فرودگاه': 'Airport',
    'راه‌آهن': 'Railway Station',
    'بازار': 'Bazaar',
    'شهید': 'Shahid',
    'امام': 'Imam',
    'دکتر': 'Dr.',
    'آیت‌الله': 'Ayatollah',
    'استاد': 'Ostad',
    'مهندس': 'Eng.',
    'آزادی': 'Azadi',
    'تهرانپارس': 'Tehranpars',
    'خاوران': 'Khavaran',
    'تجریش': 'Tajrish',
    'ونک': 'Vanak',
    'ولیعصر': 'Valiasr',
    'انقلاب': 'Enghelab',
    'تئاتر شهر': 'City Theater',
    'فردوسی': 'Ferdowsi',
    'امام حسین': 'Imam Hossein',
    'ابوریحان': 'Abu Reyhan',
    'علم و صنعت': 'Elm-o-Sanat',
    'آرش': 'Arash',
    'نواب': 'Navvab',
    'صادقیه': 'Sadeghieh',
    'پونک': 'Poonak',
    'جنت‌آباد': 'Jannat Abad',
    'پارک‌وی': 'Parkway',
    'میدان صنعت': 'Sanat Sq.',
    'بهشتی': 'Beheshti',
    'رسالت': 'Resalat',
    'افسریه': 'Afsarieh',
    'گزارش مخزن عمومی': 'Open-data report',
    'ثبت‌شده در مشخصات ایستگاه': 'Listed in station specs',
    'تأییدشده‌ی زنده': 'Live verified',
    'وضعیت خرابی لحظه‌ای در نسخه‌ی سازمانی از پنل ادمین متصل می‌شود.': 'Live outage status connects through the admin panel in the organisation edition.',

    /* نوار بالا و منو */
    'کجا می‌ری؟': 'Where to?', 'پاک کردن': 'Clear', 'موقعیت من': 'My location', 'تنظیمات': 'Settings',
    'نمای دوربین': 'Camera view', 'از بالا': 'Top-down', 'سه‌بعدی': '3D', 'ایزومتریک': 'Isometric',
    'وسیله‌ی سفر': 'Travel mode', 'لایه‌های نقشه': 'Map layers', 'مترو': 'Metro', 'اتوبوس': 'Bus', 'مسیر کوه': 'Mountain trails',
    'فقط نقشه‌ی شهر (بدون لایه‌ها)': 'City map only (no layers)', 'نمای زمین سه‌بعدی': '3D terrain view', 'نمای شهر': 'City view', 'ورود به خیابان': 'Enter street',
    'ظاهر': 'Look', 'ابزارها': 'Tools', 'مکان‌ها': 'Places', 'سفر بین‌شهری': 'Intercity', 'دسترس‌پذیری': 'Accessibility', 'داده‌ها': 'Data',
    'سبک نقشه': 'Map style', 'شب': 'Night', 'نقشه‌ی قدیمی': 'Vintage map', 'زمین سه‌بعدی': '3D terrain', 'طبیعت و کوه': 'Nature & mountains',
    'شهر ایزومتریک (روز و شب)': 'Isometric city (day & night)', 'زمان در شهر ایزومتریک': 'Time in isometric city', 'خودکار (طبق ساعت)': 'Auto (by clock)', 'روز': 'Day',
    'کیفیت زمین سه‌بعدی': '3D terrain quality', 'کم (روان)': 'Low (smooth)', 'متوسط': 'Medium', 'زیاد (با ناهمواری)': 'High (with relief)',
    'سبک زمین سه‌بعدی': '3D terrain style', 'تصویری': 'Illustrated', 'واقعی': 'Realistic',
    'موقعیت شما': 'Your location', 'برای مسیریابی، اجازه بده مکانت دیده بشه': 'Used for your nearest station and heading.', 'اجازه': 'Allow', 'بعداً': 'Later',
    'واقعیت افزوده': 'Augmented reality', 'بستن': 'Close', 'نقشه آفلاین تهران': 'Tehran offline map', 'ذخیره نقشه تهران': 'Save Tehran map',
    'نقشه آفلاین': 'Offline map', 'جهت شمال': 'North', 'دنبال کردن': 'Follow', 'دنبال: شمال بالا': 'Follow: north up', 'دنبال: جهت من': 'Follow: my heading',
    'تمام‌صفحه خودکار': 'Auto full screen', 'روشن': 'on', 'خاموش': 'off', 'فقط نقشه‌ی شهر': 'City map only',
    /* وسیله‌ها و معیارها */
    'ترکیبی': 'Combined', 'ماشین': 'Car', 'دوچرخه': 'Bike', 'پیاده': 'Walk', 'سریع‌ترین': 'Fastest', 'کم‌تعویض': 'Fewest transfers', 'کم‌پیاده‌روی': 'Least walking',
    /* پنل مسیر */
    'مبدأ': 'Origin', 'مقصد': 'Destination', 'مبدأ را انتخاب کنید': 'Choose origin', 'مقصد را انتخاب کنید': 'Choose destination', 'شروع': 'Start',
    'نزدیک شما': 'Near you', 'شلوغی امروز': "Today's crowding", 'قطار بعدی': 'Next train', 'امروز قطار دیگری نیست': 'No more trains today',
    'دقیقه': 'min', 'ثانیه': 's', 'تعویض': 'transfer', 'پروفایل ایستگاه': 'Station profile', 'مسیر جدید': 'New route',
    'از مسیر خارج شده‌اید': 'You are off the route', 'راهنمای واقعیت افزوده': 'AR guide', 'اشتراک‌گذاری مسیر': 'Share route',
    'جابه‌جایی مبدأ و مقصد': 'Swap origin and destination', 'وسیله': 'Mode', 'مسیریاب بارگذاری نشد': 'Router failed to load',
    'وسیله‌ی دیگری را امتحان کنید': 'Try another mode', 'داده‌ی اتوبوس بارگذاری نشد': 'Bus data failed to load', 'در حال بارگذاری': 'Loading',
    'ایستگاه از شما دور است؛ برای فاصله‌ی کم شاید «دوچرخه» یا «ماشین» به‌صرفه‌تر باشد.': 'The station is far from you; for a short distance a bike or car may be more practical.',
    'پیاده تا ایستگاه': 'Walk to station', 'از ایستگاه': 'From station', 'تا مقصد': 'to destination', 'دقیقه پیاده': 'min walk',
    'مشاهده همه': 'See all', 'همراه سفر': 'Travel companion',
    /* حالت سفر و صدا */
    'به مقصد رسیدید': 'You have arrived', 'به مقصد می‌رسید': 'You will arrive at your destination', 'ایستگاه بعد پیاده شوید': 'Get off at the next stop',
    'به چپ بپیچید': 'Turn left', 'کمی به چپ بپیچید': 'Turn slightly left', 'تند به چپ بپیچید': 'Turn sharply left',
    'به راست بپیچید': 'Turn right', 'کمی به راست بپیچید': 'Turn slightly right', 'تند به راست بپیچید': 'Turn sharply right',
    'مستقیم بروید': 'Continue straight', 'دور بزنید': 'Make a U-turn', 'حرکت کنید': 'Head out', 'وارد میدان شوید': 'Enter the roundabout',
    'به مسیر ملحق شوید': 'Merge onto the road', 'سمت چپ بمانید': 'Keep left', 'سمت راست بمانید': 'Keep right',
    'رانندگی': 'Drive', 'دوچرخه‌سواری': 'Cycle', 'پیاده‌روی': 'Walk', 'رسیدید؛ وارد ایستگاه شوید': 'You have arrived; enter the station',
    'رسیدید؛ وارد ورودی ایستگاه شوید': 'You have arrived; go in through the station entrance', 'رسیدید': 'You have arrived', 'برگردید': 'Turn around',
    'به راست بچرخید': 'Turn to the right', 'به چپ بچرخید': 'Turn to the left',
    'به راست بچرخید تا مسیر روبه‌رو شود': 'Turn right until the route is straight ahead', 'به چپ بچرخید تا مسیر روبه‌رو شود': 'Turn left until the route is straight ahead',
    'راهنمای صوتی روشن شد': 'Voice guidance on', 'راهنمای صوتی خاموش شد': 'Voice guidance off',
    'این دستگاه از خواندن صدا پشتیبانی نمی‌کند': 'This device does not support spoken guidance',
    'صدای فارسی روی این دستگاه نصب نیست؛ ممکن است متن درست خوانده نشود': 'No suitable voice is installed on this device; speech may not sound right',
    'از موقعیت فعلی مسیری پیدا نشد؛ به ایستگاه‌ها نزدیک‌تر شوید': 'No route found from here; move closer to the stations',
    'در حال دریافت موقعیت…': 'Getting your location…', 'موقعیت شما هنوز فعال نیست': 'Your location is not active yet',
    'مبدأ و مقصد خیلی به هم نزدیک‌اند': 'Origin and destination are very close',
    'برای انتخاب مبدأ یا مقصد جدید، ۱ ثانیه روی نقشه نگه دارید': 'To pick a new origin or destination, press and hold the map for 1 second',
    'ایستگاه مبدأ را جستجو کنید': 'Search for the origin station', 'اتصال اینترنت برقرار نیست': 'No internet connection',
    'دسترسی به موقعیت رد شد. از تنظیمات مرورگر یا گوشی، «موقعیت مکانی» را برای این صفحه مجاز کنید.': 'Location access was denied. Allow location for this page in your browser or phone settings.',
    'موقعیت در دسترس نیست. GPS را روشن کنید.': 'Location unavailable. Turn on GPS.', 'در انتظار سیگنال GPS…': 'Waiting for GPS signal…',
    'موقعیت در دسترس نیست': 'Location unavailable', 'در حال یافتن موقعیت شما…': 'Finding your location…', 'موقعیت شما پیدا نشد. اجازه‌ی موقعیت را بررسی کنید.': 'Could not find your location. Check the location permission.',
    'جهت‌یاب پاسخ نمی‌دهد؛ مجوز حرکت و جهت را بدهید یا چند قدم راه بروید': 'The compass is not responding; allow motion & orientation access or walk a few steps',
    'دوربین در این مرورگر در دسترس نیست': 'The camera is not available in this browser', 'دوربین فقط روی HTTPS کار می‌کند': 'The camera only works over HTTPS',
    'اجازه‌ی دوربین داده نشد؛ از تنظیمات مرورگر مجاز کنید': 'Camera permission denied; allow it in browser settings', 'دوربین در دسترس نیست': 'Camera unavailable',
    'در انتظار موقعیت GPS…': 'Waiting for GPS…', 'بیرون از ساختمان و با مجوز موقعیت امتحان کنید': 'Try outdoors, with location permission on',
    'جهت‌یاب در دسترس نیست': 'Compass unavailable', 'چند قدم راه بروید تا جهت از حرکت شما تشخیص داده شود': 'Walk a few steps so your direction can be detected',
    'GPS چند متر جابه‌جاست؛ مسیر به موقعیت شما چسبانده شد': 'GPS is off by a few meters; the route was snapped to your position',
    'از مسیر دور شده‌اید؛ به‌سمت نزدیک‌ترین نقطه‌ی مسیر بروید': 'You have left the route; head to the nearest point on it',
    'جهت از حرکت شما تخمین زده می‌شود': 'Your direction is estimated from your movement', 'دقت GPS پایین است؛ فاصله و جهت تقریبی‌اند': 'GPS accuracy is low; distance and direction are approximate',
    'گوشی را کمی بالا بیاورید': 'Raise your phone a little',
    /* جهت‌ها */
    'شمال': 'north', 'شمال شرق': 'northeast', 'شرق': 'east', 'جنوب شرق': 'southeast', 'جنوب': 'south', 'جنوب غرب': 'southwest', 'غرب': 'west', 'شمال غرب': 'northwest',
    'شمالی': 'North', 'جنوبی': 'South', 'شرقی': 'East', 'غربی': 'West', 'شمال شرقی': 'Northeast', 'شمال غربی': 'Northwest', 'جنوب شرقی': 'Southeast', 'جنوب غربی': 'Southwest',
    /* گوناگون */
    'نقطه‌ی انتخابی': 'Selected point', 'نزدیک‌ترین ایستگاه': 'Nearest station', 'میانبرها': 'Shortcuts', 'خانه': 'Home', 'محل کار': 'Work', 'آخرین مسیر': 'Last route',
    'نصب AztA': 'Install AztA', 'متوجه شدم': 'Got it', 'لینک مسیر کپی شد': 'Route link copied', 'ابتدا مبدأ و مقصد را مشخص کنید': 'Set an origin and destination first',
    'مسیر اشتراکی باز شد': 'Shared route opened', 'ساخت لینک ممکن نشد': 'Could not build the link', 'لینک مسیر': 'Route link',
    'داده‌ی شهر بارگذاری نشد. اتصال یا فایل data را بررسی کنید.': 'City data failed to load. Check your connection.',
    'فاصله زیاد است؛ مقصدی نزدیک‌تر (زیر ۱۴ کیلومتر) انتخاب کنید': 'Too far; pick a closer destination (under 14 km)',
    'ذخیره‌ی نقشه برای استفاده‌ی بدون اینترنت · ۳۰ تا ۸۰ مگابایت': 'Save the map for offline use · 30–80 MB',
    'دانلود محدوده‌ی فعلی نقشه': 'Download the current map area', 'حذف نقشه‌ی آفلاین': 'Delete offline map',
    'نقشه‌ی آفلاین حذف شد': 'Offline map deleted', 'برای دانلود به اینترنت نیاز است.': 'An internet connection is needed to download.',
    'محدوده بزرگ است؛ کمی بزرگ‌نمایی کنید': 'Area too large; zoom in a little',
    /* پروفایل ایستگاه (extras-ui) */
    'آسانسور': 'Elevator', 'پله‌برقی': 'Escalator', 'سرویس بهداشتی': 'Restroom', 'پارکینگ دوچرخه': 'Bicycle parking', 'پارکینگ خودرو': 'Car parking',
    'دارد (طبق منبع)': 'Yes (per source)', 'ندارد (ادعای تأییدنشده‌ی منبع)': 'No (unverified claim by source)', 'نامعلوم': 'Unknown',
    'امکانات': 'Facilities', 'امکانات (گزارش مخزن عمومی، تأییدنشده)': 'Facilities (from a public dataset, unverified)', 'خط‌ها': 'Lines',
    'دسترسی ویلچر': 'Wheelchair access', 'تأییدشده': 'Verified',
    'ورودی و خروجی (OSM، انتساب به ایستگاه تأییدنشده)': 'Entrances & exits (OSM; station assignment unverified)', 'ورودی': 'Entrance',
    'ثبت نشده': 'Not recorded', 'عکس‌ها': 'Photos', 'منبع': 'Source', 'مجوز': 'License', 'دریافت': 'Retrieved',
    'جهت ورود یا خروج معلوم نیست و پوشش کامل شبکه تأیید نشده است.': 'Entry/exit direction is unknown and coverage of the network is not confirmed.',
    'هیچ‌کدام از این مقدارها زنده نیست و تأیید میدانی نشده است. «نامعلوم» یعنی اطلاعاتی نداریم.': 'None of these values are live or field-verified. “Unknown” means we have no information.',
    'بله': 'Yes', 'خیر': 'No', 'محدود': 'Limited', 'وضعیت ایستگاه در منبع': 'Station status in source', 'غیرفعال گزارش شده': 'reported as inactive',
    'پخش انیمیشن سفر': 'Play trip animation', 'نقشه‌ی تراکم (تخمینی)': 'Density map (estimated)',
    'آدرس': 'Address', 'خط': 'Line', 'ایستگاه': 'station', 'متر': 'm', 'کیلومتر': 'km'
  };
  /* ---- افزوده‌ها (تکمیل ترجمه‌ی همه‌ی متن‌های رابط) ---- */
  var PH2 = {
    'تا': 'to', 'و': 'and', 'یا': 'or', 'از': 'from', 'با': 'with', 'برای': 'for', 'در': 'in', 'حدود': 'about',
    'تا ایستگاه': 'to the station', 'تا مقصد': 'to destination', 'رو به': 'facing', 'جهت‌یاب فعال نیست': 'compass inactive', 'در حرکت': 'moving', 'ایستاده': 'stationary',
    'مبدأ: موقعیت شما · مسیریاب بهترین ایستگاه را انتخاب می‌کند': 'Origin: your location · the router picks the best station',
    'پیاده‌روی': 'Walk', 'قله': 'Peak', 'ارتفاع': 'Elevation', 'ارتفاع (متر)': 'Elevation (m)', 'فاصله‌ی مستقیم از شما': 'in a straight line from you',
    'نقطه‌ی بعد': 'next point', 'اکنون': 'Now',
    'داده‌ی خطوط بارگذاری شد': 'Line data loaded', 'فرمت فایل درست نیست': 'The file format is not valid',
    'در حال تحلیل مسیرهای پیاده‌روی…': 'Analysing walking trails…',
    'مسیر پیاده‌روی نزدیک پیدا نشد؛ نقشه را روی منطقه ببرید و بزرگ‌نمایی کنید': 'No nearby trail found; move the map to the area and zoom in',
    'اتصالی بین مبدأ و مقصد در داده‌های این ناحیه پیدا نشد': 'No connection between the origin and destination was found in this area’s data',
    'نیمرخ ارتفاعی در دسترس نیست (اینترنت لازم است)': 'Elevation profile unavailable (internet required)',
    'مقصد کوهنوردی': 'Hiking destination', 'طول مسیر': 'Trail length', 'صعود': 'Ascent', 'زمان تخمینی': 'Estimated time', 'بستن مسیر': 'Close trail', 'حدود ساعت': 'around',
    'مسیر از داده‌های OpenStreetMap و ارتفاع از مدل رقومی زمین محاسبه شده و تقریبی است. قبل از صعود وضعیت هوا و مسیر را بررسی کنید و با هم‌گروهی و تجهیزات مناسب بروید. عدد روی خط، کیلومتر مسیر است.':
      'The trail is computed from OpenStreetMap data and elevation from a digital terrain model, and is approximate. Check the weather and trail conditions before climbing, and go with a partner and suitable gear. The number on the line is the trail distance in km.',
    'مسیر کوهنوردی از موقعیت من': 'Hiking route from my location', 'مسیر کوهنوردی از مرکز نقشه': 'Hiking route from the map centre',
    'ذخیره شد و آفلاین در دسترس است.': 'saved and available offline.',
    'دسترسی به موقعیت رد شد. مبدأ را با جست‌وجوی ایستگاه انتخاب کنید یا از تنظیمات مرورگر، «موقعیت مکانی» را مجاز کنید.': 'Location access was denied. Choose your origin by searching for a station, or allow “Location” in your browser settings.',
    /* حالت رانندگی */
    'راهبری': 'Navigation', 'پیش‌نمایش مسیر': 'Route preview', 'بزرگ‌کردن کارت': 'Expand card', 'کوچک‌کردن کارت': 'Collapse card',
    'کمی به چپ بپیچید': 'Turn slightly left', 'کمی به راست بپیچید': 'Turn slightly right',
    /* پروفایل ایستگاه */
    '(آسانسور به‌تنهایی دسترسی کامل ویلچر را ثابت نمی‌کند)': '(an elevator alone does not prove full wheelchair access)',
    '(این وضعیت مربوط به دسترسی معلولان نیست)': '(this status is not about accessibility)',
    /* خانه و نصب */
    'نصب AztA روی آیفون': 'Install AztA on iPhone', 'در Safari دکمه‌ی اشتراک‌گذاری (مربع با پیکان رو به بالا) را بزنید.': 'In Safari, tap the Share button (the square with an up arrow).',
    'گزینه‌ی «افزودن به صفحه‌ی اصلی» را انتخاب کنید.': 'Choose “Add to Home Screen”.', 'از منوی مرورگر گزینه‌ی «نصب برنامه» را بزنید': 'In the browser menu, tap “Install app”',
    '+ تعیین خانه و کار': '+ Set home & work', 'مسیر در AztA': 'Route in AztA', 'این مسیر را در AztA ببین': 'Check out this route in AztA',
    'همراه سفر؛ کتاب و پادکست هم‌اندازه‌ی مسیر': 'Travel companion: a book or podcast that fits your trip',
    /* سفر بین‌شهری */
    'شهر مبدأ': 'Origin city', 'شهر مقصد': 'Destination city', '(نقشه‌ی درون‌شهری)': '(city map available)', 'نمایش مسیر روی نقشه': 'Show route on map', 'رفتن به شهر مقصد': 'Go to destination city',
    'پاک‌کردن خط': 'Clear line', 'مبدأ و مقصد باید متفاوت باشند.': 'Origin and destination must be different.', 'تخمین سرانگشتی از روی فاصله‌ی هوایی': 'Rough estimate based on straight-line distance',
    'خرید بلیت': 'Buy tickets', 'این اعداد تخمینی‌اند؛ هنوز هیچ منبع واقعی قیمت و بلیت متصل نیست. مسیریابی درون‌شهری فعلاً فقط برای تهران است.': 'These figures are estimates; no real price or ticket source is connected yet. Inside-city routing is currently available only for Tehran.',
    'ماشین شخصی': 'Private car', 'قطار': 'Train', 'هواپیما': 'Plane',
    'تهران': 'Tehran', 'کرج': 'Karaj', 'مشهد': 'Mashhad', 'اصفهان': 'Isfahan', 'شیراز': 'Shiraz', 'تبریز': 'Tabriz', 'اهواز': 'Ahvaz', 'قم': 'Qom', 'کرمانشاه': 'Kermanshah', 'ارومیه': 'Urmia', 'رشت': 'Rasht',
    'کرمان': 'Kerman', 'یزد': 'Yazd', 'بندرعباس': 'Bandar Abbas', 'زاهدان': 'Zahedan', 'همدان': 'Hamadan', 'ساری': 'Sari', 'گرگان': 'Gorgan', 'اردبیل': 'Ardabil',
    'فرودگاه امام خمینی': 'Imam Khomeini Airport', 'فرودگاه مهرآباد': 'Mehrabad Airport', 'فرودگاه مشهد': 'Mashhad Airport', 'فرودگاه اصفهان': 'Isfahan Airport', 'فرودگاه شیراز': 'Shiraz Airport', 'فرودگاه تبریز': 'Tabriz Airport',
    /* آفلاین */
    'نقشه‌ی ذخیره‌شده‌ی آفلاین حذف شود؟': 'Delete the saved offline map?', 'به‌روزرسانی (حذف و دانلود دوباره)': 'Update (delete and download again)', 'محدوده‌ی انتخاب‌شده': 'Selected area',
    /* مکان‌ها و ترجیحات */
    'نام مکان (مثلاً خانه‌ی مادربزرگ)': 'Place name (e.g. Grandma’s house)', 'نام مکان': 'Place name', 'یک نام وارد کنید': 'Enter a name', 'ذخیره شد:': 'Saved:',
    'آدرس‌های ذخیره‌شده با نام دلخواه': 'Saved places with a name of your choice', 'ذخیره‌ی مقصد فعلی': 'Save current destination', 'ذخیره‌ی نقطه‌ی وسط نقشه': 'Save the map centre', 'نقطه‌ی من': 'My point',
    'تغییر نام': 'Rename', 'نام جدید': 'New name', 'حذف': 'Delete',
    'هنوز مکانی ذخیره نشده. مقصدی را روی نقشه انتخاب کنید (۱ ثانیه نگه‌دارید) و اینجا با یک نام ذخیره کنید.': 'No places saved yet. Pick a destination on the map (press and hold for 1 second) and save it here with a name.',
    'این مکان در داده‌ی فعلی نیست': 'This place is not in the current data', 'تنظیم نشده': 'Not set', 'برو': 'Go', 'رفتن به': 'Go to', 'ثبت از مقصد': 'Set from destination', 'ثبت مقصد فعلی به‌عنوان': 'Save current destination as',
    'حذف مقصد فعلی از علاقه‌مندی‌ها': 'Remove current destination from favourites', 'افزودن مقصد فعلی به علاقه‌مندی‌ها': 'Add current destination to favourites', 'ذخیره‌ی مسیر فعلی': 'Save current route',
    'علاقه‌مندی‌ها': 'Favourites', 'مسیرهای ذخیره‌شده': 'Saved routes', 'مسیر در داده‌ی فعلی نیست': 'This route is not in the current data', 'حذف مسیر ذخیره‌شده': 'Delete saved route', 'تاریخچه': 'History',
    'وارد کردن داده‌ی شخصی': 'Import personal data', 'داده‌ی شخصی وارد شد': 'Personal data imported', 'فایل نامعتبر است': 'The file is not valid', 'خانه، محل کار و علاقه‌مندی‌ها': 'Home, work and favourites',
    'اندازه‌ی متن': 'Text size', 'عادی': 'Normal', 'بزرگ': 'Large', 'بزرگ‌تر': 'Larger', 'کنتراست بالا': 'High contrast', 'کاهش حرکت': 'Reduce motion', 'داده‌ی شخصی (فقط روی همین دستگاه)': 'Personal data (on this device only)',
    'خروجی JSON': 'Export JSON', 'ورود JSON': 'Import JSON', 'پاک‌کردن تاریخچه': 'Clear history', 'پاک‌کردن همه': 'Clear all', 'همه‌ی داده‌ی شخصی (خانه، کار، علاقه‌مندی‌ها، تاریخچه) پاک شود؟': 'Delete all personal data (home, work, favourites, history)?',
    'نقشه‌ی مترو و حمل‌ونقل عمومی': 'Metro and public transport map', 'ابزارها و تنظیمات': 'Tools & settings', 'قطب‌نما': 'Compass', 'دنبال کردن سفر': 'Follow trip', 'چرخش خودکار': 'Auto rotate', 'دکمه': 'Button',
    'وارد کردن فایل JSON': 'Import JSON file', 'بارگذاری داده‌ی خطوط BRT و اتوبوس (JSON)': 'Load BRT & bus line data (JSON)',
    'تراکم تخمینی: ایستگاه‌ها، توقف‌گاه‌ها، مکان‌ها و ساختمان‌های کل نقشه × الگوی ساعتی (نه داده‌ی زنده)': 'Estimated density: stations, stops, places and buildings across the whole map × hourly pattern (not live data)',
    'اینترنت قطع است. مسیریابی بین ایستگاه‌ها کار می‌کند؛ نقشه فقط در محدوده‌ی ذخیره‌شده‌ی آفلاین نمایش داده می‌شود و جست‌وجوی آدرس ممکن نیست.': 'You are offline. Routing between stations still works; the map only shows the area saved offline, and address search is unavailable.',
    'سه راه': '3-Way Jct.', 'چهار راه': 'Crossroad', 'پس از': 'In', 'دقت': 'Accuracy', 'نقشه‌ی آفلاین': 'Offline map', 'آیت الله': 'Ayatollah', 'پمپ بنزین': 'Gas Station', 'آتش نشانی': 'Fire Station', 'راه آهن': 'Railway Station', 'تره بار': 'Produce Market', 'آموزش و پرورش': 'Education Dept.', 'مترو': 'Metro'
  };
  Object.keys(PH2).forEach(function (k) { PH[k] = PH2[k]; });

  var PHK = null, PHM = {}, ST = [], STK = null;
  /* واژه‌نامه‌ی نام‌های جای‌ها (ایستگاه‌های اتوبوس/BRT): کلمه‌های پرتکرار. کلمه‌ای که این‌جا نباشد با آوانویسی قاعده‌مند نوشته می‌شود. */
  var W = {
    'شهید': 'Shahid', 'شهدای': 'Shohada', 'شهدا': 'Shohada', 'میدان': 'Sq.', 'پایانه': 'Terminal', 'مدرسه': 'School', 'آباد': 'Abad', 'شهرک': 'Town', 'مسجد': 'Mosque', 'امام': 'Imam', 'پارک': 'Park', 'راه': 'Road', 'پل': 'Bridge',
    'متری': 'Metri', 'دانشگاه': 'University', 'ولیعصر': 'Valiasr', 'چهارراه': 'Crossroad', 'آزادی': 'Azadi', 'بیمارستان': 'Hospital', 'صنعت': 'Sanat', 'ع': '(AS)', 'عج': '(AJ)', 'س': '(AS)', 'م': 'Sq.', 'بوستان': 'Park',
    'مجتمع': 'Complex', 'خیابان': 'St.', 'بانک': 'Bank', 'شهرداری': 'Municipality', 'فلکه': 'Circle', 'بهشتی': 'Beheshti', 'خمینی': 'Khomeini', 'صادقیه': 'Sadeghieh', 'آیت': 'Ayat.', 'خاوران': 'Khavaran', 'رسالت': 'Resalat',
    'انقلاب': 'Enghelab', 'پمپ': 'Pump', 'درمانگاه': 'Clinic', 'تره': 'Produce', 'بار': 'Market', 'مطهری': 'Motahhari', 'تیر': 'Tir', 'ابتدای': 'Start of', 'انتهای': 'End of', 'گلستان': 'Golestan', 'طالقانی': 'Taleghani',
    'شهر': 'City', 'اسلامی': 'Eslami', 'الله': 'Allah', 'مخابرات': 'Telecom', 'علی': 'Ali', 'شاهد': 'Shahed', 'حسین': 'Hossein', 'ورزشگاه': 'Stadium', 'ایران': 'Iran', 'معلم': 'Moallem', 'بهارستان': 'Baharestan', 'آب': 'Water',
    'کوثر': 'Kowsar', 'سید': 'Seyed', 'بنزین': 'Gasoline', 'شریعتی': 'Shariati', 'فیاض': 'Fayyaz', 'بخش': 'Section', 'سازمان': 'Organization', 'باغ': 'Garden', 'محلاتی': 'Mahallati', 'آزادگان': 'Azadegan', 'علم': 'Elm', 'یاس': 'Yas',
    'ره': 'Rah', 'لاله': 'Laleh', 'هنرستان': 'Technical School', 'قائم': 'Ghaem', 'والفجر': 'Valfajr', 'بلوار': 'Blvd.', 'داروخانه': 'Pharmacy', 'کلانتری': 'Police Station', 'جمهوری': 'Jomhouri', 'دانش': 'Danesh', 'کوهسار': 'Kouhsar',
    'نو': 'Nou', 'باقری': 'Bagheri', 'دولت': 'Dowlat', 'بهمن': 'Bahman', 'بروجردی': 'Borujerdi', 'قدس': 'Quds', 'ابوذر': 'Abuzar', 'ونک': 'Vanak', 'بنفشه': 'Banafsheh', 'آهن': 'Ahan', 'شهرری': 'Shahr-e Rey', 'کوی': 'Kuy',
    'دانشکده': 'Faculty', 'فرهنگ': 'Farhang', 'افشار': 'Afshar', 'بهار': 'Bahar', 'تهران': 'Tehran', 'امامزاده': 'Imamzadeh', 'بازار': 'Bazaar', 'نور': 'Noor', 'فروشگاه': 'Store', 'لویزان': 'Lavizan', 'جنت': 'Jannat', 'گاز': 'Gas',
    'شمیران': 'Shemiran', 'شیخ': 'Sheikh', 'دکتر': 'Dr.', 'خانی': 'Khani', 'کوچه': 'Alley', 'عباسی': 'Abbasi', 'فاز': 'Phase', 'بوتان': 'Butane', 'آتش': 'Fire', 'نشانی': 'Station', 'حسینی': 'Hosseini', 'معین': 'Moein',
    'هاشمی': 'Hashemi', 'بهشت': 'Behesht', 'صاحب': 'Saheb', 'شکوفه': 'Shokoufeh', 'الغدیر': 'Al-Ghadir', 'تهرانپارس': 'Tehranpars', 'اسلام': 'Islam', 'شهران': 'Shahran', 'زاده': 'Zadeh', 'یافت': 'Yaft', 'سبلان': 'Sabalan',
    'کاوه': 'Kaveh', 'فردوسی': 'Ferdowsi', 'البرز': 'Alborz', 'خانه': 'House', 'شوش': 'Shush', 'امیر': 'Amir', 'شهریور': 'Shahrivar', 'آفتاب': 'Aftab', 'نصر': 'Nasr', 'زمزم': 'Zamzam', 'نعمت': 'Nemat', 'شقایق': 'Shaghayegh',
    'استاد': 'Ostad', 'استقلال': 'Esteghlal', 'بهاران': 'Baharan', 'بعثت': 'Besat', 'الزمان': 'Al-Zaman', 'مسکن': 'Maskan', 'خراسان': 'Khorasan', 'بیمه': 'Insurance', 'فرهنگیان': 'Farhangian', 'کرمان': 'Kerman', 'همت': 'Hemmat',
    'مولوی': 'Molavi', 'توحید': 'Tohid', 'پارس': 'Pars', 'صدف': 'Sadaf', 'فرهنگسرای': 'Cultural Center', 'بسیج': 'Basij', 'گل': 'Gol', 'کاج': 'Kaj', 'بوعلی': 'Bu Ali', 'آذربایجان': 'Azarbaijan', 'سپاه': 'Sepah', 'پور': 'Pour',
    'چمران': 'Chamran', 'خلیج': 'Gulf', 'رجایی': 'Rajaei', 'حسینیه': 'Hosseiniyeh', 'پیام': 'Payam', 'آبان': 'Aban', 'باشگاه': 'Club', 'مختاری': 'Mokhtari', 'حر': 'Horr', 'خودرو': 'Khodro', 'دروازه': 'Gate', 'ظفر': 'Zafar',
    'فردوس': 'Ferdows', 'ارم': 'Eram', 'برج': 'Tower', 'حسن': 'Hassan', 'گلها': 'Golha', 'علوم': 'Oloom', 'سازی': 'Sazi', 'شریف': 'Sharif', 'مدیریت': 'Management', 'تجریش': 'Tajrish', 'ولایت': 'Velayat', 'برق': 'Electric',
    'ابریشم': 'Abrisham', 'دریا': 'Darya', 'سر': 'Sar', 'یادگار': 'Yadegar', 'پادگان': 'Barracks', 'ملت': 'Mellat', 'مهر': 'Mehr', 'شهروند': 'Shahrvand', 'خیام': 'Khayyam', 'درختی': 'Derakhti', 'ائمه': 'Imams', 'اطهار': 'Athar',
    'مدرس': 'Modarres', 'زرین': 'Zarrin', 'رازی': 'Razi', 'وصال': 'Vesal', 'بیهقی': 'Beyhaghi', 'رضوان': 'Rezvan', 'سبز': 'Sabz', 'دوراهی': 'Fork', 'شمشیری': 'Shamshiri', 'الوند': 'Alvand', 'پیچ': 'Bend', 'موزه': 'Museum',
    'سروری': 'Sarvari', 'دریاچه': 'Lake', 'وردآورد': 'Vardavard', 'ملک': 'Malek', 'جوادیه': 'Javadieh', 'جوانمرد': 'Javanmard', 'آسیاب': 'Asiab', 'تختی': 'Takhti', 'آموزش': 'Education', 'پرورش': 'Training', 'کمربندی': 'Ring Road',
    'فروردین': 'Farvardin', 'منوچهری': 'Manouchehri', 'پیروزی': 'Piruzi', 'لشگر': 'Lashkar', 'خاقانی': 'Khaghani', 'مفتح': 'Mofatteh', 'گلشن': 'Golshan', 'فلسطین': 'Palestine', 'ابوریحان': 'Abu Reyhan', 'فارس': 'Fars',
    'درب': 'Gate', 'صالحی': 'Salehi', 'شرکت': 'Company', 'خندان': 'Khandan', 'قصر': 'Ghasr', 'مخبر': 'Mokhber', 'دبیرستان': 'High School', 'میرداماد': 'Mirdamad', 'پست': 'Post', 'سرسبز': 'Sarsabz', 'مجیدیه': 'Majidieh',
    'اشراق': 'Eshragh', 'المهدی': 'Al-Mahdi', 'حقانی': 'Haghani', 'معصوم': 'Masoum', 'سهیل': 'Soheil', 'قپان': 'Ghapan', 'سعدی': 'Saadi', 'وحدت': 'Vahdat', 'فرجام': 'Farjam', 'دیباجی': 'Dibaji', 'گذرنامه': 'Passport',
    'کارخانه': 'Factory', 'چیتگر': 'Chitgar', 'معدن': 'Mine', 'رباط': 'Robat', 'کریم': 'Karim', 'جنگل': 'Forest', 'کانون': 'Center', 'فجر': 'Fajr', 'مصلی': 'Mosalla', 'خاور': 'Khavar', 'کارون': 'Karun', 'خوش': 'Khosh',
    'دامپزشکی': 'Veterinary', 'کارگر': 'Kargar', 'ویلا': 'Villa', 'هوایی': 'Air', 'الشهدا': 'Al-Shohada', 'شیرازی': 'Shirazi', 'الزهرا': 'Al-Zahra', 'کیانشهر': 'Kianshahr', 'هلال': 'Crescent', 'احمر': 'Red', 'رضویه': 'Razavieh',
    'گمنام': 'Unknown', 'گلچین': 'Golchin', 'اندیشه': 'Andisheh', 'سپه': 'Sepah', 'قزوین': 'Qazvin', 'وحیدیه': 'Vahidieh', 'شمس': 'Shams', 'کاشانی': 'Kashani', 'صبا': 'Saba', 'جهان': 'Jahan', 'مدنی': 'Madani', 'منیریه': 'Moniriyeh',
    'صدرا': 'Sadra', 'مرزداران': 'Marzdaran', 'ملی': 'National', 'اشرفی': 'Ashrafi', 'اصفهانی': 'Esfahani', 'ناحیه': 'District', 'مالک': 'Malek', 'اشتر': 'Ashtar', 'پناه': 'Panah', 'بختیاری': 'Bakhtiari', 'سروستان': 'Sarvestan',
    'المپیک': 'Olympic', 'نیروی': 'Force', 'امامت': 'Imamat', 'فدک': 'Fadak', 'امید': 'Omid', 'صالحین': 'Salehin', 'پرورشگاه': 'Orphanage', 'قیام': 'Qiyam', 'اتابک': 'Atabak', 'سلیمانی': 'Soleimani', 'نیلوفر': 'Niloofar',
    'فیض': 'Feyz', 'اختیاریه': 'Ekhtiariyeh', 'باقرخان': 'Bagher Khan', 'قیطریه': 'Gheytarieh', 'کنگان': 'Kangan', 'مروارید': 'Morvarid', 'تحقیقات': 'Research', 'دژبان': 'Military Police', 'قصاب': 'Butcher',
    'بهداری': 'Health Center', 'قالیشویی': 'Carpet Washery', 'عوارضی': 'Toll', 'مادر': 'Mother', 'کمیل': 'Komeil', 'پلیس': 'Police', 'رفاه': 'Refah', 'میلاد': 'Milad', 'سرو': 'Sarv', 'براری': 'Barari', 'سهروردی': 'Sohrevardi',
    'تلفنخانه': 'Telephone Exchange', 'دماوند': 'Damavand', 'جی': 'Jey', 'جیحون': 'Jayhoun', 'قصرالدشت': 'Qasr-ol-Dasht', 'حافظ': 'Hafez', 'تالار': 'Hall', 'دستواره': 'Dastvareh', 'تجارت': 'Trade', 'افق': 'Ofogh',
    'راهنمایی': 'Middle School', 'فنی': 'Technical', 'نبرد': 'Nabard', 'پاسدار': 'Pasdar', 'آهنگ': 'Ahang', 'گلزار': 'Golzar', 'انصاری': 'Ansari', 'علامه': 'Allameh', 'پاستور': 'Pasteur', 'نصرت': 'Nosrat', 'ملاصدرا': 'Mulla Sadra',
    'مریم': 'Maryam', 'عظیم': 'Azim', 'کودک': 'Child', 'احمدی': 'Ahmadi', 'رودکی': 'Rudaki', 'فتح': 'Fath', 'باهنر': 'Bahonar', 'پاسارگاد': 'Pasargad', 'رحمانی': 'Rahmani', 'سراج': 'Seraj', 'قنات': 'Qanat', 'رشید': 'Rashid',
    'سنگبری': 'Stone Cutting', 'منبع': 'Reservoir', 'آلاله': 'Alaleh', 'دهکده': 'Village', 'فیروزه': 'Firouzeh', 'رحیمی': 'Rahimi', 'بزرگراه': 'Expy.', 'دبستان': 'Elementary School', 'رهبر': 'Rahbar', 'خاورشهر': 'Khavarshahr',
    'سیمان': 'Cement', 'زاگرس': 'Zagros', 'تپه': 'Hill', 'هروی': 'Heravi', 'طاهری': 'Taheri', 'شمالی': 'North', 'جنوبی': 'South', 'شرقی': 'East', 'غربی': 'West', 'جنوب': 'South', 'شمال': 'North',
    'اول': '1st', 'دوم': '2nd', 'سوم': '3rd', 'چهارم': '4th', 'پنجم': '5th', 'ششم': '6th', 'هفتم': '7th', 'هشتم': '8th', 'نهم': '9th', 'دهم': '10th', 'یکم': '1st', 'یازدهم': '11th', 'دوازدهم': '12th', 'شانزدهم': '16th', 'هفدهم': '17th',
    'یک': '1', 'دو': '2', 'سه': '3', 'چهار': '4', 'پنج': '5', 'شش': '6', 'هفت': '7', 'هشت': '8', 'نه': '9', 'ده': '10', 'یازده': '11', 'دوازده': '12', 'سیزده': '13', 'چهارده': '14', 'پانزده': '15', 'شانزده': '16', 'هفده': '17', 'هجده': '18', 'نوزده': '19',
    'بیست': '20', 'سی': '30', 'چهل': '40', 'پنجاه': '50', 'شصت': '60', 'مترو': 'Metro', 'و': '&', 'عباس': 'Abbas', 'رضا': 'Reza', 'محمد': 'Mohammad', 'مهدی': 'Mahdi', 'ابراهیم': 'Ebrahim', 'خلیل': 'Khalil', 'یوسف': 'Yousef'
  };
  var WM = {};
  Object.keys(W).forEach(function (k) { WM[norm(k)] = W[k]; });
  /* آوانویسی قاعده‌مند (فقط برای نام‌هایی که در واژه‌نامه نیستند): مصوت کوتاه حدس زده می‌شود، پس تقریبی است. */
  var TLC = { 'ب': 'b', 'پ': 'p', 'ت': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't', 'ظ': 'z', 'غ': 'gh', 'ف': 'f', 'ق': 'gh', 'ک': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h' };
  function translit(w) {
    w = w.replace(/(.)\u0651/g, '$1$1').replace(/[\u064B-\u0652\u0640]/g, '');
    var out = '', n = w.length, i, c, p, nx, isC = function (x) { return x != null && (TLC[x] !== undefined || x === 'ع' || x === 'ئ'); }, isV = function (x) { return x === 'ا' || x === 'آ' || x === 'و' || x === 'ی'; };
    for (i = 0; i < n; i++) {
      c = w.charAt(i); p = i ? w.charAt(i - 1) : ''; nx = i < n - 1 ? w.charAt(i + 1) : '';
      if (c === 'ا' || c === 'آ' || c === 'أ' || c === 'إ') { out += 'a'; continue; }
      if (c === 'ع') { if (i === 0) { if (nx !== 'ا') out += 'a'; } else out += "'"; continue; }
      if (c === 'ئ' || c === 'ء') continue;
      if (c === 'ؤ') { out += 'o'; continue; }
      if (c === 'ة' || c === 'ۀ') { out += 'eh'; continue; }
      if (c === 'و') { out += (i === 0 || isV(p) || nx === 'ا') ? 'v' : (i === n - 1 ? 'u' : 'o'); continue; }
      if (c === 'ی') { out += (i === 0 || isV(p)) ? 'y' : 'i'; continue; }
      if (c === 'ه' && i === n - 1) { out += isV(p) ? 'h' : 'eh'; continue; }
      if (TLC[c] !== undefined) { out += TLC[c]; if (isC(nx) && i + 1 < n - 1) out += 'a'; continue; }
      out += c;
    }
    return out.charAt(0).toUpperCase() + out.slice(1);
  }
  /* هر کلمه‌ی فارسیِ باقی‌مانده: واژه‌نامه، وگرنه آوانویسی؛ تا در حالت انگلیسی خط فارسی نماند */
  var NOFB = false;   /* فقط برای تست: بدون آوانویسی، تا بشود متن‌های ترجمه‌نشده را پیدا کرد */
  function nameFallback(s) { if (NOFB) return s; return s.replace(/[\u0600-\u06FF]+/g, function (w) { return WM[w] || translit(w); }); }


  /* الگوهای جمله‌ی کامل: [regex روی متن نرمال با رقم لاتین، تابع/رشته] */
  var plural = function (n, one, many) { return n + ' ' + (+n === 1 ? one : many); };
  var VERB = { 'پیاده‌روی': 'Walk', 'دوچرخه‌سواری': 'Cycle', 'رانندگی': 'Drive' };
  var PAT = [
    [/^(\d+) ایستگاه تا (.+)$/, function (m) { return plural(m[1], 'stop', 'stops') + ' to ' + m[2]; }],
    [/^دو ایستگاه تا (.+)$/, function (m) { return 'Two stops to ' + m[1]; }],
    [/^ایستگاه بعد پیاده شوید: (.+)$/, function (m) { return 'Next stop, get off: ' + m[1]; }],
    [/^سوار (.+) شوید$/, function (m) { return 'Board ' + m[1]; }],
    [/^(پیادهروی|دوچرخهسواری|رانندگی) تا (.+)$/, function (m) { return (VERB[m[1]] || m[1]) + ' to ' + m[2]; }],
    [/^پس از ([\d.,]+) (متر|کیلومتر)$/, function (m) { return 'In ' + m[1] + (m[2] === 'متر' ? ' m' : ' km'); }],
    [/^پس از ([\d.,]+) (متر|کیلومتر) (به راست|به چپ) بپیچید$/, function (m) { return 'In ' + m[1] + (m[2] === 'متر' ? ' m' : ' km') + ', turn ' + (m[3] === 'به راست' ? 'right' : 'left'); }],
    [/^(مبدأ|مقصد): (.+)$/, function (m) { return (m[1] === 'مبدأ' ? 'Origin: ' : 'Destination: ') + m[2]; }],
    [/^نقطهی انتخابی · نزدیک (.+)$/, function (m) { return 'Selected point · near ' + m[1]; }],
    [/^نزدیک (.+)$/, function (m) { return 'Near ' + m[1]; }],
    [/^(?:از )?(?:موقعیت شما|خانه): (.+)$/, null],
    [/^به سمت (.+)$/, function (m) { return 'Towards ' + m[1]; }],
    [/^خط (\d+)$/, function (m) { return 'Line ' + m[1]; }],
    [/^اتوبوس (\d+)$/, function (m) { return 'Bus ' + m[1]; }],
    [/^اولین (\S+) · آخرین (\S+)$/, function (m) { return 'First ' + m[1] + ' · Last ' + m[2]; }],
    [/^(\d+) دقیقه و (\d+) ثانیه$/, function (m) { return m[1] + ' min ' + m[2] + ' s'; }],
    [/^ایستگاهی با «(.+)» پیدا نشد$/, function (m) { return 'No station found for \u201c' + m[1] + '\u201d'; }],
    [/^(\d+) دقیقه$/, function (m) { return m[1] + ' min'; }],
    [/^(\d+) د$/, function (m) { return m[1] + ' min'; }],
    [/^(\d+) تعویض$/, function (m) { return plural(m[1], 'transfer', 'transfers'); }],
    [/^(\d+) ایستگاه$/, function (m) { return plural(m[1], 'stop', 'stops'); }],
    [/^([\d.,]+) متر$/, function (m) { return m[1] + ' m'; }],
    [/^([\d.,]+) کیلومتر$/, function (m) { return m[1] + ' km'; }],
    [/^دقت (\d+) متر$/, function (m) { return 'Accuracy ' + m[1] + ' m'; }],
    [/^اثر زیستمحیطی \(تخمینی\): نسبت به خودروی شخصی حدود ([\d.,]+) کیلوگرم CO₂ کمتر برای ([\d.,]+) کیلومتر\.?$/, function (m) { return 'Environmental impact (estimate): about ' + m[1] + ' kg less CO₂ than a private car over ' + m[2] + ' km.'; }],
    [/^مسیر: حدود (\d+) دقیقه \(برآوردی\)$/, function (m) { return 'Route: about ' + m[1] + ' min (estimate)'; }],
    [/^مناسب (.+)$/, null],
    [/^حدود ساعت (\S+) به ایستگاه میرسید$/, function (m) { return "you'll reach the station at about " + m[1]; }]
  ];
  /* الگوهای افزوده: در {} هر متنی می‌نشیند؛ نیم‌فاصله و رقم فارسی خودکار نرمال می‌شوند */
  function tpl(src, fn) {
    var re = src.split('{}').map(function (p) { return esc(punct(latin(norm(p)))); }).join('(.+?)');
    return [new RegExp('^' + re + '$'), fn];
  }
  var BY = { ' با ماشین': ' by car', ' با دوچرخه': ' by bike', ' پیاده': ' on foot' };
  PAT.push(
    tpl('نزدیک‌ترین ایستگاه به مبدأ: {} ({}) · به مقصد: {} ({}). اگر فاصله زیاد است یا دو ایستگاه به هم وصل نیستند، حالت «ترکیبی» یا «پیاده» را امتحان کنید.', function (m) { return 'Nearest station to the origin: ' + m[1] + ' (' + m[2] + ') · to the destination: ' + m[3] + ' (' + m[4] + '). If the distance is long or the two stations are not connected, try \u201cCombined\u201d or \u201cWalk\u201d mode.'; }),
    tpl('با {} مسیری پیدا نشد', function (m) { return 'No route found with ' + m[1]; }),
    tpl(': {} دقیقه ({}) · حدود ساعت {} به ایستگاه می‌رسید', function (m) { return ': ' + m[1] + ' min (' + m[2] + ') · you will reach the station at about ' + m[3]; }),
    [/^(?:(.+?) · )?(.+?) باقیمانده · حدود (\d+) دقیقه( با ماشین| با دوچرخه| پیاده)$/, function (m) { return (m[1] ? m[1] + ' · ' : '') + m[2] + ' left · about ' + m[3] + ' min' + BY[m[4]]; }],
    [/^(.+?) · (.+?) · حدود (\d+) دقیقه پیاده( · نقطهی بعد)?$/, function (m) { return m[1] + ' · ' + m[2] + ' · about ' + m[3] + ' min walk' + (m[4] ? ' · next point' : ''); }],
    [/^(?:اکنون|در (.+?)) (کمی به چپ بپیچید|کمی به راست بپیچید|به چپ بپیچید|به راست بپیچید|تند به چپ بپیچید|تند به راست بپیچید|دور بزنید|مستقیم بروید|وارد میدان شوید)$/, function (m) { var v = PHM[m[2]] || m[2]; return m[1] ? 'In ' + m[1] + ', ' + v.charAt(0).toLowerCase() + v.slice(1) : 'Now ' + v.charAt(0).toLowerCase() + v.slice(1); }],
    tpl('تعداد کاشی‌های ذخیره‌شده: {}. با ذخیره‌ی نقشه {} (تا بزرگنمایی {}) برنامه بدون اینترنت هم کار می‌کند.', function (m) { return 'Saved tiles: ' + m[1] + '. Saving the ' + m[2] + ' map (up to zoom ' + m[3] + ') lets the app work offline too.'; }),
    tpl('در حال ذخیره: {} از {}', function (m) { return 'Saving: ' + m[1] + ' of ' + m[2]; }),
    tpl('{} ذخیره شد و آفلاین در دسترس است.', function (m) { return m[1] + ' saved and available offline.'; }),
    tpl('حجم تخمینی دانلود: حدود {} ({} کاشی؛ عدد برآوردی است). ذخیره‌شده‌ی فعلی: {} کاشی، {}. فضای آزاد دستگاه: {}.', function (m) { return 'Estimated download size: about ' + m[1] + ' (' + m[2] + ' tiles; the number is an estimate). Currently saved: ' + m[3] + ' tiles, ' + m[4] + '. Free space on device: ' + m[5] + '.'; }),
    tpl('حجم تخمینی دانلود: حدود {} ({} کاشی؛ عدد برآوردی است). ذخیره‌شده‌ی فعلی: {} کاشی، {}.', function (m) { return 'Estimated download size: about ' + m[1] + ' (' + m[2] + ' tiles; the number is an estimate). Currently saved: ' + m[3] + ' tiles, ' + m[4] + '.'; }),
    [/^BRT (\d+) · (.+?) تا (.+)$/, function (m) { return 'BRT ' + m[1] + ' · ' + m[2] + ' to ' + m[3]; }],
    [/^(\d+) ساعت و (\d+) دقیقه$/, function (m) { return m[1] + ' h ' + m[2] + ' min'; }],
    [/^(\d+) ساعت$/, function (m) { return m[1] + ' h'; }]
  );
  /* حالت فارسی: واژه‌های لاتینِ مانده در متن فارسی (برند AztA فقط وقتی داخل جمله است) */
  function persianize(s) {
    s = String(s);
    if (!/[A-Za-z]/.test(s)) return s;
    s = s.replace(/\bBRT\b/g, 'بی‌آرتی').replace(/\bGPS\b/g, 'جی‌پی‌اس').replace(/\bHTTPS\b/g, 'اچ‌تی‌تی‌پی‌اس').replace(/\bJSON\b/g, 'جیسون').replace(/CO₂/g, 'دی‌اکسید کربن').replace(/\bSafari\b/g, 'سافاری');
    if (FA.test(s) && s.trim() !== 'AztA') s = s.replace(/\bAztA\b/g, 'ازتا');
    return s;
  }

  function load() {
    if (PHK) return;
    PHK = Object.keys(PH).map(function (k) { return [punct(latin(norm(k))), PH[k]]; }).sort(function (a, b) { return b[0].length - a[0].length; });
    PHK.forEach(function (x) { PHM[x[0]] = x[1]; });
    PAT = PAT.filter(function (p) { return typeof p[1] === 'function'; });
  }
  function setStations(list) {   /* list: [[faName, enName], …] */
    ST = (list || []).filter(function (x) { return x && x[0] && x[1]; }).map(function (x) { return [punct(latin(norm(x[0]))), x[1]]; });
    ST.sort(function (a, b) { return b[0].length - a[0].length; });
    STK = null;
  }
  /* «عدد + واحد» داخل متن‌های ترکیبی (مثل «۱۱ ایستگاه · ۲۵ د») */
  var UN = '(?![\\u0600-\\u06FF])';
  function units(s) {
    return s.replace(new RegExp('(\\d+) ?دقیقه پیاده' + UN, 'g'), '$1 min walk').replace(new RegExp('(\\d+) ?کیلومتر بر ساعت' + UN, 'g'), '$1 km/h').replace(new RegExp('(\\d+) ?کیلومتر' + UN, 'g'), '$1 km')
      .replace(new RegExp('(\\d+) ?متر' + UN, 'g'), '$1 m').replace(new RegExp('(\\d+) ?دقیقه' + UN, 'g'), '$1 min').replace(new RegExp('(\\d+) ?ثانیه' + UN, 'g'), '$1 s')
      .replace(new RegExp('(\\d+) ?د' + UN, 'g'), '$1 min').replace(new RegExp('(\\d+) ?تعویض' + UN, 'g'), function (_, d) { return d + (d === '1' ? ' transfer' : ' transfers'); })
      .replace(new RegExp('(\\d+) ?ایستگاه' + UN, 'g'), function (_, d) { return d + (d === '1' ? ' stop' : ' stops'); })
      .replace(new RegExp('(\\d+) ?ساعت' + UN, 'g'), '$1 h').replace(new RegExp('(\\d+) ?مگابایت' + UN, 'g'), '$1 MB').replace(new RegExp('(\\d+) ?کاشی' + UN, 'g'), '$1 tiles')
      .replace(new RegExp('(\\d+) ?م' + UN, 'g'), '$1 m').replace(/(\d+ (?:h|min)) و (\d+ (?:min|s))/g, '$1 $2');
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var cache = {};
  function replaceFrags(s, table) {
    for (var i = 0; i < table.length; i++) {
      var k = table[i][0]; if (s.indexOf(k) < 0) continue;
      var re = cache[k] || (cache[k] = new RegExp('(^|' + PL + ')' + esc(k) + '(?=$|' + PL + ')', 'g'));
      s = s.replace(re, function (_, pre) { return pre + table[i][1]; });
      if (!FA.test(s)) break;
    }
    return s;
  }
  var fin = function (t) { return punct(t).replace(/←/g, '→'); };   /* در چینش چپ‌به‌راست جهت فلش برعکس می‌شود */
  /** ترجمه‌ی یک متن. اگر چیزی فارسی نداشته باشد همان را برمی‌گرداند. */
  function translate(input) {
    load();
    var s = String(input == null ? '' : input);
    if (!FA.test(s) && !/[۰-۹٠-٩]/.test(s)) return s;
    var lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0], core = s.trim();
    var n = punct(latin(norm(core))), out = null, i;
    if (PHM[n] != null) return lead + fin(PHM[n]) + trail;   /* تطبیق کامل عبارت (پیش از الگوها) */
    for (i = 0; i < PAT.length && out == null; i++) { var m = PAT[i][0].exec(n); if (m) out = PAT[i][1](m, n); }
    if (out != null) {   /* بخش‌های داخل الگو (نام ایستگاه‌ها و…) هم ترجمه می‌شوند */
      if (FA.test(out)) out = replaceFrags(replaceFrags(units(out), ST), PHK);
      if (FA.test(out)) out = nameFallback(out);
      return lead + fin(out) + trail;
    }
    n = replaceFrags(units(n), ST);
    if (FA.test(n)) n = replaceFrags(n, PHK);
    if (FA.test(n)) n = nameFallback(n);
    return lead + fin(n) + trail;
  }
  function hasPersian(s) { return FA.test(s) || /[۰-۹]/.test(s); }
  var api = { strict: function (t) { NOFB = true; try { return translate(t); } finally { NOFB = false; } }, persianize: persianize, translit: translit, translate: translate, setStations: setStations, digits: digits, latin: latin, norm: norm, hasPersian: hasPersian, PH: PH };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.AztaI18n = api;
})(typeof window !== 'undefined' ? window : this);
