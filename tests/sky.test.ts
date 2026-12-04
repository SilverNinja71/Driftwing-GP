import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Sky } from '../src/render/sky';
import { createAtmosphere, evaluate } from '../src/render/tod';

// the texture set also paints canvases, which Node doesn't have: the sky only needs its noise
vi.mock('../src/render/textures', async () => {
  const T = await import('three');
  return { getTextures: () => ({ noise: new T.Texture() }) };
});

interface Draw {
  target: THREE.RenderTarget | null; face: number; mip: number;
  scene: THREE.Object3D; camera: THREE.Camera;
  /** the sky's clock in this draw, for draws of the sky */
  time?: number;
}

/** Just enough of a WebGLRenderer for CubeCamera and PMREMGenerator: it records every draw and,
 *  like three, gives a render target a GPU texture and framebuffers the first time it is bound. */
function fakeRenderer(gpuSetup: boolean) {
  const draws: Draw[] = [];
  const props = new WeakMap<object, Record<string, unknown>>();
  const get = (o: object) => {
    let p = props.get(o);
    if (!p) props.set(o, (p = {}));
    return p;
  };
  let target: THREE.RenderTarget | null = null, face = 0, mip = 0, made = 0;
  const r = {
    isWebGLRenderer: true,
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: false },
    autoClear: false,
    state: { buffers: { depth: { getReversed: () => false } } },
    properties: { get },
    getRenderTarget: () => target,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => mip,
    setRenderTarget(t: THREE.RenderTarget | null, f = 0, m = 0) {
      [target, face, mip] = [t, f, m];
      if (gpuSetup && t && !get(t).__webglFramebuffer) {
        made++;
        get(t).__webglFramebuffer = [`framebuffer ${made}`];
        get(t.texture).__webglTexture = `texture ${made}`;
      }
    },
    clearDepth() {},
    render(scene: THREE.Object3D, camera: THREE.Camera) {
      const sky = scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
      draws.push({ target, face, mip, scene, camera, time: sky?.material.uniforms.uTime.value as number | undefined });
    },
  };
  return { renderer: r as unknown as THREE.WebGLRenderer, draws, gpu: (t: THREE.Texture) => get(t).__webglTexture };
}

function setup(gpuSetup = true) {
  const { renderer, draws, gpu } = fakeRenderer(gpuSetup);
  const scene = new THREE.Scene();
  const sky = new Sky(renderer, scene, 128);
  sky.bakeInterval = 1.5;
  const atm = createAtmosphere();
  evaluate(atm, 13, { t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0 });
  const cam = new THREE.PerspectiveCamera(), focus = new THREE.Vector3();
  /** one frame: the draws it made */
  const frame = (time: number, force = false) => {
    const n = draws.length;
    sky.update(atm, time, cam, focus, force);
    return draws.slice(n);
  };
  return { sky, scene, renderer, draws, gpu, frame };
}

/** what a draw draws, whatever it draws into */
const what = (d: Draw) => [d.scene.uuid, d.camera.uuid, d.face, d.mip];

