// The fabric's one building geometry (LANDMARKS 10.1) and its material. Every building is one
// instance of a template whose vertices carry a metre offset and a fraction of the building's size
// (w, h, d): the vertex shader places them, so the ground floor stays 4.6 m tall, the cornice
// 0.6 m and the roofs their own size whatever the building's. Three roof variants (zinc mansard,
// terracotta tiles, flat with a parapet) share the draw; the others collapse per instance. The
// material is M_CITY_I's (atlas A, the window lights, wet stone) with the placing and the
// per-instance façade, ground-floor cells and wall class added on top.

import * as THREE from 'three';
import { M_CITY_I, MAT } from '../materials';
import { CELL_A, cellRect } from '../atlas';
import { GROUND_H, ROOF_RISE } from './layout';

/** One corner of a template face: a metre offset and a fraction of (w, h, d). */
type Pt = { o: [number, number, number]; f: [number, number, number] };
const P = (fx: number, fy: number, fz: number, ox = 0, oy = 0, oz = 0): Pt => ({ o: [ox, oy, oz], f: [fx, fy, fz] });

/** How a template face is painted. part: 0 ground floor, 1 upper storeys, 2 its own cell and class, 3 the roof (by kind). */
interface Face {
  part: 0 | 1 | 2 | 3;
  /** the piece's base height (frac of h, metres): uv.y is the height above it */
  base: [number, number];
  /** roof variant (-1: every building) */
  roof: number;
  cell?: number;
  cls?: number;
  tile?: [number, number];
}

const NOMINAL: [number, number, number] = [20, 24, 16];

class Template {
  pos: number[] = []; frac: number[] = []; nor: number[] = []; col: number[] = []; cell: number[] = [];
  tile: number[] = []; info: number[] = [];

  tri(a: Pt, b: Pt, c: Pt, face: Face, out: [number, number, number]) {
    const w = (p: Pt) => new THREE.Vector3(p.o[0] + p.f[0] * NOMINAL[0], p.o[1] + p.f[1] * NOMINAL[1], p.o[2] + p.f[2] * NOMINAL[2]);
    const A = w(a), B = w(b), Cc = w(c);
    const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(Cc, A)).normalize();
    let pts = [a, b, c];
    if (n.dot(new THREE.Vector3(...out)) < 0) { pts = [a, c, b]; n.negate(); }
    const rect = cellRect('A', face.cell ?? CELL_A.FLAT);
    for (const p of pts) {
      this.pos.push(...p.o);
      this.frac.push(...p.f);
      this.nor.push(n.x, n.y, n.z);
      // darker at the foot of the walls
      const shade = p.f[1] === 0 && p.o[1] < 0.5 ? 0.8 : 1;
      this.col.push(shade, shade, shade);
      this.cell.push(...rect);
      this.tile.push(...(face.tile ?? [4, 4]));
      // part (+ 8 when the base is at the wall top), roof variant, class, base offset (m)
      this.info.push(face.part + 8 * face.base[0], face.roof, face.cls ?? MAT.STONE, face.base[1]);
    }
  }
  quad(a: Pt, b: Pt, c: Pt, d: Pt, face: Face, out: [number, number, number]) {
    this.tri(a, b, c, face, out);
    this.tri(a, c, d, face, out);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    const n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aFrac', new THREE.Float32BufferAttribute(this.frac, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const cell = new Uint16Array(this.cell.length);
    for (let i = 0; i < cell.length; i++) cell[i] = Math.round(this.cell[i] * 65535);
    g.setAttribute('aCell', new THREE.BufferAttribute(cell, 4, true));
    g.setAttribute('aTile', new THREE.Float32BufferAttribute(this.tile, 2));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 4));
    return g;
  }
}

