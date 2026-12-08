// The start/finish gantry: two pylons and a signed beam over the road, with three pods of start
// lights that count the race down (one red pod per beat, then all green on GO).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from './track';
import { canvasTexture } from '../render/textures';
import { cityOf } from '../cities';

const FONT = "'Barlow Condensed', 'Arial Narrow', Impact, sans-serif";

/** Clear height under the beam (a city may raise it with CityKit.gantry.clear), the beam's size, and
 *  the start-light pods hung below it. */
export const CLEAR = 5.8;
const BEAM_H = 1.9, BEAM_D = 1.1, PYLON = 1.0;
const POD_W = 0.95, POD_H = 1.5, POD_D = 0.5, POD_GAP = 1.35, LAMP_R = 0.29;

export type GantryKind = 'line' | 'start' | 'finish';

/** A vertical cylinder that blocks a replay camera's view (see tvCams.ts). */
export interface GantryBand { x: number; z: number; r: number; y0: number; y1: number }

export interface Gantry {
  holder: THREE.Group;
  /** what blocks a replay camera's view: the pylons, and the beam a piece at a time */
  bands: GantryBand[];
  /** the start lights, null on a finish gantry */
  lamps: THREE.MeshBasicMaterial[] | null;
  materials: THREE.Material[];
  textures: THREE.Texture[];
  redraw(): void;
}

/** One face of the beam: ink, a chequered band along each edge, a title, and amber slashes. */
function drawSign(g: CanvasRenderingContext2D, w: number, h: number, title: string, accent: string) {
  g.fillStyle = '#0e1116';
  g.fillRect(0, 0, w, h);
  const sq = Math.round(h / 14);
  for (const y0 of [0, h - sq * 2]) {
    for (let x = 0; x * sq < w; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#f4f1ea' : '#15171b';
      g.fillRect(x * sq, y0 + y * sq, sq, sq);
    }
  }
  // amber rules inside the chequers
  const rule = Math.max(2, Math.round(h * 0.025));
  g.fillStyle = '#ffb020';
  g.fillRect(0, sq * 2, w, rule);
  g.fillRect(0, h - sq * 2 - rule, w, rule);
  g.font = `italic 800 ${Math.round(h * 0.6)}px ${FONT}`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const words = title.split(' ');
  const last = words.length > 1 && accent ? words.pop()! : '';
  const head = words.join(' ');
  const gap = last ? h * 0.18 : 0;
  const wHead = g.measureText(head).width, wLast = last ? g.measureText(last).width : 0;
  const total = wHead + gap + wLast;
  const x0 = w / 2 - total / 2;
  g.fillStyle = '#f4f1ea';
  g.fillText(head, x0, h / 2 + h * 0.03);
  if (last) {
    g.fillStyle = accent;
    g.fillText(last, x0 + wHead + gap, h / 2 + h * 0.03);
  }
  // three slanted slashes either side of the title
  g.fillStyle = '#ffb020';
  const y0 = sq * 2 + rule + h * 0.1, y1 = h - sq * 2 - rule - h * 0.1, slant = (y1 - y0) * 0.35, sw = h * 0.11;
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = side < 0 ? x0 - h * 0.45 - k * h * 0.26 : x0 + total + h * 0.3 + k * h * 0.26;
    g.globalAlpha = 1 - k * 0.28;
    g.beginPath();
    g.moveTo(x + slant, y0);
    g.lineTo(x + slant + sw, y0);
    g.lineTo(x + sw, y1);
    g.lineTo(x, y1);
    g.closePath();
    g.fill();
  }
  g.globalAlpha = 1;
}

function placed(geo: THREE.BufferGeometry, x: number, y: number, z: number, rotY: number) {
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1)));
  return geo;
}

/** The clear height under a city's gantry beams: its kit's `gantry.clear`, or CLEAR. */
export function gantryClear(city: string): number {
  return cityOf(city).kit.gantry?.clear ?? CLEAR;
}

