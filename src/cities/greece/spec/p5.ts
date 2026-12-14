// Package P5's acceptance checks (CITY.md 15, P5). Each entry throws on a miss.

import * as THREE from 'three';
import type { Spec } from './assert';
import { all, check, near, within } from './assert';
import type { Atmosphere } from '../../../render/tod';
import { PRESETS } from '../../../render/quality';
import { corridorDistance, glideDistance } from '../../../world/sceneryLayout';
import type { PropItem } from '../../../world/propsLayout';
import { roadTrack, ROAD_IDS } from '../roadGrid';
import { SITE_MASKS, THEATRE } from '../places';
import { CHECK_KINDS } from '../sites';
import { kit } from '../kit';
import { harbourFixed, HARBOUR_SIZES, KAIKI_SPOTS, KAIKI_HALF, QUAY_RING } from '../harbour';
import { HARBOUR_SHAPES, kaiki, kaikia, BOB } from '../art/harbour';
import { crowd, crowdFigures, figureGeometry, figuresFor, TREADS, TEMPLE, treadTop } from '../art/crowd';
import { Baker } from '../art/geo';

const tracks = () => ROAD_IDS.map(roadTrack);
/** The lowest ground either route's terrain gives at (x, z) (each carves beside its own road). */
const groundMax = (x: number, z: number) => Math.max(...tracks().map((t) => t.terrainHeight(x, z)));
const groundMin = (x: number, z: number) => Math.min(...tracks().map((t) => t.terrainHeight(x, z)));
const corridorBoth = (x: number, z: number) => Math.min(...tracks().map((t) => corridorDistance(t, x, z)));
const glideBoth = (x: number, z: number) => Math.min(...tracks().map((t) => glideDistance(t, x, z)));
const fixed = () => harbourFixed(roadTrack('greece-helios'));
const radiusOf = (kind: string) => HARBOUR_SIZES[kind].radius;
const item = (kind: string, variant = 0.3): PropItem => ({
  kind, x: 0, y: 0, z: 0, rot: 0, radius: radiusOf(kind), height: HARBOUR_SIZES[kind].height, variant, water: false,
});
const atm = (lights = 0) => ({ lights }) as unknown as Atmosphere;
const ctxFor = (name: 'low' | 'medium' | 'high' | 'ultra') => ({ shadows: name !== 'low', preset: PRESETS[name], renderer: null });

