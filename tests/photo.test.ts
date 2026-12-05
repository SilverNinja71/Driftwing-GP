import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { PhotoCamera, pushOutOfBox, cropRect, photoPixelRatio, photoFileName, PHOTO_REACH, MIN_DIST, MAX_DIST, type CarBox } from '../src/game/photoCam';

const flat = () => 0;

function camAt(pos: [number, number, number], look: [number, number, number], fov = 50) {
  const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 1000);
  cam.position.set(...pos);
  cam.lookAt(...look);
  cam.updateMatrixWorld();
  return cam;
}

const near = (a: THREE.Vector3, b: THREE.Vector3, eps = 1e-6) => a.distanceTo(b) < eps;

describe('photo camera', () => {
  it('starts exactly where the game camera is, looking the same way', () => {
    const car = new THREE.Vector3(0, 0.5, 0);
    const game = camAt([3, 2, 8], [0, 0.5, 0]);
    const fwd = game.getWorldDirection(new THREE.Vector3());
    const pc = new PhotoCamera();
    pc.begin(game, car);
    const cam = camAt([0, 0, 0], [0, 0, -1]);
    pc.apply(cam, car, flat);
    expect(near(cam.position, game.position, 1e-5)).toBe(true);
    expect(near(cam.getWorldDirection(new THREE.Vector3()), fwd, 1e-5)).toBe(true);
    expect(cam.fov).toBe(50);
  });

  it('swings around the target without moving it, and turns in place without moving', () => {
    const pc = new PhotoCamera();
    pc.begin(camAt([0, 2, 10], [0, 0.5, 0]), new THREE.Vector3(0, 0.5, 0));
    const cam = camAt([0, 0, 0], [0, 0, -1]);
    const target = pc.target.clone();
    pc.orbit(0.8, 0.1);
    pc.apply(cam, new THREE.Vector3(0, 0.5, 0), flat);
    expect(near(pc.target, target)).toBe(true);
    expect(cam.position.distanceTo(target)).toBeCloseTo(pc.dist, 5);
    const where = cam.position.clone();
    pc.look(0.4, -0.05);
    pc.apply(cam, new THREE.Vector3(0, 0.5, 0), flat);
    expect(near(cam.position, where, 1e-5)).toBe(true);
    expect(near(pc.target, target, 1e-3)).toBe(false);
  });

  it('drag right turns the view right; looking straight down or up is limited', () => {
    const pc = new PhotoCamera();
    pc.begin(camAt([0, 1, 10], [0, 1, 0]), new THREE.Vector3(0, 1, 0)); // looking along -z: right is +x
    pc.look(0.3, 0);
    const cam = camAt([0, 0, 0], [0, 0, -1]);
    pc.apply(cam, new THREE.Vector3(0, 1, 0), flat);
    expect(cam.getWorldDirection(new THREE.Vector3()).x).toBeGreaterThan(0.2);
    pc.orbit(0, 10);
    expect(pc.pitch).toBeLessThan(Math.PI / 2);
    pc.orbit(0, -20);
    expect(pc.pitch).toBeGreaterThan(-Math.PI / 2);
  });

  it('moves along the view and sideways, flat', () => {
    const pc = new PhotoCamera();
    pc.begin(camAt([0, 1, 10], [0, 1, 0]), new THREE.Vector3(0, 1, 0));
    const t0 = pc.target.clone();
    pc.move(2, 0, 0);
    expect(pc.target.z).toBeCloseTo(t0.z - 2, 5);
    expect(pc.target.y).toBeCloseTo(t0.y, 5);
    pc.move(0, 3, 1);
    expect(pc.target.x).toBeCloseTo(t0.x + 3, 5);
    expect(pc.target.y).toBeCloseTo(t0.y + 1, 5);
  });

  it('zooms within limits and resets to where it began', () => {
    const pc = new PhotoCamera();
    pc.begin(camAt([0, 1, 10], [0, 1, 0]), new THREE.Vector3(0, 1, 0));
    const home = { t: pc.target.clone(), yaw: pc.yaw, d: pc.dist };
    pc.zoom(0.001);
    expect(pc.dist).toBe(MIN_DIST);
    pc.zoom(1000);
    expect(pc.dist).toBe(MAX_DIST);
    pc.orbit(1, 0.3);
    pc.roll = 0.4;
    pc.reset();
    expect(near(pc.target, home.t)).toBe(true);
    expect(pc.yaw).toBe(home.yaw);
    expect(pc.dist).toBe(home.d);
    expect(pc.roll).toBe(0);
  });

  it('keeps its target within reach of the car and the camera above the ground', () => {
    const car = new THREE.Vector3(0, 0.5, 0);
    const pc = new PhotoCamera();
    pc.begin(camAt([0, 2, 10], [0, 0.5, 0]), car);
    pc.move(500, 0, 0);
    const cam = camAt([0, 0, 0], [0, 0, -1]);
    pc.apply(cam, car, flat);
    expect(pc.target.distanceTo(car)).toBeLessThanOrEqual(PHOTO_REACH + 1e-6);
    pc.orbit(0, -5); // below the target
    pc.apply(cam, car, () => 3);
    expect(cam.position.y).toBeGreaterThanOrEqual(3.25 - 1e-9);
  });

  it('never ends up inside the car', () => {
    const car: CarBox = {
      box: new THREE.Box3(new THREE.Vector3(-1, 0, -2.3), new THREE.Vector3(1, 1.3, 2.3)),
      toLocal: new THREE.Matrix4(),
      toWorld: new THREE.Matrix4(),
    };
    // turned 90°: its length now runs along x
    car.toWorld.makeRotationY(Math.PI / 2).setPosition(10, 0, 0);
    car.toLocal.copy(car.toWorld).invert();
    const p = new THREE.Vector3(10 + 2, 0.6, 0.2); // inside, near the front
    expect(pushOutOfBox(p, car, 0.2)).toBe(true);
    const l = p.clone().applyMatrix4(car.toLocal);
    const inside = Math.abs(l.x) < 1.2 && l.y < 1.5 && l.y > -0.2 && Math.abs(l.z) < 2.5;
    expect(inside).toBe(false);
    expect(p.distanceTo(new THREE.Vector3(12, 0.6, 0.2))).toBeLessThan(1.3); // the short way out
    const outside = new THREE.Vector3(10, 3, 0);
    expect(pushOutOfBox(outside, car, 0.2)).toBe(false);
  });
});

