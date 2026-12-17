// The bay city, P6b: the neon pictograms and the two postcards (CITY.md 10.5, 13 and 15 P6).
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { LM } from '../../../src/cities/baycity/places';
import {
  HERO_SIGNS, NEON_ATLAS, NEON_PICTURES, BLANK_CELL, KIND, cellOf, paintNeonAtlas, signQuads, signGeometry,
  steamOn, neonNight, nightExtras,
} from '../../../src/cities/baycity/art/night';
import { postcard } from '../../../src/cities/baycity/postcard';
import { drawPostcard } from '../../../src/ui/postcard';
import type { ExtrasContext } from '../../../src/cities/artTypes';
import type { Atmosphere } from '../../../src/render/tod';

const city = CITY_BY_ID.baycity;
const build = (id: string) => new Track(city.routes[id]());

/** A recording 2D context: every call and property set, in order. */
function recorder() {
  const log: unknown[][] = [];
  const grad = { addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) };
  const ctx = new Proxy({}, {
    get: (_o, key) => key === 'createLinearGradient' || key === 'createRadialGradient' ? (...a: unknown[]) => { log.push([String(key), ...a]); return grad; }
      : key === 'getImageData' ? undefined
      : (...a: unknown[]) => { log.push([String(key), ...a]); },
    set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
  });
  return { log, ctx: ctx as unknown as CanvasRenderingContext2D };
}
const TEXT = ['fillText', 'strokeText', 'measureText'];

afterEach(() => { vi.unstubAllGlobals(); });

