// Lake Kagami's kit: what grows where (cedars, red pines, blossom trees, bamboo, clipped shrubs and
// granite), and where the shrine, the gates, the lanterns and the village stand. Pure TS (no
// three.js): the placer, scripts/check-world.ts and the tests read it; art.ts draws it.

import { NEON_SIZE } from './neonProps';
import type { Track } from '../../world/track';
import type { CityKit, FixedProp } from '../types';
import { regionNoise, treeDensity, pondD, naturalHeight, waterAt, CAUSEWAY, AXIS_X, PRECINCT, POND, BOWL, LAKE, INLET, CHANNEL } from './land';
import { hash2 } from '../../core/rng';
import { smoothstep } from '../../core/math';
import { rampFlightZones } from '../../world/placements';

export const SCENERY_KINDS = ['cedar', 'pine', 'blossom', 'bamboo', 'shrub', 'rock'];

/** Footprint radius of each kind at scale 1 (canopy, not trunk: branches must stay clear too). */
const KIND_RADIUS: Record<string, number> = {
  cedar: 2.2, pine: 3.0, blossom: 3.4, bamboo: 2.6, shrub: 1.2, rock: 1.3,
};

// The scenery's shapes as bands (from art.ts): [radius, bottom, top] at scale 1.
const BANDS: Record<string, [number, number, number][]> = {
  cedar: [[0.4, 0, 2], [2.0, 2, 16]],
  pine: [[0.4, 0, 5.5], [2.8, 5, 9.6]],
  blossom: [[0.35, 0, 2.4], [3.0, 2.2, 7.2]],
  bamboo: [[1.2, 0, 6], [2.6, 6, 14.5]],
  shrub: [[1.0, 0, 1.4]],
  rock: [[1.1, -0.3, 1.1]],
};

/** The view north from the lakeside plaza, over the shore to the lake and Mount Takane: the title
 *  shot looks along it from the grid, and the lake circuit's hairpin faces it. No trees grow in it. */
function plazaView(x: number, z: number) {
  const north = -300 - z;
  return north > 0 && Math.abs(x + 528) < 18 + north * 0.36;
}

/** Weighted pick of what grows here. */
function pickKind(biome: string, x: number, z: number, h: number, slope: number, r: number): string | null {
  const trees = treeDensity(x, z);
  const grove = regionNoise(x, z, 0.008) * 0.5 + 0.5;
  const rocky = smoothstep(0.3, 0.6, slope) + (regionNoise(x - 211, z + 97, 0.03) > 0.55 ? 0.25 : 0);
  let cedar = 0, pine = 0, blossom = 0, bamboo = 0, shrub = 0, rock = 0, none = 1;
  switch (biome) {
    case 'village':
      blossom = 1.6; pine = 0.2; shrub = 0.3; none = 1.6;
      break;
    case 'garden': {
      // a stroll garden: raked gravel at the water with granite set in groups, then open moss with
      // clipped shrubs, specimen pines and blossom trees leaning over the pond, and a frame of
      // trees up the bowl's sides
      const pd = pondD(x, z);
      const group = regionNoise(x + 31, z - 17, 0.09);
      if (pd < 1.6) {
        rock = group > 0.3 ? 0.5 : 0.03;
      } else if (Math.hypot((x - BOWL.x) / BOWL.rx, (z - BOWL.z) / BOWL.rz) > 0.8) {
        blossom = 0.6; pine = 0.2; shrub = 0.2; rock = 0.04 + rocky * 0.2; none = 0.8;
      } else {
        const water = 1 - smoothstep(1.6, 2.4, pd);
        blossom = 0.25 + 0.35 * water; pine = 0.08 + 0.2 * water; shrub = 0.3 * (0.5 + grove);
        rock = (group > 0.45 ? 0.3 : 0.03) + rocky * 0.2; none = 1.3;
      }
      break;
    }
    case 'cedar': {
      // the shrine's old cedar forest, with the odd blossom tree where the light gets in; round the
      // Koi Garden's rim it opens to pines and blossom, so the garden shows from the loop road
      const rim = 1 - smoothstep(1.2, 1.35, Math.hypot((x - BOWL.x) / BOWL.rx, (z - BOWL.z) / BOWL.rz));
      cedar = 0.9 * (0.55 + trees) * (1 - 0.8 * rim); blossom = 0.25 * smoothstep(0.45, 0.8, grove) + 0.6 * rim;
      pine = 0.3 * rim; rock = 0.04 + rocky * 0.3; none = 0.25 + 0.3 * rim;
      break;
    }
    case 'bamboo':
      bamboo = 0.7; cedar = 0.3; none = 0.2;
      break;
    case 'shore':
      pine = 0.4; blossom = 0.3 + 0.9 * smoothstep(0.15, 0.5, grove); rock = 0.05 + rocky * 0.15; none = 1.3;
      break;
    case 'fields':
      blossom = 0.15 + 0.6 * smoothstep(0.35, 0.7, grove); shrub = 0.4; none = 3.5;
      break;
    case 'forest':
      cedar = 0.6 * (0.4 + trees); pine = 0.4 * (0.3 + trees); blossom = 0.2 * smoothstep(0.4, 0.75, grove); shrub = 0.08; rock = 0.04 + rocky * 0.3; none = 0.5;
      break;
    default:
      return null; // the precinct's gravel and the lake
  }
  if (plazaView(x, z)) { cedar = pine = blossom = bamboo = 0; shrub *= 0.5; }
  // steep ground: rocks and the odd shrub; the waterline: reeds (props) and a few rocks
  if (slope > 0.65) { cedar = pine = blossom = bamboo = 0; shrub *= 0.3; rock += 0.3; }
  if (h < 1.8) { cedar = pine = blossom = bamboo = shrub = 0; rock *= 0.35; none += 1.5; }
  const total = cedar + pine + blossom + bamboo + shrub + rock + none;
  let u = r * total;
  if ((u -= cedar) < 0) return 'cedar';
  if ((u -= pine) < 0) return 'pine';
  if ((u -= blossom) < 0) return 'blossom';
  if ((u -= bamboo) < 0) return 'bamboo';
  if ((u -= shrub) < 0) return 'shrub';
  if ((u -= rock) < 0) return 'rock';
  return null;
}

