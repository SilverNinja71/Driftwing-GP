// The railway (CITY.md §9.6, LANDMARKS 2.2, 2.3, 4.1, 4.2): the track ribbon in 1 km chunks along RAILWAY,
// the Washout Trestle (the Wash zone), the Sundown Trestle (its own zone), and the Sundown Mail with the
// driver that keeps it racing the focus car. Package P4.
//
// API:
//   extras(track, ctx)           the ribbon, the Mail, and (sprint only, built after the first frame) the
//                                Wash and Sundown Trestle zones
//   mailState()                  where the Mail's stack is, its speed and its chuff phase, for P7's steam
//                                puffs (one shared object, updated each frame; read it, don't keep it)
//   MailDriver, mailTarget(p), focusProgress(track, x, y, z), MAIL_DRIVE, MAIL_TABLE
//                                the driver (§9.6), pure: the selftest and the scripts run it in Node
//   washModel(track, lod), sundownTrestleModel(track, lod), mailModels(lod), trestleBent(h, lod)
//                                the models, for the selftests' triangle counts
//   Tier 1b: the telegraph (one InstancedMesh of poles, and the wires as one LineSegments, High and Ultra only) on
//   both routes; the idling engine (idlerModel(track): the loco and tender at LOD1 on the siding), merged
//   into the depot's ribbon chunk; idlerSteam(track) is its stack's top, for the puffs (P7).
// The Mail is one body mesh (5 cars, each moved by its own matrix in the shader: `uCar[5]`, with the
// side rods turned by `uCrank`) plus one InstancedMesh of 40 wheels and, at dusk, one headlamp sprite.
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { Model, type PartOptions } from './model';
import { box, beam, cyl, rod, lathe, extrude, discWheel, V, mat4 } from './geo';
import { patchShader, wwMaterials, atlasTexture } from './atlas';
import { NEAR, presetIndex } from './zone';
import { deferZones } from './defer';
import type { ZoneSpec } from './zone';
import {
  LINE, LINE_CUM, LINE_LEN, LINE_ZERO, railAt, isSprint, yawOf, WASHOUT, SUNDOWN_TRESTLE, CAP_DROP, BENT_TOP, BENT_BATTER,
  washoutBents, sundownBents, telegraphPoles, TELEGRAPH, IDLER, sidingRail, type Bent, type RailPoint,
} from '../fixed/rail';

const T: PartOptions = { tile: [2, 2] };
/** R4 is read with u along the track (3 m a repeat: five ties at 0.6 m) and v across it (3.2 m a repeat) */
const TIES: PartOptions = { tile: [3, 3.2] };

// ---------------------------------------------------------------- trestles (LANDMARKS 2.2, 4.2)

/** A trestle bent from its cap (y = 0) down h metres, in the local yz plane; outer posts battered 1 in 6. */
export function trestleBent(h: number, lod = 0, storey = 8) {
  const m = new Model('bent');
  const top = BENT_TOP;
  const half = (y: number) => top + -y * BENT_BATTER;
  const bottom = -h;
  m.add(box(0.4, 0.4, top * 2 + 1.2, 0, -0.2, 0), 'R2', T); // cap
  for (const s of [-1, 1]) {
    m.add(beam(V(0, 0, s * top), V(0, bottom, s * half(bottom)), 0.36), 'R1', T); // battered outer post
    m.add(beam(V(0, 0, s * 0.55), V(0, bottom, s * 0.55), 0.34), 'R1', T); // plumb inner post
  }
  const n = Math.max(1, Math.round(h / storey));
  let yPrev = 0;
  for (let k = 1; k <= n; k++) {
    const y = -Math.min(h, (h / n) * k);
    m.add(beam(V(0, y, -half(y) - 0.3), V(0, y, half(y) + 0.3), 0.3, 0.25), 'R2', T); // sash
    if (lod === 0 || y > -40) {
      m.add(beam(V(0.2, yPrev, -half(yPrev)), V(0.2, y, half(y)), 0.22, 0.12), 'R1', T); // X-brace, both faces
      m.add(beam(V(-0.2, yPrev, half(yPrev)), V(-0.2, y, -half(y)), 0.22, 0.12), 'R1', T);
    }
    yPrev = y;
  }
  m.add(box(0.6, 0.5, half(bottom) * 2 + 1.0, 0, bottom + 0.25, 0), 'R16', T); // sill on a stone footing
  return m;
}

/** The deck along local x from x0 to x1, rail top going from r0 to r1: four stringers, the tie slab, the guard
 *  timbers and two rails at ±0.46 m (3 ft gauge). */
function deck(m: Model, x0: number, x1: number, r0: number, r1: number) {
  const c0 = r0 - CAP_DROP, c1 = r1 - CAP_DROP;
  for (const z of [-0.9, -0.3, 0.3, 0.9]) m.add(beam(V(x0, c0 + 0.28, z), V(x1, c1 + 0.28, z), 0.55, 0.28), 'R1', T);
  m.add(beam(V(x0, c0 + 0.64, 0), V(x1, c1 + 0.64, 0), 0.18, 2.6, false), 'R4', TIES);
  for (const z of [-1.25, 1.25]) m.add(beam(V(x0, c0 + 0.84, z), V(x1, c1 + 0.84, z), 0.22, 0.2), 'R1', T);
  for (const z of [-0.46, 0.46]) m.add(beam(V(x0, r0 - 0.07, z), V(x1, r1 - 0.07, z), 0.14, 0.07), 'R5', T);
}

const acrossOf = (yaw: number) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });

/** Bents into the model, with longitudinal struts between neighbours along the outer post lines every 8 m of
 *  depth (LOD0 only). */
function addBents(m: Model, bents: Bent[], lod: number, spacing: number) {
  for (const b of bents) m.addModel(trestleBent(b.h, lod), mat4(b.x, b.cap, b.z, b.yaw));
  if (lod !== 0) return;
  const plain = bents.filter((b) => !b.pier);
  for (let i = 0; i + 1 < plain.length; i++) {
    const a = plain[i], b = plain[i + 1];
    if (Math.hypot(a.x - b.x, a.z - b.z) > spacing + 0.1) continue;
    const ac = acrossOf(a.yaw);
    for (let dy = 8; dy < Math.min(a.h, b.h) - 3; dy += 8) {
      for (const s of [-1, 1]) {
        const o = s * (BENT_TOP + dy * BENT_BATTER);
        m.add(beam(V(a.x + ac.x * o, a.cap - dy, a.z + ac.z * o), V(b.x + ac.x * o, b.cap - dy, b.z + ac.z * o), 0.2), 'R1', T);
      }
    }
  }
}

