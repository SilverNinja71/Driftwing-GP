// Greece's scenery kit run for real: the proposed pick() rules on the real Helionisos land and the
// real routes, placed and bucketed exactly as the game's sceneryLayout.ts / scenery.ts do (bands,
// cells, LOD swap, distance limits, frustum test), then counted from the race camera along each
// route for every preset. usage: tsx scatter.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight, biomeAt, coast, plateauEdgeX } from '../tools/greece-region';
import { Simplex, hash2 } from '/home/user/driftwing-gp/src/core/rng';
import { clamp, lerp, smoothstep } from '/home/user/driftwing-gp/src/core/math';
import { readFileSync, writeFileSync } from 'node:fs';
import { rowsFor, corridorGap as cgap } from './rows';

// ---------------------------------------------------------------------------- the kit (proposed)
export const KINDS = ['olive', 'cypress', 'pine', 'bush', 'rock', 'agave'] as const;
export type Kind = (typeof KINDS)[number];
export const RADIUS: Record<Kind, number> = { olive: 2.9, cypress: 0.95, pine: 5.2, bush: 1.3, rock: 1.6, agave: 1.3 };
/** triangles per instance [LOD0, LOD1], measured (kinds-existing.ts, kinds.ts) */
export const TRIS: Record<Kind, [number, number]> = { olive: [Number(process.env.OLT ?? 392), 50], cypress: [192, 90], pine: [356, 50], bush: [80, 40], rock: [80, 20], agave: [56, 21] };
const CASTS: Record<Kind, boolean> = { olive: true, cypress: true, pine: true, bush: false, rock: true, agave: false };

const nGrove = new Simplex(9011), nScrub = new Simplex(7723), nRocky = new Simplex(5531);
/** Proposed biome additions: Asprochori's lanes ('village') and the rim plateau ('plateau'). */
export function biomeGr(x: number, z: number, h: number): string {
  const b = biomeAt(x, z);
  if (b === 'beach' || b === 'rock' || b === 'town') return b;
  if (x < -990 && x > -1470 && z < -265 && z > -450 && h > 55) return 'village';
  if (b !== 'caldera' && z < -400 && x < plateauEdgeX(z) - 30 && x > -1900) return 'plateau';
  return b;
}
type Pick = { kind: Kind; scale: number; stretch: number; tint: number } | null;
/** SceneryKit.pick for Greece (weights are shares of the cell's chance; wNone = nothing grows) */
export function pick(biome: string, x: number, z: number, slope: number, h: number, roadDist: number, rnd: number, v: number): Pick {
  const grove = nGrove.noise(x * 0.0065, z * 0.0065) * 0.5 + 0.5;
  const scrub = nScrub.noise(x * 0.021, z * 0.021) * 0.5 + 0.5;
  const rocky = smoothstep(0.12, 0.35, slope) + (nRocky.noise(x * 0.03, z * 0.03) > 0.45 ? 0.35 : 0);
  let o = 0, c = 0, p = 0, b = 0, r = 0, a = 0, none = 1;
  // at most three kinds per biome, so a 160 m cell rarely holds more than three meshes (draw calls)
  switch (biome) {
    case 'olive': o = 0.3 + 0.95 * smoothstep(0.35, 0.65, grove); b = 0.22 + 0.2 * scrub; r = 0.05 + 0.3 * rocky; none = 0.9; break;
    case 'scrub': b = 0.8 + 0.4 * scrub; r = 0.15 + 0.5 * rocky; p = 0.55 * smoothstep(0.66, 0.85, grove); none = 1.0; break;
    case 'plateau': b = 0.45 + 0.3 * scrub; r = 0.2 + 0.4 * rocky; a = 0.1; none = 1.6; break;
    case 'caldera': b = 0.25; r = 0.2 + 0.3 * rocky; a = 0.2; none = 2.4; break; // the cliff-top lip: capers, thyme, agaves
    case 'rock': b = 0.25 + 0.2 * scrub; r = 0.35 + 0.4 * rocky; none = 2.2; break; // the Akropolis talus
    case 'town': c = 0.22; b = 0.3; none = 3.2; break; // houses (props) take most cells; potted olives are props
    case 'village': b = 0.35; a = 0.12; none = 4.0; break;
    case 'beach': r = 0.06; none = 3; break;
  }
  if (slope > 0.45) { o = c = p = 0; b *= 0.3; a *= 0.5; } // steep: rock and the odd bush or agave
  if (h < 2.4) { o = c = p = b = a = 0; r *= 0.6; none += 1; } // the shore
  if (roadDist < 12) { o *= 0.5; p *= 0.5; } // trees stand back a little; bushes and agaves line the verge
  { const BR = Number(process.env.BR ?? 1), AG = Number(process.env.AG ?? 1), OL = Number(process.env.OL ?? 1); b *= BR; r *= BR; a *= AG; o *= OL; }
  if (process.env.ROCKB && !['rock', 'caldera', 'scrub'].includes(biome)) r = 0;
  if (process.env.BUSHD && roadDist > Number(process.env.BUSHD)) b = 0;
  const total = o + c + p + b + r + a + none;
  let u = rnd * total;
  let kind: Kind | null = null;
  for (const [k, w] of [['olive', o], ['cypress', c], ['pine', p], ['bush', b], ['rock', r], ['agave', a]] as [Kind, number][]) {
    if ((u -= w) < 0) { kind = k; break; }
  }
  if (!kind) return null;
  const scale = kind === 'bush' ? 0.65 + v * 0.8 : kind === 'rock' ? 0.45 + v * 1.4 : kind === 'agave' ? 0.7 + v * 0.6 : 0.78 + v * 0.5;
  // tint: what the instance colour means for this kind (section 3 of ATMOSPHERE.md)
  const t = hash2(Math.floor(x * 3.1), Math.floor(z * 2.7));
  return { kind, scale, stretch: kind === 'cypress' ? 0.9 + v * 0.45 : 0.85 + (1 - v) * 0.35, tint: t };
}

