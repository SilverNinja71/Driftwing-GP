// Every string a player sees or hears from Rome (CITY.md 10.1). Real places only (Rome, the Fori,
// the Tiber, Piazza Venezia, Porta Capena) and invented titles: no monument's proper name.

export const N = {
  city: 'Rome',
  place: 'Rome',
  tagline: 'Race the Eternal City at golden hour.',
  area: 'Rome',
  routes: { anello: 'Circuito dei Fori', trionfi: 'Corsa dei Trionfi' },
  cup: 'Coppa del Travertino',
  cupBlurb: 'Five events in Rome, from a wet dawn on the cobbles to a sunset behind the great dome.',
  events: {
    oro: 'Ponentino',
    sampietrini: 'Sampietrini Bagnati',
    trionfo: 'Il Trionfo',
    carosello: 'Giostra di Notte',
    cupolone: 'Tramonto sulla Cupola',
  },
  blurbs: {
    oro: 'One lap at golden hour: fly past the great arena, drift right round it, and race the dusk to the line.',
    sampietrini: 'The cobbles are still wet from the night\'s rain. One run against the clock while the mist lifts off the Tiber.',
    trionfo: 'A triumph\'s route, from the old chariot track to the aqueduct\'s arches. The whole field flies in the first ten seconds.',
    carosello: 'Night in Rome, the monuments lit gold. Two laps, three drift zones, and every slide counts double.',
    cupolone: 'Two laps of the arena against the whole field as the sun sets behind the great dome.',
  },
  drift: { arena: 'Giro dell\'Arena', capena: 'Porta Capena', venezia: 'Piazza Venezia' },
  credits: [['Rome', 'Terrain, roads, monuments, river and bridges generated from the route data']] as [string, string][],
};
