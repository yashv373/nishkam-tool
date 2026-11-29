# python docs/validation/lec-image.py : renders the stored #244 logs, unedited, as img/lec-cases-browser.png (browser) and img/lec-cases-native.png (compare + replay)
from PIL import Image, ImageDraw, ImageFont
f = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 14); L = "docs/validation/logs/lec-244/"
def shot(out, title, lines, w):
    rows = ["$ " + title] + [l[:w] for l in lines]
    im = Image.new("RGB", (int(w * 8.2) + 24, 18 * len(rows) + 20), (24, 24, 28)); d = ImageDraw.Draw(im)
    for i, t in enumerate(rows): d.text((12, 10 + 18 * i), t, fill=(120, 200, 255) if i == 0 else (225, 225, 225), font=f)
    im.convert("P", palette=Image.ADAPTIVE, colors=16).save("docs/validation/img/" + out, optimize=True)
rd = lambda n: open(L + n, encoding="utf-8").read().splitlines()
shot("lec-cases-browser.png", "browser flow (lec-core.js, @yowasp/yosys 0.68.1207, Node): docs/validation/lec-compare.mjs build", rd("browser.txt"), 250)
shot("lec-cases-native.png", "lec-compare.mjs compare (browser | native Yosys 0.64, our models | native, PDK liberty | EQY), then lec-replay.mjs report (Icarus)", rd("compare.txt") + [""] + rd("replay.txt"), 330)
