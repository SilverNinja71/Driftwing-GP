// Venice's race ambience (CITY.md §11.8): the canal city on the circuit, the open lagoon on the
// causeway sprint. The places carry the city's name, because the game merges every city's places
// into one set. Until the two baked beds exist (the lead's), the synthesized water and wind play.

import type { CityAudio } from '../types';

export const AUDIO: CityAudio = {
  places: ['venice_canal', 'venice_lagoon'], // the beds amb_venice_canal and amb_venice_lagoon
  place: (r) => (r.id === 'venice-ponte' ? 'venice_lagoon' : 'venice_canal'),
  beds: (r) => (r.id === 'venice-ponte' ? { water: 0.45, trees: 0.15 } : { water: 0.3, trees: 0.1 }),
};
