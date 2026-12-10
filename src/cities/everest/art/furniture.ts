// Shared furniture: the Sky Gate balcony, the Rift Bridge and its flag lines, the finish floods, the
// Tarn stand and the tarn's poles (LANDMARKS 10.1, 10.2, 10.4, 11), and the small kinds the engine
// places (lamp posts, cairns, banner poles: CITY.md 8.5, 3.4). P5b.
//
// The landmarks go into the north and west zones; the bridge's deck and mesh sides are cloth (atlas F
// cell 7), one small mesh hidden past 600 m. buildFurnitureProps draws INSTANCED_PROP_KINDS, one
// InstancedMesh per kind and per 300 m batch, so the frustum culls the far posts and they
// leave the shadow pass (a whole-route InstancedMesh is never culled).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, V, sbox, cyl, cone, tube, zone, addFlagString, defineInstanced, whiteColours } from './core';
import { M_HIMAL, PAL } from './materials';
import { beam, clothExtra, type ClothQuads } from './ice';
import { balconySpec, riftSpec, floodSpec, tarnSpec, INSTANCED_PROP_KINDS } from '../kits/furniture';

const STEEL = '#5e6670';
const FLOOD = '#fff1d6';
const LANTERN = '#ffb24a';

// ---------------------------------------------------------------- the small instanced kinds

/** A lamp post (LANDMARKS 12.5): a 3.4 m timber post on a stone footing, an arm toward the road
 *  (local +z) and a hanging box lantern whose glass glows after dark. */
export function lampPostKit() {
  const k = new Kit('lamp-post');
  k.add(cyl(0.3, 0.36, 0.5, 5), PAL.stone, 'A', { cell: 'dryStone' });
  k.add(sbox(0.16, 3.4, 0.16, 0, 0.5, 0), PAL.timber, 'A', { cell: 'darkTimber', snow: 0.3 });
  k.add(sbox(0.08, 0.08, 0.95, 0, 3.55, 0.45), PAL.dtimber);
  k.add(sbox(0.3, 0.38, 0.3, 0, 3.05, 0.85), LANTERN, 'A', { glow: 1, snow: 0 });
  k.add(cone(0.26, 0.16, 4, 0, 3.43, 0.85).rotateY(0), PAL.dtimber);
  return k;
}

/** A cairn: three stacked stones (1.4 m) and a prayer stick to 2.9 m that flag strings tie to. */
export function cairnKit() {
  const k = new Kit('cairn');
  k.add(sbox(1.3, 0.6, 1.1, 0, -0.1, 0, 0.3), PAL.dstone, 'A', { cell: 'cairnStones' });
  k.add(sbox(1.0, 0.5, 0.85, 0.05, 0.5, 0, 1.1), PAL.stone, 'A', { cell: 'cairnStones' });
  k.add(sbox(0.7, 0.4, 0.6, -0.05, 1.0, 0.05, 0.5), PAL.stone, 'A', { cell: 'cairnStones' });
  k.add(cyl(0.03, 0.04, 1.55, 4, 0, 1.35, 0), PAL.timber, 'A', { snow: 0 });
  return k;
}

/** A banner pole: a 6.2 m timber pole, a five-panel banner facing along the road, a gold finial. */
export function bannerPoleKit() {
  const k = new Kit('banner-pole');
  k.add(sbox(0.14, 6.2, 0.14), PAL.timber, 'A', { cell: 'darkTimber', snow: 0.3 });
  k.add(sbox(0.8, 3.0, 0.04, 0, 2.9, 0), '#ffffff', 'A', { cell: 'railBanner', snow: 0 });
  k.add(sbox(0.9, 0.06, 0.06, 0, 5.9, 0), PAL.dtimber);
  k.add(cone(0.12, 0.3, 4, 0, 6.2, 0), PAL.gold, 'A', { cell: 'gold', snow: 0 });
  return k;
}

const PROP_KITS: Record<string, () => Kit> = { 'lamp-post': lampPostKit, 'cairn': cairnKit, 'banner-pole': bannerPoleKit };

/** Items of one kind within this many metres of a batch's first item share its InstancedMesh. */
export const PROP_REACH = 300;

/** Group the engine's items into batches: per kind, each batch the items within PROP_REACH of its
 *  first (kinds drawn here only). A batch is one InstancedMesh with its own bounds, so the frustum
 *  and the shadow camera cull the far ones. */
