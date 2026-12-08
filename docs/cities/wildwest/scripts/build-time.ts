// How long the game's Track takes to build each route in Node (the framework's "Drive within 15 s" note).
import { Track } from './track';
import { sundownRun, goldspurLoop } from './wwRoutes';
for (const [name, def] of [['Sundown Run', sundownRun], ['Goldspur Loop', goldspurLoop]] as const) {
  const times: number[] = [];
  for (let i = 0; i < 4; i++) { const t0 = performance.now(); new Track(def()); times.push(performance.now() - t0); }
  console.log(`${name}: Track build ${times.map((t) => t.toFixed(0)).join(', ')} ms (first is cold)`);
}
