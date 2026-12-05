import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SkidMarks, TyreFx, type FxCar, type FxSurface } from '../src/render/tyreFx';

const tex = new THREE.Texture();
const sprites = { puff: tex, soft: tex };

/** Read back the skid marks' geometry: one entry per piece of mark. */
function pieces(m: SkidMarks) {
  const geo = m.mesh.geometry;
  const pos = geo.getAttribute('position').array as Float32Array;
  const mark = geo.getAttribute('aMark').array as Float32Array;
  const n = geo.drawRange.count / 6;
  return Array.from({ length: n }, (_, q) => ({
    start: [(pos[q * 12] + pos[q * 12 + 3]) / 2, (pos[q * 12 + 2] + pos[q * 12 + 5]) / 2],
    end: [(pos[q * 12 + 6] + pos[q * 12 + 9]) / 2, (pos[q * 12 + 8] + pos[q * 12 + 11]) / 2],
    width: Math.hypot(pos[q * 12 + 6] - pos[q * 12 + 9], pos[q * 12 + 8] - pos[q * 12 + 11]),
    strength: mark[q * 12 + 7],
    time: mark[q * 12 + 2],
  }));
}

function car(slip: number, surface: FxSurface = 'asphalt', contact = true): FxCar {
  const wheels = [[0.8, 1.3], [-0.8, 1.3], [0.8, -1.3], [-0.8, -1.3]].map(([x, z]) => ({ x, y: 0, z, slip, contact, surface }));
  return {
    wheels, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 30, speed: 30, heading: 0,
    halfWidth: 0.95, halfLength: 2.2, tyreWidth: 0.26, scrape: 0, scrapeSide: 1,
  };
}

describe('skid marks', () => {
  it('lays a mark as wide as the tyre along the path, one piece per step', () => {
    const m = new SkidMarks(64);
    for (let k = 0; k <= 10; k++) m.lay(0, 0, 0, k, 0.3, 0.8, k * 0.1);
    m.flush();
    const p = pieces(m);
    expect(p.length).toBe(10);
    for (const [q, piece] of p.entries()) {
      expect(piece.start[1]).toBeCloseTo(q, 5);
      expect(piece.end[1]).toBeCloseTo(q + 1, 5);
      expect(piece.width).toBeCloseTo(0.3, 5);
      expect(piece.strength).toBeCloseTo(0.8, 5);
    }
    // pieces join up: each starts where the last one ended
    for (let q = 1; q < p.length; q++) expect(p[q].start).toEqual(p[q - 1].end);
  });

  it('waits for the tyre to move, ends when the slide stops, and never bridges a jump', () => {
    const m = new SkidMarks(64);
    m.lay(0, 0, 0, 0, 0.3, 1, 0);
    m.lay(0, 0, 0, 0.1, 0.3, 1, 0.01); // too short a step
    m.flush();
    expect(pieces(m).length).toBe(0);
    m.lay(0, 0, 0, 1, 0.3, 1, 0.1);
    m.lay(0, 0, 0, 2, 0.3, 0, 0.2); // gripping again: the mark ends
    m.lay(0, 0, 0, 3, 0.3, 1, 0.3); // and a new one starts here
    m.lay(0, 0, 0, 4, 0.3, 1, 0.4);
    m.lay(0, 0, 0, 40, 0.3, 1, 0.5); // a respawn: no piece across the gap
    m.lay(0, 0, 0, 41, 0.3, 1, 0.6);
    m.flush();
    const p = pieces(m);
    expect(p.map((q) => [q.start[1], q.end[1]])).toEqual([[0, 1], [3, 4], [40, 41]]);
  });

  it('each tyre has its own mark', () => {
    const m = new SkidMarks(64);
    for (let k = 0; k <= 3; k++) {
      m.lay(1, -1, 0, k, 0.3, 1, k);
      m.lay(2, 1, 0, k, 0.3, 1, k);
    }
    m.flush();
    const p = pieces(m);
    expect(p.length).toBe(6);
    expect(new Set(p.map((q) => q.start[0]))).toEqual(new Set([-1, 1]));
  });

  it('a rewind takes back the marks laid after it', () => {
    const m = new SkidMarks(64);
    for (let k = 0; k <= 10; k++) m.lay(0, 0, 0, k, 0.3, 1, k);
    m.cut(4.5);
    m.flush();
    const p = pieces(m);
    expect(p.filter((q) => q.strength > 0).map((q) => q.time)).toEqual([1, 2, 3, 4]);
    // and the next piece starts a new mark rather than joining the taken-back one
    m.lay(0, 0, 0, 5, 0.3, 1, 5);
    m.lay(0, 0, 0, 6, 0.3, 1, 6);
    m.flush();
    const last = pieces(m).at(-1)!;
    expect([last.start[1], last.end[1]]).toEqual([5, 6]);
  });

  it('reuses the oldest pieces when full', () => {
    const m = new SkidMarks(8);
    for (let k = 0; k <= 20; k++) m.lay(0, 0, 0, k, 0.3, 1, k);
    m.flush();
    const p = pieces(m);
    expect(p.length).toBe(8);
    expect(Math.max(...p.map((q) => q.time))).toBe(20);
    expect(Math.min(...p.map((q) => q.time))).toBe(13);
  });
});

