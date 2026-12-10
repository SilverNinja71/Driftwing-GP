// P4's checks for G5 and the tunnel (CITY.md 4.4, 4.5, 15 P4): the tube's walls and crown, the lid
// over the vault and off the open road, the replay cameras with the lid's bands, the bridges' river
// piers, the triangle budgets, the corridor, and the winding of the faces a viewer sees. Each check
// returns its failures ([] passes). Runs in vitest's node environment.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { TvPlanner, buildBlockers } from '../../../game/tvCams';
import { ROUTES } from '../routes';
import { TUNNEL, FABRICIO_UNDERPASS } from '../places';
import { inRiver } from '../terrain';
import { roadGap } from '../checkProps';
import { CELLS } from '../art/stone';
import type { GroupPart, PartContext } from '../art/groups';
import { parts as g5Parts, FABRICIO, CESTIO, MARCELLUS } from '../art/g5';
import {
  parts as tunnelParts, extras, frameAt, lidGeometry, lidSpan, outerSkinRel, sAt, tubeFrames, tubeGeometry,
  tunnelBands, tunnelSpan, vaultRel, wallRaw, TUBE_STEP,
} from '../art/tunnel';

let cache: Track[] | null = null;
const tracks = () => (cache ??= Object.keys(ROUTES).map((id) => new Track(ROUTES[id]())));
const ctxOf = (t: Track): PartContext => ({ land: t.def.land, track: t, preset: PRESETS.medium });
const name = (t: Track) => t.def.id;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
/** every triangle: its corners, winding normal and centroid */
function* tris(g: THREE.BufferGeometry, from = 0, to = Infinity) {
  const P = g.getAttribute('position');
  const end = Math.min(P.count, to);
  for (let i = from; i + 2 < end; i += 3) {
    _a.fromBufferAttribute(P, i); _b.fromBufferAttribute(P, i + 1); _c.fromBufferAttribute(P, i + 2);
    _n.subVectors(_b, _a).cross(new THREE.Vector3().subVectors(_c, _a));
    if (_n.lengthSq() < 1e-10) continue;
    _n.normalize();
    yield { i, a: _a, b: _b, c: _c, n: _n, m: new THREE.Vector3().addVectors(_a, _b).add(_c).multiplyScalar(1 / 3) };
  }
}
const triCount = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);
const shift = (t: Track) => (t.def.id === 'rome-trionfi' ? -1603 : 0);

