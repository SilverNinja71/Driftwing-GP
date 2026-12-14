// The bay city's own radio lines, scoped by event, route or city id (src/game/radio.ts tries them in
// that order before the shared lines). No line names the bridge or any real landmark.

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_baycity-above-the-fog': [L('tess_bay_fog_start_1', 'tess', 'Gate on the left lane, right off the line. Then slide Fogline Bend to fill your boost and spend it on the deck.')],
  'start_baycity-marine-layer': [L('tess_bay_dawn_start_1', 'tess', 'No rivals, no clock, just the fog. Every slide in Lagoon Sweep and down the three hairpins counts double.')],
  'start_baycity-squall': [L('tess_bay_squall_start_1', 'tess', 'Squall\'s coming through the strait. Wet on the deck, slick at Anchorage Corner, clear by the waterfront.')],
  'start_baycity-between-the-towers': [L('tess_bay_towers_start_1', 'tess', 'See the two towers out past the marina? The sun\'s going down between them. Two laps, and beat it there.')],
  'start_baycity-lamplighter': [L('tess_bay_lamp_start_1', 'tess', 'Three laps into the night. Sun\'s dead ahead, then the lamps come on. Brake before the second crossing on the Drop.')],
  'glideClean_baycity-fogline': [L('tess_bay_glide_1', 'tess', 'Clean. Did you see the fog pouring in under the towers?')],
  'glideClean_baycity-lantern': [L('tess_bay_glide_2', 'tess', 'Straight over the old reservoir. The lawn crowd loved that.')],
  'driftZone_baycity-lantern': [L('tess_bay_zone_1', 'tess', 'Drift zone. Link every slide down the hill.')],
  lead_baycity: [L('tess_bay_lead_1', 'tess', 'You\'re in front. Keep it off the walls on the way down.')],
  respawn_baycity: [L('tess_bay_reset_1', 'tess', 'Back on the road. These hills bite. Go!')],
  'finalLap_baycity-lamplighter': [L('tess_bay_lamp_last_1', 'tess', 'Last lap, and every lamp\'s on. Easy into the plaza.')],
  passed_celeste_baycity: [L('celeste_bay_pass_1', 'celeste', 'Steep hills, soft hands. Smooth is fast.')],
  'win_baycity-between-the-towers': [L('tess_bay_towers_win_1', 'tess', 'You beat the sun to the bridge. Keep watching, here it goes.')],
  'win_baycity-lamplighter': [L('tess_bay_lamp_win_1', 'tess', 'First through the lamplight! That is how you open a cup.')],
};

/** Lines for radio groups the gameplay merge brings (boost, gate and ramp calls, rivals' flights):
 *  the lead moves them into RADIO when those groups exist. */
export const RADIO_PENDING: Record<string, RadioLine[]> = {
  'boostFull_baycity-fogline': [L('tess_bay_boost_1', 'tess', 'Full boost. Save it for the deck: it\'s a long way across.')],
  'gateAhead_baycity-fogline': [L('tess_bay_gate_1', 'tess', 'Wing gate on the left lane. Line up straight and it\'s yours.')],
  rampAhead_baycity: [L('tess_bay_ramp_1', 'tess', 'Jump ahead. Land it straight and keep your speed.')],
  'flight_dario_baycity-fogline': [L('dario_bay_flight_1', 'dario', 'Flying over the fog! Fantastico!')],
  'flight_nyx_baycity-lantern': [L('nyx_bay_flight_1', 'nyx', 'Steepest street in town, and I\'m not even touching it.')],
};
