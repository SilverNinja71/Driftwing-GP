// GAMEPLAY.md's placements in the contract's shapes (src/world/placements.ts), checked against the
// contract's own rules on the Greece tracks. usage: tsx proposed.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { validateRamps, validateRings, resolveRings, nominalFlight, rampFlightZones, type RampSite, type RingSite, type CrowdSite } from './placements';

export const PROPOSED: Record<string, { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }> = {
  'greece-helios': {
    ramps: [
      { s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' }, // Quay Steps (moved from 572: the road turns 0.56 rad under the old flight)
      { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }, // Stair Jump (LAYOUT)
    ],
    rings: [
      { ramp: 0, t: 0.5 }, // Quay ring (was the Fish-market ring at s 607)
      { gate: 0, t: 0.5 }, // Icarus ring (LAYOUT)
    ],
    crowds: [
      { s: 52, side: 1, size: 3 }, // the theatre's lower rows
      { s: 30, side: -1, size: 1 }, // the stoa beside the grid
      { s: 330, side: -1, size: 0.8 }, // Agora corner, outside on the market steps
      { s: 1150, side: -1, size: 0.7 }, // hairpin 1's bench, by its chapel
      { s: 1800, side: -1, size: 0.6 }, // the windmills
      { s: 2330, side: -1, size: 1 }, // the Balcony: on the church terrace, behind its parapet
      { s: 2668, side: 1, size: 1.2 }, // the Icarus lip (with the automatic gate spot)
      { s: 3070, side: -1, size: 1 }, // the landing, west rim of the cove
      { s: 3246, side: -1, size: 1.5 }, // the temple steps at the finish
    ],
  },
  'greece-akropolis': {
    ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], // Dig Ramp (LAYOUT)
    rings: [
      { ramp: 0, t: 0.5 }, // Agora ring (LAYOUT's s 2017, same place)
      { gate: 0, t: 0.55 }, // Lion ring (new): over the street below the Lion Leap
    ],
    crowds: [
      { s: 22, side: 1, size: 3 }, // the theatre
      { s: 0, side: -1, size: 1 }, // the stoa
      { s: 672, side: 1, size: 0.8 }, // the Propylaia steps
      { s: 930, side: 1, size: 1 }, // Lion Leap run-up, the Parthenon behind them
      { s: 1290, side: 1, size: 1 }, // Lion Leap landing
      { s: 2000, side: 1, size: 0.8 }, // the dig's fence, beside the Dig Ramp flight
    ],
  },
};

for (const [id, p] of Object.entries(PROPOSED)) {
  const def: any = GREECE_ROUTES[id]();
  def.ramps = p.ramps; def.rings = p.rings; def.crowds = p.crowds;
  const t = new Track(def as never);
  console.log(`\n== ${id} ==`);
  const rp = validateRamps(t as never), rg = validateRings(t as never);
  console.log(`  validateRamps: ${rp.length ? rp.join('; ') : 'OK'}\n  validateRings: ${rg.length ? rg.join('; ') : 'OK'}`);
  p.ramps.forEach((r, k) => {
    const f = nominalFlight(t as never, r), i = t.idx(Math.round(r.s / t.ds));
    const s0 = t.closed ? 0 : t.sAt(t.startIndex);
    console.log(`  ramp ${k} s ${r.s} (race ${(r.s - s0).toFixed(0)} m): profile ${(t.speed[i] * 3.6).toFixed(0)} km/h, lip (${f.start.map((v) => v.toFixed(1))}), lands (${f.target.map((v) => v.toFixed(1))}), heading ${(Math.atan2(t.tx[i], t.tz[i]) * 180 / Math.PI).toFixed(0)}`);
  });
  resolveRings(t as never).forEach((q, k) => {
    if (!q) return console.log(`  ring ${k}: unplaced`);
    console.log(`  ring ${k}: (${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}), ${(q.y - Math.max(0, naturalHeight(q.x, q.z))).toFixed(1)} m above the ground/sea, yaw ${(q.yaw * 180 / Math.PI).toFixed(1)}`);
  });
  console.log(`  flight zones: ${rampFlightZones(def).map((z) => `${z.from}-${z.to} up to ${z.top} m`).join(', ')}`);
}
