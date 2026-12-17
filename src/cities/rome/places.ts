// Rome's places: pure data every package imports. The Fori line's frame, every landmark's centre,
// footprint, yaw, base and height (CITY.md section 6.1, after the moves), the tunnel, the flights
// in world space, the visible crowd groups and the photo spots. Pure TS (no three.js).
//
// Footprint angles `a` use the layout convention (local x = (cos a, sin a) in (x, z)); a FixedProp's
// rot is three.js's rotation.y, which turns the other way: rot = -a.

/** Via dei Fori Imperiali and Via Labicana: one straight line from Piazza Venezia past the
 *  amphitheatre's intact north face. P0 is its start, U its direction (bearing 115 degrees). */
export const P0: [number, number] = [95, 85];
const ANG = (115 * Math.PI) / 180;
export const U: [number, number] = [Math.sin(ANG), -Math.cos(ANG)];
/** to the right of U (towards the amphitheatre) */
export const R: [number, number] = [-U[1], U[0]];
/** a point s metres along the line and o metres to its right */
export const L = (s: number, o = 0): { x: number; z: number } => ({ x: P0[0] + U[0] * s + R[0] * o, z: P0[1] + U[1] * s + R[1] * o });

export type GroupId = 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'far';

export type Footprint =
  | { shape: 'circ'; r: number }
  | { shape: 'rect'; w: number; d: number; a: number }
  /** an ellipse with half-axes rx (along a) and rz */
  | { shape: 'ell'; rx: number; rz: number; a: number };

export interface Landmark {
  /** the FixedProp kind */
  kind: string;
  x: number;
  z: number;
  footprint: Footprint;
  /** height above its base (m) */
  height: number;
  /** base height (m); null: the ground */
  y: number | null;
  group: GroupId;
  /** spans the road (its arch prop carries the road crossing; its check circles skip the corridor) */
  spans?: boolean;
  /** stands in the river (bridges): its check circles over water are water props */
  water?: boolean;
  /** reserved ground for a Tier 1b item: footprint and checks only, not drawn yet */
  reserved?: boolean;
}

const rect = (w: number, d: number, a = 0): Footprint => ({ shape: 'rect', w, d, a });
const circ = (r: number): Footprint => ({ shape: 'circ', r });
const ell = (rx: number, rz: number, a = 0): Footprint => ({ shape: 'ell', rx, rz, a });

/** The amphitheatre after CITY.md 6.1's move: L(566, 111.5). */
export const COLOSSEUM = { x: 560.8, z: 425.3, y: 14.6, rot: -0.4363, a: 94.5, b: 78, h: 48 };

