// The street package's checks (CITY.md 15.9 Tier 1b item 3: 7.3 signs, 7.2 umbrellas and scooters,
// 7.6 cats). Each returns [] when it passes, or its failures.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { corridorDistance, glideDistance } from '../../../world/sceneryLayout';
import { PRESETS, type QualityPreset } from '../../../render/quality';
import type { Atmosphere } from '../../../render/tod';
import { ROUTES } from '../routes';
import { palazzi } from '../checkProps';
import { BASINS, ellR } from '../terrain';
import { LANDMARKS_AT, inside, landmarkAt } from '../places';
import {
  CAFE_PIAZZAS, CAT_SPOTS, PICTOGRAMS, SIGN, atChurchDoor, inCrowd, inGateGap, inStepsZone, inTunnelCut, signs,
} from '../furniture';
import { buildRomeProps, propTris, scooterKit, umbrellaKit, LOW_DROPS, SCOOTER_PAINT, UMBRELLA_CANVAS, TILE, TILE_ORIGIN } from '../art/props';
import { signsMesh as signExtras, paintSigns, PANEL, SIGN_TRIS, type SignsExtra } from '../art/signs';
import { extras as catExtras, catGeometry, CAT_MAX, type CatsExtra } from '../art/cats';
import { PALAZZO_DIMS } from '../art/fabric';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const propsCache: Record<string, PropItem[]> = {};
const props = (id: string) => (propsCache[id] ??= placeProps(tracks()[id]));
const ctxOf = (preset: QualityPreset) => ({ shadows: true, preset, renderer: null });
const NEW_KINDS = ['rome-umbrella', 'rome-scooter'];
const atmOf = (lights: number) => ({ lights } as unknown as Atmosphere);

/** A recording 2D context: text calls and every fill or stroke style set. */
function recorder() {
  const calls: string[] = [];
  const styles = new Set<string>();
  const ctx = new Proxy({}, {
    get: (_t, k) => (k === 'fillText' || k === 'strokeText' ? () => { calls.push(String(k)); }
      : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) })
        : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} })
          : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
    set: (_t, k, v) => {
      if ((k === 'fillStyle' || k === 'strokeStyle') && typeof v === 'string') styles.add(v.toLowerCase());
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, styles };
}
function withCanvas<T>(ctx: CanvasRenderingContext2D, f: () => T): T {
  const g = globalThis as { document?: unknown };
  const old = g.document;
  g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  try { return f(); } finally { g.document = old; }
}

/** a world-space set of face normals of a kit's parts, by part */
const axisAligned = (g: THREE.BufferGeometry) => {
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))].sort((p, q) => q - p);
    if (a[0] < 0.999 || a[1] > 0.001) return false;
  }
  return true;
};

/** groups of items linked by gaps under `link` metres */
function clusters(items: PropItem[], link: number): PropItem[][] {
  const left = [...items];
  const out: PropItem[][] = [];
  while (left.length) {
    const c = [left.pop()!];
    for (let k = 0; k < c.length; k++) {
      for (let j = left.length - 1; j >= 0; j--) if (Math.hypot(left[j].x - c[k].x, left[j].z - c[k].z) < link) c.push(...left.splice(j, 1));
    }
    out.push(c);
  }
  return out;
}

const FORA = BASINS.filter((b) => b.name !== 'Circus Maximus');
const THEATRE = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-marcellus')!;
const CAT_R = 0.55;

