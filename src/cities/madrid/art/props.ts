// Madrid's props (P4): the street lamps, bollards, benches, bins and planters, kiosks, metro mouths
// and bus shelters, the GP pennants, the tribunas, the twelve crowd groups, and the boulevard's
// plane trees and fountain basins. Everything is instanced: one InstancedMesh per shape family
// (Madrid's instanced materials collapse the variants an instance doesn't use), so the whole
// furniture is ten draws (and up to three shadow casters: shadow-only copies holding just the
// lamps, tribunas and trees in reach of the sun's shadow box, see shadowReach.ts). Each draw holds
// only the instances within the scenery distance of the camera (view.ts). The lanterns are one
// instanced glow mesh (one box per lantern, lit with the night); the crowd figures are cards in one
// M_CROWD draw with the material's cheering bounce. No lettering anywhere: the metro disc carries
// a plain train-front shape, the posters and pennants colour blocks and the game's wing.
// Kinds in checks.ts's CHECK_KINDS are drawn by the district meshes and never here; nor are the
// fabric's churches (art/blocks.ts draws them).

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import { CHECK_KINDS } from '../checks';
import { figureOffsets, TRIBUNA, tribunaTier } from '../furniture';
import { createKit, type MadridKit, type MatId, type Paint } from './core';
import { CELL_A, CELL_C, CELL_D } from './atlas';
import { CROWD, GLOW, MAT, M_CITY_I, M_CROWD_I, M_GLOW_I } from './materials';
import { madridColour, madridTree } from './trees';
import { createSceneryMaterial, SCENERY_SHADOW_LAYER } from '../../../world/scenery';
import { ShadowReach, findSun } from './shadowReach';
import { madridView } from './view';

const FLAT = CELL_A.FLAT;
const iron = (tint: string): Paint => ({ cls: MAT.IRON, cell: FLAT, tint });
const flat = (tint: string, cls: number = MAT.STUCCO): Paint => ({ cls, cell: FLAT, tint });
const v = (p: Paint, variant: number): Paint => ({ ...p, variant });

