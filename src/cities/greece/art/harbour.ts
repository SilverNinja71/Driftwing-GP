// Harbour shapes (CITY.md 8.2, LANDMARKS 5): bollards, net heaps, taverna tables, awnings, the fish
// market's stalls and the lighthouse, all in the one Greek material; and the kaikia extra: the 18
// fishing boats as two InstancedMeshes sharing one set of matrices (the hull, and the colour band
// whose white vertices take each boat's band colour), bobbing at sea level with no allocation per
// frame. No names, numbers, liveries or lettering on any boat.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { harbourFixed } from '../harbour';
import { ISLAND } from '../places';
import { Baker, CELL, type BakeOpts } from './geo';
import { greekMaterial, GR_U } from './material';
import { box, hash } from './orders';
import type { Shape } from './props';

// ---------------------------------------------------------------------------------------------
// Colours (LANDMARKS 6)
// ---------------------------------------------------------------------------------------------

const C = {
  whitewash: '#f4f1ea', shade: '#e6e1d6', blue: '#1f5fa8', blueDeep: '#173f78', timber: '#6b4a30',
  canvas: '#f3eee2', fadedBlue: '#9db6cf', iron: '#34332f', glass: '#2b3a4a', antifouling: '#7a2b23',
  stone: '#cdbd9f', ice: '#d9e4e6', fish: '#9aa6a8', net1: '#e07028', net2: '#e3b43a',
};
/** H1-H4: the kaikia's band colours, in turn. */
export const HULL_BANDS = ['#1f5fa8', '#d0a032', '#b23a2e', '#3f7d5a'];

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const geo = {
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0),
  cyl10: new THREE.CylinderGeometry(1, 1, 1, 10, 1, false).translate(0, 0.5, 0),
  cone10: new THREE.ConeGeometry(1, 1, 10, 1, true).translate(0, 0.5, 0),
  disc5: new THREE.CircleGeometry(1, 5).rotateX(-Math.PI / 2),
  ico: new THREE.IcosahedronGeometry(1, 0),
  oct: new THREE.OctahedronGeometry(1, 0),
  slab: new THREE.BoxGeometry(1, 1, 1),
};

/** Puts `g` at (x, y, z), scaled (sx, sy, sz), turned yaw `ry` (and tilted `rx` about x). */
function put(b: Baker, g: THREE.BufferGeometry, colour: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, o?: BakeOpts, ry = 0, rx = 0) {
  _e.set(rx, ry, 0, 'YXZ');
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
  b.add(g, colour, _m, o);
}

// ---------------------------------------------------------------------------------------------
// Shapes (built in the item's frame: origin at its base, +z its front)
// ---------------------------------------------------------------------------------------------

/** A cast-iron bollard: a post and a domed cap (15 tris). */
const bollard: Shape = (b) => {
  put(b, geo.cyl5, C.iron, 0, -0.3, 0, 0.17, 0.95, 0.17, { cell: CELL.METAL });
  put(b, geo.disc5, C.iron, 0, 0.65, 0, 0.24, 1, 0.24, { cell: CELL.METAL });
};

/** A heap of fishing net: a big orange or yellow lump and a small one of the other colour (28 tris). */
const nets: Shape = (b, it) => {
  const [a, c] = it.variant < 0.5 ? [C.net1, C.net2] : [C.net2, C.net1];
  put(b, geo.ico, a, 0, 0.18, 0, 0.95, 0.42, 0.75, { cell: CELL.WEAVE, uvScale: 0.6 }, it.variant * 6);
  put(b, geo.oct, c, 0.55, 0.1, 0.35, 0.45, 0.28, 0.4, { cell: CELL.WEAVE, uvScale: 0.6 }, it.variant * 3);
};

