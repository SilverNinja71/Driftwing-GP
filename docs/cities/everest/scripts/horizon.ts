// What fills the horizon in every direction from four viewpoints: the highest elevation angle along
// each compass bearing (out to 9 km), with the distance and height of the point that sets it.
import { naturalHeight, CLOUD_Y } from './everestTerrain';
const views: [string, number, number, number][] = [
  ['grid (sprint)', 0, 30, 101 + 1.5],
  ['circuit line (base camp)', 197.5, -955, 124 + 1.5],
  ['cave mouth', 172.7, -2878, 291.7 + 1.5],
  ['Roof Col finish', 127.6, -3282.4, 300 + 1.5],
];
for (const [name, x0, z0, y0] of views) {
  console.log(name);
  for (let b = 0; b < 360; b += 45) {
    const r = (b * Math.PI) / 180, dx = Math.sin(r), dz = -Math.cos(r);
    let best = -90, bd = 0, bh = 0;
    for (let d = 20; d <= 9000; d += d < 1000 ? 10 : 30) {
      const h = Math.max(naturalHeight(x0 + dx * d, z0 + dz * d), CLOUD_Y);
      const e = (Math.atan2(h - y0, d) * 180) / Math.PI;
      if (e > best) { best = e; bd = d; bh = h; }
    }
    const what = bh <= CLOUD_Y + 0.1 ? 'cloud sea' : 'terrain';
    console.log(`  ${String(b).padStart(3)} deg: horizon ${best.toFixed(1).padStart(5)} deg, set by ${what} ${Math.round(bh)} m high, ${(bd / 1000).toFixed(2)} km away`);
  }
}
// the Lantern from the grid and from the circuit's west road
import { LANTERN } from './everestTerrain';
for (const [name, x0, z0, y0] of [['grid', 0, 30, 102.5], ['circuit west road (s 1000)', -60.3, -1000, 117], ['Mani Sweep', -60, -600, 110]] as [string, number, number, number][]) {
  const dx = LANTERN.x - x0, dz = LANTERN.z - z0, D = Math.hypot(dx, dz);
  const el = (Math.atan2(LANTERN.y - y0, D) * 180) / Math.PI;
  let block = -90;
  for (let d = 20; d < D - 600; d += 10) {
    const h = Math.max(naturalHeight(x0 + (dx * d) / D, z0 + (dz * d) / D), CLOUD_Y);
    block = Math.max(block, (Math.atan2(h - y0, d) * 180) / Math.PI);
  }
  console.log(`Lantern from ${name}: bearing ${((Math.atan2(dx, -dz) * 180) / Math.PI + 360).toFixed(0) % 360}, ${(D / 1000).toFixed(2)} km, top at ${el.toFixed(1)} deg, foreground ${block.toFixed(1)} deg: ${el > block ? `the top ${Math.round((Math.tan((el * Math.PI) / 180) - Math.tan((Math.max(block, -2) * Math.PI) / 180)) * D)} m in view` : 'hidden'}`);
}
