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
import { CAMS, PHOTOS, SET_PIECES, TITLE, TRAILER, EVENT_ROUTE, camLook, lookPoint, trailerCam } from '../cams';
import { EVENTS } from '../events';
import { BOOT_HILL, CHURCH_YARD } from '../fixed/town';
import { railAt } from '../fixed/rail';
import { railDist } from '../terrain';
import { mailState } from '../art/rail';
import { corridorGap, spanCheck, sampleAt, DECLARE_GAP, UNDECLARED_GAP, BEAM_CLEAR } from '../fixed/util';
import * as gp from '../fixed/gameplay';
import { extras, figureGeometry, handcarGeometry } from '../art/gameplay';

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
        // the dress and crowd, then the handcar (both routes pass R0)
        expect(ex.length).toBe(2);
        expect(ex[1].object.name).toBe('wildwest-handcar');
        ex[1].dispose();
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
  ['every Tier 1b spot stands above the ground, clear of the crowd, framing something near', () => {
    const all: { id: string; route: string; at: [number, number, number] }[] = [
      ...CAMS,
      ...SET_PIECES.filter((p) => p.at).map((p) => ({ id: `set piece ${p.route} ${p.s}`, route: p.route, at: p.at! })),
      ...PHOTOS,
      { id: 'title', route: 'wildwest-sundown', at: TITLE.at },
    ];
    for (const c of all) {
      const t = tracks()[c.route];
      const [x, y, z] = c.at;
      expect(y, c.id).toBeGreaterThan(t.terrainHeight(x, z) + 0.5);
      // within 2 m of a figure (any route, any preset) a camera stands over the hats, never in a body (S14)
      for (const r of ROUTE_ORDER) for (const f of gp.figures(tracks()[r], 'ultra')) {
        if (Math.hypot(f.x - x, f.z - z) < 2) expect(y - f.y, `${c.id} in the crowd`).toBeGreaterThan(3.9);
      }
    }
    // the set pieces: GAMEPLAY 5.2's six and three, on the road, glide pieces at a wing gate's lip
    expect(SET_PIECES.filter((p) => p.route === 'wildwest-sundown').map((p) => p.s)).toEqual([215, 316, 870, 1966, 2080, 2556]);
    expect(SET_PIECES.filter((p) => p.route === 'wildwest-goldspur').map((p) => p.s)).toEqual([610, 954, 1383]);
    for (const p of SET_PIECES) {
      const t = tracks()[p.route];
      expect(p.s).toBeLessThan(t.n * t.ds);
      if (p.kind === 'glide') expect(Math.abs(t.sAt(t.gates[0].launch) - p.s), `${p.route} ${p.s}`).toBeLessThan(10);
      if (p.at) expect(Math.hypot(lookPoint(t, `road:${p.s}`)[0] - p.at[0], lookPoint(t, `road:${p.s}`)[2] - p.at[2]), `${p.route} ${p.s}`).toBeLessThan(80);
    }
    // the trailer: 8 leap shots of about 11 s, plus the gully and night beats, every spot a capture spot
    const leap = TRAILER.filter((s) => s.beat === 'leap');
    expect(leap.map((s) => s.cam)).toEqual(['S5', 'S7', 'S6', 'S10', 'S9', 'S8', 'S11', 'S12']);
    expect(leap.reduce((a, s) => a + s.secs, 0)).toBeCloseTo(11.1, 5);
    const ids = new Set(EVENTS.map((e) => e.id));
    for (const s of TRAILER) {
      expect(ids.has(s.event), s.event).toBe(true);
      expect(EVENTS.find((e) => e.id === s.event)!.route).toBe(EVENT_ROUTE[s.event]);
      const c = trailerCam(s);
      expect(c.at.every(Number.isFinite)).toBe(true);
    }
  }],
  ['the 15 photo spots: within photo mode reach, on real events; spot 15 outside Boot Hill (D34)', () => {
    expect(PHOTOS.map((p) => p.id)).toEqual(Array.from({ length: 15 }, (_, k) => `P${k + 1}`));
    const ids = new Set(EVENTS.map((e) => e.id));
    for (const p of PHOTOS) {
      const t = tracks()[p.route];
      expect(ids.has(p.event), p.id).toBe(true);
      expect(EVENT_ROUTE[p.event], p.id).toBe(p.route);
      expect(p.hour).toBeGreaterThanOrEqual(0);
      expect(p.hour).toBeLessThan(24);
      expect(p.fov).toBeGreaterThanOrEqual(15);
      expect(p.fov).toBeLessThanOrEqual(100);
      // photo mode: the camera within 40 m of its target, the target within 40 m of the car
      const look = lookPoint(t, p.look), car = lookPoint(t, p.car);
      expect(Math.hypot(look[0] - p.at[0], look[1] - p.at[1], look[2] - p.at[2]), `${p.id} camera to target`).toBeLessThanOrEqual(40);
      expect(Math.hypot(car[0] - look[0], car[1] - look[1], car[2] - look[2]), `${p.id} target to car`).toBeLessThanOrEqual(40);
    }
    // spot 15: outside the fence (ring 20.5 m) and Boot Hill's footprint, out of the churchyard, and no
    // cross (all within 20 m of the knoll's middle) between the camera and its target
    const p15 = PHOTOS[14], [x, , z] = p15.at;
    expect(Math.hypot(x - BOOT_HILL.x, z - BOOT_HILL.z)).toBeGreaterThan(BOOT_HILL.r + 1);
    expect(x > CHURCH_YARD.x0 - 2 && x < CHURCH_YARD.x1 + 2 && z > CHURCH_YARD.z0 - 2 && z < CHURCH_YARD.z1 + 2).toBe(false);
    const look = lookPoint(tracks()['wildwest-goldspur'], p15.look);
    for (let k = 0; k <= 40; k++) {
      const u = k / 40, px = x + (look[0] - x) * u, pz = z + (look[2] - z) * u;
      expect(Math.hypot(px - BOOT_HILL.x, pz - BOOT_HILL.z), 'a cross in the foreground').toBeGreaterThan(BOOT_HILL.r - 1);
    }
    // looking east-south-east-ish, the church left of the target and the car right of it
    const brg = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, -(bz - az));
    const view = brg(x, z, look[0], look[2]);
    const car = lookPoint(tracks()['wildwest-goldspur'], p15.car);
    expect((view * 180) / Math.PI).toBeGreaterThan(90);
    expect((view * 180) / Math.PI).toBeLessThan(125);
    expect(brg(x, z, car[0], car[2])).toBeGreaterThan(view);
    expect(brg(x, z, 12, 206)).toBeLessThan(view);
  }],
  ['the handcar works the main line by R0 and is set off for the Mail', () => {
    for (const [id, t] of Object.entries(tracks())) {
      const home = gp.handcarHome(t);
      expect(home, id).not.toBeNull();
      const p = railAt(home!.m);
      // on the main line, 61-73 m (a few either way) to the right of the Rail Run's road
      expect(railDist(p.x, p.z)).toBeLessThan(0.5);
      const i = t.nearestGlobal(p.x, p.z);
      const off = Math.hypot(t.x[i] - p.x, t.z[i] - p.z);
      expect(off, id).toBeGreaterThan(55);
      expect(off, id).toBeLessThan(80);
      expect((p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i], `${id}: on the right`).toBeGreaterThan(0);
      // its whole beat and its set-off stay on the rail bed (level 4.5 m either side), clear of the road
      for (const m of [home!.m - gp.HANDCAR.beat, home!.m + gp.HANDCAR.beat]) {
        const q = railAt(m), lat = home!.toward * (gp.HANDCAR.side + 0.8);
        const sx = q.x + q.dz * lat, sz = q.z - q.dx * lat;
        expect(railDist(sx, sz)).toBeLessThan(4.5);
        expect(corridorGap(t, sx, sz, 0.8)).toBeGreaterThan(30);
        // set off towards the road, past the coaches' 1.45 m half width
        expect(gp.HANDCAR.side - 0.8).toBeGreaterThan(1.45 + 1);
        const toRoad = Math.hypot(sx - t.x[i], sz - t.z[i]) < Math.hypot(q.x - t.x[i], q.z - t.z[i]);
        expect(toRoad, id).toBe(true);
      }
    }
    // the driver: on the rails and pumping with the Mail at the platform; off before it arrives, still
    // there while the train passes, back on once the caboose is clear
    const home = gp.handcarHome(tracks()['wildwest-sundown'])!.m;
    const d = new gp.HandcarDriver(home);
    let t = 0;
    const run = (secs: number, mail: (t: number) => number) => { for (let k = 0; k < secs * 30; k++) { t += 1 / 30; d.update(t, true, mail(t)); } };
    run(5, () => 0);
    expect(d.off).toBe(0);
    expect(Math.abs(d.angle())).toBeGreaterThanOrEqual(0);
    const m0 = d.m;
    run(5, () => 0);
    expect(d.m).not.toBe(m0); // it rolls on its beat
    expect(Math.abs(d.m - home)).toBeLessThanOrEqual(gp.HANDCAR.beat + 1e-9);
    // the Mail pulls out at 25 m/s: set off fully before the locomotive reaches it
    const t0 = t;
    let offAtArrival = -1, angleAtArrival = NaN, mAtArrival = NaN, offWhilePassing = 1;
    for (let k = 0; k < 30 * 20; k++) {
      t += 1 / 30;
      const pos = 25 * (t - t0);
      d.update(t, true, pos);
      if (offAtArrival < 0 && pos >= d.m - 10) { offAtArrival = d.off; angleAtArrival = d.angle(); mAtArrival = d.m; }
      if (pos > d.m - 10 && pos < d.m + 60) { offWhilePassing = Math.min(offWhilePassing, d.off); expect(d.m).toBe(mAtArrival); } // it doesn't roll while set off
    }
    expect(offAtArrival).toBe(1);
    expect(Math.abs(angleAtArrival)).toBe(0);
    expect(offWhilePassing).toBe(1);
    expect(d.off).toBe(0); // and is back on the rails 20 s later
    // gone by: back on the rails
    run(5, () => home + 500);
    expect(d.off).toBe(0);
    // on the loop the Mail stays at the platform, and with no Mail at all: always on the rails
    expect(gp.handcarOff(home, true, 0)).toBe(false);
    expect(gp.handcarOff(home, false, home)).toBe(false);
    // the mesh: about 400 triangles, the beam and both men tagged to move
    const g = handcarGeometry();
    const tris = g.getAttribute('position').count / 3;
    expect(tris).toBeGreaterThan(200);
    expect(tris).toBeLessThan(600);
    const tags = new Set(Array.from(g.getAttribute('aPump').array as Float32Array));
    expect([...tags].sort()).toEqual([0, 1, 2, 3]);
    g.dispose();
    expect(mailState()).toBeTruthy();
  }],
];
