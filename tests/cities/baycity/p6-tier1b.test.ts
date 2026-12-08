// The bay city, P6 Tier 1b: the fog wisps, the eucalyptus leaves, the spray and steam, and the neon
// blades (CITY.md 10.3, 10.5, 10.6, 12.4 and 15.8).
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { WISPS, WISP_SIZE, wispExtras, wispNearFade, wispCover, wispGeometry } from '../../../src/cities/baycity/art/wisps';
import { fogExtras, fogGeometry } from '../../../src/cities/baycity/art/fog';
import { LEAF_COUNTS, leafExtras, bluffPath, onBluff, leafAttributes, LEAF_KINDS } from '../../../src/cities/baycity/art/leaves';
import { SPRAY_COUNTS, sprayAttributes, sprayExtras, burstPeriod, STEAM_GRATES, SPRAY_SPOTS } from '../../../src/cities/baycity/art/spray';
import { BLADE, BLADE_COLOURS, BLADE_PICTURES, bladeSigns, bladeQuads, bladeExtras, bladeClear } from '../../../src/cities/baycity/art/blades';
import { cellOf } from '../../../src/cities/baycity/art/night';
import { lots } from '../../../src/cities/baycity/lots';
import { FOG } from '../../../src/cities/baycity/sky';
import { PRESETS } from '../../../src/render/quality';
import type { ExtrasContext } from '../../../src/cities/artTypes';
import type { Atmosphere } from '../../../src/render/tod';

const city = CITY_BY_ID.baycity;
const tracks = new Map<string, Track>();
const build = (id: string) => { let t = tracks.get(id); if (!t) tracks.set(id, (t = new Track(city.routes[id]()))); return t; };
const ctxOf = (name: 'low' | 'medium' | 'high' | 'ultra'): ExtrasContext => ({ shadows: false, preset: PRESETS[name], renderer: null });
const atm = (o: Partial<Record<string, unknown>> = {}) => ({
  hour: 18.5, rain: 0, lights: 0.3, sunIntensity: 2,
  fogColor: new THREE.Color(0.6, 0.6, 0.7), cloudLit: new THREE.Color(1, 0.8, 0.6), cloudShade: new THREE.Color(0.3, 0.3, 0.4),
  ...o,
}) as unknown as Atmosphere;
const cam = (x: number, y: number, z: number) => { const c = new THREE.PerspectiveCamera(); c.position.set(x, y, z); return c; };
const TEXT = ['fillText', 'strokeText', 'measureText'];

afterEach(() => { vi.unstubAllGlobals(); });

describe('P6 Tier 1b: the wisps', () => {
  it('puts four 60 x 30 m wisps where CITY.md 10.3 does, far below the glides', () => {
    expect(WISPS.map((w) => [w.x, w.y, w.z])).toEqual([[-1300, 45, -1800], [-1300, 30, -1700], [-1330, 24, -520], [-1330, 14, -620]]);
    expect(WISP_SIZE).toEqual({ l: 60, w: 30 });
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      for (const g of build(id).gates) {
        for (const w of WISPS) {
          // the glide's straight line between take-off and landing (its arc only rises above it)
          const [ax, ay, az] = g.start, [bx, by, bz] = g.target;
          const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((w.x - ax) * dx + (w.z - az) * dz) / L2));
          const off = Math.hypot(w.x - ax - u * dx, w.z - az - u * dz);
          if (off > 120) continue;
          expect(ay + u * (by - ay) - (w.y + 3), `${id} over (${w.x}, ${w.z})`).toBeGreaterThan(18);
        }
      }
    }
  });

  it('fades within 80 m of the camera, scales with the cover, none on Low, drawn in the fog deck\'s draw', () => {
    expect(wispNearFade(20)).toBe(0);
    expect(wispNearFade(80)).toBe(1);
    expect(wispCover(0).alpha).toBe(0);
    expect(wispCover(1)).toEqual({ alpha: 1, size: 1 });
    const g = wispGeometry();
    expect(g.index!.count / 3).toBe(512);
    g.dispose();
    // no draw of their own: the fog deck's mesh carries them (none on Low)
    for (const p of ['low', 'medium'] as const) expect(wispExtras(build('baycity-fogline'), ctxOf(p))).toEqual([]);
    expect(fogGeometry('low').wisps).toBe(0);
    const parts = fogGeometry('medium');
    expect(parts.wisps).toBe(512 * 3);
    parts.geo.dispose();
    const a = (o: Partial<Record<string, unknown>>) => atm({ fogSun: new THREE.Color(1, 0.9, 0.8), sunDir: new THREE.Vector3(0, 1, 0), ...o });
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const ex = fogExtras(build(id), ctxOf('medium'));
      expect(ex.length).toBe(1);
      const mesh = ex[0].object as THREE.Mesh;
      expect(mesh.isMesh && !Array.isArray(mesh.material)).toBe(true);
      const all = mesh.geometry.index!.count;
      // the gully at dusk (cover 1): in the draw; at noon (cover 0.15) fainter; far away left out
      ex[0].update!(10, a({ hour: 20 }), cam(-1276, 112, -1938));
      expect(mesh.visible).toBe(true);
      expect(mesh.geometry.drawRange.count).toBe(all);
      ex[0].update!(10, a({ hour: 13 }), cam(-1276, 112, -1938));
      expect(mesh.geometry.drawRange.count === all).toBe(FOG.cover(13) > 0.01);
      ex[0].update!(10, a({ hour: 20 }), cam(600, 50, 400));
      expect(mesh.geometry.drawRange.count).toBe(all - parts.wisps);
      ex[0].dispose();
    }
  });
});

