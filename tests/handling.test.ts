import { describe, it, expect } from 'vitest';
import { DT, Vehicle } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Track } from '../src/world/track';
import { straightRoute } from './flightFixtures';
import type { DriveInput } from '../src/core/input';

// The owner's F1 handling (03456e50 and the commits before it, as merged in 06a9c5d2): traction,
// braking, the drift entry, cornering and the wall scrub, pinned in numbers. The albatross runs with
// the default assists on a straight flat road. Every number was measured the same way on main at
// 5d97191b, whose physics.ts and carDefs.ts are 06a9c5d2's, and is unchanged by the gameplay merge.
// A change here changes how every car drives: re-measure on purpose, never to make a test pass.

const track = new Track(straightRoute());
const start = track.startIndex + 10;
const input = (o: Partial<DriveInput>): DriveInput => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false, ...o });
function car(lat = 0, speed = 0) {
  const v = new Vehicle(CAR_BY_ID.albatross, track);
  v.placeOnRoad(start, lat, speed);
  return v;
}

describe("the owner's F1 handling", () => {
  it('pulls from rest to 28 m/s in 2.375 s, 33.25 m/s at 3 s and 61.49 m/s at 8 s', () => {
    const v = car();
    let t28 = NaN, v3 = NaN;
    for (let n = 1; n <= 8 / DT; n++) {
      v.step(input({ throttle: 1 }));
      if (Number.isNaN(t28) && v.speed >= 28) t28 = n * DT;
      if (n === Math.round(3 / DT)) v3 = v.speed;
    }
    expect(t28).toBeCloseTo(2.375, 3);
    expect(v3).toBeCloseTo(33.2527, 3);
    expect(v.speed).toBeCloseTo(61.4864, 3);
  });

  it('brakes from 40 to 10 m/s in 2.567 s over 63.31 m', () => {
    const v = car(0, 40);
    const z0 = v.z;
    let n = 0;
    while (v.speed > 10 && n < 10 / DT) { v.step(input({ brake: 1 })); n++; }
    expect(n * DT).toBeCloseTo(2.5667, 3);
    expect(v.z - z0).toBeCloseTo(63.3084, 3);
  });

  it('a handbrake flick at 34 m/s slides from step 35, up to 0.66 rad, and holds it on the power', () => {
    const v = car(0, 34);
    let first = -1, most = 0;
    for (let n = 0; n < 45; n++) {
      v.step(input({ throttle: 1, steer: 1, handbrake: true }));
      if (v.drifting && first < 0) first = n;
      most = Math.max(most, Math.abs(v.driftAngle));
    }
    for (let n = 0; n < 75; n++) {
      v.step(input({ throttle: 1, steer: 0.45 }));
      most = Math.max(most, Math.abs(v.driftAngle));
    }
    expect(first).toBe(35);
    expect(most).toBeCloseTo(0.6625, 3);
    expect(v.drifting).toBe(true);
    expect(v.speed).toBeCloseTo(37.6995, 3);
  });

  it('half steer at 40 m/s corners at 2.12 g on grip, without sliding', () => {
    const v = car(-3, 40);
    let slid = false;
    for (let n = 0; n < 0.6 / DT; n++) {
      v.step(input({ throttle: 0.5, steer: 0.5 }));
      slid ||= v.drifting;
    }
    expect(slid).toBe(false);
    expect(Math.abs(v.yawRate * v.speed) / 9.81).toBeCloseTo(2.1178, 3);
    expect(v.speed).toBeCloseTo(41.0133, 3);
  });

  it('a glancing wall hit at 30 m/s (15 degrees) strikes at 8.74 m/s and scrubs along at 29.73 m/s', () => {
    const v = car(0, 30);
    v.heading += (15 * Math.PI) / 180;
    v.vx = Math.sin(v.heading) * 30;
    v.vz = Math.cos(v.heading) * 30;
    let impact = 0, n = 0;
    for (; n < 3 / DT && impact === 0; n++) { v.step(input({ throttle: 0.6 })); impact = v.events.impact; }
    for (let k = 0; k < 0.5 / DT; k++) v.step(input({ throttle: 0.6 }));
    expect(impact).toBeCloseTo(8.7373, 3);
    expect(n * DT).toBeCloseTo(0.9583, 3);
    expect(Math.hypot(v.vx, v.vz)).toBeCloseTo(29.7303, 3);
  });
});
