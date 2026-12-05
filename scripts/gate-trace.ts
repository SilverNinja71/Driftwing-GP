// Follow rivals' wings and wing gates through one event: who is given a gate, who glides and
// how each glide ends. Usage: DIFF=hard npx tsx scripts/gate-trace.ts golden-corniche
import { EVENT_BY_ID } from '../src/game/events';
import { Race } from '../src/game/race';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { RIVAL_BY_ID, rivalCar } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { AIDriver, PILOT } from '../src/game/ai';
import { DT } from '../src/car/physics';

const def = EVENT_BY_ID[process.argv[2] ?? 'golden-corniche'];
const track = new Track(ROUTES[def.route]());
console.log('gates', track.gates.map((g) => `launch ${g.launch} land ${g.land} side ${g.side} lat ${g.latIn.toFixed(1)}..${g.latOut.toFixed(1)}`).join(' | '), 'n', track.n, 'ds', track.ds);
const race = new Race(def, track);
race.difficulty = (process.env.DIFF as 'hard') ?? 'normal';
def.rivals.forEach((id, k) => {
  const r = RIVAL_BY_ID[id];
  race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, 'A')], defaultCarSetup(r.colour), r.colour, r.style, k);
});
const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, def.rivals.length);
race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 0 });
player.car.holoSolid = false;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const prevGate = new Map<string, number>();
const fmt = (r: (typeof race.racers)[number]) => `${r.name}@${r.car.index} lat ${r.car.lat.toFixed(1)} v ${r.car.speed.toFixed(0)} wing ${r.wing.toFixed(2)}`;
const maxRaise = track.gates.map(() => 0);
for (let n = 0; n < 400 / DT; n++) {
  race.step(idle);
  for (const r of race.racers) {
    if (!r.ai) continue;
    const pg = prevGate.get(r.name) ?? -1;
    if (pg !== r.gate) {
      console.log(race.time.toFixed(1), r.gate >= 0 ? `ASSIGN g${r.gate}` : `DROP g${pg}`, fmt(r), '| player@' + player.car.index);
      prevGate.set(r.name, r.gate);
    }
    if (r.car.events.glideStart) console.log(race.time.toFixed(1), 'GLIDE', fmt(r));
    if (r.car.events.glideEnd) console.log(race.time.toFixed(1), 'END', r.car.events.glideEnd, fmt(r));
  }
  track.kickRaise.forEach((v, gi) => { maxRaise[gi] = Math.max(maxRaise[gi], v); });
  if (race.state === 'finished' && race.racers.every((r) => r.finished)) break;
}
console.log('max raise', maxRaise.map((v) => v.toFixed(2)).join(','), 'finish', race.racers.map((r) => `${r.name} ${(r.finishMs / 1000).toFixed(1)}`).join(', '));