// ---------------------------------------------------------------------------- placement (as sceneryLayout.ts)
const TR: Record<string, Track> = {};
function corridorGapR(routeId: string, x: number, z: number) { return cgap((TR[routeId] ??= new Track(GREECE_ROUTES[routeId]() as never)), x, z); }
interface Item { kind: Kind; x: number; y: number; z: number; scale: number; radius: number; far: boolean }
/** the design: no bush or agave in the far band (150-720 m); the ground's scrub dapple carries them there */
const NOFAR = (process.env.NOFAR ?? 'bush,agave').split(',');
const BANDS = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];

function distField(track: Track, pad: number, cell = 16) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const ox = minx - pad, oz = minz - pad, nx = Math.ceil((maxx - minx + 2 * pad) / cell) + 1, nz = Math.ceil((maxz - minz + 2 * pad) / cell) + 1;
  const d = new Float32Array(nx * nz).fill(1e9);
  for (let i = 0; i < track.n; i++) {
    const ix = Math.round((track.x[i] - ox) / cell), iz = Math.round((track.z[i] - oz) / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const jx = ix + a, jz = iz + b; if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
      const dd = Math.hypot(ox + jx * cell - track.x[i], oz + jz * cell - track.z[i]); const k = jz * nx + jx; if (dd < d[k]) d[k] = dd;
    }
  }
  const c2 = cell * Math.SQRT2;
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const k = z * nx + x; let v = d[k]; if (x > 0) v = Math.min(v, d[k - 1] + cell); if (z > 0) { v = Math.min(v, d[k - nx] + cell); if (x > 0) v = Math.min(v, d[k - nx - 1] + c2); if (x < nx - 1) v = Math.min(v, d[k - nx + 1] + c2); } d[k] = v; }
  for (let z = nz - 1; z >= 0; z--) for (let x = nx - 1; x >= 0; x--) { const k = z * nx + x; let v = d[k]; if (x < nx - 1) v = Math.min(v, d[k + 1] + cell); if (z < nz - 1) { v = Math.min(v, d[k + nx] + cell); if (x < nx - 1) v = Math.min(v, d[k + nx + 1] + c2); if (x > 0) v = Math.min(v, d[k + nx - 1] + c2); } d[k] = v; }
  return { minx, maxx, minz, maxz, dist(x: number, z: number) { const ix = Math.round((x - ox) / cell), iz = Math.round((z - oz) / cell); return ix < 0 || iz < 0 || ix >= nx || iz >= nz ? Infinity : d[iz * nx + ix]; } };
}
function corridorGap(track: Track, x: number, z: number) {
  let best = Infinity;
  track.forEachSampleNear(x, z, 40, (k) => {
    const a = k, b = Math.min(k + 1, track.n - 1);
    const ax = track.x[a], az = track.z[a], dx = track.x[b] - ax, dz = track.z[b] - az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - (lerp(track.halfW[a], track.halfW[b], t) + track.shoulder));
  });
  return best;
}
function glideGap(track: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** fixed rows the kit adds before the scatter (proposed SceneryKit.rows; rows.ts) */
function rows(routeId: string): Item[] {
  return rowsFor(routeId).map((r) => ({ kind: 'cypress' as Kind, x: r.x, y: r.y, z: r.z, scale: r.scale, radius: RADIUS.cypress * r.scale, far: corridorGapR(routeId, r.x, r.z) >= 150 }));
}
export function place(track: Track, routeId: string, density: number): Item[] {
  const items: Item[] = rows(routeId).filter((it, k) => hash2(k, 77) <= Math.max(density, 0.75)); // rows thin only on Low
  const f = distField(track, 750);
  const seed = Math.round(track.x[0] * 7 + track.z[0] * 13) | 0;
  for (let bi = 0; bi < BANDS.length; bi++) {
    const band = BANDS[bi], pad = band.to + 10;
    const x0 = Math.floor((f.minx - pad) / band.cell), x1 = Math.ceil((f.maxx + pad) / band.cell);
    const z0 = Math.floor((f.minz - pad) / band.cell), z1 = Math.ceil((f.maxz + pad) / band.cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      if (hash2(gx + 917 * bi, gz - 331) > density) continue;
      const h1 = hash2(gx * 3 + bi + seed, gz * 5 - bi), h2 = hash2(gz * 7 + 11 + bi, gx * 13 - seed);
      const x = (gx + 0.15 + h1 * 0.7) * band.cell, z = (gz + 0.15 + h2 * 0.7) * band.cell;
      const rd = f.dist(x, z);
      if (rd < band.from || rd >= band.to) continue;
      const g = (px: number, pz: number) => (rd < 90 ? track.terrainHeight(px, pz) : naturalHeight(px, pz));
      const h = g(x, z);
      if (h < 1.0) continue;
      const slope = Math.hypot(g(x + 1.6, z) - h, g(x, z + 1.6) - h) / 1.6;
      const v = hash2(gx * 101 - bi, gz * 7 + 3);
      const pk = pick(biomeGr(x, z, h), x, z, slope, h, rd, hash2(gx * 31 + bi, gz * 17 + seed), v);
      if (!pk) continue;
      if (band.far && NOFAR.includes(pk.kind)) continue; // far band: trees and rocks only
      let scale = pk.scale; if (band.far && pk.kind === 'bush') scale *= 1.3;
      const radius = RADIUS[pk.kind] * scale;
      if (rd < 90 + radius) { if (corridorGap(track, x, z) - radius < 4.5) continue; }
      if (track.gates.length && glideGap(track, x, z) - radius - 4.6 < 4.5) continue;
      items.push({ kind: pk.kind, x, y: h, z, scale, radius, far: band.far });
    }
  }
  return items;
}

// ---------------------------------------------------------------------------- cells and the race camera
interface Mesh { kind: Kind; far: boolean; cx: number; cz: number; r: number; sx: number; sy: number; sz: number; sr: number; n: number }
function cells(items: Item[]): Mesh[] {
  const buckets = new Map<string, Item[]>();
  for (const it of items) { const s = it.far ? 400 : 160; const k = `${it.far ? 'f' : 'n'}${Math.floor(it.x / s)},${Math.floor(it.z / s)}`; let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(it); }
  const out: Mesh[] = [];
  for (const [k, list] of buckets) {
    let cx = 0, cz = 0; for (const it of list) { cx += it.x; cz += it.z; } cx /= list.length; cz /= list.length;
    let r = 0; for (const it of list) r = Math.max(r, Math.hypot(it.x - cx, it.z - cz) + it.radius);
    for (const kind of KINDS) {
      const mine = list.filter((it) => it.kind === kind); if (!mine.length) continue;
      // bounding sphere of the instances (centre of their box, radius to the farthest + its own size)
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const it of mine) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y + 10); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); }
      const sx = (x0 + x1) / 2, sy = (y0 + y1) / 2, sz = (z0 + z1) / 2;
      let sr = 0; for (const it of mine) sr = Math.max(sr, Math.hypot(it.x - sx, it.y + 5 - sy, it.z - sz) + it.radius + 5);
      out.push({ kind, far: k[0] === 'f', cx, cz, r, sx, sy, sz, sr, n: mine.length });
    }
  }
  return out;
}
const PRESETS = { low: { d: 0.45, dist: 380, shadow: 45 }, medium: { d: 0.75, dist: 650, shadow: 60 }, high: { d: 1, dist: 850, shadow: 75 }, ultra: { d: 1.25, dist: 1100, shadow: 90 } };
type Row = { t: number; race: number; s: number; x: number; y: number; z: number; hd: number };
function frustumHas(cam: { x: number; y: number; z: number; fx: number; fz: number }, m: Mesh, tanV: number, tanH: number) {
  // camera looks along (fx, 0, fz) tipped 4° down; test the sphere against the side and top/bottom planes
  const dx = m.sx - cam.x, dy = m.sy - cam.y, dz = m.sz - cam.z;
  const fwd = dx * cam.fx + dz * cam.fz, right = dx * -cam.fz + dz * cam.fx;
  if (fwd < -m.sr) return false;
  const cosH = 1 / Math.sqrt(1 + tanH * tanH), cosV = 1 / Math.sqrt(1 + tanV * tanV);
  if (Math.abs(right) * cosH - fwd * tanH * cosH > m.sr) return false;
  const up = dy + fwd * Math.tan(4 / 57.3);
  if (Math.abs(up) * cosV - fwd * tanV * cosV > m.sr) return false;
  return true;
}
function measure(routeId: string, preset: keyof typeof PRESETS) {
  const P = PRESETS[preset];
  const track = new Track(GREECE_ROUTES[routeId]() as never);
  const items = place(track, routeId, P.d);
  const ms = cells(items);
  const log = (JSON.parse(readFileSync(`simlog-${routeId}-albatross.json`, 'utf8')) as { log: Row[] }).log;
  const tanV = Math.tan(Math.PI / 6), tanH = tanV * 16 / 9;
  const draws: number[] = [], tris: number[] = [], shadowTris: number[] = [], shadowDraws: number[] = [], inst: number[] = [];
  for (let k = 1; k < log.length; k++) {
    const r = log[k], hd = r.hd / 57.2958;
    const fx = Math.sin(hd), fz = Math.cos(hd);
    const cam = { x: r.x - fx * 6.5, y: r.y + 2.6, z: r.z - fz * 6.5, fx, fz };
    let d = 0, t = 0, n = 0;
    for (const m of ms) {
      const lim = (m.far ? P.dist : Math.min(P.dist, 900)) + m.r;
      if ((m.cx - cam.x) ** 2 + (m.cz - cam.z) ** 2 >= lim * lim) continue;
      if (!frustumHas(cam, m, tanV, tanH)) continue;
      const gap = Math.hypot(m.sx - cam.x, m.sy - cam.y, m.sz - cam.z) - m.sr;
      const lod = m.far || gap > P.dist * 0.6 ? 1 : 0;
      d++; t += m.n * TRIS[m.kind][lod]; n += m.n;
    }
    // the shadow pass: one set per casting kind, detailed trees within the box round the car
    let st = 0; const kinds = new Set<Kind>();
    for (const it of items) {
      if (it.far || !CASTS[it.kind]) continue;
      if (Math.hypot(it.x - r.x, it.z - r.z) > P.shadow * 1.25 + it.radius) continue;
      st += TRIS[it.kind][0]; kinds.add(it.kind);
    }
    draws.push(d); tris.push(t); inst.push(n); shadowTris.push(st); shadowDraws.push(kinds.size);
  }
  const q = (a: number[], p: number) => { const s = [...a].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const byKind: Record<string, number> = {}; for (const it of items) byKind[it.kind] = (byKind[it.kind] ?? 0) + 1;
  return { routeId, preset, items: items.length, byKind, meshes: ms.length, draws: [q(draws, 0.5), q(draws, 0.95), Math.max(...draws)], tris: [q(tris, 0.5), q(tris, 0.95), Math.max(...tris)], inst: [q(inst, 0.5), q(inst, 0.95), Math.max(...inst)], shadowDraws: Math.max(...shadowDraws), shadowTris: [q(shadowTris, 0.5), q(shadowTris, 0.95), Math.max(...shadowTris)] };
}

if (process.argv[1]?.endsWith('scatter-cut.ts')) {
  const all: unknown[] = [];
  for (const routeId of ['greece-helios', 'greece-akropolis']) for (const p of (process.env.PRESETS ?? 'low,medium,high,ultra').split(',') as ('low' | 'medium' | 'high' | 'ultra')[]) {
    const t0 = Date.now();
    const r = measure(routeId, p);
    all.push(r);
    const k = (a: number[]) => a.map((v) => (v > 9999 ? `${(v / 1000).toFixed(1)}k` : String(v))).join(' / ');
    console.log(`${routeId.padEnd(17)} ${p.padEnd(6)} items ${String(r.items).padStart(6)} meshes ${String(r.meshes).padStart(4)} | draws ${k(r.draws)} | tris ${k(r.tris)} | inst ${k(r.inst)} | shadow ${r.shadowDraws} draws, ${k(r.shadowTris)} tris | ${JSON.stringify(r.byKind)} (${Date.now() - t0} ms)`);
  }
  if (process.env.NOFAR === undefined && !process.env.PRESETS) writeFileSync('scatter-out.json', JSON.stringify(all, null, 1));
}
