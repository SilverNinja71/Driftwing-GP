import { describe, expect, it } from 'vitest';
import { RADIO, Radio, SPEAKERS } from '../src/game/radio';
import { EVENTS } from '../src/game/events';
import { ROUTES } from '../src/world/routes';
import { RIVALS } from '../src/game/roster';
import { Track } from '../src/world/track';
import { Race, type EventDef } from '../src/game/race';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';

/** The groups main.ts fires (driftZone once the drift zone is built), rivals by id. */
const PLAIN = [
  'start', 'boostFull', 'gateRefused', 'glideClean', 'glideRough', 'driftZone', 'lead', 'lostLead',
  'finalLap', 'respawn', 'win', 'podium', 'finish',
  'gateAhead', 'rampAhead', 'launch', 'landPerfect', 'ring', 'careerWin', 'careerRetry', 'demoOffer', 'unlockCar', 'ttStart', 'ttBest', ...RIVALS.filter((r) => r.voiced).map((r) => `flight_${r.id}`),
  ...RIVALS.filter((r) => r.voiced).flatMap((r) => [`passed_${r.id}`, `bump_${r.id}`]),
];
const SCOPES = [...EVENTS.map((e) => e.id), ...Object.keys(ROUTES), 'sunset'];

/** A radio with this scope and a fake show: `ids` and `texts` list what it said, in order. */
function radio(...scope: string[]) {
  const ids: string[] = [], texts: string[] = [];
  const r = new Radio((_who, text) => texts.push(text), (id) => (ids.push(id), 0));
  r.scope = scope;
  return { r, ids, texts };
}
const group = (key: string) => RADIO[key].map((l) => l.id);

/** Retired keys whose route- or city-scoped groups may remain until they're renamed or deleted. */
const LEGACY = ['wingFull'];

