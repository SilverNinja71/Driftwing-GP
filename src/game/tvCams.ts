// Trackside TV cameras for replays. Spots stand just beyond the barrier (mostly on the outside of
// corners, some high on a bank), and each one knows which stretch of road it can see: a line from
// the camera to a car on the racing line must clear the terrain, the trees, the rocks and the
// landmarks. Spots are worked out a few at a time between frames, so a replay never stalls.
// Pure TypeScript (tests run it in Node).

import type { Track } from '../world/track';
import { hash2 } from '../core/rng';

/** Something a camera can't see through: a vertical band (y0..y1 above sea level) of radius r. */
export interface Blocker { x: number; z: number; r: number; y0: number; y1: number; stamp: number }

const CELL = 12;
const key = (gx: number, gz: number) => (gx * 73856093) ^ (gz * 19349663);

export class Blockers {
  private grid = new Map<number, Blocker[]>();
  private stamp = 0;
  count = 0;

  add(x: number, z: number, r: number, y0: number, y1: number) {
    const b: Blocker = { x, z, r, y0, y1, stamp: 0 };
    const gx0 = Math.floor((x - r) / CELL), gx1 = Math.floor((x + r) / CELL);
    const gz0 = Math.floor((z - r) / CELL), gz1 = Math.floor((z + r) / CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const k = key(gx, gz);
      let list = this.grid.get(k);
      if (!list) this.grid.set(k, (list = []));
      list.push(b);
    }
    this.count++;
  }

  /** Does anything stand across the segment a→b? */
  blocks(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const s = ++this.stamp;
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const steps = Math.max(1, Math.ceil(Math.sqrt(len2) / (CELL * 0.5)));
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const gx = Math.floor((ax + dx * u) / CELL), gz = Math.floor((az + dz * u) / CELL);
      // the cells beside the line too: a tree's band can reach across a cell edge
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const list = this.grid.get(key(gx + ox, gz + oz));
        if (!list) continue;
        for (const b of list) {
          if (b.stamp === s) continue;
          b.stamp = s;
          // closest point of the segment to the blocker's axis
          const t = len2 > 0 ? Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.z - az) * dz) / len2)) : 0;
          const px = ax + dx * t - b.x, pz = az + dz * t - b.z;
          if (px * px + pz * pz > b.r * b.r) continue;
          const y = ay + (by - ay) * t;
          if (y > b.y0 && y < b.y1) return true;
        }
      }
    }
    return false;
  }

  /** Is a point inside (or within pad of) a blocker? */
  inside(x: number, y: number, z: number, pad: number) {
    const list = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return false;
    for (const b of list) {
      const r = b.r + pad;
      if ((b.x - x) ** 2 + (b.z - z) ** 2 < r * r && y > b.y0 - pad && y < b.y1 + pad) return true;
    }
    return false;
  }
}

export interface SceneryLike { kind: string; x: number; y: number; z: number; scale: number; stretch: number; far: boolean }
export interface PropLike {
  x: number; y: number; z: number; radius: number; height: number; water: boolean;
  /** a prop that spans the road (a gate, a lantern string): only its two posts block a camera */
  rot?: number; arch?: { half: number; post: number };
}

/** A shape given as it stands: a circle of radius r from height y0 to y1. */
export interface BandLike { x: number; z: number; r: number; y0: number; y1: number }

/** Everything near the road a camera could be blocked by: trees, rocks, landmarks, and extra
 * shapes such as the checkpoint flags. `bands` gives each scenery kind's shape as rings
 * [radius, bottom, top] at scale 1 (the city's kit). */
