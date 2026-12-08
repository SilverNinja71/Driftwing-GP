// Critic's check (scratch): when the AI pilot (albatross, Normal skill) reaches CITY.md 5.5's moments.
import { GLIDE, Track } from '/home/user/driftwing-gp/src/world/track';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { build } from './routes';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const t = new Track(build()[0]);
for (const carId of ['albatross', 'puffin']) {
  const c = new Vehicle(CAR_BY_ID[carId], t); c.placeOnRoad(t.startIndex, 0, 0);
  const ai = new AIDriver(c, t, { ...PILOT }); t.kickRaise.fill(0);
  const marks = [220, 502, 584, 686, 1092, 1190, 1306, 1680, 2408, 2808, 3108, 3328, 3712, 3846];
  const seen = new Map<number, string>(); let time = 0, gate = -1, wasG = false;
  while (time < 200 && !(c.index >= t.finishIndex)) {
    if (!c.glideGate) {
      if (gate < 0) t.gates.forEach((g: any, gi: number) => { const a = t.forward(c.index, g.launch) * t.ds; if (gate < 0 && a >= 80 && a <= 170) gate = gi; });
      ai.gateTarget = gate;
      if (gate >= 0) { const g = t.gates[gate]; const ahead = t.forward(c.index, g.launch) * t.ds; const tr = Math.atan2(c.vx, c.vz);
        if (ahead >= 0 && ahead <= 90 && c.speed >= g.minSpeed + 2 && Math.abs(wrap(tr - g.bearing)) <= GLIDE.maxHeadingError - 0.07 && Math.abs(c.lat - g.side * (g.latIn + g.latOut) * 0.5) <= 3) t.kickRaise[gate] = 1;
        const past = t.forward(g.launch, c.index) * t.ds;
        if (t.kickRaise[gate] && past >= 0 && past < 6) { c.startGlide(gate); t.kickRaise[gate] = 0; gate = -1; } else if (past > 12 && past < 200) gate = -1; }
    }
    c.step(ai.update(DT, [c], 1)); time += DT;
    if (wasG && !c.glideGate) seen.set(-1 - seen.size, `land ${time.toFixed(1)}`); wasG = !!c.glideGate;
    if (!c.glideGate) for (const m of marks) if (!seen.has(m) && c.index * t.ds >= m && c.index * t.ds < m + 40) seen.set(m, `${m}:${time.toFixed(1)}s/${c.speed.toFixed(0)}`);
  }
  console.log(carId, [...seen.values()].join('  '), ` finish ${time.toFixed(1)} s`);
}
