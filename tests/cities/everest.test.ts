import { describe, it, expect } from 'vitest';
import { Track, glideShape, type RouteDef } from '../../src/world/track';
import { resolveRings, validateRamps, validateRings } from '../../src/world/placements';
import { everest } from '../../src/cities/everest';
import { ROUTES as EV_ROUTES, sprintY, STAIRS_FROM, SPRINT_PROFILE } from '../../src/cities/everest/routes';
import { RINGS_EXPECTED, CARVE_ZONES } from '../../src/cities/everest/places';
import { weatherLabel } from '../../src/game/career';
import { RIVAL_BY_ID } from '../../src/game/roster';
import { SPEAKERS } from '../../src/game/radio';
import { ROUTES } from '../../src/world/routes';
import { placeScenery, type SceneryItem } from '../../src/world/sceneryLayout';
import { placeProps } from '../../src/world/propsLayout';
import { cityOf } from '../../src/cities';
import type { GroundSample, SceneryKit } from '../../src/cities/types';
import { hash2 } from '../../src/core/rng';
import { SCENERY, KIND_SOURCE, pickKind, inCamp, SCATTER_MIN_Y, CUTS, type EverestKind } from '../../src/cities/everest/scenery';
import { sceneryGeometry } from '../../src/cities/everest/art/scenery';
import { paintGround, GROUND, STYLE, caveS } from '../../src/cities/everest/paint';
import { iceSheetGeometry, onIce, tarnOutline, waterExtras } from '../../src/cities/everest/art/water';
import { inTunnelFootprint } from '../../src/cities/everest/routes';
import { groundHeight, biomeAt } from '../../src/cities/everest/terrain';
import { noise } from '../../src/cities/everest/land';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { sunDirection } from '../../src/render/tod';
import { viewHeight } from '../../src/cities/everest/massif';
import { CLOUD_Y } from '../../src/cities/everest/places';
import { CHECK_KINDS, INSTANCED_PROP_KINDS } from '../../src/cities/everest/kit';

// Everest's tests (docs/cities/everest/CITY.md 2.1): one describe block per build package. Each
// package edits only its own block, so the worktrees merge without conflicts.

// ---------- P1: land, routes, events and sound ----------
describe('P1 ground, routes and events', () => {
  const sprint = new Track(EV_ROUTES['everest-windhorse']());
  const circuit = new Track(EV_ROUTES['everest-basecamp']());
  const race = (t: Track) => (t.closed ? t.length : t.raceEnd * t.ds);
  const maxGrade = (t: Track) => { let g = 0; for (let i = 0; i <= t.raceEnd; i++) g = Math.max(g, Math.abs(t.grade[i])); return g; };
  const minRadius = (t: Track) => { let r = Infinity; for (let i = 0; i <= t.raceEnd; i++) r = Math.min(r, 1 / Math.max(1e-9, Math.abs(t.curv[i]))); return r; };
  /** the closest two stretches of road more than 150 m apart along it come in plan view */
  const minSeparation = (t: Track) => {
    let d = Infinity;
    const gap = Math.round(150 / t.ds);
    for (let i = 0; i <= t.raceEnd; i += 2) for (let j = i + gap; j <= t.raceEnd; j += 2) {
      if (t.closed && t.n - j + i < gap) continue;
      d = Math.min(d, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]));
    }
    return d;
  };
  const glideClearance = (t: Track, gi: number) => {
    const g = t.gates[gi];
    let m = Infinity;
    for (let k = 1; k < 200; k++) {
      const u = k / 200;
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      m = Math.min(m, g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u) - t.terrainHeight(x, z));
    }
    return m;
  };
  const span = (t: Track, gi: number) => { const g = t.gates[gi]; return Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]); };

  it('builds both routes at their designed lengths, grades, radii and separations', () => {
    expect(Math.abs(race(sprint) - 4308)).toBeLessThanOrEqual(2);
    expect(Math.abs(race(circuit) - 2117)).toBeLessThanOrEqual(2);
    expect(maxGrade(sprint)).toBeLessThanOrEqual(0.099);
    expect(maxGrade(circuit)).toBeLessThanOrEqual(0.065);
    for (const t of [sprint, circuit]) {
      expect(maxGrade(t), t.def.id).toBeLessThanOrEqual(0.1);
      expect(minRadius(t), t.def.id).toBeGreaterThanOrEqual(22.5);
      expect(minSeparation(t), t.def.id).toBeGreaterThanOrEqual(45);
    }
  });

  it('follows the re-profiled climb from the Stairs on', () => {
    expect(STAIRS_FROM).toBe(2290);
    for (let k = 1; k < SPRINT_PROFILE.length; k++) expect(SPRINT_PROFILE[k][0]).toBeGreaterThan(SPRINT_PROFILE[k - 1][0]);
    expect(sprintY(3480)).toBeCloseTo(274.5, 0);
    for (const [s, y] of [[3240, 251.5], [3260, 253.4], [3480, 274.5], [3660, 291.4]]) {
      expect(Math.abs(sprint.y[Math.round(s / sprint.ds)] - y), `s ${s}`).toBeLessThan(1);
    }
  });

  it('puts the checkpoints exactly where CITY.md 5.4 lists them', () => {
    const cps = (t: Track) => t.checkpoints.map((i) => i * t.ds);
    const want = { sprint: [386, 736, 1086, 1436, 1786, 2292, 2486, 2836, 3186, 3536, 4080, 4278], circuit: [360, 720, 1229, 1441, 1801, 0] };
    for (const [t, w] of [[sprint, want.sprint], [circuit, want.circuit]] as [Track, number[]][]) {
      const got = cps(t);
      expect(got.length, t.def.id).toBe(w.length);
      got.forEach((s, k) => expect(Math.abs(s - w[k]), `${t.def.id} checkpoint ${k}`).toBeLessThanOrEqual(2));
    }
  });

  it('spans the three gates as designed, with room under every glide', () => {
    expect(sprint.gates.length).toBe(2);
    expect(circuit.gates.length).toBe(1);
    expect(Math.abs(span(sprint, 0) - 188)).toBeLessThanOrEqual(2);
    expect(Math.abs(span(sprint, 1) - 199)).toBeLessThanOrEqual(2);
    expect(Math.abs(span(circuit, 0) - 180)).toBeLessThanOrEqual(2);
    expect(sprint.gates[0].apex).toBeCloseTo(6.6, 0);
    expect(sprint.gates[1].apex).toBeCloseTo(8.5, 0);
    expect(circuit.gates[0].apex).toBeCloseTo(7.2, 0);
    for (const [t, gi] of [[sprint, 0], [sprint, 1], [circuit, 0]] as [Track, number][]) {
      expect(glideClearance(t, gi), `${t.def.id} gate ${gi}`).toBeGreaterThanOrEqual(0.4);
    }
    expect(circuit.def.wingGates![0].minSpeed).toBe(22);
  });

  it('places the ramps and rings by the contract, the rings where CITY.md 5.3 puts them', () => {
    for (const t of [sprint, circuit]) {
      expect(validateRamps(t), t.def.id).toEqual([]);
      expect(validateRings(t), t.def.id).toEqual([]);
    }
    expect(sprint.def.ramps!.map((r) => [r.s, r.style])).toEqual([[1316, 'planks'], [1484, 'earth']]);
    expect(circuit.def.ramps!.map((r) => [r.s, r.style])).toEqual([[596, 'earth']]);
    const rings = { 'everest-windhorse': resolveRings(sprint), 'everest-basecamp': resolveRings(circuit) };
    expect(rings['everest-windhorse'].length).toBe(3);
    expect(rings['everest-basecamp'].length).toBe(2);
    const seen = { 'everest-windhorse': 0, 'everest-basecamp': 0 };
    for (const e of RINGS_EXPECTED) {
      const r = rings[e.route][seen[e.route]++];
      expect(r, e.id).not.toBeNull();
      expect(Math.hypot(r!.x - e.x, r!.y - e.y, r!.z - e.z), e.id).toBeLessThan(0.5);
    }
  });

  it('puts the first race\'s kicker 150-600 m after its start', () => {
    const first = everest.events.find((e) => e.id === everest.firstEvent)!;
    const t = first.route === 'everest-basecamp' ? circuit : sprint;
    const lip = t.def.ramps![0].s - t.startIndex * t.ds;
    expect(lip).toBeGreaterThanOrEqual(150);
    expect(lip).toBeLessThanOrEqual(600);
  });

  it('generates the same points every time (221 on the sprint, hash pinned)', () => {
    expect(sprint.def.points.length).toBe(221);
    let h = 0;
    for (const def of [sprint.def, circuit.def]) for (const p of def.points) {
      for (const c of `${Math.round(p.x)},${Math.round(p.y ?? 0)},${Math.round(p.z)};`) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    }
    expect(h).toBe(690678509);
  });

  it('carves the cave\'s floor level and wide, and changes nothing for a route without carve zones', () => {
    expect(sprint.def.carveZones).toBe(CARVE_ZONES);
    // the Blue Cathedral's floor at s 3480: level with the road's edge for 45 m either side
    const i = Math.round(3480 / sprint.ds);
    const edge = sprint.halfW[i] + sprint.shoulder + 1.2;
    for (let lat = -45; lat <= 45; lat += 3) {
      const p = sprint.pointAt(i, lat);
      const road = sprint.pointAt(i, Math.max(-edge, Math.min(edge, lat))).y - 0.25;
      const h = sprint.terrainHeight(p.x, p.z, i);
      expect(Math.abs(h - road), `lat ${lat}`).toBeLessThan(0.3);
      expect(Math.abs(h - sprint.y[i]), `lat ${lat}`).toBeLessThan(1);
    }
    // E5 inert: a zone far off the road's span leaves every height as it was
    const def = ROUTES['japan-lake']();
    const a = new Track(def), b = new Track({ ...def, carveZones: [{ from: -500, to: -400, floor: 40, cutFade: 2 }] } as RouteDef);
    let seed = 7;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let k = 0; k < 10000; k++) {
      const j = Math.floor(rnd() * a.n), lat = (rnd() - 0.5) * 120;
      const p = a.pointAt(j, lat);
      expect(b.terrainHeight(p.x, p.z, j)).toBe(a.terrainHeight(p.x, p.z, j));
    }
  });

  it('runs the five events of the Roof of the World Cup in time order', () => {
    const ev = everest.events;
    expect(ev.map((e) => e.id)).toEqual(['everest-basecamp-dawn', 'everest-yak-drift', 'everest-ascent', 'everest-last-light', 'everest-starlight']);
    for (let k = 1; k < ev.length; k++) expect(ev[k].sweep.from).toBeGreaterThan(ev[k - 1].sweep.from);
    const races = ev.filter((e) => e.type === 'sprint' || e.type === 'circuit');
    expect(races.length).toBe(3);
    for (const e of races) { expect(e.rivals.length, e.id).toBe(5); expect(new Set(e.rivals).size).toBe(5); }
    for (const e of ev.filter((x) => x.type === 'drift' || x.type === 'sunset')) expect(e.rivals, e.id).toEqual([]);
    const uses: Record<string, number> = {};
    for (const e of ev) for (const r of e.rivals) { expect(RIVAL_BY_ID[r], r).toBeDefined(); uses[r] = (uses[r] ?? 0) + 1; }
    for (const [r, n] of Object.entries(uses)) expect(n, r).toBeGreaterThanOrEqual(2);
    const star = ev.find((e) => e.id === 'everest-starlight')!;
    for (const r of ['nyx', 'mags', 'dario', 'celeste']) expect(star.rivals).toContain(r);
    const last = ev.find((e) => e.id === 'everest-last-light')!;
    expect(last.deadline).toBe(last.sweep.to);
    expect(ev.find((e) => e.id === 'everest-basecamp-dawn')!.laps).toBe(2);
  });

  it('labels the weather as designed, with five fields and no rain in every key', () => {
    const labels = Object.fromEntries(everest.events.map((e) => [e.id, weatherLabel(e)]));
    expect(labels).toEqual({
      'everest-basecamp-dawn': 'Clear', 'everest-yak-drift': 'Low cloud', 'everest-ascent': 'Clear',
      'everest-last-light': 'Clear', 'everest-starlight': 'Clear',
    });
    for (const e of everest.events) for (const k of e.sweep.weather ?? []) {
      expect(Object.keys(k).sort(), e.id).toEqual(['cloud', 'fog', 'rain', 't', 'wet']);
      expect(k.rain, e.id).toBe(0);
    }
  });

  it('registers the cup, the first event and the ids under everest-', () => {
    expect(everest.championships.map((c) => [c.id, c.bonus, c.unlock])).toEqual([['everest-cup', 15000, 0]]);
    expect(everest.championships[0].events).toEqual(everest.events.map((e) => e.id));
    expect(everest.firstEvent).toBe('everest-basecamp-dawn');
    for (const id of [...Object.keys(everest.routes), ...everest.events.map((e) => e.id), ...everest.championships.map((c) => c.id)]) {
      expect(id.startsWith('everest-'), id).toBe(true);
    }
    for (const r of Object.keys(everest.routes)) expect(everest.routes[r]().id).toBe(r);
    expect(everest.routeOrder).toEqual(['everest-basecamp', 'everest-windhorse']);
  });

  it('files every radio line under an Everest scope, spoken by a known voice', () => {
    const scopes = new Set(['everest', ...Object.keys(everest.routes), ...everest.events.map((e) => e.id)]);
    for (const [group, lines] of Object.entries(everest.radio)) {
      expect(scopes.has(group.slice(group.lastIndexOf('_') + 1)), group).toBe(true);
      for (const l of lines) {
        expect(SPEAKERS[l.who], l.id).toBeDefined();
        expect(['tess', 'mags', 'nyx', 'dario', 'celeste']).toContain(l.who);
        expect(l.id.startsWith(`${l.who}_ev_`), l.id).toBe(true);
      }
    }
  });

  it('plays an ambience bed on both routes', () => {
    for (const r of Object.values(everest.routes)) {
      const def = r();
      expect(everest.audio.places).toContain(everest.audio.place(def));
      const b = everest.audio.beds(def);
      for (const v of [b.water, b.trees]) expect(v >= 0 && v <= 1).toBe(true);
    }
    expect(everest.audio.places).toEqual(['ev_wind', 'ev_camp']);
  });
});

