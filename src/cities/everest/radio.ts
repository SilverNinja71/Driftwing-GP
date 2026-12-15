// Everest's own radio lines, scoped by event, route or city id (src/game/radio.ts tries them in that
// order before the shared lines). Nothing here mentions the gompa, monks or anything religious.

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_everest-basecamp-dawn': [L('tess_ev_dawn_start_1', 'tess', 'Sun\'s still behind the wall. Drift the hairpin, then fly the tarn.')],
  'start_everest-ascent': [L('tess_ev_ascent_start_1', 'tess', 'Four kilometres of climbing. Save some nitro for the top.')],
  'gateAhead_everest-windhorse': [L('tess_ev_wing_windhorse_1', 'tess', 'Gate ahead. Straight onto the kicker and let the wing take it.')],
  'gateRefused_everest-windhorse': [L('tess_ev_gate_refused_1', 'tess', 'The gate stayed shut. Square up and carry more speed, the thin air won\'t help.')],
  'driftZone_everest-basecamp': [L('tess_ev_zone_basecamp_1', 'tess', 'Drift zone. Every slide counts double, so hang it out.')],
  'glideClean_everest-windhorse': [L('tess_ev_glide_windhorse_1', 'tess', 'Clean flight. Thin air suits you.')],
  'glideClean_everest-basecamp': [L('tess_ev_glide_basecamp_1', 'tess', 'Over the water and dry. Nice.')],
  respawn_everest: [L('tess_ev_reset_1', 'tess', 'Back on the road. Deep breath, and go.')],
  win_everest: [L('tess_ev_win_1', 'tess', 'Top of the world. Take a breath, the air\'s thin up here.')],
  'passed_nyx_everest-starlight': [L('nyx_ev_pass_1', 'nyx', 'Night\'s my time. Try to keep up.')],
};
