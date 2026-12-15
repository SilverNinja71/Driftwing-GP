import { describe, it, expect } from 'vitest';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { routePlacements } from '../src/world/placements';
import { Race, type RaceEvent } from '../src/game/race';
import { careerRaces } from '../src/game/careerRules';
import { rivalsFor } from '../src/game/roster';
import { addGrid } from '../src/game/demo';
import { defaultCarSetup } from '../src/core/save';
import { AudioEngine } from '../src/audio/audio';
import {
  Crowd, crowdSpots, crowdLevel, cheerFor, falloff, CHEER_LEVEL, SPOT_SIZE, NEAR, FAR, MAX_CHEERS,
} from '../src/audio/crowd';
import { trackFor } from './careerFixture';

// The crowd: where people stand, how loud they are from where the camera is, and which moments
// they cheer, with no audio context at all (as before the first click).

const firstRoute = Object.keys(ROUTES)[0];

function race() {
  const def = careerRaces()[0];
  const r = new Race(def, trackFor(def.route));
  addGrid(r, rivalsFor(def), 'albatross', defaultCarSetup());
  return r;
}

describe('crowd spots', () => {
  it('stand at the start and finish, every gate and ramp, and wherever the route adds one', () => {
    const def = ROUTES[firstRoute]();
    // the spots every route gets (its own crowds aside), then the route's own on top
    const auto = crowdSpots(new Track({ ...def, crowds: [] }));
    expect(crowdSpots(new Track(def)).length).toBe(auto.length + routePlacements(def).crowds.length);
    const t = new Track({ ...def, crowds: [{ s: 120, side: 1, size: 2 }, { x: 10, z: -20 }, { s: 300, size: 9 }] });
    const spots = crowdSpots(t);
    const lines = t.closed ? 1 : 2, ramps = routePlacements(t.def).ramps.length;
    expect(auto.length).toBe(lines + t.gates.length + ramps);
    expect(spots.length).toBe(auto.length + 3);
    expect(spots.slice(0, lines).every((s) => s.size === SPOT_SIZE.line)).toBe(true);
    expect(spots.slice(lines, lines + t.gates.length).every((s) => s.size === SPOT_SIZE.gate)).toBe(true);
    expect(spots.slice(lines + t.gates.length, auto.length).every((s) => s.size === SPOT_SIZE.ramp)).toBe(true);
    // the start line's crowd is on the line
    expect(spots[0].x).toBeCloseTo(t.x[t.startIndex], 3);
    expect(spots[0].z).toBeCloseTo(t.z[t.startIndex], 3);
    // the route's own: one by the road's right, one at a world spot, and a size kept to 3
    const [side, world, big] = spots.slice(auto.length);
    const k = t.idx(Math.round(120 / t.ds));
    expect(Math.hypot(side.x - t.x[k], side.z - t.z[k])).toBeCloseTo(t.halfW[k] + 5, 3);
    expect((side.x - t.x[k]) * t.rx[k] + (side.z - t.z[k]) * t.rz[k]).toBeGreaterThan(0);
    expect(side.size).toBe(2);
    expect(world).toEqual({ x: 10, z: -20, size: 1 });
    expect(big.size).toBe(3);
  });

  it('skip a ramp marked crowd: false, where nobody could stand', () => {
    const def = ROUTES['amazon-canopy']();
    const ramps = routePlacements(def).ramps;
    const quiet = ramps.filter((r) => r.crowd === false).length;
    expect(quiet).toBe(1); // the Causeway Step
    const t = new Track({ ...def, crowds: [] });
    const lines = t.closed ? 1 : 2;
    expect(crowdSpots(t).length).toBe(lines + t.gates.length + ramps.length - quiet);
    const all = crowdSpots(new Track({ ...def, crowds: [], ramps: ramps.map((r) => ({ ...r, crowd: true })) }));
    expect(all.length).toBe(lines + t.gates.length + ramps.length);
  });

  it('are heard in full close by, fading to nothing by 220 m, and never louder than 1', () => {
    expect(falloff(0)).toBe(1);
    expect(falloff(NEAR)).toBe(1);
    expect(falloff(FAR)).toBe(0);
    expect(falloff(400)).toBe(0);
    expect(falloff((NEAR + FAR) / 2)).toBeCloseTo(0.5, 5);
    expect(falloff((NEAR + FAR) / 2, 0.8)).toBeCloseTo(0.4, 5);
    expect(falloff(10, 3)).toBe(1);
    for (let d = 0; d < 300; d += 10) expect(falloff(d + 10)).toBeLessThanOrEqual(falloff(d));
    // the loudest crowd counts
    const spots = [{ x: 0, z: 0, size: 0.7 }, { x: 100, z: 0, size: 1 }];
    expect(crowdLevel(spots, 0, 0)).toBeCloseTo(Math.max(0.7, falloff(100)), 5);
    expect(crowdLevel(spots, 1000, 0)).toBe(0);
  });
});

