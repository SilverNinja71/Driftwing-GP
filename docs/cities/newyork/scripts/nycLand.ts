// New York (Driftwing GP world tour): layout data for the "Rainlight" city.
// Local frame for the whole city: +x east (Brooklyn), +z south (the harbour), y up, metres.
// Water level y = 0. Origin: mid-span of the Granite Bridge, on the race centreline.
// Pure TS, no three.js. The route defs use the game's RouteDef / RoutePoint / WingGateDef shapes.


// ---------------------------------------------------------------------------------------------
// small maths
// ---------------------------------------------------------------------------------------------
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// TERRAIN AND WATER
// ---------------------------------------------------------------------------------------------

export const WATER_Y = 0;
/** street level next to the water, both banks (m above the water) */
export const STREET_Y = 5;

/** Manhattan's shore (the west bank of the river, south round the island's tip and north up the
 *  far river), listed with the land on the RIGHT of the walking direction. */
export const MANHATTAN_SHORE: [number, number][] = [
  [-262, -5200], [-250, -3000], [-242, -1500], [-240, -800], [-240, 900], [-262, 1060],
  [-330, 1210], [-450, 1330], [-640, 1420], [-900, 1470], [-1200, 1470], [-1550, 1420],
  [-1900, 1300], [-2250, 1080], [-2550, 760], [-2760, 300], [-2860, -400], [-2900, -1500],
  [-2950, -3000], [-3050, -5200],
];

/** Brooklyn's shore: the east bank, the Ferry Slip, the canal and the harbour shore, listed north to
 *  south then east, with the land on the LEFT of the walking direction. */
export const BROOKLYN_SHORE: [number, number][] = [
  [262, -5200], [250, -3000], [243, -1500], [240, -800],
  // the Ferry Slip: 60 m wide, cut 100 m into the wharf
  [240, -245], [340, -245], [340, -185], [240, -185],
  [240, 820], [300, 900], [420, 935], [540, 950],
  // the Gowan Canal: 40 m wide, from the harbour north to its head 80 m past Dock Street
  [540, 120], [580, 120], [580, 955],
  [900, 1000], [1300, 1060], [1800, 1180], [2400, 1260], [3200, 1240], [4200, 1150], [5600, 1100],
];

/** Signed distance from a polyline "shore" (positive on the land side), plus the nearest segment. */
function shoreDistance(pl: [number, number][], landOnRight: boolean, x: number, z: number): number {
  let best = Infinity, sign = 1;
  for (let i = 1; i < pl.length; i++) {
    const [ax, az] = pl[i - 1], [bx, bz] = pl[i];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) {
      best = d;
      // side of the segment: cross > 0 means the point is to the right of a->b in an x-east,
      // z-south frame (right of forward (dx, dz) is (-dz, dx))
      const cross = (x - ax) * -dz + (z - az) * dx;
      sign = (cross > 0) === landOnRight ? 1 : -1;
    }
  }
  return best * sign;
}

/** distance into Manhattan's land (negative in the water) */
export const manhattanLand = (x: number, z: number) => shoreDistance(MANHATTAN_SHORE, true, x, z);
/** distance into Brooklyn's land (negative in the water) */
export const brooklynLand = (x: number, z: number) => shoreDistance(BROOKLYN_SHORE, false, x, z);

/** Brooklyn Heights-style bluff: brownstones 15 m above Dock Street, over the harbour. */
export function bluff(x: number, z: number) {
  // a rounded rectangle from x 300..525, z 380..900, its north face a 20 m slope down to Dock Street
  const inX = smoothstep(285, 305, x) * (1 - smoothstep(520, 535, x));
  const inZ = smoothstep(345, 395, z) * (1 - smoothstep(905, 930, z));
  return 15 * inX * inZ;
}

/** The cliffs across the far (west) river, for the west horizon. */
export function palisades(x: number, z: number) {
  return 95 * smoothstep(-3500, -3900, x) * (0.85 + 0.15 * Math.sin(z * 0.0021));
}

/** The far side of the harbour (south horizon): low wooded hills with lights, 4.3 km out. */
export function farShore(x: number, z: number) {
  return 70 * smoothstep(4200, 4900, z) * (0.6 + 0.25 * Math.sin(x * 0.0013) + 0.15 * Math.sin(x * 0.0041 + 1.3));
}

