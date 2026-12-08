// Critic: every LAYOUT/LANDMARKS place against the dev branch's glide lanes (GLIDE_HALF_WIDTH 8.6, so plain
// footprints need 12.6 m from the line, landmarks over 10 m need 28.6 m, arch posts 8.6 m by check-world and
// 12.6 m by GAMEPLAY 11.4).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { GLIDE_HALF_WIDTH, SCENERY_CLEARANCE } from '/home/user/driftwing-gp/src/world/sceneryLayout';
import { PLACES } from './wwPlaces';
import { sundown, goldspur } from './routes-real';

console.log('GLIDE_HALF_WIDTH', GLIDE_HALF_WIDTH, 'SCENERY_CLEARANCE', SCENERY_CLEARANCE);
for (const [id, t] of [['sundown', new Track(sundown())], ['goldspur', new Track(goldspur())]] as const) {
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const off = (x: number, z: number) => { const tt = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); return Math.hypot(x - (ax + dx * tt), z - (az + dz * tt)); };
    for (const p of PLACES) {
      const c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0);
      let best = Infinity;
      for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
        const lx = (-1 + (2 * i) / 20) * p.hx, lz = (-1 + (2 * j) / 20) * p.hz;
        best = Math.min(best, off(p.x + lx * c + lz * s, p.z - lx * s + lz * c));
      }
      const need = p.overhead ? 8.6 : p.h > 10 ? GLIDE_HALF_WIDTH + 20 : GLIDE_HALF_WIDTH + SCENERY_CLEARANCE;
      if (best < need + 15) console.log(`${id} gate: ${p.name} (${p.group}) edge ${best.toFixed(1)} m from the line; needs ${need.toFixed(1)}${best < need ? '  <-- FAILS' : ''}`);
    }
  }
}