/** A Howe truss: two planes at z = ±halfW, length L along x (centred), height H; timber chords and diagonals,
 *  iron rods. The pony truss (the Washout's) has no top bracing. */
export function howeTruss(L: number, H: number, halfW: number, panels: number, lod = 0) {
  const m = new Model('Howe truss');
  const p = L / panels;
  for (const s of [-1, 1]) {
    const z = s * halfW;
    m.add(box(L + 0.6, 0.55, 0.45, 0, 0.3, z), 'R1', T); // bottom chord
    m.add(box(L - 2 * p + 0.4, 0.55, 0.45, 0, H, z), 'R1', T); // top chord
    m.add(beam(V(-L / 2, 0.3, z), V(-L / 2 + p, H, z), 0.5, 0.45), 'R1', T); // inclined end posts
    m.add(beam(V(L / 2, 0.3, z), V(L / 2 - p, H, z), 0.5, 0.45), 'R1', T);
    for (let k = 1; k < panels; k++) {
      const x = -L / 2 + k * p;
      if (k <= panels - 2) {
        m.add(beam(V(x, 0.55, z), V(x + p, H - 0.25, z), 0.3, 0.3), 'R1', T);
        if (lod === 0) m.add(beam(V(x + p, 0.55, z), V(x, H - 0.25, z), 0.22, 0.22), 'R1', T);
      }
      m.add(rod(V(x - 0.18, 0, z), V(x - 0.18, H + 0.3, z), 0.045, 4), 'R5', { repeat: [1, 4] }); // paired rods
      if (lod === 0) m.add(rod(V(x + 0.18, 0, z), V(x + 0.18, H + 0.3, z), 0.045, 4), 'R5', { repeat: [1, 4] });
    }
  }
  return m;
}

/** The Wash zone: the Washout Trestle's approaches, its doubled piers, the 31 m pony truss over the road with
 *  its floor beams (underside 124.2 m), and the deck over the whole 110 m. */
export function washModel(track: Track, lod: number) {
  const W = WASHOUT;
  const m = new Model(`wash${lod}`);
  const bents = washoutBents(track);
  addBents(m, bents, lod, W.spacing);
  // the piers' pairs braced together at two heights
  const piers = bents.filter((b) => b.pier);
  for (let i = 0; i + 1 < piers.length; i += 2) {
    const a = piers[i], b = piers[i + 1], ac = acrossOf(a.yaw);
    for (const f of lod === 0 ? [0.3, 0.7] : [0.5]) for (const s of [-1, 1]) {
      const dy = Math.min(a.h, b.h) * f, o = s * (BENT_TOP + dy * BENT_BATTER);
      m.add(beam(V(a.x + ac.x * o, a.cap - dy, a.z + ac.z * o), V(b.x + ac.x * o, b.cap - dy, b.z + ac.z * o), 0.3), 'R1', T);
    }
  }
  // the deck, in the trestle's own frame (local x from LINE[seg], absolute y)
  const local = new Model('wash-deck');
  deck(local, 0, W.len, W.a.y, W.b.y);
  // the truss and its floor beams, centred on the span
  const mid = (W.truss.from + W.truss.to) / 2;
  local.addModel(howeTruss(W.trussLen, W.trussDepth, W.trussHalf, W.trussPanels, lod), mat4(mid, W.floor, 0, 0));
  for (let k = 0; k <= W.trussPanels; k++) {
    const x = W.truss.from + (k * W.trussLen) / W.trussPanels;
    const capY = W.at(x).rail - CAP_DROP;
    local.add(box(0.35, capY - W.floor, W.trussHalf * 2 + 0.4, x, (W.floor + capY) / 2, 0), 'R2', T);
  }
  m.addModel(local, mat4(W.a.x, 0, W.a.z, W.yaw));
  return m;
}

/** The Sundown Trestle: 22 bents every 5 m rim to rim (caps at 149.2), the deck, and dry-stone abutments. */
export function sundownTrestleModel(track: Track, lod: number) {
  const S = SUNDOWN_TRESTLE;
  const m = new Model(`sundown-trestle${lod}`);
  addBents(m, sundownBents(track), lod, S.spacing);
  const local = new Model('sundown-deck');
  deck(local, 0, S.len, S.a.y, S.b.y);
  m.addModel(local, mat4(S.a.x, 0, S.a.z, S.yaw));
  return m;
}

// ---------------------------------------------------------------- the track ribbon (LANDMARKS 4.1)

const CHUNK = 1000;
/** the rails are drawn within this distance of a chunk (its LOD0); beyond it, ballast only */
export const RAIL_NEAR = 400;
const RIB_STEP = 50;
const isTrestleSeg = (seg: number) => LINE[seg].kind === 'trestle';

/** Quads along a run of line samples: for each, the lateral offset and height (below the rail top) of its two
 *  edges, and how the uv runs. Returns one indexed geometry. */