/** Footprint radius and height (m) of each prop kind at scale 1. */
export const PROP_SIZE: Record<string, { radius: number; height: number }> = {
  torii: { radius: 13, height: 15.6 },
  pagoda: { radius: 9.6, height: 34 },
  hall: { radius: 16.5, height: 14 },
  red_bridge: { radius: 8.6, height: 6.2 },
  stone_lantern: { radius: 0.62, height: 2.7 },
  lantern_string: { radius: 11, height: 8.6 },
  townhouse: { radius: 6.6, height: 9.1 },
  townhouse_b: { radius: 6.4, height: 7.8 },
  inn: { radius: 10, height: 10.5 },
  banner: { radius: 0.5, height: 6.6 },
  fence: { radius: 4.1, height: 1.5 },
  sacred_cedar: { radius: 4.8, height: 26 },
  temizuya: { radius: 3.7, height: 4.9 },
  bell_tower: { radius: 4.2, height: 8.6 },
  ema: { radius: 2.2, height: 2.4 },
  bamboo_row: { radius: 1.3, height: 14.5 },
  reeds: { radius: 0.9, height: 2.3 },
  boathouse: { radius: 9, height: 6.8 },
  jetty: { radius: 7.6, height: 1.2 },
  minka: { radius: 9.5, height: 9.3 },
  bollard: { radius: 0.2, height: 1.0 },
  bridge_rail: { radius: 2.1, height: 1.8 },
  crest_lantern: { radius: 0.4, height: 3.7 },
  inlet_gate: { radius: 3.9, height: 6.2 },
  ...NEON_SIZE,
};

/** The torii's shape at scale 1, in metres from its base (the road under its middle): posts
 *  `post` thick, sunk `sink` below the base to reach the ground on banks, the tie beam (nuki) from
 *  `nuki` up, the top lintel (kasagi) up to `top`, and a hung lantern's foot at `lantern`. Trees
 *  keep `behind` metres clear behind them. */
export const TORII = { post: 0.8, nuki: 11.2, top: 15.6, sink: 6, behind: 4, lantern: 9.1 };
/** The floating gate in Mirror Lake, off the causeway's north end (the lake mirrors it). */
export function floatingTorii(): FixedProp {
  const scale = 1.3;
  return {
    kind: 'torii', x: 5, z: -800, y: 0, rot: 0, scale, water: true, radius: (10.5 + TORII.behind) * scale, height: TORII.top * scale,
    variant: 2, arch: { half: 10.5 * scale, clear: TORII.nuki * scale, post: (TORII.post / 2) * scale },
  };
}
/** Lantern strings over Lantern Street: poles beyond the barrier, the wire's lowest point `wire`
 *  metres up and the lanterns hanging below it. */
export const STRING = { wire: 8.1, lanterns: 7.3, every: 25 };

/** Yaw that turns a prop's local +x along the road's right at sample i (an arch spans the road). */
const across = (t: Track, i: number) => Math.atan2(-t.rz[i], t.rx[i]);
/** Yaw that turns a prop's front (+z) to face the road from the side it stands on. */
const facing = (t: Track, i: number, side: number) => Math.atan2(-t.rx[i] * side, -t.rz[i] * side);

