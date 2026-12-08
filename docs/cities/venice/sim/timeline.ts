// Time to key points on lap 1 from a standing start, using a simple car model (the mid car: 1480 kg,
// 330 kW, drag 0.78, accel capped by grip 1.0 g) limited by the route's speed profile (corners).
import { Track } from './track';
import { laguna, ponteLungo } from './vroutes';
for (const t of [new Track(laguna()), new Track(ponteLungo())]) {
  const m = 1480, P = 330000, cd = 0.78, from = t.closed ? 0 : t.startIndex;
  // forward pass with car acceleration, backward pass already in t.speed (braking)
  const n = t.closed ? t.n : t.finishIndex + 1;
  const v = new Float64Array(n + 1); v[from] = 0.5;
  for (let i = from; i < n; i++) {
    const a = Math.min(9.81, (Math.min(P / Math.max(v[i], 1), m * 9.81 * 1.0) - cd * v[i] * v[i]) / m) - 9.81 * t.grade[i];
    v[i + 1] = Math.min(t.speed[(i + 1) % t.n], Math.sqrt(Math.max(1, v[i] * v[i] + 2 * a * t.ds)));
  }
  let time = 0; const marks: string[] = [];
  const step = t.closed ? 100 : 200;
  for (let i = from; i < n; i++) {
    time += t.ds / Math.max(1, (v[i] + v[i + 1]) / 2);
    const s = (i - from) * t.ds;
    if (Math.floor(s / step) !== Math.floor((s + t.ds) / step)) marks.push(`${Math.round(s + t.ds)} m ${time.toFixed(1)} s ${(v[i + 1] * 3.6).toFixed(0)} km/h`);
  }
  console.log(`${t.def.id}: lap 1 / race from a standing start ${time.toFixed(1)} s`);
  console.log(marks.join(' | '));
}
