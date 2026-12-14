// Venice's own radio lines (CITY.md §12.2, GAMEPLAY §10), all spoken by Tess, scoped by event, route
// or city id (src/game/radio.ts tries them in that order before the shared lines).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_venice-arrivo': [
    L('tess_ve_start_arrivo_1', 'tess', 'Golden hour over the lagoon. Fly the Passerella, then the Volo brings you home.'),
  ],
  'start_venice-ultimo-raggio': [
    L('tess_ve_start_raggio_1', 'tess', 'Three Volos before the sun goes. Every one is a medal.'),
  ],
  'start_venice-notte-dei-fuochi': [
    L('tess_ve_start_fuochi_1', 'tess', 'Last race of the tour. They\'ve saved the fireworks for you.'),
  ],
  gateRefused_venice: [
    L('tess_ve_gateRefused_1', 'tess', 'Too slow for the Volo. The Punta\'s next: brake now!'),
  ],
  'glideClean_venice-laguna': [
    L('tess_ve_glideClean_laguna_1', 'tess', 'Under the globe and onto the Molo. The whole Bacino saw that.'),
  ],
  'glideClean_venice-ponte': [
    L('tess_ve_glideClean_ponte_1', 'tess', 'That\'s how you arrive in Venice.'),
  ],
  glideRough_venice: [
    L('tess_ve_glideRough_1', 'tess', 'Lean right as you cross the quay: the Molo runs east.'),
  ],
  'driftZone_venice-laguna': [
    L('tess_ve_driftZone_laguna_1', 'tess', 'Campo dei Remi. Slide it: points count double.'),
  ],
  'driftZone_venice-ponte': [
    L('tess_ve_driftZone_ponte_1', 'tess', 'Porta di Terra. Drift the gate!'),
  ],
  'win_venice-notte-dei-fuochi': [
    L('tess_ve_win_fuochi_1', 'tess', 'Ten cities. And you finished it on the Molo.'),
  ],
};

/** Lines for the plain groups the gameplay contract adds (gateAhead, rampAhead, landPerfect): they
 *  move into RADIO once the shared radio test lists those groups. */
export const RADIO_PENDING: Record<string, RadioLine[]> = {
  gateAhead_venice: [
    L('tess_ve_gateAhead_1', 'tess', 'Kicker\'s up on the Zattere. Stay off the brakes till the lip!'),
  ],
  'rampAhead_venice-laguna': [
    L('tess_ve_rampAhead_laguna_1', 'tess', 'Ponte Grande, the big one. Keep it straight.'),
  ],
  'rampAhead_venice-ponte': [
    L('tess_ve_rampAhead_ponte_1', 'tess', 'Ramp ahead. Stay flat out, the wing does the rest.'),
  ],
  landPerfect_venice: [
    L('tess_ve_landPerfect_1', 'tess', 'Straight down the Molo. That\'s the Volo.'),
  ],
};
