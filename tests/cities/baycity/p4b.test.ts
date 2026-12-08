// The bay city, P4b: lamp posts and pools, palms, the streets' dress and Painted Row (CITY.md 8.3-8.6).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { placeProps } from '../../../src/world/propsLayout';
import { itemClearance, glideDistance, corridorDistance } from '../../../src/world/sceneryLayout';
import { PRESETS } from '../../../src/render/quality';
import { lampPosts, LAMP_HEADS, headWorld, wetAt, LAMP_SIZES } from '../../../src/cities/baycity/lamps';
import { palms, FURNITURE_SIZES, PALM } from '../../../src/cities/baycity/furniture';
import { LAMP_ZONES } from '../../../src/cities/baycity/routes';
import { gapSightDistance } from '../../../src/cities/baycity/places';
import { crowdSpots } from '../../../src/cities/baycity/crowds';
import { Kit } from '../../../src/cities/baycity/art/kit';
import { lampShape, palmShape, buildProps, drawProps } from '../../../src/cities/baycity/art/props';
import { SHADOW_ONLY_LAYER } from '../../../src/cities/baycity/art/district';
import { poolPose, roadSurface, cableRails, RAILS, streetExtras, streetKits, propShadowKits, furnitureExtra } from '../../../src/cities/baycity/art/streets';
import { paintedRowKits, paintedRowExtras, rowHouses, ROW_FACADE_Z } from '../../../src/cities/baycity/art/paintedRow';
import { poolCorner, glowFor, resetGlow } from '../../../src/cities/baycity/art/glow';

const city = CITY_BY_ID.baycity;
const tracks = new Map<string, Track>();
const build = (id: string) => {
  let t = tracks.get(id);
  if (!t) tracks.set(id, (t = new Track(city.routes[id]())));
  return t;
};
const IDS = ['baycity-fogline', 'baycity-lantern'];

