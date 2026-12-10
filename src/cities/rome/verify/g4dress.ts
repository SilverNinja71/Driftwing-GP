// P4's G4 and ramp-dress checks (CITY.md 4.5, 5.3, 6.1, 6.5, 15 P4): budgets, the aqueduct's road
// arch (soffit, piers, Ring B), the dress beside (never on) the corridor, the parts on real Tracks,
// the faces' winding, and the cloths' colours. Each returns the failures ([] passes).

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { ROUTES } from '../../../world/routes';
import { PRESETS } from '../../../render/quality';
import { GROUPS, type GroupPart, type PartContext } from '../art/groups';
import { parts as g4Parts, AQ, AQ_R } from '../art/g4';
import { parts as dressParts, CLOTH } from '../art/dress';
import { LANDMARKS_AT, inside } from '../places';

type Lod = 0 | 1 | 2;
const LODS: Lod[] = [0, 1, 2];
const ATTRS = ['position', 'normal', 'uv', 'color', 'aCell', 'aRM', 'aGlow'];
/** Ring B (CITY.md 5.3): centre and radius */
const RING_B = { x: 440, y: 23.0, z: 660.2, r: 4.5 };
/** the circuit's flight zone through the arch */
const R1_ZONE = { from: 1308, to: 1428 };

let TR: Record<string, Track> | null = null;
const tracks = () => (TR ??= { 'rome-anello': new Track(ROUTES['rome-anello']()), 'rome-trionfi': new Track(ROUTES['rome-trionfi']()) });
const ctxOf = (t: Track, preset = PRESETS.medium): PartContext => ({ land: t.def.land, track: t, preset });

const built = new Map<string, (THREE.BufferGeometry | null)[]>();
/** a part's three levels on the circuit (cached) */
function levels(p: GroupPart): (THREE.BufferGeometry | null)[] {
  let l = built.get(p.name);
  if (!l) { const ctx = ctxOf(tracks()['rome-anello']); l = LODS.map((lod) => p.build(lod, ctx)); built.set(p.name, l); }
  return l;
}
const tris = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);
const allParts = () => [...g4Parts(), ...dressParts()];

/** every vertex of some geometries */
function* verts(gs: (THREE.BufferGeometry | null)[]) {
  for (const g of gs) {
    if (!g) continue;
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) yield [p.getX(i), p.getY(i), p.getZ(i)] as [number, number, number];
  }
}

/** Plan distance from (x, z) to a route's centre line, with the road height and corridor half
 *  width there (the nearest sample whose square cut holds the point); null when none is near. */
function nearRoad(t: Track, x: number, z: number, radius = 30) {
  let best: { d: number; y: number; corridor: number; i: number; lat: number } | null = null;
  t.forEachSampleNear(x, z, radius, (i) => {
    const dx = x - t.x[i], dz = z - t.z[i];
    const lat = dx * t.rx[i] + dz * t.rz[i], along = dx * t.rz[i] - dz * t.rx[i];
    if (Math.abs(along) > t.ds * 0.5 + 0.05) return;
    const d = Math.abs(lat);
    if (!best || d < best.d) best = { d, y: t.y[i] - lat * Math.tan(t.bank[i]), corridor: t.halfW[i] + t.shoulder, i, lat };
  });
  return best as { d: number; y: number; corridor: number; i: number; lat: number } | null;
}

