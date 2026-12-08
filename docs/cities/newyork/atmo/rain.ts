// Budget estimates for the rain streaks, splashes and steam: how many instances per preset, what they
// cost in triangles and in pixels (overdraw) at 1920x1080 with the chase camera's 60 deg vertical FOV.
const W = 1920, H = 1080, FOV = (60 * Math.PI) / 180, PX_PER_M_AT_1M = H / (2 * Math.tan(FOV / 2));
let seed = 3; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const presets = { Low: { rain: 1000, splash: 0, steamE: 1, steamP: 16 }, Medium: { rain: 2400, splash: 0, steamE: 12, steamP: 12 }, High: { rain: 4000, splash: 300, steamE: 14, steamP: 16 }, Ultra: { rain: 6000, splash: 500, steamE: 14, steamP: 20 } };
// rain box 60 x 36 x 60 m centred 15 m ahead of the camera; streak width 0.02 m but at least 1.2 px, length from the
// drop's speed relative to the camera x 1/45 s, clamped 0.25-1.6 m; faded in over 0.5-2 m and out over 25-35 m
for (const [q, p] of Object.entries(presets)) {
  for (const speed of [0, 30, 70]) {
    let px = 0, vis = 0;
    for (let k = 0; k < p.rain; k++) {
      const x = (rnd() - 0.5) * 60, y = (rnd() - 0.5) * 36, z = 15 + (rnd() - 0.5) * 60; // camera at origin, looking +z
      if (z < 0.5) continue;
      const d = Math.hypot(x, y, z);
      if (Math.abs(x / z) > Math.tan(FOV / 2) * (W / H) || Math.abs(y / z) > Math.tan(FOV / 2)) continue;
      const fade = Math.min(1, (d - 0.5) / 1.5) * Math.max(0, Math.min(1, (35 - d) / 10));
      if (fade <= 0) continue;
      const rel = Math.hypot(7.5, speed), len = Math.max(0.25, Math.min(1.6, rel / 45));
      const s = PX_PER_M_AT_1M / z; // px per metre at that depth
      px += Math.max(1.2, 0.02 * s) * len * s * fade; vis++;
    }
    console.log(`${q.padEnd(6)} rain ${String(p.rain).padStart(4)} drops (${p.rain * 2} tris): ${vis} on screen at ${speed} m/s, ${(px / 1000).toFixed(0)}k px drawn = ${(100 * px / (W * H)).toFixed(1)} % of the frame`);
  }
}
// steam: driving past an emitter 2.5 m off the lane at 20 m/s; puffs rise 1.2 m/s from 0.8 m to 4.5 m across over 3.5 s,
// alpha 0.35 (1 - age), near fade 0.6-3.5 m. Worst frame = the sum of puff areas x alpha / frame area.
for (const [q, p] of Object.entries(presets)) {
  let worst = 0;
  for (let cz = -30; cz <= 2; cz += 0.5) {
    let a = 0;
    for (let k = 0; k < p.steamP; k++) {
      const age = (k + 0.5) / p.steamP, size = 0.8 + 3.7 * age, y = 0.3 + 1.2 * 3.5 * age, x = 2.5 + 0.8 * 3.5 * age; // drifts with the wind
      const dz = 0 - cz, d = Math.hypot(x, y - 1.6, dz);
      if (dz < 0.3) continue;
      const fade = Math.min(1, Math.max(0, (d - size * 0.5 - 0.6) / 2.9));
      const r = (size / 2) * (PX_PER_M_AT_1M / dz);
      a += Math.min(W * H, Math.PI * r * r) * 0.35 * (1 - age) * fade;
    }
    worst = Math.max(worst, a);
  }
  console.log(`${q.padEnd(6)} steam ${p.steamE} emitters x ${p.steamP} puffs = ${p.steamE * p.steamP} puffs (${p.steamE * p.steamP * 2} tris); passing one plume: worst ${(worst / (W * H)).toFixed(2)} frame-areas of alpha-weighted overdraw`);
}
