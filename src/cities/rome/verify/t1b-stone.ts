// Tier 1b stone checks (CITY.md 6.3, 6.4 and 15.9 items 1 and 4): the Aracoeli (art/aracoeli.ts, a
// g1 part) and G5's extras (art/g5b.ts: Portunus, Santa Maria in Cosmedin, the Portico of Octavia,
// the island's ship, Ponti Rotto and Palatino). Budgets per level, the church's place (5 m clear of
// the tube's outer wall, dry, its floor, facade and stair where CITY.md 6.4 puts them), every vertex
// at least 4 m outside both corridors, the bridges' river piers in the water, face winding measured
// with rays, no lettering, and the respect rule: nothing stands on the church's steps or before its
// doors. Each check returns its failures ([] passes). Runs in vitest's node environment.
//
// PENDING holds the same respect rule for what other packages place (props, palazzi, scenery). It
// fails until the integrator keeps them off the stair (see the final report); move it into CHECKS
// then.

import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { placeProps } from '../../../world/propsLayout';
import { placeScenery } from '../../../world/sceneryLayout';
import { ROUTES } from '../routes';
import { ARACOELI, CROWD_GROUPS, LANDMARKS_AT, TUNNEL } from '../places';
import { inRiver } from '../terrain';
import { roadGap } from '../checkProps';
import { GROUPS, type GroupPart, type PartContext } from '../art/groups';
import { parts as aracoeliParts } from '../art/aracoeli';
import { parts as g5bParts, PALATINO, ROTTO } from '../art/g5b';
import { allParts } from '../art';
import { frameAt, tunnelSpan } from '../art/tunnel';

let cache: Track[] | null = null;
const tracks = () => (cache ??= Object.keys(ROUTES).map((id) => new Track(ROUTES[id]())));
const ctxOf = (t: Track, preset: keyof typeof PRESETS = 'medium'): PartContext => ({ land: t.def.land, track: t, preset: PRESETS[preset] });
const triCount = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);
const mine = () => [...aracoeliParts(), ...g5bParts()];
const LODS = [0, 1, 2] as const;

/** the stair (and its landing at the doors) and the apron before its foot, in world x, z */
const STAIR = { x0: ARACOELI.stair.x0, x1: ARACOELI.facadeX, z0: ARACOELI.stair.z0, z1: ARACOELI.stair.z1 };
const APRON = { x0: ARACOELI.stair.x0 - 12, x1: ARACOELI.stair.x0, z0: ARACOELI.stair.z0 - 2, z1: ARACOELI.stair.z1 + 2 };
type Box = typeof STAIR;
const inBox = (b: Box, x: number, z: number, grow = 0) => x >= b.x0 - grow && x <= b.x1 + grow && z >= b.z0 - grow && z <= b.z1 + grow;
const boxDist = (b: Box, x: number, z: number) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));

/** a world rectangle from a footprint-local one ([x0, x1] along the footprint's w, [z0, z1] across) */
function localRect(kind: string, x0: number, x1: number, z0: number, z1: number, step = 0.5): [number, number][] {
  const L = LANDMARKS_AT.find((l) => l.kind === kind)!;
  const a = L.footprint.shape === 'circ' ? 0 : L.footprint.a, c = Math.cos(a), s = Math.sin(a);
  const out: [number, number][] = [];
  for (let x = x0; x <= x1 + 1e-6; x += step) for (let z = z0; z <= z1 + 1e-6; z += step) out.push([L.x + x * c - z * s, L.z + x * s + z * c]);
  return out;
}

// a seeded random for the rays
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** The ground and the water round a box, as an occluder for the rays (2 m grid). */
function groundMesh(land: PartContext['land'], bb: THREE.Box3, pad: number) {
  const x0 = bb.min.x - pad, x1 = bb.max.x + pad, z0 = bb.min.z - pad, z1 = bb.max.z + pad, st = 2;
  const nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const P = g.getAttribute('position');
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i);
    P.setY(i, Math.max(land.height(x, z), land.waterAt(x, z) ?? -Infinity));
  }
  g.computeBoundingSphere();
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
}

/** Rays from a ring of viewpoints round a geometry (above the ground and the water, which occlude):
 *  how many first hits see a back face. */
