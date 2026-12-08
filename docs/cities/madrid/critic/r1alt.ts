// Fallback spots for R1 if a later change slows the profile before the Glorieta: validity and rule 4 margin.
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { validateRamps, validateRings } from './src/world/placements';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
for (const s of [250, 270, 280, 294]) {
  const def = finalPaseo();
  def.ramps = [{ ...def.ramps[0], s }, def.ramps[1]];
  const t = new Track(def);
  const race = s - 36, v0 = Math.min(Math.sqrt(10 * race), 55);
  let m = 1e9;
  for (let x = s; x <= s + 110; x += 2) m = Math.min(m, t.speed[Math.round(x / t.ds)]);
  const p = [...validateRamps(t), ...validateRings(t)];
  console.log(`R1 at s ${s} (race m ${race}): ${p.length ? p.join(' | ') : 'passes'}; rule 4 spare ${(m - (v0 - 2)).toFixed(1)} m/s`);
}
