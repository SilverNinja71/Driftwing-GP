// Rome's routes, in the RouteDef format of src/world/track.ts.
// x east, z south (m); the origin is the fountain at the centre of Piazza Venezia's hairpin.

import type { RouteDef, RoutePoint, WingGateDef } from './romeTrack';

/** Via dei Fori Imperiali and Via Labicana: one straight line from Piazza Venezia past the
 *  Colosseum's intact north face. P0 is its start, U its direction (bearing 115 degrees). */
export const P0: [number, number] = [95, 85];
const ang = (115 * Math.PI) / 180;
export const U: [number, number] = [Math.sin(ang), -Math.cos(ang)];
/** to the right of U (towards the Colosseum) */
export const R: [number, number] = [-U[1], U[0]];
/** a point s metres along the line and o metres to its right */
export const L = (s: number, o = 0): RoutePoint => ({ x: P0[0] + U[0] * s + R[0] * o, z: P0[1] + U[1] * s + R[1] * o });

/** The Colosseum: 188 x 156 m, 48 m tall, its long axis along the line, 105 m right of it. */
export const COLOSSEUM = { s: 566, o: 105, a: 94.5, b: 78, h: 48 };
export const colosseumCentre = () => L(COLOSSEUM.s, COLOSSEUM.o);

/** half a circle of radius r round (cx, cz) from angle a0 through a0 + span, in k steps */
export const arc = (cx: number, cz: number, r: number, a0: number, span: number, k = 4): RoutePoint[] =>
  Array.from({ length: k + 1 }, (_, i) => ({ x: cx + r * Math.cos(a0 + (span * i) / k), z: cz + r * Math.sin(a0 + (span * i) / k) }));

/** A path in the line's own frame (s along it, o to its right) from straights and arcs: each step
 *  is [length, radius] (radius 0 for a straight; negative turns left). Points every `every` m. */
export function turtle(s0: number, o0: number, steps: [number, number][], every = 22): { pts: RoutePoint[]; end: [number, number] } {
  let s = s0, o = o0, h = 0;
  const pts: RoutePoint[] = [];
  for (const [len, rad] of steps) {
    const k = Math.max(1, Math.round(len / every));
    for (let i = 0; i < k; i++) {
      const d = len / k;
      if (rad === 0) { s += Math.cos(h) * d; o += Math.sin(h) * d; }
      else {
        const dh = d / rad;
        // exact arc step: chord at the mid heading
        const c = 2 * Math.abs(rad) * Math.sin(Math.abs(dh) / 2);
        s += Math.cos(h + dh / 2) * c; o += Math.sin(h + dh / 2) * c; h += dh;
      }
      pts.push(L(s, o));
    }
  }
  return { pts, end: [s, o] };
}

export const LIP_S = 474; // the kicker's lip, level with the Colosseum's west end
/** the Oppian loop: left off the line, round the Colle Oppio, left back onto it */
const deg = Math.PI / 180;
export const OPPIAN_LOOP: [number, number][] = [[10, 0], [46 * 64 * deg, -46], [16, 0], [44 * 128 * deg, 44], [16, 0], [46 * 64 * deg, -46]];
export const LOOP_END = turtle(LIP_S, 0, OPPIAN_LOOP).end[0];
export const LAND_S = LOOP_END + 24; // the landing on Via Labicana, 24 m after the road is back on the line
/** from the landing: 16 m straight, the carousel (180 degrees right, radius 112) round the
 *  Colosseum's east end, 151 m west along its south side, then left at the Arch of Constantine */
export const CAROUSEL: [number, number][] = [[16, 0], [Math.PI * 112, 112], [LAND_S + 16 - 549, 0], [40 * 115 * deg, -40]];

/** the Circus Maximus: its axis (the old chariot track's centre) and the road along its north side */
export const CIRCUS = { x: 186, z: 760, rot: 0.49, half: 250, roadOff: 20 };
const cdir: [number, number] = [Math.cos(CIRCUS.rot), Math.sin(CIRCUS.rot)];
const cnorth: [number, number] = [cdir[1], -cdir[0]];
/** a point t metres along the Circus axis (east positive), o metres north of it */
export const C = (t: number, o = CIRCUS.roadOff): RoutePoint =>
  ({ x: CIRCUS.x + cdir[0] * t + cnorth[0] * o, z: CIRCUS.z + cdir[1] * t + cnorth[1] * o });

const withY = (y: number, pts: RoutePoint[]) => pts.map((p) => ({ ...p, y }));

