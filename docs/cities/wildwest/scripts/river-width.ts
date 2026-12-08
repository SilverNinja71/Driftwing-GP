// Width of the river (ground under the water level) and of the slot at the rim, across Sundown Gorge.
import { naturalHeight, gorgeAt, gorgeCentreX } from './wwTerrain';
for (const z of [-1500, -1000, -800, -670, -600, -560, -510, -380, -40, 380, 1000]) {
  const cx = gorgeCentreX(z), g = gorgeAt(cx, z)!;
  let wet = 0, x0 = 0, x1 = 0, lo = Infinity;
  for (let x = cx - 150; x <= cx + 150; x += 0.25) {
    const h = naturalHeight(x, z);
    lo = Math.min(lo, h);
    if (h < g.water) { wet += 0.25; if (!x0) x0 = x; x1 = x; }
  }
  // rim: where the ground first comes within 3 m of the bench on each side
  const rimE = naturalHeight(cx + 120, z), rimW = naturalHeight(cx - 120, z);
  let e = cx, w = cx;
  while (naturalHeight(e, z) < rimE - 3 && e < cx + 140) e += 0.5;
  while (naturalHeight(w, z) < rimW - 3 && w > cx - 140) w -= 0.5;
  console.log(`z ${String(z).padStart(5)}: water ${g.water.toFixed(1)} m, river ${wet.toFixed(1)} m wide (x ${x0.toFixed(0)}..${x1.toFixed(0)}), bed ${lo.toFixed(1)} m; rim to rim ${(e - w).toFixed(0)} m, rims ${rimW.toFixed(0)} / ${rimE.toFixed(0)} m, depth ${(Math.min(rimW, rimE) - g.water).toFixed(0)} m`);
}
