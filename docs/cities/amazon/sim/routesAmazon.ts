// The Amazon city's routes, laid out with a turtle (exact arc radii) over the Amazon terrain.
(globalThis as any).__CITY = 'amazon';
import type { RouteDef, RoutePoint } from './src/world/track';
import { walk, deg, profiled, type Leg } from './lib';

const D = deg;
/** a turn of `a` degrees (negative = left) at radius r */
const T = (r: number, a: number, extra: Partial<Leg> = {}): Leg => ({ len: (Math.abs(a) * Math.PI / 180) * r, r: a < 0 ? -r : r, ...extra });
const S = (len: number, extra: Partial<Leg> = {}): Leg => ({ len, ...extra });

export interface Section { name: string; legs: Leg[] }

export const SPRINT: Section[] = [
  { name: 'A start straight', legs: [S(250)] },
  { name: 'B buttress alley', legs: [S(20), T(60, -62), S(90), T(45, 40), T(40, -58), S(60), T(50, 30), T(45, -40), S(10)] },
  { name: 'C the hollow + caiman crossing', legs: [S(70, { y: 5 }), S(140, { y: 5 })] },
  { name: 'D to the turnstile tree', legs: [T(60, 50), S(110), T(60, -50), T(30, 171, { y: 6 })] },
  { name: 'E canopy stair', legs: [S(300, { y: 33.8 }), T(120, -35, { y: 41 }), S(85, { y: 49.3 })] },
  { name: 'F plateau run', legs: [T(60, -46), S(76), T(95, 90), S(90)] },
  { name: 'G the leap (road round the head)', legs: [S(14, { y: 52.5 }), T(25, -90, { y: 52.5 }), T(40, 90, { y: 53.5 }), S(30, { y: 53.5 }), T(40, 90, { y: 52.5 }), T(25, -90, { y: 52.5 }), S(24, { y: 52.5 })] },
  { name: 'H plateau east', legs: [S(30), T(80, 75), S(112), T(100, -66)] },
  { name: 'I jaguar causeway', legs: [S(10, { y: 51.5 }), S(450, { y: 8 })] },
  { name: 'J the lianas + beach', legs: [S(60), T(60, 81), S(10), T(50, -50), T(50, 75), S(10), T(55, -60), T(55, 45), S(115), T(70, -100), S(200)] },
];

export function sprintWalk() { return walk(92, 560, D(-90), SPRINT.flatMap((s) => s.legs), 15); }

export function sprint(): RouteDef {
  const w = sprintWalk();
  const points = profiled(w.pts.map((p) => ({ x: p.x, z: p.z, ...(p.y !== undefined ? { y: p.y } : {}) })), 50, 0.1);
  return {
    id: 'amazon-canopy', name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'forest', closed: false, points, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
    wingGates: [{ launch: [56, -425], land: [254, -425] }],
    // no barrier on the bridges and the canopy road: falling off means a respawn
    barrierZones: [
      { from: 765, to: 840, kind: 'none' }, // Caiman Crossing (plank bridge, 44 m span, 3 m over the water)
      { from: 1150, to: 1585, kind: 'none' }, // Canopy Stair (trestle, tree platforms, rope spans)
      { from: 2064, to: 2124, kind: 'none' }, // Brink Bridge (38 m, 18 m upstream of the falls' lip)
      { from: 2600, to: 3058, kind: 'none' }, // Jaguar Causeway (ancient stone viaduct down the escarpment)
      { from: 2236, to: 2600, kind: 'stone' }, // mossy ruin walls round the Sun Terrace
    ],
    driftZones: [
      { from: 262, to: 622, name: 'Buttress Alley' },
      { from: 1040, to: 1140, name: 'Turnstile Tree' },
      { from: 3120, to: 3440, name: 'The Lianas' },
    ],
    checkpointSpacing: 330,
    runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
  };
}

// ---------------------------------------------------------------- the circuit
import { LAGOON, FLOOD } from './src/world/amazon';
export const BOARDWALK_Y = 1.8;
/** Round the lagoon's inland side on an ellipse (as routes.ts inletDetour), from heading east on z = zRoad. */
function lagoonDetour(zRoad: number, radX: number, radZ: number, steps: number) {
  const c = LAGOON;
  const a0 = Math.asin(Math.max(-0.9, Math.min(0.9, (c.z - zRoad) / radZ)));
  const pts: RoutePoint[] = [];
  const s0 = Math.PI + a0, s1 = 2 * Math.PI - a0;
  for (let i = 0; i <= steps; i++) { const a = s0 + ((s1 - s0) * i) / steps; pts.push({ x: c.x + radX * Math.cos(a), z: c.z + radZ * Math.sin(a) }); }
  const a = pts[0], b = pts[pts.length - 1];
  return { pts, gate: { launch: [a.x - 14, zRoad] as [number, number], land: [b.x + 24, zRoad] as [number, number] }, west: a.x, east: b.x };
}

export const LOOP_ZROAD = 543; // the bank road's line (Caiman Corner's exit)
export const CIRCUIT: Section[] = [
  { name: 'L1 start straight', legs: [S(160)] },
  { name: 'L2 buttress alley', legs: SPRINT[1].legs.slice(0, 8) },
  { name: 'L3 the hollow', legs: [S(98)] },
  { name: 'L4 creek road', legs: [T(45, -62), S(320), T(150, 25), T(40, -143)] },
];

