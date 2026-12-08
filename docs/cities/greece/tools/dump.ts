// Dumps the Greece terrain (and routes, if asked) for render.py.
// usage: tsx dump.ts out-prefix [x0 z0 x1 z1 step] [routes]
import { writeFileSync } from 'node:fs';
import { naturalHeight, COAST_DENSE } from './greece-region';
const [prefix = 'out', ...rest] = process.argv.slice(2);
const nums = rest.filter((a) => /^-?\d/.test(a)).map(Number);
const [x0, z0, x1, z1, step] = nums.length >= 5 ? nums : [-2500, -1500, 1100, 900, 6];
const W = Math.floor((x1 - x0) / step) + 1, H = Math.floor((z1 - z0) / step) + 1;
const t0 = Date.now();
const buf = new Float32Array(W * H);
let useTrack: ((x: number, z: number) => number) | null = null;
const wantRoutes = rest.includes('routes');
const meta: Record<string, unknown> = { x0, z0, step, W, H, coast: COAST_DENSE.map((p) => [p[0], p[1]]) };
if (wantRoutes) {
  const { GREECE_ROUTES } = await import('./greece-routes');
  const { Track } = await import('./track-gr');
  const routes: unknown[] = [];
  const which = rest.find((a) => a.startsWith('carve='))?.slice(6);
  for (const [id, mk] of Object.entries(GREECE_ROUTES)) {
    const def = (mk as () => any)();
    const t = new Track(def);
    if (which === id) useTrack = (x, z) => t.terrainHeight(x, z);
    const samples: number[][] = [];
    for (let i = 0; i < t.n; i++) samples.push([+t.x[i].toFixed(1), +t.y[i].toFixed(2), +t.z[i].toFixed(1), +t.halfW[i].toFixed(2), t.bridge[i], +t.lineOff[i].toFixed(2), +t.speed[i].toFixed(1)]);
    routes.push({
      id, closed: t.closed, ds: t.ds, startIndex: t.startIndex, finishIndex: t.finishIndex, raceEnd: t.raceEnd, shoulder: t.shoulder,
      samples, checkpoints: t.checkpoints,
      gates: t.gates.map((g: any) => ({ start: g.start, target: g.target, launch: g.launch, land: g.land, span: g.span, apex: g.apex, side: g.side })),
      walls: t.walls.filter((_: unknown, k: number) => k % 3 === 0).map((w: any) => [w.x1, w.z1, w.x2, w.z2]),
      marks: [
        ...(def.marks ?? []),
        ...(def.ramps ?? []).map((r: any, k: number) => { const i = Math.round(r.at / t.ds); return { x: t.x[i], z: t.z[i], label: `ramp: ${def.names?.ramps?.[k] ?? r.at}` }; }),
        ...(def.rings ?? []).map((r: any, k: number) => {
          const label = `ring: ${def.names?.rings?.[k] ?? ''}`;
          if (r.gate !== undefined) { const g: any = t.gates[r.gate], u = r.t ?? 0.5; return { x: g.start[0] + (g.target[0] - g.start[0]) * u, z: g.start[2] + (g.target[2] - g.start[2]) * u, label }; }
          const i = Math.round(r.at / t.ds); return { x: t.x[i] + t.rx[i] * (r.lat ?? 0), z: t.z[i] + t.rz[i] * (r.lat ?? 0), label };
        }),
      ],
    });
  }
  meta.routes = routes;
}
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = x0 + i * step, z = z0 + j * step;
  buf[j * W + i] = useTrack ? useTrack(x, z) : naturalHeight(x, z);
}
writeFileSync(`${prefix}.bin`, Buffer.from(buf.buffer));
writeFileSync(`${prefix}.json`, JSON.stringify(meta));
console.log(`dumped ${W}x${H} in ${Date.now() - t0} ms`);
