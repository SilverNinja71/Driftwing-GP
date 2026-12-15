// The crowd: a murmur near the places people stand, and cheers at the start, the finish, wing
// gates and big flights. Synthesised; baked sponsor sounds take over where present.
// Package B owns this file.
//
// Crowds stand at the start and finish lines, at every wing gate's lip and every ramp, and
// wherever a route puts one of its own (RouteDef.crowds). How loud one is falls off with the
// listener's distance (the car the camera follows). Cheers ring out where something happens, as
// loud as the listener is close to it; at most three at once, and a rival's cheer hard on the
// last one's heels only lifts that one.

import type { AudioEngine } from './audio';
import type { Track } from '../world/track';
import type { Race, RaceEvent } from '../game/race';
import { routePlacements } from '../world/placements';
import { raceWon } from '../game/demo';
import { clamp, smoothstep } from '../core/math';

/** A crowd: where it stands and how many (a weight; its loudness never passes 1). */
export interface CrowdSpot { x: number; z: number; size: number }

export type CheerKind = 'start' | 'gate' | 'flight' | 'landing' | 'win' | 'finish';

/** Each moment's cheer, before the listener's distance: the green light, a car launching from a
 *  wing gate, a big flight landing (any car), the player's clean landing, the player winning the
 *  event, and finishing without the win. */
export const CHEER_LEVEL: Record<CheerKind, number> = { start: 0.8, gate: 0.6, flight: 0.7, landing: 0.5, win: 1, finish: 0.6 };

/** Baked one-shots that replace the synthesised cheer (the win's is played by AudioEngine). */
export const CHEER_BAKED: Partial<Record<CheerKind, string>> = {
  start: 'sfx_crowd_start', gate: 'sfx_crowd_gate', flight: 'sfx_crowd_flight', win: 'sfx_crowd_win',
};

/** The automatic crowds' sizes. */
export const SPOT_SIZE = { line: 1, gate: 0.8, ramp: 0.7 } as const;
/** Heard in full within NEAR m, not at all past FAR m. */
export const NEAR = 30, FAR = 220;
/** A big flight: this long in the air (s) or this far (m). */
export const BIG_AIR = 1.8, BIG_DIST = 70;
/** At most this many cheers at once; a rival's cheer this soon (s) after the last only lifts it. */
export const MAX_CHEERS = 3, MERGE_S = 1.5;
/** A synthesised cheer's length (s): the swell's attack and release, and a little tail. */
const CHEER_S = 3.1;
/** the murmur's loudness at a crowd's full level, and paused or in a menu */
const MURMUR = 0.25, HUSH = 0.45;
/** overall loudness of the synthesised cheers on the effects bus */
const CHEER_GAIN = 0.55;
/** a cheer quieter than this isn't worth playing */
const INAUDIBLE = 0.03;

/** How loud a crowd of this size sounds from d metres away (0..1). */
export function falloff(d: number, size = 1) {
  return Math.min(1, smoothstep(FAR, NEAR, d) * size);
}

/** Where a route's crowds stand: the start and finish lines, every wing gate's lip and every ramp
 *  (but one marked `crowd: false`, where nobody could stand), then the route's own (`s` by the road
 *  on one side or both, or a world spot). */
export function crowdSpots(track: Track): CrowdSpot[] {
  const spots: CrowdSpot[] = [];
  const atSample = (i: number, size: number, side = 0) => {
    const k = track.idx(i), off = side ? side * (track.halfW[k] + 5) : 0;
    spots.push({ x: track.x[k] + track.rx[k] * off, z: track.z[k] + track.rz[k] * off, size });
  };
  atSample(track.startIndex, SPOT_SIZE.line);
  if (!track.closed) atSample(track.finishIndex, SPOT_SIZE.line);
  for (const g of track.gates) spots.push({ x: g.start[0], z: g.start[2], size: SPOT_SIZE.gate });
  const pl = routePlacements(track.def);
  for (const r of pl.ramps) if (r.crowd !== false) atSample(Math.round(r.s / track.ds), SPOT_SIZE.ramp);
  for (const c of pl.crowds) {
    const size = clamp(c.size ?? 1, 0.5, 3);
    if (c.x !== undefined && c.z !== undefined) spots.push({ x: c.x, z: c.z, size });
    else if (c.s !== undefined) atSample(Math.round(c.s / track.ds), size, c.side ?? 0);
  }
  return spots;
}

