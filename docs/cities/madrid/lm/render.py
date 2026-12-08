# Madrid landmarks scratch: a tiny painter's-algorithm renderer for prototype previews (flat shading, sun, fog).
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw

def load(base):
    pos = np.fromfile(base + '.pos', dtype=np.float32).reshape(-1, 3, 3)
    col = np.fromfile(base + '.col', dtype=np.uint8).reshape(-1, 4)
    return pos, col

def render(bases, eye, target, fov=60, W=1280, Hh=720, out='out.png', sun=(-0.55, 0.32, 0.45), hour='golden', ortho=None, ss=2, fog=0.00045, label=None, night=False):
    pos = np.concatenate([load(b)[0] for b in bases]); col = np.concatenate([load(b)[1] for b in bases])
    eye = np.array(eye, float); target = np.array(target, float)
    f = target - eye; f /= np.linalg.norm(f)
    up = np.array([0, 1, 0.0]); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f)
    W2, H2 = W * ss, Hh * ss
    rel = pos - eye
    cx = rel @ r; cy = rel @ u; cz = rel @ f
    if ortho:
        sc = W2 / ortho
        px = W2 / 2 + cx * sc; py = H2 / 2 - cy * sc
        keep = np.ones(len(pos), bool)
    else:
        fl = (H2 / 2) / math.tan(math.radians(fov) / 2)
        keep = (cz > 0.5).all(axis=1)
        czc = np.maximum(cz, 0.5)
        px = W2 / 2 + cx / czc * fl; py = H2 / 2 - cy / czc * fl
    # normals and shading
    n = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
    nl = np.linalg.norm(n, axis=1, keepdims=True); nl[nl == 0] = 1; n = n / nl
    view = pos.mean(axis=1) - eye
    flip = (n * view).sum(axis=1) > 0
    n[flip] *= -1
    sund = np.array(sun, float); sund /= np.linalg.norm(sund)
    lam = np.clip(n @ sund, 0, 1)
    sky = np.clip(n[:, 1] * 0.5 + 0.5, 0, 1)
    base = col[:, :3].astype(float) / 255.0
    base = base ** 2.2
    if night:
        light = 0.05 + 0.06 * sky[:, None] + lam[:, None] * np.array([0.15, 0.18, 0.3])
    else:
        light = lam[:, None] * np.array([1.35, 1.12, 0.86]) + sky[:, None] * np.array([0.30, 0.34, 0.42]) + 0.08
    shade = base * light
    flag = col[:, 3]
    # glass: darker, reflects a warm/blue sky gradient by facing
    gl = flag == 1
    refl = np.where(n[:, 1:2] > 0.3, np.array([0.45, 0.55, 0.7]), np.array([0.55, 0.45, 0.38]))
    shade[gl] = base[gl] * light[gl] * 0.5 + refl[gl] * (0.35 + 0.4 * lam[gl, None]) * (0.25 if night else 1)
    em = flag == 2
    shade[em] = base[em] * (2.2 if night else 1.15)
    cr = flag == 3
    if cr.any():
        rng = np.random.default_rng(3)
        speck = rng.random(cr.sum())
        palette = np.array([[0.75, 0.3, 0.2], [0.85, 0.6, 0.2], [0.15, 0.5, 0.5], [0.9, 0.88, 0.8], [0.2, 0.22, 0.3]]) ** 2.2
        pick = palette[(speck * 5).astype(int) % 5]
        shade[cr] = (0.5 * base[cr] + 0.5 * pick) * light[cr]
    if night:
        lit = (flag == 1)
        shade[lit] = shade[lit] + np.array([0.25, 0.16, 0.06]) * (np.random.default_rng(5).random(lit.sum())[:, None] > 0.5)
    dist = np.linalg.norm(view, axis=1)
    fogc = np.array([0.12, 0.12, 0.25]) if night else np.array([0.85, 0.72, 0.6]) ** 2.2
    fk = 1 - np.exp(-(dist * fog) ** 2)
    shade = shade * (1 - fk[:, None]) + fogc * fk[:, None]
    rgb = np.clip(shade ** (1 / 2.2), 0, 1)
    order = np.argsort(-cz.mean(axis=1))
    img = Image.new('RGB', (W2, H2))
    d = ImageDraw.Draw(img)
    # sky gradient
    top = np.array([0.18, 0.3, 0.55]) if not night else np.array([0.02, 0.03, 0.08])
    hor = np.array([1.0, 0.72, 0.45]) if not night else np.array([0.1, 0.1, 0.22])
    for yy in range(H2):
        t = yy / H2
        c = top * (1 - t) ** 1.2 + hor * (1 - (1 - t) ** 1.2)
        d.line([(0, yy), (W2, yy)], fill=tuple(int(v * 255) for v in c))
    keepi = order[keep[order]]
    PX = px[keepi]; PY = py[keepi]; RGB = (rgb[keepi] * 255).astype(int)
    for k in range(len(keepi)):
        xs = PX[k]; ys = PY[k]
        if xs.max() < -50 or xs.min() > W2 + 50 or ys.max() < -50 or ys.min() > H2 + 50: continue
        c = tuple(RGB[k])
        d.polygon([(xs[0], ys[0]), (xs[1], ys[1]), (xs[2], ys[2])], fill=c, outline=c)
    img = img.resize((W, Hh), Image.LANCZOS)
    if label:
        ImageDraw.Draw(img).text((10, 10), label, fill=(255, 255, 255))
    img.save(out)
    print('wrote', out, len(keepi), 'tris')

if __name__ == '__main__':
    cfg = json.loads(sys.argv[1])
    render(**cfg)
