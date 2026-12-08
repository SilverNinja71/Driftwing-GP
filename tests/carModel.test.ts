import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildCar, type CarVisual, type MergeLevel } from '../src/car/carModel';
import { isStandIn, SHADOW_LAYER, SPARE_LAYER } from '../src/car/carMerge';
import { CARS } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { localBox } from '../src/game/photoCam';

// buildCar paints its livery and a few shared textures on canvases. In node, a canvas whose 2D
// context takes every call is enough to build the meshes.
const ctx: unknown = new Proxy({}, {
  get: (_t, key) => {
    if (key === 'createImageData') return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
    if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop() {} });
    return () => {};
  },
  set: () => true,
});
(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

/** The plain parts' looks as they were, each a material of its own. */
const OLD_LOOKS = {
  interior: { color: 0x0a0a0c, roughness: 0.9, metalness: 0 },
  trim: { color: 0x0d0e11, roughness: 0.5, metalness: 0.25 },
  chrome: { color: 0xe8eaee, roughness: 0.12, metalness: 1 },
  rubber: { color: 0x141416, roughness: 0.82, metalness: 0 },
  rim: { color: 0x2a2c30, roughness: 0.28, metalness: 0.9 },
  disc: { color: 0x55585e, roughness: 0.42, metalness: 0.9 },
};
type Look = keyof typeof OLD_LOOKS;
/** What the old materials handed the shader: their colour, roughness and metalness as 32-bit floats. */
const oldValues = (look: Look) => {
  const m = new THREE.MeshStandardMaterial(OLD_LOOKS[look]);
  return [m.color.r, m.color.g, m.color.b, m.roughness, m.metalness].map(Math.fround);
};

const meshes = (v: CarVisual) => {
  const out: THREE.Mesh[] = [];
  v.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};

const shadowCall = (m: THREE.Mesh, run: () => void) => {
  const none = null as never;
  m.onBeforeShadow(none, none, none, none, m.geometry, none, none);
  run();
  m.onAfterShadow(none, none, none, none, m.geometry, none, none);
};

/** The layers the game's camera draws (0), and those the sun's shadow camera draws: world.ts
 *  turns the scenery's shadow layer on there, besides 0. */
const CAMERA = new THREE.Layers();
const SUN = new THREE.Layers();
SUN.enable(SHADOW_LAYER);

/** What three.js draws for a car: a call per visible mesh on the camera's layers (per group for one
 *  with several materials), and shadow calls for those that cast on the sun's, with the indices
 *  they draw then. */
function draws(v: CarVisual) {
  let main = 0, shadow = 0, shadowIndices = 0;
  const walk = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const calls = Array.isArray(m.material) ? m.geometry.groups.length : 1;
      if (m.layers.test(CAMERA)) main += calls;
      if (m.castShadow && m.layers.test(SUN)) {
        shadow += calls;
        shadowIndices += castCount(m);
      }
    }
    o.children.forEach(walk);
  };
  walk(v.root);
  return { main, shadow, shadowIndices };
}

/** The indices a caster draws in the shadow pass. */
function castCount(m: THREE.Mesh) {
  const all = m.geometry.index?.count ?? m.geometry.getAttribute('position').count;
  let n = 0;
  shadowCall(m, () => { n = Math.min(m.geometry.drawRange.count, all); });
  return n;
}

const standIn = (v: CarVisual, name: 'shadow' | 'decals' | 'plain') => v.body.getObjectByName(name) as THREE.Mesh;
const partMeshes = (v: CarVisual) => v.body.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && o.name === 'parts');
const partOf = (v: CarVisual, m: THREE.Material) => partMeshes(v).find((p) => p.material === m);
const wheelOf = (w: CarVisual['wheels'][number]) => w.spin.children[0] as THREE.Mesh;
const caliperOf = (w: CarVisual['wheels'][number]) => w.spin.parent!.getObjectByName('caliper') as THREE.Mesh;
const panelOf = (pivot: THREE.Group) => pivot.getObjectByName('wing') as THREE.Mesh;
/** the trim decals' mesh: the one decal (polygon offset) without a map that isn't a lamp */
const trimDecalOf = (v: CarVisual) => partMeshes(v).find((p) => {
  const m = p.material as THREE.MeshStandardMaterial;
  return m.polygonOffset && !m.map && m !== v.headMat && m !== v.tailMat;
})!;

/** A piece of a stand-in, as the tests expect it: the mesh it draws for, how many of its indices,
 *  and the uv every vertex should have instead of its own, if any. */
