// The critic's builder: both bay routes exactly as CITY.md section 5 writes them (points from routes.json,
// which wins over scripts/bayRoutes.ts), with the engine fields E1 (maxGrade, heightWindow) and E3
// (gradeBrake) emulated by patching the repo's Track (read only; nothing in the repo is changed).
// dressedSpans (E2) is already in the engine. Used by sim.ts, scenery.ts and checks.ts in this folder.
import { readFileSync } from 'node:fs';
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { clamp } from '/home/user/driftwing-gp/src/core/math.ts';
import { humpParts, humpProfile } from '/home/user/driftwing-gp/src/world/humps.ts';
import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';

const JSON_ROUTES = JSON.parse(readFileSync(new URL('../routes.json', import.meta.url), 'utf8')) as any[];

const origHeights = (Track.prototype as any).computeHeights;
const origLine = (Track.prototype as any).computeRacingLine;

/** E1: the repo's computeHeights (humps included) with the window and the grade limit as fields. */
function heightsE1(this: any) {
  const n = this.n, def = this.def;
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
  for (const h of def.humps ?? []) {
    const i0 = this.nearestGlobal(h.at[0], h.at[1]);
    const hw = Math.ceil(humpParts(h).half / this.ds);
    for (let k = -hw; k <= hw; k++) {
      const i = i0 + k;
      if (!this.closed && (i < 0 || i >= n)) continue;
      this.y[this.idx(i)] += humpProfile(Math.abs(k * this.ds), h);
    }
  }
  this.bridge = new Uint8Array(n);
  const bank = def.bridgeAbove ?? 7;
  for (let i = 0; i < n; i++) if (this.y[i] - def.land.height(this.x[i], this.z[i]) > bank) this.bridge[i] = 1;
  for (let i = 0; i < n; i++) {
    if (this.bridge[i]) continue;
    let l = -1, r = -1;
    for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i - k)]) { l = k; break; } }
    for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i + k)]) { r = k; break; } }
    if (l > 0 && r > 0) this.bridge[i] = 2;
  }
}

/** E3: the repo's computeRacingLine with the backward pass braking less on a downhill. */
function lineE3(this: any) {
  const n = this.n;
  const off = new Float32Array(n);
  const px = new Float32Array(n), pz = new Float32Array(n);
  for (let it = 0; it < 220; it++) {
    for (let i = 0; i < n; i++) { px[i] = this.x[i] + this.rx[i] * off[i]; pz[i] = this.z[i] + this.rz[i] * off[i]; }
    for (let i = 0; i < n; i++) {
      if (!this.closed && (i < 2 || i > n - 3)) continue;
      const a = this.idx(i - 2), b = this.idx(i + 2);
      const mx = (px[a] + px[b]) / 2 - px[i], mz = (pz[a] + pz[b]) / 2 - pz[i];
      const d = mx * this.rx[i] + mz * this.rz[i];
      const lim = this.halfW[i] - 2.2;
      off[i] = clamp(off[i] + d * 0.5, -lim, lim);
    }
  }
  this.lineOff = off;
  const k = new Float32Array(n);
  for (let i = 0; i < n; i++) { px[i] = this.x[i] + this.rx[i] * off[i]; pz[i] = this.z[i] + this.rz[i] * off[i]; }
  for (let i = 0; i < n; i++) {
    const a = this.idx(i - 3), b = this.idx(i + 3);
    const ax = px[i] - px[a], az = pz[i] - pz[a];
    const bx = px[b] - px[i], bz = pz[b] - pz[i];
    const cross = ax * bz - az * bx;
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(px[b] - px[a], pz[b] - pz[a]);
    k[i] = la * lb * lc > 1e-6 ? (2 * cross) / (la * lb * lc) : 0;
  }
  const g = 9.81, mu = 1.05;
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.min(95, Math.sqrt((mu * g) / Math.max(Math.abs(k[i]), 1e-4)));
  const brake = 9.5, accel = 6;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 2 + (this.closed ? 1 : 0); i >= 0; i--) {
      const nxt = this.idx(i + 1);
      const b = this.def.gradeBrake ? Math.max(6, brake - g * Math.max(0, -this.grade[i])) : brake;
      v[i] = Math.min(v[i], Math.sqrt(v[nxt] * v[nxt] + 2 * b * this.ds));
    }
    for (let i = 1; i < n + (this.closed ? 1 : 0); i++) {
      const cur = this.idx(i), prv = this.idx(i - 1);
      v[cur] = Math.min(v[cur], Math.sqrt(v[prv] * v[prv] + 2 * accel * this.ds));
    }
  }
  this.speed = v;
  this.lineCurv = k;
  const hd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = this.idx(i - 1), b = this.idx(i + 1);
    hd[i] = Math.atan2(px[b] - px[a], pz[b] - pz[a]);
  }
  this.lineHeading = hd;
}

