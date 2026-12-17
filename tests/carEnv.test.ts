import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { carEnvIntensity, injectFill, FILL_ENV, FILL_LIFT_CAP, FILL_MAX, nightFill, nightLift, paintEnv, refreshCarEnv, skyLight, updateCarEnv, DAY_ENV, GARAGE_FLOOR, MAX_LIFT, NIGHT_ENV, NIGHT_FLOOR, PAINT_OWN } from '../src/render/carEnv';

// the cars' own strengths: paint, clear-coat glass, carbon, mirror glass, and the default 1
const OWN = [PAINT_OWN, 1.8, 0.6, 1.2, 1];

describe('car reflections by time of day', () => {
  it('leaves the day as it was: every material shows the scene strength', () => {
    for (const own of OWN) for (const env of [0.8, 0.85, 0.9, 1.2]) {
      expect(carEnvIntensity(own, env)).toBeCloseTo(env, 10);
      expect(carEnvIntensity(own, env, GARAGE_FLOOR)).toBeCloseTo(env, 10);
    }
  });

  it('holds the night floor, each material next to the paint', () => {
    for (const env of [0, 0.2, 0.35]) {
      expect(paintEnv(env)).toBeCloseTo(NIGHT_FLOOR, 10);
      expect(paintEnv(env, GARAGE_FLOOR)).toBeCloseTo(GARAGE_FLOOR, 10);
      for (const own of OWN) expect(carEnvIntensity(own, env)).toBeCloseTo(NIGHT_FLOOR * own / PAINT_OWN, 10);
    }
    expect(NIGHT_FLOOR).toBeGreaterThan(NIGHT_ENV);
  });

  it('only rises as the sky darkens from day to night, with no jumps', () => {
    for (const own of [PAINT_OWN, 1.8, 1.2]) for (const floor of [NIGHT_FLOOR, GARAGE_FLOOR]) {
      let last = carEnvIntensity(own, DAY_ENV, floor);
      for (let env = DAY_ENV; env >= -1e-9; env -= 0.005) {
        const v = carEnvIntensity(own, env, floor);
        expect(v).toBeGreaterThanOrEqual(last - 1e-12);
        expect(Math.abs(v - last)).toBeLessThan(0.03);
        last = v;
      }
    }
    // the paint never drops below the scene strength
    for (let env = 0; env <= 1.2; env += 0.01) expect(paintEnv(env)).toBeGreaterThanOrEqual(env - 1e-12);
  });

  it('sets the scene texture and the strengths, higher in the garage at night', () => {
    const scene = new THREE.Scene();
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = 0.35;
    const paint = new THREE.MeshPhysicalMaterial({ envMapIntensity: PAINT_OWN });
    const carbon = new THREE.MeshStandardMaterial({ envMapIntensity: 0.6 });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BufferGeometry(), [paint, carbon]), new THREE.Mesh(new THREE.BufferGeometry(), paint));
    updateCarEnv(root, scene);
    expect(paint.envMap).toBe(scene.environment);
    expect(paint.envMapIntensity).toBeCloseTo(NIGHT_FLOOR, 10);
    expect(carbon.envMapIntensity).toBeCloseTo(NIGHT_FLOOR * 0.6 / PAINT_OWN, 10);
    updateCarEnv(root, scene, true);
    expect(paint.envMapIntensity).toBeCloseTo(GARAGE_FLOOR, 10);
    scene.environmentIntensity = 0.9;
    updateCarEnv(root, scene);
    expect(paint.envMapIntensity).toBeCloseTo(0.9, 10);
    expect(carbon.envMapIntensity).toBeCloseTo(0.9, 10);
    expect(paint.userData.ownEnv).toBe(PAINT_OWN);
  });

  it('takes in parts mounted after the first update once the car asks (the F1 shell loads late)', () => {
    const scene = new THREE.Scene();
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = 0.35;
    const paint = new THREE.MeshPhysicalMaterial({ envMapIntensity: PAINT_OWN });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BufferGeometry(), paint));
    updateCarEnv(root, scene);
    // the shell's own paint arrives a few frames later, inside the body
    const shellPaint = new THREE.MeshPhysicalMaterial({ envMapIntensity: 1.45 });
    const body = new THREE.Group();
    body.add(new THREE.Mesh(new THREE.BufferGeometry(), shellPaint));
    root.add(body);
    updateCarEnv(root, scene);
    expect(shellPaint.envMap).toBeNull();
    refreshCarEnv(root);
    updateCarEnv(root, scene);
    expect(shellPaint.envMap).toBe(scene.environment);
    expect(shellPaint.envMapIntensity).toBeCloseTo(NIGHT_FLOOR * 1.45 / PAINT_OWN, 10);
    expect(shellPaint.customProgramCacheKey()).toContain('dw-fill');
    // and the day shows the scene's strength, as three gave the shell before
    scene.environmentIntensity = 0.9;
    updateCarEnv(root, scene);
    expect(shellPaint.envMapIntensity).toBeCloseTo(0.9, 10);
    expect(paint.envMapIntensity).toBeCloseTo(0.9, 10);
  });

  // sky colours as the game had them (luminance as grey), measured in the browser
  const grey = (l: number) => new THREE.Color(l, l, l);
  const sky = (z: number, h: number, a: number, cl: number, cs: number, cover: number, exposure: number) =>
    skyLight({ zenith: grey(z), horizon: grey(h), away: grey(a), cloudLit: grey(cl), cloudShade: grey(cs), cloudCover: cover, exposure });
  const japanNight = sky(0.00485, 0.02569, 0.01694, 0.05232, 0.00512, 0.529, 1.25);
  const everestNight = sky(0.00129, 0.01422, 0.00803, 0.05879, 0.00349, 0.098, 1.3);
  const japanDusk = sky(0.03551, 0.25345, 0.21397, 0.3233, 0.03906, 0.438, 1.12);

  it('leaves Japan night and dusk as they are, and lifts Everest\'s starlit night', () => {
    expect(nightLift(japanNight)).toBe(1);
    expect(nightLift(japanDusk)).toBe(1);
    expect(nightLift(everestNight)).toBeGreaterThan(4);
    expect(nightLift(everestNight)).toBeLessThanOrEqual(MAX_LIFT);
    expect(nightLift(undefined)).toBe(1);
    expect(nightLift(0)).toBe(1);
  });

  it('lifts more the darker the sky, and never the day', () => {
    let last = 0;
    for (let l = 0.06; l > 0.0005; l *= 0.9) {
      const v = nightLift(l);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    for (const own of OWN) for (const env of [0.8, 0.9]) expect(carEnvIntensity(own, env, NIGHT_FLOOR, MAX_LIFT)).toBeCloseTo(env, 10);
  });

  it('reads the sky light the sky leaves on the scene', () => {
    const scene = new THREE.Scene();
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = 0.35;
    const paint = new THREE.MeshPhysicalMaterial({ envMapIntensity: PAINT_OWN });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BufferGeometry(), paint));
    scene.userData.skyLight = everestNight;
    updateCarEnv(root, scene);
    expect(paint.envMapIntensity).toBeCloseTo(NIGHT_FLOOR * nightLift(everestNight), 10);
    scene.userData.skyLight = japanNight;
    updateCarEnv(root, scene);
    expect(paint.envMapIntensity).toBeCloseTo(NIGHT_FLOOR, 10);
  });

  it('fills only at night: off from dusk up, full at night, more under darker skies', () => {
    for (const env of [FILL_ENV, 0.7, 0.8, 0.9]) expect(nightFill(env, MAX_LIFT)).toBe(0);
    expect(nightFill(0.35)).toBeCloseTo(FILL_MAX, 10);
    expect(nightFill(0.35, 2)).toBeCloseTo(Math.SQRT2 * FILL_MAX, 10);
    expect(nightFill(0.35, MAX_LIFT)).toBeCloseTo(FILL_LIFT_CAP * FILL_MAX, 10);
    // Everest's starlit night: env 0.415, lift 5
    expect(nightFill(0.415, MAX_LIFT)).toBeCloseTo(0.067, 3);
    let last = 0;
    for (let env = FILL_ENV; env >= 0; env -= 0.01) {
      const v = nightFill(env);
      expect(v).toBeGreaterThanOrEqual(last - 1e-12);
      last = v;
    }
  });

  it('adds the fill to the car body\'s physical materials only, keeping their own shader hooks', () => {
    const scene = new THREE.Scene();
    const paint = new THREE.MeshPhysicalMaterial({ envMapIntensity: PAINT_OWN });
    let own = 0;
    paint.onBeforeCompile = () => { own++; };
    paint.customProgramCacheKey = () => 'paint-own';
    const trim = new THREE.MeshStandardMaterial();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BufferGeometry(), [paint, trim]));
    updateCarEnv(root, scene); // no reflections yet: the fill still joins before the first draw
    expect(paint.customProgramCacheKey()).toBe('paint-own|dw-fill');
    expect(trim.customProgramCacheKey()).not.toContain('dw-fill');
    // three's own physical shader, as the car's paint, glass and carbon compile it
    const shader = { uniforms: {} as Record<string, { value: number }>, fragmentShader: THREE.ShaderLib.physical.fragmentShader, vertexShader: '' };
    paint.onBeforeCompile(shader as never, null as never);
    expect(own).toBe(1);
    expect(shader.fragmentShader).toContain('uniform float dwFill;');
    expect(shader.fragmentShader).toContain('reflectedLight.indirectDiffuse += material.diffuseColor * dwFill');
    expect(shader.fragmentShader.indexOf('dwFillNV')).toBeGreaterThan(shader.fragmentShader.indexOf('#include <lights_fragment_end>'));
    // the day sets the shared fill to exactly 0
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = 0.9;
    updateCarEnv(root, scene);
    expect(shader.uniforms.dwFill.value).toBe(0);
    scene.environmentIntensity = 0.35;
    updateCarEnv(root, scene);
    expect(shader.uniforms.dwFill.value).toBeCloseTo(FILL_MAX, 10);
  });

  it('fills three\'s standard shader too, and leaves a shader without the lights include as it is', () => {
    expect(injectFill(THREE.ShaderLib.standard.fragmentShader)).toContain('dwFill * (');
    const odd = 'void main() { gl_FragColor = vec4(1.0); }';
    expect(injectFill(odd)).toBe(odd);
  });
});
