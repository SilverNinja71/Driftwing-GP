// Critic's check (scratch): one AI rival per route, cleared for every gate the way Race does it
// (assign 80-170 m out, raise the kicker when speed >= minSpeed + 2, angle and lane are right in
// the last 90 m), compared with Lake Kagami's two routes on the same harness.
import { GLIDE, Track } from '/home/user/driftwing-gp/src/world/track';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { thousandGates, mirrorLake } from '/home/user/driftwing-gp/src/cities/japan/routes';
import { build } from './routes';
const f0 = (v: number) => v.toFixed(0), f1 = (v: number) => v.toFixed(1);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function run(t: any, carId: string, useGates: boolean) {
  const c = new Vehicle(CAR_BY_ID[carId], t);
  c.placeOnRoad(t.startIndex, 0, 0);
  const ai = new AIDriver(c, t, { ...PILOT });
  const ds = t.ds;
  let time = 0, prog = 0, impactFrames = 0, hard = 0, wasGliding = false, done = false;
  const bins = new Map<number, number>();
  const log: string[] = [];
  const goal = t.closed ? t.n : t.finishIndex - t.startIndex;
  const minV: [number, number] = [999, 0];
  let gate = -1;
  t.kickRaise.fill(0);
  while (time < 300 && !done) {
    // the race's rival gate logic, simplified
    if (useGates && !c.glideGate) {
      if (gate < 0) t.gates.forEach((g: any, gi: number) => { const a = t.forward(c.index, g.launch) * ds; if (gate < 0 && a >= 80 && a <= 170) gate = gi; });
      ai.gateTarget = gate;
      if (gate >= 0) {
        const g = t.gates[gate];
        const ahead = t.forward(c.index, g.launch) * ds;
        const travel = Math.atan2(c.vx, c.vz);
        const wants = ahead >= 0 && ahead <= 90 && c.speed >= g.minSpeed + 2 && Math.abs(wrap(travel - g.bearing)) <= GLIDE.maxHeadingError - 0.07 && Math.abs(c.lat - g.side * (g.latIn + g.latOut) * 0.5) <= 3;
        if (wants && !t.kickRaise[gate]) { t.kickRaise[gate] = 1; log.push(`g${gate} raised at ${f0(ahead)} m, ${f1(c.speed)} m/s`); }
        const past = t.forward(g.launch, c.index) * ds;
        if (t.kickRaise[gate] && past >= 0 && past < 6) { log.push(`g${gate} glide at ${f1(c.speed)} m/s`); c.startGlide(gate); t.kickRaise[gate] = 0; gate = -1; }
        else if (past > 12 && past < 200) { log.push(`g${gate} MISSED (${f1(c.speed)} m/s at lip+${f0(past)})`); gate = -1; }
      }
    }
    c.step(ai.update(DT, [c], 1));
    time += DT;
    if (wasGliding && !c.glideGate) log.push(`landed ${['', 'clean', 'rough', 'RESCUED'][c.events.glideEnd]} vy ${f1(c.events.landed)}`);
    wasGliding = !!c.glideGate;
    if (!c.glideGate) {
      const f = t.forward(t.startIndex, c.index);
      if (f > prog && f - prog < 260) prog = f;
      if (t.closed ? prog > goal * 0.9 && f < 20 : c.index >= t.finishIndex) done = true;
      if (time > 5 && c.speed < minV[0]) { minV[0] = c.speed; minV[1] = c.index * ds; }
    }
    if (c.events.impact > 3) { impactFrames++; hard = Math.max(hard, c.events.impact); const b = Math.floor((c.index * ds) / 100) * 100; bins.set(b, (bins.get(b) ?? 0) + 1); }
  }
  const top = [...bins.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s, k]) => `${s}:${k}`).join(' ');
  console.log(`  ${carId.padEnd(9)} ${useGates ? 'gates' : 'road '} ${done ? '' : 'DNF '}${f1(time)} s, min ${f1(minV[0])} m/s at s ${f0(minV[1])}, wall frames>3 m/s ${impactFrames} (hardest ${f1(hard)}; worst 100 m bins ${top}) ${log.slice(0, 12).join('; ')}`);
}
const routes: [string, any][] = [['japan-gates', thousandGates()], ['japan-lake', mirrorLake()], ...build().map((d: any) => [d.id, d] as [string, any])];
for (const [id, def] of routes) {
  const t = new Track(def);
  console.log(`== ${id} (${f0(t.closed ? t.n * t.ds : (t.finishIndex - t.startIndex) * t.ds)} m)`);
  for (const car of ['albatross', 'puffin']) for (const g of [false, true]) run(t, car, g);
}