/** A taverna table: a white or blue-check cloth over a timber table, four blue chairs. */
const taverna: Shape = (b, it) => {
  const check = it.variant > 0.55;
  box(b, 0.12, 0.72, 0.12, 0, 0, 0, C.timber, { cell: CELL.GRAIN, noBottom: true });
  box(b, 0.95, 0.05, 0.95, 0, 0.72, 0, check ? '#5d86c0' : C.canvas, { cell: CELL.WEAVE, uvScale: check ? 0.25 : 1 });
  box(b, 1.0, 0.22, 1.0, 0, 0.52, 0, check ? '#5d86c0' : C.canvas, { cell: CELL.WEAVE, uvScale: check ? 0.25 : 1, noBottom: true });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + (it.variant - 0.5) * 0.4;
    const x = Math.sin(a) * 0.95, z = Math.cos(a) * 0.95;
    box(b, 0.42, 0.45, 0.42, x, 0, z, C.blue, { cell: CELL.PLANKS, noBottom: true }, a);
    box(b, 0.42, 0.5, 0.06, x + Math.sin(a) * 0.2, 0.45, z + Math.cos(a) * 0.2, C.blue, { cell: CELL.PLANKS, noBottom: true }, a);
  }
};

/** A canvas awning on four timber posts, its shade sloping down towards the road (2.6 m at the back). */
const awning: Shape = (b, it) => {
  const col = it.variant > 0.5 ? C.fadedBlue : C.canvas;
  const w = 3.9, d = 2.9;
  for (const [x, z, h] of [[-w / 2, -d / 2, 2.5], [w / 2, -d / 2, 2.5], [-w / 2, d / 2, 2.15], [w / 2, d / 2, 2.15]] as const) {
    box(b, 0.1, h, 0.1, x, -0.3, z, C.timber, { cell: CELL.GRAIN, noBottom: true });
  }
  // the canvas: a thin slab tilted down towards +z (the road), and a short valance at its front
  put(b, geo.slab, col, 0, 2.38, 0, w + 0.4, 0.04, d + 0.5, { cell: CELL.WEAVE, uvScale: 1.2 }, 0, 0.12);
  box(b, w + 0.4, 0.25, 0.03, 0, 1.92, d / 2 + 0.24, col, { cell: CELL.WEAVE, uvScale: 1.2 });
};

/** A fish-market stall: a counter of planks with an ice tray and the catch, a white canvas shade on
 *  posts (2.0 m at most, under the Quay ring's flight). */
const stall: Shape = (b, it) => {
  const w = 2.4, d = 1.2;
  box(b, w, 0.9, d, 0, -0.4, 0.3, it.variant > 0.5 ? C.blue : C.timber, { cell: CELL.PLANKS, noBottom: true });
  box(b, w - 0.2, 0.08, d - 0.2, 0, 0.5, 0.3, C.ice, { cell: CELL.FLAT });
  for (let k = 0; k < 5; k++) box(b, 0.32, 0.06, 0.1, -0.9 + k * 0.45, 0.58, 0.15 + (k % 2) * 0.3, C.fish, { cell: CELL.METAL }, 0.3 * (k - 2));
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) box(b, 0.08, 2.32, 0.08, x, -0.4, -0.35, C.timber, { cell: CELL.GRAIN, noBottom: true });
  put(b, geo.slab, C.canvas, 0, 1.92, 0.25, w + 0.5, 0.04, 2.0, { cell: CELL.WEAVE, uvScale: 1.2 }, 0, 0.1);
};

/** The lighthouse on the western headland: a whitewashed round tower with a gallery, a lantern room
 *  (lit at night) under a blue cap, and the keeper's house at its foot (14 m). */
