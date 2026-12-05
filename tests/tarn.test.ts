import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { TARNS, tarnWater, naturalHeight } from '../src/world/region';
import { buildRivers } from '../src/world/river';
import { placeScenery } from '../src/world/sceneryLayout';
import { placeProps } from '../src/world/propsLayout';

// the texture set also paints canvases, which Node doesn't have: the water only needs its normal map
vi.mock('../src/render/textures', async () => {
  const T = await import('three');
  return { getTextures: () => ({ waterNormal: new T.Texture() }) };
});

// Tarnside, the lake below Halvard Pass's Rim: water in a natural hollow, drawn with the gorge's river
const tarn = TARNS[0];
const halvard = new Track(ROUTES.halvard());

/** The river mesh's vertex count, or 0 when the route has no water to draw. */
function riverVertices(t: Track) {
  const r = buildRivers(t);
  const n = r ? r.mesh.geometry.getAttribute('position').count : 0;
  r?.dispose();
  return n;
}

/** The same with no tarns at all (the list is put back afterwards). */
function withoutTarns<T>(f: () => T): T {
  const saved = TARNS.splice(0);
  try { return f(); } finally { TARNS.push(...saved); }
}

describe('Tarnside', () => {
  it('holds water inside its ellipse and nowhere outside it', () => {
    expect(TARNS.length).toBe(1);
    expect(tarnWater(tarn.x, tarn.z)).toBe(243.5);
    expect(tarnWater(tarn.x + tarn.rx * 0.99, tarn.z)).toBe(243.5);
    expect(tarnWater(tarn.x, tarn.z - tarn.rz * 0.99)).toBe(243.5);
    expect(tarnWater(tarn.x + tarn.rx * 1.01, tarn.z)).toBeNull();
    expect(tarnWater(tarn.x, tarn.z + tarn.rz * 1.01)).toBeNull();
    expect(tarnWater(tarn.x + tarn.rx * 0.75, tarn.z + tarn.rz * 0.75)).toBeNull(); // past the ellipse, inside its box
    expect(tarnWater(-2350, -960)).toBeNull(); // the Greywater gorge has its own water
  });

  it('fills a natural hollow: the terrain is unchanged and the shore is higher than the water all round', () => {
    expect(tarn.bowl).toBe(0);
    const pts: [number, number][] = [];
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      for (const r of [0, 0.5, 1, 1.5]) pts.push([tarn.x + Math.cos(a) * tarn.rx * r, tarn.z + Math.sin(a) * tarn.rz * r]);
    }
    const now = pts.map(([x, z]) => naturalHeight(x, z));
    expect(withoutTarns(() => pts.map(([x, z]) => naturalHeight(x, z)))).toEqual(now);
    // the hollow is below the water at its middle, and its rim is above it (by 0.56 m at the lowest)
    expect(naturalHeight(tarn.x, tarn.z)).toBeLessThan(tarn.water);
    let rim = Infinity;
    for (let k = 0; k < 720; k++) {
      const a = (k / 720) * Math.PI * 2;
      rim = Math.min(rim, naturalHeight(tarn.x + Math.cos(a) * tarn.rx, tarn.z + Math.sin(a) * tarn.rz));
    }
    expect(rim - tarn.water).toBeGreaterThan(0.5);
  });

  it('grows nothing in its water: trees and rocks stand only on the dry shore', () => {
    for (const density of [0.45, 1]) {
      const items = placeScenery(halvard, density, placeProps(halvard));
      const inside = items.filter((it) => tarnWater(it.x, it.z) !== null);
      for (const it of inside) expect(naturalHeight(it.x, it.z), `${it.kind} at ${it.x.toFixed(1)}, ${it.z.toFixed(1)}`).toBeGreaterThanOrEqual(tarn.water + 0.6);
    }
  });

  it('is drawn with the river: one disc of 49 vertices at the water level, on Halvard Pass only', () => {
    expect(riverVertices(halvard) - withoutTarns(() => riverVertices(halvard))).toBe(49);
    const r = buildRivers(halvard)!;
    const geo = r.mesh.geometry, p = geo.getAttribute('position'), nor = geo.getAttribute('normal');
    expect(geo.index!.count / 3, 'triangles').toBe(48);
    for (let i = 0; i < p.count; i++) {
      expect(p.getY(i)).toBe(243.5);
      expect(((p.getX(i) - tarn.x) / (tarn.rx + 1)) ** 2 + ((p.getZ(i) - tarn.z) / (tarn.rz + 1)) ** 2).toBeLessThan(1 + 1e-4); // float32 positions
      expect(nor.getY(i), 'faces up').toBeCloseTo(1, 6);
    }
    expect(r.mesh.material).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    r.dispose();
    for (const id of Object.keys(ROUTES).filter((id) => id !== 'halvard')) {
      const t = new Track(ROUTES[id]());
      expect(riverVertices(t), id).toBe(withoutTarns(() => riverVertices(t)));
    }
  });
});
