import { bayHeight } from './bayRegion.ts';
let best = [-1e9, 0, 0];
for (let x = 560; x <= 740; x += 5) for (let z = -420; z <= -260; z += 5) { const h = bayHeight(x, z); if (h > best[0]) best = [h, x, z]; }
console.log('Tower Hill peak', best.map((v) => v.toFixed(1)).join(' '));
