// Venice's road lamps (CITY.md §10.5, §11.6): road dress, not props. Posts stand 0.6 m beyond the
// wall line in each LAMP_ZONES stretch, skipping any slot within 12.6 m of a Volo line, under an
// arch (the Arco della Sera, the Porta di Terra's cable) or on a bridge deck (bridges carry their
// own lamps). P6 draws the posts; P7 lights the heads. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { ClearItem } from './checks';
import { CLEAR, LM, OPEN_ZONES, PT_CABLE, VOLO_LINES, inLm, voloDist } from './places';
import { LAMP_ZONES } from './routes';

export type LampKind = 'fanale' | 'candelabro' | 'lampione';

/** One lamp post: its foot (x, y, z), the head's height above the foot, its type, the road metre
 *  and side it stands at, and its yaw (rad) facing the road. */
export interface LampPost { x: number; y: number; z: number; head: number; kind: LampKind; s: number; side: 1 | -1; rot: number }

/** The heads' heights above the foot (m), by type (ATMOSPHERE §9.1). */
export const LAMP_HEAD: Record<LampKind, number> = { fanale: 4.2, candelabro: 5.5, lampione: 4.5 };

/** Beyond the corridor edge: the wall line (0.4 m) plus 0.6 m. */
const OUT = 0.4 + 0.6;

const PIAZZE = OPEN_ZONES.filter((o) => o.name === 'the Piazza' || o.name === 'the Piazzetta');

function kindAt(track: Track, s: number, x: number, z: number): LampKind {
  if (track.def.id === 'venice-ponte' && s >= 200 && s <= 1060) return 'lampione';
  if (PIAZZE.some((o) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1)) return 'candelabro';
  return 'fanale';
}

/** Under the Arco della Sera or the Porta di Terra's cable? */
function underArch(x: number, z: number) {
  if (inLm(LM.AR, x, z, 2)) return true;
  const cx = (PT_CABLE.a[0] + PT_CABLE.b[0]) / 2, cz = (PT_CABLE.a[1] + PT_CABLE.b[1]) / 2;
  return Math.abs(x - cx) < PT_CABLE.arch.post + 2 && Math.abs(z - cz) < PT_CABLE.arch.half + PT_CABLE.arch.post;
}

/** Every road lamp on this route. Deterministic. */
export function lampPosts(track: Track): LampPost[] {
  const out: LampPost[] = [];
  const last = track.closed ? track.n - 1 : track.raceEnd;
  for (const zone of LAMP_ZONES[track.def.id] ?? []) {
    const sides: (1 | -1)[] = zone.side === 0 ? [1, -1] : [zone.side];
    for (let s = zone.from; s <= zone.to; s += zone.spacing) {
      const i = Math.round(s / track.ds);
      if (i < 0 || i > last) continue;
      if (track.bridge[i]) continue;
      for (const side of sides) {
        const lat = side * (track.halfW[i] + track.shoulder + OUT);
        const x = track.x[i] + track.rx[i] * lat, z = track.z[i] + track.rz[i] * lat;
        if (VOLO_LINES.some((l) => voloDist(l, x, z) < CLEAR.glide)) continue;
        if (underArch(x, z)) continue;
        const y = track.terrainHeight(x, z, i);
        if (y < 0.5) continue; // the bank has fallen away to the water
        out.push({ x, y, z, head: LAMP_HEAD[kindAt(track, s, x, z)], kind: kindAt(track, s, x, z), s, side, rot: Math.atan2(-track.rx[i] * side, -track.rz[i] * side) });
      }
    }
  }
  return out;
}

/** The lamps, for the clearance rules (road dress: not registered). */
export function clearItems(track: Track): ClearItem[] {
  return lampPosts(track).map((l, k) => ({ name: `lamp ${k} (${l.kind})`, x: l.x, z: l.z, r: 0.4, h: l.head }));
}
