# Pairwise footprint overlaps between Rome's landmarks (LAYOUT 4.1 / LANDMARKS 6.1), by sampling.
# Layout convention: local x = (cos r, sin r) in (x, z).
import math
U = (math.cos(0.4363), math.sin(0.4363))
L = {
 'vittoriano': ('rect', 0, 162, 136, 132, 0),
 'pv-fountain': ('circ', 0, 0, 13),
 'palazzo-venezia': ('rect', -150, -16, 64, 144, 0),
 'east-palazzo': ('rect', 132, -42, 56, 80, 0),
 'trajan-column': ('circ', 150, 30, 3),
 'trajan-markets': ('rect', 222, -8, 110, 40, -0.35),
 'dome-loreto': ('rect', 118, 28, 20, 20, 0),
 'dome-nome': ('rect', 178, 46, 20, 20, 0),
 'maxentius': ('rect', 366, 297, 100, 64, 0.4363),
 'venus-roma': ('rect', 446, 355, 132, 60, 0.4363),
 'colosseum': ('ell', 563.6, 419.4, 94.5, 78, 0.4363),
 'constantine': ('rect', 438, 494, 26, 8, 0.57),
 'meta-sudans': ('circ', 462, 468, 9),
 'ludus': ('rect', 726, 495, 80, 54, 0.4363),
 'trajan-exedra': ('rect', 702, 203, 60, 24, 0.4363),
 'aqueduct': ('rect', 440, 660, 300, 7, -0.18),
 'palatine': ('rect', 255, 694, 210, 44, 0.53),
 'spina': ('rect', 178.5, 774.1, 340, 10, 0.49),
 'hercules': ('circ', -92, 592, 8),
 'portunus': ('rect', -110, 560, 12, 24, 0.1),
 'cosmedin': ('rect', -40, 676, 24, 44, 0.3),
 'fabricio': ('rect', -203, 380, 100, 12, 0),
 'cestio': ('rect', -317, 448, 44, 10, 0),
 'rotto': ('rect', -222, 560, 28, 14, 0.25),
 'palatino': ('rect', -230, 624, 92, 16, 0),
 'marcellus': ('rect', -95, 345, 116, 84, 0.3),
 'octavia': ('rect', -175, 240, 28, 12, 0),
 'aracoeli-old': ('rect', -52, 178, 44, 80, 0),
 'aracoeli-moved': ('rect', -98, 192, 30, 70, 0),
 'campidoglio': ('rect', -10, 240, 80, 28, 0),
}
def inside(sh, x, z, grow=0.0):
    k = sh[0]
    if k == 'circ':
        return math.hypot(x - sh[1], z - sh[2]) <= sh[3] + grow
    cx, cz = sh[1], sh[2]
    r = sh[-1]
    c, s = math.cos(r), math.sin(r)
    dx, dz = x - cx, z - cz
    lx, lz = dx * c + dz * s, -dx * s + dz * c
    if k == 'rect':
        return abs(lx) <= sh[3] / 2 + grow and abs(lz) <= sh[4] / 2 + grow
    a, b = sh[3] + grow, sh[4] + grow
    return (lx / a) ** 2 + (lz / b) ** 2 <= 1
def samples(sh, step=1.0):
    k = sh[0]
    if k == 'circ':
        R = sh[3]; cx, cz = sh[1], sh[2]
        n = int(R / step) + 1
        for i in range(-n, n + 1):
            for j in range(-n, n + 1):
                x, z = cx + i * step, cz + j * step
                if inside(sh, x, z): yield x, z
        return
    cx, cz, r = sh[1], sh[2], sh[-1]
    c, s = math.cos(r), math.sin(r)
    if k == 'rect': hx, hz = sh[3] / 2, sh[4] / 2
    else: hx, hz = sh[3], sh[4]
    nx, nz = int(hx / step) + 1, int(hz / step) + 1
    for i in range(-nx, nx + 1):
        for j in range(-nz, nz + 1):
            lx, lz = i * step, j * step
            x, z = cx + lx * c - lz * s, cz + lx * s + lz * c
            if inside(sh, x, z): yield x, z
names = list(L)
for i, a in enumerate(names):
    pts = list(samples(L[a], 1.0))
    for b in names[i + 1:]:
        if {a, b} == {'aracoeli-old', 'aracoeli-moved'}: continue
        n = sum(1 for x, z in pts if inside(L[b], x, z))
        if n:
            print(f'{a:16s} x {b:16s} overlap ~{n} m2')
        else:
            # near misses under 6 m
            near = sum(1 for x, z in pts if inside(L[b], x, z, 6.0))
            if near: print(f'{a:16s} ~ {b:16s} within 6 m (~{near} m2 of {a} in the 6 m margin)')
