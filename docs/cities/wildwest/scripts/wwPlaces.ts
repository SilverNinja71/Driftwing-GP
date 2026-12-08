// Sundown Mesas placement map: every landmark and zone the checker tests against the roads.
// x, z: centre (m); hx, hz: half sizes before rotation; rot: rad about y (0 = sides along x and z);
// h: height above its base (m); base: absolute base height if fixed (otherwise the ground).
// overhead: it spans a road, so the 2D clearance rule does not apply; `clear` is the headroom (m).

export interface Place {
  name: string;
  group: 'town' | 'rail' | 'mine' | 'gorge' | 'west' | 'flats' | 'circuit' | 'gameplay' | 'fx';
  x: number; z: number; hx: number; hz: number; rot?: number; h: number;
  overhead?: { clear: number; over: string };
  note?: string;
}

export const PLACES: Place[] = [
  // ---------- Goldspur (town site levelled to 120 m; Main Street on x = 0) ----------
  { name: 'Gilded Spur saloon', group: 'town', x: -28.5, z: 42, hx: 11, hz: 15, h: 11, note: 'two storeys, false front, balcony over the boardwalk; the grid is outside its doors' },
  { name: 'Assay office', group: 'town', x: -25.5, z: 8, hx: 8, hz: 9, h: 6 },
  { name: 'Goldspur Mercantile', group: 'town', x: -28.5, z: -28, hx: 11, hz: 13, h: 10, note: 'general store: tall false front, porch of barrels and crates' },
  { name: 'Livery stable', group: 'town', x: -29.5, z: -66, hx: 12, hz: 14, h: 9 },
  { name: 'Blacksmith', group: 'town', x: -25.5, z: -96, hx: 8, hz: 8, h: 6, note: 'open forge: an orange glow after dusk' },
  { name: 'Goldspur Hotel', group: 'town', x: 29.5, z: 42, hx: 12, hz: 16, h: 14, note: 'three storeys, balconies; spectators on them' },
  { name: 'Bank', group: 'town', x: 26.5, z: 8, hx: 9, hz: 10, h: 9 },
  { name: "Sheriff's office", group: 'town', x: 25.5, z: -22, hx: 8, hz: 9, h: 6 },
  { name: 'Barber and bath house', group: 'town', x: 25.5, z: -52, hx: 8, hz: 9, h: 6 },
  { name: 'Telegraph office', group: 'town', x: 25.5, z: -86, hx: 8, hz: 8, h: 6, note: 'its poles follow the railway' },
  { name: 'Boardwalk west', group: 'town', x: -15.6, z: -24, hx: 1.5, hz: 80, h: 0.6, note: 'x -14.1..-17.1, z -104..56; facades from 17.2 m' },
  { name: 'Boardwalk east', group: 'town', x: 15.6, z: -24, hx: 1.5, hz: 80, h: 0.6 },
  { name: 'Back-lot sheds west', group: 'town', x: -70, z: -20, hx: 18, hz: 70, h: 5, note: 'outhouses, wagons, corrals behind the west row' },
  { name: 'Back-lot sheds east', group: 'town', x: 72, z: -10, hx: 20, hz: 80, h: 5 },
  { name: 'Water tower', group: 'town', x: 8, z: -221, hx: 5, hz: 5, h: 20, note: 'painted GOLDSPUR; dead ahead up Main Street; spout swung over the track' },
  { name: 'Goldspur depot', group: 'rail', x: 92, z: -212, hx: 18, hz: 6, h: 8, note: 'station, platform x 40..140 on the south side of the track' },
  { name: 'Idling locomotive', group: 'rail', x: 150, z: -241, hx: 9, hz: 2, h: 5, note: 'static, on a siding north of the main line, steam drifting; the Sundown Mail is a second, scripted train' },
  { name: 'Church', group: 'circuit', x: 12, z: 206, hx: 8, hz: 14, h: 9, note: 'white clapboard, bell tower 18 m; inside Church Corner' },
  { name: 'Boot Hill', group: 'circuit', x: -40, z: 192, hx: 24, hz: 22, h: 6, note: 'graveyard on a knoll (terrain bump), wooden crosses against the sky' },
  { name: 'Stockyards', group: 'circuit', x: -270, z: -48, hx: 44, hz: 58, h: 3, note: 'timber pens, cattle (instanced), dust' },
  { name: 'Windmill pump', group: 'town', x: -120, z: 60, hx: 4, hz: 4, h: 14, note: 'multi-blade windmill and a stock tank' },
  // ---------- the railway ----------
  { name: 'Washout Trestle', group: 'rail', x: -610, z: -237, hx: 55, hz: 4, rot: 0.055, h: 14, overhead: { clear: 10.5, over: 'Sundown Run in Long Wash' }, note: 'timber trestle, deck at 125.6-126.0 m; bents clear of the corridor' },
  { name: 'The Cut', group: 'rail', x: -1350, z: -508, hx: 125, hz: 6, h: 0, note: 'rail notch through the Reef, floor 147-150 m, walls 60 m' },
  { name: 'Sundown Trestle', group: 'gorge', x: -1657, z: -510, hx: 85, hz: 4, h: 75, note: 'tall timber trestle, deck 150.5 m, bents on the river bed at ~76 m' },
  // ---------- Last Chance Mine ----------
  { name: 'Headframe', group: 'mine', x: -1162, z: -618, hx: 6, hz: 6, h: 22, note: 'timber headframe with sheave wheel' },
  { name: 'Hoist house', group: 'mine', x: -1188, z: -628, hx: 9, hz: 6, h: 7 },
  { name: 'Stamp mill', group: 'mine', x: -1172, z: -522, hx: 14, hz: 12, h: 16, note: 'tin roofs stepping down towards the railway; a loading chute over a siding' },
  { name: 'Ore tramway', group: 'mine', x: -1166, z: -572, hx: 2, hz: 46, h: 20, overhead: { clear: 12, over: 'Sundown Run in the mine yard' }, note: 'cable buckets from the headframe to the mill; towers outside the road' },
  { name: 'Tailings heap', group: 'mine', x: -1120, z: -650, hx: 40, hz: 25, h: 9, note: 'pale yellow spoil fan' },
  { name: 'East portal (Last Chance Tunnel)', group: 'mine', x: -1233, z: -563.5, hx: 3, hz: 12, h: 12, overhead: { clear: 7, over: 'Sundown Run' }, note: 'timbered portal in the Reef\'s cliff, lanterns' },
  { name: 'West portal (Last Chance Tunnel)', group: 'mine', x: -1441, z: -560, hx: 3, hz: 12, h: 12, overhead: { clear: 7, over: 'Sundown Run' }, note: 'frames the arch and the sun' },
  // ---------- Sundown Gorge and the west bench ----------
  { name: 'Narrows Bridge', group: 'gorge', x: -1648, z: -670, hx: 40, hz: 6, h: 9, overhead: { clear: 6.5, over: 'Sundown Run (through truss)' }, note: 'timber-and-iron through truss, deck ~152 m, 77 m over the river' },
  { name: 'Sundown Arch', group: 'west', x: -1862, z: -560, hx: 8, hz: 30, h: 42, overhead: { clear: 34, over: 'Sundown Run' }, note: 'natural sandstone arch: legs at z -590..-577 and -543..-530, 34 m clear span, 34 m clear height' },
  { name: 'East-rim spectators', group: 'gameplay', x: -1540, z: -532, hx: 10, hz: 6, h: 2, note: 'south of the lip, behind a rope; the train passes below them' },
  { name: 'West-rim spectators', group: 'gameplay', x: -1805, z: -590, hx: 12, hz: 6, h: 2, note: 'north of the landing, by the arch\'s foot' },
  
  // ---------- the Sundown Flats ----------
  { name: 'Finish water stop', group: 'flats', x: -3240, z: -446, hx: 8, hz: 8, h: 14, note: 'water tank on the railway, wagons and the finish crowd' },
  { name: 'Finish crowd', group: 'gameplay', x: -3236, z: -530, hx: 14, hz: 5, h: 2, note: 'wagons and horses south of the line' },
  { name: 'Wagon train camp', group: 'flats', x: -3000, z: -700, hx: 40, hz: 25, h: 4, note: 'covered wagons in a circle, campfire glow after sunset' },
  // ---------- the circuit (Goldspur Loop) extras ----------

  { name: 'Gully spectators', group: 'gameplay', x: -282, z: 244, hx: 12, hz: 6, h: 2, note: 'south of the lip on the gully\'s west rim' },
  { name: 'Start crowd west', group: 'gameplay', x: -15.8, z: 42, hx: 1.2, hz: 12, h: 2, note: 'on the saloon boardwalk' },
  { name: 'Start crowd east', group: 'gameplay', x: 15.8, z: 42, hx: 1.2, hz: 12, h: 2, note: 'on the hotel boardwalk and balconies' },
  // ---------- hero cacti (13-15 m candelabra cacti placed for silhouettes) and dust devils ----------
  { name: 'Hero cactus: Rail Run north', group: 'fx', x: -150, z: -195, hx: 2, hz: 2, h: 13, note: 'between the road and the railway, against the sun from Depot Corner' },
  { name: 'Hero cactus: Rail Run south', group: 'fx', x: -470, z: -130, hx: 2, hz: 2, h: 14, note: 'on the left before Wash Turn' },
  { name: 'Hero cactus: east rim', group: 'fx', x: -1525, z: -592, hx: 2, hz: 2, h: 15, note: 'north of the lip: in frame right as the car leaves the tunnel' },
  { name: 'Hero cactus: west rim', group: 'fx', x: -1835, z: -612, hx: 2, hz: 2, h: 14, note: 'north of the landing straight, beside the arch' },
  { name: 'Hero cactus: Sundown Grade', group: 'fx', x: -2600, z: -625, hx: 2, hz: 2, h: 13, note: 'on a crest of the esses, against the setting sun' },
  { name: 'Dust devil: Sundown Flats', group: 'fx', x: -2950, z: -720, hx: 60, hz: 60, h: 80, note: 'north of the Lake Road (on the right); wanders inside this box, drifts ENE with the wind' },
  { name: 'Dust devil: Sundown Gap', group: 'fx', x: -3700, z: -640, hx: 60, hz: 60, h: 80, note: 'west of the finish, on the sun\'s bearing from the Lake Road: backlit against the Sundown Gap' },
  { name: 'Dust devil: badlands', group: 'fx', x: 250, z: 620, hx: 60, hz: 60, h: 70, note: 'south of town, seen from Church Corner and Boot Hill Bends' },
];

/** ramps (believable kickers in one lane) and rings (glowing hoops in the air) */
export const RAMPS = [
  { id: 'R1', name: 'Slickrock Ramp', route: 'sundown', at: [-609.7, -326.2], lane: 'left', note: 'a sandstone ledge across the wash floor, 90 m past the Washout Trestle; lands before the braking for the Bends' },
  { id: 'R2', name: 'Culvert Jump', route: 'sundown', at: [-2318, -577], lane: 'both', note: 'the road humps over a flood culvert' },
  { id: 'R3', name: 'Cattle Chute', route: 'goldspur', at: [-349, 30], lane: 'right', note: 'a loading-chute ramp' },
  { id: 'R4', name: 'Ore-cart Plank', route: 'sundown', at: [-1128, -581], lane: 'right', note: 'optional: planks over an ore-cart track in the mine yard' },
] as const;

export const RINGS = [
  { id: 'A', name: 'Sundown Ring', route: 'sundown', note: 'over the middle of the gorge on the glide line, facing west' },
  { id: 'B', name: 'Culvert Ring', route: 'sundown', note: 'over R2\'s landing' },
  { id: 'C', name: 'Chute Ring', route: 'goldspur', note: 'over R3\'s landing' },
] as const;