export function buildBlockers(scenery: SceneryLike[], props: PropLike[], extra: BandLike[] = [], bands: Record<string, [number, number, number][]> = {}) {
  const b = new Blockers();
  for (const it of scenery) {
    if (it.far) continue;
    for (const [r, y0, y1] of bands[it.kind] ?? []) b.add(it.x, it.z, r * it.scale, it.y + y0 * it.scale * it.stretch, it.y + y1 * it.scale * it.stretch);
  }
  for (const p of props) {
    if (p.arch) {
      // the span's local +x runs along (cos rot, -sin rot): a post at each end, the road open between
      const ux = Math.cos(p.rot ?? 0), uz = -Math.sin(p.rot ?? 0);
      for (const side of [-1, 1]) b.add(p.x + ux * p.arch.half * side, p.z + uz * p.arch.half * side, p.arch.post, p.y - 0.5, p.y + p.height);
    } else if (!p.water) b.add(p.x, p.z, p.radius * 0.85, p.y - 0.5, p.y + p.height);
  }
  for (const e of extra) b.add(e.x, e.z, e.r, e.y0, e.y1);
  return b;
}

/** A trackside camera and the stretch of road it sees (in samples before and after `at`). */
export interface TvSpot {
  x: number; y: number; z: number;
  /** the road sample it stands beside */
  at: number;
  /** samples of road visible before and after `at` */
  back: number;
  fwd: number;
  high: boolean;
}

/** Height (above the road) of a car's middle: where cameras aim. */
const AIM = 0.75;
/** Metres between terrain checks along a line of sight. */
const LOS_STEP = 4;
const COVER_STEP = 3; // samples between coverage checks
const MAX_BACK = 78; // samples (156 m)
const MAX_FWD = 36; // samples (72 m)
const MAX_RANGE = 165;

/** Can a camera at (ax, ay, az) beside sample ia see the point (bx, by, bz) at sample ib? */
export function lineOfSight(track: Track, blockers: Blockers | null, ax: number, ay: number, az: number, ia: number, bx: number, by: number, bz: number, ib: number) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.floor(len / LOS_STEP));
  const span = track.delta(ia, ib);
  let hint = ia;
  for (let k = 1; k < steps; k++) {
    const u = k / steps;
    // the last couple of metres are the road the car sits on
    if (len * (1 - u) < 2.5) break;
    const x = ax + dx * u, z = az + dz * u;
    hint = track.nearestLocal(x, z, track.idx(Math.round(ia + span * u)), 6);
    if (track.terrainHeight(x, z, hint) > ay + dy * u - 0.05) return false;
  }
  return !blockers || !blockers.blocks(ax, ay, az, bx, by, bz);
}

/** Where a car on the racing line at sample j is aimed at. */
function aimPoint(track: Track, j: number) {
  const off = track.lineOff[j] ?? 0;
  return [track.x[j] + track.rx[j] * off, track.y[j] + AIM, track.z[j] + track.rz[j] * off] as const;
}

/** How much road a camera position sees around sample at. */
export function coverage(track: Track, blockers: Blockers | null, x: number, y: number, z: number, at: number) {
  const walk = (dir: 1 | -1, max: number) => {
    let seen = 0;
    for (let k = COVER_STEP; k <= max; k += COVER_STEP) {
      const raw = at + dir * k;
      if (!track.closed && (raw < 0 || raw >= track.n)) break;
      const j = track.idx(raw);
      const [px, py, pz] = aimPoint(track, j);
      if (Math.hypot(px - x, pz - z) > MAX_RANGE) break;
      if (!lineOfSight(track, blockers, x, y, z, at, px, py, pz, j)) break;
      seen = k;
    }
    return seen;
  };
  return { back: walk(-1, MAX_BACK), fwd: walk(1, MAX_FWD) };
}

interface Candidate { side: 1 | -1; off: number; h: number; high: boolean }

/** Works out the spots a few at a time. Spots near where the replay is get done first. */
export class TvPlanner {
  readonly step: number;
  readonly buckets: number;
  private readonly raceN: number;
  /** per bucket: undefined = not worked out yet, null = no good spot there */
  readonly spots: (TvSpot | null | undefined)[];
  private queue: number[] = [];
  private pending = new Map<number, { at: number; cands: Candidate[]; best: TvSpot | null; score: number }>();
  /** candidates tried (for tests and the debug overlay) */
  tried = 0;

