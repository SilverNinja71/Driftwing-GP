// Ground checks for the Everest routes: cuts and fills along each road (the tunnel span is left
// out: the framework's TunnelDef carves it), the rock over the tunnel, what lies under each glide,
// and sightlines to the summit (elevation angle, and whether any ground blocks the view).
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { naturalHeight, SUMMIT, CLOUD_Y } from './everestTerrain';

const TUNNEL = { from: 3253, to: 3659 }; // the rock bore and the Blue Cathedral (sprint, s in metres)

for (const id of Object.keys(EVEREST_ROUTES)) {
  const t = new Track(EVEREST_ROUTES[id]()) as any;
  const end = t.closed ? t.n : t.n;
  let maxCut = { d: 0, s: 0 }, maxFill = { d: 0, s: 0 };
  const over8: string[] = [];
  let run: { from: number; to: number; max: number; kind: string } | null = null;
  for (let i = 0; i < end; i++) {
    const s = i * t.ds;
    if (id === 'windhorse' && s > TUNNEL.from - 10 && s < TUNNEL.to + 4) continue;
    // ground beside the road: the worst of centre and 6 m past each wall
    let worstCut = 0, worstFill = 0;
    for (const off of [0, -1, 1]) {
      const lat = off * (t.halfW[i] + t.shoulder + 6);
      const x = t.x[i] + t.rx[i] * lat, z = t.z[i] + t.rz[i] * lat;
      const d = naturalHeight(x, z) - t.y[i];
      if (off === 0) { worstCut = Math.max(worstCut, d); worstFill = Math.max(worstFill, -d); }
      else { worstCut = Math.max(worstCut, d); if (off !== 0 && d < 0) worstFill = Math.max(worstFill, Math.min(-d, 999)); }
    }
    if (worstCut > maxCut.d) maxCut = { d: worstCut, s };
    // fills beside the road are drops on the north side's ledges by design: count only the centre line
    const centreFill = t.y[i] - naturalHeight(t.x[i], t.z[i]);
    if (centreFill > maxFill.d) maxFill = { d: centreFill, s };
    const bad = Math.max(worstCut, centreFill);
    if (bad > 8) {
      const kind = worstCut >= centreFill ? 'cut' : 'fill';
      if (run && run.kind === kind && s - run.to <= 4) { run.to = s; run.max = Math.max(run.max, bad); }
      else { if (run) over8.push(`${run.kind} ${run.from.toFixed(0)}-${run.to.toFixed(0)} m (max ${run.max.toFixed(1)})`); run = { from: s, to: s, max: bad, kind }; }
    }
  }
  if (run) over8.push(`${run.kind} ${run.from.toFixed(0)}-${run.to.toFixed(0)} m (max ${run.max.toFixed(1)})`);
  console.log(`${id}: max cut beside the road ${maxCut.d.toFixed(1)} m at s ${maxCut.s.toFixed(0)}, max fill under the centre line ${maxFill.d.toFixed(1)} m at s ${maxFill.s.toFixed(0)}`);
  console.log(`  stretches over 8 m: ${over8.length ? over8.join('; ') : 'none'}`);
  // glides
  for (const [gi, g] of (t.gates as any[]).entries()) {
    let minClear = 1e9, deepest = 1e9;
    for (let k = 1; k < 100; k++) {
      const u = k / 100;
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const yLine = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * 16 * u * u * (1 - u) * (1 - u);
      const gr = t.terrainHeight(x, z);
      minClear = Math.min(minClear, yLine - gr);
      deepest = Math.min(deepest, gr);
    }
    console.log(`  gate ${gi}: lip y ${g.start[1].toFixed(1)}, target y ${g.target[1].toFixed(1)}, span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m, min clearance ${minClear.toFixed(1)} m, lowest ground under the glide ${deepest.toFixed(0)} m (cloud deck ${CLOUD_Y})`);
  }
  if (id === 'windhorse') {
    // rock over the tunnel
    let minCover = 1e9, maxCover = 0, at = 0;
    for (let s = TUNNEL.from; s <= TUNNEL.to; s += 4) {
      const i = Math.round(s / t.ds);
      const c = naturalHeight(t.x[i], t.z[i]) - t.y[i];
      if (c < minCover) { minCover = c; at = s; }
      maxCover = Math.max(maxCover, c);
    }
    console.log(`  tunnel s ${TUNNEL.from}-${TUNNEL.to}: ground above the road ${minCover.toFixed(0)} m (at s ${at}) to ${maxCover.toFixed(0)} m`);
    // sightlines to the summit from points along the road (eye 1.2 m up)
    const look: [string, number][] = [['grid (front row)', 36], ['T1 braking', 500], ['base camp', 1100], ['Moraine Kicker', 1316], ['crevasse run-up', 1880], ['top of the Stairs', 3213], ['portal', 3253], ['cave mouth', 3659], ['Sky Gate apex', -1], ['far rim', 4000], ['Roof Col finish', 4270]];
    for (const [name, s] of look) {
      let x: number, y: number, z: number;
      if (s < 0) { const g = t.gates[1]; x = (g.start[0] + g.target[0]) / 2; z = (g.start[2] + g.target[2]) / 2; y = (g.start[1] + g.target[1]) / 2 + g.apex + 1; }
      else { const i = Math.round(s / t.ds); x = t.x[i]; z = t.z[i]; y = t.y[i] + 1.2; }
      const dx = SUMMIT.x - x, dz = SUMMIT.z - z, dist = Math.hypot(dx, dz);
      const elev = (Math.atan2(SUMMIT.y - y, dist) * 180) / Math.PI;
      // heading of the road here vs the summit bearing
      const i = s < 0 ? t.gates[1].launch : Math.round(s / t.ds);
      const roadBrg = (Math.atan2(t.tx[i], -t.tz[i]) * 180) / Math.PI;
      const brg = (Math.atan2(dx, -dz) * 180) / Math.PI;
      let off = brg - roadBrg; while (off > 180) off -= 360; while (off < -180) off += 360;
      // the foreground horizon towards the summit (ground more than 2.3 km from the apex, i.e. not
      // the massif's own slopes): how much of the mountain stands above it
      let hz = -90;
      for (let k = 1; k < 600; k++) {
        const u = k / 600;
        if (dist * (1 - u) < 2300) break;
        const px = x + dx * u, pz = z + dz * u;
        const gy = Math.max(naturalHeight(px, pz), CLOUD_Y);
        hz = Math.max(hz, (Math.atan2(gy - y, dist * u) * 180) / Math.PI);
      }
      const above = (Math.tan((elev * Math.PI) / 180) - Math.tan((hz * Math.PI) / 180)) * dist;
      const blocked = above > 0 ? 0 : 2;
      console.log(`  summit from ${name.padEnd(20)} ${(dist / 1000).toFixed(2)} km, elevation ${elev.toFixed(1)} deg, ${off >= 0 ? off.toFixed(0) + ' deg right' : (-off).toFixed(0) + ' deg left'} of the road, foreground horizon ${hz.toFixed(1)} deg: ${blocked === 0 ? 'the top ' + Math.min(SUMMIT.y - CLOUD_Y, above).toFixed(0) + ' m of the massif in view' : 'hidden'}`);
    }
  }
}
