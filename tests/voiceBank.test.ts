import { afterEach, describe, expect, it, vi } from 'vitest';
import { VoiceBank, offlineDecoder } from '../src/audio/voiceBank';
import { AudioEngine } from '../src/audio/audio';

// The voice bank with a voice pack in memory: nothing here touches the network or a real
// AudioContext (fetch and decode are injected; globals only where a test stubs them).

/** Lets every pending fetch, decode and follow-up settle. */
const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => { resolve = r; });
  return { promise, resolve };
}

const buf = (id: string, seconds = 2, rate = 22050) =>
  ({ id, length: seconds * rate, numberOfChannels: 1, duration: seconds, sampleRate: rate }) as unknown as AudioBuffer;
const idOf = (b: AudioBuffer | null) => (b as unknown as { id: string } | null)?.id ?? null;

/** A voice pack: index.json lists `index` (or answers 404, or fails); each mp3 holds its id. */
class Pack {
  fetched: string[] = [];
  /** mp3 fetches waiting for release() (with hold) */
  open = new Map<string, () => void>();
  inFlight = 0;
  maxInFlight = 0;
  constructor(
    public index: unknown = ['s1', 's2', 'a1', 'a2', 'b1'],
    public o: { hold?: boolean; missing?: string[]; broken?: string[] } = {},
  ) {}

  fetch = async (url: string): Promise<Response> => {
    this.fetched.push(url);
    const name = url.slice('./voice/'.length);
    if (name === 'index.json') {
      if (this.index instanceof Error) throw this.index;
      if (this.index === 404) return { ok: false, status: 404 } as Response;
      return { ok: true, json: async () => this.index } as unknown as Response;
    }
    const id = name.replace(/\.mp3$/, '');
    if (this.o.missing?.includes(id)) return { ok: false, status: 404 } as Response;
    this.inFlight++;
    this.maxInFlight = Math.max(this.maxInFlight, this.inFlight);
    if (this.o.hold) {
      const d = deferred();
      this.open.set(id, d.resolve);
      await d.promise;
    }
    return { ok: true, arrayBuffer: async () => new TextEncoder().encode(id).buffer } as unknown as Response;
  };

  decode = async (bytes: ArrayBuffer): Promise<AudioBuffer> => {
    const id = new TextDecoder().decode(bytes);
    this.inFlight--;
    if (this.o.broken?.includes(id)) throw new Error('not audio');
    return buf(id);
  };

  release(id: string) {
    const r = this.open.get(id);
    if (!r) throw new Error(`${id} isn't waiting`);
    this.open.delete(id);
    r();
  }

  /** the mp3s fetched, in order */
  get mp3s() {
    return this.fetched.filter((u) => u.endsWith('.mp3')).map((u) => u.slice('./voice/'.length, -4));
  }

