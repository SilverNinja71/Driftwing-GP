import { campanile, basilica, doge, bonaccia, doganaTower, column, torreOra, tower, sanGiorgio, ilVoto, arsenale } from './heroes';
import { CELL } from './cells';
const items: [string, (l: number) => import('./kit').Kit][] = [
  ['BT campanile', campanile], ['BA basilica', basilica], ['DP doge', doge], ['SA bonaccia', bonaccia],
  ['DT dogana tower', doganaTower], ['C1 helmsman', (l) => column('helmsman', l)], ['C2 seahorse', (l) => column('seahorse', l)],
  ['CT torre', torreOra], ['tower 45 pyr', (l) => tower({ h: 45, w: 7, top: 'pyramid' }, l)], ['SG san giorgio', sanGiorgio],
  ['GU il voto', ilVoto], ['AS arsenale', arsenale],
];
for (const [n, f] of items) {
  const t = [0, 1, 2].map((l) => { const k = f(l); for (const p of k.parts) if (!CELL[p.cell]) throw new Error('no cell ' + p.cell + ' in ' + n); return Math.round(k.tris()); });
  const b = f(0).bbox();
  console.log(n.padEnd(18), t.join(' / ').padEnd(22), 'bbox', b.lo.map((v) => v.toFixed(1)).join(','), '..', b.hi.map((v) => v.toFixed(1)).join(','));
}
