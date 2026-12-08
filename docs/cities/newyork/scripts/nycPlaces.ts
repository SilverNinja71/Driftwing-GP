// New York: the placement map as data. Every landmark and scenery zone, with its footprint
// (centre x, z; size w along x, d along z, metres), its top (absolute y, m) and its role.
// Same frame as nycLand.ts. verify.ts checks every footprint against both road corridors and both
// glide corridors.

export type PlaceKind = 'hero' | 'landmark' | 'bridge' | 'rail' | 'district' | 'prop' | 'crowd' | 'water' | 'horizon';

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  x: number; z: number; w: number; d: number;
  /** absolute top height (m) */
  top: number;
  /** absolute base (m), default the ground */
  base?: number;
  /** a footprint that may sit over or under the road (bridge parts, the El): skip the corridor check */
  overRoad?: boolean;
  note: string;
}

export const PLACES: Place[] = [
  // ---------------------------------------------------------------- the Granite Bridge (hero)
  { id: 'granite-tower-e', name: 'Granite Bridge, east tower', kind: 'hero', x: 215, z: 0, w: 18, d: 40, top: 90, overRoad: true, note: 'rain-dark granite, one central lancet arch 26 m wide, spring 48, apex 62; four lamp lanterns and red aviation lights on top; foot in the river 25 m off the Brooklyn bulkhead' },
  { id: 'granite-tower-w', name: 'Granite Bridge, west tower', kind: 'hero', x: -215, z: 0, w: 18, d: 40, top: 90, overRoad: true, note: 'the same; seen from the crown it frames the two Lumen Gate towers 690 m beyond' },
  { id: 'granite-anchorage-e', name: 'East anchorage', kind: 'bridge', x: 400, z: 0, w: 44, d: 44, top: 27, overRoad: true, note: 'granite block, cable shoes on top, deck 24.5 runs over it' },
  { id: 'granite-anchorage-w', name: 'West anchorage', kind: 'bridge', x: -300, z: 0, w: 44, d: 44, top: 27.5, overRoad: true, note: 'granite block, deck 25 runs over it; River Drive passes its east face' },
  { id: 'brooklyn-approach', name: 'Brooklyn approach arches', kind: 'bridge', x: 529, z: 0, w: 258, d: 26, top: 26, overRoad: true, note: 'granite arch viaduct, 24 m bays, arches 9-16 m tall; lit market stalls under the arches' },
  { id: 'manhattan-approach', name: 'Manhattan approach arches', kind: 'bridge', x: -410, z: 0, w: 176, d: 26, top: 27, overRoad: true, note: 'granite arch viaduct ending in the Lumen Leap lip at x -520' },
  // ---------------------------------------------------------------- the river
  { id: 'riveter-bridge', name: 'Riveter Bridge (steel suspension, not raced)', kind: 'landmark', x: 0, z: -1650, w: 1040, d: 30, top: 110, note: 'blue-grey riveted lattice towers at x +-200 (top 110), deck 40, necklace lights; the second big bridge, north' },
  { id: 'northgate-arch', name: 'Northgate Arch (steel through-arch)', kind: 'horizon', x: 0, z: -3600, w: 520, d: 24, top: 95, note: 'far north silhouette, red-lit arch over the river' },
  { id: 'ferry', name: 'Lume ferry in the slip', kind: 'prop', x: 303, z: -215, w: 66, d: 16, top: 17, base: 0, note: 'LUME FERRIES livery, lit decks, passengers waving from the top deck (the slip-gate crowd); stern 16 m clear of the glide line' },
  { id: 'fireboat', name: 'Fireboat', kind: 'prop', x: 0, z: 260, w: 30, d: 8, top: 10, base: 0, note: 'mid-river south of the bridge, three water arcs lit from below (seen from the Quay and the bridge)' },
  { id: 'tug-canal', name: 'Red tug in the canal', kind: 'prop', x: 560, z: 228, w: 10, d: 24, top: 9, base: 0, note: 'waits under the raised bascule leaf' },
  { id: 'barges', name: 'Gravel barges and a crane barge', kind: 'prop', x: 40, z: -700, w: 120, d: 26, top: 30, base: 0, note: 'moored mid-river north of the bridge, work lights' },
  // ---------------------------------------------------------------- Brooklyn
  { id: 'ropewalk-n', name: 'Ropewalk warehouses (north side)', kind: 'district', x: 437, z: -514, w: 246, d: 30, top: 36, note: 'brick, 6-9 storeys, loading docks, iron shutters, water towers; facades 17 m from the start straight' },
  { id: 'ropewalk-s', name: 'Ropewalk warehouses (south side)', kind: 'district', x: 452, z: -447, w: 216, d: 30, top: 32, note: 'brick, fire escapes, lit windows, the start crowd on the loading docks in front' },
  { id: 'orbella-sign', name: 'ORBELLA SUGAR roof sign', kind: 'landmark', x: 296, z: -580, w: 52, d: 40, top: 46, note: 'a 6-storey refinery warehouse with a 10 m red neon sign on a steel frame, facing west over the river; 24 deg right of the start grid' },
  { id: 'start-crowd', name: 'Start crowd', kind: 'crowd', x: 520, z: -464, w: 40, d: 4, top: 7, note: 'umbrellas on the loading dock south of the grid' },
  { id: 'slip-crowd', name: 'Slip-gate crowd', kind: 'crowd', x: 300, z: -320, w: 30, d: 12, top: 7, note: 'on the quay between Wharf Road and the Terminal Loop' },
  { id: 'ferry-terminal', name: 'Ferry terminal', kind: 'landmark', x: 348, z: -215, w: 12, d: 56, top: 22, note: 'iron-and-glass shed at the slip head with a clock turret (top 22)' },
  { id: 'wharf-sheds', name: 'Wharf Road sheds', kind: 'district', x: 300, z: -380, w: 56, d: 70, top: 18, note: 'low brick sheds east of Wharf Road; the river side is open' },
  { id: 'quay-crates', name: 'Quay crates and a rail spur', kind: 'prop', x: 285, z: 30, w: 10, d: 120, top: 9, note: 'land side of the Quay only, under the bridge deck; the river side is open granite with bollards' },
  { id: 'dock-street-n', name: 'Dock Street warehouses (north)', kind: 'district', x: 640, z: 160, w: 200, d: 44, top: 30, note: 'brick and timber, cobbled loading yards' },
  { id: 'dock-street-s', name: 'Dock Street warehouses (south)', kind: 'district', x: 660, z: 245, w: 160, d: 50, top: 28, note: 'between Dock Street and the Heights; steam from manholes at the Jog' },
  { id: 'jog-block', name: 'The Jog block', kind: 'district', x: 360, z: 190, w: 70, d: 50, top: 24, note: 'the corner building the Jog wraps round; neon bar sign NIGHTJAR NOODLES' },
  { id: 'bascule-hut', name: 'Bascule operator hut', kind: 'prop', x: 526, z: 180, w: 12, d: 12, top: 12, note: 'with warning lights, raised barrier arms' },
  { id: 'heights', name: 'The Heights (brownstones on the bluff)', kind: 'district', x: 412, z: 640, w: 225, d: 500, top: 32, note: 'four-storey brownstones 15 m above Dock Street, a lit promenade on the river edge, trees' },
  { id: 'brooklyn-downtown', name: 'Downtown Brooklyn towers', kind: 'horizon', x: 1300, z: -150, w: 600, d: 700, top: 220, note: 'glass and brick towers 120-220 m: the east horizon from the bridge' },
  { id: 'harbour-cranes', name: 'Harbour container cranes', kind: 'horizon', x: 2400, z: 1180, w: 2200, d: 120, top: 80, note: '8 cranes, red lights, a container ship' },
  // ---------------------------------------------------------------- Manhattan
  { id: 'courthouse', name: 'Courthouse (granite colonnade)', kind: 'landmark', x: -440, z: 150, w: 60, d: 50, top: 38, note: 'south of the approach, inside the Flyover' },
  { id: 'lamplighter-park', name: 'Lamplighter Park', kind: 'district', x: -415, z: 65, w: 40, d: 30, top: 12, note: 'trees and lamps inside the Big Left' },
  { id: 'civic-north', name: 'Civic blocks north of the approach', kind: 'district', x: -420, z: -140, w: 200, d: 120, top: 60, note: 'stone office blocks, lit cornices; the exit ramp runs along their east side' },
  { id: 'el-station', name: 'Cannon Street El station', kind: 'rail', x: -640, z: -240, w: 16, d: 60, top: 18, overRoad: true, note: 'iron canopy on the El, 240 m north of the glide' },
  { id: 'lumen-gate-n', name: 'Lumen Gate tower (north)', kind: 'hero', x: -690, z: -38, w: 28, d: 28, top: 150, note: 'screen tower: wrap-around LED skin, fictional brands; with its twin frames the Lumen Leap' },
  { id: 'lumen-gate-s', name: 'Lumen Gate tower (south)', kind: 'hero', x: -690, z: 38, w: 28, d: 28, top: 150, note: 'its twin' },
  { id: 'lumen-ne', name: 'Lumen Square screens (NE)', kind: 'district', x: -800, z: -100, w: 60, d: 40, top: 110, note: 'screen-clad block, ticker band' },
  { id: 'lumen-n', name: 'Lumen Square screens (N)', kind: 'district', x: -910, z: -100, w: 70, d: 50, top: 140, note: 'the biggest screen: the race feed' },
  { id: 'lumen-nw', name: 'Lumen Square screens (NW)', kind: 'district', x: -1040, z: -95, w: 60, d: 40, top: 120, note: 'neon stack' },
  { id: 'lumen-se', name: 'Lumen Square screens (SE)', kind: 'district', x: -790, z: 100, w: 60, d: 40, top: 100, note: 'theatre marquee and screens' },
  { id: 'lumen-s', name: 'Lumen Square screens (S)', kind: 'district', x: -900, z: 100, w: 70, d: 50, top: 130, note: 'screens and a giant animated koi in neon' },
  { id: 'lumen-sw', name: 'Lumen Square screens (SW)', kind: 'district', x: -1060, z: 95, w: 50, d: 40, top: 95, note: 'corner of Lantern Avenue' },
  { id: 'finish-crowd-n', name: 'Finish crowd (north)', kind: 'crowd', x: -880, z: -17, w: 40, d: 6, top: 8, note: 'stands behind the barriers at the line' },
  { id: 'finish-crowd-s', name: 'Finish crowd (south)', kind: 'crowd', x: -880, z: 17, w: 40, d: 6, top: 8, note: 'stands behind the barriers at the line' },
  { id: 'leap-crowd', name: 'Lumen Leap crowd', kind: 'crowd', x: -560, z: 42, w: 40, d: 14, top: 22, note: 'on the roof terrace of a civic building beside the lip' },
  { id: 'landing-crowd', name: 'Landing crowd', kind: 'crowd', x: -760, z: 35, w: 30, d: 8, top: 8, note: 'south edge of the square under the Lumen Gate' },
  { id: 'aurelian', name: 'The Aurelian Building (Art Deco hero tower)', kind: 'hero', x: -1500, z: -300, w: 70, d: 70, top: 380, note: 'original: limestone shaft, green-copper setbacks, a crown of four stacked amber lantern rings and a slim beacon; 5 deg left of the start straight, 11 deg right of the road on the bridge' },
  { id: 'vela', name: 'Vela Tower (glass hero tower)', kind: 'hero', x: -1100, z: 1000, w: 60, d: 60, top: 420, note: 'original: faceted dark glass, a glowing sail-shaped crown; the tallest thing in every southward and westward view' },
  { id: 'clockworks', name: 'Clockworks Building', kind: 'landmark', x: -1035, z: 335, w: 24, d: 24, top: 72, note: 'cast-iron clock tower, four lit faces at 55 m; ahead-right all the way down Lantern Avenue' },
  { id: 'lantern-w', name: 'Lantern Avenue theatres (west)', kind: 'district', x: -1040, z: 150, w: 48, d: 220, top: 70, note: 'marquees with invented shows, canopies' },
  { id: 'lantern-e', name: 'Lantern Avenue theatres (east)', kind: 'district', x: -960, z: 160, w: 40, d: 200, top: 60, note: 'marquees, a parked taxi line at the kerb (13 m out)' },
  { id: 'cedar-cabs-n', name: 'Cedar Lane taxi queue (north)', kind: 'prop', x: -840, z: 275, w: 8, d: 20, top: 2, note: 'yellow cabs waiting at the red light under the tow-ramp flight' },
  { id: 'cedar-cabs-s', name: 'Cedar Lane taxi queue (south)', kind: 'prop', x: -840, z: 325, w: 8, d: 20, top: 2, note: 'the same, south side' },
  { id: 'clock-street-n', name: 'Clock Street blocks (north)', kind: 'district', x: -800, z: 255, w: 230, d: 50, top: 55, note: 'cast-iron lofts' },
  { id: 'clock-street-s', name: 'Clock Street blocks (south)', kind: 'district', x: -800, z: 345, w: 230, d: 50, top: 50, note: 'cast-iron lofts, a tow truck parked at the kerb beside its own lowered flatbed' },
  { id: 'iron-ave-w', name: 'Iron Avenue shops (west)', kind: 'district', x: -680, z: 475, w: 40, d: 250, top: 35, note: 'shops with roll-down shutters behind the El columns' },
  { id: 'iron-ave-e', name: 'Iron Avenue shops (east)', kind: 'district', x: -600, z: 475, w: 40, d: 250, top: 35, note: 'the same' },
  { id: 'pier-street-n', name: 'Pier Street blocks (north)', kind: 'district', x: -450, z: 610, w: 250, d: 40, top: 70, note: 'the street-works site in front: barrels at the kerb, a striped steam stack' },
  { id: 'downtown', name: 'Downtown towers', kind: 'district', x: -800, z: 900, w: 700, d: 360, top: 300, note: 'glass and stone towers 100-300 m south of Pier Street' },
  { id: 'river-drive-wall', name: 'River Drive embankment lamps', kind: 'prop', x: -300, z: 540, w: 10, d: 150, top: 8, note: 'land side of River Drive only; the river side is open' },
  { id: 'midtown', name: 'Midtown towers', kind: 'horizon', x: -1500, z: -1900, w: 1800, d: 1400, top: 330, note: 'Art Deco and glass, 150-330 m: the north-west skyline' },
  { id: 'harbour-statue', name: 'Harbour statue on its island fort', kind: 'horizon', x: -900, z: 3200, w: 120, d: 120, top: 93, note: 'a real 1886 public monument (allowed); a distant 4k-triangle silhouette, torch lit' },
];
