// The Amazon scenery scatter (ATMOSPHERE.md 3.4): the kit's pick() on the engine's band grid,
// with the engine's clearance rules, on both routes. Prints instances per kind per preset, and
// the per-frame cost (draw calls, triangles in the main and shadow passes) at camera spots along
// each route, low golden sun and midday sun. Run: npx tsx scatter.ts [sprint|circuit] [csv]
(globalThis as any).__CITY = 'amazon';
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { AMAZON_LAND } from '../sim/land';
import { plateauWaterAt, canopyTop } from '../sim/src/world/amazon';
import { itemClearance, glideDistance, GLIDE_HALF_WIDTH } from '../sim/src/world/sceneryLayout';
import { hash2 } from '../sim/src/core/rng';
import { buildCells, frameCost, PRESETS, sunDir, type Item, type KindCost } from './view';
import { amazonKind, AMAZON_KINDS, tris } from './kinds';

/** Footprint radius at scale 1 (the clearance rule's), as LAYOUT.md 4.2. */
export const RADIUS: Record<string, number> = { kapok: 5.0, canopy: 3.5, palm: 2.0, understory: 1.6, strangler: 2.4, rock: 1.3 };
/** Kinds whose detailed trees go into the sun's shadow set (understory and rock never cast). */
export const CASTERS = ['kapok', 'canopy', 'palm', 'strangler'];
/** the asks of ATMOSPHERE.md 1.2: per-kind LOD distances and simple trees in the far shadow set */
export const OPTS = { lodAt: { kapok: 120, canopy: 160, palm: 110, strangler: 120, understory: 70, rock: 50 } as Record<string, number>, shadowLodBeyond: 60 };
if (process.env.NOASK) { (OPTS as any).lodAt = undefined; (OPTS as any).shadowLodBeyond = undefined; }
const BANDS = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];
/** Lowest ground a plant may stand on (the coast uses 1.0; the flooded forest's hummocks are 0.9). */
const MIN_GROUND = 0.5;

type W = Partial<Record<string, number>>;
/** Weights per candidate (the rest of 1 is "nothing here"); rd = metres from the road's centre line.
 *  Near band: a wall of forest at the road, thinning out to 150 m where the canopy shell takes over;
 *  understory only where a driver sees it; each biome keeps to 4 kinds so a 160 m cell costs at most
 *  4 draws. Far band (150-720 m): only what stands above the shell (emergent kapoks, tall crowns) and
 *  the palms of the open wetlands. */
export function weights(biome: string, h: number, slope: number, rd: number, far: boolean, x = 0, z = 0): W {
  const grove = inGrove(x, z), fig = patch(x, z, 2, 0.4), scree = patch(x, z, 3, 0.5);
  if (far) switch (biome) {
    case 'varzea': case 'terra': return { canopy: 0.06, kapok: 0.04 };
    case 'flooded': return { canopy: 0.12, palm: 0.22 };
    case 'beach': return h > 1.6 ? { palm: 0.08 } : {};
    default: return {};
  }
  const fall = rd < 50 ? 1 : Math.max(0.4, 1 - ((rd - 50) / 100) * 0.6); // 1 at 50 m, 0.4 at 150 m
  const under = rd < 45 ? 0.3 : 0;
  switch (biome) {
    case 'varzea': return { canopy: 0.3 * fall, kapok: grove ? 0.03 : 0, palm: (h < 4.5 ? 0.16 : h < 7 ? 0.06 : 0) * fall, understory: under };
    case 'terra': return { canopy: 0.32 * fall, kapok: grove ? 0.03 : 0, understory: under, strangler: fig ? 0.08 : 0 };
    case 'flooded': return { canopy: 0.18, palm: 0.26, understory: rd < 45 ? 0.04 : 0 };
    case 'face': return slope > 0.8 ? { rock: scree ? 0.25 : 0 } : { understory: under * 0.85, rock: scree ? 0.12 : 0, palm: 0.06, canopy: slope < 0.45 ? 0.1 : 0 };
    case 'beach': return h > 1.6 ? { palm: 0.07, rock: 0.03 } : {};
    case 'clearing': return { understory: 0.1, rock: 0.05 };
    default: return {}; // river, gorge, tepui
  }
}
/** Sparse kinds grow in patches: 320 m squares on the 160 m draw-cell grid, so a kind that has only a
 *  few trees costs draw calls in a few cells, not in all of them. Kapok groves also stand round the
 *  drift zones (GROVES, from grove.ts), so the buttresses line Buttress Alley and the Turnstile. */
