import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  for (const g of t.gates) {
    const detour = t.closed ? ((g.land - g.launch + t.n) % t.n) * t.ds : (g.land - g.launch) * t.ds;
    let tGround = 0;
    for (let k = g.launch; k !== g.land; k = t.idx(k + 1)) tGround += t.ds / Math.max(5, t.speed[k]);
    console.log(`${id}: span ${g.span.toFixed(0)} m, road detour ${detour.toFixed(0)} m, ground time at AI target speeds ${tGround.toFixed(1)} s vs glide ~${(g.span / 40).toFixed(1)} s -> saves ~${(tGround - g.span / 40).toFixed(1)} s`);
  }
}
