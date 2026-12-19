// Post-processing: HDR render, bloom, ACES filmic tone mapping, colour grade from the time of day,
// vignette, anti-aliasing, a radial speed blur with a touch of chromatic aberration,
// SSAO on High and Ultra, and depth of field for photo mode.

import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, Effect, EffectAttribute, BlendFunction,
  BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset, FXAAEffect,
  VignetteEffect, NormalPass, SSAOEffect, DepthOfFieldEffect,
} from 'postprocessing';
import type { QualityPreset } from './quality';
import type { Atmosphere } from './tod';

const gradeFrag = /* glsl */ `
uniform vec3 uTint;
uniform float uSat;
uniform float uCon;
uniform float uLift;
uniform float uFade;
uniform float uFilter;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb * uTint, 0.0);
  // grade in a perceptual space so contrast pivots around mid grey
  vec3 p = pow(c, vec3(1.0 / 2.2));
  float l = dot(p, vec3(0.2126, 0.7152, 0.0722));
  p = mix(vec3(l), p, uSat);
  p = (p - 0.5) * uCon + 0.5;
  p += uLift * (1.0 - p);
  // photo-mode filters: 1 = mono, 2 = warm film, 3 = cool chrome (also the rewind look),
  // 4 = vivid, 5 = matte
  float y = dot(p, vec3(0.3, 0.59, 0.11));
  if (uFilter > 0.5 && uFilter < 1.5) p = vec3(y) * 1.04 - 0.02;
  else if (uFilter > 1.5 && uFilter < 2.5) p = mix(p, p * vec3(1.08, 0.98, 0.82) + vec3(0.03, 0.015, 0.0), 0.85);
  else if (uFilter > 2.5 && uFilter < 3.5) p = mix(p, vec3(y) * vec3(0.9, 1.0, 1.12), 0.55);
  else if (uFilter > 3.5 && uFilter < 4.5) p = (mix(vec3(y), p, 1.32) - 0.5) * 1.08 + 0.5;
  else if (uFilter > 4.5) p = mix(p, vec3(y), 0.22) * 0.84 + vec3(0.085, 0.08, 0.075);
  // fine film grain keeps gradients in the sky from banding
  float g = fract(sin(dot(uv * (time + 1.37), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  p += g * 0.012;
  p = mix(p, vec3(0.0), uFade);
  outputColor = vec4(pow(max(p, 0.0), vec3(2.2)), inputColor.a);
}`;

/** One pixel that comes out of the scene as NaN or infinity (a stray highlight, a bad normal) would be
 *  spread by bloom's mipmap blur into a black square hundreds of pixels wide. Bloom's first step reads
 *  the scene: make it read such a pixel, or a negative one, as black, so the worst it can do is
 *  itself. Returns false if the shader didn't have the line it expects (a new postprocessing). */
export function guardBloomInput(bloom: BloomEffect): boolean {
  const m = bloom.luminanceMaterial;
  if (m.fragmentShader.includes('dwBad')) return true;
  const match = m.fragmentShader.match(/vec4\s+texel\s*=\s*texture2D\(\s*inputBuffer\s*,\s*vUv\s*\)\s*;/);
  if (!match) return false;
  const read = match[0];
  m.fragmentShader = m.fragmentShader.replace(read, `${read}
bool dwBad=any(isnan(texel))||any(isinf(texel))||!(abs(texel.r)+abs(texel.g)+abs(texel.b)<65000.0);
texel=dwBad?vec4(0.0):max(texel,vec4(0.0));`);
  m.needsUpdate = true;
  return true;
}

class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', gradeFrag, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, THREE.Uniform>([
        ['uTint', new THREE.Uniform(new THREE.Color(1, 1, 1))],
        ['uSat', new THREE.Uniform(1)],
        ['uCon', new THREE.Uniform(1)],
        ['uLift', new THREE.Uniform(0)],
        ['uFade', new THREE.Uniform(0)],
        ['uFilter', new THREE.Uniform(0)],
      ]),
    });
  }
}

const speedFrag = /* glsl */ `
uniform float uBlur;
uniform float uCA;
uniform vec2 uCentre;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 d = uv - uCentre;
  float r = length(d * vec2(aspect, 1.0));
  // (kept off the middle of the screen, where the player's car sits, so the car stays crisp)
  float k = uBlur * smoothstep(0.34, 0.9, r);
  vec3 acc = inputColor.rgb;
  float n = 1.0;
  if (k > 0.001) {
    for (int i = 1; i <= 7; i++) {
      float t = float(i) / 7.0;
      acc += texture2D(inputBuffer, uv - d * k * 0.085 * t).rgb;
      n += 1.0;
    }
  }
  vec3 col = acc / n;
  // a colour fringe of a pixel or so (uCA is in pixels), only out at the sides of the screen, so
  // the view stays sharp where the player looks
  float ca = uCA * smoothstep(0.7, 1.0, r);
  if (ca > 0.01) {
    vec2 o = normalize(d) * texelSize * ca;
    col.r = mix(col.r, texture2D(inputBuffer, uv + o).r, 0.7);
    col.b = mix(col.b, texture2D(inputBuffer, uv - o).b, 0.7);
  }
  outputColor = vec4(col, inputColor.a);
}`;

