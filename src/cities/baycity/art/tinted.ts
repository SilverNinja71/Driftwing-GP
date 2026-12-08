// Instanced stand-ins in the look core's shader (Tier 1b: parked cars, marina boats). The base
// material's patch (`bay-solid` or `bay-cut`) is applied first; then each instance's sRGB tint
// (instanced attribute `aTint`) replaces the tint of every part painted pure white (#ffffff), so
// one InstancedMesh carries many body colours while glass, tyres and hulls keep their own. An
// optional vertex snippet moves `transformed` (local space) before the look's own code runs.
// Wire widening is redone with the instance matrix, so masts never thin under 1.2 px.

import * as THREE from 'three';
import { solid, cut, LOOK } from './materials';

/** The tint that marks a part for the instance's colour. */
export const TINT_MARK = '#ffffff';

/** A material in the look core's shader with per-instance tints (and an optional motion). */
export function tintedMaterial(base: 'solid' | 'cut', key: string, motion = ''): THREE.MeshStandardMaterial {
  const src = base === 'solid' ? solid() : cut();
  const m = new THREE.MeshStandardMaterial({
    roughness: src.roughness, metalness: src.metalness, flatShading: true,
    alphaTest: src.alphaTest, side: src.side,
  });
  m.name = `bay-${key}`;
  m.onBeforeCompile = (sh, r) => {
    src.onBeforeCompile(sh, r);
    sh.uniforms.uBayTime = LOOK.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aTint;\nuniform float uBayTime;')
      .replace('vBay = color;', `${motion}\nvBay = color;\nif (min(color.r, min(color.g, color.b)) > 0.999) vBay.rgb = aTint;`)
      .replace('vec4 bayMv = modelViewMatrix * vec4(transformed, 1.0);', 'vec4 bayMv = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);');
  };
  m.customProgramCacheKey = () => `bay-${key}-1`;
  return m;
}
