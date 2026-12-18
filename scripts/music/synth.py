#!/usr/bin/env python3
"""Driftwing GP's soundtrack, synthesised from scratch (no samples, no outside music): neon
synthwave in A minor over the classic Am - F - C - G turn.

  music_title       100 BPM, 16 bars: pads, a plucked arpeggio and the Driftwing hook
  music_race_day    124 BPM, 32 bars: full drums, pumping bass, bright arpeggio and the hook
  music_race_dusk   the same bars, warmer: pads up, the hook softer, the arpeggio rounder
  music_race_night  the same bars, dark: low-passed pads, long echoing arpeggio, no hook
  music_results     a 7 s sting: a rising arpeggio onto a held major chord

The three race tracks share tempo, key and length, so the game crossfades them by the sun's
height while they run in step (src/audio/audio.ts). The loops are seamless: each track is rendered
with a tail that is folded back onto its start.

  python3 scripts/music/synth.py <out_dir>      (writes .wav; encode with scripts/music/encode.sh)
"""
import sys, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(7)

def hz(n):  # MIDI note to Hz
    return 440.0 * 2 ** ((n - 69) / 12)

def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)

def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)

def saw(f, n, phase=0.0):
    t = np.arange(n) / SR
    p = (f * t + phase) % 1.0
    return 2 * p - 1

def square(f, n, duty=0.5):
    t = np.arange(n) / SR
    return np.where((f * t) % 1.0 < duty, 1.0, -1.0)

def adsr(n, a, d, s, r, hold=None):
    """attack, decay (s), sustain level, release (s); hold = samples before release"""
    hold = n if hold is None else hold
    env = np.zeros(n)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    i = np.arange(n)
    env = np.where(i < A, i / max(A, 1), np.where(i < A + D, 1 - (1 - s) * (i - A) / max(D, 1), s))
    rel = i >= hold
    env[rel] = env[min(hold, n - 1)] * np.exp(-(i[rel] - hold) / max(R, 1) * 4)
    return env

class Track:
    def __init__(self, bpm, bars, tail=4.0):
        self.bpm, self.bars = bpm, bars
        self.beat = 60.0 / bpm
        self.length = int(round(bars * 4 * self.beat * SR))
        self.n = self.length + int(tail * SR)
        self.bus = {k: np.zeros((2, self.n)) for k in ('drums', 'bass', 'pad', 'arp', 'lead', 'fx')}
        self.kicks = []

    def at(self, bar, beat):
        return int(round((bar * 4 + beat) * self.beat * SR))

    def add(self, bus, start, sig, pan=0.0, gain=1.0):
        if start >= self.n:
            return
        sig = sig[: self.n - start] * gain
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.bus[bus][0, start:start + len(sig)] += sig * l * 1.414
        self.bus[bus][1, start:start + len(sig)] += sig * r * 1.414

# ---------- instruments ----------

def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7)
    click = hp(rng.standard_normal(n), 2500) * np.exp(-t * 200) * 0.25
    return np.tanh((body + click) * 1.6) * 0.9

def snare():
    n = int(0.35 * SR); t = np.arange(n) / SR
    noise = bp(rng.standard_normal(n), 1200, 7000) * np.exp(-t * 16)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return (noise * 0.75 + tone * 0.5) * 0.8

def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000, 4) * np.exp(-t * (14 if open_ else 70)) * 0.35

def clap():
    n = int(0.3 * SR); t = np.arange(n) / SR
    env = np.zeros(n)
    for k, d in enumerate((0, 0.011, 0.022)):
        i = int(d * SR); env[i:] += np.exp(-(t[: n - i]) * (90 if k < 2 else 18))
    return bp(rng.standard_normal(n), 900, 5000) * env * 0.5

def bass_note(note, dur, cutoff=900):
    n = int(dur * SR)
    x = saw(hz(note), n) * 0.6 + saw(hz(note) * 1.003, n, 0.3) * 0.4 + np.sin(2 * np.pi * hz(note - 12) * np.arange(n) / SR) * 0.6
    x = lp(x, cutoff, 4)
    return x * adsr(n, 0.004, 0.12, 0.7, 0.05, hold=int(n * 0.85)) * 0.55

def pad_chord(notes, dur, cutoff=1800, bright=1.0):
    n = int(dur * SR)
    out = np.zeros((2, n))
    for k, note in enumerate(notes):
        for d, ch in ((-0.11, 0), (0.12, 1), (0.0, 0), (0.05, 1)):
            f = hz(note) * 2 ** (d / 12 * 0.3)
            out[ch] += saw(f, n, rng.random()) * 0.18
    env = adsr(n, 0.35, 0.6, 0.8, 0.8, hold=int(n * 0.92))
    for ch in (0, 1):
        out[ch] = lp(out[ch], cutoff * bright, 2) * env
    return out

