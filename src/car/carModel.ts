// Procedural car builder: a lofted clearcoat body with glass, light bars, detailed wheels
// and the fold-out Driftwing. Car space: +z forward, +x is the car's left, y up,
// origin on the ground under the middle of the wheelbase.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CarDef, Station } from './carDefs';
import type { CarSetup } from '../core/save';
import { canvasTexture, getTextures } from '../render/textures';
import { plainShadowDepth } from '../render/shadowDepth';

export interface WheelVisual {
  pivot: THREE.Group; // steers
  spin: THREE.Group; // rolls
  radius: number;
  front: boolean;
  left: boolean;
}

export interface CarVisual {
  def: CarDef;
  root: THREE.Group;
  body: THREE.Group;
  wheels: WheelVisual[];
  wingL: THREE.Group;
  wingR: THREE.Group;
  paint: THREE.MeshPhysicalMaterial;
  headMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
  wingGlow: THREE.MeshStandardMaterial;
  headLightPos: THREE.Vector3;
  tailLightPos: THREE.Vector3;
  wingTipL: THREE.Object3D;
  wingTipR: THREE.Object3D;
  exhaustPos: THREE.Vector3[];
  /** where the nitro flames leave the car (car space): the exhausts, or two spots under the tail
   *  of a car with none */
  flamePos: THREE.Vector3[];
  /** the right-hand wing mirror's outer edge (car space; mirror x for the left one), if it has mirrors */
  mirrorPos: THREE.Vector3 | null;
  /** soft dark patch under the car that grounds it (fades as the car leaves the ground) */
  contact: THREE.Mesh;
  setSetup(setup: CarSetup, number?: number): void;
  setDeploy(t: number): void;
  setLights(night: number, braking: boolean): void;
  dispose(): void;
}

function sampleStations(st: Station[], u: number): number[] {
  // Catmull-Rom per channel over non-uniform u
  let i = 0;
  while (i < st.length - 2 && st[i + 1][0] < u) i++;
  const p1 = st[i], p2 = st[i + 1];
  const p0 = st[Math.max(0, i - 1)], p3 = st[Math.min(st.length - 1, i + 2)];
  const t = (u - p1[0]) / Math.max(1e-6, p2[0] - p1[0]);
  const out: number[] = [u];
  for (let c = 1; c < 8; c++) {
    const a = p0[c], b = p1[c], cc = p2[c], d = p3[c];
    // monotone-ish: clamp Catmull-Rom between neighbours to avoid overshoot
    const t2 = t * t, t3 = t2 * t;
    let v = 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
    const lo = Math.min(b, cc), hi = Math.max(b, cc);
    const slack = (hi - lo) * 0.15 + 0.004;
    v = Math.min(hi + slack, Math.max(lo - slack, v));
    out.push(v);
  }
  return out;
}

/** Half cross-section from bottom centre to top centre: [lateral (m), height (m)]. */
function halfRing(s: number[], halfWidth: number): [number, number][] {
  const [, bot, sh, belt, crown, roof, hwF, cwF] = s;
  const hw = hwF * halfWidth;
  const cw = Math.max(cwF, 0.35) * halfWidth;
  const kc = THREE.MathUtils.smoothstep(roof - crown, 0.02, 0.16);
  const pts: [number, number][] = [];
  const lower = 7;
  for (let i = 0; i <= lower; i++) {
    const a = (i / lower) * Math.PI * 0.5;
    const e = 0.34;
    const c = Math.pow(Math.sin(a), e), sn = Math.pow(Math.cos(a), e);
    pts.push([hw * c, sh - (sh - bot) * sn]);
  }
  pts.push([hw * 0.99, sh + (belt - sh) * 0.45]);
  pts.push([hw * 0.955, belt]);
  const deck: [number, number][] = [
    [hw * 0.86, belt + (crown - belt) * 0.42],
    [hw * 0.66, belt + (crown - belt) * 0.76],
    [hw * 0.44, belt + (crown - belt) * 0.92],
    [hw * 0.2, crown - 0.002],
    [0, crown],
  ];
  const ledge = hw * 0.885;
  const cab: [number, number][] = [
    [ledge, belt + 0.012],
    [THREE.MathUtils.lerp(ledge, cw, 0.45), belt + (roof - belt) * 0.48],
    [cw, roof - 0.055],
    [cw * 0.55, roof - 0.01],
    [0, roof],
  ];
  for (let k = 0; k < 5; k++) pts.push([THREE.MathUtils.lerp(deck[k][0], cab[k][0], kc), THREE.MathUtils.lerp(deck[k][1], cab[k][1], kc)]);
  return pts; // 15 points
}

function windowRanges(st: Station[]) {
  let maxRoof = 0;
  for (const s of st) maxRoof = Math.max(maxRoof, s[5]);
  const has = (s: Station) => s[5] - s[4] > 0.05;
  const cabStations = st.filter(has);
  if (!cabStations.length) return null;
  const firstFull = st.find((s) => s[5] >= maxRoof - 0.035)!;
  const lastFull = [...st].reverse().find((s) => s[5] >= maxRoof - 0.035)!;
  const firstIdx = st.indexOf(cabStations[0]);
  const lastIdx = st.indexOf(cabStations[cabStations.length - 1]);
  const cabStart = st[Math.max(0, firstIdx - 1)][0];
  const cabEnd = st[Math.min(st.length - 1, lastIdx + 1)][0];
  return { cabStart, frontFull: firstFull[0], rearFull: lastFull[0], cabEnd, maxRoof };
}

/** Shared grille mesh: a diamond lattice of dark plastic that tiles (uv in GRILLE_CELL metres). */
const GRILLE_CELL = 0.045;
let grilleTex: THREE.Texture | null = null;
function getGrilleTexture() {
  if (grilleTex) return grilleTex;
  grilleTex = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#040506';
    g.fillRect(0, 0, 64, 64);
    // the bars, then a pale edge along the top of each so the mesh catches the light
    for (const [w, c, dy] of [[9, '#2c3036', 0], [2, 'rgba(170,178,190,0.45)', -3.5]] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      for (const o of [-64, 0, 64]) {
        g.moveTo(o, dy); g.lineTo(o + 64, 64 + dy);
        g.moveTo(o + 64, dy); g.lineTo(o, 64 + dy);
      }
      g.stroke();
    }
  });
  grilleTex.wrapS = grilleTex.wrapT = THREE.RepeatWrapping;
  return grilleTex;
}