export const CHECKS: Record<string, () => string[]> = {
  'signs: pictograms are canvas paths (no fillText or strokeText) in the listed colours'() {
    const out: string[] = [];
    const want = ['#fff0d8', '#ff4a3a', '#ff7ab8', '#ffb040', '#4aff9a', '#3cff6a'];
    const names = ['cup', 'fork and knife', 'cone', 'loaf', 'wine glass', 'green cross'];
    PICTOGRAMS.forEach((p, i) => { if (p.colour !== want[i] || p.name !== names[i]) out.push(`pictogram ${i}: ${p.name} ${p.colour}`); });
    if (PICTOGRAMS.length !== want.length) out.push(`${PICTOGRAMS.length} pictograms`);
    const r = recorder();
    paintSigns(r.ctx);
    withCanvas(r.ctx, () => {
      for (const x of signExtras(tracks()['rome-anello'], ctxOf(PRESETS.medium))) x.dispose();
      buildRomeProps(props('rome-anello'), true, PRESETS.medium).dispose();
    });
    if (r.calls.length) out.push(`${r.calls.length} text calls`);
    const allowed = new Set([...want, PANEL.ground, PANEL.frame, PANEL.rim, '#ffffff'].map((c) => c.toLowerCase()));
    for (const s of r.styles) if (!allowed.has(s)) out.push(`painted in ${s}`);
    for (const c of want) if (!r.styles.has(c)) out.push(`${c} never painted`);
    return out;
  },
  'signs: on first-row palazzo fronts over a shop door, facing the road, at most 24, one merged draw'() {
    const out: string[] = [];
    if (Math.abs(SIGN.front - PALAZZO_DIMS.A.d / 2) > 1e-6 || Math.abs(SIGN.front - PALAZZO_DIMS.B.d / 2) > 1e-6) out.push('the front is not half the depth');
    if (SIGN.door + SIGN.w / 2 > Math.min(PALAZZO_DIMS.A.w, PALAZZO_DIMS.B.w) / 2) out.push('a sign overhangs the corner');
    if (SIGN.y + SIGN.h / 2 > PALAZZO_DIMS.ground) out.push('above the ground floor');
    for (const id of Object.keys(ROUTES)) {
      const t = tracks()[id];
      const spots = signs(t);
      const pals = palazzi(t);
      if (spots.length < 12 || spots.length > SIGN.max) out.push(`${id}: ${spots.length} signs`);
      for (const s of spots) {
        const at = `${id} sign at (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`;
        const p = pals.find((q) => Math.abs(q.rot - s.rot) < 1e-9 && Math.hypot(q.x - s.x, q.z - s.z) < 12);
        if (!p) { out.push(`${at}: on no palazzo`); continue; }
        const lz = (s.x - p.x) * Math.sin(p.rot) + (s.z - p.z) * Math.cos(p.rot);
        if (Math.abs(lz - SIGN.front - SIGN.out) > 0.01) out.push(`${at}: ${lz.toFixed(2)} m off the centre (not on the front)`);
        const i = t.nearestGlobal(s.x, s.z);
        if ((t.x[i] - s.x) * Math.sin(s.rot) + (t.z[i] - s.z) * Math.cos(s.rot) <= 0) out.push(`${at}: faces away from the road`);
        if (corridorDistance(t, s.x, s.z) < 4) out.push(`${at}: by the corridor`);
        if (inStepsZone(s.x, s.z) || atChurchDoor(s.x, s.z) || landmarkAt(s.x, s.z)) out.push(`${at}: on a monument, the steps or a church`);
        if (s.picture < 0 || s.picture >= PICTOGRAMS.length) out.push(`${at}: picture ${s.picture}`);
      }
      // in the game the signs ride in the furniture tiles: every sign's triangles are there
      const items = props(id);
      const tileTris = (b: { meshes: THREE.Mesh[] }) => b.meshes.reduce((a, m) => a + m.geometry.getAttribute('position').count / 3, 0);
      const plain = buildRomeProps(items, true, PRESETS.medium), withSigns = buildRomeProps(items, true, PRESETS.medium, spots);
      if (tileTris(withSigns) - tileTris(plain) !== spots.length * SIGN_TRIS) out.push(`${id}: the tiles carry ${tileTris(withSigns) - tileTris(plain)} sign triangles`);
      if (withSigns.meshes.length !== plain.meshes.length) out.push(`${id}: the signs added tiles`);
      plain.dispose(); withSigns.dispose();
      const x = signExtras(t, ctxOf(PRESETS.medium)) as SignsExtra[];
      if (x.length !== 1 || !(x[0].object as THREE.Mesh).isMesh || x[0].object.children.length) out.push(`${id}: ${x.length} sign extras`);
      else {
        const m = x[0].mesh;
        const tris = m.geometry.getAttribute('position').count / 3;
        if (tris !== spots.length * SIGN_TRIS) out.push(`${id}: ${tris} sign triangles`);
        if (m.castShadow) out.push(`${id}: signs cast shadows`);
        const mat = m.material as THREE.MeshStandardMaterial;
        x[0].update!(0, atmOf(0), new THREE.PerspectiveCamera());
        const day = mat.emissiveIntensity;
        x[0].update!(0, atmOf(1), new THREE.PerspectiveCamera());
        if (!(mat.emissiveIntensity > day * 3)) out.push(`${id}: signs do not glow at night (${day} -> ${mat.emissiveIntensity})`);
        if (m.material !== mat) out.push(`${id}: material replaced`);
      }
      for (const e of x) e.dispose();
    }
    return out;
  },
  'umbrellas and scooters: tris within budget (60, 120 +10 %); the scooter is plain boxes on 8-sided wheels'() {
    const out: string[] = [];
    const p = propTris();
    if (p['rome-umbrella'] > 66) out.push(`umbrella ${p['rome-umbrella']}`);
    if (p['rome-scooter'] > 132) out.push(`scooter ${p['rome-scooter']}`);
    for (let v = 0; v < SCOOTER_PAINT.length; v++) {
      const k = scooterKit(v);
      let wheels = 0, boxes = 0;
      for (const part of k.parts) {
        const g = part.g as THREE.BufferGeometry & { parameters?: { radialSegments?: number } };
        if (g.type === 'CylinderGeometry') {
          wheels++;
          if (g.parameters?.radialSegments !== 8) out.push(`scooter ${v}: a wheel of ${g.parameters?.radialSegments} sides`);
          continue;
        }
        if (g.type !== 'BoxGeometry') { out.push(`scooter ${v}: a ${g.type} in the body`); continue; }
        if (!axisAligned(g)) out.push(`scooter ${v}: a turned or curved body piece`);
        boxes++;
      }
      if (wheels !== 2 || boxes < 5) out.push(`scooter ${v}: ${wheels} wheels, ${boxes} boxes`);
      const b = k.bbox();
      if (Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) > 1.0 || b.max.y > 1.3) out.push(`scooter ${v}: outside its 1.0 m circle or 1.2 m height`);
    }
    for (let v = 0; v < UMBRELLA_CANVAS.length; v++) {
      const b = umbrellaKit(v).bbox();
      if (Math.max(Math.hypot(b.max.x, b.max.z), Math.hypot(b.min.x, b.min.z)) > 1.6) out.push(`umbrella ${v}: past its 1.6 m circle`);
      if (b.max.y > 3) out.push(`umbrella ${v}: ${b.max.y.toFixed(2)} m tall`);
    }
    return out;
  },
  'umbrellas and scooters: clear of the corridor + 4 m and the zones; umbrella groups 4-10 at the café piazzas, scooter rows 3-6 by palazzi'() {
    const out: string[] = [];
    for (const id of Object.keys(ROUTES)) {
      const t = tracks()[id];
      const items = props(id).filter((p) => NEW_KINDS.includes(p.kind));
      for (const p of items) {
        const at = `${id} ${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        const gap = corridorDistance(t, p.x, p.z) - p.radius;
        if (gap < 4) out.push(`${at}: ${gap.toFixed(2)} m from the corridor`);
        if (glideDistance(t, p.x, p.z) - p.radius < 8.6 + 4) out.push(`${at}: under a glide line`);
        if (inStepsZone(p.x, p.z, p.radius)) out.push(`${at}: on or before the monument's steps`);
        if (atChurchDoor(p.x, p.z, p.radius)) out.push(`${at}: at a church door`);
        if (inTunnelCut(t, p.x, p.z, p.radius)) out.push(`${at}: in the tunnel's cut`);
        if (inGateGap(t, p.x, p.z)) out.push(`${at}: in the gate's gap`);
        if (inCrowd(p.x, p.z)) out.push(`${at}: in a crowd`);
        if (landmarkAt(p.x, p.z, p.radius)) out.push(`${at}: on a landmark`);
      }
      const ums = items.filter((p) => p.kind === 'rome-umbrella');
      const groups = CAFE_PIAZZAS.map((c) => ums.filter((p) => Math.hypot(p.x - c.x, p.z - c.z) <= c.spread + 1));
      if (groups.reduce((a, g) => a + g.length, 0) !== ums.length) out.push(`${id}: umbrellas away from the café piazzas`);
      groups.forEach((g, k) => { if (g.length && (g.length < 4 || g.length > 10)) out.push(`${id} ${CAFE_PIAZZAS[k].name}: a group of ${g.length}`); });
      if (groups.filter((g) => g.length).length < 3) out.push(`${id}: only ${groups.filter((g) => g.length).length} café groups`);
      if (!groups[0].length) out.push(`${id}: none on Piazza Venezia's west side`);
      const scs = items.filter((p) => p.kind === 'rome-scooter');
      if (scs.length < 15) out.push(`${id}: only ${scs.length} scooters`);
      const pals = palazzi(t);
      for (const row of clusters(scs, 4.2)) {
        if (row.length < 3 || row.length > 6) out.push(`${id}: a scooter row of ${row.length} at (${row[0].x.toFixed(0)}, ${row[0].z.toFixed(0)})`);
        const near = Math.min(...row.map((p) => Math.min(...pals.map((q) => Math.hypot(q.x - p.x, q.z - p.z)))));
        if (near > 22) out.push(`${id}: a scooter row ${near.toFixed(0)} m from any palazzo`);
      }
    }
    return out;
  },
  'Low drops the umbrellas, scooters and signs; the furniture tiles are unchanged by them'() {
    const out: string[] = [];
    for (const id of Object.keys(ROUTES)) {
      const all = props(id);
      const base = all.filter((p) => !NEW_KINDS.includes(p.kind));
      const verts = (items: PropItem[], preset: QualityPreset) => {
        const pr = buildRomeProps(items, false, preset);
        const n = pr.meshes.reduce((s, m) => s + m.geometry.getAttribute('position').count, 0);
        const tiles = pr.tiles.length;
        pr.dispose();
        return [n, tiles];
      };
      const [lowAll, lowTiles] = verts(all, PRESETS.low), [lowBase] = verts(base, PRESETS.low);
      const [medAll, medTiles] = verts(all, PRESETS.medium), [medBase, baseTiles] = verts(base, PRESETS.medium);
      if (lowAll !== lowBase) out.push(`${id}: Low draws ${lowAll - lowBase} vertices of umbrellas or scooters`);
      if (medAll <= medBase) out.push(`${id}: Medium draws no umbrellas or scooters`);
      if (lowTiles !== baseTiles || medTiles !== baseTiles) out.push(`${id}: tiles ${lowTiles}/${medTiles} vs ${baseTiles}`);
      // a café set or scooter never sits more than half a tile past its tile's edge
      const pr = buildRomeProps(all, false, PRESETS.medium);
      for (const lod of pr.tiles) {
        const m = lod.levels[0].object as THREE.Mesh;
        const p = m.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          if (Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > TILE) { out.push(`${id}: ${lod.name} reaches ${TILE} m past its centre`); break; }
        }
      }
      pr.dispose();
      if (LOW_DROPS.join() !== NEW_KINDS.join()) out.push(`Low drops ${LOW_DROPS.join()}`);
      if (signExtras(tracks()[id], ctxOf(PRESETS.low)).length) out.push(`${id}: signs on Low`);
    }
    return out;
  },
  'cats: up to 24, on High and Ultra only (one instanced draw), >= 6 m from the corridor edge, on the fora edges or by the theatre'() {
    const out: string[] = [];
    if (CAT_SPOTS.length < 12 || CAT_SPOTS.length > CAT_MAX) out.push(`${CAT_SPOTS.length} cat spots`);
    const tris = catGeometry().getAttribute('position').count / 3;
    if (tris > 154) out.push(`a cat is ${tris} triangles (140 + 10 %)`);
    for (const [x, z] of CAT_SPOTS) {
      const at = `cat at (${x}, ${z})`;
      const fora = FORA.some((b) => { const r = ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot); return r > 0.75 && r < 1.15; });
      if (!fora && !inside(THEATRE, x, z, 15)) out.push(`${at}: not on a fora basin's edge or by the theatre`);
      if (landmarkAt(x, z, 1) || inStepsZone(x, z, 1) || atChurchDoor(x, z, 1) || inCrowd(x, z)) out.push(`${at}: on a footprint, the steps, a church door or in a crowd`);
      for (const id of Object.keys(ROUTES)) {
        const t = tracks()[id];
        const gap = corridorDistance(t, x, z) - CAT_R;
        if (gap < 6) out.push(`${id} ${at}: ${gap.toFixed(2)} m from the corridor edge`);
        if (glideDistance(t, x, z) < 8.6 + 6) out.push(`${id} ${at}: under a glide line`);
        const w = t.def.land.waterAt(x, z);
        if (w !== null && t.terrainHeight(x, z) < w + 0.5) out.push(`${id} ${at}: in the water`);
        if (props(id).some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + CAT_R + 0.5)) out.push(`${id} ${at}: on a prop`);
      }
    }
    for (const id of Object.keys(ROUTES)) {
      const t = tracks()[id];
      for (const preset of [PRESETS.low, PRESETS.medium]) if (catExtras(t, ctxOf(preset)).length) out.push(`${id}: cats on ${preset.name}`);
      for (const preset of [PRESETS.high, PRESETS.ultra]) {
        const x = catExtras(t, ctxOf(preset)) as CatsExtra[];
        if (x.length !== 1 || !x[0].mesh.isInstancedMesh || x[0].object.children.length) { out.push(`${id} ${preset.name}: ${x.length} cat extras`); continue; }
        if (x[0].mesh.count !== Math.min(CAT_MAX, CAT_SPOTS.length)) out.push(`${id} ${preset.name}: ${x[0].mesh.count} cats`);
        if (x[0].mesh.castShadow) out.push(`${id}: cats cast shadows (a second draw)`);
        for (const e of x) e.dispose();
      }
    }
    return out;
  },
};
