// The bay city's drawn crowds (CITY.md 11.4; P7 Tier 1b): counts, footprints, ground, the figure,
// the reach and the refill (a fake camera moved along both routes), draws and shadows.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import { LM } from '../../../src/cities/baycity/places';
import { crowdSpots } from '../../../src/cities/baycity/crowds';
import {
  placeCrowd, figureGeometry, crowdExtras, corridorGap, glideOff, CROWD_DRAW, COATS, SLICKER, SKINS,
} from '../../../src/cities/baycity/art/crowd';
import type { ExtrasContext } from '../../../src/cities/artTypes';
import { birdCount } from '../../../src/cities/baycity/art/life';
import type { Atmosphere } from '../../../src/render/tod';

const city = CITY_BY_ID.baycity;
const tracks: Record<string, Track> = {};
const track = (id: string) => (tracks[id] ??= new Track(city.routes[id]()));
const ctx = (name: 'low' | 'medium' | 'high' | 'ultra', shadows = true): ExtrasContext => ({ shadows, preset: PRESETS[name], renderer: null });
const atm = (rain = 0) => ({ rain } as unknown as Atmosphere);

describe('bay city crowds: the layout', () => {
  it('carries about 575 figures on Fogline and 620 on Lantern (within 10 %), every group full', () => {
    for (const [id, want] of [['baycity-fogline', 575], ['baycity-lantern', 620]] as const) {
      const F = placeCrowd(track(id));
      expect(Math.abs(F.n - want) / want).toBeLessThanOrEqual(0.1);
      expect(F.dropped).toBe(0);
      F.groups.forEach((g, i) => expect(F.count[i], g.name).toBe(g.figures));
    }
  });

  it('Low keeps about every other figure', () => {
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const full = placeCrowd(track(id)).n, low = placeCrowd(track(id), 'low').n;
      expect(Math.abs(low - full / 2)).toBeLessThanOrEqual(crowdSpots(track(id)).length);
    }
  });

  it('puts every figure inside its circles, 4 m beyond the corridor and 12.6 m from glide lines, on the ground', () => {
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = track(id);
      const F = placeCrowd(t);
      for (let i = 0; i < F.n; i++) {
        const x = F.pos[i * 3], y = F.pos[i * 3 + 1], z = F.pos[i * 3 + 2];
        const g = F.groups[F.group[i]];
        expect(g.circles.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r), `${g.name} ${i}`).toBe(true);
        expect(corridorGap(t, x, z).gap).toBeGreaterThanOrEqual(CROWD_DRAW.corridor);
        expect(glideOff(t, x, z).d).toBeGreaterThanOrEqual(CROWD_DRAW.glide);
        // brute force against every raw road segment too
        let best = Infinity;
        for (let s = 0; s < t.n - 1; s++) {
          const ax = t.x[s], az = t.z[s], dx = t.x[s + 1] - ax, dz = t.z[s + 1] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[s] * (1 - u) + t.halfW[s + 1] * u) - t.shoulder);
        }
        expect(best).toBeGreaterThanOrEqual(CROWD_DRAW.corridor - 0.05);
        // feet on the ground (the terrain, or the viewpoint terrace's top), never on water
        const ground = t.terrainHeight(x, z);
        const vp = LM.viewpoint;
        const top = Math.abs(x - vp.x) <= vp.w / 2 && Math.abs(z - vp.z) <= vp.d / 2 ? Math.max(ground, vp.y) : ground;
        expect(Math.abs(y - top), `${g.name} feet`).toBeLessThan(0.1);
        const sea = t.def.land.seaLevel;
        if (sea !== null) expect(ground).toBeGreaterThan(sea);
      }
    }
  });

  it('stands the viewpoint crowd on the terrace, facing the road; the reservoir lawn faces its glide', () => {
    const t = track('baycity-fogline');
    const F = placeCrowd(t);
    const gi = F.groups.findIndex((g) => g.name === 'viewpoint');
    const vp = LM.viewpoint;
    for (let i = F.start[gi]; i < F.start[gi] + F.count[gi]; i++) {
      expect(Math.abs(F.pos[i * 3] - vp.x)).toBeLessThanOrEqual(vp.w / 2);
      expect(Math.abs(F.pos[i * 3 + 2] - vp.z)).toBeLessThanOrEqual(vp.d / 2);
      expect(F.pos[i * 3 + 1]).toBeGreaterThanOrEqual(vp.y - 0.05);
      const c = corridorGap(t, F.pos[i * 3], F.pos[i * 3 + 2]);
      const toRoad = Math.atan2(c.px - F.pos[i * 3], c.pz - F.pos[i * 3 + 2]);
      expect(Math.abs(Math.atan2(Math.sin(F.yaw[i] - toRoad), Math.cos(F.yaw[i] - toRoad)))).toBeLessThan(0.4);
    }
    const L = placeCrowd(track('baycity-lantern'));
    const li = L.groups.findIndex((g) => g.name === 'Old Reservoir lawn');
    expect(L.count[li]).toBe(80);
    for (let i = L.start[li]; i < L.start[li] + L.count[li]; i++) {
      // the gatehouse stays clear
      expect(Math.abs(L.pos[i * 3] - LM.gatehouse.x) > LM.gatehouse.w / 2 || Math.abs(L.pos[i * 3 + 2] - LM.gatehouse.z) > LM.gatehouse.d / 2).toBe(true);
      expect(Math.cos(L.yaw[i] - Math.PI)).toBeGreaterThan(0.5); // facing south, over the reservoir
    }
  });

  it('dresses them in the bay palette, slickers only in the rain', () => {
    const F = placeCrowd(track('baycity-lantern'));
    const lin = (h: string) => new THREE.Color(h);
    const coats = COATS.map(lin), slicker = lin(SLICKER), skins = SKINS.map(lin);
    const near = (a: Float32Array, i: number, c: THREE.Color, tol: number) => Math.abs(a[i * 3] / c.r - 1) < tol && Math.abs(a[i * 3 + 1] / c.g - 1) < tol && Math.abs(a[i * 3 + 2] / c.b - 1) < tol;
    let slickers = 0;
    for (let i = 0; i < F.n; i++) {
      expect(coats.some((c) => near(F.coat, i, c, 0.11))).toBe(true);
      expect(skins.some((c) => near(F.skin, i, c, 1e-4))).toBe(true);
      if (near(F.coatWet, i, slicker, 1e-4)) slickers++;
      else expect(F.coatWet[i * 3]).toBe(F.coat[i * 3]);
    }
    expect(slickers / F.n).toBeGreaterThan(0.05);
    expect(slickers / F.n).toBeLessThan(0.25);
  });
});

