// The canopy shell (CITY.md section 10, ATMOSPHERE.md 3.5): one heightfield of treetops over the
// whole valley and plateau, 140 m and more from either road, so the forest beyond the near trees is
// an unbroken green sea that the emergent kapoks stand out of. One draw; it takes shadows and casts
// none. Its crown atlas is painted on the first Amazon call, never at import.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { createSceneryMaterial } from '../../../world/scenery';
import { smoothstep, lerp } from '../../../core/math';
import { mulberry32 } from '../../../core/rng';
import { amazonHeight, canopyTop, zoneAt } from '../terrain';
import { roadDist } from '../trees';

/** The shell's extent and its edges (m from the nearer road's centre line). */
export const SHELL = { x0: -1700, x1: 2100, z0: -3200, z1: 1100, grid: 36, lowGrid: 72, hole: 110, full: 140, tile: 60, nearHole: 62, nearFull: 100 };

/** The hole's and the skirt's edges at (x, z): in the dry forest (terra firme and várzea) the skirt
 *  comes in to 62-100 m as a green wall behind the near trunks, so the forest never reads as a park
 *  with sky between its trunks (the review's fix); elsewhere 110-140 m. */
export function shellEdges(x: number, z: number, h = amazonHeight(x, z), near = true): [number, number] {
  const zn = zoneAt(x, z, h);
  return near && (zn === 'terra' || zn === 'varzea') ? [SHELL.nearHole, SHELL.nearFull] : [SHELL.hole, SHELL.full];
}

/** The shell's height at a vertex, or null where it has a hole (near a road, open ground, the
 *  escarpment's face where the canopy is under 10 m). `near` false keeps the far edges everywhere
 *  (Low's 72 m grid is too coarse for the near wall: it reads as slabs). */
export function shellHeight(x: number, z: number, near = true): number | null {
  const d = roadDist(x, z);
  if (d < SHELL.nearHole) return null;
  const h = amazonHeight(x, z);
  const [hole, full] = shellEdges(x, z, h, near);
  if (d < hole) return null;
  const top = canopyTop(x, z);
  if (top <= 0) return null;
  if (top - h < 10) return null;
  if (d >= full) return top - 1.5;
  return lerp(h + 3, top - 1.5, smoothstep(hole, full, d));
}

/** The shell's geometry on a grid (36 m, 72 m on Low): quads with a corner in the shell; corners in a
 *  hole drop to the ground + 3 m, so no gap shows at the edge. */