/** The lowest triangle over (x, z) above `above`, among triangles near the arch. */
function soffitTris(gs: (THREE.BufferGeometry | null)[]) {
  const out: number[] = [];
  for (const g of gs) {
    if (!g) continue;
    const a = g.getAttribute('position').array as Float32Array;
    for (let i = 0; i < a.length; i += 9) {
      const xs = [a[i], a[i + 3], a[i + 6]], zs = [a[i + 2], a[i + 5], a[i + 8]];
      if (Math.max(...xs) < AQ.cx - 25 || Math.min(...xs) > AQ.cx + 25 || Math.max(...zs) < AQ.cz - 25 || Math.min(...zs) > AQ.cz + 25) continue;
      for (let j = 0; j < 9; j++) out.push(a[i + j]);
    }
  }
  return out;
}
function lowestOver(t: number[], x: number, z: number, above: number): number {
  let best = Infinity;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], az = t[i + 2], bx = t[i + 3], bz = t[i + 5], cx = t[i + 6], cz = t[i + 8];
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-9) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
    const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * t[i + 1] + l2 * t[i + 4] + l3 * t[i + 7];
    if (y > above && y < best) best = y;
  }
  return best;
}
/** the circuit's centre line between samples, at circuit s */
function roadAt(t: Track, s: number) {
  const f = s / t.ds, i0 = Math.floor(f), i1 = i0 + 1, u = f - i0;
  const L = (a: Float32Array) => a[t.idx(i0)] * (1 - u) + a[t.idx(i1)] * u;
  return { x: L(t.x), y: L(t.y), z: L(t.z), rx: L(t.rx), rz: L(t.rz), bank: L(t.bank) };
}
const g4Geos = (lod: Lod) => allParts().filter((p) => p.group === 'g4').map((p) => levels(p)[lod]);

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  'G4 parts and the ramp dress build on both real Tracks, at every level'() {
    const out: string[] = [];
    const names = new Set<string>();
    for (const t of Object.values(tracks())) for (const p of allParts()) {
      if (names.has(`${t.def.id}:${p.name}`)) out.push(`duplicate part ${p.name}`);
      names.add(`${t.def.id}:${p.name}`);
      for (const lod of LODS) {
        let g: THREE.BufferGeometry | null = null;
        try { g = p.build(lod, ctxOf(t)); } catch (e) { out.push(`${p.name} lod${lod} on ${t.def.id} threw ${(e as Error).message}`); continue; }
        if (!g) { if (lod === 0) out.push(`${p.name} lod0 is empty on ${t.def.id}`); continue; }
        for (const a of ATTRS) if (!g.getAttribute(a)) out.push(`${p.name} lod${lod}: no ${a}`);
        const pos = g.getAttribute('position').array as Float32Array;
        if (pos.length % 9) out.push(`${p.name} lod${lod}: not whole triangles`);
        if (pos.some((v) => !Number.isFinite(v))) out.push(`${p.name} lod${lod}: a non-finite position`);
        g.dispose();
      }
    }
    // the Low preset drops the fine parts, nothing else
    const t = tracks()['rome-anello'];
    for (const p of allParts()) {
      const lo = p.build(0, ctxOf(t, PRESETS.low));
      if (tris(lo) > tris(levels(p)[0])) out.push(`${p.name}: more triangles on Low`);
      lo?.dispose();
    }
    return out;
  },
  'G4 stays within 5.2 k / 1.8 k / 1.2 k triangles (+10 %), dress included'() {
    const caps = [GROUPS.g4.budget, 1800, 1200].map((v) => v * 1.1);
    const out: string[] = [];
    LODS.forEach((lod) => {
      const n = g4Geos(lod).reduce((a, g) => a + tris(g), 0);
      if (n > caps[lod]) out.push(`G4 lod${lod}: ${n} triangles > ${caps[lod]}`);
    });
    return out;
  },
  'the ramp dress is about 1 k triangles in all'() {
    const n = dressParts().reduce((a, p) => a + tris(levels(p)[0]), 0);
    return n > 1100 ? [`dress lod0: ${n} triangles > 1100`] : n < 300 ? [`dress lod0: only ${n} triangles`] : [];
  },
  'the road arch soffit is at least 16.0 m over the asphalt edge over circuit s 1308-1428'() {
    const out: string[] = [];
    const t = tracks()['rome-anello'];
    for (const lod of LODS) {
      const tri = soffitTris(g4Geos(lod));
      let hits = 0, minEdge = Infinity;
      for (let s = R1_ZONE.from; s <= R1_ZONE.to; s += 0.5) {
        const r = roadAt(t, s);
        for (let lat = -AQ.edge; lat <= AQ.edge + 1e-6; lat += 0.5) {
          const x = r.x + r.rx * lat, z = r.z + r.rz * lat, y = r.y - lat * Math.tan(r.bank);
          const h = lowestOver(tri, x, z, y + 0.3);
          if (h === Infinity) continue;
          hits++;
          if (Math.abs(Math.abs(lat) - AQ.edge) < 1e-6) minEdge = Math.min(minEdge, h - y);
          if (h - y < 16.0) out.push(`lod${lod} s ${s} lat ${lat.toFixed(1)}: ${(h - y).toFixed(2)} m clear`);
        }
      }
      if (!hits) out.push(`lod${lod}: no soffit over the road at all`);
      else if (!(minEdge >= 16.0)) out.push(`lod${lod}: ${minEdge.toFixed(2)} m at the asphalt edge`);
    }
    return out.slice(0, 20);
  },
  "the road arch's piers stand at least 12.0 m from the centre line, on both routes"() {
    const out: string[] = [];
    for (const t of Object.values(tracks())) for (const lod of LODS) {
      for (const [x, y, z] of verts(g4Geos(lod))) {
        if (Math.abs(x - AQ.cx) > 30 || Math.abs(z - AQ.cz) > 30) continue;
        const r = nearRoad(t, x, z);
        if (!r || r.d >= 12.0) continue;
        // inside 12 m only the arch's curve may stand, above the springing (5.2 m over the road)
        if (y < r.y + 5.2 - 0.05) out.push(`${t.def.id} lod${lod}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${r.d.toFixed(2)} m out, ${(y - r.y).toFixed(2)} m up`);
      }
    }
    // the design itself: the piers' inner faces are AQ_R from the centre line
    if (AQ_R < 12.0) out.push(`the arch's radius is ${AQ_R}`);
    return out.slice(0, 20);
  },
  "Ring B's top is at least 3 m below the soffit"() {
    const out: string[] = [];
    const top = RING_B.y + RING_B.r;
    for (const lod of LODS) {
      const tri = soffitTris(g4Geos(lod));
      for (let dx = -RING_B.r; dx <= RING_B.r + 1e-6; dx += 0.25) for (const dz of [-0.3, 0, 0.3]) {
        const h = lowestOver(tri, RING_B.x + dx, RING_B.z + dz, RING_B.y);
        if (h === Infinity) { out.push(`lod${lod}: no soffit over Ring B at dx ${dx}`); continue; }
        if (h - top < 3) out.push(`lod${lod}: soffit ${(h - top).toFixed(2)} m over Ring B's top at dx ${dx}`);
      }
    }
    return out.slice(0, 20);
  },
  "no G4 stone stands over the asphalt below 16 m, or over the shoulder below the arch's 6.5 m"() {
    const out: string[] = [];
    for (const t of Object.values(tracks())) for (const p of g4Parts()) for (const [x, y, z] of verts([levels(p)[0], levels(p)[1]])) {
      const r = nearRoad(t, x, z, 20);
      const half = t.halfW[r?.i ?? 0];
      if (r && r.d < r.corridor && y < r.y + (r.d <= half ? 16 : 6.5)) out.push(`${p.name} on ${t.def.id}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
    }
    return out.slice(0, 20);
  },
  "no dress vertex lies within either route's corridor"() {
    const out: string[] = [];
    for (const t of Object.values(tracks())) for (const p of dressParts()) for (const [x, y, z] of verts(levels(p))) {
      const r = nearRoad(t, x, z, 20);
      if (r && r.d < r.corridor + 0.3) out.push(`${p.name} on ${t.def.id}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${r.d.toFixed(2)} m out`);
    }
    return out.slice(0, 20);
  },
  'the G4 landmarks keep to their footprints (1.5 m grace)'() {
    const out: string[] = [];
    const fp: Record<string, string[]> = {
      'rome-g4-aqueduct': ['rome-lm-aqueduct'], 'rome-g4-palatine': ['rome-lm-palatine'], 'rome-g4-circus': ['rome-lm-spina', 'rome-lm-obelisk'],
    };
    for (const p of g4Parts()) {
      const lms = LANDMARKS_AT.filter((l) => fp[p.name]?.includes(l.kind));
      if (!lms.length) { out.push(`${p.name}: no footprint`); continue; }
      let bad = 0;
      for (const [x, , z] of verts(levels(p))) if (!lms.some((l) => inside(l, x, z, 1.5))) bad++;
      if (bad) out.push(`${p.name}: ${bad} vertices outside its footprint`);
    }
    return out;
  },
  'the obelisk tops out 32 m over its ground'() {
    const t = tracks()['rome-anello'];
    const ob = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-obelisk')!;
    const g = levels(g4Parts().find((p) => p.name === 'rome-g4-circus')!)[0]!;
    let top = -Infinity;
    for (const [x, y, z] of verts([g])) if (Math.hypot(x - ob.x, z - ob.z) < 3) top = Math.max(top, y);
    const h = top - t.terrainHeight(ob.x, ob.z);
    return Math.abs(h - ob.height) > 0.3 ? [`obelisk ${h.toFixed(2)} m tall`] : [];
  },
  'faces point out: the soffit down, the arch faces away from the block, the Palatine towards the Circus'() {
    const out: string[] = [];
    const g = levels(g4Parts().find((p) => p.name === 'rome-g4-aqueduct')!)[0]!;
    const a = g.getAttribute('position').array as Float32Array;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
    const Nw = new THREE.Vector3(Math.sin(AQ.yaw), 0, Math.cos(AQ.yaw));
    let soffit = 0, soffitBad = 0, faces = 0, facesBad = 0;
    for (let i = 0; i < a.length; i += 9) {
      A.fromArray(a, i); B.fromArray(a, i + 3); C.fromArray(a, i + 6);
      n.subVectors(B, A).cross(C.clone().sub(A));
      if (n.lengthSq() < 1e-8) continue;
      n.normalize();
      const cx = (A.x + B.x + C.x) / 3, cy = (A.y + B.y + C.y) / 3, cz = (A.z + B.z + C.z) / 3;
      // the soffit over the asphalt
      if (Math.abs(cx - AQ.cx) < AQ.edge && cy > AQ.spring && cy < AQ.crown + 0.1 && Math.abs(n.y) > 0.3) { soffit++; if (n.y > 0) soffitBad++; }
      // the gate's faces: a vertical face beside the arch, its normal along w away from the axis
      const w = (cx - AQ.cx) * Nw.x + (cz - AQ.cz) * Nw.z;
      if (Math.abs(Math.abs(w) - AQ.depth / 2) < 0.05 && Math.abs(n.y) < 0.1 && Math.abs(cx - AQ.cx) < 17) { faces++; if (Math.sign(n.dot(Nw)) !== Math.sign(w)) facesBad++; }
    }
    if (!soffit || soffitBad) out.push(`soffit: ${soffitBad} of ${soffit} triangles face up`);
    if (!faces || facesBad) out.push(`gate faces: ${facesBad} of ${faces} face into the block`);
    // the Palatine's front faces (normal mostly horizontal) face the Circus side (+local z)
    const pal = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-palatine')!;
    const yaw = pal.footprint.shape === 'rect' ? -pal.footprint.a : 0;
    const Fz = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const pg = levels(g4Parts().find((p) => p.name === 'rome-g4-palatine')!)[0]!;
    const b = pg.getAttribute('position').array as Float32Array;
    let front = 0, frontBad = 0;
    for (let i = 0; i < b.length; i += 9) {
      A.fromArray(b, i); B.fromArray(b, i + 3); C.fromArray(b, i + 6);
      n.subVectors(B, A).cross(C.clone().sub(A));
      if (n.lengthSq() < 1e-8) continue;
      n.normalize();
      const lz = ((A.x + B.x + C.x) / 3 - pal.x) * Fz.x + ((A.z + B.z + C.z) / 3 - pal.z) * Fz.z;
      if (Math.abs(lz - 22) < 0.01 && Math.abs(n.dot(Fz)) > 0.9) { front++; if (n.dot(Fz) < 0) frontBad++; }
    }
    if (!front || frontBad) out.push(`Palatine front: ${frontBad} of ${front} triangles face the hill`);
    return out;
  },
  'the cloths are crimson and ivory, with gold only as a thin fringe (at most a tenth)'() {
    const g = levels(dressParts().find((p) => p.name === 'rome-dress-r1')!)[0]!;
    const pos = g.getAttribute('position').array as Float32Array, col = g.getAttribute('color').array as Float32Array;
    const lin = (h: string) => new THREE.Color(h);
    const pal = { crimson: lin(CLOTH.crimson), ivory: lin(CLOTH.ivory), gold: lin(CLOTH.gold) };
    const area: Record<string, number> = { crimson: 0, ivory: 0, gold: 0, other: 0 };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let i = 0; i < pos.length; i += 9) {
      A.fromArray(pos, i); B.fromArray(pos, i + 3); C.fromArray(pos, i + 6);
      const ar = B.clone().sub(A).cross(C.clone().sub(A)).length() / 2;
      const c = new THREE.Color(col[i], col[i + 1], col[i + 2]);
      let key = 'other';
      for (const [k, v] of Object.entries(pal)) if (Math.abs(c.r - v.r) + Math.abs(c.g - v.g) + Math.abs(c.b - v.b) < 0.03) key = k;
      area[key] += ar;
    }
    const out: string[] = [];
    // the crimson field lies over the ivory sheet, so what shows is ivory (its border), crimson and gold
    const total = area.ivory + area.gold + area.other;
    if (area.other > 0.01 * total) out.push(`${area.other.toFixed(1)} m² in other colours`);
    if (area.gold > 0.1 * total) out.push(`gold is ${((100 * area.gold) / total).toFixed(1)} %`);
    if (area.crimson < area.ivory - area.crimson) out.push('more ivory border than crimson');
    return out;
  },
};
