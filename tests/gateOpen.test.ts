import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, GLIDE } from '../src/world/track';
import { CAR_BY_ID } from '../src/car/carDefs';
import { DT } from '../src/car/physics';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type EventDef } from '../src/game/race';
import { defaultCarSetup } from '../src/core/save';

// Wing gates are free: no wing to charge, so a gate opens on speed and angle alone, even with an
// empty boost bar. They decide on the last 70 m of the run-up: a gate still shut there asks for
// minSpeed + 2, and one already open stays open down to minSpeed. Measured on Thousand Gates'
// Koi Garden gate, whose run-up is the straight precinct from the great gate.
const t = new Track(ROUTES['japan-gates']());
const gate = t.gates[0];

/** The player driven up to the lip from `from` m out, held at `speed`, with an empty bar: the
 *  gate's events, and whether it is open at the lip. */
function runUp(from: number, speed: number) {
  const def: EventDef = {
    id: 'gate-test', name: 'Gate test', type: 'timeattack', route: t.def.id, laps: 1, sweep: { from: 12, to: 12.5 },
    classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [1e9, 1e9, 1e9, 1e9], reward: 0, blurb: '',
  };
  const race = new Race(def, t);
  const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
  const car = player.car;
  car.placeOnRoad(t.idx(gate.launch - Math.round(from / t.ds)), gate.side * (gate.latIn + gate.latOut) * 0.5, speed);
  car.holoSolid = false;
  car.frozen = false;
  player.lastIndex = car.index;
  player.progress = t.sAt(car.index) - t.sAt(t.startIndex);
  race.state = 'racing';
  race.countdown = 0;
  const ai = new AIDriver(car, t, { ...PILOT, drift: 0 });
  ai.useGates = true;
  const events: string[] = [];
  for (let n = 0; n < 20 / DT; n++) {
    if (t.forward(car.index, gate.launch) * t.ds <= 2) break;
    race.meter = 0; // never a boost, and nothing to charge
    // the pilot steers up the kicker lane; the speed is held by hand
    const err = speed - car.speed;
    race.step({ ...ai.update(DT, [car], 1), throttle: Math.min(1, Math.max(0, 0.5 + err)), brake: err < -0.3 ? 0.3 : 0, handbrake: false, wing: false });
    const k = speed / Math.max(1, car.speed);
    car.vx *= k;
    car.vz *= k;
    for (const e of race.events) if (e.type === 'gate') events.push(e.open ? 'open' : `shut: ${e.reason}`);
  }
  // the latch is private to the race
  return { events, open: (race as unknown as { gateLatched: boolean[] }).gateLatched[0], kicker: t.kickRaise[0] };
}

describe('wing gates open for free, on speed and angle (Thousand Gates, the Koi Garden)', () => {
  it('the gate keeps the usual speed', () => {
    expect(gate.minSpeed).toBe(GLIDE.minSpeed);
  });

  it('a gate opened 120 m out with an empty bar stays open to the lip at minSpeed + 1', () => {
    const r = runUp(120, gate.minSpeed + 1);
    expect(r.events).toEqual(['open']);
    expect(r.open).toBe(true);
    expect(r.kicker).toBeGreaterThan(0.85);
  });

  it('opened 120 m out, it shuts on the run-up below minSpeed', () => {
    const r = runUp(120, gate.minSpeed - 1);
    expect(r.events).toEqual(['open', 'shut: Too slow']);
    expect(r.open).toBe(false);
  });

  it('a gate first reached only 50 m out needs minSpeed + 2: one under is too slow, one over opens it', () => {
    const slow = runUp(50, gate.minSpeed + 1);
    expect(slow.events).toEqual(['shut: Too slow']);
    expect(slow.open).toBe(false);
    const quick = runUp(50, gate.minSpeed + 3);
    expect(quick.events).toEqual(['open']);
    expect(quick.open).toBe(true);
  });
});
