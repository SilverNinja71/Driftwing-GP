// Sundown Mesas' own radio lines (CITY.md §7.2, GAMEPLAY 1.5 with six changes), scoped by event,
// route or city id (src/game/radio.ts tries them in that order before the shared lines). 23 groups.
// The gate calls are filed as wingFull_* (D30): main.ts says wingFull only while a gate is still
// ahead; when the gameplay branch merges, the lead renames them gateAhead_* with Japan's. No line
// jokes about Boot Hill or the church (D34).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_wildwest-sundown-run': [L('tess_ww_sundown_start_1', 'tess', 'The mail train leaves at GO. Race it to the gorge, then beat the sun to the lake.')],
  'start_wildwest-first-light': [L('tess_ww_dawn_start_1', 'tess', 'First light in Goldspur. Three laps, and keep your eyes east on the last one.')],
  'start_wildwest-prospectors-drift': [L('tess_ww_drift_start_1', 'tess', 'No rivals, no clock. Slide the wash and the Bends, and land the leap clean to keep the chain.')],
  'start_wildwest-beat-the-sundown': [L('tess_ww_sundown3_start_1', 'tess', 'Three laps before the sun touches the hills. It won\'t wait.')],
  'start_wildwest-lantern-night': [L('tess_ww_night_start_1', 'tess', 'Four laps by lamplight. The gully gate\'s lanterns show you the way in.')],
  'wingFull_wildwest-sundown': [L('tess_ww_wing_sundown_1', 'tess', 'Wing\'s full. The gate is past the tunnel: out into the sun and straight off the rim, aim for the arch.')],
  'wingFull_wildwest-goldspur': [L('tess_ww_wing_goldspur_1', 'tess', 'Wing\'s full. Gully gate after the corner: square up and fly it.')],
  // fires for "Too slow" and "Bad angle" alike, so it names neither
  'gateRefused_wildwest-sundown': [L('tess_ww_refused_1', 'tess', 'The gate stayed shut. Ledge, bridge, rim road: brake early for the bridge.')],
  'gateRefused_wildwest-goldspur': [L('tess_ww_refused_goldspur_1', 'tess', 'Gate stayed shut. Round the head of the gully, and carry more speed next lap.')],
  'glideClean_wildwest-sundown': [L('tess_ww_glide_sundown_1', 'tess', 'Over the gorge, neck and neck with the Mail! Now leave it in the dust.')],
  'glideClean_wildwest-goldspur': [L('tess_ww_glide_goldspur_1', 'tess', 'Clean over the gully. The rattlesnakes didn\'t even wake up.')],
  'glideRough_wildwest-sundown': [L('tess_ww_rough_sundown_1', 'tess', 'Heavy landing. Straighten it up before the arch.')],
  'driftZone_wildwest-sundown': [L('tess_ww_zone_1', 'tess', 'Prospector\'s Bends! Every slide counts double up to the mine.')],
  'driftZone_wildwest-goldspur': [L('tess_ww_zone_goldspur_1', 'tess', 'Hillside Bends! Every slide counts double, all the way round to Church Corner.')],
  lead_wildwest: [L('tess_ww_lead_1', 'tess', 'You\'re out front. Keep it tidy on the rim: one slip and they\'re through.')],
  lostLead_wildwest: [L('tess_ww_lost_1', 'tess', 'They got by. Plenty of desert left.')],
  respawn_wildwest: [L('tess_ww_reset_1', 'tess', 'Reset. Dust yourself off and go.')],
  'win_wildwest-beat-the-sundown': [L('tess_ww_sundown3_win_1', 'tess', 'Home before the sun touched the hills. Look at that sky.')],
  'win_wildwest-lantern-night': [L('tess_ww_night_win_1', 'tess', 'First home under the lamps! Goldspur will talk about that one.')],
  passed_mags_wildwest: [L('mags_ww_pass_1', 'mags', 'Eat my dust, rookie. There\'s plenty of it.')],
  passed_nyx_wildwest: [L('nyx_ww_pass_1', 'nyx', 'Sun in your eyes? Mine are fine.')],
  passed_dario_wildwest: [L('dario_ww_pass_1', 'dario', 'A slide like that deserves a whole saloon of applause!')],
  passed_celeste_wildwest: [L('celeste_ww_pass_1', 'celeste', 'Patience, like water in a wash. Smooth is fast.')],
};
