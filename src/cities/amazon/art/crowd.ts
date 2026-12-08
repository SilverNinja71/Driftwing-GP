// The visible crowds (CITY.md 9.2): about 104 figures on the stands and the banks, so what you hear
// is what you see. One instanced draw for the bodies and one for the banners. The figures wear the
// hammock palette, white and straw (no club colours, crests or kits); the banners are plain cloth in
// chevrons and stripes (no lettering: the painter only fills shapes). They bounce on the world's
// clock, harder when the camera (standing in for a car) is within 60 m, and the cheering ones raise
// their arms. Low shows half of them; only High and up cast shadows.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { worldUniforms } from '../../../world/terrainMesh';
import { crowdFigures, hashN } from '../riverside';
import { COL } from './river';

const SHIRTS = [...COL.hammock, '#f2efe6', '#d8c08a', '#f2efe6'];
const SKINS = ['#8a5a3c', '#6b4429', '#b07a52', '#a06a48', '#5a3a26', '#c08a62'];
const TROUSERS = '#3a342c';

/** The banners' patterns, one row each of a 64 × 320 canvas (the last row the pole's wood). */
const PATTERNS: [string, string, 'chevron' | 'stripe'][] = [
  ['#d8302a', '#f2c230', 'chevron'],
  ['#2a5ad0', '#f0c030', 'stripe'],
  ['#2e9a6a', '#f2efe6', 'chevron'],
  ['#c84a9a', '#e8b72e', 'stripe'],
];

/** The banners' cloth: chevrons and stripes only. Painted on the first Amazon race, never at import. */
export function paintBanners(g: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'fill'>) {
  PATTERNS.forEach(([a, b, kind], row) => {
    const y0 = row * 64;
    g.fillStyle = a; g.fillRect(0, y0, 64, 64);
    g.fillStyle = b;
    if (kind === 'stripe') for (let k = 0; k < 4; k++) g.fillRect(0, y0 + 4 + k * 16, 64, 7);
    else for (let k = 0; k < 3; k++) {
      const y = y0 + 6 + k * 20;
      g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 12); g.lineTo(64, y); g.lineTo(64, y + 7); g.lineTo(32, y + 19); g.lineTo(0, y + 7); g.closePath(); g.fill();
    }
  });
  g.fillStyle = '#5e4a36'; g.fillRect(0, 256, 64, 64);
}

/** A box's triangles with a per-vertex tint kind (0 own colour, 1 shirt, 2 skin) and arm side. */
function box(out: Parts, w: number, h: number, d: number, x: number, y: number, z: number, colour: string, tint: number, arm = 0) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
  out.geos.push(g);
  const n = g.getAttribute('position').count;
  const c = new THREE.Color(colour);
  for (let i = 0; i < n; i++) { out.col.push(c.r, c.g, c.b); out.tint.push(tint); out.arm.push(arm); }
}
interface Parts { geos: THREE.BufferGeometry[]; col: number[]; tint: number[]; arm: number[] }

/** One figure, 1.75 m, feet at the origin, facing +z: legs, torso, head, hair and two arms that
 *  hang from the shoulders (the shader swings them up to cheer). 72 triangles. */
function figureGeometry() {
  const p: Parts = { geos: [], col: [], tint: [], arm: [] };
  box(p, 0.34, 0.82, 0.22, 0, 0.41, 0, TROUSERS, 0);
  box(p, 0.44, 0.6, 0.26, 0, 1.12, 0, '#ffffff', 1);
  box(p, 0.2, 0.24, 0.22, 0, 1.56, 0.01, '#ffffff', 2);
  box(p, 0.22, 0.08, 0.24, 0, 1.71, -0.01, '#2a2018', 0);
  for (const s of [-1, 1]) {
    box(p, 0.1, 0.36, 0.12, s * 0.28, 1.2, 0, '#ffffff', 1, s);
    box(p, 0.09, 0.2, 0.1, s * 0.28, 0.92, 0, '#ffffff', 2, s);
  }
  return finish(p);
}

