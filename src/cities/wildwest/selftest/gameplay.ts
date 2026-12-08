// The gameplay checks (CITY.md §15.3, P8's rows), run by tests/cities/wildwest.test.ts.

import { expect } from 'vitest';
import type * as THREE from 'three';
import { Track } from '../../../world/track';
import { placeProps } from '../../../world/propsLayout';
import { GLIDE_HALF_WIDTH, SCENERY_CLEARANCE } from '../../../world/sceneryLayout';
import { PRESETS } from '../../../render/quality';
import { rampFlightZones, validateRamps, validateRings } from '../../../world/placements';
import { ROUTES, ROUTE_ORDER, TUNNEL, NARROWS } from '../routes';
import { PLACE } from '../places';
import { props } from '../props';
import { PLACEMENTS, LIPS, FLIGHT_ZONES } from '../placements';
import { CAMS, camLook } from '../cams';
import { corridorGap, spanCheck, sampleAt, DECLARE_GAP, UNDECLARED_GAP, BEAM_CLEAR } from '../fixed/util';
import * as gp from '../fixed/gameplay';
import { extras, figureGeometry } from '../art/gameplay';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(ROUTE_ORDER.map((id) => [id, new Track(ROUTES[id]())])));

/** Distance (m) from (x, z) to the nearest glide line's ground track (lip to landing). */
function glideOff(track: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/** Road metre nearest a world point, and how far off the centre line it is. */
function roadS(track: Track, x: number, z: number) {
  const i = track.nearestGlobal(x, z);
  return { s: track.sAt(i), off: Math.hypot(track.x[i] - x, track.z[i] - z) };
}

/** True when road metre s (± margin) falls in one of the zones; a circuit's zones wrap past the lap. */
function inZones(track: Track, s: number, zones: { from: number; to: number }[], margin = 0) {
  const L = track.n * track.ds;
  const ss = track.closed ? [s, s + L] : [s];
  return zones.some((z) => ss.some((v) => v >= z.from - margin && v <= z.to + margin));
}

const PRESET_NAMES = ['low', 'medium', 'high', 'ultra'] as const;

export const TESTS: [string, () => void][] = [
  ['placements are §12.1 and pass the engine validators', () => {
    const sp = PLACEMENTS['wildwest-sundown'], lp = PLACEMENTS['wildwest-goldspur'];
    expect(sp.ramps).toEqual([{ s: 316, kind: 'kicker', style: 'planks' }, { s: 922, kind: 'kicker', style: 'stone' }, { s: 2960, kind: 'kicker', style: 'earth' }]);
    expect(sp.rings).toEqual([{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.413 }, { ramp: 2, t: 0.5 }]);
    expect(sp.crowds).toEqual([{ x: 90, z: -205, size: 1 }, { x: -1175, z: -600, size: 0.8 }, { x: -1540, z: -532, size: 1.5 }, { x: -1805, z: -590, size: 1.5 }]);
    expect(lp.ramps).toEqual([{ s: 280, kind: 'kicker', style: 'planks' }, { s: 610, kind: 'kicker', style: 'planks' }]);
    expect(lp.rings).toEqual([{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.45 }]);
    expect(lp.crowds).toEqual([{ x: 90, z: -205, size: 1 }, { x: -318, z: -60, size: 1 }, { x: -282, z: 244, size: 1.5 }, { x: -96, z: 238, size: 1 }, { x: 12, z: 206, size: 1 }]);
    for (const [id, t] of Object.entries(tracks())) {
      expect(t.def.ramps).toEqual(PLACEMENTS[id].ramps);
      expect(t.def.rings).toEqual(PLACEMENTS[id].rings);
      expect(validateRamps(t)).toEqual([]);
      expect(validateRings(t)).toEqual([]);
    }
    // the first race's kicker: 150-600 m after the start (race metres)
    const s = tracks()['wildwest-sundown'];
    const race0 = sp.ramps![0].s - s.sAt(s.startIndex);
    expect(race0).toBeGreaterThanOrEqual(150);
    expect(race0).toBeLessThanOrEqual(600);
  }],
  ['each kicker lip within 0.5 m of §12.1', () => {
    for (const [id, t] of Object.entries(tracks())) {
      (t.def.ramps ?? []).forEach((r, k) => {
        const i = sampleAt(t, r.s), [x, y, z] = LIPS[id][k];
        expect(Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z), `${id} ramp ${k}`).toBeLessThanOrEqual(0.5);
      });
    }
  }],
  ['nothing overhead in the ramp flight zones', () => {
    for (const [id, t] of Object.entries(tracks())) {
      const zones = rampFlightZones(t.def);
      // the engine's zones are §15.3's
      expect(zones.map((z) => [z.from, z.to])).toEqual(FLIGHT_ZONES[id]);
      // every arch prop of every area
      for (const p of props.fixed?.(t) ?? []) {
        if (!p.arch) continue;
        const r = roadS(t, p.x, p.z);
        expect(inZones(t, r.s, zones, p.radius ?? 0), `${p.kind} at s ${r.s.toFixed(0)} on ${id}`).toBe(false);
      }
      // the spans declared by their legs (§8.4), wherever a route passes under them
      const spans: [string, number, number, number][] = [
        ...[16, -9, -34, -59, -84].map((z) => ['bunting', 0, z, 3] as [string, number, number, number]),
        ['washout', PLACE.washout.x, PLACE.washout.z, 6],
        ['tramway', PLACE.tramway.x, -572, 4],
        ['arch', PLACE.arch.x, PLACE.arch.z, 12],
      ];
      for (const [what, x, z, half] of spans) {
        const r = roadS(t, x, z);
        if (r.off > 15) continue;
        expect(inZones(t, r.s, zones, half), `${what} at s ${r.s.toFixed(0)} on ${id}`).toBe(false);
      }
      // the gallery and the Narrows truss
      if (id === 'wildwest-sundown') {
        for (const span of [TUNNEL, NARROWS]) for (const z of zones) expect(span.to < z.from || span.from > z.to, `${span.from}-${span.to}`).toBe(true);
      }
    }
  }],
  ['the ranch gates pass the arch rule or stand on posts with a clear lintel, in both positions', () => {
    for (const [id, t] of Object.entries(tracks())) {
      for (const frame of ['none', 'cantilever'] as const) {
        const gates = gp.gateSpots(t, frame);
        expect(gates.length).toBe(t.gates.length);
        for (const g of gates) {
          for (const [x, z] of gp.gatePosts(g)) {
            expect(glideOff(t, x, z) - gp.GATE.post, `${id} ${frame}: post by the glide`).toBeGreaterThanOrEqual(8.6);
            if (g.arch) {
              expect(corridorGap(t, x, z, gp.GATE.post) - 0.4, `${id} ${frame}: post beyond the wall line`).toBeGreaterThanOrEqual(2.5);
              expect(t.barrierAt(t.nearestGlobal(x, z))).not.toBe('none');
            } else {
              expect(corridorGap(t, x, z, gp.GATE.post), `${id} ${frame}: post off the corridor`).toBeGreaterThanOrEqual(DECLARE_GAP);
            }
          }
          // the board's bottom over the highest road under the span
          expect(spanCheck(t, g.x, g.z, g.rot, g.half, g.y + gp.GATE.board), `${id} ${frame}: beam`).toBeGreaterThanOrEqual(BEAM_CLEAR);
        }
      }
      // with E3 (the kit's 'none') the gate stands at the engine's gantry, 4 samples before the kicker
      expect(gp.gateSpots(t)[0].i).toBe(t.idx(t.gates[0].kickFrom - 4));
    }
    // §8.4's spans: the leap ±14.0 m, the gully ±14.8 m
    expect(gp.gateSpots(tracks()['wildwest-sundown'])[0].half).toBe(14);
    expect(gp.gateSpots(tracks()['wildwest-goldspur'])[0].half).toBe(14.8);
  }],
  ['the dress and crowds meet §8.2: declared survive placeProps, the rest stand 4 m off', () => {
    for (const [id, t] of Object.entries(tracks())) {
      const mine = gp.fixed(t);
      const placed = new Set(placeProps(t).map((p) => `${p.kind}|${p.x.toFixed(3)}|${p.z.toFixed(3)}`));
      for (const p of mine) {
        expect(placed.has(`${p.kind}|${p.x.toFixed(3)}|${p.z.toFixed(3)}`), `${id}: ${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) dropped`).toBe(true);
        if (!p.arch) expect(glideOff(t, p.x, p.z) - GLIDE_HALF_WIDTH - (p.radius ?? 0), `${p.kind} by the glide`).toBeGreaterThanOrEqual(SCENERY_CLEARANCE);
      }
      // undeclared dress: the headwalls' inner faces, the chute's road end
      for (const d of gp.dress(t)) {
        if (d.kind === 'headwall') expect(corridorGap(t, d.x, d.z, d.hx), `${id} headwall`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
        if (d.kind === 'chute') expect(corridorGap(t, d.x, d.z, 0.6), `${id} chute`).toBeGreaterThanOrEqual(UNDECLARED_GAP - 0.65);
        if (d.kind !== 'wash' && d.kind !== 'rope') expect(glideOff(t, d.x, d.z) - GLIDE_HALF_WIDTH, `${id} ${d.kind} by the glide`).toBeGreaterThanOrEqual(SCENERY_CLEARANCE);
      }
      // every figure >= 4 m off the corridor and >= 12.6 m from a glide line, at every preset
      for (const p of PRESET_NAMES) {
        for (const f of gp.figures(t, p)) {
          expect(corridorGap(t, f.x, f.z, 0.3), `${id} figure at (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
          expect(glideOff(t, f.x, f.z), `${id} figure by the glide`).toBeGreaterThanOrEqual(12.6);
        }
      }
      // the church fence's figures stand outside the churchyard and off Boot Hill (D34)
      const c = PLACE.church, b = PLACE.bootHill;
      for (const f of gp.figures(t, 'ultra')) {
        expect(Math.abs(f.x - c.x) > c.hx! + 4 || Math.abs(f.z - c.z) > c.hz! + 4).toBe(true);
        expect(Math.hypot(f.x - b.x, f.z - b.z)).toBeGreaterThan(b.hx! + 4);
      }
    }
  }],
  ['figure counts as §12.4', () => {
    const count = (id: string, p: (typeof PRESET_NAMES)[number]) => gp.figures(tracks()[id], p).length;
    expect(count('wildwest-sundown', 'medium')).toBe(116);
    expect(count('wildwest-sundown', 'low')).toBe(40);
    expect(count('wildwest-goldspur', 'medium')).toBe(102);
    expect(count('wildwest-goldspur', 'low')).toBe(40);
    for (const id of ROUTE_ORDER) {
      expect(count(id, 'high')).toBeLessThanOrEqual(200);
      expect(count(id, 'ultra')).toBeLessThanOrEqual(260);
      expect(count(id, 'high')).toBeGreaterThan(count(id, 'medium'));
      expect(count(id, 'ultra')).toBeGreaterThan(count(id, 'high'));
    }
    const tris = figureGeometry().getAttribute('position').count / 3;
    expect(tris).toBeGreaterThanOrEqual(40);
    expect(tris).toBeLessThanOrEqual(70);
  }],
  ['the dress is at most 2 draws with no textures (no letters), and disposes', () => {
    for (const [id, t] of Object.entries(tracks())) {
      for (const preset of [PRESETS.low, PRESETS.medium]) {
        const ex = extras(t, { shadows: true, preset, renderer: null });
        expect(ex.length).toBe(1);
        const meshes: THREE.Mesh[] = [];
        ex[0].object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
        expect(meshes.length, id).toBeLessThanOrEqual(2);
        for (const m of meshes) expect((m.material as THREE.MeshStandardMaterial).map).toBeNull();
        const tris = meshes[0].geometry.getAttribute('position').count / 3;
        expect(tris).toBeGreaterThan(500);
        expect(tris).toBeLessThan(6000);
        ex[0].dispose();
      }
    }
  }],
  ['the gully run-up has three lamps; every light sits above its dress', () => {
    const loop = tracks()['wildwest-goldspur'], sprint = tracks()['wildwest-sundown'];
    expect(gp.lamps(loop).length).toBe(3);
    expect(gp.lamps(sprint).length).toBe(0);
    // two lanterns a kicker, the gully lamps, two lanterns a ranch gate
    expect(gp.lights(sprint).length).toBe(3 * 2 + 2);
    expect(gp.lights(loop).length).toBe(2 * 2 + 3 + 2);
    for (const t of [loop, sprint]) for (const l of gp.lights(t)) expect(l.y).toBeGreaterThan(t.terrainHeight(l.x, l.z) + 2);
  }],
  ['the capture spots stand above the ground and frame their targets', () => {
    expect(CAMS.map((c) => c.id)).toEqual([...Array.from({ length: 14 }, (_, k) => `S${k + 1}`), ...Array.from({ length: 5 }, (_, k) => `C${k + 1}`)]);
    for (const c of CAMS) {
      const t = tracks()[c.route];
      const [x, y, z] = c.at;
      expect(y, c.id).toBeGreaterThan(t.terrainHeight(x, z) + 0.5);
      const look = camLook(t, c);
      expect(look.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(look[0] - x, look[2] - z), c.id).toBeLessThan(400);
      // no spectator stands in the lens (S3 once stood inside one on R1's ledge)
      for (const f of gp.figures(t, 'ultra')) if (y < f.y + 1.9) expect(Math.hypot(f.x - x, f.z - z), `${c.id} inside a figure`).toBeGreaterThan(1.2);
    }
  }],
];
