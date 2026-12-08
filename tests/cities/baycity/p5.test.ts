// The bay city, P5: nature and ground paint (CITY.md 15, P5's acceptance; sections 4.3 and 9).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { placeScenery } from '../../../src/world/sceneryLayout';
import { noScatter, inFortHillStrip } from '../../../src/cities/baycity/places';
import { bayHeight, bayBiome } from '../../../src/cities/baycity/region';
import { paintGround, PALETTE, gridStreetDist } from '../../../src/cities/baycity/ground';
import { scenery, pick, ART_OFF } from '../../../src/cities/baycity/trees';
import { sceneryGeometry, sceneryColour } from '../../../src/cities/baycity/art/trees';
import type { GroundSample } from '../../../src/cities/types';

const city = CITY_BY_ID.baycity;

const srgb = (c: number) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const hex = (h: string) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const sample = (): GroundSample => Object.seal({ r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 });
/** Paint the natural ground at (x, z), its normal from the height function. */
function paintAt(x: number, z: number, out = sample()) {
  const e = 2;
  const nx = (bayHeight(x - e, z) - bayHeight(x + e, z)) / (2 * e), nz = (bayHeight(x, z - e) - bayHeight(x, z + e)) / (2 * e);
  paintGround(x, z, bayHeight(x, z), 1 / Math.hypot(nx, 1, nz), 99, 'strait', out);
  return [srgb(out.r), srgb(out.g), srgb(out.b)];
}
const near = (c: number[], h: string, tol = 2) => hex(h).every((v, i) => Math.abs(c[i] - v) <= tol);