const SIDES: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** A band of wall round the four sides, `o` m proud of the walls, from y0 to y1 (each [frac, m]). */
function ring(t: Template, y0: [number, number], y1: [number, number], o: number, face: Face, top?: [number, number], inset = 0) {
  for (const [sx, sz] of SIDES) {
    // the side's two ends, along its tangent
    const tx = sz, tz = -sx;
    const end = (k: number, y: [number, number], off: number) =>
      P(sx * 0.5 + tx * 0.5 * k, y[0], sz * 0.5 + tz * 0.5 * k, sx * off + tx * off * k, y[1], sz * off + tz * off * k);
    const o1 = top ? -inset : o;
    t.quad(end(-1, y0, o), end(1, y0, o), end(1, y1, o1), end(-1, y1, o1), face, [sx, top ? 0.4 : 0, sz]);
  }
}

/** A flat rectangle at height y ([frac, m]), `o` m beyond the walls (negative: inside). */
function lid(t: Template, y: [number, number], o: number, face: Face) {
  t.quad(P(-0.5, y[0], -0.5, -o, y[1], -o), P(0.5, y[0], -0.5, o, y[1], -o), P(0.5, y[0], 0.5, o, y[1], o), P(-0.5, y[0], 0.5, -o, y[1], o), face, [0, 1, 0]);
}

const PLINTH = -4;

/** The near building: ground floor, storeys, cornice and the three roofs (50 triangles, about 34 drawn). */
export function buildingGeometry(): THREE.BufferGeometry {
  const t = new Template();
  const all = -1;
  ring(t, [0, PLINTH], [0, GROUND_H], 0, { part: 0, base: [0, 0], roof: all });
  ring(t, [0, GROUND_H], [1, 0], 0, { part: 1, base: [0, GROUND_H], roof: all });
  const cornice = { part: 2 as const, cell: CELL_A.CORNICE, cls: MAT.STONE, tile: [3, 0.6] as [number, number], roof: all };
  ring(t, [1, -0.6], [1, 0], 0.4, { ...cornice, base: [1, -0.6] });
  // 0: the zinc mansard, its flat top
  const zinc = { part: 2 as const, cell: CELL_A.ROOF_ZINC_MANSARD, cls: MAT.ZINC, tile: [3.4, 3.6] as [number, number], base: [1, 0] as [number, number], roof: 0 };
  ring(t, [1, 0], [1, ROOF_RISE[0]], 0.4, zinc, [1, ROOF_RISE[0]], 1.6);
  lid(t, [1, ROOF_RISE[0]], -1.6, { part: 2, cell: CELL_A.ZINC_SEAM, cls: MAT.ZINC, base: [1, ROOF_RISE[0]], roof: 0 });
  // 1: terracotta tiles, the ridge along x, gables flush with the walls
  {
    const r = ROOF_RISE[1], e = 0.4;
    const tiles: Face = { part: 2, cell: CELL_A.ROOF_TILES, cls: MAT.BRICK, base: [1, 0], roof: 1 };
    for (const sz of [-1, 1]) {
      t.quad(P(-0.5, 1, sz * 0.5, -e, 0, sz * e), P(0.5, 1, sz * 0.5, e, 0, sz * e), P(0.5, 1, 0, e, r, 0), P(-0.5, 1, 0, -e, r, 0), tiles, [0, 1, sz]);
    }
    for (const sx of [-1, 1]) {
      t.tri(P(sx * 0.5, 1, -0.5), P(sx * 0.5, 1, 0.5), P(sx * 0.5, 1, 0, 0, r, 0), { part: 1, base: [0, GROUND_H], roof: 1 }, [sx, 0, 0]);
    }
  }
  // 2: flat, a parapet and gravel
  ring(t, [1, 0], [1, ROOF_RISE[2]], 0.4, { ...cornice, tile: [3, 1], base: [1, 0], roof: 2 });
  lid(t, [1, 0.15], 0.4, { part: 2, cell: CELL_A.ROOF_GRAVEL, cls: MAT.STONE, base: [1, 0.15], roof: 2 });
  return t.geometry();
}

/** The far building (and the shadow proxy): walls and a roof-coloured top, 10 triangles. */
export function farGeometry(): THREE.BufferGeometry {
  const t = new Template();
  ring(t, [0, PLINTH], [1, 1.2], 0, { part: 1, base: [0, GROUND_H], roof: -1 });
  lid(t, [1, 1.2], 0, { part: 3, base: [1, 1.2], roof: -1 });
  return t.geometry();
}

