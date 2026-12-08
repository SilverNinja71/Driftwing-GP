// The route's ramps and rings, drawn. All its kickers are one merged mesh: a steel plate with
// chevrons, festival planks, stone setts or packed earth, from one small atlas drawn at run time.
// They take shadows but cast none (a low wedge's own shadow hardly shows, and a caster would cost
// a second draw call in the shadow pass). All its rings are one additive InstancedMesh of tori,
// each flashing when a car flies through it. So the whole lot is at most two draw calls.
// Crests need nothing: the road itself is the ramp.

import * as THREE from 'three';
import type { Track } from '../world/track';
import type { QualityPreset } from './quality';
import { KICKER_BEVEL, kickersOf, type KickerSet } from '../world/placements';
import { ringsOf } from '../game/flight';
import { canvasTexture } from './textures';

type Style = KickerSet['kickers'][number]['style'];
/** The atlas: a column per style; the slope's top in the lower row, the lip's face in the upper. */
const STYLES: Style[] = ['plate', 'planks', 'stone', 'earth'];
const TILE = 128;
const INSET = 2 / (TILE * 4);

/** Rings: the tube's thickness (× the ring's radius), the resting glow and how long a flash takes (s). */
const TUBE = 0.055;
const RING_COLOUR = new THREE.Color(0.32, 0.86, 1);
const FLASH_TIME = 0.7;

export class PlacementsView {
  readonly group = new THREE.Group();
  private kickers: THREE.Mesh | null = null;
  private rings: THREE.InstancedMesh | null = null;
  private ringAt: { x: number; y: number; z: number; r: number }[] = [];
  private flashLeft: number[] = [];
  private glowT = 0;
  private tmp = new THREE.Color();
  private textures: THREE.Texture[] = [];

  constructor(track: Track, preset: QualityPreset) {
    this.group.name = 'placements';
    const geo = kickerGeometry(track);
    if (geo) {
      const map = canvasTexture(TILE * 4, TILE * 2, drawAtlas);
      this.textures.push(map);
      const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.12 });
      this.kickers = new THREE.Mesh(geo, mat);
      this.kickers.name = 'kickers';
      this.kickers.castShadow = false;
      this.kickers.receiveShadow = preset.shadowMap > 0;
      this.group.add(this.kickers);
    }
    const rings = ringsOf(track);
    if (rings.length) {
      const torus = new THREE.TorusGeometry(1, TUBE, 8, 48);
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const mesh = new THREE.InstancedMesh(torus, mat, rings.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
      rings.forEach((r, k) => {
        // a torus faces +z; a car flying at heading yaw moves along (sin yaw, cos yaw)
        q.setFromAxisAngle(up, r.yaw);
        m.compose(p.set(r.x, r.y, r.z), q, s.set(r.r, r.r, r.r));
        mesh.setMatrixAt(k, m);
        mesh.setColorAt(k, RING_COLOUR);
        this.ringAt.push({ x: r.x, y: r.y, z: r.z, r: r.r });
        this.flashLeft.push(0);
      });
      mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      // the instances stand still: their bounds, once their matrices are in
      mesh.computeBoundingSphere();
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 4;
      mesh.name = 'rings';
      this.rings = mesh;
      this.group.add(mesh);
    }
  }

  /** A car flew through a ring here: flash the nearest one. */
  flash(x: number, y: number, z: number) {
    let best = -1, bestD = Infinity;
    this.ringAt.forEach((r, k) => {
      const d = Math.hypot(x - r.x, y - r.y, z - r.z);
      if (d < r.r + 4 && d < bestD) { best = k; bestD = d; }
    });
    if (best >= 0) this.flashLeft[best] = FLASH_TIME;
  }

  /** dt: seconds the race (or the replay) moved on: 0 holds the glow as it is. */
  update(dt: number) {
    const mesh = this.rings;
    if (!mesh || dt <= 0) return;
    this.glowT += dt;
    const breathe = 0.85 + 0.15 * Math.sin(this.glowT * 3);
    for (let k = 0; k < this.flashLeft.length; k++) {
      const f = Math.max(0, this.flashLeft[k] - dt);
      this.flashLeft[k] = f;
      const flash = f / FLASH_TIME;
      mesh.setColorAt(k, this.tmp.copy(RING_COLOUR).multiplyScalar(breathe + 3.5 * flash * flash));
    }
    mesh.instanceColor!.needsUpdate = true;
  }

  dispose() {
    this.group.removeFromParent();
    if (this.kickers) {
      this.kickers.geometry.dispose();
      (this.kickers.material as THREE.Material).dispose();
    }
    if (this.rings) {
      this.rings.geometry.dispose();
      (this.rings.material as THREE.Material).dispose();
      this.rings.dispose();
    }
    for (const t of this.textures) t.dispose();
  }
}

