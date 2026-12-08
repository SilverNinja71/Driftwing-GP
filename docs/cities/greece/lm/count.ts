// Triangle counts per landmark and LOD, from the prototype builders in kit.ts.
import * as K from './kit.ts';

const rows: [string, number, number][] = [];
function measure(name: string, build: (acc: K.Acc, lod: number) => void) {
  const a = new K.Acc(), b = new K.Acc();
  build(a, 0);
  build(b, 1);
  rows.push([name, a.tris, b.tris]);
}

const I = K.T(0, 0, 0);
measure('Parthenon (ruined, 8x17, cella)', (acc, lod) => K.doricTemple(acc, I, K.parthenonSpec(), lod));
measure('Temple of Helios (16 standing)', (acc, lod) => K.doricTemple(acc, I, K.heliosSpec(), lod));
measure('Propylaia (gate, both wings)', (acc, lod) => K.propylaia(acc, I, 21, 1.8, lod));
measure('Nike bastion + temple', (acc, lod) => K.nikeBastion(acc, I, lod));
measure('Maiden temple (porches, 6 maidens)', (acc, lod) => K.maidenTemple(acc, I, lod));
measure('Theatre cavea (22 rows) + orchestra', (acc, lod) => K.theatre(acc, I, { orchR: 12, outerR: 62, y: 19, rake: 0.43, spread: 2.2, row: 2.2, diazoma: 36, wedges: 8 }, lod));
measure('Stage ruin (low)', (acc, lod) => K.stageRuin(acc, I, 19, lod));
measure('Stoa (3 sections)', (acc, lod) => K.stoa(acc, I, [20, 16, 12.5], lod));
measure('Church of the Balcony', (acc, lod) => K.balconyChurch(acc, I, lod));
measure('Bell tower', (acc, lod) => K.bellTower(acc, I, lod));
measure('Chapel', (acc, lod) => K.chapel(acc, I, lod));
measure('Windmill tower', (acc, lod) => K.millTower(acc, I, lod));
measure('Windmill wheel (8 sails)', (acc, lod) => K.millWheel(acc, lod));
measure('Kamara (vault house)', (acc, lod) => K.kamara(acc, I, 18.5, 9.5, 24, lod));
measure('Kaiki boat', (acc, lod) => K.kaiki(acc, I, '#1f5fa8', lod));
for (const kind of ['cube', 'stack', 'vault', 'cave', 'neo'] as const) {
  measure(`House ${kind} 6x5x4.5`, (acc, lod) => K.house(acc, { x: 0, z: 0, y: 0, w: 6, d: 5, h: 4.5, rot: 0, kind, seed: 7, lit: 0 }, lod));
}
measure('Doric column 10.43 m (one)', (acc, lod) => K.doricColumn(acc, I, 10.43, 1.905, 1.48, 20, '#fff', lod));
measure('Ionic column 6.6 m (one)', (acc, lod) => K.ionicColumn(acc, I, 6.6, 0.69, '#fff', lod));
measure('Maiden (one)', (acc, lod) => K.maiden(acc, I, '#fff', lod));
measure('Dome r5', (acc, lod) => K.dome(acc, I, 5, lod));

const w = Math.max(...rows.map((r) => r[0].length));
console.log('landmark'.padEnd(w), 'LOD0'.padStart(7), 'LOD1'.padStart(7));
for (const [n, a, b] of rows) console.log(n.padEnd(w), String(a).padStart(7), String(b).padStart(7));

// per-site merged totals (what one draw call carries)
const site = (name: string, f: (a: K.Acc, lod: number) => void) => { const a = new K.Acc(), b = new K.Acc(); f(a, 0); f(b, 1); console.log(`SITE ${name}: LOD0 ${a.tris}, LOD1 ${b.tris}`); };
site('Akropolis (Parthenon+Propylaia+hall+Nike+maiden temple)', (a, l) => { K.doricTemple(a, I, K.parthenonSpec(), l); K.propylaia(a, I, 21, 1.8, l); K.pictureHall(a, I, -1, 21, l); K.nikeBastion(a, I, l); K.maidenTemple(a, I, l); });
site('Theatre + stage + stoa', (a, l) => { K.theatre(a, I, { orchR: 12, outerR: 62, y: 19, rake: 0.43, spread: 2.2, row: 2.2, diazoma: 36, wedges: 8 }, l); K.stageRuin(a, I, 19, l); K.stoa(a, I, [20, 16, 12.5], l); });
site('Cape (Temple of Helios)', (a, l) => K.doricTemple(a, I, K.heliosSpec(), l));
site('Picture hall', (a, l) => K.pictureHall(a, I, -1, 21, l));
