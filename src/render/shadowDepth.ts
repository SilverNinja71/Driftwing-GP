import * as THREE from 'three';

const plain = new WeakSet<THREE.Material>();

/**
 * three draws every shadow caster (none of ours alpha-tests) with one shared depth material, and
 * copies each caster's map onto it. The depth pass never needs the map, but a caster drawn
 * without one samples whatever map the material last had: once that texture is disposed (the
 * livery of a car that left, a texture of the last world), drawing uploads it again, a GPU texture
 * nothing ever frees. So the shared material's maps are pinned to null the first time it draws a
 * car's shadow (a car is in every frame's shadows), and its program is rebuilt without them.
 */
export function plainShadowDepth(depth: THREE.Material | null | undefined) {
  // (a draw count outside a real shadow pass calls the hook with no material)
  if (!depth || plain.has(depth) || depth.alphaTest > 0) return;
  plain.add(depth);
  for (const key of ['map', 'alphaMap', 'displacementMap']) {
    Object.defineProperty(depth, key, { get: () => null, set: () => undefined, configurable: true });
  }
  depth.needsUpdate = true;
}
