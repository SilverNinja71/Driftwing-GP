// Triangles of the game's own scenery kinds, for scale.
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
for (const k of ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock'] as const) {
  const t = [0, 1].map((l) => { const g = kindGeometry(k, l); return (g.index ? g.index.count : g.attributes.position.count) / 3; });
  console.log(k, t.join('/'));
}
