// The coast's six scenery kinds as the game builds them today (read-only import of the repo's
// scenery.ts), for comparison with kinds.ts. Run: npx tsx coastkinds.ts
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
const KINDS = ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock'] as const;
const tris = (g: { index: { count: number } | null; getAttribute(n: string): { count: number } }) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const out: Record<string, [number, number, number]> = {};
for (const k of KINDS) {
  const g0 = kindGeometry(k, 0), g1 = kindGeometry(k, 1);
  g0.computeBoundingBox();
  out[k] = [tris(g0), tris(g1), +g0.boundingBox!.max.y.toFixed(1)];
}
if (process.argv[2] === 'json') console.log(JSON.stringify(out));
else for (const [k, v] of Object.entries(out)) console.log(`${k.padEnd(8)} LOD0 ${String(v[0]).padStart(5)}  LOD1 ${String(v[1]).padStart(4)}  height ${v[2]} m`);
