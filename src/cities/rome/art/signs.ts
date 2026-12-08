// Rome's shop and café signs (CITY.md 7.3, ATMOSPHERE 9.3 as changed): small panels over the shop
// doors of the palazzi along the road (furniture.ts `signs(track)`), each a pictogram and no
// lettering: a cup, a fork and knife, a cone, a loaf, a wine glass or a green cross, in the listed
// colours on a dark ground. The pictograms are canvas paths painted once into a strip; every panel
// is one merged mesh (one draw, no shadow), on Medium and up. They glow faintly by day and fully at
// night: update() sets the emissive intensity from the atmosphere's lights (no allocation).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { PICTOGRAMS, SIGN, signs, type SignSpot } from '../furniture';

/** the strip: one 128 px cell per pictogram, a plain white cell (the furniture's own texels: the
 *  signs ride in the furniture tiles' material) and one cell of the panel's frame colour */
export const STRIP = { cell: 128, cells: 8, whiteCell: 6, frameCell: 7 };
/** the panel's ground and its frame (dark, so only the pictogram reads at night) */
export const PANEL = { ground: '#1d1a17', frame: '#3a332c', rim: '#5a5048' };
/** emissive intensity by day and the extra at full lights */
// (the furniture tiles use the same two numbers)
export const SIGN_GLOW = { day: 0.35, night: 1.9 };

type G = CanvasRenderingContext2D;

