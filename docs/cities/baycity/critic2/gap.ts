// Critic: the replacement sunset ("Between the Towers"): sunToward for the direction from Lantern's line to a
// point between the towers above mid-span; the towers, cable, deck, far ridge and fog top as seen from the eye;
// and what stands near the sight line in the first 120 m (the promenade's palms and lamps).
import { sunToward } from '/home/user/driftwing-gp/src/render/tod.ts';
const D = 180 / Math.PI, EYE = { x: 47, y: 7.6, z: -605 };
const T = { x: -1640, y: 131.0, z: -1180 };
const dx = T.x - EYE.x, dy = T.y - EYE.y, dz = T.z - EYE.z, L = Math.hypot(dx, dy, dz);
const s = sunToward(dx / L, dy / L, dz / L);
const hz = Math.hypot(dx, dz);
console.log(`target (${T.x}, ${T.y}, ${T.z}): ${(Math.atan2(dy, hz) * D).toFixed(2)} deg up, ${hz.toFixed(0)} m -> hour ${s.hour.toFixed(4)}, sunYaw ${s.yaw.toFixed(4)}`);
for (const y of [125, 131, 137, 143.8]) {
  const q = sunToward(dx / Math.hypot(dx, y - EYE.y, dz), (y - EYE.y) / Math.hypot(dx, y - EYE.y, dz), dz / Math.hypot(dx, y - EYE.y, dz));
  console.log(`  centre at y ${y}: ${(Math.atan2(y - EYE.y, hz) * D).toFixed(2)} deg up -> hour ${q.hour.toFixed(4)}, yaw ${q.yaw.toFixed(4)}`);
}
// the sight line's height above the promenade's palm rows (lateral 23 m either side of the road along z = -605)
const ux = dx / hz, uz = dz / hz, slope = dy / hz;
for (const lat of [13.2, 18, 23, 28]) {
  const d = lat / Math.abs(uz);
  console.log(`  the sight line crosses ${lat} m north of the road ${d.toFixed(0)} m out (x ${(EYE.x + ux * d).toFixed(1)}), ${(EYE.y + slope * d).toFixed(1)} m up`);
}