  bank() {
    return new VoiceBank({ fetch: this.fetch, decode: this.decode });
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('voice bank: no voice pack', () => {
  it('reads no file when index.json is missing, empty or unreachable, and asks for it once', async () => {
    for (const index of [404, [], new Error('offline')]) {
      const p = new Pack(index);
      const bank = p.bank();
      bank.want(['s1'], ['a1']);
      bank.begin();
      bank.begin();
      await settle();
      expect(bank.status('s1')).toBe('none');
      expect(bank.status('a1')).toBe('none');
      expect(p.fetched).toEqual(['./voice/index.json']);
    }
  });

  it('fetches nothing and knows nothing before begin()', async () => {
    const p = new Pack();
    const bank = p.bank();
    bank.want(['s1'], ['a1']);
    await settle();
    expect(p.fetched).toEqual([]);
    expect(bank.status('s1')).toBe('none');
    expect(bank.get('s1')).toBeNull();
  });
});

describe('voice bank: loading', () => {
  it('reads the index first, then the start line, and never an id that is not a plain name in the index', async () => {
    const p = new Pack(['a', 'b', 's1', '../x', 'a/b', 7]);
    const bank = p.bank();
    bank.want(['s1'], ['a', 'b', 's1', 'zz', '../x', 'a/b']);
    expect(bank.status('s1')).toBe('none');
    bank.begin();
    expect(bank.status('s1')).toBe('loading'); // the index is on its way
    await settle();
    expect(p.fetched[0]).toBe('./voice/index.json');
    expect(p.mp3s).toEqual(['s1', 'a', 'b']);
    for (const id of ['s1', 'a', 'b']) expect(bank.status(id)).toBe('ready');
    for (const id of ['zz', '../x', 'a/b']) expect(bank.status(id)).toBe('none');
  });

  it('is loading until the file is decoded, then ready with its buffer', async () => {
    const p = new Pack(undefined, { hold: true });
    const bank = p.bank();
    bank.want(['s1'], []);
    bank.begin();
    await settle();
    expect(bank.status('s1')).toBe('loading');
    expect(bank.get('s1')).toBeNull();
    p.release('s1');
    await settle();
    expect(bank.status('s1')).toBe('ready');
    expect(idOf(bank.get('s1'))).toBe('s1');
    expect(bank.bytes).toBe(2 * 22050 * 4);
  });

  it('lets the last city\'s lines go, keeps the shared ones and loads the new city\'s', async () => {
    const p = new Pack();
    const bank = p.bank();
    bank.want(['a1'], ['s1', 's2', 'a1', 'a2']);
    bank.begin();
    await settle();
    expect(['s1', 's2', 'a1', 'a2'].map((id) => bank.status(id))).toEqual(['ready', 'ready', 'ready', 'ready']);
    const before = bank.bytes;
    bank.want(['b1'], ['s1', 's2', 'b1']);
    expect(bank.get('a1')).toBeNull();
    expect(bank.status('a2')).toBe('none');
    expect(bank.bytes).toBeLessThan(before);
    await settle();
    expect(bank.status('b1')).toBe('ready');
    expect(p.mp3s.filter((id) => id === 's1')).toHaveLength(1); // kept, not fetched again
    // the same lines again (the garage preview re-runs prepareRace): nothing new is fetched
    const n = p.mp3s.length;
    bank.want(['b1'], ['s1', 's2', 'b1']);
    await settle();
    expect(p.mp3s).toHaveLength(n);
  });

  it('drops a line let go while it loaded, and keeps one wanted again while it loaded, fetched once', async () => {
    const p = new Pack(undefined, { hold: true });
    const bank = p.bank();
    bank.want(['a1'], []);
    bank.begin();
    await settle();
    // the city changes while a1 is on its way
    bank.want(['b1'], []);
    await settle();
    expect([...p.open.keys()]).toEqual(['a1', 'b1']);
    p.release('a1');
    await settle();
    expect(bank.get('a1')).toBeNull();
    expect(bank.status('a1')).toBe('none');

    // b1 is let go and wanted again (back to the same city) while it is on its way
    bank.want([], ['s1']);
    bank.want([], ['b1', 's1']);
    await settle();
    p.release('b1');
    await settle();
    expect(bank.status('b1')).toBe('ready');
    expect(p.mp3s.filter((id) => id === 'b1')).toHaveLength(1);
  });

  it('gives up on a missing or broken file, and loads the rest', async () => {
    const p = new Pack(undefined, { missing: ['a1'], broken: ['a2'] });
    const bank = p.bank();
    bank.want([], ['a1', 'a2', 's1']);
    bank.begin();
    await settle();
    expect(bank.status('a1')).toBe('none');
    expect(bank.status('a2')).toBe('none');
    expect(bank.status('s1')).toBe('ready');
    // not tried again this session
    bank.want([], ['a1', 'a2', 's1']);
    await settle();
    expect(p.mp3s.filter((id) => id === 'a1')).toHaveLength(1);
  });

  it('has at most two files in flight', async () => {
    const p = new Pack(undefined, { hold: true });
    const bank = p.bank();
    bank.want([], ['s1', 's2', 'a1', 'a2', 'b1']);
    bank.begin();
    await settle();
    expect([...p.open.keys()]).toEqual(['s1', 's2']);
    p.release('s1');
    await settle();
    expect([...p.open.keys()]).toEqual(['s2', 'a1']);
    for (const id of ['s2', 'a1', 'a2', 'b1']) {
      p.release(id);
      await settle();
    }
    expect(p.maxInFlight).toBe(2);
    expect(p.mp3s).toEqual(['s1', 's2', 'a1', 'a2', 'b1']);
  });
});

describe('voice bank: decoding', () => {
  /** a fake OfflineAudioContext: records the rates asked for; `refuse` rates throw */
  function fakeOffline(refuse: number[] = []) {
    const made: unknown[] = [];
    const decoded: number[] = [];
    class FakeOAC {
      sampleRate: number;
      constructor(a: number | { sampleRate: number }, _length?: number, rate?: number) {
        const sampleRate = typeof a === 'number' ? rate! : a.sampleRate;
        made.push(typeof a === 'number' ? [a, _length, rate] : a);
        if (refuse.includes(sampleRate)) throw new Error(`NotSupportedError: ${sampleRate}`);
        this.sampleRate = sampleRate;
      }
      decodeAudioData(bytes: ArrayBuffer) {
        decoded.push(this.sampleRate);
        return Promise.resolve(buf(new TextDecoder().decode(bytes), 2, this.sampleRate));
      }
    }
    vi.stubGlobal('OfflineAudioContext', FakeOAC);
    return { made, decoded };
  }

  it('decodes at 22.05 kHz, or 44.1 kHz where 22.05 kHz is refused', async () => {
    const a = fakeOffline();
    const decode = offlineDecoder()!;
    expect(a.made).toEqual([{ numberOfChannels: 1, length: 1, sampleRate: 22050 }]);
    expect((await decode(new TextEncoder().encode('s1').buffer)).sampleRate).toBe(22050);
    vi.unstubAllGlobals();

    const b = fakeOffline([22050]);
    const decode44 = offlineDecoder()!;
    expect(b.made).toEqual([
      { numberOfChannels: 1, length: 1, sampleRate: 22050 }, [1, 1, 22050],
      { numberOfChannels: 1, length: 1, sampleRate: 44100 },
    ]);
    expect((await decode44(new TextEncoder().encode('s1').buffer)).sampleRate).toBe(44100);
  });

  it('with no OfflineAudioContext, waits for the live context and decodes there (callback form too)', async () => {
    vi.stubGlobal('OfflineAudioContext', undefined);
    expect(offlineDecoder()).toBeNull();
    const p = new Pack();
    const bank = new VoiceBank({ fetch: p.fetch });
    bank.want(['s1'], []);
    bank.begin();
    await settle();
    expect(bank.status('s1')).toBe('loading');
    expect(p.mp3s).toEqual([]);
    const calls: string[] = [];
    // old Safari: decodeAudioData answers through its callbacks and returns nothing
    const live = {
      decodeAudioData(bytes: ArrayBuffer, ok: (b: AudioBuffer) => void) {
        const id = new TextDecoder().decode(bytes);
        calls.push(id);
        setTimeout(() => ok(buf(id, 2, 48000)), 0);
        return undefined;
      },
    } as unknown as BaseAudioContext;
    bank.useLive(live);
    await settle();
    expect(calls).toEqual(['s1']);
    expect(bank.status('s1')).toBe('ready');
    expect(bank.get('s1')!.sampleRate).toBe(48000);
  });
});

describe('the audio engine\'s voice', () => {
  /** a fake running AudioContext that records what plays and what is stopped */
  function fakeCtx(state: 'running' | 'suspended') {
    const log: string[] = [];
    const node = () => ({ connect: (n: unknown) => n });
    const ctx = {
      state,
      currentTime: 10,
      createBufferSource() {
        const src: {
          buffer: AudioBuffer | null; onended: (() => void) | null;
          connect(n: unknown): unknown; start(): void; stop(t: number): void;
        } = {
          buffer: null,
          onended: null,
          connect: (n) => n,
          start: () => { log.push(`start ${idOf(src.buffer)}`); },
          stop: (t) => { log.push(`stop ${idOf(src.buffer)} at ${t.toFixed(2)}`); },
        };
        return src;
      },
      createBiquadFilter: () => ({ ...node(), type: '', frequency: { value: 0 } }),
      createGain: () => ({ ...node(), gain: { value: 1, setTargetAtTime: (v: number, t: number) => log.push(`fade to ${v} at ${t}`) } }),
    };
    return { ctx: ctx as unknown as AudioContext, log };
  }

  async function engineWith(ids: string[]) {
    const engine = new AudioEngine();
    const p = new Pack(ids);
    const bank = p.bank();
    bank.want([], ids);
    bank.begin();
    await settle();
    (engine as unknown as { voices: VoiceBank }).voices = bank;
    return engine;
  }

  it('says whether a line can start now: not without audio, loading while audio is still starting', async () => {
    expect(new AudioEngine().voiceStatus('s1')).toBe('none'); // constructs in node, touches nothing
    const engine = await engineWith(['s1']);
    expect(engine.voiceStatus('s1')).toBe('none');
    engine.ctx = fakeCtx('suspended').ctx;
    expect(engine.voiceStatus('s1')).toBe('loading');
    expect(engine.playVoice('s1')).toBe(0);
    engine.ctx = fakeCtx('running').ctx;
    expect(engine.voiceStatus('s1')).toBe('ready');
    expect(engine.voiceStatus('nope')).toBe('none');
  });

  it('plays one line at a time: the next fades the last one out', async () => {
    const engine = await engineWith(['s1', 's2']);
    const { ctx, log } = fakeCtx('running');
    engine.ctx = ctx;
    (engine as unknown as { voiceGain: unknown }).voiceGain = { connect: (n: unknown) => n };
    expect(engine.playVoice('s1')).toBe(2);
    expect(engine.playVoice('s2')).toBe(2);
    expect(log).toEqual(['start s1', 'fade to 0 at 10', 'stop s1 at 10.12', 'start s2']);
  });
});
