// Scratch (GAMEPLAY.md): the crevasse floor under the Crevasse Gate's line, for a replay `low` camera; its width there.
import { naturalHeight, biomeAt } from '../scripts/everestTerrain';
for (const x of [150, 160, 165, 170]) {
  const cells: string[] = [];
  for (let z = -1860; z <= -1780; z += 8) { const g = naturalHeight(x, z); cells.push(`${z}:${g.toFixed(0)}${biomeAt(x, z, g) === 'crevasse' ? 'c' : ''}`); }
  console.log(`x ${x}: ${cells.join(' ')}`);
}
for (const [x, z] of [[-98, -1829], [-98, -1822], [-98, -1836], [-90, -1829]]) { const g = naturalHeight(x, z); console.log(`(${x}, ${z}): ${g.toFixed(1)} ${biomeAt(x, z, g)}`); }
