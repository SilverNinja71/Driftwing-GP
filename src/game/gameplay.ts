// Shared gameplay numbers: each car's boost and wing trade-offs, and how the career tunes a rival.
// Package B (career) owns the values; Package A (spectacle) reads them.

/** A car's gameplay trade-offs. The starter car's values (NEUTRAL_TRAITS) are the balance point. */
export interface CarTraits {
  /** how fast drifting fills the boost bar (×) */
  boostFill: number;
  /** boost thrust, as a share of the engine's power */
  boostThrust: number;
  /** how far a ramp throws the car and how well the wing holds it up (×) */
  wingLift: number;
  /** how hard the wing turns and dives in the air (×) */
  wingSteer: number;
  /** short lines for the garage */
  pros: string[];
  cons: string[];
}

/** The balanced starter car: every player owns it, and time trials always use it. */
export const STARTER_CAR = 'albatross';

export const NEUTRAL_TRAITS: CarTraits = {
  boostFill: 1, boostThrust: 0.45, wingLift: 1, wingSteer: 1, pros: ['Balanced: no weak spot'], cons: [],
};

/** Each car's traits (a car missing here is neutral). */
export const CAR_TRAITS: Record<string, CarTraits> = {};

export function traitsFor(carId: string): CarTraits {
  return CAR_TRAITS[carId] ?? NEUTRAL_TRAITS;
}

/** How a rival races, set every step by tuneRival (src/game/rivalPace.ts) and obeyed by the race. */
export interface RivalTune {
  /** 0..1: how keenly it spends its boost (0 never) */
  boostWill: number;
  /** 0..1: the share of wing gates it takes when it may (0 never; ramps throw everyone) */
  airWill: number;
  /** leaves the player room, and takes the knock when they touch */
  fair: boolean;
  /** must not cross the line before the player: brakes to a stop HOLD_GAP m short of it */
  hold: boolean;
  /** a ceiling on its target speed (m/s) */
  speedCap: number;
}

export const DEFAULT_TUNE: RivalTune = { boostWill: 1, airWill: 1, fair: false, hold: false, speedCap: Infinity };

/** A held rival stands this far (m) before the line, braking at HOLD_DECEL (m/s²) to get there. */
export const HOLD_GAP = 25;
export const HOLD_DECEL = 4;
