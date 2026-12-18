import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCar, type CarVisual } from '../src/car/carModel';
import { CARS } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';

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

/** What three.js draws for a car: a call per visible mesh (per group for one with several
 *  materials), and shadow calls for those that cast, with the indices they draw then. */
function draws(v: CarVisual) {
  let main = 0, shadow = 0, shadowIndices = 0;
  const walk = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const calls = Array.isArray(m.material) ? m.geometry.groups.length : 1;
      main += calls;
      if (m.castShadow) {
        shadow += calls;
        const all = m.geometry.index?.count ?? m.geometry.getAttribute('position').count;
        shadowCall(m, () => { shadowIndices += Math.min(m.geometry.drawRange.count, all); });
      }
    }
    o.children.forEach(walk);
  };
  walk(v.root);
  return { main, shadow, shadowIndices };
}

/** The plain look a vertex of a mesh in the plain material reads: the texel under its uv. */
function lookAt(m: THREE.Mesh, vertex: number) {
  const mat = m.material as THREE.MeshStandardMaterial;
  const uv = m.geometry.getAttribute('uv');
  type Texels = { width: number; data: Float32Array };
  const tex = mat.map!.image as Texels, rm = mat.roughnessMap!.image as Texels;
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

  it.each([0, 1, 2, 3])('draws in at most 20 calls and casts in 10 (rim style %i)', (wheels) => {
    const v = buildCar(def, { ...defaultCarSetup(), wheels });
    const folded = draws(v);
    expect(folded.main).toBeLessThanOrEqual(20);
    expect(folded.shadow).toBeLessThanOrEqual(10);
    v.setDeploy(1);
    const out = draws(v);
    expect(out.main).toBe(folded.main + 4); // each half: its panel and its glow
    expect(out.shadow).toBe(folded.shadow + 2);
    v.dispose();
  });

  it('gives every plain part its old colour, roughness and metalness, exactly', () => {
    const v = buildCar(def, defaultCarSetup());
    const plain = meshes(v).filter((m) => (m.material as THREE.MeshStandardMaterial).roughnessMap);
    expect(plain.length).toBe(3); // the fixed parts and the wheels (an instanced mesh for each side)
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

  it('draws each side\'s wheels and calipers as instanced meshes that follow the wheel poses', () => {
    const v = buildCar(def, defaultCarSetup());
    const wheelMeshes = meshes(v).filter((m) => m.name === 'wheel') as THREE.InstancedMesh[];
    const caliperMeshes = meshes(v).filter((m) => m.name === 'caliper') as THREE.InstancedMesh[];
    expect(wheelMeshes.map((m) => [m.isInstancedMesh, m.count])).toEqual([[true, 2], [true, 2]]);
    expect(caliperMeshes.map((m) => [m.isInstancedMesh, m.count])).toEqual([[true, 2], [true, 2]]);
    // steer, roll and compress every wheel: after the car's matrices update (the renderer does this
    // before it uploads anything), every wheel is drawn exactly where its old mesh was
    const scene = new THREE.Scene();
    scene.add(v.root);
    v.root.position.set(5, 1, -3);
    v.root.rotation.set(0.1, 1.2, -0.05);
    v.wheels.forEach((w, k) => {
      if (w.front) w.pivot.rotation.y = 0.3;
      w.spin.rotation.x = 1.1 + k;
      w.pivot.position.y += 0.02 * k;
    });
    scene.updateMatrixWorld();
    const drawn = (mesh: THREE.InstancedMesh, k: number) => {
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(k, m);
      return new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, m);
    };
    for (const [list, slotName] of [[wheelMeshes, 'wheel-slot'], [caliperMeshes, 'caliper-slot']] as const) {
      const slots: THREE.Object3D[] = [];
      v.root.traverse((o) => { if (o.name === slotName) slots.push(o); });
      v.wheels.forEach((w, k) => {
        const mesh = list[w.left ? 0 : 1];
        const i = v.wheels.filter((x, j) => x.left === w.left && j < k).length;
        const got = drawn(mesh, i), want = slots[k].matrixWorld;
        for (let e = 0; e < 16; e++) expect(got.elements[e]).toBeCloseTo(want.elements[e], 6);
        // the right-hand side is mirrored as a whole mesh, the way the old meshes were, never per instance
        const m = new THREE.Matrix4();
        mesh.getMatrixAt(i, m);
        expect(m.determinant()).toBeGreaterThan(0);
        expect(Math.sign(mesh.matrixWorld.determinant())).toBe(w.left ? 1 : -1);
      });
    }
    // a hidden wheel draws nothing
    v.wheels[2].pivot.visible = false;
    scene.updateMatrixWorld();
    const m = new THREE.Matrix4();
    wheelMeshes[v.wheels[2].left ? 0 : 1].getMatrixAt(v.wheels.filter((x, j) => x.left === v.wheels[2].left && j < 2).length, m);
    expect(m.determinant()).toBe(0);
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
    for (const m of meshes(v)) {
      if (m.name !== 'parts' && m.name !== 'wheel' && m.name !== 'wing-glow') continue;
      const mat = m.material as THREE.Material;
      const want = ['normal', 'position', 'uv', ...(mat.vertexColors ? ['color'] : [])].sort();
      expect(Object.keys(m.geometry.attributes).sort()).toEqual(want);
      expect(m.geometry.index).not.toBeNull();
      expect(m.geometry.groups.length).toBe(0);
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

  it('frees every geometry, material and texture of its own on dispose', () => {
    const v = buildCar(def, defaultCarSetup());
    const other = buildCar(def, defaultCarSetup());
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
    v.dispose();
    for (const g of geos) expect(freed.has(g)).toBe(true);
    for (const m of mats) expect(freed.has(m)).toBe(true);
    for (const t of texs) expect(freed.has(t)).toBe(!shared.has(t));
    expect([...texs].filter((t) => !shared.has(t)).length).toBe(4); // livery, flake, plain colours, plain roughness
    other.dispose();
  });
});

describe('car parts', () => {
  it('keep the calipers in the accent colour', () => {
    const v = buildCar(CARS[0], defaultCarSetup());
    const caliper = (v.root.getObjectByName('caliper') as THREE.Mesh).material as THREE.MeshStandardMaterial;
    v.setSetup({ ...defaultCarSetup(), accent: '#1d5fd1' });
    expect(caliper.color.getHexString()).toBe('1d5fd1');
    v.setSetup({ ...defaultCarSetup(), accent: '#15171b' });
    expect(caliper.color.getHexString()).toBe('d9342b');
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
