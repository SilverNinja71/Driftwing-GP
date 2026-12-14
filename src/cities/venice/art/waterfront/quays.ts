// The quay walls (CITY.md §3.5, §9.1; ATMOSPHERE §2.3): solid faces from the foot to the Istrian
// coping along waterfrontLayout's lines, the paving behind them back to the corridor edge, and the
// furniture merged in (mooring groups, paline, bollards, the causeway's bricole and cormorants).
// One ArchPiece per 160 m cell, kind 'quay': LOD0 everything, LOD1 the walls and paving only.

import * as THREE from 'three';
import type { BuildCtx } from '../contract';
import { Kit, toGeometry } from '../core/kit';
import { WALL_FOOT, type Waterfront } from '../../waterfrontLayout';
import { Painter, type P3 } from './paint';
import { bollard, bricola, cormorant, palina, piles, workBoat } from './boats';

const CELL = 160;
const PAVE_COL = '#7a756e';
const COPE_OUT = 0.14, COPE_IN = 0.5, COPE_H = 0.22;

interface CellKits { p0: Painter; p1: Painter; k0: Kit; k1: Kit; x: number; z: number }

export function buildQuays(ctx: BuildCtx, w: Waterfront): { tris: [number, number] } {
  const cells = new Map<string, CellKits>();
  const cellAt = (x: number, z: number) => {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), key = `${cx}:${cz}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { p0: new Painter(), p1: new Painter(), k0: new Kit(`quay:${key}`), k1: new Kit(`quay1:${key}`), x: cx, z: cz }));
    return c;
  };
  const track = ctx.track;

  for (const q of w.quays) {
    let along = 0;
    for (let k = 1; k < q.pts.length; k++) {
      const a = q.pts[k - 1], b = q.pts[k];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.01 || len > 40) { along += len; continue; }
      const c = cellAt((a.x + b.x) / 2, (a.z + b.z) / 2);
      const out: P3 = [(a.nx + b.nx) / 2, 0, (a.nz + b.nz) / 2];
      const at = (p: typeof a, off: number, y: number): P3 => [p.x + p.nx * off, y, p.z + p.nz * off];
      const u0 = along, u1 = along + len;
      for (const [P, lod] of [[c.p0, 0], [c.p1, 1]] as const) {
        // the face: tide zone, brick and the coping band (T_QUAY, v in metres from y -0.4)
        P.quad('T_QUAY', at(a, 0, -0.4), at(b, 0, -0.4), at(b, 0, b.top), at(a, 0, a.top), [u0, 0], [u1, 0], [u1, b.top + 0.4], [u0, a.top + 0.4], out);
        if (lod === 0) {
          P.face('SW_DARK', at(a, 0, WALL_FOOT), at(b, 0, WALL_FOOT), at(b, 0, -0.4), at(a, 0, -0.4), out);
          // the Istrian coping: a lip over the water, its top running back onto the quay
          P.face('SW_ISTRIAN', at(a, COPE_OUT, a.top - COPE_H), at(b, COPE_OUT, b.top - COPE_H), at(b, COPE_OUT, b.top), at(a, COPE_OUT, a.top), out);
          P.face('SW_ISTRIAN', at(a, COPE_OUT, a.top), at(b, COPE_OUT, b.top), at(b, -COPE_IN, b.top), at(a, -COPE_IN, a.top), [0, 1, 0]);
          P.face('SW_ISTRIAN', at(a, 0, a.top - COPE_H), at(b, 0, b.top - COPE_H), at(b, COPE_OUT, b.top - COPE_H), at(a, COPE_OUT, a.top - COPE_H), [0, -1, 0]);
        } else {
          P.face('SW_ISTRIAN', at(a, 0, a.top), at(b, 0, b.top), at(b, -COPE_IN, b.top), at(a, -COPE_IN, a.top), [0, 1, 0]);
        }
        // the paving back to the corridor edge (beside the road over the fill; elsewhere it hides
        // the terrain grid's step behind the wall)
        const pa = a.pave, pb = b.pave;
        if (pa > 0 && pb > 0) {
          const rows = a.road || b.road ? 4 : 1;
          const yOf = (p: typeof a, off: number) => {
            if (!p.road) return p.top - 0.02;
            const x = p.x + p.nx * off, z = p.z + p.nz * off;
            return Math.max(p.top - 0.02, track.terrainHeight(x, z) + 0.05);
          };
          for (let r = 0; r < rows; r++) {
            const fa0 = -COPE_IN - ((pa - COPE_IN) * r) / rows, fa1 = -COPE_IN - ((pa - COPE_IN) * (r + 1)) / rows;
            const fb0 = -COPE_IN - ((pb - COPE_IN) * r) / rows, fb1 = -COPE_IN - ((pb - COPE_IN) * (r + 1)) / rows;
            if (fa1 > fa0 - 0.05 || fb1 > fb0 - 0.05) continue;
            P.quad('SW_PLASTER', at(a, fa0, yOf(a, fa0)), at(b, fb0, yOf(b, fb0)), at(b, fb1, yOf(b, fb1)), at(a, fa1, yOf(a, fa1)),
              [u0, fa0], [u1, fb0], [u1, fb1], [u0, fa1], [0, 1, 0], PAVE_COL);
          }
        }
      }
      along = u1;
    }
  }

  const low = ctx.preset === 'low';
  const put = (c: CellKits, src: Kit, x: number, y: number, z: number, yaw = 0) => c.k0.take(src.clone().place(x, y, z, yaw));
  const pilesK = piles(), bollK = bollard(), bricK = bricola(), cormK = cormorant();
  const palK = [palina('#b8322a'), palina('#2a5aa8')];
  const boatK: Record<string, Kit> = {};
  for (const t of ['sandolo', 'topo'] as const) for (let p = 0; p < 3; p++) boatK[`${t}${p}`] = workBoat(t, p);
  for (const m of w.moorings) {
    const c = cellAt(m.bx, m.bz);
    put(c, pilesK, m.x, 0, m.z, m.yaw);
    if (m.palina) put(c, palK[m.palina - 1], m.x - Math.cos(m.yaw) * 1.2, 0, m.z + Math.sin(m.yaw) * 1.2);
    if (!low) put(c, boatK[`${m.boat}${m.paint}`], m.bx, 0, m.bz, m.yaw + (m.paint === 1 ? Math.PI : 0));
  }
  for (const b of w.bollards) put(cellAt(b.x, b.z), bollK, b.x, b.y, b.z);
  for (const b of w.bricole) {
    const c = cellAt(b.x, b.z);
    put(c, bricK, b.x, 0, b.z, b.yaw);
    if (b.cormorant) put(c, cormK, b.x, 0, b.z, b.yaw);
  }

  let t0 = 0, t1 = 0;
  for (const c of cells.values()) {
    c.p0.into(c.k0); c.p1.into(c.k1);
    if (!c.k0.parts.length) continue;
    t0 += c.k0.tris(); t1 += c.k1.tris();
    ctx.addPiece({
      name: `quay:${c.x}:${c.z}`, kind: 'quay',
      lods: [toGeometry(c.k0), c.k1.parts.length ? toGeometry(c.k1) : undefined],
      instances: [{ matrix: new THREE.Matrix4() }],
    });
  }
  return { tris: [t0, t1] };
}
