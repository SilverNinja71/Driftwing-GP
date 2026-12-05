// The replay's cameraman. In "TV director" mode it cuts between trackside cameras, chase and
// lead-car shots, a helicopter, a fly-around and onboard cameras, and cuts to a dramatic angle
// whenever the car glides. The other modes hold one kind of shot. It also tells the renderer
// where to focus and how much depth of field and motion blur suit the shot.

import * as THREE from 'three';
import type { Track } from '../world/track';
import type { CarSample } from './replay';
import { FLAG } from './replay';
import type { TvPlanner, TvSpot } from './tvCams';
import { mulberry32 } from '../core/rng';
import { clamp, damp, dampAngle } from '../core/math';

export type ReplayCam = 'tv' | 'trackside' | 'chase' | 'onboard' | 'heli';
export const REPLAY_CAMS: { id: ReplayCam; name: string }[] = [
  { id: 'tv', name: 'TV director' },
  { id: 'trackside', name: 'Trackside' },
  { id: 'chase', name: 'Chase' },
  { id: 'onboard', name: 'Onboard' },
  { id: 'heli', name: 'Helicopter' },
];

type Kind = 'establish' | 'trackside' | 'chase' | 'lead' | 'heli' | 'orbit' | 'hood' | 'bumper' | 'door' | 'tail' | 'glideSide' | 'glideFront';

const LABEL: Record<Kind, string> = {
  establish: 'The grid', trackside: 'Trackside', chase: 'Chase', lead: 'Lead car', heli: 'Helicopter', orbit: 'Fly-around',
  hood: 'Hood', bumper: 'Bumper', door: 'Door cam', tail: 'Tail cam', glideSide: 'Glide', glideFront: 'Glide',
};
/** depth of field per shot: 0 none, 1 a long lens's shallow focus */
const BOKEH: Record<Kind, number> = {
  establish: 0.5, trackside: 1, chase: 0.55, lead: 0.65, heli: 0.35, orbit: 0.5,
  hood: 0, bumper: 0, door: 0, tail: 0, glideSide: 0.45, glideFront: 0.9,
};
/** radial speed blur per shot */
const MOTION: Record<Kind, number> = {
  establish: 0, trackside: 0, chase: 0.5, lead: 0.4, heli: 0, orbit: 0,
  hood: 1, bumper: 1, door: 0.8, tail: 0.7, glideSide: 0.35, glideFront: 0,
};
const ONBOARD: Kind[] = ['hood', 'bumper', 'door', 'tail'];
/** under this speed (m/s) the followed car counts as standing still */
const STILL_SPEED = 0.5;
const TV_WEIGHTS: [Kind, number][] = [
  ['trackside', 44], ['chase', 11], ['lead', 11], ['heli', 9], ['orbit', 6], ['door', 6], ['tail', 5], ['hood', 4], ['bumper', 3],
];

interface Shot {
  kind: Kind;
  age: number;
  /** seconds (wall clock) the car has been out of a trackside camera's sight */
  hidden: number;
  len: number;
  side: 1 | -1;
  spot: TvSpot | null;
  anchor: THREE.Vector3;
  bearing: number;
  a0: number;
}

/** what the director needs to know about the car it follows */
export interface Subject {
  sample: CarSample;
  /** the car's posed model (onboard cameras ride on it) */
  root: THREE.Object3D;
  length: number;
  width: number;
  /** the right wing mirror's outer edge in car space, if the car has mirrors (the door cam sits there) */
  mirror: THREE.Vector3 | null;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const localPos = new THREE.Vector3();
const localLook = new THREE.Vector3();
const upv = new THREE.Vector3();

export class Director {
  mode: ReplayCam = 'tv';
  label = '';
  /** for the renderer: distance to the car, and how much depth of field and speed blur suit the shot */
  focusDistance = 10;
  bokeh = 0;
  motion = 0;
  private shot: Shot | null = null;
  private last: Kind | null = null;
  private lastSpot: TvSpot | null = null;
  private trackRun = 0;
  private onboardTurn = 0;
  private rng = mulberry32(20261204);
  private yaw = 0;
  private lookAt = new THREE.Vector3();
  private fov = 40;
  private gliding = false;
  private glideOff = 0;
  private wobble = 0;
  private seeked = false;
  /** replay seconds the followed car has been standing still after its finish */
  private still = 0;

