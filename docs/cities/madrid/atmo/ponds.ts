// Pond levels against the land (framework rule: level above the land at the centre, at or below it just outside)
import { madridHeight as H } from '../sim/madridTerrain';
type L = { x: number; z: number; rx: number; rz: number };
function inside(ls: L[], x: number, z: number, k = 1) { return ls.some(l => ((x - l.x) / (l.rx * k)) ** 2 + ((z - l.z) / (l.rz * k)) ** 2 < 1); }
function ring(name: string, ls: L[]) {
  let min = Infinity, max = -Infinity, cmin = Infinity, cmax = -Infinity;
  for (const l of ls) for (let a = 0; a < 360; a += 3) {
    const t = a * Math.PI / 180;
    for (const k of [1.04, 1.1, 1.2]) {
      const x = l.x + Math.cos(t) * l.rx * k, z = l.z + Math.sin(t) * l.rz * k;
      if (inside(ls, x, z, 1.0)) continue;
      const h = H(x, z); min = Math.min(min, h); max = Math.max(max, h);
    }
  }
  for (const l of ls) for (let i = 0; i < 50; i++) { const x = l.x + (Math.random() - 0.5) * l.rx, z = l.z + (Math.random() - 0.5) * l.rz; const h = H(x, z); cmin = Math.min(cmin, h); cmax = Math.max(cmax, h); }
  console.log(name, 'just outside min', min.toFixed(2), 'max', max.toFixed(2), '| inside', cmin.toFixed(2), '-', cmax.toFixed(2));
}
ring('diosa', [{ x: -48, z: 0, rx: 18, rz: 18 }]);
ring('alameda', [{ x: 455, z: -80, rx: 40, rz: 28 }, { x: 520, z: -80, rx: 45, rz: 30 }, { x: 585, z: -80, rx: 40, rz: 28 }]);
for (const z of [-4000, -2000, 0, 2000, 4000]) console.log('canal z', z, H(-1470, z).toFixed(2), 'bank', H(-1500, z).toFixed(2), H(-1440, z).toFixed(2));
console.log('temple pool', H(-950, -220).toFixed(2), H(-1010, -240).toFixed(2), H(-890, -200).toFixed(2));