/** Every landmark's footprint (LANDMARKS 6.1 and CITY.md 6.1). */
export const LANDMARKS_AT: Landmark[] = [
  // G1: Piazza Venezia and the Capitoline
  { kind: 'rome-lm-vittoriano', x: 0, z: 162, footprint: rect(136, 132), height: 70, y: 15.53, group: 'g1' },
  { kind: 'rome-lm-pv-fountain', x: 0, z: 0, footprint: circ(13), height: 5, y: null, group: 'g1' },
  { kind: 'rome-lm-palazzo-venezia', x: -150, z: -16, footprint: rect(64, 144), height: 40, y: null, group: 'g1' },
  { kind: 'rome-lm-east-palazzo', x: 132, z: -42, footprint: rect(56, 80), height: 30, y: null, group: 'g1' },
  { kind: 'rome-lm-trajan-column', x: 150, z: 30, footprint: circ(3), height: 38, y: 9.5, group: 'g1' },
  { kind: 'rome-lm-trajan-markets', x: 222, z: -8, footprint: rect(110, 40, -0.35), height: 42, y: null, group: 'g1' },
  { kind: 'rome-lm-dome-loreto', x: 118, z: 28, footprint: rect(20, 20), height: 42, y: null, group: 'g1' },
  { kind: 'rome-lm-dome-nome-maria', x: 178, z: 46, footprint: rect(20, 20), height: 42, y: null, group: 'g1' },
  { kind: 'rome-lm-campidoglio', x: -10, z: 245, footprint: rect(80, 28), height: 52, y: null, group: 'g1' },
  { kind: 'rome-lm-aracoeli', x: -136, z: 186, footprint: rect(36, 26), height: 25, y: 35, group: 'g1' },
  // its long stair and the apron in front of the door: kept clear (nothing stands on a church's steps)
  { kind: 'rome-lm-aracoeli-stair', x: -174.25, z: 186, footprint: rect(39.5, 16), height: 21, y: null, group: 'g1' },
  // G2: the Fori
  { kind: 'rome-lm-maxentius', x: 352.4, z: 290.6, footprint: rect(100, 64, 0.4363), height: 35, y: null, group: 'g2' },
  { kind: 'rome-lm-venus-roma', x: 436.2, z: 350.0, footprint: rect(90, 54, 0.4363), height: 38, y: null, group: 'g2' },
  // G3: round the amphitheatre
  { kind: 'rome-lm-colosseum', x: COLOSSEUM.x, z: COLOSSEUM.z, footprint: ell(94.5, 78, 0.4363), height: 48, y: 14.6, group: 'g3' },
  { kind: 'rome-lm-arch-constantine', x: 438, z: 494, footprint: rect(26, 8, 0.57), height: 21, y: 15.52, group: 'g3' },
  { kind: 'rome-lm-meta-sudans', x: 462, z: 468, footprint: circ(9), height: 4, y: null, group: 'g3' },
  { kind: 'rome-lm-ludus', x: 726, z: 495, footprint: rect(80, 54, 0.4363), height: 3, y: null, group: 'g3', reserved: true },
  { kind: 'rome-lm-trajan-exedra', x: 702, z: 203, footprint: rect(60, 24, 0.4363), height: 20, y: null, group: 'g3', reserved: true },
  // G4: the Circus and San Gregorio
  { kind: 'rome-lm-aqueduct', x: 440, z: 660, footprint: rect(300, 7, -0.18), height: 30, y: null, group: 'g4', spans: true },
  { kind: 'rome-lm-palatine', x: 255, z: 694, footprint: rect(210, 44, 0.53), height: 32, y: null, group: 'g4' },
  { kind: 'rome-lm-spina', x: 178.5, z: 774.1, footprint: rect(340, 10, 0.49), height: 2, y: null, group: 'g4' },
  { kind: 'rome-lm-obelisk', x: 178.5, z: 774.1, footprint: circ(3), height: 32, y: null, group: 'g4' },
  // G5: the Tiber, the Forum Boarium and the Ghetto
  { kind: 'rome-lm-hercules', x: -92, z: 592, footprint: circ(8), height: 18, y: null, group: 'g5' },
  { kind: 'rome-lm-portunus', x: -110, z: 560, footprint: rect(12, 24, 0.1), height: 15, y: null, group: 'g5', reserved: true },
  { kind: 'rome-lm-cosmedin', x: -40, z: 676, footprint: rect(24, 44, 0.3), height: 34, y: null, group: 'g5', reserved: true },
  { kind: 'rome-lm-fabricio', x: -203, z: 380, footprint: rect(100, 12), height: 15, y: null, group: 'g5', spans: true, water: true },
  { kind: 'rome-lm-cestio', x: -317, z: 448, footprint: rect(44, 10), height: 12, y: null, group: 'g5', water: true },
  { kind: 'rome-lm-rotto', x: -222, z: 560, footprint: rect(28, 14, 0.25), height: 15, y: null, group: 'g5', water: true, reserved: true },
  { kind: 'rome-lm-palatino', x: -230, z: 624, footprint: rect(92, 16), height: 16, y: null, group: 'g5', water: true, reserved: true },
  { kind: 'rome-lm-marcellus', x: -95, z: 345, footprint: rect(116, 84, 0.3), height: 32, y: null, group: 'g5' },
  { kind: 'rome-lm-octavia', x: -175, z: 240, footprint: rect(28, 12), height: 14, y: null, group: 'g5', reserved: true },
  { kind: 'rome-lm-island', x: -272, z: 445, footprint: rect(30, 56, 0.08), height: 28, y: 9, group: 'g5' },
];