export function propBatches(items: PropItem[]) {
  const out: { kind: string; items: PropItem[]; x: number; z: number }[] = [];
  for (const it of items) {
    if (!INSTANCED_PROP_KINDS.includes(it.kind)) continue;
    let b = out.find((o) => o.kind === it.kind && Math.hypot(o.x - it.x, o.z - it.z) < PROP_REACH);
    if (!b) out.push((b = { kind: it.kind, items: [], x: it.x, z: it.z }));
    b.items.push(it);
  }
  return out;
}

/** The props the engine placed for the city (INSTANCED_PROP_KINDS); check-only kinds draw nothing. */
export function buildFurnitureProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'everest-props';
  const geos = new Map<string, THREE.BufferGeometry>();
  const meshes: THREE.InstancedMesh[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const { kind, items: list } of propBatches(items)) {
    let g = geos.get(kind);
    if (!g) {
      g = PROP_KITS[kind]().geometry('A')!;
      geos.set(kind, g);
    }
    const mesh = whiteColours(new THREE.InstancedMesh(g, M_HIMAL(), list.length));
    list.forEach((it, i) => {
      const sc = it.scale ?? 1;
      m.compose(p.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), s.set(sc, sc, sc));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.name = `everest-${kind}`;
    meshes.push(mesh);
    group.add(mesh);
  }
  return {
    group,
    update() {},
    setShadows(on) { for (const mesh of meshes) mesh.castShadow = on; },
    loadBaked: async () => {},
    dispose() {
      for (const g of geos.values()) g.dispose();
      for (const mesh of meshes) mesh.dispose();
      group.clear();
    },
  };
}

// ---------------------------------------------------------------- the Sky Gate balcony (LANDMARKS 10.1)

/** In the balcony's frame: +z away from the road (into the cliff), +x along it, y 0 the deck's top. */
function balconyKits() {
  const b = balconySpec();
  const k0 = new Kit('balcony'), k1 = new Kit('balcony-lod1');
  const W = 6, D = 3.5;
  for (const k of [k0, k1]) {
    k.add(sbox(W, 0.3, D, 0, -0.3, 0), PAL.timber, 'A', { cell: 'planks', repeat: [3, 2] });
    // the shelf it is cut into: a rock lip under its back half
    k.add(sbox(W + 1, 1.2, 2.2, 0, -1.5, 1.4), PAL.dstone, 'A', { cell: 'darkRock' });
  }
  // three log brackets from the deck's front edge down into the cliff
  for (const x of [-2.4, 0, 2.4]) k0.add(beam(V(x, -0.35, -1.6), V(x, -3.4, 1.9), 0.24), PAL.dtimber);
  // the railing on its front and ends
  for (let i = 0; i <= 4; i++) k0.add(sbox(0.1, 1.0, 0.1, -W / 2 + 0.1 + i * (W - 0.2) / 4, 0, -D / 2 + 0.08), PAL.timber);
  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) k0.add(sbox(0.1, 1.0, 0.1, x, 0, 0), PAL.timber);
  k0.add(sbox(W, 0.08, 0.1, 0, 1.0, -D / 2 + 0.08), PAL.timber);
  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) k0.add(sbox(0.08, 0.08, D, x, 1.0, 0), PAL.timber);
  // steps cut in the ice down to the road's verge, past its west end
  for (let i = 0; i < 6; i++) {
    const g = sbox(0.75, 1.0, 1.6, -W / 2 - 0.4 - i * 0.7, -1.0 * (i + 1), 0.4);
    k0.add(g, PAL.iceTop, 'I');
    if (i % 2 === 0) k1.add(g.clone(), PAL.iceTop, 'I');
  }
  for (const k of [k0, k1]) k.place(b.cx, b.deckY, b.cz, b.yaw);
  // two flag strings from the railing's corners up to the cliff
  const toWorld = (x: number, y: number, z: number) => ({
    x: b.cx + b.vx * -x + b.ux * z, y: b.deckY + y, z: b.cz + b.vz * -x + b.uz * z,
  });
  for (const s of [-1, 1]) addFlagString(toWorld(s * (W / 2 - 0.1), 1.0, -D / 2 + 0.1), toWorld(s * 7, 16, 9), { sag: 0.04 });
  return [k0, k1] as const;
}

// ---------------------------------------------------------------- the Rift Bridge and the flag lines (LANDMARKS 10.2)

