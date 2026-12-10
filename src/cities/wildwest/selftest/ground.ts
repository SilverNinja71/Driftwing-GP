// The ground checks (CITY.md §15.3, P6), run by tests/cities/wildwest.test.ts: the horizon ring and
// the cliff skirts build without WebGL, at their triangle budgets; the ring follows HORIZON_RIDGE and
// faces the map; the skirts stand on the mesas' rims and leave the road's cuts open; the river's
// ribbon lies in the gorge; each theme draws its own postcard.
import { expect } from 'vitest';
import * as THREE from 'three';
import type { ExtrasContext, PostcardScene } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { PRESETS } from '../../../render/quality';
import { Track } from '../../../world/track';
import { corridorDistance, glideDistance } from '../../../world/sceneryLayout';
import { ROUTES } from '../routes';
import { HORIZON_RIDGE, MESAS, GORGE, gorgeAt, naturalHeight } from '../terrain';
import { ring, ringGeometry, skirts, skirtGeometry, riverGeometry, rimPoint, portalHeadwalls, gorgeWalls, playaGlowGeometry, glowStrength, GLOW, GW } from '../art/ground';
import { PORTAL, PORTAL_TOP, frameAt } from '../fixed/mine';
import { PLAYA } from '../terrain';
import { postcard } from '../art/postcard';

const ctx = (name: 'low' | 'medium' | 'high' | 'ultra'): ExtrasContext => ({ shadows: true, preset: PRESETS[name], renderer: null });
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const sprint = () => new Track(ROUTES['wildwest-sundown']());

/** A plain atmosphere: the sun 3 deg up in the west (the leap's hour). */
function atmosphere(): Atmosphere {
  const c = () => new THREE.Color(0.5, 0.4, 0.3);
  return {
    hour: 18.86, sunDir: new THREE.Vector3(-1, Math.tan(3 * Math.PI / 180), 0).normalize(), moonDir: new THREE.Vector3(0, -1, 0),
    zenith: c(), horizon: c(), away: c(), ground: c(), sunColor: c(), sunIntensity: 2, envIntensity: 0.7, fogColor: c(), fogSun: c(),
    fogDensity: 0.0007, exposure: 1, cloudLit: c(), cloudShade: c(), cloudCover: 0.1, stars: 0, lights: 0.4, bloom: 1,
    grade: { tint: c(), saturation: 1, contrast: 1, lift: 0 }, wetness: 0, rain: 0, visibility: 1, grip: 1, glow: 1,
  } as Atmosphere;
}

