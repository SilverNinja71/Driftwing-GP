// Tier 1b ruins' checks (CITY.md 15.9 item 5; 3.3, 6.3, 6.6): the Ludus Magnus, the exedra, the
// markets' tower and the far cathedral and baths. Budgets per LOD, the corridor rule for every vertex
// above the road, the glide-line rule for the tall ones, the far group's 290 m, the faces' winding
// (agreeing with their normals, and the walls facing out of their masonry), and no lettering.
// Each returns its failures ([] passes).

import * as THREE from 'three';
import { readFileSync } from 'fs';
import { Track } from '../../../world/track';
import { ROUTES } from '../../../world/routes';
import { PRESETS } from '../../../render/quality';
import type { GroupPart, PartContext } from '../art/groups';
import { parts as ruinParts, EXEDRA, towerAt, TOWER_LEAN } from '../art/g3b';
import { parts as farbParts } from '../art/farb';
import { parts as g3Parts } from '../art/g3';
import { parts as g1Parts } from '../art/g1';
import { parts as farParts } from '../art/far';
import { LANDMARKS_AT } from '../places';

const IDS = ['rome-anello', 'rome-trionfi'];
let cache: Track[] | null = null;
const tracks = () => (cache ??= IDS.map((id) => new Track(ROUTES[id]())));
const ctxFor = (preset = PRESETS.medium): PartContext => ({ land: tracks()[0].def.land, track: tracks()[0], preset });
const LODS = [0, 1, 2] as const;
type Lod = 0 | 1 | 2;

const geoCache = new Map<string, THREE.BufferGeometry | null>();
function built(p: GroupPart, lod: Lod, preset = PRESETS.medium) {
  const key = `${p.name}/${lod}/${preset.name}`;
  if (!geoCache.has(key)) geoCache.set(key, p.build(lod, ctxFor(preset)));
  return geoCache.get(key)!;
}
const tris = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);
const mine = () => [...ruinParts(), ...farbParts()];
const part = (name: string) => mine().find((p) => p.name === name)!;

function verts(g: THREE.BufferGeometry | null): [number, number, number][] {
  if (!g) return [];
  const a = g.getAttribute('position'), seen = new Set<string>(), out: [number, number, number][] = [];
  for (let i = 0; i < a.count; i++) {
    const v: [number, number, number] = [a.getX(i), a.getY(i), a.getZ(i)];
    const key = v.map((c) => c.toFixed(2)).join();
    if (!seen.has(key)) { seen.add(key); out.push(v); }
  }
  return out;
}
/** the road nearest (x, z): its height, the plan distance to its centre line and the corridor's half width */
function road(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const p = t.project(x, z, i);
  const cx = t.x[p.a] + (t.x[p.b] - t.x[p.a]) * p.f, cz = t.z[p.a] + (t.z[p.b] - t.z[p.a]) * p.f;
  return { y: t.y[p.a] + (t.y[p.b] - t.y[p.a]) * p.f, d: Math.hypot(x - cx, z - cz), corridor: t.halfW[p.a] + t.shoulder };
}
const LIP: [number, number] = [522.5, 290.1], LANDING: [number, number] = [714.9, 374.1];
function segDist(x: number, z: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
}

/** the package's own budgets [LOD0, LOD1, LOD2] (+10 %), and the whole groups' (CITY.md 3.3) */
const OWN: Record<string, number[]> = { g3: [1200, 250, 0], g1: [300, 60, 60], far: [1500] };
const GROUP: Record<string, number[]> = { g3: [18100, 2000, 300], g1: [13500, 2400, 900], far: [5000] };

