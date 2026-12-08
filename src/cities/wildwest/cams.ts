// Camera spots for capture (CITY.md §12.5, D24): GAMEPLAY's S1-S14 (Sundown Run) and C1-C5 (Goldspur
// Loop), ported from docs/cities/wildwest/gp/cams.json as typed data. §15.5's screenshots and the
// measure plan's `cam` shots use them; nothing in the game reads them until E7. The set-piece,
// trailer, photo and title spots are Tier 1b. Pure TS (no three.js).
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
  { id: 'S14', name: 'finish crowd', route: 'wildwest-sundown', at: [-3236, 106, -532], look: ['road:3900', 'road:3960', 'road:3976'] },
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
