// The same AI-pilot lap on Japan's live routes, to calibrate glide.ts's numbers.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { japan } from '/home/user/driftwing-gp/src/cities/japan/index';
for (const mk of Object.values(japan.routes) as any[]) {
  const t: any = new Track(mk());
  const car: any = new Vehicle(CAR_BY_ID.albatross, t);
  car.placeOnRoad(t.startIndex, 0, 0);
  const ai: any = new AIDriver(car, t, { ...PILOT });
  const n = t.closed ? t.n : t.finishIndex - t.startIndex;
  let prog = 0, last = car.index, time = 0, hits = 0, maxS = 0;
  while (prog < n && time < 260) {
    car.clearEvents(); car.step(ai.update(DT, [car], 1)); time += DT;
    const d = t.forward(last, car.index); if (d > 0 && d < 50) prog += d; last = car.index;
    if (car.events.scrape > 1 || car.events.impact > 1) { hits++; maxS = Math.max(maxS, car.events.scrape, car.events.impact); }
  }
  console.log(`${t.def.id}: AI pilot ${prog >= n ? 'finished' : 'did NOT finish'} in ${time.toFixed(1)} s, wall-contact frames ${hits}, worst ${maxS.toFixed(1)}`);
}