describe('sky reflection bake', () => {
  it('bakes the whole cube in the frame it is forced, into the reflections on show', () => {
    const { scene, frame } = setup();
    const first = frame(0); // the first frame always bakes in full
    expect(first.length).toBe(48);
    const env = scene.environment!;
    expect(first[47].target!.texture).toBe(env);
    const forced = frame(0.4, true);
    expect(forced.map(what)).toEqual(first.map(what));
    expect(forced.map((d) => d.target)).toEqual(first.map((d) => d.target));
    expect(scene.environment).toBe(env);
  });

  it('spreads the periodic bake one draw a frame into a spare cube, shown only once complete', () => {
    const { scene, frame, gpu } = setup();
    const full = frame(0);
    const env = scene.environment!, out = full[47].target!;
    const shown = gpu(env);
    const perFrame: number[] = [];
    const spread: Draw[] = [];
    let swappedAt = -1;
    for (let k = 1; k <= 180; k++) {
      const d = frame(k / 60);
      perFrame.push(d.length);
      spread.push(...d);
      if (swappedAt < 0 && gpu(env) !== shown) swappedAt = spread.length;
      expect(scene.environment).toBe(env); // the same texture object all along
    }
    // nothing until the interval has passed, then one draw a frame for 48 frames, then nothing
    const start = perFrame.findIndex((n) => n > 0);
    expect((start + 1) / 60).toBeGreaterThan(1.5);
    expect(perFrame.slice(start, start + 48)).toEqual(Array(48).fill(1));
    expect(perFrame.slice(start + 48).every((n) => n === 0)).toBe(true);
    // the same draws in the same order as a bake in one frame; the PMREM's own draws go to the spare
    expect(spread.map(what)).toEqual(full.map(what));
    const spare = spread[47].target!;
    expect(spare).not.toBe(out);
    expect(spread.map((d) => (d.target === spare ? out : d.target))).toEqual(full.map((d) => d.target));
    // every face of the sky drawn as it was when the bake began, though the clock ran on
    expect(spread.slice(0, 6).map((d) => d.time)).toEqual(Array(6).fill((start + 1) / 60));
    // the reflections change only after the last draw: the spare's GPU texture is now the one on show
    expect(swappedAt).toBe(48);
    expect(gpu(spare.texture)).toBe(shown);
  });

  it('a forced bake during a spread bake still finishes in its frame, and replaces it', () => {
    const { frame, gpu, scene } = setup();
    const full = frame(0);
    const env = scene.environment!, shown = gpu(env);
    let t = 0, spreadDraws = 0;
    while (spreadDraws < 10) spreadDraws += frame((t += 1 / 60)).length;
    const forced = frame(t, true);
    expect(forced.map(what)).toEqual(full.map(what));
    expect(forced.map((d) => d.target)).toEqual(full.map((d) => d.target));
    expect(gpu(env)).toBe(shown);
    // no more of the old spread bake: the next bake starts an interval after the forced one
    const after: number[] = [];
    for (let k = 1; k <= 89; k++) after.push(frame(t + k / 60).length);
    expect(after.every((n) => n === 0)).toBe(true);
  });

  it('still finishes within 90% of the interval at a low frame rate', () => {
    const { frame } = setup();
    frame(0);
    const perFrame: number[] = [];
    for (let k = 1; k <= 60; k++) perFrame.push(frame(k / 20).length);
    const start = perFrame.findIndex((n) => n > 0);
    let sum = 0, last = start - 1;
    while (sum < 48) sum += perFrame[++last];
    expect(sum).toBe(48);
    expect((last - start) / 20).toBeLessThanOrEqual(0.9 * 1.5 + 1e-9);
    expect(Math.max(...perFrame)).toBeLessThanOrEqual(2);
  });

  it('swaps the two cubes when the renderer keeps no GPU handles to trade', () => {
    const { frame, scene } = setup(false);
    frame(0);
    const seen = new Set<THREE.Texture>([scene.environment!]);
    for (let k = 1; k <= 400; k++) {
      frame(k / 60);
      seen.add(scene.environment!);
    }
    expect(seen.size).toBe(2); // two cubes, taking turns
  });

  it('leaves the renderer on the target it had, and disposes both cubes', () => {
    const { sky, renderer, frame, draws } = setup();
    const mine = new THREE.WebGLRenderTarget(4, 4);
    renderer.setRenderTarget(mine);
    for (let k = 0; k <= 200; k++) {
      frame(k / 60);
      expect(renderer.getRenderTarget()).toBe(mine);
    }
    // in each bake, draws 0-5 fill the sky cube, 6-11 the PMREM's copy of it, the rest a PMREM
    const pmrems = new Set(draws.filter((_, i) => i % 48 >= 12).map((d) => d.target!));
    expect(pmrems.size).toBe(2);
    const targets = [...pmrems, draws[0].target!, draws[6].target!];
    const disposed = new Set<THREE.RenderTarget>();
    for (const t of targets) t.addEventListener('dispose', () => disposed.add(t));
    let geometry = false;
    sky.mesh.geometry.addEventListener('dispose', () => (geometry = true));
    sky.dispose();
    expect(disposed.size).toBe(4);
    expect(geometry).toBe(true);
  });
});
