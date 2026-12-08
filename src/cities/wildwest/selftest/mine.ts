// Last Chance Mine and the gallery's checks (CITY.md §15.3, P4's rows), run by tests/cities/wildwest.test.ts:
// the Mine and Tunnel zones under their ceilings, the portals and the 52 sets passing check-world's arch rule,
// nothing of a set or a portal lower than 6.5 m over the wall line, and every footprint surviving placeProps;
// Tier 1b: the ore tramway's clearances over the road, its towers off the corridor, out of the flight zones
// and away from the glide line, and the buckets' loop.

import { expect } from 'vitest';
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { PROP_SIZE } from '../props';
import { corridorGap, spanCheck, BEAM_CLEAR, DECLARE_GAP } from '../fixed/util';
import { rampFlightZones } from '../../../world/placements';
import * as mine from '../fixed/mine';
import { mineModel, tunnelModel, tunnelSet, tunnelPortal, bucketAt } from '../art/mine';
import type { Model } from '../art/model';
import type { FixedProp } from '../../types';
import { tracks } from './routes';
import { survivors } from './rail';

const sprint = () => tracks()['wildwest-sundown'];
const loop = () => tracks()['wildwest-goldspur'];

/** check-world's arch rule (scripts/check-world.ts) for one prop: what it breaks. */
function archBreaks(track: Track, p: FixedProp): string[] {
  const out: string[] = [];
  const { half, clear, post } = p.arch!;
  const ux = Math.cos(p.rot), uz = -Math.sin(p.rot);
  for (const side of [-1, 1]) {
    const x = p.x + ux * half * side, z = p.z + uz * half * side;
    const wall = corridorGap(track, x, z, post) - 0.4;
    if (wall < 2.5) out.push(`post ${wall.toFixed(2)} m beyond the wall line`);
    if (track.barrierAt(track.nearestGlobal(x, z)) === 'none') out.push('no barrier in front of a post');
    for (const g of track.gates) {
      const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const off = Math.hypot(x - (ax + dx * t), z - (az + dz * t)) - post;
      if (off < 8.6) out.push(`post ${off.toFixed(2)} m from a glide line`);
    }
  }
  let high = -Infinity;
  for (let i = 0; i < track.n; i++) {
    const rx = track.x[i] - p.x, rz = track.z[i] - p.z;
    if (Math.abs(rx * ux + rz * uz) <= half && Math.abs(rx * -uz + rz * ux) <= 2) high = Math.max(high, track.y[i]);
  }
  if (p.y! + clear - high < BEAM_CLEAR) out.push(`beam ${(p.y! + clear - high).toFixed(2)} m over the road`);
  return out;
}

/** The lowest point of a model (local x across, road at y = 0) within ±half of its centre line, edges included
 *  (lm/setcheck.ts's method). */
function lowestWithin(m: Model, half: number) {
  let low = Infinity;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const part of m.parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    const P = g.getAttribute('position');
    for (let i = 0; i + 2 < P.count; i += 3) {
      for (let e = 0; e < 3; e++) {
        a.fromBufferAttribute(P, i + e);
        b.fromBufferAttribute(P, i + ((e + 1) % 3));
        if (Math.abs(a.x) <= half) low = Math.min(low, a.y);
        for (const xp of [-half, half]) {
          if ((a.x - xp) * (b.x - xp) > 0 || a.x === b.x) continue;
          low = Math.min(low, a.y + ((xp - a.x) / (b.x - a.x)) * (b.y - a.y));
        }
      }
    }
  }
  return low;
}

