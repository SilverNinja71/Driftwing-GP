// Sumaúma Falls' ambience: the forest everywhere, over the synthesised beds of the river's wash and
// the trees (no stream ships, so the synth beds play). ATMOSPHERE.md 10's layers (howlers at dawn,
// frogs and insects at night, the falls' roar by distance) wait for the engine's per-stretch beds.

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['forest'],
  place: () => 'forest',
  beds: () => ({ water: 0.35, trees: 0.4 }),
};
