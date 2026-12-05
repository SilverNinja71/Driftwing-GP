// Porto Lume's harbour quays: a stone wall round the basin where it meets the land, with a coping,
// paving and iron bollards on top, lamp posts for the night races, and a pier head at each end
// where the quay meets the open bay. The ground behind the wall is raised by the terrain function
// (region.ts); this only dresses it.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from './track';
import { BASINS, QUAY_ARCS, QUAY_Y, type Cove } from './region';
import { canvasTexture } from '../render/textures';
import { worldUniforms } from './terrainMesh';
import { mulberry32 } from '../core/rng';

const WALL_FOOT = -4.5, COPING_TOP = QUAY_Y + 0.32, COPING_IN = -0.22, COPING_OUT = 0.62;
const PAVING_OUT = 6.5, BOLLARD_EVERY = 9, LAMP_EVERY = 20;

export interface QuaysBuild {
  group: THREE.Group;
  /** lamps glow with the world's lights (0 by day, 1 at night) */
  update(lights: number): void;
  dispose(): void;
}

/** Courses of limestone blocks, 4 m of wall square. */
function drawMasonry(g: CanvasRenderingContext2D, size: number) {
  const rnd = mulberry32(611);
  g.fillStyle = '#6f675c';
  g.fillRect(0, 0, size, size);
  const course = size / 8;
  for (let row = 0; row < 8; row++) {
    let x = -rnd() * course * 2;
    while (x < size) {
      const w = course * (1.4 + rnd() * 1.6);
      const t = 0.86 + rnd() * 0.22;
      const c = (v: number) => Math.round(Math.min(255, v * t));
      g.fillStyle = `rgb(${c(196)},${c(186)},${c(166)})`;
      const gap = Math.max(2, size / 256);
      // blocks wrap round the edge so the texture tiles
      for (const off of [0, size]) g.fillRect(x - off + gap, row * course + gap, w - gap * 2, course - gap * 2);
      // a little weathering on each block
      for (let k = 0; k < 6; k++) {
        g.fillStyle = `rgba(80,72,60,${0.05 + rnd() * 0.08})`;
        const px = x + rnd() * w, py = row * course + rnd() * course;
        g.fillRect(px, py, 2 + rnd() * w * 0.3, 1 + rnd() * 3);
      }
      x += w;
    }
  }
}

/** Stone flags in a running bond, 3 m square. */
function drawPaving(g: CanvasRenderingContext2D, size: number) {
  const rnd = mulberry32(907);
  g.fillStyle = '#8b8376';
  g.fillRect(0, 0, size, size);
  const rowH = size / 5;
  for (let row = 0; row < 5; row++) {
    let x = row % 2 ? -rowH * 0.6 : 0;
    while (x < size) {
      const w = rowH * (1.1 + rnd() * 0.8);
      const t = 0.9 + rnd() * 0.16;
      const c = (v: number) => Math.round(Math.min(255, v * t));
      g.fillStyle = `rgb(${c(205)},${c(197)},${c(180)})`;
      for (const off of [0, size]) g.fillRect(x - off + 2, row * rowH + 2, w - 4, rowH - 4);
      x += w;
    }
  }
}

/** A ribbon along the basin's edge from angle a0 to a1: for each profile point [out, y] a row of
 *  vertices; uv runs along the edge in metres (u) and down the profile in metres (v). */
function ribbon(b: Cove, a0: number, a1: number, profile: [number, number, number][], uScale: number, vScale: number) {
  const steps = Math.max(8, Math.ceil(((a1 - a0) * (b.rx + b.rz)) / 2 / 1.5));
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  let along = 0, px = 0, pz = 0;
  for (let s = 0; s <= steps; s++) {
    const a = a0 + ((a1 - a0) * s) / steps;
    const ex = b.x + b.rx * Math.cos(a), ez = b.z + b.rz * Math.sin(a);
    if (s > 0) along += Math.hypot(ex - px, ez - pz);
    px = ex; pz = ez;
    const dx = ex - b.x, dz = ez - b.z, l = Math.hypot(dx, dz);
    let v = 0;
    profile.forEach(([out, y, shade], k) => {
      if (k > 0) v += Math.hypot(out - profile[k - 1][0], y - profile[k - 1][1]);
      pos.push(ex + (dx / l) * out, y, ez + (dz / l) * out);
      uv.push(along / uScale, v / vScale);
      col.push(shade, shade, shade * (shade < 0.8 ? 0.93 : 1));
    });
  }
  const n = profile.length;
  // wound so a face rising up the profile faces the basin, and one running outwards faces up
  for (let s = 0; s < steps; s++) for (let k = 0; k + 1 < n; k++) {
    const a = s * n + k, c = a + n;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  // smooth along the curve; a profile point given twice keeps a sharp edge between two faces
  g.computeVertexNormals();
  return g;
}

/** A point on the basin's edge at angle a, pushed out by `out` metres, and the outward direction. */
function edgeAt(b: Cove, a: number, out: number) {
  const ex = b.x + b.rx * Math.cos(a), ez = b.z + b.rz * Math.sin(a);
  const dx = ex - b.x, dz = ez - b.z, l = Math.hypot(dx, dz);
  return { x: ex + (dx / l) * out, z: ez + (dz / l) * out, nx: dx / l, nz: dz / l };
}

function withColour(g: THREE.BufferGeometry, shade: number) {
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(shade), 3));
  return g;
}

