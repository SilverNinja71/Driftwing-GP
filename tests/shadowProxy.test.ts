import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildRoad, type RoadBuild } from '../src/world/roadMesh';
import { buildShadowProxies, SHADOW_ONLY_LAYER } from '../src/world/shadowProxy';

const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

/** Every triangle a mesh draws, in world space, as text keys (to compare as sets). */
function worldTriangles(o: THREE.Mesh, out: string[]) {
  o.updateWorldMatrix(true, false);
  const pos = o.geometry.getAttribute('position'), index = o.geometry.getIndex();
  const inst = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh) : null;
  const m = new THREE.Matrix4(), im = new THREE.Matrix4(), v = new THREE.Vector3();
  const count = index ? index.count : pos.count;
  for (let k = 0; k < (inst ? inst.count : 1); k++) {
    if (inst) m.multiplyMatrices(o.matrixWorld, inst.getMatrixAt(k, im));
    else m.copy(o.matrixWorld);
    for (let t = 0; t < count; t += 3) {
      const tri: string[] = [];
      for (let j = 0; j < 3; j++) {
        v.fromBufferAttribute(pos, index ? index.getX(t + j) : t + j).applyMatrix4(m);
        // as stored in a float buffer: the copies hold exactly these numbers
        tri.push(`${Math.fround(v.x)},${Math.fround(v.y)},${Math.fround(v.z)}`);
      }
      out.push(tri.join(' '));
    }
  }
}

describe('shadow-only copies', () => {
  const roads: { id: string; track: Track; road: RoadBuild }[] = [];
  beforeAll(() => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    for (const id of Object.keys(ROUTES)) {
      const track = new Track(ROUTES[id]());
      roads.push({ id, track, road: buildRoad(track) });
    }
  });
  afterAll(() => {
    for (const { road } of roads) road.dispose();
    vi.unstubAllGlobals();
  });

  it('cast exactly the triangles the long road casters cast before, in pieces the shadow camera can cull', () => {
    let checked = 0;
    for (const { id, road } of roads) {
      const copies: THREE.Mesh[] = [], replaced: THREE.Mesh[] = [];
      for (const o of road.group.children as THREE.Mesh[]) {
        if (o.name.startsWith('shadow-copy')) copies.push(o);
        else if (o.isMesh && !o.castShadow && (o.name.startsWith('barrier-') || (o as THREE.InstancedMesh).isInstancedMesh)) replaced.push(o);
      }
      // guardrails never cast and snow poles never did: leave them out of the comparison
      const before: string[] = [], after: string[] = [];
      for (const o of replaced) if (o.name !== 'barrier-guardrail' && o.name !== 'snow-poles') worldTriangles(o, before);
      for (const o of copies) {
        expect(o.castShadow, id).toBe(true);
        expect(o.layers.mask, id).toBe(1 << SHADOW_ONLY_LAYER);
        const mat = o.material as THREE.Material;
        expect(mat.colorWrite).toBe(false);
        expect(mat.shadowSide).toBe(THREE.BackSide); // the barriers, posts and pillars are one-sided
        o.geometry.computeBoundingBox();
        const box = o.geometry.boundingBox!;
        // a piece holds triangles whose centres lie in one 512 m cell
        expect(box.max.x - box.min.x, id).toBeLessThan(512 + 40);
        expect(box.max.z - box.min.z, id).toBeLessThan(512 + 40);
        worldTriangles(o, after);
      }
      expect(after.sort(), id).toEqual(before.sort());
      if (before.length) checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('leaves a caster it cannot copy exactly casting as before', () => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const plain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
    const cut = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ alphaTest: 0.5 }));
    const two = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    for (const o of [plain, cut, two]) o.castShadow = true;
    const p = buildShadowProxies([plain, cut, two]);
    expect(plain.castShadow).toBe(false);
    expect(two.castShadow).toBe(false);
    expect(cut.castShadow).toBe(true);
    expect(p.replaced).toEqual([plain, two]);
    const sides = new Set(p.meshes.map((m) => (m.material as THREE.Material).shadowSide));
    expect(sides).toEqual(new Set([THREE.BackSide, THREE.DoubleSide]));
    p.material.dispose();
  });
});
