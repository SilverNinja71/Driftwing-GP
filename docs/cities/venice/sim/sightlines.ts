// Can the driver see the bell tower's belfry (60 m) and spire top (98 m)? Crude 2.5D model: every land
// point outside the road corridors and the open squares is 18 m of city fabric; landmark boxes have
// their own heights; water and roads are open. Eye 1.5 m above the road (chase cam is higher).
import { Track } from './track';
import { laguna, ponteLungo } from './vroutes';
import { LANDMARKS } from './landmarks';
import { naturalHeight } from './veniceRegion';
const tracks = [new Track(laguna()), new Track(ponteLungo())];
const OPEN: [number, number, number, number][] = [ // open squares: minx, minz, maxx, maxz
  [-190, -106, 0, -34], [-8, -34, 62, 110], [-640, -125, -575, -40], [-470, -130, -385, -86], [-700, -380, -600, -300],
  [-386, 155, -330, 200], [-300, 100, 0, 131], // the Punta's open tip and the Molo quay in front of the palazzi
];
const T = { x: -2, z: -28 };
function inCorridor(x: number, z: number) {
  for (const t of tracks) {
    const i = t.nearestGlobal(x, z);
    const d = Math.hypot(t.x[i] - x, t.z[i] - z);
    if (d < t.halfW[i] + t.shoulder + 2) return true;
  }
  return false;
}
function obstacle(x: number, z: number) {
  let h = 0;
  for (const m of LANDMARKS) {
    if (m.kind === 'ring' || m.kind === 'crowd' || m.kind === 'water' || m.tag === 'BT') continue;
    if (Math.abs(x - m.x) <= (m.w ?? 0) / 2 && Math.abs(z - m.z) <= (m.d ?? 0) / 2) h = Math.max(h, m.h + (m.y ?? 0));
  }
  if (h) return h;
  if (naturalHeight(x, z) < 0) return 0;
  for (const [a, b, c, d] of OPEN) if (x >= a && x <= c && z >= b && z <= d) return 0;
  if (Math.abs(x - T.x) < 8 && Math.abs(z - T.z) < 8) return 0;
  return inCorridor(x, z) ? 0 : 18;
}
for (const t of tracks) {
  const rows: string[] = [];
  const step = t.closed ? 100 : 200;
  const from = t.closed ? 0 : t.startIndex, to = t.closed ? t.n : t.finishIndex;
  const fine = (d: number) => t.closed && ((d < 300) || (d > 840 && d < 1320) || (d > 2380));
  for (let i = from; i < to; i += Math.round((fine((i - from) * t.ds) ? 25 : step) / t.ds)) {
    const ex = t.x[i], ez = t.z[i], ey = t.y[i] + 3.5; // chase camera height
    const dx = T.x - ex, dz = T.z - ez, dist = Math.hypot(dx, dz);
    const rel = Math.atan2(t.tx[i] * dz - t.tz[i] * dx, t.tx[i] * dx + t.tz[i] * dz) * 180 / Math.PI; // + = left? (x east, z south)
    let seeTop = true, seeBelfry = true;
    const n = Math.ceil(dist / 3);
    for (let k = 1; k < n; k++) {
      const u = k / n, x = ex + dx * u, z = ez + dz * u, h = obstacle(x, z);
      if (h <= 0) continue;
      if (ey + (98 - ey) * u < h) seeTop = false;
      if (ey + (60 - ey) * u < h) seeBelfry = false;
    }
    const side = Math.abs(rel) < 15 ? 'ahead' : rel < 0 ? `${(-rel).toFixed(0)} deg left` : `${rel.toFixed(0)} deg right`;
    rows.push(`${Math.round((i - from) * t.ds)} m: ${Math.round(dist)} m away, ${Math.abs(rel) < 15 ? 'ahead' : side}, ${seeBelfry ? 'belfry visible' : seeTop ? 'spire visible' : 'hidden'}`);
  }
  for (const g of t.gates) for (const u of [0.2, 0.4, 0.6, 0.8]) {
    const ex = g.start[0] + (g.target[0] - g.start[0]) * u, ez = g.start[2] + (g.target[2] - g.start[2]) * u;
    const ey = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * 16 * u * u * (1 - u) * (1 - u);
    const dx = T.x - ex, dz = T.z - ez, dist = Math.hypot(dx, dz);
    let ok = true; const n = Math.ceil(dist / 3);
    for (let k = 1; k < n; k++) { const v = k / n, h = obstacle(ex + dx * v, ez + dz * v); if (h > 0 && ey + (60 - ey) * v < h) ok = false; }
    const rel = Math.atan2(Math.sin(g.bearing) * dz - Math.cos(g.bearing) * dx, Math.sin(g.bearing) * dx + Math.cos(g.bearing) * dz) * 180 / Math.PI;
    rows.push(`glide ${u}: ${Math.round(dist)} m away, ${Math.abs(rel).toFixed(0)} deg ${rel < 0 ? 'left' : 'right'}, ${ok ? 'belfry visible' : 'belfry hidden'}`);
  }
  console.log(`${t.def.id}:\n  ` + rows.join('\n  '));
}