/** Far landmarks: one draw, no shadow, all over 290 m from both corridors (LAYOUT 4.1, 4.4). */
export const FAR_AT = {
  dome: { x: -1760, z: -560, r: 22, h: 136 }, // the great dome: the sunset's target
  castle: { x: -930, z: -470, r: 32, h: 48 },
  pyramid: { x: -150, z: 1480, w: 30, h: 36 },
  lateran: { x: 1260, z: 860, w: 140, d: 80, h: 45 },
  caracalla: { x: 640, z: 1230, w: 220, d: 160, h: 38 },
};

/** Local coordinates of (x, z) in a footprint's frame. */
function local(f: Footprint, cx: number, cz: number, x: number, z: number): [number, number] {
  const dx = x - cx, dz = z - cz;
  if (f.shape === 'circ') return [dx, dz];
  const c = Math.cos(f.a), s = Math.sin(f.a);
  return [dx * c + dz * s, -dx * s + dz * c];
}

/** True if (x, z) lies inside the footprint grown by `grow` metres. */
export function inside(lm: { x: number; z: number; footprint: Footprint }, x: number, z: number, grow = 0): boolean {
  const f = lm.footprint;
  const [lx, lz] = local(f, lm.x, lm.z, x, z);
  if (f.shape === 'circ') return Math.hypot(lx, lz) <= f.r + grow;
  if (f.shape === 'rect') return Math.abs(lx) <= f.w / 2 + grow && Math.abs(lz) <= f.d / 2 + grow;
  const a = f.rx + grow, b = f.rz + grow;
  return (lx / a) ** 2 + (lz / b) ** 2 <= 1;
}

/** The landmark whose footprint (grown by `grow`) holds (x, z), if any. */
export function landmarkAt(x: number, z: number, grow = 0): Landmark | null {
  for (const lm of LANDMARKS_AT) {
    if (Math.abs(lm.x - x) > 200 || Math.abs(lm.z - z) > 200) continue;
    if (inside(lm, x, z, grow)) return lm;
  }
  return null;
}

/** World points round a footprint's outline, every `step` metres or so. */
export function outline(lm: Landmark, step = 2): [number, number][] {
  const f = lm.footprint;
  const out: [number, number][] = [];
  const put = (lx: number, lz: number) => {
    if (f.shape === 'circ') { out.push([lm.x + lx, lm.z + lz]); return; }
    const c = Math.cos(f.a), s = Math.sin(f.a);
    out.push([lm.x + lx * c - lz * s, lm.z + lx * s + lz * c]);
  };
  if (f.shape === 'circ' || f.shape === 'ell') {
    const a = f.shape === 'circ' ? f.r : f.rx, b = f.shape === 'circ' ? f.r : f.rz;
    const n = Math.max(12, Math.ceil((2 * Math.PI * Math.max(a, b)) / step));
    for (let i = 0; i < n; i++) put(a * Math.cos((2 * Math.PI * i) / n), b * Math.sin((2 * Math.PI * i) / n));
  } else {
    const hx = f.w / 2, hz = f.d / 2;
    const nx = Math.max(1, Math.ceil(f.w / step)), nz = Math.max(1, Math.ceil(f.d / step));
    for (let i = 0; i <= nx; i++) { put(-hx + (f.w * i) / nx, -hz); put(-hx + (f.w * i) / nx, hz); }
    for (let j = 1; j < nz; j++) { put(-hx, -hz + (f.d * j) / nz); put(hx, -hz + (f.d * j) / nz); }
  }
  return out;
}

