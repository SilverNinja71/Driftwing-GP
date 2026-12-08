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
    const want = { sprint: [386, 736, 1086, 1436, 1786, 2292, 2486, 2836, 3186, 3536, 4080, 4278], circuit: [360, 720, 1189, 1441, 1801, 0] };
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
    expect(circuit.gates[0].apex).toBeCloseTo(7.1, 0);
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
    expect(h).toBe(-1754733831);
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
describe('P2 cave and Sky Gate', () => {
  it.todo('pins the shell, the formations, the cave light and the reveal (CITY.md 6.9)');
});

// ---------- P3: massif, sky and weather ----------
describe('P3 massif, sky and weather', () => {
  it.todo('pins the massif, the sightlines, the cloud deck, snow and the postcard (CITY.md 7)');
});

// ---------- P4: look core and sacred sites ----------
describe('P4 look core and sacred sites', () => {
  it.todo('pins the atlases, the sacred rules, the flags and the gantry clearance (CITY.md 3, 8.3)');
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', () => {
  it.todo('pins base camp: tents, barrels, yaks and the crowd stands (CITY.md 8)');
});

// ---------- P5b: ice and furniture ----------
describe('P5b ice and furniture', () => {
  it.todo('pins the glacier, the lamp posts, the balcony and the Rift Bridge (CITY.md 8)');
});

// ---------- P6: nature, ground paint and water ----------
describe('P6 nature and water', () => {
  it.todo('pins the scatter counts, the ground paint and the ice sheet (CITY.md 4, 9)');
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it.todo('pins the targets, the sun test and the kit\'s kinds (CITY.md 11.3, 15 P7)');
});
