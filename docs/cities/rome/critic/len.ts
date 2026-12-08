// Route lengths as the engine reports them (Track.length, raceEnd, start and finish), for P1's pinned values.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { naturalHeight, inRiver } from '../scripts/romeRegion';
import { ROME_ROUTES } from '../scripts/romeRoutes';
const land: any = { height: naturalHeight, biome: () => 'x', trees: () => 0, noise: () => 0, seaLevel: null, waters: [], waterAt: (x: number, z: number) => (inRiver(x, z) ? 0 : null), fine: () => false, ground: () => {} };
for (const id of ['rome-anello', 'rome-trionfi']) {
  const t: any = new Track({ ...ROME_ROUTES[id](), city: 'rome', land } as any);
  console.log(id, 'length', t.length?.toFixed?.(1), 'n*ds', (t.n * t.ds).toFixed(1), 'raceEnd s', (t.raceEnd * t.ds).toFixed(1), 'start', t.startIndex, 'finish', t.finishIndex, 'finish s', (t.finishIndex * t.ds).toFixed(1));
}
