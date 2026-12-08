// Falls inside a glide shortcut: Brink Bridge (the Leap's road round) and the lagoon landing.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT } from '../sim/src/game/ai';
import { defaultCarSetup } from '../sim/src/core/save';
import { DT } from '../sim/src/car/physics';
import { sprint, circuit } from '../sim/routesAmazon';
import './race'; // optional open-edge caution (env CAUTION, RESCUE)
function solo(route: 'sprint' | 'circuit', gates: boolean, forceAt = -1) {
  const track = new Track(route === 'circuit' ? circuit() : sprint());
  (track as any).computeWalls(); // the sim's open-edge patch reads barrierAt() before raceEnd is set: rebuild so 'none' is really open
  const def = { id: 't', name: 't', type: track.closed ? 'circuit' : 'sprint', route: track.def.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  const p = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
  const pilot = new AIDriver(p.car, track, PILOT); pilot.useGates = gates; race.autopilot = pilot; p.car.holoSolid = false;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let done = false, v = 0, to = 0;
  for (let n = 0; n < 400 / DT; n++) {
    race.meter = gates ? 1 : 0;
    race.step(idle);
    const s = track.sAt(p.car.index);
    if (!done && forceAt >= 0 && race.state === 'racing' && !p.car.glideGate && s >= forceAt && s < forceAt + 20) { done = true; v = p.car.speed; race.respawn(p); to = track.sAt(p.car.index); }
    if (p.finished) break;
  }
  return { t: p.finishMs / 1000, v, to };
}
const b = solo('sprint', false);
console.log('sprint, road round (no gate):', b.t.toFixed(1));
for (const s of [2070, 2100, 2120]) { const r = solo('sprint', false, s); console.log(`  fall at Brink Bridge ${s} (${(r.v * 3.6).toFixed(0)} km/h): respawned at road ${r.to.toFixed(0)}, +${(r.t - b.t).toFixed(1)} s plus the fall`); }
const c = solo('circuit', true);
console.log('circuit lap with the glide:', c.t.toFixed(1));
for (const s of [1572, 1580, 1590]) { const r = solo('circuit', true, s); console.log(`  fall after the landing at ${s} (${(r.v * 3.6).toFixed(0)} km/h): respawned at road ${r.to.toFixed(0)}, +${(r.t - c.t).toFixed(1)} s plus the splash`); }