/** The lap's control points, as named stretches (the sprint reuses them). */
function lap() {
  // Piazza Venezia: a hairpin round the fountain (radius 32), then away past the Vittoriano.
  const hair = withY(15.5, arc(0, 0, 32, Math.PI, Math.PI, 6)); // west leg (heading north) round to the east leg
  // Porta Capena: a 120 degree right off Via di San Gregorio into the Circus (radius 32)
  const capena = withY(11.5, arc(408, 819.7, 32, 0, (2 * Math.PI) / 3, 4));
  const carousel = turtle(LAND_S, 0, CAROUSEL, 24);
  const fori: RoutePoint[] = [
    // --- start line on Via dei Fori Imperiali, the Colosseum at the end of the avenue
    L(60), L(140), L(220), L(300), L(380), L(440), L(LIP_S),
    // --- the Oppian loop: up round the Colle Oppio while the glide follows the Colosseum's face
    ...turtle(LIP_S, 0, OPPIAN_LOOP).pts, L(LAND_S, 0),
    // --- the Colosseum carousel: one 180 degree right-hand sweeper (radius 112) round its east end,
    // then west along the open south side; left at the Arch of Constantine (radius 40, 115 degrees)
    ...carousel.pts,
    // --- Via di San Gregorio, south under the Arcus Neroniani
    { x: 440, z: 610 },
    ...withY(14.5, [{ x: 440, z: 660 }]), ...withY(13.5, [{ x: 440, z: 720 }]),
  ];
  const gregorioEnd: RoutePoint[] = withY(12.5, [{ x: 440, z: 775 }]);
  const circus: RoutePoint[] = [
    // --- the Chariot Straight down the Circus
    ...withY(10.5, [C(170), C(100), C(30), C(-40), C(-110), C(-180)]), ...withY(11.2, [C(-230)]),
    // --- the Forum Boarium and onto the Lungotevere
    { x: -42, z: 628, y: 12.4 }, { x: -82, z: 628, y: 13.9 }, { x: -118, z: 630, y: 14.8 },
    // --- down the ramp to the river quay, north past the Tiber Island and under Ponte Fabricio
    { x: -146, z: 622, y: 14.8 }, { x: -163, z: 602, y: 13.8 }, { x: -169, z: 572, y: 11.2 }, { x: -169, z: 540, y: 8.3 },
    { x: -169, z: 505, y: 5.2 }, { x: -169, z: 470, y: 2.9 }, { x: -169, z: 440, y: 2.6 },
    // --- back up to the Lungotevere, into the Ghetto, round the Theatre of Marcellus
    { x: -169, z: 410, y: 3.6 }, { x: -169, z: 380, y: 6.0 }, { x: -169, z: 350, y: 8.6 }, { x: -168, z: 320, y: 11.2 },
    { x: -164, z: 292, y: 13.4 }, { x: -150, z: 270, y: 14.7 }, { x: -126, z: 258, y: 15 },
    // --- the Traforo Capitolino: north under the Capitoline into Piazza Venezia
    ...withY(14.6, [{ x: -106, z: 240 }, { x: -98, z: 210 }]), ...withY(15, [{ x: -96, z: 178 }]),
    ...withY(15.5, [{ x: -96, z: 145 }, { x: -95, z: 110 }, { x: -84, z: 74 }, { x: -60, z: 42 }]),
    ...hair,
    ...withY(15.5, [{ x: 34, z: 26 }, { x: 46, z: 50 }, { x: 70, z: 72 }]),
  ];
  return { fori, gregorioEnd, capena, circus };
}

const GATE: WingGateDef = { launch: [L(LIP_S).x, L(LIP_S).z], land: [L(LAND_S).x, L(LAND_S).z] };

/** Barrier kinds along the circuit (s in metres from the start line). Stone (travertine parapets)
 *  everywhere else. */
const ANELLO_BARRIERS: RouteDef['barrierZones'] = [
  { from: 1625, to: 2020, kind: 'wood' }, // the Circus Maximus: a low timber rail on the grass
  { from: 2300, to: 2440, kind: 'none' }, // the danger stretch: R3's flight and the open quay, the Tiber 4-9 m off the left edge (Ponte Fabricio's underpass, s 2446-2458, is behind stone again)
  { from: 2585, to: 2765, kind: 'concrete' }, // the Traforo Capitolino's tube walls
];
const ANELLO_DRIFT: RouteDef['driftZones'] = [
  { from: 690, to: 1070, name: 'Giro del Colosseo' },
  { from: 1525, to: 1630, name: 'Porta Capena' },
  { from: 2850, to: 3000, name: 'Piazza Venezia' },
];

export function anello(): RouteDef {
  const p = lap();
  return {
    id: 'rome-anello', name: 'Anello Imperiale', area: 'Rome', theme: 'city', closed: true,
    points: [...p.fori, ...p.gregorioEnd, ...p.capena, ...p.circus],
    width: 13, barrier: 'stone', barrierZones: ANELLO_BARRIERS, driftZones: ANELLO_DRIFT,
    wingGates: [GATE], checkpointSpacing: 320, minY: 2.5, bridgeAbove: 14,
  };
}

