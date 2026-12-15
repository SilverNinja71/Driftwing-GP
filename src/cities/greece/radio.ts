// Helionisos' radio lines (CITY.md 11.2), scoped by event, route or city id. Tess speaks unless
// noted. Never a joke about a temple, church or chapel. Pure TS (no three.js).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_greece-skala-dawn': [L('tess_gr_dawn_start_1', 'tess', "Sun's about to come up. Round the first hairpin on the Skala and it's right in front of you.")],
  'start_greece-akropolis-ring': [L('tess_gr_ring_start_1', 'tess', 'Two laps round the Rock. Drift the Agora corner, climb the Propylaia, then fly the Lion Leap.')],
  'start_greece-noon-drift': [L('tess_gr_noon_start_1', 'tess', 'No rivals today. Four drift zones a lap: every slide fills the bar.')],
  'start_greece-parthenon-sunset': [L('tess_gr_sunset_start_1', 'tess', 'The sun goes behind the Parthenon at the end of lap two. Be home before it does.')],
  'start_greece-helios-run': [L('tess_gr_helios_start_1', 'tess', "See that speck on the cape? That's the finish. The quickest way there is through the air.")],
  'glideClean_greece-helios': [L('tess_gr_glide_helios_1', 'tess', "Straight across the cove. The temple's right there, bring it home.")],
  'glideClean_greece-akropolis': [L('tess_gr_glide_ring_1', 'tess', 'Past the lions and down into the Lykeion. Lovely.')],
  'gateRefused_greece-helios': [L('tess_gr_gate_refused_1', 'tess', 'The gate stayed shut. Come off the rim straight and fast next time.')],
  'glideRough_greece-akropolis': [L('tess_gr_glide_rough_1', 'tess', 'Rough landing, and the Lykeion bends come quick. Settle it first.')],
  'driftZone_greece-helios': [L('tess_gr_drift_helios_1', 'tess', 'Drift zone. Every slide counts double. Fill that bar.')],
  lead_greece: [L('tess_gr_lead_1', 'tess', "You're leading. The island's big, and they're all behind you.")],
  lostLead_greece: [L('tess_gr_lost_lead_1', 'tess', 'They got you. Stay close and take it back.')],
  respawn_greece: [L('tess_gr_respawn_1', 'tess', 'Back on the road. The sea can wait.')],
  'driftZone_greece-akropolis': [L('tess_gr_drift_ring_1', 'tess', 'Drift zone. Every slide counts double: hold it all the way through.')],
  'win_greece-skala-dawn': [L('tess_gr_dawn_win_1', 'tess', 'First to the cape, the sun still low. Nicely done.')],
  'win_greece-helios-run': [L('tess_gr_helios_win_1', 'tess', 'First to the cape at sunset. What an evening.')],
  'win_greece-parthenon-sunset': [L('tess_gr_sunset_win_1', 'tess', 'Home before the sun went behind the Parthenon. Look at that light.')],
  passed_mags_greece: [L('mags_gr_passed_1', 'mags', "Nice island. Shame you'll only see my exhaust.")],
  passed_nyx_greece: [L('nyx_gr_passed_1', 'nyx', 'Nice view back there? Enjoy it.')],
  passed_dario_greece: [L('dario_gr_passed_1', 'dario', 'Magnifico! The whole island saw that!')],
  passed_celeste_greece: [L('celeste_gr_passed_1', 'celeste', 'Measured, like a column. Smooth is fast.')],
  'gateAhead_greece-helios': [L('tess_gr_gate_ahead_helios_1', 'tess', "The gate's at the cove: square up after the village and fly at the temple.")],
  'gateAhead_greece-akropolis': [L('tess_gr_gate_ahead_ring_1', 'tess', 'The Lion Leap is at the end of the Sacred Way: keep it straight past the lions.')],
};
