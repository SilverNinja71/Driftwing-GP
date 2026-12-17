// Package P3's acceptance checks (CITY.md 15, P3): the theatre, east and cape sites and the lion.
// Each entry throws on a miss.

import * as THREE from 'three';
import { check, near, within, all, type Spec } from './assert';
import { roadTrack, dist, ROAD_IDS } from '../roadGrid';
import { GREECE_LAND } from '../land';
import { PRESETS } from '../../../render/quality';
import { GLIDE_HALF_WIDTH } from '../../../world/sceneryLayout';
import { glideShape, type Track } from '../../../world/track';
import { VIADUCT, VIADUCT_PIERS } from '../places';
import { Baker } from '../art/geo';
import type { SiteDef } from '../art/site';
import { THEATRE_SITE, STOA, stoaFloors, stoaGround, stage } from '../art/theatre';
import { EAST_SITE, EAST_PARTS, EAST_SHAPES, viaductBlocks, viaductTop } from '../art/east';
import { CAPE_SITE, TEMPLE, PERIBOLOS, ICARUS_LIP } from '../art/cape';
import { doricTemple, heliosSpec } from '../art/orders';
import { THEATRE } from '../places';

const MED = PRESETS.medium;

/** A site's triangles at one detail level on a route. */
export function siteTris(site: SiteDef, lod: 0 | 1, id = 'greece-akropolis', preset = MED): number {
  const b = new Baker();
  site.build(lod, b, roadTrack(id), preset);
  return b.tris;
}

function positions(build: (b: Baker) => void): Float32Array {
  const b = new Baker();
  build(b);
  return b.geometry().getAttribute('position').array as Float32Array;
}

/** The horizontal distance from (x, z) to the route's centre line between samples i0 and i1. */
function lineDist(t: Track, x: number, z: number, i0 = 0, i1 = t.n - 1) {
  let best = Infinity;
  for (let i = i0; i < i1; i++) {
    const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
  }
  return best;
}

/** How far (x, z) stands beyond the route's corridor (asphalt + shoulder). */
function corridorGap(t: Track, x: number, z: number) {
  let best = Infinity;
  const segs = t.closed ? t.n : t.n - 1;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(x - ax - dx * f, z - az - dz * f);
    best = Math.min(best, d - (t.halfW[i] * (1 - f) + t.halfW[j] * f + t.shoulder));
  }
  return best;
}

/** How far (x, z) stands beyond the route's glide bands. */
function glideGap(t: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f) - GLIDE_HALF_WIDTH);
  }
  return best;
}
void glideShape;

/** The viaduct's exemption: within 7.5 m of the Akropolis centre line between s 962 and 1160. */
function inViaduct(x: number, z: number) {
  const t = roadTrack('greece-akropolis');
  return lineDist(t, x, z, Math.floor(962 / t.ds), Math.ceil(1160 / t.ds)) <= 7.5 + 0.02;
}

/** CITY.md 7.6's vertex sweep: every vertex more than 0.3 m above the ground keeps 4 m beyond each
 *  route's corridor (`minGap`), and one more than 10 m above it keeps 20 m from each glide band. */