describe('P6 Tier 1b: the leaves', () => {
  it('falls on Fogline\'s bluff only, 0 / 120 / 220 / 300 by preset', () => {
    expect(LEAF_COUNTS).toEqual({ low: 0, medium: 120, high: 220, ultra: 300 });
    const fog = build('baycity-fogline');
    expect(leafExtras(fog, ctxOf('low'))).toEqual([]);
    expect(leafExtras(build('baycity-lantern'), ctxOf('medium'))).toEqual([]);
    const path = bluffPath(fog);
    const at = (s: number) => { const i = Math.round(s / fog.ds); return [fog.x[i], fog.z[i]] as const; };
    expect(onBluff(path, ...at(2000))).toBe(true);
    expect(onBluff(path, ...at(1500))).toBe(false);
    expect(onBluff(path, ...at(2900))).toBe(false);
    for (const p of ['medium', 'high', 'ultra'] as const) {
      const ex = leafExtras(fog, ctxOf(p));
      const pts = ex[0].object as THREE.Points;
      expect(pts.isPoints).toBe(true);
      expect(pts.geometry.getAttribute('position').count).toBe(LEAF_COUNTS[p]);
      const [x, z] = at(2000);
      ex[0].update!(1, atm(), cam(x, 60, z));
      expect(pts.visible).toBe(true);
      // off the bluff it fades out over a second
      const [x2, z2] = at(1200);
      ex[0].update!(1.5, atm(), cam(x2, 60, z2));
      ex[0].update!(2.0, atm(), cam(x2, 60, z2));
      ex[0].update!(2.5, atm(), cam(x2, 60, z2));
      expect(pts.visible).toBe(false);
      ex[0].dispose();
    }
  });

  it('mixes leaves, dry leaves and bark about 50 / 30 / 20', () => {
    const { leaf } = leafAttributes(3000);
    const n = [0, 0, 0];
    for (let i = 0; i < 3000; i++) n[leaf[i * 4 + 2]]++;
    LEAF_KINDS.forEach((k, i) => expect(n[i] / 3000).toBeCloseTo(k.share, 1));
    for (let i = 0; i < 3000; i++) {
      expect(leaf[i * 4]).toBeGreaterThanOrEqual(0.8); expect(leaf[i * 4]).toBeLessThanOrEqual(1.4);
      expect(Math.abs(leaf[i * 4 + 1])).toBeGreaterThanOrEqual(1); expect(Math.abs(leaf[i * 4 + 1])).toBeLessThanOrEqual(3);
    }
  });
});

describe('P6 Tier 1b: spray and steam', () => {
  it('splits 160 / 240 / 320 into spray and steam, none on Low; the steam is Lantern\'s', () => {
    const lan = build('baycity-lantern'), fog = build('baycity-fogline');
    for (const [p, total] of [['medium', 160], ['high', 240], ['ultra', 320]] as const) {
      expect(SPRAY_COUNTS[p].spray + SPRAY_COUNTS[p].steam).toBe(total);
      expect(sprayAttributes(lan, p).n).toBe(total);
      expect(sprayAttributes(fog, p).n).toBe(SPRAY_COUNTS[p].spray);
    }
    expect(SPRAY_COUNTS.medium).toEqual({ spray: 100, steam: 60 });
    expect(sprayExtras(lan, ctxOf('low'))).toEqual([]);
    expect(SPRAY_SPOTS).toEqual([[-600, -805], [-470, -805], [-380, -648], [-150, -648], [-20, -648]]);
    for (let i = 0; i < 5; i++) { const b = burstPeriod(i); expect(b.period).toBeGreaterThanOrEqual(4); expect(b.period).toBeLessThanOrEqual(9); }
  });

  it('puts the grates 7 m left at the plaza and 6 m right at the Drop\'s crossings', () => {
    const lan = build('baycity-lantern');
    const { steam } = sprayAttributes(lan, 'medium');
    expect(steam.length).toBe(5);
    STEAM_GRATES.forEach((g, k) => {
      const i = Math.round(g.s / lan.ds);
      const dx = steam[k].x - lan.x[i], dz = steam[k].z - lan.z[i];
      expect(Math.hypot(dx, dz)).toBeCloseTo(Math.abs(g.off), 3);
      // right of travel is (-tz, tx): the sign of the offset says which side
      expect(Math.sign(dx * -lan.tz[i] + dz * lan.tx[i])).toBe(Math.sign(g.off));
    });
  });

  it('shows near the waterfront only, and steams only at night', () => {
    const ex = sprayExtras(build('baycity-lantern'), ctxOf('medium'));
    const pts = ex[0].object as THREE.Points;
    ex[0].update!(3, atm({ lights: 1 }), cam(-200, 10, -600));
    expect(pts.visible).toBe(true);
    const u = (pts.material as THREE.PointsMaterial & { onBeforeCompile: unknown });
    expect(u).toBeTruthy();
    ex[0].update!(3, atm(), cam(-1600, 100, -1800));
    expect(pts.visible).toBe(false);
    ex[0].dispose();
  });
});

