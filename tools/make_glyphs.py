#!/usr/bin/env python3
"""ساخت glyph PBF (SDF) برای متن‌های نقشه از همان فونت اپ، تا اسم خیابان‌ها با فونت اپ نوشته شود.
اجرا:  pip install pillow scipy numpy fonttools brotli   سپس   python3 tools/make_glyphs.py
خروجی: public/glyphs/Gramophone/<شروع>-<پایان>.pbf  (فقط بازه‌های لازم برای فارسی/لاتین/نشانه‌ها)
قالب خروجی همان قالب Mapbox/MapLibre است (اندازه‌ی ۲۴، حاشیه‌ی ۳، cutoff=0.25، radius=8)."""
import io, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src', 'fonts', 'YekanBakh-Regular.woff2')
OUT = os.path.join(ROOT, 'public', 'glyphs', 'Gramophone')
NAME = 'Gramophone'
SIZE, BUF, RADIUS, CUT, SS = 24, 3, 8.0, 0.25, 4      # SS: بزرگ‌نمایی برای دقت SDF
BASE = 23                                              # جابه‌جایی خط پایه؛ با نقشه‌ی واقعی تنظیم شده
RANGES = [(0, 255), (1536, 1791), (8192, 8447), (64256, 64511), (65024, 65279)]

def varint(n):
    out = bytearray()
    n &= (1 << 64) - 1
    while True:
        b = n & 0x7F; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); return bytes(out)
def zig(n): return (n << 1) ^ (n >> 63)
def fld(num, wt, payload): return varint((num << 3) | wt) + payload
def ld(num, data): return fld(num, 2, varint(len(data)) + data)

def main():
    f = TTFont(SRC); buf = io.BytesIO(); f.flavor = None; f.save(buf)
    tmp = os.path.join('/tmp', 'gram.ttf'); open(tmp, 'wb').write(buf.getvalue())
    big = ImageFont.truetype(tmp, SIZE * SS, layout_engine=ImageFont.Layout.BASIC)
    cmap = f.getBestCmap(); os.makedirs(OUT, exist_ok=True)
    # حروف لاتین از Quicksand
    q = TTFont(os.path.join(ROOT, 'src', 'fonts', 'Quicksand-Medium.woff2')); q.flavor = None; qtmp = os.path.join('/tmp', 'quick.ttf'); q.save(qtmp)
    qbig = ImageFont.truetype(qtmp, SIZE * SS, layout_engine=ImageFont.Layout.BASIC); qmap = q.getBestCmap(); base_font = big
    for lo, hi in RANGES:
        glyphs = b''; n = 0
        for cp in range(lo, hi + 1):
            latin = cp < 0x250 and chr(cp).isalpha() and cp in qmap
            if cp not in cmap and not latin: continue
            big = qbig if latin else base_font
            adv = round(big.getlength(chr(cp)) / SS)
            bb = big.getbbox(chr(cp), anchor='ls')
            body = fld(1, 0, varint(cp))
            if bb is None or bb[2] <= bb[0] or bb[3] <= bb[1]:
                w = h = 0; left = 0; top = 0; bitmap = b''
            else:
                x0, y0 = int(np.floor(bb[0] / SS)) , int(np.floor(bb[1] / SS))
                x1, y1 = int(np.ceil(bb[2] / SS)), int(np.ceil(bb[3] / SS))
                w, h = x1 - x0, y1 - y0
                pad = BUF * SS
                im = Image.new('L', ((w + 2 * BUF) * SS, (h + 2 * BUF) * SS), 0)
                ImageDraw.Draw(im).text(((-x0 + BUF) * SS, (-y0 + BUF) * SS), chr(cp), font=big, fill=255, anchor='ls')
                a = np.asarray(im) >= 128
                d_out = edt(~a) / SS; d_in = edt(a) / SS
                sd = np.where(a, -d_in, d_out)                  # منفی داخل، مثبت بیرون
                v = 255 - 255 * (sd / RADIUS + CUT)
                v = np.clip(v, 0, 255).astype(np.uint8)
                # کاهش اندازه به پیکسل واقعی: نمونه از مرکز هر بلوک SS×SS
                v = v[SS // 2::SS, SS // 2::SS][: h + 2 * BUF, : w + 2 * BUF]
                bitmap = v.tobytes(); left = x0; top = -y0 - BASE
            body += ld(2, bitmap) if bitmap else b''
            body += fld(3, 0, varint(w)) + fld(4, 0, varint(h)) + fld(5, 0, varint(zig(left))) + fld(6, 0, varint(zig(top))) + fld(7, 0, varint(adv))
            glyphs += ld(3, body); n += 1
        stack = ld(1, NAME.encode()) + ld(2, f'{lo}-{hi}'.encode()) + glyphs
        open(os.path.join(OUT, f'{lo}-{hi}.pbf'), 'wb').write(ld(1, stack))
        print(f'{lo}-{hi}.pbf: {n} glyphs')
if __name__ == '__main__': main()