export const GROVES: [number, number][] = [[92, 298], [71, 244], [19, 215], [-32, 184], [-75, 146], [-134, 135], [-189, 115], [-555, -11], [-595, -45], [988, -103], [1032, -66], [1044, -8], [1072, 43], [1059, 101], [1078, 157], [-507, 467], [-525, 519]];
export function patch(x: number, z: number, salt: number, share: number) {
  return hash2(Math.floor(x / 320) * 7 + salt, Math.floor(z / 320) * 13 - salt * 3) < share;
}
export function inGrove(x: number, z: number) {
  if (patch(x, z, 1, 0.3)) return true;
  for (const [gx, gz] of GROVES) if ((x - gx) ** 2 + (z - gz) ** 2 < 90 * 90) return true;
  return false;
}
/** scale and stretch ranges by kind: [scale lo, hi, stretch lo, hi] */
export const SIZE: Record<string, [number, number, number, number]> = {
  kapok: [0.85, 1.2, 0.95, 1.1], canopy: [0.8, 1.25, 0.85, 1.2], palm: [0.8, 1.25, 0.9, 1.4],
  understory: [0.7, 1.4, 0.85, 1.25], strangler: [0.8, 1.2, 0.9, 1.15], rock: [0.5, 1.9, 0.7, 1.1],
};

class DistanceField {
  private ox: number; private oz: number; private nx: number; private nz: number; private d: Float32Array;
  constructor(track: Track, pad: number, private cell = 16) {
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (let i = 0; i < track.n; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
    this.ox = minx - pad; this.oz = minz - pad;
    const nx = (this.nx = Math.ceil((maxx - minx + 2 * pad) / cell) + 1), nz = (this.nz = Math.ceil((maxz - minz + 2 * pad) / cell) + 1);
    const d = (this.d = new Float32Array(nx * nz).fill(1e9));
    for (let i = 0; i < track.n; i++) {
      const ix = Math.round((track.x[i] - this.ox) / cell), iz = Math.round((track.z[i] - this.oz) / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const jx = ix + a, jz = iz + b;
        if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
        const dd = Math.hypot(this.ox + jx * cell - track.x[i], this.oz + jz * cell - track.z[i]);
        if (dd < d[jz * nx + jx]) d[jz * nx + jx] = dd;
      }
    }
    const c = cell, c2 = cell * Math.SQRT2;
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const k = z * nx + x; let v = d[k];
      if (x > 0) v = Math.min(v, d[k - 1] + c);
      if (z > 0) { v = Math.min(v, d[k - nx] + c); if (x > 0) v = Math.min(v, d[k - nx - 1] + c2); if (x < nx - 1) v = Math.min(v, d[k - nx + 1] + c2); }
      d[k] = v;
    }
    for (let z = nz - 1; z >= 0; z--) for (let x = nx - 1; x >= 0; x--) {
      const k = z * nx + x; let v = d[k];
      if (x < nx - 1) v = Math.min(v, d[k + 1] + c);
      if (z < nz - 1) { v = Math.min(v, d[k + nx] + c); if (x < nx - 1) v = Math.min(v, d[k + nx + 1] + c2); if (x > 0) v = Math.min(v, d[k + nx - 1] + c2); }
      d[k] = v;
    }
  }
  dist(x: number, z: number) {
    const ix = Math.round((x - this.ox) / this.cell), iz = Math.round((z - this.oz) / this.cell);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return Infinity;
    return this.d[iz * this.nx + ix];
  }
}

