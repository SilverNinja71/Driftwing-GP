// Rome's gate under the game's own physics: tests/routes.test.ts's two gate tests (the glide
// lands on its wheels; a car sliding wide can't leave through the landing gap), run on Rome's
// routes, plus a lap of the AI pilot on each route (wall hits, respawns, time). Read-only import.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { naturalHeight, inRiver } from '../scripts/romeRegion';
import { ROME_ROUTES } from '../scripts/romeRoutes';

const land: any = { height: naturalHeight, biome: () => 'x', trees: () => 0, noise: () => 0, seaLevel: null, waters: [], waterAt: (x: number, z: number) => (inRiver(x, z) ? 0 : null), fine: () => false, ground: () => {} };
const extra: Record<string, any> = {
  'rome-anello': { width: 13, minY: 2.5, bridgeAbove: 14, barrierZones: [{ from: 1625, to: 2020, kind: 'wood' }, { from: 2585, to: 2765, kind: 'concrete' }] },
  'rome-trionfi': { width: 13, minY: 2.5, bridgeAbove: 14, barrierZones: [{ from: 0, to: 417, kind: 'wood' }, { from: 982, to: 1162, kind: 'concrete' }] },
};
for (const id of ['rome-anello', 'rome-trionfi']) {
  const t: any = new Track({ ...ROME_ROUTES[id](), ...extra[id], city: 'rome', land } as any);
  t.gates.forEach((g: any, gi: number) => {
    // 1. the wings open and the glide lands on its wheels (glideEnd 3 = a rescue)
    for (const v0 of [26, 34, 45]) {
      const car: any = new Vehicle(CAR_BY_ID.albatross, t);
      car.placeOnRoad(g.launch, g.side * (g.latIn + g.latOut) * 0.5, v0);
      car.startGlide(gi);
      const ai: any = new AIDriver(car, t, { ...PILOT, drift: 0 });
      let open = 0, landed = -1, end = 0, maxY = -1e9, minClear = 1e9;
      for (let k = 0; k < 20 / DT && (landed < 0 || k - landed < 1 / DT); k++) {
        const gliding = !!car.glideGate;
        car.step(ai.update(DT, [car], 1));
        if (gliding) {
          open = Math.max(open, car.wingDeploy);
          maxY = Math.max(maxY, car.y);
          minClear = Math.min(minClear, car.y - Math.max(0, t.terrainHeight(car.x, car.z, car.index)));
        }
        if (gliding && !car.glideGate) [landed, end] = [k, car.events.glideEnd];
      }
      console.log(`${id} gate ${gi} at ${v0} m/s: wings ${open}, end ${end} (3 = rescued), landed after ${(landed * DT).toFixed(2)} s, top y ${maxY.toFixed(1)}, lowest clearance ${minClear.toFixed(1)} m, landed at s ${(car.index * t.ds).toFixed(0)}`);
    }
    // 2. a car sliding wide can't leave the road through the landing gap
    const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    const gap = g.gaps[1];
    const car: any = new Vehicle(CAR_BY_ID.albatross, t);
    car.placeOnRoad(Math.round((gap.from + gap.to) / 2), 0, 25);
    car.heading -= gap.side * 0.87;
    car.vx = Math.sin(car.heading) * 25; car.vz = Math.cos(car.heading) * 25;
    let widest = 0;
    for (let k = 0; k < 240; k++) { car.step(idle); widest = Math.max(widest, car.lat * gap.side - t.wallOffset(car.index)); }
    console.log(`${id} gate ${gi}: landing-gap slide went ${widest.toFixed(2)} m past the edge (test needs < 1.5)`);
  });
  // 3. the AI pilot drives a lap (or the sprint) on the road, gate not taken
  const car: any = new Vehicle(CAR_BY_ID.albatross, t);
  car.placeOnRoad(t.startIndex, 0, 0);
  const ai: any = new AIDriver(car, t, { ...PILOT });
  const n = t.closed ? t.n : t.finishIndex - t.startIndex;
  let prog = 0, last = car.index, time = 0, hits = 0, maxScrape = 0, stuck = 0; const hitAt: number[] = [];
  while (prog < n && time < 260) {
    car.clearEvents();
    car.step(ai.update(DT, [car], 1));
    time += DT;
    const d = t.forward ? t.forward(last, car.index) : car.index - last;
    if (d > 0 && d < 50) prog += d;
    last = car.index;
    if (car.events.scrape > 1 || car.events.impact > 1) { hits++; maxScrape = Math.max(maxScrape, car.events.scrape, car.events.impact); if (hits % 60 === 1) hitAt.push(Math.round(car.index * t.ds)); }
    if (Math.hypot(car.vx, car.vz) < 2 && time > 5) stuck++;
  }
  console.log(`${id}: AI pilot ${prog >= n ? 'finished' : 'did NOT finish'} in ${time.toFixed(1)} s, wall-contact frames ${hits}, worst scrape ${maxScrape.toFixed(1)}, slow frames ${stuck}, contact near s ${[...new Set(hitAt)].join(' ')}`);
}
