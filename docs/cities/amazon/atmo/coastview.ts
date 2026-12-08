// The same per-frame scenery cost (view.ts) for a coast route as the game places it today
// (read-only imports of the repo's placeScenery and kindGeometry): the baseline the Amazon is
// held to. Run: npx tsx coastview.ts <corniche|greywater|halvard|gull|porto>
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { placeScenery } from '/home/user/driftwing-gp/src/world/sceneryLayout';
import { placeProps } from '/home/user/driftwing-gp/src/world/propsLayout';
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
import { buildCells, frameCost, PRESETS, sunDir, type KindCost } from './view';

const id = process.argv[2] ?? 'greywater';
const track = new Track(ROUTES[id]());
const props = placeProps(track);
const costs: Record<string, KindCost> = {};
for (const k of ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock'] as const) {
  const g0 = kindGeometry(k, 0), g1 = kindGeometry(k, 1);
  g0.computeBoundingBox();
  costs[k] = { lod0: g0.getAttribute('position').count / 3, lod1: g1.getAttribute('position').count / 3, sphereR: g0.boundingSphere!.radius, height: g0.boundingBox!.max.y };
}
const casters = ['pine', 'cypress', 'olive', 'conifer', 'rock'];
const race = track.raceEnd * track.ds;
const sp: { s: number; cam: { x: number; y: number; z: number; hx: number; hz: number; pitch: number }; focus: [number, number, number] }[] = [];
for (let s = 40; s < race; s += 50) {
  const i = Math.round(s / track.ds);
  const hx = track.tx[i], hz = track.tz[i];
  sp.push({ s, cam: { x: track.x[i] - hx * 7, y: track.y[i] + 2.6, z: track.z[i] - hz * 7, hx, hz, pitch: 0.07 }, focus: [track.x[i], track.y[i] + 0.6, track.z[i]] });
}
const suns: [string, [number, number, number]][] = [['golden 18.5 h', sunDir(18.5, 0)], ['midday 12.5 h', sunDir(12.5, 0)]];
for (const p of PRESETS) {
  const items = placeScenery(track, Math.min(1, p.density), props).map((it) => ({ ...it }));
  const count: Record<string, number> = {};
  for (const it of items) count[it.kind] = (count[it.kind] ?? 0) + 1;
  const cells = buildCells(items, costs);
  console.log(`\n[${id} ${p.name}] ${items.length} items: ${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  for (const [sn, sun] of suns) {
    let sumT = 0, maxT = 0, sumD = 0, maxD = 0, sumS = 0, maxS = 0;
    for (const s of sp) {
      const c = frameCost(cells, costs, p, s.cam, s.focus, sun, casters);
      sumT += c.tris; sumD += c.draws; sumS += c.shadowTris;
      maxT = Math.max(maxT, c.tris); maxD = Math.max(maxD, c.draws); maxS = Math.max(maxS, c.shadowTris);
    }
    const n = sp.length;
    console.log(` sun ${sn}: main mean ${(sumT / n / 1000).toFixed(0)}k, max ${(maxT / 1000).toFixed(0)}k | draws mean ${(sumD / n).toFixed(0)}, max ${maxD} | shadow mean ${(sumS / n / 1000).toFixed(0)}k, max ${(maxS / 1000).toFixed(0)}k`);
  }
}
