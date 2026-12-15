import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, glideShape } from '../src/world/track';
import { Vehicle, DT, OVERBANK_RAD } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { lerp, wrapAngle } from '../src/core/math';
import type { DriveInput } from '../src/core/input';

const MPH_150_MS = 150 * 0.44704; // 67.056 m/s
const NEUTRAL: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

function launchGate(routeId = 'japan-gates', gateIndex = 0, speed = 34) {
  const track = new Track(ROUTES[routeId]());
  const g = track.gates[gateIndex];
  const car = new Vehicle(CAR_BY_ID.albatross, track);
  car.placeOnRoad(g.launch, g.side * (g.latIn + g.latOut) * 0.5, speed);
  car.startGlide(gateIndex);
  return { track, g, car };
}

function allFinite(car: Vehicle) {
  return [car.x, car.y, car.z, car.vx, car.vy, car.vz, car.pitch, car.roll, car.heading, car.yawRate, car.wingDeploy]
    .every(Number.isFinite);
}

describe('Driftwing locked flight controls', () => {
  it('neutral input reproduces the original glide profile, cruise speed, and clean landing within tolerance', () => {
    const { g, car } = launchGate('japan-gates', 0, 34);
    let maxDeploy = 0;
    let maxProfileErr = 0;
    let landEnd = 0;
    let landFolded = true;
    let landSpeed = 0;
    let landedStep = -1;

    for (let k = 0; k < 10 / DT; k++) {
      car.clearEvents();
      const wasGlide = !!car.glideGate;
      car.step(NEUTRAL);
      expect(allFinite(car)).toBe(true);
      maxDeploy = Math.max(maxDeploy, car.wingDeploy);
      if (car.glideGate && car.glideT > 0.25 && car.glideT < 0.85) {
        const yExpected = lerp(g.start[1], g.target[1], car.glideT) + g.apex * glideShape(car.glideT);
        maxProfileErr = Math.max(maxProfileErr, Math.abs(car.y - yExpected));
      }
      if (wasGlide && !car.glideGate && landedStep < 0) {
        landedStep = k;
        landEnd = car.events.glideEnd;
        landFolded = car.events.folded;
        landSpeed = car.speed;
      }
      if (landedStep >= 0 && k - landedStep >= Math.round(0.8 / DT)) break;
    }

    expect(maxDeploy).toBe(1);
    expect(maxProfileErr).toBeLessThan(0.6);
    expect(landEnd).toBe(1);
    expect(landFolded).toBe(false);
    expect(landSpeed).toBeCloseTo(34, 1);
    expect(car.wingDeploy).toBe(0);
    expect(Math.abs(car.flightRoll)).toBeLessThan(1e-4);
    expect(Math.abs(car.flightPitch)).toBeLessThan(1e-4);
  });

  it('W (throttle) pitches nose down to dive, trades altitude for airspeed, and reaches >= 150 mph at landing', () => {
    const neutral = launchGate('japan-gates', 0, 34);
    let neutralMidY = 0;
    for (let k = 0; k < 8 / DT; k++) {
      neutral.car.step(NEUTRAL);
      if (!neutralMidY && neutral.car.glideT >= 0.5) neutralMidY = neutral.car.y;
      if (!neutral.car.glideGate) break;
    }

    const { car } = launchGate('japan-gates', 0, 34);
    const diveInput: DriveInput = { ...NEUTRAL, throttle: 1 };
    let minPitch = 0;
    let diveMidY = 0;
    let landSpeed = 0;
    let landEnd = 0;
    let landBoost = 0;

    for (let k = 0; k < 8 / DT; k++) {
      car.clearEvents();
      const wasGlide = !!car.glideGate;
      car.step(diveInput);
      expect(allFinite(car)).toBe(true);
      minPitch = Math.min(minPitch, car.pitch);
      if (!diveMidY && car.glideT >= 0.5) diveMidY = car.y;
      if (wasGlide && !car.glideGate) {
        landEnd = car.events.glideEnd;
        landSpeed = car.speed;
        landBoost = car.boost;
        break;
      }
    }

    expect(minPitch).toBeLessThan(-0.2); // nose down
    expect(diveMidY).toBeLessThan(neutralMidY - 4); // traded altitude
    expect(landEnd).toBe(1); // clean landing slingshot
    expect(landBoost).toBeGreaterThan(1);
    expect(landSpeed).toBeGreaterThanOrEqual(MPH_150_MS);
  });

  it('S (brake) pitches nose up, gains height and bleeds airspeed vs neutral without climbing indefinitely', () => {
    const neutral = launchGate('japan-gates', 0, 34);
    let neutralMaxY = -Infinity;
    let neutralMinSpeed = Infinity;
    for (let k = 0; k < 10 / DT; k++) {
      neutral.car.step(NEUTRAL);
      neutralMaxY = Math.max(neutralMaxY, neutral.car.y);
      if (neutral.car.glideGate) neutralMinSpeed = Math.min(neutralMinSpeed, neutral.car.speed);
      if (!neutral.car.glideGate) break;
    }

    const { car } = launchGate('japan-gates', 0, 34);
    const climbInput: DriveInput = { ...NEUTRAL, brake: 1 };
    let maxY = -Infinity;
    let maxPitch = -Infinity;
    let minAirSpeed = Infinity;
    let postPeakVy = 0;
    let peaked = false;

    for (let k = 0; k < 12 / DT; k++) {
      car.clearEvents();
      car.step(climbInput);
      expect(allFinite(car)).toBe(true);
      maxPitch = Math.max(maxPitch, car.pitch);
      if (car.y > maxY) {
        maxY = car.y;
      } else if (!peaked && k > Math.round(1.5 / DT)) {
        peaked = true;
        postPeakVy = car.vy;
      }
      if (car.glideGate) minAirSpeed = Math.min(minAirSpeed, car.speed);
      if (!car.glideGate) break;
    }

    expect(maxPitch).toBeGreaterThan(0.15); // nose up during climb
    expect(maxY).toBeGreaterThan(neutralMaxY + 4); // gains height vs neutral
    expect(maxY).toBeLessThan(70); // bounded; cannot climb indefinitely
    expect(minAirSpeed).toBeLessThan(neutralMinSpeed - 8); // bleeds airspeed into stall
    expect(postPeakVy).toBeLessThan(0); // stall bleed brings it back down
  });

  it('holding A past ~60 deg triggers roll-over, auto wing retract, and clean deterministic recovery without NaN or wall pinball', () => {
    const runOverbank = (steerDir: -1 | 1) => {
      const { car } = launchGate('japan-gates', 0, 34);
      let triggerStep = -1;
      let peakRoll = 0;
      let triggerEnd = 0;
      let triggerFolded = false;
      let touchdownStep = -1;
      let touchdownRoll = 0;
      let touchdownContacts = 0;
      let airImpacts = 0;

      for (let k = 0; k < 5 / DT; k++) {
        car.clearEvents();
        const wasGlide = !!car.glideGate;
        // Hold steer past 60 deg roll-over, then release to neutral for recovery check
        const input: DriveInput = triggerStep < 0 ? { ...NEUTRAL, steer: steerDir } : NEUTRAL;
        car.step(input);
        expect(allFinite(car)).toBe(true);
        if (Math.abs(car.roll) > Math.abs(peakRoll)) peakRoll = car.roll;

        if (wasGlide && !car.glideGate && triggerStep < 0) {
          triggerStep = k;
          triggerEnd = car.events.glideEnd;
          triggerFolded = car.events.folded;
        }
        if (triggerStep >= 0 && car.airborne && car.events.impact > 0.5) airImpacts++;
        if (triggerStep >= 0 && !car.airborne && touchdownStep < 0) {
          touchdownStep = k;
          touchdownRoll = car.roll;
          touchdownContacts = car.contacts;
        }
        if (touchdownStep >= 0 && k - touchdownStep >= Math.round(0.4 / DT)) break;
      }

      return {
        triggerStep,
        peakRoll,
        triggerEnd,
        triggerFolded,
        touchdownStep,
        touchdownRoll,
        touchdownContacts,
        airImpacts,
        wingDeploy: car.wingDeploy,
        airborne: car.airborne,
        roll: car.roll,
        groundRoll: car.groundRoll,
        x: car.x,
        y: car.y,
        z: car.z,
      };
    };

    const leftA = runOverbank(-1);
    const leftB = runOverbank(-1);
    const rightD = runOverbank(1);

    // Exact determinism
    expect(leftA).toEqual(leftB);

    // Holding A banks negative past ~60 deg, ends glide, retracts wing, lands cleanly wheels-down
    expect(leftA.triggerStep).toBeGreaterThan(0);
    expect(leftA.peakRoll).toBeLessThan(-OVERBANK_RAD);
    expect(leftA.triggerEnd).toBe(2);
    expect(leftA.triggerFolded).toBe(true); // the wing folded in the air, not a rough landing
    expect(leftA.wingDeploy).toBe(0);
    expect(leftA.touchdownStep).toBeGreaterThan(leftA.triggerStep);
    expect(leftA.touchdownContacts).toBeGreaterThan(0);
    expect(leftA.airborne).toBe(false);
    expect(Math.abs(leftA.touchdownRoll)).toBeLessThan(0.25);
    expect(Math.abs(leftA.roll - leftA.groundRoll)).toBeLessThan(0.15);
    expect(leftA.airImpacts).toBe(0);

    // Holding D banks positive past ~60 deg and recovers cleanly as well
    expect(rightD.triggerStep).toBeGreaterThan(0);
    expect(rightD.peakRoll).toBeGreaterThan(OVERBANK_RAD);
    expect(rightD.triggerEnd).toBe(2);
    expect(rightD.triggerFolded).toBe(true);
    expect(rightD.wingDeploy).toBe(0);
    expect(rightD.airborne).toBe(false);
    expect(rightD.airImpacts).toBe(0);
  });

  it('gentle steering banks and turns without triggering roll-over, and levels out on release', () => {
    const { car } = launchGate('japan-gates', 0, 34);
    const startHeading = car.heading;
    let maxBank = 0;
    for (let k = 0; k < Math.round(0.6 / DT); k++) {
      car.step({ ...NEUTRAL, steer: -0.4 });
      maxBank = Math.max(maxBank, Math.abs(car.roll));
      expect(car.glideGate).not.toBeNull();
    }
    const turnedHeading = car.heading;
    for (let k = 0; k < Math.round(1.0 / DT); k++) {
      car.step(NEUTRAL);
    }
    expect(maxBank).toBeGreaterThan(0.1);
    expect(maxBank).toBeLessThan(OVERBANK_RAD);
    expect(Math.abs(wrapAngle(turnedHeading - startHeading))).toBeGreaterThan(0.05);
    expect(Math.abs(car.roll)).toBeLessThan(0.05);
  });

  it('leaves ground driving unchanged when not airborne', () => {
    const track = new Track(ROUTES['japan-gates']());
    const car = new Vehicle(CAR_BY_ID.albatross, track);
    car.placeOnRoad(track.startIndex + 5, 0, 20);
    const drive: DriveInput = { throttle: 1, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

    for (let k = 0; k < 1.2 / DT; k++) {
      car.step(drive);
      expect(car.airborne).toBe(false);
      expect(car.glideGate).toBeNull();
      expect(car.wingDeploy).toBe(0);
      expect(car.flightPitch).toBe(0);
      expect(car.flightRoll).toBe(0);
    }
    expect(car.speed).toBeGreaterThan(30);
    expect(allFinite(car)).toBe(true);
  });
});
