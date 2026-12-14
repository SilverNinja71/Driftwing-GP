import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rain } from '../src/render/rain';
import { createAtmosphere } from '../src/render/tod';

describe('rain', () => {
  it('shows only while it rains, follows the camera and thickens with the rain', () => {
    const rain = new Rain();
    const a = createAtmosphere();
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(10, 5, -20);
    a.rain = 0;
    rain.update(1, a, cam);
    expect(rain.mesh.visible).toBe(false);
    a.rain = 0.8;
    rain.update(2, a, cam);
    expect(rain.mesh.visible).toBe(true);
    const u = (rain.mesh.material as THREE.ShaderMaterial).uniforms;
    expect(u.uCam.value.toArray()).toEqual([10, 5, -20]);
    expect(u.uOpacity.value).toBeCloseTo(0.28);
    // one draw of 2,000 streaks placed round the camera in the shader: never culled, after the water
    expect((rain.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(2000);
    expect(rain.mesh.frustumCulled).toBe(false);
    expect(rain.mesh.renderOrder).toBeGreaterThan(1);
    rain.dispose();
  });
});
