// Sightlines over the terrain plus a canopy proxy (canopyTop: forest top heights, open over
// water, beaches and the gorge; cleared within 14 m of either road): from the eye to each target,
// report clear/blocked and the first blocker.
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight, canopyTop } from './src/world/amazon';
const tracks = [new Track(sprint()), new Track(circuit())];
// the road corridors, and the glide corridors over each wing gate (no trees under a glide)
const segDist = (x: number, z: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dz = b[2] - a[2]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t); };
const nearRoad = (x: number, z: number) => tracks.some((t) => { const i = t.nearestGlobal(x, z); if (i >= 0 && Math.hypot(t.x[i] - x, t.z[i] - z) < 14) return true; return t.gates.some((g) => segDist(x, z, g.start, g.target) < 14); });
function los(e: [number, number, number], p: [number, number, number]) {
  const d = Math.hypot(p[0] - e[0], p[2] - e[2]);
  const n = Math.ceil(d / 4);
  for (let k = 2; k < n - 2; k++) {
    const f = k / n, x = e[0] + (p[0] - e[0]) * f, z = e[2] + (p[2] - e[2]) * f, y = e[1] + (p[1] - e[1]) * f;
    const g = naturalHeight(x, z);
    if (g > y) return `blocked by ground at ${(f * d).toFixed(0)} m (${x.toFixed(0)},${z.toFixed(0)}) ground ${g.toFixed(0)} > ray ${y.toFixed(0)}`;
    if (f * d > 30 && Math.hypot(p[0] - x, p[2] - z) > 40) { const c = canopyTop(x, z); if (c > y && !nearRoad(x, z)) return `blocked by canopy at ${(f * d).toFixed(0)} m (${x.toFixed(0)},${z.toFixed(0)}) canopy ${c.toFixed(0)} > ray ${y.toFixed(0)}`; }
  }
  return 'CLEAR';
}
// extra eyes: in the air off the Temple Steps, over the gorge on the Leap, and on the boardwalk
const eyes2: [string, [number, number, number], [string, [number, number, number]][]][] = [
  ['Temple Steps arc apex (2716 m), in the air', [589, 47.8, -166], [['the river at the finish (1150,420,0)', [1150, 0.5, 420]], ['river island (1200,485)', [1200, 1, 485]], ['main river south of the start (300,0,700)', [300, 0.5, 700]], ['the far bank forest (900,1900 top 30)', [900, 30, 1900]]]],
  ['the Leap, mid-glide (150, 60, -430)', [150, 60, -430], [['falls top (150,-472,46)', [150, 46, -472]], ['Mother Tree top (78,-508,146)', [78, 146, -508]], ['Mother Tree crown (78,-508,125)', [78, 125, -508]], ['the main river (150,0,620)', [150, 0.5, 620]], ['Sun Terrace top (290,-345,63)', [290, 63, -345]], ['east tepui (520,-2900,380)', [520, 380, -2900]]]],
  ['Leap landing (2234 m)', [253, 54.7, -425], [['Sun Terrace top (290,-345,63)', [290, 63, -345]]]],
  ['boardwalk, lagoon lip (circuit 1301 m)', [-345, 4.0, 543], [['Lily Ring (-235,7.5,550)', [-235, 7.5, 550]], ['falls top (150,-472,46)', [150, 46, -472]], ['the main river (-235,0,700)', [-235, 0.5, 700]]]],
  ['over the lagoon, mid-glide (-235, 7.5, 543)', [-235, 7.5, 543], [['the main river through the lagoon mouth (-235,0,700)', [-235, 0.5, 700]], ['Lily Ring (-235,7.5,550)', [-235, 7.5, 550]], ['falls top (150,-472,46)', [150, 46, -472]]]],
  ['finish line (3840 m)', [1296, 4.6, 365], [['river island (1200,485)', [1200, 1, 485]], ['the far bank forest (1300,1700 top 30)', [1300, 30, 1700]], ['escarpment rim above the Lianas (1000,-260,60)', [1000, 60, -260]]]],
];
for (const [name, e, list] of eyes2) {
  console.log(`${name} at (${e[0].toFixed(0)}, ${e[2].toFixed(0)}), eye y ${e[1].toFixed(1)}:`);
  for (const [k, p] of list) console.log(`   -> ${k.padEnd(46)} ${los(e, p)}`);
}
