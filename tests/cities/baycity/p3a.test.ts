import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CITY_BY_ID } from '../../../src/cities';
import { Track, glideShape, type WingGate } from '../../../src/world/track';
import { PRESETS } from '../../../src/render/quality';
import { GLIDE_HALF_WIDTH } from '../../../src/world/sceneryLayout';
import { bayHeight } from '../../../src/cities/baycity/region';
import { LM, FLIGHT_ZONES } from '../../../src/cities/baycity/places';
import { westParts, westLights, landmarkExtras, landmarkNear, type Parts } from '../../../src/cities/baycity/art/landmarks';
import { heightsParts, heightsLights, copingSegments, glideLineDistance, RESERVOIR } from '../../../src/cities/baycity/art/heights';
import { islandParts, islandLights, LIGHTHOUSE } from '../../../src/cities/baycity/art/island';
import { glowFor } from '../../../src/cities/baycity/art/glow';
import { solid, cut } from '../../../src/cities/baycity/art/materials';
import { beamGeometry, beamOpacity, BEAM } from '../../../src/cities/baycity/art/beam';

const city = CITY_BY_ID.baycity;
const tracks = new Map<string, Track>();
const track = (id: string) => { let t = tracks.get(id); if (!t) { t = new Track(city.routes[id]()); tracks.set(id, t); } return t; };
const ROUTES = ['baycity-fogline', 'baycity-lantern'];

const DISTRICTS: [string, (l: 0 | 1) => Parts, number, number][] = [
  ['west', westParts, 1564, 612], // CITY.md 1,334, plus the fort's 80 embrasures
  ['heights', heightsParts, 1058, 414],
  ['island', islandParts, 662, 318],
];

const tris = (p: Parts) => p.solid.triangles + p.cut.triangles;
const geos = (p: Parts) => [p.solid.build(), p.cut.build()].filter((g) => g.index && g.index.count > 0);

/** every vertex and triangle centroid of a level, as [x, y, z] */
function points(p: Parts): [number, number, number][] {
  const o: [number, number, number][] = [];
  for (const g of geos(p)) {
    const a = g.getAttribute('position'), ix = g.index!;
    for (let i = 0; i < a.count; i++) o.push([a.getX(i), a.getY(i), a.getZ(i)]);
    for (let i = 0; i < ix.count; i += 3) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { const v = ix.getX(i + k); x += a.getX(v) / 3; y += a.getY(v) / 3; z += a.getZ(v) / 3; }
      o.push([x, y, z]);
    }
  }
  return o;
}

/** the bounding box of the points within r of (x, z) */
function boxNear(p: Parts, x: number, z: number, r: number) {
  const b = new THREE.Box3();
  for (const [px, py, pz] of points(p)) if (Math.hypot(px - x, pz - z) < r) b.expandByPoint(new THREE.Vector3(px, py, pz));
  return b;
}

/** nearest corridor gap (to the asphalt + shoulder) and the road's y there */
function corridor(t: Track, x: number, z: number, from = 0, to = t.n - 1) {
  let best = Infinity, y = 0;
  for (let i = from; i < to; i++) {
    const j = (i + 1) % t.n;
    const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] + t.shoulder);
    if (d < best) { best = d; y = t.y[i] + (t.y[j] - t.y[i]) * u; }
  }
  return { gap: best, y };
}
function glideOff(g: WingGate, x: number, z: number) {
  const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
  return { off: Math.hypot(x - ax - dx * u, z - az - dz * u) - GLIDE_HALF_WIDTH, y: g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u) };
}

