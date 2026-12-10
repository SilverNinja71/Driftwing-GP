// The props, footprint and lights checks (CITY.md §8, §15.3, P1's rows), run by
// tests/cities/wildwest.test.ts.

import { expect } from 'vitest';
import { CITY_BY_ID } from '../../index';
import { placeProps } from '../../../world/propsLayout';
import { PROP_SIZE, SMALL_KINDS, wwKind, wants, fixed, isZoneKind } from '../props';
import { PLACE } from '../places';
import { cityLights } from '../lights';
import { footprintRect, footprintCircle, archProp, spanCheck, corridorGap, DECLARE_GAP } from '../fixed/util';
import { tracks } from './routes';

export const TESTS: [string, () => void][] = [
  ['every small kind and every named spot\'s ww- kind has a size', () => {
    expect(CITY_BY_ID.wildwest.kit.props.sizes).toBe(PROP_SIZE);
    expect(PROP_SIZE.barrel).toEqual({ radius: 0.35, height: 0.9 });
    expect(PROP_SIZE.crate).toEqual({ radius: 0.5, height: 0.7 });
    expect(PROP_SIZE.hay).toEqual({ radius: 0.8, height: 0.9 });
    expect(PROP_SIZE.marker).toEqual({ radius: 0.2, height: 1.2 });
    for (const id of Object.keys(PLACE)) expect(PROP_SIZE[wwKind(id)], id).toBeDefined();
    expect(wwKind('boardwalkW')).toBe('ww-boardwalk-w');
    for (const k of SMALL_KINDS) expect(isZoneKind(k)).toBe(false);
    for (const [k, s] of Object.entries(PROP_SIZE)) expect(s.radius > 0 && s.height > 0, k).toBe(true);
  }],
  ['every fixed prop and want has a size, and the placer keeps what the areas declare', () => {
    for (const t of Object.values(tracks())) {
      for (const f of fixed(t)) expect(PROP_SIZE[f.kind] ?? (f.radius !== undefined && f.height !== undefined), f.kind).toBeTruthy();
      for (const w of wants(t)) expect(PROP_SIZE[w.kind], w.kind).toBeDefined();
      const items = placeProps(t);
      for (const it of items) expect(Number.isFinite(it.x + it.y + it.z), it.kind).toBe(true);
    }
    // the sprint's wants: markers along the Lake Road and the run-off, small props at the grid and finish
    const s = wants(tracks()['wildwest-sundown']);
    expect(s.filter((w) => w.kind === 'marker').length).toBeGreaterThan(5);
    expect(s.some((w) => w.kind === 'hay') && s.some((w) => w.kind === 'barrel')).toBe(true);
  }],
  ['the lights are data, gathered from every area', () => {
    for (const t of Object.values(tracks())) {
      for (const l of cityLights(t)) expect(Number.isFinite(l.x + l.y + l.z), l.kind).toBe(true);
    }
  }],
  ['the footprint helpers: rectangles covered by circles, arches on the road, the span rule', () => {
    const r = footprintRect('ww-saloon', 10, 20, 11, 15, 0, 11);
    expect(r.every((p) => p.radius === 11 && p.height === 11)).toBe(true);
    const zs = r.map((p) => p.z);
    expect(Math.min(...zs)).toBeCloseTo(20 - 4, 6);
    expect(Math.max(...zs)).toBeCloseTo(20 + 4, 6);
    for (let k = 1; k < r.length; k++) expect(Math.abs(r[k].z - r[k - 1].z)).toBeLessThanOrEqual(11 / 2 + 1e-9);
    // a rotated rectangle runs along its local +x = (cos rot, -sin rot)
    const turned = footprintRect('ww-x', 0, 0, 20, 2, Math.PI / 2, 3);
    for (const p of turned) expect(Math.abs(p.x)).toBeLessThan(1e-9);
    expect(footprintCircle('ww-x', 1, 2, 3, 4, { water: true })).toMatchObject({ x: 1, z: 2, radius: 3, height: 4, water: true });
    const t = tracks()['wildwest-sundown'];
    const a = archProp(t, 'ww-portal', 1758, 12.8, 7.4, 0.4, 12);
    const i = Math.round(1758 / t.ds);
    expect(a.y).toBe(t.y[i]);
    expect(a.radius).toBe(13.8);
    // the arch's span runs across the road: its local +x is the road's right
    expect(Math.cos(a.rot) * t.rx[i] + -Math.sin(a.rot) * t.rz[i]).toBeCloseTo(1, 6);
    // the span rule: a beam 7.4 m over the road at the portal clears it by 7.4 m
    expect(spanCheck(t, a.x, a.z, a.rot, 12.8, a.y! + 7.4)).toBeCloseTo(7.4, 1);
    expect(spanCheck(t, a.x + 500, a.z, a.rot, 12.8, 0)).toBe(Infinity);
    expect(corridorGap(t, t.x[i] + t.rx[i] * 30, t.z[i] + t.rz[i] * 30)).toBeGreaterThan(30 - 9.6 - 3.1);
    expect(DECLARE_GAP).toBe(4.5);
  }],
];
