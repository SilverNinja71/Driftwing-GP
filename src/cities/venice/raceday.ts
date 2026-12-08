// Venice's race day (CITY.md §13): the gate's pylons and the Punta's boards as check-only props,
// the replay set pieces, the photo spots, the Volo's tuning and the title shot (data until the
// engine has fields for them). Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { clearItemOf, type ClearItem } from './checks';
import { GATE_DRESS, QUAY_Y, type DressSpot } from './places';

/** A replay set piece: road metre, kind and an optional camera spot (world). */
export interface SetPiece { s: number; kind: 'low' | 'tunnel' | 'crane' | 'glide'; at?: [number, number, number] }

/** A photo-mode spot (CITY.md §13.4). */
export interface PhotoSpot {
  route: string;
  /** road metre the car pauses at, or a world spot */
  s?: number;
  at?: [number, number, number];
  look: string;
  event: string;
  frame: string;
  /** a pause in the Volo's flight: its share of the way from the lip (s is then the lip's) */
  u?: number;
}

export interface VoloTuning { landLat: number; share: boolean; flare: number }

export interface TitleShot { route: string; side: 1 | -1; lookUp: number; hour: number; sunYaw: number; baseCloud: number }

/** The Volo's lip, by route (road metres; the `glide` set piece and the Volo photo spots). */
export const VOLO_LIP_S: Record<string, number> = { 'venice-laguna': 2025, 'venice-ponte': 2952 };

/** The replay hints per route (GAMEPLAY §5.2; the director uses them once R1 lands). */
export const SET_PIECES: Record<string, SetPiece[]> = {
  'venice-laguna': [
    { s: 200, kind: 'low', at: [230, 2.6, 130] }, // the Riva, the pack off the Fanali hop
    { s: 1135, kind: 'tunnel' }, // the Arco della Sera's west mouth, looking east
    { s: 1261, kind: 'crane', at: [-333, 40, -120] }, // over the Grand Canal: R2's climb, Ring C
    { s: 2025, kind: 'glide', at: [-412, 2.6, 178] }, // the Volo sequence, from the lip's camera
  ],
  'venice-ponte': [
    { s: 500, kind: 'low', at: [-2006, 0.5, -720] }, // water level north of the causeway
    { s: 1052, kind: 'tunnel', at: [-1500, 3, -742] }, // inside the Porta di Terra, looking west
    { s: 2420, kind: 'crane', at: [-690, 30, -150] }, // over the Rio di San Polo: R3 through Ring D
    { s: 2952, kind: 'glide', at: [-412, 2.6, 178] }, // the Volo sequence, the sprint's last 10 s
  ],
};

/** One step of the Volo sequence (the `glide` set piece, CITY.md §13.3). `from`/`to` are flight
 *  shares (u), or seconds from the lip (`lip`) or from touchdown (`land`). */
export interface VoloShot {
  name: string;
  from: { lip?: number; u?: number; land?: number };
  to: { lip?: number; u?: number; land?: number };
  /** a fixed camera (world) and where it looks, or a framing relative to the car */
  at?: [number, number, number];
  look?: string;
  side?: { right: number; ahead: number; below: number; fov: number };
  frame: string;
}

export const VOLO_SEQUENCE: VoloShot[] = [
  { name: 'lip', from: { lip: -1.5 }, to: { lip: 0.5 }, at: [-412, 2.6, 178], look: 'west-south-west along the Zattere', frame: 'the approaching car, into the sun in recipe A' },
  { name: 'glideSide', from: { u: 0.1 }, to: { u: 0.45 }, side: { right: 10.5, ahead: 3, below: 2.2, fov: 44 }, frame: 'the car against the Punta, the globe above and behind it' },
  { name: 'chase', from: { u: 0.45 }, to: { u: 0.8 }, frame: 'from behind, the Campanile about 9 degrees left of the nose' },
  { name: 'glideFront', from: { u: 0.8 }, to: { land: 1.5 }, at: [-200, 2.6, 108], look: 'west', frame: 'low in the landing crowd: the quay edge, the touchdown, the burst' },
];

