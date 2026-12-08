// P1's scratch script: writes GATE_LINES and ROOT_FINS into src/cities/amazon/places.ts as literals.
// Run from the repo root: npx tsx docs/cities/amazon/p1/gen-places.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { Track } from '../../../../src/world/track';
import { ROUTES } from '../../../../src/cities/amazon/routes';
import { amazonHeight, zoneAt } from '../../../../src/cities/amazon/terrain';
import { HOLLOW } from '../../../../src/cities/amazon/places';
import { mulberry32 } from '../../../../src/core/rng';

const sprint = new Track(ROUTES['amazon-canopy']());
const circuit = new Track(ROUTES['amazon-varzea']());
const r2 = (v: number) => Math.round(v * 100) / 100;
const f = (v: number) => String(r2(v));

// ---- gate lines
const lines: string[] = [];
const names: Record<string, string> = { 'amazon-canopy': 'the Leap', 'amazon-varzea': 'Lily Lagoon' };
for (const t of [sprint, circuit]) {
  t.gates.forEach((g, k) => {
    const lat = (g.side * (g.latIn + g.latOut)) / 2;
    lines.push(`  { route: '${t.def.id}', gate: ${k}, name: '${names[t.def.id]}', start: [${g.start.map(f).join(', ')}], target: [${g.target.map(f).join(', ')}], lat: ${f(lat)}, apex: ${f(g.apex)}, span: ${f(g.span)}, launchS: ${f(g.launch * t.ds)}, landS: ${f(g.land * t.ds)} },`);
  });
}

// ---- root fins: Buttress Alley, sprint s 250..624, both sides, 4 m beyond the corridor of both routes
/** smallest gap from a disc (x, z, r) to either route's corridor edge */
function gap(x: number, z: number, r: number) {
  let best = Infinity;
  for (const t of [sprint, circuit]) {
    const n = t.closed ? t.n : t.n - 1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % t.n;
      const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] + t.shoulder) - r;
      if (d < best) best = d;
    }
  }
  return best;
}
const discs = (x: number, z: number, yaw: number, len: number) => {
  const ux = Math.cos(yaw), uz = -Math.sin(yaw), n = Math.max(2, Math.round(len / 4) + 1), out: [number, number][] = [];
  for (let k = 0; k < n; k++) { const a = -len / 2 + (len * k) / (n - 1); out.push([x + ux * a, z + uz * a]); }
  return out;
};
const ok = (x: number, z: number, yaw: number, len: number, need = 4.6) =>
  discs(x, z, yaw, len).every(([px, pz]) => gap(px, pz, 1) >= need && amazonHeight(px, pz) > 0.9 && zoneAt(px, pz) !== 'river');

const rng = mulberry32(2611);
const fins: string[] = [];
let count = 0;
for (const side of [-1, 1] as const) {
  let s = 252 + (side > 0 ? 9 : 0);
  while (s < 622) {
    // keep the right bank at 595-628 free for the Hollow Jump's crowd spot
    if (side > 0 && s > 588 && s < 630) { s += 10; continue; }
    const i = Math.round(s / sprint.ds);
    const len = 8 + rng() * 8, h = 2 + rng() * 4;
    const yaw0 = Math.atan2(-sprint.tz[i], sprint.tx[i]) + (rng() - 0.5) * 0.25; // along the road (local +x along the road)
    let placed = false;
    for (let off = 0; off < 14 && !placed; off += 0.5) {
      const lat = side * (sprint.wallOffset(i) + 5 + rng() * 2 + off);
      const p = sprint.pointAt(i, lat);
      if (ok(p.x, p.z, yaw0, len)) {
        fins.push(`  { x: ${f(p.x)}, z: ${f(p.z)}, yaw: ${r2(yaw0)}, len: ${r2(len)}, h: ${r2(h)} },`);
        placed = true; count++;
      }
    }
    s += 15 + rng() * 7;
  }
}
// the Hollow's five butt flanges at its east mouth: two north, two south (radial, standing on the
// ground), one up the outer shell's top (on the shell, over the road: no ground discs)
const flanges: string[] = [];
for (const [dx, side] of [[2, -1], [6, -1], [3, 1], [7, 1]] as const) {
  const x = HOLLOW.x1 - dx, len = 8 + ((dx * 7) % 3), h = 6 + ((dx * 5) % 4);
  // radial: from the shell's foot (14.7 m) outward along z
  const zc = HOLLOW.z + side * (HOLLOW.outer + 1 + len / 2);
  const yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2; // local +x along +z (south) or -z (north)
  let zz = zc, tries = 0;
  while (!ok(x, zz, yaw, len) && tries++ < 20) zz += side;
  if (!ok(x, zz, yaw, len)) throw new Error(`flange at ${x}, ${zz} too close`);
  flanges.push(`  { x: ${f(x)}, z: ${f(zz)}, yaw: ${r2(yaw)}, len: ${len}, h: ${h}, flange: true },`);
}
flanges.push(`  { x: ${HOLLOW.x1 - 4}, z: ${HOLLOW.z}, yaw: 0, len: 9, h: 7, flange: true, onShell: true },`);
console.log(`fins ${count}, flanges ${flanges.length}`);

let src = readFileSync('src/cities/amazon/places.ts', 'utf8');
const put = (tag: string, rows: string[]) => {
  src = src.replace(new RegExp(`  // ${tag}_BEGIN[\\s\\S]*?  // ${tag}_END`), `  // ${tag}_BEGIN\n${rows.join('\n')}\n  // ${tag}_END`);
};
put('GATE_LINES', lines);
put('ROOT_FINS', [...fins, ...flanges]);
writeFileSync('src/cities/amazon/places.ts', src);
console.log(lines.join('\n'));