/** The torii tunnel: about 160 gates 2.4-3.0 m apart from road s 1000 to 1440, their posts 0.6 m
 *  beyond the wall line so they are the tunnel's wall (the road has no rail there), a paper
 *  lantern under every eighth; then 80 m of open approach and the great gate at the precinct, 1.6
 *  times the size, its posts 2.5 m beyond the barrier. */
export const TUNNEL = { from: 1000, to: 1440, great: 1522 };

function toriiRun(t: Track, out: FixedProp[]) {
  const { from, to, great } = TUNNEL;
  const widest = (a: number, b: number) => {
    let w = 0;
    for (let s = a; s <= b; s += t.ds) w = Math.max(w, t.wallOffset(Math.round(s / t.ds)));
    return w;
  };
  const gate = (s: number, half: number, scale: number, lantern: boolean, wall: boolean) => {
    const i = Math.round(s / t.ds);
    out.push({
      kind: 'torii', x: t.x[i], z: t.z[i], y: t.y[i], rot: across(t, i), scale, radius: (half + TORII.behind) * scale,
      height: TORII.top * scale, variant: lantern ? 1 : 0,
      arch: { half: half * scale, clear: (lantern ? TORII.lantern : TORII.nuki) * scale, post: (TORII.post / 2) * scale, wall },
    });
  };
  const half = widest(from - 10, to + 10) + 0.6 + TORII.post / 2;
  let s = from, k = 0;
  while (s <= to) {
    gate(s, half, 1, k % 8 === 4, true);
    // spacing wanders between 2.4 and 3.0 m so the gates never beat at one steady rhythm
    s += 2.4 + 0.6 * (0.5 + 0.35 * Math.sin(k * 0.9) + 0.15 * (hash2(k, 77) * 2 - 1));
    k++;
  }
  gate(great, widest(great - 10, great + 10) + 2.5 + TORII.post / 2, 1.6, false, false);
}

/** Samples on Lantern Street, in road order (both routes drive it). */
function streetSamples(t: Track) {
  const out: number[] = [];
  const end = t.closed ? t.n : t.raceEnd + 1;
  for (let i = 0; i < end; i++) if (Math.abs(t.x[i] + 528) < 12 && t.z[i] > -330 && t.z[i] < 50) out.push(i);
  return out;
}

/** How far sample i is (m, along the road) from the nearest start or finish line. */
function lineGap(t: Track, i: number) {
  const d = (a: number) => {
    const k = Math.abs(i - a);
    return (t.closed ? Math.min(k, t.n - k) : k) * t.ds;
  };
  return Math.min(d(t.startIndex), d(t.finishIndex));
}

/** Smallest gap (m) from (x, z) to the wall line of any part of the road. */
function wallGap(t: Track, x: number, z: number) {
  let best = Infinity;
  const segs = t.closed ? t.n : t.n - 1;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n;
    const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f) - (t.wallOffset(i) * (1 - f) + t.wallOffset(j) * f));
  }
  return best;
}

/** Is road metre s inside a ramp's flight zone (GAMEPLAY.md 11.4)? A circuit's zone may pass the lap. */
function inFlightZone(t: Track, s: number) {
  return rampFlightZones(t.def).some((z) => [s, s + t.length, s - t.length].some((v, n) => (n === 0 || t.closed) && v >= z.from && v <= z.to));
}

/** Lantern strings across the street every 25 m, never within 15 m of a gantry or over a ramp's
 *  flight, and only where both poles stand clear of every part of the road (not on a hairpin);
 *  townhouses in rows down both sides, set back beyond the barrier. */