interface Part { mesh: THREE.Mesh; count: number; uv?: [number, number] }
/** What each stand-in draws, in order: the shadow every caster's shadow triangles (the Driftwing's
 *  panels folded or not), the decals the lamps' and trim decals' triangles in the order they drew
 *  in, the plain draw the plain parts, the wheels and then the calipers on their texel. */
function expected(v: CarVisual, name: 'shadow' | 'decals' | 'plain'): Part[] {
  const all = (mesh: THREE.Mesh) => ({ mesh, count: mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count });
  if (name === 'shadow') {
    const wing = [panelOf(v.wingL), panelOf(v.wingR)];
    const casters: THREE.Mesh[] = [];
    v.body.traverse((o) => { if ((o as THREE.Mesh).isMesh && !isStandIn(o) && (o as THREE.Mesh).castShadow && !wing.includes(o as THREE.Mesh)) casters.push(o as THREE.Mesh); });
    return [
      ...casters.map((mesh) => ({ mesh, count: castCount(mesh) })),
      ...v.wheels.map((w) => ({ mesh: wheelOf(w), count: castCount(wheelOf(w)) })),
      ...wing.map(all),
    ];
  }
  if (name === 'decals') {
    return [partOf(v, v.headMat)!, partOf(v, v.tailMat)!, trimDecalOf(v)].map((mesh, i) => ({ ...all(mesh), uv: [(i + 0.5) / 3, 0.5] }));
  }
  const plain = partMeshes(v).find((p) => (p.material as THREE.MeshStandardMaterial).roughnessMap)!;
  const w = texels((plain.material as THREE.MeshStandardMaterial).map!).width;
  return [
    all(plain),
    ...v.wheels.map((wv) => all(wheelOf(wv))),
    ...v.wheels.map((wv) => ({ ...all(caliperOf(wv)), uv: [(w - 0.5) / w, 0.5] as [number, number] })),
  ];
}

/** A mesh's transform in the body's frame now, in double precision. */
const toBody = (v: CarVisual, o: THREE.Object3D) => {
  v.root.updateMatrixWorld(true);
  return v.body.matrixWorld.clone().invert().multiply(o.matrixWorld);
};

/** A stand-in's vertices where the GPU puts them, in the body's frame: each by its bone's matrix
 *  (an identity for a stand-in that isn't skinned), its normal by the same matrix's 3x3. */
function placed(v: CarVisual, m: THREE.Mesh) {
  v.root.updateMatrixWorld(true);
  const pos = m.geometry.getAttribute('position'), nor = m.geometry.getAttribute('normal');
  const sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh).skeleton : null;
  sk?.update();
  const index = sk ? m.geometry.getAttribute('skinIndex') : null;
  const bone = new THREE.Matrix4(), nm = new THREE.Matrix3();
  const p: THREE.Vector3[] = [], n: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (sk) bone.fromArray(sk.boneMatrices!, index!.getX(i) * 16);
    p.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(bone));
    if (nor) n.push(new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm.setFromMatrix4(bone)));
  }
  return { p, n };
}

/** Whether every pivot up to the root shows (the folded Driftwing's doesn't). */
const shows = (v: CarVisual, o: THREE.Object3D) => {
  for (let p: THREE.Object3D | null = o; p && p !== v.root; p = p.parent) if (!p.visible) return false;
  return true;
};

/** Checks that a stand-in draws its parts' triangles where they are now, corner by corner (a
 *  mirrored part's turned round, as three.js draws them), with their normals and uvs; a part that
 *  doesn't show squashed to a point. Returns how far the furthest corner was off. (It tallies what
 *  is wrong and asserts once: an expect per corner made it take seconds.) */
