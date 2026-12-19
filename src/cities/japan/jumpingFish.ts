/**
 * Proximity-triggered animated leaping koi fish for Lake Kagami (3 fish).
 * Uses lightweight shared geometry and zero per-frame allocations to stay locked at 60 FPS.
 */

import * as THREE from 'three';

export interface JumpingFishConfig {
  waterY?: number;
  triggerRadius?: number;
  onSplash?: (distanceMeters: number) => void;
}

interface FishState {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  yaw: number;
  phase: number;
  duration: number;
  cooldown: number;
  arcHeight: number;
  splashedOut: boolean;
  splashedIn: boolean;
}

const FISH_SPOTS: Array<{ start: [number, number]; end: [number, number]; color: number; stagger: number }> = [
  { start: [-10, -480], end: [18, -455], color: 0xf55a14, stagger: 0.4 },
  { start: [-72, -560], end: [-98, -535], color: 0xd91a12, stagger: 1.9 },
  { start: [-6, -625],  end: [22, -650], color: 0xfac022, stagger: 3.3 },
];

export class JumpingFishSystem {
  readonly group = new THREE.Group();
  private fish: FishState[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private waterY: number;
  private triggerRadius: number;
  private onSplash?: (distanceMeters: number) => void;

  constructor(config: JumpingFishConfig = {}) {
    this.waterY = config.waterY ?? 0;
    this.triggerRadius = config.triggerRadius ?? 210;
    this.onSplash = config.onSplash;
    this.group.name = 'Japan_LakeKagami_JumpingFish';

    const bodyGeo = new THREE.SphereGeometry(1, 8, 6);
    bodyGeo.scale(2.6, 0.9, 0.85);
    const tailGeo = new THREE.ConeGeometry(1.1, 1.8, 4);
    tailGeo.rotateZ(-Math.PI / 2);
    tailGeo.translate(-3.0, 0, 0);
    const ringGeo = new THREE.RingGeometry(1.6, 2.5, 16);
    ringGeo.rotateX(-Math.PI / 2);
    this.geometries.push(bodyGeo, tailGeo, ringGeo);

    const ringMatBase = new THREE.MeshBasicMaterial({
      color: 0xdcf4ff,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.materials.push(ringMatBase);

    for (const spot of FISH_SPOTS) {
      const mat = new THREE.MeshStandardMaterial({ color: spot.color, roughness: 0.25, metalness: 0.1 });
      this.materials.push(mat);
      const fishGroup = new THREE.Group();
      fishGroup.add(new THREE.Mesh(bodyGeo, mat));
      fishGroup.add(new THREE.Mesh(tailGeo, mat));
      fishGroup.visible = false;
      this.group.add(fishGroup);

      const ringMat = ringMatBase.clone();
      this.materials.push(ringMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.visible = false;
      this.group.add(ring);

      const start = new THREE.Vector3(spot.start[0], this.waterY, spot.start[1]);
      const end = new THREE.Vector3(spot.end[0], this.waterY, spot.end[1]);
      const yaw = Math.atan2(-(end.z - start.z), end.x - start.x);

      this.fish.push({
        mesh: fishGroup,
        ring,
        start,
        end,
        yaw,
        phase: -1,
        duration: 1.55,
        cooldown: spot.stagger,
        arcHeight: 11.5,
        splashedOut: false,
        splashedIn: false,
      });
    }
  }

  update(carPos: { x: number; y: number; z: number }, dt: number): void {
    for (const f of this.fish) {
      const dist = Math.hypot(carPos.x - f.start.x, carPos.z - f.start.z);

      if (f.phase < 0) {
        f.cooldown -= dt;
        if (f.cooldown <= 0 && dist < this.triggerRadius) {
          f.phase = 0;
          f.splashedOut = false;
          f.splashedIn = false;
          f.mesh.visible = true;
          f.ring.visible = true;
          f.ring.position.set(f.start.x, this.waterY + 0.15, f.start.z);
          f.ring.scale.setScalar(0.5);
        }
        continue;
      }

      f.phase += dt / f.duration;
      const t = Math.min(1, f.phase);

      f.mesh.position.lerpVectors(f.start, f.end, t);
      f.mesh.position.y = this.waterY - 1.8 + f.arcHeight * Math.sin(t * Math.PI);
      const pitch = Math.cos(t * Math.PI) * 0.72;
      f.mesh.rotation.set(0, f.yaw, pitch);

      const ringT = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      if (t >= 0.5 && !f.splashedIn) {
        f.ring.position.set(f.end.x, this.waterY + 0.15, f.end.z);
      }
      f.ring.scale.setScalar(0.5 + ringT * 2.4);
      (f.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.75 * (1 - ringT));

      if (!f.splashedOut && t > 0.04) {
        f.splashedOut = true;
        this.onSplash?.(dist);
      }
      if (!f.splashedIn && t >= 0.94) {
        f.splashedIn = true;
        this.onSplash?.(dist);
      }

      if (f.phase >= 1) {
        f.phase = -1;
        f.cooldown = 3.5 + Math.random() * 2.5;
        f.mesh.visible = false;
        f.ring.visible = false;
      }
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