describe('cheers', () => {
  it('each moment has its level: the green light, gates, big flights, landings and the finish', () => {
    const r = race(), rival = r.racers.find((o) => o.ai)!.id;
    const cheer = (e: RaceEvent) => cheerFor(e, r);
    const land = (racer: string, air: number, dist: number, clean = true, rescued = false): RaceEvent =>
      ({ type: 'land', racer, clean, perfect: false, rescued, air, dist });
    expect(cheer({ type: 'launch', racer: rival, via: 'gate' })?.level).toBe(CHEER_LEVEL.gate);
    expect(cheer({ type: 'launch', racer: 'player', via: 'gate' })?.racer).toBe('player');
    expect(cheer({ type: 'launch', racer: rival, via: 'ramp' })).toBeNull();
    expect(cheer(land(rival, 2, 40))?.kind).toBe('flight');
    expect(cheer(land(rival, 1, 75))?.level).toBe(CHEER_LEVEL.flight);
    expect(cheer(land(rival, 1, 40))).toBeNull();
    expect(cheer(land('player', 1, 40))?.level).toBe(CHEER_LEVEL.landing);
    expect(cheer(land('player', 1, 40, false))).toBeNull();
    expect(cheer(land('player', 3, 90, true, true))).toBeNull();
    // the finish: the win, or finishing without it
    r.player.finished = true;
    r.player.position = 1;
    expect(cheer({ type: 'finish', position: 1, ms: 90000 })?.level).toBe(CHEER_LEVEL.win);
    r.player.position = 3;
    expect(cheer({ type: 'finish', position: 3, ms: 90000 })?.level).toBe(CHEER_LEVEL.finish);
    expect(cheer({ type: 'boostOn' })).toBeNull();
    // where it happens: the car that did it
    const c = cheer({ type: 'launch', racer: rival, via: 'gate' })!, car = r.racers.find((o) => o.id === rival)!.car;
    expect([c.x, c.z]).toEqual([car.x, car.z]);
  });

  it('with no audio: the green light cheers, at most three at once, and a restart stops them', () => {
    const audio = new AudioEngine();
    expect(audio.ctx).toBeNull();
    const crowd = new Crowd(audio), r = race(), t = r.track;
    crowd.setTrack(t);
    const sx = t.x[t.startIndex], sz = t.z[t.startIndex];
    crowd.update(1 / 60, sx, sz, true, r);
    expect(crowd.cheers.length).toBe(0);
    expect(crowd.level).toBe(1);
    r.state = 'racing';
    crowd.update(1 / 60, sx, sz, true, r);
    expect(crowd.cheers.map((c) => [c.kind, c.level])).toEqual([['start', CHEER_LEVEL.start]]);
    // the player's own moments never wait: three at once
    const p = r.player.car, rivals = r.racers.filter((o) => o.ai);
    for (const o of rivals) { o.car.x = p.x; o.car.z = p.z; }
    crowd.update(0.5, p.x, p.z, true, r);
    crowd.onEvent({ type: 'launch', racer: 'player', via: 'gate' }, r);
    crowd.onEvent({ type: 'land', racer: 'player', clean: true, perfect: true, rescued: false, air: 1, dist: 40 }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['start', 'gate', 'landing']);
    expect(crowd.cheers.length).toBe(MAX_CHEERS);
    // full: a rival's cheer waits, the player's own takes the oldest's place
    crowd.update(1.6, p.x, p.z, true, r);
    crowd.onEvent({ type: 'launch', racer: rivals[0].id, via: 'gate' }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['start', 'gate', 'landing']);
    crowd.onEvent({ type: 'land', racer: 'player', clean: true, perfect: true, rescued: false, air: 2, dist: 80 }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['gate', 'landing', 'flight']);
    // a restart stops them all
    const next = race();
    crowd.update(1 / 60, p.x, p.z, true, next);
    expect(crowd.cheers.length).toBe(0);
    // two rivals launching together: one cheer, as loud as the louder
    const [a, b] = next.racers.filter((o) => o.ai);
    a.car.x = p.x + 150; a.car.z = p.z;
    b.car.x = p.x; b.car.z = p.z;
    crowd.onEvent({ type: 'launch', racer: a.id, via: 'gate' }, next);
    expect(crowd.cheers.length).toBe(1);
    expect(crowd.cheers[0].level).toBeCloseTo(CHEER_LEVEL.gate * falloff(150), 5);
    crowd.onEvent({ type: 'launch', racer: b.id, via: 'gate' }, next);
    expect(crowd.cheers.length).toBe(1);
    expect(crowd.cheers[0].level).toBeCloseTo(CHEER_LEVEL.gate, 5);
    // a cheer far away is too quiet to play
    const far = race();
    crowd.update(1 / 60, p.x, p.z, true, far);
    expect(crowd.cheers.length).toBe(0);
    for (const o of far.racers) { o.car.x = p.x + 500; o.car.z = p.z; }
    crowd.onEvent({ type: 'launch', racer: far.racers[0].id, via: 'gate' }, far);
    expect(crowd.cheers.length).toBe(0);
    // cheers ring out in about three seconds
    crowd.onEvent({ type: 'land', racer: 'player', clean: true, perfect: false, rescued: false, air: 1, dist: 40 }, far);
    far.player.car.x = p.x; far.player.car.z = p.z;
    crowd.onEvent({ type: 'land', racer: 'player', clean: true, perfect: false, rescued: false, air: 1, dist: 40 }, far);
    expect(crowd.cheers.length).toBe(1);
    crowd.update(4, p.x, p.z, true, far);
    expect(crowd.cheers.length).toBe(0);
  });
});
