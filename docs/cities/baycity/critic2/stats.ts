// Critic (resumed run): route statistics on the real Track for Japan's two routes and both bay routes
// (bay built by ../critic/bay.ts: routes.json points, CITY.md 5.1/5.2 fields, E1 emulated).
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { ROUTES as REPO } from '/home/user/driftwing-gp/src/cities/index.ts';
import { engineFields, fogline, lantern } from '../critic/bay.ts';

function stats(label: string, t: Track) {
  const n = t.n, ds = t.ds;
  const race = t.closed ? t.length : (t.sAt(t.finishIndex) - t.sAt(t.startIndex));
  let minR = Infinity, minRs = 0, maxG = 0, maxGs = 0, maxDown = 0, maxUp = 0;
  const radii = { r20: 0, r25: 0, r30: 0, r40: 0 };
  let crestK = 0, crestS = 0;
  const end = t.closed ? n : t.raceEnd;
  const beg = t.closed ? 0 : t.startIndex;
  for (let i = beg; i < end; i++) {
    const k = Math.abs(t.curv[i]);
    const R = k > 1e-6 ? 1 / k : Infinity;
    if (R < minR) { minR = R; minRs = t.sAt(i); }
    if (R < 20) radii.r20 += ds; if (R < 25) radii.r25 += ds; if (R < 30) radii.r30 += ds; if (R < 40) radii.r40 += ds;
    const g = t.grade[i];
    if (Math.abs(g) > maxG) { maxG = Math.abs(g); maxGs = t.sAt(i); }
    maxDown = Math.min(maxDown, g); maxUp = Math.max(maxUp, g);
    const a = t.idx(i - 2), b = t.idx(i + 2);
    const kv = (t.grade[a] - t.grade[b]) / (4 * ds); // convex crest curvature (1/m)
    if (kv > crestK) { crestK = kv; crestS = t.sAt(i); }
  }
  let hwMin = Infinity, hwMax = 0;
  for (let i = beg; i < end; i++) { hwMin = Math.min(hwMin, t.halfW[i]); hwMax = Math.max(hwMax, t.halfW[i]); }
  // metres of road steeper than 10 %, 13 %, 16 %
  let g10 = 0, g13 = 0, g16 = 0;
  for (let i = beg; i < end; i++) { const g = Math.abs(t.grade[i]); if (g > 0.10) g10 += ds; if (g > 0.13) g13 += ds; if (g > 0.16) g16 += ds; }
  console.log(`${label}: race ${race.toFixed(0)} m; width ${t.def.width}; halfW ${hwMin.toFixed(2)}-${hwMax.toFixed(2)}; min R ${minR.toFixed(1)} m (s ${minRs.toFixed(0)}); road with R<20/25/30/40: ${radii.r20}/${radii.r25}/${radii.r30}/${radii.r40} m`);
  console.log(`   steepest ${(maxG * 100).toFixed(1)} % (s ${maxGs.toFixed(0)}), up ${(maxUp * 100).toFixed(1)} %, down ${(maxDown * 100).toFixed(1)} %; road over 10/13/16 %: ${g10}/${g13}/${g16} m; sharpest crest R ${(1 / crestK).toFixed(0)} m (s ${crestS.toFixed(0)}, throws above ${Math.sqrt(9.81 / crestK).toFixed(1)} m/s)`);
  console.log(`   gates: ${t.gates.map((g) => `lip ${t.sAt(g.launch).toFixed(0)} span ${g.span.toFixed(1)} apex ${g.apex.toFixed(1)} minSpeed ${g.minSpeed}`).join('; ')}`);
}

engineFields(false);
for (const id of Object.keys(REPO)) stats(id, new Track(REPO[id]()));
engineFields(true);
stats('baycity-fogline', new Track(fogline()));
stats('baycity-lantern', new Track(lantern()));
engineFields(false);
