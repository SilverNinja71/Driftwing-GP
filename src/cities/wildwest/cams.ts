// Camera spots for capture (CITY.md §12.5, D24): GAMEPLAY's S1-S14 (Sundown Run) and C1-C5 (Goldspur
// Loop), ported from docs/cities/wildwest/gp/cams.json as typed data. §15.5's screenshots and the
// measure plan's `cam` shots use them; nothing in the game reads them until E7. Tier 1b adds the
// replay's set pieces (GAMEPLAY 5.2), the trailer's cut (5.3), the 15 photo spots (6) and the title
// spot (LAYOUT 5.1), as data for capture scripts and photo notes (D24). Pure TS (no three.js).
//
// A look target is a road metre ('road:<s>'), a point along the route's first wing gate's glide
// ('glide:<t>', t 0..1 from the lip to the landing), or a world point [x, y, z]. A camera looks at
// the middle of its targets (camLook).

import { glideShape, type Track } from '../../world/track';

export type CamLook = `road:${number}` | `glide:${number}` | [number, number, number];

export interface CamSpot {
  id: string;
  name: string;
  route: 'wildwest-sundown' | 'wildwest-goldspur';
  /** the camera (m, world) */
  at: [number, number, number];
  /** what it frames */
  look: CamLook[];
}

export const CAMS: CamSpot[] = [
  { id: 'S1', name: 'Depot Corner crane (LANDMARKS P3)', route: 'wildwest-sundown', at: [16, 142, -214], look: ['road:190', 'road:215', 'road:240'] },
  { id: 'S2', name: 'Tie-Pile side, south verge', route: 'wildwest-sundown', at: [-122, 121.6, -147], look: ['road:310', 'road:330', [-140, 128, -160], [-165, 122, -161]] },
  // S3 stood at (-626, 117.6, -280), on R1's slickrock ledge, inside one of its spectators (fix1): moved 22 m on, off the ledges
  { id: 'S3', name: 'Washout Trestle low (LANDMARKS P3)', route: 'wildwest-sundown', at: [-623, 116.2, -258], look: ['road:850', 'road:870', 'road:890'] },
  { id: 'S4', name: 'Slickrock side, east cutbank', route: 'wildwest-sundown', at: [-594, 118.5, -300], look: ['road:910', 'road:922', [-607.5, 124, -327], 'road:960'] },
  { id: 'S5', name: 'tunnel set piece (LAYOUT), 11 m past the west portal, north verge', route: 'wildwest-sundown', at: [-1452, 156.5, -570], look: ['road:1940', 'road:1966', 'road:1990'] },
  { id: 'S6', name: 'lip side, north verge 19 m before the lip (outside the wall line)', route: 'wildwest-sundown', at: [-1536, 160.5, -572], look: ['road:2066', 'glide:0.05', 'glide:0.15', 'glide:0.3'] },
  { id: 'S7', name: 'east-rim crowd, over their hats', route: 'wildwest-sundown', at: [-1536, 162, -528], look: ['glide:0.1', 'glide:0.3', 'glide:0.5'] },
  { id: 'S8', name: 'river low (LANDMARKS P3)', route: 'wildwest-sundown', at: [-1640, 80, -580], look: ['glide:0.3', 'glide:0.413', 'glide:0.55'] },
  { id: 'S9', name: 'south of the glide, beside the Sundown Trestle, above the train', route: 'wildwest-sundown', at: [-1650, 163, -486], look: ['glide:0.25', 'glide:0.413', 'glide:0.6'] },
  { id: 'S10', name: 'heli, north of the glide over the Narrows', route: 'wildwest-sundown', at: [-1660, 232, -775], look: ['glide:0.15', 'glide:0.413', 'glide:0.75'] },
  { id: 'S11', name: 'west rim head-on, north verge past the landing', route: 'wildwest-sundown', at: [-1802, 153.5, -575], look: ['glide:0.55', 'glide:0.8', 'glide:0.95', 'road:2500'] },
  { id: 'S12', name: 'Sundown Arch low (LAYOUT)', route: 'wildwest-sundown', at: [-1905, 151.5, -548], look: ['road:2530', 'road:2556', 'road:2575'] },
  // S13 stood 7 m behind the s 3,006 checkpoint's flag, which filled the frame, and faced away from the culvert
  // (fix2): now on the same verge 35 m before the culvert, framing its headwall, R2 and the flight past the flag
  { id: 'S13', name: 'Culvert side, south verge before the headwall', route: 'wildwest-sundown', at: [-2221.4, 141, -634.8], look: ['road:2960', 'road:2990', 'road:3020'] },
  // S14 stood at (-3236, 106, -532), inside the finish crowd's box with figures 0.6 m off (Tier 1b): now 3.5 m
  // behind its back row, over their hats, so the crowd frames the run-in to the line
  { id: 'S14', name: 'finish crowd, over their hats', route: 'wildwest-sundown', at: [-3236, 107.6, -524], look: ['road:3900', 'road:3960', 'road:3976'] },
  // C1 stood beside the chute's end looking down the run-out, with R3 (s 610), the chute and the pens all
  // outside the frame (fix2): now 28 m on, on the east verge looking back at the lip, the chute and the pens
  { id: 'C1', name: 'Cattle Chute low, east verge', route: 'wildwest-goldspur', at: [-330, 120.6, -24], look: ['road:600', 'road:612', [-320, 121, -64]] },
  // C2 stood 16 m from the glide's line and looked 45° up at it: sky only (fix2). Now 72 m down the gully's
  // floor, so its cutbanks frame the glide crossing overhead
  { id: 'C2', name: 'gully floor, down the wash from the glide', route: 'wildwest-goldspur', at: [-187, 109.5, 288], look: ['glide:0.3', 'glide:0.45', 'glide:0.6'] },
  { id: 'C3', name: 'gully crowd (LAYOUT box)', route: 'wildwest-goldspur', at: [-282, 122, 246], look: ['glide:0.05', 'glide:0.2', 'glide:0.45'] },
  { id: 'C4', name: 'gully far rim, south verge past the landing, head-on', route: 'wildwest-goldspur', at: [-96, 122, 230], look: ['glide:0.5', 'glide:0.8', 'glide:0.95'] },
  { id: 'C5', name: 'Church Corner crane', route: 'wildwest-goldspur', at: [30, 140, 176], look: ['road:1360', 'road:1383', 'road:1405'] },
];

