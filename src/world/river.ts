// The water at the bottom of a gorge: a ribbon down its centre line at the water level, as wide
// as the rim (the walls hide whatever reaches past the waterline). Darker and greener than the
// sea, with ripples drifting downstream. Built only for routes that pass close to a gorge or a
// mountain tarn (a flat disc in the same mesh and material).

import * as THREE from 'three';
import { GORGES, TARNS, type Tarn } from './region';
import type { Track } from './track';
import { getTextures } from '../render/textures';
import { worldUniforms } from './terrainMesh';

export interface RiverBuild {
  mesh: THREE.Mesh;
  dispose(): void;
}

/** Gorges with any point this close to the route (m), and tarns whose centre is, get their water
 *  drawn: one further off is out of sight down in its walls. */
const NEAR = 300;

function riverMaterial() {
  const tex = getTextures();
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1c3a36'), roughness: 0.07, metalness: 0,
    normalMap: tex.waterNormal, normalScale: new THREE.Vector2(0.28, 0.28), envMapIntensity: 0.7,
    specularIntensity: 1, ior: 1.33,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlow;\nvarying vec2 vFlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = aFlow;');
    // ripples sampled in the ribbon's own frame (across, downstream), so they drift with the
    // current; they tilt the normal along the world's x and z, which ripples can't tell apart
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec2 vFlow;')
      .replace('#include <normal_fragment_maps>', `
  vec2 fuv = vFlow * 0.035;
  vec3 r1 = texture2D(normalMap, fuv + vec2(0.0, -uTime * 0.03)).xyz * 2.0 - 1.0;
  vec3 r2 = texture2D(normalMap, fuv * vec2(2.1, 1.3) + vec2(0.31, -uTime * 0.052)).xyz * 2.0 - 1.0;
  vec2 rd = (r1.xy + r2.xy * 0.7) * normalScale;
  vec3 tW = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vec3 bW = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  normal = normalize(normal + tW * rd.x + bW * rd.y);`);
  };
  return mat;
}

/** A tarn: a fan of `segs` triangles at the water level, 1 m past the ellipse so the shore hides
 *  the edge. aFlow is metres east and south, so the river shader's ripples drift south at about
 *  1 m/s, like wind on the water. */
function addTarn(t: Tarn, pos: number[], flow: number[], idx: number[], segs = 48): void {
  const c = pos.length / 3;
  pos.push(t.x, t.water, t.z); flow.push(0, 0);
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * Math.PI * 2, dx = Math.cos(a) * (t.rx + 1), dz = Math.sin(a) * (t.rz + 1);
    pos.push(t.x + dx, t.water, t.z + dz); flow.push(dx, dz);
  }
  for (let k = 0; k < segs; k++) idx.push(c, c + 1 + ((k + 1) % segs), c + 1 + k); // faces up
}

export function buildRivers(track: Track): RiverBuild | null {
  const sub: number[] = [];
  for (let i = 0; i < track.n; i += 10) sub.push(i);
  const near = (x: number, z: number) => sub.some((i) => (track.x[i] - x) ** 2 + (track.z[i] - z) ** 2 < NEAR * NEAR);
  const pos: number[] = [], flow: number[] = [], idx: number[] = [];
  for (const g of GORGES) {
    if (!g.pts.some(([x, z]) => near(x, z))) continue;
    // the centre line, stretched a rim's width past the head and a little past the end
    const p = g.pts.map(([x, z]) => new THREE.Vector2(x, z));
    const d0 = p[0].clone().sub(p[1]).normalize(), d1 = p[p.length - 1].clone().sub(p[p.length - 2]).normalize();
    p.unshift(p[0].clone().addScaledVector(d0, g.w * 1.1));
    p.push(p[p.length - 1].clone().addScaledVector(d1, g.w * 0.4));
    const curve = new THREE.SplineCurve(p);
    const length = curve.getLength();
    const rows = Math.ceil(length / 6);
    const half = g.w * 1.1;
    const base = pos.length / 3;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows;
      const c = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const along = t * length;
      for (const s of [-1, 1]) {
        // right of the downstream direction, in an x-east, z-south world
        pos.push(c.x - tan.y * half * s, g.water, c.y + tan.x * half * s);
        flow.push(half * s, along);
      }
    }
    for (let r = 0; r < rows; r++) {
      const a = base + r * 2, b = a + 2;
      idx.push(a, a + 1, b, a + 1, b + 1, b); // counter-clockwise seen from above
    }
  }
  for (const t of TARNS) if (near(t.x, t.z)) addTarn(t, pos, flow, idx);
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2));
  // the normal map needs uv coordinates to switch on; the shader uses aFlow instead
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(flow.map((v) => v * 0.05), 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mat = riverMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'river';
  mesh.receiveShadow = true;
  return { mesh, dispose: () => { geo.dispose(); mat.dispose(); } };
}
