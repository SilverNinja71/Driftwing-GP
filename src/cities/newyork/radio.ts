// New York's radio lines, scoped by event, route or city id (src/game/radio.ts tries them in that
// order before the shared lines).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_newyork-rainlight-run': [L('tess_ny_rainlight_start_1', 'tess', 'Streets are glass tonight. There\'s a plate down the canyon: hit it straight, then fly the slip.')],
  'start_newyork-steam-sunrise': [L('tess_ny_sunrise_start_1', 'tess', 'Morning after the rain. Steam\'s up on Pier Street, and the sun comes up right down it on lap two.')],
  'start_newyork-arch-sunset': [L('tess_ny_sunset_start_1', 'tess', 'The sun\'s racing you to the cliffs. Take both gates or it wins.')],
  'start_newyork-iron-steam': [L('tess_ny_iron_start_1', 'tess', 'Night under the El. Four corners a lap, and Cannon Street pays if you skip the Leap.')],
  'start_newyork-lumen-nights': [L('tess_ny_nights_start_1', 'tess', 'Three laps, and the rain\'s easing. The Leap comes round every lap: don\'t leave it on the table.')],
  'gateRefused_newyork-rainlight': [L('tess_ny_gate_refused_1', 'tess', 'Gate stayed shut. Square up early and carry your speed into it.')],
  'gateRefused_newyork-lumen': [L('tess_ny_gate_refused_2', 'tess', 'The Leap stayed shut. Carry more speed up the approach.')],
  'glideClean_newyork-rainlight': [L('tess_ny_glide_rainlight_1', 'tess', 'Wheels down, nice and clean. The city\'s watching.')],
  'glideClean_newyork-lumen': [L('tess_ny_glide_lumen_1', 'tess', 'Over the El and through the gate. The whole square saw that.')],
  'wingFull_newyork-lumen': [L('tess_ny_wing_lumen_1', 'tess', 'Wing is full. The Leap is next: up the ramp beside the El and fly it straight.')],
  'driftZone_newyork-rainlight': [L('tess_ny_zone_rainlight_1', 'tess', 'Drift zone. Wet stone all the way: every slide counts double in here.')],
  'driftZone_newyork-lumen': [L('tess_ny_zone_lumen_1', 'tess', 'Drift zone. Slide it like the streets are glass: every slide counts double.')],
  'finalLap_newyork-lumen-nights': [L('tess_ny_final_nights_1', 'tess', 'Last lap. The rain\'s stopped, but the road\'s still wet.')],
  lead_newyork: [L('tess_ny_lead_1', 'tess', 'You\'re leading. The streets are slick, so brake early.')],
  respawn_newyork: [L('tess_ny_reset_1', 'tess', 'Reset. Shake it off: the city\'s still out there.')],
  win_newyork: [L('tess_ny_win_1', 'tess', 'Winner in New York. They\'ll put that on the big screen.')],
  passed_mags_newyork: [L('mags_ny_pass_1', 'mags', 'Big city, rookie. Stay in my mirrors.')],
  passed_nyx_newyork: [L('nyx_ny_pass_1', 'nyx', 'Neon suits me. You\'re just a reflection.')],
  passed_dario_newyork: [L('dario_ny_pass_1', 'dario', 'Did you see that slide? Even the cabs honked!')],
  passed_celeste_newyork: [L('celeste_ny_pass_1', 'celeste', 'Smooth on wet stone. That\'s the whole trick.')],
};
