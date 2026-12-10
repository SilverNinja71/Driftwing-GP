// The Sundown Mesas routes (CITY.md §6): Sundown Run, the hero sprint from Goldspur to the Sundown
// Flats, and Goldspur Loop, the town circuit. Ported from docs/cities/wildwest/scripts/wwRoutes.ts:
// arc(), profiled(), T(), the constants and both point lists are verbatim; the RouteDef fields are
// §6.2-6.3's, and P8's ramps, rings and crowds are spread in from placements.ts (§6.5).

import { naturalHeight } from './terrain';
import { land } from './land';
import { PLACEMENTS } from './placements';
import type { RouteDef, RoutePoint } from '../../world/track';

// ---------------------------------------------------------------- named spans (road metres, s)

/** Last Chance Tunnel: a timber gallery in a cut (D3), walled by the default wood rail (D4). */
export const TUNNEL = { from: 1758, to: 1966, name: 'Last Chance Tunnel' };
/** The sprint's drift zone, from the first bend to the mine yard's gate. */
export const PROSPECTORS_BENDS = { from: 1114, to: 1634 };
/** The loop's drift zone, past Boot Hill (D34). */
export const HILLSIDE_BENDS = { from: 1247, to: 1457 };
/** Narrows Bridge: deck 153.4 -> 150.4 m along z -670, x -1613.8 to -1681.8. */
export const NARROWS = { from: 2226, to: 2296 };
export const ARCH_S = 2556;
export const WASHOUT_S = 870;
export const TRAMWAY_S = 1690;

/**
 * Where a car could fall off an edge (GAMEPLAY 3.1, CITY.md §6.2-6.3): the wing gates' wall gaps.
 * The engine makes each gap from the gate itself; today all four stay walled, because the lip gaps
 * carry the holographic barrier (solid while the gate is shut) and the landing gaps carry `land`
 * walls (solid to any car on the ground). Nothing in this city opens them: they wait for the lead's
 * wall-gap/fall engine change and G3's fall trigger and respawn rule, at the gameplay merge. The rest of
 * the route keeps the collision walls at the wall line everywhere, barrier or not.
 */
export const DANGER_SPANS: { route: string; from: number; to: number; side: 'left' | 'right'; what: string }[] = [
  { route: 'wildwest-sundown', from: 2062, to: 2108, side: 'left', what: 'the Sundown Leap lip: 42 m of bench, then the gorge, 86 m down to the river' },
  { route: 'wildwest-sundown', from: 2406, to: 2492, side: 'left', what: 'the Sundown Leap landing: the west rim\'s edge' },
  { route: 'wildwest-goldspur', from: 936, to: 969, side: 'right', what: 'the gully gate lip: the gully\'s sandy floor, 12 m down' },
  { route: 'wildwest-goldspur', from: 1207, to: 1261, side: 'right', what: 'the gully gate landing: the gully' },
];

/** Points on a circle round (cx, cz) of radius r, from angle a0 to a1 (rad, x = cos, z = sin),
 *  `steps` segments; the first point is left out when skipFirst (it joins the previous piece). */
export function arc(cx: number, cz: number, r: number, a0: number, a1: number, steps: number, skipFirst = false): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (let k = skipFirst ? 1 : 0; k <= steps; k++) {
    const a = a0 + ((a1 - a0) * k) / steps;
    out.push({ x: +(cx + r * Math.cos(a)).toFixed(1), z: +(cz + r * Math.sin(a)).toFixed(1) });
  }
  return out;
}

/** The game's profiled() (routes.ts) against this region's ground: heights for the control points
 *  from the ground smoothed along the road (plus or minus `window` m), the grade held under maxGrade.
 *  Points that already have y keep it. */
