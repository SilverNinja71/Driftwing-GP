// Madrid: every place and number two or more packages share (CITY.md section 2.1). Local frame:
// +x east, +z south (north is -z), y up, metres. Pure TS (no three.js): the land, routes, checks,
// tests and every art module read these, never literal numbers.

import { glideShape } from '../../world/track';

/** The terrain's constants (CITY.md 4.1; LAYOUT 3.1). */
export const MADRID = {
  /** water level of the canal (also the city's water plane: nothing else is below it) */
  riverY: 0,
  /** half width of the canal between its stone walls */
  riverHalfW: 24,
  /** the canal's bed under the water */
  riverBed: -3.5,
  /** the river park's terraces: promenade, beach, lawns */
  parkY: 7,
  /** the old city's plateau at the Diosa (0, 0) */
  cityY: 44,
  /** the escarpment's width in plan, from the plateau's edge down to the park */
  bluffW: 250,
  /** the canal's east wall (x); the west wall is 48 m further west */
  riverEastWall: -1446,
  /** La Caldera: centre, façade semi-axes (x, z), pitch depth below the plaza */
  stadium: { x: 0, z: -900, ax: 84, az: 76, pitchDepth: 14 },
  /** the railway cutting: centre line z, half width, depth */
  rail: { z: -1470, halfW: 13, depth: 9 },
  /** the underpass under the Plaza de la Columna (x = 0): floor z0..z1, ramp length, depth, half width */
  underpass: { z0: -600, z1: -500, ramp: 130, depth: 8, halfW: 12.5 },
};

/** z of the Cuesta, the valley down from the Plaza de los Jinetes to the river. */
export const CUESTA_Z = -60;

/** La Caldera, the copper stadium sunk into the Gran Paseo (CITY.md 6.2). */
export const CALDERA = {
  x: 0, z: -900,
  /** façade ellipse semi-axes */
  ax: 84, az: 76,
  /** pitch level; plaza level at the north and south portals */
  pitchY: 37.8, plazaN: 52.4, plazaS: 51.4,
  /** grass and albero surround (x by z) */
  grass: [68, 105] as [number, number], albero: [80, 117] as [number, number],
  /** the rim above the plaza at |x|: max(48 smoothstep(30, 72, |x|), 18) */
  rim: { side: 48, end: 18, from: 30, to: 72 },
  /** portals: centre x at the façade z, half opening, clear height over the plaza, soffit depth (inwards) */
  north: { x: -0.5, z: -976, half: 20.6, clear: 11.2, soffit: 3.6 },
  south: { x: 4.0, z: -824, half: 20.6, clear: 11.2, soffit: 3.6 },
  /** the vomitorio slot: vertices within `half` of the design line stay `under` below it */
  slot: { half: 13.5, under: 10.4 },
  /** stands and roofs only at |x| >= this */
  standsFrom: 40,
};

/** The rim's height above the plaza at x (CITY.md 6.2). */
export function calderaRim(x: number) {
  const r = CALDERA.rim;
  const t = Math.min(1, Math.max(0, (Math.abs(x) - r.from) / (r.to - r.from)));
  return Math.max(r.side * t * t * (3 - 2 * t), r.end);
}

/** La Caldera's design flight line (CITY.md 6.1): the sprint's gate line. The gate sets minApex 12 (E1), so the apex is 12. */
export const CALDERA_LINE = {
  start: [-1.74, 54.53, -1009.98] as [number, number, number],
  target: [5.2, 51.68, -787.57] as [number, number, number],
  apex: 12,
};

/** The circuit's gate line (CITY.md 6.1): within 0.32 m of CALDERA_LINE in plan and 0.15 m in height. */
export const CALDERA_LINE_CIRCUIT = {
  start: [-1.29, 54.52, -1008.4] as [number, number, number],
  target: [5.11, 51.68, -786.01] as [number, number, number],
  apex: 12,
};

