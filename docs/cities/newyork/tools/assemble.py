# Assemble LAYOUT.md from the template and the generated files, so every pasted number and every line of
# pasted code is exactly what the scripts produced.
import json, re
D = '/tmp/claude-0/s/739445758018/scratchpad/cities/newyork'
tpl = open(f'{D}/tools/LAYOUT.template.md').read()
rep = open(f'{D}/out/verify-report.txt').read().split('\n')
geo = json.load(open(f'{D}/out/ny-geo.json'))

# stats table
rows = ['| Route | Kind | Length | Width (corners) | Min radius (at) | Line radius | Corners < 60 / < 30 m | Max grade (at) | Climb | Ideal line, avg | Self-int. | Wing gates (span / apex) |',
        '|---|---|---|---|---|---|---|---|---|---|---|---|']
for line in rep:
    if not line.startswith('{'): continue
    d = json.loads(line)
    gates = '; '.join(re.sub(r'span (\d+) m apex ([\d.]+) m.*', r'\1 / \2', g) for g in d['gates'])
    name = {'ny-rainlight': '**ny-rainlight** (Rainlight Run)', 'ny-lumen': '**ny-lumen** (Lumen Loop)'}.get(d['label'], d['label'])
    rows.append(f"| {name} | {'circuit' if d['closed'] else 'sprint'} | {d['length']:,} m | {d['widthMin']}–{d['widthMax']} m | {d['minRadius']} m ({d['minRadiusAt']:,}) | {d['minLineRadius']} m | {d['cornersUnder60']} / {d['cornersUnder30']} | {d['maxGradePct']}% ({d['maxGradeAt']:,}) | {d['climb']} m | {d['idealLineS']} s, {d['avgKmh']} km/h | {d['selfIntersections']} | {gates} |")
stats = '\n'.join(rows)

def section(start, stop_prefixes):
    out, on = [], False
    for line in rep:
        if line.startswith(start): on = True
        elif on and any(line.startswith(p) for p in stop_prefixes): break
        if on: out.append(line)
    return '\n'.join(out).rstrip()

tags = section('## ny-rainlight: tagged points', ['## ny-rainlight: bridge']) 
verify_rest = section('## ny-rainlight: bridge-flag runs', ['## ny-rainlight gate 0']) + '\n\n' + section('## clearances', ['@@'])

zones = {}
for rid in ('ny-rainlight', 'ny-lumen'):
    z = geo[rid]['zones']
    zones[rid] = {k: z[k] for k in ('barrierZones', 'sideBarriers', 'driftZones', 'structures') if k in z}
def compact(o, ind=0):
    pad = '  ' * ind
    if isinstance(o, dict) and all(not isinstance(v, (dict, list)) for v in o.values()):
        return json.dumps(o, ensure_ascii=False)
    if isinstance(o, dict):
        return '{\n' + ',\n'.join(f'{pad}  "{k}": {compact(v, ind + 1)}' for k, v in o.items()) + f'\n{pad}}}'
    if isinstance(o, list):
        return '[\n' + ',\n'.join(f'{pad}  {compact(v, ind + 1)}' for v in o) + f'\n{pad}]'
    return json.dumps(o)
zones_json = compact(zones)

def points(rid):
    pts = geo[rid]['points']
    cells = [f"[{p['x']}, {p['z']}, {p['y']}]" for p in pts]
    lines = []
    for i in range(0, len(cells), 6): lines.append(', '.join(cells[i:i + 6]) + ',')
    return '\n'.join(lines), len(pts)
ps, ns = points('ny-rainlight'); pc, nc = points('ny-lumen')

places = open(f'{D}/out/places.md').read().strip()
sight = '```\n' + open(f'{D}/out/sightlines.txt').read().strip() + '\n```'
land = open(f'{D}/scripts/nycLand.ts').read().strip()
routes = open(f'{D}/scripts/nycRoutes.ts').read().strip()
timeline = open(f'{D}/out/timeline.txt').read().strip()
gain = open(f'{D}/out/glide-gain.txt').read().strip()

sub = {
    'STATS_TABLE': stats, 'GLIDE_GAIN': gain, 'ZONES_JSON': zones_json, 'ROUTES_TS': routes, 'TAGS': tags,
    'TIMELINE': timeline, 'LAND_TS': land, 'PLACES_MD': places, 'SIGHTLINES': sight,
    'POINTS_SPRINT': ps, 'POINTS_CIRCUIT': pc, 'N_SPRINT': str(ns), 'N_CIRCUIT': str(nc), 'VERIFY_REST': verify_rest,
}
out = tpl
for k, v in sub.items():
    assert '{{' + k + '}}' in out, k
    out = out.replace('{{' + k + '}}', v)
left = re.findall(r'\{\{[A-Z_]+\}\}', out)
assert not left, left
open(f'{D}/LAYOUT.md', 'w').write(out)
print('LAYOUT.md', len(out), 'chars', out.count('\n'), 'lines')
