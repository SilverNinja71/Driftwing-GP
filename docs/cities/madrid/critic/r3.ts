// Would a third Paseo kicker (the cut R3, on the beach promenade) still pass the contract's checks?
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { validateRamps, validateRings, rampSpots } from './src/world/placements';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const base = new Track(finalPaseo());
const spots = rampSpots(base).filter((r) => r.to > 3400);
console.log('kicker spots after s 3,400:', JSON.stringify(spots));
for (const s of [3800, 3820, 3830, 3840]) {
  const def = finalPaseo();
  def.ramps = [...def.ramps, { s, kind: 'kicker', flight: 90, style: 'plate' }];
  def.rings = [...def.rings, { s: s + 45 }];
  const t = new Track(def);
  const p = [...validateRamps(t), ...validateRings(t)];
  console.log(`R3 at s ${s} (race m ${s - 36}, ${4056 - (s - 36)} m before the finish):`, p.length ? p.join(' | ') : 'passes');
}
