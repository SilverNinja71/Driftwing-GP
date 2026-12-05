// Landmarks and billboards (placed by propsLayout.ts). Each kind draws a simple stand-in made
// here from boxes and cylinders, and swaps to the Meshy model baked into public/models/ when
// there is one. Billboards carry the fal.ai pictures baked into public/art/, with the
// advertiser's name set in the game's own type on top, and light up after dark. The Gull
// Point lighthouse sweeps its beam at dusk and night; windmills turn and boats bob.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BRANDS, PROP_SIZE, type PropItem, type PropKind } from './propsLayout';
import { assetUrl } from '../core/assets';
import { canvasTexture } from '../render/textures';

type Colour = THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation);
interface Piece { geo: THREE.BufferGeometry; colour: Colour }

const tmpC = new THREE.Color();

/** Merge pieces into one geometry with a colour per triangle (picked at its centre). */
function merge(pieces: Piece[]): THREE.BufferGeometry {
  const geos = pieces.map(({ geo, colour }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (geo !== g) geo.dispose();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.clearGroups();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    for (let t = 0; t + 2 < p.count; t += 3) {
      const cx = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3;
      const cy = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
      const cz = (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
      tmpC.set(typeof colour === 'function' ? colour(cx, cy, cz) : colour);
      for (let k = 0; k < 3; k++) col.set([tmpC.r, tmpC.g, tmpC.b], (t + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
const cyl = (rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number) =>
  new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);

/** A gable roof: a triangular prism, its ridge along z (or along x when turned). */
function gable(w: number, h: number, len: number, x: number, y: number, z: number, turned = false) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2);
  if (turned) g.rotateY(Math.PI / 2);
  return g.translate(x, y, z);
}

/** The same surface seen from inside: winding and normals flipped (parasol undersides). */
function inside(g: THREE.BufferGeometry) {
  g.scale(1, 1, -1);
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

function lighthouse(): Piece[] {
  return [
    { geo: cyl(2.9, 3.1, 1.2, 20, 0, 0.6, 0), colour: '#b5aa96' },
    { geo: cyl(1.75, 2.35, 14, 24, 0, 8.2, 0), colour: '#f1ede4' },
    { geo: cyl(2.03, 2.1, 1.6, 24, 0, 9, 0), colour: '#c8402f' },
    { geo: cyl(2.4, 2.4, 0.3, 24, 0, 15.35, 0), colour: '#2f3438' },
    { geo: new THREE.TorusGeometry(2.35, 0.05, 4, 28).rotateX(Math.PI / 2).translate(0, 16.3, 0), colour: '#2f3438' },
    { geo: cyl(1.25, 1.25, 2, 12, 0, 16.5, 0), colour: '#fff1c4' },
    { geo: new THREE.ConeGeometry(1.6, 1.5, 16).translate(0, 18.25, 0), colour: '#b8382b' },
    { geo: cyl(0.06, 0.1, 1.2, 6, 0, 19.6, 0), colour: '#2f3438' },
    { geo: new THREE.SphereGeometry(0.18, 8, 6).translate(0, 20.3, 0), colour: '#2f3438' },
    // the keeper's house against the tower
    { geo: box(5.4, 3.4, 4.2, 3, 1.7, 0), colour: '#ece6da' },
    { geo: gable(4.6, 1.5, 5.8, 3, 3.4, 0, true), colour: '#b5583a' },
    { geo: box(1, 1.9, 0.1, 3.4, 0.95, 2.12), colour: '#4a3a2e' },
    { geo: box(0.9, 0.8, 0.1, 1.6, 2.1, 2.12), colour: '#2b3a4a' },
    { geo: box(0.9, 0.8, 0.1, 5.0, 2.1, 2.12), colour: '#2b3a4a' },
  ];
}

function chapel(): Piece[] {
  const vault = new THREE.CylinderGeometry(2.6, 2.6, 8.4, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  vault.scale(1, 0.55, 1).translate(0, 4.6, -0.6);
  return [
    { geo: box(5.2, 4.6, 8.4, 0, 2.3, -0.6), colour: '#f3efe6' },
    { geo: vault, colour: '#f6f3ec' },
    { geo: cyl(1.9, 1.9, 1.3, 20, 0, 6.1, -1.2), colour: '#f3efe6' },
    { geo: new THREE.SphereGeometry(2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 6.75, -1.2), colour: '#2f6fb8' },
    { geo: box(0.12, 1.1, 0.12, 0, 9.3, -1.2), colour: '#f6f3ec' },
    { geo: box(0.6, 0.12, 0.12, 0, 9.55, -1.2), colour: '#f6f3ec' },
    // bell tower at the front corner
    { geo: box(1.7, 6.8, 1.7, 2, 3.4, 3.4), colour: '#f3efe6' },
    { geo: box(0.8, 0.9, 1.72, 2, 5.6, 3.4), colour: '#3a3430' },
    { geo: box(1.72, 0.9, 0.8, 2, 5.6, 3.4), colour: '#3a3430' },
    { geo: new THREE.SphereGeometry(0.95, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(2, 6.8, 3.4), colour: '#2f6fb8' },
    { geo: box(1.2, 2.1, 0.12, -0.6, 1.05, 3.62), colour: '#5a3a26' },
    { geo: box(0.12, 0.9, 0.6, 2.62, 2.6, -2.4), colour: '#2f6fb8' },
    { geo: box(0.12, 0.9, 0.6, -2.62, 2.6, -2.4), colour: '#2f6fb8' },
    { geo: box(0.12, 0.9, 0.6, -2.62, 2.6, 0.8), colour: '#2f6fb8' },
  ];
}

/** A granite chapel for a mountain col: slate roof, a bell gable over the door. 136 triangles. */
function chapelAlpine(): Piece[] {
  const granite = '#9a958c', slate = '#3e4248', glass = '#2b3a4a', pale = '#d9d4c8';
  return [
    { geo: box(5.2, 4.6, 8.4, 0, 2.3, -0.6), colour: granite }, // the nave (the chapel's own walls)
    { geo: gable(6.2, 3.2, 9.2, 0, 4.6, -0.6), colour: slate }, // pitched roof with eaves
    { geo: box(2.2, 3.6, 0.6, 0, 7.4, 3.3), colour: granite }, // bell gable over the front
    { geo: box(0.9, 1.1, 0.62, 0, 8.2, 3.3), colour: '#2b2a28' }, // its bell opening
    { geo: gable(2.6, 0.7, 0.8, 0, 9.2, 3.3), colour: slate }, // its cap
    { geo: box(0.14, 1.0, 0.14, 0, 10.4, 3.3), colour: pale }, // cross
    { geo: box(0.55, 0.14, 0.14, 0, 10.6, 3.3), colour: pale },
    { geo: box(1.2, 2.1, 0.12, 0, 1.05, 3.62), colour: '#4a3426' }, // door
    { geo: box(0.12, 0.9, 0.6, 2.62, 2.6, -2.4), colour: glass }, // windows
    { geo: box(0.12, 0.9, 0.6, -2.62, 2.6, -2.4), colour: glass },
    { geo: box(0.12, 0.9, 0.6, 2.62, 2.6, 0.8), colour: glass },
    { geo: box(0.12, 0.9, 0.6, -2.62, 2.6, 0.8), colour: glass },
  ];
}

const MILL_HUB = new THREE.Vector3(0, 8.6, 2.9);

function windmill(): Piece[] {
  return [
    { geo: cyl(2.1, 2.6, 8.2, 20, 0, 4.1, 0), colour: (_x, y) => (y < 0.8 ? '#c9bea8' : '#e8dfcd') },
    { geo: new THREE.ConeGeometry(2.5, 3, 20).translate(0, 9.7, 0), colour: '#8b6a43' },
    { geo: new THREE.CylinderGeometry(0.22, 0.22, 1.4, 8).rotateX(Math.PI / 2).translate(0, 8.6, 2.3), colour: '#4b3a2a' },
    { geo: box(1, 1.9, 0.2, 0, 0.95, 2.45), colour: '#4b3a2a' },
    { geo: box(0.5, 0.7, 0.2, 0, 5.2, 2.2), colour: '#3a3430' },
  ];
}

/** Six spars with triangular cloth sails, in the xy plane, centred on the hub. */
function millSails(): THREE.BufferGeometry {
  const pieces: Piece[] = [];
  const pos: number[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    pieces.push({ geo: new THREE.BoxGeometry(4.4, 0.1, 0.1).translate(2.2, 0, 0).rotateZ(a), colour: '#4b3a2a' });
    const px = -dy, py = dx; // sail trails the spar
    const p0 = [dx * 0.9, dy * 0.9], p1 = [dx * 4.3, dy * 4.3], p2 = [dx * 4.0 + px * 1.5, dy * 4.0 + py * 1.5];
    pos.push(p0[0], p0[1], 0.05, p1[0], p1[1], 0.05, p2[0], p2[1], 0.05, p0[0], p0[1], 0.05, p2[0], p2[1], 0.05, p1[0], p1[1], 0.05);
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cloth.computeVertexNormals();
  pieces.push({ geo: cloth, colour: '#f4f0e6' });
  return merge(pieces);
}

function fishingBoat(): Piece[] {
  // top-view outline, bow towards +z (the shape's -y)
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-1.0, 3.6], [1.0, 3.6], [1.2, 1.0], [1.05, -1.6], [0, -3.8], [-1.05, -1.6], [-1.2, 1.0]];
  s.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  s.closePath();
  const hull = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
  const p = hull.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 1.3; // 0 keel .. 1 gunwale
    const k = 0.55 + 0.45 * t;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.4, p.getZ(i) * (0.88 + 0.12 * t));
  }
  hull.deleteAttribute('normal');
  hull.computeVertexNormals();
  return [
    { geo: hull, colour: (_x, y) => (y < -0.05 ? '#7a2b23' : y < 0.62 ? '#2d6aa8' : '#f2efe8') },
    { geo: box(1.9, 0.06, 6, 0, 0.88, 0.1), colour: '#9a7350' },
    { geo: box(1.5, 1.4, 1.6, 0, 1.6, -1.5), colour: '#f2efe8' },
    { geo: box(1.54, 0.42, 1.64, 0, 1.95, -1.5), colour: '#33414f' },
    { geo: box(1.7, 0.1, 1.8, 0, 2.35, -1.5), colour: '#a33a2c' },
    { geo: cyl(0.05, 0.06, 2.4, 6, 0, 2.6, 0.4), colour: '#5a4632' },
    { geo: box(0.25, 0.25, 0.25, 0, 3.0, -1.5), colour: '#e9b949' },
  ];
}

function marketStall(): Piece[] {
  const pieces: Piece[] = [
    { geo: box(2.8, 0.85, 1.3, 0, 0.425, 0), colour: '#8a6446' },
    { geo: box(0.08, 2.2, 0.08, -1.35, 1.1, 0.62), colour: '#6b4f38' },
    { geo: box(0.08, 2.2, 0.08, 1.35, 1.1, 0.62), colour: '#6b4f38' },
    { geo: box(0.08, 2.75, 0.08, -1.35, 1.375, -0.62), colour: '#6b4f38' },
    { geo: box(0.08, 2.75, 0.08, 1.35, 1.375, -0.62), colour: '#6b4f38' },
  ];
  for (let k = 0; k < 3; k++) {
    const x = -0.9 + k * 0.9;
    pieces.push({ geo: box(0.75, 0.3, 0.55, x, 1.0, 0.1), colour: '#a57c55' });
    pieces.push({ geo: new THREE.IcosahedronGeometry(0.3, 0).scale(1.1, 0.55, 0.85).translate(x, 1.18, 0.1), colour: k === 1 ? '#f08a24' : '#f2c230' });
  }
  for (let k = 0; k < 6; k++) {
    pieces.push({ geo: box(0.47, 0.04, 1.75, -1.175 + k * 0.47, 2.5, 0.05, 0, 0.3), colour: k % 2 ? '#f7f3e8' : '#f5c542' });
  }
  return pieces;
}

function cafeTable(): Piece[] {
  const pieces: Piece[] = [
    { geo: cyl(0.45, 0.45, 0.04, 16, 0, 0.74, 0), colour: '#efece6' },
    { geo: cyl(0.04, 0.04, 0.72, 6, 0, 0.36, 0), colour: '#2b2b2e' },
    { geo: cyl(0.25, 0.27, 0.03, 12, 0, 0.015, 0), colour: '#2b2b2e' },
    { geo: cyl(0.025, 0.025, 2.2, 6, 0, 1.1, 0), colour: '#d9d2c0' },
    { geo: new THREE.ConeGeometry(1.2, 0.45, 12, 1, true).translate(0, 2.12, 0), colour: '#efe4c8' },
    { geo: inside(new THREE.ConeGeometry(1.2, 0.45, 12, 1, true).translate(0, 2.12, 0)), colour: '#d8ccae' },
  ];
  for (const sx of [-1, 1]) {
    pieces.push({ geo: box(0.42, 0.04, 0.42, sx * 0.78, 0.46, 0), colour: '#2b2b2e' });
    pieces.push({ geo: box(0.04, 0.48, 0.42, sx * 0.98, 0.72, 0), colour: '#2b2b2e' });
    pieces.push({ geo: box(0.36, 0.44, 0.36, sx * 0.78, 0.22, 0), colour: '#2b2b2e' });
  }
  return pieces;
}

function beachUmbrella(): Piece[] {
  const stripes = (x: number, _y: number, z: number) => (Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 8) % 2 ? '#f6f2e8' : '#1f9e9a');
  const canopy = new THREE.ConeGeometry(1.5, 0.5, 16, 1, true).translate(0, 2.3, 0);
  const under = inside(new THREE.ConeGeometry(1.5, 0.5, 16, 1, true).translate(0, 2.3, 0));
  return [
    { geo: cyl(0.035, 0.035, 2.4, 6, 0, 1.2, 0), colour: '#e8e2d4' },
    { geo: canopy, colour: stripes },
    { geo: under, colour: stripes },
    { geo: box(0.6, 0.06, 1.5, -0.8, 0.32, 0.5, 0, -0.35), colour: '#1f9e9a' },
    { geo: box(0.6, 0.06, 1.5, 0.8, 0.32, 0.5, 0, -0.35), colour: '#f6f2e8' },
    { geo: box(0.66, 0.3, 0.06, -0.8, 0.15, 1.1), colour: '#8a6446' },
    { geo: box(0.66, 0.3, 0.06, 0.8, 0.15, 1.1), colour: '#8a6446' },
  ];
}

const BB = { w: 8, h: 4, y: 5.2 };

function billboardFrame(): Piece[] {
  return [
    { geo: box(0.28, 3.1, 0.28, -2.6, 1.55, -0.12), colour: '#5b6068' },
    { geo: box(0.28, 3.1, 0.28, 2.6, 1.55, -0.12), colour: '#5b6068' },
    { geo: box(5.6, 0.15, 0.15, 0, 2.1, -0.3), colour: '#5b6068' },
    { geo: box(8.4, 4.4, 0.22, 0, BB.y, -0.12), colour: '#3a3d42' },
    { geo: box(8.4, 0.2, 0.08, 0, BB.y + 2.1, 0.03), colour: '#e8e4da' },
    { geo: box(8.4, 0.2, 0.08, 0, BB.y - 2.1, 0.03), colour: '#e8e4da' },
    { geo: box(0.2, 4.4, 0.08, -4.1, BB.y, 0.03), colour: '#e8e4da' },
    { geo: box(0.2, 4.4, 0.08, 4.1, BB.y, 0.03), colour: '#e8e4da' },
    { geo: box(0.06, 0.06, 0.7, -2.5, BB.y + 2.32, 0.3), colour: '#2b2e33' },
    { geo: box(0.06, 0.06, 0.7, 2.5, BB.y + 2.32, 0.3), colour: '#2b2e33' },
    { geo: box(0.4, 0.14, 0.22, -2.5, BB.y + 2.32, 0.68), colour: '#2b2e33' },
    { geo: box(0.4, 0.14, 0.22, 2.5, BB.y + 2.32, 0.68), colour: '#2b2e33' },
  ];
}

const STAND_INS: Record<PropKind, () => Piece[]> = {
  billboard: billboardFrame,
  lighthouse,
  chapel,
  chapel_alpine: chapelAlpine, // always this one: it isn't in MODEL_KINDS, so no baked model replaces it
  windmill,
  fishing_boat: fishingBoat,
  market_stall: marketStall,
  cafe_table: cafeTable,
  beach_umbrella: beachUmbrella,
};

/** Kinds Meshy may replace (billboards stay drawn: their pictures come from fal.ai). */
const MODEL_KINDS: PropKind[] = ['lighthouse', 'chapel', 'windmill', 'fishing_boat', 'market_stall', 'cafe_table', 'beach_umbrella'];

// Baked files load once per session and are shared by every route that uses them.
const modelCache = new Map<string, Promise<GLTF>>();
const imageCache = new Map<string, Promise<HTMLImageElement>>();
let loaderPromise: Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader> | null = null;

function loadModel(url: string) {
  let p = modelCache.get(url);
  if (!p) {
    loaderPromise ??= import('three/examples/jsm/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
    p = loaderPromise.then((l) => l.loadAsync(url));
    modelCache.set(url, p);
  }
  return p;
}

function loadImage(url: string) {
  let p = imageCache.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`couldn't load ${url}`));
      img.src = url;
    });
    imageCache.set(url, p);
  }
  return p;
}

