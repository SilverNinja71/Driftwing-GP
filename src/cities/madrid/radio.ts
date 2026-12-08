// Madrid's own radio lines (CITY.md 11.2), scoped by event, route or city id (src/game/radio.ts
// tries them in that order before the shared lines). Every key is one the radio knows plus a
// Madrid scope (tests/radio.test.ts).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

const GATE = 'The gate\'s in the right lane before the Ronda. Fast and straight, and the stadium\'s yours.';

export const RADIO: Record<string, RadioLine[]> = {
  'start_madrid-hora-dorada': [
    L('tess_md_dorada_start_1', 'tess', 'Golden hour in Madrid. Fly under the twin towers, then the stadium: the gate\'s in the right lane before the Ronda.'),
  ],
  'start_madrid-calima': [
    L('tess_md_calima_start_1', 'tess', 'Dust from the south and a copper sun. Three drift zones a lap, and the Ronda pays best.'),
  ],
  'start_madrid-tormenta': [
    L('tess_md_tormenta_start_1', 'tess', 'Storm coming over the Sierra. It\'ll be pouring by the stadium and drying out by the river.'),
  ],
  'start_madrid-ultimo-sol': [
    L('tess_md_ultimo_start_1', 'tess', 'The sun\'s on the hills across the river. When it\'s gone, so is the run. Go.'),
  ],
  'start_madrid-noche-caldera': [
    L('tess_md_noche_start_1', 'tess', 'Three laps under the floodlights. The streets have just been hosed, so mind the paint.'),
  ],
  // The game calls wingFull only while a gate is still ahead, so it carries the gate's line until
  // the contract's gateAhead key reaches the radio (see RADIO_LATER).
  'wingFull_madrid-paseo': [L('tess_md_gate_paseo_1', 'tess', GATE)],
  'wingFull_madrid-anillo': [L('tess_md_gate_anillo_1', 'tess', GATE)],
  'gateRefused_madrid-paseo': [L('tess_md_refused_paseo_1', 'tess', 'The gate stayed shut. Square up in the right lane and carry more speed.')],
  'gateRefused_madrid-anillo': [L('tess_md_refused_anillo_1', 'tess', 'The gate stayed shut. Square up in the right lane and carry more speed.')],
  'glideClean_madrid-paseo': [L('tess_md_glide_paseo_1', 'tess', 'In one end and out the other. They\'ll be singing about that.')],
  'glideClean_madrid-anillo': [L('tess_md_glide_anillo_1', 'tess', 'Over the pitch again. The whole stand stood up.')],
  'glideRough_madrid-paseo': [L('tess_md_rough_paseo_1', 'tess', 'Heavy landing, and the underpass is coming. Settle it first.')],
  'glideRough_madrid-anillo': [L('tess_md_rough_anillo_1', 'tess', 'Heavy landing. Settle it before the Coso hairpin.')],
  'finalLap_madrid-anillo': [L('tess_md_lastlap_1', 'tess', 'Last lap. One more time through the cauldron.')],
  'win_madrid-ultimo-sol': [L('tess_md_ultimo_win_1', 'tess', 'Home before the sun touched the hills. Look at that sky.')],
  'win_madrid-noche-caldera': [L('tess_md_noche_win_1', 'tess', 'First under the floodlights! Listen to that stadium.')],
  lead_madrid: [L('tess_md_lead_1', 'tess', 'You\'re leading. Long avenues here, so watch your mirrors.')],
  lostLead_madrid: [L('tess_md_lost_1', 'tess', 'They got you. Plenty of city left.')],
  respawn_madrid: [L('tess_md_reset_1', 'tess', 'Reset. Breathe. The stadium isn\'t going anywhere.')],
  passed_mags_madrid: [L('mags_md_pass_1', 'mags', 'Nice city. Enjoy the view of my exhaust.')],
  passed_nyx_madrid: [L('nyx_md_pass_1', 'nyx', 'Bright lights, and I\'m ahead of all of them.')],
  passed_dario_madrid: [L('dario_md_pass_1', 'dario', 'Ciao! Madrid looks better from the front.')],
  passed_celeste_madrid: [L('celeste_md_pass_1', 'celeste', 'Patience. Even the sun takes its time here.')],
};

/** Groups for keys the contract adds but the radio does not know yet (gateAhead, rampAhead): merge
 *  them into RADIO when tests/radio.test.ts lists those keys. */
export const RADIO_LATER: Record<string, RadioLine[]> = {
  'gateAhead_madrid-paseo': [L('tess_md_gateahead_paseo_1', 'tess', GATE)],
  'gateAhead_madrid-anillo': [L('tess_md_gateahead_anillo_1', 'tess', GATE)],
  'rampAhead_madrid-anillo': [L('tess_md_ramp_anillo_1', 'tess', 'Bridge ahead. Keep it flat, fly the cutting.')],
};
