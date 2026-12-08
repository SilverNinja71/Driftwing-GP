// A tiny software rasterizer for design previews (Node, no GPU): z-buffer, near-plane clipping, perspective-correct
// atlas patterns, flat Lambert + sky ambient + metal glint, distance haze. Scratch tooling only.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Kit } from './kit';
import { CELL, pattern, hex } from './cells';

type V3 = [number, number, number];
type RGB = [number, number, number];
export interface Cam { ortho?: number; eye: V3; target: V3; fov?: number }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Raster {
  col: Float32Array; zb: Float32Array;
  f!: V3; r!: V3; u!: V3; k = 1; cam!: Cam;
  sun: V3 = norm([-0.75, 0.42, 0.35]); sunCol: RGB = [1.0, 0.86, 0.66];
  haze: RGB = [0.83, 0.79, 0.74]; hazeDist = 2600;
  tints: RGB[] = ['#d9a47a', '#e6c7a0', '#c98a6a', '#e9dcc4', '#d4836a', '#efe0b8', '#c9a07a', '#b97a5c'].map((h) => hex(h));
  constructor(public W: number, public H: number) {
    this.col = new Float32Array(W * H * 3); this.zb = new Float32Array(W * H).fill(Infinity);
    for (let y = 0; y < H; y++) { const t = y / H; const c: RGB = [0.45 + 0.42 * t, 0.58 + 0.28 * t, 0.78 + 0.0 * t]; for (let x = 0; x < W; x++) this.col.set(c, (y * W + x) * 3); }
  }
  setCam(c: Cam) {
    this.cam = c; this.f = norm(sub(c.target, c.eye)); this.r = norm(cross(this.f, [0, 1, 0])); this.u = cross(this.r, this.f);
    this.k = c.ortho ? this.H / c.ortho : (this.H / 2) / Math.tan(((c.fov ?? 60) * Math.PI) / 360);
  }
  /** view-space x, y, depth */
  view(p: V3): V3 { const d = sub(p, this.cam.eye); return [dot(d, this.r), dot(d, this.u), dot(d, this.f)]; }
  draw(kit: Kit, tintSeed = 0) {
    for (let pi = 0; pi < kit.parts.length; pi++) {
      const part = kit.parts[pi], cell = CELL[part.cell];
      if (!cell) continue;
      let base = hex(cell.col);
      if (cell.tint) { const t = this.tints[(tintSeed + pi * 7) % this.tints.length]; base = cell.kind === 'swatch' ? t : t; }
      let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
      if (cell.kind === 'pic') for (let i = 0; i < part.uv.length; i += 2) { umin = Math.min(umin, part.uv[i]); umax = Math.max(umax, part.uv[i]); vmin = Math.min(vmin, part.uv[i + 1]); vmax = Math.max(vmax, part.uv[i + 1]); }
      const P = part.pos, U = part.uv;
      for (let t = 0; t < P.length; t += 9) {
        const a: V3 = [P[t], P[t + 1], P[t + 2]], b: V3 = [P[t + 3], P[t + 4], P[t + 5]], c: V3 = [P[t + 6], P[t + 7], P[t + 8]];
        let n = cross(sub(b, a), sub(c, a)); const nl = Math.hypot(...n); if (nl < 1e-9) continue; n = [n[0] / nl, n[1] / nl, n[2] / nl];
        const toEye = this.cam.ortho ? ([-this.f[0], -this.f[1], -this.f[2]] as V3) : norm(sub(this.cam.eye, a));
        if (dot(n, toEye) < 0) n = [-n[0], -n[1], -n[2]];
        const t2 = t / 3 * 2;
        let uvs: number[][] = [[U[t2], U[t2 + 1]], [U[t2 + 2], U[t2 + 3]], [U[t2 + 4], U[t2 + 5]]];
        if (cell.kind === 'tile') uvs = uvs.map(([u, v]) => [u / (cell.tw ?? 1), v / (cell.th ?? 1)]);
        else if (cell.kind === 'pic') uvs = uvs.map(([u, v]) => [(u - umin) / (umax - umin || 1), (v - vmin) / (vmax - vmin || 1)]);
        const diff = Math.max(0, dot(n, this.sun));
        const amb = 0.36 + 0.14 * n[1];
        const spec = cell.metal > 0.4 ? Math.pow(Math.max(0, dot(norm(sub(this.sun.map((s) => s) as V3, toEye.map((s) => -s) as V3)), n)), 1) : 0;
        this.tri([a, b, c], uvs, (u, v, depth) => {
          let col = cell.kind === 'swatch' ? base : pattern(cell.id, ((u % 1) + 1) % 1, ((v % 1) + 1) % 1, base);
          const glint = cell.metal > 0.4 ? 0.25 * cell.metal * (0.5 + 0.5 * n[1]) + 0.4 * cell.metal * Math.pow(Math.max(0, spec), 6) : 0;
          col = [col[0] * (amb + 0.78 * diff * this.sunCol[0]) + glint, col[1] * (amb + 0.78 * diff * this.sunCol[1]) + glint * 0.85, col[2] * (amb + 0.78 * diff * this.sunCol[2]) + glint * 0.5];
          const h = this.cam.ortho ? 0 : 1 - Math.exp(-depth / this.hazeDist);
          return [col[0] + (this.haze[0] - col[0]) * h, col[1] + (this.haze[1] - col[1]) * h, col[2] + (this.haze[2] - col[2]) * h];
        });
      }
    }
  }
  /** flat-coloured quad helper for ground and water */
  quad(p: V3[], col: RGB, water = false) {
    for (const tri of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]] as V3[][]) {
      this.tri(tri, [[0, 0], [0, 0], [0, 0]], (_u, _v, depth, sy) => {
        let c = col;
        if (water) { const k = Math.min(1, Math.max(0, (sy - this.H * 0.45) / (this.H * 0.55))); c = [col[0] * (0.7 + 0.5 * (1 - k)), col[1] * (0.7 + 0.5 * (1 - k)), col[2] * (0.75 + 0.45 * (1 - k))]; }
        else c = [col[0] * (0.36 + 0.78 * this.sun[1] * this.sunCol[0]), col[1] * (0.36 + 0.78 * this.sun[1] * this.sunCol[1]), col[2] * (0.36 + 0.78 * this.sun[1] * this.sunCol[2])];
        const h = this.cam.ortho ? 0 : 1 - Math.exp(-depth / this.hazeDist);
        return [c[0] + (this.haze[0] - c[0]) * h, c[1] + (this.haze[1] - c[1]) * h, c[2] + (this.haze[2] - c[2]) * h];
      });
    }
  }
  private tri(w: V3[], uv: number[][], shade: (u: number, v: number, depth: number, sy: number) => RGB) {
    // to view space, clip against the near plane
    let vs = w.map((p, i) => ({ p: this.view(p), uv: uv[i] }));
    const near = 0.3;
    if (!this.cam.ortho) {
      const out: typeof vs = [];
      for (let i = 0; i < vs.length; i++) {
        const A = vs[i], B = vs[(i + 1) % vs.length];
        const ain = A.p[2] >= near, bin = B.p[2] >= near;
        if (ain) out.push(A);
        if (ain !== bin) { const t = (near - A.p[2]) / (B.p[2] - A.p[2]); out.push({ p: [A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t, near], uv: [A.uv[0] + (B.uv[0] - A.uv[0]) * t, A.uv[1] + (B.uv[1] - A.uv[1]) * t] }); }
      }
      if (out.length < 3) return;
      vs = out;
    }
    const sp = vs.map(({ p, uv }) => {
      const iz = this.cam.ortho ? 1 : 1 / p[2];
      const s = this.cam.ortho ? this.k : this.k * iz;
      return { x: this.W / 2 + p[0] * s, y: this.H / 2 - p[1] * s, iz, d: p[2], uo: uv[0] * iz, vo: uv[1] * iz };
    });
    for (let i = 1; i < sp.length - 1; i++) this.raster(sp[0], sp[i], sp[i + 1], shade);
  }
  private raster(a: any, b: any, c: any, shade: (u: number, v: number, depth: number, sy: number) => RGB) {
    const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))), maxX = Math.min(this.W - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
    const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))), maxY = Math.min(this.H - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
    const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(area) < 1e-9 || minX > maxX || minY > maxY) return;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((b.x - px) * (c.y - py) - (b.y - py) * (c.x - px)) / area;
      const w1 = ((c.x - px) * (a.y - py) - (c.y - py) * (a.x - px)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const iz = w0 * a.iz + w1 * b.iz + w2 * c.iz;
      const depth = this.cam.ortho ? w0 * a.d + w1 * b.d + w2 * c.d : 1 / iz;
      const o = y * this.W + x;
      if (depth >= this.zb[o]) continue;
      this.zb[o] = depth;
      const u = (w0 * a.uo + w1 * b.uo + w2 * c.uo) / (this.cam.ortho ? 1 : iz), v = (w0 * a.vo + w1 * b.vo + w2 * c.vo) / (this.cam.ortho ? 1 : iz);
      const col = shade(u, v, depth, y);
      this.col[o * 3] = col[0]; this.col[o * 3 + 1] = col[1]; this.col[o * 3 + 2] = col[2];
    }
  }
  save(path: string, ss = 2) {
    const W = Math.floor(this.W / ss), H = Math.floor(this.H / ss);
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) {
      raw[y * (W * 3 + 1)] = 0;
      for (let x = 0; x < W; x++) for (let ch = 0; ch < 3; ch++) {
        let s = 0; for (let dy = 0; dy < ss; dy++) for (let dx = 0; dx < ss; dx++) s += this.col[((y * ss + dy) * this.W + x * ss + dx) * 3 + ch];
        const v = Math.pow(Math.min(1, Math.max(0, s / (ss * ss))), 1 / 1.08);
        raw[y * (W * 3 + 1) + 1 + x * 3 + ch] = Math.round(v * 255);
      }
    }
    const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
    const crc = (b: Buffer) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
    const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
    writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}
