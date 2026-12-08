// Package P6's acceptance checks (CITY.md 15, P6): the six scenery kinds, pick and drop, the
// colours by t, the cypress rows, the scenery's cost on Medium and the birds. Each entry throws on
// a miss. (tests/scenery-float.test.ts checks the rocks and shrubs on both Greek routes itself.)

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { check, near, within, all, type Spec } from './assert';
import { scenery, pick, SCENERY_KINDS } from '../trees';
import { rowsFixed, ROW_TREES, ROW_SIZES } from '../rows';
import { sceneryGeometry, sceneryColour, TREE_SHAPES } from '../art/trees';
import { birds, BIRD_COUNT } from '../art/life';
import { Baker } from '../art/geo';
import { SITE_MASKS } from '../places';
import { distAny, roadTrack, ROAD_IDS } from '../roadGrid';
import { GREECE_LAND } from '../land';
import { Track } from '../../../world/track';
import { ROUTES } from '../../../world/routes';
import { placeScenery, corridorDistance, glideDistance, GLIDE_HALF_WIDTH } from '../../../world/sceneryLayout';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { buildScenery } from '../../../world/scenery';
import { PRESETS } from '../../../render/quality';
import type { QualityName } from '../../../core/save';
import type { Atmosphere } from '../../../render/tod';

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** CITY.md 9.1: [LOD0, LOD1] triangles, radius, bands. `max`: the olive's are ceilings. */
const TABLE: Record<string, { tris: [number, number]; max?: boolean; radius: number; bands: [number, number, number][] }> = {
  olive: { tris: [216, 50], max: true, radius: 2.9, bands: [[0.4, 0, 2], [2.6, 2, 5.5]] },
  cypress: { tris: [192, 90], radius: 0.95, bands: [[0.9, 0, 11]] },
  pine: { tris: [356, 50], radius: 5.2, bands: [[0.4, 0, 6], [4.2, 6, 10]] },
  shrub: { tris: [80, 40], radius: 1.3, bands: [[1.2, 0, 1.3]] },
  rock: { tris: [80, 20], radius: 1.6, bands: [[1.4, 0, 1.1]] },
  agave: { tris: [56, 21], radius: 1.3, bands: [[1.0, 0, 1.3]] },
};
const TREES = new Set(['olive', 'cypress', 'pine']);
const RNDS = Array.from({ length: 41 }, (_, k) => k / 40.0001);

/** Scenery draw calls and triangles from a race camera along the route (CITY.md 9.1, as
 *  atmo/scatter-cut.ts counts them, but with the engine's own placeScenery, buildScenery and
 *  cell update): the camera 6.5 m behind and 2.6 m over every 8 m of road, 60° tall, 16:9. */
export function sceneryCost(route: string, preset: QualityName) {
  const P = PRESETS[preset];
  const track = new Track(ROUTES[route]());
  const items = placeScenery(track, P.scenery, placeProps(track));
  const b = buildScenery(items, new THREE.MeshStandardMaterial(), false, 'greece');
  const per: Record<string, [number, number]> = {};
  for (const k of SCENERY_KINDS) per[k] = [tris(sceneryGeometry(k, 0)), tris(sceneryGeometry(k, 1))];
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, P.far);
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  const meshes = b.group.children as THREE.InstancedMesh[];
  const draws: number[] = [], tri: number[] = [];
  const step = Math.max(1, Math.round(8 / track.ds)), down = Math.tan((4 * Math.PI) / 180);
  for (let i = 0; i < track.raceEnd; i += step) {
    const j = Math.min(track.n - 1, i + 2);
    let fx = track.x[j] - track.x[i], fz = track.z[j] - track.z[i];
    const l = Math.hypot(fx, fz) || 1;
    fx /= l; fz /= l;
    cam.position.set(track.x[i] - fx * 6.5, track.y[i] + 2.6, track.z[i] - fz * 6.5);
    cam.lookAt(cam.position.x + fx * 10, cam.position.y - down * 10, cam.position.z + fz * 10);
    cam.updateMatrixWorld();
    b.update(cam, P.sceneryDistance);
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let d = 0, t = 0;
    for (const m of meshes) {
      if (!m.visible || !m.count || m.name.startsWith('shadow-') || !fr.intersectsObject(m)) continue;
      const kind = m.name.split('-')[0], simple = m.name.endsWith('~1') || m.name.includes('-f');
      d++;
      t += m.count * per[kind][simple ? 1 : 0];
    }
    draws.push(d);
    tri.push(t);
  }
  b.dispose();
  const q = (a: number[], p: number) => [...a].sort((u, v) => u - v)[Math.min(a.length - 1, Math.floor(p * a.length))];
  return { items: items.length, p95: [q(draws, 0.95), q(tri, 0.95)], max: [Math.max(...draws), Math.max(...tri)] };
}