function checkStandIn(v: CarVisual, name: 'shadow' | 'decals' | 'plain', parts: Part[]) {
  const m = standIn(v, name);
  const { p, n } = placed(v, m);
  const index = m.geometry.index!, uv = m.geometry.getAttribute('uv');
  const want3 = new THREE.Vector3();
  let at = 0, base = 0, off = 0, normalOff = 0;
  const wrong = { corners: 0, unsquashed: 0, uvs: 0 };
  for (const part of parts) {
    const g = part.mesh.geometry, pos = g.getAttribute('position'), nor = g.getAttribute('normal'), puv = g.getAttribute('uv');
    const src = g.index ?? { getX: (k: number) => k }; // the Driftwing's panels aren't indexed
    const t = toBody(v, part.mesh), nt = new THREE.Matrix3().getNormalMatrix(t);
    const flip = t.determinant() < 0, show = shows(v, part.mesh);
    const corners = flip ? [0, 2, 1] : [0, 1, 2];
    for (let k = 0; k < part.count; k += 3) {
      for (let c = 0; c < 3; c++) {
        const want = src.getX(k + corners[c]), got = index.getX(at + k + c);
        if (got - base !== want) wrong.corners++;
        if (!show) { if (p[got].length() !== 0) wrong.unsquashed++; continue; }
        off = Math.max(off, p[got].distanceTo(want3.fromBufferAttribute(pos, want).applyMatrix4(t)));
        if (n.length) normalOff = Math.max(normalOff, n[got].distanceTo(want3.fromBufferAttribute(nor, want).applyMatrix3(nt)));
        if (uv) {
          const wu = part.uv ? part.uv.map(Math.fround) : [puv.getX(want), puv.getY(want)];
          if (uv.getX(got) !== wu[0] || uv.getY(got) !== wu[1]) wrong.uvs++;
        }
      }
    }
    at += part.count;
    base += pos.count;
  }
  expect(wrong).toEqual({ corners: 0, unsquashed: 0, uvs: 0 });
  expect(normalOff).toBeLessThan(1e-5);
  expect(at).toBe(index.count);
  expect(base).toBe(m.geometry.getAttribute('position').count);
  return off;
}

/** Puts the car far out on a track, turned and tilted, its wheels steered, spun and sprung to the
 *  ends of their travel, and its Driftwing folded, half out or out. */
function pose(v: CarVisual, k: number) {
  v.root.rotation.order = 'YXZ';
  v.root.position.set(1843.25 * k - 700.5, 37.5 + k, -912.75 * k + 3.1);
  v.root.rotation.set(0.05 * k - 0.04, 2.1 * k + 0.3, -0.03 * k);
  v.wheels.forEach((w, i) => {
    if (w.front) w.pivot.rotation.y = -0.6 + 0.4 * k;
    w.spin.rotation.x = ((1.3 + i) * (k + 1)) % (Math.PI * 2);
    w.pivot.position.y = w.radius + [-0.14, 0.2, 0.05, -0.07][(i + k) % 4];
  });
  v.setDeploy([0, 0.4, 1, 0.75][k % 4]);
  v.root.updateMatrixWorld(true);
}

/** A float texel texture's row, as the tests read it. */
type Texels = { width: number; data: Float32Array };
const texels = (t: THREE.Texture) => t.image as Texels;

/** The plain look a vertex of a mesh in the plain material reads: the texel under its uv. */
function lookAt(m: THREE.Mesh, vertex: number) {
  const mat = m.material as THREE.MeshStandardMaterial;
  const uv = m.geometry.getAttribute('uv');
  const tex = texels(mat.map!), rm = texels(mat.roughnessMap!);
  const w = tex.width;
  const u = uv.getX(vertex) * w;
  expect(Math.abs(u - Math.floor(u) - 0.5)).toBeLessThan(1e-4); // a texel's centre
  const k = Math.floor(u) * 4;
  const c = tex.data, r = rm.data;
  return [c[k], c[k + 1], c[k + 2], r[k + 1], r[k + 2]];
}
const lookOf = (m: THREE.Mesh, vertex: number) => {
  const got = lookAt(m, vertex);
  return (Object.keys(OLD_LOOKS) as Look[]).find((k) => oldValues(k).every((x, i) => x === got[i]));
};

/** Each triangle of a car's paint: its area, and how evenly the flake map lies on it, as the
 *  shader's tangent frame sees it: the shorter of its two UV gradients (with the map's repeat)
 *  over the longer. */
