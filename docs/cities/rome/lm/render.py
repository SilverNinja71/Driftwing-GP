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
    if mode in ('all', 'elev'):
        a = ortho(['colo-north'], 'z', 4.2, 860, 250)
        b = ortho(['colo-south'], 'z', 4.2, 860, 250)
        c = ortho(['colo-lod1'], 'z', 2.0, 420, 140)
        d = ortho(['colo-lod2'], 'z', 2.0, 420, 140)
        e = ortho(['colo-north'], 'z', 4.2, 860, 250, night=True)
        t = Image.new('RGB', (860, 250 * 3 + 140), (235, 235, 235)); t.paste(a, (0, 0)); t.paste(b, (0, 250)); t.paste(e, (0, 500)); t.paste(c, (0, 750)); t.paste(d, (430, 750))
        t.save(f'{OUT}/colosseum-elev.png'); print('colosseum-elev')
        a = ortho(['vitt-front'], 'z', 5.0, 760, 420); b = ortho(['vitt-side'], 'z', 5.0, 760, 420); c = ortho(['vitt-lod1'], 'z', 2.2, 340, 200)
        t = Image.new('RGB', (760, 1040), (235, 235, 235)); t.paste(a, (0, 0)); t.paste(b, (0, 420)); t.paste(c, (0, 840)); t.save(f'{OUT}/vittoriano-elev.png'); print('vittoriano-elev')
        tiles = [ortho(['arch'], 'z', 14, 420, 340), ortho(['column'], 'z', 8, 140, 340), ortho(['pine'], 'z', 9, 520, 220, x0=0), ortho(['palazzi'], 'z', 9, 400, 260, x0=0), ortho(['stpeters'], 'z', 2.2, 420, 340)]
        Wt = sum(x.width for x in tiles); Ht = max(x.height for x in tiles)
        t = Image.new('RGB', (Wt, Ht), (235, 235, 235)); x = 0
        for im in tiles: t.paste(im, (x, Ht - im.height)); x += im.width
        t.save(f'{OUT}/kits-elev.png'); print('kits-elev')
        ortho(['aq-elev'], 'z', 2.6, 820, 160, ground=10).save(f'{OUT}/aqueduct-elev.png'); print('aqueduct-elev')
    W = ['terrain', 'road', 'world', 'far']
    if mode in ('all', 'views'):
        persp(W, (80.5, 16.6, 78.2), 115, 1.5, 58, 1280, 720, f'{OUT}/v-grid.png', night=False, fogd=5000)
        persp(W, (566, 22.5, 311), 114, -2.0, 72, 1280, 720, f'{OUT}/v-glide.png', night=False, fogd=5000)
        persp(W, (566, 22.5, 311), 114, -2.0, 72, 1280, 720, f'{OUT}/v-glide-night.png', night=True, fogd=5000)
        persp(W, (-30, 17.5, -40), 168, 6.0, 72, 1280, 720, f'{OUT}/v-piazza.png', night=False, fogd=5000)
        persp(W, (440, 16.4, 548), 180, 3.0, 64, 1280, 720, f'{OUT}/v-sangregorio.png', night=False, fogd=5000)
        persp(W, (-100, 20, 300), 297.4, 1.2, 26, 1280, 720, f'{OUT}/v-stpeters.png', night=False, fogd=9000)
