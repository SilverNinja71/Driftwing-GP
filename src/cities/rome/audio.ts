// Rome's ambience (CITY.md 9.7): one place with no baked bed, so the synthesised beds play: a
// distant wash of the Tiber and the wind in the pines.

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['rome'],
  place: () => 'rome',
  beds: () => ({ water: 0.25, trees: 0.3 }),
};
