// Boost and flight numbers: the boost bar that drifting fills, ramp flights, steering and
// diving in the air, landing rewards and rings. Pure TypeScript (no three.js).

export const BOOST = {
  fill: 0.2,              // bar per second of full drift (× the car's boostFill): 5 s fills it
  driftAngle: [0.15, 0.40] as const, driftSpeed: [12, 26] as const,  // smoothstep ranges (rad, m/s)
  burn: 0.4,              // bar per second while boosting: a full bar lasts 2.5 s
  thrustFloor: 15,        // m/s: the boost's push is power × boostThrust / max(15, speed), so a
                          // standing start or a hairpin exit gets a firm kick, not an endless one
  minStart: 0.1,          // bar needed to start a boost
  landClean: 1.5,         // seconds of automatic burst after a clean landing
  landPerfect: 2.0,       // … after a perfect one
  perRing: 0.25,          // extra burst seconds per ring flown through on that flight
  ringKick: 3,            // m/s added at a ring (capped at FLIGHT.maxSpeed)
};

export const FLIGHT = {
  steer: 0.30,            // heading lean per unit of steer (× wingSteer)
  correct: 0.05, correctMax: 0.4,  // pull back to the line: lateral × 0.05, clamped ±0.4 rad.
                          // Full steer balances 0.30 / 0.05 = 6 m off the line (FLY.gateLean)
  diveBrake: 0.3,         // brake input that dives
  diveIn: 0.35, diveOut: 0.5,      // s to ease a dive in and out
  diveAccel: 3, diveExtra: 8,      // m/s² forward while diving, up to the flight's starting speed + 8
  gateDiveFrom: 0.35,     // gates: a dive starts at this fraction of the line or later
  gateDiveDepth: 6,       // gates: at most 6 m below the line…
  gateDiveFloor: 3,       // …and never closer than 3 m to the ground or water, except over the
  gateLandRoad: 60,       // landing road's last 60 m before the landing (from t 0.6): there it
                          // comes down like a ramp dive and lands sooner
  rampDiveFrom: 0.25,     // ramps: a dive starts here or later
  rampDiveVy: [4.5, 10] as const,  // ramps: sink at clamp(8 × height above the road, 4.5, …) m/s: a
  rampDiveFlare: 8,       // gentle touchdown near the road. While high it sinks at least 10 m/s,
  rampDiveFast: 0.6,      // 0.6 × the speed, or the line's own descent, whichever is fastest
  maxHeight: 12,          // m: a ramp flight never goes higher above the road
  rampFlare: [3, 15] as const,     // ramps: near the road a flight sinks at most 3 + 15 × its height m/s
  landFromGate: 0.6, landFromRamp: 0.15,  // the fraction of the line after which wheels may land
  rampMaxTime: 3.0,       // s: a ramp flight then lands or is rescued
  maxSpeed: 75,           // m/s: the most a flight adds speed up to (dives, rings), or the lift-off speed if higher
};

/** Snapshot index of a race's own flight lines (ramp flights): Vehicle.glideGateIndex is
 *  FLIGHT_LINE + its place in Race.flights, where a wing gate's is its place in Track.gates. */
export const FLIGHT_LINE = 1000;

/** A repeatable roll in [0, 1) from whole numbers (a racer, a gate, a lap…): the same race rolls
 *  the same every time, and Math.random is left alone. */
export function roll(...keys: number[]): number {
  let h = 0x9e3779b9;
  for (const k of keys) {
    h = Math.imul(h ^ (k | 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return (h >>> 0) / 4294967296;
}
