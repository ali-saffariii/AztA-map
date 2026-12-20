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
    'کجا می‌روید؟': 'Where to?', 'پاک کردن': 'Clear', 'موقعیت من': 'My location', 'تنظیمات': 'Settings',
    'نمای دوربین': 'Camera view', 'از بالا': 'Top-down', 'سه‌بعدی': '3D', 'ایزومتریک': 'Isometric',
    'وسیله‌ی سفر': 'Travel mode', 'لایه‌های نقشه': 'Map layers', 'مترو': 'Metro', 'اتوبوس': 'Bus', 'مسیر کوه': 'Mountain trails',
    'فقط نقشه‌ی شهر (بدون لایه‌ها)': 'City map only (no layers)', 'نمای زمین سه‌بعدی': '3D terrain view', 'نمای شهر': 'City view', 'ورود به خیابان': 'Enter street',
    'ظاهر': 'Look', 'ابزارها': 'Tools', 'مکان‌ها': 'Places', 'سفر بین‌شهری': 'Intercity', 'دسترس‌پذیری': 'Accessibility', 'داده‌ها': 'Data',
    'سبک نقشه': 'Map style', 'شب': 'Night', 'نقشه‌ی قدیمی': 'Vintage map', 'زمین سه‌بعدی': '3D terrain', 'طبیعت و کوه': 'Nature & mountains',
    'شهر ایزومتریک (روز و شب)': 'Isometric city (day & night)', 'زمان در شهر ایزومتریک': 'Time in isometric city', 'خودکار (طبق ساعت)': 'Auto (by clock)', 'روز': 'Day',
    'کیفیت زمین سه‌بعدی': '3D terrain quality', 'کم (روان)': 'Low (smooth)', 'متوسط': 'Medium', 'زیاد (با ناهمواری)': 'High (with relief)',
    'سبک زمین سه‌بعدی': '3D terrain style', 'تصویری': 'Illustrated', 'واقعی': 'Realistic',
    'موقعیت شما': 'Your location', 'برای نزدیک‌ترین ایستگاه و جهت شما.': 'Used for your nearest station and heading.', 'اجازه': 'Allow', 'بعداً': 'Later',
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
  var PHK = null, PHM = {}, ST = [], STK = null;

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

  function load() {
    if (PHK) return;
    PHK = Object.keys(PH).map(function (k) { return [latin(norm(k)), PH[k]]; }).sort(function (a, b) { return b[0].length - a[0].length; });
    PHK.forEach(function (x) { PHM[x[0]] = x[1]; });
    PAT = PAT.filter(function (p) { return typeof p[1] === 'function'; });
  }
  function setStations(list) {   /* list: [[faName, enName], …] */
    ST = (list || []).filter(function (x) { return x && x[0] && x[1]; }).map(function (x) { return [latin(norm(x[0])), x[1]]; });
    ST.sort(function (a, b) { return b[0].length - a[0].length; });
    STK = null;
  }
  /* «عدد + واحد» داخل متن‌های ترکیبی (مثل «۱۱ ایستگاه · ۲۵ د») */
  var UN = '(?![\\u0600-\\u06FF])';
  function units(s) {
    return s.replace(new RegExp('(\\d+) ?دقیقه پیاده' + UN, 'g'), '$1 min walk').replace(new RegExp('(\\d+) ?کیلومتر بر ساعت' + UN, 'g'), '$1 km/h').replace(new RegExp('(\\d+) ?کیلومتر' + UN, 'g'), '$1 km')
      .replace(new RegExp('(\\d+) ?متر' + UN, 'g'), '$1 m').replace(new RegExp('(\\d+) ?دقیقه' + UN, 'g'), '$1 min').replace(new RegExp('(\\d+) ?ثانیه' + UN, 'g'), '$1 s')
      .replace(new RegExp('(\\d+) ?د' + UN, 'g'), '$1 min').replace(new RegExp('(\\d+) ?تعویض' + UN, 'g'), function (_, d) { return d + (d === '1' ? ' transfer' : ' transfers'); })
      .replace(new RegExp('(\\d+) ?ایستگاه' + UN, 'g'), function (_, d) { return d + (d === '1' ? ' stop' : ' stops'); });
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
    var n = latin(norm(core)), out = null, i;
    for (i = 0; i < PAT.length && out == null; i++) { var m = PAT[i][0].exec(n); if (m) out = PAT[i][1](m, n); }
    if (out == null && PHM[n] != null) return lead + fin(PHM[n]) + trail;   /* تطبیق کامل عبارت */
    if (out != null) {   /* بخش‌های داخل الگو (نام ایستگاه‌ها و…) هم ترجمه می‌شوند */
      if (FA.test(out)) out = replaceFrags(replaceFrags(units(out), ST), PHK);
      return lead + fin(out) + trail;
    }
    n = replaceFrags(units(n), ST);
    if (FA.test(n)) n = replaceFrags(n, PHK);
    return lead + fin(n) + trail;
  }
  function hasPersian(s) { return FA.test(s) || /[۰-۹]/.test(s); }
  var api = { translate: translate, setStations: setStations, digits: digits, latin: latin, norm: norm, hasPersian: hasPersian, PH: PH };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.AztaI18n = api;
})(typeof window !== 'undefined' ? window : this);
