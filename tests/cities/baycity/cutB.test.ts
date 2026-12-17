// The bay city's draw-call cuts (cutB): the fog deck, sheets and wisps in one draw, the neon skipped
// while no sign is in view, the beam in the glow batch, and the bridge's shadow only while some of
// it is in the sun's shadow box.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import type { ExtrasContext } from '../../../src/cities/artTypes';
import type { Atmosphere } from '../../../src/render/tod';
import { fogGeometry, sheetCount } from '../../../src/cities/baycity/art/fog';
import { HERO_SIGNS, anyInView, neonSpheres, signQuads, nightExtras } from '../../../src/cities/baycity/art/night';
import { Glow, GLOW_BEAM } from '../../../src/cities/baycity/art/glow';
import { BEAM, beamAngle, beamExtras } from '../../../src/cities/baycity/art/beam';
import { glowFor } from '../../../src/cities/baycity/art/glow';
import { inShadowBox, triangleCells, bridgeExtras } from '../../../src/cities/baycity/art/bridge';

const city = CITY_BY_ID.baycity;
const tracks = new Map<string, Track>();
const build = (id: string) => { let t = tracks.get(id); if (!t) tracks.set(id, (t = new Track(city.routes[id]()))); return t; };
const ctxOf = (name: 'low' | 'medium' | 'high' | 'ultra', shadows = false): ExtrasContext => ({ shadows, preset: PRESETS[name], renderer: null });
const look = (from: [number, number, number], to: [number, number, number]) => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 1, 6000);
  c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld();
  return c;
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('cutB: the marine layer in one draw', () => {
  it('holds the deck, then the sheets, then the wisps, with one bounding sphere over all of them', () => {
    for (const p of ['low', 'medium', 'ultra']) {
      const { geo, deck, sheets, wisps } = fogGeometry(p);
      expect(deck).toBe(3 * 48 * 20 * 6);
      expect(sheets).toBe(sheetCount(p) * 6);
      expect(wisps).toBe(p === 'low' ? 0 : 512 * 3);
      expect(geo.index!.count).toBe(deck + sheets + wisps);
      const layer = geo.getAttribute('aLayer'), idx = geo.index!;
      // each part's triangles carry its layer code
      const code = (i: number) => layer.getX(idx.getX(i));
      expect(code(0)).toBe(0);
      expect(code(deck - 1)).toBe(2);
      if (sheets) { expect(code(deck)).toBe(3); expect(code(deck + sheets - 1)).toBe(3); }
      if (wisps) { expect(code(deck + sheets)).toBe(4); expect(code(idx.count - 1)).toBe(4); }
      // every vertex that does not move far in the shader lies in the sphere (the sheets' reach)
      const pos = geo.getAttribute('position'), v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) if (layer.getX(i) !== 3) expect(geo.boundingSphere!.containsPoint(v.fromBufferAttribute(pos, i))).toBe(true);
      geo.dispose();
    }
  });
});

describe('cutB: the neon skipped out of view', () => {
  it('gathers every quad into a sphere and is shown only while a sphere is in view', () => {
    const qs = signQuads();
    const spheres = neonSpheres(qs);
    expect(spheres.length).toBeGreaterThan(1);
    expect(spheres.length).toBeLessThan(qs.length);
    for (const q of qs) expect(spheres.some((s) => s.containsPoint(new THREE.Vector3(...q.c)))).toBe(true);
    const hotel = HERO_SIGNS[0];
    // looking at the hotel's sign, and away from every sign (out over the strait from the gully)
    expect(anyInView(spheres, look([hotel.x + 200, hotel.y, hotel.z + 200], [hotel.x, hotel.y, hotel.z]))).toBe(true);
    expect(anyInView(spheres, look([-1108, 114, -1939], [-2100, 40, -1770]))).toBe(false);
  });

  it('hides the mesh in its update while no sign is in view', () => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) });
    const [ex] = nightExtras(build('baycity-lantern'), ctxOf('medium'));
    const atm = { lights: 0.8 } as unknown as Atmosphere;
    const hotel = HERO_SIGNS[0];
    ex.update!(1, atm, look([hotel.x + 200, hotel.y, hotel.z + 200], [hotel.x, hotel.y, hotel.z]));
    expect(ex.object.visible).toBe(true);
    ex.update!(1, atm, look([-1108, 114, -1939], [-2100, 40, -1770]));
    expect(ex.object.visible).toBe(false);
    ex.dispose();
  });
});

