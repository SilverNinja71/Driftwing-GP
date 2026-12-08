// Through the Eye, checked: can the circuit's chase eye see through the south tower's oculus at all, and where
// can the sun go down instead? Uses the repo's sunToward (read only) and the city's bayHeight.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx eye.ts
import { sunToward } from '/home/user/driftwing-gp/src/render/tod.ts';
import { bayHeight } from '../scripts/bayRegion.ts';

const D = 180 / Math.PI;
const EYE = { x: 47, y: 7.6, z: -605 };
const BX = -1640, SOUTH = -830, NORTH = -1530, MID = -1180;
const SADDLE = 153.8, CABLE_MID = 68.0, DECK_MID = 56.0, OCULUS = { y: 145.6, r: 4.3 };
const SUN_R = Math.acos(0.99965) * D; // the sky shader's disc radius (uSunSize)

const bearing = (x: number, z: number) => { // compass bearing from the eye: 270 = west (-x), 360 = north (-z)
  const b = Math.atan2(-(x - EYE.x), -(z - EYE.z)) * D; // atan2(west, north)
  return (360 - b + 360) % 360;
};
const elev = (x: number, y: number, z: number) => Math.atan2(y - EYE.y, Math.hypot(x - EYE.x, z - EYE.z)) * D;
const dist = (x: number, z: number) => Math.hypot(x - EYE.x, z - EYE.z);

// 1. the oculus: a round hole along the bridge (its axis runs north-south, z) through the crown beam
const dx = BX - EYE.x, dz = SOUTH - EYE.z;
const offAxis = Math.abs(Math.atan2(Math.abs(dx), Math.abs(dz))) * D; // angle between the sight line and the z axis
console.log(`south tower's oculus: ${dist(BX, SOUTH).toFixed(0)} m away at bearing ${bearing(BX, SOUTH).toFixed(1)}, ${elev(BX, OCULUS.y, SOUTH).toFixed(2)} deg up`);
console.log(`  the sight line is ${offAxis.toFixed(1)} deg off the oculus's axis (it looks along the crown beam, not through it)`);
for (const depth of [1.2, 3.0, 4.0]) {
  const open = Math.max(0, 2 * OCULUS.r - depth * Math.tan(offAxis / D)) / (2 * OCULUS.r);
  console.log(`  beam ${depth} m deep along the bridge: the hole shows ${(open * 100).toFixed(0)} % open`);
}
// where on the map the oculus reads open (at least half) for a 3 m beam: within this angle of north or south
const maxOff = Math.atan((OCULUS.r) / 3.0) * D;
console.log(`  a 3 m beam shows at least half the hole only within ${maxOff.toFixed(0)} deg of the bridge's axis`);

// 2. the bridge in elevation from the eye, and the terrain behind it on the same bearings
const pts: [string, number, number, number][] = [
  ['south tower top', BX, SADDLE, SOUTH], ['north tower top', BX, SADDLE, NORTH],
  ['cable at mid-span', BX, CABLE_MID, MID], ['deck at mid-span', BX, DECK_MID, MID],
];
for (const [n, x, y, z] of pts) console.log(`${n.padEnd(18)} bearing ${bearing(x, z).toFixed(1)}, ${elev(x, y, z).toFixed(2)} deg up, ${dist(x, z).toFixed(0)} m`);
console.log(`the sun's disc: ${(2 * SUN_R).toFixed(2)} deg across`);
function horizon(b: number) { // highest terrain (deg) on bearing b out to 12 km, and where
  let best = -90, at = 0;
  const rad = b / D;
  for (let d = 50; d < 12000; d += 10) {
    const x = EYE.x - Math.sin(-rad) * d * -1, z = EYE.z - Math.cos(rad) * d; // north = -z, east = +x
    const xx = EYE.x + Math.sin(rad) * d;
    const e = Math.atan2(bayHeight(xx, z) - EYE.y, d) * D;
    if (e > best) { best = e; at = d; }
    void x;
  }
  return { best, at };
}
for (const b of [272, 277.6, 282, 286, 288.8, 292, 296, 298.7, 302]) {
  const h = horizon(b);
  console.log(`  terrain on bearing ${b.toFixed(1)}: highest ${h.best.toFixed(2)} deg up, ${h.at} m out`);
}

// 3. the sun at candidate targets (sunToward takes a direction from the eye)
function solve(label: string, b: number, e: number) {
  const r = b / D, ce = Math.cos(e / D);
  const x = Math.sin(r) * ce, z = -Math.cos(r) * ce, y = Math.sin(e / D);
  const s = sunToward(x, y, z);
  console.log(`${label}: bearing ${b.toFixed(2)}, ${e.toFixed(2)} deg up -> hour ${s.hour.toFixed(3)}, sunYaw ${s.yaw.toFixed(3)}`);
  return s;
}
solve('the original eye (the oculus centre)', bearing(BX, SOUTH), elev(BX, OCULUS.y, SOUTH));
const bMid = bearing(BX, MID), eCable = elev(BX, CABLE_MID, MID);
const cradle = solve('the sun resting on the cables at mid-span (lower limb on the cable)', bMid, eCable + SUN_R);
solve('  ... half a minute of sky earlier (disc 0.5 deg higher)', bMid, eCable + SUN_R + 0.5);
solve('the sun on the deck at mid-span (centre on the deck)', bMid, elev(BX, DECK_MID, MID));
// how fast the sun sinks near the target, in sky-clock seconds per degree
{
  const h0 = cradle.hour, dh = 0.01;
  const sunAt = (h: number) => { const dayT = (h - 6.2) / 12.9; return Math.asin(0.95 * Math.sin(Math.PI * dayT)) * D; };
  console.log(`the sun sinks ${((sunAt(h0 - dh) - sunAt(h0)) / (dh * 3600)).toFixed(4)} deg per sky second at ${h0.toFixed(3)} h`);
}
