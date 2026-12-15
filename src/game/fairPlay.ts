// Fair racing: a rival with tune.fair on leaves the player room instead of leaning on them.
// AIDriver.update calls this after its own traffic check. Package B owns this file.
//
// Around the player's car a fair rival closes in no faster than 0.5 m/s until it is clear to the side.
// It keeps to its racing line until it has closed in, then pulls out on a side with room where the
// player's line goes next, and keeps to it until it is past (or backs off and goes round the other
// side). It drops back rather than squeeze alongside, gets out of the way when it is held back near
// the line, pulls over to the roadside where it waits for the player (the podium guard), and never
// slows because the player is behind it (no brake tests). With the race's fair
// contact (the player's mass counts ×3 and their car isn't turned), it can't spin the player out.

import type { Vehicle } from '../car/physics';
import type { Track } from '../world/track';
import { clamp, lerp } from '../core/math';

export interface TrafficAdvice {
  /** lane target (m from its path; same sign as AIDriver's laneTarget, + = towards Track.rx) */
  lane: number;
  /** target speed (m/s) */
  vt: number;
}

/** What fairTraffic knows about a rival beyond its car, set each step by tuneRival. */
interface RivalMark {
  aggression: number;
  line: number;
  /** held back near the line (the podium guard): it makes room for a player close behind */
  held: boolean;
  /** about to wait for the player at the roadside (the podium guard): it moves over to the edge */
  park: boolean;
  /** the side a held rival is making room on (+1 towards rx, −1 away, 0 not yet chosen) */
  side: number;
  /** the side it is going round the player on (+1 towards rx, −1 away, 0 not passing) */
  pass: number;
  /** that side has no room left, and the other none it can reach yet */
  shut: boolean;
}

const marks = new WeakMap<Vehicle, RivalMark>();

/** tuneRival tells fairTraffic about the rival driving this car. */
export function markRival(car: Vehicle, aggression: number, line: number, held: boolean, park = false) {
  const m = marks.get(car);
  if (m) { m.aggression = aggression; m.line = line; m.held = held; m.park = park; }
  else marks.set(car, { aggression, line, held, park, side: 0, pass: 0, shut: false });
}

/** the player ahead in this lane: forward and sideways windows (m) */
const AHEAD_F = 22, AHEAD_R = 2.8;
/** close behind and not yet clear to the side: even a rival going round matches the player's speed (m) */
const TIGHT_F = 12, TIGHT_R = 3.0;
/** how hard (m/s²) a rival coming up behind the player is ready to brake: further back than TIGHT_F it
 *  closes in no faster than it could shed by then, so the player braking hard in front of it (for a
 *  bend, or the line) never has it arrive alongside still closing fast */
const CLOSE_BRAKE = 6;
/** the passing lane (m from the player); a pass is given up when the player is this far ahead or
 *  across (m); it crosses behind the player to the other side only from this far back (m) */
const PASS_LANE = 4.0, PASS_DROP = 30, PASS_WIDE = 8, CROSS_F = 8;
/** the least room (m, centre to centre) it goes round in, where the road leaves less than PASS_LANE */
const PASS_MIN = 3.2;
/** a pass is over when the player is this far behind (m); it pulls out from this far back (m) */
const PASS_DONE = 10, PASS_PULL = 14;
/** alongside: windows and the gap kept between the cars (m); how hard it pushes out when short of it */
const SIDE_F = 6, SIDE_R = 3.6, SIDE_GAP = 3.0, SIDE_PUSH = 3;
/** alongside and closer than this (m), it drops back */
const SIDE_MIN = 2.6;
/** a held rival with the player this close behind (m) moves to the edge */
const HELD_BEHIND = 40;
/** it picks the side away from where the player will be this far ahead (s) */
const HELD_LOOK = 0.8;

/** the player's line ahead: how far (m) it is checked for room, and how often (m) */
const LOOK = 60, LOOK_STEP = 12;

/** The least room (m, centre to centre) for a car's path on that side of the player over the next
 *  LOOK m, the player keeping their place on the line (dev, m off it). */
function roomAhead(t: Track, pi: number, dev: number, w: number, side: number) {
  let least = Infinity;
  for (let m = 0; m <= LOOK; m += LOOK_STEP) {
    const k = t.raceIdx(pi + Math.round(m / t.ds));
    const lim = t.halfW[k] - 1.6, lat = t.lineOff[k] * w + dev;
    least = Math.min(least, side > 0 ? lim - lat : lim + lat);
  }
  return least;
}