  constructor(readonly track: Track, readonly blockers: Blockers | null, spacing = 84) {
    this.step = Math.max(10, Math.round(spacing / track.ds));
    // an open route's run-off (past raceEnd) gets buckets of its own after the race's, whose
    // places and seeds stay as they were without it
    this.raceN = track.raceEnd + 1;
    this.buckets = Math.max(1, Math.floor(this.raceN / this.step), Math.floor(track.n / this.step));
    this.spots = new Array(this.buckets).fill(undefined);
    for (let b = 0; b < this.buckets; b++) this.queue.push(b);
  }

  get done() {
    return this.queue.length === 0 && this.pending.size === 0;
  }

  /** buckets that cover the race itself, before the run-off's */
  private get raceBuckets() {
    return Math.max(1, Math.floor(this.raceN / this.step));
  }

  bucketOf(i: number) {
    const j = this.track.idx(i);
    // the race's samples keep the buckets they had before the run-off: the last ones to the line
    // stay in the race's last bucket, as they did when the road ended there
    const last = j < this.raceN ? this.raceBuckets - 1 : this.buckets - 1;
    return Math.min(last, Math.max(0, Math.floor(j / this.step)));
  }

  /** Do the buckets ahead of sample i first. */
  prioritize(i: number) {
    const b0 = this.bucketOf(i);
    const want: number[] = [];
    for (let k = -1; k <= 4; k++) {
      const b = this.track.closed ? ((b0 + k) % this.buckets + this.buckets) % this.buckets : b0 + k;
      if (b >= 0 && b < this.buckets && this.spots[b] === undefined) want.push(b);
    }
    if (!want.length) return;
    this.queue = [...want, ...this.queue.filter((b) => !want.includes(b))];
  }

  /** Work for about budgetMs (at least one candidate). Returns true when everything is done. */
  work(budgetMs: number, now: () => number = () => performance.now()) {
    const t0 = now();
    let first = true;
    while (!this.done && (first || now() - t0 < budgetMs)) {
      first = false;
      const b = this.queue[0];
      let job = this.pending.get(b);
      if (!job) {
        job = this.startBucket(b);
        this.pending.set(b, job);
      }
      const c = job.cands.shift();
      if (c) {
        this.tried++;
        const spot = this.tryCandidate(job.at, c);
        if (spot) {
          const score = spot.back + spot.fwd * 0.6 + (spot.high ? 6 : 0);
          if (score > job.score) { job.best = spot; job.score = score; }
          // good enough: no need to try the rest
          if (spot.back >= 45 && spot.fwd >= 12) job.cands.length = 0;
        }
      }
      if (!job.cands.length) {
        this.spots[b] = job.best;
        this.pending.delete(b);
        this.queue.shift();
      }
    }
    return this.done;
  }

  /** Work out everything now (tests, tools). */
  finish() {
    while (!this.work(1e9)) { /* keep going */ }
  }

  private startBucket(b: number) {
    const t = this.track;
    const h = (k: number) => hash2(b * 7 + k, this.raceN);
    // jitter the spot along the road so cameras don't stand at even intervals
    let at = t.idx(b * this.step + Math.round((h(1) - 0.5) * this.step * 0.5));
    // a run-off bucket's camera stands on the run-off, past the line
    if (b >= this.raceBuckets) at = Math.max(at, this.raceN);
    let curv = 0;
    for (let k = -15; k <= 15; k++) curv += t.curv[t.idx(at + k)];
    curv /= 31;
    const outside: 1 | -1 = Math.abs(curv) > 0.0015 ? (curv > 0 ? -1 : 1) : (b % 2 ? 1 : -1);
    const inside = (-outside) as 1 | -1;
    const highFirst = h(2) < 0.22;
    const low: Candidate[] = [
      { side: outside, off: 3.2, h: 2.2, high: false },
      { side: outside, off: 7, h: 3.6, high: false },
      { side: inside, off: 3.2, h: 2.2, high: false },
    ];
    const high: Candidate[] = [
      { side: outside, off: 9, h: 9, high: true },
      { side: inside, off: 8, h: 7, high: true },
    ];
    // last of all, where the road is walled in (house fronts, a bamboo grove): a crane above the wall
    const crane: Candidate = { side: outside, off: 3.2, h: 17, high: true };
    return { at, cands: [...(highFirst ? [...high, ...low] : [...low, ...high]), crane], best: null as TvSpot | null, score: -Infinity };
  }