/** A banner on a pole, held in the right hand: the pole from 1.0 m to 3.4 m, the cloth hanging from
 *  its top on the outer side. uv: the cloth spans 0..1, the pole sits in the wood row. */
function bannerGeometry() {
  const pole = new THREE.BoxGeometry(0.05, 2.4, 0.05).translate(0.36, 2.2, 0.1).toNonIndexed();
  const cloth = new THREE.PlaneGeometry(1.0, 0.7, 4, 1).translate(0.36 + 0.52, 3.0, 0.1).toNonIndexed();
  const back = cloth.clone();
  // the back face, wound the other way, so the cloth shows from both sides in one pass
  const bp = back.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i += 3) {
    const x = bp.getX(i + 1), y = bp.getY(i + 1), z = bp.getZ(i + 1);
    bp.setXYZ(i + 1, bp.getX(i + 2), bp.getY(i + 2), bp.getZ(i + 2)); bp.setXYZ(i + 2, x, y, z);
    const bu = back.getAttribute('uv') as THREE.BufferAttribute;
    const u = bu.getX(i + 1), v = bu.getY(i + 1);
    bu.setXY(i + 1, bu.getX(i + 2), bu.getY(i + 2)); bu.setXY(i + 2, u, v);
  }
  back.computeVertexNormals();
  const parts = [pole, cloth, back];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], clothA: number[] = [];
  parts.forEach((g, k) => {
    const a = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(k === 0 ? 0.5 : u.getX(i), k === 0 ? 0.5 : u.getY(i));
      clothA.push(k === 0 ? 0 : 1);
    }
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aCloth', new THREE.Float32BufferAttribute(clothA, 1));
  return g;
}

