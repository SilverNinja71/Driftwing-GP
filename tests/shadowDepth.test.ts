import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { plainShadowDepth } from '../src/render/shadowDepth';

describe('the shared shadow depth material', () => {
  it('never takes a map once plain, so a disposed livery is never uploaded again', () => {
    const depth = new THREE.MeshDepthMaterial();
    const v = depth.version;
    plainShadowDepth(depth);
    expect(depth.version, 'its program is rebuilt').toBeGreaterThan(v);
    const livery = new THREE.Texture();
    depth.map = livery;
    depth.alphaMap = livery;
    depth.displacementMap = livery;
    expect(depth.map).toBeNull();
    expect(depth.alphaMap).toBeNull();
    expect(depth.displacementMap).toBeNull();
    // once is enough: the next car's shadow doesn't rebuild it again
    const v2 = depth.version;
    plainShadowDepth(depth);
    expect(depth.version).toBe(v2);
  });

  it('leaves an alpha-tested caster\'s own depth material alone', () => {
    const depth = new THREE.MeshDepthMaterial({ alphaTest: 0.5 });
    plainShadowDepth(depth);
    const leaf = new THREE.Texture();
    depth.map = leaf;
    expect(depth.map).toBe(leaf);
  });
});