function strip(samples: { x: number; y: number; z: number; nx: number; nz: number; L: number }[],
  edges: [lat: number, dy: number][], uv: (L: number, lat: number) => [number, number]) {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  const cols = edges.length;
  for (const s of samples) for (const [lat, dy] of edges) {
    pos.push(s.x + s.nx * lat, s.y + dy, s.z + s.nz * lat);
    uvs.push(...uv(s.L, lat));
  }
  for (let r = 0; r + 1 < samples.length; r++) for (let c = 0; c + 1 < cols; c++) {
    const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The ribbon's runs between L0 and L1 (cumulative metres from the line's east end), trestle spans left out. */
function ribbonRuns(L0: number, L1: number) {
  const runs: { x: number; y: number; z: number; nx: number; nz: number; L: number }[][] = [];
  let cur: typeof runs[number] = [];
  const push = (L: number, seg: number) => {
    const a = LINE[seg], b = LINE[seg + 1];
    const len = LINE_CUM[seg + 1] - LINE_CUM[seg];
    const f = (L - LINE_CUM[seg]) / len;
    let dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
    // a mitre at the line's corners
    let scale = 1;
    const corner = f < 1e-6 && seg > 0 ? seg - 1 : f > 1 - 1e-6 && seg + 2 < LINE.length ? seg + 1 : -1;
    if (corner >= 0 && !isTrestleSeg(corner)) {
      const c0 = LINE[corner], c1 = LINE[corner + 1], cl = LINE_CUM[corner + 1] - LINE_CUM[corner];
      const ex = (c1.x - c0.x) / cl, ez = (c1.z - c0.z) / cl;
      const mx = dx + ex, mz = dz + ez, ml = Math.hypot(mx, mz);
      scale = 1 / Math.max(0.5, (mx * dx + mz * dz) / ml);
      dx = mx / ml; dz = mz / ml;
    }
    cur.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, nx: -dz * scale, nz: dx * scale, L });
  };
  for (let seg = 0; seg + 1 < LINE.length; seg++) {
    const s0 = Math.max(L0, LINE_CUM[seg]), s1 = Math.min(L1, LINE_CUM[seg + 1]);
    if (s1 <= s0) continue;
    if (isTrestleSeg(seg)) {
      if (cur.length > 1) runs.push(cur);
      cur = [];
      continue;
    }
    if (cur.length && Math.abs(cur[cur.length - 1].L - s0) > 1e-6) { if (cur.length > 1) runs.push(cur); cur = []; }
    const n = Math.max(1, Math.ceil((s1 - s0) / RIB_STEP));
    for (let k = cur.length ? 1 : 0; k <= n; k++) push(s0 + ((s1 - s0) * k) / n, seg);
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

/** One chunk's two levels: ballast, shoulders and rails (LOD0); ballast and shoulders (LOD1). */
export function ribbonModels(L0: number, L1: number): [Model, Model] {
  const near = new Model(`rail-${L0}`), far = new Model(`rail-${L0}-far`);
  for (const run of ribbonRuns(L0, L1)) {
    const ballast = (m: Model) => {
      m.add(strip(run, [[-1.6, -0.32], [1.6, -0.32]], (L, lat) => [L / 3, (lat + 1.6) / 3.2]), 'R4');
      m.add(strip(run, [[-2.7, -1.05], [-1.6, -0.32]], (L, lat) => [L / 3, lat / 3]), 'R16');
      m.add(strip(run, [[1.6, -0.32], [2.7, -1.05]], (L, lat) => [L / 3, lat / 3]), 'R16');
    };
    ballast(near);
    ballast(far);
    for (const c of [-0.46, 0.46]) {
      near.add(strip(run, [[c - 0.035, -0.32], [c - 0.035, 0], [c + 0.035, 0], [c + 0.035, -0.32]], (L, lat) => [L / 2, lat * 4]), 'R5');
    }
  }
  return [near, far];
}

/** The ribbon chunk (its first cumulative metre) that holds the idling engine: the depot's. */
export const IDLER_CHUNK = Math.floor((LINE_ZERO + (100 - IDLER.x)) / CHUNK) * CHUNK;

function ribbon(track: Track, ctx: ExtrasContext): CityExtra {
  const mats = wwMaterials(ctx.preset);
  const object = new THREE.Group();
  object.name = 'wildwest-rail-ribbon';
  const chunks: { near: THREE.Mesh; far: THREE.Mesh; box: THREE.Box3 }[] = [];
  const geos: THREE.BufferGeometry[] = [];
  for (let L0 = 0; L0 < LINE_LEN; L0 += CHUNK) {
    const [n, f] = ribbonModels(L0, Math.min(LINE_LEN, L0 + CHUNK));
    if (L0 === IDLER_CHUNK) { const idler = idlerModel(track); n.addModel(idler); f.addModel(idler); }
    if (!n.parts.length) continue;
    const near = new THREE.Mesh(n.bake().opaque, mats.arch);
    const far = new THREE.Mesh(f.bake().opaque, mats.arch);
    near.name = `wildwest-rail-${L0}`;
    far.name = `wildwest-rail-${L0}-far`;
    for (const mesh of [near, far]) { mesh.receiveShadow = true; object.add(mesh); geos.push(mesh.geometry); }
    far.visible = false;
    chunks.push({ near, far, box: near.geometry.boundingBox!.clone() });
  }
  const eye = new THREE.Vector3();
  return {
    object,
    update(_t, atm, camera) {
      mats.uLights.value = atm.lights;
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const c of chunks) {
        const close = c.box.distanceToPoint(eye) < RAIL_NEAR;
        c.near.visible = close;
        c.far.visible = !close;
      }
    },
    dispose() {
      for (const g of geos) g.dispose();
      object.clear();
      mats.release();
    },
  };
}

// ---------------------------------------------------------------- the telegraph (LANDMARKS 4.5; Tier 1b)

/** the insulators' offsets along the crossarm, and their tops over the ground */
const INSULATORS = [-0.65, -0.25, 0.25, 0.65];
const INSULATOR_Y = 7.2;

/** A telegraph pole (LANDMARKS 4.5), ground at y = 0, crossarm along local z: a 7.5 m six-sided pole, one
 *  crossarm and four green glass insulators. 72 triangles. */
export function telegraphPole() {
  const m = new Model('Telegraph pole');
  m.add(cyl(0.11, 0.15, TELEGRAPH.height, 6, 0, TELEGRAPH.height / 2 - 0.2, 0, true), 'R1');
  m.add(box(0.1, 0.12, 1.6, 0, 7.0, 0), 'R1', T);
  for (const z of INSULATORS) m.add(box(0.08, 0.14, 0.08, 0, 7.13, z), 'F13b');
  return m;
}

/** The poles as one InstancedMesh (1 draw, no shadow); the wires, four a span sagging 0.4 m in 6 segments,
 *  as one LineSegments (1 draw), High and Ultra only (budget). The same line on both routes. */
