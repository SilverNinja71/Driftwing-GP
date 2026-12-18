// Rome's own radio lines (CITY.md 10.4), scoped by event, route or city id (src/game/radio.ts tries
// them in that order before the shared lines). No line jokes about a church or a monument.

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

const gateRefused = [L('tess_rm_gate_refused_1', 'tess', 'The gate stayed shut. Take the avenue flat out and dead straight.')];
const glideClean = [L('tess_rm_glide_clean_1', 'tess', 'Right along the arena wall, and not a stone touched.')];

export const RADIO: Record<string, RadioLine[]> = {
  'start_rome-oro': [L('tess_rm_oro_start_1', 'tess', 'Golden hour on the Fori. Jump the avenue, fly the arena, then drift right round it.')],
  'start_rome-sampietrini': [L('tess_rm_samp_start_1', 'tess', 'The cobbles are still wet. Land it straight and the run is yours.')],
  'start_rome-trionfo': [L('tess_rm_trionfo_start_1', 'tess', 'The whole field flies the chariot straight in ten seconds. Pick your gap now.')],
  'start_rome-carosello': [L('tess_rm_giostra_start_1', 'tess', 'Rome by night. Three drift zones, two laps, all of it lit up.')],
  'start_rome-cupolone': [L('tess_rm_cupola_start_1', 'tess', 'Two laps, the whole field, and the sun going down behind the dome. Go.')],
  'driftZone_rome-anello': [L('tess_rm_zone_1', 'tess', 'Drift zone! Every slide counts double. Keep it sideways.')],
  'gateRefused_rome-anello': gateRefused,
  'gateRefused_rome-trionfi': gateRefused.map((l) => ({ ...l, id: 'tess_rm_gate_refused_2' })),
  'glideClean_rome-anello': glideClean,
  'glideClean_rome-trionfi': glideClean.map((l) => ({ ...l, id: 'tess_rm_glide_clean_2' })),
  glideRough_rome: [L('tess_rm_rough_1', 'tess', 'Heavy landing. Settle it before the long right.')],
  'finalLap_rome-anello': [L('tess_rm_final_1', 'tess', 'Last lap. Once more along the arena.')],
  'win_rome-cupolone': [L('tess_rm_cupola_win_1', 'tess', 'First home as the sun went down behind the dome. Look at that sky.')],
  respawn_rome: [L('tess_rm_reset_1', 'tess', 'Back on the cobbles. Rome has waited longer than this.')],
  passed_dario_rome: [L('dario_rm_pass_1', 'dario', 'Ciao! My city, my line.')],
};
