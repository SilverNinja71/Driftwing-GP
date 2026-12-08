// Scratch: where the summit sits in the chase camera's frame during the Sky Gate glide (camera.ts formulas:
// glide dist ×1.75, height +1.6, fov kick +9, look-at root + lookUp, look-ahead 3.5 + min(v,60)·0.03).
import { tracks } from '../scripts/place';
import { glideShape } from '../scripts/track';
const T: any = tracks.windhorse; const g = T.gates[1];
const SUMMIT = { x: -80, y: 1200, z: -6000 };
const views = [{ name: 'chase near', dist: 5.4, height: 1.75, lookUp: 1.05, lookAhead: 3.5, fov: 60 }, { name: 'chase far', dist: 8.2, height: 2.6, lookUp: 1.1, lookAhead: 4.5, fov: 56 }];
const v = 33.9; // m/s, 122 km/h at the lip
for (const boost of [0, 6]) for (const s of views) for (const t of [0.05, 0.25, 0.5, 0.75]) {
  const x = g.start[0] + (g.target[0] - g.start[0]) * t, z = g.start[2] + (g.target[2] - g.start[2]) * t;
  const y = g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t);
  const fx = Math.sin(g.bearing), fz = Math.cos(g.bearing);           // game yaw convention: atan2(vx, vz)
  const dist = s.dist * 1.75 + Math.min(v, 80) * 0.012, h = s.height + 1.6;
  const cx = x - fx * dist, cz = z - fz * dist, cy = y + h;
  const ahead = s.lookAhead + Math.min(v, 60) * 0.03;
  const lx = x + fx * ahead, lz = z + fz * ahead, ly = y + s.lookUp;
  const pitch = Math.atan2(ly - cy, Math.hypot(lx - cx, lz - cz)) * 180 / Math.PI;
  const vfov = s.fov + Math.min(v, 90) * 0.15 + 9 + boost;
  const dx = SUMMIT.x - cx, dz = SUMMIT.z - cz, dy = SUMMIT.y - cy;
  const el = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
  const yawCam = Math.atan2(fx, fz), yawS = Math.atan2(dx, dz);
  let rel = (yawS - yawCam) * 180 / Math.PI; rel = ((rel + 540) % 360) - 180;
  const top = pitch + vfov / 2;
  const hfov = 2 * Math.atan(Math.tan(vfov * Math.PI / 360) * 16 / 9) * 180 / Math.PI;
  // screen position: fraction from the bottom (0) to the top (1), and from the left (0) to the right (1), 16:9
  const ty = 0.5 + 0.5 * Math.tan((el - pitch) * Math.PI / 180) / Math.tan(vfov * Math.PI / 360);
  const tx = 0.5 + 0.5 * Math.tan(-rel * Math.PI / 180) / Math.tan(hfov * Math.PI / 360);
  console.log(`${boost ? 'boost ' : ''}${s.name.padEnd(10)} t ${t.toFixed(2)}: pitch ${pitch.toFixed(1)}°, vfov ${vfov.toFixed(1)}°, frame top ${top.toFixed(1)}° | summit el ${el.toFixed(1)}°, ${Math.abs(rel).toFixed(1)}° ${rel < 0 ? 'right' : 'left'} | on screen x ${(tx * 100).toFixed(0)} %, y ${(ty * 100).toFixed(0)} % up`);
}
