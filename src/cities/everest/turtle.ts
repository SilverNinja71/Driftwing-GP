// The turtle that lays out Everest's roads (ported from docs/cities/everest/city/turtle.ts).
// A turtle for laying out roads: straights and constant-radius arcs with continuous tangents.
// Heading `a` is measured from +x towards +z (the game's convention): increasing a = turning right.
// North is -z, so heading north is a = -90 degrees.

export interface P { x: number; z: number; y?: number }

export interface Mark { name: string; s: number; x: number; z: number; a: number }

export class Turtle {
  x: number; z: number; a: number; s = 0;
  /** dense polyline (every ~1 m) for measuring */
  dense: { x: number; z: number; s: number; a: number }[] = [];
  /** control points to export */
  pts: { x: number; z: number; s: number }[] = [];
  marks: Mark[] = [];
  constructor(x: number, z: number, headingDeg: number) {
    this.x = x; this.z = z; this.a = (headingDeg * Math.PI) / 180;
    this.dense.push({ x, z, s: 0, a: this.a });
    this.pts.push({ x, z, s: 0 });
  }
  get headingDeg() { return (this.a * 180) / Math.PI; }
  mark(name: string) { this.marks.push({ name, s: this.s, x: this.x, z: this.z, a: this.a }); return this; }
  /** straight of length L, a control point every `every` metres */
  S(L: number, every = 40) {
    const n = Math.max(1, Math.round(L / every));
    for (let k = 1; k <= n; k++) {
      const d = L / n;
      for (let j = 0; j < d; j++) {
        const st = Math.min(1, d - j);
        this.x += Math.cos(this.a) * st; this.z += Math.sin(this.a) * st; this.s += st;
        this.dense.push({ x: this.x, z: this.z, s: this.s, a: this.a });
      }
      this.pts.push({ x: this.x, z: this.z, s: this.s });
    }
    return this;
  }
  /** arc turning `deg` degrees (+ right, - left) at radius R, a control point every `every` metres */
  T(deg: number, R: number, every = 12) {
    const total = (Math.abs(deg) * Math.PI / 180) * R;
    const dir = Math.sign(deg);
    const n = Math.max(2, Math.round(total / every));
    for (let k = 1; k <= n; k++) {
      const d = total / n;
      let done = 0;
      while (done < d - 1e-9) {
        const st = Math.min(1, d - done);
        const am = this.a + (dir * st) / R / 2;
        this.x += Math.cos(am) * st; this.z += Math.sin(am) * st;
        this.a += (dir * st) / R; this.s += st; done += st;
        this.dense.push({ x: this.x, z: this.z, s: this.s, a: this.a });
      }
      this.pts.push({ x: this.x, z: this.z, s: this.s });
    }
    return this;
  }
  /** where the turtle is now */
  here() { return { x: this.x, z: this.z, a: this.a, s: this.s }; }
}

/** piecewise-linear profile y(s) from knots [s, y] */
export function profile(knots: [number, number][]) {
  return (s: number) => {
    if (s <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      if (s <= knots[i][0]) {
        const [s0, y0] = knots[i - 1], [s1, y1] = knots[i];
        return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
      }
    }
    return knots[knots.length - 1][1];
  };
}

export const round1 = (v: number) => Math.round(v * 10) / 10;
