// Everest's ambience (CITY.md 10): the wind on the sprint, base camp on the circuit. The synth beds
// stand in until baked beds amb_ev_wind and amb_ev_camp exist: `trees` is the engine's gusting wind
// noise (the wind is the voice of the city), `water` the tarn lapping on the circuit. No sea.

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  places: ['ev_wind', 'ev_camp'],
  place: (r) => (r.id === 'everest-windhorse' ? 'ev_wind' : 'ev_camp'),
  beds: (r) => (r.id === 'everest-windhorse' ? { water: 0, trees: 1 } : { water: 0.06, trees: 1 }),
};
