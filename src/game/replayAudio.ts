// The sound engine plays physics cars. In a replay it plays these stand-ins instead, filled from
// the tape every frame. Gear changes are found in the rev trace: a sharp drop with the throttle down.

import type { AudibleCar } from '../audio/audio';
import type { CarDef } from '../car/carDefs';
import { FLAG, type CarSample } from './replay';

type Surface = AudibleCar['surface'];

/** Revs falling faster than this (rpm per second) with the throttle down is a gear change. */
const SHIFT_RATE = -12000;

export class ReplayAudioCar implements AudibleCar {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  speed = 0; rpm = 0; throttle = 0;
  frozen = false;
  wetness = 0;
  surface: Surface = 'asphalt';
  glideGate: unknown = null;
  /** the boost and the dive, from the tape's flags (the dive eased in and out as it was flown) */
  boosting = false;
  boost = 0;
  dive = 0;
  events = { shift: 0, backfire: false, scrape: 0 };
  wheels: { contact: boolean; surface: Surface; slip: number }[] = [];
  private lastRpm = -1;
  private lastT = 0;
  private shiftWait = 0;

  constructor(public def: CarDef) {
    for (let k = 0; k < 4; k++) this.wheels.push({ contact: true, surface: 'asphalt', slip: 0 });
  }

  /** playDt: replay seconds since the last fill (0 when paused); t: replay time (below 0: the grid). */
  fill(s: CarSample, wetness: number, playDt: number, t: number) {
    this.x = s.x; this.y = s.y; this.z = s.z;
    this.vx = s.vx; this.vy = s.vy; this.vz = s.vz;
    this.speed = s.speed;
    this.rpm = s.rpm;
    this.throttle = s.throttle;
    this.frozen = t <= 0;
    this.wetness = wetness;
    this.surface = (s.flags & FLAG.OFFROAD) !== 0 ? 'grass' : 'asphalt';
    const contact = (s.flags & FLAG.CONTACT) !== 0;
    for (const w of this.wheels) {
      w.contact = contact;
      w.surface = this.surface;
      w.slip = s.slip;
    }
    this.glideGate = (s.flags & FLAG.GLIDE) !== 0 ? true : null;
    this.boosting = (s.flags & FLAG.BOOST) !== 0;
    this.boost = 0;
    const dive = (s.flags & FLAG.DIVE) !== 0 ? 1 : 0;
    this.dive = Math.abs(t - this.lastT - playDt) > 0.1 ? dive : this.dive + (dive - this.dive) * Math.min(1, playDt / 0.35);
    // a seek is not a gear change
    if (Math.abs(t - this.lastT - playDt) > 0.1) this.lastRpm = -1;
    this.lastT = t;
    this.events.shift = 0;
    this.shiftWait = Math.max(0, this.shiftWait - playDt);
    if (playDt > 0 && this.lastRpm >= 0 && this.shiftWait === 0 && s.throttle > 0.4 && (s.rpm - this.lastRpm) / playDt < SHIFT_RATE) {
      this.events.shift = 1;
      this.shiftWait = 0.3;
    }
    if (playDt > 0 || this.lastRpm < 0) this.lastRpm = s.rpm;
  }
}
