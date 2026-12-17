// Falling rain: thin streaks in a box that follows the camera, one instanced draw. Each streak
// falls and wraps round the box in the vertex shader, so nothing is updated per streak on the
// CPU. A city adds it to its extras (CityExtra); it shows only while the atmosphere rains.

import * as THREE from 'three';
import type { Atmosphere } from './tod';

const vert = /* glsl */ `
attribute vec3 aOff;
uniform float uTime;
uniform vec3 uCam, uBox, uFall;
varying float vFade;
varying float vAlong;
void main() {
  // fall from its own starting point, wrapped into the box round the camera
  vec3 p = mod(aOff + uFall * uTime - uCam, uBox) - 0.5 * uBox + uCam;
  // a thin quad along the fall, turned to face the camera
  vec3 dir = normalize(uFall);
  vec3 side = normalize(cross(dir, normalize(cameraPosition - p) + vec3(1e-4, 0.0, 0.0)));
  vec3 wp = p + side * position.x + dir * position.y;
  vAlong = position.y;
  // no pop where a streak wraps at the box's sides, and none right on the lens
  vec3 q = abs(p - uCam) / (0.5 * uBox);
  vFade = (1.0 - smoothstep(0.65, 1.0, max(q.x, max(q.y, q.z)))) * smoothstep(0.8, 2.5, length(p - cameraPosition));
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const frag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity, uHalf;
varying float vFade;
varying float vAlong;
void main() {
  // brightest at the head, thinning towards the tail
  float streak = smoothstep(-uHalf, uHalf * 0.6, vAlong);
  gl_FragColor = vec4(uColor, uOpacity * vFade * streak);
}`;

export class Rain {
  mesh: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  private geometry: THREE.InstancedBufferGeometry;

  /** `count` streaks in a box `box` metres round the camera, falling at `speed` m/s. */
  constructor(count = 2000, box = new THREE.Vector3(30, 20, 30), speed = 9) {
    const len = 0.9, width = 0.014;
    const quad = new THREE.PlaneGeometry(width, len);
    this.geometry = new THREE.InstancedBufferGeometry();
    this.geometry.index = quad.index;
    this.geometry.setAttribute('position', quad.getAttribute('position'));
    const off = new Float32Array(count * 3);
    // a fixed spread: the same rain every run
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < count; i++) off.set([rnd() * box.x, rnd() * box.y, rnd() * box.z], i * 3);
    this.geometry.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3));
    this.geometry.instanceCount = count;
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
      uniforms: {
        uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: box.clone() },
        uFall: { value: new THREE.Vector3(1.2, -speed, 0.6) }, uColor: { value: new THREE.Color() },
        uOpacity: { value: 0 }, uHalf: { value: len / 2 },
      },
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = 'rain';
    // placed in the shader round the camera: never culled, drawn after the water
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
  }

  /** Per frame: the streaks follow the camera and thicken with the rain. */
  update(time: number, a: Atmosphere, camera: THREE.Camera) {
    const u = this.material.uniforms;
    u.uOpacity.value = a.rain * 0.35;
    this.mesh.visible = a.rain > 0.02;
    if (!this.mesh.visible) return;
    u.uTime.value = time;
    u.uCam.value.copy(camera.position);
    // lit by the sky: pale grey by day, dim blue-grey at night
    u.uColor.value.copy(a.fogColor).lerp(a.horizon, 0.3).multiplyScalar(1.35);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