describe('P6b neon and postcards', () => {
  it('paints a 1,024 x 512 atlas of 8 x 4 cells with paths only, lineWidth 6 and round caps', () => {
    expect(NEON_ATLAS).toMatchObject({ w: 1024, h: 512, cols: 8, rows: 4, cell: 128 });
    expect(NEON_ATLAS.cols * NEON_ATLAS.rows).toBe(32);
    expect(NEON_PICTURES.length).toBeLessThan(BLANK_CELL + 1);
    const { log, ctx } = recorder();
    paintNeonAtlas(ctx);
    expect(log.some((c) => TEXT.includes(c[0] as string))).toBe(false);
    expect(log.filter((c) => c[0] === 'set' && c[1] === 'lineWidth' && c[2] === 6).length).toBe(NEON_PICTURES.length);
    expect(log.filter((c) => c[0] === 'set' && c[1] === 'lineCap' && c[2] === 'round').length).toBe(NEON_PICTURES.length);
    expect(log.filter((c) => c[0] === 'stroke').length).toBeGreaterThanOrEqual(NEON_PICTURES.length);
    for (const n of ['gull', 'fish', 'sailboat', 'bell', 'cup', 'steam', 'lantern']) expect(cellOf(n), n).toBeGreaterThanOrEqual(0);
    // no emblem pictures (a crescent with a star was the hotel's first design)
    expect(NEON_PICTURES.map((p) => p.name)).not.toContain('crescent');
  });

  it('builds one mesh, one material, with the stub canvas getting no text calls', () => {
    const { log, ctx } = recorder();
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const ex = nightExtras(build(id), { shadows: false, preset: {} as ExtrasContext['preset'], renderer: null });
      expect(ex.length).toBe(1);
      const mesh = ex[0].object as THREE.Mesh;
      expect(mesh.isMesh).toBe(true);
      expect(Array.isArray(mesh.material)).toBe(false);
      const tris = (mesh.geometry.index!.count / 3);
      expect(tris).toBeLessThan(300);
      // night: smoothstep(0.15, 0.85, lights); no per-frame allocation beyond the uniforms
      const atm = { lights: 0.5, hour: 21 } as unknown as Atmosphere;
      ex[0].update!(1.0, atm, new THREE.PerspectiveCamera());
      const u = (mesh.material as THREE.ShaderMaterial).uniforms;
      expect(u.uNight.value).toBeCloseTo(0.5, 5);
      ex[0].update!(7.03, atm, new THREE.PerspectiveCamera());
      expect(u.uSteam.value).toBe(0);
      ex[0].dispose();
    }
    expect(log.some((c) => TEXT.includes(c[0] as string))).toBe(false);
  });

  it('places the six hero signs where CITY.md 10.5 puts them', () => {
    const by = Object.fromEntries(HERO_SIGNS.map((s) => [s.name, s]));
    expect(HERO_SIGNS.length).toBe(6);
    const colours = { hotel: '#ff4a3a', pier: '#5ab4ff', yacht: '#7cf0c0', kiosk: '#ffd24a', plaza: '#4ad8ff', ridge: '#ffe8c0' };
    for (const [k, c] of Object.entries(colours)) expect(by[k].colour, k).toBe(c);
    // the hotel: on the taller hotel's roof (LM.hotelB), 12 x 6 m, y 147-153, facing north-west
    const h = by.hotel, hb = LM.hotelB;
    expect([h.w, h.h]).toEqual([12, 6]);
    expect(h.y - 3).toBeCloseTo(147, 0); expect(h.y + 3).toBeCloseTo(153, 0);
    for (const k of [-0.5, 0.5]) {
      const x = h.x + h.ux * h.w * k, z = h.z + h.uz * h.w * k;
      expect(Math.abs(x - hb.x)).toBeLessThan(hb.w / 2);
      expect(Math.abs(z - hb.z)).toBeLessThan(hb.d / 2);
    }
    // facing (the normal toward the viewer: u x up) points north-west (-x, -z)
    expect(-h.uz).toBeLessThan(0); expect(h.ux).toBeLessThan(0);
    // the pier: the shed's south face, x 160-180, at y 12
    const p = by.pier;
    expect(p.z).toBeCloseTo(-665, 0);
    expect(p.x - p.w / 2).toBeGreaterThanOrEqual(160); expect(p.x + p.w / 2).toBeLessThanOrEqual(180);
    expect(p.y + p.h / 2).toBeCloseTo(12, 0);
    // the yacht club: on the west mole's clubhouse, its east face toward the basin
    const y = by.yacht;
    expect(Math.abs(y.x - (LM.yachtClub.x + LM.yachtClub.w / 2))).toBeLessThan(0.3);
    expect(Math.abs(y.z - LM.yachtClub.z) + y.w / 2).toBeLessThanOrEqual(LM.yachtClub.d / 2);
    // the kiosk: by the turntable
    expect(Math.hypot(by.kiosk.x - LM.turntable.x, by.kiosk.z - LM.turntable.z)).toBeLessThan(12);
    // the blades: 0.6 x 2.4 m, ~4 m up, outside the corridor + 4 m of either route
    const f = build('baycity-fogline'), l = build('baycity-lantern');
    for (const b of [by.plaza, by.ridge]) {
      expect([b.w, b.h]).toEqual([0.6, 2.4]);
      for (const t of [f, l]) for (let i = 0; i < t.n; i++) {
        for (const e of [-0.5, 0.5]) {
          const d = Math.hypot(t.x[i] - (b.x + b.ux * b.w * e), t.z[i] - (b.z + b.uz * b.w * e));
          expect(d - t.halfW[i] - t.shoulder, `${b.name} ${t.def.id} ${i}`).toBeGreaterThan(4);
        }
      }
    }
    // the plaza's blade near Lantern s 2,950 on the left; Ridge Street's at x 180, north side
    const i = 1475, pl = by.plaza;
    expect(Math.hypot(l.x[i] - pl.x, l.z[i] - pl.z)).toBeLessThan(18);
    expect((pl.x - l.x[i]) * l.rx[i] + (pl.z - l.z[i]) * l.rz[i]).toBeLessThan(0);
    expect(pl.y - pl.h / 2 - l.y[i]).toBeGreaterThan(3);
    expect(Math.abs(by.ridge.x - 180)).toBeLessThan(12);
    expect(by.ridge.z).toBeLessThan(-80);
  });

  it('flickers the cup steam three times every 7 s, and lights by smoothstep(0.15, 0.85)', () => {
    let off = 0, edges = 0, prev = true;
    for (let t = 0; t < 7; t += 0.001) { const on = steamOn(t + 70); if (!on) off += 0.001; if (prev && !on) edges++; prev = on; }
    expect(edges).toBe(3);
    expect(off).toBeCloseTo(0.24, 2);
    expect(neonNight(0.1)).toBe(0); expect(neonNight(0.9)).toBe(1); expect(neonNight(0.5)).toBeCloseTo(0.5, 5);
    const qs = signQuads();
    expect(qs.filter((q) => q.kind === KIND.steam).length).toBe(1);
    const g = signGeometry(qs);
    expect(g.getAttribute('aCol').count).toBe(qs.length * 4);
    g.dispose();
  });

  it('draws two different postcards with no text, day and night', () => {
    const draw = (theme: string, hour: number) => {
      const { log, ctx } = recorder();
      drawPostcard({ width: 640, height: 208, getContext: () => ctx } as unknown as HTMLCanvasElement, (s) => postcard(theme, s), hour, 'Clear');
      return log;
    };
    const sd = draw('strait', 18.4), hd = draw('hills', 13), sn = draw('strait', 22), hn = draw('hills', 22);
    for (const l of [sd, hd, sn, hn]) expect(l.some((c) => TEXT.includes(c[0] as string))).toBe(false);
    expect(sd).not.toEqual(hd);
    expect(sd).not.toEqual(sn);
    expect(hd).not.toEqual(hn);
    // the strait shows two oculi (round holes in the crowns): arcs of a full turn
    expect(sd.filter((c) => c[0] === 'arc' && c[5] === Math.PI * 2).length).toBeGreaterThanOrEqual(2);
  });
});
