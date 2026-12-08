// The tarn's ice sheet (CITY.md 4.4, ATMOSPHERE 4.2): the west half of the tarn frozen, a flat mesh
// at y 112.04 inside the bowl ellipse where x < -200 + 18 sin(0.02 z) + 10 noise(x, z, 0.03), so its
// edge is ragged with open water east of it and in the bay. Base #cfe6ee, roughness 0.22, a 512²
// canvas crack atlas (dark turquoise cracks, white pressure ridges, never lettering) and a 2.5 m rim
// of white rime along the open-water edge. One draw, about 600 triangles. Also the tarn's water
// (land.waters' one body: the engine draws no city water, so the city does, as Japan's koi pond):
// the shared Water on the outline of the bowl and its bay, one draw. The meltwater strip is Tier 2.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { mulberry32 } from '../../../core/rng';
import { noise, TARN_WATER } from '../land';
import { Water } from '../../../render/water';
import { TARN } from '../places';
import { CAVE_VIEW } from '../tunnel';

/** The sheet's height: 4 cm over the water. */
export const ICE_Y = TARN.water + 0.04;
/** The rime rim's width along the open-water edge (m). */
export const RIME = 2.5;
/** Rows of the sheet along z. */
const ROWS = 100;
/** Metres the crack atlas covers before it repeats. */
const ATLAS_M = 48;

/** The open-water edge's x at a given z (the ice lies west of it). */
export function iceEdgeX(z: number): number {
  let x = -200 + 18 * Math.sin(z * 0.02);
  for (let k = 0; k < 4; k++) x = -200 + 18 * Math.sin(z * 0.02) + 10 * noise(x, z, 0.03);
  return x;
}

/** Whether (x, z) is on the ice (inside the bowl ellipse and west of the edge). */
export function onIce(x: number, z: number): boolean {
  if (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) >= 1) return false;
  return x < -200 + 18 * Math.sin(z * 0.02) + 10 * noise(x, z, 0.03);
}

const lin = (hex: string) => new THREE.Color(hex);
const BASE = lin('#cfe6ee'), RIM = lin('#e8f1f5');

/** The sheet's geometry: per row along z, the bowl's west shore, the middle, the rime's inner line
 *  and the open-water edge (vertex colours carry the rime; the atlas is mapped in world metres). */
