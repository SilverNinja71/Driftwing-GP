// The fabric (CITY.md §8.2), the campanili (§8.3) and the horizon fill (§8.4). Package P4b's file;
// the cityscape module's index calls buildFabric.
//
// Every lot of fabricLayout.ts is written straight into its 160 m cell's geometry (LANDMARKS §7's
// recipes: the palazzo's wall box, hip roof and funnel chimney; the casa's gable roof, chimney and
// altana on 40 %; the warehouse's long gable), its plaster tint baked into the vertex colour. Each
// cell is one ArchPiece of kind 'fabric' with an LOD0 and an LOD1, and an LOD2 of plain boxes for
// the lots near the road (their shadow proxies). The 12 campanili are pieces of their own, whose
// LOD2 also joins the skyline. The skyline's own pieces are in skyline.ts.

import * as THREE from 'three';
import type { BuildCtx } from '../contract';
import type { CityExtra } from '../../../artTypes';
import { campanili, fabricIndex, fabricLots, hash3, lotNearRoad, type FabricLot } from '../../fabricLayout';
import { QUAY_Y } from '../../places';
import { Kit, box, cyl, lathe, sbox, toGeometry } from '../core/kit';
import { GeoWriter, WHITE, frame, rgb, stampOf, type Frame, type Stamp } from './fabric-geo';
import { campanileKit, campanileMatrix } from './fabric-tower';
import { buildSkyline } from './skyline';

/** LANDMARKS §2.3's plaster tints for the fabric. */
export const PLASTER = ['#e8b878', '#e8a898', '#d88a68', '#c0644e', '#f2e2c0', '#f4ede0', '#f0d698', '#eeb08a'];
const PLASTER_RGB = PLASTER.map(rgb);

const CELL = 160;

let stamps: { chimney: Stamp; altana: Stamp } | null = null;
function getStamps() {
  if (!stamps) {
    const ch = new Kit('chimney');
    ch.add(cyl(0.24, 0.28, 2.0, 4, 0, 0, 0, true), 'PL_TERRA');
    ch.add(lathe([[0.26, 0], [0.7, 0.8], [0.55, 1.05]], 4, 0, 2.0, 0), 'PL_TERRA');
    const al = new Kit('altana');
    al.add(sbox(3.2, 0.15, 3.2, 0, 0, 0), 'SW_TIMBER');
    al.add(box(3.2, 1.0, 0.05, 0, 0.6, 1.6), 'SW_TIMBER');
    stamps = { chimney: stampOf(ch), altana: stampOf(al) };
  }
  return stamps;
}

/** The wall cell of a lot's upper storeys. */
function wallCell(l: FabricLot): string {
  if (l.type === 'warehouse') return 'T_WAREHOUSE';
  if (l.type === 'casa') return hash3(l.x, l.z, 71) < 0.5 ? 'T_HOUSE' : 'T_HOUSE2';
  if (l.style === 'gothic') return hash3(l.x, l.z, 72) < 0.5 ? 'T_GOTHIC' : 'T_GOTHIC_POLI';
  if (l.style === 'renaissance') return 'T_RENAIS';
  return hash3(l.x, l.z, 73) < 0.5 ? 'T_HOUSE' : 'T_RENAIS';
}

/** The roof's rise over the walls (m). */
const roofRise = (l: FabricLot) => (l.type === 'warehouse' ? Math.min(3.2, l.d * 0.16) : l.type === 'palazzo' ? Math.min(2.8, l.h * 0.15) : Math.min(2.6, l.h * 0.2));

/** A frame turned a quarter (its local x along the lot's depth). */
const quarter = (f: Frame): Frame => ({ ...f, c: -f.s, s: f.c });

/** One lot at LOD 0, 1 or 2 into a writer. `y` is its quay level, `yb` its walls' foot. The lot's
 *  `h` is its roof's ridge over the quay; chimneys and altane stand only on lots over 10 m. */
