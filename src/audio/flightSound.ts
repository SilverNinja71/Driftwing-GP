// Nitro and flight sounds that ride on the main mix, synthesised live: the engine pushed harder
// while the nitro burns, the dive's rushing wind and the ring chime. (The nitro's own roar is
// AudioEngine's nitro bed, and its full-bar ping is AudioEngine's boostFull tone.) AudioEngine calls
// update() every frame and onEvent() for every race event.

import type { RaceEvent } from '../game/race';
import { clamp } from '../core/math';

/** What the sound reads from the followed car (a physics car or a car in a replay; AudioEngine's
 *  AudibleCar is one, so its type needs no change). */
export interface FlightCar {
  /** non-null while flying (a dive only counts then) */
  glideGate: unknown;
  boosting?: boolean;
  boost?: number;
  dive?: number;
}

/** How the engine and the glide wind should change this frame (factors, 1 = unchanged). */
export interface FlightMix {
  engineGain: number;
  enginePitch: number;
  windGain: number;
  windFreq: number;
}

const DB3 = Math.SQRT2; // +3 dB

export class FlightSound {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  /** 0..1: how far into a nitro burn or a landing's burst (attack 0.15 s, release 0.4 s) */
  private on = 0;
  private mix: FlightMix = { engineGain: 1, enginePitch: 1, windGain: 1, windFreq: 1 };

  /** Per frame: returns the engine's and the glide wind's factors. */
  update(ctx: AudioContext, out: AudioNode, car: FlightCar, dt: number, paused: boolean): FlightMix {
    this.ctx = ctx;
    this.out = out;
    const want = !paused && (car.boosting || (car.boost ?? 0) > 0) ? 1 : 0;
    this.on = clamp(this.on + (want > this.on ? dt / 0.15 : -dt / 0.4), 0, 1);
    const dive = paused || !car.glideGate ? 0 : car.dive ?? 0;
    const m = this.mix;
    m.engineGain = 1 + (DB3 - 1) * this.on;
    m.enginePitch = 1 + 0.04 * this.on;
    m.windGain = 1 + 0.3 * dive;
    m.windFreq = 1 + 0.4 * dive;
    return m;
  }

  /** The ring chime (C6, E6, G6), for the player's own rings. */
  onEvent(e: RaceEvent, player: string) {
    if (!this.ctx || !this.out) return;
    if (e.type === 'ring' && e.racer === player) [1046.5, 1318.5, 1568].forEach((f, k) => this.tone(f, 0.25, k * 0.06, 0.06));
  }

  private tone(freq: number, peak: number, at: number, length: number) {
    const ctx = this.ctx!, t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.005);
    g.gain.setTargetAtTime(0, t + length * 0.7, length * 0.4);
    o.connect(g).connect(this.out!);
    o.start(t);
    o.stop(t + length * 3);
  }
}