  constructor(private track: Track, private planner: TvPlanner | null) {}

  /** Start the next update with a fresh shot (a new car, a new mode). */
  cut() {
    this.shot = null;
  }

  /** The replay jumped (a seek, a scrub): keep a moving shot but place it afresh; drop a fixed one. */
  seek() {
    this.seeked = true;
  }

  setMode(m: ReplayCam) {
    this.mode = m;
    this.trackRun = 0;
    this.cut();
  }

  get shotKind() {
    return this.shot?.kind ?? null;
  }

  /**
   * Place the camera for this frame. playDt: replay seconds that passed (0 when paused);
   * realDt: wall-clock seconds (smoothing); t: replay time (race seconds).
   */
  update(cam: THREE.PerspectiveCamera, sub: Subject, t: number, playDt: number, realDt: number) {
    const s = sub.sample;
    const gliding = (s.flags & FLAG.GLIDE) !== 0;
    if (gliding !== this.gliding) {
      this.gliding = gliding;
      this.glideOff = 0;
      // the TV director never misses a glide
      if (gliding && this.mode === 'tv') this.shot = null;
    }
    if (!gliding) this.glideOff += Math.abs(playDt);
    this.still = s.speed < STILL_SPEED && (s.flags & FLAG.FINISHED) !== 0 ? this.still + Math.abs(playDt) : 0;
    if (s.jumped) this.shot = null;
    let fresh = false;
    if (this.seeked) {
      this.seeked = false;
      // a camera standing somewhere (trackside, a glide, the grid) rarely still suits the new moment
      const k = this.shot?.kind;
      if (k === 'trackside' || k === 'glideSide' || k === 'glideFront' || k === 'establish') this.shot = null;
      else fresh = true;
    }
    const age = Math.abs(playDt);
    if (this.shot) {
      this.shot.age += age;
      if (this.finished(this.shot, sub, t, realDt)) {
        if (this.shot.spot) this.lastSpot = this.shot.spot;
        this.shot = null;
      }
    }
    if (!this.shot) {
      this.shot = this.choose(sub, t);
      this.last = this.shot.kind;
      fresh = true;
    }
    this.place(cam, this.shot, sub, fresh, realDt);
    this.label = LABEL[this.shot.kind];
    this.bokeh = BOKEH[this.shot.kind];
    this.motion = MOTION[this.shot.kind];
    v1.set(s.x, s.y + 0.6, s.z);
    this.focusDistance = cam.position.distanceTo(v1);
  }