/** Adjust a fair rival's lane target and target speed around the player's car. */
export function fairTraffic(me: Vehicle, player: Vehicle | null, others: Vehicle[], lane: number, vt: number, out: TrafficAdvice): TrafficAdvice {
  void others;
  out.lane = lane;
  out.vt = vt;
  if (!player || player === me) return out;
  const mark = marks.get(me);
  if (mark?.park) {
    // pulling over to wait: to the edge it is nearer, kept until it moves on
    if (!mark.side) mark.side = me.lat >= 0 ? 1 : -1;
    const t = me.track, i = me.index;
    out.lane = mark.side * t.halfW[i] - t.lineOff[i] * lerp(0.55, 1, mark.line);
    return out;
  }
  const ox = player.x - me.x, oz = player.z - me.z;
  if (ox * ox + oz * oz > 60 * 60 || Math.abs(player.y - me.y) > 4) return out;
  const t = me.track, i = me.index, pi = player.index;
  // (another part of the route that passes close by)
  if (Math.abs(t.delta(i, pi)) * t.ds > 60) return out;
  // its lane is added to its racing line: where that line runs here, and where the player is
  const w = lerp(0.55, 1, mark?.line ?? 1);
  const base = t.lineOff[i] * w, baseP = t.lineOff[pi] * w;
  const f = ox * t.tx[i] + oz * t.tz[i]; // + = the player is ahead
  // across, each car measured from the racing line where it is: how far across the player will be when
  // this car gets there, both holding their lines (on a twisty road both swing from side to side, and
  // their positions across the road now say little)
  const r = player.lat - baseP - (me.lat - base); // + = the player is towards rx
  const halfW = t.halfW[pi];
  const away = r > 0 ? -1 : 1;

  // (a lane is set as the player's place on the line plus the gap, so the car's path runs beside the
  // player's all the way along, through the bends)
  const lim = halfW - 1.6;
  if (mark) {
    // going round: the side is picked once and kept until it is past (a lane that let go as soon as
    // it was clear of the player's lane would drift back behind them and never get by)
    if (mark.pass && (f < -PASS_DONE || f > PASS_DROP || Math.abs(r) > PASS_WIDE)) mark.pass = 0;
    const starts = !mark.pass && f > 0 && f < AHEAD_F && Math.abs(r) < AHEAD_R && mark.aggression > 0.3;
    if (starts || mark.pass) {
      const mine = mark.pass || away, pDev = player.lat - baseP;
      const roomMine = roomAhead(t, pi, pDev, w, mine), roomOther = roomAhead(t, pi, pDev, w, -mine);
      // its own side if there's room there (the player following the line ahead), else, from far
      // enough back, the other
      if (roomMine < PASS_MIN) mark.pass = f > CROSS_F && roomOther >= PASS_MIN ? -mine : starts ? 0 : mine;
      else mark.pass = mine;
      mark.shut = roomMine < PASS_MIN && mark.pass === mine;
    }
  }
  if (mark?.pass) {
    // further back it keeps to its racing line (a car off its line is slower through the bends) and
    // pulls out once it has closed in
    if (f < PASS_PULL) out.lane = clamp(player.lat + mark.pass * PASS_LANE, -lim, lim) - baseP;
    // crossing behind the player to the other side, no closing in on the way; the gap shut with no
    // way round, back off to where it can cross
    if (mark.shut && f > 0) out.vt = Math.min(out.vt, f < CROSS_F + 2 ? player.speed - 1 : player.speed + 0.5);
    else if (mark.pass !== away && f > 0 && f < PASS_PULL) out.vt = Math.min(out.vt, player.speed + 0.5);
  } else if (f > 0 && f < AHEAD_F && Math.abs(r) < AHEAD_R) out.vt = Math.min(out.vt, player.speed + 0.5);
  // not yet clear to the side: no closing in faster than 0.5 m/s by TIGHT_F, going round or not
  if (f > 0 && Math.abs(r) < TIGHT_R) out.vt = Math.min(out.vt, player.speed + 0.5 + Math.sqrt(2 * CLOSE_BRAKE * Math.max(0, f - TIGHT_F)));
  if (Math.abs(f) < SIDE_F && Math.abs(r) < SIDE_R) {
    // alongside: keep SIDE_GAP of road between the cars, aimed further out the closer they are (the
    // car follows its lane with a lag, and the road bends under both)
    const wide = player.lat + away * (SIDE_GAP + SIDE_PUSH * Math.max(0, SIDE_GAP - Math.abs(r)));
    const want = clamp(wide, -lim, lim) - baseP;
    out.lane = away < 0 ? Math.min(out.lane, want) : Math.max(out.lane, want);
    // too close, or no road left on its side, and not ahead of them: drop back rather than squeeze
    const squeezed = Math.abs(player.lat + away * SIDE_GAP) > lim;
    if (f > -1 && (Math.abs(r) < SIDE_MIN || squeezed)) out.vt = Math.min(out.vt, player.speed - 1);
  }
  if (mark?.held && f < 0 && f > -HELD_BEHIND) {
    // held back for the player, who is close behind: give them the racing line. The side is picked
    // once, away from where the player is heading, and kept (two cars swapping sides collide). Level
    // and straight on, it goes left: a driver lined up behind a car pulls out right (AIDriver).
    if (!mark.side) {
      const k = player.index;
      const drift = player.vx * t.rx[k] + player.vz * t.rz[k];
      mark.side = player.lat + drift * HELD_LOOK >= me.lat ? -1 : 1;
    }
    // aimed just past the edge (the path stops at it), so the car gets there quickly: it follows its
    // lane target with a lag of about a second
    out.lane = mark.side * t.halfW[i] - base;
  } else if (mark) mark.side = 0;
  return out;
}