function backHits(g: THREE.BufferGeometry, land: PartContext['land'], seed = 7): { rays: number; back: number; at: string[] } {
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  g.computeBoundingBox(); g.computeBoundingSphere();
  const bb = g.boundingBox!, c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
  const R = Math.hypot(size.x, size.z) / 2 + 12;
  const ground = groundMesh(land, bb, R + 2);
  const ray = new THREE.Raycaster();
  const r = rng(seed);
  const o = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3();
  let rays = 0, back = 0;
  const at: string[] = [];
  for (let az = 0; az < 24; az++) for (const hy of [bb.min.y + 1.7, c.y, bb.max.y + 4, bb.max.y + 20]) {
    const th = (az / 24) * Math.PI * 2 + 0.1;
    o.set(c.x + R * Math.cos(th), 0, c.z + R * Math.sin(th));
    o.y = Math.max(hy, land.height(o.x, o.z) + 1.7, (land.waterAt(o.x, o.z) ?? -Infinity) + 1.7);
    for (let q = 0; q < 16; q++) {
      t.set(bb.min.x + size.x * r(), bb.min.y + size.y * r(), bb.min.z + size.z * r());
      d.subVectors(t, o).normalize();
      ray.set(o, d);
      const hit = ray.intersectObjects([mesh, ground], false)[0];
      if (!hit || hit.object !== mesh || !hit.face) continue;
      rays++;
      if (hit.face.normal.dot(d) > 0) { back++; if (at.length < 3) at.push(`${hit.point.toArray().map((v) => v.toFixed(1)).join(', ')} from ${o.toArray().map((v) => v.toFixed(0)).join(', ')}`); }
    }
  }
  ground.geometry.dispose();
  return { rays, back, at };
}

/** triangles whose vertex normals disagree with their winding */
function normalMismatch(g: THREE.BufferGeometry) {
  const P = g.getAttribute('position'), N = g.getAttribute('normal');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), v = new THREE.Vector3();
  let bad = 0, all = 0;
  for (let i = 0; i + 2 < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(b, a).cross(e.subVectors(c, a));
    if (n.lengthSq() < 1e-10) continue;
    all++;
    let s = 0;
    for (let j = 0; j < 3; j++) s += v.fromBufferAttribute(N, i + j).dot(n);
    if (s <= 0) bad++;
  }
  return { bad, all };
}

