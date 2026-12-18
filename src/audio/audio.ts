// All game audio, synthesised live with the Web Audio API (no sample files needed for
// the first frame): a layered engine per car, turbo, backfires, tyres, wind, surfaces,
// impacts, countdown beeps and the Driftwing whoosh. Baked voice lines and music, when
// present in the build, play through their own buses. Nothing starts before the first
// click, and a limiter sits on the master bus.

import * as THREE from 'three';
import type { Vehicle } from '../car/physics';

/** What the sound needs from a car: a physics car, or a car in a replay. */
export type AudibleCar = Pick<Vehicle, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'speed' | 'rpm' | 'throttle' | 'frozen' | 'def' | 'wetness' | 'surface'> & {
  glideGate: unknown;
  /** the nitro bar burning, and a landing's burst still running (s): the nitro's roar */
  boosting?: boolean;
  boost?: number;
  /** 0..1, how steeply a flight dives (the dive's wind) */
  dive?: number;
  events: Pick<Vehicle['events'], 'shift' | 'backfire' | 'scrape'>;
  wheels: Pick<Vehicle['wheels'][number], 'contact' | 'surface' | 'slip'>[];
};
import type { CarDef } from '../car/carDefs';
import type { RaceEvent } from '../game/race';
import { clamp, smoothstep } from '../core/math';
import { assetUrl, loadAssetIndexes } from '../core/assets';
import { CITIES } from '../cities';
import { FlightSound } from './flightSound';

export interface Volumes { master: number; music: number; sfx: number; voice: number }

/** What the baked ambience and music should be doing this frame (see setScene). */
export interface Scene {
  music: 'off' | 'title' | 'race' | 'results';
  /** sine of the sun's elevation: picks the day, dusk or night race track and the night bed */
  sun: number;
  place: string;
  rain: number;
  /** 0..1, near the start and finish */
  crowd: number;
  gliding: boolean;
  paused: boolean;
}

// ElevenLabs files made ahead of time (scripts/gen-sfx.ts, gen-music.ts). Beds and music
// stream through media elements, so long files never sit decoded in memory. Each place a city
// names has its own bed, amb_<place>.
const PLACES = [...new Set(CITIES.flatMap((c) => c.audio.places))];
const STREAMS = [...PLACES.map((p) => `amb_${p}`), 'amb_night', 'amb_rain', 'amb_crowd', 'amb_glide',
  'music_title', 'music_race_day', 'music_race_dusk', 'music_race_night', 'music_results'];
const RACE_MUSIC = ['music_race_day', 'music_race_dusk', 'music_race_night'];
const SHOTS = ['sfx_wing_deploy', 'sfx_glide_land', 'sfx_gate_ready', 'sfx_crowd_win', 'sfx_shutter', 'sfx_crowd_start', 'sfx_crowd_gate', 'sfx_crowd_flight'];

interface Stream { el: HTMLAudioElement; gain: GainNode; target: number; playing: boolean; quietAt: number }

const SOUND_SPEED = 343;

function makeNoise(ctx: AudioContext, seconds = 2) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < d.length; i++) {
    // slightly pink noise: softer top end than white
    const w = Math.random() * 2 - 1;
    b = 0.86 * b + 0.14 * w;
    d[i] = (w * 0.45 + b * 1.4) * 0.8;
  }
  return buf;
}

function softClip(amount: number) {
  const n = 1024, curve = new Float32Array(n);
  const k = amount * 30 + 1;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return curve;
}

