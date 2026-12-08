// Fair racing: a rival with tune.fair on leaves the player room instead of leaning on them.
// AIDriver.update calls this after its own traffic check. Package B owns this file.

import type { Vehicle } from '../car/physics';

export interface TrafficAdvice {
  /** lane target (m from its path; same sign as AIDriver's laneTarget, + = towards Track.rx) */
  lane: number;
  /** target speed (m/s) */
  vt: number;
}

/** Adjust a fair rival's lane target and target speed around the player's car. */
export function fairTraffic(me: Vehicle, player: Vehicle | null, others: Vehicle[], lane: number, vt: number, out: TrafficAdvice): TrafficAdvice {
  void me; void player; void others;
  out.lane = lane;
  out.vt = vt;
  return out;
}
