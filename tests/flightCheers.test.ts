import { describe, it, expect } from 'vitest';
import { RADIO, Radio } from '../src/game/radio';
import { AudioEngine } from '../src/audio/audio';
import { Crowd, type Cheer } from '../src/audio/crowd';
import { careerRaces } from '../src/game/careerRules';
import { DT } from '../src/car/physics';
import { careerRun, proxies, trackFor } from './careerFixture';

// The radio and the crowd on the events a race really sends: a full meter, the player's glide from
// a wing gate and its landing, and a time trial's start. A race that also reports every car's
// 'launch' and 'land' gets one cheer per moment, not two.

/** A radio with this scope and a fake show: `ids` lists what it said, in order. */
function radio(...scope: string[]) {
  const ids: string[] = [];
  const r = new Radio(() => {}, (id) => (ids.push(id), 0));
  r.scope = scope;
  return { r, ids };
}
const group = (key: string) => RADIO[key].map((l) => l.id);

describe('the radio', () => {
  it('says the boost line for a full meter, under its old name too', () => {
    const { r, ids } = radio('no-such-event', 'no-such-route');
    expect(r.say('wingFull', 0, { force: true })).toBe(true);
    expect(group('boostFull')).toContain(ids[0]);
    expect(r.say('boostFull', 40, { force: true })).toBe(true);
    expect(group('boostFull')).toContain(ids[1]);
  });

  it('keeps a place\'s own line under the old name', () => {
    RADIO['wingFull_test-route'] = [{ id: 'test_wing', who: 'tess', text: 'The route\'s own line.' }];
    try {
      const { r, ids } = radio('no-such-event', 'test-route');
      r.say('wingFull', 0, { force: true });
      expect(ids).toEqual(['test_wing']);
    } finally {
      delete RADIO['wingFull_test-route'];
    }
  });

  it('a time trial starts with its own line, and the next race with the usual one', () => {
    const { r, ids } = radio('no-such-event', 'no-such-route');
    r.swap = { start: 'ttStart' };
    r.say('start', 0, { force: true });
    expect(group('ttStart')).toContain(ids[0]);
    r.swap = {};
    r.say('start', 30, { force: true });
    expect(group('start')).toContain(ids[1]);
  });
});

describe('the crowd on the player\'s flights', () => {
  function setup() {
    const def = careerRaces()[0];
    const crowd = new Crowd(new AudioEngine());
    const track = trackFor(def.route);
    crowd.setTrack(track);
    return { crowd, track };
  }

  it('cheers a glide from a gate and a clean landing when the race reports no launches', () => {
    const { crowd } = setup();
    const r = careerRun(careerRaces()[0], proxies().pilot, { careerIndex: 0, seed: 7, maxS: 1 }).race;
    crowd.update(DT, r.player.car.x, r.player.car.z, true, r);
    crowd.onEvent({ type: 'glideStart' }, r);
    expect(crowd.cheers.map((c) => [c.kind, c.racer])).toEqual([['gate', 'player']]);
    crowd.update(2, r.player.car.x, r.player.car.z, true, r);
    crowd.onEvent({ type: 'glideEnd', clean: false, rescued: false }, r);
    expect(crowd.cheers.length).toBe(1);
    crowd.onEvent({ type: 'glideEnd', clean: true, rescued: false }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['gate', 'landing']);
  });

  it('cheers once when the same moment comes as a glide and a launch, and leaves landings to "land"', () => {
    const { crowd } = setup();
    const r = careerRun(careerRaces()[0], proxies().pilot, { careerIndex: 0, seed: 7, maxS: 1 }).race;
    crowd.update(DT, r.player.car.x, r.player.car.z, true, r);
    crowd.onEvent({ type: 'glideStart' }, r);
    crowd.onEvent({ type: 'launch', racer: 'player', via: 'gate' }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['gate']);
    crowd.update(2, r.player.car.x, r.player.car.z, true, r);
    crowd.onEvent({ type: 'land', racer: 'player', clean: true, perfect: false, rescued: false, air: 1, dist: 40 }, r);
    crowd.onEvent({ type: 'glideEnd', clean: true, rescued: false }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(['gate', 'landing']);
    // a ramp's launch comes before its glide: no gate cheer at all
    crowd.update(2, r.player.car.x, r.player.car.z, true, r);
    const before = crowd.cheers.map((c) => c.kind);
    crowd.onEvent({ type: 'launch', racer: 'player', via: 'ramp' }, r);
    crowd.onEvent({ type: 'glideStart' }, r);
    expect(crowd.cheers.map((c) => c.kind)).toEqual(before);
  });
});

describe('a career race through a wing gate', () => {
  it('the crowd cheers the player\'s launch once per gate, and Tess says the boost is full', () => {
    const def = careerRaces().find((d) => trackFor(d.route).gates.length > 0)!;
    const crowd = new Crowd(new AudioEngine());
    crowd.setTrack(trackFor(def.route));
    const { r: rd, ids } = radio(def.id, def.route);
    const seen = new Set<Cheer>(), cheers: string[] = [];
    let opened = 0, glides = 0, landings = 0, t = 0, topped = false;
    const run = careerRun(def, proxies().pilot, {
      careerIndex: careerRaces().indexOf(def), seed: 7, gates: true,
      onStep: (race, events) => {
        t += DT;
        const p = race.player.car;
        // the proxy only flicks into tight corners, and a road with few (Thousand Gates, whose
        // tight ones are all round the Koi Garden it glides over) never fills its bar: top it up
        // once in the air, as a long drift would, where nothing can spend it before the race says so
        if (!topped && p.glideGate) { race.meter = 1; topped = true; }
        crowd.update(DT, p.x, p.z, true, race);
        for (const e of events) {
          crowd.onEvent(e, race);
          // as main.ts does: the full bar's line
          if (e.type === 'boostFull') rd.say(e.type, t, { cooldown: 30 });
          if (e.type === 'gate' && e.open) opened++;
          if (e.type === 'glideEnd') glides++;
        }
        for (const c of crowd.cheers) {
          if (seen.has(c)) continue;
          seen.add(c);
          cheers.push(`${c.kind}:${c.racer}`);
          if (c.racer === 'player' && (c.kind === 'landing' || c.kind === 'flight')) landings++;
        }
      },
    });
    expect(run.race.player.finished).toBe(true);
    expect(opened).toBeGreaterThan(0);
    const gateCheers = cheers.filter((c) => c === 'gate:player').length;
    expect(gateCheers).toBeGreaterThan(0);
    expect(gateCheers).toBeLessThanOrEqual(opened);
    expect(landings).toBeLessThanOrEqual(glides);
    expect(cheers).toContain('start:');
    expect(ids.some((id) => group('boostFull').includes(id))).toBe(true);
  }, 60_000);
});
