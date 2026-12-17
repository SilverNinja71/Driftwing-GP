// P2's checks (CITY.md 8.1 and 15): the lots' nine rules, their count, the triangle caps per lot,
// and a timed build of all New York tile geometry for each route. Empty = fine. Never imported by
// game code.

import { corridorDistance } from '../../../world/sceneryLayout';
import { PRESETS } from '../../../render/quality';
import {
  lots, roadIndex, rectOf, corners, rectSegDist, rectsOverlap, rectDist, onLand, corridorGap, coneCap, bedPoints,
  KEEP_OUT, CROWD_KEEP, LOT_RULES, IRON_AVENUE, CANYON, WHARF_OPEN, type Lot,
} from '../districts';
import { Kit, TileSink, HeroSink, makeMaterials, type NyCtx } from '../art/core';
import { tiles, TILE_STATS } from '../art/tiles';
import { skylinePlan } from '../art/skyline';

/** The lot count this city expects (both passes; open yards included). */
export const LOT_COUNT = { min: 5500, max: 7500 };

function perimeter(l: Lot, step = 1): [number, number][] {
  const k = corners(rectOf(l));
  const out: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = k[i], [bx, bz] = k[(i + 1) % 4];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let j = 0; j < n; j++) out.push([ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n]);
  }
  return out;
}

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond && out.length < 60) out.push(msg); };
  let t0 = performance.now();
  const L = lots();
  const msLots = performance.now() - t0;
  const R = roadIndex();
  const name = (l: Lot) => `lot (${l.x.toFixed(0)}, ${l.z.toFixed(0)}) ${l.type}`;

  for (const l of L) {
    const r = rectOf(l);
    // 1. 4 m beyond both routes' corridors (the engine's own distance, along the whole outline)
    if (corridorGap(r) < 12) {
      let worst = Infinity;
      for (const [x, z] of perimeter(l)) for (const t of R.tracks) worst = Math.min(worst, corridorDistance(t, x, z));
      bad(worst >= LOT_RULES.raceClear - 0.05, `${name(l)} ${worst.toFixed(2)} m from a race corridor`);
    }
    // 2. the glides
    const want = l.height > 10 ? LOT_RULES.tallGlideClear : LOT_RULES.glideClear;
    for (const [a, b] of R.glides) bad(rectSegDist(r, a, b) >= want, `${name(l)} within ${want} m of a glide line`);
    // 3. not on water, not by a deck (6 m), not on a structure (6 m)
    bad(onLand(r, LOT_RULES.structureClear), `${name(l)} on or by the water`);
    bad(corridorGap(r, LOT_RULES.structureClear) >= LOT_RULES.raceClear, `${name(l)} by a deck or its arches`);
    const grown = rectOf(l, LOT_RULES.structureClear);
    for (const k of KEEP_OUT) {
      if (Math.abs(k.r.x - l.x) > k.r.hw + k.r.hd + l.frontage + l.depth + 12 || Math.abs(k.r.z - l.z) > k.r.hw + k.r.hd + l.frontage + l.depth + 12) continue;
      bad(!rectsOverlap(grown, k.r), `${name(l)} within 6 m of ${k.name}`);
    }
    for (const t of skylinePlan().towers) {
      if (Math.abs(t.x - l.x) < 120 && Math.abs(t.z - l.z) < 120) bad(!rectsOverlap(r, { x: t.x, z: t.z, hw: t.w / 2, hd: t.d / 2, c: 1, s: 0 }), `${name(l)} on a skyline tower`);
    }
    for (const k of CROWD_KEEP) bad(!rectsOverlap(r, k.r), `${name(l)} on ${k.name}`);
    // 5. the sightline cones
    if (!l.open) bad(l.height <= coneCap(l.x, l.z) + 0.01, `${name(l)} ${l.height.toFixed(0)} m tall in a sightline cone`);
    // 6. Iron Avenue: shops of two to four storeys
    if (Math.abs(l.x - IRON_AVENUE.x) < IRON_AVENUE.half && l.z > IRON_AVENUE.z0 && l.z < IRON_AVENUE.z1) {
      bad(l.type === 'shop' && l.height >= IRON_AVENUE.hmin - 0.01 && l.height <= IRON_AVENUE.hmax + 0.01, `${name(l)} on Iron Avenue is not a 2-4 storey shop`);
    }
    // 9. beds
    const bed = rectOf(l, LOT_RULES.bedClear);
    if ((l.roadDist ?? 0) < 200) for (const [x, z] of bedPoints()) if (Math.abs(x - l.x) < 80 && Math.abs(z - l.z) < 80) bad(rectDist(bed, x, z) >= 1.5, `${name(l)} within 2 m of a bed`);
    bad(l.height >= 0 && Number.isFinite(l.y ?? NaN), `${name(l)} has no ground`);
  }
  // no two lots overlap
  const cell = new Map<string, Lot[]>();
  for (const l of L) { const k = `${Math.floor(l.x / 60)},${Math.floor(l.z / 60)}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(l); }
  let overlaps = 0;
  for (const l of L) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const q of cell.get(`${Math.floor(l.x / 60) + a},${Math.floor(l.z / 60) + b}`) ?? []) if (q !== l && rectsOverlap(rectOf(l), rectOf(q))) overlaps++;
    }
  }
  bad(overlaps === 0, `${overlaps / 2} pairs of lots overlap`);
  // 4. the canyon: Ropewalk's frontage on both sides, its building line 4-6 m behind the corridor, east to x 820
  const canyon = L.filter((l) => l.canyon);
  const sprint = R.tracks.find((t) => t.def.id === CANYON.route)!;
  for (const side of [-1, 1]) {
    const row = canyon.filter((l) => Math.sign(l.z - sprint.z[0]) === side);
    bad(row.length >= 10, `the canyon's ${side < 0 ? 'north' : 'south'} side has ${row.length} lots`);
    const covered = row.reduce((s, l) => s + l.frontage, 0);
    bad(covered >= 0.7 * (CANYON.east - 308), `the canyon's ${side < 0 ? 'north' : 'south'} wall covers ${covered.toFixed(0)} m`);
  }
  bad(Math.max(...canyon.map((l) => l.x + l.frontage / 2)) >= 800, 'the canyon stops short of x 800');
  bad(canyon.every((l) => l.x + l.frontage / 2 <= CANYON.east + 0.5), 'a canyon lot runs past x 820');
  for (const l of canyon) {
    const g = corridorGap(rectOf(l));
    bad(g >= 4 - 0.05 && g <= 6, `${name(l)}: the canyon's building line is ${g.toFixed(2)} m behind the corridor`);
  }
  // 8. the count, the facing rows, the wharf's open yards
  bad(L.length >= LOT_COUNT.min && L.length <= LOT_COUNT.max, `${L.length} lots (want ${LOT_COUNT.min}-${LOT_COUNT.max})`);
  bad(L.filter((l) => l.facesRace).length >= 120, `only ${L.filter((l) => l.facesRace).length} lots face a race road`);
  const wharf = L.filter((l) => l.zone === 'wharf' && !l.facesRace);
  const open = wharf.filter((l) => l.open).length / Math.max(1, wharf.length);
  bad(Math.abs(open - WHARF_OPEN) < 0.1, `wharf yards ${(open * 100).toFixed(0)} % open (want about ${WHARF_OPEN * 100})`);
  bad(lots() === L, 'lots() is not cached');

  // the timed build of every tile and sector, per route, and the triangle caps per lot
  const mats = makeMaterials();
  for (const t of R.tracks) {
    t0 = performance.now();
    const c: NyCtx = {
      track: t, route: t.def.id, preset: PRESETS.medium, shadows: true, mats,
      tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
      glows: [], lights: [], neon: [], bands: [], tracks: Object.fromEntries(R.tracks.map((q) => [q.def.id, q])),
    };
    tiles(c);
    let tri0 = 0, tri1 = 0;
    for (const [, tile] of c.tiles.near) { const g = tile.kit.finish(); tri0 += tile.kit.triangles; g?.dispose(); }
    for (const [, k] of c.tiles.far) { const g = k.finish(); tri1 += k.triangles; g?.dispose(); }
    const ms = performance.now() - t0 + msLots;
    bad(ms < 3000, `${t.def.id}: tile geometry built in ${ms.toFixed(0)} ms (want < 3000)`);
    bad(TILE_STATS.facing <= 600, `${t.def.id}: a lot facing the road has ${TILE_STATS.facing} triangles (want <= 600)`);
    bad(TILE_STATS.other <= 200, `${t.def.id}: a back lot has ${TILE_STATS.other} triangles (want <= 200)`);
    bad(TILE_STATS.l1 <= 12, `${t.def.id}: an L1 lot has ${TILE_STATS.l1} triangles (want <= 12)`);
    bad(TILE_STATS.lattice <= 6000, `${t.def.id}: ${TILE_STATS.lattice} lattice triangles from the lots (want <= 6000)`);
    bad(tri1 <= 45000 && c.tiles.far.size <= 2, `${t.def.id}: L1 ${tri1} triangles in ${c.tiles.far.size} sectors (want <= 45 k in <= 2: they are all submitted)`);
    bad(tri0 > 0 && tri1 > 0, `${t.def.id}: no tiles (${tri0}) or sectors (${tri1})`);
    void c.bands.length;
  }
  mats.city.dispose(); mats.lattice.dispose();
  return out;
}

/** The numbers behind the audit (for notes and tuning). */
export function stats() {
  const L = lots();
  return { lots: L.length, facing: L.filter((l) => l.facesRace).length, open: L.filter((l) => l.open).length, tile: { ...TILE_STATS } };
}