// ---------- P2: the cave and the Sky Gate ----------
describe('P2 cave and Sky Gate', async () => {
  // imported here, not at the top, so this block's hunk stays its own
  const THREE = await import('three');
  const T = await import('../../src/cities/everest/tunnel');
  const { caveLight, caveWeights } = await import('../../src/cities/everest/art/light');
  const { formationLayout, FORMATIONS } = await import('../../src/cities/everest/art/cave');
  const { caveFixed, CAVE_KINDS } = await import('../../src/cities/everest/kits/cave');
  const { CHECK_KINDS } = await import('../../src/cities/everest/kit');
  const { ARCH, TUNNEL } = await import('../../src/cities/everest/places');
  const { SKY_KEYS } = await import('../../src/cities/everest/sky');
  const { groundHeight } = await import('../../src/cities/everest/terrain');
  const { createAtmosphere, evaluate, cityKeys } = await import('../../src/render/tod');
  const { TvPlanner, buildBlockers } = await import('../../src/game/tvCams');
  const { cityArt } = await import('../../src/cities/art');
  const track = T.caveTrack();
  const roadAt = (s: number) => track.pointAt(Math.round(s / track.ds));

  it('keeps every shell vertex 0.3 m over the carved ground and 1.5 m under the natural ground', () => {
    const buf = new Float32Array(27 * 3);
    let low = Infinity, high = Infinity, rings = 0;
    for (let s = TUNNEL.portal; s <= TUNNEL.mouth; s += 4) {
      for (const [n, bore] of [[11, true], [27, false]] as const) {
        if (bore ? s > 3324 : s < 3324) continue;
        T.shellRing(s, n, buf, track, bore);
        rings++;
        for (let i = 0; i < n; i++) {
          const x = buf[i * 3], y = buf[i * 3 + 1], z = buf[i * 3 + 2];
          low = Math.min(low, y - track.terrainHeight(x, z));
          high = Math.min(high, groundHeight(x, z) - y);
        }
      }
    }
    expect(rings).toBeGreaterThan(100);
    expect(low).toBeGreaterThanOrEqual(0.3 - 1e-3);
    expect(high).toBeGreaterThanOrEqual(1.5 - 1e-3);
  });

  it('sizes the bore, the cathedral and the exit as CITY.md 6.4 says', () => {
    expect(T.section(3300)).toBe('bore');
    expect(T.section(3450)).toBe('cathedral');
    expect(T.section(3640)).toBe('exit');
    expect(T.shellHalfWidth(3290)).toBeCloseTo(11.2, 1);
    expect(T.shellHeight(3290)).toBeCloseTo(10.2, 1);
    for (let s = 3330; s < 3610; s += 10) {
      expect(T.shellHalfWidth(s)).toBeGreaterThan(29);
      expect(T.shellHalfWidth(s)).toBeLessThanOrEqual(44);
      expect(T.shellHeight(s)).toBeGreaterThan(26);
      expect(T.shellHeight(s)).toBeLessThan(48);
    }
    expect(T.shellHeight(TUNNEL.mouth)).toBeCloseTo(ARCH.height, 1);
    expect(T.shellHalfWidth(3200)).toBe(0);
  });

  it('is inside the shell on the road from s 3260 to 3655, and outside beyond its ends', () => {
    for (let s = 3260; s <= 3655; s += 5) {
      const p = roadAt(s);
      expect(T.caveDepth(p.x, p.y, p.z), `s ${s}`).toBeGreaterThan(0);
    }
    for (const s of [3220, 3700]) {
      const p = roadAt(s);
      expect(T.caveDepth(p.x, p.y + 2, p.z)).toBeLessThanOrEqual(0);
    }
    const p = roadAt(3450);
    expect(T.caveDepth(p.x, p.y + 80, p.z)).toBeLessThanOrEqual(0); // over the lid
  });

  it('hangs the stalactites and stands the stalagmites and columns by the rules (CITY.md 6.6)', () => {
    const lay = formationLayout(track, 'medium');
    expect(lay.stalactites.length).toBeGreaterThanOrEqual(FORMATIONS.stalactites.medium * 0.9);
    expect(lay.stalactites.length).toBeLessThanOrEqual(FORMATIONS.stalactites.medium);
    const kick = track.gates[1].kickFrom * track.ds;
    for (const t of lay.stalactites) {
      const road = roadAt(t.s).y;
      expect(t.y - t.length - road, `stalactite at s ${t.s.toFixed(0)}`).toBeGreaterThanOrEqual(t.s >= kick - 8 ? 10 : 6.5);
      // the tip hangs inside the vault (caveDepth leaves out the vault's ±2.2 m bulges)
      expect(T.caveDepth(t.x, t.y - t.length, t.z)).toBeGreaterThan(-2.2);
    }
    expect(lay.stalagmites.length).toBe(FORMATIONS.stalagmites.medium);
    for (const g of lay.stalagmites) {
      const i = Math.round(g.s / track.ds);
      expect(Math.abs(g.u) - g.radius - (track.halfW[i] + track.shoulder)).toBeGreaterThanOrEqual(4);
      expect(T.caveDepth(g.x, g.y + 0.5, g.z)).toBeGreaterThan(0);
    }
    for (const c of FORMATIONS.columns) {
      const i = Math.round(c.s / track.ds);
      expect(Math.abs(c.u) - 4 - (track.halfW[i] + track.shoulder)).toBeGreaterThanOrEqual(8);
    }
    expect(formationLayout(track, 'low').stalactites.length).toBeLessThanOrEqual(FORMATIONS.stalactites.low);
  });

  it('keeps every sprint TV camera between s 3254 and 3660 inside the shell', () => {
    const planner = new TvPlanner(track, buildBlockers([], [], T.tunnelBands(track)));
    planner.finish();
    let inside = 0;
    for (const sp of planner.spots) {
      if (!sp) continue;
      const s = sp.at * track.ds;
      if (s < TUNNEL.portal || s > TUNNEL.mouth) continue;
      expect(T.caveDepth(sp.x, sp.y, sp.z), `camera at s ${s}`).toBeGreaterThan(0);
      inside++;
    }
    expect(inside).toBeGreaterThan(0);
  });

  it('holds the Sky Gate arch to check-world as a check-only arch', () => {
    const [a] = caveFixed(track);
    expect(a).toMatchObject({ kind: 'sky-gate-arch', x: ARCH.x, z: ARCH.z, y: ARCH.y, rot: ARCH.rot, arch: { half: 20, clear: 16, post: 3 } });
    expect(CAVE_KINDS).toContain('sky-gate-arch');
    expect(CHECK_KINDS.has('sky-gate-arch')).toBe(true);
    expect(caveFixed(new Track(EV_ROUTES['everest-basecamp']()))).toEqual([]);
  });

  const keys = cityKeys(SKY_KEYS);
  const COBALT = { t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0 };
  const fresh = (hour: number) => { const a = createAtmosphere(); evaluate(a, hour, COBALT, 0, 0.15, keys); return a; };
  const camAt = (s: number, up = 1.5) => {
    const c = new THREE.PerspectiveCamera();
    const p = roadAt(s);
    c.position.set(p.x, p.y + up, p.z);
    return c;
  };
  const same = (a: ReturnType<typeof createAtmosphere>, b: ReturnType<typeof createAtmosphere>) => JSON.stringify(a) === JSON.stringify(b);

  it('is inert for cities without a light, and outside the cave (E3)', () => {
    expect(cityArt('japan').light).toBeUndefined();
    expect(cityArt('everest').light).toBe(caveLight);
    for (const s of [0, 1500, 3100, 3240, 3800]) {
      const a = fresh(15.8), b = fresh(15.8);
      caveLight(a, camAt(s), track);
      expect(same(a, b), `s ${s}`).toBe(true);
    }
    const a = fresh(15.8), b = fresh(15.8);
    caveLight(a, camAt(500), new Track(EV_ROUTES['everest-basecamp']()));
    expect(same(a, b)).toBe(true);
  });

  it('lights the cathedral: sun off, teal haze, brighter exposure', () => {
    const a = fresh(15.8);
    caveLight(a, camAt(3420), track);
    expect(a.sunIntensity).toBeCloseTo(0, 5);
    expect(a.fogDensity).toBeCloseTo(0.0055, 5);
    expect(a.exposure).toBeCloseTo(1.12, 5);
    expect(caveWeights(track, roadAt(3290).x, roadAt(3290).y + 1.5, roadAt(3290).z).bore).toBe(1);
  });

  it('keeps the reveal unfogged: the outside fog from s 3560 on, and the outside recorded at every s', () => {
    for (const s of [3560, 3600, 3630, 3656]) {
      for (const hour of [15.8, 18.6]) {
        const a = fresh(hour), b = fresh(hour);
        caveLight(a, camAt(s), track);
        expect(a.fogColor.equals(b.fogColor), `fog colour at s ${s}`).toBe(true);
        expect(a.fogDensity, `fog density at s ${s}`).toBe(b.fogDensity);
      }
    }
    for (let s = 3200; s <= 3720; s += 5) {
      const a = fresh(16), b = fresh(16);
      caveLight(a, camAt(s), track);
      const o = T.CAVE_VIEW.outside;
      expect(o.valid).toBe(true);
      expect([o.r, o.g, o.b, o.fogDensity, o.sunIntensity]).toEqual([b.fogColor.r, b.fogColor.g, b.fogColor.b, b.fogDensity, b.sunIntensity]);
    }
    expect(T.coneAlpha(0)).toBe(0);
    expect(T.coneAlpha(20)).toBe(0);
    expect(T.coneAlpha(80)).toBe(1);
    expect(T.coneAlpha(80, -80)).toBe(0); // from inside, looking out through the doorway
  });

  it('sees an opening from the road, and neither from the far side of the Cathedral S', () => {
    const o = T.openings();
    const see = (s: number, u: number) => {
      const p = track.pointAt(Math.round(s / track.ds), u);
      return T.lineInside(p.x, p.y + 3, p.z, o.portal.x, o.portal.y, o.portal.z) || T.lineInside(p.x, p.y + 3, p.z, o.mouth.x, o.mouth.y, o.mouth.z);
    };
    // the vault is wide enough that the road always sees a door: the outside stays drawn there
    for (let s = 3260; s <= 3655; s += 15) expect(see(s, 0), `s ${s}`).toBe(true);
    expect(see(3500, -30)).toBe(false);
    expect(see(3340, 30)).toBe(false);
  });
});

