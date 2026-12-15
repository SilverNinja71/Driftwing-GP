#!/usr/bin/env python3
"""Speech-like cases for check-voice.py, made with numpy + ffmpeg (no network).

    python3 -I scripts/voice/tests/test_check_voice_speech.py [--keep] [CHECKER]
                                                    (default: scripts/voice/check-voice.py)

Unlike test_check_voice.py (plain sine tones), the "speech" here is a harmonic complex with
vibrato and a syllable-rate swell, with ElevenLabs-like padding (0.3 s before, 0.35 s after) and
sentence pauses inside. Each case lists the problems it must raise; anything else is a failure.
Several "far longer than the text" shapes are included, because a duration check that only
looks at total length / text length can miss them; so are a clipped line, a hot clean one, and
a file in the wrong format. Everything it writes goes to one temporary folder, removed at the
end unless --keep is given. Skipped (exit 0) without numpy.
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    import numpy as np
except ImportError:
    print('test_check_voice_speech: skipped: needs numpy (pip install numpy)')
    sys.exit(0)

ARGS = [a for a in sys.argv[1:] if a != '--keep']
KEEP = '--keep' in sys.argv[1:]
CHECKER = Path(ARGS[0]).resolve() if ARGS else Path(__file__).resolve().parents[1] / 'check-voice.py'
WORK = Path()                       # the temporary folder (set in main)
REPO = Path()
SR = 44100
CPS = 15.0
rng = np.random.default_rng(2026)


def speech(secs, f0=185.0):
    t = np.arange(int(secs * SR)) / SR
    f = f0 * (1 + 0.04 * np.sin(2 * np.pi * 5.1 * t))            # vibrato
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.55 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.2 * np.sin(5 * ph)
    env = 0.55 + 0.45 * np.sin(2 * np.pi * 4.2 * t) ** 2          # syllables, never silent
    ramp = np.minimum(1, np.minimum(t, t[::-1] if len(t) else t) / 0.02)
    return 0.22 * x * env * ramp


def silence(secs):
    return np.zeros(int(secs * SR))


def noise(secs, dbfs):
    return rng.standard_normal(int(secs * SR)) * 10 ** (dbfs / 20)


def laugh(secs):
    """Breathy bursts at 5 Hz with breath between them (audible, never below -40 dB)."""
    t = np.arange(int(secs * SR)) / SR
    gate = (np.sin(2 * np.pi * 5 * t) > 0).astype(float)
    return noise(secs, -14) * (0.08 + 0.92 * gate)


def mp3(path, *parts, rate=SR, channels=1):
    x = np.concatenate(parts).astype(np.float32)
    args = ['nice', '-n', '19', 'ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR),
            '-ac', '1', '-i', '-', '-ar', str(rate), '-ac', str(channels), '-c:a', 'libmp3lame', '-b:a', '64k', str(path)]
    subprocess.run(args, input=x.tobytes(), check=True)


def at_peak(x, dbfs):
    """x scaled so its peak is at dbfs."""
    return x * (10 ** (dbfs / 20) / np.max(np.abs(x)))


def pad(*parts):
    return (silence(0.30), *parts, silence(0.35))


def exp(text):
    return len(text) / CPS


TEXT = {
    # all fine
    'ok_two_sentences': 'Lights are out soon. Keep it tidy and chase that sun.',
    'ok_long_line': 'Golden hour over the harbour. Brake early for the quay, carry the drift, and save your nitro for the last straight.',
    'ok_fast_excited': 'Beautiful landing! That is time in the bank.',
    'ok_slow_calm': 'Lost the lead. Plenty of road left, stay calm.',
    'ok_short_laugh': 'Ciao! My city, my line.',
    'ok_pause_1s': 'Square up to the ramp, or the gate stays shut. Try it again.',
    'ok_short_line_slow': 'Through the ring!',
    'ok_hot': 'Nitro is full. Spend it on a straight.',
    # made some other way: stereo at 22.05 kHz (gen-voice asks for mono at 44.1 kHz)
    'stereo_22k': 'New car in the garage. Have a look.',
    # clipped: eight times too loud, cut off at full scale (decodes at about +0.8 dBFS: MP3 overshoots flat tops)
    'clipped': 'Full nitro. Save a little for the last straight.',
    # far longer than the text, in five shapes
    'long_continuous': 'Too slow. Sun is going down.',
    'long_dead_air': 'Clean start, no heroics in the first corner. The wing does the heavy lifting here.',
    'long_quiet_tail': 'Drift zone ahead. Every slide counts double in here, go.',
    'long_extra_speech': 'Over the line. We will find the time, run it again for me.',
    'long_short_line': 'P1. Now make it stick.',
    # too short: the second sentence never came
    'short_half_missing': 'Clean start, no heroics in the first corner. The wing does the heavy lifting.',
    # other
    'id3_only': 'Reset. Shake it off.',
}
TAGS = {'ok_short_laugh': '[laughs] ', 'ok_slow_calm': '[calm] ', 'ok_fast_excited': '[excited] '}


def build():
    v = REPO / 'public' / 'voice'
    v.mkdir(parents=True)
    T = TEXT
    mp3(v / 'ok_two_sentences.mp3', *pad(speech(1.3), silence(0.45), speech(2.0)))
    mp3(v / 'ok_long_line.mp3', *pad(speech(1.9), silence(0.5), speech(3.4), silence(0.35), speech(2.0)))
    mp3(v / 'ok_fast_excited.mp3', *pad(speech(0.9), silence(0.3), speech(1.2)))         # ~19 chars/s
    mp3(v / 'ok_slow_calm.mp3', *pad(speech(1.3), silence(0.6), speech(2.3)))           # ~11 chars/s
    mp3(v / 'ok_short_laugh.mp3', *pad(laugh(1.2), silence(0.2), speech(1.5)))          # total ratio 2.3; 2.9 s of sound
    mp3(v / 'ok_pause_1s.mp3', *pad(speech(2.6), silence(1.0), speech(1.0)))
    mp3(v / 'stereo_22k.mp3', *pad(speech(2.4)), rate=22050, channels=2)
    mp3(v / 'ok_hot.mp3', *pad(at_peak(speech(2.5), -1.0)))                              # peaks at -1 dBFS: fine
    mp3(v / 'clipped.mp3', *pad(np.clip(speech(3.0) * 8, -1.0, 1.0)))                  # flat tops at full scale
    mp3(v / 'ok_short_line_slow.mp3', *pad(speech(1.6)))                                  # 2.25 s, 1.99 (1.1 s expected)
    mp3(v / 'long_continuous.mp3', *pad(speech(6.5)))                                     # 3.4x
    mp3(v / 'long_dead_air.mp3', *pad(speech(2.4), silence(3.6), speech(2.7)))           # 9.35 s, total ratio 1.71
    mp3(v / 'long_quiet_tail.mp3', silence(0.3), speech(3.9), noise(3.0, -42), silence(0.15))  # 7.35 s, 1.97
    mp3(v / 'long_extra_speech.mp3', *pad(speech(3.2), silence(0.4), speech(3.4)))       # 7.65 s, 1.98
    mp3(v / 'long_short_line.mp3', *pad(speech(3.4)))                                     # 4.05 s for 22 characters, 2.76
    mp3(v / 'short_half_missing.mp3', *pad(speech(2.4)))                                  # 3.05 s, 0.59
    # an ID3 tag and nothing else (a broken download that kept its header)
    (v / 'id3_only.mp3').write_bytes(b'ID3\x04\x00\x00\x00\x00\x00\x00' + b'\x00' * 64)
    ids = sorted(T)
    (v / 'index.json').write_text(json.dumps(ids) + '\n')
    items = {}
    for i in ids:
        f = v / f'{i}.mp3'
        items[i] = {'hash': 'synthetic', 'file': f'voice/{i}.mp3', 'bytes': f.stat().st_size, 'date': '2026-12-15T00:00:00Z',
                    'speaker': 'tess', 'text': T[i], 'sent': TAGS.get(i, '') + T[i], 'model': 'eleven_v4_turbo',
                    'voice': 'synthetic', 'voice_id': 'synthetic', 'cast': 'chosen'}
    (REPO / 'sponsor-log').mkdir()
    (REPO / 'sponsor-log' / 'voice.json').write_text(json.dumps({'tool': 'voice', 'service': 'ElevenLabs', 'updated': '',
                                                                 'items': items}, indent=2) + '\n')
    # a --lines file with the same texts (tags included, as gen-voice sends them), for the no-log route
    (WORK / 'lines.tsv').write_text(''.join(f'{i}\ttess\t{TAGS.get(i, "")}{T[i]}\n' for i in ids))
    # the same files with no bake log at all
    shutil.copytree(REPO / 'public', WORK / 'repo-nolog' / 'public')


EXPECT = [  # (id, words the problem line must contain)
    ('long_continuous', 'too long'),
    ('long_dead_air', 'silence of 3.'),     # 8.7 s of sound for 82 characters is within 1.7x: the gap gives it away
    ('long_quiet_tail', 'too long'),
    ('long_extra_speech', 'too long'),
    ('long_short_line', 'too long'),
    ('short_half_missing', 'too short'),
    ('id3_only', 'unreadable'),
    ('stereo_22k', 'gen-voice asks for mp3_44100_64'),
    ('clipped', 'may be clipped'),
]
# without the tag, the laugh line's 2.9 s of sound is over 1.7 x 1.53 s
EXPECT_NO_TAGS = EXPECT + [('ok_short_laugh', 'too long')]


def run(*opts, repo=None):
    r = subprocess.run([sys.executable, '-I', str(CHECKER), str(repo or REPO), *opts], capture_output=True, text=True)
    out = [l for l in r.stdout.splitlines() if l.strip()]
    probs = [l for l in out if not l.startswith('check-voice:') and not l.startswith('  ')]
    return r.returncode, probs, r.stdout, r.stderr


def judge(name, opts, want_code, expect, repo=None):
    code, probs, out, err = run(*opts, repo=repo)
    ok = code == want_code
    lines = [f'=== {name}: exit {code} (want {want_code})']
    used = set()
    for key, words in expect:
        hit = [p for p in probs if p.startswith(key + ': ') and words in p]
        lines.append(f'  {"caught " if hit else "MISSED "} {key}: {words}')
        ok &= bool(hit)
        used.update(hit)
    for p in probs:
        if p not in used:
            lines.append(f'  UNEXPECTED {p}')
            ok = False
    lines += ['  | ' + l for l in out.splitlines()] + ['  ! ' + l for l in err.splitlines() if l.strip()]
    lines.append(f'  => {"PASS" if ok else "FAIL"}')
    print('\n'.join(lines))
    return ok


def main():
    global WORK, REPO
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            print(f'test_check_voice_speech: {tool} is not installed', file=sys.stderr)
            return 2
    print(f'checker: {CHECKER}')
    WORK = Path(tempfile.mkdtemp(prefix='check-voice-tests-'))
    REPO = WORK / 'repo'
    (WORK / 'tmp').mkdir()
    os.environ['TMPDIR'] = str(WORK / 'tmp')
    try:
        build()
        tagless = WORK / 'lines-notags.tsv'
        tagless.write_text(''.join(f'{i}\ttess\t{t}\n' for i, t in sorted(TEXT.items())))
        res = [
            judge('fresh pack, texts from the bake log, -v', ['-v', '--no-tsx'], 1, EXPECT),
            judge('same pack, texts from --lines TSV', ['--lines', str(WORK / 'lines.tsv')], 1, EXPECT),
            judge('same files, no bake log, --lines TSV with the delivery tags', ['--lines', str(WORK / 'lines.tsv')], 1,
                  EXPECT, repo=WORK / 'repo-nolog'),
            judge('same files, no bake log, --lines TSV without tags (the laugh gets no extra time)',
                  ['--lines', str(tagless)], 1, EXPECT_NO_TAGS, repo=WORK / 'repo-nolog'),
            judge('same pack, --max-peak 2: the clipped line passes, so the limit is what flags it',
                  ['--no-tsx', '--max-peak', '2'], 1, [e for e in EXPECT if e[0] != 'clipped']),
        ]
        print(f'\n{sum(res)} of {len(res)} scenarios passed')
        return 0 if all(res) else 1
    finally:
        if KEEP:
            print(f'(kept {WORK})')
        else:
            shutil.rmtree(WORK, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
