// how far each new kind reaches from its base (the clearance radius must cover it). usage: tsx reach.ts
import { agave, aleppo } from './kinds';
for (const [n, f] of [['agave', agave], ['aleppo', aleppo]] as const) for (const lod of [0, 1]) {
  const p = f(lod).getAttribute('position'); let r = 0, top = 0;
  for (let i = 0; i < p.count; i++) { r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); top = Math.max(top, p.getY(i)); }
  console.log(n, 'lod', lod, 'reach', r.toFixed(2), 'top', top.toFixed(2));
}
