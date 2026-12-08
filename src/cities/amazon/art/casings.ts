// The pillar casings (CITY.md 8.3): the engine stands a concrete pillar (a 1.6 m box) under every
// 12th bridge sample, at lateral ±0.6·halfW, from the deck's underside (road - 1.2) down to
// max(ground, -6), skipped under 1 m and inside the route's `dressedSpans` (roadMesh.ts). This replicates
// that loop with the Track and wraps each pillar: in a lashed log on the timber spans and the
// boardwalk, in a battered stone pier on the Onça viaduct.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Part, Kit, Lod, DistrictId } from './core';
import { CELL } from './core';
import { put, COL, cylG } from './spans';
import { VIADUCT, inGap } from './deck';

export interface EnginePillar {
  i: number;
  s: number;
  side: 1 | -1;
  x: number;
  z: number;
  /** the pillar's top (the deck's underside, road - 1.2) and foot (max(ground, -6)) */
  top: number;
  foot: number;
}

/** The engine's pillars for a track, exactly as roadMesh.ts places them. */
export function enginePillars(track: Track): EnginePillar[] {
  const out: EnginePillar[] = [];
  const gaps = (track.def.dressedSpans ?? []).map((d) => [d.from, d.to] as [number, number]);
  for (let i = 0; i < track.n; i += 12) {
    if (!track.bridge[i]) continue;
    if (inGap(gaps, i * track.ds)) continue;
    for (const side of [-1, 1] as const) {
      const p = track.pointAt(i, side * track.halfW[i] * 0.6);
      const ground = track.def.land.height(p.x, p.z);
      const h = p.y - 1.2 - Math.max(ground, -6);
      if (h < 1) continue;
      out.push({ i, s: i * track.ds, side, x: p.x, z: p.z, top: p.y - 1.2, foot: Math.max(ground, -6) });
    }
  }
  return out;
}

const onViaduct = (route: string, s: number) => route === 'amazon-canopy' && s >= VIADUCT[0] - 20 && s <= VIADUCT[1] + 20;

/** Which district a pillar's casing belongs to, by route and road distance (CITY.md 3.4). */
export function casingDistrict(route: string, s: number): DistrictId {
  if (route === 'amazon-varzea') return 'lagoon';
  if (onViaduct(route, s)) return 'causeway';
  if (s >= 2000) return 'plateau';
  if (s < 1000) return 'creek';
  return 'stair';
}

/** One casing: a 7-sided log (r 1.29) with lashing bands, or a 2.0 m battered stone pier. */
function casing(kit: Kit, p: EnginePillar, stone: boolean, lod: Lod) {
  const h = p.top - p.foot + 0.3;
  if (stone) {
    // a square pier (four sides turned 45°), 2.0 m at the foot, 1.7 m at the top
    const g = new THREE.CylinderGeometry(0.85 * Math.SQRT2, 1.0 * Math.SQRT2, h, 4, 1, true).rotateY(Math.PI / 4);
    g.translate(p.x, p.foot - 0.3 + h / 2, p.z);
    put(kit, 'solid', g, COL.sandstone, CELL.sandstone, undefined, undefined, undefined, 0.7);
    return;
  }
  // the engine's 1.6 m box reaches 1.13 m at its corners: the log's flats must clear that
  const sides = lod === 0 ? 7 : 5, r = 1.16 / Math.cos(Math.PI / sides);
  put(kit, 'solid', cylG(r, r, h, sides, p.x, p.foot - 0.3, p.z), COL.log, CELL.log);
  if (lod === 0) {
    // rope lashings: a band near the top and one every 4 m below it, at most three
    for (let k = 0; k < 3; k++) {
      const y = p.top - 0.6 - k * 4;
      if (y < p.foot + 0.5) break;
      put(kit, 'solid', cylG(r + 0.06, r + 0.06, 0.35, 7, p.x, y, p.z), COL.rope, CELL.rope);
    }
  }
}

/** The casings as district parts: one per route and district. */
export function casings(): Part[] {
  const keys: [string, DistrictId][] = [
    ['amazon-canopy', 'creek'], ['amazon-canopy', 'stair'], ['amazon-canopy', 'plateau'], ['amazon-canopy', 'causeway'],
    ['amazon-varzea', 'lagoon'],
  ];
  return keys.map(([route, district]) => ({
    id: `casings-${route}-${district}`,
    district,
    cls: 'large' as const,
    routes: [route],
    keepLod1: true,
    build(lod: Lod, kit: Kit, track: Track) {
      if (track.def.id !== route) return;
      for (const p of enginePillars(track)) {
        if (casingDistrict(route, p.s) !== district) continue;
        casing(kit, p, onViaduct(route, p.s), lod);
      }
    },
  }));
}