/** Arch props over the road (CITY.md 6.1 and 6.5): rot is three.js's yaw; local +x spans the road. */
export interface ArchAt { kind: string; x: number; z: number; y: number; rot: number; arch: { half: number; clear: number; post: number; overRoad?: number }; height: number; radius: number }
export const APPARATO: ArchAt = { kind: 'rome-lm-apparato', x: 516.4, z: 281.5, y: 15.13, rot: 1.1345, arch: { half: 16.6, clear: 9, post: 1.6 }, height: 24, radius: 18 };
/** R1 flies through the aqueduct's road arch: its semicircular soffit (radius 12.8, springing 5.2 m
 *  up) is 16.2 m over the asphalt edges (6.5 m out), the 16 m a ramp's flight zone needs; `clear` is
 *  its lowest beam out by the jambs. verify/g4dress.ts holds the built soffit to 16 m there. */
export const AQUEDUCT_ARCH: ArchAt = { kind: 'rome-lm-aqueduct-arch', x: 440, z: 660, y: 14.5, rot: 0.18, arch: { half: 14.5, clear: 14.2, post: 1.5, overRoad: 16.2 }, height: 30, radius: 16 };
export const FABRICIO_UNDERPASS: ArchAt = { kind: 'rome-lm-fabricio-underpass', x: -169, z: 380, y: 6.0, rot: 0, arch: { half: 14.0, clear: 7.3, post: 1.5 }, height: 9.3, radius: 15.5 };
/** The festival cloths across the Fori: circuit s 60, 100, 140, 300, 340 and 380 (none in R0's
 *  flight zone, s 165-285). Their y is the road's there (set per track). */
export const VEXILLA_S = [60, 100, 140, 300, 340, 380];
export const VEXILLUM = { kind: 'rome-lm-vexillum', rot: 1.1345, arch: { half: 17, clear: 9.5, post: 0.3 }, height: 16, radius: 17.5 };
export const vexillumAt = (k: number) => L(120 + 40 * [0, 1, 2, 6, 7, 8][k]);

/** The tunnel under the Capitoline (CITY.md 4.4): portals, span and tube section. */
export const TUNNEL = {
  south: { s: 2595, x: -124.9, z: 257.3, y: 14.9 },
  north: { s: 2752, x: -95.2, z: 111.1, y: 15.5 },
  /** circuit and sprint spans (m along each route) */
  anello: { from: 2595, to: 2752 },
  trionfi: { from: 992, to: 1149 },
  /** nothing stands in the cut: circuit 2595-2752 (lamp posts also skip the barrier zones) */
  cut: { anello: { from: 2585, to: 2765 }, trionfi: { from: 982, to: 1162 }, half: 35 },
  innerHalf: 10.1,
  outerHalf: 10.7,
  springing: 4.5,
  crown: 9.0,
  lampEvery: 12,
  lid: { anello: { from: 2601, to: 2746 }, trionfi: { from: 998, to: 1143 }, half: 35, grid: 2 },
  portal: { w: 34, h: 14 },
};

/** The church on the hill's west shoulder (CITY.md 6.4; Tier 1b). */
export const ARACOELI = { x: -136, z: 186, w: 36, d: 26, floor: 35, facadeX: -154, apseX: -118, stair: { x0: -188, x1: -154, z0: 180, z1: 192, top: 35, foot: 14.5 } };

/** Flight segments in world space, both routes (nominal flights, CITY.md 5.3): lip and landing
 *  (x, y, z). The scenery keeps clear of them. */
export interface Flight { id: string; from: [number, number, number]; to: [number, number, number]; apex: number }
export const FLIGHTS: Flight[] = [
  { id: 'gate', from: [522.5, 16.4, 290.1], to: [714.9, 15.5, 374.1], apex: 10 },
  { id: 'r0', from: [312.6, 16.4, 186.5], to: [379.7, 15.2, 217.8], apex: 9 },
  { id: 'r1', from: [440.0, 16.6, 600.1], to: [440.0, 14.3, 690.2], apex: 10 },
  { id: 'r3', from: [-169.2, 12.4, 569.2], to: [-169.0, 3.7, 479.1], apex: 10 },
  { id: 'r2', from: [146.0, 12.0, 716.0], to: [78.9, 10.8, 680.2], apex: 9 },
];
/** Distance (m) in plan from (x, z) to the nearest flight segment, extended `ext` metres past
 *  each end (real flights run longer at speed). */
