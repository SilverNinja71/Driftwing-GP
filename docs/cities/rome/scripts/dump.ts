// Print a route's control points as literal RoutePoints (0.1 m), 4 to a line.
import { ROME_ROUTES } from './romeRoutes';
const def = ROME_ROUTES[process.argv[2] ?? 'rome-anello']();
const f = (v: number) => (Math.round(v * 10) / 10).toString();
const pts = def.points.map((p) => `{ x: ${f(p.x)}, z: ${f(p.z)}${p.y !== undefined ? `, y: ${f(p.y)}` : ''} }`);
const lines: string[] = [];
for (let i = 0; i < pts.length; i += 4) lines.push('  ' + pts.slice(i, i + 4).join(', ') + ',');
console.log(`// ${def.id}: ${def.points.length} control points`);
console.log(lines.join('\n'));