describe('P5 nature and ground', () => {
  it('scatters both routes at density 1 as section 9.2 counts them', () => {
    const want: Record<string, Record<string, number>> = {
      'baycity-fogline': { eucalyptus: 863, cypress: 291, scrub: 261, bloom: 33 },
      'baycity-lantern': { eucalyptus: 157, cypress: 55, bloom: 54 },
    };
    const total = { 'baycity-fogline': 1448, 'baycity-lantern': 266 } as Record<string, number>;
    for (const id of Object.keys(want)) {
      const items = placeScenery(new Track(city.routes[id]()), 1);
      const by: Record<string, number> = {};
      for (const i of items) by[i.kind] = (by[i.kind] ?? 0) + 1;
      expect(Object.keys(by).length).toBeLessThanOrEqual(6);
      for (const k of scenery.kinds) {
        const w = want[id][k] ?? 0;
        expect(by[k] ?? 0, `${id} ${k}`).toBeGreaterThanOrEqual(Math.floor(w * 0.75));
        expect(by[k] ?? 0, `${id} ${k}`).toBeLessThanOrEqual(Math.ceil(w * 1.25));
      }
      expect(items.length).toBeGreaterThan(total[id] * 0.75);
      expect(items.length).toBeGreaterThan(scenery.minItems ?? 1000);
      for (const i of items) expect(noScatter(i.x, i.z) || inFortHillStrip(i.x, i.z), `${id} ${i.kind} at ${i.x}, ${i.z}`).toBe(false);
    }
  }, 30000);

  it('keeps every plant out of the no-scatter places', () => {
    expect(ART_OFF).toBe(false);
    for (const [x, z] of [[-1640, -750], [-195.6, -80], [-605, -470], [300, -20], [650, -330], [300, -632], [-1100, -1960]]) {
      for (const b of ['headland', 'bluff', 'park', 'beach']) for (let r = 0; r < 1; r += 0.01) expect(pick(b, x, z, 20, 0, r)).toBeNull();
    }
  });

  it('builds each kind to section 9.1 triangles, white where the instance colour paints it', () => {
    const want: Record<string, [number, number]> = { cypress: [192, 64], eucalyptus: [132, 44], scrub: [80, 40], bloom: [100, 40] };
    const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    for (const [kind, [l0, l1]] of Object.entries(want)) {
      for (const [lod, n] of [[0, l0], [1, l1]]) {
        const g = sceneryGeometry(kind, lod);
        expect(Math.abs(tris(g) - n), `${kind} L${lod}`).toBeLessThanOrEqual(n * 0.1);
        g.computeBoundingBox();
        const h = g.boundingBox!.max.y;
        const tall = { cypress: 8.3, eucalyptus: 27.6, scrub: 1.1, bloom: 1.0 }[kind]!;
        expect(Math.abs(h - tall), `${kind} L${lod} height`).toBeLessThan(tall * 0.2);
        g.dispose();
      }
    }
    // the scrub's mounds are pale (the instance colour is the plant); the gum's trunk is pale
    const s = sceneryGeometry('scrub', 0), c = s.getAttribute('color');
    let min = 1;
    for (let i = 0; i < c.count; i++) min = Math.min(min, c.getX(i), c.getY(i), c.getZ(i));
    expect(min).toBeGreaterThan(0.3);
    const out = new THREE.Color();
    sceneryColour('bloom', 0.2, out); expect(out.getHexString()).toBe('7d9be0');
    sceneryColour('scrub', 0.93, out); expect(out.getHexString()).toBe('c8407e');
    sceneryColour('cypress', 0.5, out); expect(out.r).toBeCloseTo(1, 5);
  });

  it('sinks trees far enough that no trunk floats on a 1:1 slope', () => {
    for (const k of ['cypress', 'eucalyptus']) for (const v of [0, 0.5, 1]) {
      const sc = scenery.scale(k, v, false);
      expect(scenery.drop!(k, sc, 1, 'headland')).toBeGreaterThanOrEqual(0.46 * sc); // the trunk's base radius
    }
  });

  it('paints one fixed point per overlay of section 4.3 to 2/255', () => {
    const points: [string, number, number, string][] = [
      ['chert', -2700, -2265, 'headland'], ['greywacke', -2631, -1308, 'headland'], ['icePlant', -1350, -1626, 'headland'],
      ['icePlantFlower', -1341, -1638, 'headland'], ['barkLitter', -1899, -639, 'bluff'], ['wetCliff', -1899, -708, 'bluff'],
      ['wetSand', -2700, -528, 'beach'], ['foam', -2688, -531, 'beach'], ['mulch', 237, -189, 'park'], ['gravelPath', -2640, -381, 'park'],
      ['streetAsphalt', -1899, -84, 'city'], ['sidewalk', -1899, -72, 'city'], ['backyard', -1899, -150, 'city'],
      ['seawallGranite', -948, -660, 'waterfront'], ['guano', 186, -1491, 'island'], ['reservoirBrick', -240, -81, 'park'],
      ['silt', -2700, -1233, 'water'], ['bedBlue', 243, -141, 'park'], ['bedPink', 240, -138, 'park'],
    ];
    for (const [name, x, z, biome] of points) {
      expect(bayBiome(x, z), name).toBe(biome);
      const c = paintAt(x, z);
      expect(near(c, PALETTE[name as keyof typeof PALETTE]), `${name}: ${c.map(Math.round)}`).toBe(true);
    }
    // Fort Hill's strip paints as city on the bluff
    expect(bayBiome(-1119, -552)).toBe('bluff');
    expect(inFortHillStrip(-1119, -552)).toBe(true);
    expect(near(paintAt(-1119, -552), PALETTE.stucco)).toBe(true);
  });

  it('draws the grid street lines in the city: asphalt to 7 m, sidewalks 7-10 m, backyards mid-block', () => {
    const out = sample();
    let n = 0;
    for (let x = -540; x < 1160; x += 7.3) for (let z = -540; z < 880; z += 6.1) {
      if (bayBiome(x, z) !== 'city' || inFortHillStrip(x, z)) continue;
      if (Math.hypot((x + 195.6) / 60, (z + 80) / 60) < 1) continue; // the reservoir's lining
      paintGround(x, z, bayHeight(x, z), 1, 99, 'hills', out);
      const c = [srgb(out.r), srgb(out.g), srgb(out.b)], d = gridStreetDist(x, z);
      if (d < 6.5) expect(near(c, PALETTE.streetAsphalt), `asphalt ${x},${z}`).toBe(true);
      else if (d > 7.5 && d < 9.5) expect(near(c, PALETTE.sidewalk), `sidewalk ${x},${z}`).toBe(true);
      else if (d > 32) expect(near(c, PALETTE.backyard), `backyard ${x},${z}`).toBe(true);
      else continue;
      n++;
    }
    expect(n).toBeGreaterThan(1000);
  });
});
