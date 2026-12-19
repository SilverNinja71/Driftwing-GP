// Tokyo Cup radio lines, scoped by event, route, or city id.

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_tokyo-sunset': [
    L('tess_tk_sunset_1', 'tess', 'Tokyo at sunset. Follow the glowing street markers, nail the drift esses, and carry speed into the flight gate.'),
  ],
  'start_tokyo-night': [
    L('tess_tk_night_1', 'tess', 'Midnight rain in Tokyo. Watch the wet apexes and use the neon reflections to read every corner.'),
  ],
  'start_tokyo-daytime': [
    L('tess_tk_day_1', 'tess', 'Broad daylight for the Tokyo Cup finale. Clean sightlines all the way to the causeway—push flat out.'),
  ],
  lead_tokyo: [L('tess_tk_lead_1', 'tess', 'P1 in Tokyo! Keep it clean through the corners.')],
  lostLead_tokyo: [L('tess_tk_lost_1', 'tess', 'They slipped past—draft them down the straight and take it back.')],
};