/** Switch the emulated engine fields on (the city's build) or off (today's engine). */
export function engineFields(on: boolean) {
  (Track.prototype as any).computeHeights = on ? heightsE1 : origHeights;
  (Track.prototype as any).computeRacingLine = on ? lineE3 : origLine;
}

const POND = { x: -195.6, z: -80, rx: 40, rz: 31, level: 31 };
export const land: any = {
  height: bayHeight, biome: bayBiome, trees: () => 0, noise: () => 0, seaLevel: 0,
  waters: [{ id: 'reservoir', kind: 'pond', level: POND.level, ellipses: [{ x: POND.x, z: POND.z, rx: POND.rx, rz: POND.rz }], colour: '#3e5c55', calm: 0.6 }],
  waterAt: (x: number, z: number) => (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1 ? POND.level : null),
  fine: () => false, ground: () => {},
};

const pts = (id: string) => JSON_ROUTES.find((r) => r.id === id).points.map((p: any) => ({ x: p.x, z: p.z, y: p.y }));
const LEAP = (s: number) => ({ s, kind: 'kicker' as const, len: 11, h: 1.7, style: 'plate' as const });

/** CITY.md 5.1, with PLACEMENTS (or PLACEMENTS_FINAL) and any override. */
export function fogline(over: Partial<RouteDef> & Record<string, any> = {}, final = false): RouteDef {
  return {
    id: 'baycity-fogline', name: 'Fogline Run', city: 'baycity', land,
    area: 'bay', theme: 'strait', closed: false, points: pts('baycity-fogline'),
    width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
    maxGrade: 0.2, heightWindow: 9,
    dressedSpans: [
      { from: 857, to: 1897, dress: 'suspension-bridge' },
      { from: 3305, to: 3321, dress: 'canal-bascule' },
      { from: 3457, to: 3479, dress: 'slip-bascule' },
    ],
    startWing: 1,
    wingGates: [
      { launch: [-1191.5, -1940], land: [-1418.4, -1940], minSpeed: 18 },
      { launch: [-1438.5, -500], land: [-1211.6, -500] },
    ],
    barrierZones: [
      { from: 0, to: 60, kind: 'none' }, { from: 60, to: 554.7, kind: 'wood' }, { from: 554.7, to: 857.4, kind: 'stone' },
      { from: 857.4, to: 1897.4, kind: 'guardrail' }, { from: 1897.4, to: 2225.7, kind: 'stone' }, { from: 2225.7, to: 2559.2, kind: 'wood' },
      { from: 2559.2, to: 3287.3, kind: 'stone' }, { from: 3287.3, to: 3492.3, kind: 'guardrail' }, { from: 3492.3, to: 4157.3, kind: 'none' },
    ],
    driftZones: [{ from: 544.7, to: 744.7, name: 'Fogline Bend' }, { from: 1937.4, to: 2137.4, name: 'Anchorage Corner' }],
    runoff: { stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] },
    closure: { style: 'trestle', extras: ['blocks'] },
    ramps: final ? [{ s: 2890, kind: 'crest' }, LEAP(3468)] : [LEAP(3468)],
    rings: final ? [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }] : [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }],
    ...over,
  } as RouteDef;
}

/** CITY.md 5.2, with PLACEMENTS (or PLACEMENTS_FINAL) and any override. */
export function lantern(over: Partial<RouteDef> & Record<string, any> = {}, final = false): RouteDef {
  return {
    id: 'baycity-lantern', name: 'Lantern Hill Circuit', city: 'baycity', land,
    area: 'bay', theme: 'hills', closed: true, points: pts('baycity-lantern'),
    width: 11.5, barrier: 'concrete', checkpointSpacing: final ? 310 : 300, minY: 4.5,
    maxGrade: 0.2, heightWindow: 9, gradeBrake: true,
    dressedSpans: [{ from: 329, to: 351, dress: 'slip-bascule' }, { from: 487, to: 503, dress: 'canal-bascule' }],
    wingGates: [{ launch: [-304, -80], land: [-77.2, -80] }],
    barrierZones: [
      { from: 0, to: 300, kind: 'none' }, { from: 300, to: 520, kind: 'guardrail' }, { from: 520, to: 805.6, kind: 'stone' },
      { from: 805.6, to: 1347.6, kind: 'wood' }, { from: 1347.6, to: 1791.1, kind: 'stone' }, { from: 1791.1, to: 2192.3, kind: 'none' },
      { from: 2192.3, to: 2590.4, kind: 'stone' }, { from: 2590.4, to: 2918.2, kind: 'concrete' }, { from: 2918.2, to: 3222.4, kind: 'none' },
    ],
    driftZones: [{ from: 970.6, to: 1347.6, name: 'Lagoon Sweep' }, { from: 2192.3, to: 2600.4, name: 'Hydrangea Bends' }],
    ramps: final ? [LEAP(340), { s: 2681, kind: 'crest' }] : [LEAP(340)],
    rings: final ? [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }] : [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }],
    ...over,
  } as RouteDef;
}

export { Track };