  private finished(sh: Shot, sub: Subject, t: number, realDt: number) {
    const s = sub.sample;
    if (this.mode === 'tv' && this.gliding && sh.kind !== 'glideSide' && sh.kind !== 'glideFront') return true;
    // the car has stopped (after the finish): a standing camera on a parked car is a still
    // picture, so the TV director moves on to a moving one after 3 s
    if (this.mode === 'tv' && this.still > 2 && sh.age > 3 && sh.kind !== 'heli' && sh.kind !== 'orbit') return true;
    switch (sh.kind) {
      case 'establish': return t > 0.6;
      case 'trackside': {
        const p = this.planner;
        if (!sh.spot || !p?.sees(sh.spot, s.index)) return true;
        // something (a tree, a flag, the hill) got between the camera and the car: a moment is
        // fine, longer and the director cuts away (wall-clock time, so a paused replay cuts too)
        sh.hidden = p.clear(sh.spot, s.x, s.y, s.z, s.index) ? 0 : sh.hidden + realDt;
        if (sh.hidden > 0.4) return true;
        v1.set(s.x, s.y, s.z);
        return sh.age > 14 || v1.distanceTo(v2.set(sh.spot.x, sh.spot.y, sh.spot.z)) > 180;
      }
      case 'glideSide': case 'glideFront': {
        if (!this.gliding && this.glideOff > 1) return true;
        if (sh.kind === 'glideFront') {
          // flown past the camera
          const along = (s.x - sh.anchor.x) * Math.sin(sh.bearing) + (s.z - sh.anchor.z) * Math.cos(sh.bearing);
          if (along > 30) return true;
        }
        return sh.age > 9;
      }
      default:
        if (this.mode === 'trackside' && this.planner?.pick(s.index, null, s)) return true;
        if (this.mode !== 'tv' && this.mode !== 'onboard') return false;
        return sh.age >= sh.len;
    }
  }

  private pickKind(sub: Subject, t: number): { kind: Kind; spot: TvSpot | null } {
    const s = sub.sample;
    const spot = this.planner?.pick(s.index, this.lastSpot, s) ?? null;
    switch (this.mode) {
      case 'trackside': return spot ? { kind: 'trackside', spot } : { kind: 'chase', spot: null };
      case 'chase': return { kind: 'chase', spot: null };
      case 'heli': return { kind: 'heli', spot: null };
      case 'onboard': {
        const kinds: Kind[] = ['door', 'hood', 'tail', 'bumper'];
        return { kind: kinds[this.onboardTurn++ % kinds.length], spot: null };
      }
      default: break;
    }
    if (t < 0.4) return { kind: 'establish', spot: null };
    if (this.gliding) return { kind: this.rng() < 0.55 ? 'glideFront' : 'glideSide', spot: null };
    // parked after the finish: fly around it or look down on it from the helicopter
    if (this.still > 2) {
      const k: Kind = this.last === 'heli' ? 'orbit' : this.last === 'orbit' ? 'heli' : this.rng() < 0.6 ? 'heli' : 'orbit';
      return { kind: k, spot: null };
    }
    // just after the start: the field launching, seen from in front
    if (t < 3 && this.last === 'establish') return { kind: 'lead', spot: null };
    const options = TV_WEIGHTS.filter(([k]) => {
      if (k === 'trackside') return !!spot && this.trackRun < 2;
      if (k === this.last) return false;
      if (ONBOARD.includes(k) && this.last && ONBOARD.includes(this.last)) return false;
      return true;
    });
    let total = 0;
    for (const [, w] of options) total += w;
    let r = this.rng() * total;
    for (const [k, w] of options) {
      r -= w;
      if (r <= 0) return { kind: k, spot: k === 'trackside' ? spot : null };
    }
    return { kind: 'chase', spot: null };
  }

  private choose(sub: Subject, t: number): Shot {
    const { kind, spot } = this.pickKind(sub, t);
    this.trackRun = kind === 'trackside' ? this.trackRun + 1 : 0;
    const s = sub.sample;
    const side: 1 | -1 = this.rng() < 0.5 ? 1 : -1;
    const travel = s.speed > 3 ? Math.atan2(s.vx, s.vz) : s.heading;
    const len = kind === 'heli' ? 5 + this.rng() * 2.5
      : kind === 'orbit' ? 4.5 + this.rng() * 1.5
        : ONBOARD.includes(kind) ? (this.mode === 'onboard' ? 7 : 3.2 + this.rng() * 1.6)
          : 3.8 + this.rng() * 2.2;
    const shot: Shot = { kind, age: 0, hidden: 0, len, side, spot, anchor: new THREE.Vector3(), bearing: travel, a0: (this.rng() - 0.5) * 1.6 };
    if (kind === 'glideFront') {
      // a camera on the far side of the jump: the car flies at it and over it
      const d = clamp(s.speed * 1.7, 45, 95);
      const fx = Math.sin(travel), fz = Math.cos(travel);
      const rx = -fz, rz = fx;
      const ax = s.x + fx * d + rx * side * 7, az = s.z + fz * d + rz * side * 7;
      const g = this.ground(ax, az, s.index);
      shot.anchor.set(ax, Math.max(g + 1.6, s.y - 5), az);
    }
    this.yaw = travel;
    return shot;
  }