function street(t: Track, out: FixedProp[]) {
  const ids = streetSamples(t);
  if (!ids.length) return;
  let last = -Infinity, k = 0;
  for (const i of ids) {
    const s = i * t.ds;
    if (Math.abs(s - last) < STRING.every || lineGap(t, i) < 15 || inFlightZone(t, s)) continue;
    last = s;
    // posts 2.5 m beyond the widest wall line the wire's span could meet
    let wall = 0;
    for (let d = -3; d <= 3; d++) wall = Math.max(wall, t.wallOffset(t.closed ? (i + d + t.n) % t.n : Math.min(t.n - 1, Math.max(0, i + d))));
    const half = wall + 2.75;
    const rot = across(t, i), ux = Math.cos(rot), uz = -Math.sin(rot);
    if (Math.min(wallGap(t, t.x[i] + ux * half, t.z[i] + uz * half), wallGap(t, t.x[i] - ux * half, t.z[i] - uz * half)) < 2.75) continue;
    out.push({
      kind: 'lantern_string', x: t.x[i], z: t.z[i], y: t.y[i], rot, radius: half + 0.6, height: STRING.wire + 0.6,
      variant: (k++ % 4) / 4, arch: { half, clear: STRING.lanterns - 0.45, post: 0.12, wall: true },
    });
  }
  // townhouses: a row each side, about 9.5 m apart, with a gap here and there for a lane
  for (const side of [-1, 1]) {
    let along = 0, n = 0;
    for (let a = 1; a < ids.length; a++) {
      const i = ids[a];
      if (ids[a] !== ids[a - 1] + 1) continue;
      along += t.ds;
      if (along < 9.6) continue;
      along = 0;
      n++;
      if (t.z[i] < -300 || t.z[i] > 30 || hash2(i, side * 13) < 0.12) continue; // the plaza; a lane
      const kind = hash2(i * 3, side) < 0.62 ? 'townhouse' : 'townhouse_b';
      // the fronts are the street's wall: their eaves 0.8 m beyond the wall line
      out.push(lineAt(t, i, side, kind, STREET_FRONT, { variant: (n * 0.37) % 1 }));
    }
  }
  // Neon Lantern Street: taller city blocks behind the houses, their lit windows and neon above the
  // roofs; market stalls and vending machines in the lanes between the houses
  for (const side of [-1, 1]) {
    let along = 7 * (side + 2), n = 0;
    for (let a = 1; a < ids.length; a++) {
      const i = ids[a];
      if (ids[a] !== ids[a - 1] + 1) continue;
      along += t.ds;
      if (along < 16) continue;
      along = 0;
      n++;
      if (t.z[i] < -290 || t.z[i] > 40) continue;
      out.push(lineAt(t, i, side, 'city_block', STREET_FRONT + 13.5, { variant: (n * 0.29 + (side > 0 ? 0.5 : 0)) % 1 }));
    }
    along = 0;
    for (let a = 1; a < ids.length; a++) {
      const i = ids[a];
      if (ids[a] !== ids[a - 1] + 1) continue;
      along += t.ds;
      if (along < 9.6) continue;
      along = 0;
      // the lanes: where the house rows leave a gap (the same test as above)
      if (t.z[i] < -300 || t.z[i] > 30 || hash2(i, side * 13) >= 0.12) continue;
      out.push(lineAt(t, i, side, 'stall', STREET_FRONT + 0.4, { variant: hash2(i, 5) }));
      out.push(lineAt(t, i + 2, side, 'vending', STREET_FRONT + 2.6, { variant: hash2(i, 9) }));
    }
  }
  // wooden bollards along both edges, every 6 m, where the street has no rail
  for (const side of [-1, 1]) {
    let along = 6;
    for (let a = 1; a < ids.length; a++) {
      const i = ids[a];
      if (ids[a] !== ids[a - 1] + 1) continue;
      along += t.ds;
      if (along < 6 || lineGap(t, i) < 12 || t.barrierAt?.(i) !== 'none') continue;
      along = 0;
      out.push(lineAt(t, i, side, 'bollard', 0.5));
    }
  }
}

/** How far the townhouse fronts stand beyond Lantern Street's wall line (m). */
const STREET_FRONT = 0.8;

/** A prop lining the road at sample i on `side`: its footprint `lining` metres beyond the wall
 *  line (with a little to spare on a bend), facing the road. */
function lineAt(t: Track, i: number, side: number, kind: string, lining: number, extra: Partial<FixedProp> = {}): FixedProp {
  const r = extra.radius ?? PROP_SIZE[kind].radius * (extra.scale ?? 1);
  const off = (t.wallOffset(i) + lining + r + 0.15) * side;
  return { kind, x: t.x[i] + t.rx[i] * off, z: t.z[i] + t.rz[i] * off, rot: facing(t, i, side), lining, ...extra };
}

/** Bamboo in two staggered rows along both sides of the Bamboo Esses, 1.5 and 3 m beyond the
 *  wall line, so the culms lean in over the road. */
function bambooRows(t: Track, out: FixedProp[]) {
  const from = Math.round(450 / t.ds), to = Math.round(960 / t.ds);
  for (const side of [-1, 1]) {
    for (const [lining, every, shift] of [[1.5, 3.3, 0], [3.0, 4.2, 1.7]] as [number, number, number][]) {
      let s = from * t.ds + shift, k = 0;
      while (s < to * t.ds) {
        const i = Math.round(s / t.ds);
        const clump = lineAt(t, i, side, 'bamboo_row', lining, { variant: (k % 3) / 3 + 0.1, rot: hash2(i, side * 7 + lining) * Math.PI * 2 });
        // set back by its whole spread, but a grove is seen through between the culms: its
        // footprint (what a trackside camera can't see past) is the thick of the clump only
        clump.radius = 0.55;
        out.push(clump);
        s += every * (0.85 + 0.3 * hash2(k, side * 11 + lining));
        k++;
      }
    }
  }
}