export const CAM_BY_ID: Record<string, CamSpot> = Object.fromEntries(CAMS.map((c) => [c.id, c]));

/** One look target in the world, on a track of the spot's route. */
export function lookPoint(track: Track, l: CamLook): [number, number, number] {
  if (Array.isArray(l)) return l;
  const [kind, v] = l.split(':');
  const n = Number(v);
  if (kind === 'road') {
    const i = track.idx(Math.round(n / track.ds));
    return [track.x[i], track.y[i] + 1, track.z[i]];
  }
  const g = track.gates[0];
  if (!g) throw new Error(`${track.def.id} has no wing gate for ${l}`);
  return [
    g.start[0] + (g.target[0] - g.start[0]) * n,
    g.start[1] + (g.target[1] - g.start[1]) * n + g.apex * glideShape(n),
    g.start[2] + (g.target[2] - g.start[2]) * n,
  ];
}

/** Where a spot's camera looks: the middle of its targets. */
export function camLook(track: Track, c: CamSpot): [number, number, number] {
  const ps = c.look.map((l) => lookPoint(track, l));
  return [0, 1, 2].map((k) => ps.reduce((a, p) => a + p[k], 0) / ps.length) as [number, number, number];
}

// ---------------------------------------------------------------- Tier 1b: set pieces, trailer, photo, title

export type RouteId = CamSpot['route'];
export type EventId = 'wildwest-sundown-run' | 'wildwest-first-light' | 'wildwest-prospectors-drift' | 'wildwest-beat-the-sundown' | 'wildwest-lantern-night';