/** The loudest crowd heard from (x, z), 0..1. */
export function crowdLevel(spots: readonly CrowdSpot[], x: number, z: number) {
  let best = 0;
  for (const s of spots) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < FAR) best = Math.max(best, falloff(d, s.size));
  }
  return Math.min(1, best);
}

export interface CheerSpec { kind: CheerKind; level: number; x: number; z: number; racer: string }

/** The player's own flight from the older events, for a race that reports no 'launch' or 'land':
 *  a glide from a wing gate, and a clean landing. */
export function glideCheer(e: RaceEvent, race: Race): CheerSpec | null {
  const p = race.player.car;
  if (e.type === 'glideStart') return { kind: 'gate', level: CHEER_LEVEL.gate, x: p.x, z: p.z, racer: 'player' };
  if (e.type === 'glideEnd' && e.clean && !e.rescued) return { kind: 'landing', level: CHEER_LEVEL.landing, x: p.x, z: p.z, racer: 'player' };
  return null;
}

/** The cheer a race event earns, if any, and where it happens. */
export function cheerFor(e: RaceEvent, race: Race): CheerSpec | null {
  const at = (racer: string, kind: CheerKind): CheerSpec | null => {
    const r = racer === 'player' ? race.player : race.racers.find((o) => o.id === racer);
    return r ? { kind, level: CHEER_LEVEL[kind], x: r.car.x, z: r.car.z, racer: r === race.player ? 'player' : r.id } : null;
  };
  switch (e.type) {
    case 'launch':
      return e.via === 'gate' ? at(e.racer, 'gate') : null;
    case 'land':
      if (e.rescued) return null;
      if (e.air >= BIG_AIR || e.dist >= BIG_DIST) return at(e.racer, 'flight');
      return e.racer === 'player' && e.clean ? at('player', 'landing') : null;
    case 'finish':
      // the event won (P1, the sun beaten or Gold), or finished without it
      return at('player', raceWon(race) ? 'win' : 'finish');
    default:
      return null;
  }
}

/** A cheer under way: its level after the listener's distance, and its sound (none without audio,
 *  or when a baked one-shot plays it). */
export interface Cheer {
  kind: CheerKind;
  racer: string;
  level: number;
  start: number;
  end: number;
  out: GainNode | null;
  sources: AudioScheduledSourceNode[];
}

interface Murmur { out: GainNode; src: AudioBufferSourceNode; lfo: OscillatorNode }

export class Crowd {
  readonly audio: AudioEngine;
  /** the loudest crowd near the listener this frame (0..1); main.ts's crowdNear returns it */
  level = 0;
  private spots: CrowdSpot[] = [];
  /** cheers under way, oldest first */
  readonly cheers: Cheer[] = [];
  /** the crowd's own clock (s), so the rules above run without audio too */
  private time = 0;
  private lx = 0;
  private lz = 0;
  private race: Race | null = null;
  private lastState = '';
  private murmur: Murmur | null = null;
  /** the race reports every car's flights ('launch' and 'land'), so the player's older glide
   *  events don't cheer as well */
  private flights = false;

  constructor(audio: AudioEngine) {
    this.audio = audio;
  }

  /** A new route: work out where the crowds stand. */
  setTrack(track: Track) {
    this.spots = crowdSpots(track);
    this.stopAll();
    this.race = null;
  }

  get spotList(): readonly CrowdSpot[] {
    return this.spots;
  }

  /** How loud the crowds are from (x, z); remembered as this frame's level. */
  near(x: number, z: number) {
    this.level = crowdLevel(this.spots, x, z);
    return this.level;
  }

  /** Every race event (after the engine's own sounds). */
  onEvent(e: RaceEvent, race: Race) {
    if (race !== this.race) this.adopt(race);
    if (e.type === 'launch' || e.type === 'land') this.flights = true;
    const spec = cheerFor(e, race) ?? (this.flights ? null : glideCheer(e, race));
    if (spec) this.cheer(spec);
  }

