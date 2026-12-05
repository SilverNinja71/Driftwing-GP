// Dev tool: render a top-down height map of a route with its road, walls, gates and checkpoints.
// Usage: npx tsx scripts/map.ts corniche out.png
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';

const id = process.argv[2] ?? 'corniche';
const out = process.argv[3] ?? `map-${id}.png`;
const t0 = Date.now();
const track = new Track(ROUTES[id]());
console.log(`${id}: ${track.n} samples, ${track.length.toFixed(0)} m, walls ${track.walls.length}, gates ${track.gates.length}, checkpoints ${track.checkpoints.length}, built in ${Date.now() - t0} ms`);
for (const g of track.gates) console.log(`  gate kick ${g.kickFrom}-${g.launch} land ${g.land} side ${g.side} in ${g.inSide} span ${g.span.toFixed(0)} m apex ${g.apex.toFixed(1)} m holo ${g.holo.from}-${g.holo.to} gaps ${JSON.stringify(g.gaps)}`);
let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
for (let i = 0; i < track.n; i++) {
  minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
  minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
}
const pad = 120, scale = 1.5; // metres per pixel
minx -= pad; minz -= pad; maxx += pad; maxz += pad;
const W = Math.ceil((maxx - minx) / scale), H = Math.ceil((maxz - minz) / scale);
const img = new Uint8Array(W * H * 3);
let hint = 0;
for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
  const x = minx + px * scale, z = minz + py * scale;
  const h = track.terrainHeight(x, z);
  let r, g, b;
  if (h < 0) { r = 20; g = 70 + Math.max(-40, h) * 0.8; b = 130; }
  else { const t = Math.min(1, h / 160); r = 60 + 150 * t; g = 110 + 100 * t; b = 50 + 120 * t; if (Math.round(h) % 10 === 0) { r *= 0.8; g *= 0.8; b *= 0.8; } }
  const o = (py * W + px) * 3; img[o] = r; img[o + 1] = g; img[o + 2] = b;
}
const plot = (x: number, z: number, c: number[], rad = 0) => {
  const px = Math.round((x - minx) / scale), py = Math.round((z - minz) / scale);
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    const X = px + dx, Y = py + dy;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
  }
};
for (let i = 0; i < track.n; i++) {
  for (let l = -track.halfW[i]; l <= track.halfW[i]; l += 1.2) {
    const p = track.pointAt(i, l);
    plot(p.x, p.z, track.bridge[i] ? [200, 120, 220] : [40, 40, 44]);
  }
  const p = track.pointAt(i, track.lineOff[i]);
  plot(p.x, p.z, [255, 200, 0]);
}
for (const w of track.walls) for (let t = 0; t <= 1; t += 0.25) plot(w.x1 + (w.x2 - w.x1) * t, w.z1 + (w.z2 - w.z1) * t, [255, 255, 255]);
for (const c of track.checkpoints) for (let l = -10; l <= 10; l += 1) { const p = track.pointAt(c, l); plot(p.x, p.z, [0, 220, 255]); }
for (const g of track.gates) {
  for (let s = 0; s <= track.forward(g.kickFrom, g.launch); s++) for (let l = g.latIn; l <= g.latOut; l += 1) { const p = track.pointAt(g.kickFrom + s, l * g.side); plot(p.x, p.z, [0, 255, 120]); }
  for (let s = 0; s <= track.forward(g.holo.from, g.holo.to); s++) { const k = track.idx(g.holo.from + s); const p = track.pointAt(k, track.wallOffset(k) * g.side); plot(p.x, p.z, [255, 60, 200], 1); }
  for (let t = 0; t <= 1; t += 0.01) plot(g.start[0] + (g.target[0] - g.start[0]) * t, g.start[2] + (g.target[2] - g.start[2]) * t, [255, 120, 0]);
  plot(g.target[0], g.target[2], [255, 40, 40], 3);
}
const sp = track.pointAt(track.startIndex); plot(sp.x, sp.z, [0, 255, 0], 4);
const fp = track.pointAt(track.finishIndex); plot(fp.x, fp.z, [255, 0, 0], 4);
void hint;

// minimal PNG writer
function crc32(buf: Uint8Array) { let c, crc = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function chunk(type: string, data: Uint8Array) { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); Buffer.from(data).copy(b, 8); b.writeUInt32BE(crc32(new Uint8Array(b.subarray(4, 8 + data.length))), 8 + data.length); return b; }
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(img.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (W * 3 + 1) + 1); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]));
console.log(`wrote ${out} (${W}x${H})`);
