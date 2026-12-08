// Cut and fill along the run-off past the finish (beyond raceEnd), against the natural ground.
import { tracks } from './place';
import { naturalHeight } from './everestTerrain';
const T = tracks.windhorse;
let maxFill = 0, maxCut = 0;
for (let i = T.raceEnd; i < T.n; i++) {
  for (const lat of [-9.6, 0, 9.6]) {
    const x = T.x[i] + T.rx[i] * lat, z = T.z[i] + T.rz[i] * lat;
    const d = T.y[i] - naturalHeight(x, z);
    maxFill = Math.max(maxFill, d); maxCut = Math.max(maxCut, -d);
  }
}
console.log(`run-off s ${(T.raceEnd * T.ds).toFixed(0)}-${((T.n - 1) * T.ds).toFixed(0)}: max fill ${maxFill.toFixed(1)} m, max cut ${maxCut.toFixed(1)} m (centre line and shoulder edges)`);