function partGeos(list: GroupPart[], t: Track, lod: 0 | 1 | 2) {
  return list.map((p) => ({ p, g: p.build(lod, ctxOf(t)) }));
}

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  "the tube's walls stand 10.1 m out (0.7 m behind the barrier line where the road is wider)"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const g = tubeGeometry(t);
      const P = g.getAttribute('position'), G = g.getAttribute('aGlow');
      let hint: number | undefined, n = 0, at101 = 0;
      for (let v = 0; v < P.count; v++) {
        if (G.getX(v) > 0.5) continue;
        const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
        const q = sAt(t, x, z, hint); hint = q.i;
        const f = frameAt(t, q.s);
        if (Math.abs(q.lat) < 5 || y > f.y + TUNNEL.springing - 0.1) continue; // the vault
        n++;
        const want = Math.max(TUNNEL.innerHalf, wallRaw(t, Math.floor(q.s / t.ds)), wallRaw(t, Math.floor(q.s / t.ds) + 1));
        const lat = Math.abs(q.lat);
        if (lat < want - 0.05) out.push(`${name(t)} s ${q.s.toFixed(1)}: wall ${lat.toFixed(2)} m out, inside ${want.toFixed(2)}`);
        if (want <= TUNNEL.innerHalf + 1e-6 && Math.abs(lat - TUNNEL.innerHalf) > 0.05 && f.w <= TUNNEL.innerHalf + 0.05) out.push(`${name(t)} s ${q.s.toFixed(1)}: wall ${lat.toFixed(2)} m, not 10.1`);
        if (Math.abs(lat - f.w) > 0.05) out.push(`${name(t)} s ${q.s.toFixed(1)}: wall ${lat.toFixed(2)} m, its ring says ${f.w.toFixed(2)}`);
        if (lat < t.wallOffset(q.i) + 0.62) out.push(`${name(t)} s ${q.s.toFixed(1)}: the barrier's back pokes through the wall`);
        if (Math.abs(lat - TUNNEL.innerHalf) <= 0.05) at101++;
      }
      if (n < 400) out.push(`${name(t)}: only ${n} wall vertices`);
      void at101;
      g.dispose();
    }
    return out.slice(0, 20);
  },
  "the vault's crown is 9.0 m over the road at every 2 m of s"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const g = tubeGeometry(t);
      const P = g.getAttribute('position'), G = g.getAttribute('aGlow');
      const F = tubeFrames(t);
      const best = new Map<number, number>();
      let hint: number | undefined;
      for (let v = 0; v < P.count; v++) {
        if (G.getX(v) > 0.5) continue;
        const q = sAt(t, P.getX(v), P.getZ(v), hint); hint = q.i;
        if (Math.abs(q.lat) > 0.3) continue;
        const k = Math.round((q.s - F[0].s) / (F[1].s - F[0].s));
        best.set(k, Math.max(best.get(k) ?? -Infinity, P.getY(v) - frameAt(t, q.s).y));
      }
      for (let k = 0; k < F.length; k++) {
        const h = best.get(k);
        if (h === undefined || Math.abs(h - TUNNEL.crown) > 0.1) out.push(`${name(t)} s ${F[k].s.toFixed(0)}: crown ${h?.toFixed(2)} m over the road`);
      }
      if (F[1].s - F[0].s > TUBE_STEP + 1e-6) out.push('rings more than 2 m apart');
      g.dispose();
    }
    return out.slice(0, 20);
  },
  "the tube's faces face the centre line; its lamps glow; the day's darkness is baked in"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const g = tubeGeometry(t);
      const G = g.getAttribute('aGlow'), C = g.getAttribute('color'), cell = g.getAttribute('aCell');
      let bad = 0, n = 0, lamps = 0, hint: number | undefined;
      for (const tr of tris(g)) {
        if (G.getX(tr.i) > 0.5) { lamps++; continue; }
        n++;
        const q = sAt(t, tr.m.x, tr.m.z, hint); hint = q.i;
        const f = frameAt(t, q.s);
        const to = new THREE.Vector3(f.x - tr.m.x, f.y + TUNNEL.springing - tr.m.y, f.z - tr.m.z);
        if (to.dot(tr.n) <= 0) bad++;
      }
      if (bad) out.push(`${name(t)}: ${bad} of ${n} tube faces face away from the road`);
      const nl = Math.floor((tunnelSpan(t).to - 3 - tunnelSpan(t).from - TUNNEL.lampEvery / 2) / TUNNEL.lampEvery) + 1;
      if (lamps !== nl * 2 * 12) out.push(`${name(t)}: ${lamps} lamp triangles for ${nl} pairs`);
      // vault colours at the portal and in the middle
      const P = g.getAttribute('position');
      const { from, to } = tunnelSpan(t);
      let edge = 0, mid = 0;
      hint = undefined;
      for (let v = 0; v < P.count; v++) {
        if (cell.getX(v) !== CELLS.stucco || P.getY(v) < 0) continue;
        const q = sAt(t, P.getX(v), P.getZ(v), hint); hint = q.i;
        if (Math.abs(q.lat) > 1) continue;
        if (Math.abs(q.s - from) < 0.2) edge = C.getX(v);
        if (Math.abs(q.s - (from + to) / 2) < 1.1) mid = C.getX(v);
      }
      if (!edge || Math.abs(mid / edge - 0.45) > 0.02) out.push(`${name(t)}: middle / portal colour ${(mid / edge).toFixed(3)}, want 0.45`);
      g.dispose();
    }
    return out;
  },
  "the lid stands at least 0.3 m above the vault's outer skin over s 2605-2742"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const g = lidGeometry(t);
      const top = g.userData.top as number;
      // a plan hash of the lid's top triangles
      const cellOf = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
      const hash = new Map<string, number[]>();
      const P = g.getAttribute('position');
      for (let i = 0; i + 2 < top; i += 3) {
        const xs = [P.getX(i), P.getX(i + 1), P.getX(i + 2)], zs = [P.getZ(i), P.getZ(i + 1), P.getZ(i + 2)];
        for (let gx = Math.floor(Math.min(...xs) / 4); gx <= Math.floor(Math.max(...xs) / 4); gx++) for (let gz = Math.floor(Math.min(...zs) / 4); gz <= Math.floor(Math.max(...zs) / 4); gz++) {
          const k = `${gx},${gz}`;
          if (!hash.has(k)) hash.set(k, []);
          hash.get(k)!.push(i);
        }
      }
      const lidY = (x: number, z: number): number | null => {
        for (const i of hash.get(cellOf(x, z)) ?? []) {
          const ax = P.getX(i), az = P.getZ(i), bx = P.getX(i + 1), bz = P.getZ(i + 1), cx = P.getX(i + 2), cz = P.getZ(i + 2);
          const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
          const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
          if (u >= -1e-4 && v >= -1e-4 && w >= -1e-4) return u * P.getY(i) + v * P.getY(i + 1) + w * P.getY(i + 2);
        }
        return null;
      };
      const sh = shift(t);
      for (let s = 2605 + sh; s <= 2742 + sh; s += 2) {
        const f = frameAt(t, s);
        for (let lat = -(f.w + 0.6); lat <= f.w + 0.6 + 1e-6; lat += 1) {
          const x = f.x + f.rx * lat, z = f.z + f.rz * lat;
          const y = lidY(x, z), skin = f.y + outerSkinRel(f.w, lat);
          if (y === null) out.push(`${name(t)} s ${s} lat ${lat.toFixed(1)}: no lid over the tube`);
          else if (y < skin + 0.3) out.push(`${name(t)} s ${s} lat ${lat.toFixed(1)}: lid ${(y - skin).toFixed(2)} m over the shell`);
        }
      }
      g.dispose();
    }
    return out.slice(0, 20);
  },
  'no lid face over the road outside the lid span; the lid faces up; about 5 k triangles'() {
    const out: string[] = [];
    for (const t of tracks()) {
      const g = lidGeometry(t);
      const top = g.userData.top as number;
      const { from, to } = lidSpan(t);
      let down = 0;
      for (const tr of tris(g)) {
        const q = sAt(t, tr.m.x, tr.m.z);
        if (Math.abs(q.lat) <= t.halfW[q.i] + t.shoulder && (q.s < from - 0.5 || q.s > to + 0.5)) out.push(`${name(t)}: a lid face over the road at s ${q.s.toFixed(0)}`);
        if (tr.i < top && tr.n.y <= 0) down++;
      }
      if (down) out.push(`${name(t)}: ${down} lid top faces face down`);
      const n = triCount(g), nt = top / 3;
      if (nt < 3000 || n > 6500) out.push(`${name(t)}: lid ${nt} top / ${n} triangles`);
      g.dispose();
    }
    return out.slice(0, 20);
  },
  "replay cameras: with the lid's bands no spot stands in the tube's span and no view crosses its walls"() {
    const out: string[] = [];
    for (const t of tracks()) {
      const land = t.def.land;
      const bands = tunnelBands(t);
      const planner = new TvPlanner(t, buildBlockers([], [], bands));
      planner.finish();
      const { from, to } = tunnelSpan(t);
      const mid = frameAt(t, (from + to) / 2);
      let views = 0;
      for (const sp of planner.spots) {
        if (!sp) continue;
        const q = sAt(t, sp.x, sp.z, sp.at);
        if (q.s > from && q.s < to) out.push(`${name(t)}: a spot in the tube's span at s ${q.s.toFixed(0)}`);
        if (Math.hypot(sp.x - mid.x, sp.z - mid.z) > 330) continue;
        for (let k = -sp.back; k <= sp.fwd; k += 3) {
          const j = t.idx(sp.at + k);
          const off = t.lineOff[j] ?? 0;
          const px = t.x[j] + t.rx[j] * off, py = t.y[j] + 0.75, pz = t.z[j] + t.rz[j] * off;
          const len = Math.hypot(px - sp.x, pz - sp.z), steps = Math.ceil(len);
          let hint = sp.at;
          views++;
          for (let u = 1; u < steps; u++) {
            const f = u / steps;
            const x = sp.x + (px - sp.x) * f, y = sp.y + (py - sp.y) * f, z = sp.z + (pz - sp.z) * f;
            if (Math.hypot(x - mid.x, z - mid.z) > 120) continue;
            const qq = sAt(t, x, z, hint); hint = qq.i;
            if (qq.s <= from + 0.2 || qq.s >= to - 0.2) continue;
            const fr = frameAt(t, qq.s);
            const lat = Math.abs(qq.lat);
            if (y >= land.height(x, z)) continue;
            if (lat > fr.w + 0.05 || y > fr.y + vaultRel(fr.w, lat) + 0.05) {
              out.push(`${name(t)}: the spot at s ${(sp.at * t.ds).toFixed(0)} sees s ${(j * t.ds).toFixed(0)} through the tube's ${lat > fr.w ? 'wall' : 'vault'} at s ${qq.s.toFixed(0)}`);
              break;
            }
          }
        }
      }
      if (!views) out.push(`${name(t)}: no camera near the tunnel at all`);
      if (bands.length < 100 || bands.length > 160) out.push(`${name(t)}: ${bands.length} bands`);
    }
    return out.slice(0, 20);
  },
  "the bridges' river piers stand in the water"() {
    const out: string[] = [];
    for (const [nm, piers] of [['Fabricio', FABRICIO.piers], ['Cestio', CESTIO.piers]] as const) {
      for (const [x0, x1, z0, z1] of piers) for (let x = x0; x <= x1 + 1e-6; x += 0.5) for (let z = z0; z <= z1 + 1e-6; z += 0.5) {
        if (!inRiver(x, z)) { out.push(`${nm}: pier at ${x}, ${z} is on dry ground`); break; }
      }
    }
    return out;
  },
  'budgets: G5 8.6 k / 1.6 k / 0.5 k, the tube 2.8 k, the north portal 600 / 80 (+10 %)'() {
    const out: string[] = [];
    const t = tracks()[0];
    const all = [...g5Parts(), ...tunnelParts()];
    const g5 = all.filter((p) => p.group === 'g5'), north = all.filter((p) => p.group === 'g1');
    const lim = [8600, 1600, 500];
    for (const lod of [0, 1, 2] as const) {
      const geos = partGeos(g5, t, lod);
      const n = geos.reduce((a, { g }) => a + triCount(g), 0);
      if (n > lim[lod] * 1.1) out.push(`G5 LOD${lod}: ${n} triangles (${geos.map(({ p, g }) => `${p.name} ${triCount(g)}`).join(', ')})`);
      const nn = partGeos(north, t, lod).reduce((a, { g }) => a + triCount(g), 0);
      if (nn > [600, 80, 80][lod] * 1.1) out.push(`north portal LOD${lod}: ${nn} triangles`);
      if (lod === 2 && nn === 0) out.push('north portal has no LOD2');
    }
    for (const tt of tracks()) {
      const n = triCount(tubeGeometry(tt));
      if (n > 2800 * 1.1) out.push(`${name(tt)}: tube ${n} triangles`);
    }
    return out;
  },
  'nothing stands inside either corridor except the underpass and the portals over the road'() {
    const out: string[] = [];
    const U = FABRICIO.under;
    for (const t of tracks()) for (const lod of [0, 1, 2] as const) {
      for (const { p, g } of partGeos([...g5Parts(), ...tunnelParts()], t, lod)) {
        if (!g) continue;
        const P = g.getAttribute('position');
        const portal = p.name.startsWith('tunnel-portal');
        let worst = Infinity;
        for (let v = 0; v < P.count; v += 1) {
          const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
          if (portal) {
            const q = sAt(t, x, z);
            const f = frameAt(t, q.s);
            const edge = t.halfW[q.i] + t.shoulder;
            if (Math.abs(q.lat) < edge + 0.5 && y < f.y + TUNNEL.springing - 0.1 && Math.abs(q.lat) < f.w - 0.2) worst = Math.min(worst, Math.abs(q.lat) - edge);
            continue;
          }
          const gap = roadGap(t, x, z);
          if (gap >= 4) continue;
          if (p.name === 'g5-fabricio') {
            // the underpass: its walls 12.5 m out, its soffit and the deck over the road
            const lat = Math.abs(x - FABRICIO_UNDERPASS.x);
            if (y >= U.soffit - 0.01 || lat >= 12.5 - 0.01 || y < -3) continue;
          }
          worst = Math.min(worst, gap);
        }
        if (worst < Infinity) out.push(`${name(t)} LOD${lod} ${p.name}: a vertex ${worst.toFixed(2)} m from the corridor`);
      }
    }
    return out.slice(0, 20);
  },
  'faces face their viewers: the portals, the arcades, the cella, the bridges'() {
    const out: string[] = [];
    const t = tracks()[0];
    const ctx = ctxOf(t);
    const byName = Object.fromEntries([...g5Parts(), ...tunnelParts()].map((p) => [p.name, p]));
    const frac = (g: THREE.BufferGeometry, pick: (cell: number, m: THREE.Vector3, n: THREE.Vector3) => boolean, good: (m: THREE.Vector3, n: THREE.Vector3) => boolean) => {
      const C = g.getAttribute('aCell');
      let n = 0, ok = 0;
      for (const tr of tris(g)) if (pick(C.getX(tr.i), tr.m, tr.n)) { n++; if (good(tr.m, tr.n)) ok++; }
      return n ? ok / n : 0;
    };
    for (const which of ['south', 'north'] as const) {
      const g = byName[`tunnel-portal-${which}`].build(0, ctx)!;
      const { from, to } = tunnelSpan(t);
      const f = frameAt(t, which === 'south' ? from : to), sg = which === 'south' ? -1 : 1;
      const r = frac(g, (c) => c === CELLS.rustic, (_m, n) => n.x * f.tx * sg + n.z * f.tz * sg > 0.9);
      if (r < 1) out.push(`${which} portal: ${(r * 100).toFixed(0)} % of the facade faces out`);
    }
    {
      const g = byName['g5-marcellus'].build(0, ctx)!;
      const lmM = { x: -95, z: 345, a: 0.3 };
      const cx = lmM.x + MARCELLUS.cx * Math.cos(lmM.a) - MARCELLUS.cz * Math.sin(lmM.a), cz = lmM.z + MARCELLUS.cx * Math.sin(lmM.a) + MARCELLUS.cz * Math.cos(lmM.a);
      const radial = (m: THREE.Vector3, n: THREE.Vector3) => ((m.x - cx) * n.x + (m.z - cz) * n.z) / Math.hypot(m.x - cx, m.z - cz);
      const r = frac(g, (c, m, n) => c === CELLS.trav && Math.abs(n.y) < 0.5 && Math.hypot(m.x - cx, m.z - cz) > MARCELLUS.R - 0.2 && Math.abs(radial(m, n)) > 0.3, (m, n) => radial(m, n) > 0);
      if (r < 0.95) out.push(`Marcellus: ${(r * 100).toFixed(0)} % of the arcade faces out`);
      const rv = frac(g, (c) => c === CELLS.travPit, (m, n) => (m.x - cx) * n.x + (m.z - cz) * n.z < 0.3 * Math.hypot(m.x - cx, m.z - cz) || Math.abs(n.y) > 0.3);
      if (rv < 0.9) out.push(`Marcellus: ${(rv * 100).toFixed(0)} % of the reveals face their openings`);
    }
    {
      const g = byName['g5-hercules'].build(0, ctx)!;
      const r = frac(g, (c, m, n) => c === CELLS.marble && Math.abs(n.y) < 0.5 && Math.hypot(m.x + 92, m.z - 592) < 5.5, (m, n) => (m.x + 92) * n.x + (m.z - 592) * n.z > 0);
      if (r < 1) out.push(`Hercules: ${(r * 100).toFixed(0)} % of the cella faces out`);
    }
    for (const [nm, z0, z1] of [['g5-fabricio', FABRICIO.z0, FABRICIO.z1], ['g5-cestio', CESTIO.z0, CESTIO.z1]] as const) {
      const g = byName[nm].build(0, ctx)!;
      const zc = (z0 + z1) / 2;
      const r = frac(g, (_c, m, n) => Math.abs(n.z) > 0.9 && Math.abs(Math.abs(m.z - zc) - (z1 - z0) / 2) < 0.1, (m, n) => (m.z - zc) * n.z > 0);
      if (r < 1) out.push(`${nm}: ${(r * 100).toFixed(0)} % of the side faces face out`);
      // the intrados faces into the openings: its normals point down or sideways, never up into the masonry
      const ri = frac(g, (c) => c === CELLS.tuff || c === CELLS.travPit, (_m, n) => n.y < 0.2);
      if (ri < 0.95) out.push(`${nm}: ${(ri * 100).toFixed(0)} % of the intrados faces its opening`);
    }
    return out;
  },
  'the extras build, carry ~110 bands, and dispose'() {
    const out: string[] = [];
    for (const t of tracks()) {
      const ex = extras(t, { shadows: true, preset: PRESETS.medium, renderer: null });
      if (ex.length !== 2) out.push(`${name(t)}: ${ex.length} extras`);
      const bands = ex.flatMap((e) => e.bands ?? []);
      if (bands.length < 100) out.push(`${name(t)}: ${bands.length} bands`);
      const meshes: THREE.Mesh[] = [];
      for (const e of ex) e.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      if (meshes.length !== 2) out.push(`${name(t)}: ${meshes.length} meshes`);
      for (const e of ex) e.dispose();
    }
    return out;
  },
};