// ---------------------------------------------------------------------------------------------
// the material

const HEAD = /* glsl */ `
attribute vec3 aFrac;
attribute vec4 aInfo;
attribute vec4 iSize;
attribute vec4 iStyle;
`;
/** place the vertex by the instance's size; collapse the other roofs */
const PLACE = /* glsl */ `
transformed = position + aFrac * iSize.xyz;
if (aInfo.y > -0.5 && abs(aInfo.y - iStyle.w) > 0.5) transformed = vec3(0.0);
`;
/** uv in metres (walls: along the wall and up from the piece's base; flat: plan), the instance's cells and class */
const PAINT = /* glsl */ `
{
  vec3 fN = normalize(normal);
  float aPart = mod(aInfo.x, 8.0);
  float fBase = step(7.5, aInfo.x) * iSize.y + aInfo.w;
  vec2 fT = vec2(fN.z, -fN.x);
  float fL = length(fT);
  fT = fL > 0.001 ? fT / fL : vec2(1.0, 0.0);
  vUvM = abs(fN.y) > 0.7 ? transformed.xz : vec2(dot(transformed.xz, fT), transformed.y - fBase);
  vSeed = iSize.w;
  float fCell = -1.0;
  if (aPart > 2.5) fCell = iStyle.w < 0.5 ? ${CELL_A.ROOF_ZINC_MANSARD}.0 : iStyle.w < 1.5 ? ${CELL_A.ROOF_TILES}.0 : ${CELL_A.ROOF_GRAVEL}.0;
  float fC = iStyle.x;
  if (aPart < 0.5) fCell = mod(fC, 64.0);
  else if (aPart < 1.5) fCell = floor(fC / 64.0);
  if (fCell > -0.5) {
    float fCol = mod(fCell, 8.0), fRow = floor(fCell / 8.0 + 0.01);
    float fK = 0.125, fG = 0.125 / 16.0;
    vCell = vec4(fCol * fK + fG, fRow * fK + fG, fK - 2.0 * fG, fK - 2.0 * fG);
    vTile = fRow < 0.5 ? vec2(3.4, 3.6) : fRow < 1.5 ? vec2(4.2, 4.6) : (fRow > 2.5 && fRow < 3.5) ? vec2(3.0, 4.0) : vec2(4.0);
  }
  int fMi = int(aInfo.z + 0.5);
  if (aPart < 1.5) fMi = int(iStyle.z + 0.5);
  else if (aPart > 2.5) fMi = iStyle.w < 0.5 ? ${MAT.ZINC} : iStyle.w < 1.5 ? ${MAT.BRICK} : ${MAT.STONE};
  vMA = uMatA[fMi]; vMB = uMatB[fMi]; vMat = float(fMi);
  // the instance's tint (iStyle.y: 0..1 value and warmth)
  float fV = 0.92 + 0.16 * fract(iStyle.y * 7.31), fW = (iStyle.y - 0.5) * 0.1;
  vColor.xyz *= vec3(fV * (1.0 + fW), fV, fV * (1.0 - fW));
}
`;

function makeFabric() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.name = 'madrid-fabric';
  m.onBeforeCompile = (sh, r) => {
    M_CITY_I.onBeforeCompile(sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      // WebGL has 16 attribute slots: the fabric's own placing and painting replace these four
      .replace(/attribute float (aMat|aSeed|aVar|iKind);/g, '#define $1 0.0')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`)
      .replace('#include <project_vertex>', `${PAINT}\n#include <project_vertex>`);
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

function makeDepth() {
  const m = new THREE.MeshDepthMaterial();
  m.name = 'madrid-fabric-depth';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aFrac;\nattribute vec4 iSize;\n')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = position + aFrac * iSize.xyz;');
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

/** The fabric's material (shared; never dispose it) and its shadow-pass twin. */
export const M_FABRIC = makeFabric();
export const M_FABRIC_DEPTH = makeDepth();