function flakeStretch(v: CarVisual) {
  const rep = v.paint.normalMap!.repeat, out: { area: number; even: number }[] = [];
  for (const m of meshes(v)) {
    const mats = ([] as THREE.Material[]).concat(m.material);
    const pos = m.geometry.getAttribute('position'), uv = m.geometry.getAttribute('uv'), index = m.geometry.index;
    const at = (k: number) => (index ? index.getX(k) : k);
    const groups = m.geometry.groups.length ? m.geometry.groups : [{ start: 0, count: index?.count ?? pos.count, materialIndex: 0 }];
    for (const g of groups) {
      if (mats[g.materialIndex ?? 0] !== v.paint) continue;
      for (let k = g.start; k < g.start + g.count; k += 3) {
        const a = at(k), b = at(k + 1), c = at(k + 2);
        const p = new THREE.Vector3().fromBufferAttribute(pos, a);
        const e1 = new THREE.Vector3().fromBufferAttribute(pos, b).sub(p), e2 = new THREE.Vector3().fromBufferAttribute(pos, c).sub(p);
        const area = e1.clone().cross(e2).length() / 2;
        if (area < 1e-9) continue;
        // a value's gradient in the triangle's plane, from how it changes along the two edges
        const d11 = e1.dot(e1), d12 = e1.dot(e2), d22 = e2.dot(e2), det = d11 * d22 - d12 * d12;
        const grad = (f: (i: number) => number) => {
          const f1 = f(b) - f(a), f2 = f(c) - f(a);
          return e1.clone().multiplyScalar((d22 * f1 - d12 * f2) / det).addScaledVector(e2, (d11 * f2 - d12 * f1) / det).length();
        };
        const gu = grad((i) => uv.getX(i) * rep.x), gv = grad((i) => uv.getY(i) * rep.y);
        out.push({ area, even: Math.min(gu, gv) / Math.max(gu, gv) });
      }
    }
  }
  return out;
}