/** The shrine: the pagoda and the hall either side of the precinct's road, the red bridge over the
 *  koi pond's waist (under the garden glide), the floating gate in the lake, stone lanterns along
 *  the precinct, the pond and the causeway, and banners on the terrace. */
function shrine(t: Track, out: FixedProp[]) {
  // from the lake circuit the pagoda is seen from 600 m and more: it stands taller there
  const pagoda = t.def.id === 'japan-lake' ? 1.4 : 1;
  out.push({ kind: 'pagoda', x: -80, z: 255, y: PRECINCT.y - 0.3, rot: Math.PI / 2, scale: pagoda });
  out.push({ kind: 'hall', x: 12, z: 248, y: PRECINCT.y - 0.3, rot: -Math.PI / 2 });
  // a stone lantern on the pond's island, far under the garden glide
  out.push({ kind: 'stone_lantern', x: POND.island.x, z: POND.island.z, rot: 0.4, variant: 0.8, underGlide: true });
  const waist = POND.lobes[2];
  out.push({ kind: 'red_bridge', x: waist.x, z: waist.z, y: POND.water - 0.2, rot: Math.PI / 2, underGlide: true, water: true });
  // the floating gate, its posts lit from below after dark
  out.push(floatingTorii());
  // the precinct: an avenue of lanterns 8 m apart, and banners, both sides of the road from the
  // great gate to the terrace
  for (let z = PRECINCT.z1 - 8; z > PRECINCT.z0 + 18; z -= 8) {
    for (const side of [-1, 1]) out.push({ kind: 'stone_lantern', x: AXIS_X + side * 14.2, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2, variant: 0.2 });
  }
  precinct(out);
  for (let z = PRECINCT.z1 - 14; z > PRECINCT.z0 + 24; z -= 24) {
    for (const side of [-1, 1]) out.push({ kind: 'banner', x: AXIS_X + side * 16.4, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
  }
  // round the pond, clear of the flight lane
  for (const [x, z] of [[-74, 60], [-71, 106], [-6, 86], [-5, 42], [-58, 118]] as [number, number][]) {
    out.push({ kind: 'stone_lantern', x, z, rot: Math.atan2(-40 - x, 72 - z), variant: 0.8 });
  }
  // the causeway's parapets, outside the barrier (none on the hump bridge), burning bright
  for (let z = -186; z > -890; z -= 24) {
    if (z < -548 && z > -612) continue;
    for (const side of [-1, 1]) out.push({ kind: 'stone_lantern', x: AXIS_X + side * 14.3, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2, variant: 0.8 });
  }
  humpBridge(t, out);
}

/** The precinct's edge and grounds: a vermilion fence round it (left out where the road and the
 *  glide pass), sacred cedars in the corners, the purification pavilion, the bell tower and the
 *  prayer-plaque rack, all clear of the road and the flight. */
function precinct(out: FixedProp[]) {
  const { x0, x1, z0, z1 } = PRECINCT;
  const edge = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 8.2);
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      out.push({ kind: 'fence', x: ax + (bx - ax) * f, z: az + (bz - az) * f, rot: Math.atan2(-(bz - az), bx - ax) });
    }
  };
  edge(x0, z0, x0, z1); edge(x1, z0, x1, z1); edge(x0, z1, x1, z1); edge(x0, z0, x1, z0);
  const cedars: [number, number][] = [[-160, 336], [-163, 300], [-158, 168], [78, 338], [82, 300], [80, 170], [-122, 340], [44, 342], [-166, 232]];
  cedars.forEach(([x, z], k) => out.push({ kind: 'sacred_cedar', x, z, rot: k * 1.7, variant: (k * 0.37) % 1 }));
  out.push({ kind: 'temizuya', x: -12, z: 318, rot: -Math.PI / 2 });
  out.push({ kind: 'bell_tower', x: -128, z: 318, rot: 0.2 });
  out.push({ kind: 'ema', x: -70, z: 302, rot: Math.PI / 2, variant: 0.3 });
  out.push({ kind: 'ema', x: -70, z: 292, rot: Math.PI / 2, variant: 0.6 });
}

/** The hump bridge over the boat channel: a vermilion railing behind both stone parapets and a
 *  lantern post either side of the crest. */
