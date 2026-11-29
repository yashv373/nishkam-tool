# python docs/validation/make-gls-image.py : renders logs/gls-native-compare.txt (raw stdout of gls-native-compare.mjs) as img/gls-native-compare.png
from PIL import Image, ImageDraw, ImageFont
import textwrap
f = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 13)
rows = []
for l in open("docs/validation/logs/gls-native-compare.txt", encoding="utf-8").read().splitlines():
    rows += textwrap.wrap(l, 170, subsequent_indent="    ") or [""]
w = max(len(r) for r in rows)
im = Image.new("RGB", (int(w * 7.4) + 24, 17 * len(rows) + 20), (24, 24, 28)); d = ImageDraw.Draw(im)
for i, t in enumerate(rows): d.text((12, 10 + 17 * i), t, fill=(120, 200, 255) if t.startswith("==") else (225, 225, 225), font=f)
im.convert("P", palette=Image.ADAPTIVE, colors=16).save("docs/validation/img/gls-native-compare.png", optimize=True)
