// Prototype check for the Japan design (scratch only): lengths, grades, gates, bridges, and how
// much of each route sees the volcano's summit ahead. Writes a top-down map per route.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Track, GLIDE } from './track';
import { ROUTES } from './routes';
import { SUMMIT, naturalHeight } from './land';

const outDir = process.argv[2] ?? '.';

function visible(track: Track, i: number) {
  // the chase camera: 7 m behind the car, 3 m above the road, looking along the road
  const hx = track.tx[i], hz = track.tz[i];
  const cx = track.x[i] - hx * 7, cz = track.z[i] - hz * 7, cy = track.y[i] + 3;
  const sx = SUMMIT.x - cx, sz = SUMMIT.z - cz;
  const dist = Math.hypot(sx, sz);
  const off = Math.abs(Math.atan2(hx * sz - hz * sx, hx * sx + hz * sz));
  // the upper half of the cone, over the terrain within 4.5 km
  const ty = SUMMIT.y * 0.6;
  let clear = true;
  for (let d = 20; d < 4500; d += 15) {
    const f = d / dist;
    const y = cy + (ty - cy) * f;
    const g = track.terrainHeight(cx + sx * f, cz + sz * f);
    if (g > y) { clear = false; break; }
  }
  return { off, clear };
}

for (const id of Object.keys(ROUTES)) {
  const t0 = Date.now();
  const track = new Track(ROUTES[id]());
  const end = track.closed ? track.n : track.finishIndex;
  const beg = track.closed ? 0 : track.startIndex;
  const raceLen = track.closed ? track.length : track.sAt(track.finishIndex) - track.sAt(track.startIndex);
  console.log(`\n== ${id}: ${track.n} samples, road ${track.length.toFixed(0)} m, race ${raceLen.toFixed(0)} m, built ${Date.now() - t0} ms, checkpoints ${track.checkpoints.length}`);
  for (const g of track.gates) {
    const road = track.forward(g.launch, g.land) * track.ds;
    const roadHead = Math.atan2(track.tx[g.land], track.tz[g.land]);
    let err = Math.abs(roadHead - g.bearing);
    if (err > Math.PI) err = 2 * Math.PI - err;
    console.log(`  gate: lip i${g.launch} (s ${track.sAt(g.launch).toFixed(0)} m, y ${g.start[1].toFixed(1)}) -> land i${g.land} (y ${g.target[1].toFixed(1)}); span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m (max ${GLIDE.maxApex}), road round ${road.toFixed(0)} m (x${(road / g.span).toFixed(2)}), landing heading error ${(err * 57.3).toFixed(1)} deg, side ${g.side}`);
    // clearance along the glide
    let worst = Infinity, worstT = 0;
    for (let k = 1; k < 64; k++) {
      const tt = k / 64;
      const x = g.start[0] + (g.target[0] - g.start[0]) * tt, z = g.start[2] + (g.target[2] - g.start[2]) * tt;
      const u = tt; const shape = 16 * u * u * (1 - u) * (1 - u);
      const y = g.start[1] + (g.target[1] - g.start[1]) * tt + g.apex * shape;
      const c = y - Math.max(0, track.terrainHeight(x, z));
      if (c < worst) { worst = c; worstT = tt; }
    }
    console.log(`  glide: least clearance ${worst.toFixed(1)} m at t=${worstT.toFixed(2)}; height over the garden floor at mid ${(g.start[1] + (g.target[1] - g.start[1]) * 0.5 + g.apex - Math.max(0, track.terrainHeight((g.start[0] + g.target[0]) / 2, (g.start[2] + g.target[2]) / 2))).toFixed(1)} m`);
  }
  let maxUp = 0, maxDown = 0, upAt = 0, downAt = 0;
  for (let i = beg + 5; i < end - 5; i++) {
    const gr = (track.y[i + 5] - track.y[i - 5]) / (track.sAt(i + 5) - track.sAt(i - 5) || 1);
    if (gr > maxUp) { maxUp = gr; upAt = i; }
    if (gr < maxDown) { maxDown = gr; downAt = i; }
  }
  console.log(`  steepest: up ${(maxUp * 100).toFixed(1)}% at s ${track.sAt(upAt).toFixed(0)}, down ${(maxDown * 100).toFixed(1)}% at s ${track.sAt(downAt).toFixed(0)}`);
  let bridges = 0, runs: string[] = [], from = -1;
  for (let i = 0; i < track.n; i++) {
    if (track.bridge[i] && from < 0) from = i;
    if ((!track.bridge[i] || i === track.n - 1) && from >= 0) { runs.push(`${track.sAt(from).toFixed(0)}-${track.sAt(i).toFixed(0)}`); bridges += i - from; from = -1; }
  }
  console.log(`  bridge samples ${bridges}: ${runs.join(', ')}`);
  const prof: string[] = [];
  for (let s = 0; s <= track.length; s += 150) { const i = track.indexAtS ? track.indexAtS(s) : Math.round(s / track.ds); prof.push(`${s}:${track.y[Math.min(track.n - 1, i)].toFixed(0)}`); }
  console.log(`  heights (s:y) ${prof.join(' ')}`);
  let ahead = 0, sky = 0, tot = 0;
  for (let i = beg; i < end; i += 2) {
    const v = visible(track, i);
    tot++;
    if (v.clear && v.off < 0.7) ahead++;
    if (v.clear && v.off < 1.3) sky++;
  }
  console.log(`  summit unhidden within 40 deg of the road ahead: ${((ahead / tot) * 100).toFixed(0)}% of the race; within 75 deg: ${((sky / tot) * 100).toFixed(0)}%`);
  // the tunnel's exit (sprint): the sample nearest the great gate
  if (id === 'japan-gates') {
    const gi = track.nearestGlobal(-40, 355);
    const v = visible(track, gi);
    console.log(`  at the great gate (s ${track.sAt(gi).toFixed(0)} m, y ${track.y[gi].toFixed(1)}): summit ${(v.off * 57.3).toFixed(1)} deg off the heading, ${v.clear ? 'in view' : 'hidden'}`);
    const sx = SUMMIT.x - track.x[gi], sz = SUMMIT.z - track.z[gi];
    console.log(`  summit elevation from there: ${(Math.atan2(SUMMIT.y - track.y[gi], Math.hypot(sx, sz)) * 57.3).toFixed(1)} deg at ${(Math.hypot(sx, sz) / 1000).toFixed(1)} km`);
  }
  // map
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const pad = 150, scale = 1.5;
  minx -= pad; minz -= pad; maxx += pad; maxz += pad;
  const W = Math.ceil((maxx - minx) / scale), H = Math.ceil((maxz - minz) / scale);
  const img = new Uint8Array(W * H * 3);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = minx + px * scale, z = minz + py * scale;
    const h = track.terrainHeight(x, z);
    let r, g, b;
    if (h < 0) { r = 20; g = 70 + Math.max(-40, h) * 0.8; b = 130; } else { const tt = Math.min(1, h / 60); r = 60 + 150 * tt; g = 110 + 100 * tt; b = 50 + 120 * tt; if (Math.round(h) % 5 === 0) { r *= 0.8; g *= 0.8; b *= 0.8; } }
    const o = (py * W + px) * 3; img[o] = r; img[o + 1] = g; img[o + 2] = b;
  }
  const plot = (x: number, z: number, c: number[], rad = 0) => {
    const px = Math.round((x - minx) / scale), py = Math.round((z - minz) / scale);
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; }
  };
  for (let i = 0; i < track.n; i++) { for (let l = -track.halfW[i]; l <= track.halfW[i]; l += 1.2) { const p = track.pointAt(i, l); plot(p.x, p.z, track.bridge[i] ? [200, 120, 220] : [40, 40, 44]); } }
  for (const w of track.walls) for (let tt = 0; tt <= 1; tt += 0.25) plot(w.x1 + (w.x2 - w.x1) * tt, w.z1 + (w.z2 - w.z1) * tt, [255, 255, 255]);
  for (const c of track.checkpoints) for (let l = -10; l <= 10; l += 1) { const p = track.pointAt(c, l); plot(p.x, p.z, [0, 220, 255]); }
  for (const g of track.gates) { for (let tt = 0; tt <= 1; tt += 0.01) plot(g.start[0] + (g.target[0] - g.start[0]) * tt, g.start[2] + (g.target[2] - g.start[2]) * tt, [255, 120, 0]); plot(g.target[0], g.target[2], [255, 40, 40], 3); }
  const sp = track.pointAt(track.startIndex); plot(sp.x, sp.z, [0, 255, 0], 4);
  const fp = track.pointAt(track.finishIndex); plot(fp.x, fp.z, [255, 0, 0], 4);
  function crc32(buf: Uint8Array) { let c, crc = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
  function chunk(type: string, data: Uint8Array) { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); Buffer.from(data).copy(b, 8); b.writeUInt32BE(crc32(new Uint8Array(b.subarray(4, 8 + data.length))), 8 + data.length); return b; }
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(img.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (W * 3 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(`${outDir}/map-${id}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]));
  void naturalHeight;
}