describe('P6 Tier 1b: the neon blades', () => {
  it('hangs 0.6 x 2.4 m blades 4 m up at a front corner, perpendicular to the front, on about 1 in 12 lots', () => {
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = build(id);
      const all = new Set(lots(t));
      const bl = bladeSigns(t);
      const where = new Set(bl.map((b) => b.where));
      expect(where.has('waterfront')).toBe(true);
      expect(where.has(id === 'baycity-lantern' ? 'ridge' : 'fortHill')).toBe(true);
      expect(bl.length).toBeGreaterThan(20);
      expect(bl.length).toBeLessThan(70);
      for (const b of bl) {
        expect(all.has(b.lot)).toBe(true);
        expect(BLADE_PICTURES).toContain(b.picture);
        expect(BLADE_COLOURS).toContain(b.colour);
        expect(b.y - BLADE.h / 2 - b.lot.y).toBeCloseTo(4, 6);
        // the width axis is the front's normal: perpendicular to the front (its local x)
        const fx = Math.cos(b.lot.yaw), fz = -Math.sin(b.lot.yaw);
        expect(Math.abs(b.ux * fx + b.uz * fz)).toBeLessThan(1e-9);
        // its inner edge at the corner, 0.15 m out of the front
        const along = (b.x - b.lot.x) * fx + (b.z - b.lot.z) * fz;
        expect(Math.abs(along)).toBeCloseTo(b.lot.w / 2 - 0.25, 6);
        // clear of both routes' corridor + 4 m
        for (const r of ['baycity-fogline', 'baycity-lantern']) expect(bladeClear(build(r), b), `${id} ${b.x},${b.z}`).toBe(true);
      }
      // pictures from night.ts's atlas, all six pictures and several colours in use
      const qs = bladeQuads(bl);
      expect(qs.every((q) => q.w === 0.6 && q.h === 2.4 && q.cell >= 0)).toBe(true);
      for (const p of BLADE_PICTURES) expect(cellOf(p)).toBeGreaterThanOrEqual(0);
      expect(new Set(bl.map((b) => b.colour)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('builds one mesh, one draw, with the stub canvas getting no text calls', () => {
    const log: string[] = [];
    const ctx = new Proxy({}, {
      get: (_o, key) => (key === 'getImageData' ? undefined : (...a: unknown[]) => { log.push(String(key)); void a; }),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const ex = bladeExtras(build(id), ctxOf('medium'));
      expect(ex.length).toBe(1);
      const mesh = ex[0].object as THREE.Mesh;
      expect(mesh.isMesh && !Array.isArray(mesh.material)).toBe(true);
      expect(mesh.geometry.index!.count / 3).toBe(2 * bladeSigns(build(id)).length);
      ex[0].update!(1, atm({ lights: 0.5 }), cam(0, 10, -560));
      expect(mesh.visible).toBe(true);
      ex[0].update!(1, atm({ lights: 0.5 }), cam(-1600, 100, -1900));
      expect(mesh.visible).toBe(false);
      expect((mesh.material as THREE.ShaderMaterial).uniforms.uNight.value).toBeCloseTo(0.5, 5);
      ex[0].dispose();
    }
    expect(log.some((c) => TEXT.includes(c))).toBe(false);
  });
});

describe('P6 Tier 1b: budget', () => {
  it('adds at most one draw per item, and nothing on Low but the blades', () => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_o, k) => (k === 'getImageData' ? undefined : () => undefined), set: () => true }) }) });
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = build(id);
      const low = [...wispExtras(t, ctxOf('low')), ...leafExtras(t, ctxOf('low')), ...sprayExtras(t, ctxOf('low'))];
      expect(low.length).toBe(0);
      const med = [...wispExtras(t, ctxOf('medium')), ...leafExtras(t, ctxOf('medium')), ...sprayExtras(t, ctxOf('medium')), ...bladeExtras(t, ctxOf('medium'))];
      expect(med.length).toBe(id === 'baycity-fogline' ? 3 : 2);
      for (const e of med) { expect(e.object.children.length).toBe(0); e.dispose(); }
    }
  });
});
