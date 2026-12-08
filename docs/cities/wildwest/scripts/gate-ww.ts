import { Track } from './track';
import { sundownRun, goldspurLoop } from './wwRoutes';
for (const t of [new Track(sundownRun({ from: 1758, to: 1966 }, { from: 1114, to: 1634 })), new Track(goldspurLoop({ from: 1247, to: 1457 }))]) {
  for (const g of t.gates) {
    const detour = t.closed ? ((g.land - g.launch + t.n) % t.n) * t.ds : (g.land - g.launch) * t.ds;
    let tGround = 0;
    for (let k = g.launch; k !== g.land; k = t.idx(k + 1)) tGround += t.ds / Math.max(5, t.speed[k]);
    console.log(`${t.def.id}: span ${g.span.toFixed(0)} m, road detour ${detour.toFixed(0)} m, ground time at AI target speeds ${tGround.toFixed(1)} s vs glide ~${(g.span / 40).toFixed(1)} s -> saves ~${(tGround - g.span / 40).toFixed(1)} s`);
  }
}
