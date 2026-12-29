#!/usr/bin/env python3
"""Tile slide thumbnails four to a sheet for a quick visual review. Usage: sheets.py <deck> <out-dir>"""
import glob
import sys

from PIL import Image

deck, out = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(f"script/thumbs/{deck}/slide-*.png"))
for start in range(0, len(files), 4):
    sheet = Image.new("RGB", (2000, 1124), "black")
    for k, name in enumerate(files[start:start + 4]):
        sheet.paste(Image.open(name).resize((1000, 562)), ((k % 2) * 1000, (k // 2) * 562))
    sheet.save(f"{out}/{deck}-sheet-{start // 4 + 1}.png")
print(len(files), "slides tiled")
