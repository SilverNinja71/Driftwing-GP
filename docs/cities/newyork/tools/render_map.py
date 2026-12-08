# Render the New York layout maps from out/ny-geo.json and out/ny-grid.json (PIL only).
import json, math
from PIL import Image, ImageDraw, ImageFont

OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/newyork/out'
geo = json.load(open(f'{OUT}/ny-geo.json'))
grid = json.load(open(f'{OUT}/ny-grid.json'))
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

ZONE_RGB = {
    'river': (24, 50, 82), 'wharf': (78, 62, 54), 'heights': (88, 76, 62), 'brooklyn': (66, 62, 66),
    'civic': (78, 78, 86), 'lumen': (104, 58, 118), 'midtown': (76, 74, 92), 'downtown': (88, 78, 80),
    'manhattan': (68, 68, 78), 'cliffs': (52, 66, 54), 'farshore': (52, 66, 54),
}

def grid_image(grid=grid):
    nx, nz = grid['nx'], grid['nz']
    im = Image.new('RGB', (nx, nz))
    px = im.load()
    for j in range(nz):
        for i in range(nx):
            k = j * nx + i
            zname = grid['zones'][grid['zn'][k]]
            h = grid['h'][k]
            r, g, b = ZONE_RGB[zname]
            if zname == 'river':
                d = max(0.0, min(1.0, (-h) / 14))
                r, g, b = int(34 - 14 * d), int(66 - 26 * d), int(102 - 30 * d)
            else:
                s = 1 + max(-0.2, min(0.35, (h - 5) / 60))
                r, g, b = int(min(255, r * s)), int(min(255, g * s)), int(min(255, b * s))
            px[i, j] = (r, g, b)
    return im

GRID_IM = grid_image()

