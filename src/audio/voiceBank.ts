// The team radio's voice files, decoded ahead of time: the shared lines and the current city's,
// the race's start line first. Decoding uses an OfflineAudioContext at 22.05 kHz, so it can run
// before the first click (no AudioContext needed) and holds under half the live context's
// samples; the radio's 280-4200 Hz band filter (AudioEngine.playVoice) loses nothing. No voice
// pack (no index.json, or an empty one): every line is 'none' and the game shows subtitles only.

/** 'ready': decoded; 'loading': in the pack and wanted, not decoded yet; 'none': never will be. */
export type VoiceStatus = 'ready' | 'loading' | 'none';
type Decode = (bytes: ArrayBuffer) => Promise<AudioBuffer>;

export interface VoiceBankOptions {
  fetch?: (url: string) => Promise<Response>;
  decode?: Decode;
  /** where index.json and <id>.mp3 are (./voice/) */
  base?: string;
  /** files fetched and decoded at once (2) */
  workers?: number;
}

/** A line id that is a plain file name: anything else in index.json is never fetched. */
const PLAIN_ID = /^[\w-]+$/;

export class VoiceBank {
  private state: 'idle' | 'loading' | 'ready' | 'none' = 'idle';
  private index = new Set<string>();
  private bufs = new Map<string, AudioBuffer>();
  /** a 404 or a decode error: that line stays a subtitle this session */
  private failed = new Set<string>();
  private wanted = new Set<string>();
  private queue: string[] = [];
  private busy = new Set<string>();
  /** undefined: not tried yet */
  private decoder: Decode | null | undefined;
  private live: BaseAudioContext | null = null;

  constructor(private opts: VoiceBankOptions = {}) {}

  /** Read the index, then decode what is wanted. Once; later calls do nothing. */
  begin(): void {
    if (this.state !== 'idle') return;
    this.state = 'loading';
    void this.readIndex();
  }

  /** The live context once audio is on: lines decode there if no OfflineAudioContext can. */
  useLive(ctx: BaseAudioContext): void {
    this.live = ctx;
    this.pump();
  }

  /** The lines to hold: `first` jump the queue; held lines in neither list are let go. */
  want(first: string[], rest: string[]): void {
    const order = [...new Set([...first, ...rest])];
    this.wanted = new Set(order);
    for (const id of [...this.bufs.keys()]) if (!this.wanted.has(id)) this.bufs.delete(id);
    this.queue = order.filter((id) => !this.bufs.has(id) && !this.busy.has(id) && !this.failed.has(id));
    this.pump();
  }

  status(id: string): VoiceStatus {
    if (this.bufs.has(id)) return 'ready';
    if (this.state === 'idle' || this.state === 'none') return 'none';
    if (this.state === 'loading') return this.wanted.has(id) ? 'loading' : 'none';
    return this.index.has(id) && this.wanted.has(id) && !this.failed.has(id) ? 'loading' : 'none';
  }

  get(id: string): AudioBuffer | null {
    return this.bufs.get(id) ?? null;
  }

  /** Decoded bytes held (32-bit samples). */
  get bytes(): number {
    let n = 0;
    for (const b of this.bufs.values()) n += b.length * b.numberOfChannels * 4;
    return n;
  }

  private get base() {
    return this.opts.base ?? './voice/';
  }

  private fetch(url: string): Promise<Response> {
    return this.opts.fetch ? this.opts.fetch(url) : fetch(url);
  }

  private async readIndex() {
    let ids: string[] = [];
    try {
      const res = await this.fetch(`${this.base}index.json`);
      if (res.ok) {
        const data: unknown = await res.json();
        if (Array.isArray(data)) ids = data.filter((x): x is string => typeof x === 'string' && PLAIN_ID.test(x));
      }
    } catch { /* no voice pack in this build: subtitles only */ }
    this.index = new Set(ids);
    this.state = this.index.size ? 'ready' : 'none';
    this.pump();
  }

  private decode(): Decode | null {
    if (this.opts.decode) return this.opts.decode;
    if (this.decoder === undefined) this.decoder = offlineDecoder();
    if (this.decoder) return this.decoder;
    const live = this.live;
    return live ? (bytes) => decodeWith(live, bytes) : null;
  }

  private pump() {
    if (this.state !== 'ready') return;
    const decode = this.decode();
    if (!decode) return;
    while (this.busy.size < (this.opts.workers ?? 2) && this.queue.length) {
      const id = this.queue.shift()!;
      if (!this.index.has(id) || !this.wanted.has(id) || this.bufs.has(id) || this.busy.has(id) || this.failed.has(id)) continue;
      this.busy.add(id);
      void this.load(id, decode).finally(() => {
        this.busy.delete(id);
        this.pump();
      });
    }
  }

  private async load(id: string, decode: Decode) {
    try {
      const res = await this.fetch(`${this.base}${id}.mp3`);
      if (!res.ok) {
        this.failed.add(id);
        return;
      }
      const buf = await decode(await res.arrayBuffer());
      // a city change while it loaded: not wanted any more
      if (this.wanted.has(id)) this.bufs.set(id, buf);
    } catch {
      this.failed.add(id);
    }
  }
}

/** An OfflineAudioContext that only decodes: 22.05 kHz (old WebKit's floor), else 44.1 kHz; null
 *  if there is none. */
export function offlineDecoder(): Decode | null {
  const g = globalThis as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const OAC = g.OfflineAudioContext ?? g.webkitOfflineAudioContext;
  if (!OAC) return null;
  for (const sampleRate of [22050, 44100]) {
    for (const make of [() => new OAC({ numberOfChannels: 1, length: 1, sampleRate }), () => new OAC(1, 1, sampleRate)]) {
      try {
        const ctx = make();
        return (bytes) => decodeWith(ctx, bytes);
      } catch { /* the next rate or constructor */ }
    }
  }
  return null;
}

/** decodeAudioData, old Safari's callback-only form included. */
function decodeWith(ctx: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const p = ctx.decodeAudioData(bytes, resolve, reject) as Promise<AudioBuffer> | undefined;
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });
}