export const TESTS: [string, () => void][] = [
  ['the Mine zone is under 7.2k / 4k triangles and the Tunnel zone under 3.9k (§9.3)', () => {
    const t = sprint();
    expect(mineModel(t, 0).triangles()).toBeLessThanOrEqual(7200);
    expect(mineModel(t, 1).triangles()).toBeLessThanOrEqual(4000);
    expect(tunnelModel(t).triangles()).toBeLessThanOrEqual(3900);
    expect(tunnelSet().triangles()).toBe(52);
  }],
  ['the gallery: 52 sets every 4 m between the portals, 18 lanterns, all lit (§9.5)', () => {
    const t = sprint();
    expect(mine.SET_S.length).toBe(52);
    expect(mine.SET_S[0]).toBeGreaterThan(1758);
    expect(mine.SET_S[51]).toBeLessThan(1966);
    const l = mine.lights(t);
    expect(l.filter((x) => x.kind === 'lantern').length).toBe(18 + 4 + 1);
    expect(l.filter((x) => x.kind === 'post').length).toBe(5);
    expect(mine.lamps(t).length).toBe(5 + 18);
    for (const x of l) expect(Number.isFinite(x.x + x.y + x.z)).toBe(true);
    expect(mine.lights(loop())).toEqual([]);
    expect(mine.lamps(loop())).toEqual([]);
  }],
  ['the portals and the 52 sets pass check-world\'s arch rule (posts 2.5 m beyond the wall line behind a barrier, beams 6.5 m up)', () => {
    const t = sprint();
    const arches = mine.fixed(t).filter((p) => p.arch);
    expect(arches.length).toBe(54);
    for (const a of arches) expect(archBreaks(t, a), `${a.kind} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`).toEqual([]);
  }],
  ['nothing of a set or a portal is lower than 6.5 m over the wall line', () => {
    const t = sprint();
    let wall = 0;
    for (let s = 1758; s <= 1966; s += 2) { const i = Math.round(s / t.ds); wall = Math.max(wall, t.wallOffset(i)); }
    expect(wall).toBeLessThan(10);
    expect(lowestWithin(tunnelSet(), wall)).toBeGreaterThanOrEqual(6.5);
    // the portal's frame (its lanterns hang outside the legs)
    expect(lowestWithin(tunnelPortal(13.3, 0), wall)).toBeGreaterThanOrEqual(6.5);
    expect(lowestWithin(tunnelPortal(11.5, 1), wall)).toBeGreaterThanOrEqual(6.5);
  }],
  ['every mine footprint has a size and survives placeProps; plain ones stand 4.5 m off the corridor', () => {
    const t = sprint();
    const f = mine.fixed(t);
    for (const p of f) {
      expect(PROP_SIZE[p.kind], p.kind).toBeDefined();
      if (!p.arch) expect(corridorGap(t, p.x, p.z, p.radius ?? PROP_SIZE[p.kind].radius), `${p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(survivors(t, f)).toEqual([]);
    expect(mine.fixed(loop())).toEqual([]);
  }],
  ['the ore tramway: buckets 12 m and the cable 14.35 m over the road, towers 4.5 m off it (§8.4, LANDMARKS 5.3)', () => {
    const t = sprint();
    const S = mine.TRAM_SPAN, under = mine.tramUnder(t);
    // spanCheck() holds the span to the beam rule; LANDMARKS' own numbers are stricter
    expect(spanCheck(t, S.x, S.z, S.rot, S.half, under)).toBeGreaterThanOrEqual(12);
    expect(spanCheck(t, S.x, S.z, S.rot, S.half, under + mine.TRAM.hang)).toBeGreaterThanOrEqual(14.35);
    expect(spanCheck(t, S.x, S.z, S.rot, S.half, under)).toBeGreaterThanOrEqual(BEAM_CLEAR);
    // the road really passes under the span, at s 1,690
    const i = t.nearestGlobal(S.x, S.z);
    expect(Math.abs(t.sAt(i) - 1690)).toBeLessThan(5);
    // the cable sags at most 4 m between the towers
    const sup = mine.tramSupports(t);
    const mid = mine.cableY(sup, S.z);
    expect(Math.min(sup[1].y, sup[2].y) - mid).toBeLessThanOrEqual(4);
    // every foot of both towers stands 4.5 m beyond the corridor, so its plain footprint survives
    for (const z of mine.TRAM.towers) for (const a of [-1, 1]) for (const c of [-1, 1]) {
      expect(corridorGap(t, S.x + c * mine.TRAM.foot.across, z + a * mine.TRAM.foot.along, 0.2), `foot at ${z}`).toBeGreaterThanOrEqual(DECLARE_GAP);
    }
    expect(mine.fixed(t).filter((p) => p.kind === 'ww-tramway-tower').length).toBe(2);
  }],
  ['the tramway is out of the ramp flight zones and 20 m from the glide line (tall-landmark rule)', () => {
    const t = sprint();
    const S = mine.TRAM_SPAN;
    const s = t.sAt(t.nearestGlobal(S.x, S.z));
    for (const z of rampFlightZones(t.def)) expect(s + S.half < z.from || s - S.half > z.to, `flight ${z.from}-${z.to}`).toBe(true);
    for (const g of t.gates) {
      const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
      for (const z of [...mine.TRAM.towers, mine.TRAM.north, mine.MILL.z]) {
        const tt = Math.max(0, Math.min(1, ((S.x - ax) * dx + (z - az) * dz) / l2));
        expect(Math.hypot(S.x - (ax + dx * tt), z - (az + dz * tt))).toBeGreaterThanOrEqual(20);
      }
    }
  }],
  ['the buckets ride a closed loop at cable height, never lower over the road than tramUnder', () => {
    const t = sprint();
    const sup = mine.tramSupports(t);
    const loop = 2 * (sup[sup.length - 1].z - sup[0].z + Math.PI * mine.TRAM.half);
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 };
    let prev = bucketAt(sup, 0, { x: 0, y: 0, z: 0 });
    for (let u = 0.5; u <= loop + 0.01; u += 0.5) {
      bucketAt(sup, u, p);
      expect(Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z), `u ${u}`).toBeLessThan(1.2);
      if (p.z > mine.TRAM.towers[0] && p.z < mine.TRAM.towers[1]) expect(p.y).toBeGreaterThanOrEqual(mine.tramUnder(t) - 1e-6);
      prev = { ...p };
    }
    bucketAt(sup, loop + 3, q);
    bucketAt(sup, 3, p);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1e-6);
  }],
];
