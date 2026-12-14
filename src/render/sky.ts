// Procedural sky dome (sun, moon, stars, clouds), the sun light with a shadow box that
// follows the car, and image-based lighting re-baked from the sky as the time changes.

import * as THREE from 'three';
import type { Atmosphere } from './tod';
import { getTextures } from './textures';
import { sunSideGLSL } from './shaderChunks';
import { skyLight } from './carEnv';

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  vec4 p = projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(position, 1.0)).xyz, 1.0);
  gl_Position = p.xyww;
}`;

const skyFrag = /* glsl */ `
uniform vec3 uSunDir, uMoonDir, uZenith, uHorizon, uAway, uGround, uSunColor, uFog, uFogSun, uCloudLit, uCloudShade;
uniform float uCloudCover, uStars, uTime, uGlow, uSunSize, uEnv;
uniform sampler2D uNoise;
varying vec3 vDir;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
${sunSideGLSL}
void main() {
  vec3 dir = normalize(vDir);
  float y = dir.y;
  float up = max(y, 0.0);
  float side = dwSunSide(dir, uSunDir);
  vec3 hz = mix(uAway, uHorizon, side);
  vec3 fogc = mix(uFog, uFogSun, side);
  vec3 col = mix(hz, uZenith, 1.0 - exp(-up * 4.0));
  // warm glow around the sun, strongest along the horizon
  float sd = max(dot(dir, uSunDir), 0.0);
  float horizonBand = exp(-abs(y) * 9.0);
  col += uSunColor * horizonBand * pow(sd, 6.0) * 0.4 * uGlow;
  col += uSunColor * (pow(sd, 12.0) * 0.28 + pow(sd, 160.0) * 0.9 + pow(sd, 1400.0) * 2.5) * uGlow;
  // below the horizon: haze into the ground colour
  if (y < 0.0) col = mix(mix(hz, fogc, 0.6), uGround, 1.0 - smoothstep(-0.22, 0.0, y));
  // stars
  if (uStars > 0.01 && y > 0.0) {
    vec2 suv = vec2(atan(dir.z, dir.x) * 2.0, y * 3.2) * 70.0;
    vec2 id = floor(suv);
    vec2 f = fract(suv) - 0.5;
    float h = hash12(id);
    vec2 off = vec2(hash12(id + 7.1), hash12(id + 3.3)) - 0.5;
    float s = step(0.965, h) * (1.0 - smoothstep(0.0, 0.12, length(f - off * 0.6)));
    float tw = 0.65 + 0.35 * sin(uTime * (1.5 + h * 3.0) + h * 40.0);
    col += vec3(0.85, 0.9, 1.0) * s * tw * uStars * smoothstep(0.0, 0.25, y) * (0.5 + 2.5 * fract(h * 91.0));
  }
  // moon
  float md = max(dot(dir, uMoonDir), 0.0);
  col += vec3(0.75, 0.82, 1.0) * (smoothstep(0.9993, 0.9996, md) * 3.0 + pow(md, 300.0) * 0.25) * uStars;
  // sun disk
  float disk = smoothstep(uSunSize - 0.00012, uSunSize, sd) * smoothstep(-0.03, 0.02, uSunDir.y);
  // clouds
  float cloud = 0.0;
  if (y > -0.02) {
    vec2 cuv = dir.xz / (max(y, 0.0) + 0.09) * 0.11;
    cuv += vec2(uTime * 0.0035, uTime * 0.0012);
    float n = texture2D(uNoise, cuv).r * 0.55 + texture2D(uNoise, cuv * 2.7 + 0.31).g * 0.3 + texture2D(uNoise, cuv * 6.3 + 0.7).b * 0.15;
    float th = mix(0.74, 0.18, uCloudCover);
    cloud = smoothstep(th, th + 0.2, n) * smoothstep(-0.02, 0.16, y);
    float dens = smoothstep(th, th + 0.45, n);
    vec3 cc = mix(uCloudLit, uCloudShade, dens * 0.85);
    cc += uSunColor * pow(sd, 4.0) * (1.0 - dens) * 0.9 * uGlow;
    cc = mix(cc, fogc, 1.0 - smoothstep(0.0, 0.25, y));
    col = mix(col, cc, cloud * 0.96);
  }
  col += uSunColor * disk * 28.0 * (1.0 - cloud);
  // horizon haze matching the fog on distant land
  col = mix(col, fogc + uSunColor * pow(sd, 8.0) * 0.12 * uGlow, exp(-max(y + 0.01, 0.0) * 18.0) * 0.65);
  gl_FragColor = vec4(col * uEnv, 1.0);
}`;

/** The renderer as CubeCamera and PMREMGenerator see it while they bake (they draw only through
 *  CubeCamera.update). Only the draws numbered inside a window reach the real renderer, so one
 *  bake can be spread over frames: each frame runs the whole bake again, the same draws in the
 *  same order, and lets its own share through. */
class BakeGate {
  readonly isWebGLRenderer = true;
  /** draws asked for in the current run */
  count = 0;
  private from = 0;
  private to = Infinity;
  private target: THREE.WebGLRenderTarget | null = null;
  private face = 0;
  private mip = 0;
  private clearNext = false;
  private moved = false;
  private saved: [THREE.WebGLRenderTarget | null, number, number] = [null, 0, 0];

  constructor(private r: THREE.WebGLRenderer) {}
  /** this gate, typed as what CubeCamera and PMREMGenerator take */
  get asRenderer() { return this as unknown as THREE.WebGLRenderer; }
  get coordinateSystem() { return this.r.coordinateSystem; }
  get xr() { return this.r.xr; }
  get state() { return this.r.state; }
  get autoClear() { return this.r.autoClear; }

  /** Start a run that lets draws from..to-1 through. */
  open(from: number, to: number) {
    this.from = from;
    this.to = to;
    this.count = 0;
    this.moved = false;
    this.saved = [this.r.getRenderTarget(), this.r.getActiveCubeFace(), this.r.getActiveMipmapLevel()];
    [this.target, this.face, this.mip] = this.saved;
  }

  /** End the run with the real renderer back on the target it had. */
  close() {
    if (this.moved) this.r.setRenderTarget(...this.saved);
    this.saved = [null, 0, 0];
    this.target = null;
  }

  getRenderTarget() { return this.target; }
  getActiveCubeFace() { return this.face; }
  getActiveMipmapLevel() { return this.mip; }
  setRenderTarget(target: THREE.WebGLRenderTarget | null, face = 0, mip = 0) {
    this.target = target;
    this.face = face;
    this.mip = mip;
  }
  clearDepth() { this.clearNext = true; }
  render(scene: THREE.Object3D, camera: THREE.Camera) {
    const n = this.count++;
    if (n >= this.from && n < this.to) {
      this.r.setRenderTarget(this.target, this.face, this.mip);
      if (this.clearNext) this.r.clearDepth();
      this.r.render(scene, camera);
      this.moved = true;
    }
    this.clearNext = false;
  }
}

/** What WebGLRenderer keeps for a render target and its texture (three r187). */
interface GpuSide { __webglTexture?: WebGLTexture; __webglFramebuffer?: unknown }

// A jump in the hour or the weather (a restart, a replay entered or seeked, the end of a rewind,
// the leader landing a long glide) is told from a race's sweep by how far the sky moves for the
// time its clock moved: the fastest sweep, Golden Gates' sunset, turns the sun about 0.4° a
// second, and the fastest change in the weather, Plum Rain clearing, moves the cloud cover by
// about 0.025 a second.
const SUN_RATE = THREE.MathUtils.degToRad(3);
const CLOUD_RATE = 0.1;
/** the smallest jumps worth a bake at once rather than the next spread bake */
const SUN_JUMP = THREE.MathUtils.degToRad(1);
const CLOUD_JUMP = 0.05;
/** jumps one after another (a replay scrubbed as it plays) bake in full at most once in this many frames */
const JUMP_FRAMES = 15;

export class Sky {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  sun: THREE.DirectionalLight;
  private envScene = new THREE.Scene();
  private envRefresh: (() => void)[] = [];
  private envMesh: THREE.Mesh;
  private envMaterial: THREE.ShaderMaterial;
  private cubeRT: THREE.WebGLCubeRenderTarget;
  private cubeCam: THREE.CubeCamera;
  /** the renderer as the bake sees it */
  private gate: BakeGate;
  private pmrem: THREE.PMREMGenerator;
  /** the reflections on show (scene.environment) */
  private envRT: THREE.WebGLCubeRenderTarget | null = null;
  /** a spread bake draws into this one, which is shown once the bake is complete */
  private spareRT: THREE.WebGLCubeRenderTarget | null = null;
  /** draws of the spread bake done so far, or -1 when none is under way */
  private spreadAt = -1;
  /** draws in one bake: 8 cube renders of 6 faces (the sky, then the PMREM's copy of it and its 6 mip levels) */
  private bakeDraws = 48;
  private lastBake = -1e9;
  /** frames since the last bake in one go */
  private sinceFull = Infinity;
  /** the sky and clock the last update saw */
  private seenSun = new THREE.Vector3(0, 1, 0);
  private seenCloud = 0;
  private seenTime = 0;
  /** how far the sky has jumped since the last bake began, in units of the smallest jump worth a bake */
  private jumped = 0;
  bakeInterval = 1.0;
  shadowExtent = 70;
  private shadowTexel = 0;
  /** the shadow biases with the light overhead: a low light stretches each shadow texel along the
   *  ground, so update() raises them up to 3 times as it sinks */
  private baseNormalBias = 0.035;
  private baseBias = -0.00005;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, cubeSize = 128) {
    const tex = getTextures();
    const uniforms = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uAway: { value: new THREE.Color() },
      uGround: { value: new THREE.Color() },
      uSunColor: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
      uCloudLit: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
      uCloudCover: { value: 0.3 }, uStars: { value: 0 }, uTime: { value: 0 }, uGlow: { value: 1 },
      uSunSize: { value: 0.99965 }, uEnv: { value: 1 }, uNoise: { value: tex.noise },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms, vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.material);
    this.mesh.scale.setScalar(4000);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    scene.add(this.mesh);

    // env scene uses a copy with its own uniform objects (no sun disk blowout in reflections)
    this.envMaterial = this.material.clone();
    this.envMaterial.uniforms = THREE.UniformsUtils.clone(uniforms);
    this.envMaterial.uniforms.uNoise.value = tex.noise;
    this.envMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.envMaterial);
    this.envMesh.scale.setScalar(100);
    this.envScene.add(this.envMesh);
    this.cubeRT = new THREE.WebGLCubeRenderTarget(cubeSize, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cubeCam = new THREE.CubeCamera(1, 1000, this.cubeRT);
    this.gate = new BakeGate(renderer);
    this.pmrem = new THREE.PMREMGenerator(this.gate.asRenderer);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    // About 3 cm of depth bias over the 600 m shadow range: a larger one lifts the shadow off
    // the road under each car (and stripes it where the gap and the bias nearly match).
    // The normal bias, which keeps slopes free of acne, follows the texel size below.
    this.sun.shadow.bias = this.baseBias;
    this.setShadowExtent(70);
    scene.add(this.sun);
    scene.add(this.sun.target);
  }

  /** Put a far landmark into the reflections too (it keeps its own place in the bake's scene).
   *  `refresh` runs as each bake begins, so the landmark holds still through a spread bake. */
  addToEnv(obj: THREE.Object3D, refresh?: () => void) {
    this.envScene.add(obj);
    if (refresh) this.envRefresh.push(refresh);
  }

  setShadowExtent(ext: number, mapSize?: number) {
    this.shadowExtent = ext;
    const cam = this.sun.shadow.camera;
    cam.left = -ext; cam.right = ext; cam.top = ext; cam.bottom = -ext;
    cam.near = 1; cam.far = 600;
    cam.updateProjectionMatrix();
    if (mapSize && mapSize !== this.sun.shadow.mapSize.x) {
      this.sun.shadow.mapSize.set(mapSize, mapSize);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.shadowTexel = (ext * 2) / this.sun.shadow.mapSize.x;
    this.baseNormalBias = Math.max(0.035, this.shadowTexel * 0.75);
    this.sun.shadow.normalBias = this.baseNormalBias;
  }

  private apply(u: Record<string, THREE.IUniform>, a: Atmosphere, time: number, forEnv: boolean) {
    u.uSunDir.value.copy(a.sunDir);
    u.uMoonDir.value.copy(a.moonDir);
    u.uZenith.value.copy(a.zenith);
    u.uHorizon.value.copy(a.horizon);
    u.uAway.value.copy(a.away);
    u.uGround.value.copy(a.ground);
    u.uSunColor.value.copy(a.sunColor).multiplyScalar(forEnv ? 0.6 : 1);
    u.uFog.value.copy(a.fogColor);
    u.uFogSun.value.copy(a.fogSun);
    u.uCloudLit.value.copy(a.cloudLit);
    u.uCloudShade.value.copy(a.cloudShade);
    u.uCloudCover.value = a.cloudCover;
    u.uStars.value = forEnv ? a.stars * 0.3 : a.stars;
    u.uTime.value = time;
    u.uGlow.value = a.glow;
    u.uSunSize.value = forEnv ? 0.9995 : 0.99965;
    u.uEnv.value = 1;
  }

  update(a: Atmosphere, time: number, camera: THREE.Camera, focus: THREE.Vector3, forceBake = false) {
    this.apply(this.material.uniforms, a, time, false);
    this.mesh.position.copy(camera.position);
    // the light follows the moon at night
    const night = a.sunDir.y < 0.02;
    const dir = night ? a.moonDir : a.sunDir;
    const elevFade = THREE.MathUtils.smoothstep(a.sunDir.y, -0.02, 0.08);
    if (night) {
      this.sun.color.setRGB(0.55, 0.65, 1.0);
      this.sun.intensity = 0.35 + 0.15 * a.stars;
    } else {
      this.sun.color.copy(a.sunColor);
      this.sun.intensity = a.sunIntensity * elevFade;
    }
    // a low sun or moon: more bias (no acne stripes on the torii), and shadows fade out below 8°
    const low = 1 + 2 * (1 - THREE.MathUtils.smoothstep(dir.y, 0.05, 0.35));
    this.sun.shadow.normalBias = this.baseNormalBias * low;
    this.sun.shadow.bias = this.baseBias * low;
    this.sun.shadow.intensity = THREE.MathUtils.smoothstep(dir.y, 0.03, 0.14);
    // stable shadow box: snap the focus to shadow texels in light space
    const d = this.sun.position.copy(dir).multiplyScalar(250);
    const t = this.sun.target.position;
    const texel = this.shadowTexel || 0.05;
    const lightRot = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
    const inv = lightRot.clone().invert();
    const f = focus.clone().applyMatrix4(inv);
    f.x = Math.round(f.x / texel) * texel;
    f.y = Math.round(f.y / texel) * texel;
    f.applyMatrix4(lightRot);
    t.copy(f);
    d.add(f);
    this.sun.target.updateMatrixWorld();
    (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = a.envIntensity;
    // how bright the sky's light is, for the cars' night reflections (carEnv.ts)
    this.scene.userData.skyLight = skyLight(a);
    const dt = time - this.seenTime, clock = Math.max(0, dt);
    this.sinceFull++;
    this.jumped += Math.max(0, a.sunDir.angleTo(this.seenSun) - SUN_RATE * clock) / SUN_JUMP
      + Math.max(0, Math.abs(a.cloudCover - this.seenCloud) - CLOUD_RATE * clock) / CLOUD_JUMP;
    this.seenSun.copy(a.sunDir);
    this.seenCloud = a.cloudCover;
    this.seenTime = time;
    // A jump re-bakes at once, in full: a spread bake would show the old sky's light for a second
    // or more. One that comes within JUMP_FRAMES of the last bake in one go waits for them (or for
    // a spread bake that starts first, with the sky of its moment). While the clock stands still
    // (photo mode, a paused replay) only a forced bake re-bakes: the game forces one at most five
    // times a second while the hour or the replay is dragged.
    if (forceBake || !this.envRT || (this.jumped >= 1 && dt > 0 && this.sinceFull >= JUMP_FRAMES)) {
      this.bake(a, time);
      this.lastBake = time;
    } else if (this.spreadAt >= 0) {
      this.bakeStep(time);
    } else if (time - this.lastBake > this.bakeInterval) {
      // the periodic bake is spread over the next frames, all of it with the sky of this moment
      this.apply(this.envMaterial.uniforms, a, time, true);
      for (const f of this.envRefresh) f();
      this.spreadAt = 0;
      this.jumped = 0;
      this.lastBake = time;
      this.bakeStep(time);
    }
  }

  /** The whole bake in this frame, straight into the reflections on show (the title, photo
   *  mode, a jump in the hour). It replaces a spread bake under way, which has an older sky. */
  bake(a: Atmosphere, time: number) {
    this.spreadAt = -1;
    this.jumped = 0;
    this.sinceFull = 0;
    this.apply(this.envMaterial.uniforms, a, time, true);
    for (const f of this.envRefresh) f();
    this.envRT = this.runBake(this.envRT, 0, Infinity);
    this.scene.environment = this.envRT.texture;
  }

  /** The next share of a spread bake into the spare cube: at least one draw a frame, and enough
   *  to finish within 90% of the interval (one draw a frame at 60 fps on every preset but Ultra). */
  private bakeStep(time: number) {
    const due = this.bakeInterval > 0 ? (time - this.lastBake) / (0.9 * this.bakeInterval) : 1;
    const to = Math.max(this.spreadAt + 1, Math.ceil(this.bakeDraws * due));
    this.spareRT = this.runBake(this.spareRT, this.spreadAt, to);
    this.spreadAt = to;
    if (to < this.bakeDraws) return;
    this.spreadAt = -1;
    this.showSpare();
  }

  /** Run the whole bake (sky to cube, cube to PMREM) with only draws from..to-1 drawn. */
  private runBake(target: THREE.WebGLCubeRenderTarget | null, from: number, to: number) {
    this.gate.open(from, to);
    this.cubeCam.update(this.gate.asRenderer, this.envScene);
    const rt = this.pmrem.fromCubemap(this.cubeRT.texture, target);
    this.gate.close();
    this.bakeDraws = this.gate.count;
    return rt;
  }

  /** Show the finished spare cube. The two cubes trade their GPU textures (and framebuffers),
   *  so scene.environment stays the same texture object: a new one would make every standard
   *  material on screen look up its shader again in the next frame, about 1 ms for 40 of them. */
  private showSpare() {
    const env = this.envRT!, spare = this.spareRT!;
    const p = this.renderer.properties;
    const te = p.get(env.texture) as GpuSide, ts = p.get(spare.texture) as GpuSide;
    const fe = p.get(env) as GpuSide, fs = p.get(spare) as GpuSide;
    if (te.__webglTexture && ts.__webglTexture && fe.__webglFramebuffer && fs.__webglFramebuffer) {
      [te.__webglTexture, ts.__webglTexture] = [ts.__webglTexture, te.__webglTexture];
      [fe.__webglFramebuffer, fs.__webglFramebuffer] = [fs.__webglFramebuffer, fe.__webglFramebuffer];
    } else {
      // not set up the way three r187 does it: trade the cubes themselves
      [this.envRT, this.spareRT] = [spare, env];
    }
    this.scene.environment = this.envRT!.texture;
  }

  dispose() {
    // the sun's shadow map goes with the world
    this.sun.dispose();
    this.cubeRT.dispose();
    this.envRT?.dispose();
    this.spareRT?.dispose();
    this.pmrem.dispose();
    this.material.dispose();
    this.envMaterial.dispose();
    this.mesh.geometry.dispose();
    this.envMesh.geometry.dispose();
  }
}
