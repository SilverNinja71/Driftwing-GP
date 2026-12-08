// Package PE's checks (CITY.md §15.3): the four engine fields (§3.2: E1, E2, E3, E6') change
// nothing when a city leaves them out, and carry the Wild West's values through when it sets them.
// No WebGL: the uniforms come from the same helpers the materials use, and the terrain shader is
// patched on a stand-in program to read its source.

import * as THREE from 'three';
import { expect } from 'vitest';
import { terrainLook, createTerrainMaterial } from '../../../world/terrainMesh';
import { buildRoad, roadLook, type RoadBuild } from '../../../world/roadMesh';
import { ROUTES } from '../../../world/routes';
import { Track } from '../../../world/track';
import worldSource from '../../../game/world.ts?raw';
import { japan } from '../../japan';
import { CITY_BY_ID } from '../..';
import type { CityDef, CityKit } from '../../types';
import type { CityExtra } from '../../artTypes';

/** The values the city sets (CITY.md §3.2), once the integrator merges them. */
export const WILDWEST_TERRAIN: NonNullable<CityDef['terrain']> = { rockMix: 0.9, bare: '#e8d3ac' };
export const WILDWEST_ROAD: NonNullable<CityKit['road']> = { colour: '#a8835a', lines: false, kerbs: false, ruts: '#8a6a46', verge: '#b89668' };
export const WILDWEST_GATE_FRAME: CityKit['gateFrame'] = 'none';

/** A shader as three.js hands it to onBeforeCompile, holding only the chunks the patches replace. */
export function standInShader() {
  return {
    uniforms: {} as Record<string, { value: unknown }>,
    vertexShader: '#include <common>\n#include <worldpos_vertex>\n',
    fragmentShader: ['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_maps', 'emissivemap_fragment']
      .map((c) => `#include <${c}>`).join('\n'),
  };
}

function check(ok: boolean, what: string) {
  if (!ok) throw new Error(`engine fields: ${what}`);
}
/** the value as the GPU gets it (a float32) equals the constant the shader used to hold */
function same(v: number, old: number, what: string) {
  check(Math.fround(v) === Math.fround(old), `${what} is ${v}, not ${old}`);
}
function sameRGB(c: THREE.Color, rgb: [number, number, number], what: string) {
  same(c.r, rgb[0], what + '.r'); same(c.g, rgb[1], what + '.g'); same(c.b, rgb[2], what + '.b');
}
function hex(c: THREE.Color, h: string, what: string) {
  check('#' + c.getHexString() === h, `${what} is #${c.getHexString()}, not ${h}`);
}