describe.each(CARS.map((d) => d.id))('car %s', (id) => {
  const def = CARS.find((d) => d.id === id)!;

  it.each([0, 1, 2, 3])('draws in at most 20 calls and casts in 10, merged in 10 and 1 (rim style %i)', (wheels) => {
    const v = buildCar(def, { ...defaultCarSetup(), wheels });
    const at = (level: MergeLevel, deploy: number) => { v.setMerge(level); v.setDeploy(deploy); return draws(v); };
    const folded = at(0, 0);
    expect(folded.main).toBeLessThanOrEqual(20);
    expect(folded.shadow).toBeLessThanOrEqual(10);
    const out = at(0, 1);
    expect(out.main).toBe(folded.main + 4); // each half: its panel and its glow
    expect(out.shadow).toBe(folded.shadow + 2);
    for (const deploy of [0, 1]) {
      const each = at(0, deploy), one = at(1, deploy), two = at(2, deploy);
      expect(one.main).toBe(each.main - 2); // the lamps and trim decals: one draw for three
      expect(two.main).toBe(one.main - 8); // the plain parts, 4 wheels and 4 calipers: one for nine
      expect([one.shadow, two.shadow]).toEqual([1, 1]);
      // every caster's shadow triangles, with the Driftwing's out or not (folded, squashed to a point)
      expect([one.shadowIndices, two.shadowIndices]).toEqual([out.shadowIndices, out.shadowIndices]);
    }
    expect(at(2, 0).main).toBeLessThanOrEqual(10);
    v.dispose();
  });

  it('draws the same triangles merged, where their parts are, at any pose', () => {
    const v = buildCar(def, defaultCarSetup());
    const parts = { shadow: expected(v, 'shadow'), decals: expected(v, 'decals'), plain: expected(v, 'plain') };
    v.setMerge(2);
    for (let k = 0; k < 4; k++) {
      pose(v, k);
      for (const name of ['shadow', 'decals', 'plain'] as const) expect(checkStandIn(v, name, parts[name])).toBeLessThan(1e-5);
    }
    v.dispose();
  });

  it('copies the parts on the body bit for bit, and holds them there by an exact identity', () => {
    const v = buildCar(def, defaultCarSetup());
    const parts = { shadow: expected(v, 'shadow'), decals: expected(v, 'decals'), plain: expected(v, 'plain') };
    v.setMerge(2);
    pose(v, 1);
    for (const name of ['shadow', 'decals', 'plain'] as const) {
      const m = standIn(v, name);
      const sk = (m as THREE.SkinnedMesh).skeleton;
      if (sk) {
        sk.update();
        expect(Array.from(sk.boneMatrices!.subarray(0, 16))).toEqual(new THREE.Matrix4().toArray());
      }
      let base = 0;
      for (const part of parts[name]) {
        const g = part.mesh.geometry, n = g.getAttribute('position').count;
        if (part.mesh.parent === v.body) {
          for (const a of name === 'shadow' ? ['position'] : ['position', 'normal']) {
            const want = g.getAttribute(a).array as Float32Array;
            expect(Array.from((m.geometry.getAttribute(a).array as Float32Array).subarray(base * 3, (base + n) * 3))).toEqual(Array.from(want));
          }
        }
        base += n;
      }
    }
    v.dispose();
  });

  it('keeps every vertex of a merged draw inside the bounds it is culled by', () => {
    const v = buildCar(def, defaultCarSetup());
    v.setMerge(2);
    for (let k = 0; k < 4; k++) {
      pose(v, k);
      for (const name of ['shadow', 'plain'] as const) {
        const m = standIn(v, name) as THREE.SkinnedMesh;
        const sphere = m.boundingSphere!;
        let out = -Infinity; // how far the furthest vertex is past the sphere's edge
        for (const p of placed(v, m).p) out = Math.max(out, p.distanceTo(sphere.center) - sphere.radius);
        expect(out).toBeLessThanOrEqual(0);
      }
    }
    v.dispose();
  });

  it('switches back to every part drawing for itself, exactly as built', () => {
    const v = buildCar(def, defaultCarSetup());
    const state = () => meshes(v).map((m) => [m.name, m.visible, m.castShadow, m.layers.mask]);
    const built = state();
    expect(meshes(v).filter(isStandIn)).toEqual([]);
    v.setMerge(2);
    v.setMerge(1);
    v.setMerge(2);
    // set aside, not hidden: photo mode measures the car by them
    for (const name of ['decals', 'plain'] as const) {
      for (const part of expected(v, name)) expect([part.mesh.visible, part.mesh.castShadow, part.mesh.layers.mask]).toEqual([true, false, (1 << SPARE_LAYER) >>> 0]);
    }
    expect(standIn(v, 'shadow').layers.mask).toBe(1 << SHADOW_LAYER);
    v.setMerge(0);
    expect(state()).toEqual(built);
    v.dispose();
  });

  it('measures the same box for photo mode however it is drawn', () => {
    const v = buildCar(def, defaultCarSetup());
    for (let k = 0; k < 4; k++) {
      pose(v, k);
      const box = (level: MergeLevel) => { v.setMerge(level); return localBox(v.root).box; };
      const built = box(0);
      expect(box(1)).toEqual(built);
      expect(box(2)).toEqual(built);
    }
    v.dispose();
  });

  it('hangs a stand-in in the tree only while it draws', () => {
    const v = buildCar(def, defaultCarSetup());
    const hung = () => meshes(v).filter(isStandIn).map((m) => m.name);
    expect(hung()).toEqual([]);
    for (const [level, names] of [[1, ['shadow', 'decals']], [2, ['shadow', 'decals', 'plain']], [1, ['shadow', 'decals']], [0, []], [2, ['shadow', 'decals', 'plain']], [0, []]] as const) {
      v.setMerge(level);
      expect(hung()).toEqual(names);
      for (const m of meshes(v).filter(isStandIn)) expect([m.visible, m.parent]).toEqual([true, v.body]);
    }
    v.dispose();
  });

  it('meets a Box3 and a raycast as built, with no stand-in hidden in it', () => {
    const v = buildCar(def, defaultCarSetup());
    const bare = buildCar(def, defaultCarSetup(), 7, { merge: false });
    v.setMerge(2);
    v.setMerge(0);
    const ray = new THREE.Raycaster();
    const hits = (x: CarVisual, from: THREE.Vector3, to: THREE.Vector3) => {
      ray.set(from, to.clone().sub(from).normalize());
      return ray.intersectObject(x.root, true).map((h) => [h.distance, h.object.name, h.faceIndex]);
    };
    for (let k = 0; k < 4; k++) {
      pose(v, k);
      pose(bare, k);
      const box = new THREE.Box3().setFromObject(bare.root);
      expect(new THREE.Box3().setFromObject(v.root)).toEqual(box);
      const centre = box.getCenter(new THREE.Vector3());
      for (const dir of [[1, 0, 0], [-1, 0.2, 0], [0, 0, 1], [0.3, 0.1, -1], [0, 1, 0], [0.7, -0.3, 0.6]]) {
        const from = new THREE.Vector3(...dir).normalize().multiplyScalar(10).add(centre);
        const got = hits(v, from, centre);
        expect(got.length).toBeGreaterThan(0);
        expect(got).toEqual(hits(bare, from, centre));
      }
    }
    v.dispose();
    bare.dispose();
  });

  it('builds no stand-ins when it will never be merged, and draws as built at every level', () => {
    const v = buildCar(def, defaultCarSetup());
    const bare = buildCar(def, defaultCarSetup(), 7, { merge: false });
    const state = (x: CarVisual) => meshes(x).map((m) => [m.name, m.visible, m.castShadow, m.receiveShadow, m.layers.mask, m.renderOrder]);
    expect(state(bare)).toEqual(state(v));
    const built = draws(bare);
    for (const level of [1, 2, 0, 2] as const) {
      bare.setMerge(level);
      expect(meshes(bare).filter(isStandIn)).toEqual([]);
      expect(draws(bare)).toEqual(built);
    }
    v.dispose();
    bare.dispose();
  });

  it('gives every plain part its old colour, roughness and metalness, exactly', () => {
    const v = buildCar(def, defaultCarSetup());
    const plain = meshes(v).filter((m) => !isStandIn(m) && (m.material as THREE.MeshStandardMaterial).roughnessMap);
    expect(plain.length).toBe(5); // the fixed parts and the four wheels
    const mat = plain[0].material as THREE.MeshStandardMaterial;
    for (const m of plain) expect(m.material).toBe(mat);
    expect(mat.color.toArray()).toEqual([1, 1, 1]);
    expect([mat.roughness, mat.metalness, mat.vertexColors]).toEqual([1, 1, false]);
    expect(mat.metalnessMap).toBe(mat.roughnessMap);
    for (const t of [mat.map!, mat.roughnessMap!]) {
      expect([t.type, t.magFilter, t.minFilter, t.generateMipmaps]).toEqual([THREE.FloatType, THREE.NearestFilter, THREE.NearestFilter, false]);
    }
    for (const m of plain) {
      const n = m.geometry.getAttribute('position').count;
      for (let k = 0; k < n; k++) expect(lookOf(m, k)).toBeDefined();
    }
    v.dispose();
  });

  it('casts the tyre and rim but not the disc, and draws all three', () => {
    const v = buildCar(def, defaultCarSetup());
    const wheel = meshes(v).find((m) => m.name === 'wheel')!;
    const index = wheel.geometry.index!;
    let cast = 0;
    shadowCall(wheel, () => { cast = wheel.geometry.drawRange.count; });
    expect(wheel.geometry.drawRange.count).toBe(Infinity);
    const looks = (from: number, to: number) => new Set(Array.from({ length: to - from }, (_, i) => lookOf(wheel, index.getX(from + i))));
    expect(looks(0, cast)).toEqual(new Set(['rubber', 'rim']));
    expect(looks(cast, index.count)).toEqual(new Set(['disc']));
    // the rubber comes first: it's the tyre, and the rim is drawn after it as it was
    expect(lookOf(wheel, index.getX(0))).toBe('rubber');
    v.dispose();
  });

  it('keeps each part mesh to the attributes its material reads', () => {
    const v = buildCar(def, defaultCarSetup());
    v.setMerge(2); // every stand-in in the tree too
    const skin = ['skinIndex', 'skinWeight'];
    for (const m of meshes(v)) {
      const mat = m.material as THREE.Material;
      const want = m.name === 'shadow' ? ['position', ...skin]
        : m.name === 'plain' ? ['normal', 'position', 'uv', ...skin]
        : m.name === 'parts' || m.name === 'wheel' || m.name === 'wing-glow' || m.name === 'decals' ? ['normal', 'position', 'uv', ...(mat.vertexColors ? ['color'] : [])]
        : null;
      if (!want) continue;
      expect(Object.keys(m.geometry.attributes).sort()).toEqual(want.sort());
      expect(m.geometry.index).not.toBeNull();
      expect(m.geometry.groups.length).toBe(0);
    }
    // a vertex rides one bone, fully
    for (const name of ['shadow', 'plain'] as const) {
      const w = standIn(v, name).geometry.getAttribute('skinWeight');
      let others = 0;
      for (let k = 0; k < w.count; k++) if (w.getX(k) !== 1 || w.getY(k) !== 0 || w.getZ(k) !== 0 || w.getW(k) !== 0) others++;
      expect(others).toBe(0);
    }
    v.dispose();
  });

  it('fades its paint\'s flakes only where their map is stretched flat, across the nose and tail', () => {
    const v = buildCar(def, defaultCarSetup());
    const sh = { ...THREE.ShaderLib.physical, uniforms: {} };
    v.paint.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as never);
    expect(sh.fragmentShader).toContain('float flakeFade = smoothstep(0.02, 0.1, min(length(tbn[0]), length(tbn[1])));');
    expect(sh.fragmentShader).toContain('mapN.xy *= normalScale * flakeFade;');
    // toward the flat normal, z included, so a faded flake can't turn the normal into the body
    expect(sh.fragmentShader).toContain('mapN.z = mix(1.0, mapN.z, flakeFade);');
    expect(sh.fragmentShader).toContain('float archOcc = vColor.r;');
    // the caps have no u across them at all; little else comes under the 0.1 the fade starts at
    const tris = flakeStretch(v), total = tris.reduce((s, t) => s + t.area, 0);
    const share = (below: number) => tris.filter((t) => t.even < below).reduce((s, t) => s + t.area, 0) / total;
    expect(share(1e-3)).toBeGreaterThan(0.05);
    expect(share(0.1) - share(1e-3)).toBeLessThan(0.01);
    v.dispose();
  });

  it.each([
    [2, 2, 7], [2, 0, 7], [0, 0, 4], [null, 2, 4],
  ] as const)('frees every geometry, material and texture of its own on dispose (seen at %s, freed at %i)', (seen, at, own) => {
    // seen: the level its parts are gathered at (null: a car built without stand-ins); at: the level
    // it is freed at, so stand-ins out of the tree are freed too; own: its own textures seen
    const v = buildCar(def, defaultCarSetup(), 7, { merge: seen !== null });
    const other = buildCar(def, defaultCarSetup());
    v.setMerge(seen ?? 2);
    const freed = new Set<object>();
    const watch = (o: THREE.BufferGeometry | THREE.Material | THREE.Texture) => (o as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => freed.add(o));
    const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
    for (const m of meshes(v)) {
      geos.add(m.geometry);
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        mats.add(mat);
        for (const value of Object.values(mat)) if (value instanceof THREE.Texture) texs.add(value);
      }
    }
    // textures every car shares (the grille, the contact shadow) stay
    const shared = new Set<THREE.Texture>();
    for (const m of meshes(other)) {
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const value of Object.values(mat)) if (value instanceof THREE.Texture && texs.has(value)) shared.add(value);
      }
    }
    [...geos, ...mats, ...texs].forEach(watch);
    v.setMerge(at);
    v.dispose();
    for (const g of geos) expect(freed.has(g)).toBe(true);
    for (const m of mats) expect(freed.has(m)).toBe(true);
    for (const t of texs) expect(freed.has(t)).toBe(!shared.has(t));
    // livery, flake, the plain looks' colours and roughness, and (with stand-ins hung) the decals'
    // colours, roughness and glow
    expect([...texs].filter((t) => !shared.has(t)).length).toBe(own);
    other.dispose();
  });

  it.each([2, 0] as const)('frees the bones of its merged draws on dispose (at level %i)', (level) => {
    const v = buildCar(def, defaultCarSetup());
    v.setMerge(2);
    const sk = (standIn(v, 'plain') as THREE.SkinnedMesh).skeleton;
    expect((standIn(v, 'shadow') as THREE.SkinnedMesh).skeleton).toBe(sk);
    sk.computeBoneTexture(); // as the renderer does at the first draw
    let freed = false;
    sk.boneTexture!.addEventListener('dispose', () => { freed = true; });
    v.setMerge(level);
    v.dispose();
    expect(freed).toBe(true);
  });
});

