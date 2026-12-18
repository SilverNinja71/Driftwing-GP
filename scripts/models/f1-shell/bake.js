// Bakes the Abu Saif 2026 car into Driftwing GP's F1 shell format (public/models/f1_chassis.glb):
// - car frame: +z forward, y up, x to the car's left; axles at z = +1.5 / -1.5, ground at y = 0
// - the wheels, tyres and brakes are removed (the game draws its own wheels, which spin and steer)
// - parts are merged into the shell's material slots (F1_Paint, F1_Accent, F1_Carbon, F1_Chrome,
//   F1_Visor, F1_BrakeLight), which the game recolours per car
// - livery decals are projected onto the bodywork: F1_DecalWhite (lettering and logo, always white)
//   and F1_DecalAccent (stripes, tinted with the car's accent colour)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const partId = (o) => (o.name.match(/Body\d+|FRONT_NOSE/) || [''])[0];
const isTyre = (o) => /^Body(391|433)__0/.test(o.name);

export async function loadShellParts(url) {
  const g = await new GLTFLoader().loadAsync(url);
  const inner = g.scene;
  inner.updateMatrixWorld(true);
  // wheels: from the two tyre meshes (each holds the left and right tyre of one axle)
  const axles = [];
  inner.traverse((o) => {
    if (!o.isMesh || !isTyre(o)) return;
    const b = new THREE.Box3().setFromObject(o);
    // the outer half of the tyre pair: x > 0
    const pos = o.geometry.attributes.position, v = new THREE.Vector3();
    let xin = Infinity, xout = -Infinity;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.x > 0) { xin = Math.min(xin, v.x); xout = Math.max(xout, v.x); } }
    axles.push({ z: (b.min.z + b.max.z) / 2, y: (b.min.y + b.max.y) / 2, r: (b.max.y - b.min.y) / 2, x: (xin + xout) / 2, w: xout - xin, ground: b.min.y });
  });
  axles.sort((a, b) => b.z - a.z); // front first
  const [F, R] = axles;
  const s = 3.0 / (F.z - R.z);
  const M = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(0, -Math.min(F.ground, R.ground), -(F.z + R.z) / 2));
  const wheel = { x: F.x * s, r: ((F.r + R.r) / 2) * s, w: F.w * s, xR: R.x * s, wR: R.w * s };
  // every mesh in car space; wheels dropped
  const parts = [];
  const tmp = new THREE.Vector3();
  inner.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld));
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    // share of vertices inside a wheel (tyre, rim, brake): those parts are removed
    const pos = geo.attributes.position;
    let inside = 0;
    for (let i = 0; i < pos.count; i++) {
      tmp.fromBufferAttribute(pos, i);
      for (const az of [1.5, -1.5]) {
        const wx = az > 0 ? wheel.x : wheel.xR, ww = az > 0 ? wheel.w : wheel.wR;
        if (Math.abs(Math.abs(tmp.x) - wx) < ww / 2 + 0.06 && Math.hypot(tmp.y - wheel.r, tmp.z - az) < wheel.r * 1.04) { inside++; break; }
      }
    }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    parts.push({ name: o.name, id: partId(o), mat: mats[0]?.name || '', geo, wheelShare: inside / pos.count, tris: (geo.index ? geo.index.count : pos.count) / 3 });
  });
  return { parts, wheel, scale: s };
}

// which shell slot each part goes to
const ACCENT_IDS = new Set(['Body466']); // front wing endplates
const PAINT_IDS = new Set(['Body477', 'Body478', 'Body185', 'Body186', 'Body524']); // rear flap, mirrors, engine fin
export function slotOf(p) {
  if (ACCENT_IDS.has(p.id)) return 'F1_Plates';
  if (PAINT_IDS.has(p.id)) return 'F1_Paint';
  if (/^FRONT_NOSE__0/.test(p.name)) return 'F1_Paint';
  if (/steel|chrome|alumin|metal/i.test(p.mat)) return 'F1_Chrome';
  if (/acrylic|led|red/i.test(p.mat)) return 'F1_BrakeLight';
  if (/glass/i.test(p.mat)) return 'F1_Visor';
  return 'F1_Carbon';
}

export function mergeSlots(parts) {
  const by = {};
  for (const p of parts) {
    if (p.wheelShare > 0.8) continue;
    const slot = slotOf(p);
    const g = p.geo.index ? p.geo : (p.geo.setIndex([...Array(p.geo.attributes.position.count).keys()]), p.geo);
    (by[slot] ??= []).push(g);
  }
  const out = {};
  for (const [slot, list] of Object.entries(by)) out[slot] = mergeGeometries(list, false);
  return out;
}

/** Projects a decal onto a geometry, like a slide projector: triangles facing the projector inside
 *  its box get uvs into `rect` (a part of the decal atlas) and are lifted off the surface a little.
 *  pos: the projector's aim point on the car; dir: the way it looks; up: the picture's up. */
export function projectDecal(geo, { pos, dir, up, w, h, depth, rect, facing = 0.25, lift = 0.0025 }) {
  const d = dir.clone().normalize();
  const r = new THREE.Vector3().crossVectors(d, up).normalize();
  const u = new THREE.Vector3().crossVectors(r, d).normalize();
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  const out = [], nrm = [], uv = [];
  const a = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
  const nT = I.count / 3;
  for (let t = 0; t < nT; t++) {
    const vi = [I.getX(t * 3), I.getX(t * 3 + 1), I.getX(t * 3 + 2)];
    let ok = false, face = 0;
    const coords = [];
    for (const k of vi) {
      a.fromBufferAttribute(P, k);
      n.fromBufferAttribute(N, k);
      face += -n.dot(d) / 3;
      q.copy(a).sub(pos);
      const x = q.dot(r) / w + 0.5, y = q.dot(u) / h + 0.5, z = q.dot(d);
      if (x > -0.02 && x < 1.02 && y > -0.02 && y < 1.02 && Math.abs(z) < depth) ok = true;
      coords.push([x, y]);
    }
    if (!ok || face < facing) continue;
    // the whole triangle must sit within a little of the box, or it would smear the border
    if (coords.some(([x, y]) => x < -0.6 || x > 1.6 || y < -0.6 || y > 1.6)) continue;
    vi.forEach((k, j) => {
      a.fromBufferAttribute(P, k);
      n.fromBufferAttribute(N, k);
      out.push(a.x + n.x * lift, a.y + n.y * lift, a.z + n.z * lift);
      nrm.push(n.x, n.y, n.z);
      const [x, y] = coords[j];
      uv.push(rect[0] + x * (rect[2] - rect[0]), rect[1] + y * (rect[3] - rect[1]));
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