class SpeedEffect extends Effect {
  constructor() {
    super('SpeedEffect', speedFrag, {
      blendFunction: BlendFunction.SRC,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([
        ['uBlur', new THREE.Uniform(0)],
        ['uCA', new THREE.Uniform(0)],
        ['uCentre', new THREE.Uniform(new THREE.Vector2(0.5, 0.54))],
      ]),
    });
  }
}

/** Contrast-adaptive sharpening (after AMD's CAS): brings back the edges anti-aliasing and the
 *  dynamic resolution's upscale soften (the cars' panel lines and lettering most of all), and
 *  sharpens less where contrast is already high, so it adds no halos or shimmer. */
const sharpenFrag = /* glsl */ `
uniform float uAmount;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec3 n = texture2D(inputBuffer, uv + vec2(0.0, texelSize.y)).rgb;
  vec3 s = texture2D(inputBuffer, uv - vec2(0.0, texelSize.y)).rgb;
  vec3 e = texture2D(inputBuffer, uv + vec2(texelSize.x, 0.0)).rgb;
  vec3 w = texture2D(inputBuffer, uv - vec2(texelSize.x, 0.0)).rgb;
  vec3 mn = min(c, min(min(n, s), min(e, w)));
  vec3 mx = max(c, max(max(n, s), max(e, w)));
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0));
  vec3 k = amp * (-1.0 / mix(8.0, 5.0, uAmount));
  vec3 res = (c + (n + s + e + w) * k) / (1.0 + 4.0 * k);
  outputColor = vec4(clamp(res, 0.0, 1.0), inputColor.a);
}`;

class SharpenEffect extends Effect {
  constructor(amount: number) {
    super('SharpenEffect', sharpenFrag, {
      blendFunction: BlendFunction.SRC,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([['uAmount', new THREE.Uniform(amount)]]),
    });
  }
}

const LUMA = new THREE.Vector3(0.2126, 0.7152, 0.0722);

export interface PostState {
  speedBlur: number; // 0..1
  aberration: number; // 0..1
  fade: number; // 0..1 to black
  filter: number; // photo filter id
  exposure: number; // user exposure multiplier
  bloomBoost: number;
}

