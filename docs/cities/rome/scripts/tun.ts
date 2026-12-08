import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { naturalHeight } from './romeRegion';
const t = new Track(ROME_ROUTES['rome-anello']());
for (const s of [2560, 2575, 2590, 2601, 2620, 2649, 2680, 2720, 2749, 2760, 2775]) {
  const i = Math.round(s / t.ds);
  console.log(`s ${s}: (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) road y ${t.y[i].toFixed(1)} natural ${naturalHeight(t.x[i], t.z[i]).toFixed(1)} cover ${(naturalHeight(t.x[i], t.z[i]) - t.y[i]).toFixed(1)}`);
}
