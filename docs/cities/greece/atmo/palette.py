# Palette sheet: each key's sky (zenith -> horizon, and away), fog, sun and cloud swatches, shared vs Greece.
import json
from PIL import Image, ImageDraw
k = json.load(open('keys.json'))
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
W, H = 1400, 40 + 12 * 110
img = Image.new('RGB', (W, H), (24, 24, 28)); d = ImageDraw.Draw(img)
def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def sky(x0, y0, key):
    for y in range(90):  # zenith at top, horizon at the bottom (exp(-up*4) as sky.ts)
        up = 1 - y / 89; t = 1 - pow(2.718, -up * 4)
        d.line([(x0, y0 + y), (x0 + 160, y0 + y)], fill=lerp(rgb(key['horizon']), rgb(key['zenith']), t))
        d.line([(x0 + 165, y0 + y), (x0 + 325, y0 + y)], fill=lerp(rgb(key['away']), rgb(key['zenith']), t))
    xs = x0 + 335
    for name in ['fog', 'fogSun', 'sun', 'cloudLit', 'cloudShade', 'ground', 'tint']:
        d.rectangle([xs, y0, xs + 34, y0 + 89], fill=rgb(key[name])); xs += 38
for i, (a, b) in enumerate(zip(k['SHARED'], k['GREECE'])):
    y0 = 40 + i * 110
    d.text((10, y0 + 40), f"{a['h']:>5} h", fill=(230, 230, 230))
    sky(80, y0, a); sky(740, y0, b)
    d.text((80, y0 + 92), f"shared  fogD {a['fogD']}", fill=(200, 200, 200)); d.text((740, y0 + 92), f"Greece  fogD {b['fogD']}", fill=(200, 200, 200))
d.text((80, 10), 'shared: sky to sun | sky away | fog fogSun sun cloudLit cloudShade ground tint', fill=(255, 255, 255))
d.text((740, 10), 'Greece (same order)', fill=(255, 255, 255))
img.save('palette.png'); print('palette.png', img.size)