/** The design line over world z: its x and y there, and t along it (0 at the lip, 1 at the target). */
export function lineAt(z: number, line = CALDERA_LINE): { x: number; y: number; t: number } {
  const [x0, y0, z0] = line.start, [x1, y1, z1] = line.target;
  const t = (z - z0) / (z1 - z0);
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + line.apex * glideShape(t), t };
}

/** Las Gemelas, the twin towers, and their sky-bridge over the Gran Paseo (LANDMARKS 5.5). */
export const GEMELAS = {
  /** shaft centres at x = ±x */
  x: 52, z: -1527,
  /** shaft plan (square), setbacks, top */
  shaft: 36, setbacks: [[32, 130], [26, 140]] as [number, number][], h: 150,
  /** inner faces at |x| = inner */
  inner: 34,
  ground: [57.5, 57.8] as [number, number],
  road: 58.4,
  /** the sky-bridge: x -34..34, depth along z, tube height, underside y (road + 42) */
  bridge: { half: 34, depth: 9, height: 7, under: 100.4 },
};

/** One landmark's place: centre, ground level, plan size (x by z before rotation), the check
 *  radius and height, and yaw (rad). */
export interface Place {
  x: number; z: number; y: number;
  w: number; d: number;
  r: number; h: number;
  rot: number;
}
const P = (x: number, z: number, y: number, w: number, d: number, r: number, h: number, rot = 0): Place => ({ x, z, y, w, d, r, h, rot });

/** Every landmark's centre, size, height and rotation (CITY.md 7, LANDMARKS 4-9 and 12). */
export const LM = {
  // D2
  caldera: P(0, -900, 52.4, 168, 152, 84, 64),
  // D1 Torres
  lumbre: P(110, -1640, 58.6, 44, 44, 31, 240),
  /** the fan: apex west, the arc facing east (rot 0 = arc towards +x) */
  abanico: P(-115, -1600, 57.9, 44, 38, 27, 205),
  celosia: P(125, -1760, 59.5, 40, 40, 28, 182),
  gnomon: P(-120, -1780, 59.2, 42, 42, 30, 191),
  gemelasW: P(-GEMELAS.x, GEMELAS.z, 57.5, 36, 36, 26, 150),
  gemelasE: P(GEMELAS.x, GEMELAS.z, 57.8, 36, 36, 26, 150),
  // D3 Paseo
  /** island ellipse 50 (x) by 90 (z); the armillary sphere's check r 8, 24 m */
  globo: P(16, -1272, 56.1, 50, 90, 8, 24),
  /** the lid over the underpass 34 by 100, its base the underpass floor (41.8), 48.2 m to the figure */
  columna: P(0, -550, 41.8, 34, 100, 17, 48.2),
  /** the Alameda's glass pavilion on the lake's north shore, and the colonnade on its east shore */
  alamedaPavilion: P(520, -128, 45.3, 40, 20, 22, 14),
  alamedaColonnade: P(650, -80, 45.3, 20, 40, 20, 9),
  // D4 Diosa
  diosa: P(-48, 0, 43.3, 36, 36, 18, 9),
  telegrafo: P(80, 80, 44.3, 80, 100, 64, 70),
  puerta: P(0, 230, 43.5, 40, 10, 21, 20),
  /** the wedge, its rounded point facing east to the fountain */
  ave: P(-115, 88, 42.9, 50, 45, 34, 45),
  // D5 Avenida de las Luces
  cine: P(-450, 18, 43.6, 60, 40, 20, 25),
  jinetes: P(-800, -10, 43.75, 100, 90, 12, 22),
  torrePlaza: P(-760, -175, 44.5, 40, 30, 25, 140),
  arcos: P(-880, -165, 45.2, 60, 40, 36, 115),
  /** the temple on its east-west axis in its 120 by 40 pool */
  templo: P(-950, -220, 46.4, 120, 40, 25, 10),
  // D6 Cuesta
  cuesta: P(-1110, 60, 25, 380, 380, 190, 2),
  ocaso: P(-980, 450, 42.9, 140, 140, 99, 48),
  /** Latin cross: the nave along z */
  basilica: P(-1000, 610, 41.2, 70, 110, 65, 72),
  // D7 Río
  playa: P(-1372, 655, 7, 94, 410, 47, 3),
  /** the nine-arch bridge along x at z 900, x -1261.5 to -1541.5, deck 12 m wide, y about 17 */
  puente: P(-1401.5, 900, 17, 280, 12, 6, 17),
  /** the footbridge at z 200, x -1443 to -1507, deck y 10 */
  pasarela: P(-1475, 200, 10, 64, 4, 3, 10),
  telefericoEast: P(-1050, -430, 40, 20, 14, 10, 15),
  telefericoWest: P(-2150, -660, 60, 20, 14, 10, 15),
} satisfies Record<string, Place>;