export function sweep(pos: Float32Array, minGap = 4.0, exempt = inViaduct): string[] {
  const seen = new Set<string>();
  const bad: string[] = [];
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k], y = pos[k + 1], z = pos[k + 2];
    const key = `${x.toFixed(1)},${z.toFixed(1)},${y.toFixed(1)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const above = y - GREECE_LAND.height(x, z);
    if (above <= 0.3) continue;
    for (const id of ROAD_IDS) {
      const t = roadTrack(id);
      if (dist(id, x, z) < 40) {
        const gap = corridorGap(t, x, z);
        if (gap < minGap && !exempt(x, z)) bad.push(`${id}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${above.toFixed(1)} m up is ${gap.toFixed(2)} m beyond the corridor`);
      }
      if (above > 10) {
        const gg = glideGap(t, x, z);
        if (gg < 20 && !exempt(x, z)) bad.push(`${id}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${above.toFixed(1)} m up is ${gg.toFixed(2)} m from a glide band`);
      }
    }
    if (bad.length > 12) break;
  }
  return bad;
}

const sweepSite = (site: SiteDef) => () => {
  for (const id of ROAD_IDS) {
    const bad = sweep(positions((b) => site.build(0, b, roadTrack(id), MED)));
    check(bad.length === 0, `${site.id} built for ${id}:\n  ${bad.join('\n  ')}`);
  }
};

/** Nearest sample of the route to (x, z), as s. */
function sNear(t: Track, x: number, z: number, i0 = 0, i1 = t.n - 1) {
  let bi = i0, bd = Infinity;
  for (let i = i0; i <= i1; i++) { const d = Math.hypot(t.x[i] - x, t.z[i] - z); if (d < bd) { bd = d; bi = i; } }
  return bi * t.ds;
}

/** The five temple cypresses (CITY.md 9.3), radius 1. */
const TEMPLE_CYPRESSES: [number, number][] = [[-1941.9, -237.9], [-1949.8, -235.2], [-1958.1, -231.1], [-1966.3, -232.8], [-1975.1, -235.6]];

export const SPECS: Spec[] = [
  {
    name: 'triangles: theatre 10.7k / 2.8k (10 %), cape 4.9k / 1.6k (5 %)',
    run: () => {
      within(siteTris(THEATRE_SITE, 0), 10700 * 0.9, 10700 * 1.1, 'theatre LOD0');
      within(siteTris(THEATRE_SITE, 1), 2800 * 0.9, 2800 * 1.1, 'theatre LOD1');
      within(siteTris(CAPE_SITE, 0), 4900 * 0.95, 4900 * 1.05, 'cape LOD0');
      within(siteTris(CAPE_SITE, 1), 1600 * 0.95, 1600 * 1.05, 'cape LOD1');
      check(siteTris(THEATRE_SITE, 1, 'greece-akropolis', PRESETS.low) < siteTris(THEATRE_SITE, 1), 'Low drops the stoa\'s upper storey');
      check(siteTris(EAST_SITE, 1, 'greece-akropolis', PRESETS.low) < siteTris(EAST_SITE, 1) - 500, 'Low drops the dig');
    },
    timeout: 30000,
  },
  {
    name: 'the vertex sweep: theatre site on both routes',
    run: sweepSite(THEATRE_SITE),
    timeout: 120000,
  },
  {
    name: 'the vertex sweep: cape site on both routes',
    run: sweepSite(CAPE_SITE),
    timeout: 120000,
  },
  {
    name: 'the stoa floors stand 0.3 m over their footprints; the stage ruin is at most 2.5 m across its middle 36 m',
    run: () => {
      const floors = stoaFloors();
      const pos = positions((b) => THEATRE_SITE.build(0, b, roadTrack('greece-akropolis'), MED));
      all(floors.map((f, k) => [f, k] as const), ([f, k]) => {
        near(f, stoaGround(k).hi + 0.3, 0.05, `stoa ${k} floor`);
        let hits = 0;
        for (let i = 0; i < pos.length; i += 3) {
          if (Math.abs(pos[i] - STOA.x[k]) <= STOA.len / 2 + 0.05 && Math.abs(pos[i + 2] - STOA.z) <= STOA.depth / 2 + 0.05 && Math.abs(pos[i + 1] - f) < 0.05) hits++;
        }
        check(hits >= 3, `stoa ${k}: no paving at its floor ${f.toFixed(2)}`);
      }, 'stoa');
      const ruin = positions((b) => stage(b, new THREE.Matrix4().makeTranslation(THEATRE.x, 0, THEATRE.z), THEATRE.y, 0));
      let worst = -Infinity;
      for (let i = 0; i < ruin.length; i += 3) {
        if (Math.abs(ruin[i] - THEATRE.x) > 18) continue;
        worst = Math.max(worst, ruin[i + 1] - GREECE_LAND.height(ruin[i], ruin[i + 2]));
      }
      within(worst, 0, 2.5, 'the stage ruin\'s middle above the ground');
    },
    timeout: 30000,
  },
  {
    name: 'the Temple of Helios faces the Icarus lip; its five cypresses stand inside the peribolos, clear of it',
    run: () => {
      near(TEMPLE.rot, 0.175, 0.005, 'rotation.y');
      const ex = Math.cos(TEMPLE.rot), ez = -Math.sin(TEMPLE.rot);
      const dx = ICARUS_LIP.x - TEMPLE.x, dz = ICARUS_LIP.z - TEMPLE.z, d = Math.hypot(dx, dz);
      check((ex * dx + ez * dz) / d > 0.999, 'the east front (local +x) points at the lip');
      const local = positions((b) => doricTemple(b, new THREE.Matrix4(), heliosSpec(), 0));
      const box = new THREE.Box3().setFromArray(local);
      all(TEMPLE_CYPRESSES, ([x, z]) => {
        const r = Math.hypot(x - TEMPLE.x, z - TEMPLE.z);
        within(r + 1, 0, PERIBOLOS.r - PERIBOLOS.thick / 2, `cypress (${x}, ${z}) inside the wall`);
        const ox = x - TEMPLE.x, oz = z - TEMPLE.z;
        const lx = ox * ex + oz * ez, lz = ox * Math.sin(TEMPLE.rot) + oz * Math.cos(TEMPLE.rot);
        check(lx < box.min.x - 1 || lx > box.max.x + 1 || lz < box.min.z - 1 || lz > box.max.z + 1, `cypress (${x}, ${z}) stands on the temple (local ${lx.toFixed(1)}, ${lz.toFixed(1)})`);
      }, 'cypresses');
    },
    timeout: 30000,
  },
  {
    name: 'triangles: east 6.8k / 2.15k (10 %); the lion at most 220',
    run: () => {
      within(siteTris(EAST_SITE, 0), 6800 * 0.9, 6800 * 1.1, 'east LOD0');
      within(siteTris(EAST_SITE, 1), 2150 * 0.9, 2150 * 1.1, 'east LOD1');
      const b = new Baker();
      EAST_SHAPES.lion(b, { kind: 'lion', x: 0, y: 0, z: 0, rot: 0, radius: 1.5, height: 4, variant: 0 } as never);
      within(b.tris, 60, 220, 'lion');
      const box = new THREE.Box3().setFromBufferAttribute(b.geometry().getAttribute('position') as THREE.BufferAttribute);
      near(box.max.y, 4, 0.15, 'lion height');
      check(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) <= 1.5, 'the lion fits its 1.5 m radius');
    },
    timeout: 30000,
  },
  {
    name: 'the vertex sweep: east site on both routes (the viaduct exempt within 7.5 m of its line)',
    run: sweepSite(EAST_SITE),
    timeout: 120000,
  },
  {
    name: 'the viaduct: 14 piers at s 984.3 + 12k, every engine pillar inside one, the deck on the road',
    run: () => {
      const t = roadTrack('greece-akropolis');
      check(VIADUCT_PIERS.length === 14, '14 piers');
      all(VIADUCT_PIERS.map((s, k) => [s, k] as const), ([s, k]) => near(s, 984.3 + 12 * k, 0.5, `pier ${k}`), 'piers');
      const blocks = viaductBlocks();
      // the engine's pillars: every 12th sample on a bridge
      const pillars: number[] = [];
      for (let i = 0; i < t.n; i += 12) if (t.bridge[i]) pillars.push(t.sAt(i));
      check(pillars.length >= 7, `${pillars.length} engine pillars`);
      all(pillars, (s) => check(blocks.some(([a, c]) => s >= a + 0.8 && s <= c - 0.8), `the pillar at s ${s.toFixed(1)} stands in no pier`), 'pillars');
      // the deck's extent matches the bridge flags (2 m)
      let i0 = -1, i1 = -1;
      for (let i = Math.floor(900 / t.ds); i < Math.ceil(1250 / t.ds); i++) if (t.bridge[i] === 1) { if (i0 < 0) i0 = i; i1 = i; }
      near(VIADUCT.from, t.sAt(i0), 2, 'deck start');
      near(VIADUCT.to, t.sAt(i1), 2, 'deck end');
      check(blocks[0][1] >= VIADUCT.from && blocks[blocks.length - 1][0] <= VIADUCT.to, 'the abutments meet the deck');
      // the masonry's top follows the road (0.3 m)
      all([980, 1000, 1040, 1080, 1120, 1150], (s) => {
        const i = Math.round(s / t.ds);
        near(viaductTop(t, s) + 0.15, t.y[i], 0.3 + Math.abs(Math.tan(t.bank[i])) * 7.2, `masonry top at s ${s}`);
      }, 'deck');
      // on a Helios race the site draws a deck slab and parapets; on an Akropolis race it doesn't
      const tris = (id: string) => { const b = new Baker(); EAST_PARTS.viaduct(0, b, roadTrack(id)); return b.tris; };
      const extra = tris('greece-helios') - tris('greece-akropolis');
      check(extra >= 200, `the Helios deck adds ${extra} triangles`);
    },
    timeout: 30000,
  },
  {
    name: 'the dig: every vertex 5 m beyond the corridor; nothing over 2 m within 20 m of the flight zone',
    run: () => {
      const pos = positions((b) => EAST_PARTS.dig(0, b));
      const a = roadTrack('greece-akropolis');
      const i0 = Math.floor(1967 / a.ds), i1 = Math.ceil(2087 / a.ds);
      const bad: string[] = [];
      for (let k = 0; k < pos.length; k += 3) {
        const x = pos[k], y = pos[k + 1], z = pos[k + 2];
        for (const id of ROAD_IDS) {
          const t = roadTrack(id);
          if (dist(id, x, z) < 30 && corridorGap(t, x, z) < 5) bad.push(`${id}: (${x.toFixed(1)}, ${z.toFixed(1)}) inside 5 m`);
        }
        const above = y - GREECE_LAND.height(x, z);
        if (above > 2) {
          const d = lineDist(a, x, z, i0, i1) - (a.halfW[i0] + a.shoulder);
          if (d < 20) bad.push(`(${x.toFixed(1)}, ${z.toFixed(1)}) ${above.toFixed(1)} m up, ${d.toFixed(1)} m from the flight zone`);
        }
        if (bad.length > 10) break;
      }
      check(bad.length === 0, bad.join('\n  '));
      check(sNear(a, 300, 300) > 1900, 'the dig lies beside the Dig Ramp');
    },
    timeout: 60000,
  },
];
