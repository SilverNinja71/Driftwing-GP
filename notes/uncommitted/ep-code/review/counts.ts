// Items per (kind, far) set at each preset density, per route: the size of each per-tree kind set.
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery } from '../src/world/sceneryLayout';
import { placeProps } from '../src/world/propsLayout';
import { cityOf } from '../src/cities';

for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  const props = placeProps(t);
  const kit = cityOf(t.def.city).kit.scenery;
  for (const d of [0.45, 0.75, 1]) {
    const items = placeScenery(t, d, props);
    const by = new Map<string, number>();
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const it of items) {
      if (!kit.kinds.includes(it.kind)) continue;
      const k = `${it.kind}${it.far ? '/far' : ''}`;
      by.set(k, (by.get(k) ?? 0) + 1);
      x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z);
    }
    const max = Math.max(...by.values());
    const cells = (Math.floor((x1 - x0) / 64) + 1) * (Math.floor((z1 - z0) / 64) + 1);
    console.log(id, d, 'items', items.length, 'largest set', max, 'cells(64m)', cells, JSON.stringify(Object.fromEntries(by)));
  }
}