const FLIGHT_ZONES: Record<string, [number, number][]> = {
  'rome-anello': [[165, 285], [1308, 1428], [2248, 2368], [414, 680]],
  'rome-trionfi': [[271, 391], [645, 765], [1967, 2233]],
};

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  't1b-stone: every part builds at every level on every preset, with the stone attributes'() {
    const out: string[] = [];
    const names = new Set<string>();
    for (const p of mine()) {
      if (names.has(p.name)) out.push(`${p.name}: name used twice`);
      names.add(p.name);
      const want = p.name === 'g1-aracoeli' ? 'g1' : 'g5';
      if (p.group !== want) out.push(`${p.name}: group ${p.group}`);
      for (const preset of ['low', 'medium', 'high', 'ultra'] as const) for (const lod of LODS) {
        const g = p.build(lod, ctxOf(tracks()[0], preset));
        if (!g) continue;
        for (const at of ['position', 'normal', 'uv', 'color', 'aCell', 'aRM', 'aGlow']) if (!g.getAttribute(at)) out.push(`${p.name} lod ${lod}: no ${at}`);
        for (const at of ['position', 'normal', 'uv']) if ((g.getAttribute(at).array as Float32Array).some((x) => !Number.isFinite(x))) out.push(`${p.name} lod ${lod} (${preset}): ${at} not finite`);
        g.dispose();
      }
    }
    // no clash with the other packages' parts (once wired into allParts, each name appears there once)
    const seen = new Map<string, number>();
    for (const n of allParts().map((p) => p.name)) seen.set(n, (seen.get(n) ?? 0) + 1);
    for (const [n, c] of seen) if (c > 1 && names.has(n)) out.push(`${n} names ${c} parts`);
    return out;
  },

  't1b-stone budgets: the Aracoeli <= 2.5 k / 0.5 k / 0.2 k; G1 and G5 with these parts within their budgets'() {
    const out: string[] = [];
    const t = tracks()[0];
    const ctx = ctxOf(t);
    const count = (list: GroupPart[], lod: 0 | 1 | 2) => list.reduce((a, p) => a + triCount(p.build(lod, ctx)), 0);
    const others = allParts().filter((p) => !mine().some((m) => m.name === p.name));
    const lim = { aracoeli: [2500, 500, 200], g1: [GROUPS.g1.budget, 2400, 900], g5: [GROUPS.g5.budget, 1600, 500] };
    for (const lod of LODS) {
      const ar = count(aracoeliParts(), lod);
      if (ar > lim.aracoeli[lod]) out.push(`Aracoeli LOD${lod}: ${ar} triangles`);
      if (lod === 0 && ar < 400) out.push(`Aracoeli LOD0: only ${ar} triangles`);
      const g1 = count(others.filter((p) => p.group === 'g1'), lod) + ar;
      if (g1 > lim.g1[lod] * 1.1) out.push(`G1 LOD${lod}: ${g1} triangles with the Aracoeli`);
      const mineG5 = g5bParts();
      const add = count(mineG5, lod);
      const g5 = count(others.filter((p) => p.group === 'g5'), lod) + add;
      if (g5 > lim.g5[lod]) out.push(`G5 LOD${lod}: ${g5} triangles with the extras (${mineG5.map((p) => `${p.name} ${triCount(p.build(lod, ctx))}`).join(', ')})`);
    }
    return out;
  },

  "the Aracoeli stands at least 5 m in plan from the tube's outer wall, on both routes"() {
    const out: string[] = [];
    const g = aracoeliParts()[0].build(0, ctxOf(tracks()[0]))!;
    const P = g.getAttribute('position');
    for (const t of tracks()) {
      const { from, to } = tunnelSpan(t);
      const line: [number, number][] = [];
      for (let s = from - 5; s <= to + 5; s += 0.5) { const f = frameAt(t, s); line.push([f.x, f.z]); }
      let best = Infinity;
      for (let v = 0; v < P.count; v++) {
        const x = P.getX(v), z = P.getZ(v);
        for (const [lx, lz] of line) best = Math.min(best, Math.hypot(x - lx, z - lz));
      }
      if (best - TUNNEL.outerHalf < 5) out.push(`${t.def.id}: the church is ${(best - TUNNEL.outerHalf).toFixed(2)} m from the tube's outer wall`);
    }
    return out;
  },

  'the Aracoeli is dry and stands where CITY.md 6.4 puts it: floor y 35, facade x -154, stair down to the plain'() {
    const out: string[] = [];
    const t = tracks()[0], land = t.def.land;
    const g = aracoeliParts()[0].build(0, ctxOf(t))!;
    const P = g.getAttribute('position');
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, wet = 0;
    for (let v = 0; v < P.count; v++) {
      const x = P.getX(v), z = P.getZ(v);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      if (land.waterAt(x, z) !== null) wet++;
    }
    if (wet) out.push(`${wet} vertices over water`);
    for (let x = ARACOELI.stair.x0 - 12; x <= ARACOELI.apseX; x += 2) for (let z = ARACOELI.z - 15; z <= ARACOELI.z + 15; z += 2) if (land.waterAt(x, z) !== null) out.push(`water at ${x}, ${z}`);
    if (x0 < ARACOELI.stair.x0 - 0.5 || x1 > ARACOELI.apseX + 0.5) out.push(`x runs ${x0.toFixed(1)}..${x1.toFixed(1)}`);
    if (z0 < ARACOELI.z - ARACOELI.d / 2 - 0.5 || z1 > ARACOELI.z + ARACOELI.d / 2 + 0.5) out.push(`z runs ${z0.toFixed(1)}..${z1.toFixed(1)}`);
    // the landing at the doors is at the floor; the facade's brick stands at x -154; the foot is on the plain
    let landing = false, facade = 0, footY = Infinity;
    const N = g.getAttribute('normal');
    for (let v = 0; v < P.count; v++) {
      const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
      if (x <= ARACOELI.facadeX + 0.01 && x >= ARACOELI.facadeX - 2.01 && Math.abs(z - ARACOELI.z) < 6 && Math.abs(y - ARACOELI.floor) < 1e-3 && N.getY(v) > 0.9) landing = true;
      if (Math.abs(x - ARACOELI.facadeX) < 1e-3 && N.getX(v) < -0.9 && y > ARACOELI.floor + 20) facade++;
      if (x < ARACOELI.stair.x0 + 1 && N.getY(v) > 0.9) footY = Math.min(footY, y);
    }
    if (!landing) out.push('no landing at the floor (y 35) before the doors');
    if (!facade) out.push('no facade reaching 20 m over the floor at x -154');
    const ground = land.height(ARACOELI.stair.x0 + 0.5, ARACOELI.z);
    // the lowest tread is one riser (about 0.5 m) over the plain
    if (footY < ground || footY - ground > 0.8 || Math.abs(footY - ARACOELI.stair.foot) > 1.2) out.push(`the stair's lowest tread at y ${footY.toFixed(2)}, ground ${ground.toFixed(2)}`);
    return out;
  },

  'every vertex stands at least 4 m outside both corridors, and 20 m along the flight zones where it is 10 m over the road'() {
    const out: string[] = [];
    for (const t of tracks()) for (const lod of LODS) for (const p of mine()) {
      const g = p.build(lod, ctxOf(t));
      if (!g) continue;
      const P = g.getAttribute('position');
      let worst = Infinity, flight = Infinity;
      for (let v = 0; v < P.count; v += 1) {
        const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
        const gap = roadGap(t, x, z);
        worst = Math.min(worst, gap);
        if (gap < 40) {
          const i = t.nearestGlobal(x, z), s = i * t.ds;
          if (y - t.y[i] > 10 && FLIGHT_ZONES[t.def.id]?.some(([a, b]) => s >= a && s <= b)) flight = Math.min(flight, gap);
        }
      }
      if (worst < 4) out.push(`${t.def.id} LOD${lod} ${p.name}: a vertex ${worst.toFixed(2)} m from the corridor`);
      if (flight < 20) out.push(`${t.def.id} LOD${lod} ${p.name}: a tall vertex ${flight.toFixed(2)} m from the corridor in a flight zone`);
      g.dispose();
    }
    return out;
  },

  "the bridges' river piers stand in the water"() {
    const out: string[] = [];
    for (const [x0, x1] of PALATINO.piers) for (let x = x0; x <= x1 + 1e-6; x += 0.5) for (let z = PALATINO.z0; z <= PALATINO.z1 + 1e-6; z += 0.5) {
      if (!inRiver(x, z)) { out.push(`Palatino: pier at ${x.toFixed(1)}, ${z.toFixed(1)} on dry ground`); break; }
    }
    for (const [x0, x1] of ROTTO.piers) for (const [x, z] of localRect('rome-lm-rotto', x0, x1, -ROTTO.z, ROTTO.z)) {
      if (!inRiver(x, z)) { out.push(`Rotto: pier at ${x.toFixed(1)}, ${z.toFixed(1)} on dry ground`); break; }
    }
    return out;
  },

  'faces face their viewers: rays from round each part meet front faces; normals agree with the winding'() {
    const out: string[] = [];
    const t = tracks()[0];
    for (const p of mine()) for (const lod of [0, 1] as const) {
      const g = p.build(lod, ctxOf(t));
      if (!g) continue;
      const { rays, back, at } = backHits(g, t.def.land, 11 + lod);
      if (rays < 200) out.push(`${p.name} LOD${lod}: only ${rays} rays hit`);
      if (back) out.push(`${p.name} LOD${lod}: ${back} of ${rays} rays meet a back face (at ${at.join('; ')})`);
      const nm = normalMismatch(g);
      if (nm.bad) out.push(`${p.name} LOD${lod}: ${nm.bad} of ${nm.all} triangles' normals disagree with their winding`);
      g.dispose();
    }
    return out;
  },

  'no lettering: the new art never calls fillText or strokeText'() {
    const out: string[] = [];
    for (const f of ['../art/aracoeli.ts', '../art/g5b.ts']) {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      if (/fillText|strokeText/.test(src)) out.push(`${f} draws text`);
    }
    return out;
  },

  "respect: no other landmark part, crowd or flight stands on the Aracoeli's steps or before its doors"() {
    const out: string[] = [];
    const ctx = ctxOf(tracks()[0]);
    const extras = new Set(g5bParts().map((p) => p.name));
    const others = [...allParts().filter((p) => p.name !== 'g1-aracoeli' && !extras.has(p.name)), ...g5bParts()];
    for (const p of others) {
      const g = p.build(0, ctx);
      if (!g) continue;
      const P = g.getAttribute('position');
      for (let v = 0; v < P.count; v++) {
        const x = P.getX(v), z = P.getZ(v);
        if (inBox(STAIR, x, z, 1) || inBox(APRON, x, z)) { out.push(`${p.name}: a vertex at ${x.toFixed(1)}, ${z.toFixed(1)} on the stair`); break; }
      }
      g.dispose();
    }
    for (const c of CROWD_GROUPS) if (Math.min(boxDist(STAIR, c.x, c.z), boxDist(APRON, c.x, c.z)) < c.len / 2 + 6) out.push(`crowd ${c.id} by the stair`);
    return out;
  },
};

/** The respect rule for what other packages place: fails until the integrator keeps palazzi, props
 *  and scenery off the stair (the final report says how). Move into CHECKS then. */
export const PENDING: Record<string, () => string[]> = {
  "respect: no prop, palazzo or tree stands on the Aracoeli's steps or before its doors"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const props = placeProps(t);
      for (const p of props) {
        if (p.kind.startsWith('rome-lm-aracoeli')) continue; // the church's (and its stair's) own check circles
        const r = (p as { radius?: number }).radius ?? 1;
        if (Math.min(boxDist(STAIR, p.x, p.z), boxDist(APRON, p.x, p.z)) < r) out.push(`${t.def.id}: ${p.kind} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)} (r ${r.toFixed(1)})`);
      }
      for (const s of placeScenery(t, 1, props)) {
        if (Math.min(boxDist(STAIR, s.x, s.z), boxDist(APRON, s.x, s.z)) < s.radius) out.push(`${t.def.id}: ${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`);
      }
    }
    return out;
  },
};
Object.assign(CHECKS, PENDING);