describe('car parts', () => {
  it('keep the calipers in the accent colour, merged or not', () => {
    const v = buildCar(CARS[0], defaultCarSetup());
    const caliper = (v.root.getObjectByName('caliper') as THREE.Mesh).material as THREE.MeshStandardMaterial;
    v.setMerge(2);
    const atlas = (standIn(v, 'plain').material as THREE.MeshStandardMaterial);
    v.setMerge(0); // its texel follows the accent at every level
    const texel = (t: THREE.Texture) => Array.from(texels(t).data.subarray(-4));
    const check = () => {
      expect(texel(atlas.map!)).toEqual([caliper.color.r, caliper.color.g, caliper.color.b, 1].map(Math.fround));
      expect(texel(atlas.roughnessMap!)).toEqual([0, caliper.roughness, caliper.metalness, 1].map(Math.fround));
    };
    check();
    v.setSetup({ ...defaultCarSetup(), accent: '#1d5fd1' });
    expect(caliper.color.getHexString()).toBe('1d5fd1');
    check();
    v.setSetup({ ...defaultCarSetup(), accent: '#15171b' });
    expect(caliper.color.getHexString()).toBe('d9342b');
    check();
    v.dispose();
  });

  it('light the merged lamps just as their own materials would, day or night, braking or not', () => {
    const v = buildCar(CARS[0], defaultCarSetup());
    v.setMerge(1);
    const m = standIn(v, 'decals').material as THREE.MeshStandardMaterial;
    const looks = [v.headMat, v.tailMat, trimDecalOf(v).material as THREE.MeshStandardMaterial];
    // what the shader does with the texels: colour, roughness and metalness times 1, glow times white
    expect([m.color.getHex(), m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.vertexColors]).toEqual([0xffffff, 1, 1, 0xffffff, 1, false]);
    expect(m.metalnessMap).toBe(m.roughnessMap);
    for (const t of [m.map!, m.roughnessMap!, m.emissiveMap!]) {
      expect([t.type, t.magFilter, t.minFilter, t.generateMipmaps, texels(t).width]).toEqual([THREE.FloatType, THREE.NearestFilter, THREE.NearestFilter, false, 3]);
    }
    // the same depth offset, side and reflections as every look it stands in for
    for (const look of looks) {
      expect([m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.side, m.envMapIntensity, m.transparent, m.opacity])
        .toEqual([look.polygonOffset, look.polygonOffsetFactor, look.polygonOffsetUnits, look.side, look.envMapIntensity, look.transparent, look.opacity]);
      expect([look.map, look.roughnessMap, look.metalnessMap, look.emissiveMap, look.normalMap, look.vertexColors]).toEqual([null, null, null, null, null, false]);
    }
    const data = (t: THREE.Texture) => Array.from(texels(t).data);
    for (const night of [0, 0.35, 1]) {
      for (const braking of [false, true]) {
        v.setLights(night, braking);
        // what three.js hands the shader for each material: its colour, and its emissive times its intensity
        expect(data(m.map!)).toEqual(looks.flatMap((l) => [l.color.r, l.color.g, l.color.b, 1]).map(Math.fround));
        expect(data(m.roughnessMap!)).toEqual(looks.flatMap((l) => [0, l.roughness, l.metalness, 1]).map(Math.fround));
        const glow = (l: THREE.MeshStandardMaterial) => l.emissive.clone().multiplyScalar(l.emissiveIntensity);
        expect(data(m.emissiveMap!)).toEqual(looks.flatMap((l) => [...glow(l).toArray(), 1]).map(Math.fround));
      }
    }
    // a change made straight to a lamp reaches the merged draw before it is drawn
    v.tailMat.emissiveIntensity = 7.25;
    const version = m.emissiveMap!.version;
    standIn(v, 'decals').onBeforeRender(null as never, null as never, null as never, null as never, null as never, null as never);
    expect(m.emissiveMap!.version).toBe(version + 1);
    expect(texels(m.emissiveMap!).data[4]).toBe(Math.fround(v.tailMat.emissive.r * 7.25));
    v.dispose();
  });

  it('cast the merged shadow on the layer the sun\'s shadow camera draws and no other camera does', () => {
    // world.ts turns the scenery's shadow layer on for the sun's shadow camera
    const scenery = readFileSync(new URL('../src/world/scenery.ts', import.meta.url), 'utf8');
    const world = readFileSync(new URL('../src/game/world.ts', import.meta.url), 'utf8');
    expect(scenery).toContain(`export const SCENERY_SHADOW_LAYER = ${SHADOW_LAYER};`);
    expect(world).toContain('this.sky.sun.shadow.camera.layers.enable(SCENERY_SHADOW_LAYER);');
    const v = buildCar(CARS[0], defaultCarSetup());
    v.setMerge(1);
    const shadow = standIn(v, 'shadow');
    expect([shadow.layers.test(CAMERA), shadow.layers.test(SUN), shadow.castShadow]).toEqual([false, true, true]);
    expect(shadow.customDepthMaterial).toBeInstanceOf(THREE.MeshDepthMaterial);
    expect((shadow.material as THREE.Material).side).toBe(THREE.FrontSide);
    v.dispose();
  });

  it('draw the same wheels on both sides, mirrored', () => {
    const v = buildCar(CARS[0], defaultCarSetup());
    const wheels = v.wheels.map((w) => w.spin.children[0] as THREE.Mesh);
    for (const w of wheels) expect(w.geometry).toBe(wheels[0].geometry);
    v.root.updateMatrixWorld(true);
    for (const w of v.wheels) {
      const mesh = w.spin.children[0] as THREE.Mesh;
      expect(Math.sign(mesh.matrixWorld.determinant())).toBe(w.left ? 1 : -1);
    }
    v.dispose();
  });
});