def pluck(note, dur, cutoff=3200, duty=0.35):
    n = int(dur * SR); t = np.arange(n) / SR
    x = square(hz(note), n, duty) * 0.5 + saw(hz(note) * 1.005, n) * 0.3
    # a filter that closes fast: three bands of decreasing brightness, crossfaded
    a, b = lp(x, cutoff, 2), lp(x, cutoff * 0.25, 2)
    k = np.exp(-t * 14)
    return (a * k + b * (1 - k)) * np.exp(-t * 6.5) * 0.4

def lead_note(note, dur, soft=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) * 4, 0, 1)
    ph = 2 * np.pi * np.cumsum(hz(note) * vib) / SR
    tri = 2 / np.pi * np.arcsin(np.sin(ph))
    s = ((ph / (2 * np.pi)) % 1) * 2 - 1
    x = tri * (0.6 + 0.3 * soft) + s * (0.4 - 0.3 * soft)
    x = lp(x, 4200 - 2200 * soft, 2)
    return x * adsr(n, 0.02, 0.2, 0.75, 0.25, hold=int(n * 0.9)) * 0.42

# ---------- effects ----------

def reverb_ir(sec=2.4, damp=5000):
    n = int(sec * SR); t = np.arange(n) / SR
    ir = np.stack([rng.standard_normal(n), rng.standard_normal(n)]) * np.exp(-t * 3.2 / sec * 2.2)
    return np.stack([lp(ir[0], damp), lp(ir[1], damp)]) * 0.012

IR = reverb_ir()

def reverb(x, wet):
    return np.stack([fftconvolve(x[c], IR[c])[: x.shape[1]] for c in (0, 1)]) * wet

def pingpong(x, delay, fb=0.45, wet=0.35, damp=3500):
    d = int(delay * SR)
    out = np.zeros_like(x)
    tap = x.copy()
    for k in range(6):
        tap = np.stack([lp(tap[1], damp, 1), lp(tap[0], damp, 1)]) * fb  # swap sides each echo
        shifted = np.zeros_like(x)
        shifted[:, d * (k + 1):] = tap[:, : x.shape[1] - d * (k + 1)]
        out += shifted
    return out * wet

def sidechain(track, depth=0.55):
    env = np.ones(track.n)
    rel = int(track.beat * 0.6 * SR)
    curve = 1 - depth * np.exp(-np.arange(rel) / (rel / 3.5))
    for k in track.kicks:
        e = min(track.n, k + rel)
        env[k:e] = np.minimum(env[k:e], curve[: e - k])
    return env

def master(track, mix):
    """sum the buses, fold the tail onto the start (a seamless loop), limit"""
    x = hp(sum(mix[b] * track.bus[b] for b in track.bus), 28)
    loop = x[:, : track.length].copy()
    tail = x[:, track.length:]
    loop[:, : tail.shape[1]] += tail[:, : track.length]
    peak = np.max(np.abs(loop)) + 1e-9
    loop = np.tanh(loop / peak * 1.25) / np.tanh(1.25) * 0.89
    return loop

def finish_once(track, mix, fade=1.5):
    x = sum(mix[b] * track.bus[b] for b in track.bus)
    x = hp(x, 28)
    n = x.shape[1]; f = int(fade * SR)
    x[:, n - f:] *= np.linspace(1, 0, f)
    peak = np.max(np.abs(x)) + 1e-9
    return np.tanh(x / peak * 1.2) / np.tanh(1.2) * 0.89

# ---------- the song ----------

# Am - F - C - G, as pad voicings and bass roots (A2 = 45)
CHORDS = [
    ([57, 60, 64, 69], 45),  # Am
    ([57, 60, 65, 69], 41),  # F
    ([55, 60, 64, 67], 48),  # C
    ([55, 59, 62, 67], 43),  # G
]
ARP = {  # arpeggio tones per chord, an octave up
    0: [69, 72, 76, 81, 76, 72, 69, 64],
    1: [69, 72, 77, 81, 77, 72, 69, 65],
    2: [67, 72, 76, 79, 76, 72, 67, 64],
    3: [67, 71, 74, 79, 74, 71, 67, 62],
}
# the Driftwing hook: two bars over Am - F, answered over C - G (beats, MIDI, length in beats)
HOOK = [
    [(0, 76, 1.5), (1.5, 79, 0.5), (2, 81, 1), (3, 79, 1), (4, 77, 1.5), (5.5, 76, 0.5), (6, 72, 1), (7, 74, 1)],
    [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 1), (3, 71, 1), (4, 74, 2), (6, 79, 1.5), (7.5, 81, 0.5)],
]

