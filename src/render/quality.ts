// Quality presets, the first-run benchmark and dynamic resolution.

import type { QualityName } from '../core/save';

export interface QualityPreset {
  name: QualityName;
  /** cap on devicePixelRatio */
  maxPixelRatio: number;
  /** starting render scale (dynamic resolution moves between minScale and this) */
  renderScale: number;
  minScale: number;
  shadowMap: number; // 0 = no shadows
  shadowExtent: number;
  ssao: boolean;
  aa: 'fxaa' | 'smaa';
  bloom: boolean;
  speedFx: boolean;
  terrainDetail: number;
  scenery: number; // density multiplier
  sceneryDistance: number; // metres of scenery drawn around the camera
  envSize: number; // sky cube map size for reflections
  envInterval: number; // seconds between reflection bakes
  particles: number; // particle budget multiplier
  far: number; // camera far plane
}

export const PRESETS: Record<QualityName, QualityPreset> = {
  low: {
    name: 'low', maxPixelRatio: 1, renderScale: 0.8, minScale: 0.55, shadowMap: 1024, shadowExtent: 45,
    ssao: false, aa: 'fxaa', bloom: true, speedFx: false, terrainDetail: 0.5, scenery: 0.45, sceneryDistance: 380,
    envSize: 64, envInterval: 3, particles: 0.4, far: 2600,
  },
  medium: {
    name: 'medium', maxPixelRatio: 1.25, renderScale: 1, minScale: 0.65, shadowMap: 2048, shadowExtent: 60,
    ssao: false, aa: 'smaa', bloom: true, speedFx: true, terrainDetail: 0.75, scenery: 0.75, sceneryDistance: 650,
    envSize: 128, envInterval: 1.5, particles: 0.7, far: 3600,
  },
  high: {
    name: 'high', maxPixelRatio: 1.5, renderScale: 1, minScale: 0.7, shadowMap: 2048, shadowExtent: 75,
    ssao: true, aa: 'smaa', bloom: true, speedFx: true, terrainDetail: 1, scenery: 1, sceneryDistance: 850,
    envSize: 128, envInterval: 1, particles: 1, far: 4200,
  },
  ultra: {
    name: 'ultra', maxPixelRatio: 1.5, renderScale: 1, minScale: 0.75, shadowMap: 4096, shadowExtent: 90,
    ssao: true, aa: 'smaa', bloom: true, speedFx: true, terrainDetail: 1.25, scenery: 1.25, sceneryDistance: 1100,
    envSize: 256, envInterval: 0.75, particles: 1.3, far: 5200,
  },
};

export const PRESET_ORDER: QualityName[] = ['low', 'medium', 'high', 'ultra'];

/** A first guess from the GPU's name, used before (and to cap) the benchmark. */
export function guessFromGpu(gl: WebGL2RenderingContext | null): QualityName {
  if (!gl) return 'low';
  let name = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  } catch { /* some browsers hide it */ }
  if (/swiftshader|llvmpipe|software|basic render/.test(name)) return 'low';
  if (/intel.*(hd|uhd)|mali|adreno [1-5]|powervr/.test(name)) return 'medium';
  if (/apple m[1-2]\b|apple gpu|iris/.test(name)) return 'medium';
  if (/rtx|radeon rx [6-9]|apple m[3-9]|rx 7|arc a7/.test(name)) return 'ultra';
  return 'high';
}

/** Choose a preset from the measured average frame time of a high-preset test render. */
export function pickFromBenchmark(msPerFrame: number, gpuCap: QualityName): QualityName {
  let pick: QualityName = msPerFrame < 8 ? 'ultra' : msPerFrame < 13 ? 'high' : msPerFrame < 22 ? 'medium' : 'low';
  // never go more than one step above what the GPU name suggests
  const cap = Math.min(PRESET_ORDER.indexOf(gpuCap) + 1, 3);
  if (PRESET_ORDER.indexOf(pick) > cap) pick = PRESET_ORDER[cap];
  return pick;
}

/** Dynamic resolution: nudges the render scale to hold the frame rate. */
export class DynamicResolution {
  scale: number;
  private acc = 0;
  private frames = 0;
  private cooldown = 0;
  enabled = true;
  /** samples in a row at the lowest scale and still well short of the target: the preset itself
   *  is too much for this machine (main.ts then steps an automatic preset down) */
  starved = 0;
  constructor(public preset: QualityPreset, public targetMs = 1000 / 58) {
    this.scale = preset.renderScale;
  }
  reset(preset: QualityPreset) {
    this.preset = preset;
    this.scale = preset.renderScale;
    this.acc = 0;
    this.frames = 0;
    this.cooldown = 1;
    this.starved = 0;
  }
  /** Returns true when the scale changed. */
  sample(frameMs: number, dt: number): boolean {
    if (!this.enabled) return false;
    this.cooldown -= dt;
    // ignore hitches (tab switches, shader compiles)
    if (frameMs > 120) return false;
    this.acc += frameMs;
    this.frames++;
    if (this.frames < 45 || this.cooldown > 0) return false;
    const avg = this.acc / this.frames;
    this.acc = 0;
    this.frames = 0;
    const p = this.preset;
    this.starved = this.scale <= p.minScale + 1e-3 && avg > this.targetMs * 1.3 ? this.starved + 1 : 0;
    let next = this.scale;
    if (avg > this.targetMs * 1.12) next = Math.max(p.minScale, this.scale - 0.08);
    else if (avg < this.targetMs * 0.72) next = Math.min(p.renderScale, this.scale + 0.05);
    if (Math.abs(next - this.scale) < 1e-3) return false;
    this.scale = next;
    this.cooldown = 2;
    return true;
  }
}