function riftKits(quads: ClothQuads) {
  const r = riftSpec();
  const k0 = new Kit('rift'), k1 = new Kit('rift-lod1');
  const N = 16;
  const deck = (t: number) => {
    const z = r.south.z + (r.north.z - r.south.z) * t;
    const y = r.south.y + (r.north.y - r.south.y) * t - 4 * r.sag * t * (1 - t);
    return V(r.x, y, z);
  };
  // the deck (steel mesh) and the mesh side panels up to the handrail cables: cloth, cell 7
  const rail: THREE.Vector3[][] = [[], []];
  for (let i = 0; i <= N; i++) {
    const c = deck(i / N);
    rail[0].push(V(c.x - 0.65, c.y + 1.0, c.z));
    rail[1].push(V(c.x + 0.65, c.y + 1.0, c.z));
    if (i < N) {
      const d = deck((i + 1) / N);
      quadsDeck(quads, c, d);
      for (const sx of [-0.62, 0.62]) quadsSide(quads, c.clone().setX(c.x + sx), d.clone().setX(d.x + sx));
    }
    // cross-beams under the deck
    if (i % 2 === 0) k0.add(sbox(1.5, 0.08, 0.12, c.x, c.y - 0.1, c.z), STEEL, 'A', { snow: 0 });
  }
  for (const line of rail) {
    k0.add(tube(line, 0.035, N, 3), STEEL, 'A', { snow: 0 });
    k1.add(tube(line, 0.05, N / 2, 3), STEEL, 'A', { snow: 0 });
  }
  // stone towers on both rims: two pillars 1.6 x 3.2 x 1.6, 2 m apart, a timber lintel; and the
  // cables' anchors behind them
  for (const [end, back] of [[r.south, 1], [r.north, -1]] as const) {
    const top = end.y + 3.2;
    for (const k of [k0, k1]) {
      for (const sx of [-1.8, 1.8]) k.add(sbox(1.6, top - (end.y - 2), 1.6, end.x + sx, end.y - 2, end.z), PAL.stone, 'A', { cell: 'masonry', repeat: [1, 2] });
      k.add(sbox(5.2, 0.45, 0.7, end.x, top, end.z), PAL.timber, 'A', { cell: 'darkTimber', repeat: [3, 1] });
    }
    for (const sx of [-0.65, 0.65]) k0.add(beam(V(end.x + sx, end.y + 1.0, end.z), V(end.x + sx * 2, end.y - 0.3, end.z + back * 6), 0.05), STEEL, 'A', { snow: 0 });
  }
  // prayer flags along both handrails (about 190)
  for (const line of rail) addFlagString(line[0], line[N], { sag: r.sag / r.span, spacing: 0.6 });
  // the two flag lines, rim to rim on 6 m poles
  for (const l of r.lines) {
    for (const p of [l.south, l.north]) {
      for (const k of [k0, k1]) k.add(cyl(0.09, 0.13, 6.4, 6, p.x, p.y - 0.4, p.z), PAL.timber, 'A', { snow: 0.3 });
      k0.add(cone(0.6, 0.5, 6, p.x, p.y - 0.3, p.z), PAL.dstone, 'A', { cell: 'cairnStones' });
    }
    addFlagString({ x: l.x, y: l.south.y + 5.8, z: l.south.z }, { x: l.x, y: l.north.y + 5.8, z: l.north.z }, { sag: 0.06 });
  }
  return [k0, k1] as const;
}

function quadsDeck(quads: ClothQuads, a: THREE.Vector3, b: THREE.Vector3) {
  quads.push({ p: [V(a.x - 0.6, a.y, a.z), V(b.x - 0.6, b.y, b.z), V(b.x + 0.6, b.y, b.z), V(a.x + 0.6, a.y, a.z)], cell: 7 });
}
function quadsSide(quads: ClothQuads, a: THREE.Vector3, b: THREE.Vector3) {
  quads.push({ p: [a, b, b.clone().setY(b.y + 1.0), a.clone().setY(a.y + 1.0)], cell: 7 });
}

// ---------------------------------------------------------------- the finish floods (CITY.md 8.6)

/** A 9.5 m steel pole on a stone footing, a bank of four lamps whose faces glow `#fff1d6` after dark,
 *  in a pole-local frame whose +z faces the lamps' way. */