/** A four-sided pyramid (lantern roofs, planter shrubs): 4 triangles, base on y = 0. */
function pyramid(r: number, h: number) {
  const a = [[r, r], [-r, r], [-r, -r], [r, -r]];
  const pos: number[] = [];
  for (let k = 0; k < 4; k++) {
    const [x0, z0] = a[k], [x1, z1] = a[(k + 1) % 4];
    pos.push(x0, 0, z0, x1, 0, z1, 0, h, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** A card w x h facing +z, from x 0 to w (so the atlas cell isn't wrapped) and y 0 to h. */
const card = (w: number, h: number) => new THREE.PlaneGeometry(w, h).translate(w / 2, h / 2, 0);
/** A disc of `seg` triangles in the xy plane facing +z (or -z). */
function disc(r: number, seg: number, back = false) {
  const pos: number[] = [];
  for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
    const p0 = [Math.cos(a0) * r, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, Math.sin(a1) * r];
    if (back) pos.push(0, 0, 0, p1[0], p1[1], 0, p0[0], p0[1], 0);
    else pos.push(0, 0, 0, p0[0], p0[1], 0, p1[0], p1[1], 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

// ---------------------------------------------------------------------------------------------
// the shapes (local frame: base at y 0, the front (+z) facing the road)

const BACULO = '#2e3b33', VILLA = '#1c1c1c';

/** Báculo Paseo: a 9 m dark green pole with a 0.6 m bracket and its head towards the road. */
function baculo(k: MadridKit) {
  k.cylinder(0.13, 0.2, 0.7, 6, iron(BACULO), [0, 0, 0], true);
  k.cylinder(0.06, 0.1, 8.4, 6, iron(BACULO), [0, 0.6, 0], true);
  k.box(0.06, 0.06, 0.42, iron(BACULO), [0, 8.78, 0.2]);
  k.box(0.3, 0.16, 0.4, iron(BACULO), [0, 8.62, 0.4]);
}

/** Farol Villa: a 5.5 m cast-iron post with three lanterns, one on top and two on a cross-arm. */
function villa(k: MadridKit) {
  k.cylinder(0.2, 0.28, 0.9, 6, iron(VILLA), [0, 0, 0], true);
  k.cylinder(0.065, 0.1, 3.9, 6, iron(VILLA), [0, 0.9, 0], true);
  k.box(1.4, 0.07, 0.07, iron(VILLA), [0, 4.12, 0]);
  for (const [x, y] of [[0, 5.3], [-0.62, 4.7], [0.62, 4.7]]) k.add('city', pyramid(0.24, 0.25), MAT.IRON, FLAT, at(x, y, 0), { tint: VILLA });
}

/** The small posts: the Baliza Río (granite, its cap glows), an iron bollard, a pennant's pole. */
function smallPosts(k: MadridKit) {
  k.cylinder(0.085, 0.1, 0.8, 6, v({ cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR, tint: '#c4bdb0' }, 0), [0, 0, 0], true);
  k.cylinder(0.055, 0.09, 0.85, 6, v(iron('#24282a'), 1), [0, 0, 0], true);
  k.cylinder(0.035, 0.055, 8, 4, v(flat('#d9d5ca', MAT.ZINC), 2), [0, 0, 0], true);
}

/** Lantern glass: one unit box per lantern, placed, sized and coloured per instance. */
function glass(k: MadridKit) {
  k.box(1, 1, 1, { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WHITE }, [0, -0.5, 0]);
}

/** A bin (variant 0), a planter with its clipped shrub (variant 1) and a bench (variant 2). */
function furniture(k: MadridKit) {
  k.box(1.8, 0.07, 0.46, { cls: MAT.TIMBER, cell: CELL_A.TIMBER_DECK, tint: '#b08560', tile: [2, 2], variant: 2 }, [0, 0.4, 0]);
  k.box(1.8, 0.4, 0.05, { cls: MAT.TIMBER, cell: CELL_A.TIMBER_DECK, tint: '#b08560', tile: [2, 2], variant: 2 }, [0, 0.5, -0.22]);
  k.box(1.5, 0.4, 0.06, v(iron('#2b2f2c'), 2), [0, 0, 0]);
  k.cylinder(0.24, 0.21, 0.95, 6, v(iron('#3b4a3f'), 0), [0, 0, 0], true);
  k.box(1.1, 0.62, 1.1, v({ cls: MAT.STONE, cell: CELL_A.LIMESTONE, tint: '#d6cdbb' }, 1), [0, 0, 0]);
  k.add('city', pyramid(0.6, 0.75), MAT.STUCCO, FLAT, at(0, 0.6, 0), { tint: '#4f6b34', variant: 1 });
}

/** The kiosks: green iron, a striped awning, colour-coded panels. 0 the news kiosk (ink and
 *  cream), 1 the ice-cream kiosk (pastels). */
function kiosks(k: MadridKit) {
  const looks = [
    { body: '#2f5a40', band: '#20242c', stripes: ['#efe6cf', '#2f5a40'] },
    { body: '#3f6e55', band: '#f2c3cf', stripes: ['#f5d6e0', '#bfe6d2'] },
  ];
  looks.forEach((l, variant) => {
    k.box(2.5, 0.2, 2.5, v({ cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR, tint: '#bdb5a8' }, variant), [0, 0, 0]);
    k.box(2.1, 2.5, 2.1, v(iron(l.body), variant), [0, 0.2, 0]);
    k.box(2.16, 0.55, 2.16, v(flat(l.band), variant), [0, 1.85, 0]);
    k.box(1.6, 0.9, 0.04, v({ cls: MAT.GLASS_OFFICE, cell: CELL_A.DARK_GLASS }, variant), [0, 0.95, 1.06]);
    // the awning: eight stripes rising to a point, and its underside
    const seg = 8, R = 1.75, y0 = 2.7, top = 3.75;
    for (let s = 0; s < seg; s++) {
      const a0 = (s / seg) * Math.PI * 2 + Math.PI / 8, a1 = ((s + 1) / seg) * Math.PI * 2 + Math.PI / 8;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([
        Math.cos(a1) * R, y0, Math.sin(a1) * R, Math.cos(a0) * R, y0, Math.sin(a0) * R, 0, top, 0,
        Math.cos(a0) * R, y0, Math.sin(a0) * R, Math.cos(a1) * R, y0, Math.sin(a1) * R, 0, y0 + 0.05, 0,
      ], 3));
      k.add('city', g, MAT.STUCCO, FLAT, undefined, { tint: l.stripes[s % 2], variant });
    }
    k.cylinder(0.05, 0.05, 0.45, 4, v(iron(l.body), variant), [0, top - 0.05, 0], true);
  });
}

/** Variant 2: a metro mouth (an iron balustrade round the stair, a canopy on four posts, a teal
 *  disc with a plain train-front shape). Variant 3: a bus shelter with colour-block posters. */
function metroShelter(k: MadridKit) {
  const rail: Paint = { cls: MAT.IRON, cell: CELL_A.RAILING, tint: '#3a4440', tile: [1.2, 1], variant: 2 };
  k.box(4.8, 0.06, 2.4, v(flat('#2a2724', MAT.PAVING), 2), [0, 0.0, 0]);
  for (const z of [-1.25, 1.25]) k.box(5, 1.0, 0.06, rail, [0, 0, z]);
  k.box(0.06, 1.0, 2.5, rail, [-2.5, 0, 0]);
  for (const [x, z] of [[-2.4, -1.2], [-2.4, 1.2], [2.4, -1.2], [2.4, 1.2]]) k.cylinder(0.05, 0.07, 2.9, 4, v(iron(BACULO), 2), [x, 0, z], true);
  k.box(5.4, 0.14, 2.9, v({ cls: MAT.GLASS_OFFICE, cell: CELL_A.GLASS_ROOF, tint: '#b8c8c4' }, 2), [0, 2.9, 0]);
  k.cylinder(0.05, 0.06, 2.6, 4, v(iron(BACULO), 2), [2.75, 0, 1.45], true);
  for (const back of [false, true]) k.add('city', disc(0.36, 10, back), MAT.STUCCO, FLAT, at(2.75, 2.85, 1.45 + (back ? -0.03 : 0.03)), { tint: '#1f9d93', variant: 2 });
  k.box(0.32, 0.26, 0.1, v(flat('#efe6cf'), 2), [2.75, 2.72, 1.45]);
  k.box(0.22, 0.08, 0.12, v({ cls: MAT.GLASS_OFFICE, cell: CELL_A.DARK_GLASS }, 2), [2.75, 2.86, 1.45]);
  // the shelter
  k.box(4, 0.1, 1.7, v(flat('#d8dcd8', MAT.ZINC), 3), [0, 2.5, 0]);
  k.box(4, 2.25, 0.05, v({ cls: MAT.GLASS_OFFICE, cell: CELL_A.DARK_GLASS, tint: '#a9b9bc' }, 3), [0, 0.25, -0.72]);
  k.box(0.05, 2.25, 1.3, v({ cls: MAT.GLASS_OFFICE, cell: CELL_A.DARK_GLASS, tint: '#a9b9bc' }, 3), [-1.98, 0.25, -0.1]);
  for (const x of [-1.95, 1.95]) k.box(0.08, 2.5, 0.08, v(iron('#3c4246'), 3), [x, 0, 0.75]);
  k.box(1.2, 0.85, 0.05, v(flat('#e0a030'), 3), [1.2, 1.25, -0.67]);
  k.box(1.2, 0.85, 0.05, v(flat('#1f9d93'), 3), [1.2, 0.4, -0.67]);
  k.box(2.2, 0.07, 0.4, v(flat('#8b8f8c', MAT.ZINC), 3), [-0.6, 0.45, -0.45]);
}

/** A tribuna module: four timber tiers on a stepped scaffold, a chevron banner along the back, a
 *  chequer band along the front. */
function tribuna(k: MadridKit) {
  const L = TRIBUNA.length, D = TRIBUNA.depth;
  for (let t = 0; t < TRIBUNA.tiers; t++) {
    const { z, y } = tribunaTier(t);
    k.box(L, 0.12, TRIBUNA.step, { cls: MAT.TIMBER, cell: CELL_A.TIMBER_DECK, tint: '#a98a68' }, [0, y - 0.12, z]);
    k.box(L, y - 0.12, 0.06, flat('#a7adb2', MAT.ZINC), [0, 0, z + TRIBUNA.step / 2]);
  }
  k.box(L, TRIBUNA.height, 0.1, flat('#d8cdb4'), [0, 0, -D / 2]);
  k.box(L, 1.2, 0.04, { cls: MAT.STUCCO, cell: CELL_A.GP_CHEVRONS, tile: [2.4, 1.2] }, [0, TRIBUNA.height - 1.5, -D / 2 + 0.07]);
  for (const x of [-L / 2, L / 2]) k.box(0.08, TRIBUNA.height - 0.4, D, flat('#b9bec2', MAT.ZINC), [x, 0, 0]);
  k.box(L, 0.6, 0.05, { cls: MAT.STUCCO, cell: CELL_A.GP_CHEQUER, tile: [1.2, 0.6] }, [0, 0, D / 2 + 0.03]);
}

/** A fountain's basin: a granite kerb r 4.4 round still water, a fluted pedestal and a bowl the
 *  plume rises from (its jets are art/fx.ts's). The water's surface at 0.42 m, the bowl's at 1.5. */
export const BASIN_WATER = 0.42, BASIN_BOWL = 1.5;
function basin(k: MadridKit) {
  const granite: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR, tint: '#d8cfbf' };
  k.lathe([[4.4, -0.2], [4.4, 0.5], [4.2, 0.62], [3.9, 0.55], [3.9, 0.2]], 16, granite);
  k.cylinder(3.92, 3.92, 0.02, 16, { cls: MAT.GLASS_OFFICE, cell: FLAT, tint: '#3d6a6c', ao: 0 }, [0, BASIN_WATER - 0.02, 0]);
  k.lathe([[0.62, 0.2], [0.42, 0.5], [0.34, 1.05], [0.5, 1.2], [1.35, 1.38], [1.4, BASIN_BOWL], [1.2, BASIN_BOWL - 0.04]], 10, granite);
  k.cylinder(1.22, 1.22, 0.02, 10, { cls: MAT.GLASS_OFFICE, cell: FLAT, tint: '#3d6a6c', ao: 0 }, [0, BASIN_BOWL - 0.08, 0]);
}

/** Crowd figures (variants 0-3: four standing figures, each its own bounce phase) and the
 *  pennant's flag (variant 4: the game's wing). Cards start at x 0, so instances shift them. */
const FIG_W = 0.62, FIG_H = 1.75;
const FIG_CELLS = [CELL_D.STANDING_0, CELL_D.STANDING_2, CELL_D.STANDING_5, CELL_D.STANDING_7];
const FIG_SEEDS = [0, 66, 130, 196];
function crowd(k: MadridKit) {
  FIG_CELLS.forEach((cell, variant) => k.add('crowd', card(FIG_W, FIG_H), CROWD.FIGURES, cell, undefined, { tile: [FIG_W, FIG_H], seed: FIG_SEEDS[variant], variant }));
  // the pennants' flags (variants 4-7): four GP designs in turn, so no row reads as one plain colour
  // (the wing design fills a narrow flag and read as a plain amber board, so the patterned ones only)
  [CELL_D.BANNER_CHEVRONS, CELL_D.BANNER_CHEQUER, CELL_D.BANNER_STRIPES, CELL_D.BANNER_CHEVRONS].forEach((cell, i) =>
    k.add('crowd', card(0.9, 2.3), CROWD.STATIC, cell, at(0, 5.4, 0), { tile: [0.9, 2.3], variant: 4 + i }));
}

// ---------------------------------------------------------------------------------------------

interface Family {
  name: string;
  /** a Madrid material, or 'tree': the scenery's own swaying material on the plane's shape */
  mat: MatId | 'tree';
  build(k: MadridKit): void;
  /** casts sun shadows (when shadows are on) */
  shadow?: boolean;
}

const FAMILIES: Family[] = [
  { name: 'baculo', mat: 'city', build: baculo, shadow: true },
  { name: 'villa', mat: 'city', build: villa },
  { name: 'posts', mat: 'city', build: smallPosts },
  { name: 'lanterns', mat: 'glow', build: glass },
  { name: 'furniture', mat: 'city', build: furniture },
  { name: 'kiosks', mat: 'city', build: (k) => { kiosks(k); metroShelter(k); } },
  { name: 'tribunas', mat: 'city', build: tribuna, shadow: true },
  { name: 'crowd', mat: 'crowd', build: crowd },
  { name: 'basins', mat: 'city', build: basin },
  // the boulevard's plane trees: the scenery's own shape (LOD0) and material, so they sway and glow
  // against the low sun like the planes the scatter grows
  { name: 'trees', mat: 'tree', build: () => {}, shadow: true },
];

/** One instance: its family, matrix, variant and optional colour (linear, may exceed 1). */
interface Inst { fam: string; m: THREE.Matrix4; kind: number; colour?: THREE.Color }

const LAMP = new THREE.Color('#ffc070').multiplyScalar(4.0);
const RIVER = new THREE.Color('#f2f4ff').multiplyScalar(2.2);
const CLOTHES = ['#ffffff', '#f2dfcc', '#d9e2ee', '#f1e4c6', '#e6d5dc', '#d6e6d6'].map((c) => new THREE.Color(c));
const FLAGS = ['#ffffff', '#ffe2b0', '#d8dbe6'].map((c) => new THREE.Color(c));

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

/** The item's frame times a local placement (offset, scale). */
function frame(it: PropItem, lx = 0, ly = 0, lz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(_p.set(it.x, it.y, it.z), _q.setFromAxisAngle(_up, it.rot), _s.set(1, 1, 1));
  if (lx || ly || lz || sx !== 1 || sy !== 1 || sz !== 1) m.multiply(new THREE.Matrix4().compose(_p.set(lx, ly, lz), _q.identity(), _s.set(sx, sy, sz)));
  return m;
}

/** What each item draws as. */
function instancesOf(it: PropItem, out: Inst[]) {
  const h = (n: number) => Math.floor((Math.sin(it.x * 12.9898 + it.z * 78.233 + n * 37.1) * 43758.5453 % 1 + 1) % 1 * 1e6);
  switch (it.kind) {
    case 'lamp-baculo':
      out.push({ fam: 'baculo', m: frame(it), kind: 0 });
      out.push({ fam: 'lanterns', m: frame(it, 0, 8.54, 0.4, 0.3, 0.14, 0.4), kind: 0, colour: LAMP });
      break;
    case 'lamp-villa':
      out.push({ fam: 'villa', m: frame(it), kind: 0 });
      for (const [x, y] of [[0, 5.05], [-0.62, 4.45], [0.62, 4.45]]) out.push({ fam: 'lanterns', m: frame(it, x, y, 0, 0.3, 0.5, 0.3), kind: 0, colour: LAMP });
      break;
    case 'lamp-baliza':
      out.push({ fam: 'posts', m: frame(it), kind: 0 });
      out.push({ fam: 'lanterns', m: frame(it, 0, 0.86, 0, 0.19, 0.12, 0.19), kind: 0, colour: RIVER });
      break;
    case 'bollard': out.push({ fam: 'posts', m: frame(it), kind: 1 }); break;
    case 'pennant':
      out.push({ fam: 'posts', m: frame(it), kind: 2 });
      out.push({ fam: 'crowd', m: frame(it, 0.04), kind: 4 + (h(2) % 4), colour: FLAGS[h(1) % FLAGS.length] });
      break;
    case 'bench': out.push({ fam: 'furniture', m: frame(it), kind: 2 }); break;
    case 'bin': out.push({ fam: 'furniture', m: frame(it), kind: 0 }); break;
    case 'planter': out.push({ fam: 'furniture', m: frame(it), kind: 1 }); break;
    case 'kiosk': out.push({ fam: 'kiosks', m: frame(it), kind: it.variant < 0.5 ? 0 : 1 }); break;
    case 'metro': out.push({ fam: 'kiosks', m: frame(it), kind: 2 }); break;
    case 'shelter': out.push({ fam: 'kiosks', m: frame(it), kind: 3 }); break;
    case 'tribuna': out.push({ fam: 'tribunas', m: frame(it), kind: 0 }); break;
    case 'basin': out.push({ fam: 'basins', m: frame(it), kind: 0 }); break;
    case 'avenue-plane': {
      // the scenery's plane sinks 0.25 m; a little taller or squatter per tree
      const s = it.scale ?? 1, st = 0.94 + (h(5) % 7) / 100; // never over its 9.5 m
      out.push({ fam: 'trees', m: frame(it, 0, -0.13, 0, s, s * st, s), kind: 0, colour: madridColour('plane', it.variant, new THREE.Color()) });
      break;
    }
    case 'crowd': case 'crowd-5': case 'crowd-row': case 'crowd-deck': {
      const lift = it.kind === 'crowd-row' || it.kind === 'crowd-deck' ? 0 : 0.1;
      figureOffsets(it.kind, it.arch?.half).forEach(([lx, lz], n) => {
        const r = h(n + 3);
        out.push({ fam: 'crowd', m: frame(it, lx - FIG_W / 2, lift, lz, 1, 0.92 + (r % 17) / 100, 1), kind: r % 4, colour: CLOTHES[(r >> 4) % CLOTHES.length] });
      });
      break;
    }
    default: break;
  }
}

/** Every furniture instance for these items (for tests: counts per family). */
export function propInstances(items: PropItem[]) {
  const out: Inst[] = [];
  for (const it of items) if (!CHECK_KINDS.has(it.kind) && it.kind !== 'church') instancesOf(it, out);
  return out;
}

/** The furniture draws within this share of the scenery distance (650 m on Medium, as the scenery's
 *  trees): beyond it a lamp is a pixel or two in the haze. */
export const PROPS_SHOW = 1;
/** Metres the gathered sets reach past that, so they are gathered again only every few seconds. */
const GATHER_REACH = 60;

/** One family's mesh, every instance's matrix, colour, kind and bounding sphere, and its shadow copy. */
interface Drawn {
  mesh: THREE.InstancedMesh;
  n: number;
  matrices: Float32Array;
  colours: Float32Array | null;
  kinds: Float32Array | null;
  spheres: Float32Array;
  shadow: THREE.InstancedMesh | null;
}

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  const all = propInstances(items);
  const geos: THREE.BufferGeometry[] = [];
  const drawn: Drawn[] = [];
  let treeMat: THREE.MeshStandardMaterial | null = null;
  const sp = new THREE.Sphere();
  for (const fam of FAMILIES) {
    const list = all.filter((i) => i.fam === fam.name);
    if (!list.length) continue;
    let geo: THREE.BufferGeometry | null;
    let mat: THREE.Material;
    if (fam.mat === 'tree') {
      geo = madridTree('plane', 0);
      mat = treeMat ??= createSceneryMaterial();
    } else {
      const kit = createKit();
      fam.build(kit);
      geo = kit.geometry(fam.mat);
      mat = fam.mat === 'city' ? M_CITY_I : fam.mat === 'glow' ? M_GLOW_I : M_CROWD_I;
    }
    if (!geo) continue;
    geos.push(geo);
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const n = list.length;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.name = `madrid-props-${fam.name}`;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const kinds = new Float32Array(n);
    const coloured = list.some((i) => i.colour);
    const white = new THREE.Color(1, 1, 1);
    const spheres = new Float32Array(n * 4);
    list.forEach((i, k) => {
      mesh.setMatrixAt(k, i.m);
      kinds[k] = i.kind;
      if (coloured) mesh.setColorAt(k, i.colour ?? white);
      sp.copy(geo!.boundingSphere!).applyMatrix4(i.m);
      spheres.set([sp.center.x, sp.center.y, sp.center.z, sp.radius], k * 4);
    });
    let iKind: THREE.InstancedBufferAttribute | null = null;
    if (fam.mat !== 'tree') {
      iKind = new THREE.InstancedBufferAttribute(kinds.slice(), 1).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('iKind', iKind);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) { mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.needsUpdate = true; }
    mesh.computeBoundingSphere();
    mesh.receiveShadow = fam.mat === 'city' || fam.mat === 'tree';
    mesh.castShadow = false;
    group.add(mesh);
    let shadow: THREE.InstancedMesh | null = null;
    if (fam.shadow) {
      shadow = new THREE.InstancedMesh(geo, mat, n);
      shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      shadow.name = `${mesh.name}-shadow`;
      shadow.count = 0;
      shadow.visible = false;
      shadow.frustumCulled = false; // it only ever holds instances in reach of the box
      shadow.castShadow = true;
      shadow.receiveShadow = false;
      shadow.layers.set(SCENERY_SHADOW_LAYER);
      group.add(shadow);
    }
    drawn.push({
      mesh, n, spheres, shadow,
      matrices: (mesh.instanceMatrix.array as Float32Array).slice(),
      colours: mesh.instanceColor ? (mesh.instanceColor.array as Float32Array).slice() : null,
      kinds: iKind ? kinds : null,
    });
  }

  // the main pass: just the instances within the scenery distance of the camera (madridView),
  // gathered again once the camera nears the edge of the last gathering's reach
  const gathered = new THREE.Vector3();
  let gatheredOnce = false;
  const gatherView = () => {
    const v = madridView;
    if (!v.seen) return;
    const show = PROPS_SHOW * v.sceneryDistance;
    if (gatheredOnce && v.pos.distanceTo(gathered) < GATHER_REACH) return;
    gatheredOnce = true;
    gathered.copy(v.pos);
    const reach = show + GATHER_REACH;
    const cx = v.pos.x, cy = v.pos.y, cz = v.pos.z;
    for (const d of drawn) {
      const m = d.mesh, dstM = m.instanceMatrix.array as Float32Array;
      const dstC = m.instanceColor ? (m.instanceColor.array as Float32Array) : null;
      const kindAttr = d.kinds ? (m.geometry.getAttribute('iKind') as THREE.InstancedBufferAttribute) : null;
      const dstK = kindAttr ? (kindAttr.array as Float32Array) : null;
      const s = d.spheres;
      let k = 0;
      for (let i = 0; i < d.n; i++) {
        const dx = s[i * 4] - cx, dy = s[i * 4 + 1] - cy, dz = s[i * 4 + 2] - cz, r = reach + s[i * 4 + 3];
        if (dx * dx + dy * dy + dz * dz > r * r) continue;
        dstM.set(d.matrices.subarray(i * 16, i * 16 + 16), k * 16);
        if (dstC && d.colours) dstC.set(d.colours.subarray(i * 3, i * 3 + 3), k * 3);
        if (dstK && d.kinds) dstK[k] = d.kinds[i];
        k++;
      }
      m.count = k;
      m.visible = k > 0;
      if (!k) continue;
      for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [kindAttr, 1]] as const) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, k * w);
        a.needsUpdate = true;
      }
    }
  };

  // the shadow map: just the casters in reach of the sun's shadow box (shadowReach.ts)
  let shadowsOn = shadows;
  let sun: THREE.DirectionalLight | null = null;
  const reach = new ShadowReach();
  const gatherShadows = () => {
    sun ??= findSun(group);
    const state = shadowsOn ? reach.check(sun) : 'off';
    if (state === 'keep') return;
    if (state === 'off') reach.reset();
    for (const d of drawn) {
      const c = d.shadow;
      if (!c) continue;
      let k = 0;
      if (state === 'rebuild') {
        const dst = c.instanceMatrix.array as Float32Array, s = d.spheres;
        for (let i = 0; i < d.n; i++) {
          if (!reach.inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
          dst.set(d.matrices.subarray(i * 16, i * 16 + 16), k * 16);
          k++;
        }
      }
      c.count = k;
      c.visible = k > 0;
      if (!k) continue;
      c.instanceMatrix.clearUpdateRanges();
      c.instanceMatrix.addUpdateRange(0, k * 16);
      c.instanceMatrix.needsUpdate = true;
    }
  };
  return {
    group,
    // the lanterns light with the night and the crowd bounces in the materials' own shaders; the
    // sets follow the camera and the shadow box
    update() { gatherView(); gatherShadows(); },
    setShadows(on: boolean) { shadowsOn = on; if (!on) gatherShadows(); },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const g of geos) g.dispose();
      treeMat?.dispose();
      for (const c of group.children) (c as THREE.InstancedMesh).dispose?.();
      group.clear();
    },
  };
}
