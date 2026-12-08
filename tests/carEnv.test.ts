import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { carEnvIntensity, paintEnv, updateCarEnv, DAY_ENV, GARAGE_FLOOR, NIGHT_ENV, NIGHT_FLOOR, PAINT_OWN } from '../src/render/carEnv';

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
});