  /** Every frame: where the listener is, whether a race is running (not paused or rewinding), and
   *  the race (its state shows the countdown and the green light). */
  update(dt: number, x: number, z: number, live: boolean, race: Race) {
    this.time += dt;
    this.lx = x;
    this.lz = z;
    this.near(x, z);
    if (race !== this.race) this.adopt(race);
    else if (this.lastState !== race.state) {
      if (this.lastState === 'countdown' && race.state === 'racing' && live) {
        const t = race.track, i = t.startIndex;
        this.cheer({ kind: 'start', level: CHEER_LEVEL.start, x: t.x[i], z: t.z[i], racer: '' });
      }
      this.lastState = race.state;
    }
    // cheers that have rung out
    for (let k = this.cheers.length - 1; k >= 0; k--) if (this.cheers[k].end <= this.time) this.cheers.splice(k, 1);
    this.updateMurmur(live);
  }

  /** A restart, another race or a replay's: what was cheering stops. */
  private adopt(race: Race) {
    this.stopAll();
    this.race = race;
    this.lastState = race.state;
    this.flights = false;
  }

  /** Start a cheer where it happens, as loud as the listener is close to it. */
  cheer(spec: CheerSpec) {
    const level = spec.level * falloff(Math.hypot(spec.x - this.lx, spec.z - this.lz));
    if (level < INAUDIBLE) return;
    const last = this.cheers[this.cheers.length - 1];
    // a rival's close on the last one's heels, or the same moment told twice (a glide and its
    // launch): the crowd just gets louder
    const again = last && last.racer === spec.racer && last.kind === spec.kind;
    if ((spec.racer !== 'player' || again) && last && this.time - last.start < MERGE_S) {
      if (level > last.level) {
        last.level = level;
        if (last.out && this.audio.ctx) last.out.gain.setTargetAtTime(level * CHEER_GAIN, this.audio.ctx.currentTime, 0.08);
      }
      return;
    }
    if (this.cheers.length >= MAX_CHEERS) {
      // full: a rival's cheer waits for room, the player's takes the oldest's place
      if (spec.racer !== 'player') return;
      this.stop(this.cheers.shift()!);
    }
    const c: Cheer = { kind: spec.kind, racer: spec.racer, level, start: this.time, end: this.time + CHEER_S, out: null, sources: [] };
    this.cheers.push(c);
    this.sound(c);
  }

  /** Stop every cheer. */
  stopAll() {
    for (const c of this.cheers) this.stop(c);
    this.cheers.length = 0;
  }

  // ---------- sound ----------

  private sound(c: Cheer) {
    const a = this.audio, ctx = a.ctx, bus = a.sfxBus, noise = a.noise;
    if (!a.ready || !ctx || !bus || !noise) return;
    const baked = CHEER_BAKED[c.kind];
    if (baked && c.kind === 'win') {
      // AudioEngine plays the baked win cheer itself
      if (a.isBaked(baked)) return;
    } else if (baked && a.playShot(baked, c.level * 0.6)) return;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = c.level * CHEER_GAIN;
    out.connect(bus);
    c.out = out;
    this.swell(c, ctx, noise, t);
    // whistles: two to four, more for the bigger moments
    const whistles = 2 + Math.round(clamp((CHEER_LEVEL[c.kind] - 0.5) * 4, 0, 2) * Math.random());
    for (let k = 0; k < whistles; k++) this.whistle(c, ctx, t + 0.1 + Math.random() * 0.8);
    if (c.kind === 'start') this.claps(c, ctx, noise, t);
    if (c.kind === 'win' || c.kind === 'flight') this.horn(c, ctx, t + 0.15);
  }

