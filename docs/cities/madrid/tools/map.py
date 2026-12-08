# Scratch: draws Madrid's placement map (map.png) from map.json (dumped by sim/dump.ts).
import json, math, sys
from PIL import Image, ImageDraw, ImageFont
base = sys.argv[1]
d = json.load(open(base + '/map.json'))
S = 0.36  # px per metre
X0, X1, Z0, Z1 = -2200, 800, -2000, 1400
W, H = int((X1 - X0) * S), int((Z1 - Z0) * S)
img = Image.new('RGB', (W, H), (235, 230, 218))
dr = ImageDraw.Draw(img)
P = lambda x, z: ((x - X0) * S, (z - Z0) * S)
g = d['grid']
for r, row in enumerate(g['rows']):
    for c, h in enumerate(row):
        x = g['x0'] + c * g['step']; z = g['z0'] + r * g['step']
        t = max(0.0, min(1.0, (h - 0) / 140))
        col = (int(205 - 60 * t), int(200 - 40 * t), int(180 - 70 * t)) if h > 1 else (120, 160, 200)
        a = P(x - 10, z - 10); b = P(x + 10, z + 10)
        dr.rectangle([a, b], fill=col)
# river between its walls
for z, toe, top, rx in d['bluff']:
    dr.rectangle([P(rx - 24, z - 10), P(rx + 24, z + 10)], fill=(110, 160, 205))
pl = lambda pts, col, w: dr.line([P(x, z) for x, z in pts], fill=col, width=w)
pl([(toe, z) for z, toe, top, rx in d['bluff']], (120, 100, 70), 1)
pl([(top, z) for z, toe, top, rx in d['bluff']], (120, 100, 70), 1)
for k, col in (('circuit', (20, 150, 170)), ('sprint', (230, 110, 20))):
    pts = d[k]['pts']
    pl([(p[0], p[1]) for p in pts], col, max(2, int(14 * S)))
font = ImageFont.load_default()
def label(x, z, s, col=(30, 30, 30), dx=4, dy=-4):
    a = P(x, z); dr.text((a[0] + dx, a[1] + dy), s, fill=col, font=font)
def box(x, z, w, dd, col, name=None, fill=None):
    dr.rectangle([P(x - w / 2, z - dd / 2), P(x + w / 2, z + dd / 2)], outline=col, fill=fill)
    if name: label(x + w / 2, z, name, col)
def ell(x, z, rx, rz, col, name=None, fill=None):
    dr.ellipse([P(x - rx, z - rz), P(x + rx, z + rz)], outline=col, fill=fill)
    if name: label(x + rx, z, name, col)
L = json.load(open(base + '/landmarks.json'))
for m in L:
    col = tuple(m.get('col', (60, 40, 90)))
    if m['shape'] == 'box': box(m['x'], m['z'], m['w'], m['d'], col, m['name'], tuple(m['fill']) if 'fill' in m else None)
    elif m['shape'] == 'ell': ell(m['x'], m['z'], m['w'] / 2, m['d'] / 2, col, m['name'], tuple(m['fill']) if 'fill' in m else None)
    elif m['shape'] == 'ring':
        a = P(m['x'], m['z']); dr.ellipse([a[0] - 6, a[1] - 6, a[0] + 6, a[1] + 6], outline=(200, 0, 160), width=3); label(m['x'], m['z'], m['name'], (200, 0, 160), 8)
    elif m['shape'] == 'ramp':
        a = P(m['x'], m['z']); dr.polygon([(a[0] - 6, a[1] - 6), (a[0] + 6, a[1] - 6), (a[0], a[1] + 7)], fill=(200, 30, 30)); label(m['x'], m['z'], m['name'], (200, 30, 30), 8)
    elif m['shape'] == 'line':
        dr.line([P(*m['a']), P(*m['b'])], fill=col, width=2); label(m['b'][0], m['b'][1], m['name'], col)
    elif m['shape'] == 'dot':
        a = P(m['x'], m['z']); dr.ellipse([a[0] - 4, a[1] - 4, a[0] + 4, a[1] + 4], fill=col); label(m['x'], m['z'], m['name'], col, 6)
# compass and scale
dr.text((10, 10), 'MADRID: Paseo Dorado (orange, sprint) + Anillo de La Caldera (teal, circuit). North up (-z). Grid 0.36 px/m', fill=(0, 0, 0), font=font)
dr.line([(10, H - 20), (10 + 500 * S, H - 20)], fill=(0, 0, 0), width=3); dr.text((10, H - 36), '500 m', fill=(0, 0, 0), font=font)
img.save(base + '/map.png')
print(W, H)
