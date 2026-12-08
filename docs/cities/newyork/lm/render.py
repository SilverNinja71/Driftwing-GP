"""New York landmarks scratch: a tiny painter's-algorithm renderer for the .pos/.col dumps (numpy + PIL).
Flags: 0 stone, 1 glass, 2 emissive, 3 metal, 4 alpha lattice (drawn as outlines)."""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'


def load(names):
    P, C = [], []
    for n in names:
        p = np.fromfile(f'{OUT}/{n}.pos', dtype=np.float32).reshape(-1, 3, 3)
        c = np.fromfile(f'{OUT}/{n}.col', dtype=np.uint8).reshape(-1, 4)
        P.append(p); C.append(c)
    return np.concatenate(P), np.concatenate(C)


def shade(P, C, light, night):
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]
    lam = np.abs(n @ light)
    up = np.abs(n[:, 1])
    base = C[:, :3].astype(np.float32)
    flag = C[:, 3]
    if night:
        k = 0.16 + 0.28 * lam[:, None] + 0.05 * up[:, None]
        col = base * k
        col[flag == 2] = np.minimum(255, base[flag == 2] * 1.25 + 30)
        g = flag == 1
        col[g] = base[g] * 0.55 + np.array([18, 22, 26])
    else:
        k = 0.42 + 0.62 * lam[:, None]
        col = base * k
        col[flag == 2] = np.minimum(255, base[flag == 2] * 1.1)
        g = flag == 1
        col[g] = base[g] * (0.6 + 0.5 * lam[g, None]) + 12
    return np.clip(col, 0, 255), flag


def draw(img, pts2, depth, col, flag, fogc=None, fogd=None):
    d = ImageDraw.Draw(img)
    order = np.argsort(-depth)
    for i in order:
        c = col[i]
        if fogc is not None:
            f = 1 - math.exp(-max(0.0, depth[i]) / fogd)
            c = c * (1 - f) + np.array(fogc) * f
        c = tuple(int(v) for v in c)
        poly = [tuple(p) for p in pts2[i]]
        if flag[i] == 4:
            d.polygon(poly, outline=c)
        else:
            d.polygon(poly, fill=c)


def sky(W, H, top, bot):
    a = np.linspace(0, 1, H)[:, None, None]
    s = np.array(top)[None, None, :] * (1 - a) + np.array(bot)[None, None, :] * a
    return Image.fromarray(np.repeat(s, W, axis=1).astype(np.uint8))


def persp(names, eye, heading, pitch, fov, W, H, out, night=True, fogd=2600.0):
    P, C = load(names)
    h, p = math.radians(heading), math.radians(pitch)
    f = np.array([math.cos(p) * math.sin(h), math.sin(p), -math.cos(p) * math.cos(h)])
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    q = P - np.array(eye)
    xc, yc, zc = q @ r, q @ u, q @ f
    keep = (zc > 2).all(axis=1)
    P, C, xc, yc, zc = P[keep], C[keep], xc[keep], yc[keep], zc[keep]
    s = (H / 2) / math.tan(math.radians(fov) / 2)
    sx = W / 2 + xc / zc * s
    sy = H / 2 - yc / zc * s
    pts = np.stack([sx, sy], axis=2)
    vis = ~(((sx < -50).all(1)) | ((sx > W + 50).all(1)) | ((sy < -50).all(1)) | ((sy > H + 50).all(1)))
    light = np.array([-0.6, 0.55, 0.3]); light /= np.linalg.norm(light)
    col, flag = shade(P[vis], C[vis], light, night)
    img = sky(W, H, (18, 24, 38) if night else (120, 150, 180), (70, 60, 70) if night else (210, 200, 190))
    fogc = (52, 50, 62) if night else (190, 190, 192)
    draw(img, pts[vis], zc[vis].mean(1), col, flag, fogc, fogd)
    img.save(out)
    print(out, int(vis.sum()), 'tris drawn')


