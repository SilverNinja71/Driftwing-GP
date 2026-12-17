// The bay city, P6a: the marine layer, the East Bay hills and the rain (CITY.md 10.2-10.4, 15 P6).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import type { Atmosphere } from '../../../src/render/tod';
import { FOG } from '../../../src/cities/baycity/sky';
import { GAP_SIGHT, LM, WATERFRONT } from '../../../src/cities/baycity/places';
import {
  bankMask, deckNearFade, deckGeometry, sheetLayout, sheetPlace, sheetsShown, SHEET, SHEET_COUNTS, DECK,
} from '../../../src/cities/baycity/art/fog';
import { bandGeometry, crest, bandInView } from '../../../src/cities/baycity/art/horizon';
import { RAIN_COUNTS, rainShown } from '../../../src/cities/baycity/art/rain';
import { birdCount, SEA_LIONS, pelicansOut } from '../../../src/cities/baycity/art/life';
import { atmosphereExtras } from '../../../src/cities/baycity/art/atmosphere';

const city = CITY_BY_ID.baycity;
const build = (id: string) => new Track(city.routes[id]());

function fakeAtm(hour: number, rain = 0, lights = 0): Atmosphere {
  const c = (h: number) => new THREE.Color(h);
  return {
    hour, sunDir: new THREE.Vector3(-0.9, 0.2, 0.1).normalize(), moonDir: new THREE.Vector3(0, 1, 0),
    zenith: c(0x3060c0), horizon: c(0xffb468), away: c(0x9fb2cc), ground: c(0x333333), sunColor: c(0xffc27a),
    sunIntensity: 3, envIntensity: 1, fogColor: c(0xa6b2c6), fogSun: c(0xf4b07a), fogDensity: 0.0006, exposure: 1,
    cloudLit: c(0xffd2a0), cloudShade: c(0x7d7aa0), cloudCover: 0.2, stars: 0, lights, bloom: 1,
    grade: { tint: c(0xffffff), saturation: 1, contrast: 1, lift: 0 }, wetness: 0, rain, visibility: 1, grip: 1, glow: 1,
  };
}

