// Turtle marks -> the Track's own s (metres along the built road), for zone boundaries.
import { tracks } from './place';
import { PLAN } from './everestShape';
for (const [id, plan] of [['windhorse', PLAN.sprint.t], ['basecamp', PLAN.circuit.t]] as const) {
  const T = tracks[id];
  console.log(id);
  for (const m of plan.marks) {
    const i = T.nearestGlobal(m.x, m.z);
    console.log(`  turtle ${String(Math.round(m.s)).padStart(5)} -> track ${String(Math.round(i * T.ds)).padStart(5)}  (${m.x.toFixed(1)}, ${m.z.toFixed(1)}) ${m.name}`);
  }
}