/** Build the quays of every basin near this route (none if the route doesn't pass a harbour). */
export function buildQuays(track: Track, shadows: boolean): QuaysBuild | null {
  const near = BASINS.map((b, k) => ({ b, k })).filter(({ b }) => {
    const i = track.nearestGlobal(b.x, b.z);
    return i >= 0 && Math.hypot(track.x[i] - b.x, track.z[i] - b.z) < 260;
  });
  if (!near.length) return null;

  const group = new THREE.Group();
  group.name = 'quays';
  const masonry = canvasTexture(512, 512, (g) => drawMasonry(g, 512));
  const flags = canvasTexture(512, 512, (g) => drawPaving(g, 512));
  for (const t of [masonry, flags]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const stone = new THREE.MeshStandardMaterial({ map: masonry, vertexColors: true, roughness: 0.88 });
  const paving = new THREE.MeshStandardMaterial({ map: flags, vertexColors: true, roughness: 0.8 });
  // after dark each lamp lights a warm pool on the paving (aGlow: how close a lamp stands)
  paving.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = worldUniforms.uLights;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.6, 0.28) * vGlow * vGlow * uLights * 0.32;');
  };
  const iron = new THREE.MeshStandardMaterial({ color: 0x1d2226, roughness: 0.5, metalness: 0.6 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.3 });
  const owned: { dispose(): void }[] = [masonry, flags, stone, paving, iron, glow];

  const stoneParts: THREE.BufferGeometry[] = [];
  const pavingParts: THREE.BufferGeometry[] = [];
  const bollards: THREE.Matrix4[] = [];
  const lamps: THREE.Matrix4[] = [];
  for (const { b, k } of near) {
    const [a0, a1] = QUAY_ARCS[k];
    // the wall's face (dark and weedy below the tide line), then the coping stones over it
    stoneParts.push(ribbon(b, a0, a1, [
      [0, WALL_FOOT, 0.28], [0, -0.1, 0.42], [0, 0.75, 1], [0, QUAY_Y + 0.06, 1],
      [0, QUAY_Y + 0.06, 1.05], [COPING_IN, QUAY_Y + 0.06, 1.05],
      [COPING_IN, QUAY_Y + 0.06, 1.08], [COPING_IN, COPING_TOP, 1.12],
      [COPING_IN, COPING_TOP, 1.12], [COPING_OUT, COPING_TOP, 1.12],
      [COPING_OUT, COPING_TOP, 1.05], [COPING_OUT, QUAY_Y, 1],
    ], 4, 4));
    // bollards along the edge, lamp posts further back
    const arcLen = ((a1 - a0) * (b.rx + b.rz)) / 2;
    const place = (every: number, out: number, list: THREE.Matrix4[]) => {
      const count = Math.max(2, Math.floor(arcLen / every));
      for (let i = 0; i < count; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / count;
        const p = edgeAt(b, a, out);
        const y = Math.max(QUAY_Y, track.terrainHeight(p.x, p.z)) + 0.035;
        list.push(new THREE.Matrix4().makeTranslation(p.x, y, p.z));
      }
    };
    place(BOLLARD_EVERY, 1.15, bollards);
    const firstLamp = lamps.length;
    place(LAMP_EVERY, 4.8, lamps);
    const lampAt = lamps.slice(firstLamp).map((m) => new THREE.Vector3().setFromMatrixPosition(m));
    // the paving, over the raised ground (it climbs where the road's bank does)
    const steps = Math.ceil(((a1 - a0) * (b.rx + b.rz)) / 2 / 1.5);
    const rows = 4;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], lit: number[] = [];
    let along = 0, prev = edgeAt(b, a0, 0);
    for (let s = 0; s <= steps; s++) {
      const a = a0 + ((a1 - a0) * s) / steps;
      const e = edgeAt(b, a, 0);
      along += Math.hypot(e.x - prev.x, e.z - prev.z);
      prev = e;
      for (let r = 0; r <= rows; r++) {
        const out = COPING_OUT + ((PAVING_OUT - COPING_OUT) * r) / rows;
        const p = edgeAt(b, a, out);
        const y = Math.max(QUAY_Y, track.terrainHeight(p.x, p.z)) + 0.035;
        pos.push(p.x, y, p.z);
        uv.push(along / 3, out / 3);
        let g = 0;
        for (const l of lampAt) g += Math.exp(-((l.x - p.x) ** 2 + (l.z - p.z) ** 2) / (2 * 3.4 * 3.4));
        lit.push(Math.min(1, g));
      }
    }
    for (let s = 0; s < steps; s++) for (let r = 0; r < rows; r++) {
      const a = s * (rows + 1) + r, c = a + rows + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    pg.setAttribute('aGlow', new THREE.Float32BufferAttribute(lit, 1));
    pg.setIndex(idx);
    pg.computeVertexNormals();
    pavingParts.push(withColour(pg, 1));

    // a pier head where each end of the wall meets the bay
    for (const [a, dir] of [[a0, -1], [a1, 1]] as const) {
      const e = edgeAt(b, a, 0.4);
      const head = new THREE.BoxGeometry(3.2, COPING_TOP + 0.12 - WALL_FOOT, 3.2);
      head.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(e.x - e.nz * dir * 0.9, (COPING_TOP + 0.12 + WALL_FOOT) / 2, e.z + e.nx * dir * 0.9),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(e.nx, e.nz)),
        new THREE.Vector3(1, 1, 1)));
      // the box's sides take 3.2 m of the masonry; its own uv runs 0..1, so scale it
      const huv = head.getAttribute('uv');
      for (let v = 0; v < huv.count; v++) huv.setXY(v, huv.getX(v) * 0.8, huv.getY(v) * (COPING_TOP - WALL_FOOT) / 4);
      stoneParts.push(withColour(head, 0.95));
    }

  }

  const flat = stoneParts.map((g) => g.toNonIndexed());
  const stoneMesh = new THREE.Mesh(mergeGeometries(flat)!, stone);
  stoneParts.forEach((g) => g.dispose());
  flat.forEach((g) => g.dispose());
  stoneMesh.receiveShadow = true;
  stoneMesh.castShadow = shadows;
  stoneMesh.name = 'quay-walls';
  group.add(stoneMesh);
  const pavingMesh = new THREE.Mesh(mergeGeometries(pavingParts)!, paving);
  pavingParts.forEach((g) => g.dispose());
  pavingMesh.receiveShadow = true;
  pavingMesh.name = 'quay-paving';
  group.add(pavingMesh);

  // bollards: a squat iron post with a wider cap
  const bollardGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.17, 0.21, 0.55, 10).translate(0, 0.275, 0),
    new THREE.CylinderGeometry(0.25, 0.19, 0.12, 10).translate(0, 0.6, 0),
  ])!;
  const bollardMesh = new THREE.InstancedMesh(bollardGeo, iron, bollards.length);
  bollards.forEach((m, i) => bollardMesh.setMatrixAt(i, m));
  bollardMesh.castShadow = shadows;
  bollardMesh.computeBoundingSphere();
  group.add(bollardMesh);
  // lamp posts: a slim iron post and a lantern that lights up after dark
  const postGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.07, 0.11, 3.6, 8).translate(0, 1.8, 0),
    new THREE.CylinderGeometry(0.2, 0.24, 0.12, 8).translate(0, 3.62, 0),
    new THREE.CylinderGeometry(0.03, 0.2, 0.22, 8).translate(0, 4.2, 0),
  ])!;
  const postMesh = new THREE.InstancedMesh(postGeo, iron, lamps.length);
  const globeGeo = new THREE.CylinderGeometry(0.17, 0.13, 0.42, 8).translate(0, 3.9, 0);
  const globeMesh = new THREE.InstancedMesh(globeGeo, glow, lamps.length);
  lamps.forEach((m, i) => { postMesh.setMatrixAt(i, m); globeMesh.setMatrixAt(i, m); });
  postMesh.castShadow = shadows;
  postMesh.computeBoundingSphere();
  globeMesh.computeBoundingSphere();
  group.add(postMesh, globeMesh);
  owned.push(bollardGeo, postGeo, globeGeo, bollardMesh, postMesh, globeMesh);

  return {
    group,
    update(lights: number) {
      glow.emissiveIntensity = 0.15 + lights * 2.6;
    },
    dispose() {
      group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.Mesh).geometry.dispose(); });
      for (const o of owned) o.dispose();
    },
  };
}
