// How long each route takes to build before a race: its Track and its terrain at a quality preset,
// best of 3, with the terrain's cost per triangle next to Japan's. Cities keep theirs near Japan's,
// since every millisecond here is spent while the player waits for the start lights.
//
//   npx tsx scripts/load-cost.ts [--quality medium] [route ids...]   (no ids: every route)

import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildTerrain } from '../src/world/terrainMesh';
import { PRESETS } from '../src/render/quality';

const argv = process.argv.slice(2);
const qi = argv.indexOf('--quality');
const quality = (qi >= 0 ? argv.splice(qi, 2)[1] : 'medium') as keyof typeof PRESETS;
if (!PRESETS[quality]) throw new Error(`unknown quality ${quality}`);
const wanted = argv.length ? argv : Object.keys(ROUTES);
for (const id of wanted) if (!ROUTES[id]) throw new Error(`unknown route ${id}`);

const material = new THREE.MeshStandardMaterial();
function measure(id: string) {
  let track = Infinity, terrain = Infinity, tris = 0;
  for (let k = 0; k < 3; k++) {
    const t0 = performance.now();
    const tr = new Track(ROUTES[id]());
    const t1 = performance.now();
    const built = buildTerrain(tr, material, PRESETS[quality].terrainDetail);
    const t2 = performance.now();
    track = Math.min(track, t1 - t0);
    terrain = Math.min(terrain, t2 - t1);
    tris = 0;
    for (const m of built.group.children as THREE.Mesh[]) {
      const g = m.geometry;
      tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      g.dispose();
    }
  }
  return { id, track, terrain, tris, usPerTri: (terrain * 1000) / Math.max(1, tris) };
}

// Japan first, in the same run, so the ratio holds on a busy machine too
const japan = Object.keys(ROUTES).filter((id) => id.startsWith('japan-')).map(measure);
const ref = japan.reduce((s, r) => s + r.usPerTri, 0) / Math.max(1, japan.length);
const rows = wanted.filter((id) => !id.startsWith('japan-')).map(measure);
console.log(`quality ${quality}; Japan's terrain costs ${ref.toFixed(2)} µs a triangle (mean of its routes)`);
for (const r of [...japan.filter((j) => wanted.includes(j.id)), ...rows]) {
  console.log(
    `${r.id.padEnd(24)} track ${r.track.toFixed(0).padStart(5)} ms  terrain ${r.terrain.toFixed(0).padStart(6)} ms  ` +
      `${(r.tris / 1000).toFixed(0).padStart(5)}k tris  ${r.usPerTri.toFixed(2).padStart(6)} µs/tri  ${(r.usPerTri / ref).toFixed(2)}× Japan`,
  );
}