export function place(track: Track, density: number): (Item & { radius: number })[] {
  const items: (Item & { radius: number })[] = [];
  const field = new DistanceField(track, 750);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const seed = Math.round(track.x[0] * 7 + track.z[0] * 13) | 0;
  const H = (x: number, z: number, rd: number) => (rd < 90 ? track.terrainHeight(x, z) : AMAZON_LAND.height(x, z));
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b], pad = band.to + 10;
    const x0 = Math.floor((minx - pad) / band.cell), x1 = Math.ceil((maxx + pad) / band.cell);
    const z0 = Math.floor((minz - pad) / band.cell), z1 = Math.ceil((maxz + pad) / band.cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const h1 = hash2(gx * 3 + b + seed, gz * 5 - b), h2 = hash2(gz * 7 + 11 + b, gx * 13 - seed);
      if (hash2(gx + 917 * b, gz - 331) > density) continue;
      const x = (gx + 0.15 + h1 * 0.7) * band.cell, z = (gz + 0.15 + h2 * 0.7) * band.cell;
      const rd = field.dist(x, z);
      if (rd < band.from || rd >= band.to) continue;
      const h = H(x, z, rd);
      if (h < MIN_GROUND || plateauWaterAt(x, z) !== null) continue;
      const e = 1.6;
      const slope = Math.hypot(H(x + e, z, rd) - h, H(x, z + e, rd) - h) / e;
      const w = weights(AMAZON_LAND.biome(x, z), h, slope, rd, band.far, x, z);
      let u = hash2(gx * 31 + b, gz * 17 + seed), kind: string | null = null;
      for (const k of AMAZON_KINDS) { const wk = w[k] ?? 0; if (u < wk) { kind = k; break; } u -= wk; }
      if (!kind) continue;
      const v = hash2(gx * 101 - b, gz * 7 + 3), sv = hash2(gz * 19, gx * 23 + b);
      const [s0, s1, t0, t1] = SIZE[kind];
      let scale = s0 + v * (s1 - s0), stretch = t0 + sv * (t1 - t0);
      if (band.far && kind === 'canopy') stretch *= 1.12; // far crowns poke through the canopy shell
      if (AMAZON_LAND.biome(x, z) === 'flooded' && kind === 'canopy') stretch *= 0.75;
      const radius = RADIUS[kind] * scale;
      const it = { kind, x, z, y: h - (kind === 'rock' ? 0.28 * scale : 0.25), scale, stretch, far: band.far, radius };
      if (rd < 90 + radius) { if (itemClearance(track, it as any) < 4.5) continue; }
      else if (track.gates.length && glideDistance(track, x, z) - radius - GLIDE_HALF_WIDTH < 4.5) continue;
      items.push(it);
    }
  }
  return items;
}

export function kindCosts(): Record<string, KindCost> {
  const out: Record<string, KindCost> = {};
  for (const k of AMAZON_KINDS) {
    const g0 = amazonKind(k, 0), g1 = amazonKind(k, 1);
    out[k] = { lod0: tris(g0), lod1: tris(g1), sphereR: g0.boundingSphere!.radius, height: g0.boundingBox!.max.y };
  }
  return out;
}

/** Camera spots: every `step` m along the race, 7 m behind and 2.6 m above the car, pitched 4 deg down. */
export function spots(track: Track, step: number, named: [string, number][] = []) {
  const out: { name: string; s: number; cam: { x: number; y: number; z: number; hx: number; hz: number; pitch: number }; focus: [number, number, number] }[] = [];
  const add = (name: string, s: number) => {
    const i = Math.min(track.n - 2, Math.max(0, Math.round(s / track.ds)));
    const hx = track.tx[i], hz = track.tz[i];
    out.push({ name, s, cam: { x: track.x[i] - hx * 7, y: track.y[i] + 2.6, z: track.z[i] - hz * 7, hx, hz, pitch: 0.07 }, focus: [track.x[i], track.y[i] + 0.6, track.z[i]] });
  };
  for (const [n, s] of named) add(n, s);
  const race = track.raceEnd * track.ds;
  for (let s = 40; s < race; s += step) add('', s);
  return out;
}

