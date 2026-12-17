// Build gate: every route's scenery keeps SCENERY_CLEARANCE (4 m) from the drivable corridor
// (asphalt plus shoulder) and from the Driftwing glide corridors, at every density a quality
// preset uses. Exits with code 1 on any violation.
//
// Two measurements, so a bug in one can't hide a tree on the road:
// 1. checkClearance(): the placement code's own distance functions;
// 2. a brute-force pass written here, against every raw road segment and glide line.
//
// Props that span the road (a torii, a lantern string) are held to the arch rule instead: posts
// behind the barrier, at least 2.5 m beyond the wall line and 8.6 m from any glide line, and the
// lowest beam at least 6.5 m above the highest road under it (4 m above any flight under it, and
// its underside over the asphalt 16 m above the road over a ramp's flight zone, GAMEPLAY.md 11.4);
// the posts of a torii tunnel are its wall, and may stand from 0.5 m beyond the wall line. A prop
// that lines the road (a street front) keeps its own gap beyond the wall line, and 4 m from glide
// lines. A prop under a glide line (a garden bridge) may stand in the glide band only with its top
// 10 m below the line. Nothing stands where water covers the ground, except props made to stand in
// it, and landmarks over 10 m keep 20 m from the glide lines.

import { ROUTES } from '../src/world/routes';
import { Track, glideShape, type WingGate } from '../src/world/track';
import { placeScenery, checkClearance, SCENERY_CLEARANCE, GLIDE_HALF_WIDTH, type SceneryItem } from '../src/world/sceneryLayout';
import { PRESETS } from '../src/render/quality';
import { placeProps, type PropItem } from '../src/world/propsLayout';
import { rampFlightZones } from '../src/world/placements';

/** Smallest gap (m) from the footprint to the corridor edge (or the wall line, with `wall`). */
function roadGap(track: Track, it: { x: number; z: number; radius: number }, wall = 0): number {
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
    const edge = track.halfW[i] * (1 - t) + track.halfW[j] * t + track.shoulder + wall;
    best = Math.min(best, d - edge - it.radius);
  }
  return best;
}

/** Where (x, z) falls along a glide's ground track: t 0..1 from lip to landing, and how far off it. */
function alongGlide(g: WingGate, x: number, z: number) {
  const ax = g.start[0], az = g.start[2];
  const dx = g.target[0] - ax, dz = g.target[2] - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  const off = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
  const y = g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t);
  return { t, off, y };
}

/** Smallest gap (m) from the footprint to a glide corridor. */
function glideGap(track: Track, it: { x: number; z: number; radius: number }, extra = 0): number {
  let best = Infinity;
  for (const g of track.gates) best = Math.min(best, alongGlide(g, it.x, it.z).off - GLIDE_HALF_WIDTH - extra - it.radius);
  return best;
}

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

/** True where the ground lies under water: below the land's sea level, or under a city's standing water. */
function wet(track: Track, x: number, z: number) {
  const land = track.def.land;
  const h = track.terrainHeight(x, z);
  return h < (land.waterAt(x, z) ?? -Infinity) || (land.seaLevel !== null && h < land.seaLevel);
}

