import { Track, humpParts, type HumpDef } from './track';
import { stats } from './statsLib';
import { laguna, ponteLungo } from './vroutes';
import { naturalHeight } from './veniceRegion';

const G = 9.81;
/** a point mass at constant horizontal speed v over the road profile: where it leaves the crest,
 *  how far and how high it flies, and how steeply it lands relative to the road */
function jump(t: Track, i0: number, v: number) {
  const ds = t.ds, n = t.n;
  const Y = (i: number) => t.y[t.idx(i)];
  // leaves the road where the road's downward curvature beats g / v^2
  for (let k = -30; k < 30; k++) {
    const i = i0 + k;
    const ypp = (Y(i + 1) - 2 * Y(i) + Y(i - 1)) / (ds * ds);
    if (ypp < -G / (v * v)) {
      // fly from sample i with the road's slope there
      let y = Y(i), vy = ((Y(i + 1) - Y(i - 1)) / (2 * ds)) * v, x = 0, peak = 0;
      const dt = 0.01;
      for (let step = 0; step < 2000; step++) {
        x += v * dt; vy -= G * dt; y += vy * dt;
        const s = i + x / ds, a = Math.floor(s), f = s - a;
        const ry = Y(a) * (1 - f) + Y(a + 1) * f;
        peak = Math.max(peak, y - ry);
        if (y <= ry && x > 1) {
          if (x < 6) break; // a numerical skim at the first curved sample: look further along the crest
          const rs = (Y(a + 1) - Y(a)) / ds;
          return { liftoff: (k * ds).toFixed(0), flight: x.toFixed(0), peak: peak.toFixed(2), landAngleDeg: ((Math.atan(vy / v) - Math.atan(rs)) * 180 / Math.PI).toFixed(1) };
        }
      }
    }
  }
  return { liftoff: 'stays on the road' };
}

function report(t: Track, humps: HumpDef[]) {
  console.log(JSON.stringify(stats(t as any), null, 1));
  for (const h of humps) {
    const i0 = t.nearestGlobal(h.at[0], h.at[1]);
    const p = humpParts(h);
    const vLift = Math.sqrt(G * p.rc);
    const vp = t.speed[i0];
    const rows = [vLift + 2, 38, 45, 54, vp].map((v) => ({ v: v.toFixed(1), ...jump(t, i0, v) }));
    console.log(`${h.name}: at ${(i0 * t.ds).toFixed(0)} m, rise ${h.rise} m, ramps ${(p.g * 100).toFixed(0)}%, crest R ${p.rc} m (lifts off above ${vLift.toFixed(1)} m/s = ${(vLift * 3.6).toFixed(0)} km/h), length ${(2 * p.half).toFixed(0)} m; speed profile ${vp.toFixed(1)} m/s`);
    for (const r of rows) console.log('   ', JSON.stringify(r));
  }
  // bridges as stretches
  let s0 = -1; const spans: string[] = [];
  const end = t.closed ? t.n : t.raceEnd + 1;
  for (let i = 0; i <= end; i++) {
    const b = i < end && t.bridge[i];
    if (b && s0 < 0) s0 = i;
    if (!b && s0 >= 0) { spans.push(`${(s0 * t.ds).toFixed(0)}-${(i * t.ds).toFixed(0)} m (${((i - s0) * t.ds).toFixed(0)} m, deck max ${Math.max(...Array.from(t.y.slice(s0, i))).toFixed(1)} m, water ${naturalHeight(t.x[s0 + 1], t.z[s0 + 1]) < 0 ? 'yes' : 'no'})`); s0 = -1; }
  }
  console.log('decks:', spans.join('; '));
}
const which = process.argv[2] ?? 'both';
if (which !== 'sprint') { const t = new Track(laguna()); report(t, t.def.humps ?? []); }
if (which !== 'circuit') { const t = new Track(ponteLungo()); report(t, t.def.humps ?? []); }
