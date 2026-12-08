// What the scenery costs on screen, the way scenery.ts draws it: cells of 160 m (near) and 400 m
// (far), one instanced mesh per kind per cell, culled by distance and by the camera's frustum,
// near cells switching to the simple trees at 0.6 x the scenery distance, and the shadow set
// (detailed trees whose bounding sphere reaches the sun's shadow box). Pure maths, no three.js.

export interface Item { kind: string; x: number; y: number; z: number; scale: number; stretch: number; far: boolean }
export interface KindCost { lod0: number; lod1: number; sphereR: number; height: number }
export interface Preset { name: string; density: number; dist: number; far: number; shadowExt: number }

export const PRESETS: Preset[] = [
  { name: 'low', density: 0.45, dist: 380, far: 2600, shadowExt: 45 },
  { name: 'medium', density: 0.75, dist: 650, far: 3600, shadowExt: 60 },
  { name: 'high', density: 1, dist: 850, far: 4200, shadowExt: 75 },
  { name: 'ultra', density: 1, dist: 1100, far: 5200, shadowExt: 90 },
];

interface Mesh { kind: string; far: boolean; n: number; cx: number; cy: number; cz: number; r: number; items: Item[] }
interface Cell { cx: number; cz: number; r: number; far: boolean; meshes: Mesh[] }

export function buildCells(items: Item[], cost: Record<string, KindCost>): Cell[] {
  const buckets = new Map<string, Item[]>();
  for (const it of items) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = []));
    b.push(it);
  }
  const cells: Cell[] = [];
  for (const [key, list] of buckets) {
    const far = key[0] === 'f';
    let cx = 0, cz = 0;
    for (const it of list) { cx += it.x; cz += it.z; }
    cx /= list.length; cz /= list.length;
    let r = 0;
    const kinds = new Map<string, Item[]>();
    for (const it of list) {
      const k = cost[it.kind];
      r = Math.max(r, Math.hypot(it.x - cx, it.z - cz) + k.sphereR * it.scale);
      let m = kinds.get(it.kind);
      if (!m) kinds.set(it.kind, (m = []));
      m.push(it);
    }
    const meshes: Mesh[] = [];
    for (const [kind, li] of kinds) {
      const k = cost[kind];
      let mx = 0, my = 0, mz = 0;
      for (const it of li) { mx += it.x; my += it.y + k.height * 0.5 * it.scale * it.stretch; mz += it.z; }
      mx /= li.length; my /= li.length; mz /= li.length;
      let mr = 0;
      for (const it of li) mr = Math.max(mr, Math.hypot(it.x - mx, it.y + k.height * 0.5 * it.scale * it.stretch - my, it.z - mz) + k.sphereR * it.scale * Math.max(1, it.stretch));
      meshes.push({ kind, far, n: li.length, cx: mx, cy: my, cz: mz, r: mr, items: li });
    }
    cells.push({ cx, cz, r, far, meshes });
  }
  return cells;
}

export interface Cam { x: number; y: number; z: number; hx: number; hz: number; pitch: number }
/** frustum planes (inward normals) for a camera looking along (hx, hz) pitched down by `pitch` */
function frustum(c: Cam, far: number, vfov = Math.PI / 3, aspect = 16 / 9) {
  const fwd = [c.hx * Math.cos(c.pitch), -Math.sin(c.pitch), c.hz * Math.cos(c.pitch)];
  const right = [-c.hz, 0, c.hx];
  const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  const tv = Math.tan(vfov / 2), th = tv * aspect;
  const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((a) => a / l); };
  const add = (a: number[], b: number[], k: number) => a.map((v, i) => v + b[i] * k);
  // side planes: normal = rotate fwd towards the side edge
  const planes: number[][] = [
    norm(add(fwd.map((v) => v * th), right, 1)), // left plane normal points right-ish: fwd*th + right
    norm(add(fwd.map((v) => v * th), right, -1)),
    norm(add(fwd.map((v) => v * tv), up, 1)),
    norm(add(fwd.map((v) => v * tv), up, -1)),
  ];
  return { fwd, planes, far };
}
function sphereVisible(f: ReturnType<typeof frustum>, c: Cam, x: number, y: number, z: number, r: number) {
  const dx = x - c.x, dy = y - c.y, dz = z - c.z;
  const along = dx * f.fwd[0] + dy * f.fwd[1] + dz * f.fwd[2];
  if (along < -r || along > f.far + r) return false;
  for (const p of f.planes) if (dx * p[0] + dy * p[1] + dz * p[2] < -r) return false;
  return true;
}

