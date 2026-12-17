// Package P4's acceptance checks (CITY.md 15, P4): the villages' houses and the landmark props.
// Each entry throws on a miss.

import * as THREE from 'three';
import { check, near, within, all, type Spec } from './assert';
import {
  townFixed, townHouses, landmarkProps, districtOf, corridorGap, alongGlide, baseY, rampGap, slopeAt, houseDims,
  TOWN_SIZES, TOWN_RULES, HOUSE_KINDS, onQuayStrip, GRID_CHAPEL, nearStraight, type HouseKind,
} from '../town';
import { harbourFixed, HARBOUR_SIZES } from '../harbour';
import { CHURCHES, CHAPELS, KAMARA, MILLS, SITE_MASKS } from '../places';
import { roadTrack, ROAD_IDS } from '../roadGrid';
import { greekBiome } from '../land';
import { VILLAGE_SHAPES, millWheels } from '../art/village';
import { Baker } from '../art/geo';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { PRESETS } from '../../../render/quality';
import type { FixedProp } from '../../types';

const houses = () => townHouses();
const tracks = () => ROAD_IDS.map((id) => roadTrack(id));
const isHouse = (k: string) => (HOUSE_KINDS as readonly string[]).includes(k);
const r = (p: FixedProp) => p.radius ?? TOWN_SIZES[p.kind].radius * (p.scale ?? 1);
const f1 = (v: number) => v.toFixed(1);

/** A fixed prop as buildProps sees it (at the origin). */
function asItem(p: FixedProp): PropItem {
  const s = p.scale ?? 1;
  return {
    kind: p.kind, x: 0, y: 0, z: 0, rot: 0, radius: r(p), height: p.height ?? TOWN_SIZES[p.kind].height * s,
    variant: p.variant ?? 0.5, water: false, scale: s, arch: p.arch, underGlide: p.underGlide,
  };
}

function bake(p: FixedProp) {
  const b = new Baker();
  VILLAGE_SHAPES[p.kind](b, asItem(p));
  return b;
}

/** CITY.md 7.6's prop-landmark clearances beyond the corridor (centre gap minus CITY's radius), per route. */
const LANDMARK_GAPS: [kind: string, x: number, z: number, cityR: number, route: string, gap: number][] = [
  ['church', -1180, -312, 9, 'greece-helios', 5.3],
  ['bell_tower', -1240, -306, 2.9, 'greece-helios', 12.5],
  ['church', -1330, -372, 6.3, 'greece-helios', 15.6],
  ['church', -1080, -322, 6.3, 'greece-helios', 13.1],
  ['church_byz', -170, 322, 7, 'greece-helios', 49.2],
  ['church_byz', -170, 322, 7, 'greece-akropolis', 51.5],
  ['chapel', -785, -362, 5, 'greece-helios', 23.4],
  ['chapel', -445, -410, 5, 'greece-helios', 9.9],
  ['chapel', -1650, -438, 4.3, 'greece-helios', 11.3],
  ...([15.5, 26.9, 33.0, 29.0, 17.8].map((g, k) => ['mill_tower', MILLS[k].x, MILLS[k].z, 3.4, 'greece-helios', g]) as [string, number, number, number, string, number][]),
];