def drums(tr, bars, fill_every=8, snare_on=True, hats=True, open_hats=True, kick_level=1.0):
    K, S, C, H, O = kick(), snare(), clap(), hat(), hat(True)
    for bar in bars:
        for beat in range(4):
            s = tr.at(bar, beat)
            tr.add('drums', s, K, gain=kick_level); tr.kicks.append(s)
            if snare_on and beat in (1, 3):
                tr.add('drums', s, S, gain=0.8); tr.add('drums', s, C, pan=0.15, gain=0.5)
            if hats:
                for sub in range(4):
                    acc = 0.9 if sub == 2 else 0.45
                    if open_hats and sub == 2 and beat % 2 == 1:
                        tr.add('drums', tr.at(bar, beat + 0.5), O, pan=-0.3, gain=0.5)
                    else:
                        tr.add('drums', tr.at(bar, beat + sub / 4), H, pan=0.3 * (1 if sub % 2 else -1), gain=acc)
        if (bar + 1) % fill_every == 0 and snare_on:
            for k in range(4):
                tr.add('drums', tr.at(bar, 3 + k / 4), S, pan=-0.2 + k * 0.13, gain=0.35 + k * 0.15)

def bassline(tr, bars, cutoff):
    for bar in bars:
        _, root = CHORDS[bar % 4]
        for e in range(8):  # driving eighths, the octave on the off-beats
            note = root + (12 if e % 2 else 0)
            tr.add('bass', tr.at(bar, e / 2), bass_note(note, tr.beat * 0.48, cutoff), gain=0.9 if e % 2 == 0 else 0.6)

def pads(tr, bars, cutoff, level=1.0):
    for bar in bars:
        notes, _ = CHORDS[bar % 4]
        tr.add('pad', tr.at(bar, 0), np.zeros(1))
        sig = pad_chord(notes, tr.beat * 4.1, cutoff)
        s = tr.at(bar, 0)
        e = min(tr.n, s + sig.shape[1])
        tr.bus['pad'][:, s:e] += sig[:, : e - s] * level

def arps(tr, bars, cutoff, level=1.0, step=0.25):
    for bar in bars:
        tones = ARP[bar % 4]
        for k in range(int(4 / step)):
            tr.add('arp', tr.at(bar, k * step), pluck(tones[k % 8], tr.beat * 0.9, cutoff), pan=0.35 * np.sin(k * 0.7), gain=level * (1.0 if k % 4 == 0 else 0.7))

def hook(tr, bars, soft=0.0, level=1.0):
    for bar in bars:
        if bar % 4 not in (0, 2):
            continue
        phrase = HOOK[0 if bar % 8 < 4 else 1] if bar % 4 == 0 else None
        if bar % 4 == 2:
            continue
        for b, note, ln in phrase:
            tr.add('lead', tr.at(bar, b), lead_note(note, tr.beat * ln * 0.98, soft), gain=level)

def render_race(variant):
    tr = Track(124, 32)
    allb = range(32)
    groove = [b for b in allb if not (b < 2)]  # two bars of pads and arp to start the loop's first pass
    drums(tr, allb, snare_on=variant != 'night' or True, open_hats=variant != 'night', kick_level=1.0 if variant != 'night' else 0.85)
    bassline(tr, allb, {'day': 1100, 'dusk': 850, 'night': 600}[variant])
    pads(tr, allb, {'day': 2400, 'dusk': 2000, 'night': 900}[variant], {'day': 0.6, 'dusk': 1.0, 'night': 1.0}[variant])
    arps(tr, allb, {'day': 4200, 'dusk': 2600, 'night': 1500}[variant], {'day': 1.0, 'dusk': 0.85, 'night': 0.8}[variant])
    if variant == 'day':
        hook(tr, [b for b in allb if 8 <= b < 16 or 24 <= b < 32], soft=0.0)
    if variant == 'dusk':
        hook(tr, [b for b in allb if 16 <= b < 32], soft=0.7, level=0.8)
    sc = sidechain(tr, 0.6)
    tr.bus['bass'] *= sc
    tr.bus['pad'] *= 1 - (1 - sc) * 0.8
    tr.bus['arp'] += pingpong(tr.bus['arp'], tr.beat * 0.75, fb=0.5 if variant == 'night' else 0.38, wet=0.5 if variant == 'night' else 0.3)
    tr.bus['lead'] += pingpong(tr.bus['lead'], tr.beat * 0.75, fb=0.3, wet=0.25)
    for b, w in (('pad', 0.35), ('arp', 0.3), ('lead', 0.35), ('drums', 0.08)):
        tr.bus[b] += reverb(tr.bus[b], w)
    mix = {'drums': 0.9, 'bass': 0.85, 'pad': 0.55, 'arp': 0.5, 'lead': 0.55, 'fx': 0.5}
    return master(tr, mix)