export function profiled(points: RoutePoint[], window = 60, maxGrade = 0.09): RoutePoint[] {
  const step = 4;
  const hs: number[] = [];
  const at: number[] = [0];
  const fixed: (number | undefined)[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) {
      hs.push(naturalHeight(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n));
      fixed.push(k === 0 ? a.y : undefined);
    }
    at.push(hs.length);
  }
  const last = points[points.length - 1];
  hs.push(naturalHeight(last.x, last.z));
  fixed.push(last.y);
  // fixed heights (tunnels, bridges) pull the profile: they replace the ground at their samples
  // and the samples between two fixed ones are interpolated, so a tunnel does not climb the hill
  const fIdx = fixed.map((f, i) => (f !== undefined ? i : -1)).filter((i) => i >= 0);
  for (let k = 1; k < fIdx.length; k++) {
    const a = fIdx[k - 1], b = fIdx[k];
    const pa = points[at.indexOf(a)], pb = points[at.indexOf(b)];
    if (pa?.y === undefined || pb?.y === undefined) continue;
    if ((pa as RoutePoint & { tunnel?: boolean }).tunnel && (pb as RoutePoint & { tunnel?: boolean }).tunnel) {
      for (let i = a; i <= b; i++) hs[i] = pa.y + ((pb.y - pa.y) * (i - a)) / (b - a);
    }
  }
  for (const i of fIdx) hs[i] = fixed[i]!;
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    if (fixed[i] !== undefined) return hs[i];
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j < 0 || j >= hs.length) continue;
      const wt = 1 - Math.abs(k) / (w + 1);
      sum += hs[j] * wt;
      cnt += wt;
    }
    return sum / cnt;
  });
  const lim = maxGrade * step;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < sm.length; i++) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = sm.length - 2; i >= 0; i--) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return points.map((p, i) => ({ x: p.x, z: p.z, y: p.y ?? +sm[at[i]].toFixed(2) }));
}

const T = (p: RoutePoint): RoutePoint & { tunnel: boolean } => ({ ...p, tunnel: true });

// ---------------------------------------------------------------- Sundown Run (sprint)

export const LEAP_Z = -560; // the line the Sundown Leap flies along, due west
export const E_LEG = -1586; // the Ledge: the east rim road, heading north
export const W_LEG = -1716; // the west rim road, heading south
export const BRIDGE_Z = -670; // Narrows Bridge
const R_TURN = 28; // where the Ledge and the west rim road leave and rejoin the leap line
const R_BRIDGE = 26; // the corners onto and off Narrows Bridge
/** the Last Chance Tunnel's portals, east and west (the checker turns them into route distances) */
export const PORTALS: [number, number][] = [[-1242, -563], [-1466, -560]];
/** Prospector's Bends: the drift zone runs from the first bend to the mine yard's gate */
export const BENDS: [number, number][] = [[-660, -470], [-1112, -585]];