/** Build the gantry across road sample li. Its front (lights, main title) faces the cars arriving. */
export function buildGantry(track: Track, li: number, kind: GantryKind, metal: THREE.Material, routeName: string): Gantry {
  const holder = new THREE.Group();
  holder.name = `gantry-${kind}`;
  const c = track.pointAt(li);
  const heading = c.heading;
  const tx = Math.sin(heading), tz = Math.cos(heading);
  const reach = track.wallOffset(li) + 1.6;
  const left = track.pointAt(li, -reach), right = track.pointAt(li, reach);
  const bottom = Math.max(c.y, left.y, right.y) + gantryClear(track.def.city);
  const top = bottom + BEAM_H;
  const len = reach * 2 + PYLON;
  const bands: GantryBand[] = [];

  // the steel: pylons on footings, the beam, and the light pods' housings, as one mesh
  const steel: THREE.BufferGeometry[] = [];
  for (const p of [left, right]) {
    const ground = Math.min(p.y, track.terrainHeight(p.x, p.z, li)) - 0.4;
    steel.push(placed(new THREE.BoxGeometry(PYLON, top + 0.25 - ground, PYLON), p.x, (top + 0.25 + ground) / 2, p.z, heading));
    steel.push(placed(new THREE.BoxGeometry(PYLON + 0.5, 0.5, PYLON + 0.5), p.x, ground + 0.6, p.z, heading));
    bands.push({ x: p.x, z: p.z, r: PYLON * 0.75, y0: ground - 0.2, y1: top + 0.4 });
  }
  steel.push(placed(new THREE.BoxGeometry(len, BEAM_H, BEAM_D), c.x, (bottom + top) / 2, c.z, heading));
  const pods = kind === 'finish' ? [] : [-1, 0, 1];
  for (const k of pods) {
    const o = k * POD_GAP;
    const px = c.x + track.rx[track.idx(li)] * o, pz = c.z + track.rz[track.idx(li)] * o;
    steel.push(placed(new THREE.BoxGeometry(POD_W, POD_H, POD_D), px, bottom - POD_H / 2 - 0.06, pz, heading));
    // the hanger
    steel.push(placed(new THREE.BoxGeometry(0.12, 0.12, 0.12), px, bottom - 0.03, pz, heading));
  }
  const steelGeo = mergeGeometries(steel)!;
  steel.forEach((g) => g.dispose());
  const steelMesh = new THREE.Mesh(steelGeo, metal);
  steelMesh.castShadow = true;
  steelMesh.receiveShadow = true;
  holder.add(steelMesh);
  for (let s = -reach; s <= reach; s += 2) {
    const p = track.pointAt(li, s);
    bands.push({ x: p.x, z: p.z, r: 1.1, y0: bottom - (pods.length ? POD_H + 0.3 : 0.3), y1: top + 0.3 });
  }

  // the two sign faces
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const faceW = len - 0.3, faceH = BEAM_H - 0.2;
  const texH = 192, texW = Math.min(4096, Math.round(texH * (faceW / faceH)));
  const titles = kind === 'finish' ? ['FINISH', 'DRIFTWING GP'] : ['DRIFTWING GP', routeName.toUpperCase()];
  const faces: { tex: THREE.CanvasTexture; title: string; accent: string }[] = [];
  titles.forEach((title, f) => {
    const accent = title === 'DRIFTWING GP' ? '#ffb020' : '';
    const tex = canvasTexture(texW, texH, (g) => drawSign(g, texW, texH, title, accent));
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.45, metalness: 0.1 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(faceW, faceH), mat);
    // face 0 looks back at the arriving cars, face 1 down the road ahead
    const back = f === 0 ? -1 : 1;
    plane.position.set(c.x + tx * back * (BEAM_D / 2 + 0.012), (bottom + top) / 2, c.z + tz * back * (BEAM_D / 2 + 0.012));
    plane.rotation.y = f === 0 ? heading + Math.PI : heading;
    plane.receiveShadow = true;
    holder.add(plane);
    materials.push(mat);
    textures.push(tex);
    faces.push({ tex, title, accent });
  });

  // light strips down the pylons' inner faces: amber, brightest after dark
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x2a1a05, emissive: 0xffb020, emissiveIntensity: 0.9, roughness: 0.4 });
  materials.push(stripMat);
  const strips: THREE.BufferGeometry[] = [];
  for (const [p, side] of [[left, -1], [right, 1]] as const) {
    const ground = Math.min(p.y, track.terrainHeight(p.x, p.z, li));
    const h = top - ground - 1.6;
    const k = track.idx(li);
    // on the pylon's face towards the road (a plane faces its +z; turning by a faces (sin a, cos a))
    const nx = -track.rx[k] * side, nz = -track.rz[k] * side;
    const ix = p.x + nx * (PYLON / 2 + 0.02), iz = p.z + nz * (PYLON / 2 + 0.02);
    strips.push(placed(new THREE.PlaneGeometry(0.16, h), ix, ground + 1.1 + h / 2, iz, Math.atan2(nx, nz)));
  }
  const stripMesh = new THREE.Mesh(mergeGeometries(strips)!, stripMat);
  strips.forEach((g) => g.dispose());
  holder.add(stripMesh);

  // the lamps: two per pod, facing the grid
  let lamps: THREE.MeshBasicMaterial[] | null = null;
  if (pods.length) {
    lamps = [];
    const k = track.idx(li);
    for (const o of pods) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      lamps.push(mat);
      materials.push(mat);
      const discs: THREE.BufferGeometry[] = [];
      const px = c.x + track.rx[k] * o * POD_GAP - tx * (POD_D / 2 + 0.015);
      const pz = c.z + track.rz[k] * o * POD_GAP - tz * (POD_D / 2 + 0.015);
      for (const dy of [-0.36, 0.36]) {
        discs.push(placed(new THREE.CircleGeometry(LAMP_R, 20), px, bottom - POD_H / 2 - 0.06 + dy, pz, heading + Math.PI));
      }
      const m = new THREE.Mesh(mergeGeometries(discs)!, mat);
      discs.forEach((g) => g.dispose());
      holder.add(m);
    }
  }

  return {
    holder, bands, lamps, materials, textures,
    redraw() {
      for (const f of faces) {
        const g = (f.tex.image as HTMLCanvasElement).getContext('2d')!;
        drawSign(g, texW, texH, f.title, f.accent);
        f.tex.needsUpdate = true;
      }
    },
  };
}

const RED = new THREE.Color(1.9, 0.015, 0.05), GREEN = new THREE.Color(0.02, 1.6, 0.3), OFF = new THREE.Color(0.06, 0.012, 0.01);

/** The start lights for a race clock t (negative during the countdown, which is -countdown):
 *  one more red pod on each beat of 3-2-1, all green from GO, dark again two seconds in. */
export function setStartLights(lamps: THREE.MeshBasicMaterial[], t: number) {
  const beat = Math.ceil(-t - 0.2);
  let green = 0;
  if (beat <= 0) green = t < 2 ? 1 : Math.max(0, 1 - (t - 2) / 0.6);
  lamps.forEach((m, i) => {
    if (green > 0) m.color.copy(OFF).lerp(GREEN, green);
    else if (beat >= 1 && beat <= 3 && i < 4 - beat) m.color.copy(RED); // the countdown only: dark once the green fades
    else m.color.copy(OFF);
  });
}