export function selftest(): void {
  // ---- E1: terrain ----
  check(japan.terrain === undefined, 'Japan sets no terrain look');
  const t0 = terrainLook(japan.terrain);
  same(t0.uRockMix.value, 0.45, 'default rock mix');
  sameRGB(t0.uBare.value, [0.3, 0.235, 0.16], 'default bare colour');
  // a partial field keeps the other default
  sameRGB(terrainLook({ rockMix: 0.9 }).uBare.value, [0.3, 0.235, 0.16], 'bare colour with only rockMix set');
  same(terrainLook({ bare: '#e8d3ac' }).uRockMix.value, 0.45, 'rock mix with only bare set');
  const t1 = terrainLook(WILDWEST_TERRAIN);
  same(t1.uRockMix.value, 0.9, 'Wild West rock mix');
  hex(t1.uBare.value, '#e8d3ac', 'Wild West bare colour');
  // the material reads them: the patched shader declares and uses both, and no longer holds the constants
  const tm = createTerrainMaterial(WILDWEST_TERRAIN);
  const sh = standInShader();
  tm.onBeforeCompile(sh as never, null as never);
  check((sh.uniforms.uRockMix?.value as number) === 0.9, 'terrain material carries uRockMix');
  hex(sh.uniforms.uBare?.value as THREE.Color, '#e8d3ac', 'terrain material uBare');
  check(/uniform float uRockMix;/.test(sh.fragmentShader) && /uniform vec3 uBare;/.test(sh.fragmentShader), 'terrain shader declares the uniforms');
  check(sh.fragmentShader.includes('vKind.y * uRockMix') && sh.fragmentShader.includes('mix(c, uBare *'), 'terrain shader uses the uniforms');
  check(!sh.fragmentShader.includes('vKind.y * 0.45') && !sh.fragmentShader.includes('vec3(0.3, 0.235, 0.16)'), 'terrain shader drops the old constants');
  tm.dispose();

  // ---- E2: road ----
  check(japan.kit.road === undefined, 'Japan sets no road look');
  const r0 = roadLook(japan.kit.road);
  sameRGB(r0.uRoadColour.value, [0.078, 0.078, 0.082], 'default road colour');
  sameRGB(r0.uRoadVerge.value, [0.3, 0.27, 0.23], 'default verge colour');
  check(r0.uRoadLines.value === 1 && r0.uRoadKerbs.value === 1, 'default road keeps lines and kerbs (factor 1)');
  check(r0.uRoadRutK.value === 0, 'default road has no ruts');
  // lines and kerbs stay on unless set false; ruts and verge stay off/default unless set
  const rc = roadLook({ colour: '#a8835a' });
  check(rc.uRoadLines.value === 1 && rc.uRoadKerbs.value === 1 && rc.uRoadRutK.value === 0, 'colour alone keeps lines and kerbs');
  sameRGB(rc.uRoadVerge.value, [0.3, 0.27, 0.23], 'colour alone keeps the verge');
  const r1 = roadLook(WILDWEST_ROAD);
  hex(r1.uRoadColour.value, '#a8835a', 'Wild West road colour');
  check(r1.uRoadLines.value === 0 && r1.uRoadKerbs.value === 0, 'Wild West road has no lines or kerbs');
  check(r1.uRoadRutK.value === 1, 'Wild West road has ruts');
  hex(r1.uRoadRuts.value, '#8a6a46', 'Wild West ruts');
  hex(r1.uRoadVerge.value, '#b89668', 'Wild West verge');

  // ---- E3: gate frame ----
  check(japan.kit.gateFrame === undefined, 'Japan keeps the default gate frame (the cantilever)');

  // ---- E6': the focus car for extras ----
  const focus = new THREE.Vector3(1, 2, 3);
  const got: unknown[][] = [];
  const old: CityExtra = { object: new THREE.Group(), update: (time, atm, camera) => void got.push([time, atm, camera]), dispose() {} };
  const neu: CityExtra = { object: new THREE.Group(), update: (...a) => void got.push(a), dispose() {} };
  const cam = new THREE.PerspectiveCamera();
  old.update?.(1, {} as never, cam, focus);
  neu.update?.(2, {} as never, cam, focus);
  check(got[0].length === 3 && got[0][2] === cam, 'a three-argument extra still gets its three arguments');
  check(got[1][3] === focus, 'a four-argument extra receives the focus car');

  // ---- once the integrator sets the city's values, they are the ones above ----
  const ww = CITY_BY_ID.wildwest;
  if (ww?.terrain) check(JSON.stringify(ww.terrain) === JSON.stringify(WILDWEST_TERRAIN), 'the city\'s terrain look is §3.2\'s');
  if (ww?.kit.road) check(JSON.stringify(ww.kit.road) === JSON.stringify(WILDWEST_ROAD), 'the city\'s road is §3.2\'s');
  if (ww?.kit.gateFrame) check(ww.kit.gateFrame === WILDWEST_GATE_FRAME, 'the city\'s gate frame is §3.2\'s');
}

// ---- the road and gates as built: Japan's route, Japan's kit changed for one build ----
// (buildRoad paints canvas textures: the test file gives this area a stand-in canvas)

let track: Track | null = null;
const gatesTrack = () => (track ??= new Track(ROUTES['japan-gates']()));

function named(road: RoadBuild, name: string) {
  const out: THREE.Object3D[] = [];
  road.group.traverse((o) => { if (o.name === name) out.push(o); });
  return out;
}
function roadShader(road: RoadBuild) {
  const mesh = named(road, 'road-surface')[0] as THREE.Mesh;
  const sh = standInShader();
  (mesh.material as THREE.Material).onBeforeCompile(sh as never, null as never);
  return sh;
}
/** build the route's road with Japan's kit changed for the call */
function withKit(kit: Partial<typeof japan.kit>, f: (road: RoadBuild) => void) {
  const saved = { road: japan.kit.road, gateFrame: japan.kit.gateFrame };
  Object.assign(japan.kit, kit);
  let road: RoadBuild | null = null;
  try {
    road = buildRoad(gatesTrack());
    f(road);
  } finally {
    road?.dispose();
    japan.kit.road = saved.road;
    japan.kit.gateFrame = saved.gateFrame;
    if (saved.road === undefined) delete japan.kit.road;
    if (saved.gateFrame === undefined) delete japan.kit.gateFrame;
  }
}

