// P4: §9.6's beats for the Sundown Mail, by the critic's method (critic/train.ts): the real race with the
// player on the AI pilot, gates on, the Mail driven by the game's own MailDriver (art/rail.ts) from the focus
// car, at pilot skill 1, 0.7 and 0.5. The selftest (selftest/rail.ts) runs skill 1.
//   npx tsx docs/cities/wildwest/scripts/train-beats.ts [skill ...]
import { Track } from '../../../../src/world/track';
import { ROUTES } from '../../../../src/cities/wildwest/routes';
import { runBeats } from '../../../../src/cities/wildwest/selftest/rail';

const track = new Track(ROUTES['wildwest-sundown']());
const skills = process.argv.slice(2).map(Number);
for (const skill of skills.length ? skills : [1, 0.7, 0.5]) {
  const b = runBeats(track, skill);
  const g = b.glide;
  const miss = [
    !b.washout.underCoaches && 'coaches over the road at s 870',
    !(g.aheadMin >= 30 && g.aheadMax <= 75) && 'loco 30-75 m ahead',
    !(g.inFrame169 >= 0.95 * g.time) && 'in frame 95 % of the glide',
    !(Math.abs(b.landing) <= 40) && 'within 40 m at s 2,484',
  ].filter(Boolean);
  console.log(`${miss.length ? 'MISS (' + miss.join(', ') + ')' : 'ok'} pilot skill ${skill}: finish ${b.finish.toFixed(1)} s; coaches over the road at s 870: ${b.washout.underCoaches ? 'yes' : 'no'}; ` +
    `loco ${g.aheadMin.toFixed(0)}-${g.aheadMax.toFixed(0)} m ahead, in the 16:9 frame ${g.inFrame169.toFixed(1)} s (4:3 ${g.inFrame43.toFixed(1)} s) of a ${g.time.toFixed(1)} s glide; ` +
    `${b.landing.toFixed(0)} m from its target at s 2,484`);
  for (const l of b.lines) console.log(l);
}