export class PostFX {
  composer: EffectComposer;
  private renderPass: RenderPass;
  private passes: (EffectPass | NormalPass)[] = [];
  private bloom!: BloomEffect;
  private grade = new GradeEffect();
  private vignette = new VignetteEffect({ offset: 0.32, darkness: 0.5 });
  private speed = new SpeedEffect();
  private speedPass: EffectPass | null = null;
  private dof: DepthOfFieldEffect | null = null;
  private dofPass: EffectPass | null = null;
  private tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  state: PostState = { speedBlur: 0, aberration: 0, fade: 0, filter: 0, exposure: 1, bloomBoost: 1 };
  preset: QualityPreset;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, public camera: THREE.PerspectiveCamera, preset: QualityPreset) {
    this.preset = preset;
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0, stencilBuffer: false });
    this.renderPass = new RenderPass(scene, camera);
    this.build(preset);
  }

  /** (Re)build the effect chain for a preset. */
  build(preset: QualityPreset) {
    this.preset = preset;
    for (const p of this.passes) { this.composer.removePass(p); p.dispose(); }
    this.composer.removePass(this.renderPass);
    this.passes = [];
    this.bloom?.dispose();
    this.composer.addPass(this.renderPass);
    const main: Effect[] = [];
    if (this.dofPass) this.composer.removePass(this.dofPass);
    if (this.dof) {
      this.dofPass = new EffectPass(this.camera, this.dof);
      this.composer.addPass(this.dofPass);
      this.passes.push(this.dofPass);
    }
    if (preset.ssao) {
      // Ultra worked the occlusion out at full size; three quarters looks the same (it is upsampled
      // along depth edges) for a little over half the cost. The normals stay full size: at part size
      // they smeared the occlusion across thin parts such as the wheels.
      const aoScale = preset.name === 'ultra' ? 0.75 : 0.5;
      const normalPass = new NormalPass(this.scene, this.camera);
      this.composer.addPass(normalPass);
      this.passes.push(normalPass);
      const ssao = new SSAOEffect(this.camera, normalPass.texture, {
        blendFunction: BlendFunction.MULTIPLY, samples: preset.name === 'ultra' ? 16 : 11, rings: 4,
        distanceScaling: true, depthAwareUpsampling: true,
        worldDistanceThreshold: 60, worldDistanceFalloff: 10, worldProximityThreshold: 0.6, worldProximityFalloff: 0.25,
        luminanceInfluence: 0.55, minRadiusScale: 0.2, radius: 0.06, intensity: 1.8, bias: 0.02, fade: 0.02,
        resolutionScale: aoScale,
      });
      main.push(ssao);
    }
    this.bloom = new BloomEffect({
      mipmapBlur: true, luminanceThreshold: 0.82, luminanceSmoothing: 0.28, intensity: 0.7, radius: 0.72,
      levels: preset.name === 'low' ? 5 : 8,
    });
    if (!guardBloomInput(this.bloom)) {
      console.warn('Driftwing GP: bloom NaN/Inf input guard did not match luminance shader.');
    }
    if (preset.bloom) main.push(this.bloom);
    main.push(this.tone, this.grade, this.vignette);
    const mainPass = new EffectPass(this.camera, ...main);
    this.composer.addPass(mainPass);
    this.passes.push(mainPass);
    const aa = preset.aa === 'smaa'
      ? new SMAAEffect({ preset: preset.name === 'ultra' ? SMAAPreset.ULTRA : SMAAPreset.HIGH })
      : new FXAAEffect();
    const aaPass = new EffectPass(this.camera, aa);
    this.composer.addPass(aaPass);
    this.passes.push(aaPass);
    // crisp edges back after the anti-aliasing (not on Low, whose upscale it would only grain)
    if (preset.name !== 'low') {
      const sharpPass = new EffectPass(this.camera, new SharpenEffect(preset.name === 'medium' ? 0.55 : 0.45));
      this.composer.addPass(sharpPass);
      this.passes.push(sharpPass);
    }
    if (preset.speedFx) {
      this.speedPass = new EffectPass(this.camera, this.speed);
      this.composer.addPass(this.speedPass);
      this.passes.push(this.speedPass);
    } else this.speedPass = null;
    // SMAA asks for the depth texture but, finding edges by colour, never reads it: only depth of
    // field and SSAO do, so only they need the scene's depth copied into it every frame
    this.renderPass.needsDepthBlit = this.dof !== null || preset.ssao;
  }

  /** Photo mode depth of field. */
  setDepthOfField(on: boolean) {
    if (on && !this.dof) {
      this.dof = new DepthOfFieldEffect(this.camera, { focusDistance: 8, focusRange: 5, bokehScale: 3, resolutionScale: 0.5 });
      this.build(this.preset);
    } else if (!on && this.dof) {
      if (this.dofPass) { this.composer.removePass(this.dofPass); this.dofPass.dispose(); }
      this.dof.dispose();
      this.dof = null;
      this.dofPass = null;
      this.build(this.preset);
    }
  }

  setFocus(distance: number, range: number, bokeh: number) {
    if (!this.dof) return;
    this.dof.cocMaterial.focusDistance = distance;
    this.dof.cocMaterial.focusRange = range;
    this.dof.bokehScale = bokeh;
  }

  get depthOfField() {
    return this.dof !== null;
  }

  /** Photo mode's vignette: 0..1 (the game uses 0.5). */
  setVignette(darkness: number) {
    this.vignette.darkness = darkness;
  }

  setSize(w: number, h: number) {
    this.composer.setSize(w, h, false);
  }

  /** Copy the atmosphere's grade into the effects. */
  update(a: Atmosphere) {
    const s = this.state;
    this.renderer.toneMappingExposure = a.exposure * s.exposure;
    const g = this.grade.uniforms;
    // tint normalised to keep brightness, applied at partial strength
    const t = a.grade.tint;
    const lum = Math.max(1e-3, t.r * LUMA.x + t.g * LUMA.y + t.b * LUMA.z);
    (g.get('uTint')!.value as THREE.Color).setRGB(
      THREE.MathUtils.lerp(1, t.r / lum, 0.3), THREE.MathUtils.lerp(1, t.g / lum, 0.3), THREE.MathUtils.lerp(1, t.b / lum, 0.3));
    // ACES already adds contrast and saturation: apply the palette's grade at part strength
    g.get('uSat')!.value = 1 + (a.grade.saturation - 1) * 0.55;
    g.get('uCon')!.value = 1 + (a.grade.contrast - 1) * 0.5;
    g.get('uLift')!.value = a.grade.lift;
    g.get('uFade')!.value = s.fade;
    g.get('uFilter')!.value = s.filter;
    this.bloom.intensity = 0.55 * a.bloom * s.bloomBoost;
    const sp = this.speed.uniforms;
    sp.get('uBlur')!.value = s.speedBlur;
    sp.get('uCA')!.value = s.aberration * 1.25;
    // (the speed pass stays enabled: it is the last pass, the one that draws to the screen)
  }

  /** Draw calls and triangles in the last frame, every pass and the shadow maps included
   *  (renderer.info on its own only keeps the composer's last pass). */
  readonly frameInfo = { calls: 0, triangles: 0 };

  render(dt: number) {
    const info = this.renderer.info;
    info.autoReset = false;
    info.reset();
    this.composer.render(dt);
    this.frameInfo.calls = info.render.calls;
    this.frameInfo.triangles = info.render.triangles;
    info.autoReset = true;
  }

  dispose() {
    for (const p of this.passes) p.dispose();
    this.composer.dispose();
  }
}