const ATM = { hour: 18.5, lights: 0 } as unknown as Atmosphere;

export const SPECS: Spec[] = [
  {
    name: 'six kinds, named as CITY.md 9.1, with its triangles, radii and bands',
    run() {
      check(JSON.stringify(scenery.kinds) === JSON.stringify(['olive', 'cypress', 'pine', 'shrub', 'rock', 'agave']), `kinds ${scenery.kinds}`);
      check(JSON.stringify([...scenery.shadowless].sort()) === JSON.stringify(['agave', 'shrub']), `shadowless ${scenery.shadowless}`);
      all(Object.entries(TABLE), ([k, w]) => {
        const got = [0, 1].map((l) => tris(sceneryGeometry(k, l)));
        for (let l = 0; l < 2; l++) {
          if (w.max) check(got[l] <= w.tris[l], `${k} LOD${l}: ${got[l]} tris over ${w.tris[l]}`);
          else near(got[l], w.tris[l], w.tris[l] * 0.05, `${k} LOD${l} tris`);
        }
        near(scenery.radius[k], w.radius, 1e-9, `${k} radius`);
        check(JSON.stringify(scenery.bands[k]) === JSON.stringify(w.bands), `${k} bands ${JSON.stringify(scenery.bands[k])}`);
        // every shape stands on its base and fits its bands' height
        const g = sceneryGeometry(k, 0);
        g.computeBoundingBox();
        within(g.boundingBox!.min.y, -0.12, 0.01, `${k} base`);
        within(g.boundingBox!.max.y, 0.5, w.bands[w.bands.length - 1][2] * 1.15, `${k} top`);
      }, 'kinds');
    },
  },
  {
    name: 'pick: trees only in the far band, rocks only on rock, caldera and scrub, nothing on the sites',
    timeout: 30000,
    run() {
      const misses: string[] = [];
      let far = 0, near0 = 0;
      for (let x = -2300; x <= 900; x += 37) for (let z = -800; z <= 700; z += 41) {
        const h = GREECE_LAND.height(x, z);
        if (h < 1) continue;
        const biome = GREECE_LAND.biome(x, z), d = distAny(x, z);
        const slope = Math.hypot(GREECE_LAND.height(x + 1.6, z) - h, GREECE_LAND.height(x, z + 1.6) - h) / 1.6;
        for (const r of RNDS) {
          const k = pick(biome, x, z, h, slope, r);
          if (!k) continue;
          if (d >= 150) { far++; if (!TREES.has(k)) misses.push(`${k} at (${x}, ${z}), ${d.toFixed(0)} m from the road`); }
          else near0++;
          if (k === 'rock' && biome !== 'rock' && biome !== 'caldera' && biome !== 'scrub') misses.push(`rock on ${biome} at (${x}, ${z})`);
        }
      }
      check(far > 100 && near0 > 100, `too few picks to judge: far ${far}, near ${near0}`);
      for (const m of SITE_MASKS) for (const [dx, dz] of [[0, 0], [0.7, 0], [0, -0.7], [-0.5, 0.5]]) {
        const x = m.x + dx * m.r, z = m.z + dz * m.r;
        for (const b of ['olive', 'scrub', 'town', 'rock', 'village', 'plateau']) for (const r of RNDS) {
          const k = pick(b, x, z, 20, 0.1, r);
          if (k) misses.push(`${k} inside the ${m.why} mask`);
        }
      }
      check(misses.length === 0, `${misses.length} bad picks\n  ${misses.slice(0, 12).join('\n  ')}`);
    },
  },
  {
    name: 'drop and scale as CITY.md 9.1',
    run() {
      for (const s of [0, 0.2, 0.5, 1.1]) for (const sc of [0.5, 1, 1.6]) {
        near(scenery.drop('rock', sc, s, 'scrub'), (0.3 + 0.9 * s) * sc, 1e-9, 'rock drop');
        near(scenery.drop('shrub', sc, s, 'scrub'), 0.2 + 0.65 * s * sc, 1e-9, 'shrub drop');
        near(scenery.drop('agave', sc, s, 'caldera'), 0.1 + 0.6 * s * sc, 1e-9, 'agave drop');
        for (const k of TREES) near(scenery.drop(k, sc, s, 'olive'), 0.3 + 1.5 * s, 1e-9, `${k} drop`);
      }
      for (const v of [0, 0.5, 1]) for (const k of SCENERY_KINDS) near(scenery.scale(k, v, true), scenery.scale(k, v, false), 1e-9, `${k} scale far = near`);
      near(scenery.scale('shrub', 0.5, false), 1.05, 1e-9, 'shrub scale');
      near(scenery.scale('rock', 0.5, false), 1.15, 1e-9, 'rock scale');
      near(scenery.scale('agave', 0.5, false), 1.0, 1e-9, 'agave scale');
      near(scenery.scale('olive', 0.5, false), 1.03, 1e-9, 'olive scale');
      near(scenery.scale('cypress', 0.5, false), 1.03 * 1.125, 1e-9, 'cypress scale x stretch');
    },
  },
  {
    name: 'sceneryColour gives CITY.md 9.2\'s colours by t',
    run() {
      const c = new THREE.Color(), w = new THREE.Color();
      const at = (kind: string, t: number, hex: string, k: number) => {
        sceneryColour(kind, t, c);
        w.set(hex).multiplyScalar(k);
        check(Math.abs(c.r - w.r) + Math.abs(c.g - w.g) + Math.abs(c.b - w.b) < 2e-3, `${kind} at t ${t}: ${c.getHexString()} not ${hex} x ${k}`);
      };
      at('shrub', 0, '#4b5d35', 0.94); at('shrub', 0.25, '#4b5d35', 1.0); at('shrub', 0.7, '#7c8360', 1.0);
      at('shrub', 0.925, '#d97a9a', 1.0); at('shrub', 0.975, '#efe7dc', 1.0); at('shrub', 1, '#efe7dc', 1.06);
      at('rock', 0.1, '#c2b49b', 0.94 + 0.12 * (0.1 / 0.33)); at('rock', 0.5, '#5d4438', 0.94 + 0.12 * (0.17 / 0.33));
      at('rock', 0.83, '#7d746b', 0.94 + 0.12 * (0.17 / 0.34));
      for (const k of ['olive', 'cypress', 'pine', 'agave']) for (const t of [0, 0.5, 1]) {
        sceneryColour(k, t, c);
        near(c.r, 0.86 + 0.26 * t, 1e-6, `${k} jitter`);
        check(c.r === c.g && c.g === c.b, `${k} jitter is grey`);
      }
    },
  },
  {
    name: 'the 78 cypress-row trees of rows-city.json, clear of both corridors and glide lines',
    timeout: 60000,
    run() {
      const src = JSON.parse(readFileSync(fileURLToPath(new URL('../../../../docs/cities/greece/city/rows-city.json', import.meta.url)), 'utf8')) as { x: number; z: number; scale: number }[];
      const rows = rowsFixed(roadTrack(ROAD_IDS[0]));
      check(rows.length === 78 && src.length === 78 && ROW_TREES.length === 78, `${rows.length} rows`);
      rows.forEach((r, i) => check(r.kind === 'cypress_row' && r.x === src[i].x && r.z === src[i].z && r.scale === src[i].scale, `row ${i} differs from the json`));
      const worst: string[] = [];
      for (const id of ROAD_IDS) {
        const t = new Track(ROUTES[id]());
        all(rows, (r) => {
          const rad = ROW_SIZES.cypress_row.radius * (r.scale ?? 1);
          const road = corridorDistance(t, r.x, r.z) - rad, glide = glideDistance(t, r.x, r.z) - rad - GLIDE_HALF_WIDTH;
          check(road >= 5.0, `${id}: row tree (${r.x}, ${r.z}) ${road.toFixed(2)} m beyond the corridor`);
          check(glide + GLIDE_HALF_WIDTH >= 28.6, `${id}: row tree (${r.x}, ${r.z}) ${(glide + GLIDE_HALF_WIDTH).toFixed(2)} m + r from a glide line`);
        }, `${id} rows`);
        const kept = placeProps(t).filter((p: PropItem) => p.kind === 'cypress_row').length;
        if (kept !== 78) worst.push(`${id} keeps ${kept} of 78`);
      }
      check(!worst.length, worst.join('; '));
      // the shape: the scenery cypress's detailed triangles, standing on its base
      const b = new Baker();
      TREE_SHAPES.cypress_row(b, { kind: 'cypress_row', x: 0, y: 0, z: 0, rot: 0, radius: 1, height: 12, variant: 0.5, scale: 1 } as PropItem);
      near(b.tris, 192, 0, 'cypress_row tris');
    },
  },
  {
    name: 'scenery cost on Medium within CITY.md 15 P6 (Helios p95 60 / 180k, Akropolis p95 80 / 215k, max 85 / 235k)',
    timeout: 120000,
    run() {
      const h = sceneryCost('greece-helios', 'medium'), a = sceneryCost('greece-akropolis', 'medium');
      const s = `Helios ${h.p95} max ${h.max}; Akropolis ${a.p95} max ${a.max}`;
      check(h.p95[0] <= 60 && h.p95[1] <= 180000, `Helios p95 over: ${s}`);
      check(a.p95[0] <= 80 && a.p95[1] <= 215000, `Akropolis p95 over: ${s}`);
      for (const m of [h.max, a.max]) check(m[0] <= 85 && m[1] <= 235000, `max over: ${s}`);
    },
  },
  {
    name: 'birds: 20 / 51 / 74 / 100 on Low / Medium / High / Ultra, one call of 8-triangle birds',
    run() {
      const t = roadTrack(ROAD_IDS[0]);
      for (const p of ['low', 'medium', 'high', 'ultra'] as QualityName[]) {
        const ex = birds(t, { shadows: true, preset: PRESETS[p], renderer: null });
        const mesh = ex.object as THREE.InstancedMesh;
        check(ex.object.name === 'greece-birds' && mesh.isInstancedMesh && ex.object.children.length === 0, 'one InstancedMesh named greece-birds');
        check(mesh.count === BIRD_COUNT[p], `${p}: ${mesh.count} birds, want ${BIRD_COUNT[p]}`);
        near(tris(mesh.geometry), 8, 0, 'bird tris');
        check(!mesh.castShadow, 'birds cast no shadow');
        ex.update!(10, ATM, new THREE.PerspectiveCamera());
        const e = mesh.instanceMatrix.array as Float32Array;
        let flying = 0;
        for (let i = 0; i < mesh.count; i++) if (e[i * 16 + 13] > -400) flying++;
        check(flying === BIRD_COUNT[p] && mesh.visible, `${p} at 18.5 h: ${flying} flying`);
        ex.update!(10, { ...ATM, hour: 2 } as Atmosphere, new THREE.PerspectiveCamera());
        check(!mesh.visible, `${p}: birds at 2 h`);
        ex.dispose();
      }
    },
  },
];