export function iceSheetGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  // the rim's colour as a multiplier over the atlas's base colour
  const rim = [RIM.r / BASE.r, RIM.g / BASE.g, RIM.b / BASE.b];
  for (let r = 0; r <= ROWS; r++) {
    // rows bunch toward the ellipse's ends, where its width changes fastest
    const t = -Math.cos((r / ROWS) * Math.PI);
    const z = TARN.z + t * TARN.rz * 0.999;
    const half = TARN.rx * Math.sqrt(Math.max(0, 1 - ((z - TARN.z) / TARN.rz) ** 2));
    const xl = TARN.x - half, xr = TARN.x + half;
    const xe = Math.max(xl, Math.min(xr, iceEdgeX(z)));
    const xi = Math.max(xl, xe - RIME);
    const xs = [xl, (xl + xi) / 2, xi, xe];
    for (let k = 0; k < 4; k++) {
      pos.push(xs[k], ICE_Y, z);
      uv.push(xs[k] / ATLAS_M, z / ATLAS_M);
      // the shore end of a row whose edge is the ellipse itself gets no rime
      const open = xe < xr - 0.5;
      const c = k === 3 && open ? rim : [1, 1, 1];
      col.push(c[0], c[1], c[2]);
    }
    if (r > 0) {
      const a = (r - 1) * 4, b = r * 4;
      for (let k = 0; k < 3; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); // facing up
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = new Float32Array(pos.length);
  for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** The crack atlas: the base colour, dark turquoise cracks and white pressure ridges (512²). */
function crackAtlas(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  if (!g) return null;
  const rnd = mulberry32(4242);
  g.fillStyle = '#cfe6ee';
  g.fillRect(0, 0, S, S);
  // soft mottling: frozen snow drifts
  for (let i = 0; i < 90; i++) {
    const x = rnd() * S, y = rnd() * S, r = 10 + rnd() * 40;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd() < 0.5 ? '242,248,251' : '176,214,228';
    grad.addColorStop(0, `rgba(${c},0.35)`);
    grad.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grad;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  }
  // a wandering line, drawn at the nine wrap offsets so the atlas tiles
  const walk = (x: number, y: number, a: number, steps: number, step: number, wobble: number) => {
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < steps; i++) {
      a += (rnd() - 0.5) * wobble;
      x += Math.cos(a) * step; y += Math.sin(a) * step;
      pts.push([x, y]);
    }
    return pts;
  };
  const stroke = (pts: [number, number][]) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath();
      g.moveTo(pts[0][0] + ox, pts[0][1] + oy);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + ox, pts[i][1] + oy);
      g.stroke();
    }
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  // pressure ridges: broad soft white seams
  for (let i = 0; i < 5; i++) {
    const pts = walk(rnd() * S, rnd() * S, rnd() * Math.PI * 2, 40, 9, 0.5);
    g.strokeStyle = 'rgba(242,248,251,0.55)'; g.lineWidth = 9; stroke(pts);
    g.strokeStyle = 'rgba(242,248,251,0.9)'; g.lineWidth = 3; stroke(pts);
  }
  // cracks: long thin dark turquoise lines with short branches
  for (let i = 0; i < 14; i++) {
    const pts = walk(rnd() * S, rnd() * S, rnd() * Math.PI * 2, 30 + Math.floor(rnd() * 30), 7, 0.9);
    g.strokeStyle = 'rgba(63,159,184,0.35)'; g.lineWidth = 3.2; stroke(pts);
    g.strokeStyle = 'rgba(63,159,184,0.95)'; g.lineWidth = 1.2; stroke(pts);
    for (let b = 0; b < 3; b++) {
      const [bx, by] = pts[Math.floor(rnd() * pts.length)];
      const br = walk(bx, by, rnd() * Math.PI * 2, 6 + Math.floor(rnd() * 8), 5, 1.2);
      g.strokeStyle = 'rgba(63,159,184,0.8)'; g.lineWidth = 0.9; stroke(br);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** The outline of the tarn's two lobes (the bowl and its bay) as a fan round a point inside both:
 *  the union of two ellipses that share a point is star-shaped about it. */
export function tarnOutline(n = 128): [number, number][] {
  const cx = -120, cz = -950, E = TARN_WATER.ellipses!;
  const inside = (x: number, z: number) => E.some((e) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 < 1);
  const out: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let lo = 0, hi = 400;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (inside(cx + dx * m, cz + dz * m)) lo = m; else hi = m; }
    out.push([cx + dx * lo, cz + dz * lo]);
  }
  return out;
}

/** The tarn's water on its outline (pushed 1.5 m out, under the banks), or null in Node. */
function tarnWater(): Water | null {
  if (typeof document === 'undefined') return null;
  const cx = -120, cz = -950;
  const pts = tarnOutline().map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return new THREE.Vector2(x + ((x - cx) / d) * 1.5, -(z + ((z - cz) / d) * 1.5)); });
  const shape = new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
  const water = new Water({ colour: TARN_WATER.colour, ripple: TARN_WATER.calm }, shape);
  water.mesh.position.y = TARN_WATER.level;
  water.mesh.name = 'everest-tarn';
  return water;
}

/** The tarn's water and its ice sheet, built for every route (the tarn shows from both). */
export function waterExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const out: CityExtra[] = [];
  const water = tarnWater();
  if (water) {
    out.push({
      object: water.mesh,
      update() { water.mesh.visible = !CAVE_VIEW.hideOutside; },
      dispose() { water.dispose(); },
    });
  }
  const map = crackAtlas();
  const mat = new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : BASE, map, vertexColors: true, roughness: 0.22, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  const geo = iceSheetGeometry();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'everest-ice';
  mesh.receiveShadow = ctx.shadows;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  out.push({
    object: mesh,
    update() { mesh.visible = !CAVE_VIEW.hideOutside; },
    setShadows(on) { mesh.receiveShadow = on; },
    dispose() { geo.dispose(); mat.dispose(); map?.dispose(); },
  });
  return out;
}