describe('P6a the marine layer, horizon and rain', () => {
  it('keeps the cover keys', () => {
    for (const [h, c] of [[0, 1], [9.5, 1], [12, 0.15], [16, 0.15], [17.8, 0.4], [18.9, 1], [24, 1]]) expect(FOG.cover(h)).toBeCloseTo(c, 6);
    expect(FOG.cover(18.9, 0.6)).toBeCloseTo(0.4, 6);
    expect(FOG.edge(FOG.cover(18.8))).toBeCloseTo(-1111, -1);
  });

  it('keeps Fogline above the bank and Lantern out of it (the fog check)', () => {
    const f = build('baycity-fogline'), l = build('baycity-lantern');
    let worst = Infinity, at = 0;
    for (let i = 0; i < f.n; i++) {
      if (bankMask(f.x[i], f.z[i], 1) <= 0.01) continue;
      const above = f.y[i] - FOG.top(1);
      if (above < worst) { worst = above; at = i * f.ds; }
    }
    expect(worst).toBeGreaterThanOrEqual(10.3 - 0.05);
    expect(Math.abs(at - 872)).toBeLessThan(30);
    for (let i = 0; i < l.n; i++) expect(bankMask(l.x[i], l.z[i], 1)).toBe(0);
  });

  it('stays 155 m off the waterfront road and clear of the Brick Fort', () => {
    for (let x = -3200; x <= 0; x += 25) {
      expect(bankMask(x, WATERFRONT.roadZ - 155, 1)).toBe(0);
      expect(bankMask(x, LM.fort.z, 1)).toBe(0);
    }
    // the deck's geometry ends there too
    const g = deckGeometry();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) expect(p.getZ(i)).toBeLessThanOrEqual(WATERFRONT.roadZ - 155);
  });

  it('keeps the sunset sight line 30 m over the ripple and the sheets at 18.80 h', () => {
    const cover = FOG.cover(18.8), top = FOG.top(cover);
    expect(cover).toBeGreaterThan(0.98);
    let maxSheetTop = -Infinity;
    const out = { x: 0, y: 0, z: 0, top: 0, fade: 0 };
    for (const preset of ['medium', 'high', 'ultra']) {
      for (const s of sheetLayout(preset)) {
        for (let d = 0; d < 2400; d += 37) {
          sheetPlace(s, cover, d, out);
          maxSheetTop = Math.max(maxSheetTop, out.top);
          // every sheet west of edge + 150
          const reach = s.kind === 0 ? (SHEET.w * s.sx * Math.abs(Math.cos(s.yaw)) + SHEET.h * s.sy * Math.abs(Math.sin(s.yaw))) / 2 : (SHEET.w * s.sx / 2) * Math.abs(Math.sin(s.yaw));
          expect(out.x + reach).toBeLessThanOrEqual(FOG.edge(cover) + 150 + 1);
        }
      }
    }
    expect(maxSheetTop).toBeLessThanOrEqual(top + 2 + 1e-6);
    const [ex, ey, ez] = GAP_SIGHT.eye, [tx, ty, tz] = GAP_SIGHT.target;
    let least = Infinity;
    for (let t = 0; t <= 1; t += 0.0005) {
      const x = ex + (tx - ex) * t, y = ey + (ty - ey) * t, z = ez + (tz - ez) * t;
      if (bankMask(x, z, cover) <= 0) continue;
      least = Math.min(least, y - (top + FOG.ripple), y - maxSheetTop);
    }
    expect(least).toBeGreaterThanOrEqual(30);
  });

  it('fades the deck to nothing within 20 m of the camera', () => {
    for (let d = 0; d <= 20; d += 0.5) expect(deckNearFade(d)).toBe(0);
    expect(deckNearFade(80)).toBe(1);
  });

  it('builds the deck as three layers of a 48 x 20 grid with the ground under each vertex', () => {
    const g = deckGeometry();
    expect(g.getIndex()!.count / 3).toBe(3 * DECK.nx * DECK.nz * 2);
    expect(g.getAttribute('aGround').count).toBe(3 * (DECK.nx + 1) * (DECK.nz + 1));
  });

  it('draws the band at its crest on every preset', () => {
    for (const p of Object.values(PRESETS)) {
      const g = bandGeometry(p.far);
      expect(g.getIndex()!.count / 3).toBe(256);
      const pos = g.getAttribute('position'), be = g.getAttribute('aBand');
      for (let i = 0; i < pos.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getZ(i));
        expect(r).toBeCloseTo(0.95 * p.far, 3);
        const elev = (Math.atan2(pos.getY(i), r) * 180) / Math.PI;
        const b = be.getX(i);
        const want = be.getY(i) > 0.5 ? -0.3 : crest(b);
        expect(Math.abs(elev - want)).toBeLessThan(0.05);
        // its bearing is where it stands (clockwise from north, -z)
        const bear = ((Math.atan2(pos.getX(i), -pos.getZ(i)) * 180) / Math.PI + 360) % 360;
        expect(Math.abs(bear - b)).toBeLessThan(1e-3);
      }
      expect(Math.min(...[30, 60, 90, 120, 150].map(crest))).toBeGreaterThan(1.3);
      expect(Math.max(...[30, 60, 90, 120, 150].map(crest))).toBeLessThan(2.6);
    }
    expect(bandInView(1, 0, 40)).toBe(true); // east
    expect(bandInView(-1, 0, 40)).toBe(false); // west
    expect(bandInView(0, -1, 30)).toBe(true); // north: 20 deg is within reach
  });

  it('counts sheets and rain per preset', () => {
    expect(SHEET_COUNTS).toEqual({ low: 0, medium: 12, high: 24, ultra: 32 });
    expect(RAIN_COUNTS).toEqual({ low: 400, medium: 1200, high: 2000, ultra: 2600 });
    expect(sheetsShown('medium', 0.4)).toBe(5);
    expect(sheetsShown('ultra', 1)).toBe(32);
    expect(rainShown('medium', 0.6)).toBe(720);
    expect(rainShown('high', 0)).toBe(0);
    expect(['low', 'medium', 'high', 'ultra'].map(birdCount)).toEqual([16, 40, 64, 80]);
    expect(SEA_LIONS).toEqual({ low: 0, medium: 10, high: 14, ultra: 14 });
    expect(pelicansOut(18.2)).toBe(true);
    expect(pelicansOut(12)).toBe(false);
    for (const p of ['medium', 'high', 'ultra']) {
      const l = sheetLayout(p);
      expect(l.filter((s) => s.kind === 1).length).toBe(Math.floor(l.length / 3));
    }
  });

  it('builds at most three draws (four with the sea lions), updates without throwing and disposes', () => {
    const f = build('baycity-fogline');
    for (const preset of Object.values(PRESETS)) {
      const ex = atmosphereExtras(f, { shadows: false, preset, renderer: null });
      let meshes = 0;
      for (const e of ex) e.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; });
      expect(meshes).toBeLessThanOrEqual(preset.name === 'low' ? 3 : 4);
      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, preset.far);
      cam.position.set(-1640, 60, -1200); cam.lookAt(-1000, 50, -1200); cam.updateMatrixWorld();
      for (let t = 0; t < 1; t += 0.1) for (const e of ex) e.update?.(t, fakeAtm(18.2, t > 0.5 ? 0.6 : 0, 0.3), cam);
      for (const e of ex) e.dispose();
    }
  });
});
