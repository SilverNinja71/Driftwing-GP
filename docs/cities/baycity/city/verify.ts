// CITY.md's check: both bay routes built with the repo's own Track (the lead's branch, read only),
// compared with Japan's two routes, and the shipped placements run through the contract's own checks.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx verify.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { clamp } from '/home/user/driftwing-gp/src/core/math.ts';
import { validateRamps, validateRings, rampFlightZones, resolveRings, rampSpots } from '/home/user/driftwing-gp/src/world/placements.ts';
import { ROUTES as REPO_ROUTES } from '/home/user/driftwing-gp/src/cities/index.ts';
import { foglineSprint, lanternCircuit } from '../scripts/bayRoutes.ts';
import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';

// ---- request 1 as an optional RouteDef field: the repo's computeHeights with two knobs (defaults = today's)
const original = (Track.prototype as any).computeHeights;
function knobs(on: boolean) {
  (Track.prototype as any).computeHeights = on ? function (this: any) {
    const n = this.n, def = this.def as RouteDef & { maxGrade?: number; heightWindow?: number };
    const minY = def.minY ?? 2.5;
    const src = Float32Array.from(this.y);
    const w = Math.round((def.heightWindow ?? 24) / this.ds);
    for (let i = 0; i < n; i++) {
      let sum = 0, cnt = 0;
      for (let k = -w; k <= w; k++) {
        if (!this.closed && (i + k < 0 || i + k >= n)) continue;
        const wt = 1 - Math.abs(k) / (w + 1);
        sum += src[this.idx(i + k)] * wt; cnt += wt;
      }
      this.y[i] = Math.max(minY, sum / cnt);
    }
    const maxStep = (def.maxGrade ?? 0.13) * this.ds;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) this.y[i] = clamp(this.y[i], this.y[i - 1] - maxStep, this.y[i - 1] + maxStep);
      for (let i = n - 2; i >= 0; i--) this.y[i] = clamp(this.y[i], this.y[i + 1] - maxStep, this.y[i + 1] + maxStep);
    }
    this.bridge = new Uint8Array(n);
    const bank = this.def.bridgeAbove ?? 7;
    for (let i = 0; i < n; i++) if (this.y[i] - this.def.land.height(this.x[i], this.z[i]) > bank) this.bridge[i] = 1;
    for (let i = 0; i < n; i++) {
      if (this.bridge[i]) continue;
      let l = -1, r = -1;
      for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i - k)]) { l = k; break; } }
      for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i + k)]) { r = k; break; } }
      if (l > 0 && r > 0) this.bridge[i] = 2;
    }
  } : original;
}

const POND = { x: -195.6, z: -80, rx: 40, rz: 31, level: 31 };
const land: any = {
  height: bayHeight, biome: bayBiome, trees: () => 0, noise: () => 0, seaLevel: 0,
  waters: [{ id: 'reservoir', kind: 'pond', level: POND.level, ellipses: [{ x: POND.x, z: POND.z, rx: POND.rx, rz: POND.rz }], colour: '#3e5c55', calm: 0.6 }],
  waterAt: (x: number, z: number) => (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1 ? POND.level : null),
  fine: () => false, ground: () => {},
};

const LEAP = (s: number) => ({ s, kind: 'kicker' as const, len: 11, h: 1.7, style: 'plate' as const });
function bay(build: () => any, id: string, ramps: any[], rings: any[]): RouteDef {
  const r = build();
  delete r.marks; delete r.turtle;
  return { ...r, id, city: 'baycity', land, ramps, rings, startWing: r.closed ? undefined : 1 };
}
const FOG_FALLBACK = () => bay(foglineSprint, 'baycity-fogline', [LEAP(3468)], [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }]);
const LAN_FALLBACK = () => bay(lanternCircuit, 'baycity-lantern', [LEAP(340)], [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }]);
const FOG_FINAL = () => bay(foglineSprint, 'baycity-fogline', [{ s: 2890, kind: 'crest' }, LEAP(3468)],
  [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]);
const LAN_FINAL = () => bay(lanternCircuit, 'baycity-lantern', [LEAP(340), { s: 2681, kind: 'crest' }],
  [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]);