function telegraph(track: Track, ctx: ExtrasContext): CityExtra {
  const mats = wwMaterials(ctx.preset);
  const list = telegraphPoles();
  const geo = telegraphPole().bake().opaque;
  const mesh = new THREE.InstancedMesh(geo, mats.arch, list.length);
  mesh.name = 'wildwest-telegraph-poles';
  mesh.receiveShadow = true;
  const ys = list.map((p) => track.terrainHeight(p.x, p.z) - 0.1);
  list.forEach((p, k) => mesh.setMatrixAt(k, mat4(p.x, ys[k], p.z, yawOf(p.dx, p.dz))));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  const object = new THREE.Group();
  object.name = 'wildwest-telegraph';
  object.add(mesh);
  let wires: THREE.LineSegments | null = null;
  if (presetIndex(ctx.preset) > 1) {
    const pos: number[] = [];
    const SEG = 6, DIP = 0.4;
    const at = (k: number, c: number): [number, number, number] => {
      const p = list[k];
      return [p.x - p.dz * c, ys[k] + INSULATOR_Y, p.z + p.dx * c];
    };
    for (let k = 0; k + 1 < list.length; k++) {
      if (!list[k].wired) continue;
      for (const c of INSULATORS) {
        const a = at(k, c), b = at(k + 1, c);
        for (let j = 0; j < SEG; j++) for (const t of [j / SEG, (j + 1) / SEG]) {
          pos.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - DIP * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wires = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2b2826' }));
    wires.name = 'wildwest-telegraph-wires';
    object.add(wires);
  }
  return {
    object,
    update(_t, atm) { mats.uLights.value = atm.lights; },
    dispose() {
      geo.dispose();
      mesh.dispose();
      if (wires) { wires.geometry.dispose(); (wires.material as THREE.Material).dispose(); }
      object.clear();
      mats.release();
    },
  };
}

// ---------------------------------------------------------------- the Sundown Mail (LANDMARKS 2.3)

/** A narrow-gauge 4-4-0 facing +x, rail top y = 0, without its wheels (the wheels are instanced). */
function locoBody(lod: number) {
  const m = new Model('Locomotive');
  const seg = lod === 0 ? 16 : 10;
  m.add(box(7.4, 0.45, 1.0, 1.5, 0.85, 0), 'F31');
  for (const s of [-1, 1]) m.add(box(5.2, 0.06, 0.45, 2.1, 1.42, s * 1.0), 'F31');
  // the boiler (bottle green, brass bands), the smokebox and its door
  m.add(cyl(0.64, 0.64, 4.6, seg).rotateZ(Math.PI / 2).translate(1.7, 1.95, 0), 'F27');
  if (lod === 0) for (const x of [0.2, 1.4, 2.6, 3.6]) m.add(cyl(0.655, 0.655, 0.08, seg, 0, 0, 0, true).rotateZ(Math.PI / 2).translate(x, 1.95, 0), 'F30');
  m.add(cyl(0.68, 0.68, 1.1, seg).rotateZ(Math.PI / 2).translate(4.55, 1.95, 0), 'F31');
  m.add(cyl(0.5, 0.5, 0.06, seg).rotateZ(Math.PI / 2).translate(5.12, 1.95, 0), 'R5');
  // balloon stack, sand dome, steam dome, bell, whistle
  m.add(lathe([[0.2, 0], [0.22, 0.55], [0.45, 0.95], [0.66, 1.3], [0.64, 1.55], [0.5, 1.62], [0.01, 1.66]], seg).translate(4.55, 2.55, 0), 'F31');
  m.add(lathe([[0.36, 0], [0.34, 0.35], [0.24, 0.55], [0.01, 0.6]], seg).translate(3.3, 2.5, 0), 'F30');
  m.add(lathe([[0.42, 0], [0.4, 0.45], [0.3, 0.68], [0.01, 0.74]], seg).translate(1.9, 2.5, 0), 'F30');
  m.add(lathe([[0.01, 0.5], [0.12, 0.45], [0.2, 0.15], [0.24, 0]], 10).translate(2.6, 2.62, 0), 'F30');
  m.add(box(0.06, 0.4, 0.5, 2.6, 2.95, 0), 'R5');
  // the box headlamp and its lens
  m.add(box(0.75, 0.85, 0.7, 4.75, 3.0, 0), 'F31');
  m.add(box(0.06, 0.5, 0.5, 5.14, 3.0, 0), 'F40', { glow: '#fff0c8' });
  m.add(lathe([[0.34, 0], [0.3, 0.12], [0.01, 0.14]], 8).translate(4.75, 3.42, 0), 'F31');
  // cylinders and steam chests
  for (const s of [-1, 1]) {
    m.add(cyl(0.26, 0.26, 1.1, 10).rotateZ(Math.PI / 2).translate(3.9, 1.05, s * 0.95), 'F31');
    m.add(box(1.0, 0.4, 0.4, 3.9, 1.45, s * 0.92), 'F31');
  }
  // the pilot (cowcatcher) and its beam
  m.add(extrude([[0, 0], [1.25, 0], [0, 0.95]], 1.9).translate(5.2, 0.12, 0), 'F34');
  m.add(box(0.3, 0.3, 2.0, 5.2, 1.15, 0), 'F32');
  // the cab: oxblood, six windows, a flat roof with a raised centre and a brass trim line
  m.add(box(2.5, 2.3, 2.3, -1.6, 2.45, 0), 'F28');
  for (const s of [-1, 1]) for (const x of [-1.1, -2.1]) m.add(box(0.7, 0.75, 0.04, x, 2.85, s * 1.16), 'F15', { glow: '#ffb060' });
  for (const z of [-0.5, 0.5]) m.add(box(0.04, 0.7, 0.55, -0.34, 2.85, z), 'F15', { glow: '#ffb060' });
  m.add(box(2.9, 0.1, 2.8, -1.6, 3.63, 0), 'F31');
  m.add(box(2.9, 0.12, 1.7, -1.6, 3.72, 0), 'F31');
  m.add(box(2.4, 0.1, 0.12, -1.6, 3.6, 1.18), 'F30');
  return m;
}

/** The side rods, which the shader turns round the crank circle. */
function locoRods() {
  const m = new Model('rods');
  for (const s of [-1, 1]) m.add(box(2.0, 0.12, 0.06, 0, 0.56, s * 0.72), 'R5');
  return m;
}

function tenderBody(_lod: number) {
  const m = new Model('Tender');
  m.add(box(5.2, 1.6, 2.3, 0, 1.95, 0), 'F27');
  m.add(box(5.25, 0.12, 2.35, 0, 2.7, 0), 'F30'); // the gold lining band
  m.add(box(3.8, 0.5, 1.9, 0.5, 2.9, 0), 'R1'); // the cordwood load
  m.add(box(5.4, 0.35, 1.1, 0, 1.0, 0), 'F31');
  for (const x of [-1.6, 1.6]) m.add(box(1.6, 0.35, 1.6, x, 0.65, 0), 'F31');
  return m;
}

function coachBody(lod: number, caboose = false) {
  const m = new Model(caboose ? 'Caboose' : 'Coach');
  const L = caboose ? 8 : 13.5, col = caboose ? 'F29' : 'F27';
  m.add(box(L, 2.35, 2.55, 0, 2.35, 0), col);
  m.add(box(L + 0.05, 0.5, 2.6, 0, 2.5, 0), caboose ? 'F32' : 'F33'); // the window band
  const n = caboose ? 3 : 9;
  for (let k = 0; k < n; k++) {
    const x = -L / 2 + 1.0 + ((L - 2) * (k + 0.5)) / n;
    for (const s of [-1, 1]) m.add(box(0.6, 0.7, 0.04, x, 2.55, s * 1.29), 'F15', { glow: '#ffb060' });
  }
  // a shallow arched roof; a clerestory on the coaches, a cupola and stovepipe on the caboose
  m.add(cyl(1.45, 1.45, L + 0.8, lod === 0 ? 12 : 8).rotateZ(Math.PI / 2).scale(1, 0.16, 1).translate(0, 3.55, 0), 'F31');
  if (!caboose) {
    m.add(box(L - 1, 0.42, 1.1, 0, 3.95, 0), 'F31');
    if (lod === 0) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) m.add(box(0.5, 0.2, 0.03, -L / 2 + 1.2 + k * ((L - 2.4) / 7), 3.95, s * 0.56), 'F15', { glow: '#ffb060' });
  } else {
    m.add(box(2.4, 1.1, 1.9, 0, 4.25, 0), col);
    for (const s of [-1, 1]) m.add(box(1.6, 0.45, 0.04, 0, 4.35, s * 0.96), 'F15', { glow: '#ffb060' });
    m.add(box(2.7, 0.1, 2.1, 0, 4.85, 0), 'F31');
    m.add(cyl(0.08, 0.08, 0.9, 6, 1.8, 4.1, 0.6), 'R5');
  }
  // end platforms with brass railings
  for (const e of [-1, 1]) {
    m.add(box(1.0, 0.15, 2.4, e * (L / 2 + 0.5), 1.15, 0), 'R1');
    if (lod === 0) {
      m.add(box(0.06, 0.06, 2.3, e * (L / 2 + 0.95), 2.15, 0), 'F30');
      for (const s of [-1, 1]) m.add(box(0.06, 1.0, 0.06, e * (L / 2 + 0.95), 1.65, s * 1.12), 'F30');
    }
  }
  m.add(box(L, 0.3, 1.2, 0, 1.05, 0), 'F31');
  for (const x of [-L / 2 + 2.2, L / 2 - 2.2]) m.add(box(2.2, 0.35, 1.6, x, 0.65, 0), 'F31');
  return m;
}

/** One car of the Mail: its body, its extent along x (front, back), its two pivots and its wheels. */
interface Car {
  body: (lod: number) => Model;
  front: number; back: number;
  pivots: [number, number];
  wheels: { x: number; z: number; r: number; w: number; red: boolean }[];
}

const truckWheels = (xs: number[], r: number, red = false) => xs.flatMap((x) => [-0.55, 0.55].map((z) => ({ x, z, r, w: 0.1, red })));
const coachCar = (caboose: boolean): Car => {
  const L = caboose ? 8 : 13.5, t = L / 2 - 2.2;
  return {
    body: (lod) => coachBody(lod, caboose), front: L / 2 + 1, back: -L / 2 - 1, pivots: [t, -t],
    wheels: truckWheels([t - 0.6, t + 0.6, -t - 0.6, -t + 0.6], 0.38),
  };
};
/** loco, tender, two coaches and the caboose, front to back (LANDMARKS 2.3) */
export const CARS: Car[] = [
  {
    body: locoBody, front: 6.45, back: -2.85, pivots: [3.95, -0.9],
    wheels: [...[-0.9, 0.9].flatMap((x) => [-0.62, 0.62].map((z) => ({ x, z, r: 0.56, w: 0.12, red: true }))), ...truckWheels([3.5, 4.4], 0.33, true)],
  },
  { body: tenderBody, front: 2.7, back: -2.7, pivots: [1.6, -1.6], wheels: truckWheels([-2.1, -1.1, 1.1, 2.1], 0.38, true) },
  coachCar(false),
  coachCar(false),
  coachCar(true),
];
/** the gap between couplers (m) */
const COUPLE = 0.5;
/** each car's origin, in metres behind the locomotive's front (the pilot's tip) */
export const CAR_BACK: number[] = (() => {
  const out: number[] = [];
  let edge = 0; // the front of the next car, metres behind the loco's front
  for (const c of CARS) { out.push(edge + c.front); edge += c.front - c.back + COUPLE; }
  return out;
})();
export const TRAIN_LENGTH = CAR_BACK[CAR_BACK.length - 1] - CARS[CARS.length - 1].back;
/** the stack's top, in the locomotive's frame: the steam emitter (§9.6) */
export const STACK = { x: 4.55, y: 4.2, z: 0 };
/** the headlamp's lens, in the locomotive's frame */
const LAMP_AT = { x: 5.25, y: 3.0, z: 0 };

/** The Mail's bodies (the five cars, each in its own frame) and its wheel, for one level. */
export function mailModels(lod: number) {
  const bodies = CARS.map((c) => c.body(lod));
  const wheel = new Model(`wheel${lod}`);
  wheel.add(discWheel(1, 1, lod === 0 ? 12 : 6), 'F32');
  return { bodies, rods: locoRods(), wheel };
}

/** The triangles the Mail draws at a level: the five bodies and the rods, plus 40 wheels. */
export function mailTriangles(lod: number) {
  const { bodies, rods, wheel } = mailModels(lod);
  return bodies.reduce((n, b) => n + b.triangles(), rods.triangles()) + 40 * wheel.triangles();
}

/** Concatenate baked geometries, tagging each vertex with its car (aCar) and whether it is a side rod (aRod). */
function concatCars(parts: { g: THREE.BufferGeometry; car: number; rod: number }[]) {
  let verts = 0, idx = 0;
  for (const { g } of parts) { verts += g.getAttribute('position').count; idx += g.index!.count; }
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uv = new Float32Array(verts * 2);
  const tile = new Uint16Array(verts * 4), glow = new Uint8Array(verts * 3), car = new Float32Array(verts), rodA = new Float32Array(verts);
  const index = new Uint32Array(idx);
  let vo = 0, io = 0;
  for (const { g, car: c, rod: r } of parts) {
    const n = g.getAttribute('position').count;
    pos.set(g.getAttribute('position').array as Float32Array, vo * 3);
    nor.set(g.getAttribute('normal').array as Float32Array, vo * 3);
    uv.set(g.getAttribute('uv').array as Float32Array, vo * 2);
    tile.set(g.getAttribute('aTile').array as Uint16Array, vo * 4);
    glow.set(g.getAttribute('aGlow').array as Uint8Array, vo * 3);
    car.fill(c, vo, vo + n);
    rodA.fill(r, vo, vo + n);
    const I = g.index!;
    for (let i = 0; i < I.count; i++) index[io++] = I.getX(i) + vo;
    vo += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('aTile', new THREE.Float16BufferAttribute(tile, 4));
  out.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3, true));
  out.setAttribute('aCar', new THREE.BufferAttribute(car, 1));
  out.setAttribute('aRod', new THREE.BufferAttribute(rodA, 1));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

const MAIL_DECL = 'attribute float aCar;\nattribute float aRod;\nuniform mat4 uCar[5];\nuniform vec2 uCrank;';
const MAIL_MOVE = `
  mat4 wwCar = uCar[int(aCar + 0.5)];
  transformed.xy += aRod * uCrank;
  transformed = (wwCar * vec4(transformed, 1.0)).xyz;`;

/** The Mail's body material (the atlas material plus the cars' matrices) and its shadow's depth material. */
function mailMaterials(uLights: THREE.IUniform<number>, uCar: THREE.IUniform<THREE.Matrix4[]>, uCrank: THREE.IUniform<THREE.Vector2>) {
  const body = new THREE.MeshStandardMaterial({ map: atlasTexture(), roughness: 0.6, metalness: 0 });
  body.name = 'ww.mail';
  body.onBeforeCompile = (sh) => {
    patchShader(sh, 'arch', uLights);
    sh.uniforms.uCar = uCar;
    sh.uniforms.uCrank = uCrank;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${MAIL_DECL}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = mat3(uCar[int(aCar + 0.5)]) * objectNormal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${MAIL_MOVE}`);
  };
  body.customProgramCacheKey = () => 'ww.mail';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.name = 'ww.mail-depth';
  depth.onBeforeCompile = (sh) => {
    sh.uniforms.uCar = uCar;
    sh.uniforms.uCrank = uCrank;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${MAIL_DECL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${MAIL_MOVE}`);
  };
  depth.customProgramCacheKey = () => 'ww.mail-depth';
  return { body, depth };
}

// ---------------------------------------------------------------- the idling engine (§9.6; Tier 1b)

/** The idling engine on the siding, in world space: the Mail's loco and tender at LOD1 with their wheels
 *  (6-sided discs, in the body: the engine never moves) and the side rods, facing west. */
export function idlerModel(track: Track) {
  const m = new Model('Idling engine');
  const y = sidingRail(track), front = IDLER.x - IDLER.half;
  for (const i of [0, 1]) {
    const c = CARS[i], car = c.body(1);
    for (const w of c.wheels) car.add(discWheel(w.r, w.w, 6).translate(w.x, w.r, w.z), w.red ? 'F32' : 'F31');
    if (i === 0) car.addModel(locoRods(), mat4(0.22, 0, 0));
    m.addModel(car, mat4(front + CAR_BACK[i], y, IDLER.z, Math.PI));
  }
  return m;
}

/** The idling engine's stack top (world): where its steam rises (for P7's puffs). */
export function idlerSteam(track: Track) {
  return { x: IDLER.x - IDLER.half + CAR_BACK[0] - STACK.x, y: sidingRail(track) + STACK.y, z: IDLER.z };
}

// ---------------------------------------------------------------- the driver (§9.6, D17, retuned by the critic)

/** focus car's progress p (road s) -> where the locomotive should be (line metres from x +100). Over the
 *  gorge (2,080-2,484) a train on its target is ~55 m ahead of a car on the gate's line; at 760 (the corner
 *  before the Washout) the train eases off, so it doesn't run past its place when the car brakes there. */
export const MAIL_TABLE: [p: number, m: number][] = [[0, 0], [300, 230], [760, 620], [870, 745], [1966, 1700], [2080, 1800], [2484, 2010], [3976, 2800]];
export const MAIL_DRIVE = {
  /** top speed (m/s), acceleration and braking (m/s²) */
  cap: 48, acc: 3.5, brake: 2.5,
  /** over the gorge (progress between the lip and the landing) it may run to `glideCap` m/s, accelerate at
   *  `glideAcc` and brake at `glideBrake`: the car may cruise across at its launch speed (~34 m/s, 6.4 s),
   *  dive at once (to 78 m/s, 4.1 s) or anything between, and the loco must hold its place ahead of the car
   *  through the glide (§9.6); after it, a train above `cap` brakes at `glideBrake` back down to it */
  glideCap: 75, glideAcc: 14, glideBrake: 12, glideFrom: 2060, glideTo: 2484,
  /** over the gorge it also follows the target's own pace (feed-forward), smoothed over 1/`rateK` s */
  rateK: 4,
  /** never below `creep` m/s while the target is more than `creepGap` m ahead */
  creep: 3, creepGap: 5,
  /** the speed it wants: gain × the gap to its target (m/s per m) */
  gain: 0.8,
  /** fixed integration step (s) */
  step: 1 / 60,
  /** snap to the target when p jumps by more than this in a frame (m), or the clock by more than `snapTime` s */
  snapJump: 200, snapTime: 2,
  /** after the finish (road s) it runs on to the water stop (line metres) */
  finish: 3976, waterStop: 3411,
};

/** The target for progress p (piecewise linear; after the finish, the water stop). */
export function mailTarget(p: number): number {
  if (p >= MAIL_DRIVE.finish) return MAIL_DRIVE.waterStop;
  const t = MAIL_TABLE;
  if (p <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (p <= t[i][0]) return t[i - 1][1] + ((p - t[i - 1][0]) / (t[i][0] - t[i - 1][0])) * (t[i][1] - t[i - 1][1]);
  return t[t.length - 1][1];
}

/** The focus car's progress: the road's s at its nearest sample, or, while it glides over the gorge (within
 *  12 m of the gate's line, between its ends, more than 10 m off the road), s along the gate's line
 *  from the lip (2,080) to the landing (2,484), so it never jumps to the road round the gorge. */
export function focusProgress(track: Track, x: number, y: number, z: number): number {
  const i = track.nearestGlobal(x, z);
  const g = track.gates[0];
  if (g) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const t = ((x - ax) * dx + (z - az) * dz) / l2;
    const off = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    // over the gap: off the road's sample by more than its half width (the gliding car can be lower than the
    // road round the gorge, so a height test misses it mid-glide)
    if (t > 0 && t < 1 && off < 12 && Math.hypot(x - track.x[i], z - track.z[i]) > 10) {
      const s0 = track.sAt(g.launch), s1 = track.sAt(g.land);
      return s0 + t * (s1 - s0);
    }
  }
  return track.sAt(i);
}

/** The Mail's driver: integrates in fixed steps toward mailTarget(p). Pure (no three.js state). */
export class MailDriver {
  /** the locomotive's front, line metres from x +100 */
  pos = 0;
  /** speed along the line (m/s, never negative) */
  v = 0;
  /** the last progress it was given, and the target for it */
  p = 0;
  target = 0;
  /** how many snaps so far (tests read it) */
  snaps = 0;
  private lastT = NaN;
  private lastP = NaN;
  private acc = 0;
  /** set by a snap: the next step starts the train at its target's pace instead of from a standstill */
  private fresh = false;
  /** the target's pace (m/s), smoothed */
  private rate = 0;

  /** Put the train on its target for p, standing (a restart; a car placed by a capture script). */
  snap(p: number) {
    this.p = p;
    this.target = this.pos = mailTarget(p);
    this.v = 0;
    this.acc = 0;
    this.rate = 0;
    this.fresh = true;
    this.snaps++;
  }

  /** Advance to clock time t with the focus car's progress p. */
  update(t: number, p: number) {
    const D = MAIL_DRIVE;
    if (Number.isNaN(this.lastT) || Math.abs(t - this.lastT) > D.snapTime || Math.abs(p - this.lastP) > D.snapJump || t < this.lastT) {
      this.lastT = t;
      this.lastP = p;
      this.snap(p);
      return;
    }
    const dt = t - this.lastT;
    this.acc += dt;
    this.lastT = t;
    this.lastP = p;
    this.p = p;
    const prev = this.target;
    this.target = mailTarget(p);
    // after a snap (a car dropped mid-route by a capture script, a restart) the train rolls at its target's
    // pace at once: from a standstill it would need ~10 s to match a racing car and be left 150 m behind (fix1)
    // (not at the platform: at a race's start it pulls away from a standstill)
    if (this.fresh && dt > 0) {
      this.fresh = false;
      if (p > MAIL_TABLE[1][0]) this.v = this.rate = Math.max(0, Math.min(D.cap, (this.target - prev) / dt));
    } else if (dt > 0) this.rate += ((this.target - prev) / dt - this.rate) * Math.min(1, dt * D.rateK);
    const glide = p >= D.glideFrom && p < D.glideTo;
    // (and after the glide, a train still running faster than its road cap brakes as hard back down to it)
    const cap = glide ? D.glideCap : D.cap, acc = glide ? D.glideAcc : D.acc, brake = glide || this.v > D.cap ? D.glideBrake : D.brake;
    let steps = 0;
    while (this.acc >= D.step && steps < 240) {
      this.acc -= D.step;
      steps++;
      const gap = this.target - this.pos;
      let want = Math.max(-cap, Math.min(cap, (glide ? Math.max(0, this.rate) : 0) + gap * D.gain));
      if (gap > D.creepGap) want = Math.max(want, D.creep);
      this.v = want > this.v ? Math.min(want, this.v + acc * D.step) : Math.max(want, this.v - brake * D.step);
      if (this.v < 0) this.v = 0;
      this.pos += this.v * D.step;
    }
  }
}

// ---------------------------------------------------------------- mailState, for the puffs (P7)

export interface MailState {
  /** the Mail is built on this route */
  active: boolean;
  /** the stack's top, world (the steam emitter, LANDMARKS 2.3) */
  x: number; y: number; z: number;
  /** speed along the line (m/s) and the train's heading (unit, horizontal) */
  speed: number; dx: number; dz: number;
  /** 0..1: the exhaust beat (four chuffs to a turn of the driving wheels) */
  chuff: number;
  /** the locomotive's front, line metres from the depot */
  pos: number;
  /** the clock time of the last whistle plume (blown as the focus car passes Depot Corner), -Infinity before */
  whistleAt: number;
}

const STATE: MailState = { active: false, x: 0, y: 0, z: 0, speed: 0, dx: -1, dz: 0, chuff: 0, pos: 0, whistleAt: -Infinity };
/** The Mail's state this frame (shared; don't keep a reference past the frame). */
export const mailState = (): MailState => STATE;

/** Depot Corner, where the whistle blows: sprint s and loop s */
const DEPOT_CORNER = { sprint: 226, loop: 190 };

// ---------------------------------------------------------------- the Mail as an extra

/** a soft round sprite for the headlamp's halo (a DataTexture: no canvas) */
let haloTex: THREE.DataTexture | null = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const N = 32, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2);
    const a = Math.max(0, 1 - r) ** 2;
    const o = (y * N + x) * 4;
    d[o] = d[o + 1] = d[o + 2] = 255;
    d[o + 3] = Math.round(a * 255);
  }
  haloTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  haloTex.needsUpdate = true;
  return haloTex;
}