function humpBridge(t: Track, out: FixedProp[]) {
  const span: number[] = [];
  const end = t.closed ? t.n : t.raceEnd + 1;
  for (let i = 0; i < end; i++) if (Math.abs(t.x[i] - AXIS_X) < 20 && t.z[i] > CHANNEL.z0 - 22 && t.z[i] < CHANNEL.z1 + 22) span.push(i);
  if (!span.length) return;
  let crest = span[0];
  for (const i of span) if (t.y[i] > t.y[crest]) crest = i;
  for (const side of [-1, 1]) {
    // 4 m lengths (thin, so footprints of their own width), stepping up and over the hump
    for (let a = 1; a < span.length - 1; a += 2) {
      const i = span[a];
      const last = a <= 1 || a >= span.length - 3;
      out.push(lineAt(t, i, side, 'bridge_rail', 0.5, { y: t.y[i], radius: 0.12, height: 2.3, variant: last ? 0.9 : 0.1, water: true }));
    }
    out.push(lineAt(t, crest, side, 'crest_lantern', 0.5, { y: t.y[crest], water: true }));
  }
}

/** Reed beds where the lake meets the shore (and round Heron Inlet), in patches, kept clear of the
 *  causeway and the plaza's view. */
function reedBeds(t: Track, out: FixedProp[]) {
  const shoreAt = (cx: number, cz: number, rx: number, rz: number, a: number) => {
    // walk out from inside the water until the ground rises through 0.2 m
    let lo = 0.85, hi = 1.25;
    const h = (f: number) => naturalHeight(cx + Math.cos(a) * rx * f, cz + Math.sin(a) * rz * f) - 0.2;
    if (h(lo) > 0 || h(hi) < 0) return null;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (h(m) < 0) lo = m; else hi = m; }
    return [cx + Math.cos(a) * rx * lo, cz + Math.sin(a) * rz * lo] as [number, number];
  };
  const bed = (cx: number, cz: number, rx: number, rz: number, steps: number, keep: (x: number, z: number) => boolean) => {
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const p = shoreAt(cx, cz, rx, rz, a);
      if (!p || !keep(p[0], p[1]) || regionNoise(p[0], p[1], 0.02) < 0.15) continue;
      for (let j = 0; j < 2; j++) {
        const x = p[0] + (hash2(k, j * 5 + 1) - 0.5) * 4, z = p[1] + (hash2(k, j * 5 + 2) - 0.5) * 4;
        if (!clearOf(t, x, z, PROP_SIZE.reeds.radius)) continue;
        out.push({ kind: 'reeds', x, z, y: Math.max(-0.35, naturalHeight(x, z)) - 0.05, rot: hash2(k, j) * 6.28, variant: hash2(j, k * 3), water: true });
      }
    }
  };
  // the west half only (its shore is what the roads look across), not by the causeway or in
  // the plaza's view
  bed(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 420, (x, z) => x < AXIS_X - 30 && !(z > -420 && x < -470 && x > -600));
  bed(INLET.x, INLET.z, INLET.rx, INLET.rz, 110, () => true);
}

/** A glide corridor's half-width (m): sceneryLayout's GLIDE_HALF_WIDTH, not imported because that
 *  module imports the cities (check-world catches any drift between the two). */
const GLIDE_HALF_WIDTH = 8.6;

/** True when a footprint of radius r at (x, z) keeps the corridor rule's 4 m (and a little) from
 *  the road and from every glide (props standing in water are not left out by the placer). */
function clearOf(t: Track, x: number, z: number, r: number) {
  if (wallGap(t, x, z) + 0.4 - r < 4.3) return false;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    if (Math.hypot(x - ax - dx * f, z - az - dz * f) - GLIDE_HALF_WIDTH - r < 4.3) return false;
  }
  return true;
}

/** Where the land around (x, z) first rises above the water, walking from (x, z) along (dx, dz). */
function shoreFrom(x: number, z: number, dx: number, dz: number) {
  for (let d = 0; d < 300; d += 0.5) if (naturalHeight(x + dx * d, z + dz * d) > 0.15) return [x + dx * d, z + dz * d] as [number, number];
  return [x, z] as [number, number];
}

/** The north shore's boathouse with its pier, a jetty in Heron Inlet with the glide's far-bank
 *  gate beside the landing, and thatched farmhouses in the fields. */
