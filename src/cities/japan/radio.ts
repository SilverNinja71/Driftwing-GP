// Lake Kagami's own radio lines, scoped by event, route or city id (src/game/radio.ts tries them in
// that order before the shared lines).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_japan-golden-gates': [
    L('tess_jp_gates_start_1', 'tess', 'Neon and rain on Lantern Street. Mind the wet lines, slide the Bamboo Esses, then fly the Koi Garden.'),
    L('tess_jp_gates_start_2', 'tess', 'Climb through the gates and keep your eyes up at the top. You\'ll see why.'),
  ],
  'start_japan-mirror-dawn': [
    L('tess_jp_dawn_start_1', 'tess', 'Mist on the lake and the mountain going pink. Two laps, and keep it neat on the causeway.'),
  ],
  'start_japan-plum-rain': [
    L('tess_jp_rain_start_1', 'tess', 'It\'s pouring on the hill, but it\'s clearing from the north. Hang on until the lake.'),
  ],
  'start_japan-diamond': [
    L('tess_jp_diamond_start_1', 'tess', 'The sun sets right into the crater tonight. Two laps before it touches the summit. Go.'),
  ],
  'start_japan-lanterns': [
    L('tess_jp_lanterns_start_1', 'tess', 'Three laps under the lanterns. There\'s a shower coming over the lake on lap two.'),
  ],
  // said 250 m before each wing gate's lip (gates are free: there is no wing to fill)
  'gateAhead_japan-gates': [L('tess_jp_wing_gates_1', 'tess', 'The gate is on the shrine terrace, straight on past the great gate.')],
  'gateAhead_japan-lake': [L('tess_jp_wing_lake_1', 'tess', 'Heron Inlet is next: line up on the shore and fly straight across.')],
  // fires for "Too slow" and "Bad angle" alike, so it names neither
  'gateRefused_japan-gates': [L('tess_jp_gate_refused_1', 'tess', 'The gate stayed shut. Square up through the precinct and carry more speed.')],
  'glideClean_japan-gates': [L('tess_jp_glide_gates_1', 'tess', 'Over the Koi Garden, and not a pebble moved.')],
  'glideClean_japan-lake': [L('tess_jp_glide_lake_1', 'tess', 'Straight across the inlet. The herons didn\'t even look up.')],
  'glideRough_japan-gates': [L('tess_jp_rough_gates_1', 'tess', 'Heavy landing, and the drop to the lake starts right there. Settle it first.')],
  'driftZone_japan-gates': [L('tess_jp_zone_1', 'tess', 'Bamboo Esses! Every slide counts double up to the gates.')],
  lead_japan: [L('tess_jp_lead_1', 'tess', 'You\'re leading. The causeway is long and straight, so watch your mirrors.')],
  lostLead_japan: [L('tess_jp_lost_1', 'tess', 'They got you. Plenty of lake left.')],
  respawn_japan: [L('tess_jp_reset_1', 'tess', 'Reset. Breathe. The mountain isn\'t going anywhere.')],
  'win_japan-diamond': [L('tess_jp_diamond_win_1', 'tess', 'Home before the sun touched the summit! Look at that sky.')],
  'win_japan-lanterns': [L('tess_jp_lanterns_win_1', 'tess', 'First under the lanterns! What a night.')],
  passed_mags_japan: [L('mags_jp_pass_1', 'mags', 'Long way from home, rookie. Stay behind me.')],
  passed_nyx_japan: [L('nyx_jp_pass_1', 'nyx', 'Lanterns suit me. You, not so much.')],
  passed_dario_japan: [L('dario_jp_pass_1', 'dario', 'Did you see that slide? Even the koi applauded!')],
  passed_celeste_japan: [L('celeste_jp_pass_1', 'celeste', 'Quiet hands, like raking gravel. Smooth is fast.')],
};