/** A point on the road between samples a and a + 1 (f of the way), lat metres to its right. */
function roadPoint(track: Track, a: number, f: number, lat: number, out: THREE.Vector3) {
  const p = track.pointAt(a, lat), q = track.pointAt(a + 1, lat);
  return out.set(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, p.z + (q.z - p.z) * f);
}

/** Every kicker of the route as one geometry: the slope's top (h·t² up to the lip, bevelled at its
 *  sides, as Track.ground() has it) and the lip's vertical face, in the atlas's tile for its style. */
function kickerGeometry(track: Track): THREE.BufferGeometry | null {
  const { kickers, loop } = kickersOf(track);
  if (!kickers.length) return null;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3();
  const quads = (first: number, rows: number, cols: number) => {
    for (let j = 0; j < rows - 1; j++)
      for (let c = 0; c < cols - 1; c++) {
        const a = first + j * cols + c, b = a + cols;
        // counter-clockwise seen from above, as the road's own mesh
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
  };
  for (const k of kickers) {
    const col = STYLES.indexOf(k.style);
    const u0 = col / 4 + INSET, u1 = (col + 1) / 4 - INSET;
    const steps = Math.max(8, Math.ceil(k.len));
    const at = (d: number) => {
      let s = k.from + d;
      if (track.closed) s -= Math.floor(s / loop) * loop;
      const u = Math.min(track.n - 1.0001, Math.max(0, s / track.ds));
      return { a: Math.floor(u), f: u - Math.floor(u) };
    };
    const across = (a: number, f: number) => {
      const hw = track.halfW[track.idx(a)] + (track.halfW[track.idx(a + 1)] - track.halfW[track.idx(a)]) * f;
      const [l0, l1] = k.half >= 0 ? [k.lat - k.half, k.lat + k.half] : [-hw, hw];
      const b = Math.min(KICKER_BEVEL, (l1 - l0) / 4);
      return [l0, l0 + b, l1 - b, l1];
    };
    // the top: a row of four points across at every metre up the slope
    const top = pos.length / 3;
    for (let j = 0; j <= steps; j++) {
      const d = (j / steps) * k.len, t = d / k.len, { a, f } = at(Math.min(d, k.len - 0.01));
      const lats = across(a, f), h = k.h * t * t;
      lats.forEach((lat, c) => {
        roadPoint(track, a, f, lat, p);
        pos.push(p.x, p.y + 0.05 + (c === 0 || c === 3 ? 0 : h), p.z);
        uv.push(u0 + ((u1 - u0) * (lat - lats[0])) / (lats[3] - lats[0]), INSET + (0.5 - 2 * INSET) * t);
      });
    }
    quads(top, steps + 1, 4);
    // the lip's face: from the top's last row down to the road
    const { a, f } = at(k.len - 0.01), lats = across(a, f), face = pos.length / 3;
    for (const row of [1, 0]) {
      lats.forEach((lat, c) => {
        roadPoint(track, a, f, lat, p);
        const y = row ? p.y + 0.05 + (c === 0 || c === 3 ? 0 : k.h) : p.y - 0.03;
        pos.push(p.x, y, p.z);
        uv.push(u0 + ((u1 - u0) * (lat - lats[0])) / (lats[3] - lats[0]), row ? 1 - INSET : 0.5 + INSET);
      });
    }
    // the face looks forward, down the road past the lip
    for (let c = 0; c < 3; c++) {
      const t0 = face + c, b0 = face + 4 + c;
      idx.push(t0, t0 + 1, b0, t0 + 1, b0 + 1, b0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** A small deterministic noise for the atlas's grain. */
function grain(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** The atlas: per style, the slope (lower row; up the canvas is towards the lip) and the lip's face. */
function drawAtlas(g: CanvasRenderingContext2D) {
  const T = TILE;
  STYLES.forEach((style, col) => {
    const x0 = col * T;
    // each style stays inside its own column
    g.save();
    g.beginPath();
    g.rect(x0, 0, T, T * 2);
    g.clip();
    const rand = grain(col * 977 + 13);
    // the slope: canvas rows T..2T (the lower half, v 0..0.5)
    const y0 = T;
    const speckle = (base: string, dark: string, n: number) => {
      g.fillStyle = base;
      g.fillRect(x0, y0, T, T);
      g.fillStyle = dark;
      for (let k = 0; k < n; k++) g.fillRect(x0 + rand() * T, y0 + rand() * T, 1 + rand() * 2, 1 + rand() * 2);
    };
    if (style === 'plate') {
      speckle('#7d848b', 'rgba(40,44,50,0.35)', 260);
      // tread: short diagonal ridges
      g.strokeStyle = 'rgba(210,216,222,0.35)';
      g.lineWidth = 1;
      for (let yy = 4; yy < T; yy += 8)
        for (let xx = (yy / 8) % 2 ? 4 : 0; xx < T; xx += 8) { g.beginPath(); g.moveTo(x0 + xx, y0 + yy + 3); g.lineTo(x0 + xx + 4, y0 + yy); g.stroke(); }
      // three chevrons pointing up the slope
      g.fillStyle = '#f2b51c';
      for (const cy of [26, 62, 98]) {
        g.beginPath();
        g.moveTo(x0 + 18, y0 + cy + 16); g.lineTo(x0 + T / 2, y0 + cy - 6); g.lineTo(x0 + T - 18, y0 + cy + 16);
        g.lineTo(x0 + T - 30, y0 + cy + 22); g.lineTo(x0 + T / 2, y0 + cy + 6); g.lineTo(x0 + 30, y0 + cy + 22);
        g.closePath(); g.fill();
      }
      // the lip's edge
      g.fillStyle = '#f2b51c';
      g.fillRect(x0, y0, T, 5);
    } else if (style === 'planks') {
      for (let k = 0; k < 8; k++) {
        const shade = 150 + Math.floor(rand() * 40);
        g.fillStyle = `rgb(${shade},${Math.floor(shade * 0.66)},${Math.floor(shade * 0.38)})`;
        g.fillRect(x0, y0 + k * 16, T, 16);
        g.fillStyle = 'rgba(60,35,15,0.35)';
        for (let q = 0; q < 6; q++) g.fillRect(x0 + rand() * T, y0 + k * 16 + 3 + rand() * 10, 10 + rand() * 30, 1);
        g.fillStyle = 'rgba(40,22,8,0.8)';
        g.fillRect(x0, y0 + k * 16, T, 1.5);
        // nails
        g.fillStyle = 'rgba(30,30,30,0.7)';
        for (const nx of [10, T / 2, T - 10]) g.fillRect(x0 + nx, y0 + k * 16 + 7, 2, 2);
      }
    } else if (style === 'stone') {
      g.fillStyle = '#6f6a62';
      g.fillRect(x0, y0, T, T);
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 6; c++) {
          const shade = 128 + Math.floor(rand() * 40);
          g.fillStyle = `rgb(${shade},${shade - 4},${shade - 12})`;
          const xx = c * 24 + (r % 2 ? 12 : 0);
          g.fillRect(x0 + Math.max(0, xx + 1), y0 + r * 16 + 1, Math.min(22, T - xx - 1), 14);
        }
    } else {
      speckle('#7a5a3c', 'rgba(50,32,18,0.5)', 600);
      g.fillStyle = 'rgba(160,130,95,0.35)';
      for (let k = 0; k < 140; k++) g.fillRect(x0 + rand() * T, y0 + rand() * T, 2, 2);
      // tyre tracks up the slope
      g.fillStyle = 'rgba(45,30,18,0.35)';
      for (const tx of [30, 44, 84, 98]) g.fillRect(x0 + tx, y0, 6, T);
    }
    // the lip's face: canvas rows 0..T
    if (style === 'plate') {
      g.fillStyle = '#1b1b1b';
      g.fillRect(x0, 0, T, T);
      g.fillStyle = '#f2b51c';
      for (let k = -T; k < T * 2; k += 24) {
        g.beginPath();
        g.moveTo(x0 + k, T); g.lineTo(x0 + k + 12, T); g.lineTo(x0 + k + 12 + T, 0); g.lineTo(x0 + k + T, 0);
        g.closePath(); g.fill();
      }
    } else if (style === 'planks') {
      g.fillStyle = '#5a3a1e';
      g.fillRect(x0, 0, T, T);
      g.fillStyle = 'rgba(25,14,6,0.8)';
      for (let k = 0; k < T; k += 16) g.fillRect(x0 + k, 0, 2, T);
    } else if (style === 'stone') {
      g.fillStyle = '#5f5a53';
      g.fillRect(x0, 0, T, T);
      g.fillStyle = '#8a857c';
      for (let k = 0; k < T; k += 32) g.fillRect(x0 + k + 2, 4, 28, T - 8);
    } else {
      g.fillStyle = '#5a4128';
      g.fillRect(x0, 0, T, T);
    }
    g.restore();
  });
}