/** E2/E3 defaults: Japan's road keeps asphalt, lines, kerbs and the steel cantilever with its sign. */
export function checkJapanRoad() {
  const t = gatesTrack();
  expect(t.gates.length).toBeGreaterThan(0);
  withKit({}, (road) => {
    const sh = roadShader(road);
    const u = sh.uniforms as Record<string, { value: THREE.Color | number }>;
    expect((u.uRoadColour.value as THREE.Color).toArray().map(Math.fround)).toEqual([0.078, 0.078, 0.082].map(Math.fround));
    expect((u.uRoadVerge.value as THREE.Color).toArray().map(Math.fround)).toEqual([0.3, 0.27, 0.23].map(Math.fround));
    expect([u.uRoadLines.value, u.uRoadKerbs.value, u.uRoadRutK.value]).toEqual([1, 1, 0]);
    const f = sh.fragmentShader;
    expect(f).toMatch(/uniform vec3 uRoadColour;.*uniform vec3 uRoadVerge;/);
    expect(f).toContain('vec3 asphalt = uRoadColour *');
    expect(f).toContain('vec3 gravel = uRoadVerge *');
    expect(f).toContain('* curb * uRoadKerbs;');
    expect(f).toContain('* (1.0 - curbZone) * uRoadLines;');
    expect(f).toContain('if (uRoadRutK > 0.0)');
    expect(f).not.toContain('vec3(0.078, 0.078, 0.082)');
    expect(named(road, 'gate-steel').length).toBe(t.gates.length);
    expect(named(road, 'gate-sign').length).toBe(t.gates.length);
    expect(named(road, 'kicker').length).toBe(t.gates.length);
    expect(road.gateBarriers.length).toBe(t.gates.length);
  });
}

/** E2/E3 with the Wild West's values: a dirt road with no lines or kerbs, and no gate steel or sign. */
export function checkWildWestRoad() {
  const t = gatesTrack();
  withKit({ road: WILDWEST_ROAD, gateFrame: WILDWEST_GATE_FRAME }, (road) => {
    const u = roadShader(road).uniforms as Record<string, { value: THREE.Color | number }>;
    expect('#' + (u.uRoadColour.value as THREE.Color).getHexString()).toBe('#a8835a');
    expect('#' + (u.uRoadRuts.value as THREE.Color).getHexString()).toBe('#8a6a46');
    expect('#' + (u.uRoadVerge.value as THREE.Color).getHexString()).toBe('#b89668');
    expect([u.uRoadLines.value, u.uRoadKerbs.value, u.uRoadRutK.value]).toEqual([0, 0, 1]);
    expect(named(road, 'gate-steel').filter((o) => o.visible).length).toBe(0);
    expect(named(road, 'gate-sign').filter((o) => o.visible).length).toBe(0);
    // the kicker and the holographic barrier stay
    expect(named(road, 'kicker').length).toBe(t.gates.length);
    expect(road.gateBarriers.length).toBe(t.gates.length);
    expect(road.gateUniforms.length).toBe(t.gates.length);
  });
  // and Japan's kit is left as it was
  expect(japan.kit.road).toBeUndefined();
  expect(japan.kit.gateFrame).toBeUndefined();
}

/** E1/E6': the world hands the city's terrain look to the material and the focus car to extras. */
export function checkWorldPlumbing() {
  expect(worldSource).toContain('createTerrainMaterial(this.city.terrain)');
  expect(worldSource).toContain('x.update?.(time, a, camera, focus)');
}

/** For the city's test file (CITY.md §15.1). */
export const TESTS: [string, () => void][] = [
  ['engine fields: defaults change nothing, the city\'s values carry through', selftest],
  ['E2/E3 defaults: Japan\'s road keeps asphalt, lines, kerbs and the gate steel', checkJapanRoad],
  ['E2/E3 with the Wild West\'s values: a dirt road, no gate steel or sign', checkWildWestRoad],
  ['E1/E6\': the world passes the terrain look and the focus car', checkWorldPlumbing],
];
