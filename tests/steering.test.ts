import { describe, it, expect } from 'vitest';
import { padSteer, playerAssists, type DriveInput } from '../src/core/input';
import { DT, Vehicle, type VehicleAssists } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { defaultSettings } from '../src/core/save';

// Steering sensitivity, keyboard and gamepad: at 1 both feel exactly as they always did, and more
// sensitivity steers more at either end of the range.

const track = new Track(ROUTES[Object.keys(ROUTES)[0]]());
const start = track.startIndex + 40;

/** the stick's curve before the sensitivity setting existed */
function oldCurve(ax: number) {
  if (Math.abs(ax) <= 0.12) return 0;
  const s = (Math.abs(ax) - 0.12) / (1 - 0.12);
  return Math.sign(ax) * s * s * 0.6 + Math.sign(ax) * s * 0.4;
}

/** The front wheels' angle after holding an input for a while from straight ahead at 25 m/s. */
function steerAfter(assists: VehicleAssists, input: Partial<DriveInput>, seconds: number) {
  const car = new Vehicle(CAR_BY_ID.albatross, track);
  car.placeOnRoad(start, 0, 25);
  car.assists = assists;
  const drive: DriveInput = { throttle: 0.3, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false, ...input };
  const out: number[] = [];
  for (let n = 0; n < Math.round(seconds / DT); n++) {
    car.step(drive);
    out.push(car.steer);
  }
  return out;
}

const assistsAt = (keys: number, pad: number) => playerAssists({ ...defaultSettings(), steerSensitivity: keys, padSteerSensitivity: pad });

describe('steering sensitivity', () => {
  it('at 1 the stick curve is exactly the old one', () => {
    for (let ax = -1; ax <= 1.0001; ax += 0.01) expect(padSteer(ax, 1)).toBe(oldCurve(ax));
  });

  it('at 1 the keyboard and the stick steer exactly as before', () => {
    const before: VehicleAssists = { tcs: true, stability: true, steerSensitivity: 1 };
    const now = assistsAt(1, 1);
    expect(now.steerRate).toBe(1);
    expect(steerAfter(now, { steer: 1 }, 1)).toEqual(steerAfter(before, { steer: 1 }, 1));
    expect(steerAfter(now, { steer: padSteer(0.5, 1), analogSteer: true }, 1)).toEqual(steerAfter(before, { steer: oldCurve(0.5), analogSteer: true }, 1));
  });

  it('more keyboard sensitivity turns the wheels sooner and further, at both ends of the range', () => {
    const at = (sens: number) => steerAfter(assistsAt(sens, 1), { steer: 1 }, 1.5);
    const low = at(0.5), mid = at(1), high = at(1.5);
    const early = Math.round(0.12 / DT);
    expect(low[early]).toBeLessThan(mid[early]);
    expect(high[early]).toBeGreaterThan(mid[early]);
    expect(low.at(-1)!).toBeLessThan(mid.at(-1)!);
    expect(high.at(-1)!).toBeGreaterThan(mid.at(-1)!);
  });

  it('the keyboard setting leaves the stick alone, and the stick setting the keyboard', () => {
    expect(steerAfter(assistsAt(1.5, 1), { steer: padSteer(0.5, 1), analogSteer: true }, 1)).toEqual(steerAfter(assistsAt(1, 1), { steer: padSteer(0.5, 1), analogSteer: true }, 1));
    expect(steerAfter(assistsAt(1, 1.5), { steer: 1 }, 1)).toEqual(steerAfter(assistsAt(1, 1), { steer: 1 }, 1));
  });

  it('more gamepad sensitivity steers more for the same stick, at both ends of the range', () => {
    for (const ax of [0.3, 0.6]) {
      expect(padSteer(ax, 0.5)).toBeLessThan(padSteer(ax, 1));
      expect(padSteer(ax, 1.5)).toBeGreaterThan(padSteer(ax, 1));
      const at = (sens: number) => steerAfter(assistsAt(1, sens), { steer: padSteer(ax, sens), analogSteer: true }, 1).at(-1)!;
      expect(at(0.5), `stick ${ax}`).toBeLessThan(at(1));
      expect(at(1.5), `stick ${ax}`).toBeGreaterThan(at(1));
    }
    // full lock stays full lock, and the dead zone stays dead
    for (const sens of [0.5, 1, 1.5]) {
      expect(padSteer(1, sens)).toBeCloseTo(1, 12);
      expect(padSteer(-0.1, sens)).toBe(0);
    }
  });
});
