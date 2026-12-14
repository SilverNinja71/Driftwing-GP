// P5's checks (CITY.md 9, 7.5, 4): empty = fine. Never imported by game code.
// - The fixed trees (LAYOUT 6 #9): each trunk at least 4.35 m beyond both corridors' edges (halfW +
//   shoulder), each crown (radius x scale) at least 0.5 m beyond them, at least 8.6 m + radius from
//   every glide segment, no crown over the asphalt in a flight zone, none on water or inside a check
//   footprint.
// - The tree shapes keep CITY.md 9's triangle budgets; the rock's lowest vertices sit at y 0.
// - The ground paint: no green and no grass in the built zones; the park's lawn and the Heights'
//   back gardens are green.
// - The boats: one geometry; the ferry inside its slip spec and its check props.

import { Track } from '../../../world/track';
import { rampFlightZones } from '../../../world/placements';
import { ROUTES } from '../routes';
import { FIXED_TREES, FIXED_RADIUS, SCENERY } from '../trees';
import { CHECK_RECTS } from '../checks';
import { nyNaturalHeight, nyZoneAt } from '../land';
import { paintGround, parkAt, gardenAt } from '../ground';
import { FERRY, PARK } from '../places';
import { newyorkTree } from '../art/trees';
import { boatGeometry } from '../art/boats';
import type { GroundSample } from '../../types';

const BUDGET: Record<string, [number, number]> = {
  plane: [340, 64], locust: [300, 48], maple: [320, 56], ailanthus: [260, 48], shrub: [80, 24], rock: [60, 20],
};

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}

function auditFixedTrees(tracks: Track[], out: string[]) {
  for (const t of tracks) {
    const zones = rampFlightZones(t.def);
    const end = t.closed ? t.n : t.raceEnd + 1;
    for (const tree of FIXED_TREES) {
      const r = (FIXED_RADIUS[tree.kind] ?? 4) * tree.scale;
      const name = `${tree.kind} at (${tree.x.toFixed(1)}, ${tree.z.toFixed(1)})`;
      let trunk = Infinity, crown = Infinity, inFlight = false;
      for (let i = 0; i < end; i++) {
        const d = Math.hypot(tree.x - t.x[i], tree.z - t.z[i]);
        if (d > 80) continue;
        const edge = t.halfW[i] + t.shoulder;
        trunk = Math.min(trunk, d - edge);
        crown = Math.min(crown, d - r - edge);
        const s = i * t.ds;
        if (zones.some((z) => s >= z.from && s <= z.to) && d - r < t.halfW[i] + 0.5) inFlight = true;
      }
      if (trunk < 4.35) out.push(`${t.def.id}: ${name} trunk ${trunk.toFixed(2)} m beyond the corridor (want >= 4.35)`);
      if (crown < 0.5) out.push(`${t.def.id}: ${name} crown ${crown.toFixed(2)} m beyond the corridor (want >= 0.5)`);
      if (inFlight) out.push(`${t.def.id}: ${name} reaches over the asphalt in a flight zone`);
      for (const g of t.gates) {
        const d = segDist(tree.x, tree.z, g.start[0], g.start[2], g.target[0], g.target[2]);
        if (d < 8.6 + r) out.push(`${t.def.id}: ${name} ${d.toFixed(1)} m from a glide (want >= ${(8.6 + r).toFixed(1)})`);
      }
    }
  }
  for (const tree of FIXED_TREES) {
    const name = `${tree.kind} at (${tree.x.toFixed(1)}, ${tree.z.toFixed(1)})`;
    if (nyNaturalHeight(tree.x, tree.z) < 1) out.push(`${name} stands in the water`);
    if (tree.kind !== 'planter' && tree.scale > 1.0) out.push(`${name} over scale 1`);
    for (const c of CHECK_RECTS) {
      if (Math.abs(tree.x - c.x) < c.w / 2 + 0.5 && Math.abs(tree.z - c.z) < c.d / 2 + 0.5) out.push(`${name} inside ${c.kind}`);
    }
  }
  if (FIXED_TREES.length < 40) out.push(`only ${FIXED_TREES.length} fixed trees`);
}

