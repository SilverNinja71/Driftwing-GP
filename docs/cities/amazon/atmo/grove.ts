// World points of the drift zones (LAYOUT.md 2.4) every 60 m: the kapok groves' centres. Run: npx tsx grove.ts
(globalThis as any).__CITY = 'amazon';
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
const zones: [string, () => any, number, number][] = [
  ['sprint Buttress Alley', sprint, 262, 622], ['sprint Turnstile Tree', sprint, 1040, 1140], ['sprint Lianas', sprint, 3120, 3440],
  ['circuit Buttress Alley', circuit, 170, 520], ['circuit Caiman Corner', circuit, 1050, 1160],
];
const pts: [number, number][] = [];
for (const [name, def, a, b] of zones) {
  const t = new Track(def());
  const here: string[] = [];
  for (let s = a; s <= b; s += 60) { const i = Math.round(s / t.ds); pts.push([Math.round(t.x[i]), Math.round(t.z[i])]); here.push(`(${Math.round(t.x[i])}, ${Math.round(t.z[i])})`); }
  console.log(`${name}: ${here.join(' ')}`);
}
console.log(JSON.stringify(pts));