export function sundownRun(): RouteDef {
  const pts: RoutePoint[] = [
    // Goldspur Main Street, heading north: the grid in front of the Gilded Spur saloon
    { x: 0, z: 76 }, { x: 0, z: 40 }, { x: 0, z: -20 }, { x: 0, z: -80 },
    // Depot Corner: left at the depot, the water tower straight ahead
    ...arc(-32, -125, 32, 0, -Math.PI / 2, 4),
    // the Rail Run: west, the railway on the right, the stockyards on the left
    { x: -85, z: -159 }, { x: -170, z: -162 }, { x: -260, z: -164 }, { x: -350, z: -166 }, { x: -440, z: -169 }, { x: -520, z: -172 },
    // Wash Turn: right, down into Long Wash
    ...arc(-560, -217, 45, Math.PI / 2, Math.PI, 4, true),
    // up the arroyo's floor, under the Washout Trestle (the railway overhead at z = -235)
    { x: -606, z: -265 }, { x: -608, z: -310 }, { x: -614, z: -355 },
    // the Slickrock Ramp: a sandstone ledge across the floor (left lane), heading NNW
    { x: -625, z: -400 }, { x: -640, z: -440 },
    // Prospector's Bends: out of the wash and up the fan in linked bends (drift zone)
    { x: -672, z: -476 }, { x: -720, z: -492 }, { x: -770, z: -485 }, { x: -820, z: -470 }, { x: -872, z: -478 },
    { x: -912, z: -508 }, { x: -936, z: -552 }, { x: -968, z: -590 }, { x: -1015, z: -606 }, { x: -1065, z: -600 },
    { x: -1110, z: -585 },
    // the Last Chance Mine yard: headframe right, stamp mill left, under the ore tramway
    { x: -1150, z: -575 }, { x: -1195, z: -568 },
    // Last Chance Tunnel through the Reef
    T({ x: -1240, z: -563, y: 158.5 }), T({ x: -1300, z: -561, y: 157.6 }), T({ x: -1360, z: -560, y: 156.7 }),
    T({ x: -1420, z: -560, y: 155.8 }), T({ x: -1470, z: -560, y: 155.0 }),
    // out onto the east bench, straight at the sun: the kicker is in the left lane
    { x: -1505, z: LEAP_Z }, { x: E_LEG + R_TURN, z: LEAP_Z },
    // the ground route: the Ledge, north along the rim (no rail on the drop)
    ...arc(E_LEG + R_TURN, LEAP_Z - R_TURN, R_TURN, Math.PI / 2, Math.PI, 3, true),
    { x: E_LEG, z: -616 },
    // Narrows Bridge: west across the slot
    ...arc(E_LEG - R_BRIDGE, BRIDGE_Z + R_BRIDGE, R_BRIDGE, 0, -Math.PI / 2, 3, true),
    { x: -1630, z: BRIDGE_Z, y: 152.2 }, { x: -1651, z: BRIDGE_Z, y: 151.8 }, { x: -1672, z: BRIDGE_Z, y: 151.4 },
    ...arc(W_LEG + R_BRIDGE, BRIDGE_Z + R_BRIDGE, R_BRIDGE, -Math.PI / 2, -Math.PI, 3),
    // the west rim road, south
    { x: W_LEG, z: -616 },
    ...arc(W_LEG - R_TURN, LEAP_Z - R_TURN, R_TURN, 0, Math.PI / 2, 3),
    // the landing straight, through Sundown Arch
    { x: -1790, z: LEAP_Z }, { x: -1860, z: LEAP_Z }, { x: -1930, z: -562 },
    // Sundown Grade: sweeping esses down the west bench, the sun swinging from one pillar of the
    // windscreen to the other
    { x: -2000, z: -572 }, { x: -2070, z: -600 }, { x: -2140, z: -622 }, { x: -2210, z: -618 }, { x: -2280, z: -592 },
    { x: -2350, z: -562 }, { x: -2420, z: -541 }, { x: -2490, z: -539 }, { x: -2560, z: -560 }, { x: -2630, z: -592 },
    { x: -2700, z: -610 }, { x: -2770, z: -600 }, { x: -2840, z: -574 }, { x: -2910, z: -557 },
    // the Lake Road: dead straight across the Sundown Flats to the line
    { x: -2990, z: -552 }, { x: -3070, z: -551 }, { x: -3150, z: -551 }, { x: -3230, z: -551 }, { x: -3262, z: -551 },
  ];
  const def: RouteDef = {
    id: 'wildwest-sundown', name: 'Sundown Run', area: 'Goldspur to the Sundown Flats', city: 'wildwest', land, theme: 'mesas',
    closed: false,
    points: profiled(pts, 50, 0.088), width: 13, barrier: 'wood', // 'wood': post-and-rail, weathered timber
    barrierZones: [
      { from: 0, to: 205, kind: 'none' }, // Main Street and Depot Corner: boardwalks and hitching rails, no barrier
      { from: 780, to: 1050, kind: 'none' }, // the arroyo floor: its cutbanks are the edge
      { from: 1050, to: 1640, kind: 'stone' }, // Prospector's Bends: low red dry-stone walls
      // no zone at 1758-1966: the default wood rail lines Last Chance Tunnel's gallery (D4)
      { from: 2062, to: 2210, kind: 'none' }, // the leap and the Ledge
      { from: 2210, to: 2312, kind: 'wood' }, // Narrows Bridge: a rail in front of the truss's posts (D5)
      { from: 2312, to: 2700, kind: 'none' }, // the west rim and the arch
      { from: 3700, to: 4006, kind: 'none' }, // the Sundown Flats: marker posts only
    ],
    wingGates: [{ launch: [E_LEG + R_TURN + 4, LEAP_Z], land: [-1785, LEAP_Z], rivals: { gap: 3 } }], // G1: rivals may take the gate 3 s apart
    fall: { hold: 1 }, // Stage 0: a car must stay low 1 s before it counts as fallen
    checkpointSpacing: 330, minY: 100, bridgeAbove: 9, // no startWing (D37)
    driftZones: [{ from: PROSPECTORS_BENDS.from, to: PROSPECTORS_BENDS.to, name: "Prospector's Bends" }],
    runoff: { stopAt: 480, barrier: 'none', legs: [
      { len: 140, curv: 0, grade: 0 }, { len: 200, curv: -0.5, grade: 0 }, { len: 160, curv: -1, grade: 0 }, { len: 120, curv: -0.3, grade: 0 },
    ] },
    closure: { style: 'trestle', extras: ['heap'] },
    dressedSpans: [{ from: NARROWS.from, to: NARROWS.to, dress: 'narrows' }], // D5: the truss carries the deck
  };
  return { ...def, ...PLACEMENTS[def.id] };
}

