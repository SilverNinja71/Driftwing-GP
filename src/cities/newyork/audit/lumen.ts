// The Lumen Square checks (P4's lumen package; CITY.md 6.2, 7.3, 12): builds lumen.ts into empty
// sinks and measures what it made. Pure, no canvas: empty = fine. Never imported by game code.

import * as THREE from 'three';
import { HeroSink, Kit, TileSink, type NyCtx } from '../art/core';
import { lumen, GATE, SCREEN_BLOCKS } from '../art/lumen';
import { screenGeometry, screenList } from '../art/screens';
import { neonQuads, NEON_TABLE } from '../art/neon';
import { CHECK_RECTS } from '../checks';
import { LUMEN_GATE } from '../places';

const near = (v: number, want: number, tol: number) => Math.abs(v - want) <= tol;

interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; n: number }

function measure(pos: THREE.BufferAttribute, keep: (x: number, y: number, z: number) => boolean): Box {
  const b: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity, n: 0 };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (!keep(x, y, z)) continue;
    b.n++;
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
  }
  return b;
}

/** A fresh context with empty sinks (lumen.ts needs no track). */
export function lumenCtx(): NyCtx {
  return {
    tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
    glows: [], lights: [], neon: [], bands: [],
  } as unknown as NyCtx;
}

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  const c = lumenCtx();
  lumen(c);
  const tris = c.heroes.nearKit.triangles;
  const g = c.heroes.nearKit.finish();
  if (!g) return ['lumen built no near geometry'];
  const pos = g.getAttribute('position') as THREE.BufferAttribute;

  // the towers: 28 x 28 at (-690, -38 / 38), inner faces at z -24 / 24, 150 m over the paving
  const h = GATE.half;
  for (const z0 of LUMEN_GATE.towerZ) {
    const b = measure(pos, (x, y, z) => Math.abs(x - GATE.x) <= h + 0.6 && Math.abs(z - z0) <= h + 0.01 && y > 5);
    const inner = z0 < 0 ? b.z1 : b.z0;
    bad(near(b.x0, GATE.x - h, 0.5) && near(b.x1, GATE.x + h, 0.5), `gate tower z ${z0}: x ${b.x0.toFixed(1)}..${b.x1.toFixed(1)} (want ${GATE.x - h}..${GATE.x + h})`);
    bad(near(inner, z0 < 0 ? -24 : 24, 0.05), `gate tower z ${z0}: inner face at z ${inner.toFixed(2)} (want ${z0 < 0 ? -24 : 24})`);
    bad(near(z0 < 0 ? b.z0 : b.z1, z0 + Math.sign(z0) * h, 0.5), `gate tower z ${z0}: outer face at ${(z0 < 0 ? b.z0 : b.z1).toFixed(1)}`);
    bad(near(b.y1, LUMEN_GATE.y + LUMEN_GATE.height, 0.5), `gate tower z ${z0}: top ${b.y1.toFixed(1)} (want ${LUMEN_GATE.y + LUMEN_GATE.height})`);
  }
  // the lintel: spans the gap at 129.5-135.5; nothing else in the gap
  const zi = LUMEN_GATE.towerZ[1] - h;
  // (the lintel's boxes end on the towers' faces: take every vertex in its band between them)
  const lin = measure(pos, (x, y, z) => Math.abs(z) <= zi + 0.01 && Math.abs(x - GATE.x) <= 5 && y > 100 && y < 140);
  const gap = measure(pos, (x, y, z) => Math.abs(z) < zi - 0.01 && Math.abs(x - GATE.x) <= h + 30);
  bad(gap.n === 0 || gap.y0 >= 129, `something stands in the gate's gap at y ${gap.y0.toFixed(1)}`);
  bad(lin.n > 0, 'no lintel between the towers');
  bad(near(lin.y0, 129.5, 0.5), `lintel underside at ${lin.y0.toFixed(2)} (want 129.5 +- 0.5)`);
  bad(lin.y1 <= LUMEN_GATE.lintel.top + 0.5, `lintel top at ${lin.y1.toFixed(2)} (want <= ${LUMEN_GATE.lintel.top})`);
  bad(lin.y0 - LUMEN_GATE.y >= LUMEN_GATE.clear - 0.5, `lintel only ${(lin.y0 - LUMEN_GATE.y).toFixed(1)} m over the paving (the arch prop says ${LUMEN_GATE.clear})`);
  bad(near(lin.z0, -zi, 0.05) && near(lin.z1, zi, 0.05), `lintel spans z ${lin.z0.toFixed(1)}..${lin.z1.toFixed(1)} (want the inner faces)`);
  // the lattice panels sit inside the lintel's band
  const lg = c.lattice.finish();
  if (lg) {
    const lb = measure(lg.getAttribute('position') as THREE.BufferAttribute, (x, _y, z) => Math.abs(z) <= zi && Math.abs(x - GATE.x) <= h);
    bad(lb.n === 0 || (lb.y0 >= 129.5 - 0.01 && lb.y1 <= 135.5 + 0.01), `lintel truss panels at y ${lb.y0.toFixed(1)}..${lb.y1.toFixed(1)}`);
    lg.dispose();
  }

  // the six screen blocks: footprints and heights as CHECK_RECTS
  const kinds = CHECK_RECTS.filter((r) => r.kind.startsWith('newyork-screens-')).map((r) => r.kind);
  bad(SCREEN_BLOCKS.length === 6 && kinds.length === 6, `screen blocks: ${SCREEN_BLOCKS.length}`);
  for (const r of SCREEN_BLOCKS) {
    const b = measure(pos, (x, _y, z) => Math.abs(x - r.x) <= r.w / 2 + 2 && Math.abs(z - r.z) <= r.d / 2 + 2);
    const ok = near(b.x0, r.x - r.w / 2, 0.5) && near(b.x1, r.x + r.w / 2, 0.5) && near(b.z0, r.z - r.d / 2, 0.5) && near(b.z1, r.z + r.d / 2, 0.5);
    bad(ok, `${r.kind}: built ${b.x0.toFixed(1)}..${b.x1.toFixed(1)} x ${b.z0.toFixed(1)}..${b.z1.toFixed(1)} (want ${r.x - r.w / 2}..${r.x + r.w / 2} x ${r.z - r.d / 2}..${r.z + r.d / 2})`);
    bad(near(b.y1 - r.ground, r.h, 0.5), `${r.kind}: ${(b.y1 - r.ground).toFixed(1)} m tall (want ${r.h})`);
  }

  // budget: towers and blocks <= 8 k near; neon and screens <= 3 k together
  bad(tris <= 8000, `lumen near triangles ${tris} (want <= 8000)`);
  const sg = screenGeometry(screenList(c));
  const st = sg ? sg.index!.count / 3 : 0;
  const nq = neonQuads([...c.neon, ...NEON_TABLE.map((s) => ({ ...s, yaw: s.yaw ?? 0 }))]).length * 2;
  bad(st + nq <= 3000, `screens ${st} + neon ${nq} triangles (want <= 3000)`);
  bad(st > 0 && nq > 0, 'no screens or no neon');
  sg?.dispose();
  g.dispose();
  return out;
}