export interface Cost { draws: number; tris: number; byKind: Record<string, number>; drawsBy: Record<string, number>; shadowTris: number; shadowItems: number; inView: number }

/** One frame's scenery cost from camera `c`, with the car (shadow focus) at `focus` and the sun along `sun`. */
export interface Opts { lodAt?: Record<string, number>; shadowLodBeyond?: number }
export function frameCost(cells: Cell[], cost: Record<string, KindCost>, p: Preset, c: Cam, focus: [number, number, number], sun: [number, number, number], casters: string[], o: Opts = {}): Cost {
  const f = frustum(c, p.far);
  // per-kind LOD distances are given for Medium (650 m) and scale with the preset's scenery distance
  const simpleAt = (kind: string) => Math.min(p.dist * 0.6, (o.lodAt?.[kind] ?? Infinity) * (p.dist / 650));
  let draws = 0, tris = 0, inView = 0;
  const byKind: Record<string, number> = {}, drawsBy: Record<string, number> = {};
  // the shadow box, in the light's frame: light at focus + sun*250 looking at focus
  const L = [focus[0] + sun[0] * 250, focus[1] + sun[1] * 250, focus[2] + sun[2] * 250];
  const az = [-sun[0], -sun[1], -sun[2]]; // looking direction
  const ax0 = (() => { const up = [0, 1, 0]; const x = [up[1] * az[2] - up[2] * az[1], up[2] * az[0] - up[0] * az[2], up[0] * az[1] - up[1] * az[0]]; const l = Math.hypot(x[0], x[1], x[2]); return x.map((v) => v / l); })();
  const ay0 = [az[1] * ax0[2] - az[2] * ax0[1], az[2] * ax0[0] - az[0] * ax0[2], az[0] * ax0[1] - az[1] * ax0[0]];
  const ext = p.shadowExt + 12;
  let shadowTris = 0, shadowItems = 0;
  for (const cell of cells) {
    const lim = (cell.far ? p.dist : Math.min(p.dist, 900)) + cell.r;
    const vis = (cell.cx - c.x) ** 2 + (cell.cz - c.z) ** 2 < lim * lim;
    if (!vis) continue;
    for (const m of cell.meshes) {
      const k = cost[m.kind];
      if (sphereVisible(f, c, m.cx, m.cy, m.cz, m.r)) {
        let lod = cell.far ? 1 : 0;
        if (!cell.far) { const gap = Math.hypot(m.cx - c.x, m.cy - c.y, m.cz - c.z) - m.r; if (gap > simpleAt(m.kind)) lod = 1; }
        const t = m.n * (lod ? k.lod1 : k.lod0);
        draws++; tris += t; inView += m.n;
        drawsBy[m.kind + (cell.far ? '(far)' : '')] = (drawsBy[m.kind + (cell.far ? '(far)' : '')] ?? 0) + 1;
        byKind[m.kind] = (byKind[m.kind] ?? 0) + t;
      }
      if (cell.far || !casters.includes(m.kind)) continue;
      for (const it of m.items) {
        const r = k.sphereR * it.scale * Math.max(1, it.stretch);
        const cy = it.y + k.height * 0.5 * it.scale * it.stretch;
        const wx = it.x - L[0], wy = cy - L[1], wz = it.z - L[2];
        const X = wx * ax0[0] + wy * ax0[1] + wz * ax0[2];
        if (X + r < -ext || X - r > ext) continue;
        const Y = wx * ay0[0] + wy * ay0[1] + wz * ay0[2];
        if (Y + r < -ext || Y - r > ext) continue;
        const D = wx * az[0] + wy * az[1] + wz * az[2];
        if (D + r < 1 - 12 || D - r > 600 + 12) continue;
        shadowItems++;
        shadowTris += o.shadowLodBeyond !== undefined && Math.hypot(it.x - focus[0], it.z - focus[2]) > o.shadowLodBeyond ? k.lod1 : k.lod0;
      }
    }
  }
  return { draws, tris, byKind, drawsBy, shadowTris, shadowItems, inView };
}

/** Sun direction from an hour and yaw, as tod.ts computes it. */
export function sunDir(hour: number, yaw: number): [number, number, number] {
  const dayT = (hour - 6.2) / 12.9;
  const elev = Math.sin(dayT * Math.PI) * 0.95;
  const az = dayT * Math.PI + yaw;
  const ce = Math.cos(elev);
  const v: [number, number, number] = [Math.cos(az) * ce, Math.sin(elev), Math.sin(az) * ce];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
}