describe('team radio', () => {
  it('tries the event\'s own lines, then the route\'s, then the plain group', () => {
    const { r, ids } = radio('halvard-hillclimb', 'halvard');
    expect(r.say('start', 0, { force: true })).toBe(true);
    expect(group('start_halvard-hillclimb')).toContain(ids[0]);
    expect(r.say('wingFull', 20, { cooldown: 30 })).toBe(true);
    expect(group('wingFull_halvard')).toContain(ids[1]);
    expect(r.say('win', 40, { force: true })).toBe(true);
    expect(group('win_halvard-hillclimb')).toContain(ids[2]);
  });

  it('says "P1 at sunset" only when main.ts adds the sunset scope', () => {
    for (let k = 0; k < 6; k++) {
      const { r, ids } = radio('harbour-wall', 'porto');
      r.say('win', 0, { force: true });
      expect(ids[0]).not.toBe('tess_win_2');
    }
    const { r, ids } = radio('golden-corniche', 'corniche', 'sunset');
    r.say('win', 0, { force: true });
    expect(ids[0]).toBe('tess_win_2');
  });

  it('prefers the event\'s group to the route\'s when both have one', () => {
    // no shipped key has both yet, so lend it two groups for the test
    RADIO['finalLap_halvard-first-light'] = [{ id: 'test_event', who: 'tess', text: 'The event\'s line.' }];
    RADIO.finalLap_halvard = [{ id: 'test_route', who: 'tess', text: 'The route\'s line.' }];
    try {
      const race = radio('halvard-first-light', 'halvard');
      race.r.say('finalLap', 0, { force: true });
      expect(race.ids).toEqual(['test_event']);
      const climb = radio('halvard-hillclimb', 'halvard');
      climb.r.say('finalLap', 0, { force: true });
      expect(climb.ids).toEqual(['test_route']);
    } finally {
      delete RADIO['finalLap_halvard-first-light'];
      delete RADIO.finalLap_halvard;
    }
  });

  it('says "First to the col!" only for First Light: the solo events have their own finish lines', () => {
    const fl = radio('halvard-first-light', 'halvard');
    fl.r.say('win', 0, { force: true });
    expect(fl.texts[0]).toMatch(/^First to the col!/);
    fl.r.say('passed_nyx', 20, { cooldown: 30 });
    expect(fl.ids[1]).toBe('nyx_halvard_pass_1');
    const drift = radio('tarnside-drift', 'halvard');
    drift.r.say('win', 0, { force: true });
    expect(drift.ids).toEqual(group('win_tarnside-drift'));
  });

  it('speaks the plain line where no scoped group exists', () => {
    const { r, ids } = radio('halvard-first-light', 'halvard');
    expect(r.say('finalLap', 0, { force: true })).toBe(true);
    expect(group('finalLap')).toContain(ids[0]);
    expect(r.say('passed_rook', 20)).toBe(false); // unvoiced, so no lines anywhere
  });

  it('is all plain with no scope, and on the other four routes', () => {
    const scopes = [[], ...EVENTS.filter((e) => e.route !== 'halvard').map((e) => [e.id, e.route])];
    for (const scope of scopes) {
      const { r, ids } = radio(...scope);
      PLAIN.forEach((key, k) => {
        expect(r.say(key, k * 20, { force: true }), `${key} [${scope}]`).toBe(true);
        expect(group(key), `${key} [${scope}]`).toContain(ids[k]);
      });
    }
  });

  it('keeps a second start inside the cooldown quiet, even forced', () => {
    const { r } = radio('halvard-hillclimb', 'halvard');
    expect(r.say('start', 0, { force: true })).toBe(true);
    expect(r.say('start', 5, { force: true })).toBe(false);
    expect(r.say('start', 13, { force: true })).toBe(true);
  });

  it('names a real event or route in every scoped group, and voices every line', () => {
    for (const key of Object.keys(RADIO)) {
      const known = PLAIN.includes(key) || [...PLAIN, ...LEGACY].some((p) => SCOPES.some((s) => key === `${p}_${s}`));
      expect(known, key).toBe(true);
    }
    const lines = Object.values(RADIO).flat();
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
    for (const l of lines) expect(SPEAKERS[l.who], l.id).toBeDefined();
  });
});

describe('the wing line', () => {
  /** A race on `route` over `laps` laps, with the player at sample i on lap `lap` (0 is the first). */
  function playerAt(route: string, laps: number, i: number, lap = 0) {
    const track = new Track(ROUTES[route]());
    const def: EventDef = {
      id: 'wing-test', name: 'Wing test', type: track.closed ? 'circuit' : 'sprint', route, laps, sweep: { from: 12, to: 12.5 },
      classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '',
    };
    const race = new Race(def, track);
    const p = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
    p.lastIndex = i;
    p.lap = lap;
    p.progress = track.closed ? lap * track.length + track.sAt(i) : track.sAt(i) - track.sAt(track.startIndex);
    return { race, gate: track.gates[track.gates.length - 1] };
  }

  it('sends the player to a gate only while one is still ahead before the finish', () => {
    // past Halvard's Gap and Greywater's gorge the sprints have no gate left to name
    for (const route of ['halvard', 'greywater']) {
      const { gate } = playerAt(route, 1, 0);
      expect(playerAt(route, 1, gate.launch - 30).race.gateAhead(), `${route}, before the lip`).toBe(true);
      expect(playerAt(route, 1, gate.launch + 30).race.gateAhead(), `${route}, past it`).toBe(false);
    }
    // a circuit's gate comes round again, until the last lap
    const { gate } = playerAt('gull', 2, 0);
    expect(playerAt('gull', 2, gate.launch + 30, 0).race.gateAhead(), 'lap 1, past the gate').toBe(true);
    expect(playerAt('gull', 2, gate.launch - 30, 1).race.gateAhead(), 'last lap, before it').toBe(true);
    expect(playerAt('gull', 2, gate.launch + 30, 1).race.gateAhead(), 'last lap, past it').toBe(false);
  });
});
