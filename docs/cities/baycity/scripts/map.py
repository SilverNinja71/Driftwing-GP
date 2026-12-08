# Renders map.json (from mapdump.ts) as a shaded top-down map, north up, 5 m per pixel.
import json, math, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'map.json'))
w, h, x0, z0, st = d['w'], d['h'], d['x0'], d['z0'], d['step']
H = d['heights']
img = Image.new('RGB', (w, h))
px = img.load()
def hh(i, j):
    i = min(max(i, 0), w - 1); j = min(max(j, 0), h - 1)
    return H[j * w + i]
for j in range(h):
    for i in range(w):
        y = hh(i, j)
        if y < 0.3:
            k = max(0.0, min(1.0, -y / 40))
            c = (int(70 - 40 * k), int(120 - 50 * k), int(160 - 40 * k))
        else:
            dx = hh(i + 1, j) - hh(i - 1, j); dz = hh(i, j + 1) - hh(i, j - 1)
            shade = max(0.55, min(1.25, 1.0 - (dx * 0.7 + dz * 0.5) / (2 * st) * 1.6))
            t = min(1.0, y / 260)
            base = (int(150 + 60 * t), int(170 + 30 * t), int(120 + 70 * t)) if y > 2 else (214, 204, 170)
            c = tuple(int(min(255, v * shade)) for v in base)
        px[i, j] = c
dr = ImageDraw.Draw(img)
# contour every 20 m
for j in range(1, h - 1):
    for i in range(1, w - 1):
        a = hh(i, j)
        if a > 0.3 and (int(a // 20) != int(hh(i + 1, j) // 20) or int(a // 20) != int(hh(i, j + 1) // 20)):
            r, g, b = px[i, j]; px[i, j] = (int(r * 0.8), int(g * 0.8), int(b * 0.8))
P = lambda x, z: ((x - x0) / st, (z - z0) / st)
col = {'lantern': (230, 120, 20), 'fogline': (200, 20, 40)}
for rid, pts in d['routes'].items():
    for k in range(len(pts) - 1):
        a, b = pts[k], pts[k + 1]
        dr.line([P(a[0], a[1]), P(b[0], b[1])], fill=(40, 40, 40) if a[3] else col[rid], width=4 if a[3] else 3)
for rid, gl in d['gates'].items():
    for g in gl:
        dr.line([P(g[0], g[1]), P(g[2], g[3])], fill=(0, 200, 230), width=2)
labels = [(-1640, -1180, 'bridge (700 m span)'), (300, -1460, 'Pelican Island'), (-1300, -2060, 'Headland Gully WG1'),
          (-1330, -440, 'the Hollow WG2'), (-1080, -1990, 'START sprint'), (-40, -585, 'FINISH sprint'), (40, -625, 'S/F circuit'),
          (300, -60, 'Hydrangea Bends'), (320, -380, 'Cable Drop'), (-680, -420, 'Lagoon Rise'), (-420, -60, 'Ridge St'), (-195, -80, 'Old Reservoir WG'), (30, -100, 'Painted Row'), (-605, -470, 'Rotunda'),
          (-470, -500, 'Lagoon'), (-650, -730, 'marina'), (-300, -630, 'drawbridge'), (-950, -560, 'Fort Hill Steps'), (700, -330, 'Tower Hill'),
          (380, 330, 'Grand Hill'), (-360, 1360, 'Twin Summits'), (130, -700, 'clock pier'), (-1640, -760, 'Brick Fort'), (300, -630, 'turntable')]
for x, z, s in labels:
    u, v = P(x, z)
    dr.rectangle([u - 2, v - 2, u + 2, v + 2], fill=(0, 0, 0))
    dr.text((u + 4, v - 6), s, fill=(0, 0, 0))
dr.text((6, 6), 'San Francisco (bay city), north up, 5 m/px. red: Fogline Run (sprint)  orange: Lantern Hill Circuit  dark: bridges  cyan: glide lines', fill=(0, 0, 0))
img.save(sys.argv[2] if len(sys.argv) > 2 else 'map.png')
print('saved')