/** A replay set piece (GAMEPLAY 5.2, with LAYOUT 4.8's shots): used once a replay as the leader passes
 *  `s`. `at` and `look` are G4's asks; without them the director's own camera for the kind applies.
 *  `side` (glide only): +1 frames the glide from the line's right. */
export interface SetPiece {
  route: RouteId;
  s: number;
  kind: 'crane' | 'low' | 'tunnel' | 'glide';
  at?: [number, number, number];
  look?: [number, number, number];
  side?: 1 | -1;
  name: string;
}

export const SET_PIECES: SetPiece[] = [
  { route: 'wildwest-sundown', s: 215, kind: 'crane', at: [16, 142, -214], name: 'Depot Corner, over the water tower\'s shoulder' },
  { route: 'wildwest-sundown', s: 316, kind: 'low', at: [-122, 121.6, -147], look: [-140, 128, -160], name: 'the Tie-Pile flight, the train behind' },
  // GAMEPLAY's (-626, 117.6, -280) stands on R1's slickrock ledge among its spectators: S3's spot (fix1)
  { route: 'wildwest-sundown', s: 870, kind: 'low', at: [-623, 116.2, -258], look: [-605.6, 120, -236.3], name: 'the field under the Mail\'s coaches' },
  { route: 'wildwest-sundown', s: 1966, kind: 'tunnel', at: [-1452, 156.5, -571.5], look: [-1441, 157, -560], name: 'the burst out of the west portal (L14: 0.5 m outside the wall line)' },
  { route: 'wildwest-sundown', s: 2080, kind: 'glide', side: 1, name: 'glideSide from the north: the Sundown Trestle and the train behind' },
  { route: 'wildwest-sundown', s: 2556, kind: 'low', at: [-1905, 151.5, -548], look: [-1857, 150, -560], name: 'through Sundown Arch, looking back east' },
  { route: 'wildwest-goldspur', s: 610, kind: 'low', at: [-330, 120.6, -24], look: [-342, 120, -59], name: 'R3 beside the pens (C1\'s spot, fix2)' },
  { route: 'wildwest-goldspur', s: 954, kind: 'glide', name: 'across Rattlesnake Gully' },
  { route: 'wildwest-goldspur', s: 1383, kind: 'crane', at: [30, 140, 176], look: [20, 121, 252], name: 'Church Corner and Boot Hill, from over the church\'s side' },
];

/** One cut of the trailer (GAMEPLAY 5.3): a capture spot (CAMS id, or 'title'), held `secs` at `speed`. */
export interface TrailerShot {
  n: number;
  name: string;
  cam: string;
  secs: number;
  speed: number;
  event: EventId;
  hour: number;
  /** the main cut (the leap, about 11 s) or one of the two extra beats */
  beat: 'leap' | 'gully' | 'night';
}

export const TRAILER: TrailerShot[] = [
  { n: 1, name: 'Out of the dark', cam: 'S5', secs: 1.0, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 2, name: 'Over the crowd', cam: 'S7', secs: 1.2, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 3, name: 'Into the sun', cam: 'S6', secs: 1.5, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 4, name: 'The whole gorge', cam: 'S10', secs: 2.0, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 5, name: 'With the train', cam: 'S9', secs: 1.5, speed: 0.5, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 6, name: 'From the river', cam: 'S8', secs: 1.2, speed: 0.5, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 7, name: 'Head-on', cam: 'S11', secs: 1.2, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 8, name: 'Through the arch', cam: 'S12', secs: 1.5, speed: 1, event: 'wildwest-sundown-run', hour: 18.86, beat: 'leap' },
  { n: 9, name: 'The gully crowd, the sun on the butte', cam: 'C3', secs: 1.2, speed: 1, event: 'wildwest-first-light', hour: 6.525, beat: 'gully' },
  { n: 10, name: 'The gully floor, the car over the ring', cam: 'C2', secs: 1.2, speed: 0.5, event: 'wildwest-first-light', hour: 6.525, beat: 'gully' },
  { n: 11, name: 'The far rim, head-on, the church behind', cam: 'C4', secs: 1.2, speed: 1, event: 'wildwest-first-light', hour: 6.525, beat: 'gully' },
  { n: 12, name: 'Main Street by lamplight', cam: 'title', secs: 1.5, speed: 1, event: 'wildwest-lantern-night', hour: 21.0, beat: 'night' },
  { n: 13, name: 'Six cars in the air over the Rail Run', cam: 'S2', secs: 1.5, speed: 0.5, event: 'wildwest-lantern-night', hour: 21.0, beat: 'night' },
];

