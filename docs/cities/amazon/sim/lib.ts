// Helpers for laying out the Amazon routes: a turtle that walks arcs and straights (so every
// corner's radius is exact), the terrain profiler (as routes.ts's profiled()), and a map renderer.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import type { RoutePoint } from './src/world/track';
import { naturalHeight, canopyTop, zoneAt } from './src/world/amazon';

/** A leg: `len` metres; `r` > 0 turns right with that radius, < 0 left, 0 or omitted straight.
 *  `y` (optional) is the road height at the leg's end, interpolated linearly along the leg;
 *  `tag` names the stretch. */
export interface Leg { len: number; r?: number; y?: number; tag?: string }

export interface Walk { pts: (RoutePoint & { tag?: string; s: number })[]; end: { x: number; z: number; h: number; y?: number } }

/** Walk legs from (x, z) heading h (radians from +x towards +z: north is -PI/2, east 0).
 *  Emits a point every `step` metres. */
export function walk(x: number, z: number, h: number, legs: Leg[], step = 12, y0?: number, s0 = 0): Walk {
  const pts: Walk['pts'] = [];
  let s = s0;
  let y: number | undefined = y0;
  pts.push({ x, z, y, s, tag: legs[0]?.tag });
  for (const leg of legs) {
    const n = Math.max(1, Math.round(leg.len / step));
    const d = leg.len / n;
    const yStart = y;
    for (let k = 1; k <= n; k++) {
      const k1 = leg.r ? 1 / leg.r : 0;
      const hm = h + (k1 * d) / 2;
      x += Math.cos(hm) * d; z += Math.sin(hm) * d;
      h += k1 * d;
      s += d;
      const yy = leg.y !== undefined ? (yStart !== undefined ? yStart + ((leg.y - yStart) * k) / n : leg.y) : undefined;
      pts.push({ x, z, y: yy, s, tag: leg.tag });
    }
    if (leg.y !== undefined) y = leg.y; else y = undefined;
  }
  return { pts, end: { x, z, h, y } };
}

export const deg = (d: number) => (d * Math.PI) / 180;

/** Road heights from the ground smoothed along the road (±window m), grade held under maxGrade,
 *  for points with no y. Same as routes.ts profiled(). */
export function profiled(points: RoutePoint[], window = 60, maxGrade = 0.1): RoutePoint[] {
  const step = 4;
  const hs: number[] = [];
  const fixed: (number | undefined)[] = [];
  const at: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      hs.push(naturalHeight(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t));
      fixed.push(a.y !== undefined && b.y !== undefined ? a.y + (b.y - a.y) * t : k === 0 ? a.y : undefined);
    }
    at.push(hs.length);
  }
  const last = points[points.length - 1];
  hs.push(naturalHeight(last.x, last.z));
  fixed.push(last.y);
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    if (fixed[i] !== undefined) return fixed[i]!;
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j < 0 || j >= hs.length) continue;
      const wt = 1 - Math.abs(k) / (w + 1);
      sum += (fixed[j] ?? hs[j]) * wt;
      cnt += wt;
    }
    return sum / cnt;
  });
  const lim = maxGrade * step;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < sm.length; i++) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = sm.length - 2; i >= 0; i--) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return points.map((p, i) => ({ ...p, y: p.y ?? Math.round(sm[at[i]] * 10) / 10 }));
}

export function writePng(path: string, W: number, H: number, rgb: Uint8Array) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1); }
  const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** Top-down map: hill-shaded ground, water, forest (canopy) tint; overlays drawn by the caller. */
export function baseMap(x0: number, z0: number, x1: number, z1: number, mpp: number) {
  const W = Math.ceil((x1 - x0) / mpp), H = Math.ceil((z1 - z0) / mpp);
  const img = new Uint8Array(W * H * 3);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = x0 + px * mpp, z = z0 + py * mpp;
    const h = naturalHeight(x, z);
    let r: number, g: number, b: number;
    if (h < 0) { r = 120; g = 92; b = 60; const d = Math.min(1, -h / 8); r -= 40 * d; g -= 30 * d; b -= 20 * d; }
    else {
      const hx = naturalHeight(x + mpp, z) - h, hz = naturalHeight(x, z + mpp) - h;
      const shade = Math.max(0.35, Math.min(1.25, 1 - (hx * 0.7 - hz * 0.7) / mpp * 0.6));
      const zn = zoneAt(x, z);
      const c = canopyTop(x, z);
      if (zn === 'beach') { r = 214; g = 196; b = 150; }
      else if (zn === 'gorge') { r = 120; g = 110; b = 100; }
      else if (c > 0) { const t = Math.min(1, h / 80); r = 40 + 50 * t; g = 92 + 40 * t; b = 42 + 20 * t; }
      else { r = 150; g = 140; b = 120; }
      r *= shade; g *= shade; b *= shade;
      if (Math.abs(h % 10) < 0.35 * mpp) { r *= 0.75; g *= 0.75; b *= 0.75; }
    }
    const o = (py * W + px) * 3; img[o] = Math.max(0, Math.min(255, r)); img[o + 1] = Math.max(0, Math.min(255, g)); img[o + 2] = Math.max(0, Math.min(255, b));
  }
  const plot = (x: number, z: number, c: number[], rad = 0) => {
    const px = Math.round((x - x0) / mpp), py = Math.round((z - z0) / mpp);
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > rad * rad + 1) continue;
      const X = px + dx, Y = py + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
    }
  };
  const line = (ax: number, az: number, bx: number, bz: number, c: number[], rad = 0) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (mpp * 0.5)));
    for (let k = 0; k <= n; k++) plot(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, c, rad);
  };
  return { W, H, img, plot, line, save: (p: string) => writePng(p, W, H, img) };
}
