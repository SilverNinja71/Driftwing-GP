// Baseline: the current coast routes' scenery draw calls and triangles per preset, with the same camera
// model as measure.ts (engine placeScenery and cells; triangles from the engine's own kind geometry counts
// copied as numbers: pine 472/50, cypress 192/90, olive and others estimated from scenery.ts).
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { placeScenery } from '/home/user/driftwing-gp/src/world/sceneryLayout';
const rad = (d: number) => (d * Math.PI) / 180;
const PRESETS = [{ name: 'Low', density: 0.45, dist: 380 }, { name: 'Medium', density: 0.75, dist: 650 }, { name: 'High', density: 1, dist: 850 }];
const HALF = rad(48);
for (const id of ['corniche', 'porto', 'gull']) {
  const t = new Track(ROUTES[id]());
  for (const pr of PRESETS) {
    const items = placeScenery(t, pr.density);
    const cells = new Map<string, { far: boolean; xs: number[]; zs: number[] }>();
    for (const it of items) { const size = it.far ? 400 : 160; const key = `${it.kind}|${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`; const c = cells.get(key) ?? cells.set(key, { far: it.far, xs: [], zs: [] }).get(key)!; c.xs.push(it.x); c.zs.push(it.z); }
    const cl = [...cells.values()].map((c) => { const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length; let r = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + 5); return { ...c, cx, cz, r, n: c.xs.length }; });
    const calls: number[] = [], inst: number[] = [];
    for (let i = 0; i < t.n - 2; i += Math.round(25 / t.ds)) {
      const hx = t.x[i + 1] - t.x[i], hz = t.z[i + 1] - t.z[i], hl = Math.hypot(hx, hz);
      const cx = t.x[i] - (hx / hl) * 7, cz = t.z[i] - (hz / hl) * 7;
      let c = 0, n = 0;
      for (const q of cl) {
        const lim = (q.far ? pr.dist : Math.min(pr.dist, 900)) + q.r; const dx = q.cx - cx, dz = q.cz - cz, d = Math.hypot(dx, dz);
        if (d > lim) continue;
        if (d > q.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / (d * hl)))); if (ang > HALF + Math.asin(Math.min(1, q.r / d))) continue; }
        c++; n += q.n;
      }
      calls.push(c); inst.push(n);
    }
    const m = (a: number[]) => `${Math.round(a.reduce((p, q) => p + q, 0) / a.length)} mean, ${Math.max(...a)} max`;
    console.log(`${id} ${pr.name}: ${items.length} items, ${cl.length} kind-cells; visible meshes ${m(calls)}; instances ${m(inst)}`);
  }
}
