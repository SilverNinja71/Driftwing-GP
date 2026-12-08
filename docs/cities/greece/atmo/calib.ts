// Calibration: the same camera count as scatter.ts, run on the game's own coast routes with the game's
// own placeScenery (read-only imports), so Greece's numbers can be compared with what ships today.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { placeScenery, KIND_RADIUS } from '/home/user/driftwing-gp/src/world/sceneryLayout';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track as TrackGr } from '../tools/track-gr';
import { place } from './scatter';

const TRIS: Record<string, [number, number]> = { pine: [472, 50], cypress: [192, 90], olive: [392, 50], conifer: [62, 42], bush: [80, 40], rock: [80, 20], agave: [56, 21] };
const TRIS_GR: Record<string, [number, number]> = { ...TRIS, pine: [356, 50] };
type It = { kind: string; x: number; y: number; z: number; radius: number; far: boolean };
const PRESETS = { low: { d: 0.45, dist: 380 }, medium: { d: 0.75, dist: 650 }, high: { d: 1, dist: 850 }, ultra: { d: 1.25, dist: 1100 } };

function count(track: { n: number; x: Float32Array | number[]; z: Float32Array | number[]; y?: Float32Array | number[]; raceEnd: number }, items: It[], dist: number, tris: Record<string, [number, number]>) {
  const buckets = new Map<string, It[]>();
  for (const it of items) { const s = it.far ? 400 : 160; const k = `${it.far ? 'f' : 'n'}${Math.floor(it.x / s)},${Math.floor(it.z / s)}`; let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(it); }
  const ms: { far: boolean; cx: number; cz: number; r: number; sx: number; sy: number; sz: number; sr: number; n: number; kind: string }[] = [];
  for (const [k, list] of buckets) {
    let cx = 0, cz = 0; for (const it of list) { cx += it.x; cz += it.z; } cx /= list.length; cz /= list.length;
    let r = 0; for (const it of list) r = Math.max(r, Math.hypot(it.x - cx, it.z - cz) + it.radius);
    for (const kind of new Set(list.map((i) => i.kind))) {
      const mine = list.filter((i) => i.kind === kind);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const it of mine) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y + 10); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); }
      const sx = (x0 + x1) / 2, sy = (y0 + y1) / 2, sz = (z0 + z1) / 2;
      let sr = 0; for (const it of mine) sr = Math.max(sr, Math.hypot(it.x - sx, it.y + 5 - sy, it.z - sz) + it.radius + 5);
      ms.push({ far: k[0] === 'f', cx, cz, r, sx, sy, sz, sr, n: mine.length, kind });
    }
  }
  const tanV = Math.tan(Math.PI / 6), tanH = tanV * 16 / 9, cosH = 1 / Math.sqrt(1 + tanH * tanH), cosV = 1 / Math.sqrt(1 + tanV * tanV);
  const D: number[] = [], T: number[] = [];
  for (let i = 4; i < track.raceEnd; i += 6) {
    const fxr = track.x[i + 1] - track.x[i - 1], fzr = track.z[i + 1] - track.z[i - 1], L = Math.hypot(fxr, fzr), fx = fxr / L, fz = fzr / L;
    const cam = { x: track.x[i] - fx * 6.5, y: (track.y ? track.y[i] : 0) + 2.6, z: track.z[i] - fz * 6.5 };
    let d = 0, t = 0;
    for (const m of ms) {
      const lim = (m.far ? dist : Math.min(dist, 900)) + m.r;
      if ((m.cx - cam.x) ** 2 + (m.cz - cam.z) ** 2 >= lim * lim) continue;
      const dx = m.sx - cam.x, dy = m.sy - cam.y, dz = m.sz - cam.z, fwd = dx * fx + dz * fz, right = dx * -fz + dz * fx;
      if (fwd < -m.sr || Math.abs(right) * cosH - fwd * tanH * cosH > m.sr) continue;
      const up = dy + fwd * Math.tan(4 / 57.3); if (Math.abs(up) * cosV - fwd * tanV * cosV > m.sr) continue;
      const gap = Math.hypot(dx, dy, dz) - m.sr; const lod = m.far || gap > dist * 0.6 ? 1 : 0;
      d++; t += m.n * tris[m.kind][lod];
    }
    D.push(d); T.push(t);
  }
  const q = (a: number[], p: number) => { const s = [...a].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const k = (v: number) => (v > 9999 ? `${(v / 1000).toFixed(0)}k` : String(v));
  return `draws ${q(D, 0.5)} / ${q(D, 0.95)} / ${Math.max(...D)} | tris ${k(q(T, 0.5))} / ${k(q(T, 0.95))} / ${k(Math.max(...T))}`;
}

for (const id of Object.keys(ROUTES)) {
  const track = new Track(ROUTES[id]());
  for (const p of ['low', 'medium', 'high'] as const) {
    const items = placeScenery(track, PRESETS[p].d) as unknown as It[];
    console.log(`${id.padEnd(17)} ${p.padEnd(6)} items ${String(items.length).padStart(6)} | ${count(track as never, items, PRESETS[p].dist, TRIS)}`);
  }
}
for (const id of Object.keys(GREECE_ROUTES)) {
  const track = new TrackGr(GREECE_ROUTES[id]() as never);
  for (const p of ['low', 'medium', 'high'] as const) {
    const items = place(track, id, PRESETS[p].d) as unknown as It[];
    console.log(`${id.padEnd(17)} ${p.padEnd(6)} items ${String(items.length).padStart(6)} | ${count(track as never, items, PRESETS[p].dist, TRIS_GR)}`);
  }
}
void KIND_RADIUS;
