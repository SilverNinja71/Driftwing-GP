// Sumaúma Falls' own radio lines, scoped by event, route or city id (src/game/radio.ts tries them
// in that order before the shared lines). RADIO holds the lines whose groups the base already
// fires; RADIO_B11 the four whose groups only the gameplay contract's radio (B11) adds. The city
// uses RADIO alone until tests/radio.test.ts knows B11's groups.

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_amazon-golden-canopy': [L('tess_amz_canopy_start_1', 'tess', 'See the falls? That\'s the road. Slide the roots to fill your boost and save it for the plateau.')],
  'start_amazon-cloudburst': [L('tess_amz_storm_start_1', 'tess', 'Storm\'s coming over the escarpment. It\'ll be pouring on the Canopy Stair, and there\'s no rail up there.')],
  'start_amazon-sun-in-the-crown': [L('tess_amz_crown_start_1', 'tess', 'See the big tree at the end of the straight? Beat the sun into its crown.')],
  'start_amazon-firefly-night': [L('tess_amz_night_start_1', 'tess', 'Five laps into the dark. The lanterns mark the boardwalk. Past them it\'s water.')],
  'glideClean_amazon-canopy': [L('tess_amz_glide_1', 'tess', 'Right past the falls. Tell me you saw that rainbow.')],
  'glideClean_amazon-varzea': [L('tess_amz_glide_2', 'tess', 'Over the lilies and down clean. The platform\'s on its feet.')],
  respawn_amazon: [L('tess_amz_respawn_1', 'tess', 'No rails out here. Back on the road, go!')],
  'win_amazon-sun-in-the-crown': [L('tess_amz_crown_win_1', 'tess', 'You beat the sun to the crown. Look at that light.')],
  'win_amazon-firefly-night': [L('tess_amz_night_win_1', 'tess', 'Five laps in the dark and not one swim. The Sumaúma Cup is ours!')],
};

/** Lines for the contract's B11 groups (gateAhead, rampAhead, flight_<rival>): wired in once the
 *  radio test lists those groups on the merged base. */
export const RADIO_B11: Record<string, RadioLine[]> = {
  'gateAhead_amazon-canopy': [L('tess_amz_gate_1', 'tess', 'The Leap\'s ahead. Carry your speed to the lip, or it won\'t let you fly.')],
  rampAhead_amazon: [L('tess_amz_ramp_1', 'tess', 'Ramp ahead. Land it straight: half these roads have no edges.')],
  'flight_nyx_amazon-canopy': [L('nyx_amz_flight_1', 'nyx', 'Mind the edge. Oh, wait, there isn\'t one.')],
  'flight_dario_amazon-canopy': [L('dario_amz_flight_1', 'dario', 'Past the waterfall! Bellissimo!')],
};