/** Harmonic recipe for one engine layer: amplitude per harmonic of the firing frequency. */
function engineWave(ctx: AudioContext, tilt: number, odd: number, harmonics = 40) {
  const real = new Float32Array(harmonics + 1), imag = new Float32Array(harmonics + 1);
  for (let h = 1; h <= harmonics; h++) {
    const a = Math.pow(h, -tilt) * (h % 2 ? 1 : 1 - odd) * (0.75 + 0.25 * Math.sin(h * 1.7));
    imag[h] = a;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

interface Layer { filter: BiquadFilterNode; gain: GainNode; centre: number }

/** One car's engine: oscillators at the firing frequency and below, combustion pulses
 *  gating noise, three timbre layers crossfaded by rpm, throttle drive and turbo. */
class EngineVoice {
  readonly out: GainNode;
  private oscs: OscillatorNode[] = [];
  private main: OscillatorNode;
  private sub: OscillatorNode;
  private pulse: OscillatorNode;
  private noise: AudioBufferSourceNode;
  private pulseGain: GainNode;
  private gritGain: GainNode;
  private toneGain: GainNode;
  private subGain: GainNode;
  private drive: WaveShaperNode;
  private layers: Layer[] = [];
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private cylinders = 4;
  private spool = 0;
  private lastThrottle = 0;
  turbo = false;

  constructor(private ctx: AudioContext, noiseBuf: AudioBuffer, def: CarDef, dest: AudioNode, private quiet = false) {
    const c = ctx;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    const ch = def.sound.character; // 0 smooth .. 1 raspy
    this.cylinders = def.sound.cylinders;
    this.turbo = def.sound.turbo;
    // tonal core
    this.main = c.createOscillator();
    this.main.setPeriodicWave(engineWave(c, 1.25 - ch * 0.45, 0.25 + ch * 0.3));
    this.sub = c.createOscillator();
    this.sub.setPeriodicWave(engineWave(c, 1.6, 0.1, 16));
    this.toneGain = c.createGain();
    this.toneGain.gain.value = 0.55;
    this.subGain = c.createGain();
    this.subGain.gain.value = this.cylinders <= 4 ? 0.18 : 0.42; // V8 lope
    this.main.connect(this.toneGain);
    this.sub.connect(this.subGain);
    // combustion pulses gate a noise source: the grit of a real engine
    this.noise = c.createBufferSource();
    this.noise.buffer = noiseBuf;
    this.noise.loop = true;
    this.pulseGain = c.createGain();
    this.pulseGain.gain.value = 0;
    this.pulse = c.createOscillator();
    this.pulse.type = 'square';
    const pulseDepth = c.createGain();
    pulseDepth.gain.value = 0.5;
    this.pulse.connect(pulseDepth).connect(this.pulseGain.gain);
    this.noise.connect(this.pulseGain);
    const gritBand = c.createBiquadFilter();
    gritBand.type = 'bandpass';
    gritBand.frequency.value = 900;
    gritBand.Q.value = 0.7;
    this.gritGain = c.createGain();
    this.gritGain.gain.value = 0.25 + ch * 0.35;
    this.pulseGain.connect(gritBand).connect(this.gritGain);
    // drive (distortion) then three layers: low rumble, mid bark, high scream
    this.drive = c.createWaveShaper();
    this.drive.curve = softClip(0.25 + ch * 0.4);
    this.drive.oversample = quiet ? 'none' : '2x';
    this.toneGain.connect(this.drive);
    this.subGain.connect(this.drive);
    this.gritGain.connect(this.drive);
    const centres = [380, 1100, 2600];
    for (const centre of centres) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = centre;
      f.Q.value = 1.4;
      const g = c.createGain();
      g.gain.value = 0;
      this.drive.connect(f).connect(g).connect(this.out);
      this.layers.push({ filter: f, gain: g, centre });
    }
    if (this.turbo && !quiet) {
      this.turboOsc = c.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboGain = c.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(this.turboGain).connect(this.out);
      this.oscs.push(this.turboOsc);
    }
    this.oscs.push(this.main, this.sub, this.pulse);
    const t = c.currentTime;
    for (const o of this.oscs) o.start(t);
    this.noise.start(t, Math.random() * 1.5);
  }

  /** rpmFrac 0..1 of redline; throttle 0..1; level overall gain; pitch Doppler factor. */
  set(rpm: number, rpmFrac: number, throttle: number, level: number, pitch = 1, dt = 1 / 60) {
    const c = this.ctx, t = c.currentTime, k = 0.035;
    const fire = Math.max(8, (rpm / 60) * (this.cylinders / 2)) * pitch;
    this.main.frequency.setTargetAtTime(fire, t, k);
    this.sub.frequency.setTargetAtTime(fire * 0.5, t, k);
    this.pulse.frequency.setTargetAtTime(fire, t, k);
    // layers: equal-power crossfade across the rev range
    const x = clamp(rpmFrac, 0, 1) * 2; // 0 low, 1 mid, 2 high
    const on = 0.45 + 0.55 * throttle;
    for (let i = 0; i < 3; i++) {
      const L = this.layers[i];
      const w = Math.cos(clamp(Math.abs(x - i), 0, 1) * Math.PI / 2);
      const bright = L.centre * (0.65 + 0.7 * throttle) * (0.8 + rpmFrac * 0.6);
      L.filter.frequency.setTargetAtTime(Math.min(9000, bright), t, k);
      L.gain.gain.setTargetAtTime(w * on * (i === 2 ? 0.8 : 1), t, k);
    }
    this.gritGain.gain.setTargetAtTime((0.2 + 0.5 * throttle) * (0.6 + rpmFrac * 0.4), t, k);
    this.out.gain.setTargetAtTime(level * (0.55 + 0.45 * throttle), t, 0.05);
    // turbo whistle follows a lagging spool
    if (this.turboOsc && this.turboGain) {
      const want = throttle * smoothstep(0.35, 0.8, rpmFrac);
      this.spool += (want - this.spool) * Math.min(1, dt * (want > this.spool ? 1.6 : 4));
      this.turboOsc.frequency.setTargetAtTime(1800 + this.spool * 4200, t, 0.05);
      this.turboGain.gain.setTargetAtTime(this.spool * 0.045 * level, t, 0.05);
    }
    const lifted = this.lastThrottle > 0.6 && throttle < 0.15;
    this.lastThrottle = throttle;
    return lifted ? this.spool : -1;
  }

  /** Gear change: a short torque cut. */
  shiftCut(level: number) {
    const g = this.out.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(level * 0.35, t);
    g.setTargetAtTime(level, t + 0.07, 0.04);
  }

  stop() {
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.05);
    for (const o of this.oscs) o.stop(t + 0.3);
    this.noise.stop(t + 0.3);
    setTimeout(() => this.out.disconnect(), 400);
  }
}

