// The fabric package's checks (CITY.md 15, P5: the palazzi, the street furniture and the lamps).
// Each returns [] when it passes, or its failures.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { corridorDistance } from '../../../world/sceneryLayout';
import { PRESETS, type QualityPreset } from '../../../render/quality';
import type { Atmosphere } from '../../../render/tod';
import { ROUTES } from '../routes';
import { inTunnelSpan, LAMP } from '../checkProps';
import { atChurchDoor, inCrowd, inGateGap, inStepsZone, inTunnelCut, furnitureWants } from '../furniture';
import { buildPalazzi, palazzoTris, CAPS, type PalazziExtra } from '../art/fabric';
import { buildRomeProps, propTris, DRAWN_KINDS } from '../art/props';
import { paintAtlas } from '../art/stone';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const propsCache: Record<string, PropItem[]> = {};
const props = (id: string) => (propsCache[id] ??= placeProps(tracks()[id]));
const atm = { lights: 1 } as unknown as Atmosphere;
const ctxOf = (preset: QualityPreset) => ({ shadows: true, preset, renderer: null });

/** a camera 3 m over the road at s, looking 40 m ahead */
function cameraAt(t: Track, s: number, far = PRESETS.medium.far) {
  const i = t.idx(Math.round(s / t.ds)), j = t.idx(i + Math.round(40 / t.ds));
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, far);
  cam.position.set(t.x[i], t.y[i] + 3, t.z[i]);
  cam.lookAt(t.x[j], t.y[j] + 2, t.z[j]);
  cam.updateMatrixWorld(true);
  return cam;
}
function frustumOf(cam: THREE.Camera) {
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
}
const seen = (f: THREE.Frustum, o: THREE.Mesh) => {
  const bs = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).boundingSphere : o.geometry.boundingSphere;
  return !!bs && f.intersectsSphere(bs.clone().applyMatrix4(o.matrixWorld));
};

/** The views of CITY.md 12.2 (route, s). */
const VIEWS: [string, number][] = [
  ['rome-anello', 0], ['rome-anello', 170], ['rome-anello', 380], ['rome-anello', 880], ['rome-anello', 1383],
  ['rome-anello', 1763], ['rome-anello', 2350], ['rome-anello', 2897], ['rome-trionfi', 40], ['rome-trionfi', 330], ['rome-trionfi', 900],
];

