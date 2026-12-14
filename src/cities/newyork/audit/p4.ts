// P4's checks (CITY.md 15): empty = fine. Never imported by game code.

import { Kit } from '../art/core';
import { HEROES, buildHero, heroBands, type HeroOut } from '../art/heroes';
import { CHECK_RECTS } from '../checks';
import { SLIP_LINE, TERRACE } from '../places';

/** The heroes (art/heroes.ts): every built footprint (near and far) and height against CHECK_RECTS
 *  within 0.5 m, the Terrace's north face at z 35.5, the sheds' nearest corner at least 32 m from
 *  the Slip's lip, the hero meshes within 15 k triangles, the aviation lights blinking at 0.5 Hz. */
export function auditHeroes(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  let nearTris = 0, farTris = 0;
  const all: HeroOut = { glows: [], lights: [] };
  for (const h of HEROES) {
    const r = CHECK_RECTS.find((q) => q.kind === h.kind)!;
    const near = new Kit(), far = new Kit(), lat = new Kit();
    const base = buildHero(h, near, far, lat, all);
    nearTris += near.triangles; farTris += far.triangles;
    for (const [name, k] of [['near', near], ['far', far]] as const) {
      const g = k.finish();
      if (!g) { out.push(`${h.kind} ${name}: empty`); continue; }
      const bb = g.boundingBox!;
      if (name === 'near') { const gl = lat.finish(); if (gl) bb.union(gl.boundingBox!); gl?.dispose(); }
      const t = 0.5;
      bad(Math.abs(bb.min.x - (r.x - r.w / 2)) <= t && Math.abs(bb.max.x - (r.x + r.w / 2)) <= t,
        `${h.kind} ${name}: x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)} (want ${r.x - r.w / 2}..${r.x + r.w / 2})`);
      bad(Math.abs(bb.min.z - (r.z - r.d / 2)) <= t && Math.abs(bb.max.z - (r.z + r.d / 2)) <= t,
        `${h.kind} ${name}: z ${bb.min.z.toFixed(1)}..${bb.max.z.toFixed(1)} (want ${r.z - r.d / 2}..${r.z + r.d / 2})`);
      bad(Math.abs(bb.max.y - base - r.h) <= t, `${h.kind} ${name}: height ${(bb.max.y - base).toFixed(1)} (want ${r.h})`);
      bad(bb.min.y <= base + 0.01, `${h.kind} ${name}: floats ${(bb.min.y - base).toFixed(2)} m over the ground`);
      if (h.kind === 'newyork-terrace') bad(Math.abs(bb.min.z - TERRACE.northFace) <= 0.05, `terrace ${name}: north face at z ${bb.min.z.toFixed(2)} (want ${TERRACE.northFace})`);
      if (h.kind === 'newyork-sheds') {
        const [lx, , lz] = SLIP_LINE.lip;
        let d = Infinity;
        for (const x of [bb.min.x, bb.max.x]) for (const z of [bb.min.z, bb.max.z]) d = Math.min(d, Math.hypot(x - lx, z - lz));
        bad(d >= 32, `sheds ${name}: nearest corner ${d.toFixed(1)} m from the Slip lip (want >= 32)`);
      }
      g.dispose();
    }
  }
  bad(nearTris + farTris <= 15000, `hero meshes ${nearTris} near + ${farTris} far triangles (want <= 15 k)`);
  const av = all.glows.filter((g) => g.kind === 'aviation');
  bad(av.length >= 2 && av.every((g) => g.blink === 0.5 && g.noFog), `aviation glows: ${av.length}, want the Aurelian's and Vela's at 0.5 Hz`);
  const flood = all.glows.filter((g) => g.kind === 'flood');
  bad(flood.some((g) => Math.abs(g.x + 440) < 0.5 && Math.abs(g.z - 125) < 0.5 && g.colour === '#ffe6c0'), 'the Courthouse flood at (-440, 125) is missing');
  bad(all.glows.filter((g) => g.kind === 'clock').length >= 4, 'the Clockworks faces have no glows');
  bad(heroBands().length > 0, 'no replay-camera bands for the heroes');
  return out;
}

export function audit(): string[] {
  return [...auditHeroes()];
}