def render_title():
    tr = Track(100, 16)
    allb = range(16)
    pads(tr, allb, 2200, 1.0)
    arps(tr, allb, 3000, 0.9, step=0.5)
    # a soft heartbeat: kick on 1 and 3 from bar 4, hats from bar 8
    K, H = kick(), hat()
    for bar in allb:
        if bar >= 4:
            for beat in (0, 2):
                s = tr.at(bar, beat); tr.add('drums', s, K, gain=0.7); tr.kicks.append(s)
        if bar >= 8:
            for e in range(8):
                tr.add('drums', tr.at(bar, e / 2), H, pan=0.3, gain=0.35 if e % 2 else 0.2)
    bassline(tr, [b for b in allb if b >= 4], 700)
    hook(tr, [b for b in allb if b >= 8], soft=0.4)
    sc = sidechain(tr, 0.4)
    tr.bus['bass'] *= sc
    tr.bus['arp'] += pingpong(tr.bus['arp'], tr.beat * 0.75, fb=0.45, wet=0.4)
    tr.bus['lead'] += pingpong(tr.bus['lead'], tr.beat * 0.75, fb=0.35, wet=0.3)
    for b, w in (('pad', 0.45), ('arp', 0.35), ('lead', 0.4)):
        tr.bus[b] += reverb(tr.bus[b], w)
    return master(tr, {'drums': 0.8, 'bass': 0.7, 'pad': 0.7, 'arp': 0.55, 'lead': 0.6, 'fx': 0.5})

def render_results():
    tr = Track(124, 3, tail=3.0)
    # a rising arpeggio over Am - F, landing on a held C major with a cymbal swell
    run = [57, 60, 64, 69, 72, 76, 81, 84]
    for k, note in enumerate(run):
        tr.add('arp', tr.at(0, k * 0.25), pluck(note, tr.beat, 4200), pan=-0.5 + k / 7, gain=0.6 + k * 0.05)
    for k, note in enumerate([65, 69, 72, 77, 81, 84, 77, 72]):
        tr.add('arp', tr.at(0, 2 + k * 0.25), pluck(note, tr.beat, 4200), pan=0.5 - k / 7, gain=0.7)
    s = tr.at(1, 0)
    sig = pad_chord([60, 64, 67, 72, 76], tr.beat * 7, 3000)
    tr.bus['pad'][:, s:s + sig.shape[1]] += sig[:, : tr.n - s]
    tr.add('lead', s, lead_note(79, tr.beat * 3, 0.2), gain=0.9)
    tr.add('lead', tr.at(1, 3), lead_note(84, tr.beat * 4, 0.2), gain=0.9)
    tr.add('drums', s, kick(), gain=1.0)
    n = int(1.6 * SR); t = np.arange(n) / SR
    swell = hp(rng.standard_normal(n), 5000) * (t / 1.6) ** 2 * 0.3
    tr.add('fx', s - n, swell)
    tr.add('fx', s, hp(rng.standard_normal(int(2.5 * SR)), 4000) * np.exp(-np.arange(int(2.5 * SR)) / SR * 2) * 0.35)
    tr.bus['arp'] += pingpong(tr.bus['arp'], tr.beat * 0.75, fb=0.4, wet=0.35)
    for b, w in (('pad', 0.5), ('arp', 0.4), ('lead', 0.45), ('fx', 0.4)):
        tr.bus[b] += reverb(tr.bus[b], w)
    return finish_once(tr, {'drums': 0.9, 'bass': 0.8, 'pad': 0.7, 'arp': 0.6, 'lead': 0.6, 'fx': 0.6})

def write_wav(path, x):
    import wave
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    which = sys.argv[2].split(',') if len(sys.argv) > 2 else ['title', 'day', 'dusk', 'night', 'results']
    for name in which:
        x = {'title': render_title, 'results': render_results}.get(name, lambda: render_race(name))()
        fn = {'title': 'music_title', 'results': 'music_results'}.get(name, f'music_race_{name}')
        write_wav(os.path.join(out, fn + '.wav'), x)
        print(fn, f'{x.shape[1] / SR:.1f}s')
