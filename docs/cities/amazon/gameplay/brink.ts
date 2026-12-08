// Trace rivals through Brink Bridge (road 2040-2140) to see why they fall.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
const t = new Track(sprint());
(t as any).computeWalls();
for (let s = 2040; s <= 2150; s += 4) {
  const i = Math.round(s / t.ds);
  console.log(`s ${s} i ${i} x ${t.x[i].toFixed(1)} y ${t.y[i].toFixed(1)} z ${t.z[i].toFixed(1)} halfW ${t.halfW[i].toFixed(2)} shoulder ${t.shoulder} line ${t.lineOff[i].toFixed(2)} v ${(t.speed[i] * 3.6).toFixed(0)} km/h bar ${t.barrierAt(i)} edge ${(t as any).edgeAt ? (t as any).edgeAt(i).toFixed(2) : ''}`);
}