const FONT = "'Barlow Condensed', 'Arial Narrow', Impact, sans-serif";

/** A billboard face: the picture (or a drawn stand-in) with the advertiser's name on it. */
function drawBillboard(g: CanvasRenderingContext2D, brand: (typeof BRANDS)[number], img: HTMLImageElement | null) {
  const W = g.canvas.width, H = g.canvas.height;
  if (img) {
    const k = Math.max(W / img.width, H / img.height);
    g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  } else {
    g.fillStyle = brand.panel;
    g.fillRect(0, 0, W, H);
    // a bold sunburst so the board reads from a distance
    g.save();
    g.translate(W * 0.8, H * 0.55);
    g.globalAlpha = 0.18;
    g.fillStyle = brand.ink;
    for (let k = 0; k < 12; k++) {
      g.rotate(Math.PI / 6);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(W, -60); g.lineTo(W, 60); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    g.beginPath(); g.arc(0, 0, H * 0.24, 0, Math.PI * 2); g.fillStyle = brand.ink; g.globalAlpha = 0.3; g.fill();
    g.restore();
  }
  // the name band along the bottom, in the game's type
  const band = H * 0.3;
  g.fillStyle = img ? 'rgba(10, 14, 22, 0.62)' : 'rgba(0, 0, 0, 0.12)';
  g.fillRect(0, H - band, W, band);
  g.fillStyle = img ? '#ffffff' : brand.ink;
  g.textBaseline = 'alphabetic';
  g.font = `italic 800 ${Math.round(band * 0.56)}px ${FONT}`;
  g.fillText(brand.name, W * 0.04, H - band * 0.38, W * 0.92);
  g.font = `600 ${Math.round(band * 0.22)}px ${FONT}`;
  g.globalAlpha = 0.85;
  g.fillText(brand.line.toUpperCase(), W * 0.045, H - band * 0.1, W * 0.9);
  g.globalAlpha = 1;
}

interface Layer { mesh: THREE.InstancedMesh; local: THREE.Matrix4; standIn: boolean }

export interface PropsBuild {
  group: THREE.Group;
  /** Per frame: animation, and how lit the night is (0 day .. 1 night). */
  update(time: number, lights: number): void;
  setShadows(on: boolean): void;
  /** Swap in the baked Meshy models and fal pictures that exist. Safe to call once, any time. */
  loadBaked(): Promise<void>;
  dispose(): void;
}

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  const owned: { dispose(): void }[] = [material];
  let disposed = false;
  const layers = new Map<PropKind, Layer[]>();
  const byKind = new Map<PropKind, PropItem[]>();
  for (const it of items) {
    let l = byKind.get(it.kind);
    if (!l) byKind.set(it.kind, (l = []));
    l.push(it);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const place = (it: PropItem, out: THREE.Matrix4) => out.compose(pos.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), one);

  const addLayer = (kind: PropKind, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], local: THREE.Matrix4, standIn: boolean) => {
    const list = byKind.get(kind)!;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => mesh.setMatrixAt(i, place(it, m).multiply(local)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.name = `${kind}${standIn ? '' : '-model'}`;
    group.add(mesh);
    let l = layers.get(kind);
    if (!l) layers.set(kind, (l = []));
    l.push({ mesh, local, standIn });
    return mesh;
  };

  for (const kind of byKind.keys()) {
    const geo = merge(STAND_INS[kind]());
    owned.push(geo);
    addLayer(kind, geo, material, new THREE.Matrix4(), true);
  }

  // windmill sails turn on their hub
  let sails: THREE.InstancedMesh | null = null;
  const mills = byKind.get('windmill') ?? [];
  if (mills.length) {
    const geo = millSails();
    owned.push(geo);
    sails = new THREE.InstancedMesh(geo, material, mills.length);
    sails.castShadow = shadows;
    sails.name = 'windmill-sails';
    group.add(sails);
  }

  // billboard faces, one material per advertiser so each can carry its picture
  const boards = byKind.get('billboard') ?? [];
  const faces: { brand: number; tex: THREE.CanvasTexture; mat: THREE.MeshStandardMaterial; img: HTMLImageElement | null }[] = [];
  const redraw = (f: (typeof faces)[number]) => {
    drawBillboard((f.tex.image as HTMLCanvasElement).getContext('2d')!, BRANDS[f.brand], f.img);
    f.tex.needsUpdate = true;
  };
  if (boards.length) {
    const plane = new THREE.PlaneGeometry(BB.w, BB.h).translate(0, BB.y, 0.006);
    owned.push(plane);
    const used = [...new Set(boards.map((b) => b.variant))];
    for (const brand of used) {
      const tex = canvasTexture(1024, 512, (g) => drawBillboard(g, BRANDS[brand], null));
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
      owned.push(tex, mat);
      const mine = boards.filter((b) => b.variant === brand);
      const mesh = new THREE.InstancedMesh(plane, mat, mine.length);
      mine.forEach((it, i) => mesh.setMatrixAt(i, place(it, m)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = true;
      mesh.name = `billboard-face-${BRANDS[brand].picture}`;
      group.add(mesh);
      faces.push({ brand, tex, mat, img: null });
    }
    // the names are set in the game's own type: draw them again once it has loaded
    void document.fonts?.load(`italic 800 40px ${FONT}`).then(() => { if (!disposed) faces.forEach(redraw); }, () => undefined);
  }

  // the lighthouse lamp and its sweeping beams, shown from dusk
  const beams: { pivot: THREE.Group; glow: THREE.Mesh }[] = [];
  const houses = byKind.get('lighthouse') ?? [];
  let beamMat: THREE.MeshBasicMaterial | null = null, glowMat: THREE.MeshBasicMaterial | null = null;
  if (houses.length) {
    const len = 130;
    const cone = new THREE.ConeGeometry(5.5, len, 20, 1, true).translate(0, -len / 2, 0).rotateZ(Math.PI / 2);
    const p = cone.getAttribute('position') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const f = Math.pow(1 - THREE.MathUtils.clamp(p.getX(i) / len, 0, 1), 2.4);
      col.set([f, f * 0.93, f * 0.75], i * 3);
    }
    cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // light adds to the scene, so fog would only add more haze: the fade is in the colours
    beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    glowMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sphere = new THREE.SphereGeometry(1.6, 16, 10);
    owned.push(cone, sphere, beamMat, glowMat);
    for (const h of houses) {
      const pivot = new THREE.Group();
      pivot.position.set(h.x, h.y + 16.6, h.z);
      const a = new THREE.Mesh(cone, beamMat), b = new THREE.Mesh(cone, beamMat);
      b.rotation.y = Math.PI;
      a.frustumCulled = b.frustumCulled = false;
      pivot.add(a, b);
      const glow = new THREE.Mesh(sphere, glowMat);
      glow.position.copy(pivot.position);
      group.add(pivot, glow);
      beams.push({ pivot, glow });
    }
  }

  const hubM = new THREE.Matrix4().makeTranslation(MILL_HUB.x, MILL_HUB.y, MILL_HUB.z);
  const spin = new THREE.Matrix4(), bob = new THREE.Matrix4();
  const boats = byKind.get('fishing_boat') ?? [];

  const build: PropsBuild = {
    group,
    update(time, lights) {
      if (sails) {
        mills.forEach((it, i) => {
          spin.makeRotationZ(time * 0.55 + it.variant * 6);
          sails!.setMatrixAt(i, place(it, m).multiply(hubM).multiply(spin));
        });
        sails.instanceMatrix.needsUpdate = true;
        if (time === 0 || !sails.boundingSphere) sails.computeBoundingSphere();
      }
      if (boats.length) {
        for (const layer of layers.get('fishing_boat') ?? []) {
          boats.forEach((it, i) => {
            const ph = it.variant * 40;
            e.set(Math.sin(time * 0.9 + ph) * 0.035, it.rot, Math.sin(time * 1.15 + ph * 1.3) * 0.05, 'YXZ');
            bob.compose(pos.set(it.x, it.y + Math.sin(time * 1.3 + ph) * 0.07, it.z), q.setFromEuler(e), one);
            layer.mesh.setMatrixAt(i, bob.multiply(layer.local));
          });
          layer.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      for (const f of faces) f.mat.emissiveIntensity = 0.5 * lights;
      if (beamMat && glowMat) {
        const on = THREE.MathUtils.smoothstep(lights, 0.15, 0.7);
        beamMat.opacity = 0.07 * on;
        glowMat.opacity = 0.85 * on;
        for (const b of beams) {
          b.pivot.visible = b.glow.visible = on > 0.01;
          b.pivot.rotation.y = time * 0.6;
        }
      }
    },
    setShadows(on) {
      shadows = on;
      for (const l of layers.values()) for (const layer of l) layer.mesh.castShadow = on;
      if (sails) sails.castShadow = on;
    },
    async loadBaked() {
      const jobs: Promise<void>[] = [];
      for (const f of faces) {
        const url = assetUrl('art', BRANDS[f.brand].picture);
        if (!url) continue;
        jobs.push(loadImage(url).then((img) => {
          if (disposed) return;
          f.img = img;
          redraw(f);
        }, () => undefined));
      }
      for (const kind of MODEL_KINDS) {
        if (!byKind.has(kind)) continue;
        const url = assetUrl('models', kind);
        if (!url) continue;
        jobs.push(loadModel(url).then((gltf) => {
          if (!disposed) useModel(kind, gltf.scene);
        }, (err) => console.warn(`Driftwing GP: the ${kind} model didn't load, so the drawn one stays.`, err)));
      }
      await Promise.all(jobs);
    },
    dispose() {
      disposed = true;
      for (const l of layers.values()) for (const layer of l) layer.mesh.dispose();
      sails?.dispose();
      owned.forEach((o) => o.dispose());
      group.clear();
    },
  };

  /** Fit a Meshy model inside the kind's footprint and height, standing on the ground. */
  function useModel(kind: PropKind, root: THREE.Object3D) {
    const spec = PROP_SIZE[kind];
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    if (bounds.isEmpty()) return;
    const c = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
    const half = Math.hypot(Math.max(c.x - bounds.min.x, bounds.max.x - c.x), Math.max(c.z - bounds.min.z, bounds.max.z - c.z));
    const s = Math.min(spec.height / Math.max(size.y, 1e-3), spec.radius / Math.max(half, 1e-3));
    const norm = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -bounds.min.y, -c.z));
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    if (!meshes.length) return;
    for (const mesh of meshes) addLayer(kind, mesh.geometry, mesh.material, norm.clone().multiply(mesh.matrixWorld), false);
    for (const layer of layers.get(kind)!) if (layer.standIn) layer.mesh.visible = false;
    if (kind === 'windmill' && sails) sails.visible = false; // the model brings its own sails
    if (kind === 'lighthouse') for (const b of beams) {
      // the lamp sits near the top of whatever shape the model has
      const top = size.y * s;
      b.pivot.position.y = b.glow.position.y = b.pivot.position.y - 16.6 + top * 0.8;
    }
  }

  build.update(0, 0);
  return build;
}
