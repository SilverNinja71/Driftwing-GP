import { describe, expect, it } from 'vitest';
import { RADIO, Radio, SPEAKERS } from '../src/game/radio';
import { EVENTS } from '../src/game/events';
import { ROUTES } from '../src/world/routes';
import { RIVALS } from '../src/game/roster';
import { Track } from '../src/world/track';
import { Race, type EventDef } from '../src/game/race';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { CITIES } from '../src/cities';

/** The groups main.ts fires (driftZone once the drift zone is built), rivals by id. */
const PLAIN = [
  'start', 'boostFull', 'gateRefused', 'glideClean', 'glideRough', 'driftZone', 'lead', 'lostLead',
  'finalLap', 'respawn', 'win', 'podium', 'finish',
  'gateAhead', 'rampAhead', 'launch', 'landPerfect', 'ring', 'careerWin', 'careerRetry', 'demoOffer', 'unlockCar', 'ttStart', 'ttBest', ...RIVALS.filter((r) => r.voiced).map((r) => `flight_${r.id}`),
  ...RIVALS.filter((r) => r.voiced).flatMap((r) => [`passed_${r.id}`, `bump_${r.id}`]),
];
const SCOPES = [...EVENTS.map((e) => e.id), ...Object.keys(ROUTES), ...CITIES.map((c) => c.id), 'sunset', 'angle'];

/** A radio with this scope and a fake show: `ids` and `texts` list what it said, in order. */
function radio(...scope: string[]) {
  const ids: string[] = [], texts: string[] = [];
  const r = new Radio((_who, text) => texts.push(text), (id) => (ids.push(id), 0));
  r.scope = scope;
  return { r, ids, texts };
}
const group = (key: string) => RADIO[key].map((l) => l.id);

/** Retired keys whose route- or city-scoped groups may remain until they're renamed or deleted
 *  (none now: Japan's full-wing lines became its gate-ahead lines). */
const LEGACY: string[] = [];

