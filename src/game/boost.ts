// Nitro and flight numbers: the nitro bar that drifting fills (BOOST, its code name), ramp flights,
// diving and climbing in the air, landing rewards and rings. Pure TypeScript (no three.js).

export const BOOST = {
  // filling (the owner's nitro rule, for every car): longer, faster and cleaner drifts fill it
  // faster. A second of drifting at a full slide and speed fills `fill` (× the car's boostFill), ×
  // cleanBonus once the car has gone cleanAfter s without a knock, × zoneBonus in a drift zone;
  // nothing fills it while it burns
  fill: 0.28,             // bar per second of full drift: about 3.5 s fills it
  driftAngle: [0.12, 0.48] as const, driftSpeed: [10, 38] as const,  // smoothstep ranges (rad, m/s)
  cleanAfter: 2, cleanBonus: 1.15, zoneBonus: 1.35,
  burn: 0.3,              // bar per second while it burns: a full bar lasts 3.3 s
  // the nitro's push while the bar burns (the owner's): full throttle, extra drive through the
  // tyres of power × nitroDrive / max(nitroDriveFloor, speed), a direct push of nitroPush m/s²
  // along the nose past the tyres (easing off above nitroTaperFrom m/s, by nitroTaper a m/s), and
  // the drag × nitroDrag. A car's boostThrust scales the drive and the push: the starter's
  // (nitroRef) is the owner's push exactly
  nitroDrive: 0.58, nitroDriveFloor: 8, nitroPush: 8.5, nitroTaperFrom: 55, nitroTaper: 0.012, nitroDrag: 0.82,
  nitroRef: 0.45,
  thrustFloor: 15,        // m/s: a landing's burst pushes power × boostThrust / max(15, speed), so
                          // a hairpin exit gets a firm kick, not an endless one
  minStart: 0.08,         // bar needed to start a boost
  landClean: 1.5,         // seconds of automatic burst after a clean landing
  landPerfect: 2.0,       // … after a perfect one
  perRing: 0.25,          // extra burst seconds per ring flown through on that flight
  ringKick: 3,            // m/s added at a ring (capped at FLIGHT.maxSpeed)
};

export const FLIGHT = {
  // (the flight controls themselves are the car's: Vehicle.glideStep. The throttle dives: the nose
  // goes down and the dive trades height for speed, up to 78 m/s. The brake climbs, bleeding speed
  // into a stall at 16 m/s. Steering banks the wing to turn; past 60° of bank the wing folds.)
  diveDepth: 22,          // gates: a dive goes at most 22 m below the line…
  diveClear: 2.85,        // …never within 2.85 m of the ground under the car (and 20 m ahead), nor
                          // of the landing's own height…
  gateDiveFloor: 3,       // …nor within 3 m of the ground or water across the corridor. Over the
  gateLandRoad: 60,       // landing road's last 60 m before the landing (from t 0.6) a dive comes
                          // down onto it from t 0.84; anywhere else it climbs back to the line
  climbHeight: 16,        // m: a climb goes at most 16 m above the line
  rampDiveVy: [4.5, 10] as const,  // ramps: sink at clamp(8 × height above the road, 4.5, …) m/s: a
  rampDiveFlare: 8,       // gentle touchdown near the road. While high it sinks at least 10 m/s,
  rampDiveFast: 0.6,      // 0.6 × the speed, or the line's own descent, whichever is fastest
  maxHeight: 12,          // m: a ramp flight never goes higher above the road
  rampFlare: [3, 15] as const,     // ramps: near the road a flight sinks at most 3 + 15 × its height m/s
  landFromGate: 0.6, landFromRamp: 0.15,  // the fraction of the line after which wheels may land
  rampMaxTime: 3.0,       // s: a ramp flight then lands or is rescued (a climb never slows it past that)
  maxSpeed: 75,           // m/s: the most a ring adds speed up to, or the lift-off speed if higher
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