// ---------- P3: massif, sky and weather ----------
// P3's imports (beside its block, so the packages' hunks stay apart; suffixed so they never clash)
import { expect as expectP3, beforeAll as beforeAllP3, afterAll as afterAllP3, vi as viP3 } from 'vitest';
import * as T3 from 'three';
import { Track as TrackP3 } from '../../src/world/track';
import { ROUTES as ROUTES_P3 } from '../../src/cities/everest/routes';
import { PRESETS as PRESETS_P3, PRESET_ORDER as PRESET_ORDER_P3 } from '../../src/render/quality';
import type { QualityName } from '../../src/core/save';
import { createAtmosphere, evaluate, cityKeys, type WeatherKey } from '../../src/render/tod';
import type { CityExtra, ExtrasContext, PostcardScene } from '../../src/cities/artTypes';
import { SKY_KEYS, WIND_BASE, gust } from '../../src/cities/everest/sky';
import { CAVE_VIEW } from '../../src/cities/everest/tunnel';
import { SUMMIT } from '../../src/cities/everest/massif';
import { EV } from '../../src/cities/everest/art/materials';
import { triCount } from '../../src/cities/everest/art/core';
import { massifExtras, massifGeometry, massifLod, nightness, type MassifLod } from '../../src/cities/everest/art/massif';
import { skyExtras, plumeGeometry, DECK, DECK_FADE, deckFade } from '../../src/cities/everest/art/sky';
import { weatherExtras, spindriftCut, snowAmount, snowDensity, flakeCount, writeWind, windSpeed, sprintPoint } from '../../src/cities/everest/art/weather';
import { pointsExtras, pointCounts, headlampSpots, ICEFALL } from '../../src/cities/everest/art/points';
import { postcard } from '../../src/cities/everest/art/postcard';