const lighthouse: Shape = (b) => {
  const lit: [number, number] = [0, 0];
  put(b, geo.cyl10, C.whitewash, 0, -1.5, 0, 2.2, 11.5, 2.2, { cell: CELL.WHITEWASH, noBottom: true });
  put(b, geo.cyl10, C.shade, 0, 10.0, 0, 2.6, 0.3, 2.6, { cell: CELL.WHITEWASH });
  put(b, geo.cyl10, C.iron, 0, 10.3, 0, 2.5, 0.6, 2.5, { cell: CELL.METAL, noBottom: true });
  put(b, geo.cyl10, C.glass, 0, 10.3, 0, 1.4, 1.9, 1.4, { cell: CELL.WINDOW, uvScale: 0.5, lit, noBottom: true });
  put(b, geo.cone10, C.blue, 0, 12.2, 0, 1.6, 1.5, 1.6, { cell: CELL.DOME });
  box(b, 0.12, 0.4, 0.12, 0, 13.6, 0, C.iron, { cell: CELL.METAL, noBottom: true });
  // the keeper's house: a whitewashed cube with a blue door and a flat roof parapet
  box(b, 6, 4.4, 4.5, 0, -1.5, 5.0, C.whitewash, { cell: CELL.WHITEWASH, noBottom: true });
  box(b, 6.2, 0.3, 4.7, 0, 2.9, 5.0, C.shade, { cell: CELL.WHITEWASH });
  box(b, 1.0, 1.9, 0.08, 1.2, 0, 7.27, C.blue, { cell: CELL.PLANKS });
  box(b, 0.8, 0.8, 0.08, -1.5, 1.1, 7.27, C.blueDeep, { cell: CELL.WINDOW, lit: [0.3, 0] });
  box(b, 1.0, 1.6, 0.08, 0, 1.0, -2.25, C.blue, { cell: CELL.PLANKS }, 0);
};

export const HARBOUR_SHAPES: Record<string, Shape> = { bollard, nets, taverna, awning, stall, lighthouse };

// ---------------------------------------------------------------------------------------------
// The kaiki (port of lm/kit.ts kaiki(): 98 tris at LOD0)
// ---------------------------------------------------------------------------------------------

/** Plan of the hull at the gunwale (x across, z along: bow at -z), before the turn to local x. */
const PLAN: [number, number][] = [[0, -4.4], [1.0, -2.6], [1.25, 0], [1.0, 2.6], [0, 4.4], [-1.0, 2.6], [-1.25, 0], [-1.0, -2.6]];
/** Heights of the hull's strakes: keel, the antifouling line, the band's top, the gunwale. */
const KEEL = -0.5, WATERLINE = -0.1, BAND_TOP = 0.35, GUNWALE = 0.9;

/**
 * Bakes one kaiki in its own frame, bow along -x, stern along +x, the waterline at y 0: the hull
 * (antifouling, white topsides, the wheelhouse, the stem post and mast) into `hull`, and the band
 * strip and the wheelhouse roof in white into `band` (each boat's instance colour paints them).
 */
export function kaiki(hull: Baker, band: Baker): void {
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2); // the plan's -z (bow) to -x
  const ring = (y: number) => {
    const t = (y - KEEL) / (GUNWALE - KEEL), k = 0.5 + 0.5 * t;
    return PLAN.map(([x, z]) => {
      const sheer = 0.35 * (Math.abs(z) / 4.4) ** 2;
      return new THREE.Vector3(x * k, y + sheer * t, z).applyMatrix4(turn);
    });
  };
  const levels = [KEEL, WATERLINE, BAND_TOP, GUNWALE].map(ring);
  const colours = [C.antifouling, '#ffffff', C.whitewash];
  for (let l = 0; l < 3; l++) {
    const lo = levels[l], hi = levels[l + 1], into = l === 1 ? band : hull;
    const o: BakeOpts = { cell: l === 1 ? CELL.HULL : CELL.PLANKS, uvScale: 1.5 };
    for (let k = 0; k < PLAN.length; k++) {
      const j = (k + 1) % PLAN.length;
      // wound so each strake faces outwards
      into.tri(lo[k], hi[j], lo[j], colours[l], o);
      into.tri(lo[k], hi[k], hi[j], colours[l], o);
    }
  }
  // the deck: a fan from the gunwale's middle points
  const top = levels[3];
  for (let k = 1; k < PLAN.length - 1; k++) hull.tri(top[0], top[k + 1], top[k], '#c9b48a', { cell: CELL.PLANKS, uvScale: 1 });
  // the wheelhouse aft of amidships, its roof in the band colour
  const m = new THREE.Matrix4();
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  hull.add(unit, C.whitewash, m.compose(_v.set(1.0, 0.3, 0), _q.identity(), _s.set(1.7, 1.8, 1.6)), { cell: CELL.WHITEWASH, noBottom: true });
  band.add(unit, '#ffffff', m.compose(_v.set(1.0, 2.1, 0), _q.identity(), _s.set(1.9, 0.1, 1.8)), { cell: CELL.HULL, noBottom: true });
  unit.dispose();
  // the raked stem post at the bow and a short mast forward of the wheelhouse
  hull.add(geo.cyl6, C.timber, m.compose(_v.set(-4.25, 0.7, 0), _q.setFromAxisAngle(_s.set(0, 0, 1), 0.35), _s.set(0.07, 1.4, 0.07)), { cell: CELL.GRAIN });
  hull.add(geo.cyl6, C.timber, m.compose(_v.set(-0.8, 0.6, 0), _q.identity(), _s.set(0.06, 3.6, 0.06)), { cell: CELL.GRAIN });
}

