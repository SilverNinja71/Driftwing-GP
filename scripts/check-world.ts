// Build gate: every route's scenery keeps SCENERY_CLEARANCE (4 m) from the drivable corridor
// (asphalt plus shoulder) and from the Driftwing glide corridors, at every density a quality
// preset uses. Exits with code 1 on any violation.
//
// Two measurements, so a bug in one can't hide a tree on the road:
// 1. checkClearance(): the placement code's own distance functions;
// 2. a brute-force pass written here, against every raw road segment and glide line.

import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery, checkClearance, SCENERY_CLEARANCE, GLIDE_HALF_WIDTH, type SceneryItem } from '../src/world/sceneryLayout';
import { PRESETS } from '../src/render/quality';
import { placeProps } from '../src/world/propsLayout';

/** Smallest gap (m) from the item's footprint to the corridor edge or a glide corridor. */
function bruteClearance(track: Track, it: { x: number; z: number; radius: number }): number {
  const n = track.n;
  const segs = track.closed ? n : n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    const ax = track.x[i], az = track.z[i];
    const dx = track.x[j] - ax, dz = track.z[j] - az;
    const l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((it.x - ax) * dx + (it.z - az) * dz) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(it.x - (ax + dx * t), it.z - (az + dz * t));
    const edge = track.halfW[i] * (1 - t) + track.halfW[j] * t + track.shoulder;
    const gap = d - edge - it.radius;
    if (gap < best) best = gap;
  }
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2];
    const dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((it.x - ax) * dx + (it.z - az) * dz) / l2)) : 0;
    const gap = Math.hypot(it.x - (ax + dx * t), it.z - (az + dz * t)) - GLIDE_HALF_WIDTH - it.radius;
    if (gap < best) best = gap;
  }
  return best;
}

const densities = [...new Set(Object.values(PRESETS).map((p) => Math.min(1, p.scenery)))].sort();
let failed = false;
for (const id of Object.keys(ROUTES)) {
  const track = new Track(ROUTES[id]());
  // landmarks and billboards: the same 4 m rule, measured the same two ways
  const props = placeProps(track);
  {
    const own = checkClearance(track, props as unknown as SceneryItem[]);
    let worst = Infinity;
    const bad = props.filter((p) => {
      const gap = bruteClearance(track, p);
      worst = Math.min(worst, gap);
      return gap < SCENERY_CLEARANCE;
    });
    const ok = own.violations.length === 0 && bad.length === 0;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(9)} props: ${props.length} landmarks and billboards, closest ${worst.toFixed(2)} m brute force, ${own.worst.toFixed(2)} m placement`);
    for (const p of bad.slice(0, 5)) console.log(`     brute force: ${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
  for (const d of densities) {
    const items = placeScenery(track, d, props);
    const own = checkClearance(track, items);
    let worst = Infinity;
    const bad: { it: SceneryItem; gap: number }[] = [];
    for (const it of items) {
      const gap = bruteClearance(track, it);
      if (gap < worst) worst = gap;
      if (gap < SCENERY_CLEARANCE) bad.push({ it, gap });
    }
    const ok = own.violations.length === 0 && bad.length === 0;
    if (!ok) failed = true;
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(9)} density ${d.toFixed(2)}: ${items.length} items, ` +
      `closest ${worst.toFixed(2)} m brute force, ${own.worst.toFixed(2)} m placement (needs ${SCENERY_CLEARANCE} m)`,
    );
    for (const v of own.violations.slice(0, 5)) console.log(`     placement: ${v.item.kind} at (${v.item.x.toFixed(1)}, ${v.item.z.toFixed(1)}) ${v.clearance.toFixed(2)} m`);
    for (const v of bad.slice(0, 5)) console.log(`     brute force: ${v.it.kind} at (${v.it.x.toFixed(1)}, ${v.it.z.toFixed(1)}) ${v.gap.toFixed(2)} m`);
  }
}
if (failed) {
  console.error('Scenery clearance check failed: something stands within 4 m of the road or a glide line.');
  process.exit(1);
}
console.log('Scenery clearance check passed.');