if (process.argv[1]?.endsWith('scatter.ts')) {
  const which = process.argv[2] ?? 'sprint';
  const t0 = Date.now();
  const track = new Track(which === 'circuit' ? circuit() : sprint());
  const costs = kindCosts();
  const named: [string, number][] = which === 'circuit'
    ? [['grid', 40], ['Buttress Alley', 300], ['the Hollow exit', 640], ['creek road', 900], ['boardwalk', 1250], ['lagoon lip', 1301]]
    : [['grid (pole)', 40], ['Buttress Alley', 420], ['the Hollow exit', 720], ['Caiman Crossing', 800], ['Turnstile hairpin', 1100], ['Canopy Stair', 1400], ['plateau', 1880], ['the Leap lip', 1962], ['Sun Terrace corner', 2300], ['causeway mid', 2830], ['the Lianas', 3250], ['finish', 3840]];
  const sp = spots(track, 50, named);
  // golden sprint: sun at 18.5 h with the recommended yaw (ATMOSPHERE.md 6.3); midday at 12.5 h
  const suns: [string, [number, number, number]][] = [['golden 18.5 h', sunDir(18.5, -1.25)], ['midday 12.5 h', sunDir(12.5, -1.25)]];
  console.log(`${which}: track built in ${Date.now() - t0} ms; kinds: ${Object.entries(costs).map(([k, c]) => `${k} ${c.lod0}/${c.lod1}`).join(', ')}`);
  for (const p of PRESETS) {
    const items = place(track, p.density);
    const count: Record<string, number> = {};
    for (const it of items) count[`${it.kind}${it.far ? '(far)' : ''}`] = (count[`${it.kind}${it.far ? '(far)' : ''}`] ?? 0) + 1;
    const cells = buildCells(items, costs);
    console.log(`\n[${p.name}] density ${p.density}, distance ${p.dist} m: ${items.length} items: ${Object.entries(count).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
    for (const [sn, sun] of suns) {
      let sumT = 0, maxT = 0, maxAt = '', sumD = 0, maxD = 0, sumS = 0, maxS = 0, n = 0;
      const lines: string[] = [];
      for (const s of sp) {
        const c = frameCost(cells, costs, p, s.cam, s.focus, sun, CASTERS, OPTS);
        if (s.name) lines.push(`  ${s.name.padEnd(20)} @${String(s.s).padStart(4)} m: draws ${String(c.draws).padStart(3)}, main ${(c.tris / 1000).toFixed(0).padStart(4)}k tris (${Object.entries(c.byKind).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}k`).join(', ')}), shadow ${(c.shadowTris / 1000).toFixed(0)}k (${c.shadowItems} trees)`);
        else { sumT += c.tris; sumD += c.draws; sumS += c.shadowTris; n++; if (c.tris > maxT) { maxT = c.tris; maxAt = `@${s.s}`; } maxD = Math.max(maxD, c.draws); maxS = Math.max(maxS, c.shadowTris); }
      }
      console.log(` sun ${sn}: every 50 m (${n} spots): main mean ${(sumT / n / 1000).toFixed(0)}k, max ${(maxT / 1000).toFixed(0)}k ${maxAt} m | draws mean ${(sumD / n).toFixed(0)}, max ${maxD} | shadow mean ${(sumS / n / 1000).toFixed(0)}k, max ${(maxS / 1000).toFixed(0)}k`);
      if (p.name === 'medium' || process.argv[3] === 'all') for (const l of lines) console.log(l);
    }
  }
  // canopy shell: the area it covers (beyond 140 m of the route, canopyTop > 0) at 12 m cells
  void canopyTop;
}
