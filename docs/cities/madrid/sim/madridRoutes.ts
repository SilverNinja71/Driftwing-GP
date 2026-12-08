// Madrid's two routes as RouteDefs (scratch design: the builder ports these into the city module).
import type { RouteDef, RoutePoint, WingGateDef } from './src/world/track';
import { madridHeight, MADRID } from './madridTerrain';

const r1 = (v: number) => Math.round(v * 10) / 10;
const P = (x: number, z: number, y?: number): RoutePoint => (y === undefined ? { x: r1(x), z: r1(z) } : { x: r1(x), z: r1(z), y: r1(y) });
const nat = (x: number, z: number) => madridHeight(x, z);

/** points on a circular arc round (cx, cz) (x = cos, z = sin; increasing angle turns right) */
export function arc(cx: number, cz: number, r: number, a0: number, a1: number, n: number): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    out.push(P(cx + r * Math.cos(a), cz + r * Math.sin(a)));
  }
  return out;
}

/** a turn of `turn` radians (+ right, - left) of radius r from (x, z) heading h (x = cos, z = sin) */
export function turnFrom(x: number, z: number, h: number, r: number, turn: number, n: number) {
  const s = Math.sign(turn);
  const cx = x + r * Math.cos(h + s * Math.PI / 2), cz = z + r * Math.sin(h + s * Math.PI / 2);
  const a0 = Math.atan2(z - cz, x - cx);
  const pts = arc(cx, cz, r, a0, a0 + turn, n);
  return { pts, centre: [cx, cz], end: { x: pts[n].x, z: pts[n].z, h: h + turn } };
}
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const ray = (x: number, z: number, h: number, d: number) => P(x + Math.cos(h) * d, z + Math.sin(h) * d);

const S = MADRID.stadium;
/** the ring road round La Caldera's east side: an ellipse round its centre */
export const RING = { rx: S.ax + 27, rz: S.az + 22 };

/** La Caldera's ring road: from the Gran Paseo (x = 0, heading south) round the stadium's east
 *  side and back; the wing gate flies straight over the stadium along the avenue's axis. */
export function calderaDetour() {
  const pts: RoutePoint[] = [];
  const n = 8;
  for (let k = 0; k <= n; k++) {
    const a = -Math.PI / 2 + (Math.PI * k) / n;
    pts.push(P(S.x + RING.rx * Math.cos(a) + (k === 0 || k === n ? 12 : 0), S.z + RING.rz * Math.sin(a)));
  }
  const north = S.z - RING.rz, south = S.z + RING.rz;
  const gate: WingGateDef = { launch: [S.x, north - 12], land: [S.x, south + 14] };
  return { pts, gate, north, south };
}

export const RAIL_HUMP = 0.8;
/** the promenade's centre line (x) along the river beach, and its length from the River Bend */
export const PROM_X = -1433;
export const PROM_LEN = 470;
/** the Cuesta's brow, metres down the Cuesta from the Plaza de España */
export const CUESTA_BROW = 150;

/** The Gran Paseo from the tower district to the Plaza de la Diosa (shared by both routes up to
 *  the stadium's south gate). */
function towersToCaldera(): RoutePoint[] {
  const railZ = MADRID.rail.z;
  const cd = calderaDetour();
  return [
    P(0, railZ - 50, nat(0, railZ - 50) + RAIL_HUMP), P(0, railZ + 42, nat(0, railZ + 42) + 0.6),
    P(0, -1385),
    // the Glorieta del Globo: right, left round the west side of the globe's island, right
    P(-6, -1342), P(-28, -1310), P(-40, -1270), P(-28, -1230), P(-6, -1198),
    P(0, -1150), P(0, cd.north - 40),
    ...cd.pts,
    P(0, cd.south + 40),
  ];
}