/** An electric car: a motor whine that climbs with speed (two inharmonic partials over
 *  a soft hum), inverter hiss under load, and nothing at all when standing still. */
class ElectricVoice {
  readonly out: GainNode;
  readonly turbo = false;
  private oscs: OscillatorNode[] = [];
  private parts: { osc: OscillatorNode; gain: GainNode; mul: number; level: number }[] = [];
  private noise: AudioBufferSourceNode;
  private hiss: GainNode;
  private hissBand: BiquadFilterNode;
  private tone: BiquadFilterNode;

  constructor(private ctx: AudioContext, noiseBuf: AudioBuffer, dest: AudioNode, quiet = false) {
    const c = ctx;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 2000;
    this.tone.Q.value = 0.6;
    this.tone.connect(this.out);
    // [waveform, multiple of the shaft speed, level]: the hum, the whine, a thin overtone
    const recipe: [OscillatorType, number, number][] = [['sine', 1, 0.34], ['triangle', 4, 0.3], ['sine', 11.3, quiet ? 0 : 0.05]];
    for (const [type, mul, level] of recipe) {
      if (level <= 0) continue;
      const osc = c.createOscillator();
      osc.type = type;
      const gain = c.createGain();
      gain.gain.value = 0;
      osc.connect(gain).connect(this.tone);
      this.parts.push({ osc, gain, mul, level });
      this.oscs.push(osc);
    }
    this.noise = c.createBufferSource();
    this.noise.buffer = noiseBuf;
    this.noise.loop = true;
    this.hissBand = c.createBiquadFilter();
    this.hissBand.type = 'bandpass';
    this.hissBand.frequency.value = 3000;
    this.hissBand.Q.value = 1.2;
    this.hiss = c.createGain();
    this.hiss.gain.value = 0;
    this.noise.connect(this.hissBand).connect(this.hiss).connect(this.out);
    const t = c.currentTime;
    for (const o of this.oscs) o.start(t);
    this.noise.start(t, Math.random() * 1.5);
  }

  set(rpm: number, rpmFrac: number, throttle: number, level: number, pitch = 1, _dt = 1 / 60) {
    const c = this.ctx, t = c.currentTime, k = 0.03;
    const shaft = Math.max(4, (rpm / 60) * pitch);
    const moving = smoothstep(0.004, 0.05, rpmFrac);
    const load = 0.3 + 0.7 * throttle;
    for (const p of this.parts) {
      p.osc.frequency.setTargetAtTime(shaft * p.mul, t, k);
      // the whine rises with load; coasting leaves mostly the hum (regeneration)
      const g = p.mul === 1 ? 0.55 + 0.45 * throttle : load * (0.5 + 0.5 * rpmFrac);
      p.gain.gain.setTargetAtTime(p.level * g * moving, t, k);
    }
    this.tone.frequency.setTargetAtTime(900 + 4200 * rpmFrac * (0.55 + 0.45 * throttle), t, k);
    this.hissBand.frequency.setTargetAtTime(2400 + 3000 * rpmFrac, t, k);
    this.hiss.gain.setTargetAtTime(0.05 * throttle * moving, t, k);
    this.out.gain.setTargetAtTime(level * 1.15, t, 0.05);
    return -1;
  }

  /** No gears to change. */
  shiftCut(_level: number) {}

  stop() {
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.05);
    for (const o of this.oscs) o.stop(t + 0.3);
    this.noise.stop(t + 0.3);
    setTimeout(() => this.out.disconnect(), 400);
  }
}

type Voice = EngineVoice | ElectricVoice;

function makeVoice(ctx: AudioContext, noiseBuf: AudioBuffer, def: CarDef, dest: AudioNode, quiet = false): Voice {
  return def.electric ? new ElectricVoice(ctx, noiseBuf, dest, quiet) : new EngineVoice(ctx, noiseBuf, def, dest, quiet);
}