export const SPECS: Spec[] = [
  {
    name: 'Kato Poli 300-380 houses and Asprochori 190-240, in the mix of CITY.md 8.1',
    run: () => {
      const count: Record<string, Record<string, number>> = { kato: {}, aspro: {} };
      for (const h of houses()) {
        check(isHouse(h.kind), `${h.kind} is not a house kind`);
        const k = h.kind === 'house_cave' ? 'house_vault' : h.kind;
        const d = districtOf(h);
        count[d][k] = (count[d][k] ?? 0) + 1;
      }
      const total = (d: string) => Object.values(count[d]).reduce((a, b) => a + b, 0);
      within(total('kato'), 300, 380, 'Kato Poli houses');
      within(total('aspro'), 190, 240, 'Asprochori houses');
      const mix: Record<string, [string, number][]> = {
        kato: [['house_cube', 0.4], ['house_stack', 0.35], ['house_vault', 0.1], ['house_neo', 0.15]],
        aspro: [['house_cube', 0.4], ['house_stack', 0.35], ['house_vault', 0.25]],
      };
      for (const d of ['kato', 'aspro']) {
        for (const [k, share] of mix[d]) near((count[d][k] ?? 0) / total(d), share, 0.03, `${d} ${k} share`);
      }
      check(houses().some((h) => h.kind === 'house_cave'), 'Asprochori has cave houses');
    },
    timeout: 30000,
  },
  {
    name: 'every house clears both corridors (9.4 / 5.0 m + r), the masks, the Rock, the water and the slopes',
    run: () => {
      const ts = tracks();
      all(houses(), (h) => {
        const need = (districtOf(h) === 'kato' ? TOWN_RULES.katoRoad : TOWN_RULES.asproRoad) + r(h);
        for (const t of ts) {
          const g = corridorGap(t, h.x, h.z);
          check(g >= need - 1e-6, `${h.kind} (${f1(h.x)}, ${f1(h.z)}): ${f1(g)} m from ${t.def.id}'s corridor, needs ${f1(need)}`);
          check(t.terrainHeight(h.x, h.z) > 0, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) stands in water on ${t.def.id}`);
        }
        for (const m of SITE_MASKS) check(Math.hypot(h.x - m.x, h.z - m.z) >= m.r, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) inside the ${m.why} mask`);
        check(greekBiome(h.x, h.z) !== 'rock', `${h.kind} (${f1(h.x)}, ${f1(h.z)}) on the Rock`);
        if (districtOf(h) === 'kato') {
          check(slopeAt(h.x, h.z).slope <= TOWN_RULES.katoSlope, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) on a slope over 0.35`);
          check(greekBiome(h.x, h.z) === 'town', `${h.kind} (${f1(h.x)}, ${f1(h.z)}) outside the town biome`);
        } else check(greekBiome(h.x, h.z) === 'village', `${h.kind} (${f1(h.x)}, ${f1(h.z)}) outside the village biome`);
      }, 'houses');
    },
    timeout: 60000,
  },
  {
    name: 'houses keep 3 m clear of the landmark props, the harbour\'s props and each other, and off the quay strip',
    run: () => {
      const hs = houses(), lm = landmarkProps(), hb = harbourFixed(roadTrack('greece-helios'));
      const rr = (p: FixedProp) => p.radius ?? (TOWN_SIZES[p.kind] ?? HARBOUR_SIZES[p.kind]).radius * (p.scale ?? 1);
      all(hs, (h) => {
        check(!onQuayStrip(h.x, h.z), `${h.kind} (${f1(h.x)}, ${f1(h.z)}) on the quay strip`);
        for (const o of [...lm, ...hb, ...hs]) {
          if (o === h) continue;
          const gap = Math.hypot(h.x - o.x, h.z - o.z) - r(h) - rr(o);
          check(gap >= TOWN_RULES.gap - 1e-6, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) ${gap.toFixed(2)} m from ${o.kind} (${f1(o.x)}, ${f1(o.z)})`);
        }
      }, 'house spacing');
    },
  },
  {
    name: 'near flights: 12.6 m + r from every glide line, the Lion street low under its band, 8 m by the ramps',
    run: () => {
      const ts = tracks(), lion = roadTrack('greece-akropolis').gates[0];
      let street = 0;
      all(houses(), (h) => {
        for (const t of ts) {
          for (const g of t.gates) {
            const a = alongGlide(g, h.x, h.z);
            if (a.off >= 12.6 + r(h)) continue;
            check(!!h.underGlide && g === lion, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) ${f1(a.off)} m from a glide line`);
            check(a.t >= 0.35 && a.t <= 0.65, `underGlide house at t ${a.t.toFixed(2)}`);
            check(h.height! <= 8 + 1e-6, `underGlide house ${f1(h.height!)} m tall`);
            const top = baseY(t, h.x, h.z, r(h)) + h.height!;
            check(a.y - top >= TOWN_RULES.underGap - 1e-6, `underGlide house top only ${f1(a.y - top)} m under the line`);
          }
        }
        if (h.underGlide) street++;
        if (rampGap(h.x, h.z) - r(h) < 20) check(h.height! <= 8 + 1e-6, `${h.kind} (${f1(h.x)}, ${f1(h.z)}) ${f1(h.height!)} m tall by a ramp`);
        check(h.height! < 10, `${h.kind} ${f1(h.height!)} m tall`);
      }, 'houses near flights');
      check(street >= 8, `the Lion street has ${street} houses`);
    },
    timeout: 30000,
  },
  {
    name: 'townFixed is deterministic and the same on both routes',
    run: () => {
      const [a, b] = tracks();
      const first = JSON.stringify(townFixed(a));
      check(first === JSON.stringify(townFixed(a)), 'a second call differs');
      check(first === JSON.stringify(townFixed(b)), 'the other route differs');
    },
  },
  {
    name: 'placeProps keeps every town prop on both routes',
    run: () => {
      for (const t of tracks()) {
        const placed = placeProps(t);
        const want = townFixed(t);
        const missing = want.filter((p) => !placed.some((q) => q.kind === p.kind && q.x === p.x && q.z === p.z));
        check(missing.length === 0, `${t.def.id}: ${missing.length} town props dropped (${missing.slice(0, 3).map((p) => p.kind).join(', ')})`);
      }
    },
    timeout: 60000,
  },
  {
    name: 'the landmark props stand at CITY.md 7.5\'s positions with 7.6\'s clearances',
    run: () => {
      const lm = landmarkProps();
      const find = (kind: string, x: number, z: number) => lm.find((p) => p.kind === kind && Math.hypot(p.x - x, p.z - z) <= 0.5);
      for (const c of CHURCHES) {
        const kind = c.id === 'bell_tower' ? 'bell_tower' : c.id === 'kato_poli' ? 'church_byz' : 'church';
        const p = find(kind, c.x, c.z);
        check(!!p, `no ${kind} at (${c.x}, ${c.z})`);
        near(p!.y!, c.y, 0.5, `${c.id} y`);
      }
      for (const c of CHAPELS) near(find('chapel', c.x, c.z)!.y!, c.y, 0.5, `chapel ${c.id} y`);
      check(MILLS.every((m) => !!find('mill_tower', m.x, m.z)), 'five mill towers');
      check(lm.filter((p) => p.kind === 'mill_tower').every((p) => p.rot === 0), 'the sails face south');
      const k = find('kamara', KAMARA.x, KAMARA.z)!;
      check(!!k, 'the kamara');
      near(k.y!, KAMARA.y, 0.5, 'kamara y');
      near(k.rot, KAMARA.rot, 1e-6, 'kamara rot');
      check(JSON.stringify(k.arch) === JSON.stringify({ half: 14.4, clear: 8.6, post: 1.7 }), 'kamara arch');
      all(LANDMARK_GAPS, ([kind, x, z, cityR, id, gap]) => {
        const g = corridorGap(roadTrack(id), x, z) - cityR;
        check(g >= gap - 0.3, `${kind} (${x}, ${z}) ${f1(g)} m beyond ${id}'s corridor, CITY.md has ${gap}`);
      }, 'landmark clearances');
      // the bell tower (over 10 m) and the cove chapel keep far from the glide lines
      for (const t of tracks()) for (const g of t.gates) {
        for (const p of lm) {
          if (p.arch) continue;
          const a = alongGlide(g, p.x, p.z);
          check(a.off - r(p) >= 28.6 || (p.height ?? TOWN_SIZES[p.kind].height) <= 10, `${p.kind} ${f1(a.off)} m from a glide line`);
        }
      }
    },
    timeout: 30000,
  },
  {
    name: 'the kamara passes the arch rule: posts 2.5 m beyond the wall line behind stone, beam 6.5 m over the road',
    run: () => {
      const t = roadTrack('greece-helios');
      const k = landmarkProps().find((p) => p.kind === 'kamara')!;
      const { half, clear, post } = k.arch!;
      const ux = Math.cos(k.rot), uz = -Math.sin(k.rot);
      for (const side of [-1, 1]) {
        const x = k.x + ux * half * side, z = k.z + uz * half * side;
        const wall = corridorGap(t, x, z) - 0.4 - post;
        check(wall >= 2.5, `post ${wall.toFixed(2)} m beyond the wall line`);
        near(wall, 3.1, 0.3, 'post beyond the wall line (CITY.md 3.10)');
        check(t.barrierAt(t.nearestGlobal(x, z)) === 'stone', `post with a ${t.barrierAt(t.nearestGlobal(x, z))} barrier`);
      }
      let high = -Infinity;
      for (let i = 0; i < t.n; i++) {
        const rx = t.x[i] - k.x, rz = t.z[i] - k.z;
        if (Math.abs(rx * ux + rz * uz) <= half && Math.abs(rx * -uz + rz * ux) <= 2) high = Math.max(high, t.y[i]);
      }
      check(high > -Infinity, 'the road runs under the kamara');
      check(k.y! + clear - high >= 6.5, `beam ${(k.y! + clear - high).toFixed(2)} m above the road`);
      // the shape: the soffit is at least `clear` over the base everywhere above the corridor
      const b = bake(k), pos = b.geometry().getAttribute('position');
      const hw = t.halfW[t.nearestGlobal(k.x, k.z)] + t.shoulder;
      let low = Infinity;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        if (Math.abs(x) < hw && y > 0.5) low = Math.min(low, y);
      }
      check(low >= clear - 0.05, `vault ${low.toFixed(2)} m over the road at the wall line`);
    },
    timeout: 30000,
  },
  {
    name: 'every shape fits its item (height and radius) and the town props stay under 45k triangles',
    run: () => {
      let tris = 0;
      all(townFixed(roadTrack('greece-helios')), (p) => {
        const b = bake(p);
        tris += b.tris;
        const g = b.geometry(), pos = g.getAttribute('position');
        let top = -Infinity, rad = 0;
        for (let i = 0; i < pos.count; i++) {
          top = Math.max(top, pos.getY(i));
          rad = Math.max(rad, Math.hypot(pos.getX(i), pos.getZ(i)));
        }
        const it = asItem(p), s = p.scale ?? 1;
        check(top * s <= it.height + 0.01, `${p.kind} top ${(top * s).toFixed(2)} over its height ${it.height.toFixed(2)}`);
        if (isHouse(p.kind)) check(rad <= it.radius + 0.01, `${p.kind} reaches ${rad.toFixed(2)} m, radius ${it.radius.toFixed(2)}`);
        if (isHouse(p.kind)) {
          const d = houseDims(p.kind as HouseKind, p.variant!, p.height);
          near(d.top, p.height!, 1e-6, 'house dims agree');
        }
        g.dispose();
      }, 'shapes');
      check(tris <= 45000, `town props ${tris} triangles`);
    },
    timeout: 60000,
  },
  {
    name: 'the grid chapel clears both corridors by 5 m + r, the masks and the flights; no neo house by the Theatre Straight',
    run: () => {
      const p = landmarkProps().find((q) => q.kind === 'chapel' && q.x === GRID_CHAPEL.x && q.z === GRID_CHAPEL.z)!;
      check(!!p, 'the grid chapel');
      for (const t of tracks()) {
        const g = corridorGap(t, p.x, p.z) - r(p);
        check(g >= 5.0, `grid chapel ${f1(g)} m beyond ${t.def.id}'s corridor`);
        for (const gt of t.gates) check(alongGlide(gt, p.x, p.z).off - r(p) >= 28.6, 'grid chapel by a glide line');
      }
      check(SITE_MASKS.filter((m) => !m.why.startsWith('grid chapel')).every((m) => Math.hypot(m.x - p.x, m.z - p.z) >= m.r + r(p)), 'grid chapel in a site mask');
      check(rampGap(p.x, p.z) - r(p) >= TOWN_RULES.rampNear, 'grid chapel by a ramp');
      const neo = houses().filter((h) => h.kind === 'house_neo' && nearStraight(h.x, h.z));
      check(neo.length === 0, `${neo.length} neoclassical houses by the Theatre Straight`);
      const k = bake(landmarkProps().find((q) => q.kind === 'kamara')!).tris;
      check(k <= 1500, `kamara ${k} triangles`);
    },
    timeout: 30000,
  },
  {
    name: 'the mill wheels are one InstancedMesh of 5, turning on Medium and still on Low',
    run: () => {
      const t = roadTrack('greece-helios');
      const atm = { lights: 0 } as Parameters<NonNullable<ReturnType<typeof millWheels>['update']>>[1];
      const cam = new THREE.PerspectiveCamera();
      for (const preset of [PRESETS.low, PRESETS.medium]) {
        const ex = millWheels(t, { shadows: true, preset, renderer: null });
        check(ex.object.name === 'greece-mill-wheels', 'named greece-mill-wheels');
        const meshes: THREE.InstancedMesh[] = [];
        ex.object.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) meshes.push(o as THREE.InstancedMesh); });
        check(meshes.length === 1 && meshes[0].count === 5, `${preset.name}: ${meshes.length} instanced meshes`);
        const before = Array.from(meshes[0].instanceMatrix.array);
        ex.update!(1.3, atm, cam);
        const moved = Array.from(meshes[0].instanceMatrix.array).some((v, i) => Math.abs(v - before[i]) > 1e-6);
        check(moved === (preset.name !== 'low'), `${preset.name}: wheels ${moved ? 'turn' : 'stand still'}`);
        check(meshes[0].geometry.getAttribute('position').count / 3 === 264, 'a wheel is 264 triangles');
        ex.dispose();
      }
    },
  },
];