/** The sprint, Via dei Trionfi (the old name of Via di San Gregorio, where triumphs passed): one lap
 *  from the Circus Maximus round to Via di San Gregorio. The finish line is just past R1's landing,
 *  under the aqueduct; the run-off carries on south past Porta Capena towards the Baths of Caracalla
 *  instead of turning into the Circus. */
export function trionfi(): RouteDef {
  const p = lap();
  const points: RoutePoint[] = [
    ...withY(10.8, [C(230), C(200)]),
    ...p.circus, ...p.fori,
    ...withY(12.9, [{ x: 440, z: 750 }]), ...withY(12.3, [{ x: 440, z: 785 }]),
  ];
  return {
    id: 'rome-trionfi', name: 'Via dei Trionfi', area: 'Rome', theme: 'city', closed: false,
    points, width: 13, barrier: 'stone',
    barrierZones: TRIONFI_BARRIERS, driftZones: TRIONFI_DRIFT,
    wingGates: [GATE], checkpointSpacing: 300, minY: 2.5, bridgeAbove: 14,
    runoff: { stopAt: 170, barrier: 'stone', legs: [
      { len: 60, curv: 0, grade: 0.02 }, { len: 80, curv: -4, grade: 0.03 }, { len: 70, curv: -4, grade: 0 }, { len: 40, curv: 0, grade: 0 },
    ] },
  };
}
// the sprint's zones, in its own metres (the circuit's minus SPRINT_SHIFT, wrapped round the 3156 m lap)
export const SPRINT_SHIFT = 1603; // circuit s minus sprint s along the shared road (C(170): 1663 vs 60, by sprobe.ts)
const shift = (z: { from: number; to: number }) => {
  const L0 = 3156;
  const f = (v: number) => (v - SPRINT_SHIFT + L0) % L0;
  return { from: f(z.from), to: f(z.to) };
};
const TRIONFI_BARRIERS: RouteDef['barrierZones'] = [
  { from: 0, to: 2020 - SPRINT_SHIFT, kind: 'wood' },
  ...ANELLO_BARRIERS!.slice(1).map((z) => ({ ...z, ...shift(z) })),
];
const TRIONFI_DRIFT: RouteDef['driftZones'] = [
  ...ANELLO_DRIFT!.slice(2).map((z) => ({ ...z, ...shift(z) })),
  ...ANELLO_DRIFT!.slice(0, 1).map((z) => ({ ...z, ...shift(z) })),
];

/** A ramp: a full-width kicker that is always up (22 m, 1.4 m lip); every car launches, and the
 *  flight is the existing glide from the lip to the landing (the framework's RampDef). */
export interface RampDef { name: string; at: [number, number]; land: [number, number]; minSpeed?: number; minApex?: number }
/** A glowing ring in the air: fly through for a reward (the framework's RingSite). yaw is the
 *  direction of travel through it in the game's convention, atan2(dx, dz), as WingGate.bearing. */
export interface RingDef { name: string; at: [number, number, number]; yaw: number; radius: number }

const RAMPS: RampDef[] = [
  // R1 Arco Neroniano: down Via di San Gregorio, the glide's top threads the aqueduct's road arch
  { name: 'R1 Arco Neroniano', at: [440, 600], land: [440, 720], minApex: 7 },
  // R2 Salto della Spina: mid-Circus, level with the obelisk; the sprint's pack flies it 125 m after the start
  { name: 'R2 Salto della Spina', at: [C(70).x, C(70).z], land: [C(-70).x, C(-70).z], minApex: 8, minSpeed: 20 },
  // R3 Tuffo sul Tevere: off the top of the ramp down to the quay, the Tiber on the left
  { name: 'R3 Tuffo sul Tevere', at: [-169, 570], land: [-169, 450], minSpeed: 20 },
];
export const ROME_RAMPS: Record<string, RampDef[]> = { 'rome-anello': RAMPS, 'rome-trionfi': RAMPS };
/** Rings sit at their glide's midpoint, facing along it (radius 5.5), measured by ramps.ts. */
const RINGS: RingDef[] = [
  // A: the gate's glide, level with the Colosseum's centre, 18.5 m from its wall
  { name: 'A Anello del Colosseo', at: [618.7, 22.2, 332.1], yaw: 1.159, radius: 5.5 },
  // B: R1's glide, inside the aqueduct's road arch (4.4 m under the arch's soffit)
  { name: 'B Arco Neroniano', at: [440.0, 22.1, 660.1], yaw: 0, radius: 5.5 },
  // C: R2's glide, abreast of the obelisk on the spina
  { name: 'C Obelisco', at: [194.8, 19.3, 742.0], yaw: -2.061, radius: 5.5 },
];
export const ROME_RINGS: Record<string, RingDef[]> = { 'rome-anello': RINGS, 'rome-trionfi': RINGS };

export const ROME_ROUTES: Record<string, () => RouteDef> = { 'rome-anello': anello, 'rome-trionfi': trionfi };
