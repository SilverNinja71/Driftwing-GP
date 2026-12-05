// Procedural textures, generated at startup (no downloads).

import * as THREE from 'three';
import { mulberry32 } from '../core/rng';

/** Tileable value noise with integer period. */
function tileNoise(size: number, period: number, seed: number) {
  const r = mulberry32(seed);
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = r();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = (x / size) * period, fy = (y / size) * period;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = lattice[(iy % period) * period + (ix % period)];
    const b = lattice[(iy % period) * period + ((ix + 1) % period)];
    const c = lattice[((iy + 1) % period) * period + (ix % period)];
    const d = lattice[((iy + 1) % period) * period + ((ix + 1) % period)];
    out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  return out;
}

function tileFbm(size: number, basePeriod: number, octaves: number, seed: number) {
  const out = new Float32Array(size * size);
  let amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = tileNoise(size, basePeriod << o, seed + o * 101);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    norm += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

function dataTex(data: Uint8Array, size: number, srgb = false) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function heightToNormal(h: Float32Array, size: number, strength: number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = h[y * size + ((x - 1 + size) % size)], r = h[y * size + ((x + 1) % size)];
    const u = h[((y - 1 + size) % size) * size + x], d = h[((y + 1) % size) * size + x];
    let nx = (l - r) * strength, ny = (u - d) * strength, nz = 1;
    const len = Math.hypot(nx, ny, nz);
    nx /= len; ny /= len; nz /= len;
    const o = (y * size + x) * 4;
    data[o] = (nx * 0.5 + 0.5) * 255; data[o + 1] = (ny * 0.5 + 0.5) * 255; data[o + 2] = (nz * 0.5 + 0.5) * 255; data[o + 3] = 255;
  }
  return data;
}

export interface TextureSet {
  noise: THREE.DataTexture; // RGBA: four independent tileable fbm noises
  detailNormal: THREE.DataTexture; // fine grain normal (asphalt, rock)
  waterNormal: THREE.DataTexture;
  flake: THREE.DataTexture; // car paint metallic flakes
  soft: THREE.Texture; // radial soft sprite
  spark: THREE.Texture;
  puff: THREE.Texture; // a lumpy billow of smoke
}

let cached: TextureSet | null = null;

export function getTextures(): TextureSet {
  if (cached) return cached;
  const S = 256;
  const n0 = tileFbm(S, 4, 5, 11), n1 = tileFbm(S, 8, 4, 23), n2 = tileFbm(S, 16, 4, 37), n3 = tileFbm(S, 32, 3, 51);
  const nd = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    nd[i * 4] = n0[i] * 255; nd[i * 4 + 1] = n1[i] * 255; nd[i * 4 + 2] = n2[i] * 255; nd[i * 4 + 3] = n3[i] * 255;
  }
  const noise = dataTex(nd, S);

  const D = 512;
  const grain = tileFbm(D, 64, 3, 71);
  const coarse = tileFbm(D, 8, 3, 72);
  for (let i = 0; i < grain.length; i++) grain[i] = grain[i] * 0.7 + coarse[i] * 0.3;
  const detailNormal = dataTex(heightToNormal(grain, D, 6), D);

  const wh = tileFbm(S, 8, 5, 91);
  const waterNormal = dataTex(heightToNormal(wh, S, 9), S);

  const F = 256;
  const r = mulberry32(5);
  const fd = new Uint8Array(F * F * 4);
  for (let i = 0; i < F * F; i++) {
    let x = r() * 2 - 1, y = r() * 2 - 1;
    const spark = r() < 0.35 ? 1 : 0.25;
    x *= spark; y *= spark;
    const z = Math.sqrt(Math.max(0, 1 - x * x * 0.5 - y * y * 0.5));
    fd[i * 4] = (x * 0.5 + 0.5) * 255; fd[i * 4 + 1] = (y * 0.5 + 0.5) * 255; fd[i * 4 + 2] = z * 255; fd[i * 4 + 3] = 255;
  }
  const flake = dataTex(fd, F);
  flake.minFilter = THREE.LinearMipmapLinearFilter;

  cached = { noise, detailNormal, waterNormal, flake, soft: radialSprite(false), spark: radialSprite(true), puff: puffSprite() };
  return cached;
}

function radialSprite(hard: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (hard) {
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A puff of smoke: soft lumps of slightly different greys inside a circle that fades to nothing,
 * so overlapping puffs (each turned its own way) billow instead of stacking up as discs. */
function puffSprite() {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const r = mulberry32(17);
  for (let k = 0; k < 16; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * n * 0.2;
    const x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, rad = n * (0.15 + r() * 0.16);
    const v = Math.round(222 + r() * 33);
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
    grd.addColorStop(0.6, `rgba(${v},${v},${v},0.2)`);
    grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, n, n);
  }
  // keep it inside a circle that fades out, so no edge ever shows
  g.globalCompositeOperation = 'destination-in';
  const edge = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  edge.addColorStop(0, 'rgba(255,255,255,1)');
  edge.addColorStop(0.55, 'rgba(255,255,255,0.85)');
  edge.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = edge;
  g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A canvas texture with text, used for signs, billboards and livery decals. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
