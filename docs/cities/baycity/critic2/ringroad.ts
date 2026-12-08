// Critic: for each resolved ring, the road samples within 12 m horizontally of the ring centre (what a car under it
// sees), and the nearest sample's horizontal distance. Read-only use of the contract.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { resolveRings } from '/home/user/driftwing-gp/src/world/placements.ts';
import { engineFields, fogline, lantern } from '../critic/bay.ts';
engineFields(true);
const PLATE = (s: number) => ({ s, kind: 'kicker' as const, len: 11, h: 1.7, style: 'plate' as const });
const F = new Track(fogline({ ramps: [PLATE(2890)], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }] }));
const L = new Track(lantern({ gradeBrake: false, checkpointSpacing: 310, ramps: [PLATE(200), PLATE(2680)], rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }] }));
for (const [name, t] of [['Fogline', F], ['Lantern', L]] as const) {
  resolveRings(t).forEach((p: any, k: number) => {
    let best = 1e9, bi = 0, under = Infinity, us = -1;
    for (let i = 0; i < t.n; i++) {
      const d = Math.hypot(t.x[i] - p.x, t.z[i] - p.z);
      if (d < best) { best = d; bi = i; }
      if (d < t.halfW[i] + 4.5) { const c = p.y - p.r - t.y[i]; if (c < under) { under = c; us = t.sAt(i); } }
    }
    console.log(`${name} ring ${k}: nearest road s ${t.sAt(bi).toFixed(0)} at ${best.toFixed(1)} m (bottom ${(p.y - p.r - t.y[bi]).toFixed(1)} above it); least clearance over the road beneath it: ${under === Infinity ? 'no road beneath' : under.toFixed(1) + ' m at s ' + us.toFixed(0)}`);
  });
}
engineFields(false);
