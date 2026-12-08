// What a fall costs the player: a respawn forced at road s (the reset part), solo, pilot in the albatross.
// The fall itself (to 6 m below the road or a splash, then LAYOUT's 1 s fall camera) adds about 2 s.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT } from '../sim/src/game/ai';
import { defaultCarSetup } from '../sim/src/core/save';
import { DT } from '../sim/src/car/physics';
import { sprint, circuit } from '../sim/routesAmazon';
function solo(route: 'sprint' | 'circuit', forceAt = -1) {
  const track = new Track(route === 'circuit' ? circuit() : sprint());
  (track as any).computeWalls(); // the sim's open-edge patch reads barrierAt() before raceEnd is set: rebuild so 'none' is really open
  const def = { id: 't', name: 't', type: track.closed ? 'circuit' : 'sprint', route: track.def.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  const p = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
  const pilot = new AIDriver(p.car, track, PILOT); pilot.useGates = true; race.autopilot = pilot; p.car.holoSolid = false;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let done = false, v = 0;
  for (let n = 0; n < 400 / DT; n++) {
    race.meter = 1;
    race.step(idle);
    const s = track.sAt(p.car.index);
    if (!done && forceAt >= 0 && race.state === 'racing' && s >= forceAt && s < forceAt + 20) { done = true; v = p.car.speed; race.respawn(p); }
    if (p.finished) break;
  }
  return { t: p.finishMs / 1000, v };
}
const base = solo('sprint');
console.log('sprint solo, no fall:', base.t.toFixed(1), 's');
for (const [s, name] of [[790, 'Caiman Crossing'], [1300, 'Canopy Stair, trestle'], [1520, 'Canopy Stair, rope span'], [2090, 'Brink Bridge'], [2640, 'causeway head'], [2850, 'causeway, after Temple Steps'], [3000, 'causeway foot']] as [number, string][]) {
  const r = solo('sprint', s);
  console.log(`  reset at ${s} (${name}) at ${(r.v * 3.6).toFixed(0)} km/h: +${(r.t - base.t).toFixed(1)} s (plus about 2 s for the fall itself)`);
}
const cb = solo('circuit');
console.log('circuit solo lap, no fall:', cb.t.toFixed(1), 's');
for (const [s, name] of [[1250, 'boardwalk, open straight'], [1560, 'boardwalk, after the landing']] as [number, string][]) {
  const r = solo('circuit', s);
  console.log(`  reset at ${s} (${name}) at ${(r.v * 3.6).toFixed(0)} km/h: +${(r.t - cb.t).toFixed(1)} s (plus about 1 s for the splash)`);
}