function mail(track: Track, ctx: ExtrasContext): CityExtra {
  const sprint = isSprint(track);
  const pi = Math.max(0, presetIndex(ctx.preset));
  const mats = wwMaterials(ctx.preset);
  const uCar: THREE.IUniform<THREE.Matrix4[]> = { value: CARS.map(() => new THREE.Matrix4()) };
  const uCrank: THREE.IUniform<THREE.Vector2> = { value: new THREE.Vector2() };
  const mm = mailMaterials(mats.uLights, uCar, uCrank);

  const levels = [0, 1].map((lod) => {
    const { bodies, rods, wheel } = mailModels(lod);
    const parts = bodies.map((b, car) => ({ g: b.bake({ cutoutAsOpaque: true }).opaque, car, rod: 0 }));
    parts.push({ g: rods.bake().opaque, car: 0, rod: 1 });
    return { body: concatCars(parts), wheel: wheel.bake().opaque };
  });
  const body = new THREE.Mesh(levels[0].body, mm.body);
  body.name = 'wildwest-mail';
  body.frustumCulled = false;
  body.castShadow = ctx.shadows;
  body.receiveShadow = true;
  body.customDepthMaterial = mm.depth;
  const WHEELS = CARS.reduce((n, c) => n + c.wheels.length, 0);
  const wheels = new THREE.InstancedMesh(levels[0].wheel, mats.arch, WHEELS);
  wheels.name = 'wildwest-mail-wheels';
  wheels.frustumCulled = false;
  const iron = new THREE.Color(0.22, 0.2, 0.19), white = new THREE.Color(1, 1, 1);
  let k = 0;
  for (const c of CARS) for (const w of c.wheels) wheels.setColorAt(k++, w.red ? white : iron);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: '#ffe2a8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.name = 'wildwest-mail-headlamp';
  halo.scale.setScalar(1.8);
  halo.visible = false;
  const object = new THREE.Group();
  object.name = 'wildwest-mail';
  object.add(body, wheels, halo);

  const driver = new MailDriver();
  const near = NEAR.mail[pi];
  // per-frame scratch (no allocation in update)
  const pa: RailPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0, seg: 0 }, pb: RailPoint = { ...pa };
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const eye = new THREE.Vector3(), tmp = new THREE.Vector3(), mid = new THREE.Vector3();
  const wm = new THREE.Matrix4(), rot = new THREE.Matrix4(), scl = new THREE.Matrix4();
  let lod = 0, lastS = NaN;

  const placeCars = (pos: number) => {
    for (let i = 0; i < CARS.length; i++) {
      const c = CARS[i];
      const origin = pos - CAR_BACK[i];
      railAt(origin + c.pivots[0], pa);
      railAt(origin + c.pivots[1], pb);
      X.set(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z);
      if (X.lengthSq() < 1e-6) X.set(pa.dx, 0, pa.dz);
      X.normalize();
      Y.copy(up).addScaledVector(X, -X.y).normalize();
      Z.crossVectors(X, Y);
      const f = -c.pivots[1];
      uCar.value[i].makeBasis(X, Y, Z).setPosition(pb.x + X.x * f, pb.y + X.y * f, pb.z + X.z * f);
    }
  };

  const update = (time: number, atm: Atmosphere, camera: THREE.Camera, focus?: THREE.Vector3) => {
    mats.uLights.value = atm.lights;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const f = focus ?? eye;
    const s = track.sAt(track.nearestGlobal(f.x, f.z));
    if (sprint) driver.update(time, focusProgress(track, f.x, f.y, f.z));
    // the whistle plume as the focus car passes Depot Corner
    const corner = sprint ? DEPOT_CORNER.sprint : DEPOT_CORNER.loop;
    if (lastS < corner && s >= corner && s - lastS < 30) STATE.whistleAt = time;
    lastS = s;
    const pos = driver.pos;
    placeCars(pos);
    // the wheels: each car's matrix, then the wheel's place, its spin and its size
    let n = 0;
    for (let i = 0; i < CARS.length; i++) {
      const cw = CARS[i].wheels;
      for (let j = 0; j < cw.length; j++) {
        const w = cw[j];
        rot.makeRotationZ(-(pos / w.r) % (Math.PI * 2));
        scl.makeScale(w.r, w.r, w.w);
        wm.makeTranslation(w.x, w.r, w.z).multiply(rot).multiply(scl).premultiply(uCar.value[i]);
        wheels.setMatrixAt(n++, wm);
      }
    }
    wheels.instanceMatrix.needsUpdate = true;
    const theta = pos / 0.56;
    uCrank.value.set(0.22 * Math.cos(theta), 0.22 * Math.sin(theta));
    // the level and whether it shows at all
    mid.set(0, 0, 0).applyMatrix4(uCar.value[2]);
    const dist = mid.distanceTo(eye);
    const want = dist < near ? 0 : 1;
    if (want !== lod) { lod = want; body.geometry = levels[lod].body; wheels.geometry = levels[lod].wheel; }
    object.visible = dist < 3000;
    // the headlamp's halo, and the state the puffs read
    const L = uCar.value[0];
    halo.position.set(LAMP_AT.x, LAMP_AT.y, LAMP_AT.z).applyMatrix4(L);
    halo.visible = atm.lights > 0.05;
    (halo.material as THREE.SpriteMaterial).opacity = Math.min(1, atm.lights * 1.4);
    tmp.set(STACK.x, STACK.y, STACK.z).applyMatrix4(L);
    STATE.active = true;
    STATE.x = tmp.x; STATE.y = tmp.y; STATE.z = tmp.z;
    STATE.speed = driver.v;
    STATE.dx = L.elements[0]; STATE.dz = L.elements[2];
    STATE.chuff = ((theta / (Math.PI * 2)) * 4) % 1;
    STATE.pos = pos;
  };
  // in place for the first frame (the title and the grid: p 0, at the platform)
  placeCars(0);

  return {
    object,
    update,
    setShadows(on: boolean) { body.castShadow = on; },
    dispose() {
      for (const l of levels) { l.body.dispose(); l.wheel.dispose(); }
      mm.body.dispose(); mm.depth.dispose();
      (halo.material as THREE.SpriteMaterial).dispose();
      wheels.dispose();
      object.clear();
      mats.release();
      STATE.active = false;
    },
  };
}

// ---------------------------------------------------------------- the area's extras

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const out: CityExtra[] = [ribbon(track, ctx), telegraph(track, ctx), mail(track, ctx)];
  if (isSprint(track)) {
    out.push(deferZones('wildwest-rail-zones', ctx, [
      (): ZoneSpec => ({ id: 'wildwest-zone-wash', lods: [washModel(track, 0), washModel(track, 1)], near: NEAR.works, shadows: 'lod0' }),
      (): ZoneSpec => ({ id: 'wildwest-zone-sundown-trestle', lods: [sundownTrestleModel(track, 0), sundownTrestleModel(track, 1)], near: NEAR.trestle, shadows: 'lod0' }),
    ]));
  }
  return out;
}