  /** The cheer itself: noise through a voice's formants, up in a quarter second, down over 2.5. */
  private swell(c: Cheer, ctx: AudioContext, noise: AudioBuffer, t: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(1, t + 0.25);
    env.gain.setTargetAtTime(0, t + 0.35, 2.5 / 4);
    for (const [f, g] of [[500, 0.9], [1100, 0.6], [2400, 0.3]] as const) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.2;
      // voices rise into the cheer
      bp.frequency.setValueAtTime(f * 0.85, t);
      bp.frequency.linearRampToValueAtTime(f, t + 0.4);
      const level = ctx.createGain();
      level.gain.value = g;
      src.connect(bp).connect(level).connect(env);
    }
    env.connect(c.out!);
    src.start(t, Math.random() * 1.5);
    src.stop(t + CHEER_S);
    c.sources.push(src);
  }

  /** A whistle from the crowd: a high sine that glides, up or up and down. */
  private whistle(c: Cheer, ctx: AudioContext, t: number) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    const f = 2200 + Math.random() * 1000, long = 0.25 + Math.random() * 0.3;
    o.frequency.setValueAtTime(f * 0.9, t);
    o.frequency.linearRampToValueAtTime(f * 1.15, t + long * 0.4);
    if (Math.random() < 0.5) o.frequency.linearRampToValueAtTime(f * 0.85, t + long);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.04, t + 0.03);
    g.gain.setTargetAtTime(0, t + long * 0.8, 0.05);
    o.connect(g).connect(c.out!);
    o.start(t);
    o.stop(t + long + 0.3);
    c.sources.push(o);
  }

  /** The green light's applause: claps at eight to twelve a second for a second and a half. */
  private claps(c: Cheer, ctx: AudioContext, noise: AudioBuffer, t: number) {
    let at = 0.05;
    while (at < 1.6) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400 + Math.random() * 1200;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      const s = t + at;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.35 + Math.random() * 0.2, s + 0.002);
      g.gain.setTargetAtTime(0, s + 0.004, 0.012);
      src.connect(bp).connect(g).connect(c.out!);
      src.start(s, Math.random() * 1.8);
      src.stop(s + 0.08);
      c.sources.push(src);
      at += 1 / (8 + Math.random() * 4);
    }
  }

  /** An air horn: two sawtooths a fourth apart, six tenths of a second. */
  private horn(c: Cheer, ctx: AudioContext, t: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.03);
    g.gain.setValueAtTime(0.09, t + 0.52);
    g.gain.linearRampToValueAtTime(0, t + 0.6);
    lp.connect(g).connect(c.out!);
    for (const f of [233, 311]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(lp);
      o.start(t);
      o.stop(t + 0.62);
      c.sources.push(o);
    }
  }

  private stop(c: Cheer) {
    const ctx = this.audio.ctx;
    if (!ctx || !c.out) return;
    const t = ctx.currentTime;
    c.out.gain.cancelScheduledValues(t);
    c.out.gain.setTargetAtTime(0, t, 0.05);
    for (const s of c.sources) { try { s.stop(t + 0.3); } catch { /* already stopped */ } }
    c.sources.length = 0;
  }

  /** The murmur near a crowd, when no baked crowd bed plays it: pink noise through the formants
   *  of voices, slowly breathing. Quieter while paused or in a menu. */
  private updateMurmur(live: boolean) {
    const a = this.audio, ctx = a.ctx;
    if (!a.ready || !ctx || a.isBaked('amb_crowd')) {
      if (this.murmur && ctx) this.murmur.out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      return;
    }
    this.murmur ??= this.makeMurmur(ctx);
    if (!this.murmur) return;
    this.murmur.out.gain.setTargetAtTime(this.level * MURMUR * (live ? 1 : HUSH), ctx.currentTime, 0.4);
  }

  private makeMurmur(ctx: AudioContext): Murmur | null {
    const bus = this.audio.sfxBus, noise = this.audio.noise;
    if (!bus || !noise) return null;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const breath = ctx.createGain();
    breath.gain.value = 0.8;
    // a slow swell in the chatter
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const depth = ctx.createGain();
    depth.gain.value = 0.25;
    lfo.connect(depth).connect(breath.gain);
    for (const [f, g] of [[500, 0.8], [1100, 0.5], [2400, 0.2]] as const) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 1.6;
      const level = ctx.createGain();
      level.gain.value = g;
      src.connect(bp).connect(level).connect(breath);
    }
    const out = ctx.createGain();
    out.gain.value = 0;
    breath.connect(out).connect(bus);
    src.start();
    lfo.start();
    return { out, src, lfo };
  }
}
