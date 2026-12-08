# Rome CITY.md: the gate crowd re-laid along the glide axis, between the glide line and the moved Colosseum.
import math
P0 = (95.0, 85.0); U = (math.sin(math.radians(115)), -math.cos(math.radians(115))); R = (-U[1], U[0])
def L(s, o): return (P0[0] + s*U[0] + o*R[0], P0[1] + s*U[1] + o*R[1])
A, B = (522.5, 290.1), (714.9, 374.1)
def segd(p, a=A, b=B):
    ax, az = b[0]-a[0], b[1]-a[1]; t = ((p[0]-a[0])*ax + (p[1]-a[1])*az) / (ax*ax + az*az)
    t = max(0, min(1, t)); q = (a[0]+t*ax, a[1]+t*az); return math.hypot(p[0]-q[0], p[1]-q[1])
def ell(c, a=94.5, b=78.0, n=2000):
    return [(c[0] + a*math.cos(t)*U[0] + b*math.sin(t)*R[0], c[1] + a*math.cos(t)*U[1] + b*math.sin(t)*R[1])
            for t in (2*math.pi*i/n for i in range(n))]
col = ell(L(566, 111.5))
L_ = math.hypot(B[0]-A[0], B[1]-A[1]); d = ((B[0]-A[0])/L_, (B[1]-A[1])/L_)
n = (d[1], -d[0])      # perpendicular pointing north (towards the line from the crowd's side)
c = (598.9, 344.5); yaw = math.atan2(n[0], n[1])
print(f'axis d=({d[0]:.4f},{d[1]:.4f}) facing yaw {yaw:.3f}')
pts = []
for rank in range(3):          # ranks 0 (front) .. 2, 2 m apart over a 4 m depth
    off = -2 + 2*rank          # metres from the centre line of the block, + = away from the line
    for i in range(61):
        a = -30 + i
        pts.append((rank, (c[0] + d[0]*a - n[0]*off, c[1] + d[1]*a - n[1]*off)))
for rank in range(3):
    ds = [segd(p) for r, p in pts if r == rank]
    ws = [min(math.hypot(p[0]-q[0], p[1]-q[1]) for q in col) for r, p in pts if r == rank]
    print(f'rank {rank}: to the glide line {min(ds):.1f}-{max(ds):.1f} m; to the wall {min(ws):.1f}-{max(ws):.1f} m')