def ortho(names, axis, scale, W, H, night=False, x0=None, ground=0.0):
    """axis 'x': look along +x (z right), 'z': look along -z (x right). Returns an image."""
    P, C = load(names)
    if axis == 'x':
        hx, hy, dep = P[..., 2], P[..., 1], P[..., 0]
    else:
        hx, hy, dep = P[..., 0], P[..., 1], -P[..., 2]
    cx = (hx.min() + hx.max()) / 2 if x0 is None else x0
    sx = W / 2 + (hx - cx) * scale
    sy = H - 30 - (hy - ground) * scale
    pts = np.stack([sx, sy], axis=2)
    light = np.array([-0.55, 0.45, 0.7]) if axis == 'z' else np.array([0.7, 0.45, -0.55])
    light /= np.linalg.norm(light)
    col, flag = shade(P, C, light, night)
    img = sky(W, H, (22, 28, 44), (64, 58, 72)) if night else sky(W, H, (150, 170, 190), (226, 222, 214))
    draw(img, pts, dep.mean(1), col, flag)
    return img


if __name__ == '__main__':
    mode = sys.argv[2] if len(sys.argv) > 2 else 'all'
    if mode in ('all', 'sheet'):
        # the hero sheet: every hero at one scale (0.9 px/m), the tower at its own larger scale
        S = 0.9
        items = [('aurelian', 'z', 'The Aurelian 380 m'), ('vela', 'z', 'Vela 420 m'), ('lumen', 'z', 'Lumen Gate tower 150 m'),
                 ('clockworks', 'z', 'Clockworks 72 m'), ('statue', 'z', 'Harbour statue 93 m'), ('tower', 'x', 'Granite tower 90 m'),
                 ('courthouse', 'z', 'Courthouse 38 m'), ('orbella', 'x', 'Orbella Sugar 46 m'), ('ferryterm', 'x', 'Ferry terminal 22 m')]
        widths = [100, 90, 60, 50, 140, 70, 70, 70, 120]
        tiles = []
        for (n, ax, label), w in zip(items, widths):
            im = ortho([n], ax, S, int(w * S * 1.6) + 40, int(440 * S) + 40, night=False)
            ImageDraw.Draw(im).text((6, 6), label, fill=(20, 20, 20))
            tiles.append(im)
        Wt = sum(t.width for t in tiles); Ht = max(t.height for t in tiles)
        sheet = Image.new('RGB', (Wt, Ht), (230, 230, 230))
        x = 0
        for t in tiles:
            sheet.paste(t, (x, Ht - t.height)); x += t.width
        sheet.save(f'{OUT}/sheet.png'); print('sheet', sheet.size)
        # the Granite tower large, day and night, through its arch (looking along the road)
        a = ortho(['tower'], 'x', 6.0, 420, 600, night=False)
        b = ortho(['tower'], 'z', 6.0, 260, 600, night=False)
        c = ortho(['tower'], 'x', 6.0, 420, 600, night=True)
        t = Image.new('RGB', (1100, 600)); t.paste(a, (0, 0)); t.paste(b, (420, 0)); t.paste(c, (680, 0)); t.save(f'{OUT}/tower.png')
        a = ortho(['aurelian'], 'z', 1.5, 300, 640, night=True); b = ortho(['vela'], 'z', 1.4, 260, 640, night=True)
        c = ortho(['lumen'], 'x', 3.4, 200, 640, night=True); d = ortho(['clockworks'], 'z', 6.5, 260, 640, night=True)
        t = Image.new('RGB', (1020, 640)); x = 0
        for im in (a, b, c, d): t.paste(im, (x, 0)); x += im.width
        t.save(f'{OUT}/heroes-night.png')
        ortho(['el'], 'z', 14.0, 520, 260, night=False).save(f'{OUT}/el.png')
        ortho(['props'], 'z', 18.0, 900, 260, night=False, x0=21).save(f'{OUT}/props.png')
        ortho(['boats'], 'z', 7.0, 900, 200, night=False, x0=45, ground=-3).save(f'{OUT}/boats.png')
    if mode in ('all', 'crown'):
        persp(['crown'], (0, 32.4, 0), -90, 2.0, 62, 1280, 720, f'{OUT}/crown-night.png', night=True)
        persp(['crown'], (0, 32.4, 0), -90, 2.0, 62, 1280, 720, f'{OUT}/crown-day.png', night=False)
        persp(['crown'], (-470, 23.4, 0), -90, 3.0, 62, 1280, 720, f'{OUT}/lip-night.png', night=True)
        persp(['crown'], (420, 26.8, 0), -90, 1.0, 62, 1280, 720, f'{OUT}/approach-night.png', night=True)
