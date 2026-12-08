// Fewer draw calls for a car, with nearly the same picture (CarVisual.setMerge, built in
// carModel.ts; its MergeLevel says what each level changes on screen).
//
// A car is built as many meshes and three.js draws each one by itself: about 20 calls a car, and 10
// more in the sun's shadow pass, so six cars on a grid cost about as much as the whole world.
// Here one mesh stands in for several: it holds copies of their triangles, laid once in the frame of
// the car's body. A part that moves (a wheel spins, steers and rides its suspension; a Driftwing panel
// folds out) rides a bone that follows the group moving it, so the copy moves just as the part does.
// The parts a stand-in draws for stay where they were, on a layer no camera draws: they can come back
// at any time, and photo mode still measures the car by them. A stand-in hangs in the car's tree only
// while it is drawn, so nothing that walks the tree (a Box3, a raycast) meets one that isn't.
//
// Exactness: a bone's matrix is its part's transform relative to the body now, times the inverse of
// the one it was laid in, worked out in double precision from the groups' own matrices. (Bones made
// from world matrices, hundreds of metres out, lose single precision and moved pixels.) The body's
// own bone is an exact identity, so its triangles come out bit for bit as they were. Even so, a
// skinned draw isn't worked out exactly as the draws it replaces (another shader, and a rounding
// step on the moving parts), so an edge pixel can move a little now and then.

import * as THREE from 'three';

/** The layer the sun's shadow camera draws besides 0 and no other camera does: world.ts turns it on
 *  there (as SCENERY_SHADOW_LAYER, for the trees' shadow copies). */
export const SHADOW_LAYER = 7;
/** A layer no camera draws: the meshes a stand-in draws for wait here. */
export const SPARE_LAYER = 31;

/** Whether a mesh draws other meshes' triangles (one of a car's merged draws): whatever measures a
 *  car should count the meshes it stands in for instead (they are still there, on SPARE_LAYER). */
export function isStandIn(o: THREE.Object3D) {
  return o.userData.standIn === true;
}

/** o's transform in the root's frame, from the local matrices below the root. */
function toRoot(o: THREE.Object3D, root: THREE.Object3D, out: THREE.Matrix4) {
  out.copy(o.matrix);
  for (let p = o.parent; p && p !== root; p = p.parent) out.premultiply(p.matrix);
  return out;
}

/** Whether o and every group between it and the root are visible. */
function shown(o: THREE.Object3D, root: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) if (!p.visible) return false;
  return true;
}

const IDENTITY = new THREE.Matrix4();

/** The bones of a car's stand-ins. Bone i follows parts[i] (the body, a wheel's spin group...): its
 *  matrix is that part's transform in `space` (the stand-ins' parent, the frame they were laid in) now,
 *  times its inverse at rest. The space's own bone is an exact identity, and a part that doesn't show
 *  (a folded Driftwing) squashes its triangles to a point, which draws nothing.
 *  The bones three.js holds are placeholders it only counts: update() reads the parts. */
export class PartSkeleton extends THREE.Skeleton {
  readonly parts: THREE.Object3D[];
  readonly space: THREE.Object3D;
  private readonly root: THREE.Object3D;
  private readonly spaceInv = new THREE.Matrix4();
  private readonly tmp = new THREE.Matrix4();
  private readonly m = new THREE.Matrix4();

  constructor(parts: THREE.Object3D[], space: THREE.Object3D, root: THREE.Object3D) {
    super(parts.map(() => new THREE.Bone()), parts.map(() => new THREE.Matrix4()));
    this.parts = parts;
    this.space = space;
    this.root = root;
    parts.forEach((p, i) => { if (p !== space) this.relative(p, this.boneInverses[i]).invert(); });
  }

  /** o's transform in the space's frame (from the matrices as they are now). */
  relative(o: THREE.Object3D, out: THREE.Matrix4) {
    if (o === this.space) return out.identity();
    toRoot(this.space, this.root, this.spaceInv).invert();
    return out.multiplyMatrices(this.spaceInv, toRoot(o, this.root, this.tmp));
  }