/** The title shot (LAYOUT 5.1): the hero camera ahead of the pole car and to its left (west), 7.8 m
 *  out and 20° off its nose (it swings 7-34°), looking back south-south-east down Main Street; lookUp
 *  1.4 m takes in the hotel's balconies. */
export const TITLE = {
  side: -1 as const, lookUp: 1.4, out: 7.8, swing: [7, 34] as [number, number],
  event: 'wildwest-sundown-run' as EventId, hour: 18.55, car: 'road:36' as CamLook,
  at: [-2.7, 121.1, 32.7] as [number, number, number],
  look: [0, 121.3, 40] as [number, number, number],
};

/** A photo-mode spot (GAMEPLAY 6). Photo mode keeps its camera within 40 m of its target and the target
 *  within 40 m of the car, so `look` is that target: where the car is far, it stands between. */
export interface PhotoSpot {
  id: string;
  name: string;
  route: RouteId;
  event: EventId;
  /** the hour to shoot at (the event's own, or a slider suggestion) */
  hour: number;
  /** when to pause, in GAMEPLAY 6's words */
  pause: string;
  /** where the car is at the pause */
  car: CamLook;
  at: [number, number, number];
  look: CamLook;
  /** photo mode's field of view (vertical, degrees), frame and filter */
  fov: number;
  frame: 'Screen' | '16:9' | 'Cinema' | 'Square' | '4:5';
  filter?: 'Vivid' | 'Warm film' | 'Chrome' | 'Matte' | 'Mono';
  ev?: number;
}

