(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint } from './routesAmazon';
import { naturalHeight } from './src/world/amazon';
const t = new Track(sprint());
for (let i = 0; i < t.n; i += 5) { if (t.x[i] < -300 && t.x[i] > -440 && t.z[i] > 80 && t.z[i] < 150) console.log(i * t.ds, t.x[i].toFixed(0), t.z[i].toFixed(0), 'y', t.y[i].toFixed(1), 'nat', naturalHeight(t.x[i], t.z[i]).toFixed(1), 'br', t.bridge[i]); }
