import { victorian } from './houses.ts';
for (const type of ['gable', 'flat'] as const) for (const bay of ['canted', 'square'] as const) for (const lod of [0, 1] as const) {
  const k = victorian({ w: 7.5, d: 18, plinth: 2.4, floors: 3, type, bay, side: 1, stairs: 'front', body: '#b9a9d6', lod });
  console.log(type, bay, 'L' + lod, k.tris());
}
const h = victorian({ w: 11, d: 19.6, plinth: 2.0, floors: 3, type: 'gable', bay: 'canted', side: 1, stairs: 'recessed', body: '#b9a9d6', lod: 0, hero: true });
console.log('hero', h.tris());