  private tryCandidate(at: number, c: Candidate): TvSpot | null {
    const t = this.track;
    const lat = c.side * (t.halfW[at] + t.shoulder + c.off);
    const x = t.x[at] + t.rx[at] * lat, z = t.z[at] + t.rz[at] * lat;
    // the ground as the road around the spot sees it: the terrain under a camera is carved by the road
    // sample it is read from, and on a climbing or curling stretch (a run-off) the planning sample
    // alone can read it a metre or more low, leaving the camera at the grass
    // (a reading over 6 m higher is a cave's roof or the hill over a tunnel, not the ground: ignored)
    const ground0 = t.terrainHeight(x, z, at);
    let ground = ground0;
    for (const k of [-60, -30, 30, 60]) {
      const g = t.terrainHeight(x, z, t.idx(at + Math.round(k / t.ds)));
      if (g <= ground0 + 6) ground = Math.max(ground, g);
    }
    const y = Math.max(t.y[at] + c.h, ground + 1.5);
    // no camera inside a tree, or towering far above the road on a cut
    if (y - t.y[at] > 22) return null;
    if (this.blockers?.inside(x, y, z, 0.6)) return null;
    const { back, fwd } = coverage(t, this.blockers, x, y, z, at);
    if (back < 18 || back + fwd < 30) return null;
    return { x, y, z, at, back, fwd, high: c.high || y - t.y[at] > 6 };
  }

  /** The best ready spot for a car at sample i: it sees the car now, and the car comes towards it.
   * Given the car's position, the spot must also have a clear view of the car itself (cars run
   * wide of the racing line the spots were planned for). */
  pick(i: number, not?: TvSpot | null, car?: { x: number; y: number; z: number }): TvSpot | null {
    const t = this.track;
    const b0 = this.bucketOf(i);
    let best: TvSpot | null = null, bestScore = -Infinity;
    for (let k = -1; k <= 4; k++) {
      const b = t.closed ? ((b0 + k) % this.buckets + this.buckets) % this.buckets : b0 + k;
      const s = b >= 0 && b < this.buckets ? this.spots[b] : null;
      if (!s || s === not) continue;
      const d = t.delta(s.at, i); // < 0: the car hasn't reached the spot yet
      if (d < -s.back || d > s.fwd - 10) continue;
      const left = s.fwd - d;
      const score = left + (d < -8 ? 25 : 0) - Math.max(0, -d - 60) * 0.5;
      if (score > bestScore && (!car || this.clear(s, car.x, car.y, car.z, i))) { bestScore = score; best = s; }
    }
    return best;
  }

  /** Does spot s have a clear view of a car standing at (x, y, z), near sample i, right now? */
  clear(s: TvSpot, x: number, y: number, z: number, i: number) {
    return lineOfSight(this.track, this.blockers, s.x, s.y, s.z, s.at, x, y + AIM, z, i);
  }

  /** Is the car at sample i still in view of spot s, with some of the shot left? */
  sees(s: TvSpot, i: number) {
    const d = this.track.delta(s.at, i);
    return d >= -s.back - 4 && d <= s.fwd;
  }
}
