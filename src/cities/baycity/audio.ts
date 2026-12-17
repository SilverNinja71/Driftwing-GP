// The bay city's ambience: the strait's surf and the bluff's gums on the sprint, the harbour and the
// city's gardens on the circuit. Synthesized beds only (no baked files).

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['strait', 'hills'],
  place: (r) => (r.theme === 'strait' ? 'strait' : 'hills'),
  beds: (r) => (r.theme === 'strait' ? { water: 0.14, trees: 0.5 } : { water: 0.08, trees: 0.3 }),
};
