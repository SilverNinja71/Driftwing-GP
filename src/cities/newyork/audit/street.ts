// P2's street-furniture checks (CITY.md 6.3 and 8.3): every piece at least 0.5 m beyond both
// corridors (halfW + 2.5 by a flight zone), nothing over a flight zone's asphalt below road + 16,
// signal arms never over the asphalt, clear of both glide lines and every named footprint; the
// set pieces all there; lamps within their triangle budget and the street's triangles in any view
// within ~20 k. Empty = fine. Never imported by game code.

import { Track } from '../../../world/track';
import { ROUTES } from '../routes';
import { PLACES } from '../places';
import { CHECK_RECTS } from '../checks';
import { allFurniture, footprintPoints, furniture, pieceProblems, type Furniture } from '../furniture';
import { Kit, TileSink, HeroSink, type NyCtx } from '../art/core';
import { buildPiece } from '../art/street';

function ctx(track: Track, tracks: Record<string, Track>): NyCtx {
  return {
    track, route: track.def.id, preset: { name: 'medium' } as NyCtx['preset'], shadows: false,
    mats: null as unknown as NyCtx['mats'], tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
    glows: [], lights: [], neon: [], bands: [], tracks,
  };
}

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  const tracks = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, new Track(r())]));
  const t0 = performance.now();
  const { all, rs } = allFurniture(tracks);
  const ms = performance.now() - t0;
  bad(ms < 1500, `furniture placement took ${ms.toFixed(0)} ms (want < 1500)`);

  // every piece keeps the road rules (re-checked from scratch) and stays out of the footprints
  for (const f of all) {
    for (const p of pieceProblems(rs, f)) out.push(p);
    for (const [x, z] of footprintPoints(f)) {
      const hit = [...PLACES, ...CHECK_RECTS].find((r) => Math.abs(x - r.x) < r.w / 2 + f.r && Math.abs(z - r.z) < r.d / 2 + f.r);
      if (hit) { out.push(`${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) inside ${'id' in hit ? hit.id : hit.kind}`); break; }
    }
  }

  // the set pieces
  const count = (k: Furniture['kind'], v?: number) => all.filter((f) => f.kind === k && (v === undefined || f.variant === v)).length;
  bad(count('signal') === 10, `signals ${count('signal')} (want 10)`);
  bad(count('signal', 1) === 2, `Cedar Lane's red signals ${count('signal', 1)} (want 2)`);
  bad(count('towtruck') === 2, `tow trucks ${count('towtruck')} (want 2)`);
  bad(count('worklight') === 2, `work-light towers ${count('worklight')} (want 2)`);
  bad(count('compressor') === 1, `compressors ${count('compressor')}`);
  bad(count('stand') === 3, `grandstands ${count('stand')} (want 3)`);
  bad(count('stack') === 1, `steam stacks ${count('stack')}`);
  bad(count('trench') === 1, `trenches ${count('trench')}`);
  bad(count('drum') >= 20, `drums ${count('drum')}`);
  bad(count('sawhorse') >= 4, `sawhorses ${count('sawhorse')}`);
  const queue = all.filter((f) => f.kind === 'taxi' && Math.abs(f.x + 840) < 3 && ((f.z >= 268 && f.z <= 283) || (f.z >= 318 && f.z <= 333)));
  bad(queue.length === 12, `Cedar Lane cabs ${queue.length} (want 12)`);
  bad(count('lamp') >= 150, `lamps ${count('lamp')} (want at least 150)`);
  bad(count('bracket') >= 6, `El brackets ${count('bracket')}`);
  bad(count('hydrant') >= 30, `hydrants ${count('hydrant')}`);
  bad(count('car') + count('taxi') >= 60, `parked cars ${count('car') + count('taxi')}`);
  bad(count('awning') >= 30, `awnings ${count('awning')}`);
  bad(count('kiosk') >= 4, `subway entrances ${count('kiosk')}`);
  // no two lamps on top of each other (shared stretches placed once)
  const lamps = all.filter((f) => f.kind === 'lamp');
  for (let i = 0; i < lamps.length; i++) for (let j = i + 1; j < lamps.length; j++) {
    if (Math.hypot(lamps[i].x - lamps[j].x, lamps[i].z - lamps[j].z) < 8) { out.push(`lamps doubled at (${lamps[i].x.toFixed(0)}, ${lamps[i].z.toFixed(0)})`); i = lamps.length; break; }
  }

  // triangles: each lamp type <= 60; the street in any 450 m view <= ~20 k
  for (const v of [0, 1, 2, 3]) {
    const f: Furniture = { kind: 'lamp', x: 0, z: 0, y: 0, rot: 0, variant: v, r: 0.28, len: 0, top: 9, reach: { x: 0, z: 2.4, y: 8 } };
    const k = new Kit();
    buildPiece(k, f, ctx(tracks['newyork-rainlight'], tracks));
    bad(k.triangles <= 60, `lamp type ${v}: ${k.triangles} triangles (want <= 60)`);
  }
  for (const t of Object.values(tracks)) {
    const c = ctx(t, tracks);
    const list = furniture(t, tracks);
    const tris = list.map((f) => { const k = new Kit(); buildPiece(k, f, c); return k.triangles; });
    let worst = 0, at = 0;
    for (let i = 0; i < t.n; i += 25) {
      let sum = 0;
      list.forEach((f, n) => { if (Math.hypot(f.x - t.x[i], f.z - t.z[i]) < 450) sum += tris[n]; });
      if (sum > worst) { worst = sum; at = i * t.ds; }
    }
    bad(worst <= 20000, `${t.def.id}: ${worst} street triangles within 450 m of s ${at.toFixed(0)} (want <= 20 k)`);
    // the load's pieces stand on its ground
    for (const f of list) if (!Number.isFinite(f.y)) { out.push(`${f.kind} at (${f.x}, ${f.z}) has no ground`); break; }
  }
  return out;
}