// ---------------------------------------------------------------------------------------------
// The kaikia extra
// ---------------------------------------------------------------------------------------------

/** Bobbing: heave (m), pitch and roll (rad) amplitudes, and their rates (rad/s). */
export const BOB = { heave: 0.15, pitch: (2 * Math.PI) / 180, roll: (3 * Math.PI) / 180, wHeave: 1.1, wPitch: 0.83, wRoll: 0.97 };

const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(0, 0, 0, 'YZX');
const _bp = new THREE.Vector3(), _bs = new THREE.Vector3(1, 1, 1);

export function kaikia(track: Track, ctx: ExtrasContext): CityExtra {
  void ctx;
  const group = new THREE.Group();
  group.name = 'greece-kaikia';
  const spots = harbourFixed(track).filter((f) => f.kind === 'kaiki');
  const n = spots.length;
  const hb = new Baker(), bb = new Baker();
  kaiki(hb, bb);
  const mat = greekMaterial();
  const hullMesh = new THREE.InstancedMesh(hb.geometry(), mat, n);
  const bandMesh = new THREE.InstancedMesh(bb.geometry(), mat, n);
  hullMesh.name = 'greece-kaikia-hull';
  bandMesh.name = 'greece-kaikia-band';
  bandMesh.instanceMatrix = hullMesh.instanceMatrix; // one set of matrices for both
  const col = new THREE.Color();
  const phase = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    bandMesh.setColorAt(k, col.set(HULL_BANDS[k % HULL_BANDS.length]));
    phase[k * 3] = hash(k, 1) * 6.283; phase[k * 3 + 1] = hash(k, 2) * 6.283; phase[k * 3 + 2] = hash(k, 3) * 6.283;
  }
  const sea = ISLAND.seaLevel;
  const pose = (time: number) => {
    for (let k = 0; k < n; k++) {
      const s = spots[k];
      _be.set(BOB.roll * Math.sin(BOB.wRoll * time + phase[k * 3 + 2]), s.rot, BOB.pitch * Math.sin(BOB.wPitch * time + phase[k * 3 + 1]));
      _bm.compose(_bp.set(s.x, sea + BOB.heave * Math.sin(BOB.wHeave * time + phase[k * 3]), s.z), _bq.setFromEuler(_be), _bs);
      hullMesh.setMatrixAt(k, _bm);
    }
    hullMesh.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  for (const mesh of [hullMesh, bandMesh]) {
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    if (mesh.boundingSphere) mesh.boundingSphere.radius += 2;
    if (n) group.add(mesh);
  }
  return {
    object: group,
    update(time, atm) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      if (n) pose(time);
    },
    dispose() {
      hullMesh.geometry.dispose();
      bandMesh.geometry.dispose();
      hullMesh.dispose();
      bandMesh.dispose();
      group.clear();
    },
  };
}