export function circuitWalk() { return walk(92, 470, D(-90), CIRCUIT.flatMap((s) => s.legs), 15); }

/** The lagoon detour: from heading east on z = LOOP_ZROAD at x = xa, a left, a long right round the
 *  lagoon's inland side and a left back onto the line (an omega); the glide flies the line. */
export const LAGOON_LEGS = (): Leg[] => [T(40, -60), T(70, 120), T(40, -60)];
export const LAGOON_W = 2 * 40 * Math.sin(Math.PI / 3) + 2 * 70 * Math.sin(Math.PI / 3);
export const LAGOON_XA = -235 - LAGOON_W / 2;

export function circuit(): RouteDef {
  const w = circuitWalk();
  const e = w.end;
  const head = w.pts.map((p) => ({ x: p.x, z: p.z }));
  // the bank road: straight east to the lagoon, the omega round it, straight east, then left onto the start straight
  const rest = walk(e.x, e.z, e.h, [S(LAGOON_XA - e.x), ...LAGOON_LEGS(), S(40 - (LAGOON_XA + LAGOON_W)), T(52, -90), S(20)], 15, undefined);
  const xb = LAGOON_XA + LAGOON_W;
  // the boardwalk: the bank road and the omega through the flooded forest ride at a fixed 1.8 m
  const inFlood = (x: number, z: number) => Math.hypot((x - FLOOD.x) / FLOOD.rx, (z - FLOOD.z) / FLOOD.rz) < 1.12;
  const pts = [...head, ...rest.pts.slice(1).map((p) => ({ x: p.x, z: p.z, ...(inFlood(p.x, p.z) ? { y: BOARDWALK_Y } : {}) }))];
  const closePts = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[0].x, p.z - pts[0].z) > 8);
  return {
    id: 'amazon-varzea', name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'forest', closed: true,
    points: profiled(closePts, 50, 0.1), width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
    wingGates: [{ launch: [LAGOON_XA - 14, LOOP_ZROAD], land: [xb + 24, LOOP_ZROAD] }],
    // the Várzea Boardwalk through the flooded forest: open on its straights, railed round the lagoon
    barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
    driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
  };
}

// ---------------------------------------------------------------- ramps and rings (for the gameplay team's kit)
/** Ramps (free-standing, not wing-gate kickers): the lip is `at` m along its route; the ramp rises
 *  parabolically over `len` m to `h` m (so its lip angle is atan(2h/len)), `w` m wide, centred `lat` m
 *  right of the centreline (negative = left). Each lands on a straight before the line brakes
 *  (ramp.ts): the car can't brake in the air. */
export const RAMPS = [
  { route: 'amazon-canopy', name: 'Temple Steps', at: 2680, len: 20, h: 1.6, w: 7, lat: 0, kit: 'stone' },
  { route: 'amazon-canopy', name: 'Beach Launch', at: 3700, len: 14, h: 1.2, w: 6, lat: 0, kit: 'driftwood' },
  { route: 'amazon-varzea', name: 'Root Hop', at: 740, len: 17, h: 1.2, w: 6, lat: 0, kit: 'root' },
];
/** Glowing rings: centre (x, y, z), the heading you fly through them (degrees: 0 = east, -90 = north),
 *  radius (m). Non-solid; they count only for a car in the air. */
export const RINGS = [
  { route: 'amazon-canopy', name: 'Falls Ring', at: [150, 61, -435] as [number, number, number], heading: 0, r: 4.5 },
  { route: 'amazon-canopy', name: 'Beach Ring', at: [1184, 6.5, 365] as [number, number, number], heading: 0, r: 3.5 },
  { route: 'amazon-varzea', name: 'Lily Ring', at: [-235, 7.5, 550] as [number, number, number], heading: 0, r: 4 },
];

if (process.argv[1]?.endsWith('routesAmazon.ts')) {
  let x = 92, z = process.argv[3] === 'loop' ? 470 : 560, h = D(-90), y: number | undefined;
  for (const s of (process.argv[3] === 'loop' ? CIRCUIT : SPRINT)) {
    const h0 = h; let hh = h;
    const w = walk(x, z, h, s.legs, 15, y);
    ({ x, z, h } = w.end); y = w.end.y;
    if (process.argv[2] === 'legs') { let xx = w.pts[0].x, zz = w.pts[0].z; let k = 0; for (const l of s.legs) { const ww = walk(xx, zz, k === 0 ? h0 : hh, [l], 15); xx = ww.end.x; zz = ww.end.z; hh = ww.end.h; k++; console.log('    leg', k, l.len.toFixed(0), l.r ?? 0, '->', xx.toFixed(0), zz.toFixed(0), (hh * 180 / Math.PI).toFixed(0)); } }
    console.log(s.name.padEnd(32), 'end', x.toFixed(0), z.toFixed(0), 'hdg', (h * 180 / Math.PI).toFixed(0), 'y', y?.toFixed(1) ?? '-', 'len', s.legs.reduce((a, l) => a + l.len, 0).toFixed(0));
  }
}