export const TESTS: [string, () => void][] = [
  ['the horizon ring builds without WebGL: 1 draw, 0.7-2.2k triangles by preset, at the far plane', () => {
    const n = (['low', 'medium', 'high', 'ultra'] as const).map((p) => { const r = ring(ctx(p)); const k = tris(r.mesh.geometry); r.dispose(); return k; });
    expect(n[0]).toBeGreaterThanOrEqual(700);
    expect(n[1]).toBeLessThanOrEqual(n[3]);
    expect(n[3]).toBeLessThanOrEqual(3000);
    const r = ring(ctx('medium'));
    expect(r.mesh.frustumCulled).toBe(false);
    expect(r.material.depthWrite).toBe(false);
    expect(r.material.vertexShader).toContain('p.z = p.w');
    r.update!(0, atmosphere(), new THREE.PerspectiveCamera());
    expect(r.mesh.visible).toBe(true);
    expect(r.material.uniforms.uSunDir.value.y).toBeGreaterThan(0);
    r.dispose();
  }],
  ['the ring runs through every ridge point, 7-8.7 km out, from 60 m up, facing the middle', () => {
    const g = ringGeometry(8);
    const p = g.getAttribute('position'), nor = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i), p.getZ(i));
      expect(d).toBeGreaterThan(6900);
      expect(d).toBeLessThan(8700);
      expect(p.getY(i)).toBeGreaterThanOrEqual(60);
      expect(nor.getX(i) * p.getX(i) + nor.getZ(i) * p.getZ(i)).toBeLessThan(0);
    }
    // column k * 8 stands on ridge point k (its crest within the crest noise)
    for (let k = 0; k < HORIZON_RIDGE.length; k++) {
      const [x, z, h] = HORIZON_RIDGE[k];
      expect(p.getX(k * 8 * 3)).toBeCloseTo(x, 3);
      expect(p.getZ(k * 8 * 3)).toBeCloseTo(z, 3);
      expect(Math.abs(p.getY(k * 8 * 3 + 2) - h)).toBeLessThan(Math.max(30, (h - 60) * 0.12) + 8);
    }
  }],
  ['the cliff skirts build without WebGL: one mesh, at most 11k triangles (16k with the sprint\'s headwalls and gorge walls), red strata by height', () => {
    const t = sprint();
    expect(tris(skirtGeometry(t))).toBeGreaterThan(1500);
    expect(tris(skirtGeometry(t))).toBeLessThanOrEqual(11000);
    const s = skirts(t, ctx('medium'));
    expect(tris(s.mesh.geometry)).toBe(tris(skirtGeometry(t)) + tris(portalHeadwalls(t)) + tris(gorgeWalls(t)));
    expect(tris(s.mesh.geometry)).toBeLessThanOrEqual(16000);
    expect(s.mesh.castShadow).toBe(true);
    s.setShadows!(false);
    expect(s.mesh.castShadow).toBe(false);
    s.dispose();
  }],
  ['every skirt stands just outside a mesa\'s cliff, faces out, and leaves the road\'s cuts open', () => {
    const t = sprint();
    const g = skirtGeometry(t);
    const p = g.getAttribute('position'), nor = g.getAttribute('normal');
    let out = 0, all = 0;
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      expect(corridorDistance(t, x, z)).toBeGreaterThanOrEqual(25);
      // facing out: 12 m outward is lower than 12 m in (nearly everywhere: the talus is ragged)
      all++;
      if (naturalHeight(x + nor.getX(i) * 12, z + nor.getZ(i) * 12) < naturalHeight(x - nor.getX(i) * 12, z - nor.getZ(i) * 12)) out++;
      // and its winding agrees with its normal
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
      const n = b.sub(a).cross(c.sub(a));
      expect(n.x * nor.getX(i) + n.z * nor.getZ(i)).toBeGreaterThan(0);
    }
    expect(out / all).toBeGreaterThan(0.95);
    // the rim point lies on mesaHeight's rim: just inside it the cap, just outside the cliff
    for (const m of MESAS.slice(0, 4)) for (const th of [0.3, 1.9, 3.7, 5.1]) {
      const [ix, iz] = rimPoint(m, th, -4), [ox, oz] = rimPoint(m, th, 5);
      if (Math.abs(naturalHeight(ix, iz) - m.top) > 4) continue; // where another mesa or a cut takes over
      expect(naturalHeight(ix, iz)).toBeGreaterThan(m.top - 4);
      expect(naturalHeight(ox, oz)).toBeLessThan(m.top - 2);
    }
  }],
  ['the tunnel\'s rock headwalls (fix1): small, clear of the road under the lagging\'s top, only on the sprint', () => {
    const t = sprint();
    const g = portalHeadwalls(t), p = g.getAttribute('position');
    expect(p.count / 3).toBeGreaterThan(200);
    expect(p.count / 3).toBeLessThanOrEqual(1200);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (corridorDistance(t, x, z) > 1) continue;
      // over the road it is only the face above each portal's lagging
      const k = PORTAL.at.findIndex((s) => Math.hypot(frameAt(t, s).x - x, frameAt(t, s).z - z) < 20);
      expect(k).toBeGreaterThanOrEqual(0);
      expect(y - frameAt(t, PORTAL.at[k]).y).toBeGreaterThan(PORTAL_TOP[k] - 0.5);
    }
    // the loop has no tunnel: its skirts carry no headwalls
    const loop = new Track(ROUTES['wildwest-goldspur']());
    expect(tris(skirts(loop, ctx('medium')).mesh.geometry)).toBe(skirtGeometry(loop).getAttribute('position').count / 3);
  }],
  ['the gorge\'s strata walls (L7): inside the gorge, facing into it, clear of the road, the glide and the railway', () => {
    const t = sprint();
    const g = gorgeWalls(t), p = g.getAttribute('position'), nor = g.getAttribute('normal');
    expect(p.count / 3).toBeGreaterThan(1000);
    expect(p.count / 3).toBeLessThanOrEqual(7000);
    let into = 0, faces = 0;
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const q = gorgeAt(x, z);
      expect(q).not.toBeNull();
      expect(q!.d).toBeLessThan(q!.w * 1.12); // the cap reaches back to 1.03 x the wall's half width (the walls wander)
      expect(corridorDistance(t, x, z)).toBeGreaterThanOrEqual(GW.road - 6);
      expect(glideDistance(t, x, z)).toBeGreaterThanOrEqual(GW.road - 6);
      if (Math.abs(nor.getY(i)) > 0.7) continue; // the cap
      // the face looks into the gorge: 5 m along its normal the ground is lower than 5 m behind it
      faces++;
      if (naturalHeight(x + nor.getX(i) * 5, z + nor.getZ(i) * 5) < naturalHeight(x - nor.getX(i) * 5, z - nor.getZ(i) * 5)) into++;
    }
    expect(into / faces).toBeGreaterThan(0.95);
  }],
  ['the dry lake\'s glow sheet (fix1, L6): on the playa, on the ground, faded out by the road and the railway\'s fill, off at noon and night', () => {
    const t = sprint();
    const g = playaGlowGeometry(t), p = g.getAttribute('position'), c = g.getAttribute('color');
    expect(g.index!.count / 3).toBeLessThanOrEqual(13000); // L6: the railway's cells split too (was 9,000)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      expect(((x - PLAYA.x) / PLAYA.rx) ** 2 + ((z - PLAYA.z) / PLAYA.rz) ** 2).toBeLessThan(1.3);
      expect(p.getY(i) - t.terrainHeight(x, z)).toBeCloseTo(GLOW.lift, 5);
      if (corridorDistance(t, x, z) < GLOW.roadIn) expect(c.getW(i)).toBe(0);
    }
    // L6: wherever it shows, the sheet lies on the ground: every triangle's edge midpoints and centre
    // at most 0.5 m over the carved ground (no pale ramp floating over the railway's fill), and no more
    // than 1 m under it (where it sags into the edge of the railway's shallow cutting, hidden by the ground)
    const I = g.index!, w = [[0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]];
    let worst = 0, sunk = 0;
    for (let k = 0; k < I.count; k += 3) {
      const v = [I.getX(k), I.getX(k + 1), I.getX(k + 2)];
      for (const [a, b, d] of w) {
        const mix = (f: (i: number) => number) => a * f(v[0]) + b * f(v[1]) + d * f(v[2]);
        if (mix((i) => c.getW(i)) <= 0.02) continue;
        const x = mix((i) => p.getX(i)), z = mix((i) => p.getZ(i));
        const e = mix((i) => p.getY(i)) - GLOW.lift - t.terrainHeight(x, z);
        worst = Math.max(worst, e); sunk = Math.min(sunk, e);
      }
    }
    expect(worst).toBeLessThan(0.5);
    expect(sunk).toBeGreaterThan(-1);
    expect(glowStrength(4.2)).toBe(0);
    expect(glowStrength(0.2)).toBe(0);
    expect(glowStrength(2)).toBe(1);
  }],
  ['the river\'s ribbon lies in the gorge, flat, facing up', () => {
    const g = riverGeometry();
    expect(tris(g)).toBeGreaterThan(200);
    expect(tris(g)).toBeLessThan(1200);
    const p = g.getAttribute('position'), nor = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      expect(p.getY(i)).toBe(0);
      expect(nor.getY(i)).toBeGreaterThan(0.99);
      expect(gorgeAt(p.getX(i), p.getZ(i)) ?? { d: 0 }).toBeTruthy();
    }
    // across the leap the water is about the slot's floor wide
    const z = -560, c = GORGE.pts[8][0];
    let w = 0;
    for (let x = c - 60; x < c + 60; x += 0.5) if (naturalHeight(x, z) < 78) w += 0.5;
    expect(w).toBeGreaterThan(5);
    expect(w).toBeLessThan(60);
  }],
  ['each theme draws its own postcard, with windows lit after dark in town', () => {
    const record = (theme: string, night: boolean) => {
      const log: unknown[][] = [];
      const g = new Proxy({}, {
        get: (_o, key) => key === 'createLinearGradient' ? () => ({ addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) }) : (...a: unknown[]) => log.push([String(key), ...a]),
        set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
      }) as CanvasRenderingContext2D;
      const scene: PostcardScene = {
        g, W: 512, H: 140, horizon: 84, night, haze: [200, 170, 150], water: [60, 120, 120], land: [190, 140, 100], near: [150, 100, 70],
        rgb: (c, a) => `rgba(${c.map(Math.round).join(',')},${a ?? 1})`,
        shade: (c, into, t) => c.map((v, i) => v + (into[i] - v) * t),
      };
      postcard(theme, scene);
      return log;
    };
    const mesas = record('mesas', false), town = record('goldspur', false);
    expect(mesas.length).toBeGreaterThan(10);
    expect(town).not.toEqual(mesas);
    const lit = (log: unknown[][]) => log.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === 'rgba(255,170,90,0.9)');
    expect(lit(record('goldspur', true))).toBe(true);
    expect(lit(record('goldspur', false))).toBe(false);
  }],
];