describe('P4b streets, lamps, palms and Painted Row', () => {
  it('stands lamp posts along every zone but the bridge, outside the corridor and off the sight line', () => {
    for (const id of IDS) {
      const t = build(id);
      const posts = lampPosts(t);
      expect(posts.length).toBeGreaterThan(id === 'baycity-fogline' ? 60 : 120);
      const crowd = crowdSpots(t).flatMap((g) => g.circles);
      for (const p of posts) {
        const s = p.i * t.ds;
        const zone = LAMP_ZONES[id].find((z) => s >= z.from - 3 && s <= z.to + 3);
        expect(zone, `${id} post at s ${s}`).toBeDefined();
        expect(zone!.post).not.toBe('bridge');
        expect(itemClearance(t, { x: p.x, z: p.z, radius: p.radius! })).toBeGreaterThanOrEqual(4.5);
        expect(glideDistance(t, p.x, p.z) - p.radius!).toBeGreaterThanOrEqual(12.6);
        expect(wetAt(t, p.x, p.z)).toBe(false);
        for (const d of t.def.dressedSpans ?? []) expect(s < d.from || s > d.to).toBe(true);
        for (const c of crowd) expect(Math.hypot(c.x - p.x, c.z - p.z)).toBeGreaterThan(c.r);
        for (const h of LAMP_HEADS[p.kind]) expect(gapSightDistance(...headWorld(p, h))).toBeGreaterThanOrEqual(2);
        // no arm over the road: every head at least 5 m beyond the asphalt's edge
        for (const h of LAMP_HEADS[p.kind]) {
          const [hx, , hz] = headWorld(p, h);
          expect(corridorDistance(t, hx, hz) + t.shoulder).toBeGreaterThanOrEqual(5);
        }
      }
    }
    // the sunset's line skips Lantern's north post near s 45 (the left side, heading west)
    const l = build('baycity-lantern');
    const north = lampPosts(l).filter((p) => p.side === -1 && p.i * l.ds < 100).map((p) => Math.round(p.i * l.ds));
    expect(north).not.toContain(30);
    expect(north).not.toContain(60);
  });

  it('gives each zone its kind of post', () => {
    const l = build('baycity-lantern');
    const kindAt = (s: number) => lampPosts(l).find((p) => Math.abs(p.i * l.ds - s) < 20)?.kind;
    expect(kindAt(1900)).toBe('lamp-globe');
    expect(kindAt(2700)).toBe('lamp-hillcrest');
    expect(kindAt(3000)).toBe('lamp-seawall');
    expect(kindAt(1000)).toBe('lamp-hillcrest');
    expect(kindAt(600)).toBe('lamp-seawall');
    const f = build('baycity-fogline');
    expect(lampPosts(f).some((p) => p.i * f.ds > 882 && p.i * f.ds < 1872)).toBe(false);
    for (const [k, s] of Object.entries(LAMP_SIZES)) expect(city.kit.props.sizes[k]).toEqual(s);
  });

  it('plants palm rows off the corridor, the glides, the stands, the lamps and the sight line', () => {
    for (const id of IDS) {
      const t = build(id);
      const ps = palms(t);
      expect(ps.length).toBeGreaterThan(40);
      expect(ps.length).toBeLessThan(90);
      const crowd = crowdSpots(t).flatMap((g) => g.circles);
      for (const p of ps) {
        expect(itemClearance(t, { x: p.x, z: p.z, radius: p.radius! })).toBeGreaterThanOrEqual(4.5);
        expect(glideDistance(t, p.x, p.z) - 8.6 - p.radius!).toBeGreaterThanOrEqual(20);
        expect(wetAt(t, p.x, p.z)).toBe(false);
        for (const c of crowd) expect(Math.hypot(c.x - p.x, c.z - p.z)).toBeGreaterThan(c.r);
        for (const q of lampPosts(t)) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(p.radius!);
        for (let k = 0; k <= 6; k++) expect(gapSightDistance(p.x, p.y + (p.height! * k) / 6, p.z)).toBeGreaterThanOrEqual(2);
        expect(p.scale).toBeGreaterThanOrEqual(0.95);
        expect(p.scale).toBeLessThanOrEqual(1.1);
      }
    }
    expect(FURNITURE_SIZES.palm).toEqual({ radius: PALM.radius, height: PALM.height });
  });

  it('keeps every lamp and palm through the prop placer', () => {
    for (const id of IDS) {
      const t = build(id);
      const items = placeProps(t);
      expect(items.filter((p) => p.kind.startsWith('lamp-')).length).toBe(lampPosts(t).length);
      expect(items.filter((p) => p.kind === 'palm').length).toBe(palms(t).length);
    }
  });

  it('draws posts of 40-70 triangles and palms of about 160, in the street furniture\'s cells, and no check kinds', () => {
    for (const k of ['lamp-globe', 'lamp-hillcrest', 'lamp-seawall']) {
      const kit = new Kit(); lampShape(kit, k);
      expect(kit.triangles).toBeGreaterThanOrEqual(40);
      expect(kit.triangles).toBeLessThanOrEqual(70);
    }
    const pk = new Kit(); palmShape(pk, 0.5);
    expect(pk.triangles).toBeGreaterThan(140);
    expect(pk.triangles).toBeLessThan(180);
    const t = build('baycity-lantern');
    const items = placeProps(t);
    // the engine's props build draws nothing: streetExtras draws them
    const pb = buildProps(items, true);
    expect(pb.group.children.length).toBe(0);
    pb.dispose();
    const drawn = items.filter((p) => p.kind === 'palm' || p.kind.startsWith('lamp-'));
    const k = new Kit();
    expect(drawProps(items, () => k)).toBe(drawn.length);
    const checks = new Kit();
    expect(drawProps(items.filter((p) => p.kind === 'painted-row' || p.kind === 'crowd-stand'), () => checks)).toBe(0);
    expect(checks.triangles).toBe(0);
    // two main cells (the hills east of x 0, the rest), the shadow copies in the 400 m cells
    const kits = streetKits(t, items);
    expect([...kits.keys()].sort()).toEqual(['city', 'hills']);
    let main = 0;
    for (const kk of kits.values()) main += kk.triangles;
    expect(main).toBeGreaterThan(k.triangles);
    const shadows = propShadowKits(items);
    expect(shadows.size).toBe(new Set(drawn.map((p) => `${Math.floor(p.x / 400)},${Math.floor(p.z / 400)}`)).size);
    let sh = 0;
    for (const kk of shadows.values()) sh += kk.triangles;
    expect(sh).toBe(k.triangles);
  });

  it('draws the furniture in two meshes with no shadow, the props\' shadows from shadow-only copies', () => {
    const t = build('baycity-lantern');
    const ex = furnitureExtra(t, { shadows: true, preset: PRESETS.medium, renderer: null });
    const ms = ex.object.children as THREE.Mesh[];
    const main = ms.filter((m) => m.layers.mask === 1), copies = ms.filter((m) => m.layers.mask !== 1);
    expect(main.length).toBe(2);
    for (const m of main) expect(m.castShadow).toBe(false);
    for (const m of copies) { expect(m.castShadow).toBe(true); expect(m.layers.mask).toBe(1 << SHADOW_ONLY_LAYER); }
    ex.setShadows!(false);
    for (const m of copies) expect(m.visible).toBe(false);
    ex.dispose!();
  });

  it('lays each lamp pool on the road plane, within 1 cm', () => {
    const v = new THREE.Vector3();
    for (const id of IDS) {
      const t = build(id);
      for (const p of lampPosts(t)) {
        const lat = p.side * (t.halfW[p.i] - 2.5);
        const q = poolPose(t, p.i, lat);
        for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
          poolCorner(q.x, q.y, q.z, 5, q.yaw, 1.6, q.pitch, q.roll, u, w, v);
          // the road's plane at the sample: along the tangent with the grade, across with the bank
          const dx = v.x - t.x[p.i], dz = v.z - t.z[p.i];
          const along = dx * t.tx[p.i] + dz * t.tz[p.i], across = dx * t.rx[p.i] + dz * t.rz[p.i];
          const plane = t.y[p.i] + along * t.grade[p.i] - Math.tan(t.bank[p.i]) * across;
          expect(Math.abs(v.y - 0.03 - plane)).toBeLessThan(0.01);
        }
      }
    }
  });

  it('lays the Cable Drop rails 3 cm over the road at every 2 m sample', () => {
    const t = build('baycity-lantern');
    const k = new Kit();
    cableRails(t, k);
    const g = k.build();
    expect(k.triangles).toBeGreaterThan(1500);
    expect(k.triangles).toBeLessThan(3000);
    const pos = g.getAttribute('position');
    const a = Math.round(RAILS.from / t.ds), b = Math.round(RAILS.to / t.ds);
    let checked = 0;
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n), y = pos.getY(n), z = pos.getZ(n);
      const i = t.nearestGlobal(x, z);
      if (i < a || i >= b) continue;
      const lat = (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i];
      const along = (x - t.x[i]) * t.tx[i] + (z - t.z[i]) * t.tz[i];
      if (Math.abs(along) > 0.01) continue;
      expect(Math.abs(y - roadSurface(t, i, lat) - 0.03)).toBeLessThan(0.005);
      checked++;
    }
    expect(checked).toBeGreaterThan(1000);
    g.dispose();
  });

  it('builds Painted Row: seven houses at x -20 + 11k on the facade line, about 2,008 triangles at L0', () => {
    const r = paintedRowKits(() => 65.9);
    expect(r.houses.map((h) => h.x - 5.5)).toEqual([0, 1, 2, 3, 4, 5, 6].map((k) => -20 + 11 * k));
    expect(r.l0.triangles).toBeGreaterThan(2008 * 0.9);
    expect(r.l0.triangles).toBeLessThan(2008 * 1.1);
    expect(r.l1.triangles).toBeGreaterThan(200);
    expect(r.l1.triangles).toBeLessThan(400);
    const g = r.l0.build();
    const bb = g.boundingBox!;
    expect(bb.min.x).toBeGreaterThan(-21);
    expect(bb.max.z).toBeLessThanOrEqual(-92.4 + 0.15);
    expect(bb.min.z).toBeGreaterThan(-113);
    // gable tips 13.2 m over the sidewalk (finials aside), the turret's tip at 84.6
    expect(bb.max.y).toBeCloseTo(65.9 + 2 + 11.5 + 5.2, 1);
    g.dispose();
    expect(rowHouses(() => 0).filter((h) => h.crown === 'flat').length).toBe(2);
    expect(ROW_FACADE_Z).toBe(-93.7);
    // nothing in the corridor + 4 m (the road runs along z -80)
    const t = build('baycity-lantern');
    const g1 = paintedRowKits((x, z) => t.terrainHeight(x, z)).l0.build();
    const p = g1.getAttribute('position');
    let worst = Infinity;
    for (let n = 0; n < p.count; n += 3) worst = Math.min(worst, corridorDistance(t, p.getX(n), p.getZ(n)));
    expect(worst).toBeGreaterThanOrEqual(3.95);
    g1.dispose();
  });

  it('streetExtras adds the furniture and every lamp light; Painted Row (landmarkExtras) on Lantern only', () => {
    const ctx = { shadows: false, preset: PRESETS.medium, renderer: null };
    for (const id of IDS) {
      const t = build(id);
      resetGlow(t);
      const ex = streetExtras(t, ctx);
      const heads = lampPosts(t).reduce((n, p) => n + LAMP_HEADS[p.kind].length, 0);
      expect(glowFor(t).count).toBe(heads + lampPosts(t).length);
      expect(ex.map((e) => e.object.name)).toEqual(['bay-streets']);
      for (const e of ex) e.dispose?.();
      expect(paintedRowExtras(t, ctx).some((e) => e.object.name === 'bay-district-painted-row')).toBe(id === 'baycity-lantern');
    }
  });
});
