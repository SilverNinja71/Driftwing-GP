/**
 * Spatial ambient SFX controller for Japan (Lake Kagami & Mount Fuji).
 * Loads high-resolution ElevenLabs clips from /audio/japan/*.mp3 when generated via
 * scripts/generate_japan_sfx_elevenlabs.js, and falls back gracefully to zero-GC
 * procedural Web Audio synthesis so gameplay stays locked at 60 FPS even offline.
 */

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface JapanAmbientZones {
  waterfall: Vec3Like;
  sheepPasture: Vec3Like;
  lakeCenter: Vec3Like;
}

const DEFAULT_ZONES: JapanAmbientZones = {
  waterfall: { x: -40, y: 12, z: -580 },
  sheepPasture: { x: -420, y: 12, z: 540 },
  lakeCenter: { x: -40, y: 0, z: -545 },
};

const AUDIO_PATHS = {
  waterfall: '/audio/japan/waterfall_crushing.mp3',
  sheep: '/audio/japan/sheep_meadow.mp3',
  fishSplash: '/audio/japan/fish_splash.mp3',
  wind: '/audio/japan/autumn_mountain_wind.mp3',
} as const;

export class JapanAmbientSfx {
  private ctx: AudioContext | null = null;
  private zones: JapanAmbientZones;
  private buffers = new Map<string, AudioBuffer>();
  private waterfallGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private sheepCooldown = 0;
  private started = false;

  constructor(zones: Partial<JapanAmbientZones> = {}) {
    this.zones = { ...DEFAULT_ZONES, ...zones };
  }

  async init(audioContext: AudioContext): Promise<void> {
    if (this.started) return;
    this.ctx = audioContext;
    this.started = true;

    await Promise.all(
      Object.entries(AUDIO_PATHS).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const decoded = await audioContext.decodeAudioData(arr);
          this.buffers.set(key, decoded);
        } catch {
          // Asset not generated yet; procedural fallback handles playback cleanly
        }
      }),
    );

    this.startLoopingBeds();
  }

  private startLoopingBeds(): void {
    if (!this.ctx) return;
    this.waterfallGain = this.ctx.createGain();
    this.waterfallGain.gain.value = 0;
    this.waterfallGain.connect(this.ctx.destination);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    this.windGain.connect(this.ctx.destination);

    const wfBuf = this.buffers.get('waterfall');
    if (wfBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = wfBuf;
      src.loop = true;
      src.connect(this.waterfallGain);
      src.start();
    } else {
      this.attachProceduralNoise(this.waterfallGain, 'lowpass', 420);
    }

    const windBuf = this.buffers.get('wind');
    if (windBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = windBuf;
      src.loop = true;
      src.connect(this.windGain);
      src.start();
    } else {
      this.attachProceduralNoise(this.windGain, 'bandpass', 650);
    }
  }

  private attachProceduralNoise(target: GainNode, filterType: BiquadFilterType, freq: number): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    src.connect(filter);
    filter.connect(target);
    src.start();
  }

  update(carPos: Vec3Like, dt: number): void {
    if (!this.ctx || !this.waterfallGain || !this.windGain) return;
    const now = this.ctx.currentTime;

    const dwf = Math.hypot(
      carPos.x - this.zones.waterfall.x,
      carPos.y - this.zones.waterfall.y,
      carPos.z - this.zones.waterfall.z,
    );
    const wfVol = Math.max(0, Math.min(0.65, (1 - dwf / 260) * 0.65));
    this.waterfallGain.gain.setTargetAtTime(wfVol, now, 0.08);

    const windVol = Math.max(0.04, Math.min(0.35, (carPos.y - 40) / 500));
    this.windGain.gain.setTargetAtTime(windVol, now, 0.15);

    this.sheepCooldown = Math.max(0, this.sheepCooldown - dt);
    if (this.sheepCooldown <= 0) {
      const dSheep = Math.hypot(carPos.x - this.zones.sheepPasture.x, carPos.z - this.zones.sheepPasture.z);
      if (dSheep < 160) {
        this.playOneShot('sheep', Math.max(0.12, (1 - dSheep / 160) * 0.45));
        this.sheepCooldown = 5.5 + Math.random() * 4.5;
      }
    }
  }

  playFishSplash(distanceMeters: number): void {
    const vol = Math.max(0, Math.min(0.55, (1 - distanceMeters / 190) * 0.55));
    if (vol <= 0.02) return;
    if (!this.playOneShot('fishSplash', vol)) {
      this.playProceduralSplash(vol);
    }
  }

  private playOneShot(key: string, volume: number): boolean {
    if (!this.ctx) return false;
    const buf = this.buffers.get(key);
    if (!buf) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
    return true;
  }

  silence(): void {
    if (!this.ctx || !this.waterfallGain || !this.windGain) return;
    const now = this.ctx.currentTime;
    this.waterfallGain.gain.setTargetAtTime(0, now, 0.12);
    this.windGain.gain.setTargetAtTime(0, now, 0.12);
  }

  private playProceduralSplash(volume: number): void {
    if (!this.ctx) return;
    const dur = 0.42;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    const gain = this.ctx.createGain();
    gain.gain.value = volume * 0.7;
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }
}

export const japanAmbientSfx = new JapanAmbientSfx();