const f1 = (v: number) => v.toFixed(1);
function stats(t: Track) {
  const i0 = t.closed ? 0 : t.startIndex, i1 = t.closed ? t.n - 1 : t.finishIndex;
  let minR = Infinity, minRs = 0, maxG = 0, maxGs = 0, wMin = Infinity, wMax = 0, time = 0, yMin = Infinity, yMax = -Infinity;
  for (let i = i0; i <= i1; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRs = t.sAt(i); }
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGs = t.sAt(i); }
    wMin = Math.min(wMin, 2 * t.halfW[i]); wMax = Math.max(wMax, 2 * t.halfW[i]);
    yMin = Math.min(yMin, t.y[i]); yMax = Math.max(yMax, t.y[i]);
    time += t.ds / Math.max(t.speed[i], 1);
  }
  const race = t.closed ? t.n * t.ds : t.sAt(t.finishIndex) - t.sAt(t.startIndex);
  const steep: string[] = [];
  let run = -1;
  for (let i = i0; i <= i1 + 1; i++) {
    const over = i <= i1 && Math.abs(t.grade[i]) > 0.10;
    if (over && run < 0) run = i;
    if (!over && run >= 0) { if ((i - run) * t.ds >= 10) steep.push(`${t.sAt(run)}-${t.sAt(i - 1)}`); run = -1; }
  }
  const bridges: string[] = [];
  run = -1;
  for (let i = 0; i <= t.n; i++) {
    const b = i < t.n && t.bridge[i] > 0;
    if (b && run < 0) run = i;
    if (!b && run >= 0) { bridges.push(`${t.sAt(run)}-${t.sAt(i - 1)}`); run = -1; }
  }
  return { race, minR, minRs, maxG, maxGs, wMin, wMax, time, yMin, yMax, steep, bridges };
}

function report(label: string, def: RouteDef, contract: boolean) {
  const t0 = performance.now();
  const t = new Track(def);
  const ms = performance.now() - t0;
  const s = stats(t);
  console.log(`  ${label.padEnd(26)} race ${f1(s.race)} m | min R ${f1(s.minR)} (s ${s.minRs}) | max grade ${(s.maxG * 100).toFixed(1)} % (s ${s.maxGs}) | width ${f1(s.wMin)}-${f1(s.wMax)} | y ${f1(s.yMin)}-${f1(s.yMax)} | AI-profile ${f1(s.time)} s | build ${ms.toFixed(0)} ms`);
  if (s.steep.length) console.log(`    over 10 %: ${s.steep.join(', ')}`);
  console.log(`    bridge spans: ${s.bridges.join(', ') || 'none'}`);
  t.gates.forEach((g, k) => console.log(`    gate ${k}: lip s ${t.sAt(g.launch)} land s ${t.sAt(g.land)} span ${f1(g.span)} apex ${f1(g.apex)} road round ${t.forward(g.launch, g.land) * t.ds} minSpeed ${g.minSpeed}`));
  if (!contract) return t;
  const probs = [...validateRamps(t), ...validateRings(t)];
  console.log(`    contract: ${probs.length ? 'FAIL\n      ' + probs.join('\n      ') : 'ramps ok, rings ok'}`);
  console.log(`    flight zones: ${rampFlightZones(def).map((z) => `${z.from}-${z.to}`).join(', ')}`);
  console.log(`    rings: ${resolveRings(t).map((p: any) => (p ? `(${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}) yaw ${p.yaw.toFixed(3)} r ${p.r}` : 'null')).join(' | ')}`);
  console.log(`    kicker spots (road s): ${rampSpots(t).map((r) => `${r.from}-${r.to}`).join(', ')}`);
  return t;
}

console.log('== Japan (the routes the game ships today), today\'s pipeline');
knobs(false);
for (const id of Object.keys(REPO_ROUTES)) report(id, REPO_ROUTES[id](), false);

console.log('\n== The bay city on today\'s pipeline (13 %, 24 m window), shipped fallback placements');
knobs(false);
report('baycity-fogline (today)', FOG_FALLBACK(), true);
report('baycity-lantern (today)', LAN_FALLBACK(), true);

console.log('\n== With request 1 (maxGrade 0.2, heightWindow 9), fallback placements');
knobs(true);
report('baycity-fogline (knobs)', FOG_FALLBACK(), true);
report('baycity-lantern (knobs)', LAN_FALLBACK(), true);

console.log('\n== With request 1, GAMEPLAY 2.1\'s final set (expected to fail today\'s rules 10b and 4: G-1, G-2)');
report('baycity-fogline (final)', FOG_FINAL(), true);
report('baycity-lantern (final)', LAN_FINAL(), true);
knobs(false);