function finish(p: Parts) {
  const pos: number[] = [], nor: number[] = [];
  for (const g of p.geos) {
    const a = g.getAttribute('position'), n = g.getAttribute('normal');
    for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
  g.setAttribute('aTint', new THREE.Float32BufferAttribute(p.tint, 1));
  g.setAttribute('aArm', new THREE.Float32BufferAttribute(p.arm, 1));
  return g;
}

/** The shared bounce: `aCheer.x` is the figure's phase, `.y` 1 for one who raises its arms. */
const BOUNCE = `
  vec3 crowdAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float crowdNear = 1.0 - smoothstep(40.0, 60.0, distance(crowdAt, cameraPosition));
  float crowdBeat = uTime * (4.2 + aCheer.x * 2.0) + aCheer.x * 40.0;
  float crowdUp = abs(sin(crowdBeat)) * mix(0.03, 0.2, crowdNear);`;

/** Instanced figures and their banners on every group of the route. */
export function crowd(track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = ctx.preset.name === 'low';
  const figs = crowdFigures(track, low);
  if (!figs.length) return [];
  const n = figs.length;
  const geo = figureGeometry();
  const shirt = new Float32Array(n * 3), skin = new Float32Array(n * 3), cheer = new Float32Array(n * 2);
  const holders: number[] = [];
  const c = new THREE.Color();
  figs.forEach((f, i) => {
    const h = hashN(f.x * 0.37, f.z * 0.53);
    c.set(SHIRTS[Math.floor(h * SHIRTS.length) % SHIRTS.length]).toArray(shirt, i * 3);
    c.set(SKINS[Math.floor(hashN(i, h) * SKINS.length) % SKINS.length]).toArray(skin, i * 3);
    cheer[i * 2] = hashN(h, 3.3);
    const holds = i % 5 === 2;
    cheer[i * 2 + 1] = !holds && hashN(h, 7.7) > 0.45 ? 1 : 0;
    if (holds) holders.push(i);
  });
  geo.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 3));
  geo.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
  geo.setAttribute('aCheer', new THREE.InstancedBufferAttribute(cheer, 2));

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  mat.name = 'amz-crowd';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aTint;\nattribute float aArm;\nattribute vec3 aShirt;\nattribute vec3 aSkin;\nattribute vec2 aCheer;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n  vColor.rgb = aTint < 0.5 ? vColor.rgb : (aTint < 1.5 ? aShirt : aSkin);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${BOUNCE}
  if (aArm != 0.0) {
    // swing the arm about its shoulder: hanging, or up over the head and waving
    float up = aCheer.y * (2.5 + 0.35 * sin(crowdBeat * 0.5)) + (1.0 - aCheer.y) * 0.12;
    float a = aArm * up;
    vec2 d = transformed.xy - vec2(aArm * 0.28, 1.4);
    transformed.xy = vec2(aArm * 0.28, 1.4) + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
  }
  transformed.y += crowdUp;`);
  };
  mat.customProgramCacheKey = () => 'amz-crowd';

  const bodies = new THREE.InstancedMesh(geo, mat, n);
  bodies.name = 'amz-crowd';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  const scale = new THREE.Vector3();
  figs.forEach((f, i) => {
    const s = 0.92 + 0.14 * hashN(f.z, f.x);
    q.setFromAxisAngle(up, f.rot + (hashN(i, 2.2) - 0.5) * 0.5);
    bodies.setMatrixAt(i, m.compose(at.set(f.x, f.y, f.z), q, scale.set(s, s, s)));
  });
  bodies.instanceMatrix.needsUpdate = true;
  bodies.computeBoundingSphere();
  const shadowsOk = ctx.preset.name === 'high' || ctx.preset.name === 'ultra';
  bodies.castShadow = ctx.shadows && shadowsOk;
  bodies.receiveShadow = ctx.shadows;

  // the banners, held by one figure in five
  const doc = (globalThis as { document?: Document }).document;
  let tex: THREE.Texture;
  if (doc) {
    const canvas = doc.createElement('canvas');
    canvas.width = 64; canvas.height = 320;
    paintBanners(canvas.getContext('2d')!);
    tex = new THREE.CanvasTexture(canvas);
  } else {
    // no canvas (Node tests): one white texel
    tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.needsUpdate = true;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  const bGeo = bannerGeometry();
  const bn = Math.max(1, holders.length);
  const pat = new Float32Array(bn), bCheer = new Float32Array(bn * 2);
  holders.forEach((i, k) => { pat[k] = k % PATTERNS.length; bCheer[k * 2] = cheer[i * 2]; });
  bGeo.setAttribute('aPat', new THREE.InstancedBufferAttribute(pat, 1));
  bGeo.setAttribute('aCheer', new THREE.InstancedBufferAttribute(bCheer, 2));
  const bMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  bMat.name = 'amz-banners';
  bMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aCloth;\nattribute float aPat;\nattribute vec2 aCheer;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = aCloth > 0.5 ? vec2(uv.x, (uv.y + 4.0 - aPat) / 5.0) : vec2(0.5, 0.1);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${BOUNCE}
  float flutter = aCloth * (transformed.x - 0.36) * 0.25 * sin(uTime * 3.1 + aCheer.x * 9.0 + transformed.x * 3.0);
  transformed.z += flutter;
  transformed.y += crowdUp;`);
  };
  bMat.customProgramCacheKey = () => 'amz-banners';
  const banners = new THREE.InstancedMesh(bGeo, bMat, bn);
  banners.name = 'amz-banners';
  holders.forEach((i, k) => { bodies.getMatrixAt(i, m); banners.setMatrixAt(k, m); });
  banners.count = holders.length;
  banners.instanceMatrix.needsUpdate = true;
  banners.computeBoundingSphere();
  banners.castShadow = false;
  banners.receiveShadow = ctx.shadows;

  const object = new THREE.Group();
  object.name = 'amz-crowds';
  object.add(bodies);
  if (holders.length) object.add(banners);
  return [{
    object,
    setShadows(on) { bodies.castShadow = on && shadowsOk; bodies.receiveShadow = on; banners.receiveShadow = on; },
    dispose() {
      geo.dispose(); mat.dispose(); bGeo.dispose(); bMat.dispose(); tex.dispose();
      bodies.dispose(); banners.dispose();
      object.clear();
    },
  }];
}
