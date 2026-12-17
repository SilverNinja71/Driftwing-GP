// Shared bits of the camera-facing quads the glows and the fireworks draw with: one quad instanced
// per light or spark (a single draw), and the pixels-per-metre scale that keeps a far one at least
// a pixel or two across.

import * as THREE from 'three';

/** A unit quad (corners at ±0.5) for instancing. */
export function quadGeometry(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

const size = new THREE.Vector2();

/** Pixels per metre at 1 m from the camera: the projection's y scale × half the drawing height. */
export function pxScale(renderer: THREE.WebGLRenderer | null, camera: THREE.Camera): number {
  const h = renderer ? renderer.getDrawingBufferSize(size).y : 1080;
  return camera.projectionMatrix.elements[5] * h * 0.5;
}

/** GLSL: a camera-facing quad corner at `centre`, `metres` across but never under `minPx` pixels. */
export const billboardGLSL = /* glsl */ `
uniform float uPx, uMinPx;
vec4 dwBillboard(vec3 centre, float metres, out float dist) {
  vec4 mv = modelViewMatrix * vec4(centre, 1.0);
  dist = -mv.z;
  float s = max(metres, uMinPx * max(dist, 0.1) / uPx);
  mv.xy += position.xy * s;
  return projectionMatrix * mv;
}`;
