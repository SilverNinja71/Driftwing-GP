// The crowd: a murmur near the places people stand, and cheers at the start, the finish, wing
// gates and big flights. Synthesised; baked sponsor sounds take over where present.
// Package B owns this file.

import type { AudioEngine } from './audio';
import type { Track } from '../world/track';
import type { Race, RaceEvent } from '../game/race';

export class Crowd {
  readonly audio: AudioEngine;
  constructor(audio: AudioEngine) {
    this.audio = audio;
  }

  /** A new route: work out where the crowds stand. */
  setTrack(track: Track) {
    void track;
  }

  /** Every race event (after the engine's own sounds). */
  onEvent(e: RaceEvent, race: Race) {
    void e; void race;
  }

  /** Every frame: where the listener is, whether a race is running (not paused or rewinding), and
   *  the race (its state shows the countdown and the green light). */
  update(dt: number, x: number, z: number, live: boolean, race: Race) {
    void dt; void x; void z; void live; void race;
  }
}