describe('bay city crowds: the figure and the draw', () => {
  it('a figure is about 40 triangles and 1.75 m tall', () => {
    const g = figureGeometry();
    const tris = g.getAttribute('position').count / 3;
    expect(tris).toBeGreaterThanOrEqual(36);
    expect(tris).toBeLessThanOrEqual(46);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeGreaterThan(1.6);
    expect(g.boundingBox!.max.y).toBeLessThan(1.9);
    expect(g.boundingBox!.min.y).toBeCloseTo(0, 3);
  });

  it('is one instanced draw that casts shadows only on High and Ultra', () => {
    for (const name of ['low', 'medium', 'high', 'ultra'] as const) {
      const ex = crowdExtras(track('baycity-fogline'), ctx(name));
      expect(ex.length).toBe(1);
      const mesh = ex[0].object as THREE.InstancedMesh;
      expect(mesh.isInstancedMesh).toBe(true);
      expect(mesh.castShadow).toBe(name === 'high' || name === 'ultra');
      ex[0].setShadows?.(false);
      expect(mesh.castShadow).toBe(false);
      ex[0].dispose();
    }
  });

  it('draws only the groups within reach of a camera moved along both routes, refilled every 0.25 s', () => {
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = track(id);
      for (const name of ['medium', 'low'] as const) {
        const F = placeCrowd(t, name);
        const reach = name === 'low' ? CROWD_DRAW.reachLow : CROWD_DRAW.reach;
        const ex = crowdExtras(t, ctx(name))[0];
        const mesh = ex.object as THREE.InstancedMesh;
        const NB = birdCount(name);
        const cam = new THREE.PerspectiveCamera();
        let time = 0, busiest = 0;
        for (let s = 0; s < t.raceEnd * t.ds; s += 50) {
          const i = t.idx(Math.round(s / t.ds));
          cam.position.set(t.x[i], t.y[i] + 3, t.z[i]);
          cam.updateMatrixWorld();
          ex.update!(time, atm(), cam);
          time += 0.3;
          let want = 0;
          F.groups.forEach((g, gi) => {
            const d = Math.min(...g.circles.map((c) => Math.hypot(cam.position.x - c.x, cam.position.z - c.z) - c.r));
            if (d <= Math.min(reach, CROWD_DRAW.full)) want += F.count[gi];
            else if (d <= reach) want += Math.ceil(F.count[gi] / 2);
          });
          // the city's birds ride first in the same draw
          expect(mesh.count, `${id} ${name} s ${s}`).toBe(NB + want);
          expect(mesh.visible).toBe(NB + want > 0);
          // every drawn instance belongs to a group within reach, and stands in one of its circles
          const m = mesh.instanceMatrix.array, an = mesh.geometry.getAttribute('aAnim').array;
          for (let k = NB; k < mesh.count; k++) {
            const g = F.groups[an[k * 4 + 3]];
            expect(Math.min(...g.circles.map((c) => Math.hypot(cam.position.x - c.x, cam.position.z - c.z) - c.r))).toBeLessThanOrEqual(reach);
            expect(g.circles.some((c) => Math.hypot(m[k * 16 + 12] - c.x, m[k * 16 + 14] - c.z) <= c.r)).toBe(true);
          }
          busiest = Math.max(busiest, mesh.count - NB);
        }
        // CITY.md 11.4: about 300 figures (12 k triangles) at the busiest views
        expect(busiest).toBeLessThanOrEqual(name === 'low' ? 200 : 345);
        expect(busiest * figureGeometry().getAttribute('position').count / 3).toBeLessThan(name === 'low' ? 8600 : 15000);
        ex.dispose();
      }
    }
  });

  it('carries the city\'s birds as its first instances: their own paths, no matrix (no shadow), unlit', () => {
    for (const name of ['low', 'medium', 'high'] as const) {
      const t = track('baycity-lantern');
      const ex = crowdExtras(t, ctx(name))[0];
      const mesh = ex.object as THREE.InstancedMesh;
      const NB = birdCount(name);
      const cam = new THREE.PerspectiveCamera();
      cam.position.set(1e5, 0, 1e5); cam.updateMatrixWorld();
      ex.update!(1, { ...atm(), hour: 18.2, sunIntensity: 3 } as unknown as Atmosphere, cam);
      expect(mesh.count).toBe(NB);
      const bird = mesh.geometry.getAttribute('aBird').array, m = mesh.instanceMatrix.array;
      for (let k = 0; k < mesh.instanceMatrix.count; k++) {
        expect(bird[k * 4] > 0, `instance ${k}`).toBe(k < NB);
        if (k < NB) for (let j = 0; j < 16; j++) expect(m[k * 16 + j]).toBe(0);
      }
      // the bird's shape: its 12 triangles (both faces of 6) at the front of the figure's vertices
      const part = mesh.geometry.getAttribute('aBPart');
      let used = 0;
      for (let i = 0; i < part.count; i++) if (part.getX(i) > -0.5) used++;
      expect(used).toBe(36);
      const sh = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
      (mesh.material as THREE.Material).onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
      expect(sh.vertexShader).toContain('aFlock');
      expect(sh.fragmentShader).toContain('outgoingLight = lfCol');
      expect(sh.uniforms.uLfPelican.value).toBe(1);
      ex.dispose();
    }
  });

  it('waits 0.25 s between refills, waves near the camera, and swaps in slickers when it rains', () => {
    const t = track('baycity-fogline');
    const ex = crowdExtras(t, ctx('medium'))[0];
    const mesh = ex.object as THREE.InstancedMesh;
    const NB = birdCount('medium');
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(t.x[3], t.y[3] + 3, t.z[3]);
    cam.updateMatrixWorld();
    ex.update!(10, atm(), cam);
    const n0 = mesh.count;
    expect(n0).toBeGreaterThan(NB);
    // far away, but within 0.25 s: nothing changes yet
    cam.position.set(1e5, 0, 1e5); cam.updateMatrixWorld();
    ex.update!(10.1, atm(), cam);
    expect(mesh.count).toBe(n0);
    ex.update!(10.3, atm(), cam);
    // only the birds are left
    expect(mesh.count).toBe(NB);
    expect(mesh.visible).toBe(true);
    // back at the grid: the viewpoint waves (its uniform reaches 1), in the rain some coats turn yellow
    cam.position.set(t.x[3], t.y[3] + 3, t.z[3]); cam.updateMatrixWorld();
    const coat = mesh.geometry.getAttribute('aCoat').array as Float32Array;
    ex.update!(11, atm(), cam);
    const dry = Array.from(coat.subarray(NB * 3, mesh.count * 3));
    for (let k = 1; k <= 40; k++) ex.update!(11 + k * 0.1, atm(0.8), cam);
    const wet = Array.from(coat.subarray(NB * 3, mesh.count * 3));
    expect(wet).not.toEqual(dry);
    const mat = mesh.material as THREE.Material;
    const sh = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    mat.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
    expect(sh.vertexShader).toContain('uCrWave');
    expect(sh.fragmentShader).toContain('vCrCol');
    const F = placeCrowd(t);
    const vp = F.groups.findIndex((g) => g.name === 'viewpoint');
    const far = F.groups.findIndex((g) => g.name === 'finish promenade');
    const wave = sh.uniforms.uCrWave.value as Float32Array;
    expect(wave[vp]).toBeGreaterThan(0.95);
    expect(wave[far]).toBe(0);
    ex.dispose();
  });
});
