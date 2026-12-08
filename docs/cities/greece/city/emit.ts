// Prints both routes' control points with the D1 pins (variant d) as TypeScript, for CITY.md section 5.
import { GREECE_ROUTES } from '../tools/greece-routes';
import { pinsFor } from './pins10';
for (const id of Object.keys(GREECE_ROUTES)) {
  const def: any = GREECE_ROUTES[id]();
  const pins = pinsFor(id, 'd');
  const items = def.points.map((p: any, k: number) => (pins.has(k) ? `P(${p.x}, ${p.z}, ${pins.get(k)!.toFixed(1)})` : `P(${p.x}, ${p.z})`));
  console.log(`// ${id}: ${items.length} points`);
  let line = '';
  items.forEach((s: string, k: number) => {
    const piece = `${s}, `;
    if ((line + piece).length > 112) { console.log('  ' + line.trimEnd()); line = ''; }
    line += piece;
  });
  console.log('  ' + line.trimEnd());
}