describe('P3 massif, sky and weather', () => {
  // the shared noise texture paints a few sprites on canvases: one that takes every call will do
  const paint3: unknown = new Proxy({}, {
    get: (_o, key) => key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
      : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
      : () => {},
    set: () => true,
  });
  beforeAllP3(() => viP3.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint3 }) }));
  afterAllP3(() => viP3.unstubAllGlobals());
  const R3 = Math.PI / 180;
  const ctx3 = (preset: QualityName): ExtrasContext => ({ shadows: false, preset: PRESETS_P3[preset], renderer: null });
  const atm3 = (hour: number, w: Partial<WeatherKey> = {}, yaw = 0, base = 0.15) => {
    const a = createAtmosphere();
    evaluate(a, hour, { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0, ...w }, yaw, base, cityKeys(SKY_KEYS));
    return a;
  };
  const cam3 = (x: number, y: number, z: number) => {
    const c = new T3.PerspectiveCamera(60, 16 / 9, 0.5, 3600);
    c.position.set(x, y, z);
    c.updateMatrixWorld();
    return c;
  };
  let track3: TrackP3 | null = null;
  const windhorse = () => (track3 ??= new TrackP3(ROUTES_P3['everest-windhorse']()));
  const meshes = (xs: CityExtra[]) => xs.filter((x) => (x.object as T3.Mesh).isMesh || (x.object as T3.Points).isPoints);

  it('builds the massif at 2,283 / 4,845 / 9,517 triangles (within 5 %), and logs the Medium build time', () => {
    const want: Record<MassifLod, number> = { low: 2283, medium: 4845, high: 9517 };
    for (const lod of ['low', 'medium', 'high'] as MassifLod[]) {
      const b = massifGeometry(lod);
      expectP3(Math.abs(b.tris.total - want[lod]) / want[lod]).toBeLessThanOrEqual(0.05);
      // the Milky Way rides in the same draw, ahead of the massif in the index
      expectP3(b.geometry.getIndex()!.count).toBe((b.tris.total + b.geometry.userData.skyTris + b.geometry.userData.plumeTris) * 3);
      expectP3(b.geometry.userData.skyTris).toBeGreaterThan(0);
      if (lod === 'medium') console.log(`everest massif (medium): ${b.tris.total} triangles built in ${b.ms.toFixed(1)} ms (target < 75)`);
    }
    // the painter's order: far to near (within the counting sort's ~3 m steps), the Milky Way first
    const g = massifGeometry('medium').geometry, pa = g.getAttribute('position').array, ix = g.getIndex()!.array;
    const sky = g.userData.skyTris as number;
    let last = Infinity;
    for (let t = sky; t < ix.length / 3 - g.userData.plumeTris; t++) {
      const o = ix[t * 3] * 3;
      const d = Math.hypot((pa[o] + pa[o + 3] + pa[o + 6]) / 3 - 150, (pa[o + 1] + pa[o + 4] + pa[o + 7]) / 3 - 200, (pa[o + 2] + pa[o + 5] + pa[o + 8]) / 3 + 1500);
      expectP3(d).toBeLessThanOrEqual(last + 6);
      last = Math.min(last, d);
    }
    expectP3(massifLod('ultra')).toBe('high');
    expectP3(massifLod('high')).toBe('high');
  });

  it('keeps the sightlines of CITY.md 7.3 by viewHeight', () => {
    // the foreground horizon over ground more than 2.3 km from the top (lm/sight.ts)
    const sight = (x: number, z: number, y: number) => {
      const dx = SUMMIT.x - x, dz = SUMMIT.z - z, dist = Math.hypot(dx, dz);
      const elev = Math.atan2(SUMMIT.y - y, dist);
      let hz = -Math.PI / 2;
      for (let k = 1; k < 600; k++) {
        const u = k / 600;
        if (dist * (1 - u) < 2300) break;
        hz = Math.max(hz, Math.atan2(Math.max(viewHeight(x + dx * u, z + dz * u), CLOUD_Y) - y, dist * u));
      }
      return { elev: elev / R3, inView: Math.min(SUMMIT.y - CLOUD_Y, (Math.tan(elev) - Math.tan(hz)) * dist) };
    };
    const grid = sight(0, 36, 101.6);
    expectP3(grid.elev).toBeCloseTo(10.3, 1);
    expectP3(grid.inView).toBeGreaterThanOrEqual(329);
    expectP3(grid.inView).toBeLessThanOrEqual(331);
    const mouth = sight(172.7, -2878, 293.2);
    expectP3(mouth.inView).toBeGreaterThanOrEqual(846);
    expectP3(mouth.inView).toBeLessThanOrEqual(849.5);
    const col = sight(127.6, -3282.4, 301.5);
    expectP3(col.inView).toBeGreaterThanOrEqual(859);
    expectP3(col.inView).toBeLessThanOrEqual(883);
  });

  it('lays the cloud deck at y 60, fading into the sky between 0.5 and 0.95 of the far plane', () => {
    expectP3(DECK.y).toBe(60);
    expectP3(CLOUD_Y).toBe(60);
    expectP3(DECK_FADE).toEqual([0.5, 0.95]);
    expectP3(deckFade(0.5 * 3600, 3600)).toBe(0);
    expectP3(deckFade(0.95 * 3600, 3600)).toBe(1);
    expectP3(deckFade(0.7 * 3600, 3600)).toBeGreaterThan(0);
    const deck = skyExtras(windhorse(), ctx3('medium')).find((x) => x.object.name === 'everest-cloud-deck')!;
    const m = deck.object as T3.Mesh;
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) expectP3(pos.getY(i)).toBe(60);
    const mat = m.material as T3.ShaderMaterial;
    expectP3(mat.depthWrite).toBe(true);
    expectP3(mat.transparent).toBe(false);
    deck.update!(10, atm3(15.4), cam3(0, 102, 30));
    expectP3(mat.uniforms.uFar.value).toBe(3600);
    deck.dispose();
  });

  it('gives the massif, plume and deck the outside haze from CAVE_VIEW while it is valid, and hides every extra inside', () => {
    const xs = [...massifExtras(windhorse(), ctx3('medium')), ...skyExtras(windhorse(), ctx3('medium')),
      ...weatherExtras(windhorse(), ctx3('medium')), ...pointsExtras(windhorse(), ctx3('medium'))];
    const far = xs.filter((x) => ['everest-massif', 'everest-cloud-deck'].includes(x.object.name)); // the plume is in the massif's draw
    expectP3(far.length).toBe(2);
    const a = atm3(15.4);
    const cam = cam3(0, 102, 30);
    const saved = { ...CAVE_VIEW.outside };
    try {
      Object.assign(CAVE_VIEW.outside, { valid: true, r: 0.2, g: 0.3, b: 0.4, fogDensity: 0.000123, sunIntensity: 2.5 });
      for (const x of far) {
        x.update!(5, a, cam);
        const u = ((x.object as T3.Mesh).material as T3.ShaderMaterial).uniforms;
        expectP3(u.uFogD.value).toBeCloseTo(0.000123, 9);
        expectP3(u.uSunI.value).toBe(2.5);
        expectP3((u.uFog.value as T3.Color).g).toBeCloseTo(0.3, 6);
      }
      CAVE_VIEW.outside.valid = false;
      for (const x of far) {
        x.update!(5, a, cam);
        const u = ((x.object as T3.Mesh).material as T3.ShaderMaterial).uniforms;
        expectP3(u.uFogD.value).toBeCloseTo(a.fogDensity, 9);
      }
      CAVE_VIEW.hideOutside = true;
      for (const x of xs) {
        x.update!(5, a, cam);
        if (x.object.name === 'everest-points') continue; // its crystals are inside; its headlamps go dark
        expectP3(x.object.visible, x.object.name).toBe(false);
      }
      const pts = xs.find((x) => x.object.name === 'everest-points')!;
      expectP3(((pts.object as T3.Points).material as T3.ShaderMaterial).uniforms.uLamp.value).toBe(0);
    } finally {
      Object.assign(CAVE_VIEW.outside, saved);
      CAVE_VIEW.hideOutside = false;
      for (const x of xs) x.dispose();
    }
  });

  it('keys the snow on wetness and writes EV.uSnowCover and the wind in place', () => {
    expectP3(snowAmount(0)).toBe(0);
    expectP3(snowAmount(0.15)).toBeCloseTo(0.38, 2);
    expectP3(snowAmount(0.3)).toBeCloseTo(0.56, 2);
    const xs = weatherExtras(windhorse(), ctx3('medium'));
    const dir = EV.uWindDir.value;
    for (const wet of [0, 0.15, 0.3]) {
      for (const x of xs) x.update!(3, atm3(15.2, { wet, cloud: 0.7 }), cam3(150, 160, -1500));
      expectP3(EV.uSnowCover.value).toBeCloseTo(0.35 + 0.55 * snowAmount(wet), 6);
    }
    expectP3(EV.uWindDir.value).toBe(dir); // never reallocated
    // by day in the valley the wind blows toward 350; on the col toward 070, and stronger
    writeWind(0, 120, 0);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(-10, 4);
    expectP3(EV.uWind.value).toBeCloseTo(WIND_BASE, 6);
    writeWind(0, 301, 0);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(70, 4);
    expectP3(windSpeed(301)).toBeCloseTo(4 + 8 * WIND_BASE + 6, 6);
    writeWind(0, 120, 0.5);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(170, 4);
    expectP3(EV.uGust.value).toBeCloseTo(gust(0), 6);
    for (const x of xs) x.dispose();
  });

  it('keeps the moon and stars out of Last Light (no second disc by the setting sun) and lights clear nights', () => {
    for (const h of [18.4, 18.9, 19.1]) expectP3(atm3(h, { cloud: 0.2 }, 0, 0.2).stars).toBeLessThan(0.02);
    expectP3(nightness(atm3(21.6, { cloud: 0.05 }, -1.53, 0.05))).toBeGreaterThan(0.8);
    expectP3(nightness(atm3(15.4))).toBe(0);
    // Medium drops the spindrift at night and in falling snow
    expectP3(spindriftCut('medium', atm3(21.6, { cloud: 0.05 }, -1.53, 0.05))).toBe(true);
    expectP3(spindriftCut('medium', atm3(15.2, { wet: 0.15 }))).toBe(true);
    expectP3(spindriftCut('medium', atm3(15.4))).toBe(false);
    expectP3(spindriftCut('high', atm3(21.6, { cloud: 0.05 }, -1.53, 0.05))).toBe(false);
  });

  it('draws no flakes with the camera inside the cave', () => {
    const [x, y, z] = sprintPoint(3450);
    expectP3(flakeCount('medium', 0.3, x, y + 2, z)).toBe(0);
    expectP3(flakeCount('medium', 0.3, 150, 160, -1500)).toBe(1800);
    expectP3(flakeCount('medium', 0.15, 150, 160, -1500)).toBe(Math.round(1800 * snowDensity(snowAmount(0.15))));
    expectP3(snowDensity(snowAmount(0.15))).toBeGreaterThan(0.75);
    expectP3(flakeCount('low', 0.3, 150, 160, -1500)).toBe(400);
    expectP3(flakeCount('medium', 0, 150, 160, -1500)).toBe(0);
    const snow = weatherExtras(windhorse(), ctx3('high')).find((e) => e.object.name === 'everest-snow')!;
    snow.update!(1, atm3(15.2, { wet: 0.3 }), cam3(150, 160, -1500));
    expectP3(snow.object.visible).toBe(true);
    snow.update!(1.1, atm3(15.2, { wet: 0.3 }), cam3(x, y + 2, z));
    expectP3(snow.object.visible).toBe(false);
    snow.dispose();
  });

  it('puts 8 / 14 / 14 / 20 headlamps and 0 / 300 / 500 / 800 crystals in one points draw', () => {
    const want = { low: [8, 0], medium: [14, 300], high: [14, 500], ultra: [20, 800] } as const;
    for (const p of PRESET_ORDER_P3) {
      expectP3(pointCounts(p)).toEqual({ headlamps: want[p][0], crystals: want[p][1] });
      const xs = pointsExtras(windhorse(), ctx3(p));
      expectP3(xs.length).toBe(1);
      const set = (xs[0].object as T3.Points).geometry.getAttribute('aSet');
      let lamps = 0;
      for (let i = 0; i < set.count; i++) if (set.getX(i) > 0.5) lamps++;
      expectP3(lamps).toBe(want[p][0]);
      expectP3(set.count - lamps).toBe(want[p][1]);
      for (const h of headlampSpots(want[p][0])) expectP3(Math.hypot(h[0] - ICEFALL.x, h[2] - ICEFALL.z)).toBeLessThan(ICEFALL.r);
      xs[0].dispose();
    }
  });

  it('stays within 9 draws on every preset', () => {
    for (const p of PRESET_ORDER_P3) {
      const xs = [...massifExtras(windhorse(), ctx3(p)), ...skyExtras(windhorse(), ctx3(p)),
        ...weatherExtras(windhorse(), ctx3(p)), ...pointsExtras(windhorse(), ctx3(p))];
      expectP3(meshes(xs).length, p).toBeLessThanOrEqual(9);
      // the plume (under 1 k triangles a side) rides in the massif's draw
      expectP3(triCount(plumeGeometry(p))).toBeLessThanOrEqual(1024);
      expectP3(xs.some((x) => x.object.name === 'everest-plume')).toBe(false);
      expectP3(massifGeometry(massifLod(p)).geometry.userData.plumeTris).toBeGreaterThan(0);
      // Medium's cuts (CITY.md 12.3): no mist banks
      expectP3(xs.some((x) => x.object.name === 'everest-mist')).toBe(p === 'high' || p === 'ultra');
      for (const x of xs) x.dispose();
    }
  });

  it('paints the postcard by day and by night with paths and fills only', () => {
    const calls: string[] = [];
    const mock = (): CanvasRenderingContext2D => new Proxy({} as Record<string, unknown>, {
      get(t, k: string) {
        if (k === 'fillText' || k === 'strokeText') return () => { throw new Error('no lettering'); };
        if (k in t) return t[k];
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
        return (...args: unknown[]) => { void args; calls.push(k); };
      },
      set(t, k: string, v) { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const rgb = (c: number[], a = 1) => `rgba(${c.join(',')},${a})`;
    const shade = (c: number[], into: number[], t: number) => c.map((v, i) => v + (into[i] - v) * t);
    for (const night of [false, true]) {
      const scene: PostcardScene = { g: mock(), W: 640, H: 360, horizon: 223, night, haze: [200, 210, 225], water: [120, 150, 170], land: [80, 84, 90], near: [40, 42, 48], rgb, shade };
      expectP3(() => postcard('mountain', scene)).not.toThrow();
    }
    expectP3(calls.filter((c) => c === 'fill').length).toBeGreaterThan(20);
  });
});

// ---------- P4: look core and sacred sites ----------
describe('P4 look core and sacred sites', async () => {
  const { expect } = await import('vitest');
  const { Track } = await import('../../src/world/track');
  const { ROUTES: EV_ROUTES } = await import('../../src/cities/everest/routes');
  const { placeProps } = await import('../../src/world/propsLayout');
  const { CITIES } = await import('../../src/cities');
  const { gantryClear, CLEAR } = await import('../../src/world/gantry');
  const atlas = await import('../../src/cities/everest/art/atlas');
  const core = await import('../../src/cities/everest/art/core');
  const { EV } = await import('../../src/cities/everest/art/materials');
  const sacredKit = await import('../../src/cities/everest/kits/sacred');
  const villageKit = await import('../../src/cities/everest/kits/village');
  const { sacredExtras } = await import('../../src/cities/everest/art/sacred');
  const { villageExtras } = await import('../../src/cities/everest/art/village');
  const { flagsExtras } = await import('../../src/cities/everest/art/flags');
  const { RAMPS } = await import('../../src/cities/everest/places');
  const tracks = Object.keys(EV_ROUTES).map((id) => new Track(EV_ROUTES[id]()));
  const ctx = (name: 'low' | 'medium') => ({ shadows: true, preset: { name } as never, renderer: null });
  /** register P4's strings, zones and instances for a route, read them, and clear the registries */
  const registered = (t: InstanceType<typeof Track>, preset: 'low' | 'medium' = 'medium') => {
    sacredExtras(t, ctx(preset)); villageExtras(t, ctx(preset)); flagsExtras(t, ctx(preset));
    const out = {
      strings: [...core.pendingFlagStrings()],
      kept: core.flagStringsFor(core.pendingFlagStrings(), preset, t),
      zones: new Map(core.pendingZones()),
      wheels: core.pendingInstances().get('wheel')?.length ?? 0,
    };
    core.resetRegistries();
    return out;
  };

  it('paints both atlases without any lettering, quickly', () => {
    const mock = () => new Proxy({} as Record<string | symbol, unknown>, {
      get(t, k) {
        if (k === 'fillText' || k === 'strokeText') return () => { throw new Error('lettering in an atlas'); };
        return k in t ? t[k] : () => {};
      },
      set(t, k, v) { t[k] = v; return true; },
    }) as unknown as import('../../src/cities/everest/art/atlas').Paint2D;
    // CITY.md asks for under 30 ms: best of three, with the lead's 2x headroom for a loaded machine
    let best = Infinity;
    for (let k = 0; k < 3; k++) {
      const t0 = performance.now();
      atlas.paintAtlasA(mock(), mock(), mock());
      atlas.paintAtlasF(mock());
      best = Math.min(best, performance.now() - t0);
    }
    expect(best).toBeLessThan(60);
    // cells sit inside their gutters; the plain cell is the default for vertex-coloured parts
    const c = atlas.atlasCell(0, 0);
    expect(c.u0).toBeCloseTo(2 / 512);
    expect(c.v1).toBeCloseTo(1 - 2 / 512);
    expect(atlas.CELL.plain).toEqual([7, 7]);
  });

  it('keeps every sacred site on the driver\'s right, clear of glides and kickers', () => {
    for (const t of tracks) {
      for (const s of sacredKit.sacredSites()) {
        const i = t.nearestGlobal(s.x, s.z);
        const d = Math.hypot(t.x[i] - s.x, t.z[i] - s.z);
        if (d > 60) continue;
        const lat = t.project(s.x, s.z, i).lat;
        expect(lat, `${s.kind} at (${s.x}, ${s.z}) on ${t.def.id}`).toBeGreaterThan(0);
      }
      for (const s of sacredKit.sacredSites()) {
        const r = sacredKit.SIZES[s.kind].radius * (s.scale ?? 1);
        for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], bx = g.target[0], bz = g.target[2];
          const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz)));
          expect(Math.hypot(s.x - ax - dx * f, s.z - az - dz * f) - r - 8.6).toBeGreaterThan(4);
        }
        for (const rp of RAMPS) expect(Math.hypot(s.x - rp.lip.x, s.z - rp.lip.z)).toBeGreaterThan(60);
      }
    }
  });

  it('keeps every sacred and village prop: none is dropped for crowding a road', () => {
    const kinds = new Set([...sacredKit.SACRED_KINDS, ...villageKit.VILLAGE_KINDS]);
    const want = sacredKit.sacredFixed(tracks[0]).length + villageKit.villageFixed(tracks[0]).length;
    for (const t of tracks) expect(placeProps(t).filter((p) => kinds.has(p.kind)).length, t.def.id).toBe(want);
  });

  it('hangs no flag string over the corridor except on the gantries', () => {
    for (const t of tracks) {
      const { strings } = registered(t);
      for (const s of strings) {
        if (s.gantry) continue;
        for (const o of tracks) {
          for (let k = 0; k <= 20; k++) {
            const p = core.flagPoint(s, k / 20);
            const i = o.nearestGlobal(p.x, p.z);
            const lat = o.project(p.x, p.z, i).lat;
            const near = Math.hypot(o.x[i] - p.x, o.z[i] - p.z) < 30;
            if (near) expect(Math.abs(lat), `string at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) over ${o.def.id}`).toBeGreaterThan(o.halfW[i] + o.shoulder);
          }
        }
      }
      expect(strings.filter((s) => s.gantry).length).toBe(t.closed ? 1 : 2);
    }
  });

  it('pins the zones, the flags, the wheels and the LOD distances', () => {
    const w = registered(tracks.find((t) => !t.closed)!);
    const flags = w.kept.reduce((n, s) => n + core.flagsOn(s), 0);
    // P4's share of the city's ~3,300 flags (the other packages hang the rest)
    expect(flags).toBeGreaterThan(1500);
    expect(flags).toBeLessThan(2600);
    expect(w.wheels).toBe(56);
    const tris = (z: string, lod: 'lod0' | 'lod1') => (w.zones.get(z as never) ?? []).reduce((n, e) => n + e[lod].tris(), 0);
    expect(tris('start', 'lod0')).toBeLessThan(12000);
    expect(tris('pilgrim', 'lod0')).toBeLessThan(7000);
    expect(tris('start', 'lod1')).toBeLessThan(tris('start', 'lod0'));
    const low = registered(tracks.find((t) => !t.closed)!, 'low');
    expect(low.kept.length).toBeLessThan(w.kept.length);
    expect(core.LOD_DIST).toEqual({
      low: { lod1: 250, hide: 1000 }, medium: { lod1: 350, hide: 1000 },
      high: { lod1: 500, hide: 1500 }, ultra: { lod1: 700, hide: 2500 },
    });
  });

  it('keeps EV one object whose values are written in place', () => {
    const before = EV.uSnowCover, dir = EV.uWindDir.value;
    EV.uSnowCover.value = 0.9;
    expect(EV.uSnowCover).toBe(before);
    EV.uSnowCover.value = 0.35;
    expect(Object.keys(EV).sort()).toEqual(['uCaveGlow', 'uGust', 'uSnowCover', 'uWind', 'uWindDir']);
    expect(EV.uWindDir.value).toBe(dir);
  });

  it('raises only Everest\'s gantry board (E14 is inert elsewhere)', () => {
    expect(CLEAR).toBe(5.8);
    for (const c of CITIES) expect(gantryClear(c.id)).toBe(c.id === 'everest' ? 8.5 : 5.8);
  });
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', async () => {
  const { Track } = await import('../../src/world/track');
  const { ROUTES } = await import('../../src/cities/everest/routes');
  const { CAMP_RECT, CROWD_GROUPS } = await import('../../src/cities/everest/places');
  const camp = await import('../../src/cities/everest/kits/camp');
  const { kit, CHECK_KINDS } = await import('../../src/cities/everest/kit');
  const { PRESETS } = await import('../../src/render/quality');
  const THREE = await import('three');
  const { vi, expect, beforeAll, afterAll } = await import('vitest');
  const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));
  const L = camp.campLayout();
  const inRect = (x: number, z: number, r: number) =>
    x - r >= CAMP_RECT.x0 && x + r <= CAMP_RECT.x1 && z - r >= CAMP_RECT.z0 && z + r <= CAMP_RECT.z1;

  it('puts 60 dome tents and 20 A-frames inside CAMP_RECT, and 40 barrels', () => {
    const fixed = camp.campFixed(tracks['everest-windhorse']);
    const domes = fixed.filter((f) => f.kind === 'dome-tent'), aframes = fixed.filter((f) => f.kind === 'a-frame-tent');
    expect(domes).toHaveLength(60);
    expect(aframes).toHaveLength(20);
    for (const t of [...domes, ...aframes]) expect(inRect(t.x, t.z, camp.SIZES[t.kind].radius)).toBe(true);
    const stacks = fixed.filter((f) => f.kind === 'barrel-stack');
    expect(stacks.length * camp.BARREL_STACK).toBe(40);
    for (const b of stacks) expect(inRect(b.x, b.z, camp.SIZES['barrel-stack'].radius)).toBe(true);
    // the platforms don't overlap
    const ts = L.tents;
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) expect(Math.hypot(ts[i].x - ts[j].x, ts[i].z - ts[j].z)).toBeGreaterThan(3.4);
  });

  it('gives each crowd group its stand within 15 m', () => {
    for (const g of CROWD_GROUPS) {
      let best = Infinity;
      for (const s of L.stands) if (s.group === g.id) best = Math.min(best, Math.hypot(s.x - g.x, s.z - g.z) - camp.standRadius(s));
      for (const r of L.rails) if (r.group === g.id) best = Math.min(best, Math.hypot(r.x - g.x, r.z - g.z) - camp.SIZES['camp-rail'].radius);
      expect(best, g.id).toBeLessThanOrEqual(15);
    }
  });

  it('keeps every camp prop 4.5 m from both corridors and the glide bands, on the driver\'s right of the mast', () => {
    for (const [id, t] of Object.entries(tracks)) {
      for (const f of camp.campFixed(t)) {
        expect(CHECK_KINDS.has(f.kind), f.kind).toBe(true);
        const r = f.radius ?? kit.props.sizes[f.kind].radius;
        let gap = Infinity;
        for (let i = 0; i + 1 < t.n; i++) {
          const ax = t.x[i], az = t.z[i], dx = t.x[i + 1] - ax, dz = t.z[i + 1] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - t.halfW[i] - t.shoulder - r);
        }
        for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - 8.6 - r - (f.kind === 'puja-mast' ? 16 : 0));
        }
        expect(gap, `${id} ${f.kind} (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(4.5);
      }
      // the puja mast is sacred: on the right of the road, which runs north past it
      const i = t.nearestGlobal(L.mast.x, L.mast.z);
      const hx = t.x[t.idx(i + 1)] - t.x[i], hz = t.z[t.idx(i + 1)] - t.z[i];
      expect(hx * (L.mast.z - t.z[i]) - hz * (L.mast.x - t.x[i]), id).toBeGreaterThan(0); // +: right of the heading
    }
  });

  describe('the instanced kits by preset', () => {
    // atlas A paints on a canvas: a mock 2D context that ignores drawing (and throws on lettering)
    beforeAll(() => {
      const ctx2d = new Proxy({} as Record<string, unknown>, {
        get: (o, k) => (k === 'fillText' || k === 'strokeText' ? () => { throw new Error('lettering'); } : k in o ? o[k as string] : () => undefined),
        set: (o, k, v) => { o[k as string] = v; return true; },
      });
      vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) });
    });
    afterAll(() => { vi.unstubAllGlobals(); });

    it('builds 60 / 20 / 40 tents and barrels and 12 / 24 / 30 / 36 yaks, in at most 6 meshes', async () => {
      const { campExtras } = await import('../../src/cities/everest/art/camp');
      const { buildAll } = await import('../../src/cities/everest/art/core');
      const want = { low: 12, medium: 24, high: 30, ultra: 36 } as const;
      for (const name of ['low', 'medium', 'high', 'ultra'] as const) {
        const ctx = { shadows: true, preset: PRESETS[name], renderer: null };
        const t = tracks['everest-basecamp'];
        expect(campExtras(t, ctx)).toEqual([]);
        const extras = buildAll(t, ctx);
        const counts: Record<string, number> = {};
        let meshes = 0;
        for (const ex of extras) ex.object.traverse((o) => {
          if (o instanceof THREE.InstancedMesh) counts[o.name] = (counts[o.name] ?? 0) + o.count;
          if (o instanceof THREE.Mesh) meshes++;
        });
        expect(counts['everest-domeTent'], name).toBe(60);
        expect(counts['everest-aFrame'], name).toBe(20);
        expect(counts['everest-barrel'], name).toBe(40);
        expect(counts['everest-yak'], name).toBe(want[name]);
        // the camp zone (LOD0 and LOD1), the flags, dome tents, A-frames, barrels and the yaks' two LODs
        expect(meshes).toBeLessThanOrEqual(8);
        for (const ex of extras) ex.dispose();
      }
    });
  });
});

// ---------- P5b: ice and furniture ----------
describe('P5b ice and furniture', () => {
  // imports stay inside the block, so the other packages' blocks merge without touching the file's head
  const load = async () => {
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/everest/routes');
    const { placeProps } = await import('../../src/world/propsLayout');
    const { itemClearance, corridorDistance, glideDistance, GLIDE_HALF_WIDTH } = await import('../../src/world/sceneryLayout');
    const { rampFlightZones } = await import('../../src/world/placements');
    const furniture = await import('../../src/cities/everest/kits/furniture');
    const ice = await import('../../src/cities/everest/kits/ice');
    const { CHECK_KINDS, kit } = await import('../../src/cities/everest/kit');
    const tracks = Object.keys(ROUTES).map((id) => new Track(ROUTES[id]()));
    return { tracks, placeProps, itemClearance, corridorDistance, glideDistance, GLIDE_HALF_WIDTH, rampFlightZones, furniture, ice, CHECK_KINDS, kit };
  };

  it('puts 55-75 lamp posts in CITY.md 8.5\'s zones, at their spacings and sides, off the glides and flights', async ({ expect }) => {
    const m = await load();
    let total = 0;
    for (const t of m.tracks) {
      const posts = m.furniture.lampPosts(t);
      const placed = m.placeProps(t).filter((p) => p.kind === 'lamp-post');
      expect(placed.length).toBe(posts.length); // the placer keeps every one
      total += posts.length;
      const zones = m.furniture.LAMP_ZONES.filter((z) => z.route === t.def.id);
      const flights = m.rampFlightZones(t.def);
      for (const p of posts) {
        const i = t.nearestGlobal(p.x, p.z);
        const lat = (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i];
        const s = t.sAt(i);
        const zn = zones.find((z) => s >= z.from - 3 && s <= z.to + 3 && z.sides.includes(Math.sign(lat) as 1 | -1));
        expect(zn, `post at s ${s.toFixed(0)} lat ${lat.toFixed(1)}`).toBeTruthy();
        const k = (s - zn!.from) / zn!.every;
        expect(Math.abs(k - Math.round(k)) * zn!.every).toBeLessThan(3);
        // the corridor's edge + 4.6 m, give or take the bends
        const gap = m.corridorDistance(t, p.x, p.z) - m.furniture.SIZES['lamp-post'].radius;
        expect(gap).toBeGreaterThanOrEqual(4.5);
        expect(gap).toBeLessThan(5.5);
        expect(m.glideDistance(t, p.x, p.z) - m.GLIDE_HALF_WIDTH).toBeGreaterThan(4);
        if (!t.closed) for (const f of flights) expect(s >= f.from && s <= f.to).toBe(false);
        // its arm (local +z) turns to the road
        const fx = Math.sin(p.rot), fz = Math.cos(p.rot);
        expect(fx * (t.x[i] - p.x) + fz * (t.z[i] - p.z)).toBeGreaterThan(0);
      }
    }
    expect(total).toBeGreaterThanOrEqual(55);
    expect(total).toBeLessThanOrEqual(75);
  }, 30000);

  it('keeps the instanced counts by preset (CITY.md 8.7)', async ({ expect }) => {
    const m = await load();
    expect(m.ice.pinnacleSpots().length).toBe(40);
    expect(m.ice.icefallSpots().length).toBe(80);
    const want = { pinnacle: { low: 20, medium: 40, high: 40, ultra: 40 }, serac: { low: 30, medium: 60, high: 60, ultra: 80 } };
    for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
      expect(Math.min(m.ice.pinnacleSpots().length, m.ice.PINNACLE_CAP[q])).toBe(want.pinnacle[q]);
      expect(Math.min(m.ice.icefallSpots().length, m.ice.SERAC_CAP[q])).toBe(want.serac[q]);
    }
    // Low's first 20 pinnacles still spread over the field
    const low = m.ice.pinnacleSpots().slice(0, 20);
    const xs = low.map((p) => p.x), zs = low.map((p) => p.z);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(50);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(50);
    expect(m.ice.stairsCairns().length).toBe(12);
  });

  it('keeps every zone-drawn piece on both routes, off the corridors and from under the glides', async ({ expect }) => {
    const m = await load();
    for (const k of m.furniture.INSTANCED_PROP_KINDS) expect(m.CHECK_KINDS.has(k)).toBe(false);
    for (const k of [...m.ice.ICE_KINDS, ...m.furniture.FURNITURE_KINDS]) expect(m.CHECK_KINDS.has(k)).toBe(true);
    for (const t of m.tracks) {
      const mine = [...m.ice.iceFixed(t), ...m.furniture.furnitureFixed(t)];
      const placed = m.placeProps(t);
      for (const f of mine) {
        const r = f.radius ?? m.kit.props.sizes[f.kind].radius * (f.scale ?? 1);
        const c = m.itemClearance(t, { x: f.x, z: f.z, radius: r });
        expect(c, `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) on ${t.def.id}`).toBeGreaterThanOrEqual(4.5);
        expect(placed.some((p) => p.kind === f.kind && p.x === f.x && p.z === f.z)).toBe(true);
      }
      if (t.def.id === 'everest-windhorse') {
        // the balcony 5.1 m from the corridor (LANDMARKS 10.1)
        const b = mine.find((f) => f.kind === 'balcony')!;
        expect(m.itemClearance(t, { x: b.x, z: b.z, radius: 3 })).toBeCloseTo(5.1, 0);
        // the kicker poles beside the Serac Kicker's lip, on both sides
        const lip = { x: 190.3, z: -1320.2 };
        const poles = mine.filter((f) => f.kind === 'banner-pole' && Math.hypot(f.x - lip.x, f.z - lip.z) < 25);
        expect(poles.length).toBe(2);
        for (const p of poles) expect(Math.hypot(p.x - lip.x, p.z - lip.z)).toBeGreaterThanOrEqual(14);
      }
    }
  }, 30000);

  it('hangs the Rift Bridge rim to rim and keeps the Stairs\' cairns on the hairpins\' outsides', async ({ expect }) => {
    const m = await load();
    const r = m.furniture.riftSpec();
    expect(r.span).toBeGreaterThan(50);
    expect(r.span).toBeLessThan(70);
    expect(r.sag / r.span).toBeCloseTo(1 / 14, 2);
    for (const end of [r.south, r.north]) expect(end.y).toBeGreaterThan(250);
    for (const l of r.lines) for (const p of [l.south, l.north]) expect(p.y).toBeGreaterThan(250);
    const hp = m.ice.hairpins();
    for (const c of m.ice.stairsCairns()) {
      const h = hp[c.hairpin];
      // outside: beyond the turn's centre, away from the legs
      expect((c.x - h.cx) * h.ox + (c.z - h.cz) * h.oz).toBeGreaterThan(20);
    }
  });
});

// ---------- P6: nature, ground paint and water ----------
describe('P6 nature and water', () => {
  const wTrack = new Track(ROUTES['everest-windhorse']());
  const cTrack = new Track(ROUTES['everest-basecamp']());
  const kit = SCENERY;
  /** Place a route's scatter on Medium with the props, and the arguments of every pick that grew something. */
  function placeWith(track: Track, pick: SceneryKit['pick'] = kit.pick) {
    const orig = kit.pick, grew: { kind: string; x: number; z: number; h: number }[] = [];
    kit.pick = (b, x, z, h, sl, r, rd) => { const k = pick(b, x, z, h, sl, r, rd); if (k) grew.push({ kind: k, x, z, h }); return k; };
    try { return { items: placeScenery(track, 0.75, placeProps(track)), grew }; } finally { kit.pick = orig; }
  }
  const count = (items: SceneryItem[]) => {
    const per: Record<string, [number, number]> = {};
    for (const it of items) (per[KIND_SOURCE[it.kind as EverestKind]] ??= [0, 0])[it.far ? 1 : 0]++;
    return per;
  };
  const near = (a: number, b: number, tol = 0.15) => Math.abs(a - b) <= tol * b;

  it('has six kinds at most, boulders as `rock` and juniper as `shrub`', () => {
    expect(kit.kinds.length).toBeLessThanOrEqual(6);
    expect(kit.kinds[0]).toBe('rock');
    expect(KIND_SOURCE.rock).toBe('boulder');
    expect(KIND_SOURCE.shrub).toBe('juniper');
    expect([...kit.shadowless].sort()).toEqual(['rhodo', 'shrub', 'tussock']);
    for (const k of kit.kinds) {
      for (const lod of [0, 1]) {
        const g = sceneryGeometry(k, lod);
        expect(g.getAttribute('color'), `${k} ${lod}`).toBeDefined();
        expect(g.getAttribute('aSway'), `${k} ${lod}`).toBeDefined();
        expect(g.boundingSphere).not.toBeNull();
      }
    }
  });

  it('picks the same kind for the same inputs', () => {
    for (let i = 0; i < 400; i++) {
      const x = -600 + hash2(i, 1) * 1200, z = -3000 + hash2(i, 2) * 3200, h = 60 + hash2(i, 3) * 400;
      const b = ['pasture', 'moraine', 'tarn', 'glacier', 'icefall', 'crevasse', 'icecap', 'snow', 'rock', 'rift'][i % 10];
      const a = kit.pick(b, x, z, h, hash2(i, 4), hash2(i, 5), hash2(i, 6) * 400);
      expect(kit.pick(b, x, z, h, hash2(i, 4), hash2(i, 5), hash2(i, 6) * 400)).toBe(a);
    }
  });

  it('places ATMOSPHERE 3.3\'s Medium counts within 15 % (the far band from E16; the cloud-deck rule aside)', () => {
    // 3.3's table predates the "nothing below y 62" rule: lift it to compare kind by kind
    const lifted: SceneryKit['pick'] = (b, x, z, h, sl, r, rd) => pickKind(b, x, z, Math.max(h, SCATTER_MIN_Y), sl, r, rd);
    // and it predates P7's budget cuts (CITY.md 12.3): compare without them
    for (const k of Object.keys(CUTS) as (keyof typeof CUTS)[]) CUTS[k] = false;
    let w: ReturnType<typeof count>, c: ReturnType<typeof count>;
    try {
      w = count(placeWith(wTrack, lifted).items);
      c = count(placeWith(cTrack, lifted).items);
    } finally {
      for (const k of Object.keys(CUTS) as (keyof typeof CUTS)[]) CUTS[k] = true;
    }
    const table: Record<string, [number, number]> = {
      juniper: [342, 0], rhodo: [103, 0], tussock: [1230, 0], boulder: [1806, 922], serac: [462, 124], snowrock: [412, 1040],
    };
    for (const [k, [n, f]] of Object.entries(table)) {
      expect(near(w[k]?.[0] ?? 0, n), `windhorse ${k} near ${w[k]?.[0]} vs ${n}`).toBe(true);
      if (f) expect(near(w[k][1], f), `windhorse ${k} far ${w[k][1]} vs ${f}`).toBe(true);
      else expect(w[k]?.[1] ?? 0, `no far ${k}`).toBe(0);
    }
    const total = Object.values(c).reduce((a, [n, f]) => a + n + f, 0);
    expect(near(total, 2516), `basecamp ${total}`).toBe(true);
    const ct: Record<string, [number, number]> = { juniper: [75, 0], tussock: [528, 0], boulder: [801, 385], serac: [25, 88], snowrock: [10, 578] };
    for (const [k, [n, f]] of Object.entries(ct)) {
      if (n >= 50) expect(near(c[k][0], n), `basecamp ${k} near ${c[k][0]} vs ${n}`).toBe(true);
      if (f >= 50) expect(near(c[k][1], f), `basecamp ${k} far ${c[k][1]} vs ${f}`).toBe(true);
    }
  }, 60000);

  it('grows nothing in the cave, under the cloud deck or (but boulders) among the tents', () => {
    for (const t of [wTrack, cTrack]) {
      const { items, grew } = placeWith(t);
      expect(items.length).toBeGreaterThan(1000);
      for (const g of grew) {
        expect(g.h, `${g.kind} at ${g.x.toFixed(0)}, ${g.z.toFixed(0)}`).toBeGreaterThanOrEqual(SCATTER_MIN_Y);
        expect(inTunnelFootprint(g.x, g.z) && g.h < groundHeight(g.x, g.z) - 0.3).toBe(false);
        if (inCamp(g.x, g.z)) expect(g.kind).toBe('rock');
      }
      for (const it of items) if (inCamp(it.x, it.z)) expect(it.kind).toBe('rock');
    }
    // the far band holds no small kinds
    for (const it of placeWith(wTrack).items) if (it.far) expect(['rock', 'serac', 'snowrock']).toContain(it.kind);
  }, 60000);

  it('keeps E16 inert: Japan\'s scatter is item for item the same without the seventh argument', () => {
    const jk = cityOf('japan').kit.scenery;
    const orig = jk.pick;
    for (const id of ['japan-gates', 'japan-lake']) {
      const t = new Track(ROUTES[id]());
      const withE16 = placeScenery(t, 0.75);
      let seventh = 0;
      jk.pick = (b, x, z, h, sl, r, ...rest: unknown[]) => { if (rest.length) seventh++; return orig(b, x, z, h, sl, r); };
      let without: SceneryItem[];
      try { without = placeScenery(t, 0.75); } finally { jk.pick = orig; }
      expect(seventh).toBeGreaterThan(0); // the engine passes it
      expect(without).toEqual(withE16);
    }
  }, 60000);

  it('keeps the scatter within its draw and triangle budget in the views of 3.3 (Medium)', () => {
    // ATMOSPHERE's counter (atmo/scatter.ts): one InstancedMesh per kind per cell in a 91.5° view
    // within the scenery distance; simple meshes in far cells and past 60 % of it
    const tris: Record<string, [number, number]> = {};
    for (const k of kit.kinds) tris[k] = [0, 1].map((l) => { const g = sceneryGeometry(k, l); return (g.index ? g.index.count : g.getAttribute('position').count) / 3; }) as [number, number];
    const dist = 650;
    const views: [Track, string, number, number, number, number, number][] = [
      [wTrack, 'grid', 0, 24, 0, 63, 73.1e3], [wTrack, 'base camp straight', 198, -1000, 0, 57, 44e3],
      [wTrack, 'glacier run', 150, -1600, 350, 57, 44e3], [wTrack, 'Sky Gate lip', 172.7, -2878, 351, 57, 44e3],
      [cTrack, 'start line', 197.5, -960, 0, 57, 44e3], [cTrack, 'Tarn Gate', -65.8, -991.8, 178, 57, 44e3],
      [cTrack, 'Mani Sweep', -0.3, -560, 55, 57, 44e3],
    ];
    const placed = new Map<Track, SceneryItem[]>();
    for (const [t, name, vx, vz, hd, maxDraws, maxTris] of views) {
      if (!placed.has(t)) placed.set(t, placeWith(t).items);
      const cells = new Set<string>();
      let tri = 0;
      const fx = Math.sin((hd * Math.PI) / 180), fz = -Math.cos((hd * Math.PI) / 180);
      for (const it of placed.get(t)!) {
        const d = Math.hypot(it.x - vx, it.z - vz);
        const size = it.far ? 400 : 160, cx = Math.floor(it.x / size), cz = Math.floor(it.z / size);
        const ccx = (cx + 0.5) * size - vx, ccz = (cz + 0.5) * size - vz, cd = Math.hypot(ccx, ccz);
        const ang = (Math.acos(Math.max(-1, Math.min(1, (ccx * fx + ccz * fz) / Math.max(cd, 1)))) * 180) / Math.PI;
        const inView = (cd < size * 0.71 || ang < 46 + (Math.asin(Math.min(1, (size * 0.71) / Math.max(cd, 1))) * 180) / Math.PI) && cd - size * 0.71 < dist;
        if (!inView || d > dist + 60) continue;
        cells.add(`${it.far ? 'f' : 'n'}${cx},${cz},${it.kind}`);
        tri += tris[it.kind][it.far || d > 0.6 * dist ? 1 : 0];
      }
      expect(cells.size, `${name} draws`).toBeLessThanOrEqual(maxDraws);
      expect(tri, `${name} triangles`).toBeLessThanOrEqual(maxTris);
    }
  }, 60000);

  // ---- ground paint (CITY.md 4.2)
  const paint = (x: number, z: number, h: number, ny: number, roadDist: number) => {
    const o: GroundSample = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 1 };
    paintGround(x, z, h, ny, roadDist, o);
    return o;
  };
  const dist3 = (o: GroundSample, c: readonly number[]) => Math.hypot(o.r - c[0], o.g - c[1], o.b - c[2]);
  const at = (t: Track, s: number) => Math.round(s / t.ds);

  it('paints the tarn\'s silt ring at h 113', () => {
    const o = paint(-200, -860, 113, 1, 99);
    expect(biomeAt(-200, -860, 113)).toBe('tarn');
    expect(dist3(o, GROUND.silt)).toBeLessThan(1e-6);
  });

  it('paints the verge packed snow at y 260, 3 m past the shoulder, and dirt low down', () => {
    const i = at(wTrack, 2600);
    const x = wTrack.x[i] + wTrack.rx[i] * 14, z = wTrack.z[i] + wTrack.rz[i] * 14;
    expect(dist3(paint(x, z, 260, 1, 3), GROUND.vergeSnow)).toBeLessThan(1e-6);
    expect(dist3(paint(x, z, 200, 1, 3), GROUND.vergeDirt)).toBeLessThan(1e-6);
    // fades out from 8 to 12 m
    expect(dist3(paint(x, z, 260, 1, 12.5), GROUND.vergeSnow)).toBeGreaterThan(0.01);
  });

  it('paints the cave floor deep ice at s 3480, and the portal\'s first metres dark rock', () => {
    for (const [s, c] of [[3480, GROUND.deepIce], [3256, GROUND.portalRock]] as const) {
      const i = at(wTrack, s), x = wTrack.x[i], z = wTrack.z[i];
      const h = wTrack.terrainHeight(x, z);
      expect(h, `the floor at s ${s} is under the lid`).toBeLessThan(groundHeight(x, z) - 2);
      expect(dist3(paint(x, z, h, 1, 0), c), `s ${s}`).toBeLessThan(1e-6);
    }
  });

  it('paints snow on a ledge at y 320 with ny 0.9, and leaves the steep face dark', () => {
    // a rock point on the Sky Ledge's slopes where the wavy snow line lies at or under 300 m
    let found = false;
    for (let s = 3700; s < 4250 && !found; s += 10) {
      const i = at(wTrack, s);
      for (const off of [-60, -40, 40, 60]) {
        const x = wTrack.x[i] + wTrack.rx[i] * off, z = wTrack.z[i] + wTrack.rz[i] * off;
        if (biomeAt(x, z, 320) !== 'rock' || noise(x, z, 0.02) > 0 || caveS(x, z) >= 0) continue;
        found = true;
        const ledge = paint(x, z, 320, 0.9, 99), face = paint(x, z, 320, 0.4, 99);
        expect(dist3(ledge, GROUND.snow)).toBeLessThan(dist3(ledge, STYLE.rock.base));
        expect(ledge.r).toBeGreaterThan(0.45);
        expect(face.r).toBeLessThan(0.15);
        break;
      }
    }
    expect(found).toBe(true);
  });

  it('paints each biome\'s base: its base and alternate colours mixed by noise', () => {
    const want: Record<string, number> = { pasture: 100, moraine: 100, tarn: 100, glacier: 100, icefall: 100, crevasse: 100, rock: 100, rift: 100, icecap: 350, snow: 500 };
    const seen = new Set<string>();
    for (let x = -1500; x <= 1500; x += 20) for (let z = -3600; z <= 1500; z += 20) {
      for (const [biome, h] of Object.entries(want)) {
        if (seen.has(biome) || biomeAt(x, z, h) !== biome || inCamp(x, z) || caveS(x, z) >= 0) continue;
        if (biome === 'glacier' && Math.abs(Math.sin(x * 0.045 + 1.7 * noise(x, z, 0.004))) > 0.85) continue; // a moraine stripe
        const o = paint(x, z, h, 1, 99), st = STYLE[biome as keyof typeof STYLE];
        // on the segment from base to alt
        const d = [st.alt[0] - st.base[0], st.alt[1] - st.base[1], st.alt[2] - st.base[2]];
        const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
        const t = ((o.r - st.base[0]) * d[0] + (o.g - st.base[1]) * d[1] + (o.b - st.base[2]) * d[2]) / l2;
        expect(t, biome).toBeGreaterThanOrEqual(-1e-6);
        expect(t, biome).toBeLessThanOrEqual(1 + 1e-6);
        expect(Math.hypot(o.r - st.base[0] - t * d[0], o.g - st.base[1] - t * d[1], o.b - st.base[2] - t * d[2]), biome).toBeLessThan(1e-5);
        seen.add(biome);
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(want).sort());
  });

  // ---- the ice sheet (CITY.md 4.4)
  it('lays the ice sheet at y 112.04 inside the bowl ellipse, west of its ragged edge, in one draw', () => {
    const g = iceSheetGeometry();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      expect(p.getY(i)).toBeCloseTo(112.04, 5);
      expect(Math.hypot((p.getX(i) + 200) / 120, (p.getZ(i) + 1000) / 170)).toBeLessThanOrEqual(1.0005);
    }
    const idx = g.getIndex()!;
    const tris = idx.count / 3;
    expect(tris).toBeLessThanOrEqual(700);
    let on = 0, area = 0;
    for (let k = 0; k < idx.count; k += 3) {
      const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2);
      const ar = Math.abs((p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getX(c) - p.getX(a)) * (p.getZ(b) - p.getZ(a))) / 2;
      if (ar < 1e-3) continue;
      // wound to face up (three.js culls back faces): (b - a) x (c - a) has y > 0
      expect((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))).toBeGreaterThan(0);
      area += ar;
      if (onIce((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)) on += ar;
    }
    expect(on / area).toBeGreaterThan(0.97);
    // the west half of the bowl: some open water east of it
    expect(area).toBeGreaterThan(0.3 * Math.PI * 120 * 170);
    expect(area).toBeLessThan(0.7 * Math.PI * 120 * 170);
    expect(onIce(-300, -1000)).toBe(true);
    expect(onIce(-110, -1000)).toBe(false);
    // in Node only the ice is built (the tarn's water needs a document for its textures)
    const ex = waterExtras(wTrack, { shadows: false, preset: {} as never, renderer: null });
    expect(ex.map((e) => e.object.name)).toEqual(['everest-ice']);
    ex[0].dispose();
    // the water's outline: on the edge of the bowl or the bay all round
    for (const [x, z] of tarnOutline()) {
      const d = Math.min(...[[-200, -1000, 120, 170], [-95, -910, 108, 32]].map(([ex2, ez, rx, rz]) => Math.hypot((x - ex2) / rx, (z - ez) / rz)));
      expect(d).toBeCloseTo(1, 3);
    }
  });
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it('sets the sun into the cloud sea at Last Light\'s deadline, seen from the finish (CITY.md 11.3)', () => {
    const last = everest.events.find((e) => e.id === 'everest-last-light')!;
    expect(last.deadline).toBe(last.sweep.to);
    const d = sunDirection(last.sweep.to, last.sweep.sunYaw);
    const sunDeg = (Math.asin(d.y) * 180) / Math.PI;
    // the horizon at the sun's bearing from the finish line: the land (viewHeight) beyond the col's own lip,
    // where the cloud deck at CLOUD_Y hides whatever lies lower, out to 80 km
    const [x0, y0, z0] = [127.7, 300.0, -3281.4];
    const h = Math.hypot(d.x, d.z), ux = d.x / h, uz = d.z / h;
    let horizon = -90;
    for (let r = 50; r <= 80000; r += r < 2000 ? 5 : 50) {
      const y = Math.max(viewHeight(x0 + ux * r, z0 + uz * r), CLOUD_Y);
      horizon = Math.max(horizon, (Math.atan2(y - y0, r) * 180) / Math.PI);
    }
    expect(Math.abs(sunDeg - horizon)).toBeLessThan(0.3);
  });

  it('gives the races a Zenith time only, Last Light four falling times and the drift four rising scores', () => {
    for (const e of everest.events) {
      const t = e.targets;
      expect(t.length, e.id).toBe(4);
      if (e.type === 'sprint' || e.type === 'circuit') {
        expect(t.slice(0, 3), e.id).toEqual([0, 0, 0]);
        expect(t[3], e.id).toBeGreaterThan(60000);
      } else if (e.type === 'sunset') {
        for (let k = 1; k < 4; k++) expect(t[k], e.id).toBeLessThan(t[k - 1]);
        expect(t[3], e.id).toBeGreaterThan(60000);
      } else {
        expect(e.type).toBe('drift');
        expect(t[0], e.id).toBeGreaterThan(0);
        for (let k = 1; k < 4; k++) expect(t[k], e.id).toBeGreaterThan(t[k - 1]);
      }
      for (const v of t) expect(v % 500, e.id).toBe(0);
    }
  });

  it('draws no lettering anywhere in the city', () => {
    const root = path.resolve(__dirname, '../../src/cities/everest');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, f.name);
        if (f.isDirectory()) walk(p); else files.push(p);
      }
    };
    walk(root);
    expect(files.length).toBeGreaterThan(20);
    // code only: art/atlas.ts's comment names the two calls its test mock throws on
    const code = (f: string) => fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const f of files) expect(/fillText|strokeText/.test(code(f)), f).toBe(false);
  });

  it('hides the zones, flags and kits outside the cave while the cave hides the outside (CITY.md 6.7)', async () => {
    const ctx2d = new Proxy({} as Record<string, unknown>, {
      get: (o, k) => (k === 'fillText' || k === 'strokeText' ? () => { throw new Error('lettering'); } : k in o ? o[k as string] : () => undefined),
      set: (o, k, v) => { o[k as string] = v; return true; },
    });
    viP3.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) });
    const { CAVE_VIEW } = await import('../../src/cities/everest/tunnel');
    try {
      const { campExtras } = await import('../../src/cities/everest/art/camp');
      const { flagsExtras } = await import('../../src/cities/everest/art/flags');
      const { buildAll } = await import('../../src/cities/everest/art/core');
      const ctx = { shadows: false, preset: PRESETS_P3.medium, renderer: null };
      const t = new Track(EV_ROUTES['everest-basecamp']());
      campExtras(t, ctx);
      flagsExtras(t, ctx);
      const extras = buildAll(t, ctx);
      expect(extras.length).toBeGreaterThan(2);
      const cam = new (await import('three')).PerspectiveCamera();
      const frame = (hide: boolean) => {
        CAVE_VIEW.hideOutside = hide;
        for (const ex of extras) ex.update?.(0, {} as never, cam);
        return extras.map((ex) => ex.object.visible);
      };
      expect(frame(true).every((v) => !v)).toBe(true);
      expect(frame(false).every((v) => v)).toBe(true);
      for (const ex of extras) ex.dispose();
    } finally {
      CAVE_VIEW.hideOutside = false;
      viP3.unstubAllGlobals();
    }
  });

  it('keeps check-only and instanced kinds apart, and every fixed prop in one of them', () => {
    for (const k of INSTANCED_PROP_KINDS) expect(CHECK_KINDS.has(k), k).toBe(false);
    const known = new Set([...CHECK_KINDS, ...INSTANCED_PROP_KINDS]);
    for (const make of Object.values(EV_ROUTES)) {
      const track = new Track(make());
      for (const p of everest.kit.props.fixed!(track)) expect(known.has(p.kind), p.kind).toBe(true);
    }
  });
});

// ---------- Review fixes: look ----------
import { massifGrids, keptTriangles } from '../../src/cities/everest/art/massif';
import { LM as LM_LOOK } from '../../src/cities/everest/places';
import { sacredSites as sacredSitesLook } from '../../src/cities/everest/kits/sacred';
import { placeProps as placePropsLook } from '../../src/world/propsLayout';

describe('Review fixes: look', () => {
  it('sinks every massif grid under the deck at its outer ring, outer columns and ends wherever its triangles are kept', () => {
    for (const lod of ['low', 'medium', 'high'] as MassifLod[]) {
      for (const { name, grid } of massifGrids(lod)) {
        const rows = grid.P.length, cn = grid.P[0].length;
        const edge = (i: number, j: number) => i === rows - 1 || (!grid.closed && (i === 0 || j === 0 || j === cn - 1));
        for (const t of keptTriangles(grid)) {
          for (const [i, j] of t) {
            if (!edge(i, j)) continue;
            const [x, y, z, top] = grid.P[i][j];
            // under the deck, or under another hero (whose surface hides the edge)
            expect(y < CLOUD_Y - 8 || y < top - 0.5, `${lod} ${name} edge at (${x.toFixed(0)}, ${z.toFixed(0)}) ${y.toFixed(0)} m`).toBe(true);
          }
        }
      }
    }
  });

  it('builds every sacred landmark (the rift-head chorten aside), off the road and never dropped', () => {
    const sites = sacredSitesLook();
    const t0 = new Track(EV_ROUTES['everest-windhorse']());
    const fixed = everest.kit.props.fixed!(t0);
    // a prop within 6 m of the landmark's centre, or anywhere along a line landmark (mani walls)
    const near = (x: number, z: number, r: number) => fixed.some((s) => Math.hypot(s.x - x, s.z - z) <= r);
    for (const [k, L] of Object.entries(LM_LOOK) as [string, { x: number; z: number; r: number; d?: number; sacred?: boolean }][]) {
      if (!L.sacred || k === 'riftHeadChorten') continue;
      expect(near(L.x, L.z, Math.max(6, (L.d ?? 0) / 2, k === 'maniSweepWalls' ? L.r + 2 : 0)), k).toBe(true);
    }
    const climb = sites.filter((s) => s.kind === 'chorten' && (s.zone === 'glacier' || s.zone === 'stairs'));
    expect(climb.length).toBe(3);
    for (const make of Object.values(EV_ROUTES)) {
      const t = new Track(make());
      const kept = placePropsLook(t).filter((p) => p.kind === 'chorten');
      for (const c of climb) {
        expect(kept.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 0.5), `${c.x}, ${c.z} on ${t.def.id}`).toBe(true);
        // clear of the road and its shoulder by the chorten's own footprint
        const i = t.nearestGlobal(c.x, c.z);
        expect(Math.abs(t.project(c.x, c.z, i).lat) - 3 * 0.9, `${c.x}, ${c.z} on ${t.def.id}`).toBeGreaterThan(t.halfW[i] + t.shoulder);
      }
    }
  });
});

describe('Stage 0 data (read by the gameplay merge)', () => {
  it('open edges stay off, falls, gates, sweeps, set pieces and lamp zones are in place', async () => {
    const { ROUTES: R, OPEN_EDGES } = await import('../../src/cities/everest/routes');
    const { CITY_BY_ID } = await import('../../src/cities');
    const sprint = R['everest-windhorse'](), lap = R['everest-basecamp']();
    // until the merge reads `side` and `open`, nothing is open and the ledge keeps its stone walls
    expect(OPEN_EDGES).toBe(false);
    for (const r of [sprint, lap]) {
      expect((r.barrierZones ?? []).some((z) => z.open)).toBe(false);
      expect(r.fall).toEqual({ depth: 12, hold: 0.75, fade: '#ffffff' });
      expect((r.lampZones ?? []).length).toBeLessThanOrEqual(4);
      for (const p of r.setPieces ?? []) expect(p.s).toBeGreaterThan(0);
    }
    expect(sprint.wingGates!.every((g) => g.rivals?.nearest === 25 && g.rivals.stream && g.rivals.queue === 15)).toBe(true);
    expect(lap.wingGates![0].judge).toBe(45);
    expect(sprint.ttSweep).toMatchObject({ from: 12.0, to: 12.6, sunYaw: 0, baseCloud: 0.1 });
    expect(CITY_BY_ID['everest'].title).toEqual({ route: 'everest-basecamp', side: -1, lookUp: 1.2 });
  });
});

// ---------- Review fixes: track (the Tarn Gate's run-up and the Yak Bends' radii) ----------
describe('Review fixes: track', async () => {
  const { Race } = await import('../../src/game/race');
  const { AIDriver, PILOT } = await import('../../src/game/ai');
  const { CAR_BY_ID } = await import('../../src/car/carDefs');
  const { sprintTurtle, circuitTurtle, YAK } = await import('../../src/cities/everest/plan');
  const sprint = new Track(EV_ROUTES['everest-windhorse']());
  const circuit = new Track(EV_ROUTES['everest-basecamp']());
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  /** the pilot alone on the circuit, two laps, its wing kept full; every race event it saw */
  const pilotRun = (drift: number) => {
    const ev = everest.events.find((e) => e.id === 'everest-yak-drift')!;
    const race = new Race({ ...ev, rivals: [] }, circuit);
    race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#ffffff', null, 0);
    const pilot = new AIDriver(race.player.car, circuit, { ...PILOT, drift });
    pilot.useGates = true;
    race.autopilot = pilot;
    const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    const seen: { type: string; s: number; open?: boolean; impact?: number }[] = [];
    while (race.time < 300 && race.state !== 'finished') {
      race.meter = 1;
      race.step(idle);
      const c = race.player.car;
      const s = circuit.sAt(c.index);
      for (const e of race.events) if (e.type === 'gate' || e.type === 'respawn') seen.push({ type: e.type, s, open: e.type === 'gate' ? e.open : undefined });
      if (!c.glideGate && c.events.impact > 8) seen.push({ type: 'hardHit', s, impact: c.events.impact });
    }
    return { seen, finished: race.state === 'finished' };
  };

  it('keeps the road within 70 m before every lip within 20 degrees of its gate\'s bearing', () => {
    for (const t of [sprint, circuit]) t.gates.forEach((g, gi) => {
      for (let k = 0; k * t.ds <= 70; k++) {
        const i = t.idx(g.launch - k);
        const off = Math.abs(wrap(Math.atan2(t.tx[i], t.tz[i]) - g.bearing)) * 180 / Math.PI;
        expect(off, `${t.def.id} gate ${gi}, ${(k * t.ds).toFixed(0)} m before the lip`).toBeLessThanOrEqual(20);
      }
    });
  });

  it('opens the Tarn Gate once a lap, never "Bad angle", and lands the pilot without a respawn', () => {
    const { seen, finished } = pilotRun(0);
    expect(finished).toBe(true);
    expect(seen.filter((e) => e.type === 'gate' && !e.open)).toEqual([]);
    expect(seen.filter((e) => e.type === 'gate' && e.open).length).toBe(2);
    expect(seen.filter((e) => e.type === 'respawn')).toEqual([]);
  });

  it('lays the Yak Bends at R 60 on both routes, ending on the base-camp straight with every later s unmoved', () => {
    expect([...YAK.R]).toEqual([60, 60, 60]);
    const sp = sprintTurtle().t, ci = circuitTurtle().t;
    const mark = (t: typeof sp, name: string) => t.marks.find((m) => m.name === name)!;
    for (const t of [sp, ci]) {
      const to = mark(t, 'Yak Bends to');
      expect(to.x).toBeCloseTo(197.5, 1);
      expect(((to.a * 180) / Math.PI + 720) % 360).toBeCloseTo(270, 3);
    }
    // the sprint's kicker lip and everything after keep their s and place (CITY.md 5.3's ramps, the cave)
    const lip = mark(sp, 'Moraine Kicker lip');
    expect(Math.abs(lip.s - 1316.2)).toBeLessThan(0.05);
    expect(lip.z).toBeCloseTo(-1153.1, 1);
    expect(Math.abs(ci.s - 2116.6)).toBeLessThan(0.1);
    // no bend tighter than the R 60 plan allows once splined (52 m; the old R 50 right built to ~45 m)
    for (const [t, from, to] of [[sprint, 600, 940], [circuit, 1590, 1935]] as [Track, number, number][]) {
      for (let i = Math.round(from / t.ds); i <= Math.round(to / t.ds); i++) {
        expect(1 / Math.max(1e-9, Math.abs(t.curv[i])), `${t.def.id} s ${(i * t.ds).toFixed(0)}`).toBeGreaterThan(52);
      }
    }
  });

  it('lets the drifting pilot through the Yak Bends without a hard wall hit', () => {
    const { seen, finished } = pilotRun(0.6);
    expect(finished).toBe(true);
    const yak = seen.filter((e) => e.type === 'hardHit' && e.s > 1590 && e.s < 1960);
    expect(yak).toEqual([]);
  });
});
