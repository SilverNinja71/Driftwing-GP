// Applies tests/radio.test.ts's key rule (lead's branch ad260b6) to CITY.md §7.2's groups:
// GAMEPLAY 1.5's block with the two gateAhead_* groups filed as wingFull_* (D30).
import { readFileSync } from 'node:fs';
const gp = readFileSync(new URL('../GAMEPLAY.md', import.meta.url), 'utf8');
const block = gp.slice(gp.indexOf("export const RADIO"), gp.indexOf('};', gp.indexOf("export const RADIO"))).replaceAll("'gateAhead_", "'wingFull_");
const keys = [...block.matchAll(/^\s*'?([A-Za-z_-]+)'?\s*:/gm)].map((m) => m[1]);
const rivalsVoiced = ['mags', 'nyx', 'dario', 'celeste'];
const PLAIN = ['start', 'wingFull', 'gateRefused', 'glideClean', 'glideRough', 'driftZone', 'lead', 'lostLead',
  'finalLap', 'respawn', 'win', 'podium', 'finish', ...rivalsVoiced.flatMap((r) => [`passed_${r}`, `bump_${r}`])];
const SCOPES = ['wildwest', 'wildwest-sundown', 'wildwest-goldspur', 'wildwest-sundown-run', 'wildwest-first-light',
  'wildwest-prospectors-drift', 'wildwest-beat-the-sundown', 'wildwest-lantern-night', 'sunset'];
let bad = 0;
for (const k of keys) {
  const ok = PLAIN.includes(k) || PLAIN.some((p) => SCOPES.some((s) => k === `${p}_${s}`));
  if (!ok) { bad++; console.log('FAILS radio.test.ts on the lead branch:', k); }
}
console.log(`${keys.length} groups, ${bad} failing`);
