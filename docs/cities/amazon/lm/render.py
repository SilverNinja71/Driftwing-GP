# Amazon landmarks scratch: a tiny painter's-algorithm renderer for prototype previews
# (flat shading, a sun, sky light, distance haze). Usage: python3 render.py <job.json>
# job: {"bases": [...], "eye": [x,y,z], "target": [x,y,z], "fov": 60, "out": "x.png", "W": 1280, "H": 720,
#       "sun": [x,y,z], "haze": 0.0012, "sky": [top rgb], "ortho": metres-wide or null}
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw

def load(base):
    pos = np.fromfile(base + '.pos', dtype=np.float32).reshape(-1, 3, 3)
    col = np.fromfile(base + '.col', dtype=np.uint8).reshape(-1, 4)
    return pos, col

def render(job):
    pos = np.concatenate([load(b)[0] for b in job['bases']]); col = np.concatenate([load(b)[1] for b in job['bases']])
    W, H, ss = job.get('W', 1280), job.get('H', 720), 2
    eye = np.array(job['eye'], float); tgt = np.array(job['target'], float)
    f = tgt - eye; f /= np.linalg.norm(f)
    up = np.array([0, 1.0, 0]); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f)
    W2, H2 = W * ss, H * ss
    rel = pos - eye
    cx = rel @ r; cy = rel @ u; cz = rel @ f
    ortho = job.get('ortho')
    if ortho:
        sc = W2 / ortho
        px = W2 / 2 + cx * sc; py = H2 / 2 - cy * sc
        keep = np.ones(len(pos), bool)
    else:
        fl = (H2 / 2) / math.tan(math.radians(job.get('fov', 60)) / 2)
        keep = (cz > 0.3).all(axis=1)
        czc = np.maximum(cz, 0.3)
        px = W2 / 2 + cx / czc * fl; py = H2 / 2 - cy / czc * fl
    n = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
    nl = np.linalg.norm(n, axis=1, keepdims=True); nl[nl == 0] = 1; n = n / nl
    view = pos.mean(axis=1) - eye
    flip = (n * view).sum(axis=1) > 0
    n[flip] *= -1
    sund = np.array(job.get('sun', [-0.5, 0.45, 0.35]), float); sund /= np.linalg.norm(sund)
    lam = np.clip(n @ sund, 0, 1)
    skyl = np.clip(n[:, 1] * 0.5 + 0.5, 0, 1)
    base = (col[:, :3].astype(float) / 255.0) ** 2.2
    sunc = np.array(job.get('sunCol', [1.3, 1.1, 0.85])); skyc = np.array(job.get('skyCol', [0.28, 0.34, 0.40]))
    light = lam[:, None] * sunc + skyl[:, None] * skyc + 0.06
    leaf = col[:, 3] == 1
    # foliage: light through the leaves when facing away from the sun
    back = np.clip(-(n @ sund), 0, 1)
    light[leaf] += (back[leaf, None] * 0.25) * np.array([0.7, 0.9, 0.4])
    shade = base * light
    glow = col[:, 3] == 2
    shade[glow] = base[glow] * 1.6
    dist = np.linalg.norm(view, axis=1)
    hz = 1 - np.exp(-dist * job.get('haze', 0.0012))
    hazec = np.array(job.get('hazeCol', [0.62, 0.70, 0.66])) ** 2.2
    shade = shade * (1 - hz[:, None]) + hazec * hz[:, None]
    rgb = np.clip(shade, 0, 1) ** (1 / 2.2)
    sky = job.get('sky', [[150, 190, 210], [225, 230, 215]])
    img = Image.new('RGB', (W2, H2))
    d = ImageDraw.Draw(img)
    for yy in range(H2):
        t = yy / H2
        c = tuple(int(sky[0][k] * (1 - t) + sky[1][k] * t) for k in range(3))
        d.line([(0, yy), (W2, yy)], fill=c)
    order = np.argsort(-cz.mean(axis=1))
    for i in order:
        if not keep[i]:
            continue
        pts = [(float(px[i, k]), float(py[i, k])) for k in range(3)]
        if max(p[0] for p in pts) < 0 or min(p[0] for p in pts) > W2 or max(p[1] for p in pts) < 0 or min(p[1] for p in pts) > H2:
            continue
        c = tuple(int(v * 255) for v in rgb[i])
        d.polygon(pts, fill=c)
    img = img.resize((W, H), Image.LANCZOS)
    if job.get('label'):
        ImageDraw.Draw(img).text((10, 8), job['label'], fill=(255, 255, 255))
    img.save(job['out'])
    print('wrote', job['out'], len(pos), 'triangles')

if __name__ == '__main__':
    for j in json.load(open(sys.argv[1])):
        render(j)