function lakeside(t: Track, out: FixedProp[]) {
  const wet = (kind: string, x: number, z: number, y: number, rot: number) => {
    if (clearOf(t, x, z, PROP_SIZE[kind].radius)) out.push({ kind, x, z, y, rot, water: true });
  };
  const [bx, bz] = shoreFrom(-300, -700, 0, -1);
  wet('boathouse', bx, bz + 1, 0, 0);
  const [jx, jz] = shoreFrom(INLET.x, INLET.z, -1, 0);
  wet('jetty', jx - 1, jz, 0, Math.PI / 2);
  const [gx, gz] = shoreFrom(-500, -650, 0, -1);
  wet('inlet_gate', gx, gz - 1.5, 0.25, 0);
  // Heron Inlet's glide aims at an uplit torii over the road 40 m past the landing, Takane behind it
  if (t.def.id === 'japan-lake' && t.gates.length) {
    const i = t.idx(t.gates[0].land + Math.round(40 / t.ds)), scale = 0.85;
    let wall = 0;
    for (let d = -5; d <= 5; d++) wall = Math.max(wall, t.wallOffset(t.idx(i + d)));
    const half = wall + 2.5 + (TORII.post / 2) * scale;
    out.push({
      kind: 'torii', x: t.x[i], z: t.z[i], y: t.y[i], rot: across(t, i), scale, radius: half + TORII.behind * scale,
      height: TORII.top * scale, variant: 2, arch: { half, clear: TORII.nuki * scale, post: (TORII.post / 2) * scale },
    });
  }
  // farms in the fields below the tunnel (seen from the sprint only) and north of the inns
  const farms: [number, number, number][] = [[-390, -1060, 0.1], [-200, -1075, -0.2]];
  if (t.def.id === 'japan-gates') farms.push([-660, 650, 0.3], [-740, 560, 1.1], [-210, 770, -0.4], [-330, 790, 0.6]);
  farms.forEach(([x, z, rot], k) => out.push({ kind: 'minka', x, z, rot, variant: (k * 0.41) % 1 }));
}

/** Inns along the north shore, facing the lake across the shore road. */
const INNS: [number, number][] = [[-396, -937], [-357, -945], [-318, -950], [-279, -953], [-238, -954], [-198, -952], [-158, -948]];

/** Banners on the lakeside plaza at the end of Lantern Street. */
/** City blocks either side of the view north from the plaza (x, z, look). */
const PLAZA_BLOCKS: [number, number, number][] = [[-590, -340, 0.12], [-600, -375, 0.47], [-585, -405, 0.81], [-470, -345, 0.33], [-455, -380, 0.66]];
/** Cherry trees round the plaza's edges, clear of the view and the roads (x, z, look). */
const PLAZA_SAKURA: [number, number, number][] = [[-566, -338, 0.1], [-572, -356, 0.4], [-569, -378, 0.7], [-494, -338, 0.25], [-489, -356, 0.55], [-506, -400, 0.85], [-575, -395, 0.95], [-480, -410, 0.15]];
const PLAZA_BANNERS: [number, number][] = [[-556, -352], [-551, -366], [-506, -352], [-511, -366]];

/** Roadside scenes all along a route, every ~170 m on alternating sides, away from the start and
 *  finish, the glides, bridges, Lantern Street and the precinct: a red pagoda with cherry trees
 *  round it, a night market (stalls, a lantern stand, vending machines and neon poles), or a
 *  grove of cherry trees. Each is kept only where its ground is level with the road, dry, and
 *  clear of every other part of the road. */