/** A looping noise bed through a filter (wind, tyres, gravel, rain, surf). */
class NoiseBed {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
  constructor(ctx: AudioContext, buf: AudioBuffer, type: BiquadFilterType, freq: number, q: number, dest: AudioNode) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = type;
    this.filter.frequency.value = freq;
    this.filter.Q.value = q;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    src.connect(this.filter).connect(this.gain).connect(dest);
    src.start(ctx.currentTime, Math.random() * 1.5);
  }
  set(level: number, freq?: number, tc = 0.08) {
    const t = this.gain.context.currentTime;
    this.gain.gain.setTargetAtTime(level, t, tc);
    if (freq !== undefined) this.filter.frequency.setTargetAtTime(freq, t, tc);
  }
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private masterGain!: GainNode;
  private musicGain!: GainNode;
  private sfxGain!: GainNode;
  private voiceGain!: GainNode;
  private duck!: GainNode;
  private noiseBuf!: AudioBuffer;
  private player: Voice | null = null;
  private playerDef: CarDef | null = null;
  private rivals: { voice: Voice; def: CarDef; pan: StereoPannerNode; car: AudibleCar | null }[] = [];
  private wind!: NoiseBed;
  private tyre!: NoiseBed;
  private tyreTone!: NoiseBed;
  private gravel!: NoiseBed;
  private spray!: NoiseBed;
  private scrape!: NoiseBed;
  private rain!: NoiseBed;
  private surf!: NoiseBed;
  private pines!: NoiseBed;
  private glideWind!: NoiseBed;
  private nitroBed!: NoiseBed;
  private volumes: Volumes = { master: 0.8, music: 0.75, sfx: 0.8, voice: 0.9 };
  private voiceIndex: Set<string> | null = null;
  private voiceIndexReady: Promise<void> | null = null;
  private voiceBufs = new Map<string, AudioBuffer | null>();
  private voiceDuckUntil = 0;
  private ambGain!: GainNode;
  private streams = new Map<string, Stream>();
  private shots = new Map<string, AudioBuffer>();
  private musicMode: Scene['music'] = 'off';
  /** the place whose bed plays (Scene.place) */
  private place = '';
  private suspended = false;
  private engineLevel = 0.5;
  private flight = new FlightSound();
  private tmp = new THREE.Vector3();
  private right = new THREE.Vector3();
  muted = false;

  /** For other sound makers (the crowd): the effects bus and the shared noise, once audio is on. */
  get sfxBus(): GainNode | null {
    return this.ctx ? this.sfxGain : null;
  }

  get noise(): AudioBuffer | null {
    return this.ctx ? this.noiseBuf : null;
  }

  /** Whether a baked sound (a sponsor one-shot or ambient stream) is loaded. */
  isBaked(id: string) {
    return this.shots.has(id) || this.streams.has(id);
  }

  /** Create the audio graph. Call from a click handler (browsers block autoplay). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    let ctx: AudioContext;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 4;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.18;
    limiter.connect(ctx.destination);
    this.masterGain = ctx.createGain();
    this.masterGain.connect(limiter);
    this.musicGain = ctx.createGain();
    this.duck = ctx.createGain();
    this.musicGain.connect(this.duck).connect(this.masterGain);
    this.sfxGain = ctx.createGain();
    this.sfxGain.connect(this.masterGain);
    this.voiceGain = ctx.createGain();
    this.voiceGain.connect(this.masterGain);
    this.ambGain = ctx.createGain();
    this.ambGain.connect(this.sfxGain);
    this.noiseBuf = makeNoise(ctx);
    const s = this.sfxGain, n = this.noiseBuf;
    this.wind = new NoiseBed(ctx, n, 'lowpass', 500, 0.5, s);
    this.glideWind = new NoiseBed(ctx, n, 'bandpass', 900, 0.9, s);
    this.nitroBed = new NoiseBed(ctx, n, 'bandpass', 650, 1.1, s);
    this.tyre = new NoiseBed(ctx, n, 'bandpass', 1150, 7, s);
    this.tyreTone = new NoiseBed(ctx, n, 'bandpass', 2300, 12, s);
    this.gravel = new NoiseBed(ctx, n, 'highpass', 2200, 0.6, s);
    this.spray = new NoiseBed(ctx, n, 'bandpass', 3500, 0.8, s);
    this.scrape = new NoiseBed(ctx, n, 'bandpass', 2600, 3.5, s);
    this.rain = new NoiseBed(ctx, n, 'lowpass', 5200, 0.4, s);
    this.surf = new NoiseBed(ctx, n, 'lowpass', 420, 0.6, s);
    this.pines = new NoiseBed(ctx, n, 'bandpass', 750, 0.6, s);
    this.applyVolumes();
    if (this.playerDef) this.setPlayerCar(this.playerDef, true);
    this.voiceIndexReady = this.loadVoiceIndex();
    void loadAssetIndexes().then(() => this.loadBaked());
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setVolumes(v: Volumes) {
    this.volumes = { ...v };
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const v = this.volumes, t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : v.master, t, 0.05);
    this.musicGain.gain.setTargetAtTime(v.music, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(v.sfx, t, 0.05);
    this.voiceGain.gain.setTargetAtTime(v.voice, t, 0.05);
  }

  suspend() {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
    this.suspended = true;
    for (const st of this.streams.values()) if (st.playing) st.el.pause();
  }

  resume() {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
    this.suspended = false;
    for (const st of this.streams.values()) if (st.playing) void st.el.play().catch(() => { st.playing = false; });
  }

  setPlayerCar(def: CarDef, force = false) {
    if (!force && this.playerDef === def && this.player) return;
    this.playerDef = def;
    if (!this.ctx) return;
    this.player?.stop();
    this.player = makeVoice(this.ctx, this.noiseBuf, def, this.sfxGain);
  }

  /** Engines of the nearest rivals (two voices, reassigned as cars come and go). */
  private rivalVoice(slot: number, car: AudibleCar) {
    const ctx = this.ctx!;
    let r = this.rivals[slot];
    if (r && r.def !== car.def) { r.voice.stop(); r.pan.disconnect(); r = undefined!; }
    if (!r) {
      const pan = ctx.createStereoPanner();
      pan.connect(this.sfxGain);
      r = { voice: makeVoice(ctx, this.noiseBuf, car.def, pan, true), def: car.def, pan, car };
      this.rivals[slot] = r;
    }
    r.car = car;
    return r;
  }

  /** Per frame. listener: the camera. */
  /** opts.engine scales the followed car's engine and tyres (a replay camera far from the car). */
  update(dt: number, car: AudibleCar, others: AudibleCar[], listener: THREE.Camera, opts: { paused: boolean; rain: number; racing: boolean; water: number; trees?: number; engine?: number }) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const paused = opts.paused;
    const speed = car.speed;
    const rpmFrac = car.rpm / car.def.physics.redline;
    // player engine
    const fx = this.flight.update(ctx, this.sfxGain, car, dt, paused);
    if (this.player) {
      // the engine sits under the music (it was 0.42)
      this.engineLevel = paused ? 0 : 0.26 * (opts.engine ?? 1);
      const lifted = this.player.set(car.rpm * fx.enginePitch, rpmFrac, car.frozen ? 0.15 : car.throttle, this.engineLevel * fx.engineGain, 1, dt);
      if (lifted > 0.55 && this.player.turbo) this.blowOff(lifted);
      if (car.events.shift) this.player.shiftCut(this.engineLevel);
      if (car.events.backfire && !paused) this.backfire(0.5 + Math.random() * 0.4, 0);
    }
    // tyres: squeal from the worst-slipping wheel, plus drift
    let slip = 0;
    for (const w of car.wheels) if (w.contact && w.surface !== 'grass' && w.surface !== 'gravel') slip = Math.max(slip, w.slip);
    const squeal = paused ? 0 : smoothstep(0.22, 0.75, slip) * smoothstep(3, 14, speed) * (car.wetness > 0.4 ? 0.45 : 1) * (opts.engine ?? 1);
    this.tyre.set(squeal * 0.22, 1000 + slip * 500 + Math.sin(ctx.currentTime * 7) * 60);
    this.tyreTone.set(squeal * 0.1, 2100 + slip * 700);
    // wind and glide whoosh
    const w = paused ? 0 : Math.pow(clamp(speed / 75, 0, 1.3), 2);
    this.wind.set(w * 0.22, 380 + speed * 14);
    this.glideWind.set((paused || !car.glideGate ? 0 : this.streams.has('amb_glide') ? 0.07 : 0.18) * fx.windGain, (700 + speed * 10) * fx.windFreq);
    // the nitro's roar: while the bar burns, and under a landing's burst
    this.nitroBed.set(paused || !(car.boosting || (car.boost ?? 0) > 0) ? 0 : 0.18 * (opts.engine ?? 1), 650 + speed * 18, 0.04);
    // surfaces
    const off = car.surface === 'gravel' || car.surface === 'grass';
    this.gravel.set(paused ? 0 : (off ? 1 : 0) * smoothstep(2, 20, speed) * 0.2);
    this.spray.set(paused ? 0 : car.wetness * smoothstep(5, 30, speed) * 0.12);
    this.scrape.set(paused ? 0 : smoothstep(1, 8, car.events.scrape) * 0.2, 2200 + car.events.scrape * 60, 0.03);
    this.rain.set(paused ? 0 : opts.rain * (this.streams.has('amb_rain') ? 0.05 : 0.16));
    const swell = 0.5 + 0.5 * Math.sin(ctx.currentTime * 0.45) * Math.sin(ctx.currentTime * 0.17 + 1);
    // (quieter under the place's own baked bed, which has its water and wind in it)
    const baked = this.streams.has(`amb_${this.place}`) ? 0.25 : 1;
    this.surf.set(paused ? 0 : opts.water * baked * (0.05 + swell * 0.07), 300 + swell * 300, 0.4);
    // wind in the pines, in slow gusts
    const gust = 0.5 + 0.5 * Math.sin(ctx.currentTime * 0.31) * Math.sin(ctx.currentTime * 0.13 + 2);
    this.pines.set(paused ? 0 : (opts.trees ?? 0) * baked * (0.02 + gust * 0.05), 600 + gust * 500, 0.5);
    // rivals: the two nearest, panned and Doppler-shifted
    listener.getWorldPosition(this.tmp);
    this.right.set(1, 0, 0).applyQuaternion(listener.quaternion);
    const near = others
      .map((o) => ({ o, d: Math.hypot(o.x - this.tmp.x, o.y - this.tmp.y, o.z - this.tmp.z) }))
      .filter((x) => x.d < 90)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (let slot = 0; slot < 2; slot++) {
      const n = near[slot];
      if (!n) { const r = this.rivals[slot]; if (r) r.voice.set(800, 0.1, 0, 0, 1, dt); continue; }
      const o = n.o;
      const r = this.rivalVoice(slot, o);
      const dx = o.x - this.tmp.x, dy = o.y - this.tmp.y, dz = o.z - this.tmp.z;
      const d = Math.max(1, n.d);
      const pan = clamp((dx * this.right.x + dy * this.right.y + dz * this.right.z) / d, -1, 1);
      r.pan.pan.setTargetAtTime(pan * 0.8, ctx.currentTime, 0.05);
      // Doppler: closing speed along the line between car and listener
      const closing = -((o.vx - car.vx) * dx + (o.vy - car.vy) * dy + (o.vz - car.vz) * dz) / d;
      const pitch = clamp(SOUND_SPEED / (SOUND_SPEED - clamp(closing, -60, 60)), 0.8, 1.25);
      const level = paused ? 0 : 0.19 / (1 + d * 0.12);
      r.voice.set(o.rpm, o.rpm / o.def.physics.redline, o.throttle, level, pitch, dt);
    }
    // music ducks under the radio
    const t = ctx.currentTime;
    this.duck.gain.setTargetAtTime(t < this.voiceDuckUntil ? 0.35 : 1, t, 0.15);
  }

  /** Silence the cars (title, results). */
  idle() {
    if (!this.ctx) return;
    this.player?.set(900, 0.1, 0, 0, 1);
    for (const r of this.rivals) r?.voice.set(900, 0.1, 0, 0, 1);
    // the surf and pines beds too: they'd hold the last race's level on into the menus
    for (const b of [this.wind, this.tyre, this.tyreTone, this.gravel, this.spray, this.scrape, this.rain, this.glideWind, this.nitroBed, this.surf, this.pines]) b.set(0);
  }

  // ---------- one-shots ----------

  private env(node: AudioParam, peak: number, attack: number, decay: number, at = 0) {
    const t = this.ctx!.currentTime + at;
    node.setValueAtTime(0, t);
    node.linearRampToValueAtTime(peak, t + attack);
    node.setTargetAtTime(0, t + attack, decay / 4);
  }

  private noiseShot(type: BiquadFilterType, freq: number, q: number, peak: number, attack: number, decay: number, at = 0, sweepTo?: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(g).connect(this.sfxGain);
    const t = ctx.currentTime + at;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + attack + decay);
    this.env(g.gain, peak, attack, decay, at);
    src.start(t, Math.random() * 1.2);
    src.stop(t + attack + decay * 1.5 + 0.05);
  }

  private tone(type: OscillatorType, freq: number, peak: number, attack: number, decay: number, at = 0, glideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(this.sfxGain);
    const t = ctx.currentTime + at;
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + attack + decay);
    this.env(g.gain, peak, attack, decay, at);
    o.start(t);
    o.stop(t + attack + decay * 1.5 + 0.05);
  }

  backfire(strength: number, at: number) {
    if (!this.ready) return;
    this.noiseShot('bandpass', 700 + Math.random() * 500, 1.2, 0.5 * strength, 0.002, 0.07, at);
    this.tone('sine', 70 + Math.random() * 20, 0.45 * strength, 0.002, 0.12, at, 40);
  }

  private blowOff(spool: number) {
    this.noiseShot('highpass', 2400, 0.8, 0.12 * spool, 0.01, 0.35, 0, 5200);
    if (Math.random() < 0.6) for (let k = 0; k < 2; k++) this.backfire(0.5, 0.08 + k * 0.09 + Math.random() * 0.05);
  }

  beep(go: boolean) {
    if (!this.ready) return;
    this.tone('triangle', go ? 1046 : 523, 0.22, 0.005, go ? 0.5 : 0.18);
    if (go) this.tone('triangle', 1568, 0.08, 0.005, 0.5);
  }

  click() {
    if (!this.ready) return;
    this.tone('triangle', 1400, 0.05, 0.002, 0.04);
  }

  /** Photo mode: a camera shutter. */
  shutter() {
    if (!this.ready || this.playShot('sfx_shutter', 0.8)) return;
    this.noiseShot('bandpass', 3200, 1.4, 0.5, 0.001, 0.025);
    this.noiseShot('bandpass', 1800, 1.2, 0.42, 0.001, 0.04, 0.08);
    this.tone('square', 1250, 0.02, 0.001, 0.02, 0.08);
  }

  /** Race events that make a sound. */
  /** the player rolls over a boost pad: a rising whoosh and a bright chirp */
  boostPad() {
    if (!this.ready) return;
    this.noiseShot('bandpass', 500, 1.1, 0.4, 0.01, 0.5, 0, 3200);
    this.tone('sawtooth', 220, 0.05, 0.01, 0.35, 0, 880);
    this.tone('sine', 1320, 0.06, 0.005, 0.18, 0.05);
  }

  onEvent(e: RaceEvent) {
    if (!this.ready) return;
    this.flight.onEvent(e, 'player');
    switch (e.type) {
      case 'impact': {
        const s = clamp(e.speed / 16, 0.1, 1);
        this.tone('sine', 90, 0.6 * s, 0.003, 0.25, 0, 38);
        this.noiseShot('lowpass', 1800, 0.7, 0.45 * s, 0.003, 0.28);
        if (e.racer !== 'wall') this.noiseShot('bandpass', 3200, 2, 0.12 * s, 0.002, 0.12);
        break;
      }
      case 'gate':
        if (e.open) { if (!this.playShot('sfx_gate_ready', 0.55)) { this.tone('sine', 660, 0.12, 0.01, 0.25); this.tone('sine', 990, 0.1, 0.01, 0.35, 0.09); } }
        else if (e.reason && e.reason !== 'Wing not charged') this.tone('square', 220, 0.05, 0.005, 0.2);
        break;
      case 'glideStart':
        if (this.playShot('sfx_wing_deploy', 0.7)) break;
        this.noiseShot('bandpass', 500, 1.2, 0.35, 0.15, 0.9, 0, 2400);
        this.tone('sawtooth', 220, 0.04, 0.2, 0.6, 0, 440);
        break;
      case 'glideEnd':
        if (!this.playShot('sfx_glide_land', 0.75)) this.tone('sine', 50, 0.5, 0.002, 0.3);
        if (e.clean) { this.tone('sine', 880, 0.1, 0.01, 0.3, 0.05); this.tone('sine', 1320, 0.09, 0.01, 0.45, 0.13); }
        break;
      case 'boostOn':
        this.noiseShot('bandpass', 360, 0.9, 0.36, 0.02, 0.45, 0, 2200);
        this.tone('sawtooth', 160, 0.06, 0.02, 0.32, 0, 520);
        break;
      case 'boostFull':
        this.tone('sine', 880, 0.07, 0.008, 0.22);
        this.tone('sine', 1318, 0.06, 0.008, 0.3, 0.06);
        break;
      case 'checkpoint':
        this.tone('sine', e.delta !== null && e.delta > 0 ? 587 : 880, 0.07, 0.005, 0.18);
        break;
      case 'skill':
        if (e.kind !== 'drift') this.tone('triangle', 1200, 0.035, 0.003, 0.08);
        break;
      case 'finish':
        for (let k = 0; k < 3; k++) this.tone('triangle', [784, 988, 1175][k], 0.12, 0.01, 0.5, k * 0.11);
        if (e.position === 1) this.playShot('sfx_crowd_win', 0.5);
        break;
      default:
        break;
    }
  }

  // ---------- baked ambience, music and one-shots ----------

  private loadBaked() {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const id of STREAMS) {
      const url = assetUrl('audio', id);
      if (!url || this.streams.has(id)) continue;
      const el = new Audio(url);
      el.preload = id.startsWith('amb') || id === 'music_title' ? 'auto' : 'metadata';
      el.loop = id !== 'music_results';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain).connect(id.startsWith('music') ? this.musicGain : this.ambGain);
      this.streams.set(id, { el, gain, target: 0, playing: false, quietAt: 0 });
    }
    for (const id of SHOTS) {
      const url = assetUrl('audio', id);
      if (!url) continue;
      void fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => ctx.decodeAudioData(b))
        .then((buf) => this.shots.set(id, buf))
        .catch(() => { /* keep the synthesised version */ });
    }
  }

  /** Play a baked one-shot if this build has it. */
  playShot(id: string, level: number): boolean {
    const buf = this.shots.get(id);
    if (!buf || !this.ready) return false;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = level;
    src.connect(g).connect(this.sfxGain);
    src.start();
    return true;
  }

  private fade(id: string, level: number, keep = false) {
    const st = this.streams.get(id);
    if (!st) return;
    const t = this.ctx!.currentTime;
    if (Math.abs(st.target - level) > 0.004) {
      st.target = level;
      st.gain.gain.setTargetAtTime(level, t, id.startsWith('music') ? 1.1 : 0.5);
    }
    if ((level > 0.001 || keep) && !st.playing) {
      st.playing = true;
      if (!this.suspended) void st.el.play().catch(() => { st.playing = false; });
    }
    if (level > 0.001 || keep) st.quietAt = 0;
    else if (st.playing) {
      // pause once the fade has finished, so silent streams cost nothing
      if (!st.quietAt) st.quietAt = t;
      else if (t - st.quietAt > 5) { st.el.pause(); st.playing = false; st.quietAt = 0; }
    }
  }

  /** Steer the baked ambience beds and music. Cheap to call every frame. */
  setScene(s: Scene) {
    this.place = s.place;
    if (!this.ctx || !this.streams.size) return;
    const day = smoothstep(0.1, 0.26, s.sun), night = 1 - smoothstep(-0.1, 0.03, s.sun);
    const dusk = clamp(1 - day - night, 0, 1);
    const race = s.music === 'race';
    if (race && this.musicMode !== 'race') {
      // the three race tracks share a tempo and key and run together, so the sun can crossfade them
      for (const id of RACE_MUSIC) { const st = this.streams.get(id); if (st && !st.playing) st.el.currentTime = 0; }
    }
    if (s.music === 'results' && this.musicMode !== 'results') {
      const st = this.streams.get('music_results');
      if (st) { st.el.currentTime = 0; st.playing = false; }
    }
    this.musicMode = s.music;
    const hush = s.paused ? 0.45 : 1;
    this.fade('music_title', s.music === 'title' ? 0.85 : 0);
    this.fade('music_race_day', race ? day * hush : 0, race);
    this.fade('music_race_dusk', race ? dusk * hush : 0, race);
    this.fade('music_race_night', race ? night * hush : 0, race);
    this.fade('music_results', s.music === 'results' ? 0.9 : 0);
    const amb = s.music === 'off' ? 0 : hush;
    for (const p of PLACES) this.fade(`amb_${p}`, s.place === p ? (1 - night * 0.6) * 0.5 * amb : 0);
    this.fade('amb_night', night * 0.45 * amb);
    this.fade('amb_rain', s.rain * 0.6 * amb);
    this.fade('amb_crowd', s.crowd * 0.4 * amb);
    this.fade('amb_glide', s.gliding && !s.paused ? 0.5 : 0);
  }

  // ---------- voice ----------

  private async loadVoiceIndex() {
    try {
      const res = await fetch('./voice/index.json');
      if (!res.ok) return;
      const ids = (await res.json()) as string[];
      this.voiceIndex = new Set(ids);
    } catch { /* no voice pack in this build: subtitles only */ }
  }

  /** Decode voice lines in the background so they play in sync with their subtitles. */
  async preloadVoice(ids: string[]) {
    if (this.voiceIndexReady) await this.voiceIndexReady;
    if (!this.ctx || !this.voiceIndex) return;
    for (const id of ids) {
      if (!this.voiceIndex.has(id) || this.voiceBufs.has(id)) continue;
      this.voiceBufs.set(id, null);
      try {
        const res = await fetch(`./voice/${id}.mp3`);
        if (!res.ok) continue;
        const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.voiceBufs.set(id, buf);
      } catch { /* skip that line */ }
    }
  }

  /** Play a voice line if it is loaded. Returns its length in seconds, or 0. */
  playVoice(id: string): number {
    if (!this.ready) return 0;
    const buf = this.voiceBufs.get(id);
    if (!buf) return 0;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // a touch of radio: band-limited
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 280;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;
    src.connect(hp).connect(lp).connect(this.voiceGain);
    src.start();
    this.voiceDuckUntil = ctx.currentTime + buf.duration + 0.3;
    return buf.duration;
  }
}
