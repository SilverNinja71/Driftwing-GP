# Everest landmarks scratch: a painter's-algorithm preview renderer (flat shading, sun, sky, haze,
# alpha plume, glowing ice). Adapted from the Madrid team's render.py.
# usage: python3 render.py '{"bases": [...], "eye": [...], "target": [...], "fov": 40, "out": "out/x.png", "hour": "golden"}'
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw

def load(base):
    pos = np.fromfile(base + '.pos', dtype=np.float32).reshape(-1, 3, 3)
    col = np.fromfile(base + '.col', dtype=np.uint8).reshape(-1, 4)
    return pos, col

HOURS = {
    # sun direction (towards the sun), sun colour, sky ambient colour, zenith, horizon, haze
    'golden': dict(sun=(-0.913, 0.156, 0.378), sunc=(1.55, 1.05, 0.62), amb=(0.20, 0.27, 0.45),
                   zen=(0.05, 0.16, 0.42), hor=(0.74, 0.78, 0.86), haze=(0.78, 0.74, 0.74)),
    'noon':   dict(sun=(0.25, 0.80, 0.55), sunc=(1.45, 1.40, 1.32), amb=(0.22, 0.30, 0.48),
                   zen=(0.03, 0.13, 0.40), hor=(0.62, 0.76, 0.92), haze=(0.66, 0.76, 0.90)),
    'dawn':   dict(sun=(0.85, 0.10, -0.52), sunc=(1.5, 0.95, 0.6), amb=(0.16, 0.20, 0.38),
                   zen=(0.04, 0.10, 0.30), hor=(0.85, 0.70, 0.62), haze=(0.72, 0.66, 0.70)),
    'night':  dict(sun=(0.3, 0.55, 0.4), sunc=(0.22, 0.26, 0.38), amb=(0.04, 0.05, 0.10),
                   zen=(0.005, 0.01, 0.04), hor=(0.04, 0.06, 0.13), haze=(0.05, 0.07, 0.14)),
}

def render(bases, eye, target, fov=60, W=1280, Hh=720, out='out.png', hour='golden', ss=2, fog=0.00012, label=None, cave=False):
    P = [load(b) for b in bases]
    pos = np.concatenate([p[0] for p in P]); col = np.concatenate([p[1] for p in P])
    hc = HOURS[hour]
    eye = np.array(eye, float); target = np.array(target, float)
    f = target - eye; f /= np.linalg.norm(f)
    up = np.array([0, 1, 0.0]); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f)
    W2, H2 = W * ss, Hh * ss
    rel = pos - eye
    cx = rel @ r; cy = rel @ u; cz = rel @ f
    fl = (H2 / 2) / math.tan(math.radians(fov) / 2)
    keep = (cz > 0.3).all(axis=1)
    czc = np.maximum(cz, 0.3)
    px = W2 / 2 + cx / czc * fl; py = H2 / 2 - cy / czc * fl
    n = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
    nl = np.linalg.norm(n, axis=1, keepdims=True); nl[nl == 0] = 1; n = n / nl
    view = pos.mean(axis=1) - eye
    flip = (n * view).sum(axis=1) > 0
    n[flip] *= -1
    sund = np.array(hc['sun'], float); sund /= np.linalg.norm(sund)
    lam = np.clip(n @ sund, 0, 1)
    skyk = np.clip(n[:, 1] * 0.5 + 0.5, 0, 1)
    flag = col[:, 3]
    base = (col[:, :3].astype(float) / 255.0) ** 2.2
    sunc = np.array(hc['sunc']); amb = np.array(hc['amb'])
    if cave:
        sunc = sunc * 0.0; amb = np.array([0.16, 0.42, 0.55])
    light = lam[:, None] * sunc + skyk[:, None] * amb * 1.6 + 0.03
    shade = base * light
    em = flag == 2
    shade[em] = base[em] * (2.4 if hour == 'night' else 1.3)
    ice = flag == 4
    if ice.any():
        glow = np.array([0.10, 0.55, 0.70]) if cave else np.array([0.05, 0.16, 0.22])
        shade[ice] = base[ice] * light[ice] * 0.75 + glow * (0.55 + 0.45 * (1 - np.abs(n[ice, 1])))[:, None] * base[ice] * 1.6
    cr = flag == 3
    if cr.any():
        rng = np.random.default_rng(3)
        palette = np.array([[0.85, 0.2, 0.15], [0.95, 0.6, 0.1], [0.1, 0.35, 0.7], [0.9, 0.88, 0.8], [0.15, 0.55, 0.35]]) ** 2.2
        pick = palette[(rng.random(cr.sum()) * 5).astype(int) % 5]
        shade[cr] = (0.35 * base[cr] + 0.65 * pick) * light[cr]
    fl_ = flag == 1
    shade[fl_] = base[fl_] * (0.55 * light[fl_] + 0.45 * np.array(hc['sunc']) * 0.6)  # thin cloth: lit through
    dist = np.linalg.norm(view, axis=1)
    hz = np.array(hc['haze']) ** 2.2
    dens = np.where(flag == 5, fog, fog * 1.4)
    fk = 1 - np.exp(-(dist * dens) ** 2)
    if cave: fk = 1 - np.exp(-(dist * 0.006) ** 2); hz = np.array([0.08, 0.35, 0.45])
    shade = shade * (1 - fk[:, None]) + hz * fk[:, None]
    rgb = np.clip(shade ** (1 / 2.2), 0, 1)
    order = np.argsort(-cz.mean(axis=1))
    img = Image.new('RGB', (W2, H2))
    d = ImageDraw.Draw(img)
    da = ImageDraw.Draw(img, 'RGBA')
    # sky by elevation of each row's centre ray, with a glow towards the sun
    zen = np.array(hc['zen']); hor = np.array(hc['hor'])
    if cave: zen = np.array([0.02, 0.12, 0.18]); hor = np.array([0.1, 0.4, 0.5])
    for yy in range(0, H2, 2):
        ray = f * fl + u * (H2 / 2 - yy)
        ray /= np.linalg.norm(ray)
        e = max(0.0, ray[1])
        t = 1 - (1 - e) ** 3.2
        c = hor * (1 - t) + zen * t
        g = max(0.0, ray @ sund) ** 8 * 0.35
        c = np.clip(c + g * np.array([1.0, 0.7, 0.4]), 0, 1)
        d.rectangle([(0, yy), (W2, yy + 1)], fill=tuple(int(v * 255) for v in c))
    keepi = order[keep[order]]
    PX = px[keepi]; PY = py[keepi]; RGB = (rgb[keepi] * 255).astype(int); FL = flag[keepi]; A = col[keepi, 0]
    for k in range(len(keepi)):
        xs = PX[k]; ys = PY[k]
        if xs.max() < -50 or xs.min() > W2 + 50 or ys.max() < -50 or ys.min() > H2 + 50: continue
        poly = [(xs[0], ys[0]), (xs[1], ys[1]), (xs[2], ys[2])]
        if FL[k] == 6:
            a = int(A[k])
            pc = (255, 246, 240) if hour == 'golden' else (240, 244, 250)
            da.polygon(poly, fill=pc + (a,))
            continue
        c = tuple(RGB[k])
        d.polygon(poly, fill=c, outline=c)
    img = img.resize((W, Hh), Image.LANCZOS)
    if label:
        ImageDraw.Draw(img).text((10, 10), label, fill=(255, 255, 255))
    img.save(out)
    print('wrote', out, len(keepi), 'tris')

if __name__ == '__main__':
    cfg = json.loads(sys.argv[1])
    render(**cfg)
