# Rome CITY.md: the Colosseum's 6.5 m move off the gate's glide line, and what moves with it.
import math
P0 = (95.0, 85.0); U = (math.sin(math.radians(115)), -math.cos(math.radians(115))); R = (-U[1], U[0])
def L(s, o): return (P0[0] + s*U[0] + o*R[0], P0[1] + s*U[1] + o*R[1])
A, B = (522.5, 290.1), (714.9, 374.1)          # the gate's glide line in plan (LAYOUT 2.2)
def segd(p, a=A, b=B):
    ax, az = b[0]-a[0], b[1]-a[1]; t = ((p[0]-a[0])*ax + (p[1]-a[1])*az) / (ax*ax + az*az)
    t = max(0, min(1, t)); q = (a[0]+t*ax, a[1]+t*az); return math.hypot(p[0]-q[0], p[1]-q[1]), t
def ell(c, a=94.5, b=78.0, n=2000):
    return [(c[0] + a*math.cos(t)*U[0] + b*math.sin(t)*R[0], c[1] + a*math.cos(t)*U[1] + b*math.sin(t)*R[1])
            for t in (2*math.pi*i/n for i in range(n))]
for name, o in (('LAYOUT', 105.0), ('moved', 111.5)):
    c = L(566, o); d = min(segd(p)[0] for p in ell(c))
    print(f'{name}: centre ({c[0]:.1f}, {c[1]:.1f}); outer ellipse to the glide line {d:.1f} m;'
          f' with the 0.9 m cornice {d-0.9:.1f} m')
# the corridor on the south side: circuit points s 1070-1180 run along it (LAYOUT 2.2)
south = [(497.9, 520), (520.7, 530.7), (543.5, 541.3), (566.2, 551.9), (589, 562.5), (611.8, 573.1), (634.6, 583.8)]
def polyd(p, pts):
    return min(segd(p, pts[i], pts[i+1])[0] for i in range(len(pts)-1))
for name, o in (('LAYOUT', 105.0), ('moved', 111.5)):
    c = L(566, o); d = min(polyd(p, south) for p in ell(c)) - 9.1
    print(f'{name}: outer ellipse to the south corridor edge {d:.1f} m (cornice -0.9)')
# ring A: the gate glide's midpoint (t 0.5)
m = ((A[0]+B[0])/2, (A[1]+B[1])/2)
for name, o in (('LAYOUT', 105.0), ('moved', 111.5)):
    c = L(566, o); d = min(math.hypot(p[0]-m[0], p[1]-m[1]) for p in ell(c))
    print(f'{name}: ring A centre {m[0]:.1f},{m[1]:.1f} to the wall {d:.1f} m; rim (r 4.5) to the wall {d-4.5-0.9:.1f} m')
# the gate crowd: 60 m row, faces yaw -2.63 (atan2(dx, dz)), row perpendicular to the facing
def row(cx, cz, yaw, length, n=61):
    f = (math.sin(yaw), math.cos(yaw)); d = (f[1], -f[0])
    return [(cx + d[0]*(length*(i/(n-1)-0.5)), cz + d[1]*(length*(i/(n-1)-0.5))) for i in range(n)]
for (cx, cz) in ((601, 340), (598.9, 344.5)):
    pts = row(cx, cz, -2.63, 60)
    dmin = min(segd(p)[0] for p in pts)
    c = L(566, 111.5); wall = min(min(math.hypot(p[0]-q[0], p[1]-q[1]) for q in ell(c)) for p in pts)
    print(f'gate crowd at ({cx}, {cz}): nearest figure to the glide line {dmin:.1f} m; to the moved wall {wall:.1f} m')
# neighbours of the moved Colosseum
c = L(566, 111.5)
for nm, p, r in (('Meta Sudans', (462, 468), 9), ('Arch of Constantine', (438, 494), 13.5), ('Ludus', (726, 495), 40)):
    d = min(math.hypot(p[0]-q[0], p[1]-q[1]) for q in ell(c)) - r
    print(f'{nm}: {d:.1f} m from the moved outer ellipse (its radius {r})')
print('Maxentius moved', tuple(round(v, 1) for v in L(320.2, 77.5)), '; Venus-Roma', tuple(round(v, 1) for v in L(421.25, 96)))