export function paseoDorado(): RouteDef {
  const cd = calderaDetour();
  const points: RoutePoint[] = [
    // the tower district: the grid on the Gran Paseo between the four towers, heading south
    P(0, -1700), P(0, -1640), P(0, -1580),
    ...towersToCaldera(),
    P(0, -730),
    // the Plaza de la Columna: down into the underpass (the slot sets the heights)
    P(0, -670), P(0, -610), P(0, -550), P(0, -490), P(0, -430), P(0, -370),
    P(0, -290), P(0, -210), P(0, -135), P(0, -70),
    // the Plaza de la Diosa: right round the Goddess fountain onto the Gran Vía
    ...arc(-48, 0, 48, 0, Math.PI / 2, 4),
    // the Gran Vía: west through the canyon; at Callao a left flick, then the long right
    P(-130, 48), P(-220, 47), P(-300, 46), P(-350, 50), P(-400, 60), P(-450, 58), P(-495, 40),
    P(-545, 14), P(-600, -14), P(-660, -44), P(-725, -72), P(-790, -96),
  ];
  // the Plaza de España: a left round its north-west corner, straight into the Cuesta (WSW)
  const pe = turnFrom(-790, -96, Math.atan2(-24, -65), 60, -0.98, 4);
  points.push(...pe.pts.slice(1));
  // the Cuesta: straight down the valley towards the setting sun, from the brow (the kicker's crest)
  // to the park at the escarpment's foot; it runs on until the River Bend lands the promenade on PROM_X
  const h = wrap(pe.end.h);
  const bendTurn = wrap(Math.PI / 2 - h);
  const dummy = turnFrom(0, 0, h, 75, bendTurn, 4).end; // the bend's displacement
  const kEnd = (PROM_X - dummy.x - pe.end.x) / Math.cos(h);
  const c = (k: number) => ray(pe.end.x, pe.end.z, h, k);
  const brow = c(CUESTA_BROW);
  points.push(c(70), P(brow.x, brow.z, nat(brow.x, brow.z) + 1.2));
  for (let k = 230; k < kEnd - 40; k += 85) points.push(c(k));
  points.push(c(kEnd));
  // the River Bend: left at the foot of the Cuesta onto the promenade, heading south
  const cEnd = c(kEnd);
  const rb = turnFrom(cEnd.x, cEnd.z, h, 75, bendTurn, 4);
  points.push(...rb.pts.slice(1));
  // the promenade: south along the river beach (open river edge on the right) to the finish
  const pr = (k: number) => ray(rb.end.x, rb.end.z, Math.PI / 2, k);
  for (let k = 70; k <= PROM_LEN; k += 80) points.push(pr(k));
  if ((PROM_LEN - 70) % 80) points.push(pr(PROM_LEN));
  return {
    id: 'madrid-paseo', name: 'Paseo Dorado', area: 'Madrid', theme: 'city', closed: false,
    points, width: 14, barrier: 'concrete', minY: 2,
    // La Caldera: launch on the north plaza, fly the length of the bowl, land on the south plaza
    wingGates: [cd.gate],
    // 360 m keeps one checkpoint (not two) out of the gate's shortcut
    checkpointSpacing: 360,
    startWing: 0.5,
    barrierZones: [
      { from: 180, to: 270, kind: 'stone' }, // the rail bridge's parapets
      { from: 340, to: 540, kind: 'stone' }, // the Glorieta del Globo
      { from: 1850, to: 1965, kind: 'stone' }, // the Plaza de la Diosa
      { from: 2690, to: 2790, kind: 'stone' }, // the Plaza de España
      { from: 2790, to: 3420, kind: 'guardrail' }, // the Cuesta, down through the gardens
      { from: 3420, to: 3515, kind: 'stone' }, // the River Bend's parapet
      { from: 3515, to: 3972, kind: 'none' }, // the promenade (see openEdges: the river side has no wall)
    ],
    driftZones: [
      { from: 340, to: 540, name: 'Glorieta del Globo' },
      { from: 715, to: 1060, name: 'Ronda de La Caldera' },
      { from: 1850, to: 1965, name: 'Plaza de la Diosa' },
    ],
    // past the line: on along the promenade, under the Puente de las Nueve Lunas's land arch
    runoff: { stopAt: 250, barrier: 'stone', legs: [
      { len: 120, curv: 0, grade: 0 }, { len: 120, curv: 0, grade: 0 }, { len: 90, curv: -0.8, grade: 0 },
    ] },
  };
}

/** The circuit's corners: the west leg (Paseo de las Acacias), the north leg (Avenida de las Torres),
 *  the south leg (Calle del Coso), and the corner radius. */
export const CIRCUIT = { west: -280, north: -1650, south: -725, r: 30 };

/** Anillo de La Caldera: a clockwise lap of the stadium quarter. The line is on the Paseo de las
 *  Acacias heading north; then the Avenida de las Torres east, the Gran Paseo south through the
 *  towers, over the rail cutting, round the Glorieta and La Caldera (or over it), the Calle del
 *  Coso west, and back up the Acacias. */
export function anilloCaldera(): RouteDef {
  const cd = calderaDetour();
  const { west: W, north: N, south: Sz, r: R } = CIRCUIT;
  const railZ = MADRID.rail.z;
  const points: RoutePoint[] = [
    // the Paseo de las Acacias, heading north from the line, over the rail cutting
    P(W, -1000), P(W, -1090), P(W, -1180), P(W, -1270), P(W, -1350),
    P(W, railZ + 42, nat(W, railZ + 42) + 0.6), P(W, railZ - 50, nat(W, railZ - 50) + RAIL_HUMP),
    P(W, -1580),
    // the Esquina del Norte: right onto the Avenida de las Torres
    ...arc(W + R, N + R, R, Math.PI, 1.5 * Math.PI, 3),
    P(W + 90, N), P(-150, N), P(-80, N),
    // the Puerta del Norte corner: right onto the Gran Paseo, heading south under the towers
    ...arc(-R, N + R, R, -Math.PI / 2, 0, 3),
    P(0, -1560),
    ...towersToCaldera(),
    // the Esquina de la Columna: right onto the Calle del Coso (just short of the underpass)
    ...arc(-R, Sz - R, R, 0, Math.PI / 2, 3),
    P(-110, Sz), P(-190, Sz),
    // the Esquina del Coso: right onto the Acacias, heading north to the line
    ...arc(W + R, Sz - R, R, Math.PI / 2, Math.PI, 3),
    P(W, -830), P(W, -920),
  ];
  return {
    id: 'madrid-anillo', name: 'Anillo de La Caldera', area: 'Madrid', theme: 'city', closed: true,
    points, width: 14, barrier: 'concrete', minY: 2,
    wingGates: [cd.gate],
    // 300 m keeps one checkpoint (not two) out of the gate's shortcut
    checkpointSpacing: 300,
    startWing: 0.5,
    barrierZones: [
      { from: 430, to: 510, kind: 'stone' }, // the Acacias' rail bridge
      { from: 1010, to: 1110, kind: 'stone' }, // the Gran Paseo's rail bridge
      { from: 1195, to: 1390, kind: 'stone' }, // the Glorieta del Globo
    ],
    driftZones: [
      { from: 1195, to: 1390, name: 'Glorieta del Globo' },
      { from: 1565, to: 1910, name: 'Ronda de La Caldera' },
      { from: 1945, to: 2265, name: 'Las Esquinas del Coso' },
    ],
  };
}
