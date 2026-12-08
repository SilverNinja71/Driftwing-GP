// scratch: how long the massif takes to build at load (each LOD built twice; the second run is the warm one)
import { buildMassif, LODS } from './massifMesh';
for (const pass of [0, 1]) for (const l of LODS) {
  const t0 = performance.now();
  const out = buildMassif(l);
  const ms = performance.now() - t0;
  const tris = Object.values(out).reduce((a, o) => a + o.tris, 0);
  if (pass) console.log(`${l.name}: ${tris} tris in ${ms.toFixed(0)} ms (includes an uncull pass for counting)`);
}