/** Photo-mode spots (GAMEPLAY §6 with CITY.md §14's names). */
export const PHOTO_SPOTS: PhotoSpot[] = [
  { route: 'venice-laguna', s: 0, look: 'left, north', event: 'venice-notte-dei-fuochi', frame: 'the Campanile d\'Oro just right of the Colonna del Timoniere; the Colonna del Cavalluccio before the Palazzo dei Rombi\'s arcade; the crowd' },
  { route: 'venice-laguna', s: 2025, u: 0.3, look: 'back at the car, the camera 25 m to the right', event: 'venice-ultimo-raggio', frame: 'the car mid-air under the Torre del Globo\'s globe, Bonaccia\'s dome behind, the low sun' },
  { route: 'venice-laguna', s: 2025, u: 0.5, look: 'down the line', event: 'venice-temporale', frame: 'the whole waterfront, the car small over the water, the flotilla below' },
  { route: 'venice-laguna', s: 2025, u: 0.58, look: 'through Ring B, behind the car', event: 'venice-temporale', frame: 'the Campanile in the ring, the rainbow ahead-left (lap 3)' },
  { route: 'venice-laguna', s: 1291, look: 'back at the car', event: 'venice-ultimo-raggio', frame: 'the car flying at the lens over the Grand Canal, the shops, the sun behind the camera' },
  { route: 'venice-laguna', s: 1150, look: 'east, back at the arch', event: 'venice-ultimo-raggio', frame: 'the car bursting out of the Arco della Sera\'s shadow, the Basilica\'s domes beyond' },
  { route: 'venice-laguna', s: 480, look: 'east, across the rio', event: 'venice-temporale', frame: 'the Torre Pendente, moored boats, laundry, rain' },
  { route: 'venice-ponte', s: 800, look: 'east, along the road', event: 'venice-arrivo', frame: 'the gold skyline (the dawn time trial in D needs R11: the sun on the Campanile\'s spire)' },
  { route: 'venice-laguna', s: 250, look: 'east, low', event: 'venice-notte-dei-fuochi', frame: 'the moon over the Lido; fireworks to the right over the Bacino; lamp streaks; the training ship lit' },
  { route: 'venice-laguna', s: 1050, look: 'east', event: 'venice-acqua-alta', frame: 'the flooded paving reflecting the arcades, the Basilica and the Campanile' },
  { route: 'venice-laguna', s: 2405, look: 'west', event: 'venice-notte-dei-fuochi', frame: 'a car touching down in front of the crowd, the globe and Bonaccia lit behind' },
  { route: 'venice-ponte', at: [200, 2.3, 112], look: 'west', event: 'venice-arrivo', frame: 'after the finish: the car stopped on the Riva, the Palazzo dei Rombi and the Campanile beyond, the Molo behind' },
  { route: 'venice-ponte', s: 470, look: 'back at the pack, the camera 25 m to the left', event: 'venice-arrivo', frame: 'six cars in the air over the causeway, the lighthouse behind them, the low gold sun' },
];

/** The values Venice's Volo numbers were measured with (the contract's C1 and C2). Written into the
 *  gate defs only once the contract's WingGateDef has the fields. */
export const VOLO_TUNING: VoloTuning = { landLat: -3, share: true, flare: 1 };

/** The title shot (data until R1): west from the Molo at the columns, the Libreria, the globe and
 *  Bonaccia's dome against the sunset. */
export const TITLE_SHOT: TitleShot = { route: 'venice-laguna', side: -1, lookUp: 0.2, hour: 18.6, sunYaw: 0.16, baseCloud: 0.22 };

/** Nearest road sample to (x, z). */
function nearest(track: Track, x: number, z: number): number {
  let best = Infinity, at = 0;
  for (let i = 0; i < track.n; i++) {
    const d = (track.x[i] - x) ** 2 + (track.z[i] - z) ** 2;
    if (d < best) { best = d; at = i; }
  }
  return at;
}

/** A board's yaw: its face (local +z) turned back at the traffic on the nearest road, so its
 *  chevrons point to the driver's left. */
export function boardYaw(track: Track, x: number, z: number): number {
  const i = nearest(track, x, z);
  return Math.atan2(track.tx[i], track.tz[i]) + Math.PI;
}

/** The base height of a dress spot: the water for the south pylon, the quay otherwise. */
export const dressBase = (d: DressSpot) => d.y ?? QUAY_Y;

/** The gate's pylons and the Punta's boards (GATE_DRESS), check-only: Venice draws them itself. */
export function racedayFixed(track: Track): FixedProp[] {
  return GATE_DRESS.map((d) => ({
    kind: d.kind, x: d.x, z: d.z,
    rot: d.kind === 'board-punta' ? boardYaw(track, d.x, d.z) : 0,
    radius: d.r, height: d.h,
    ...(d.water ? { water: true, y: d.y ?? 0 } : {}),
  }));
}

/** Everything raceday.ts places, for the clearance rules. */
export function clearItems(track: Track): ClearItem[] {
  return racedayFixed(track).map((f, k) => clearItemOf(f, `${GATE_DRESS[k].name} (${f.kind})`));
}
