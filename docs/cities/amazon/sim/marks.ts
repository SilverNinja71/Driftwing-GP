// Track positions and world coordinates of the ramps, rings and landmarks, plus heights above ground.
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight } from './src/world/amazon';
const S = new Track(sprint()), C = new Track(circuit());
const P = (t: Track, m: number) => { const i = Math.round(m / t.ds); const hd = Math.atan2(t.tz[i], t.tx[i]) * 180 / Math.PI; return `${m} m: (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)}) heading ${hd.toFixed(0)} deg, ground ${naturalHeight(t.x[i], t.z[i]).toFixed(1)}, r ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)} m, line ${(t.speed[i] * 3.6).toFixed(0)} km/h`; };
const near = (t: Track, x: number, z: number) => Math.round(t.nearestGlobal(x, z) * t.ds);
console.log('SPRINT');
for (const [n, m] of [['grid pole', 36], ['first corner', 262], ['hollow entry', 680], ['hollow exit', 716], ['root jump lip', 742], ['crossing mid', 801], ['turnstile apex', 1090], ['stair start', 1150], ['ravine span', near(S, -298, -125)], ['stair top', 1585], ['approach straight start', 1870], ['leap lip', 1962], ['brink bridge mid', 2094], ['leap land', 2234], ['sun terrace', near(S, 330, -330)], ['causeway top', 2600], ['causeway mid', 2830], ['temple steps lip', 3030], ['causeway foot', 3058], ['lianas', 3200], ['run to river', 3500], ['beach turn exit', 3640], ['beach launch lip', 3700], ['finish', Math.round(S.finishIndex * S.ds)]] as [string, number][]) console.log(' ', n.padEnd(24), P(S, m));
console.log('CIRCUIT');
for (const [n, m] of [['line', 0], ['root hop', near(C, -400, 300)], ['caiman corner', 1110], ['boardwalk start', 1207], ['lagoon lip', 1301], ['lagoon land', 1569], ['boardwalk end', 1579], ['last turn', 1760]] as [string, number][]) console.log(' ', n.padEnd(24), P(C, m));