// ---------------------------------------------------------------- Goldspur Loop (circuit)

export const BOOT_HILL: [number, number][] = [[-108, 214], [56, 200]];

export function goldspurLoop(): RouteDef {
  const pts: RoutePoint[] = [
    // the line on Main Street, heading north (the same spot as Sundown Run's)
    { x: 0, z: 40 }, { x: 0, z: -20 }, { x: 0, z: -80 },
    ...arc(-32, -125, 32, 0, -Math.PI / 2, 4),
    { x: -85, z: -159 }, { x: -170, z: -162 }, { x: -260, z: -164 },
    // Stockyard Turn: left, south between the pens
    ...arc(-300, -126, 38, -Math.PI / 2, -Math.PI, 4),
    // the Chute Straight: the Cattle Chute ramp in the right lane
    { x: -342, z: -60 }, { x: -346, z: 20 }, { x: -350, z: 100 }, { x: -352, z: 160 },
    // Gully Corner: left, east along the south edge of town
    ...arc(-310, 172, 42, Math.PI, Math.PI / 2, 4, true),
    // Rattlesnake Gully: the road swings round its head while the gate flies straight across
    { x: -268, z: 212 }, { x: -250, z: 196 }, { x: -241, z: 170 }, { x: -233, z: 140 }, { x: -216, z: 112 },
    { x: -190, z: 103 }, { x: -166, z: 113 }, { x: -155, z: 140 }, { x: -148, z: 170 }, { x: -138, z: 198 }, { x: -118, z: 213 },
    // Hillside Bends (D34): past Boot Hill's knoll (drift zone)
    { x: -88, z: 218 }, { x: -55, z: 234 }, { x: -18, z: 250 }, { x: 20, z: 252 },
    // Church Corner: left, back into Main Street
    ...arc(20, 212, 40, Math.PI / 2, 0, 4, true),
    { x: 60, z: 188 }, { x: 52, z: 158 }, { x: 32, z: 128 }, { x: 10, z: 103 }, { x: 0, z: 76 },
  ];
  const def: RouteDef = {
    id: 'wildwest-goldspur', name: 'Goldspur Loop', area: 'Goldspur town', city: 'wildwest', land, theme: 'goldspur',
    closed: true,
    points: profiled(pts, 40, 0.08), width: 13, barrier: 'wood',
    barrierZones: [
      { from: 0, to: 140, kind: 'none' }, // Main Street
      { from: 830, to: 1250, kind: 'stone' }, // round Rattlesnake Gully's head
      { from: 1460, to: 1636, kind: 'none' }, // Church Corner's green and Main Street
    ],
    wingGates: [{ launch: [-262, 216], land: [-102, 216], rivals: { gap: 3 } }], // G1
    fall: { hold: 1 },
    checkpointSpacing: 280, minY: 100,
    driftZones: [{ from: HILLSIDE_BENDS.from, to: HILLSIDE_BENDS.to, name: 'Hillside Bends' }],
  };
  return { ...def, ...PLACEMENTS[def.id] };
}

// ---------------------------------------------------------------- the registry

export const ROUTES: Record<string, () => RouteDef> = {
  'wildwest-sundown': () => sundownRun(),
  'wildwest-goldspur': () => goldspurLoop(),
};
export const ROUTE_ORDER = ['wildwest-sundown', 'wildwest-goldspur'];