export const SPECS: Spec[] = [
  {
    name: 'the 18 kaikia float at section 8.2\'s spots, every hull end in water, 11 m beyond both corridors',
    run: () => {
      const boats = fixed().filter((f) => f.kind === 'kaiki');
      check(boats.length === 18, `${boats.length} kaikia, want 18`);
      check(boats.every((b, k) => b.x === KAIKI_SPOTS[k][0] && b.z === KAIKI_SPOTS[k][1] && b.rot === KAIKI_SPOTS[k][2] && b.water), 'kaikia off their spots');
      all(boats, (b) => {
        const ax = Math.cos(b.rot), az = -Math.sin(b.rot); // the keel (local x) in the world
        for (const k of [0, 1, -1]) {
          const x = b.x + ax * KAIKI_HALF * k, z = b.z + az * KAIKI_HALF * k;
          check(groundMax(x, z) < -0.3, `kaiki (${b.x}, ${b.z}): ground ${groundMax(x, z).toFixed(2)} at ${k === 0 ? 'centre' : 'end'}`);
        }
        check(corridorBoth(b.x, b.z) >= 11, `kaiki (${b.x}, ${b.z}) only ${corridorBoth(b.x, b.z).toFixed(1)} m from a corridor`);
      }, 'kaikia');
    },
    timeout: 30000,
  },
  {
    name: 'every other harbour prop stands on dry ground, 5 m beyond both corridors; nothing over 2 m near the Quay ring',
    run: () => {
      const props = fixed().filter((f) => f.kind !== 'kaiki');
      const count = (k: string) => props.filter((p) => p.kind === k).length;
      check(count('nets') === 12 && count('taverna') === 16 && count('stall') === 6 && count('lighthouse') === 1, `counts: nets ${count('nets')}, tables ${count('taverna')}, stalls ${count('stall')}, lighthouse ${count('lighthouse')}`);
      within(count('awning'), 7, 8, 'awnings (one per two tables)');
      within(count('bollard'), 20, 60, 'bollards');
      all(props, (p) => {
        const r = radiusOf(p.kind), k = r * 0.75;
        const h = Math.min(groundMin(p.x, p.z), groundMin(p.x + k, p.z), groundMin(p.x - k, p.z), groundMin(p.x, p.z + k), groundMin(p.x, p.z - k));
        check(h >= 0.5, `${p.kind} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) on ground ${h.toFixed(2)}`);
        const c = corridorBoth(p.x, p.z) - r;
        check(c >= 5, `${p.kind} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) only ${c.toFixed(2)} m beyond a corridor`);
        if (HARBOUR_SIZES[p.kind].height > 2) {
          const g = Math.hypot(p.x - QUAY_RING.x, p.z - QUAY_RING.z) - r;
          check(g >= QUAY_RING.keep, `${p.kind} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) ${g.toFixed(1)} m from the Quay ring`);
        }
      }, 'harbour props');
      check(fixed() === harbourFixed(roadTrack('greece-akropolis')), 'both routes share one harbour');
    },
    timeout: 30000,
  },
  {
    name: 'harbour shapes: every kind but kaiki has one, fits its size, and all props bake to 6k triangles or fewer',
    run: () => {
      for (const kind of Object.keys(HARBOUR_SIZES)) {
        if (kind === 'kaiki') { check(!(kind in HARBOUR_SHAPES), 'kaiki must be left to the extra'); continue; }
        check(typeof HARBOUR_SHAPES[kind] === 'function', `no shape for ${kind}`);
        const b = new Baker();
        HARBOUR_SHAPES[kind](b, item(kind));
        const g = b.geometry();
        g.computeBoundingBox();
        const bb = g.boundingBox!;
        check(bb.max.y <= HARBOUR_SIZES[kind].height + 0.05, `${kind} is ${bb.max.y.toFixed(2)} m tall, size says ${HARBOUR_SIZES[kind].height}`);
        g.dispose();
      }
      let tris = 0;
      for (const p of fixed()) {
        if (p.kind === 'kaiki') continue;
        const b = new Baker();
        HARBOUR_SHAPES[p.kind](b, { ...item(p.kind), variant: p.variant ?? 0.3 });
        tris += b.tris;
      }
      within(tris, 1000, 6000, 'harbour prop triangles');
      // the kaiki port keeps the prototype's 98 triangles (CITY.md 3.2, within 2 %)
      const hull = new Baker(), band = new Baker();
      kaiki(hull, band);
      near(hull.tris + band.tris, 98, 2, 'kaiki triangles');
    },
  },
  {
    name: 'kaikia: 2 InstancedMeshes of 18 sharing matrices, no shadows, bobbing within heave, pitch and roll',
    run: () => {
      const ex = kaikia(roadTrack('greece-helios'), ctxFor('high'));
      check(ex.object.name === 'greece-kaikia', `named ${ex.object.name}`);
      const meshes = ex.object.children.filter((c): c is THREE.InstancedMesh => (c as THREE.InstancedMesh).isInstancedMesh);
      check(meshes.length === 2 && ex.object.children.length === 2, `${meshes.length} instanced meshes`);
      check(meshes.every((m) => m.count === 18 && !m.castShadow), 'counts or shadows');
      check(meshes[0].instanceMatrix === meshes[1].instanceMatrix, 'hull and band share matrices');
      const cam = new THREE.PerspectiveCamera();
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
      const ys: number[] = [];
      for (const t of [0, 1.3, 2.9, 7.7]) {
        ex.update!(t, atm(), cam);
        for (let k = 0; k < 18; k++) {
          meshes[0].getMatrixAt(k, m);
          m.decompose(p, q, s);
          within(p.y, -BOB.heave - 1e-4, BOB.heave + 1e-4, 'heave');
          e.setFromQuaternion(q, 'YZX');
          within(Math.abs(e.x), 0, BOB.roll + 1e-4, 'roll');
          within(Math.abs(e.z), 0, BOB.pitch + 1e-4, 'pitch');
          if (k === 0) ys.push(p.y);
        }
      }
      check(new Set(ys.map((y) => y.toFixed(4))).size > 1, 'the boats do not bob');
      ex.dispose();
    },
  },
  {
    name: 'crowd: round(12 x size) figures per spot, at most 10 % dropped, each where section 8.3 puts it',
    run: () => {
      for (const t of tracks()) {
        const { spots, figures, dropped, wanted } = crowdFigures(t);
        check(wanted === spots.reduce((a, s) => a + figuresFor(s), 0), 'figure count');
        check(dropped <= 0.1 * wanted, `${t.def.id}: ${dropped} of ${wanted} dropped`);
        check(figures.length + dropped === wanted, 'placed + dropped');
        // the contract's automatic spots are all there
        const autos = spots.filter((s) => s.auto);
        check(autos.length === (t.closed ? 1 : 2) + t.gates.length + (t.def.ramps?.length ?? 0), `${t.def.id}: ${autos.length} automatic spots`);
        all(figures, (f) => {
          const spot = spots[f.spot];
          const at = `${t.def.id} s ${spot.s.toFixed(0)} (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`;
          check(f.y >= 0.3, `${at}: ground ${f.y.toFixed(2)}`);
          check(glideBoth(f.x, f.z) >= 12.6, `${at}: ${glideBoth(f.x, f.z).toFixed(1)} m from a glide line`);
          if (spot.kind === 'theatre') {
            const dx = f.x - THEATRE.x, dz = f.z - THEATRE.z, r = Math.hypot(dx, dz);
            within(r, TREADS.r0, TREADS.r0 + TREADS.bands * TREADS.depth, `${at}: tread radius`);
            within(Math.abs(Math.atan2(dx, -dz)), 0, THEATRE.spread / 2, `${at}: inside the fan`);
            near(f.y, treadTop(r), 1e-6, `${at}: seated on its tread`);
            check(f.seated, `${at}: seated`);
            return;
          }
          if (spot.kind === 'temple') {
            const dx = f.x - TEMPLE.x, dz = f.z - TEMPLE.z;
            const c = Math.cos(TEMPLE.yaw), s = Math.sin(TEMPLE.yaw);
            const lx = dx * c - dz * s, lz = dx * s + dz * c;
            check(Math.hypot(dx, dz) <= 28.5, `${at}: off the platform`);
            check(lz < -TEMPLE.halfW - 1, `${at}: not north of the temple's flank (local z ${lz.toFixed(1)})`);
            check(Math.abs(lx) < TEMPLE.halfL + 6, `${at}: beyond the temple's ends`);
            near(f.y, 66, 0.6, `${at}: on the paving`);
            return;
          }
          const gap = corridorDistance(t, f.x, f.z);
          within(gap, 4 - 0.05, 15.05, `${at}: metres beyond the corridor`);
          // on the spot's side of the road
          const i = t.nearestGlobal(f.x, f.z);
          const side = Math.sign((f.x - t.x[i]) * t.rx[i] + (f.z - t.z[i]) * t.rz[i]);
          check(spot.side === 0 || side === spot.side, `${at}: on the wrong side`);
          // outside every site mask but the one the spot watches (the mask round its own spot)
          const j = t.idx(Math.round(spot.s / t.ds)), d = t.halfW[j] + t.shoulder + 6.5;
          const nx = t.x[j] + t.rx[j] * d * side, nz = t.z[j] + t.rz[j] * d * side;
          for (const m of SITE_MASKS) {
            if (Math.hypot(m.x - nx, m.z - nz) < m.r) continue;
            check(Math.hypot(m.x - f.x, m.z - f.z) >= m.r, `${at}: inside the ${m.why} mask`);
          }
        }, `${t.def.id} figures`);
        // the special spots are there
        check(spots.some((s) => s.kind === 'theatre'), `${t.def.id}: no theatre spot`);
        if (t.def.id === 'greece-helios') check(spots.some((s) => s.kind === 'temple'), 'no temple spot');
      }
    },
    timeout: 60000,
  },
  {
    name: 'crowd: one InstancedMesh of about 40-tri figures, 8k triangles at most, shadows only on High and Ultra, standing still',
    run: () => {
      const tris = figureGeometry().getAttribute('position').count / 3;
      within(tris, 34, 46, 'figure triangles');
      for (const t of tracks()) within(crowdFigures(t).figures.length * tris, 0, 8000, `${t.def.id} crowd triangles`);
      for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
        const ex = crowd(roadTrack('greece-helios'), ctxFor(q));
        check(ex.object.name === 'greece-crowd', `named ${ex.object.name}`);
        check(ex.object.children.length === 1 && (ex.object.children[0] as THREE.InstancedMesh).isInstancedMesh, 'one InstancedMesh');
        const mesh = ex.object.children[0] as THREE.InstancedMesh;
        check(mesh.castShadow === (q === 'high' || q === 'ultra'), `${q}: castShadow ${mesh.castShadow}`);
        // the camera on the grid: the theatre crowd shows, the temple's does not
        const cam = new THREE.PerspectiveCamera();
        cam.position.set(40, 30, 268);
        ex.update!(0, atm(), cam);
        const shown = mesh.count;
        check(shown >= 36 && shown < crowdFigures(roadTrack('greece-helios')).figures.length, `${shown} figures near the grid`);
        const a = Array.from(mesh.instanceMatrix.array.slice(0, shown * 16));
        ex.update!(0.1, atm(), cam);
        ex.update!(5.3, atm(), cam);
        check(mesh.count === shown && a.every((v, k) => v === mesh.instanceMatrix.array[k]), 'the figures move (Tier 1 stands still)');
        cam.position.set(-3000, 30, 3000);
        ex.update!(6, atm(), cam);
        check(mesh.count === 0, 'far spots are hidden');
        ex.dispose();
      }
    },
    timeout: 60000,
  },
  {
    name: 'crowd figures keep clear of the city\'s other fixed props',
    run: () => {
      for (const t of tracks()) {
        const { spots, figures } = crowdFigures(t);
        const props = (kit.props.fixed?.(t) ?? []).filter((f) => !f.water && !(CHECK_KINDS as readonly string[]).includes(f.kind));
        all(figures.filter((f) => spots[f.spot].kind === 'road'), (f) => {
          for (const p of props) {
            const r = p.radius ?? kit.props.sizes[p.kind].radius * (p.scale ?? 1);
            check(Math.hypot(p.x - f.x, p.z - f.z) >= r, `${t.def.id}: a figure at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) inside ${p.kind}`);
          }
        }, `${t.def.id} figures and props`);
      }
    },
    timeout: 30000,
  },
];