describe('saving photos', () => {
  it('crops to the frame, centred', () => {
    expect(cropRect(1920, 1080, 'full')).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
    expect(cropRect(1920, 1080, 'cinema')).toEqual({ x: 0, y: 139, w: 1920, h: 803 });
    expect(cropRect(1920, 1080, 'square')).toEqual({ x: 420, y: 0, w: 1080, h: 1080 });
    expect(cropRect(1920, 1080, 'portrait')).toEqual({ x: 528, y: 0, w: 864, h: 1080 });
    const wide = cropRect(1920, 1200, 'wide');
    expect(wide.w / wide.h).toBeCloseTo(16 / 9, 2);
  });

  it('renders at least 1920 wide, at most 3840 and what the GPU takes', () => {
    expect(1280 * photoPixelRatio(1280, 1, 16384)).toBeCloseTo(1920);
    expect(2560 * photoPixelRatio(2560, 1, 16384)).toBeCloseTo(2560);
    expect(2560 * photoPixelRatio(2560, 2, 16384)).toBeCloseTo(3840);
    expect(1280 * photoPixelRatio(1280, 1, 1024)).toBeCloseTo(1024);
  });

  it('names files by place and time', () => {
    const name = photoFileName('Porto Lume', new Date(2026, 11, 4, 17, 6, 5));
    expect(name).toBe('driftwing-gp_porto-lume_2026-12-04_17-06-05.png');
    expect(photoFileName('', new Date(2026, 0, 1))).toMatch(/^driftwing-gp_photo_/);
  });
});
