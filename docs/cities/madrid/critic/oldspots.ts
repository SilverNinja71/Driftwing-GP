// Kicker spots on the first draft's Paseo (no start extension) and on the critic's, in race metres.
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { rampSpots } from './src/world/placements';
import { shifted } from './variants';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
for (const [name, def] of [['first draft', shifted(0, { ramps: [] })], ['critic', finalPaseo()]] as const) {
  const t = new Track({ ...(def as any), ramps: [] });
  const s0 = t.sAt(t.startIndex);
  const runs = rampSpots(t).filter((r) => r.from - s0 < 700).map((r) => `race m ${Math.round(r.from - s0)}–${Math.round(r.to - s0)} (s ${r.from}–${r.to})`);
  console.log(`${name}: start s ${s0}; spots before race m 700: ${runs.join(', ') || 'none'}`);
}