describe('P3a landmarks: west, heights and the island', () => {
  it('each district is within 10 % of its triangle budget at L0 and L1', () => {
    for (const [name, build, l0, l1] of DISTRICTS) {
      const a = tris(build(0)), b = tris(build(1));
      expect(Math.abs(a - l0) / l0, `${name} L0 ${a}`).toBeLessThan(0.1);
      expect(Math.abs(b - l1) / l1, `${name} L1 ${b}`).toBeLessThan(0.1);
    }
  });

  it('stands every landmark at its LM centre, at its height', () => {
    const w = westParts(0), h = heightsParts(0), i = islandParts(0);
    const centre = (b: THREE.Box3) => b.getCenter(new THREE.Vector3());
    // the fort: 50 x 80 m of walls (bastions out to 61 x 91), centred on LM.fort, 14 m walls
    const fort = boxNear(w, LM.fort.x, LM.fort.z, 55);
    expect(centre(fort).x).toBeCloseTo(LM.fort.x, 1);
    expect(centre(fort).z).toBeCloseTo(LM.fort.z, 1);
    expect(fort.max.x - fort.min.x).toBeCloseTo(61, 1);
    expect(fort.max.z - fort.min.z).toBeCloseTo(91, 1);
    // the mast's pennant top is 14 m over the 14 m walls (with its lean): below the bridge's truss
    expect(fort.max.y).toBeGreaterThan(LM.fort.y + 14 + 13.5);
    expect(fort.max.y).toBeLessThan(LM.fort.y + 14 + 14.5);
    const rot = boxNear(w, LM.rotunda.x, LM.rotunda.z, 30);
    expect(centre(rot).x).toBeCloseTo(LM.rotunda.x, 1);
    expect(centre(rot).z).toBeCloseTo(LM.rotunda.z, 1);
    expect(rot.max.y).toBeCloseTo(51, 1);
    const vp = boxNear(w, LM.viewpoint.x, LM.viewpoint.z, 20);
    expect(centre(vp).x).toBeCloseTo(LM.viewpoint.x, 1);
    expect(vp.max.y).toBeLessThan(LM.viewpoint.y + 6);
    const lan = boxNear(h, LM.lantern.x, LM.lantern.z, 5);
    expect(centre(lan).x).toBeCloseTo(LM.lantern.x, 1);
    expect(centre(lan).z).toBeCloseTo(LM.lantern.z, 1);
    expect(lan.max.y - LM.lantern.y).toBeCloseTo(14.5, 1);
    const look = boxNear(h, LM.lookout.x, LM.lookout.z, 10);
    expect(centre(look).x).toBeCloseTo(LM.lookout.x, 1);
    expect(centre(look).z).toBeCloseTo(LM.lookout.z, 1);
    expect(look.max.y).toBeCloseTo(120.5, 1);
    const gate = boxNear(h, LM.gatehouse.x, LM.gatehouse.z, 5);
    expect(gate.max.y - LM.gatehouse.y).toBeCloseTo(8, 1);
    for (const H of [LM.hotelA, LM.hotelB]) {
      const b = boxNear(h, H.x, H.z, 30);
      expect(centre(b).x).toBeCloseTo(H.x, 0);
      expect(centre(b).z).toBeCloseTo(H.z, 0);
    }
    const lh = boxNear(i, LM.lighthouse.x, LM.lighthouse.z, 3.5);
    expect(centre(lh).x).toBeCloseTo(LM.lighthouse.x, 1);
    expect(lh.max.y).toBeCloseTo(58.5, 1);
    expect(LIGHTHOUSE.room).toBeGreaterThan(55); // the lamp room's glass reaches y 55
    const cell = boxNear(i, LM.cellhouse.x, LM.cellhouse.z, 20);
    expect(centre(cell).z).toBeCloseTo(LM.cellhouse.z, 0);
    const wt = boxNear(i, LM.waterTower.x, LM.waterTower.z, 6);
    expect(wt.max.y - LM.waterTower.y).toBeCloseTo(30.7, 0);
  });

  it('keeps out of both roads, the glides and the flight zones', () => {
    for (const id of ROUTES) {
      const t = track(id);
      const zones = (FLIGHT_ZONES[id === 'baycity-fogline' ? 'fogline' : 'lantern']).map((f) => [Math.round(f.from / t.sAt(1)), Math.round(f.to / t.sAt(1))]);
      for (const [name, build] of DISTRICTS) for (const lod of [0, 1] as const) {
        for (const [x, y, z] of points(build(lod))) {
          const c = corridor(t, x, z);
          // nothing in the road's corridor, except well under a bridge deck (the fort)
          if (c.gap < 0) expect(y, `${name} L${lod} in ${id}'s corridor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(c.y - 16);
          const tall = y - bayHeight(x, z) > 10;
          for (const g of t.gates) {
            const o = glideOff(g, x, z);
            if (o.off < 0) expect(y, `${name} under a glide`).toBeLessThan(o.y - 6);
            if (tall) expect(o.off, `${name} L${lod} tall by a glide at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(20);
          }
          if (tall) for (const [a, b] of zones) expect(corridor(t, x, z, a, b).gap, `${name} tall by a flight zone`).toBeGreaterThan(20);
        }
      }
    }
  });

  it("leaves the reservoir coping's 26.2 m gap on the circuit's glide line", () => {
    const g = track('baycity-lantern').gates.find((q) => Math.hypot(q.start[0] - RESERVOIR.glide[0], q.start[2] - RESERVOIR.glide[1]) < 1);
    expect(g, 'the reservoir glide').toBeTruthy();
    expect(Math.hypot(g!.target[0] - RESERVOIR.glide[2], g!.target[2] - RESERVOIR.glide[3])).toBeLessThan(1);
    const segs = copingSegments();
    expect(segs.length).toBeGreaterThan(30);
    let near = Infinity;
    for (const [x0, z0, x1, z1] of segs) for (let u = 0; u <= 1; u += 0.05) near = Math.min(near, glideLineDistance(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u));
    expect(near).toBeGreaterThan(13.1);
    expect(near).toBeLessThan(16); // no wider than it needs
  });

  it('lights the lantern, the fort, the gatehouse, the lookout and the lighthouse', () => {
    const w = westLights(), h = heightsLights(), i = islandLights();
    expect(w).toHaveLength(6);
    const head = h.find((l) => l.size === 6)!;
    expect([head.x, head.z]).toEqual([300, -20]);
    expect(head.y).toBeGreaterThan(100); expect(head.y).toBeLessThan(102.9);
    expect(h.some((l) => l.size === 1.2 && Math.hypot(l.x - LM.gatehouse.x, l.z - LM.gatehouse.z) < 4)).toBe(true);
    const flash = i.find((l) => l.blink)!;
    expect(flash.size).toBe(7);
    expect(flash.y).toBeGreaterThan(52.3); expect(flash.y).toBeLessThan(55.3);
    expect(flash.blink!.on).toBeLessThan(flash.blink!.period);
  });

  it('packs west and heights with the other landmarks, the island a district of its own, with their lights in the glow batch', () => {
    const preset = PRESETS.medium;
    expect(landmarkNear(preset, true, 2400)[0]).toBeCloseTo(0.9 * preset.sceneryDistance);
    expect(landmarkNear(preset, false, 1300)[0]).toBeCloseTo(0.45 * preset.sceneryDistance);
    for (const id of ROUTES) {
      const t = track(id);
      const before = glowFor(t).count, beamSlots = glowFor(t).beamDef ? 0 : 2 * BEAM.sides;
      const ex = landmarkExtras(t, { shadows: false, preset, renderer: null });
      const names = ex.map((e) => e.object.name);
      expect(names[0]).toBe('bay-pack-landmarks');
      expect(names).toContain('bay-district-island');
      expect(names).not.toContain('bay-district-west');
      expect(names).not.toContain('bay-beam'); // the beam rides in the glow batch (beam.ts)
      // the pack: one solid mesh (and its shadow-only copy); the island: one or two draws a level
      expect((ex[0].object.children as THREE.Mesh[]).filter((m) => m.layers.mask === 1).length).toBe(1);
      const island = ex.find((e) => e.object.name === 'bay-district-island')!;
      const meshes = island.object.children as THREE.Mesh[];
      for (const m of meshes) expect([solid(), cut()]).toContain(m.material);
      for (const lvl of ['L0', 'L1']) expect(meshes.filter((m) => m.name.includes(`-${lvl}-`)).length).toBeLessThanOrEqual(2);
      expect(glowFor(t).count - before).toBeGreaterThanOrEqual(westLights().length + heightsLights().length + islandLights().length);
      for (const e of ex) e.dispose();
    }
  });

  it('sweeps the beam: two 800 m cones, 48 triangles, dark by day, none on Low', () => {
    const g = beamGeometry();
    expect(g.index!.count / 3).toBe(48);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.x).toBeCloseTo(BEAM.length, 3);
    expect(g.boundingBox!.min.x).toBeCloseTo(-BEAM.length, 3);
    expect(beamOpacity(0, 0)).toBe(0);
    expect(beamOpacity(1, 0)).toBeCloseTo(0.07);
    expect(beamOpacity(1, 1)).toBeCloseTo(0.07 * 1.6);
    expect(landmarkExtras(track('baycity-lantern'), { shadows: false, preset: PRESETS.low, renderer: null }).map((e) => e.object.name)).not.toContain('bay-beam');
  });
});