  private ground(x: number, z: number, hint: number) {
    const t = this.track;
    return Math.max(-2, t.terrainHeight(x, z, t.nearestLocal(x, z, hint, 16)));
  }

  private place(cam: THREE.PerspectiveCamera, sh: Shot, sub: Subject, fresh: boolean, dt: number) {
    const s = sub.sample;
    const travel = s.speed > 3 ? Math.atan2(s.vx, s.vz) : s.heading;
    const car = v1.set(s.x, s.y, s.z);
    let fov = 40;
    cam.up.set(0, 1, 0);
    const aim = (lead: number, rate: number) => {
      // a cameraman leads the car a little (by a sliver of the frame when it's close: a fixed
      // time ahead would swing a fast car passing nearby off the edge), and lags a little when
      // it changes direction
      let lx = s.vx * lead, lz = s.vz * lead;
      const ll = Math.hypot(lx, lz), cap = cam.position.distanceTo(car) * 0.07;
      if (ll > cap) { lx *= cap / ll; lz *= cap / ll; }
      v2.set(s.x + lx, s.y + 0.55 + s.vy * lead * 0.5, s.z + lz);
      if (fresh) this.lookAt.copy(v2);
      else this.lookAt.lerp(v2, 1 - Math.exp(-rate * dt));
      cam.lookAt(this.lookAt);
    };
    // a cameraman zooms to keep the car a steady size: half the frame's height at the car, in metres
    const zoom = (dist: number, frame: number) => THREE.MathUtils.radToDeg(2 * Math.atan((frame + dist * 0.016) / Math.max(0.5, dist)));
    // onboard cameras: bolted to the car, so they pitch and roll with it
    const rigid = (px: number, py: number, pz: number, lx: number, ly: number, lz: number, f: number) => {
      const root = sub.root;
      root.updateMatrixWorld();
      cam.position.copy(localPos.set(px, py, pz).applyMatrix4(root.matrixWorld));
      cam.up.copy(upv.set(0, 1, 0).applyQuaternion(root.quaternion));
      cam.lookAt(localLook.set(lx, ly, lz).applyMatrix4(root.matrixWorld));
      fov = f;
    };
    const follow = (back: number, side: number, height: number, ahead: number, lookUp: number, rate: number) => {
      this.yaw = fresh ? travel : dampAngle(this.yaw, travel, rate, dt);
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const rx = -fz, rz = fx;
      const px = car.x - fx * back + rx * side, pz = car.z - fz * back + rz * side;
      const py = Math.max(car.y + height, this.ground(px, pz, s.index) + 0.6);
      cam.position.set(px, py, pz);
      cam.lookAt(car.x + fx * ahead, car.y + lookUp, car.z + fz * ahead);
    };
    switch (sh.kind) {
      case 'establish': {
        const a = this.yaw + Math.PI * 0.75 + sh.age * 0.12 * sh.side;
        const px = car.x + Math.sin(a) * 11, pz = car.z + Math.cos(a) * 11;
        cam.position.set(px, Math.max(car.y + 2.6, this.ground(px, pz, s.index) + 1), pz);
        cam.lookAt(car.x, car.y + 0.6, car.z);
        fov = 38;
        break;
      }
      case 'trackside': {
        const sp = sh.spot!;
        this.wobble += dt;
        cam.position.set(sp.x, sp.y, sp.z);
        aim(0.12, 9);
        // a hand on the camera: a slow, small drift
        const w = this.wobble;
        cam.rotateX(Math.sin(w * 1.3) * 0.0016 + Math.sin(w * 2.9 + 1) * 0.0008);
        cam.rotateY(Math.sin(w * 1.1 + 2) * 0.0014);
        fov = clamp(zoom(cam.position.distanceTo(car), sp.high ? 3.4 : 2.7), 3.2, 52);
        break;
      }
      case 'chase':
        follow(7.8, sh.side * 1.3, 1.05, 3.5, 0.5, 2.6);
        fov = 34;
        break;
      case 'lead':
        // in front of the car, looking back at its face
        follow(-8.6, sh.side * 1.6, 0.95, -1, 0.55, 3.2);
        fov = 36;
        break;
      case 'heli': {
        this.yaw = fresh ? travel : dampAngle(this.yaw, travel, 1.1, dt);
        const a = this.yaw + Math.PI + sh.a0 * 0.6 + sh.age * 0.05 * sh.side;
        const px = car.x + Math.sin(a) * 26, pz = car.z + Math.cos(a) * 26;
        cam.position.set(px, Math.max(car.y + 15, this.ground(px, pz, s.index) + 9), pz);
        cam.lookAt(car.x + Math.sin(travel) * 5, car.y + 0.4, car.z + Math.cos(travel) * 5);
        fov = 28;
        break;
      }
      case 'orbit': {
        this.yaw = fresh ? travel : dampAngle(this.yaw, travel, 1.5, dt);
        const a = this.yaw + sh.a0 + Math.PI * 0.5 * sh.side + sh.age * 0.34 * sh.side;
        const px = car.x + Math.sin(a) * 7.2, pz = car.z + Math.cos(a) * 7.2;
        cam.position.set(px, Math.max(car.y + 1.35, this.ground(px, pz, s.index) + 0.6), pz);
        cam.lookAt(car.x, car.y + 0.5, car.z);
        fov = 42;
        break;
      }
      case 'hood':
        rigid(0, 1.18, 0.35, 0, 1.0, 12, 64);
        break;
      case 'bumper':
        rigid(0, 0.55, sub.length * 0.5 + 0.05, 0, 0.45, 12, 70);
        break;
      case 'door': {
        // just ahead of the wing mirror, looking down the front wing at the road
        const m = sub.mirror;
        const mx = m ? m.x : sub.width * 0.5 + 0.1, my = m ? m.y : 0.95, mz = m ? m.z : sub.length * 0.12;
        rigid(sh.side * (mx + 0.04), my + 0.1, mz + 0.14, sh.side * mx * 0.35, 0.35, mz + 12, 60);
        break;
      }
      case 'tail':
        rigid(0, 1.9, -sub.length * 0.5 - 2.2, 0, 0.9, 6, 56);
        break;
      case 'glideSide': {
        const b = sh.bearing;
        const fx = Math.sin(b), fz = Math.cos(b), rx = -fz, rz = fx;
        const px = car.x + rx * sh.side * 10.5 + fx * 3, pz = car.z + rz * sh.side * 10.5 + fz * 3;
        cam.position.set(px, Math.max(car.y - 2.2, this.ground(px, pz, s.index) + 0.8), pz);
        cam.lookAt(car.x + fx * 2, car.y + 0.5, car.z + fz * 2);
        fov = 44;
        break;
      }
      case 'glideFront': {
        cam.position.copy(sh.anchor);
        aim(0.08, 10);
        fov = clamp(zoom(cam.position.distanceTo(car), 3.2), 10, 60);
        break;
      }
    }
    // lenses zoom smoothly within a shot, and jump with a cut
    this.fov = fresh ? fov : damp(this.fov, fov, sh.kind === 'trackside' || sh.kind === 'glideFront' ? 3.5 : 6, dt);
    if (Math.abs(cam.fov - this.fov) > 1e-3) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
  }
}
