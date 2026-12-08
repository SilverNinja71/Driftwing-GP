// The tea-house village and the start stand (CITY.md 8, LANDMARKS 5.3, 5.5), ported from lm/kits.ts.
// Spots come from kits/village.ts. Lodges go into the start zone, their ridge-to-ridge flag strings into
// the city's flags mesh; this file returns no extras. Lodge boards carry a pattern, never a name.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, box, sbox, cyl, gable, zone, addFlagString, type Vec3, type PartOpts } from './core';
import { PAL } from './materials';
import { villageSites, type VillageSite } from '../kits/village';
import { groundUnder } from './sacred';

const W = '#ffffff';
const ROOFS: PartOpts['cell'][] = ['tinGreen', 'tinBlue', 'tinRed'];
const BOARDS: PartOpts['cell'][] = ['boardTeapot', 'boardJuniper', 'boardPoppy', 'boardMountain'];
const RIDGE = 8.3;

/** A tea-house lodge, 10 x 8 m with 6 m walls on a stone terrace footing; front (the sun room) −z. */
export function lodge(lod: number, variant: number, board: number) {
  const k = new Kit('lodge');
  const stone = variant % 2 === 1;
  const roof = ROOFS[variant % 3];
  const frame: PartOpts['cell'] = variant % 4 < 2 ? 'frameBlue' : 'frameGreen';
  k.add(sbox(11, 2.2, 9, 0, -2.2, 0), W, undefined, { cell: 'dryStone', repeat: [4, 1] }); // its terrace footing
  k.add(sbox(10, 6, 8, 0, 0, 0), W, undefined, stone ? { cell: 'masonry', repeat: [3, 2] } : { cell: 'whitewash', repeat: [3, 2] });
  k.add(gable(10.8, 9.0, 2.4, 0, 6.0, 0), W, undefined, { cell: roof, repeat: [3, 1] });
  // gable ends: fill the triangles' faces are part of the extrusion; a ridge cap
  k.add(box(10.9, 0.12, 0.3, 0, RIDGE + 0.05, 0), PAL.dtimber);
  if (lod === 0) {
    // windows: a row upstairs on the front and the back, two on each end
    for (const s of [-1, 1]) {
      k.add(box(7.2, 1.2, 0.08, 0, 4.4, s * 4.04), W, undefined, { cell: frame, repeat: [3, 1], snow: 0 });
      k.add(box(0.08, 1.2, 4.8, s * 5.04, 2.4, 0), W, undefined, { cell: frame, repeat: [2, 1], snow: 0 });
    }
    k.add(sbox(6, 3.0, 2.2, 0, 0, -5.1), W, undefined, { cell: 'panes', repeat: [3, 1] }); // the glazed sun room
    k.add(sbox(6.2, 0.15, 2.4, 0, 3.0, -5.1), W, undefined, { cell: roof });
    k.add(cyl(0.18, 0.18, 1.6, 6, 3.6, 7.2, 1.5), PAL.dstone); // stove pipe
    k.add(sbox(11, 0.9, 0.5, 0, 0, -6.6), W, undefined, { cell: 'dryStone', repeat: [4, 1] }); // the terrace wall
    if (board >= 0) k.add(box(2.4, 1.2, 0.08, 0, 3.6, -4.06), W, undefined, { cell: BOARDS[board % 4], repeat: [2, 1], snow: 0 });
  } else {
    k.add(box(7.2, 1.2, 0.08, 0, 4.4, -4.04), W, undefined, { cell: frame, repeat: [3, 1], snow: 0 });
  }
  return k;
}

/** The start stand: a timber stand 8 x 4 m in two tiers on a stone base; front −z. */
export function startStand() {
  const k = new Kit('stand');
  k.add(sbox(8, 0.6, 4, 0, 0, 0), W, undefined, { cell: 'dryStone', repeat: [3, 1] });
  k.add(sbox(8, 0.5, 2, 0, 0.6, 1), W, undefined, { cell: 'planks', repeat: [3, 1] });
  for (const xx of [-3.9, 0, 3.9]) k.add(sbox(0.12, 1.1, 0.12, xx, 0.6, -1.9), PAL.timber);
  k.add(sbox(8, 0.1, 0.1, 0, 1.6, -1.9), PAL.timber);
  k.add(box(8, 1.5, 0.6, 0, -0.75, 0), PAL.dstone);
  return k;
}

function ridgeEnds(s: VillageSite, y: number): [Vec3, Vec3] {
  // the ridge runs along the lodge's local x
  const c = Math.cos(s.rot), sn = Math.sin(s.rot);
  const end = (lx: number): Vec3 => ({ x: s.x + c * lx, y: y + RIDGE + 0.2, z: s.z - sn * lx });
  return [end(-5), end(5)];
}

/** The lodges and the start stand into the start zone; flag strings ridge to ridge between
 *  neighbouring lodges (10 strings). Returns no extras. */
export function villageExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  const lodges: { s: VillageSite; y: number }[] = [];
  for (const s of villageSites()) {
    const y = groundUnder(track, s.x, s.z, s.kind === 'lodge' ? 5 : 4);
    if (s.kind === 'lodge') {
      zone('start').add(lodge(0, s.variant, s.board).place(s.x, y, s.z, s.rot), lodge(1, s.variant, s.board).place(s.x, y, s.z, s.rot), 'A');
      lodges.push({ s, y });
    } else {
      zone('start').add(startStand().place(s.x, y, s.z, s.rot), startStand().place(s.x, y, s.z, s.rot), 'A');
    }
  }
  // each lodge's ridge to its nearest neighbour's, until ten strings are hung
  const done = new Set<string>();
  let n = 0;
  for (let i = 0; i < lodges.length && n < 10; i++) {
    let best = -1, bd = Infinity;
    for (let j = 0; j < lodges.length; j++) {
      if (j === i || done.has(`${Math.min(i, j)}-${Math.max(i, j)}`)) continue;
      const d = Math.hypot(lodges[i].s.x - lodges[j].s.x, lodges[i].s.z - lodges[j].s.z);
      if (d < bd) { bd = d; best = j; }
    }
    if (best < 0 || bd > 32) continue;
    done.add(`${Math.min(i, best)}-${Math.max(i, best)}`);
    const a = ridgeEnds(lodges[i].s, lodges[i].y), b = ridgeEnds(lodges[best].s, lodges[best].y);
    // the nearer pair of ridge ends
    let pa = a[0], pb = b[0], dd = Infinity;
    for (const u of a) for (const v of b) { const d = Math.hypot(u.x - v.x, u.z - v.z); if (d < dd) { dd = d; pa = u; pb = v; } }
    addFlagString(pa, pb, { sag: 0.08 });
    n++;
  }
  return [];
}
