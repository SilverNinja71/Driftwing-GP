// Madrid's ambience (CITY.md 10.7). The built API: no stream is named 'city', so only the two
// synthesized beds play: the river lapping low and the wind between the towers. Per-stretch places
// and Madrid's own beds wait for E7.

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['city'],
  place: () => 'city',
  beds: () => ({ water: 0.05, trees: 0.3 }),
};