describe('team radio', () => {
  it('tries the event\'s own lines, then the route\'s, then the city\'s, then the plain group', () => {
    const { r, ids } = radio('japan-diamond', 'japan-lake', 'japan');
    expect(r.say('start', 0, { force: true })).toBe(true);
    expect(group('start_japan-diamond')).toContain(ids[0]);
    expect(r.say('gateAhead', 20, { cooldown: 30 })).toBe(true);
    expect(group('gateAhead_japan-lake')).toContain(ids[1]);
    expect(r.say('lead', 40, { force: true })).toBe(true);
    expect(group('lead_japan')).toContain(ids[2]);
    expect(r.say('finalLap', 60, { force: true })).toBe(true);
    expect(group('finalLap')).toContain(ids[3]);
    expect(r.say('win', 80, { force: true })).toBe(true);
    expect(group('win_japan-diamond')).toContain(ids[4]);
  });

  it('says "P1 at sunset" only when main.ts adds the sunset scope', () => {
    for (let k = 0; k < 6; k++) {
      const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan');
      r.say('win', 0, { force: true });
      expect(ids[0]).not.toBe('tess_win_2');
    }
    const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan', 'sunset');
    r.say('win', 0, { force: true });
    expect(ids[0]).toBe('tess_win_2');
  });

  it('says why the gate stayed shut: main.ts adds the angle scope, and a city\'s own line comes first', () => {
    const slow = radio('japan-mirror-dawn', 'japan-lake', 'japan');
    expect(slow.r.say('gateRefused', 0)).toBe(true);
    expect(slow.ids).toEqual(['tess_gate_slow']);
    const angle = radio('japan-mirror-dawn', 'japan-lake', 'japan', 'angle');
    expect(angle.r.say('gateRefused', 0)).toBe(true);
    expect(angle.ids).toEqual(['tess_gate_angle']);
    // the Koi Garden's own line names both reasons, so it plays for either
    const koi = radio('japan-golden-gates', 'japan-gates', 'japan', 'angle');
    expect(koi.r.say('gateRefused', 0)).toBe(true);
    expect(koi.ids).toEqual(['tess_jp_gate_refused_1']);
  });

  it('a lost lead near the line says the plain line: a city\'s "Plenty of lake left" needs road left', () => {
    // main.ts asks for the plain line inside the last 1500 m
    const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan');
    expect(r.say('lostLead', 0)).toBe(true);
    expect(ids[0]).toBe('tess_jp_lost_1');
    expect(r.say('lostLead', 30, { plain: true })).toBe(true);
    expect(ids[1]).toBe('tess_lost_1');
  });

  it('after the finish only forced lines play, until the next race', () => {
    const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan');
    r.finished = true;
    // the cool-down lap: no reset line, no rival's jab
    expect(r.say('respawn', 0)).toBe(false);
    expect(r.say('flight_mags', 5)).toBe(false);
    // the results' follow-up is forced
    expect(r.say('unlockCar', 10, { force: true })).toBe(true);
    expect(ids).toEqual(['tess_unlock_1']);
    r.reset();
    expect(r.finished).toBe(false);
    expect(r.say('respawn', 20)).toBe(true);
  });

  it('prefers the event\'s group to the route\'s, and the route\'s to the city\'s', () => {
    // no shipped key has all three, so lend it three groups for the test
    RADIO['finalLap_japan-lanterns'] = [{ id: 'test_event', who: 'tess', text: 'The event\'s line.' }];
    RADIO['finalLap_japan-lake'] = [{ id: 'test_route', who: 'tess', text: 'The route\'s line.' }];
    RADIO.finalLap_japan = [{ id: 'test_city', who: 'tess', text: 'The city\'s line.' }];
    try {
      const lanterns = radio('japan-lanterns', 'japan-lake', 'japan');
      lanterns.r.say('finalLap', 0, { force: true });
      expect(lanterns.ids).toEqual(['test_event']);
      const dawn = radio('japan-mirror-dawn', 'japan-lake', 'japan');
      dawn.r.say('finalLap', 0, { force: true });
      expect(dawn.ids).toEqual(['test_route']);
      const gates = radio('japan-golden-gates', 'japan-gates', 'japan');
      gates.r.say('finalLap', 0, { force: true });
      expect(gates.ids).toEqual(['test_city']);
    } finally {
      delete RADIO['finalLap_japan-lanterns'];
      delete RADIO['finalLap_japan-lake'];
      delete RADIO.finalLap_japan;
    }
  });

  it('says "Home before the sun touched the summit!" only for Diamond Takane', () => {
    const diamond = radio('japan-diamond', 'japan-lake', 'japan', 'sunset');
    diamond.r.say('win', 0, { force: true });
    expect(diamond.texts[0]).toMatch(/^Home before the sun touched the summit!/);
    diamond.r.say('passed_nyx', 20, { cooldown: 30 });
    expect(diamond.ids[1]).toBe('nyx_jp_pass_1');
    const dawn = radio('japan-mirror-dawn', 'japan-lake', 'japan');
    dawn.r.say('win', 0, { force: true });
    expect(group('win')).toContain(dawn.ids[0]);
  });

  it('lands a ramp flight with the plain lines: Japan\'s landing line names its wing gate', () => {
    const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan');
    expect(r.say('glideClean', 0, { force: true })).toBe(true);
    expect(ids[0]).toBe('tess_jp_glide_gates_1');
    expect(r.say('glideClean', 20, { force: true, plain: true })).toBe(true);
    expect(group('glideClean')).toContain(ids[1]);
  });

  it('speaks the plain line where no scoped group exists', () => {
    const { r, ids } = radio('japan-golden-gates', 'japan-gates', 'japan');
    expect(r.say('finalLap', 0, { force: true })).toBe(true);
    expect(group('finalLap')).toContain(ids[0]);
    expect(r.say('passed_rook', 20)).toBe(false); // unvoiced, so no lines anywhere
  });

  it('is all plain with no scope, and for an event, route and city with no lines of their own', () => {
    for (const scope of [[], ['test-event', 'test-route', 'test-city']]) {
      const { r, ids } = radio(...scope);
      PLAIN.forEach((key, k) => {
        expect(r.say(key, k * 20, { force: true }), `${key} [${scope}]`).toBe(true);
        expect(group(key), `${key} [${scope}]`).toContain(ids[k]);
      });
    }
  });

  it('keeps a second start inside the cooldown quiet, even forced', () => {
    const { r } = radio('japan-golden-gates', 'japan-gates', 'japan');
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
    // past the Koi Garden the sprint has no gate left to name
    for (const route of ['japan-gates']) {
      const { gate } = playerAt(route, 1, 0);
      expect(playerAt(route, 1, gate.launch - 30).race.gateAhead(), `${route}, before the lip`).toBe(true);
      expect(playerAt(route, 1, gate.launch + 30).race.gateAhead(), `${route}, past it`).toBe(false);
    }
    // a circuit's gate comes round again, until the last lap
    const { gate } = playerAt('japan-lake', 2, 0);
    expect(playerAt('japan-lake', 2, gate.launch + 30, 0).race.gateAhead(), 'lap 1, past the gate').toBe(true);
    expect(playerAt('japan-lake', 2, gate.launch - 30, 1).race.gateAhead(), 'last lap, before it').toBe(true);
    expect(playerAt('japan-lake', 2, gate.launch + 30, 1).race.gateAhead(), 'last lap, past it').toBe(false);
  });
});
