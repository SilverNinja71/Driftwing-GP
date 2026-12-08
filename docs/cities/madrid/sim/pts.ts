import { H } from './src/world/heightHook';
import { madridHeight } from './madridTerrain';
import * as R from './madridRoutes';
H.fn = madridHeight;
for (const f of [R.paseoDorado, R.anilloCaldera]) {
  const d = f();
  const s = d.points.map((p) => (p.y === undefined ? `[${p.x}, ${p.z}]` : `[${p.x}, ${p.z}, ${p.y}]`));
  const lines: string[] = []; for (let i = 0; i < s.length; i += 8) lines.push('  ' + s.slice(i, i + 8).join(', ') + ',');
  console.log(`// ${d.id}: ${d.points.length} points [x, z, y?]\n${lines.join('\n')}`);
}
