import { Track } from '/home/user/driftwing-gp/src/world/track';
import { thousandGates, mirrorLake } from '/home/user/driftwing-gp/src/cities/japan/routes';
for (const d of [thousandGates(), mirrorLake()]) { const t = new Track(d); console.log(d.id, t.checkpoints.map((c: number) => Math.round(c * t.ds)).join(','), 'gates', t.gates.map((g: any) => `${Math.round(g.launch * t.ds)}-${Math.round(g.land * t.ds)} apex ${g.apex.toFixed(1)} span ${g.span.toFixed(0)} v@lip ${t.speed[g.launch].toFixed(1)}`).join(' ')); }
