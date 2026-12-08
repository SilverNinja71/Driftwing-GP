// Helionisos' ambience (CITY.md 10.5): the open coast and the rim on the sprint, the harbour town
// on the circuit. No new audio files. Pure TS (no three.js).

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['coast', 'harbour'],
  place: (r) => (r.id === 'greece-helios' ? 'coast' : 'harbour'),
  beds: (r) => (r.id === 'greece-helios' ? { water: 0.45, trees: 0.35 } : { water: 0.25, trees: 0.45 }),
};
