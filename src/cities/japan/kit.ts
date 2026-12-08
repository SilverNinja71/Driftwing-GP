// Lake Kagami's kit: what grows where (cedars, red pines, blossom trees, bamboo, clipped shrubs and
// granite), and where the shrine, the gates, the lanterns and the village stand. Pure TS (no
// three.js): the placer, scripts/check-world.ts and the tests read it; art.ts draws it.

import type { Track } from '../../world/track';
import type { CityKit, FixedProp } from '../types';
import { regionNoise, treeDensity, pondD, AXIS_X, PRECINCT, POND, BOWL } from './land';
import { hash2 } from '../../core/rng';
import { smoothstep } from '../../core/math';

export const SCENERY_KINDS = ['cedar', 'pine', 'blossom', 'bamboo', 'shrub', 'rock'];

/** Footprint radius of each kind at scale 1 (canopy, not trunk: branches must stay clear too). */
const KIND_RADIUS: Record<string, number> = {
  cedar: 2.2, pine: 3.0, blossom: 3.2, bamboo: 2.4, shrub: 1.2, rock: 1.3,
};

// The scenery's shapes as bands (from art.ts): [radius, bottom, top] at scale 1.
const BANDS: Record<string, [number, number, number][]> = {
  cedar: [[0.4, 0, 3], [2.0, 3, 16]],
  pine: [[0.4, 0, 5.5], [2.8, 5, 9.6]],
  blossom: [[0.35, 0, 2.4], [3.0, 2.2, 7.2]],
  bamboo: [[1.6, 0, 12]],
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
      blossom = 0.4; pine = 0.3; shrub = 0.3; none = 2.2;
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
        blossom = 0.3; pine = 0.25; shrub = 0.2; rock = 0.04 + rocky * 0.2; none = 0.8;
      } else {
        const water = 1 - smoothstep(1.6, 2.4, pd);
        blossom = 0.1 + 0.22 * water; pine = 0.08 + 0.2 * water; shrub = 0.3 * (0.5 + grove);
        rock = (group > 0.45 ? 0.3 : 0.03) + rocky * 0.2; none = 1.3;
      }
      break;
    }
    case 'cedar':
      // the shrine's old cedar forest, with the odd blossom tree where the light gets in
      cedar = 0.9 * (0.55 + trees); blossom = 0.1 * smoothstep(0.55, 0.8, grove); rock = 0.04 + rocky * 0.3; none = 0.25;
      break;
    case 'bamboo':
      bamboo = 0.7; cedar = 0.3; none = 0.2;
      break;
    case 'shore':
      pine = 0.5; blossom = 0.3 * smoothstep(0.3, 0.6, grove); rock = 0.2 + rocky * 0.3; none = 1.4;
      break;
    case 'fields':
      blossom = 0.3 * smoothstep(0.5, 0.75, grove); shrub = 0.4; none = 4;
      break;
    case 'forest':
      cedar = 0.6 * (0.4 + trees); pine = 0.4 * (0.3 + trees); shrub = 0.08; rock = 0.04 + rocky * 0.3; none = 0.5;
      break;
    default:
      return null; // the precinct's gravel and the lake
  }
  if (plazaView(x, z)) { cedar = pine = blossom = bamboo = 0; shrub *= 0.5; }
  // steep ground: rocks and the odd shrub; the waterline: rocks only
  if (slope > 0.65) { cedar = pine = blossom = bamboo = 0; shrub *= 0.3; rock += 0.3; }
  if (h < 1.8) { cedar = pine = blossom = bamboo = shrub = 0; rock *= 0.6; none += 1; }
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
  pagoda: { radius: 8.5, height: 32 },
  hall: { radius: 16.5, height: 14 },
  red_bridge: { radius: 10.5, height: 4.5 },
  stone_lantern: { radius: 0.62, height: 2.7 },
  lantern_string: { radius: 11, height: 8.6 },
  townhouse: { radius: 6.6, height: 8.6 },
  townhouse_b: { radius: 6.4, height: 7.2 },
  inn: { radius: 10, height: 10.5 },
  banner: { radius: 0.5, height: 6.6 },
};

/** The torii's shape at scale 1, in metres from its base (the road under its middle): posts
 *  `post` thick, sunk `sink` below the base to reach the ground on banks, the tie beam (nuki) from
 *  `nuki` up, the top lintel (kasagi) up to `top`, and a hung lantern's foot at `lantern`. Trees
 *  keep `behind` metres clear behind them. */
export const TORII = { post: 0.8, nuki: 11.2, top: 15.6, sink: 6, behind: 4, lantern: 9.1 };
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

/** Lantern strings across the street every 25 m, never within 15 m of a gantry, and only where both
 *  poles stand clear of every part of the road (not on a hairpin); townhouses in rows down both
 *  sides, set back beyond the barrier. */