/** The arch, under-glide, water and tall-landmark rules for one prop: what it breaks. */
function special(track: Track, p: PropItem): string[] {
  const out: string[] = [];
  if (!p.water && wet(track, p.x, p.z)) out.push('stands in water');
  if (p.height > 10 && !p.arch && glideGap(track, p, 20 - SCENERY_CLEARANCE) < SCENERY_CLEARANCE) out.push('a landmark over 10 m within 20 m of a glide line');
  if (p.underGlide) {
    if (roadGap(track, p) < SCENERY_CLEARANCE) out.push('within 4 m of the road');
    for (const g of track.gates) {
      const a = alongGlide(g, p.x, p.z);
      if (a.off - GLIDE_HALF_WIDTH - p.radius < SCENERY_CLEARANCE && p.y + p.height > a.y - 10) {
        out.push(`top ${(a.y - p.y - p.height).toFixed(1)} m below the glide line (needs 10 m)`);
      }
    }
  }
  if (p.lining !== undefined) {
    const need = Math.max(0.5, p.lining);
    const wall = roadGap(track, p, 0.4);
    if (wall < need - 1e-6) out.push(`${wall.toFixed(2)} m beyond the wall line (lines the road: needs ${need} m)`);
    if (glideGap(track, p) < SCENERY_CLEARANCE) out.push('within 4 m of a glide line');
  }
  if (p.arch) {
    const { half, clear, post, wall: isWall } = p.arch;
    const ux = Math.cos(p.rot), uz = -Math.sin(p.rot); // the arch's span, its local +x
    for (const side of [-1, 1]) {
      const at = { x: p.x + ux * half * side, z: p.z + uz * half * side, radius: post };
      const wall = roadGap(track, at, 0.4);
      const need = isWall ? 0.5 : 2.5;
      if (wall < need) out.push(`post ${wall.toFixed(2)} m beyond the wall line (needs ${need} m)`);
      const kind = track.barrierAt?.(track.nearestGlobal(at.x, at.z));
      if (kind === 'none' && !isWall) out.push('post with no barrier in front of it');
      const fly = glideGap(track, at, 0) + GLIDE_HALF_WIDTH;
      if (fly < 8.6) out.push(`post ${fly.toFixed(2)} m from a glide line (needs 8.6 m)`);
    }
    // the lowest beam over the road and over any flight under it
    const under = p.y + clear;
    let high = -Infinity;
    for (let i = 0; i < track.n; i++) {
      const rx = track.x[i] - p.x, rz = track.z[i] - p.z;
      if (Math.abs(rx * ux + rz * uz) <= half && Math.abs(rx * -uz + rz * ux) <= 2) high = Math.max(high, track.y[i]);
    }
    if (high > -Infinity && under - high < 6.5) out.push(`beam ${(under - high).toFixed(2)} m above the road (needs 6.5 m)`);
    // over a ramp's flight zone, where a car can be up to 12 m above the road (a circuit's zone may
    // pass the lap): the underside over the asphalt (a curved arch's overRoad, higher than its
    // lowest beam out by the posts), to the millimetre (the road's heights are float32: an
    // underside exactly 16 m up can read a few micrometres short)
    const s = track.sAt(track.nearestGlobal(p.x, p.z));
    const overFlight = rampFlightZones(track.def).some((z) => [s, s + track.length, s - track.length].some((v, n) => (n === 0 || track.closed) && v >= z.from && v <= z.to));
    const asphalt = p.y + (p.arch.overRoad ?? clear) - high;
    if (overFlight && high > -Infinity && asphalt < 16 - 1e-3) out.push(`underside ${asphalt.toFixed(2)} m above a ramp's flight zone (needs 16 m)`);
    for (const g of track.gates) {
      for (let k = -1; k <= 1; k += 0.25) {
        const a = alongGlide(g, p.x + ux * half * k, p.z + uz * half * k);
        if (a.off < GLIDE_HALF_WIDTH && a.t > 0 && a.t < 1 && under - a.y < 4) out.push(`beam ${(under - a.y).toFixed(2)} m above a flight (needs 4 m)`);
      }
    }
  }
  return out;
}

const densities = [...new Set(Object.values(PRESETS).map((p) => Math.min(1, p.scenery)))].sort();
let failed = false;
for (const id of Object.keys(ROUTES)) {
  const track = new Track(ROUTES[id]());
  // landmarks and billboards: the same 4 m rule, measured the same two ways (arches and props
  // under a glide by their own rules)
  const props = placeProps(track);
  {
    const plain = props.filter((p) => !p.arch && !p.underGlide && p.lining === undefined);
    const own = checkClearance(track, plain as unknown as SceneryItem[]);
    let worst = Infinity;
    const bad: string[] = [];
    for (const p of plain) {
      const gap = bruteClearance(track, p);
      worst = Math.min(worst, gap);
      if (gap < SCENERY_CLEARANCE) bad.push(`${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) ${gap.toFixed(2)} m`);
    }
    for (const p of props) for (const why of special(track, p)) bad.push(`${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): ${why}`);
    const ok = own.violations.length === 0 && bad.length === 0;
    if (!ok) failed = true;
    const arches = props.filter((p) => p.arch).length;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(9)} props: ${props.length} landmarks and props (${arches} over the road), closest ${worst.toFixed(2)} m brute force, ${own.worst.toFixed(2)} m placement`);
    for (const v of own.violations.slice(0, 5)) console.log(`     placement: ${v.item.kind} at (${v.item.x.toFixed(1)}, ${v.item.z.toFixed(1)}) ${v.clearance.toFixed(2)} m`);
    for (const b of bad.slice(0, 8)) console.log(`     ${b}`);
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
      else if (wet(track, it.x, it.z)) bad.push({ it, gap: NaN });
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