export function writeLot(g: GeoWriter, l: FabricLot, lod: number, y: number, yb: number) {
  const f: Frame = frame(l.x, 0, l.z, l.rot);
  const hw = l.w / 2, hd = l.d / 2;
  const tint = l.type === 'warehouse' ? WHITE : PLASTER_RGB[Math.floor(l.tint * PLASTER_RGB.length) % PLASTER_RGB.length];
  const rise = roofRise(l), top = y + l.h - rise;
  if (lod === 2) {
    g.walls(f, hw, hd, yb, y + l.h - rise * 0.5, y, 'SW_PLASTER', tint);
    g.top(f, hw, hd, y + l.h - rise * 0.5, 'SW_PLASTER', tint);
    return;
  }
  if (lod === 1) {
    g.walls(f, hw, hd, yb, top, y, l.type === 'warehouse' ? 'T_WAREHOUSE' : 'T_FAR', tint);
    if (l.type === 'palazzo') g.hip(f, hw + 0.6, hd + 0.6, top, rise, 'SW_ROOF', WHITE);
    else if (l.type === 'warehouse') g.gable(quarter(f), hd + 0.4, hw + 0.4, top, rise, 'SW_ROOF', WHITE, 'SW_BRICK', WHITE);
    else g.gable(f, hw + 0.4, hd + 0.4, top, rise, 'SW_ROOF', WHITE, 'SW_PLASTER', tint);
    return;
  }
  const cell = wallCell(l);
  const st = getStamps();
  if (l.type === 'palazzo') {
    const base = l.front === 'canal' ? 'T_WATERDOOR' : l.front === 'street' ? 'T_SHOPS' : null;
    if (base && top - y > 9) {
      g.walls(f, hw, hd, yb, y + 4.5, y, base, tint);
      g.walls(f, hw, hd, y + 4.5, top, y + 4.5, cell, tint);
    } else g.walls(f, hw, hd, yb, top, y, cell, tint);
    g.hip(f, hw + 0.6, hd + 0.6, top, rise, 'T_ROOF', WHITE);
    if (l.h > 10) g.stamp(f, st.chimney, l.w * 0.3, top + 0.6, -l.d * 0.2);
    return;
  }
  if (l.type === 'warehouse') {
    g.walls(f, hw, hd, yb, top, y, 'T_WAREHOUSE', WHITE);
    // the ridge runs back from the water: gable ends front and back
    g.gable(quarter(f), hd + 0.4, hw + 0.4, top, rise, 'T_ROOF', WHITE, 'T_WAREHOUSE', WHITE);
    return;
  }
  g.walls(f, hw, hd, yb, top, y, cell, tint);
  g.gable(f, hw + 0.4, hd + 0.4, top, rise, 'T_ROOF', WHITE, 'SW_PLASTER', tint);
  if (l.h > 10) {
    g.stamp(f, st.chimney, hw * 0.6 * (hash3(l.x, l.z, 74) < 0.5 ? -1 : 1), top + rise * 0.4, -hd * 0.5);
    if (hash3(l.x, l.z, 75) < 0.4 && l.w > 7 && l.d > 7) g.stamp(f, st.altana, -hw * 0.4, top + rise, hd * 0.3);
  }
}

/** Triangles the fabric wrote at each LOD on the last build (for the tests and the report). */
export const fabricStats = { lots: 0, cells: 0, tris: [0, 0, 0], towerTris: [0, 0, 0], ms: 0 };

/** The fabric's per-cell pieces and the campanili, into the ArchBatch; the skyline into its batch. */
export function buildFabric(ctx: BuildCtx): CityExtra[] {
  const t0 = performance.now();
  const track = ctx.track;
  const lots = fabricLots(track);
  const ix = fabricIndex(track);
  const cells = new Map<string, { g: GeoWriter[]; near: number }>();
  for (const l of lots) {
    const k = `${Math.floor(l.x / CELL)}:${Math.floor(l.z / CELL)}`;
    let c = cells.get(k);
    if (!c) cells.set(k, (c = { g: [new GeoWriter(), new GeoWriter(), new GeoWriter()], near: 0 }));
    // the quay level, and the walls' foot: down to the lowest ground under the lot (the water, at a
    // canal front), so nothing floats where the road's fill lifts the ground
    let y = QUAY_Y, yb = QUAY_Y - 0.3;
    if (ix.roughDist(l.x, l.z) < 70) {
      y = Math.max(QUAY_Y, track.terrainHeight(l.x, l.z));
      const c0 = Math.cos(l.rot), s0 = Math.sin(l.rot);
      let lo = y;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = (u * l.w) / 2, lz = (v * l.d) / 2;
        lo = Math.min(lo, track.terrainHeight(l.x + lx * c0 + lz * s0, l.z - lx * s0 + lz * c0));
      }
      yb = Math.max(-0.5, lo - 0.3);
    } else if (l.front === 'canal') yb = -0.5;
    writeLot(c.g[0], l, 0, y, yb);
    writeLot(c.g[1], l, 1, y, yb);
    if (lotNearRoad(ix, l)) { writeLot(c.g[2], l, 2, y, yb); c.near++; }
  }
  const identity = new THREE.Matrix4();
  fabricStats.tris = [0, 0, 0];
  for (const [k, c] of cells) {
    for (let i = 0; i < 3; i++) fabricStats.tris[i] += c.g[i].tris;
    const g0 = c.g[0].build(), g1 = c.g[1].build();
    const g2 = c.near ? c.g[2].build() : undefined;
    ctx.addPiece({ name: `fabric:${k}`, kind: 'fabric', lods: [g0, g1, g2], instances: [{ matrix: identity }], shadow: g2 ? 'lod2' : 'none' });
  }
  fabricStats.lots = lots.length;
  fabricStats.cells = cells.size;
  fabricStats.towerTris = [0, 0, 0];
  campanili(track).forEach((t, i) => {
    const lods: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] = [
      toGeometry(campanileKit(t, 0)), toGeometry(campanileKit(t, 1)), toGeometry(campanileKit(t, 2)),
    ];
    lods.forEach((g, j) => { fabricStats.towerTris[j] += g.index!.count / 3; });
    const y = ix.roughDist(t.x, t.z) < 60 ? Math.max(QUAY_Y, track.terrainHeight(t.x, t.z)) : QUAY_Y;
    const yaw = (hash3(t.x, t.z, 76) - 0.5) * 0.6;
    ctx.addPiece({ name: `campanile:${i}`, kind: 'building', lods, instances: [{ matrix: campanileMatrix(t.x, y - 0.2, t.z, yaw) }], shadow: 'lod2', skyline: true });
  });
  buildSkyline(ctx);
  fabricStats.ms = performance.now() - t0;
  return [];
}
