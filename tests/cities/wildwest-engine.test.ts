// Package PE's engine fields (CITY.md §3.2, §15.3): the defaults change nothing for Japan, and the
// Wild West's values reach the road shader and the gates. Runs in Node: the shaders are patched
// on a stand-in program and read as text.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { selftest, standInShader, WILDWEST_ROAD, WILDWEST_GATE_FRAME } from '../../src/cities/wildwest/selftest/engine';
import { japan } from '../../src/cities/japan';
import { ROUTES } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { buildRoad, type RoadBuild } from '../../src/world/roadMesh';

// buildRoad paints a few canvas textures; a canvas that takes every call and draws nothing will do
const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

const ROUTE = 'japan-gates';
let track: Track;
beforeAll(() => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
  track = new Track(ROUTES[ROUTE]());
});
afterAll(() => vi.unstubAllGlobals());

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
    road = buildRoad(track);
    f(road);
  } finally {
    road?.dispose();
    japan.kit.road = saved.road;
    japan.kit.gateFrame = saved.gateFrame;
    if (saved.road === undefined) delete japan.kit.road;
    if (saved.gateFrame === undefined) delete japan.kit.gateFrame;
  }
}

describe('engine fields (PE)', () => {
  it('selftest: defaults equal the old constants, the city\'s values carry through', () => {
    expect(() => selftest()).not.toThrow();
  });

  it('E2/E3 defaults: Japan\'s road keeps asphalt, lines, kerbs and the steel cantilever with its sign', () => {
    expect(track.gates.length).toBeGreaterThan(0);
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
      expect(named(road, 'gate-steel').length).toBe(track.gates.length);
      expect(named(road, 'gate-sign').length).toBe(track.gates.length);
      expect(named(road, 'kicker').length).toBe(track.gates.length);
      expect(road.gateBarriers.length).toBe(track.gates.length);
    });
  });

  it('E2/E3 with the Wild West\'s values: a dirt road with no lines or kerbs, and no gate steel or sign', () => {
    withKit({ road: WILDWEST_ROAD, gateFrame: WILDWEST_GATE_FRAME }, (road) => {
      const u = roadShader(road).uniforms as Record<string, { value: THREE.Color | number }>;
      expect('#' + (u.uRoadColour.value as THREE.Color).getHexString()).toBe('#a8835a');
      expect('#' + (u.uRoadRuts.value as THREE.Color).getHexString()).toBe('#8a6a46');
      expect('#' + (u.uRoadVerge.value as THREE.Color).getHexString()).toBe('#b89668');
      expect([u.uRoadLines.value, u.uRoadKerbs.value, u.uRoadRutK.value]).toEqual([0, 0, 1]);
      expect(named(road, 'gate-steel').filter((o) => o.visible).length).toBe(0);
      expect(named(road, 'gate-sign').filter((o) => o.visible).length).toBe(0);
      // the kicker and the holographic barrier stay
      expect(named(road, 'kicker').length).toBe(track.gates.length);
      expect(road.gateBarriers.length).toBe(track.gates.length);
      expect(road.gateUniforms.length).toBe(track.gates.length);
    });
    // and Japan's kit is left as it was
    expect(japan.kit.road).toBeUndefined();
    expect(japan.kit.gateFrame).toBeUndefined();
  });

  it('E1/E6\': the world hands the city\'s terrain look to the material and the focus car to extras', () => {
    const src = readFileSync(new URL('../../src/game/world.ts', import.meta.url), 'utf8');
    expect(src).toContain('createTerrainMaterial(this.city.terrain)');
    expect(src).toContain('x.update?.(time, a, camera, focus)');
  });
});
