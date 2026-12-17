// Madrid's kit: the scenery (trees.ts), the landmarks' check-only props (checks.ts) and the
// furniture (furniture.ts). Pure TS (no three.js): the placer, scripts/check-world.ts and the tests
// read it; art.ts draws it.

import type { Track } from '../../world/track';
import type { CityKit, FixedProp } from '../types';
import { scenery } from './trees';
import { CHECK_SIZES, checkProps } from './checks';
import { FURNITURE_SIZES, furnitureFixed, furnitureWants } from './furniture';

export const PROP_SIZES: Record<string, { radius: number; height: number }> = { ...CHECK_SIZES, ...FURNITURE_SIZES };

function fixed(track: Track): FixedProp[] {
  return [...checkProps(), ...furnitureFixed(track)];
}

export const kit: CityKit = {
  scenery,
  props: { sizes: PROP_SIZES, wants: furnitureWants, fixed },
  barriers: {
    concrete: { colour: '#c9bfae', cap: '#a39a8c' },
    stone: { colour: '#b1a796', cap: '#9c958a' },
    guardrail: { colour: '#9aa0a4' },
  },
};
