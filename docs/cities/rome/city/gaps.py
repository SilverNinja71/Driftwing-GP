# Rome CITY.md: footprint gaps between landmarks after the moves in section 7 (layout convention).
import math, importlib.util, sys
spec = importlib.util.spec_from_file_location('ov', 'overlap.py')
src = open('overlap.py').read().split('names = list(L)')[0]
ns = {}; exec(src, ns)
L, inside, samples = ns['L'], ns['inside'], ns['samples']
L = dict(L)
L['colosseum'] = ('ell', 560.8, 425.3, 94.5, 78, 0.4363)
L['maxentius'] = ('rect', 352.4, 290.6, 100, 64, 0.4363)
L['venus-roma'] = ('rect', 436.2, 350.0, 90, 54, 0.4363)
L['campidoglio'] = ('rect', -10, 245, 80, 28, 0)
del L['aracoeli-old']
def gap(a, b):
    pa = list(samples(L[a], 0.5))
    for g in [x * 0.25 for x in range(0, 41)]:
        if any(inside(L[b], x, z, g) for x, z in pa):
            return g
    return None
names = list(L)
for i, a in enumerate(names):
    for b in names[i+1:]:
        g = gap(a, b)
        if g is not None and g <= 6:
            print(f'{a:16s} {b:16s} gap {"OVERLAP" if g == 0 else f"{g:.2f} m"}')