/** Shared soft shadow texture: a rounded rectangle with feathered edges. */
let contactTex: THREE.Texture | null = null;
function getContactTexture() {
  if (contactTex) return contactTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d')!;
  const img = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const dx = Math.max(0, Math.abs(x - 31.5) / 31.5 - 0.42) / 0.58;
    const dy = Math.max(0, Math.abs(y - 63.5) / 63.5 - 0.6) / 0.4;
    const d = Math.min(1, Math.hypot(dx, dy));
    const a = Math.pow(1 - d, 1.8);
    const o = (y * 64 + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 0;
    img.data[o + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  contactTex = new THREE.CanvasTexture(c);
  return contactTex;
}

/** Looks that differ only in colour, roughness and metalness. The parts dressed in them share one
 *  material per car (plainMaterial), so they cost one draw between them. */
const PLAIN = {
  interior: { color: 0x0a0a0c, roughness: 0.9, metalness: 0 },
  trim: { color: 0x0d0e11, roughness: 0.5, metalness: 0.25 },
  chrome: { color: 0xe8eaee, roughness: 0.12, metalness: 1 },
  rubber: { color: 0x141416, roughness: 0.82, metalness: 0 },
  rim: { color: 0x2a2c30, roughness: 0.28, metalness: 0.9 },
  disc: { color: 0x55585e, roughness: 0.42, metalness: 0.9 },
};
type Plain = keyof typeof PLAIN;
const PLAIN_LOOKS = Object.keys(PLAIN) as Plain[];

/** The plain looks' material. Each look is a texel of two tiny float textures, its colour in one
 *  and its roughness (G) and metalness (B) in the other, which the material's own colour,
 *  roughness and metalness (all 1) leave as they are. Float texels hold the values exactly and
 *  nearest-texel sampling hands them over untouched, so a part draws just as it did with a
 *  material of its own. */
function plainMaterial() {
  const texture = (texel: (look: Plain) => number[]) => {
    const t = new THREE.DataTexture(new Float32Array(PLAIN_LOOKS.flatMap(texel)), PLAIN_LOOKS.length, 1, THREE.RGBAFormat, THREE.FloatType);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  const map = texture((k) => {
    const c = new THREE.Color(PLAIN[k].color);
    return [c.r, c.g, c.b, 1];
  });
  const rm = texture((k) => [0, PLAIN[k].roughness, PLAIN[k].metalness, 1]);
  const material = new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 });
  return { material, textures: [map, rm] };
}

/** Puts every uv of a part on its plain look's texel. */
function plainPart(g: THREE.BufferGeometry, look: Plain) {
  const n = g.getAttribute('position').count;
  const u = (PLAIN_LOOKS.indexOf(look) + 0.5) / PLAIN_LOOKS.length;
  const uv = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) {
    uv[k * 2] = u;
    uv[k * 2 + 1] = 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Merges geometries, in order (one without an index is given one), and frees them. */
function merge(geos: THREE.BufferGeometry[]) {
  for (const g of geos) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
  const merged = mergeGeometries(geos);
  if (!merged) throw new Error('car parts would not merge');
  geos.forEach((g) => g.dispose());
  return merged;
}

/** For a mesh whose first `count` indices cast shadows and the rest don't: the shadow pass draws
 *  just that range, everything else the lot. */
function castFirst(mesh: THREE.Mesh, count: number) {
  const geo = mesh.geometry;
  mesh.castShadow = true;
  mesh.onBeforeShadow = () => geo.setDrawRange(0, count);
  mesh.onAfterShadow = () => geo.setDrawRange(0, Infinity);
}

const MIRROR_X = new THREE.Matrix4().makeScale(-1, 1, 1);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const slotInv = new THREE.Matrix4();
const slotTmp = new THREE.Matrix4();
/** Poses an instanced mesh (a child of `root`) from empty slot objects. It runs every time the car's
 *  world matrices are brought up to date, which the renderer does before it uploads anything, so the
 *  instances never trail the car by a frame. The right-hand wheels hang under a mirror; they get an
 *  instanced mesh of their own that is itself mirrored, so they are drawn exactly as the mirrored
 *  meshes were (an instance can't be mirrored on its own: it would draw inside out). A hidden slot
 *  draws nothing. */
function followSlots(root: THREE.Object3D, mesh: THREE.InstancedMesh, slots: THREE.Object3D[], def: CarDef, mirrored: boolean) {
  if (mirrored) mesh.scale.x = -1;
  // the instances move with the car, so cull with a sphere round the whole car (root space)
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, def.wheelR, 0), Math.hypot(def.length, def.width) / 2 + def.wheelR);
  return () => {
    slotInv.copy(root.matrixWorld).invert();
    slots.forEach((slot, k) => {
      let shown = true;
      for (let o: THREE.Object3D | null = slot; o && o !== root; o = o.parent) if (!o.visible) { shown = false; break; }
      if (!shown) { mesh.setMatrixAt(k, ZERO); return; }
      slotTmp.multiplyMatrices(slotInv, slot.matrixWorld);
      if (mirrored) slotTmp.premultiply(MIRROR_X);
      mesh.setMatrixAt(k, slotTmp);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

interface CarPart {
  g: THREE.BufferGeometry;
  look: THREE.Material | Plain;
  shadow: boolean;
}

/** One mesh per material out of a car's fixed parts (parts in a plain look take the plain
 *  material). Each part keeps its triangles and the attributes its material reads, and the ones
 *  that cast shadows go first so the shadow pass can leave the others out (castFirst). */
function mergeParts(parts: CarPart[], plain: THREE.Material, into: THREE.Object3D) {
  const byMaterial = new Map<THREE.Material, CarPart[]>();
  for (const p of parts) {
    const m = typeof p.look === 'string' ? plain : p.look;
    byMaterial.set(m, [...(byMaterial.get(m) ?? []), p]);
  }
  for (const [material, list] of byMaterial) {
    const casters = list.filter((p) => p.shadow);
    const geos = [...casters, ...list.filter((p) => !p.shadow)].map(({ g, look }) => {
      if (typeof look === 'string') plainPart(g, look);
      const n = g.getAttribute('position').count;
      // a material without a map doesn't read uv, but every part needs the same attributes
      if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv' && !(name === 'color' && material.vertexColors)) g.deleteAttribute(name);
      }
      if (!g.index) g.setIndex([...Array(n).keys()]);
      return g;
    });
    const cast = geos.slice(0, casters.length).reduce((sum, g) => sum + g.index!.count, 0);
    const mesh = new THREE.Mesh(merge(geos), material);
    mesh.name = 'parts';
    if (cast === mesh.geometry.index!.count) mesh.castShadow = true;
    else if (cast > 0) castFirst(mesh, cast);
    into.add(mesh);
  }
}

function paintLivery(g: CanvasRenderingContext2D, W: number, H: number, setup: CarSetup, num: number, intakeU: number | null, f1 = false) {
  g.fillStyle = setup.paint;
  g.fillRect(0, 0, W, H);
  const acc = setup.accent;
  if (f1) {
    // bold modern Formula One nose tip colour flash, airbox engine-cover chevron & sidepod racing slashes
    g.fillStyle = acc;
    g.fillRect(0, H * 0.34, W * 0.16, H * 0.32);
    // airbox / engine cover accent flash behind the cockpit
    g.beginPath();
    g.moveTo(W * 0.48, H * 0.42); g.lineTo(W * 0.74, H * 0.44); g.lineTo(W * 0.68, H * 0.5); g.lineTo(W * 0.74, H * 0.56); g.lineTo(W * 0.48, H * 0.58);
    g.closePath();
    g.fill();
    // crisp sidepod racing slash (symmetrical left & right)
    g.fillStyle = acc;
    g.beginPath();
    g.moveTo(W * 0.34, H * 0.24); g.lineTo(W * 0.72, H * 0.21); g.lineTo(W * 0.78, H * 0.25); g.lineTo(W * 0.4, H * 0.28); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(W * 0.34, H * 0.76); g.lineTo(W * 0.72, H * 0.79); g.lineTo(W * 0.78, H * 0.75); g.lineTo(W * 0.4, H * 0.72); g.closePath(); g.fill();
    // sleek carbon floor undercut shading along lower sides
    g.fillStyle = 'rgba(10,12,16,0.62)';
    g.fillRect(W * 0.24, 0, W * 0.76, H * 0.15);
    g.fillRect(W * 0.24, H * 0.85, W * 0.76, H * 0.15);
  }
  if (intakeU !== null) {
    // side intakes ahead of the rear wheels (v 0..0.5 is the left side, upside down)
    for (const [v0, flip] of [[0.255, -1], [0.745, 1]] as const) {
      g.save();
      g.translate(W * intakeU, H * v0);
      g.scale(1, flip);
      const grd = g.createLinearGradient(-W * 0.07, 0, W * 0.02, 0);
      grd.addColorStop(0, 'rgba(8,9,11,0)');
      grd.addColorStop(0.55, 'rgba(8,9,11,0.9)');
      grd.addColorStop(1, 'rgba(8,9,11,1)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(-W * 0.075, H * 0.02);
      g.quadraticCurveTo(-W * 0.01, -H * 0.03, W * 0.02, -H * 0.028);
      g.lineTo(W * 0.022, H * 0.03);
      g.quadraticCurveTo(-W * 0.02, H * 0.034, -W * 0.075, H * 0.02);
      g.fill();
      g.restore();
    }
  }
  const d = setup.decal;
  if (d === 1 || d === 3) {
    // twin stripes over the top centre line (v = 0.5)
    g.fillStyle = acc;
    g.fillRect(0, H * 0.455, W, H * 0.03);
    g.fillRect(0, H * 0.515, W, H * 0.03);
  }
  if (d === 2 || d === 3) {
    // side swooshes (left side rows 0..0.5 are upside down; right side 0.5..1 upright)
    g.fillStyle = acc;
    g.beginPath();
    g.moveTo(W * 0.08, H * 0.2); g.lineTo(W * 0.75, H * 0.28); g.lineTo(W * 0.95, H * 0.24); g.lineTo(W * 0.75, H * 0.31); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(W * 0.08, H * 0.8); g.lineTo(W * 0.75, H * 0.72); g.lineTo(W * 0.95, H * 0.76); g.lineTo(W * 0.75, H * 0.69); g.closePath(); g.fill();
  }
  if (d >= 3 || d === 4) {
    // race number roundels on both doors
    const drawNum = (cx: number, cy: number, flipX: boolean, flipY: boolean) => {
      g.save();
      g.translate(cx, cy);
      g.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      g.fillStyle = '#f4f1ea';
      g.beginPath(); g.ellipse(0, 0, H * 0.06 * 2.2, H * 0.06, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#15171b';
      g.font = `italic 800 ${Math.round(H * 0.1)}px "Barlow Condensed", Impact, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(num), 0, H * 0.004);
      g.restore();
    };
    drawNum(W * 0.48, H * 0.27, false, true);
    drawNum(W * 0.48, H * 0.73, true, false);
  }
  // subtle darker sills
  const grd = g.createLinearGradient(0, 0, 0, H * 0.12);
  grd.addColorStop(0, 'rgba(0,0,0,0.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H * 0.12);
  const grd2 = g.createLinearGradient(0, H, 0, H * 0.88);
  grd2.addColorStop(0, 'rgba(0,0,0,0.35)'); grd2.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd2; g.fillRect(0, H * 0.88, W, H * 0.12);
}

function buildBody(def: CarDef) {
  const L = def.length, HW = def.width / 2;
  const uMid = (def.axleF + def.axleR) / 2;
  const zOf = (u: number) => (uMid - u) * L;
  const NS = 84;
  const rings: [number, number][][] = [];
  const us: number[] = [];
  for (let s = 0; s <= NS; s++) {
    // denser sampling near the nose and tail
    const t = s / NS;
    const u = 0.5 - 0.5 * Math.cos(t * Math.PI);
    us.push(u);
    rings.push(halfRing(sampleStations(def.stations, u), HW));
  }
  const win = windowRanges(def.stations);
  const H = rings[0].length; // 15
  const RING = H * 2 - 1; // full ring vertices (bottom centre duplicated at both ends)
  const pos: number[] = [], uv: number[] = [], col: number[] = [];
  const wheelsZ = [zOf(def.axleF), zOf(def.axleR)];
  const archR = def.wheelR + 0.085, archY = def.wheelR + 0.02;
  for (let s = 0; s <= NS; s++) {
    const r = rings[s];
    const z = zOf(us[s]);
    for (let j = 0; j < RING; j++) {
      const half = j < H ? j : RING - 1 - j; // index into half ring
      const side = j < H ? 1 : -1;
      let [lat, y] = r[half];
      let vz = z;
      let dark = 1;
      if (half <= 9 && lat > HW * 0.45) {
        for (const wz of wheelsZ) {
          let dz = vz - wz, dy = y - archY;
          let d = Math.hypot(dz, dy);
          // round the cut: vertices near the arch edge move onto its circle (radially over
          // the wheel, along the body below the axle so the sill line stays straight)
          if (Math.abs(d - archR) < 0.05) {
            const target = d < archR ? archR - 0.004 : archR + 0.004;
            if (dy > 0) {
              const k = target / Math.max(d, 1e-4);
              dz *= k;
              dy *= k;
            } else if (Math.abs(dy) < target) dz = Math.sign(dz || 1) * Math.sqrt(target * target - dy * dy);
            vz = wz + dz;
            y = archY + dy;
            d = Math.hypot(dz, dy);
          }
          if (d < archR) {
            lat = Math.min(lat, HW * 0.6);
            dark = 0.05;
          } else if (d < archR + 0.03) dark = Math.min(dark, 0.45);
        }
      }
      pos.push(lat * side, y, vz);
      uv.push(us[s], j / (RING - 1));
      col.push(dark, dark, dark);
    }
  }
  const groups: number[][] = [[], [], []]; // paint, glass, trim
  const glassAt = (u: number, half: number) => {
    if (!win) return false;
    if (half >= 12) {
      if (u > win.cabStart + 0.02 && u < win.frontFull - 0.004) return true; // windscreen
      if (u > win.rearFull + 0.012 && u < win.cabEnd - 0.03) return true; // rear glass
    }
    if (half === 10 || half === 11) return u > win.frontFull + 0.015 && u < win.rearFull - 0.012;
    return false;
  };
  // Triangles inside a wheel arch use their own copies of their vertices, so the arch walls
  // don't bend the normals of the paint around them (that made a pale band by every arch).
  const inArch = (v: number) => col[v * 3] < 0.1;
  const copies = new Map<number, number>();
  const archCopy = (v: number) => {
    let n = copies.get(v);
    if (n === undefined) {
      n = pos.length / 3;
      pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      uv.push(uv[v * 2], uv[v * 2 + 1]);
      const k = Math.min(col[v * 3], 0.12); // the walls are as dark as the arch inside
      col.push(k, k, k);
      copies.set(v, n);
    }
    return n;
  };
  for (let s = 0; s < NS; s++) {
    for (let j = 0; j < RING - 1; j++) {
      const a = s * RING + j, b = (s + 1) * RING + j, c = a + 1, d = b + 1;
      const half = j < H - 1 ? j : RING - 2 - j; // segment index in half ring
      const um = (us[s] + us[s + 1]) / 2;
      const gIdx = half <= 1 ? 2 : glassAt(um, half) ? 1 : 0;
      for (const tri of [[a, b, c], [c, b, d]]) groups[gIdx].push(...(tri.some(inArch) ? tri.map(archCopy) : tri));
    }
  }
  // end caps
  const capStart = pos.length / 3;
  const addCap = (s: number, front: boolean) => {
    let cy = 0, hx = 1e-6;
    for (let j = 0; j < RING; j++) {
      cy += pos[(s * RING + j) * 3 + 1];
      hx = Math.max(hx, Math.abs(pos[(s * RING + j) * 3]));
    }
    cy /= RING;
    const z = pos[(s * RING) * 3 + 2];
    const center = pos.length / 3;
    // The livery is mapped flat across the cap, its centre line down the middle, so stripes over
    // the top run on down the nose and tail (a fan of v round the ring smeared them into a ring).
    // v stays inside 0.12..0.88, clear of the darker sills.
    const capV = (x: number) => 0.5 + (0.38 * x) / hx;
    pos.push(0, cy, z); uv.push(us[s], 0.5); col.push(1, 1, 1);
    const first = pos.length / 3;
    for (let j = 0; j < RING; j++) {
      const k = (s * RING + j) * 3;
      pos.push(pos[k], pos[k + 1], pos[k + 2]); uv.push(us[s], capV(pos[k])); col.push(1, 1, 1);
    }
    for (let j = 0; j < RING - 1; j++) {
      if (front) groups[0].push(center, first + j, first + j + 1);
      else groups[0].push(center, first + j + 1, first + j);
    }
  };
  addCap(0, true);
  addCap(NS, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const index: number[] = [];
  let start = 0;
  groups.forEach((g, gi) => {
    index.push(...g);
    geo.addGroup(start, g.length, gi);
    start += g.length;
  });
  geo.setIndex(index);
  geo.computeVertexNormals();
  // the cap normals: flatten so the nose and tail read crisply
  const nor = geo.getAttribute('normal') as THREE.BufferAttribute;
  const capF = capStart;
  for (let k = capF; k < capF + RING + 1; k++) nor.setXYZ(k, 0, 0.15, 1);
  for (let k = capF + RING + 1; k < capF + 2 * (RING + 1); k++) nor.setXYZ(k, 0, 0.15, -1);
  nor.needsUpdate = true;
  return { geo, zOf, win, rings, us, HW };
}

function wheelGeometries(def: CarDef, style: number) {
  const R = def.wheelR, w = def.tyreW, r = R * (def.aero ? 0.72 : 0.68);
  const prof = [
    new THREE.Vector2(r * 0.98, -w / 2 + 0.01), new THREE.Vector2(R - 0.045, -w / 2), new THREE.Vector2(R - 0.012, -w / 2 + 0.018),
    new THREE.Vector2(R, -w / 2 + 0.05), new THREE.Vector2(R, w / 2 - 0.05), new THREE.Vector2(R - 0.012, w / 2 - 0.018),
    new THREE.Vector2(R - 0.045, w / 2), new THREE.Vector2(r * 0.98, w / 2 - 0.01),
  ];
  const tyre = new THREE.LatheGeometry(prof, 32);
  tyre.rotateZ(Math.PI / 2);
  // rim: barrel + spokes on the outer face (+x)
  const parts: THREE.BufferGeometry[] = [];
  const barrel = new THREE.CylinderGeometry(r, r, w * 0.86, 28, 1, true);
  barrel.rotateZ(Math.PI / 2);
  parts.push(barrel);
  const lip = new THREE.TorusGeometry(r - 0.008, 0.012, 6, 32);
  lip.rotateY(Math.PI / 2);
  lip.translate(w * 0.43, 0, 0);
  parts.push(lip);
  const hub = new THREE.CylinderGeometry(0.075, 0.085, 0.06, 12);
  hub.rotateZ(Math.PI / 2);
  hub.translate(w * 0.38, 0, 0);
  parts.push(hub);
  const nSp = style === 1 ? 10 : style === 2 ? 7 : 5;
  if (style === 3) {
    const dish = new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.025, 28);
    dish.rotateZ(Math.PI / 2);
    dish.translate(w * 0.36, 0, 0);
    parts.push(dish);
  } else {
    for (let k = 0; k < nSp; k++) {
      const len = r - 0.09;
      const sp = new THREE.BoxGeometry(0.035, len, style === 1 ? 0.028 : 0.055);
      sp.translate(w * 0.37, 0.07 + len / 2, 0);
      if (style === 2) sp.rotateX(0.25);
      sp.rotateX((k / nSp) * Math.PI * 2);
      parts.push(sp);
      if (style === 0) {
        const sp2 = new THREE.BoxGeometry(0.03, len * 0.6, 0.03);
        sp2.translate(w * 0.37, 0.07 + len * 0.62, 0.035);
        sp2.rotateX((k / nSp) * Math.PI * 2 + 0.18);
        parts.push(sp2);
      }
    }
  }
  const rim = merge(parts);
  const disc = new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.028, 24);
  disc.rotateZ(Math.PI / 2);
  disc.translate(w * 0.05, 0, 0);
  const caliper = new THREE.BoxGeometry(0.07, r * 0.42, r * 0.28);
  caliper.translate(w * 0.12, r * 0.55, -r * 0.18);
  // the tyre and rim cast shadows and the disc doesn't, so it goes last (castFirst)
  const wheelCasts = tyre.index!.count + rim.index!.count;
  const wheel = merge([plainPart(tyre, 'rubber'), plainPart(rim, 'rim'), plainPart(disc, 'disc')]);
  return { wheel, wheelCasts, caliper };
}

export function buildCar(def: CarDef, setup: CarSetup, number = 7): CarVisual {
  const tex = getTextures();
  const root = new THREE.Group();
  root.name = 'car-' + def.id;
  const body = new THREE.Group();
  root.add(body);
  const { geo: bodyGeo, zOf, win, rings, us, HW } = buildBody(def);

  const liveryCanvas = document.createElement('canvas');
  liveryCanvas.width = 1024;
  liveryCanvas.height = 512;
  const livery = new THREE.CanvasTexture(liveryCanvas);
  livery.colorSpace = THREE.SRGBColorSpace;
  livery.flipY = false;
  livery.anisotropy = 8;
  const flake = tex.flake.clone();
  flake.repeat.set(36, 14);
  flake.wrapS = flake.wrapT = THREE.RepeatWrapping;
  flake.needsUpdate = true;
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: livery, vertexColors: true, metalness: 0.55, roughness: 0.32,
    clearcoat: 1, clearcoatRoughness: 0.035, normalMap: flake, normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 1.35,
  });
  // The body's vertex colour darkens the wheel arches; use it as occlusion for reflections
  // too, or the clearcoat in the arches mirrors the bright sky as a white haze.
  // The nose and tail caps keep one station's u right across, so the flake map runs along v
  // alone there and its flakes smear into fine streaks. The tangent frame's shorter side
  // (the short UV gradient over the long) is near 0 only where the map is stretched like that,
  // so the flakes fade to the flat normal there and stay as they were on the rest of the body.
  // The map's z fades too: left alone, a flake's z can point the normal into the body.
  paint.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(
      'mapN.xy *= normalScale;', `float flakeFade = smoothstep(0.02, 0.1, min(length(tbn[0]), length(tbn[1])));
      mapN.xy *= normalScale * flakeFade;
      mapN.z = mix(1.0, mapN.z, flakeFade);`,
    )).replace('#include <aomap_fragment>', `#include <aomap_fragment>
      #ifdef USE_COLOR
        float archOcc = vColor.r;
        reflectedLight.indirectDiffuse *= archOcc;
        reflectedLight.indirectSpecular *= archOcc;
        reflectedLight.directSpecular *= archOcc;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= archOcc;
          clearcoatSpecularDirect *= archOcc;
        #endif
      #endif`);
  };
  paint.customProgramCacheKey = () => 'dw-paint-arch-occlusion-flake-fade';
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a0e13, metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.86,
    envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.02,
  });
  const trim = new THREE.MeshStandardMaterial(PLAIN.trim);
  // made where the chrome, rubber and rim materials were, so opaque draws still sort in their order
  const plain = plainMaterial();
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.4, metalness: 0.2 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f6ff, emissiveIntensity: 0.6, roughness: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x400404, emissive: 0xff1a12, emissiveIntensity: 0.8, roughness: 0.3 });
  const carbon = new THREE.MeshPhysicalMaterial({ color: 0x101216, roughness: 0.42, metalness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.6 });
  const wingGlow = new THREE.MeshStandardMaterial({ color: 0x0a2a33, emissive: 0x33e1ff, emissiveIntensity: 2.4, roughness: 0.3 });
  // Lamp housings, grilles and light strips lie a few millimetres off the paint. Where the body
  // curves between their vertices the paint would poke through in jagged flecks, so they're
  // drawn a little nearer the camera than they are.
  const decal = <M extends THREE.Material>(m: M) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; return m; };
  const trimDecal = decal(trim.clone());
  const grilleMat = decal(new THREE.MeshStandardMaterial({ map: getGrilleTexture(), roughness: 0.5, metalness: 0.35 }));
  decal(headMat);
  decal(tailMat);
  const mirrorGlass = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.05, metalness: 1, envMapIntensity: 1.2 });
  const materials: THREE.Material[] = [paint, glass, trim, plain.material, caliperMat, headMat, tailMat, carbon, wingGlow, trimDecal, grilleMat, mirrorGlass];

  const bodyMesh = new THREE.Mesh(bodyGeo, [paint, glass, trim]);
  bodyMesh.name = 'body';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  // keeps the livery out of the shared shadow depth material, which would upload it again after
  // the car is disposed (shadowDepth.ts)
  bodyMesh.onBeforeShadow = (_r, _o, _c, _s, _g, depth) => plainShadowDepth(depth);
  body.add(bodyMesh);

  const sampleAt = (u: number) => sampleStations(def.stations, u);
  /** The fixed parts, made into one mesh per material once they're all here (mergeParts). */
  const parts: CarPart[] = [];
  const add = (g: THREE.BufferGeometry, look: THREE.Material | Plain, shadow = true) => {
    parts.push({ g, look, shadow });
  };
  /** A painted add-on (mirror, scoop) takes the paint's colour: every uv on a spot of the livery
   *  that no decal reaches, and full vertex colour (the paint reads it as arch occlusion; a part
   *  without it would be black). */
  const paintPart = (g: THREE.BufferGeometry) => {
    const n = g.getAttribute('position').count;
    const uvs = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { uvs[k * 2] = 0.15; uvs[k * 2 + 1] = 0.4; }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    return g;
  };

  // interior block so the cabin never looks hollow
  if (win) {
    const s = sampleAt((win.frontFull + win.rearFull) / 2);
    const len = (win.rearFull - win.frontFull) * def.length + 0.3;
    const ib = new THREE.BoxGeometry(HW * 2 * Math.max(0.5, s[7]) * 0.92, (s[5] - s[3]) * 0.9, len);
    ib.translate(0, s[3] + (s[5] - s[3]) * 0.4, zOf((win.frontFull + win.rearFull) / 2));
    add(ib, 'interior', false);
  }

  // Lamps, grille and tail lights are laid on the real body surface: rays find it, so they sit
  // flush on any nose or tail shape instead of hiding inside the bodywork.
  // (rays test every triangle they are given, so each end gets only its own fifth of the body)
  const probeMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const bodyPos = bodyGeo.getAttribute('position');
  const bodyIdx = bodyGeo.getIndex()!;
  const endProbe = (keep: (z: number) => boolean) => {
    const tri: number[] = [];
    for (let t = 0; t < bodyIdx.count; t += 3) {
      const a = bodyIdx.getX(t), b = bodyIdx.getX(t + 1), c = bodyIdx.getX(t + 2);
      if (keep(bodyPos.getZ(a)) || keep(bodyPos.getZ(b)) || keep(bodyPos.getZ(c))) tri.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', bodyPos);
    g.setIndex(tri);
    const m = new THREE.Mesh(g, probeMat);
    m.updateMatrixWorld(true);
    return m;
  };
  const probeFront = endProbe((z) => z > zOf(0.2)), probeBack = endProbe((z) => z < zOf(0.8));
  const ray = new THREE.Raycaster();
  const rayO = new THREE.Vector3(), rayD = new THREE.Vector3();
  const frontZ = zOf(0) + 1, backZ = zOf(1) - 1;
  const onSurface = (x: number, y: number, fromFront: boolean, probe = fromFront ? probeFront : probeBack) => {
    ray.set(rayO.set(x, y, fromFront ? frontZ : backZ), rayD.set(0, 0, fromFront ? -1 : 1));
    const hit = ray.intersectObject(probe, false)[0];
    if (!hit?.face) return null;
    const n = hit.face.normal.clone();
    if (n.z * (fromFront ? 1 : -1) < 0) n.negate();
    return { p: hit.point.clone(), n };
  };
  /** The triangles of one end whose outline, seen along z, overlaps a box: all a patch's rays
   *  can hit (a ray at x, y only meets a triangle whose outline holds that point). */
  const regionProbe = (end: THREE.Mesh, x0: number, x1: number, y0: number, y1: number) => {
    const src = end.geometry.getIndex()!;
    const tri: number[] = [];
    for (let t = 0; t < src.count; t += 3) {
      const a = src.getX(t), b = src.getX(t + 1), c = src.getX(t + 2);
      const ax = bodyPos.getX(a), bx = bodyPos.getX(b), cx = bodyPos.getX(c);
      if (Math.max(ax, bx, cx) < x0 - 0.002 || Math.min(ax, bx, cx) > x1 + 0.002) continue;
      const ay = bodyPos.getY(a), by = bodyPos.getY(b), cy = bodyPos.getY(c);
      if (Math.max(ay, by, cy) < y0 - 0.002 || Math.min(ay, by, cy) > y1 + 0.002) continue;
      tri.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', bodyPos);
    g.setIndex(tri);
    const m = new THREE.Mesh(g, probeMat);
    m.updateMatrixWorld(true);
    return m;
  };
  /** A thin patch on the body: x0..x1 across, y0..y1 up, lifted off the paint by `lift`. Its uv
   *  runs 0..1 across and up, or in units of `metres` if given (for a tiling texture). */
  const patch = (x0: number, x1: number, y0: number, y1: number, fromFront: boolean, lift: number, cols = 14, rows = 4, metres = 0) => {
    // Pieces of 2 cm at most, so the patch follows the body round its bends: a straight piece
    // across a bend dips into the paint by up to a quarter of its length (times the bend's sine),
    // which the lift of 5 mm or more covers. With fewer, housings looked torn where the nose
    // turns into the bonnet.
    cols = Math.max(cols, Math.ceil(Math.abs(x1 - x0) / 0.02));
    rows = Math.max(rows, Math.ceil(Math.abs(y1 - y0) / 0.02));
    const probe = regionProbe(fromFront ? probeFront : probeBack, Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1));
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], col: number[] = [];
    for (let c = 0; c <= cols; c++) {
      const x = x0 + (x1 - x0) * (c / cols);
      const hits = [];
      for (let r = 0; r <= rows; r++) {
        const h = onSurface(x, y0 + (y1 - y0) * (r / rows), fromFront, probe);
        if (!h) break;
        hits.push(h);
      }
      if (hits.length !== rows + 1) { col.push(-1); continue; }
      col.push(pos.length / 3);
      for (let r = 0; r <= rows; r++) {
        const { p, n } = hits[r];
        pos.push(p.x + n.x * lift, p.y + n.y * lift, p.z + n.z * lift);
        if (metres) uv.push((x - x0) / metres, ((y1 - y0) * r) / rows / metres);
        else uv.push(c / cols, r / rows);
      }
    }
    for (let c = 0; c < cols; c++) {
      const a = col[c], b = col[c + 1];
      if (a < 0 || b < 0) continue;
      for (let r = 0; r < rows; r++) {
        // wound to face whoever looks at this end of the car
        if (fromFront) idx.push(a + r, b + r, a + r + 1, b + r, b + r + 1, a + r + 1);
        else idx.push(a + r, a + r + 1, b + r, b + r, a + r + 1, b + r + 1);
      }
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const addPatch = (g: THREE.BufferGeometry | null, m: THREE.Material) => { if (g) add(g, m, false); };

  // headlights
  const nose = sampleAt(0.04);
  const noseZ = zOf(0.04) + 0.01;
  const hlY = (nose[2] + nose[3]) / 2 + 0.01;
  const hlW = nose[6] * HW;
  if (def.lights === 'y') {
    // slim angular Y-shaped LED supercar headlights recessed in a dark carbon visor
    if (!def.f1) {
      addPatch(patch(-hlW * 0.96, hlW * 0.96, hlY - 0.055, hlY + 0.06, true, 0.005, 18), trimDecal);
      for (const sd of [-1, 1]) {
        const [a, b] = sd < 0 ? [-hlW * 0.93, -hlW * 0.48] : [hlW * 0.48, hlW * 0.93];
        // main slim LED blade
        addPatch(patch(a, b, hlY + 0.018, hlY + 0.036, true, 0.009, 10, 1), headMat);
        // outer lower Y-fork
        const [fa, fb] = sd < 0 ? [-hlW * 0.93, -hlW * 0.68] : [hlW * 0.68, hlW * 0.93];
        addPatch(patch(fa, fb, hlY - 0.032, hlY - 0.014, true, 0.009, 6, 1), headMat);
        // angled inner corner accent
        const [ca, cb] = sd < 0 ? [-hlW * 0.68, -hlW * 0.56] : [hlW * 0.56, hlW * 0.68];
        addPatch(patch(ca, cb, hlY - 0.016, hlY + 0.02, true, 0.009, 4, 1), headMat);
      }
    } else {
      // F1 slim nose LED strip
      addPatch(patch(-hlW * 0.72, hlW * 0.72, hlY - 0.015, hlY + 0.015, true, 0.008, 8, 1), headMat);
    }
  } else if (def.lights === 'bar') {
    // a dark visor across the nose holding a light strip, with wider lamps at the corners
    addPatch(patch(-hlW * 0.96, hlW * 0.96, hlY - 0.05, hlY + 0.055, true, 0.005, 18), trimDecal);
    addPatch(patch(-hlW * 0.9, hlW * 0.9, hlY + 0.022, hlY + 0.04, true, 0.009, 18, 1), headMat);
    for (const sd of [-1, 1]) {
      const [a, b] = sd < 0 ? [-hlW * 0.93, -hlW * 0.56] : [hlW * 0.56, hlW * 0.93];
      addPatch(patch(a, b, hlY - 0.03, hlY + 0.012, true, 0.009, 8, 1), headMat);
    }
  } else {
    const rad = def.lights === 'round' ? 0.085 : 0.07;
    for (const sd of [-1, 1]) {
      // housing first, then lamps set into it
      const [a, b] = sd < 0 ? [-hlW * 0.95, -hlW * 0.38] : [hlW * 0.38, hlW * 0.95];
      addPatch(patch(a, b, hlY - rad - 0.025, hlY + rad + 0.025, true, 0.005, 10), trimDecal);
      const spots = def.lights === 'pods' ? [[0.8, rad], [0.53, rad * 0.8]] : [[0.68, rad]];
      for (const [fx, r] of spots) {
        const h = onSurface(sd * hlW * fx, hlY, true);
        if (!h) continue;
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), h.n);
        const lamp = new THREE.CylinderGeometry(r, r, 0.03, 20);
        lamp.rotateX(Math.PI / 2);
        lamp.applyQuaternion(q);
        lamp.translate(h.p.x + h.n.x * 0.006, h.p.y + h.n.y * 0.006, h.p.z + h.n.z * 0.006);
        add(lamp, headMat, false);
        const bezel = new THREE.TorusGeometry(r + 0.006, 0.009, 6, 24);
        bezel.applyQuaternion(q);
        bezel.translate(h.p.x + h.n.x * 0.012, h.p.y + h.n.y * 0.012, h.p.z + h.n.z * 0.012);
        add(bezel, 'chrome', false);
      }
    }
  }
  if (def.rallyLights) {
    for (const sx of [-1, -0.35, 0.35, 1]) {
      const rl = new THREE.CylinderGeometry(0.065, 0.065, 0.07, 14);
      rl.rotateX(Math.PI / 2);
      rl.translate(sx * hlW * 0.55, nose[1] + 0.16, noseZ + 0.03);
      add(rl, headMat, false);
    }
  }
  // grille / intake below the lights: a mesh in a dark surround
  const grTop = hlY - (def.lights === 'bar' ? 0.075 : 0.11);
  const grBot = nose[1] + 0.06;
  if (grTop - grBot > 0.035) {
    addPatch(patch(-hlW * 0.72, hlW * 0.72, grBot, grTop, true, 0.005, 14), trimDecal);
    const rim = Math.min(0.018, (grTop - grBot) * 0.18);
    addPatch(patch(-hlW * 0.72 + rim, hlW * 0.72 - rim, grBot + rim, grTop - rim, true, 0.008, 14, 4, GRILLE_CELL), grilleMat);
  }
  // the maker's badge, a small chrome wing: on the nose above the light bar or between the
  // lamps, and on the tail under the lights
  const badge = (y: number, fromFront: boolean) => {
    const h = onSurface(0, y, fromFront);
    if (!h) return;
    const w = new THREE.Shape();
    w.moveTo(0, -0.02);
    w.lineTo(0.075, 0.018); w.lineTo(0.05, 0.022); w.lineTo(0, 0.002);
    w.lineTo(-0.05, 0.022); w.lineTo(-0.075, 0.018);
    w.closePath();
    const g = new THREE.ExtrudeGeometry(w, { depth: 0.006, bevelEnabled: false });
    // turned to face back first, so tilting it onto the tail keeps it the right way up
    if (!fromFront) g.rotateY(Math.PI);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, fromFront ? 1 : -1), h.n));
    g.translate(h.p.x + h.n.x * 0.002, h.p.y + h.n.y * 0.002, h.p.z + h.n.z * 0.002);
    add(g, 'chrome', false);
  };
  badge(def.lights === 'bar' || def.lights === 'y' ? hlY + 0.08 : hlY, true);
  // front splitter / F1 multi-element curved front wing + floor plank + bargeboards
  if (def.f1) {
    const fwSpan = def.width * 0.98;
    const fwZ = zOf(0.015);
    // primary carbon lower wing plane
    const mainPlane = new THREE.BoxGeometry(fwSpan, 0.026, 0.36);
    mainPlane.translate(0, 0.125, fwZ);
    add(mainPlane, carbon);
    // 2nd aero flap (angled up for downforce)
    const midFlap = new THREE.BoxGeometry(fwSpan * 0.94, 0.022, 0.16);
    midFlap.rotateX(0.2);
    midFlap.translate(0, 0.175, fwZ - 0.11);
    add(midFlap, carbon);
    // 3rd upper accent aero flap (pops in the car's accent colour like modern F1 front wings)
    const topFlap = new THREE.BoxGeometry(fwSpan * 0.88, 0.02, 0.12);
    topFlap.rotateX(0.32);
    topFlap.translate(0, 0.225, fwZ - 0.19);
    add(topFlap, caliperMat);
    for (const sd of [-1, 1]) {
      // swept front-wing endplates with outer diveplane strakes
      const ep = new THREE.BoxGeometry(0.026, 0.26, 0.48);
      ep.rotateY(sd * -0.05);
      ep.translate(sd * (fwSpan * 0.5), 0.23, fwZ - 0.04);
      add(ep, carbon);
      const dive = new THREE.BoxGeometry(0.06, 0.018, 0.26);
      dive.rotateZ(sd * 0.15);
      dive.translate(sd * (fwSpan * 0.5 + 0.028), 0.24, fwZ - 0.06);
      add(dive, caliperMat);
      // nose-cone wing pylons
      const py = new THREE.BoxGeometry(0.024, 0.14, 0.18);
      py.translate(sd * 0.13, 0.2, fwZ - 0.02);
      add(py, carbon);
    }
    // full-length carbon Venturi floor plank & bargeboard fences between front and rear axles
    const floorLen = (def.axleR - def.axleF) * def.length * 0.84;
    const floorZ = zOf((def.axleF + def.axleR) * 0.52);
    const floor = new THREE.BoxGeometry(def.width * 0.88, 0.028, floorLen);
    floor.translate(0, 0.095, floorZ);
    add(floor, carbon);
    for (const sd of [-1, 1]) {
      // raised floor-edge wing & bargeboard fence ahead of sidepod
      const edge = new THREE.BoxGeometry(0.035, 0.065, floorLen * 0.88);
      edge.translate(sd * (def.width * 0.44), 0.13, floorZ - 0.05);
      add(edge, carbon);
      const barge = new THREE.BoxGeometry(0.028, 0.22, 0.46);
      barge.rotateY(sd * 0.18);
      barge.translate(sd * (def.width * 0.36), 0.22, zOf(0.36));
      add(barge, carbon);
      // dark recessed sidepod radiator intake mouth & carbon lip cowl
      const podY = 0.42, podZ = zOf(0.415);
      const mouth = new THREE.BoxGeometry(0.34, 0.22, 0.06);
      mouth.translate(sd * (def.width * 0.3), podY, podZ);
      add(mouth, 'interior', false);
      const cowl = new THREE.BoxGeometry(0.38, 0.03, 0.18);
      cowl.translate(sd * (def.width * 0.3), podY + 0.11, podZ + 0.05);
      add(cowl, carbon);
    }
  } else {
    const spW = HW * (def.aero ? 1.98 : 1.9) * nose[6];
    const sp = new THREE.BoxGeometry(spW, 0.026, def.aero ? 0.34 : 0.28);
    sp.translate(0, nose[1] + 0.005, noseZ - 0.06);
    add(sp, carbon);
    if (def.aero) {
      // sculpted carbon splitter endplates & side-skirt blades + deep side-intake strakes
      for (const sd of [-1, 1]) {
        const fin = new THREE.BoxGeometry(0.022, 0.11, 0.26);
        fin.translate(sd * (spW * 0.5), nose[1] + 0.055, noseZ - 0.09);
        add(fin, carbon);
        const skirt = new THREE.BoxGeometry(0.09, 0.032, (def.axleR - def.axleF) * def.length * 0.72);
        skirt.translate(sd * (HW * 0.97), 0.11, zOf((def.axleF + def.axleR) * 0.5));
        add(skirt, carbon);
        const iu = def.axleR - 0.13;
        const is = sampleAt(iu);
        const blade = new THREE.BoxGeometry(0.045, (is[3] - is[1]) * 0.65, 0.36);
        blade.rotateY(sd * -0.18);
        blade.translate(sd * (is[6] * HW * 0.96), (is[1] + is[3]) * 0.5, zOf(iu));
        add(blade, carbon);
      }
    }
  }

  // tail lights: full-width LED blade with Y-signature ends on supercars, F1 rain lamp on open-wheel
  const tail = sampleAt(0.985);
  const tailZ = zOf(1) - 0.012;
  const tlY = tail[2] + (tail[3] - tail[2]) * 0.55;
  const tlW = tail[6] * HW;
  if (def.f1) {
    // central vertical F1 LED rain/brake light
    const rain = new THREE.BoxGeometry(0.055, 0.11, 0.04);
    rain.translate(0, tail[1] + 0.19, tailZ - 0.02);
    add(rain, tailMat, false);
  } else {
    addPatch(patch(-tlW * 0.95, tlW * 0.95, tlY - 0.05, tlY + 0.045, false, 0.005, 18), trimDecal);
    addPatch(patch(-tlW * 0.88, tlW * 0.88, tlY - 0.011, tlY + 0.011, false, 0.009, 18, 1), tailMat);
    for (const sd of [-1, 1]) {
      const [a, b] = sd < 0 ? [-tlW * 0.92, -tlW * 0.64] : [tlW * 0.64, tlW * 0.92];
      if (def.lights === 'y') {
        addPatch(patch(a, b, tlY + 0.018, tlY + 0.036, false, 0.009, 6, 1), tailMat);
        addPatch(patch(a, b, tlY - 0.038, tlY - 0.02, false, 0.009, 6, 1), tailMat);
      } else {
        addPatch(patch(a, b, tlY - 0.04, tlY + 0.03, false, 0.009, 6, 1), tailMat);
      }
    }
    badge(tlY - 0.09, false);
  }
  // sculpted carbon rear diffuser with vertical aero strakes
  const difW = Math.max(tail[6] * HW * 1.65, def.f1 ? 0.95 : 0);
  const dif = new THREE.BoxGeometry(difW, 0.15, 0.36);
  dif.translate(0, tail[1] + 0.02, zOf(0.96));
  add(dif, def.aero || def.f1 ? carbon : 'trim');
  if (def.aero || def.f1) {
    for (let k = -2; k <= 2; k++) {
      const strake = new THREE.BoxGeometry(0.02, 0.16, 0.38);
      strake.translate((k / 2) * difW * 0.42, tail[1] + 0.02, zOf(0.965));
      add(strake, carbon);
    }
  }
  const exhaustPos: THREE.Vector3[] = [];
  const exN = def.exhausts;
  for (let k = 0; k < exN; k++) {
    const x = exN === 1 ? HW * 0.45 : (k / (exN - 1) - 0.5) * HW * (exN > 2 ? 0.9 : 0.55);
    const ex = new THREE.CylinderGeometry(0.045, 0.05, 0.18, 14, 1, true);
    ex.rotateX(Math.PI / 2);
    ex.translate(x, tail[1] + 0.09, tailZ + 0.03);
    add(ex, 'chrome', false);
    const soot = new THREE.CircleGeometry(0.044, 14);
    soot.rotateY(Math.PI);
    soot.translate(x, tail[1] + 0.09, tailZ + 0.06);
    add(soot, 'interior', false);
    exhaustPos.push(new THREE.Vector3(x, tail[1] + 0.09, tailZ - 0.06));
  }

  // mirrors: a rounded housing in body colour on a short black arm, the glass facing back
  let mirrorPos: THREE.Vector3 | null = null;
  if (win) {
    const mu = win.cabStart + (win.frontFull - win.cabStart) * 0.55;
    const ms = sampleAt(mu);
    const mx = ms[6] * HW + 0.085, my = ms[3] + 0.1, mz = zOf(mu);
    mirrorPos = new THREE.Vector3(mx + 0.095, my, mz);
    for (const s of [-1, 1]) {
      // the front half of an ellipsoid (SphereGeometry's phi 0..pi is its +z half), rounded into the wind
      const shell = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI);
      shell.scale(0.095, 0.05, 0.08);
      shell.translate(s * mx, my, mz);
      add(paintPart(shell), paint);
      const pane = new THREE.CircleGeometry(1, 20);
      pane.scale(0.086, 0.042, 1);
      pane.rotateY(Math.PI);
      pane.translate(s * mx, my, mz + 0.003);
      add(pane, mirrorGlass, false);
      const arm = new THREE.BoxGeometry(0.1, 0.02, 0.035);
      arm.translate(s * (ms[6] * HW + 0.015), my - 0.025, mz + 0.025);
      add(arm, 'trim', false);
    }
  }
  if (def.roofScoop && win) {
    const ru = win.frontFull + 0.04;
    const rs = sampleAt(ru);
    const g = new THREE.BoxGeometry(0.42, 0.08, 0.36);
    g.translate(0, rs[5] + 0.03, zOf(ru) - 0.1);
    add(paintPart(g), paint);
    // its mouth, dark
    const mouth = new THREE.PlaneGeometry(0.36, 0.05);
    mouth.translate(0, rs[5] + 0.035, zOf(ru) - 0.1 + 0.181);
    add(mouth, 'interior', false);
  }
  // F1 open-wheel cockpit halo, overhead airbox + T-cam, dorsal shark fin & exposed suspension + pushrods
  if (def.f1) {
    const cz = zOf(0.46);
    const haloRing = new THREE.TorusGeometry(0.33, 0.03, 8, 22, Math.PI);
    haloRing.rotateX(Math.PI / 2);
    haloRing.rotateZ(Math.PI);
    haloRing.scale(1.0, 1, 1.5);
    haloRing.translate(0, 0.84, cz + 0.08);
    add(haloRing, carbon);
    // central front halo pillar
    const pillar = new THREE.BoxGeometry(0.036, 0.26, 0.065);
    pillar.rotateX(-0.46);
    pillar.translate(0, 0.73, cz + 0.45);
    add(pillar, carbon);
    // driver helmet in the open cockpit (accent colour) + dark visor strip
    const helmet = new THREE.SphereGeometry(0.148, 14, 10);
    helmet.translate(0, 0.79, cz - 0.03);
    add(helmet, caliperMat);
    const visor = new THREE.BoxGeometry(0.22, 0.065, 0.11);
    visor.translate(0, 0.81, cz + 0.07);
    add(visor, 'interior', false);
    // prominent overhead roll-hoop airbox intake behind the driver + T-cam on top
    const abZ = zOf(0.56);
    const airbox = new THREE.BoxGeometry(0.28, 0.22, 0.44);
    airbox.translate(0, 0.99, abZ - 0.04);
    add(airbox, carbon);
    const abMouth = new THREE.BoxGeometry(0.2, 0.14, 0.04);
    abMouth.translate(0, 1.0, abZ + 0.17);
    add(abMouth, 'interior', false);
    const tStem = new THREE.BoxGeometry(0.028, 0.11, 0.06);
    tStem.translate(0, 1.14, abZ + 0.02);
    add(tStem, carbon);
    const tBar = new THREE.BoxGeometry(0.24, 0.026, 0.045);
    tBar.translate(0, 1.19, abZ + 0.02);
    add(tBar, caliperMat);
    // dorsal shark fin along the engine cover
    const fin = new THREE.BoxGeometry(0.024, 0.3, 1.15);
    fin.translate(0, 0.88, zOf(0.74));
    add(fin, carbon);
    // exposed upper & lower double-wishbone suspension arms + diagonal pushrods to all 4 wheels
    for (const [au, bodyHalf] of [[def.axleF, 0.22], [def.axleR, 0.24]] as const) {
      const wz = zOf(au);
      const hubX = HW - def.tyreW * 0.55;
      const armLen = Math.max(0.26, hubX - bodyHalf);
      for (const sd of [-1, 1]) {
        for (const [ay, azOff] of [[def.wheelR + 0.1, 0.11], [def.wheelR + 0.1, -0.11], [def.wheelR - 0.08, 0.09], [def.wheelR - 0.08, -0.09]] as const) {
          const arm = new THREE.BoxGeometry(armLen, 0.024, 0.032);
          arm.rotateY(sd * azOff * 1.15);
          arm.translate(sd * (bodyHalf + armLen * 0.5), ay, wz + azOff * 0.5);
          add(arm, carbon);
        }
        // diagonal pushrod strut from lower hub up to monocoque top
        const rod = new THREE.BoxGeometry(armLen * 1.08, 0.02, 0.024);
        rod.rotateZ(sd * -0.44);
        rod.translate(sd * (bodyHalf + armLen * 0.5), def.wheelR + 0.04, wz);
        add(rod, carbon);
      }
    }
  }
  // rear wing (tall twin-element DRS wing with vertical F1 endplate LED strips on F1 cars)
  if (def.wing === 'big' || def.wing === 'swan') {
    const wu = 0.935;
    const ws = sampleAt(wu);
    const span = def.width * (def.f1 ? 0.78 : def.wing === 'big' ? 0.92 : 0.82);
    const shape = new THREE.Shape();
    const chord = def.wing === 'big' ? 0.36 : 0.3;
    shape.moveTo(0, 0);
    shape.bezierCurveTo(chord * 0.3, 0.05, chord * 0.7, 0.045, chord, 0.012);
    shape.lineTo(chord, -0.004);
    shape.bezierCurveTo(chord * 0.6, 0.008, chord * 0.3, -0.01, 0, 0);
    const wg = new THREE.ExtrudeGeometry(shape, { depth: span, bevelEnabled: false, steps: 1 });
    wg.translate(0, 0, -span / 2);
    wg.rotateY(Math.PI / 2); // chord along -z (leading edge forward), span along x
    const wy = ws[4] + (def.f1 ? 0.36 : def.wing === 'big' ? 0.34 : 0.27);
    wg.translate(0, wy, zOf(wu) + chord * 0.5);
    add(wg, carbon);
    if (def.f1) {
      // upper DRS flap (accent-tinted top plane)
      const drs = new THREE.BoxGeometry(span * 0.98, 0.026, 0.16);
      drs.rotateX(0.32);
      drs.translate(0, wy + 0.11, zOf(wu) - 0.05);
      add(drs, caliperMat);
    }
    for (const s of [-1, 1]) {
      // endplates: a swept plate at each tip
      const ep = new THREE.Shape();
      ep.moveTo(-chord * 0.65, def.f1 ? -0.24 : -0.07);
      ep.lineTo(chord * 0.52, def.f1 ? -0.18 : -0.05);
      ep.lineTo(chord * 0.6, def.f1 ? 0.18 : 0.075);
      ep.lineTo(-chord * 0.48, def.f1 ? 0.19 : 0.09);
      ep.closePath();
      const epg = new THREE.ExtrudeGeometry(ep, { depth: 0.014, bevelEnabled: false });
      epg.rotateY(Math.PI / 2);
      epg.translate(s * span / 2 - (s > 0 ? 0.014 : 0), wy, zOf(wu));
      add(epg, carbon);
      if (def.f1) {
        // vertical red LED marker strip on the trailing edge of each F1 rear wing endplate
        const led = new THREE.BoxGeometry(0.018, 0.22, 0.022);
        led.translate(s * (span * 0.5), wy - 0.02, zOf(wu) - chord * 0.62);
        add(led, tailMat, false);
      }
      // swan-neck uprights from the deck up to the plane
      const h = wy - ws[4] + 0.02;
      const up = new THREE.BoxGeometry(0.024, h, 0.075);
      up.translate(0, h / 2, 0);
      up.rotateX(-0.22);
      up.translate(s * span * (def.f1 ? 0.16 : 0.3), ws[4] - 0.02, zOf(wu) - 0.08);
      add(up, carbon);
    }
  } else if (def.wing === 'duck') {
    const ws = sampleAt(0.975);
    const lip = new THREE.BoxGeometry(ws[6] * HW * 1.85, 0.045, 0.14);
    lip.rotateX(-0.35);
    lip.translate(0, ws[4] + 0.02, zOf(0.985));
    add(lip, carbon);
  }
  // arch flares
  if (def.flares) {
    for (const az of [def.axleF, def.axleR]) for (const s of [-1, 1]) {
      const t = new THREE.TorusGeometry(def.wheelR + 0.09, 0.035, 6, 20, Math.PI);
      t.rotateY(Math.PI / 2);
      t.scale(1.6, 1, 1);
      t.translate(s * HW * 0.985, def.wheelR + 0.02, zOf(az));
      add(t, 'trim');
    }
  }
  mergeParts(parts, plain.material, body);

  // wheels: each side's two wheels are one instanced draw, and so are its two calipers (they were
  // eight draws a car, and four shadow draws; now four and two). Each wheel keeps its pivot (steers),
  // spin (rolls) and mirror groups as before, with an empty slot where its mesh hung; the instances
  // copy the slots' poses whenever the car's matrices are brought up to date.
  const wg = wheelGeometries(def, setup.wheels);
  const wheels: WheelVisual[] = [];
  const wheelSlots: THREE.Object3D[] = [];
  const caliperSlots: THREE.Object3D[] = [];
  const calBox = wg.caliper.boundingBox ?? (wg.caliper.computeBoundingBox(), wg.caliper.boundingBox!);
  const calCentre = calBox.getCenter(new THREE.Vector3());
  wg.caliper.translate(-calCentre.x, -calCentre.y, -calCentre.z); // the slot holds the offset
  for (const [front, az] of [[true, def.axleF], [false, def.axleR]] as const) {
    for (const left of [true, false]) {
      const pivot = new THREE.Group();
      pivot.position.set((left ? 1 : -1) * (HW - def.tyreW / 2 - 0.035), def.wheelR, zOf(az));
      const spin = new THREE.Group();
      const mirror = new THREE.Group();
      mirror.scale.x = left ? 1 : -1;
      const wheelSlot = new THREE.Object3D();
      wheelSlot.name = 'wheel-slot';
      spin.add(wheelSlot);
      mirror.add(spin);
      const calSlot = new THREE.Object3D();
      calSlot.name = 'caliper-slot';
      calSlot.position.copy(calCentre);
      mirror.add(calSlot);
      pivot.add(mirror);
      root.add(pivot);
      wheels.push({ pivot, spin, radius: def.wheelR, front, left });
      wheelSlots.push(wheelSlot);
      caliperSlots.push(calSlot);
    }
  }
  const syncs: (() => void)[] = [];
  for (const left of [true, false]) {
    const pick = <T,>(list: T[]) => list.filter((_, k) => wheels[k].left === left);
    const wheelMesh = new THREE.InstancedMesh(wg.wheel, plain.material, 2);
    wheelMesh.name = 'wheel';
    castFirst(wheelMesh, wg.wheelCasts);
    const caliperMesh = new THREE.InstancedMesh(wg.caliper, caliperMat, 2);
    caliperMesh.name = 'caliper';
    root.add(wheelMesh, caliperMesh);
    syncs.push(followSlots(root, wheelMesh, pick(wheelSlots), def, !left), followSlots(root, caliperMesh, pick(caliperSlots), def, !left));
  }
  const updateMatrixWorld = root.updateMatrixWorld.bind(root);
  root.updateMatrixWorld = (force?: boolean) => {
    updateMatrixWorld(force);
    for (const sync of syncs) sync();
  };
  root.updateMatrixWorld(true);

  // the Driftwing: folds out of the sills
  const makeWing = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    const su = 0.37;
    const ss = sampleAt(su);
    pivot.position.set(side * ss[6] * HW * 0.9, ss[1] + 0.2, zOf(su));
    const span = 1.55, root = 1.3, tipC = 0.55, sweep = 0.75;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(span, -sweep);
    shape.lineTo(span, -sweep - tipC);
    shape.lineTo(0, -root);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 });
    g.rotateX(Math.PI / 2); // lie flat in xz: x outward, -z backward
    const panel = new THREE.Mesh(g, carbon);
    panel.name = 'wing';
    panel.castShadow = true;
    const holder = new THREE.Group();
    holder.scale.x = side;
    holder.add(panel);
    // glowing leading edge
    const le = new THREE.BoxGeometry(Math.hypot(span, sweep), 0.03, 0.04);
    le.translate(Math.hypot(span, sweep) / 2, 0.01, 0);
    le.rotateY(Math.atan2(sweep, span));
    const te = new THREE.BoxGeometry(0.03, 0.03, tipC);
    te.translate(span, 0.01, -sweep - tipC / 2);
    const glow = new THREE.Mesh(merge([le, te]), wingGlow);
    glow.name = 'wing-glow';
    holder.add(glow);
    const tip = new THREE.Object3D();
    tip.position.set(span, 0, -sweep - tipC * 0.5);
    holder.add(tip);
    pivot.add(holder);
    pivot.visible = false;
    body.add(pivot);
    return { pivot, tip };
  };
  const wl = makeWing(1), wr = makeWing(-1);

  const contactMat = new THREE.MeshBasicMaterial({
    map: getContactTexture(), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  materials.push(contactMat);
  const cg = new THREE.PlaneGeometry(def.width * 1.22, def.length * 1.12);
  cg.rotateX(-Math.PI / 2);
  const contact = new THREE.Mesh(cg, contactMat);
  contact.name = 'contact';
  contact.position.y = 0.02;
  contact.renderOrder = 1;
  root.add(contact);
  const intakeU = def.intakes ? def.axleR - 0.12 : null;

  void rings; void us;
  const headLightPos = new THREE.Vector3(0, hlY, noseZ + 0.1);
  const tailLightPos = new THREE.Vector3(0, tlY, tailZ - 0.1);
  const flamePos = exhaustPos.length ? exhaustPos : [new THREE.Vector3(-0.24, tail[1] + 0.11, tailZ - 0.04), new THREE.Vector3(0.24, tail[1] + 0.11, tailZ - 0.04)];

  const visual: CarVisual = {
    def, root, body, wheels, wingL: wl.pivot, wingR: wr.pivot, paint, headMat, tailMat, wingGlow,
    headLightPos, tailLightPos, wingTipL: wl.tip, wingTipR: wr.tip, exhaustPos, flamePos, mirrorPos, contact,
    setSetup(s: CarSetup, num = number) {
      const g = liveryCanvas.getContext('2d')!;
      paintLivery(g, liveryCanvas.width, liveryCanvas.height, s, num, intakeU, !!def.f1);
      livery.needsUpdate = true;
      const fin = s.finish;
      paint.metalness = fin === 'matte' ? 0.15 : fin === 'gloss' ? 0.05 : 0.6;
      paint.roughness = fin === 'matte' ? 0.62 : fin === 'gloss' ? 0.22 : 0.3;
      paint.clearcoat = fin === 'matte' ? 0 : 1;
      paint.normalScale.setScalar(fin === 'metallic' || fin === 'pearl' ? 0.14 : 0.0);
      paint.iridescence = fin === 'pearl' ? 0.7 : 0;
      paint.iridescenceIOR = 1.6;
      caliperMat.color.set(s.accent === '#15171b' ? '#d9342b' : s.accent);
    },
    setDeploy(t: number) {
      const k = THREE.MathUtils.smoothstep(t, 0, 1);
      for (const [p, side] of [[wl.pivot, 1], [wr.pivot, -1]] as const) {
        p.visible = k > 0.01;
        p.rotation.set(0, side * (1 - k) * -1.45, side * k * 0.06);
        p.scale.setScalar(0.35 + 0.65 * k);
      }
    },
    setLights(night: number, braking: boolean) {
      headMat.emissiveIntensity = 0.65 + night * 5.2;
      tailMat.emissiveIntensity = (0.7 + night * 2.4) * (braking ? 3.5 : 1);
    },
    dispose() {
      root.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); });
      materials.forEach((m) => m.dispose());
      plain.textures.forEach((t) => t.dispose());
      livery.dispose();
      flake.dispose();
    },
  };
  visual.setSetup(setup, number);
  visual.setDeploy(0);
  return visual;
}