/** One pictogram, centred in a cell of size s at the origin, in its colour: paths only. */
const DRAW: ((g: G, s: number) => void)[] = [
  // a cup on its saucer, with steam
  (g, s) => {
    g.beginPath();
    g.moveTo(s * 0.3, s * 0.42); g.lineTo(s * 0.62, s * 0.42); g.lineTo(s * 0.58, s * 0.7); g.lineTo(s * 0.34, s * 0.7); g.closePath();
    g.fill();
    g.lineWidth = s * 0.05;
    g.beginPath(); g.arc(s * 0.64, s * 0.52, s * 0.07, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.fillRect(s * 0.22, s * 0.73, s * 0.5, s * 0.05);
    g.lineWidth = s * 0.035;
    for (const x of [0.4, 0.52]) {
      g.beginPath(); g.moveTo(s * x, s * 0.36); g.quadraticCurveTo(s * (x - 0.05), s * 0.3, s * x, s * 0.24); g.quadraticCurveTo(s * (x + 0.05), s * 0.18, s * x, s * 0.13); g.stroke();
    }
  },
  // a fork and a knife, side by side
  (g, s) => {
    g.fillRect(s * 0.35, s * 0.45, s * 0.05, s * 0.38);
    for (const x of [0.29, 0.345, 0.4]) g.fillRect(s * x, s * 0.17, s * 0.035, s * 0.22);
    g.fillRect(s * 0.29, s * 0.37, s * 0.145, s * 0.08);
    g.beginPath();
    g.moveTo(s * 0.6, s * 0.17); g.quadraticCurveTo(s * 0.72, s * 0.3, s * 0.66, s * 0.5); g.lineTo(s * 0.6, s * 0.5); g.closePath();
    g.fill();
    g.fillRect(s * 0.6, s * 0.48, s * 0.05, s * 0.35);
  },
  // an ice-cream cone with two scoops
  (g, s) => {
    g.beginPath(); g.moveTo(s * 0.34, s * 0.5); g.lineTo(s * 0.66, s * 0.5); g.lineTo(s * 0.5, s * 0.88); g.closePath(); g.fill();
    g.beginPath(); g.arc(s * 0.5, s * 0.44, s * 0.16, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(s * 0.5, s * 0.26, s * 0.12, 0, Math.PI * 2); g.fill();
  },
  // a loaf with three scores
  (g, s) => {
    g.beginPath(); g.ellipse(s * 0.5, s * 0.55, s * 0.32, s * 0.18, 0, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = s * 0.04;
    for (const x of [0.38, 0.5, 0.62]) { g.beginPath(); g.moveTo(s * (x - 0.05), s * 0.47); g.lineTo(s * (x + 0.05), s * 0.6); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  },
  // a wine glass: bowl, stem and foot
  (g, s) => {
    g.beginPath(); g.moveTo(s * 0.34, s * 0.16); g.lineTo(s * 0.66, s * 0.16); g.quadraticCurveTo(s * 0.68, s * 0.5, s * 0.5, s * 0.52); g.quadraticCurveTo(s * 0.32, s * 0.5, s * 0.34, s * 0.16); g.fill();
    g.fillRect(s * 0.475, s * 0.5, s * 0.05, s * 0.28);
    g.fillRect(s * 0.36, s * 0.78, s * 0.28, s * 0.05);
  },
  // the green cross
  (g, s) => {
    g.fillRect(s * 0.4, s * 0.16, s * 0.2, s * 0.68);
    g.fillRect(s * 0.16, s * 0.4, s * 0.68, s * 0.2);
  },
];

/** Paint the strip: every cell a dark panel with a thin rim, a pictogram in its colour; the last
 *  cell plain frame colour (the panel's sides). No text calls anywhere. */
export function paintSigns(g: G) {
  const s = STRIP.cell;
  g.fillStyle = PANEL.frame;
  g.fillRect(0, 0, s * STRIP.cells, s);
  g.fillStyle = '#ffffff';
  g.fillRect(STRIP.whiteCell * s, 0, s, s);
  for (let i = 0; i < PICTOGRAMS.length; i++) {
    g.save();
    g.translate(i * s, 0);
    g.fillStyle = PANEL.rim;
    g.fillRect(4, 4, s - 8, s - 8);
    g.fillStyle = PANEL.ground;
    g.fillRect(9, 9, s - 18, s - 18);
    g.fillStyle = PICTOGRAMS[i].colour;
    g.strokeStyle = PICTOGRAMS[i].colour;
    g.lineCap = 'round';
    DRAW[i](g, s);
    g.restore();
  }
}

let strip: THREE.CanvasTexture | null = null;
export function stripTexture(): THREE.CanvasTexture {
  if (strip) return strip;
  const c = document.createElement('canvas');
  c.width = STRIP.cell * STRIP.cells;
  c.height = STRIP.cell;
  paintSigns(c.getContext('2d')!);
  strip = new THREE.CanvasTexture(c);
  strip.colorSpace = THREE.SRGBColorSpace;
  strip.anisotropy = 4;
  return strip;
}

/** Triangles per sign: the face (2) and the four edges and the back (10). */
export const SIGN_TRIS = 12;

/** The merged panels: per sign a thin box, its front mapped to its pictogram's cell and the rest
 *  to the frame cell. World space, non-indexed. */
export function signGeometry(spots: SignSpot[]): THREE.BufferGeometry {
  const n = spots.length * SIGN_TRIS * 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const W = STRIP.cell * STRIP.cells;
  const fu = (STRIP.frameCell + 0.5) / STRIP.cells, fv = 0.5;
  const hw = SIGN.w / 2, hh = SIGN.h / 2, t = 0.05;
  let o = 0;
  const put = (s: SignSpot, lx: number, ly: number, lz: number, nx: number, nz: number, ny: number, u: number, v: number) => {
    const c = Math.cos(s.rot), sn = Math.sin(s.rot);
    // the game's yaw: local +z turns to (sin rot, cos rot), local +x to (cos rot, -sin rot)
    pos[o * 3] = s.x + lx * c + lz * sn; pos[o * 3 + 1] = s.y + ly; pos[o * 3 + 2] = s.z - lx * sn + lz * c;
    nor[o * 3] = nx * c + nz * sn; nor[o * 3 + 1] = ny; nor[o * 3 + 2] = -nx * sn + nz * c;
    uv[o * 2] = u; uv[o * 2 + 1] = v;
    o++;
  };
  // a quad from four local corners (counter-clockwise seen from its normal)
  const quad = (s: SignSpot, p: number[][], nm: number[], uvs: number[][]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) put(s, p[i][0], p[i][1], p[i][2], nm[0], nm[2], nm[1], uvs[i][0], uvs[i][1]);
  };
  const pad = 4 / W;
  for (const s of spots) {
    const u0 = s.picture / STRIP.cells + pad, u1 = (s.picture + 1) / STRIP.cells - pad;
    const F = [[fu, fv], [fu, fv], [fu, fv], [fu, fv]];
    // the face at +z
    quad(s, [[-hw, -hh, t], [hw, -hh, t], [hw, hh, t], [-hw, hh, t]], [0, 0, 1], [[u0, 0.03], [u1, 0.03], [u1, 0.97], [u0, 0.97]]);
    quad(s, [[hw, -hh, -t], [-hw, -hh, -t], [-hw, hh, -t], [hw, hh, -t]], [0, 0, -1], F);
    quad(s, [[hw, -hh, t], [hw, -hh, -t], [hw, hh, -t], [hw, hh, t]], [1, 0, 0], F);
    quad(s, [[-hw, -hh, -t], [-hw, -hh, t], [-hw, hh, t], [-hw, hh, -t]], [-1, 0, 0], F);
    quad(s, [[-hw, hh, t], [hw, hh, t], [hw, hh, -t], [-hw, hh, -t]], [0, 1, 0], F);
    quad(s, [[-hw, -hh, -t], [hw, -hh, -t], [hw, -hh, t], [-hw, -hh, t]], [0, -1, 0], F);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

export interface SignsExtra extends CityExtra { mesh: THREE.Mesh; spots: SignSpot[] }

/** The signs as their own mesh (kept for the checks and tools). In the game they ride in the
 *  furniture tiles (art/props.ts), which saves their draw. */
export function signsMesh(track: Track, ctx: ExtrasContext): CityExtra[] {
  if ((ctx.preset?.name ?? 'medium') === 'low') return [];
  const spots = signs(track);
  if (!spots.length) return [];
  const tex = stripTexture();
  const material = new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: SIGN_GLOW.day, roughness: 0.6, metalness: 0,
  });
  material.name = 'romeSigns';
  const mesh = new THREE.Mesh(signGeometry(spots), material);
  mesh.name = 'rome-signs';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const out: SignsExtra = {
    object: mesh, mesh, spots,
    update(_time: number, atm: Atmosphere) { material.emissiveIntensity = SIGN_GLOW.day + SIGN_GLOW.night * atm.lights; },
    dispose() { mesh.geometry.dispose(); material.dispose(); },
  };
  return [out];
}

/** Rome's extras list keeps this name: no separate signs mesh any more (they are in the tiles). */
export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
