import { lots } from './city.ts';
const t0 = Date.now();
const L = lots();
const blocks = new Set(L.map((l) => l.block));
const bySector: Record<number, number> = {};
for (const l of L) bySector[l.sector] = (bySector[l.sector] ?? 0) + 1;
console.log('lots', L.length, 'blocks', blocks.size, 'race-street lots', L.filter((l) => l.race).length, 'ms', Date.now() - t0);
console.log('by sector', JSON.stringify(bySector));
console.log('gable share', (L.filter((l) => l.type === 'gable').length / L.length).toFixed(2), 'mean w', (L.reduce((a, l) => a + l.w, 0) / L.length).toFixed(2));