describe('cutB: the beam in the glow batch', () => {
  it('adds a triangle instance per side of each cone, once, and none on Low', () => {
    const t = build('baycity-lantern');
    const g = glowFor(t);
    const before = g.count;
    expect(beamExtras(t, ctxOf('low'))).toEqual([]);
    expect(g.count).toBe(before);
    expect(beamExtras(t, ctxOf('medium'))).toEqual([]);
    const added = g.beamDef ? g.count - before : 0;
    expect(added === 0 || added === 2 * BEAM.sides).toBe(true);
    const fresh = new Glow();
    fresh.beam({ x: 1, y: 2, z: 3, length: 800, radius: 24, sides: 24, colour: '#fff4d6', state() {} });
    fresh.beam({ x: 1, y: 2, z: 3, length: 800, radius: 24, sides: 24, colour: '#fff4d6', state() {} });
    expect(fresh.count).toBe(48);
    for (let i = 0; i < 48; i++) expect(fresh.b[i * 4 + 3]).toBe(GLOW_BEAM);
    expect(beamAngle(0)).toBeCloseTo(0);
    expect(beamAngle(BEAM.period / 4)).toBeCloseTo(-Math.PI / 2);
  });

  it('shows the batch for the beam alone at dusk, its opacity and turn in the uniforms', () => {
    const fresh = new Glow();
    let opacity = 0;
    fresh.beam({ x: 0, y: 50, z: 0, length: 800, radius: 24, sides: 24, colour: '#fff4d6', state(time, _a, out) { out.opacity = opacity; out.angle = time; } });
    const ex = fresh.extra(ctxOf('medium'));
    const mesh = ex.object as THREE.InstancedMesh;
    ex.update!(0.5, {} as Atmosphere, new THREE.PerspectiveCamera());
    expect(mesh.visible).toBe(false);
    opacity = 0.05;
    ex.update!(0.5, {} as Atmosphere, new THREE.PerspectiveCamera());
    expect(mesh.visible).toBe(true);
    expect(mesh.count).toBe(48);
    const u = (mesh.material as THREE.ShaderMaterial).uniforms;
    expect(u.uBeam.value.toArray()).toEqual([0.5, 0.05, 800, 24]);
    expect(u.uBeamSides.value).toBe(24);
    ex.dispose();
  });
});

describe('cutB: the bridge casts shadows only from its shadow box', () => {
  it('wraps every triangle in a cell sphere', () => {
    const g = new THREE.BoxGeometry(100, 10, 300).translate(0, 50, 0);
    const cells = triangleCells([g]);
    expect(cells.length).toBeGreaterThan(1);
    const p = g.getAttribute('position'), idx = g.index!, v = new THREE.Vector3();
    for (let t = 0; t < idx.count; t += 3) {
      const tri = [0, 1, 2].map((k) => v.clone().fromBufferAttribute(p, idx.getX(t + k)));
      expect(cells.some((s) => tri.every((q) => s.containsPoint(q)))).toBe(true);
    }
    g.dispose();
  });

  it('tests the cells against the sun\'s shadow box', () => {
    const sun = new THREE.DirectionalLight();
    sun.castShadow = true;
    const cam = sun.shadow.camera;
    cam.left = -60; cam.right = 60; cam.top = 60; cam.bottom = -60; cam.near = 1; cam.far = 600; cam.updateProjectionMatrix();
    sun.target.position.set(0, 0, 0);
    sun.position.set(-300, 200, 0);
    const near = [new THREE.Sphere(new THREE.Vector3(-100, 60, 0), 5)];
    const far = [new THREE.Sphere(new THREE.Vector3(0, 0, 500), 5)];
    expect(inShadowBox(sun, near)).toBe(true);
    expect(inShadowBox(sun, far)).toBe(false);
  });

  it('drops the near level\'s shadow while the sun\'s box misses it, and keeps it when shadows are off', () => {
    const t = build('baycity-fogline');
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight();
    sun.castShadow = true;
    const sc = sun.shadow.camera;
    sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix();
    scene.add(sun, sun.target);
    const [ex] = bridgeExtras(t, ctxOf('medium', true));
    scene.add(ex.object);
    const casters = ex.object.children.filter((o) => o.name.startsWith('bridge-L0-'));
    expect(casters.length).toBe(2);
    // the camera near the north tower: the near level shows
    const camera = look([-1600, 80, -1400], [-1640, 80, -1300]);
    // the sun's box round a spot 1 km east of the bridge: no shadow from it
    sun.target.position.set(-600, 0, -1200); sun.position.set(-600 + 200, 300, -1200);
    ex.update!(0, {} as Atmosphere, camera);
    expect(casters.every((m) => m.visible && !m.castShadow)).toBe(true);
    // the box over the deck: shadows
    sun.target.position.set(-1640, 70, -1300); sun.position.set(-1640 + 200, 370, -1300);
    ex.update!(0.1, {} as Atmosphere, camera);
    expect(casters.every((m) => m.castShadow)).toBe(true);
    ex.setShadows!(false);
    ex.update!(0.2, {} as Atmosphere, camera);
    expect(casters.every((m) => !m.castShadow)).toBe(true);
    ex.dispose();
  });
});
