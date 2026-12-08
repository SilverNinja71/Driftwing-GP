// Triangle counts per LOD for the supporting kits (kits.ts). Run from the repo root with tsx.
import { procuratie, libreria, palazzo, casa, stoneArch, silenzio, gondola, bricola, palina, vaporetto, pontoon, lamp, flagstaff, wellhead, cafeSet, leoncino } from './kits';
import { tower } from './heroes';
import { CELL } from './cells';
const items: [string, (l: number) => import('./kit').Kit][] = [
  ['PN procuratie 50', (l) => procuratie(50, 20, l)], ['PS procuratie 61', (l) => procuratie(61, 22, l)], ['LI libreria 32', (l) => libreria(l)],
  ['palazzo', (l) => palazzo(l)], ['casa', (l) => casa(l)], ['stoneArch 13', (l) => stoneArch(l)], ['silenzio', silenzio],
  ['gondola', gondola], ['bricola', bricola], ['palina', palina], ['vaporetto', vaporetto], ['pontoon', pontoon], ['lamp', lamp],
  ['flagstaff', flagstaff], ['wellhead', wellhead], ['cafeSet', cafeSet], ['leoncino', leoncino],
  ['tower 45 pyr', (l) => tower({ h: 45, w: 7, top: 'pyramid' }, l)], ['tower 60 octcone open', (l) => tower({ h: 60, w: 8, top: 'octcone', open: true }, l)],
  ['tower 42 cupola lean', (l) => tower({ h: 42, w: 7, top: 'cupola', lean: (1.5 * Math.PI) / 180, brick: false, open: true }, l)],
];
for (const [n, f] of items) {
  const t = [0, 1, 2].map((l) => { const k = f(l); for (const p of k.parts) if (!CELL[p.cell]) throw new Error('no cell ' + p.cell + ' in ' + n); return Math.round(k.tris()); });
  const b = f(0).bbox();
  console.log(n.padEnd(24), t.join(' / ').padEnd(22), 'bbox', b.lo.map((v) => v.toFixed(1)).join(','), '..', b.hi.map((v) => v.toFixed(1)).join(','));
}
