#!/usr/bin/env python3
"""Turn a zoomed capture of a painting (the image alone, no backdrop) into a 320x200 game background.
Usage: import_zoom.py <capture.png> <room>   -> assets/bg/<room>.jpg"""
import sys, os
from PIL import Image
src, room = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); w, h = im.size
m = int(w * 0.006); im = im.crop((m, m, w - m, h - m)); w, h = im.size   # shave any rounded-corner edge
if w / h > 1.6: nw = int(h * 1.6); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
else: nh = int(w / 1.6); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
here = os.path.dirname(os.path.abspath(__file__))
im.resize((320, 200), Image.LANCZOS).save(os.path.join(here, '..', 'assets', 'bg', room + '.jpg'), quality=93)
print(room, '->', im.size)