  /** three.js calls this once a render, after it has brought every matrix up to date. */
  override update() {
    const m = this.m, out = this.boneMatrices;
    if (!out) return;
    toRoot(this.space, this.root, this.spaceInv).invert();
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (p === this.space) m.identity();
      else if (!shown(p, this.root)) m.makeScale(0, 0, 0);
      else m.multiplyMatrices(this.spaceInv, toRoot(p, this.root, this.tmp)).multiply(this.boneInverses[i]);
      m.toArray(out, i * 16);
    }
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

/** A piece of a stand-in: an original mesh's triangles as they lie now, riding a bone. */
export interface Piece {
  mesh: THREE.Mesh;
  bone: number;
  /** only its first `count` indices (the range its shadow is drawn from) */
  count?: number;
  /** every uv set to this (a texel of an atlas) */
  uv?: readonly [number, number];
}

const indexCount = (g: THREE.BufferGeometry) => g.index?.count ?? g.getAttribute('position').count;

/** One geometry, in the skeleton's space, out of the pieces' triangles in their order: positions,
 *  and normals and uvs if asked, copied as they are for a piece already in that frame and moved there
 *  in double precision otherwise. A mirrored piece's triangles turn round, so their outsides still
 *  face out. With `skin`, every vertex rides its piece's bone alone. */
export function bake(pieces: Piece[], skeleton: PartSkeleton, opts: { normal?: boolean; uv?: boolean; skin?: boolean } = {}) {
  let vertices = 0, indices = 0;
  for (const p of pieces) {
    vertices += p.mesh.geometry.getAttribute('position').count;
    indices += p.count ?? indexCount(p.mesh.geometry);
  }
  const pos = new Float32Array(vertices * 3);
  const nor = opts.normal ? new Float32Array(vertices * 3) : null;
  const uvs = opts.uv ? new Float32Array(vertices * 2) : null;
  const skinIndex = opts.skin ? new Uint8Array(vertices * 4) : null;
  const skinWeight = opts.skin ? new Float32Array(vertices * 4) : null;
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3();
  let base = 0, at = 0;
  for (const p of pieces) {
    const g = p.mesh.geometry;
    const P = g.getAttribute('position'), n = P.count;
    skeleton.relative(p.mesh, m);
    const exact = m.equals(IDENTITY);
    const e = m.elements;
    for (let i = 0; i < n; i++) {
      const k = (base + i) * 3;
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (exact) { pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; }
      else {
        pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
    }
    if (nor) {
      const N = g.getAttribute('normal');
      const t = nm.getNormalMatrix(m).elements;
      for (let i = 0; i < n; i++) {
        const k = (base + i) * 3;
        const x = N.getX(i), y = N.getY(i), z = N.getZ(i);
        if (exact) { nor[k] = x; nor[k + 1] = y; nor[k + 2] = z; }
        else {
          nor[k] = t[0] * x + t[3] * y + t[6] * z;
          nor[k + 1] = t[1] * x + t[4] * y + t[7] * z;
          nor[k + 2] = t[2] * x + t[5] * y + t[8] * z;
        }
      }
    }
    if (uvs) {
      const U = p.uv ? null : g.getAttribute('uv');
      for (let i = 0; i < n; i++) {
        uvs[(base + i) * 2] = U ? U.getX(i) : p.uv![0];
        uvs[(base + i) * 2 + 1] = U ? U.getY(i) : p.uv![1];
      }
    }
    if (skinIndex && skinWeight) {
      for (let i = 0; i < n; i++) {
        skinIndex[(base + i) * 4] = p.bone;
        skinWeight[(base + i) * 4] = 1;
      }
    }
    const src = g.index, count = p.count ?? indexCount(g);
    const flip = m.determinant() < 0;
    for (let t = 0; t < count; t += 3) {
      const a = src ? src.getX(t) : t, b = src ? src.getX(t + 1) : t + 1, c = src ? src.getX(t + 2) : t + 2;
      index[at++] = base + a;
      index[at++] = base + (flip ? c : b);
      index[at++] = base + (flip ? b : c);
    }
    base += n;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uvs) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (skinIndex && skinWeight) {
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/** A sphere, in the skeleton's space, round everywhere the pieces can go: a piece on the space's own
 *  bone stays where it lies; one on a moving bone stays within its reach of the bone's origin (bones
 *  turn and shrink about their origin), and that origin may travel up to `travel` (a wheel's
 *  suspension). three.js culls a skinned mesh by this sphere alone. */
export function reachSphere(pieces: Piece[], skeleton: PartSkeleton, travel: number) {
  const box = new THREE.Box3();
  const fixed = new THREE.Box3();
  const reach: THREE.Sphere[] = [];
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const p of pieces) {
    const P = p.mesh.geometry.getAttribute('position');
    skeleton.relative(p.mesh, m);
    const part = skeleton.parts[p.bone];
    if (part === skeleton.space) {
      for (let i = 0; i < P.count; i++) fixed.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m));
      continue;
    }
    const origin = new THREE.Vector3().setFromMatrixPosition(skeleton.relative(part, new THREE.Matrix4()));
    let r = 0;
    for (let i = 0; i < P.count; i++) r = Math.max(r, v.fromBufferAttribute(P, i).applyMatrix4(m).distanceTo(origin));
    reach.push(new THREE.Sphere(origin, r + travel));
  }
  if (!fixed.isEmpty()) box.union(fixed);
  for (const s of reach) box.union(new THREE.Box3().setFromCenterAndSize(s.center, v.setScalar(s.radius * 2)));
  const centre = box.getCenter(new THREE.Vector3());
  let radius = 0;
  if (!fixed.isEmpty()) {
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? fixed.max.x : fixed.min.x, k & 2 ? fixed.max.y : fixed.min.y, k & 4 ? fixed.max.z : fixed.min.z);
      radius = Math.max(radius, v.distanceTo(centre));
    }
  }
  for (const s of reach) radius = Math.max(radius, s.center.distanceTo(centre) + s.radius);
  return new THREE.Sphere(centre, radius);
}

/** A skinned stand-in, bound to the skeleton with identity bind matrices (its geometry is already in
 *  the skeleton's space, and so is the mesh: it sits in it with no transform of its own). It draws
 *  whenever it hangs in the tree. */
export function skinnedStandIn(geometry: THREE.BufferGeometry, material: THREE.Material, skeleton: PartSkeleton, sphere: THREE.Sphere) {
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.bindMode = THREE.DetachedBindMode;
  mesh.bind(skeleton, new THREE.Matrix4());
  mesh.boundingSphere = sphere;
  mesh.userData.standIn = true;
  return mesh;
}

/** The shadow pass's depth material for every car's skinned shadow copy: a MeshDepthMaterial like
 *  the one three.js draws every other caster with, kept apart so that one isn't switched between a
 *  skinned program and a plain one for each car. */
let proxyDepth: THREE.MeshDepthMaterial | null = null;
export function proxyDepthMaterial() {
  return (proxyDepth ??= new THREE.MeshDepthMaterial());
}
