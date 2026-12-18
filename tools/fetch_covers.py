#!/usr/bin/env python3
"""پر کردن خودکار فیلد cover در public/companion-data.json از تصویر og:image صفحه‌ی هر مورد.

اجرا (روی سیستم خودتان که اینترنت دارد):   python3 tools/fetch_covers.py
- فقط موردهایی که url دارند و cover ندارند پردازش می‌شوند؛ cover موجود دست نمی‌خورد.
- فقط آدرس تصویر ذخیره می‌شود (تصویر دانلود نمی‌شود)؛ برنامه آن را مستقیم از همان سایت نشان می‌دهد.
- آرگومان اختیاری:  --file مسیر.json   --dry  (فقط نمایش، بدون نوشتن)
"""
import json, re, sys, time, urllib.request, urllib.parse, html

OG = re.compile(r'<meta[^>]+(?:property|name)=["\']og:image["\'][^>]*>', re.I)
CT = re.compile(r'content=["\']([^"\']+)["\']', re.I)

def og_image(url, timeout=15):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (AztA cover fetcher)'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read(400_000).decode('utf-8', 'ignore')
    for m in OG.finditer(body):
        c = CT.search(m.group(0))
        if c:
            u = urllib.parse.urljoin(url, html.unescape(c.group(1)))
            if u.startswith('https://'):
                return u
    return None

def main():
    a = sys.argv[1:]
    path = a[a.index('--file') + 1] if '--file' in a else 'public/companion-data.json'
    dry = '--dry' in a
    d = json.load(open(path, encoding='utf8'))
    n = 0
    for it in d.get('items', []):
        if it.get('cover') or not it.get('url'):
            continue
        try:
            u = og_image(it['url'])
        except Exception as e:
            print('خطا', it['id'], e); continue
        print(it['id'], u or '— پیدا نشد')
        if u:
            it['cover'] = u; n += 1
        time.sleep(0.6)
    if n and not dry:
        json.dump(d, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(f'{n} جلد اضافه شد' + (' (dry)' if dry else ''))

if __name__ == '__main__':
    main()