describe('marks from a car', () => {
  /** Drive car 0 straight on at 30 m/s for n physics steps, its rear tyres' slip from slipAt. */
  function drive(fx: TyreFx, n: number, slipAt: (step: number) => number, surfaceAt: (step: number) => FxSurface = () => 'asphalt') {
    const dt = 1 / 120;
    for (let k = 0; k < n; k++) {
      const c = car(0, surfaceAt(k));
      c.wheels.forEach((w, q) => { w.z += k * dt * 30; if (q >= 2) w.slip = slipAt(k); });
      fx.lay(0, c, k * dt, dt);
    }
    fx.marks.flush();
    return pieces(fx.marks);
  }
  /** How many separate strips the pieces make (a piece not starting where the last ended starts one). */
  function strips(p: ReturnType<typeof pieces>, x: number) {
    const mine = p.filter((q) => Math.abs(q.start[0] - x) < 0.01);
    let n = 0;
    for (let q = 0; q < mine.length; q++) if (q === 0 || mine[q].start[1] !== mine[q - 1].end[1]) n++;
    return { n, last: mine.at(-1) };
  }

  it('a wheel flickering between spinning and gripping leaves one unbroken mark', () => {
    const fx = new TyreFx(1, sprites);
    const p = drive(fx, 120, (k) => (k % 6 < 3 ? 0.6 : 0));
    expect(strips(p, 0.8).n).toBe(1);
    expect(strips(p, -0.8).n).toBe(1);
    // the fronts never slid
    expect(p.every((q) => Math.abs(Math.abs(q.start[0]) - 0.8) < 0.01)).toBe(true);
    expect(p.some((q) => q.start[1] < 1.3 - 0.01)).toBe(true);
  });

  it('a mark fades out soon after the slide ends, and stops at once on the grass', () => {
    const fx = new TyreFx(1, sprites);
    // slides for half a second, then grips: the mark tapers off within about 10 m
    let p = drive(fx, 240, (k) => (k < 60 ? 1 : 0));
    let s = strips(p, 0.8);
    expect(s.n).toBe(1);
    const slideEnd = -1.3 + 60 / 120 * 30;
    expect(s.last!.end[1]).toBeGreaterThan(slideEnd + 3);
    expect(s.last!.end[1]).toBeLessThan(slideEnd + 10);
    expect(s.last!.strength).toBeLessThan(0.3);
    // onto the grass mid-slide: no fading tail beyond the edge
    const fx2 = new TyreFx(1, sprites);
    p = drive(fx2, 240, () => 1, (k) => (k < 60 ? 'asphalt' : 'grass'));
    s = strips(p, 0.8);
    expect(s.last!.end[1]).toBeLessThan(slideEnd + 0.8);
  });
});

describe('tyre smoke, dust and sparks', () => {
  it('a sliding tyre smokes, a gripping one does not', () => {
    const fx = new TyreFx(1, sprites);
    for (let k = 0; k < 60; k++) fx.emit(0, car(0.05), 1 / 60);
    expect(fx.puffs).toBe(0);
    for (let k = 0; k < 60; k++) fx.emit(0, car(1), 1 / 60);
    // four tyres at 30 m/s, a puff every 0.85 m: about 35 a second each
    expect(fx.puffs).toBeGreaterThan(125);
    expect(fx.puffs).toBeLessThan(160);
  });

  it('a lower quality preset makes fewer puffs, and none leave a tyre in the air', () => {
    const low = new TyreFx(0.4, sprites);
    for (let k = 0; k < 60; k++) low.emit(0, car(1), 1 / 60);
    expect(low.puffs).toBeGreaterThan(45);
    expect(low.puffs).toBeLessThan(68);
    const air = new TyreFx(1, sprites);
    for (let k = 0; k < 60; k++) air.emit(0, car(1, 'asphalt', false), 1 / 60);
    expect(air.puffs).toBe(0);
  });

  it('a fast car off the road throws up dust even without sliding', () => {
    const fx = new TyreFx(1, sprites);
    for (let k = 0; k < 60; k++) fx.emit(0, car(0, 'grass'), 1 / 60);
    expect(fx.puffs).toBeGreaterThan(20);
  });

  it('puffs drift up and die away; holding time still freezes them', () => {
    const fx = new TyreFx(1, sprites);
    for (let k = 0; k < 30; k++) fx.emit(0, car(1), 1 / 60);
    const n = fx.puffs;
    fx.update(0, new THREE.Color(1, 1, 1), 0);
    expect(fx.puffs).toBe(n);
    for (let k = 0; k < 400; k++) fx.update(1 / 60, new THREE.Color(1, 1, 1), 0);
    expect(fx.puffs).toBe(0);
  });

  it('scraping a wall throws sparks; clearAir empties the air', () => {
    const fx = new TyreFx(1, sprites);
    const c = car(0);
    c.scrape = 12;
    for (let k = 0; k < 30; k++) fx.emit(0, c, 1 / 60);
    expect(fx.sparkCount).toBeGreaterThan(10);
    fx.clearAir();
    expect(fx.sparkCount).toBe(0);
    expect(fx.puffs).toBe(0);
  });
});