export const CHECKS: Record<string, () => string[]> = {
  'palazzi: triangles per instance within budget (A 240, B 280, far 40, +10 %)'() {
    const [a, b, f] = palazzoTris();
    const out: string[] = [];
    if (a > 264) out.push(`A ${a}`);
    if (b > 308) out.push(`B ${b}`);
    if (f > 44) out.push(`far ${f}`);
    const p = propTris();
    if (p['rome-nasone'] > 88) out.push(`nasone ${p['rome-nasone']}`);
    if (p['rome-lamppost'] > 77) out.push(`lamp post ${p['rome-lamppost']}`);
    if (p['rome-bollard'] > 33) out.push(`bollard ${p['rome-bollard']}`);
    return out;
  },
  'palazzi: caps, distances and the same instance arrays across 100 updates'() {
    const out: string[] = [];
    for (const [id, preset] of [['rome-anello', PRESETS.medium], ['rome-trionfi', PRESETS.medium], ['rome-anello', PRESETS.low]] as const) {
      const t = tracks()[id];
      const x = buildPalazzi(t, ctxOf(preset)) as PalazziExtra;
      const low = preset.name === 'low';
      if (x.near.length !== (low ? 1 : 2)) out.push(`${id} ${preset.name}: ${x.near.length} near meshes`);
      const capN = low ? CAPS.near / 2 : CAPS.near, capF = low ? CAPS.far / 2 : CAPS.far;
      const arrays = [...x.near, x.far].map((m) => [m.instanceMatrix.array, m.geometry.getAttribute('aInst').array]);
      const cam = new THREE.PerspectiveCamera();
      let filled = 0;
      for (let k = 0; k < 100; k++) {
        // a new spot each 20 frames, along the road
        if (k % CAPS.every === 0) {
          const i = t.idx(Math.round(((k / CAPS.every) * 0.19 + 0.02) * (t.closed ? t.n : t.raceEnd)));
          cam.position.set(t.x[i], t.y[i] + 2, t.z[i]);
          cam.updateMatrixWorld(true);
        }
        x.update!(k / 60, atm, cam);
        if (k % CAPS.every !== 0) continue;
        const cx = cam.position.x, cz = cam.position.z;
        for (const m of x.near) {
          if (m.count > capN) out.push(`${id} ${preset.name}: ${m.name} ${m.count} > ${capN}`);
          for (let n = 0; n < m.count; n++) {
            const e = m.instanceMatrix.array;
            if (Math.hypot(e[n * 16 + 12] - cx, e[n * 16 + 14] - cz) > CAPS.nearR) { out.push(`${m.name} instance beyond 250 m`); break; }
          }
          filled += m.count;
        }
        if (x.far.count > capF) out.push(`${id} ${preset.name}: far ${x.far.count} > ${capF}`);
        for (let n = 0; n < x.far.count; n++) {
          const e = x.far.instanceMatrix.array, d = Math.hypot(e[n * 16 + 12] - cx, e[n * 16 + 14] - cz);
          if (d < CAPS.nearR - 0.01 || d > CAPS.farR) { out.push(`far instance at ${d.toFixed(0)} m`); break; }
        }
      }
      const after = [...x.near, x.far].map((m) => [m.instanceMatrix.array, m.geometry.getAttribute('aInst').array]);
      arrays.forEach((a, i) => { if (a[0] !== after[i][0] || a[1] !== after[i][1]) out.push(`${id}: instance arrays replaced`); });
      if (!filled) out.push(`${id} ${preset.name}: no palazzo ever drawn near`);
      if (x.near.some((m) => !m.castShadow) || x.far.castShadow) out.push(`${id}: shadows (near cast, far not)`);
      x.dispose();
    }
    return out;
  },
  'furniture: clear of the corridor + 4 m, the steps, the tunnel cut, the gate gap, church doors and crowds'() {
    const out: string[] = [];
    for (const id of Object.keys(ROUTES)) {
      const t = tracks()[id];
      const items = props(id).filter((p) => DRAWN_KINDS.includes(p.kind));
      const by: Record<string, number> = {};
      for (const p of items) {
        by[p.kind] = (by[p.kind] ?? 0) + 1;
        const at = `${id} ${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        const gap = corridorDistance(t, p.x, p.z) - p.radius;
        if (gap < 4) out.push(`${at}: ${gap.toFixed(2)} m from the corridor`);
        if (inStepsZone(p.x, p.z, p.radius)) out.push(`${at}: on or before the monument's steps`);
        if (p.kind === 'rome-lamppost') continue;
        if (inTunnelCut(t, p.x, p.z, p.radius)) out.push(`${at}: in the tunnel's cut`);
        if (inGateGap(t, p.x, p.z)) out.push(`${at}: in the gate's gap`);
        if (atChurchDoor(p.x, p.z, p.radius)) out.push(`${at}: at a church door`);
        if (inCrowd(p.x, p.z)) out.push(`${at}: in a crowd`);
      }
      if ((by['rome-nasone'] ?? 0) < 12) out.push(`${id}: only ${by['rome-nasone'] ?? 0} nasoni`);
      if ((by['rome-bollard'] ?? 0) < 20) out.push(`${id}: only ${by['rome-bollard'] ?? 0} bollards`);
      // every want the placer kept stayed within its search
      const wants = furnitureWants(t);
      for (const p of items) {
        if (p.kind === 'rome-lamppost') continue;
        if (!wants.some((w) => w.kind === p.kind && Math.hypot(w.at[0] - p.x, w.at[1] - p.z) <= w.reach + 0.01)) out.push(`${id} ${p.kind} placed off its wants`);
      }
    }
    return out;
  },
  'lamp posts: on the right at 14.2 m (both sides round the hairpin), none in the tunnel'() {
    const out: string[] = [];
    for (const id of Object.keys(ROUTES)) {
      const t = tracks()[id];
      const lamps = props(id).filter((p) => p.kind === 'rome-lamppost');
      if (lamps.length < 60) out.push(`${id}: only ${lamps.length} lamp posts`);
      for (const p of lamps) {
        const i = t.nearestGlobal(p.x, p.z);
        const lat = (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i];
        const want = t.halfW[i] + t.shoulder + LAMP.off - 9.1;
        if (Math.abs(Math.abs(lat) - want) > 1 || (lat < 0 && Math.hypot(p.x, p.z) > 90)) out.push(`${id} lamp at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): lateral ${lat.toFixed(1)} m`);
        if (inTunnelSpan(t, t.sAt(i))) out.push(`${id} lamp in the tunnel at s ${t.sAt(i).toFixed(0)}`);
      }
    }
    return out;
  },
  'no lettering: nothing painted calls fillText or strokeText'() {
    const calls: string[] = [];
    const rec = new Proxy({}, {
      get: (_t, k) => (k === 'fillText' || k === 'strokeText' ? () => { calls.push(String(k)); }
        : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) })
          : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} })
            : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    const g = globalThis as { document?: unknown };
    const old = g.document;
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => rec }) };
    try {
      paintAtlas(rec);
      const t = tracks()['rome-anello'];
      buildPalazzi(t, ctxOf(PRESETS.medium)).dispose();
      buildRomeProps(props('rome-anello'), true, PRESETS.medium).dispose();
    } finally {
      g.document = old;
    }
    return calls.length ? [`${calls.length} text calls`] : [];
  },
  'draws in view at Medium: palazzi 3 + 2 shadow, furniture at most 2 tiles'() {
    const out: string[] = [];
    const built: Record<string, { pal: PalazziExtra; pr: ReturnType<typeof buildRomeProps> }> = {};
    for (const [id, s] of VIEWS) {
      const t = tracks()[id];
      const b = (built[id] ??= { pal: buildPalazzi(t, ctxOf(PRESETS.medium)), pr: buildRomeProps(props(id), false, PRESETS.medium) });
      const cam = cameraAt(t, s);
      const f = frustumOf(cam);
      // a fresh fill at this spot
      for (let k = 0; k < CAPS.every; k++) b.pal.update!(0, atm, cam);
      b.pal.object.updateMatrixWorld(true);
      const pals = [...b.pal.near, b.pal.far].filter((m) => m.visible && m.count > 0 && seen(f, m)).length;
      const shadow = b.pal.near.filter((m) => m.visible && m.count > 0 && m.castShadow).length;
      if (pals > 3) out.push(`${id} s ${s}: palazzi ${pals} draws`);
      if (shadow > 2) out.push(`${id} s ${s}: palazzi ${shadow} shadow draws`);
      b.pr.group.updateMatrixWorld(true);
      let tiles = 0;
      for (const lod of b.pr.tiles) {
        lod.update(cam);
        const mesh = lod.levels[0].object as THREE.Mesh;
        if (mesh.visible && seen(f, mesh)) tiles++;
      }
      if (tiles > 2) out.push(`${id} s ${s}: ${tiles} furniture tiles`);
      if (b.pr.meshes.some((m) => m.castShadow)) out.push(`${id}: furniture casts shadows on Medium`);
    }
    for (const b of Object.values(built)) { b.pal.dispose(); b.pr.dispose(); }
    return out;
  },
};