/** Natural height of the city before any road is carved (m). */
export function nyNaturalHeight(x: number, z: number): number {
  const dm = manhattanLand(x, z);
  const db = brooklynLand(x, z);
  const d = Math.max(dm, db); // how far onto land (negative = water)
  if (d < 0) {
    // the river bed: a bulkhead drop of 9 m, then shelving to 14 m deep
    const bed = -9 - 5 * smoothstep(0, 120, -d);
    // the far shores (the west cliffs, the harbour's far side) rise out of the water again
    return Math.max(bed, palisades(x, z) - 20, farShore(x, z) - 20);
  }
  if (d < 1.5) return lerp(-9, STREET_Y, d / 1.5); // the bulkhead face (a stone/timber sea wall kit hides it)
  let h = STREET_Y;
  if (dm > 0) {
    // Manhattan rises gently inland: +1.5 m by Lantern Avenue, +4 m two kilometres in
    h += 1.5 * smoothstep(0, 760, dm) + 2.5 * smoothstep(760, 2600, dm);
  } else {
    // Brooklyn: level along the wharf, rising to +5 m two kilometres inland, plus the bluff
    h += 0.5 * smoothstep(0, 600, db) + 4.5 * smoothstep(600, 2600, db) + bluff(x, z);
  }
  return h + palisades(x, z);
}

export type NyZone = 'river' | 'wharf' | 'heights' | 'brooklyn' | 'civic' | 'lumen' | 'midtown' | 'downtown' | 'manhattan' | 'cliffs' | 'farshore';

/** What kind of city this is (drives the building kit, the ground colours and the props). */
export function nyZoneAt(x: number, z: number): NyZone {
  if (nyNaturalHeight(x, z) < 0.5) return 'river';
  if (x < -3300) return 'cliffs';
  if (z > 3000) return 'farshore';
  if (x > 0) {
    if (bluff(x, z) > 7) return 'heights';
    if (x < 1000 && z > -900 && z < 600) return 'wharf';
    return 'brooklyn';
  }
  if (x > -660 && z > -420 && z < 420) return 'civic';
  if (x > -1080 && x <= -660 && z > -70 && z < 70) return 'lumen';
  if (z < -1150) return 'midtown';
  if (z > 640) return 'downtown';
  return 'manhattan';
}

// ---------------------------------------------------------------------------------------------
// THE GRANITE BRIDGE (the hero bridge) and the approaches: road heights along the race centreline
// ---------------------------------------------------------------------------------------------

export const GRANITE = {
  /** race roadway centreline = bridge axis */
  z: 0,
  towerX: [-215, 215] as const,
  anchorX: [-300, 400] as const,
  deckAtTower: 27, deckCrown: 30, deckAnchorW: 25, deckAnchorE: 24.5,
  towerTop: 90, archClearWidth: 26, archSpring: 48, archApex: 62,
  /** two main cables at z +-11: the 24 m deck (road corridor +-8.5, a 2.5 m promenade each side
   *  with the hangers at its outer edge) passes through the 26 m arch with 1 m to spare */
  cableSaddle: 86, cableLow: 34, cablePlanes: [-11, 11] as const,
  /** tower footprint: 18 m along the bridge (x), 40 m across (z); the arch is the middle 26 m */
  towerFoot: { alongX: 18, acrossZ: 40 },
  /** anchorage blocks: 44 m along x, 44 m across, top 2 m above the deck */
  anchorage: { alongX: 44, acrossZ: 44 },
};

/** Road surface height on the bridge and its approaches, as a function of x on the axis (z = 0). */
export function graniteDeckY(x: number): number {
  const g = GRANITE;
  if (x >= g.towerX[0] && x <= g.towerX[1]) return g.deckCrown - (g.deckCrown - g.deckAtTower) * (x / g.towerX[1]) ** 2;
  if (x > g.towerX[1]) return lerp(g.deckAtTower, g.deckAnchorE, clamp((x - g.towerX[1]) / (g.anchorX[1] - g.towerX[1]), 0, 1));
  return lerp(g.deckAtTower, g.deckAnchorW, clamp((g.towerX[0] - x) / (g.towerX[0] - g.anchorX[0]), 0, 1));
}


// ---------------------------------------------------------------------------------------------
// THE EL (the elevated railway): Iron Avenue, x = -640, north-south across the whole map
// ---------------------------------------------------------------------------------------------
export const EL = {
  x: -640,
  /** from the north (Midtown) to the south (it bends west into Downtown past z = 1100) */
  z0: -1700, z1: 1150,
  /** street level under it, the girders' underside, the rails, a train's roof (m, absolute) */
  street: 5.5, underside: 10.7, rail: 11.8, trainRoof: 15.6,
  /** deck width (two tracks) and the two column rows along the kerbs */
  deckW: 10, colX: [-654, -626] as const, colStep: 15,
};
