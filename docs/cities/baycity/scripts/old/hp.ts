import { Turtle } from './bayRoutes.ts';
for (const [r2, r1, t1] of [[18, 40, 20], [16, 40, 20], [16, 36, 25], [15, 36, 25], [17, 45, 20]]) {
  const t = new Turtle(0, 0, 0);
  t.turn(r1, -t1, 2).turn(r2, -(180 - 2 * t1), 2).turn(r1, -t1, 2);
  const q = new Turtle(0, 0, Math.PI); // heading west, right quarter turn to north
  q.turn(r1, t1, 2).turn(r2, 90 - t1, 2);
  console.log(`R${r2} with R${r1}x${t1}deg: hairpin end (${t.x.toFixed(2)}, ${t.z.toFixed(2)}) len ${t.len.toFixed(1)}; quarter: dx ${q.x.toFixed(1)} dz ${q.z.toFixed(1)} len ${q.len.toFixed(1)}`);
}