export const PHOTOS: PhotoSpot[] = [
  { id: 'P1', name: 'The grid at golden hour', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.55, pause: 'on the grid before GO', car: 'road:36', at: TITLE.at, look: TITLE.look, fov: 35, frame: 'Cinema', filter: 'Warm film' },
  { id: 'P2', name: 'Depot Corner flare', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.6, pause: 'mid-drift, s 215-240', car: 'road:228', at: [-5.1, 120.8, -143.1], look: 'road:228', fov: 28, frame: '16:9', filter: 'Warm film', ev: -0.3 },
  { id: 'P3', name: 'Tie-Pile Jump with the train', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.62, pause: 'mid-flight through the Tie-Pile Ring, s 330-360', car: [-131.7, 129.3, -157.7], at: [-122, 121.6, -147], look: [-131.7, 129.3, -157.7], fov: 40, frame: '16:9' },
  { id: 'P4', name: 'Under the trestle', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.65, pause: 's 865-875, under the Mail\'s coaches', car: 'road:870', at: [-623, 116.2, -258], look: [-614.3, 117, -247.2], fov: 24, frame: 'Cinema' },
  { id: 'P5', name: 'Slickrock', route: 'wildwest-sundown', event: 'wildwest-prospectors-drift', hour: 17.0, pause: 'mid-flight, s 935-960', car: 'road:948', at: [-594, 118.5, -300], look: 'road:948', fov: 35, frame: '16:9', filter: 'Vivid' },
  { id: 'P6', name: 'Prospector\'s Bends', route: 'wildwest-sundown', event: 'wildwest-prospectors-drift', hour: 17.0, pause: 'full drift into the right-hander, s 1,262-1,290', car: 'road:1276', at: [-806.5, 143, -476.8], look: 'road:1276', fov: 50, frame: '16:9', filter: 'Chrome' },
  { id: 'P7', name: 'The mine yard', route: 'wildwest-sundown', event: 'wildwest-prospectors-drift', hour: 12.2, pause: 's 1,680-1,700, under the ore tramway (or 20.9 for the lanterns)', car: 'road:1690', at: [-1166, 158.2, -547], look: 'road:1690', fov: 30, frame: '4:5' },
  { id: 'P8', name: 'The leap in the ring', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.86, pause: 'glide t 0.38-0.41', car: 'glide:0.4', at: [-1637.1, 161.9, -556.5], look: 'glide:0.4', fov: 30, frame: 'Cinema', filter: 'Warm film' },
  { id: 'P9', name: 'The Narrows truss', route: 'wildwest-sundown', event: 'wildwest-prospectors-drift', hour: 17.0, pause: 'on the road round the gorge, s 2,240-2,280', car: 'road:2260', at: [-1624.1, 154.1, -679.1], look: 'road:2260', fov: 20, frame: '16:9', filter: 'Mono' },
  { id: 'P10', name: 'Sundown Arch', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 18.9, pause: 's 2,540-2,556', car: 'road:2548', at: [-1819.1, 150.7, -557.9], look: [-1849.1, 155.7, -559.9], fov: 24, frame: 'Cinema' },
  { id: 'P11', name: 'The Grade saguaro', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 19.0, pause: 's 3,310-3,330', car: 'road:3320', at: [-2559.2, 119.6, -570.4], look: 'road:3320', fov: 35, frame: '16:9' },
  { id: 'P12', name: 'The dry lake', route: 'wildwest-sundown', event: 'wildwest-sundown-run', hour: 19.15, pause: 'in the run-off after the finish, s 3,990-4,050', car: 'road:4020', at: [-3265.5, 104.7, -551], look: [-3285, 106.5, -551], fov: 45, frame: '16:9' },
  { id: 'P13', name: 'Cattle Chute', route: 'wildwest-goldspur', event: 'wildwest-first-light', hour: 6.0, pause: 'mid-flight through the Chute Ring, loop s 625-650', car: [-343.8, 128, -24.1], at: [-330, 120.6, -24], look: [-343.8, 128, -24.1], fov: 40, frame: '16:9' },
  { id: 'P14', name: 'The gully at sunrise', route: 'wildwest-goldspur', event: 'wildwest-first-light', hour: 6.525, pause: 'glide t 0.40, lap 3', car: 'glide:0.4', at: [-209.4, 124.2, 215.8], look: 'glide:0.4', fov: 30, frame: 'Cinema', filter: 'Warm film' },
  // D34: on the path below Boot Hill's fence, outside it (24 m from the knoll's middle, the fence at 20.5),
  // looking east past the fence's south-east arc (the frame's left edge) to the church and Church Corner;
  // no cross stands between the camera and its target
  { id: 'P15', name: 'Church Corner from below Boot Hill', route: 'wildwest-goldspur', event: 'wildwest-first-light', hour: 5.8, pause: 'mid-drift into Church Corner, loop s 1,383 (or Lantern Night, 21.0)', car: 'road:1383', at: [-46, 123.7, 215.5], look: [-8, 121.5, 224.3], fov: 35, frame: '16:9', filter: 'Matte' },
];

/** Each event's route. */
export const EVENT_ROUTE: Record<EventId, RouteId> = {
  'wildwest-sundown-run': 'wildwest-sundown', 'wildwest-prospectors-drift': 'wildwest-sundown',
  'wildwest-first-light': 'wildwest-goldspur', 'wildwest-beat-the-sundown': 'wildwest-goldspur', 'wildwest-lantern-night': 'wildwest-goldspur',
};

/** A trailer cut's capture spot (the 'title' cut uses TITLE, on the event's route: Main Street is shared). */
export function trailerCam(t: TrailerShot): CamSpot {
  if (t.cam === 'title') return { id: 'title', name: t.name, route: EVENT_ROUTE[t.event], at: TITLE.at, look: [TITLE.look] };
  const c = CAM_BY_ID[t.cam];
  if (!c) throw new Error(`trailer shot ${t.n}: no capture spot ${t.cam}`);
  return c;
}