function vignettes(t: Track, out: FixedProp[]) {
  const last = t.closed ? t.n : t.raceEnd;
  const street = new Set(streetSamples(t));
  const sea = t.def.land.seaLevel ?? -Infinity;
  const ok = (p: FixedProp, i: number) => {
    const r = p.radius ?? PROP_SIZE[p.kind].radius * (p.scale ?? 1);
    if (wallGap(t, p.x, p.z) < r + 0.3) return false;
    const h = t.terrainHeight(p.x, p.z, i);
    if (Math.abs(h - t.y[i]) > 3.5) return false;
    if (h < sea + 0.6 || waterAt(p.x, p.z) !== null) return false;
    if (p.x > PRECINCT.x0 - 20 && p.x < PRECINCT.x1 + 20 && p.z > PRECINCT.z0 - 20 && p.z < PRECINCT.z1 + 20) return false;
    if (plazaView(p.x, p.z)) return false;
    if (out.some((q) => { const qr = q.radius ?? PROP_SIZE[q.kind]?.radius ?? 2; return qr > 1 && Math.hypot(q.x - p.x, q.z - p.z) < r + qr; })) return false;
    return true;
  };
  // an avenue of cherry trees down both verges of the causeway across the lake
  for (let s = 0; s < last * t.ds; s += 26) {
    const i = Math.round(s / t.ds) % t.n;
    if (Math.abs(t.x[i] - CAUSEWAY.x) > CAUSEWAY.half || t.z[i] > CAUSEWAY.z0 - 30 || t.z[i] < CAUSEWAY.z1 + 30 || lineGap(t, i) < 30) continue;
    for (const side of [-1, 1]) {
      const p = lineAt(t, i, side, 'sakura', 1.0, { variant: hash2(i, side + 7), scale: 0.8 });
      if (ok(p, i)) out.push(p);
    }
  }
  let n = 0;
  for (let s = 120; s < last * t.ds; s += 170) {
    const i = Math.round(s / t.ds) % t.n;
    if (street.has(i) || lineGap(t, i) < 40 || inFlightZone(t, s) || t.bridge[i]) continue;
    const side = hash2(i, 71) < 0.5 ? -1 : 1;
    const kind: number = n++ % 3 === 0 ? 0 : n % 5 === 0 ? 3 : 1;
    const group: FixedProp[] = [];
    const at = (di: number, k: string, lining: number, v = hash2(i + di, k.length)) => lineAt(t, Math.min(last - 1, Math.max(0, i + di)), side, k, lining, { variant: v });
    const step = Math.max(1, Math.round(5 / t.ds));
    if (kind === 0) {
      // a pagoda needs the most level ground: try a few spots either side, nearer and further back
      let placed: FixedProp | null = null;
      for (const [sd, lining, di] of [[side, 8, 0], [side, 18, 0], [-side, 8, 0], [-side, 18, 0], [side, 12, 6 * step], [-side, 12, -6 * step]] as [number, number, number][]) {
        const p = lineAt(t, Math.min(last - 1, Math.max(0, i + di)), sd, 'red_pagoda', lining);
        if (ok(p, i)) { placed = p; break; }
      }
      if (placed) {
        out.push(placed);
        // cherry trees round its foot
        const r = PROP_SIZE.red_pagoda.radius + 3;
        for (let a = 0; a < 5; a++) {
          const ang = placed.rot + Math.PI * (0.65 + a * 0.18) * (a % 2 ? 1 : -1);
          group.push({ kind: 'sakura', x: placed.x + Math.sin(ang) * r, z: placed.z + Math.cos(ang) * r, rot: a * 1.3, variant: hash2(i, a) });
        }
      }
    } else if (kind === 1) {
      group.push(at(-step, 'stall', 1.2), at(0, 'stall', 1.2), at(step, 'stall', 1.2), at(2 * step, 'vending', 1.6));
      group.push(at(-2 * step, 'neon_pole', 0.4), at(3 * step, 'neon_pole', 0.4), at(Math.round(step / 2), 'lantern_stand', 6));
      group.push(at(-4 * step, 'sakura', 5), at(5 * step, 'sakura', 6));
    } else {
      for (let k = -2; k <= 2; k++) group.push(at(k * 2 * step, 'sakura', 2.5 + (k & 1) * 5));
    }
    for (const p of group) if (ok(p, i)) out.push(p);
  }
}

function fixed(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  if (t.def.id === 'japan-gates') {
    toriiRun(t, out);
    bambooRows(t, out);
  }
  street(t, out);
  shrine(t, out);
  reedBeds(t, out);
  lakeside(t, out);
  for (const [x, z] of INNS) out.push({ kind: 'inn', x, z, rot: 0 });
  for (const [x, z] of PLAZA_BANNERS) out.push({ kind: 'banner', x, z, rot: Math.atan2(-530 - x, -340 - z) });
  // the plaza's skyline, seen past the grid toward Mount Takane: city blocks either side and the
  // vermilion pagoda lit storey by storey, with cherry trees in front
  const faceAxis = (x: number, z: number) => Math.atan2(-530 - x, -320 - z);
  out.push({ kind: 'red_pagoda', x: -500, z: -410, rot: faceAxis(-500, -410) });
  for (const [x, z, v] of PLAZA_BLOCKS) out.push({ kind: 'city_block', x, z, rot: faceAxis(x, z), variant: v });
  for (const [x, z, v] of PLAZA_SAKURA) out.push({ kind: 'sakura', x, z, rot: v * 6.28, variant: v });
  vignettes(t, out);
  return out;
}

export const kit: CityKit = {
  scenery: {
    kinds: SCENERY_KINDS,
    radius: KIND_RADIUS,
    shadowless: ['shrub'],
    // the cherry trees are the detailed tree here, and there are many: full detail only close by
    lodAt: { blossom: 95 },
    bands: BANDS,
    pick: pickKind,
    scale(kind, v, far) {
      const s = kind === 'shrub' ? 0.7 + v * 0.7 : kind === 'rock' ? 0.5 + v * 1.3 : kind === 'bamboo' ? 0.9 + v * 0.6 : 0.82 + v * 0.45;
      return far && kind === 'shrub' ? s * 1.3 : s;
    },
    // on a slope a flat base set at its centre's height hangs off the downhill side, so rocks
    // and shrubs settle into the face by its steepness (rocks gather on the steepest ground)
    drop(kind, scale, slope) {
      return kind === 'rock' ? (0.3 + 0.75 * slope) * scale : kind === 'shrub' ? 0.2 + 0.6 * slope * scale : 0.25;
    },
  },
  props: { sizes: PROP_SIZE, wants: () => [], fixed },
  barriers: { wood: { colour: '#5a3b28' }, stone: { colour: '#a8a49a' } },
};