/** triangles of a geometry as [centroid, face normal (from the winding), stored normal] */
function* triangles(g: THREE.BufferGeometry) {
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('aCell');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    const ctr = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const m = new THREE.Vector3();
    for (let j = 0; j < 3; j++) m.add(new THREE.Vector3().fromBufferAttribute(N, i + j));
    yield { ctr, n, m, cell: C.getX(i) };
  }
}
/** world (x, z) into a landmark's local frame (yaw = the game's yaw it was placed with) */
const toLocal = (x: number, z: number, cx: number, cz: number, yaw: number) => {
  const dx = x - cx, dz = z - cz, c = Math.cos(yaw), s = Math.sin(yaw);
  return [dx * c - dz * s, dx * s + dz * c] as const;
};

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  't1b-ruins: parts, groups and names'() {
    const out: string[] = [];
    const want: Record<string, string> = { 'rome-g3-ludus': 'g3', 'rome-g3-trajan-exedra': 'g3', 'rome-g1-torre': 'g1', 'far-lateran-baths': 'far' };
    const names = mine().map((p) => p.name);
    for (const [n, g] of Object.entries(want)) {
      const p = mine().find((q) => q.name === n);
      if (!p) out.push(`no part ${n}`);
      else if (p.group !== g) out.push(`${n} is in ${p.group}, not ${g}`);
    }
    const all = [...g1Parts(), ...g3Parts(), ...farParts()].map((p) => p.name);
    for (const n of names) if (all.includes(n)) out.push(`${n} clashes with an existing part`);
    if (farbParts().some((p) => p.shadow !== false)) out.push('a far part casts a shadow');
    return out;
  },

  't1b-ruins: own budgets per LOD (G3 1.2k / 0.25k / none, G1 0.3k / 60, far 1.5k one level; +10 %)'() {
    const out: string[] = [];
    for (const [group, b] of Object.entries(OWN)) {
      const ps = mine().filter((p) => p.group === group);
      b.forEach((lim, lod) => {
        const n = ps.reduce((acc, p) => acc + tris(built(p, lod as Lod)), 0);
        if (n > lim * 1.1) out.push(`${group} LOD${lod}: ${n} triangles > ${lim} + 10 %`);
        if (lod === 0 && n === 0) out.push(`${group} LOD0 is empty`);
      });
      if (group === 'g3' && ps.some((p) => built(p, 2))) out.push('g3: the ruins have a LOD2');
      if (group === 'far' && ps.some((p) => built(p, 1) || built(p, 2))) out.push('far: more than one level');
    }
    return out;
  },

  't1b-ruins: whole groups with the ruins stay within CITY.md 3.3 (+10 %), with far.ts stand-ins still counted'() {
    const out: string[] = [];
    for (const [group, own] of [['g3', g3Parts()], ['g1', g1Parts()], ['far', farParts()]] as const) {
      GROUP[group].forEach((lim, lod) => {
        const n = [...own, ...mine().filter((p) => p.group === group)].reduce((acc, p) => acc + tris(built(p, lod as Lod)), 0);
        if (n > lim * 1.1) out.push(`${group} LOD${lod}: ${n} triangles > ${lim} + 10 %`);
      });
    }
    return out;
  },

  't1b-ruins: every vertex above the road is 4 m outside both corridors'() {
    const out: string[] = [];
    for (const t of tracks()) for (const p of mine()) for (const lod of LODS) {
      let bad = 0, worst = Infinity;
      for (const [x, y, z] of verts(built(p, lod))) {
        const r = road(t, x, z);
        if (y <= r.y) continue;
        const gap = r.d - r.corridor;
        if (gap < 4) { bad++; worst = Math.min(worst, gap); }
      }
      if (bad) out.push(`${t.def.id} ${p.name} LOD${lod}: ${bad} vertices, ${worst.toFixed(1)} m outside`);
    }
    return out;
  },

  't1b-ruins: the exedra and the tower (over 10 m) are 28.6 m from the gate glide line'() {
    const out: string[] = [];
    for (const n of ['rome-g3-trajan-exedra', 'rome-g1-torre']) for (const lod of LODS) {
      let best = Infinity;
      for (const [x, , z] of verts(built(part(n), lod))) best = Math.min(best, segDist(x, z, LIP, LANDING));
      if (best < 28.6) out.push(`${n} LOD${lod}: ${best.toFixed(1)} m`);
    }
    return out;
  },

  't1b-ruins: every far vertex is 290 m from both corridors'() {
    const out: string[] = [];
    for (const t of tracks()) for (const p of farbParts()) {
      let bad = 0, worst = Infinity;
      for (const [x, , z] of verts(built(p, 0))) {
        const r = road(t, x, z), gap = r.d - r.corridor;
        if (gap < 290) { bad++; worst = Math.min(worst, gap); }
      }
      if (bad) out.push(`${t.def.id} ${p.name}: ${bad} vertices, ${worst.toFixed(0)} m`);
    }
    return out;
  },

  't1b-ruins: faces are wound to agree with their normals, on every preset and LOD'() {
    const out: string[] = [];
    for (const preset of Object.values(PRESETS)) for (const p of mine()) for (const lod of LODS) {
      let g: THREE.BufferGeometry | null;
      try { g = built(p, lod, preset); } catch (e) { out.push(`${p.name} LOD${lod} on ${preset.name} threw: ${(e as Error).message}`); continue; }
      if (!g) continue;
      for (const a of ['normal', 'uv', 'color', 'aCell', 'aRM', 'aGlow']) if (!g.getAttribute(a)) out.push(`${p.name} LOD${lod}: no ${a}`);
      const arr = g.getAttribute('position').array as Float32Array;
      if (arr.some((v) => !Number.isFinite(v))) out.push(`${p.name} LOD${lod} on ${preset.name}: a non-finite vertex`);
      let bad = 0;
      for (const t of triangles(g)) if (t.n.lengthSq() > 1e-10 && t.n.dot(t.m) <= 0) bad++;
      if (bad) out.push(`${preset.name} ${p.name} LOD${lod}: ${bad} triangles wound against their normals`);
    }
    return out;
  },

  't1b-ruins: walls face out of their masonry (tower sides, exedra faces, no face looking into the ground)'() {
    const out: string[] = [];
    // the tower: every wall faces away from its (leaning) axis
    const tw = towerAt();
    // the tower's base height: the highest ground under it (as g3b.ts places it)
    let base = -Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) base = Math.max(base, tracks()[0].terrainHeight(tw.x + i * 6, tw.z + j * 6));
    for (const lod of LODS) {
      const g = built(part('rome-g1-torre'), lod);
      if (!g) continue;
      let n = 0, bad = 0;
      for (const t of triangles(g)) {
        // the walls below the merlons (whose inner sides face the roof)
        if (Math.abs(t.n.y) > 0.3 * t.n.length() || t.ctr.y > base + 40.3) continue;
        const [lx, lz] = toLocal(t.ctr.x, t.ctr.z, tw.x, tw.z, tw.yaw);
        const [nx, nz] = toLocal(tw.x + t.n.x, tw.z + t.n.z, tw.x, tw.z, tw.yaw);
        // remove the lean's offset at this height before comparing
        const off = Math.max(0, t.ctr.y - base) * Math.tan(TOWER_LEAN);
        n++;
        if ((lx - off) * nx + lz * nz < 0) bad++;
      }
      if (!n || bad) out.push(`tower LOD${lod}: ${bad} of ${n} wall triangles face into it`);
    }
    // the exedra: the inner face (radius R) faces the centre, the outer face (R + T) faces away
    const ex = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-trajan-exedra')!;
    const yaw = ex.footprint.shape === 'rect' ? -ex.footprint.a : 0;
    for (const lod of [0, 1] as const) {
      const g = built(part('rome-g3-trajan-exedra'), lod)!;
      let inner = 0, innerBad = 0, outer = 0, outerBad = 0;
      for (const t of triangles(g)) {
        // vertical faces only (the half dome's shell leans by at least 0.12)
        if (Math.abs(t.n.y) > 0.1 * t.n.length()) continue;
        const [lx, lz] = toLocal(t.ctr.x, t.ctr.z, ex.x, ex.z, yaw);
        if (lz > -0.5) continue;
        const r = Math.hypot(lx, lz), [nx, nz] = toLocal(ex.x + t.n.x, ex.z + t.n.z, ex.x, ex.z, yaw);
        const radial = (lx * nx + lz * nz) / (r * Math.hypot(nx, nz));
        if (Math.abs(radial) < 0.7) continue;
        if (Math.abs(r - EXEDRA.R) < 0.3) { inner++; if (radial > 0) innerBad++; }
        if (Math.abs(r - EXEDRA.R - EXEDRA.T) < 0.3) { outer++; if (radial < 0) outerBad++; }
      }
      if (!inner || innerBad) out.push(`exedra LOD${lod}: ${innerBad} of ${inner} inner-face triangles face into the wall`);
      if (!outer || outerBad) out.push(`exedra LOD${lod}: ${outerBad} of ${outer} outer-face triangles face into the wall`);
    }
    // nothing of the ruins or the far masses faces straight down except niche heads and ledges
    for (const p of mine()) {
      const g = built(p, 0)!;
      let down = 0, n = 0;
      for (const t of triangles(g)) { n++; if (t.n.y < -0.9 * t.n.length()) down++; }
      if (down > n * 0.08) out.push(`${p.name}: ${down} of ${n} triangles face down`);
    }
    return out;
  },

  't1b-ruins: no lettering (no fillText or strokeText)'() {
    const out: string[] = [];
    for (const f of ['../art/g3b.ts', '../art/farb.ts']) {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      if (/fillText|strokeText/.test(src)) out.push(`${f} calls fillText or strokeText`);
    }
    return out;
  },
};
