// Critic: the engine's whole terrain (all chunks, not one view) for the Wild West routes against Japan's, Medium detail.
import * as THREE from 'three';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { buildTerrain } from '/home/user/driftwing-gp/src/world/terrainMesh';
import { sundown, goldspur } from './routes-real';
import { land as wwLand } from './routes-real';
// the city's fine boxes (CITY.md 5.2) on a copy of the land
const boxes = [[-1720,-1570,-1000,-380],[-680,-540,-480,-180],[-300,-80,120,320],[-1270,-1205,-610,-515],[-1470,-1415,-610,-515],[-1890,-1830,-610,-510],[-80,0,150,235]];
if (!process.env.NOFINE) wwLand.fine = (x0: number, z0: number, x1: number, z1: number) => boxes.some(([a, b, c, d]) => x1 > a && x0 < b && z1 > c && z0 < d);
const mat = new THREE.MeshStandardMaterial();
for (const [id, def] of [['wildwest-sundown', sundown()], ['wildwest-goldspur', goldspur()], ...Object.keys(ROUTES).filter((k) => k.startsWith('japan')).map((k) => [k, ROUTES[k]()])] as [string, any][]) {
  try {
    const t = new Track(def);
    const b = buildTerrain(t, mat, 0.75) as any;
    let tris = 0, meshes = 0;
    const root: THREE.Object3D = b.group ?? b.object ?? b.mesh ?? b;
    root.traverse?.((o: any) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    console.log(`${id}: ${meshes} terrain meshes, ${Math.round(tris / 1000)}k triangles in all (Medium detail 0.75)`);
  } catch (e) { console.log(id, 'failed:', (e as Error).message.slice(0, 200)); }
}
