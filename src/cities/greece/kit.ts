// Helionisos' kit: the scenery (trees.ts), and every fixed prop the city places itself: the site
// check entries and lions (sites.ts), the houses and landmark props (town.ts), the harbour
// (harbour.ts), the cypress rows (rows.ts) and the lamps (lamps.ts). Pure TS (no three.js).
// This wiring is final: each package fills its own module.

import type { Track } from '../../world/track';
import type { CityKit, FixedProp } from '../types';
import { scenery } from './trees';
import { siteChecks, CHECK_SIZES } from './sites';
import { townFixed, TOWN_SIZES } from './town';
import { harbourFixed, HARBOUR_SIZES } from './harbour';
import { rowsFixed, ROW_SIZES } from './rows';
import { lampsFixed, LAMP_SIZES } from './lamps';

/** Every fixed kind's footprint radius and height (m) at scale 1. */
export const PROP_SIZES: Record<string, { radius: number; height: number }> = {
  ...CHECK_SIZES, ...TOWN_SIZES, ...HARBOUR_SIZES, ...ROW_SIZES, ...LAMP_SIZES,
};

function fixed(track: Track): FixedProp[] {
  return [...siteChecks(track), ...townFixed(track), ...harbourFixed(track), ...rowsFixed(track), ...lampsFixed(track)];
}

export const kit: CityKit = {
  scenery,
  props: { sizes: PROP_SIZES, wants: () => [], fixed },
  barriers: { stone: { colour: '#d8c8ad', cap: '#ede8dd' }, wood: { colour: '#6b4a30' } },
};