function street(t: Track, out: FixedProp[]) {
  const ids = streetSamples(t);
  if (!ids.length) return;
  let last = -Infinity, k = 0;
  for (const i of ids) {
    const s = i * t.ds;
    if (Math.abs(s - last) < STRING.every || lineGap(t, i) < 15) continue;
    last = s;
    // posts 2.5 m beyond the widest wall line the wire's span could meet
    let wall = 0;
    for (let d = -3; d <= 3; d++) wall = Math.max(wall, t.wallOffset(t.closed ? (i + d + t.n) % t.n : Math.min(t.n - 1, Math.max(0, i + d))));
    const half = wall + 2.75;
    const rot = across(t, i), ux = Math.cos(rot), uz = -Math.sin(rot);
    if (Math.min(wallGap(t, t.x[i] + ux * half, t.z[i] + uz * half), wallGap(t, t.x[i] - ux * half, t.z[i] - uz * half)) < 2.75) continue;
    out.push({
      kind: 'lantern_string', x: t.x[i], z: t.z[i], y: t.y[i], rot, radius: half + 0.6, height: STRING.wire + 0.6,
      variant: (k++ % 4) / 4, arch: { half, clear: STRING.lanterns - 0.45, post: 0.12 },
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
      const r = PROP_SIZE[kind].radius;
      const off = (t.wallOffset(i) - 0.4 + 4 + r + 0.7) * side;
      out.push({ kind, x: t.x[i] + t.rx[i] * off, z: t.z[i] + t.rz[i] * off, rot: facing(t, i, side), variant: (n * 0.37) % 1 });
    }
  }
}

/** The shrine: the pagoda and the hall either side of the precinct's road, the red bridge over the
 *  koi pond's waist (under the garden glide), the floating gate in the lake, stone lanterns along
 *  the precinct, the pond and the causeway, and banners on the terrace. */
function shrine(out: FixedProp[]) {
  out.push({ kind: 'pagoda', x: -80, z: 255, y: PRECINCT.y - 0.3, rot: Math.PI / 2 });
  out.push({ kind: 'hall', x: 12, z: 248, y: PRECINCT.y - 0.3, rot: -Math.PI / 2 });
  const waist = POND.lobes[2];
  out.push({ kind: 'red_bridge', x: waist.x, z: waist.z, y: POND.water - 0.2, rot: Math.PI / 2, underGlide: true, water: true });
  out.push({
    kind: 'torii', x: 5, z: -800, y: 0, rot: 0, scale: 1.3, water: true, radius: (10.5 + TORII.behind) * 1.3, height: TORII.top * 1.3,
    arch: { half: 10.5 * 1.3, clear: TORII.nuki * 1.3, post: (TORII.post / 2) * 1.3 },
  });
  // the precinct: lanterns and banners both sides of the road from the great gate to the terrace
  for (let z = PRECINCT.z1 - 8; z > PRECINCT.z0 + 18; z -= 12) {
    for (const side of [-1, 1]) out.push({ kind: 'stone_lantern', x: AXIS_X + side * 14.2, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
  }
  for (let z = PRECINCT.z1 - 14; z > PRECINCT.z0 + 24; z -= 24) {
    for (const side of [-1, 1]) out.push({ kind: 'banner', x: AXIS_X + side * 16.4, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
  }
  // round the pond, clear of the flight lane
  for (const [x, z] of [[-74, 60], [-71, 106], [-6, 86], [-5, 42], [-58, 118]] as [number, number][]) {
    out.push({ kind: 'stone_lantern', x, z, rot: Math.atan2(-40 - x, 72 - z) });
  }
  // the causeway's parapets, outside the barrier (none on the hump bridge)
  for (let z = -186; z > -890; z -= 24) {
    if (z < -548 && z > -612) continue;
    for (const side of [-1, 1]) out.push({ kind: 'stone_lantern', x: AXIS_X + side * 14.3, z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
  }
}

/** Inns along the north shore, facing the lake across the shore road. */
const INNS: [number, number][] = [[-396, -937], [-357, -945], [-318, -950], [-279, -953], [-238, -954], [-198, -952], [-158, -948]];

/** Banners on the lakeside plaza at the end of Lantern Street. */
const PLAZA_BANNERS: [number, number][] = [[-556, -352], [-551, -366], [-506, -352], [-511, -366]];

function fixed(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  if (t.def.id === 'japan-gates') toriiRun(t, out);
  street(t, out);
  shrine(out);
  for (const [x, z] of INNS) out.push({ kind: 'inn', x, z, rot: 0 });
  for (const [x, z] of PLAZA_BANNERS) out.push({ kind: 'banner', x, z, rot: Math.atan2(-530 - x, -340 - z) });
  return out;
}

export const kit: CityKit = {
  scenery: {
    kinds: SCENERY_KINDS,
    radius: KIND_RADIUS,
    shadowless: ['shrub'],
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
