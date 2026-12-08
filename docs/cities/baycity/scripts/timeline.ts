// When the leader (the test pilot in the starter car) reaches each place in the first race and the
// circuit: for "the first 30 seconds". Run: npx --prefix /home/user/driftwing-gp tsx timeline.ts
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint } from './bayRoutes.ts';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
for (const def of [foglineSprint(), lanternCircuit()]) {
  TrackKnobs.on = true;
  const track: any = new TrackBay(def);
  TrackKnobs.on = false;
  const ev: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: def.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
  const race = new Race(ev, track);
  race.addRacer('player', 'You', CAR_BY_ID.puffin, undefined, '#d9342b', null, 5);
  const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
  for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CAR_BY_ID.puffin, undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = true;
  race.player.car.holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const car = race.player.car;
  const marks = Object.entries(def.marks).sort((a, b) => a[1] - b[1]);
  const extra: [string, number][] = def.id === 'fogline'
    ? [['WG1 lip', 112], ['WG1 landing', 444], ['north tower portal', 1027], ['mid-span', 1377], ['south tower portal', 1727], ['WG2 lip', 2212], ['WG2 landing', 2544], ['crest 1', 2580], ['crest 2', 2740], ['crest 3', 2890], ['drawbridge lip', 3468], ['finish', 3726]]
    : [['drawbridge lip', 340], ['canal bridge', 496], ['reservoir lip', 1484], ['reservoir landing', 1814], ['hairpin 1', 2295], ['hairpin 2', 2425], ['hairpin 3', 2545], ['crest 1', 2681], ['crest 2', 2791], ['line', 3205]];
  const todo = [...marks, ...extra].sort((a, b) => a[1] - b[1]);
  const startS = track.closed ? 0 : track.startIndex * track.ds;
  let k = 0, last = 0;
  const lines: string[] = [];
  let lastIdx = car.index;
  let lapS = 0;
  while (race.state !== 'finished' && race.time < 200 && k < todo.length) {
    race.meter = 1;
    race.step(noInput);
    // distance along the road (the circuit wraps once at the line)
    let d = car.index - lastIdx;
    if (track.closed && d < -track.n / 2) d += track.n;
    if (Math.abs(d) < 200) lapS += d * track.ds;
    lastIdx = car.index;
    const s = track.closed ? lapS : car.index * track.ds;
    while (k < todo.length && s >= todo[k][1] - (track.closed ? 0 : 0)) {
      const leader = [...race.racers].sort((a: any, b: any) => a.position - b.position)[0];
      lines.push(`  ${race.time.toFixed(1).padStart(5)} s  ${todo[k][0].padEnd(20)} s=${todo[k][1].toFixed(0).padStart(5)}  ${(car.speed * 3.6).toFixed(0).padStart(3)} km/h  y ${car.y.toFixed(0).padStart(3)}  P${race.player.position} (leader ${leader.name})`);
      k++;
    }
    if (race.time - last > 5) { last = race.time; lines.push(`  ${race.time.toFixed(1).padStart(5)} s  ...                  s=${s.toFixed(0).padStart(5)}  ${(car.speed * 3.6).toFixed(0).padStart(3)} km/h  y ${car.y.toFixed(0).padStart(3)}`); }
  }
  console.log(`\n=== ${def.name}: the test pilot in the Puffin (starter car), proposed pipeline, race starts at s ${startS.toFixed(0)} m (countdown not counted)`);
  console.log(lines.join('\n'));
}