/** The Avenida de las Luces' frontages: x range, set back from the centre line, heights, corners. */
export const AVENIDA = { x0: -790, x1: -130, setback: 14.5, h: [30, 55] as [number, number], corners: [-200, -330, -450, -560, -690, -790] };

/** The promenade along the canal's east wall and the beach (CITY.md 4.4, 7 D7, 10.6). */
export const PROMENADE = {
  /** the road's centre line, from the River Bend to the run-off's end */
  x: -1433, z0: 375, z1: 1173,
  /** the canal walls and their height above the water */
  wallE: -1446, wallW: -1494, wallH: 7, zMax: 4200,
  /** the open edge (no railing, the LED rail) from the River Bend to the run-off's end */
  open: [375, 1173] as [number, number],
  /** the jet curtain beside the road: 40 nozzles 3 m apart */
  curtain: { x: -1417, z0: 561, z1: 681, n: 40 },
  /** the beach's sand and its three jet fields of 7 by 4 nozzles */
  beach: { x0: -1419, x1: -1325, z0: 450, z1: 860 },
  /** the land arch of the Puente over the run-off: pier faces ±15 from x -1433, rise 8 */
  landArch: { x: -1433, z: 900, span: 30, rise: 8, radius: 18.06, piers: 3.5 },
};

/** The railway cutting and the two road bridges over it (CITY.md 4.5, LANDMARKS 6.2). */
export const RAIL = {
  z: -1470, halfW: 13, depth: 9,
  /** from the tunnel mouth (x) east to the far terrain */
  x0: -1250,
  /** the road bridges: centre x, deck z range */
  bridges: [0, -280],
  deck: [-1483, -1457] as [number, number],
  /** corner pylons: from the road centre, size, height, check radius */
  pylon: { off: 14.7, size: 1.8, h: 3, r: 0.9 },
};

/** The Plaza de la Columna's underpass (sprint only) and its lid (CITY.md 4.5). */
export const UNDERPASS = {
  x: 0,
  /** the floor at 41.8 between z0 and z1; the slot from slot[0] to slot[1] */
  z0: -600, z1: -500, ramp: 130, depth: 8, halfW: 12.5, floorY: 41.8,
  slot: [-730, -370] as [number, number],
  /** the lid: 34 wide, 100 long, 1.2 m slab, 6.9 m clear over the road; the plaza at 49.9 */
  lid: { w: 34, z0: -600, z1: -500, slab: 1.2, clear: 6.9, plazaY: 49.9 },
};

/** The teleférico's line and pylons at t 0.2, 0.45, 0.65, 0.85 (CITY.md 7.9). */
export const TELEFERICO = {
  from: [-1050, -430] as [number, number], to: [-2150, -660] as [number, number],
  pylons: [[-1270, -476], [-1545, -533.5], [-1765, -579.5], [-1985, -625.5]] as [number, number][],
};

/** The Puente de las Nueve Lunas' pier centres (x) at z 900; the land arch's two are its posts. */
export const PUENTE = {
  z: 900, x0: -1261.5, x1: -1541.5, deckY: 17, deckW: 12,
  piers: [-1291.25, -1322.75, -1354.25, -1385.75, -1480.25, -1511.75],
  landPosts: [-1416.25, -1449.75],
};