export function shellGeometry(grid: number): THREE.BufferGeometry {
  const nx = Math.ceil((SHELL.x1 - SHELL.x0) / grid) + 1, nz = Math.ceil((SHELL.z1 - SHELL.z0) / grid) + 1;
  const ys = new Float32Array(nx * nz), ok = new Uint8Array(nx * nz);
  const tint = new Float32Array(nx * nz * 3);
  const c = new THREE.Color(), wet = new THREE.Color('#4a6a30').multiplyScalar(1 / 0.42);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = SHELL.x0 + i * grid, z = SHELL.z0 + j * grid, k = j * nx + i;
    const y = shellHeight(x, z, grid <= SHELL.grid);
    const h = amazonHeight(x, z);
    ok[k] = y === null ? 0 : 1;
    ys[k] = y ?? Math.max(h, -1) + 3;
    // older, darker terra firme; lighter, wetter flooded forest; a slow patchwork over it all
    const zone = zoneAt(x, z, h);
    const patchy = 0.94 + 0.12 * (0.5 + 0.5 * Math.sin(x * 0.0071 + Math.sin(z * 0.0053) * 2.1) * Math.cos(z * 0.0063 - x * 0.0021));
    if (zone === 'flooded') c.setRGB(1, 1, 1).lerp(wet, 0.35).multiplyScalar(1.06 * patchy);
    else c.setScalar((zone === 'terra' ? 0.92 : 1) * patchy);
    // the skirt's foot is the shaded understory: darker low down
    if (y !== null) c.multiplyScalar(lerp(0.55, 1, smoothstep(h + 3, h + 22, y)));
    tint[k * 3] = c.r; tint[k * 3 + 1] = c.g; tint[k * 3 + 2] = c.b;
  }
  const pos: number[] = [], col: number[] = [], uv: number[] = [];
  const put = (i: number, j: number) => {
    const k = j * nx + i, x = SHELL.x0 + i * grid, z = SHELL.z0 + j * grid;
    pos.push(x, ys[k], z);
    col.push(tint[k * 3], tint[k * 3 + 1], tint[k * 3 + 2]);
    uv.push(x / SHELL.tile, z / SHELL.tile);
  };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i;
    if (!(ok[a] | ok[a + 1] | ok[a + nx] | ok[a + nx + 1])) continue;
    // counter-clockwise from above, so the faces look up
    put(i, j); put(i, j + 1); put(i + 1, j);
    put(i + 1, j); put(i, j + 1); put(i + 1, j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

let atlas: HTMLCanvasElement | null = null;
/** Crown greens (inner, rim): old dark terra firme, olive, blue-green, a young yellow-green. */
const GREENS: [string, string][] = [
  ['#4a7531', '#1e3a19'], ['#3f6a2c', '#1a3216'], ['#557d36', '#23401c'], ['#3d6844', '#18321c'],
  ['#62843a', '#2a441c'], ['#35582a', '#142812'], ['#4d6f30', '#203517'],
];
/** The crown atlas: a 512 px tile of crowns seen from above, wrapping at its edges. Many small
 *  crowns (about 2-7 m across on a 60 m tile), each a cluster of leafy clumps in one of seven greens
 *  with its own sunlit side, over dark gaps; one small flowering crown, muted. Big flat discs read as
 *  polka dots on the near skirt (M3). */
function crownAtlas(): HTMLCanvasElement {
  if (atlas) return atlas;
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#0e1a0b';
  g.fillRect(0, 0, S, S);
  const rng = mulberry32(5150);
  const crowns: [number, number, number, number][] = [];
  for (let k = 0; k < 300; k++) crowns.push([rng() * S, rng() * S, 9 + rng() * rng() * 22, Math.floor(rng() * GREENS.length)]);
  // big crowns first, so the small ones sit on top
  crowns.sort((a, b) => b[2] - a[2]);
  const blob = (x: number, y: number, r: number, inner: string, rim: string) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const px = x + ox, py = y + oy;
      if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
      const grad = g.createRadialGradient(px - r * 0.25, py - r * 0.3, r * 0.1, px, py, r);
      grad.addColorStop(0, inner);
      grad.addColorStop(1, rim);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    }
  };
  crowns.forEach(([cx, cy, r, gi], n) => {
    let [inner, rim] = GREENS[gi];
    // one small flowering crown (a muted ipê yellow) on the whole tile
    if (n === 200) { inner = '#a89a3a'; rim = '#4f4a1c'; r = Math.min(r, 12); }
    // a shadowed base, then four to six leafy clumps over it
    blob(cx, cy, r, rim, '#0e1a0b');
    const clumps = 4 + Math.floor(rng() * 3);
    for (let c = 0; c < clumps; c++) {
      const a = rng() * Math.PI * 2, d = r * (0.2 + rng() * 0.4), cr = r * (0.38 + rng() * 0.22);
      blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, cr, inner, rim);
    }
  });
  atlas = cv;
  return cv;
}

/** The canopy shell as an extra: one mesh, the scenery material with the crown atlas. */
export function shell(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const low = ctx.preset.name === 'low';
  const geo = shellGeometry(low ? SHELL.lowGrid : SHELL.grid);
  const tex = new THREE.CanvasTexture(crownAtlas());
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = low ? 1 : 4;
  const mat = createSceneryMaterial();
  mat.map = tex;
  mat.roughness = 0.85;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'amazon-canopy-shell';
  mesh.receiveShadow = ctx.shadows;
  mesh.castShadow = false;
  mesh.frustumCulled = false; // it surrounds the camera: always in view
  return [{
    object: mesh,
    setShadows(on: boolean) { mesh.receiveShadow = on; mat.needsUpdate = true; },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  }];
}