function floodKits(gy: (x: number, z: number) => number) {
  const k0 = new Kit('floods'), k1 = new Kit('floods-lod1');
  for (const f of floodSpec()) {
    const a = new Kit('flood'), b = new Kit('flood-lod1');
    for (const k of [a, b]) {
      k.add(sbox(1.1, 0.7, 1.1), PAL.stone, 'A', { cell: 'dryStone' });
      k.add(sbox(0.3, 9.0, 0.3, 0, 0.5, 0), STEEL, 'A', { snow: 0.2 });
      k.add(sbox(2.0, 1.0, 0.35, 0, 8.6, 0.25), STEEL, 'A', { snow: 0.5 });
    }
    for (let i = 0; i < 4; i++) a.add(sbox(0.42, 0.42, 0.06, -0.72 + i * 0.48, 8.9, 0.45), FLOOD, 'A', { glow: 1, snow: 0 });
    b.add(sbox(1.9, 0.5, 0.06, 0, 8.9, 0.45), FLOOD, 'A', { glow: 1, snow: 0 });
    const y = gy(f.x, f.z);
    a.place(f.x, y, f.z, f.yaw);
    b.place(f.x, y, f.z, f.yaw);
    k0.take(a); k1.take(b);
  }
  return [k0, k1] as const;
}

// ---------------------------------------------------------------- the tarn (LANDMARKS 11)

/** The Tarn stand (an 8 x 4 m timber stand on a stone base, two tiers, a rail) and the three 6 m flag
 *  poles by the tarn cairns, with their strings. */
function tarnKits(gy: (x: number, z: number) => number) {
  const t = tarnSpec();
  const k0 = new Kit('tarn'), k1 = new Kit('tarn-lod1');
  const a = new Kit('stand'), b = new Kit('stand-lod1');
  for (const k of [a, b]) {
    k.add(sbox(8, 0.6, 4, 0, -0.2, 0), PAL.dstone, 'A', { cell: 'dryStone', repeat: [3, 1] });
    k.add(sbox(8, 0.5, 2, 0, 0.4, 1), PAL.timber, 'A', { cell: 'planks', repeat: [3, 1] });
  }
  a.add(sbox(8, 0.3, 1.0, 0, 0.4, -0.5), PAL.timber, 'A', { cell: 'planks', repeat: [3, 1] });
  for (const x of [-3.9, 0, 3.9]) a.add(sbox(0.12, 1.1, 0.12, x, 0.4, -1.9), PAL.timber);
  a.add(sbox(8, 0.1, 0.1, 0, 1.5, -1.9), PAL.timber);
  a.add(sbox(8, 0.45, 0.05, 0, 0.9, -1.95), PAL.red, 'A', { cell: 'railBanner', repeat: [3, 1] });
  for (const x of [-3.9, 3.9]) a.add(sbox(0.14, 2.6, 0.14, x, 0.9, 1.9), PAL.timber);
  const sy = gy(t.stand.x, t.stand.z);
  a.place(t.stand.x, sy, t.stand.z, t.stand.yaw);
  b.place(t.stand.x, sy, t.stand.z, t.stand.yaw);
  k0.take(a); k1.take(b);
  // flags from the stand's back posts
  const back = (sx: number) => {
    const c = Math.cos(t.stand.yaw), s = Math.sin(t.stand.yaw);
    return { x: t.stand.x + c * sx + s * 1.9, y: sy + 3.4, z: t.stand.z - s * sx + c * 1.9 };
  };
  addFlagString(back(-3.9), back(3.9), { sag: 0.08 });
  const tops = t.cairns.map((c) => {
    const y = gy(c.pole.x, c.pole.z);
    for (const k of [k0, k1]) k.add(cyl(0.08, 0.12, 6.2, 6, c.pole.x, y - 0.2, c.pole.z), PAL.timber, 'A', { snow: 0.3 });
    return { x: c.pole.x, y: y + 5.8, z: c.pole.z };
  });
  for (let i = 0; i < tops.length; i++) addFlagString(tops[i], tops[(i + 1) % tops.length], { sag: 0.07, spacing: 0.4 });
  return [k0, k1] as const;
}

// ---------------------------------------------------------------- the extras

export function furnitureExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  const gy = (x: number, z: number) => track.terrainHeight(x, z);
  // the cairn kind for any package that adds cairns through the core (yak pastures and the like);
  // the cairns the engine places are drawn by buildFurnitureProps
  defineInstanced('cairn', { lod0: cairnKit });

  const n0 = new Kit('north'), n1 = new Kit('north-lod1');
  const quads: ClothQuads = [];
  const [b0, b1] = balconyKits();
  const [r0, r1] = riftKits(quads);
  const [f0, f1] = floodKits(gy);
  n0.take(b0).take(r0).take(f0);
  n1.take(b1).take(r1).take(f1);
  zone('north').add(n0, n1, 'A');

  const [t0, t1] = tarnKits(gy);
  zone('west').add(t0, t1, 'A');

  const out: CityExtra[] = [];
  const cloth = clothExtra(quads, 'everest-rift-deck', 600);
  if (cloth) out.push(cloth);
  return out;
}