function auditShapes(out: string[]) {
  if (SCENERY.kinds.length !== 6) out.push(`SCENERY has ${SCENERY.kinds.length} kinds (want 6)`);
  for (const kind of SCENERY.kinds) {
    for (const lod of [0, 1]) {
      const g = newyorkTree(kind, lod);
      const p = g.getAttribute('position');
      const tris = (g.index ? g.index.count : p.count) / 3;
      const want = BUDGET[kind]?.[lod] ?? 0;
      if (tris > want) out.push(`${kind} L${lod}: ${tris} triangles (budget ${want})`);
      if (!g.getAttribute('color') || !g.getAttribute('aSway')) out.push(`${kind} L${lod}: no colour or sway`);
      if (kind === 'rock') {
        let min = Infinity, flat = 0;
        for (let i = 0; i < p.count; i++) { min = Math.min(min, p.getY(i)); if (Math.abs(p.getY(i)) < 1e-6) flat++; }
        if (Math.abs(min) > 1e-6 || flat < 3) out.push(`rock L${lod}: lowest vertex at ${min.toFixed(3)}, ${flat} vertices at y 0`);
      }
      g.dispose();
    }
  }
}

function auditGround(out: string[]) {
  const o: GroundSample = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
  const green = () => o.g > o.r * 1.05 && o.g > o.b * 1.05;
  let bad = 0, n = 0;
  for (let x = -2000; x <= 1500; x += 37) {
    for (let z = -1200; z <= 1400; z += 41) {
      const zone = nyZoneAt(x, z);
      if (zone === 'river' || zone === 'cliffs' || zone === 'farshore') continue;
      if (parkAt(x, z) || (zone === 'heights' && gardenAt(x, z))) continue;
      const h = nyNaturalHeight(x, z);
      paintGround(x, z, h, 1, 50, 'avenue', o);
      n++;
      if (green() || o.veg > 0.05) { bad++; if (bad <= 3) out.push(`ground at (${x}, ${z}) [${zone}] is green or grassy (veg ${o.veg.toFixed(2)})`); }
    }
  }
  if (n < 1000) out.push(`ground: only ${n} built samples`);
  paintGround(PARK.x + 3, PARK.z + 2, 6, 1, 50, 'avenue', o);
  if (!green() || o.veg < 0.9) out.push('Lamplighter Park\'s lawn is not green');
  paintGround(PARK.x + 15, PARK.z, 6, 1, 50, 'avenue', o);
  if (o.veg > 0) out.push('Lamplighter Park\'s ring path is grassy');
  paintGround(420, 475, 20, 1, 50, 'avenue', o);
  if (!green() || o.veg < 0.5) out.push('the Heights\' back gardens are not green');
  paintGround(310, 600, 12, 0.5, 50, 'avenue', o);
  if (o.rock < 0.9) out.push('the Heights\' bluff face is not rock');
  for (const [x, z, h] of [[-3800, 0, 48], [0, 4700, 22]]) {
    paintGround(x, z, h, 1, 500, 'wharf', o);
    if (o.veg < 0.8) out.push(`the far wild ground at (${x}, ${z}) has no cover`);
  }
}

function auditBoats(out: string[]) {
  const g = boatGeometry();
  const p = g.getAttribute('position'), pv = g.getAttribute('aPivot');
  if (!pv) { out.push('boats: no pivot attribute'); return; }
  const tris = p.count / 3;
  if (tris > 1500) out.push(`boats: ${tris} triangles (want <= 1500)`);
  let top = 0, ferryVerts = 0;
  const S = FERRY.super, A = FERRY.aft;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(pv.getX(i) - 303) > 1) continue;
    ferryVerts++;
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    top = Math.max(top, y);
    const e = 0.05;
    if (x < FERRY.x0 - e || x > FERRY.x1 + e || Math.abs(z - FERRY.z) > FERRY.beam / 2 + e) out.push(`ferry vertex (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) outside the slip spec`);
    else if (y > A.h + e && (x < S.x0 - e || x > S.x1 + e || z < S.z0 - e || z > S.z1 + e)) out.push(`ferry vertex (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) above 5 m outside the ferry's check rectangle`);
    else if (x < A.x - e && Math.hypot(x - A.x, z - A.z) > A.r + e) out.push(`ferry stern vertex (${x.toFixed(1)}, ${z.toFixed(1)}) outside the aft check circle`);
    if (out.length > 20) break;
  }
  if (ferryVerts === 0) out.push('boats: no ferry');
  if (Math.abs(top - S.h) > 0.05) out.push(`ferry top ${top.toFixed(2)} m (want the funnel at ${S.h})`);
  g.dispose();
}

export function audit(): string[] {
  const out: string[] = [];
  const tracks = Object.values(ROUTES).map((r) => new Track(r()));
  auditFixedTrees(tracks, out);
  auditShapes(out);
  auditGround(out);
  auditBoats(out);
  return out;
}