class Map:
    def __init__(self, x0, x1, z0, z1, ppm, g=None, gim=None):
        g = g or grid; gim = gim or GRID_IM
        self.x0, self.x1, self.z0, self.z1, self.ppm = x0, x1, z0, z1, ppm
        self.W, self.H = int((x1 - x0) * ppm), int((z1 - z0) * ppm)
        S = g['STEP']
        box = ((x0 - g['X0']) / S, (z0 - g['Z0']) / S, (x1 - g['X0']) / S, (z1 - g['Z0']) / S)
        self.img = gim.transform((self.W, self.H), Image.EXTENT, box, Image.BILINEAR).convert('RGBA')
        self.ov = Image.new('RGBA', (self.W, self.H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.ov)
    def p(self, x, z):
        return ((x - self.x0) * self.ppm, (z - self.z0) * self.ppm)
    def font(self, size, bold=False):
        return ImageFont.truetype(FB if bold else F, size)
    def text(self, x, z, s, size=12, fill=(240, 240, 240, 255), bold=False, anchor='mm', bg=True):
        f = self.font(size, bold)
        X, Y = self.p(x, z)
        if bg:
            bb = self.d.textbbox((X, Y), s, font=f, anchor=anchor)
            self.d.rectangle((bb[0] - 3, bb[1] - 2, bb[2] + 3, bb[3] + 2), fill=(10, 12, 20, 170))
        self.d.text((X, Y), s, font=f, fill=fill, anchor=anchor)
    def rect(self, cx, cz, w, d, fill, outline=None, width=1):
        a = self.p(cx - w / 2, cz - d / 2); b = self.p(cx + w / 2, cz + d / 2)
        self.d.rectangle((a[0], a[1], b[0], b[1]), fill=fill, outline=outline, width=width)
    def line(self, pts, fill, width=2, dash=None):
        P = [self.p(x, z) for x, z in pts]
        if not dash:
            self.d.line(P, fill=fill, width=width, joint='curve')
            return
        on, off = dash
        for i in range(1, len(P)):
            (ax, ay), (bx, by) = P[i - 1], P[i]
            L = math.hypot(bx - ax, by - ay)
            t = 0.0
            while t < L:
                t2 = min(L, t + on)
                self.d.line((ax + (bx - ax) * t / L, ay + (by - ay) * t / L, ax + (bx - ax) * t2 / L, ay + (by - ay) * t2 / L), fill=fill, width=width)
                t = t2 + off
    def circle(self, x, z, r_px, fill=None, outline=None, width=2):
        X, Y = self.p(x, z)
        self.d.ellipse((X - r_px, Y - r_px, X + r_px, Y + r_px), fill=fill, outline=outline, width=width)
    def save(self, path):
        out = Image.alpha_composite(self.img, self.ov).convert('RGB')
        out.save(path)

KIND_RGB = {
    'hero': (255, 214, 102, 230), 'landmark': (230, 190, 140, 210), 'bridge': (190, 180, 170, 220), 'rail': (90, 170, 120, 220),
    'district': (150, 150, 165, 120), 'prop': (200, 200, 120, 200), 'crowd': (255, 120, 160, 230), 'water': (80, 140, 220, 200), 'horizon': (170, 170, 200, 120),
}
ROUTE_RGB = {'ny-rainlight': (255, 150, 40, 235), 'ny-lumen': (70, 210, 235, 235)}

def draw_places(m, labels=True, size=11, skip=()):
    for pl in grid['PLACES']:
        if pl['id'] in skip: continue
        if pl['kind'] in ('district', 'horizon'):
            m.rect(pl['x'], pl['z'], pl['w'], pl['d'], fill=KIND_RGB[pl['kind']][:3] + (60,), outline=KIND_RGB[pl['kind']], width=1)
    for pl in grid['PLACES']:
        if pl['id'] in skip or pl['kind'] in ('district', 'horizon'): continue
        m.rect(pl['x'], pl['z'], pl['w'], pl['d'], fill=KIND_RGB[pl['kind']], outline=(20, 20, 20, 255), width=1)

def draw_el(m):
    EL = grid['EL']
    for cx in EL['colX']:
        m.line([(cx, EL['z0']), (cx, EL['z1'])], fill=(80, 200, 130, 200), width=2, dash=(6, 4))
    m.line([(EL['x'], EL['z0']), (EL['x'], EL['z1'])], fill=(60, 150, 100, 160), width=max(2, int(EL['deckW'] * m.ppm * 0.6)))

def draw_granite(m):
    G = grid['GRANITE']
    ax0, ax1 = G['anchorX']
    for zc in G['cablePlanes']:
        m.line([(ax0, zc), (G['towerX'][0], zc), (G['towerX'][1], zc), (ax1, zc)], fill=(230, 230, 240, 220), width=1)

def draw_route(m, rid, width_scale=1.0, under_first=True):
    g = geo[rid]
    s = g['samples']
    col = ROUTE_RGB[rid]
    # run-off (grey), then ground road, then bridge decks on top
    run = [(a[0], a[1]) for a in s if a[5] == 0]
    if run: m.line(run, fill=(150, 150, 150, 200), width=max(2, int(2 * 6.5 * m.ppm * width_scale)))
    race = [a for a in s if a[5] == 1]
    def seg(pred, fill, w_extra=0):
        cur = []
        for a in race:
            if pred(a): cur.append(a)
            else:
                if len(cur) > 1: m.line([(b[0], b[1]) for b in cur], fill=fill, width=max(2, int(2 * cur[len(cur)//2][3] * m.ppm * width_scale) + w_extra))
                cur = []
        if len(cur) > 1: m.line([(b[0], b[1]) for b in cur], fill=fill, width=max(2, int(2 * cur[len(cur)//2][3] * m.ppm * width_scale) + w_extra))
    seg(lambda a: a[4] == 0, col)
    seg(lambda a: a[4] != 0, (20, 20, 20, 255), 4)
    seg(lambda a: a[4] != 0, col[:3] + (255,))
    if g['closed']:
        m.line([(race[-1][0], race[-1][1]), (race[0][0], race[0][1])], fill=col, width=max(2, int(2 * race[0][3] * m.ppm * width_scale)))

def sample_at(rid, s_m):
    g = geo[rid]
    i = int(round(s_m / 4))  # samples exported every 2nd (4 m)
    i = max(0, min(len(g['samples']) - 1, i))
    return g['samples'][i]

def draw_zones(m, rid):
    g = geo[rid]
    z = g['zones']
    for dz in z['driftZones']:
        pts = [(a[0], a[1]) for k, a in enumerate(g['samples']) if dz['from'] <= k * 4 <= dz['to']]
        if len(pts) > 1: m.line(pts, fill=(120, 255, 120, 150), width=max(3, int(2 * 10 * m.ppm)))
    for sb in z['sideBarriers']:
        if sb['kind'] != 'none': continue
        pts = []
        for k, a in enumerate(g['samples']):
            if sb['from'] <= k * 4 <= sb['to'] and k + 1 < len(g['samples']):
                b = g['samples'][k + 1]
                dx, dz2 = b[0] - a[0], b[1] - a[1]
                L = math.hypot(dx, dz2) or 1
                rx, rz = -dz2 / L, dx / L
                off = (a[3] + 2.0) * sb['side']
                pts.append((a[0] + rx * off, a[1] + rz * off))
        if len(pts) > 1: m.line(pts, fill=(255, 60, 60, 255), width=3, dash=(8, 5))

def draw_gates(m, rid, label=True):
    g = geo[rid]
    for gt in g['gates']:
        (x0, y0, z0), (x1, y1, z1) = gt['start'], gt['target']
        m.line([(x0, z0), (x1, z1)], fill=(255, 255, 255, 255), width=2, dash=(10, 6))
        m.circle(x0, z0, 6, fill=(255, 255, 255, 255))
        m.circle(x1, z1, 7, outline=(255, 255, 255, 255), width=3)
    for r in g['rings']:
        m.circle(r['centre'][0], r['centre'][2], max(5, r['radius'] * m.ppm * 1.6), outline=(255, 80, 230, 255), width=3)
    for rp in g['ramps']:
        x, y, z = rp['lip']
        h = rp['heading']
        fx, fz = math.sin(h), math.cos(h)
        rx, rz = -fz, fx
        L, Wd = rp['length'], max(rp['width'], 6)
        a = (x - fx * L - rx * Wd / 2, z - fz * L - rz * Wd / 2)
        b = (x - fx * L + rx * Wd / 2, z - fz * L + rz * Wd / 2)
        m.d.polygon([m.p(*a), m.p(*b), m.p(x, z)], fill=(255, 230, 0, 255), outline=(30, 30, 30, 255))

def start_finish(m, rid):
    g = geo[rid]
    s = g['samples']
    if g['closed']:
        a = s[0]; m.circle(a[0], a[1], 7, fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
    else:
        a = sample_at(rid, g['startIndex']); m.circle(a[0], a[1], 7, fill=(80, 255, 80, 255), outline=(0, 0, 0, 255))
        b = sample_at(rid, g['finishIndex']); m.circle(b[0], b[1], 7, fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))

def legend(m, items, x=10, y=10, size=12):
    f = m.font(size)
    h = 18 * len(items) + 12
    m.d.rectangle((x, y, x + 330, y + h), fill=(10, 12, 20, 210), outline=(200, 200, 200, 200))
    for k, (col, txt, shape) in enumerate(items):
        Y = y + 10 + k * 18
        if shape == 'line': m.d.line((x + 10, Y + 6, x + 40, Y + 6), fill=col, width=5)
        elif shape == 'dash': m.d.line((x + 10, Y + 6, x + 20, Y + 6), fill=col, width=3); m.d.line((x + 28, Y + 6, x + 40, Y + 6), fill=col, width=3)
        elif shape == 'circle': m.d.ellipse((x + 18, Y, x + 30, Y + 12), outline=col, width=3)
        elif shape == 'dot': m.d.ellipse((x + 19, Y + 1, x + 29, Y + 11), fill=col)
        elif shape == 'tri': m.d.polygon([(x + 14, Y + 11), (x + 36, Y + 11), (x + 36, Y)], fill=col)
        else: m.d.rectangle((x + 14, Y, x + 36, Y + 12), fill=col)
        m.d.text((x + 50, Y + 6), txt, font=f, fill=(235, 235, 235, 255), anchor='lm')

def north_scale(m, x, y, metres=200):
    f = m.font(13, True)
    m.d.polygon([(x, y - 30), (x - 9, y - 5), (x + 9, y - 5)], fill=(240, 240, 240, 255))
    m.d.text((x, y + 5), 'N', font=f, fill=(240, 240, 240, 255), anchor='mt')
    L = metres * m.ppm
    m.d.rectangle((x + 30, y - 12, x + 30 + L, y - 6), fill=(240, 240, 240, 255))
    m.d.text((x + 30 + L / 2, y), f'{metres} m', font=m.font(12), fill=(240, 240, 240, 255), anchor='mt')

# ================================================================ map 1: the race area
m = Map(-1120, 1000, -640, 780, 0.75)
draw_places(m)
draw_el(m)
draw_granite(m)
draw_route(m, 'ny-lumen')
draw_route(m, 'ny-rainlight')
for rid in ('ny-lumen', 'ny-rainlight'):
    draw_zones(m, rid); draw_gates(m, rid); start_finish(m, rid)
G = grid['GRANITE']
for tx in G['towerX']:
    m.rect(tx, 0, G['towerFoot']['alongX'], G['towerFoot']['acrossZ'], fill=(255, 214, 102, 255), outline=(0, 0, 0, 255), width=2)
L = [
    (-560, -480, 'ROPEWALK WHARF'), (430, -505, 'Ropewalk Street (start straight)'), (205, -400, 'Wharf Road'), (330, -205, 'Ferry Slip'),
    (400, -300, 'Terminal Loop'), (205, 60, 'the Quay (no rail)'), (350, 120, 'Dock Street / the Jog'), (620, 180, 'Gowan Canal bascule'),
    (560, 120, 'Gowan Canal'), (860, 200, 'Anchorage Road'), (760, 60, 'Anchorage Curve'), (0, -30, 'GRANITE BRIDGE (deck 27-30 m)'),
    (0, 120, 'the river'), (-640, 560, 'Iron Avenue under the El'), (-620, -170, 'Cannon Street (under the El)'), (-860, 0, 'LUMEN SQUARE'),
    (-1050, 200, 'Lantern Ave'), (-820, 290, 'Clock Street'), (-430, 670, 'Pier Street'), (-215, 540, 'River Drive (no rail)'),
    (-300, 230, 'the Flyover'), (-470, -30, 'Manhattan approach'), (-560, 30, 'LUMEN LEAP'), (420, 620, 'THE HEIGHTS (bluff +15 m)'),
    (300, -580, 'ORBELLA SUGAR'), (-1035, 360, 'Clockworks'), (-690, -60, 'Lumen Gate'), (-440, 180, 'Courthouse'),
]
for x, z, s in L: m.text(x, z, s, size=12, bold=s.isupper())
legend(m, [
    (ROUTE_RGB['ny-rainlight'], 'Rainlight Run (sprint, 3.63 km)', 'line'),
    (ROUTE_RGB['ny-lumen'], 'Lumen Loop (circuit, 2.80 km)', 'line'),
    ((20, 20, 20, 255), 'black edge = bridge / viaduct deck', 'line'),
    ((255, 255, 255, 255), 'wing gate glide: lip (dot) to landing (ring)', 'dash'),
    ((255, 230, 0, 255), 'ramp (Bascule, Tow flatbed, Steam plates)', 'tri'),
    ((255, 80, 230, 255), 'glowing ring (Slip, Lumen, Steam)', 'circle'),
    ((120, 255, 120, 150), 'drift zone', 'line'),
    ((255, 60, 60, 255), 'no rail, no wall: river side (danger)', 'dash'),
    ((80, 200, 130, 200), 'the El (Iron Avenue line), column rows', 'dash'),
    ((80, 255, 80, 255), 'sprint start line', 'dot'),
    ((255, 255, 255, 255), 'finish line / circuit start-finish', 'dot'),
    ((255, 120, 160, 230), 'spectator group', 'box'),
    ((255, 214, 102, 230), 'hero landmark', 'box'),
], x=10, y=10)
north_scale(m, m.W - 260, m.H - 30, 200)
m.save(f'{OUT}/map-routes.png')

# ================================================================ map 2: the city and its horizons
m2 = Map(-1950, 1650, -1950, 1400, 0.28)
draw_places(m2)
draw_el(m2)
draw_granite(m2)
draw_route(m2, 'ny-lumen', 1.6)
draw_route(m2, 'ny-rainlight', 1.6)
for tx in G['towerX']:
    m2.rect(tx, 0, 30, 50, fill=(255, 214, 102, 255), outline=(0, 0, 0, 255), width=1)
# sightlines: outlined wedges, faint fill, a label at the far end
def wedge(m, x, z, heading_deg, half_deg, length, col, label=None, lab_at=0.92):
    h = math.radians(heading_deg)
    a1, a2 = h - math.radians(half_deg), h + math.radians(half_deg)
    A = m.p(x, z)
    B = m.p(x + math.sin(a1) * length, z + math.cos(a1) * length)
    C = m.p(x + math.sin(a2) * length, z + math.cos(a2) * length)
    m.d.polygon([A, B, C], fill=col[:3] + (22,))
    m.d.line([A, B], fill=col[:3] + (220,), width=2); m.d.line([A, C], fill=col[:3] + (220,), width=2)
    m.d.line([A, (A[0] + (B[0] + C[0] - 2 * A[0]) / 2, A[1] + (B[1] + C[1] - 2 * A[1]) / 2)], fill=col[:3] + (150,), width=1)
    if label:
        lx, lz = x + math.sin(h) * length * lab_at, z + math.cos(h) * length * lab_at
        m.text(lx, lz, label, size=11, fill=col[:3] + (255,))
# heading convention: 0 = south (+z), -90 = west, 90 = east, 180 = north
wedge(m2, 536, -480, -90, 30, 2300, (255, 150, 40), 'grid: Aurelian 5 deg L, Lumen Gate 20 deg L', 0.5)
wedge(m2, 0, 0, -90, 3.5, 900, (255, 255, 160), 'crown: W arch frames the Lumen Gate', 0.55)
wedge(m2, -520, 0, -91, 30, 1100, (255, 80, 230), 'Lumen Leap lip', 0.8)
wedge(m2, 256, -422, -1, 30, 1300, (120, 200, 255), 'Wharf Road: E tower 5 deg R, Vela 43 deg R', 0.75)
wedge(m2, -254, 506, 180, 20, 1500, (140, 255, 170), 'River Drive: three bridges up the river', 0.8)
wedge(m2, -1000, 92, 0, 30, 1100, (255, 230, 120), 'Lantern Ave: Clockworks + Vela ahead', 0.7)
L2 = [
    (-1500, -360, 'Aurelian (Art Deco, 380 m)'), (-1100, 1060, 'Vela Tower (glass, 420 m)'), (0, -1700, 'Riveter Bridge (steel, deck 40)'),
    (-1500, -1500, 'MIDTOWN'), (-800, 820, 'DOWNTOWN'), (1300, -150, 'DOWNTOWN BROOKLYN'), (1250, 1180, 'harbour cranes'),
    (100, 700, 'the river'), (0, 1330, 'the harbour (south)'), (-860, 0, 'Lumen Sq'), (560, -530, 'sprint start'), (1100, 600, 'BROOKLYN'),
]
for x, z, s_ in L2: m2.text(x, z, s_, size=11, bold=s_.isupper())
m2.text(-1900, 1380, 'off map: W the far river and the cliffs (x -3600, 95 m); S the harbour statue (z 3200), far hills (z 4300+); N the Northgate Arch (z -3600)', size=11, anchor='lb')
north_scale(m2, m2.W - 200, m2.H - 50, 500)
m2.save(f'{OUT}/map-city.png')
print('maps written')

# ================================================================ map 3: the world and its horizons
world = json.load(open(f'{OUT}/ny-world.json'))
WORLD_IM = grid_image(world)
m3 = Map(-4600, 3600, -4400, 5400, 0.1, world, WORLD_IM)
for pl in grid['PLACES']:
    if pl['kind'] in ('hero', 'landmark', 'horizon', 'bridge'):
        w, d = max(pl['w'], 60), max(pl['d'], 60)
        m3.rect(pl['x'], pl['z'], w, d, fill=KIND_RGB[pl['kind']][:3] + (200,), outline=(0, 0, 0, 255), width=1)
draw_route(m3, 'ny-lumen', 3.0)
draw_route(m3, 'ny-rainlight', 3.0)
L3 = [
    (-3950, 300, 'WEST CLIFFS 75-95 m'), (-3200, -2400, 'the far river'), (0, 4950, 'FAR SHORE HILLS 40-70 m, lights'),
    (-900, 3330, 'harbour statue 93 m'), (0, -3720, 'Northgate Arch 95 m'), (0, -1780, 'Riveter Bridge 110 m'),
    (0, 140, 'Granite Bridge 90 m'), (-1500, -2000, 'MIDTOWN 150-330 m'), (1300, -470, 'DOWNTOWN BROOKLYN 120-220 m'),
    (2400, 1320, 'harbour cranes 80 m'), (-1100, 1120, 'Vela 420 m'), (-1500, -420, 'Aurelian 380 m'), (-800, 700, 'DOWNTOWN 100-300 m'),
    (0, 2300, 'THE HARBOUR'), (2000, -3000, 'BROOKLYN (low brick, water towers)'), (-1500, -3600, 'UPTOWN (mid-rise, park trees)'),
]
for x, z, s_ in L3: m3.text(x, z, s_, size=11, bold=s_.isupper())
m3.text(-4500, 5350, 'race area: the box around both routes (x -1120..1000, z -640..780); everything else is horizon', size=11, anchor='lb')
m3.d.rectangle((m3.p(-1120, -640)[0], m3.p(-1120, -640)[1], m3.p(1000, 780)[0], m3.p(1000, 780)[1]), outline=(255, 255, 255, 220), width=1)
north_scale(m3, m3.W - 170, m3.H - 40, 1000)
m3.save(f'{OUT}/map-world.png')
