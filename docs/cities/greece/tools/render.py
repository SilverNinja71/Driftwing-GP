# Renders a dump from dump.ts as a shaded, labelled map. usage: python3 render.py prefix out.png [scale] [labels.json]
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
prefix, out = sys.argv[1], sys.argv[2]
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
meta = json.load(open(prefix + '.json'))
W, H, step, x0, z0 = meta['W'], meta['H'], meta['step'], meta['x0'], meta['z0']
h = np.fromfile(prefix + '.bin', dtype=np.float32).reshape(H, W)
# hillshade (sun from the north-west, high)
gy, gx = np.gradient(h, step)
nx, nz, ny = -gx, -gy, np.ones_like(h)
l = np.sqrt(nx**2 + ny**2 + nz**2)
sun = np.array([-0.5, 0.75, -0.45]); sun /= np.linalg.norm(sun)
shade = np.clip((nx * sun[0] + ny * sun[1] + nz * sun[2]) / l, 0, 1)
img = np.zeros((H, W, 3), np.float32)
land = h >= 0
t = np.clip(h / 120, 0, 1)
low = np.array([0.80, 0.74, 0.55]); mid = np.array([0.62, 0.62, 0.40]); high = np.array([0.86, 0.80, 0.70])
col = np.where(t[..., None] < 0.5, low + (mid - low) * (t[..., None] * 2), mid + (high - mid) * ((t[..., None] - 0.5) * 2))
steep = np.clip((np.sqrt(gx**2 + gy**2) - 0.5) / 0.6, 0, 1)[..., None]
col = col * (1 - steep) + np.array([0.45, 0.30, 0.26]) * steep
img[land] = (col * (0.45 + 0.65 * shade[..., None]))[land]
deep = np.clip(-h / 40, 0, 1)[..., None]
sea = np.array([0.25, 0.62, 0.70]) * (1 - deep) + np.array([0.06, 0.22, 0.42]) * deep
img[~land] = sea[~land]
# contours every 10 m (darker every 50 m)
for lev in range(10, 400, 10):
    m = (h >= lev)
    edge = m ^ np.roll(m, 1, 0) | m ^ np.roll(m, 1, 1)
    img[edge] *= 0.55 if lev % 50 == 0 else 0.8
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
if scale != 1.0:
    im = im.resize((int(W * scale), int(H * scale)), Image.LANCZOS)
d = ImageDraw.Draw(im)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 10)
except Exception:
    font = small = ImageFont.load_default()
P = lambda x, z: ((x - x0) / step * scale, (z - z0) / step * scale)
cols = [(30, 30, 34), (150, 20, 120), (20, 70, 160)]
for ri, r in enumerate(meta.get('routes', [])):
    S = r['samples']
    c = cols[ri % len(cols)]
    for k in range(len(S) - 1):
        if k > r['raceEnd'] and not r['closed']:
            cc = (120, 120, 120)
        else:
            cc = (200, 60, 200) if S[k][4] else c
        a, b = P(S[k][0], S[k][2]), P(S[k + 1][0], S[k + 1][2])
        wpx = max(1, int(2 * S[k][3] / step * scale))
        d.line([a, b], fill=cc, width=wpx)
    for w in r['walls']:
        d.line([P(w[0], w[1]), P(w[2], w[3])], fill=(255, 255, 255), width=1)
    for g in r['gates']:
        d.line([P(g['start'][0], g['start'][2]), P(g['target'][0], g['target'][2])], fill=(255, 140, 0), width=3)
        d.ellipse([P(g['target'][0], g['target'][2])[0] - 4, P(g['target'][0], g['target'][2])[1] - 4, P(g['target'][0], g['target'][2])[0] + 4, P(g['target'][0], g['target'][2])[1] + 4], fill=(255, 40, 40))
    si = r['startIndex']; fi = r['finishIndex']
    for idx, colr in ((si, (0, 220, 0)), (fi, (230, 0, 0))):
        x, z = S[idx][0], S[idx][2]
        px, pz = P(x, z)
        d.ellipse([px - 6, pz - 6, px + 6, pz + 6], outline=colr, width=3)
    # distance ticks every 250 m
    for k in range(0, len(S), int(250 / r['ds'])):
        px, pz = P(S[k][0], S[k][2])
        d.text((px + 6, pz - 6), f"{r['id'].split('-')[-1][0]}{int(k * r['ds'])}", fill=c, font=small)
    for m in r.get('marks', []):
        px, pz = P(m['x'], m['z'])
        d.rectangle([px - 4, pz - 4, px + 4, pz + 4], fill=(255, 220, 0), outline=(0, 0, 0))
        d.text((px + 6, pz - 14 if m['label'].startswith('ring') else pz + 2), m['label'], fill=(0, 0, 0), font=small)
if len(sys.argv) > 4:
    for lb in json.load(open(sys.argv[4])):
        px, pz = P(lb[0], lb[1])
        d.ellipse([px - 3, pz - 3, px + 3, pz + 3], fill=(255, 255, 255), outline=(0, 0, 0))
        d.text((px + 5, pz - 7), lb[2], fill=(0, 0, 0), font=font)
# grid every 500 m
for gx in range(int(math.ceil(x0 / 500) * 500), int(x0 + W * step), 500):
    px, _ = P(gx, z0); d.line([(px, 0), (px, 8)], fill=(0, 0, 0)); d.text((px + 2, 8), f"x{gx}", fill=(0, 0, 0), font=small)
for gz in range(int(math.ceil(z0 / 500) * 500), int(z0 + H * step), 500):
    _, pz = P(x0, gz); d.line([(0, pz), (8, pz)], fill=(0, 0, 0)); d.text((10, pz - 6), f"z{gz}", fill=(0, 0, 0), font=small)
im.save(out)
print('wrote', out, im.size)