export function flightDist(x: number, z: number, ext = 15): number {
  let best = Infinity;
  for (const f of FLIGHTS) {
    const ax = f.from[0], az = f.from[2], dx = f.to[0] - ax, dz = f.to[2] - az;
    const len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const t = Math.max(-ext, Math.min(len + ext, (x - ax) * ux + (z - az) * uz));
    best = Math.min(best, Math.hypot(x - ax - ux * t, z - az - uz * t));
  }
  return best;
}

/** A visible crowd group (CITY.md 7.4): centre, figures, length along its axis, ranks, and the yaw
 *  it faces (three.js rotation.y: its front, +z, turns to (sin yaw, cos yaw)). */
export interface CrowdGroup { id: string; x: number; z: number; people: number; len: number; ranks: number; yaw: number; cards?: boolean; cloths?: boolean }
export const CROWD_GROUPS: CrowdGroup[] = [
  { id: 'start-north', x: 164, z: 88, people: 120, len: 30, ranks: 4, yaw: -0.44 },
  { id: 'start-south', x: 135, z: 132, people: 120, len: 30, ranks: 4, yaw: 2.71 },
  { id: 'sprint-palatine', x: 389, z: 816, people: 100, len: 30, ranks: 4, yaw: -0.47 },
  { id: 'sprint-circus', x: 364, z: 862, people: 100, len: 30, ranks: 4, yaw: 2.63 },
  // the gate group, laid out again along the glide axis between the line and the wall
  { id: 'gate', x: 598.9, z: 344.5, people: 60, len: 60, ranks: 3, yaw: 2.73, cloths: true },
  { id: 'oppian', x: 622, z: 297, people: 70, len: 40, ranks: 2, yaw: -3.02 },
  { id: 'r2-palatine', x: 212, z: 711, people: 150, len: 80, ranks: 2, yaw: -0.51 },
  { id: 'r2-aventine', x: 151, z: 826, people: 200, len: 120, ranks: 2, yaw: 2.66, cards: true },
  { id: 'r3-island', x: -262, z: 492, people: 60, len: 30, ranks: 2, yaw: 1.58 },
  { id: 'r3-parapet', x: -141, z: 505, people: 50, len: 50, ranks: 1, yaw: -1.57 },
  { id: 'r1-celian', x: 468, z: 700, people: 80, len: 40, ranks: 2, yaw: -1.56 },
  { id: 'r1-palatine', x: 412, z: 735, people: 80, len: 40, ranks: 2, yaw: 1.6 },
  { id: 'venezia', x: 0, z: -60, people: 80, len: 40, ranks: 2, yaw: 0.01 },
  // R0's crowd on the Fori avenue's south side, L(240, -15)
  { id: 'r0', x: 318.9, z: 172.8, people: 40, len: 30, ranks: 2, yaw: -0.436 },
];

/** Photo spots and set pieces (GAMEPLAY 5.2 and 6), circuit and sprint s. Until the engine has
 *  set-piece cameras they are the screenshot plan. */
export const PHOTO_SPOTS = {
  anello: [{ s: 414, kind: 'glide' }, { s: 1763, kind: 'crane' }, { s: 2350, kind: 'low' }, { s: 2752, kind: 'tunnel' }],
  trionfi: [{ s: 1968, kind: 'glide' }, { s: 286, kind: 'crane' }, { s: 747, kind: 'low' }, { s: 1149, kind: 'tunnel' }],
};

/** Circuit s minus sprint s along the shared road. */
export const SPRINT_SHIFT = 1603;

/** The smallest gap (m) between two footprints, sampled (0 when they touch or overlap). */
export function footprintGap(a: Landmark, b: Landmark): number {
  const pa = outline(a, 1);
  if (pa.some(([x, z]) => inside(b, x, z)) || outline(b, 1).some(([x, z]) => inside(a, x, z))) return 0;
  let best = Infinity;
  const pb = outline(b, 1);
  for (const [x, z] of pa) for (const [u, v] of pb) best = Math.min(best, Math.hypot(x - u, z - v));
  return best;
}
