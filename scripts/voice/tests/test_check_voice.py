#!/usr/bin/env python3
"""Builds synthetic voice packs with ffmpeg in a temporary folder and runs check-voice.py on them.

    python3 -I scripts/voice/tests/test_check_voice.py [--keep]

Each repo mimics what gen-voice leaves behind (public/voice/<id>.mp3, public/voice/index.json,
sponsor-log/voice.json). Sine tones stand in for speech: their lengths are set from each line's
text at 15 characters a second, times a chosen ratio, with chosen silence before and after.
Everything it writes goes to one temporary folder, removed at the end unless --keep is given.
Needs ffmpeg and ffprobe; the two scenarios that read the lines through tsx need the repo's
node_modules (npm install) and are skipped without it. No network.
"""

import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

CHECKER = Path(__file__).resolve().parents[1] / 'check-voice.py'
ROOT = Path(__file__).resolve().parents[3]       # the repo: its gen-voice.ts lists the real lines
NODE_MODULES = ROOT / 'node_modules'             # only for the scenarios that run tsx
WORK = Path()                                    # the temporary folder (set in main)
REPOS = Path()
CPS = 15.0

TEXT = {
    'tess_start_1': 'Sun is dropping fast. Drift to fill your nitro, then spend it on the straights.',
    'tess_ring_1': 'Through the ring!',
    'mags_pass_1': 'Stay in my mirrors, rookie.',
    'nyx_bump_1': 'Oh, you want to play?',
    'dario_flight_1': 'Magnifico! Did you see that?',
    'celeste_pass_1': 'Smooth is fast. Try it sometime.',
    'tess_long_ok_1': 'Golden hour over the old town. The cobbles get slick in the shade, so brake early, '
                      'carry the drift and save the nitro for the river straight.',
}
TAGS = {'tess_ring_1': '[happy] ', 'mags_pass_1': '[sarcastic] ', 'nyx_bump_1': '[mischievously] ',
        'dario_flight_1': '[laughs] ', 'celeste_pass_1': '[calm] '}


def ff(*args):
    subprocess.run(['nice', '-n', '19', 'ffmpeg', '-nostdin', '-v', 'error', '-y', *args], check=True)


def tone(path, total, lead=0.1, tail=0.35, freq=440, xing=True, channels=1, rate=44100):
    """An MP3 like ElevenLabs' (mono, 44.1 kHz, 64 kb/s): lead s of silence, a tone, tail s of silence."""
    body = round(total - lead - tail, 3)
    assert body > 0, (path, total, lead, tail)
    chain = []
    if lead > 0:
        chain.append(f'adelay=delays={int(round(lead * 1000))}:all=1')
    if tail > 0:
        chain.append(f'apad=pad_dur={tail}')
    ff('-f', 'lavfi', '-i', f'sine=frequency={freq}:sample_rate=44100:duration={body}',
       *(['-af', ','.join(chain)] if chain else []), '-ac', str(channels), '-ar', str(rate),
       '-c:a', 'libmp3lame', '-b:a', '64k',
       *([] if xing else ['-write_xing', '0']), str(path))


def silence(path, secs):
    ff('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(secs), '-c:a', 'libmp3lame', '-b:a', '64k', str(path))


def wav_named_mp3(path, secs):
    ff('-f', 'lavfi', '-i', f'sine=frequency=500:sample_rate=44100:duration={secs}', '-ac', '1',
       '-c:a', 'pcm_s16le', '-f', 'wav', str(path))


def frame_cut(data, frac=0.5):
    """The end of the MP3 frame nearest frac of the way through the file (MPEG-1 Layer III, after any ID3v2 tag),
    so a cut there leaves only whole frames and ffmpeg has nothing to complain about."""
    pos = 0
    if data[:3] == b'ID3':
        pos = 10 + ((data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9])
    kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
    while pos + 4 <= len(data):
        b1, b2 = data[pos + 1], data[pos + 2]
        assert data[pos] == 0xFF and (b1 & 0xFE) == 0xFA, f'no MPEG-1 Layer III frame at byte {pos}'
        n = 144000 * kbps[b2 >> 4] // [44100, 48000, 32000][(b2 >> 2) & 3] + ((b2 >> 1) & 1)
        if pos + n >= len(data) * frac:
            return pos + n
        pos += n
    return pos


def secs_for(text, ratio):
    return len(text) / CPS * ratio


def write_log(repo, texts, model='eleven_v4_turbo'):
    items = {}
    for i, t in sorted(texts.items()):
        f = repo / 'public' / 'voice' / f'{i}.mp3'
        items[i] = {'hash': 'synthetic', 'file': f'voice/{i}.mp3', 'bytes': f.stat().st_size if f.exists() else 0,
                    'date': '2026-12-15T00:00:00.000Z', 'speaker': i.split('_')[0], 'text': t,
                    'sent': TAGS.get(i, '') + t, 'model': model, 'voice': 'synthetic', 'voice_id': 'synthetic',
                    'cast': 'chosen'}
    (repo / 'sponsor-log').mkdir(parents=True, exist_ok=True)
    (repo / 'sponsor-log' / 'voice.json').write_text(json.dumps(
        {'tool': 'voice', 'service': 'ElevenLabs', 'updated': '2026-12-15T00:00:00.000Z', 'items': items}, indent=2) + '\n')


def fresh(name):
    repo = REPOS / name
    if repo.exists():
        shutil.rmtree(repo)
    (repo / 'public' / 'voice').mkdir(parents=True)
    return repo


def write_index(repo, ids):
    (repo / 'public' / 'voice' / 'index.json').write_text(json.dumps(ids) + '\n')


# ---------- the packs ----------

def build_clean():
    """Six lines plus a long one, all in line with their texts; silences up to 0.75 s."""
    repo = fresh('clean')
    v = repo / 'public' / 'voice'
    plan = {  # id: (ratio, lead, tail, freq)
        'tess_start_1': (1.00, 0.10, 0.35, 440),
        'tess_ring_1': (1.45, 0.05, 0.40, 440),
        'mags_pass_1': (0.80, 0.00, 0.25, 330),
        'nyx_bump_1': (1.60, 0.30, 0.75, 520),   # 0.75 s of silence at the end: under 0.8, passes
        'dario_flight_1': (1.90, 0.10, 0.30, 180),  # a [laughs] line runs long: 3.15 s of sound, 3.62 allowed
        'celeste_pass_1': (0.80, 0.05, 0.20, 600),  # quick: 1.46 s of sound for 32 characters (ratio 0.68)
        'tess_long_ok_1': (9.6 / secs_for(TEXT['tess_long_ok_1'], 1.0), 0.10, 0.35, 440),  # 9.6 s: under 10
    }
    for i, (ratio, lead, tail, freq) in plan.items():
        tone(v / f'{i}.mp3', secs_for(TEXT[i], ratio), lead, tail, freq)
    write_index(repo, sorted(plan))
    write_log(repo, {i: TEXT[i] for i in plan})
    return repo


BAD_TEXT = {
    'tess_short_1': TEXT['tess_start_1'],                      # 79 characters, ~5.3 s expected
    'tess_long_1': TEXT['tess_ring_1'],                        # 17 characters, ~1.1 s expected
    'tess_over10_1': ('This is the long one. ' * 9).strip()[:180],  # ~12 s expected
    'tess_lead_1': 'Lights are out soon. Keep it tidy and chase that sun.',
    'tess_tail_1': 'Lights are out soon. Keep it tidy and chase that sun.',
    'tess_silent_1': 'Thirty characters of text, ok.',
    'tess_wav_1': 'Final lap. Everything you have got.',
    'tess_orphan_1': 'Reset. Shake it off.',
    'tess_dupe_1': 'P1. Now make it stick.',
    'tess_corrupt_1': 'Lights are out soon. Keep it tidy and chase that sun.',
    'tess_cut_1': 'Clean start, no heroics in the first corner. The wing does the heavy lifting.',
    'tess_missing_1': 'Nitro is full. Spend it on a straight.',
    'tess_empty_1': 'Full nitro. Save a little for the last straight.',
    'tess_garbage_1': 'Too slow for the gate. Carry more speed onto the ramp.',
    'tess_resized_1': 'Gate ahead. Line it up and hold it steady.',
    'tess_cutnoxing_1': 'Clean start, no heroics in the first corner. The wing does the heavy lifting.',
    'tess_stereo_1': 'Lights are out soon. Keep it tidy and chase that sun.',
}

BAD_EXPECT = [  # (id, words the problem line must contain); nothing else may be flagged
    ('tess_missing_1', 'missing: listed in index.json'),
    ('tess_empty_1', 'empty file (0 bytes)'),
    ('tess_garbage_1', 'unreadable'),
    ('tess_orphan_1', 'not in index.json'),
    ('tess_short_1', 'too short for its text'),
    ('tess_long_1', 'too long for its text'),
    ('tess_over10_1', 'longer than 10 s'),
    ('tess_lead_1', 'leading silence 1.'),
    ('tess_tail_1', 'trailing silence 1.'),
    ('tess_silent_1', 'no sound in it'),
    ('tess_wav_1', 'not MP3 audio'),
    ('tess_notext_1', 'no text known'),
    ('tess_corrupt_1', 'decode errors'),
    ('tess_cut_1', 'cut short'),
    ('tess_dupe_1', 'listed twice in index.json'),
    ('../evil', 'not a plain file name'),
    ('tess_resized_1', 'but the bake log recorded'),
    ('tess_cutnoxing_1', 'but the bake log recorded'),
    ('tess_stereo_1', 'gen-voice asks for mp3_44100_64'),
]


def build_bad():
    repo = fresh('bad')
    v = repo / 'public' / 'voice'
    t = BAD_TEXT
    tone(v / 'tess_short_1.mp3', 1.2, 0.05, 0.2)                    # ratio ~0.23
    tone(v / 'tess_long_1.mp3', 3.0, 0.1, 0.3)                      # ratio ~2.6
    tone(v / 'tess_over10_1.mp3', 11.5, 0.1, 0.4)                   # ratio ~0.96 but over 10 s
    tone(v / 'tess_lead_1.mp3', 4.1, 1.5, 0.2)                      # 1.5 s before the "speech"
    tone(v / 'tess_tail_1.mp3', 4.1, 0.1, 1.4)                      # 1.4 s after it
    silence(v / 'tess_silent_1.mp3', 2.0)
    wav_named_mp3(v / 'tess_wav_1.mp3', secs_for(t['tess_wav_1'], 1.0))
    tone(v / 'tess_orphan_1.mp3', secs_for(t['tess_orphan_1'], 1.1))
    tone(v / 'tess_dupe_1.mp3', secs_for(t['tess_dupe_1'], 1.1))
    tone(v / 'tess_notext_1.mp3', 2.0)
    # corrupt: 600 random bytes in the middle of a good file
    tone(v / 'tess_corrupt_1.mp3', secs_for(t['tess_corrupt_1'], 1.0))
    b = bytearray((v / 'tess_corrupt_1.mp3').read_bytes())
    r = random.Random(7)
    mid = len(b) // 2
    for k in range(600):
        b[mid + k] = r.randrange(256)
    (v / 'tess_corrupt_1.mp3').write_bytes(bytes(b))
    # cut short: a ratio-1.6 file with its second half gone (a broken download)
    tone(v / 'tess_cut_1.mp3', secs_for(t['tess_cut_1'], 1.6))
    c = (v / 'tess_cut_1.mp3').read_bytes()
    (v / 'tess_cut_1.mp3').write_bytes(c[: len(c) // 2 + 37])
    tone(v / 'tess_resized_1.mp3', secs_for(t['tess_resized_1'], 1.0))
    tone(v / 'tess_cutnoxing_1.mp3', secs_for(t['tess_cutnoxing_1'], 1.6), xing=False)
    tone(v / 'tess_stereo_1.mp3', secs_for(t['tess_stereo_1'], 1.0), channels=2, rate=22050)
    (v / 'tess_empty_1.mp3').write_bytes(b'')
    (v / 'tess_garbage_1.mp3').write_bytes(b'<html>404 Not Found</html>\n' * 40)
    index = ['tess_short_1', 'tess_long_1', 'tess_over10_1', 'tess_lead_1', 'tess_tail_1', 'tess_silent_1',
             'tess_wav_1', 'tess_dupe_1', 'tess_dupe_1', 'tess_notext_1', 'tess_corrupt_1', 'tess_cut_1',
             'tess_missing_1', 'tess_empty_1', 'tess_garbage_1', '../evil', 'tess_resized_1',
             'tess_cutnoxing_1', 'tess_stereo_1']   # tess_orphan_1 left out
    write_index(repo, index)
    write_log(repo, t)  # every id but tess_notext_1 has its text in the log
    # after the bake: one file replaced by hand (the log keeps the old size), and a file with no
    # Xing header cut after a whole frame half way through (ffmpeg decodes what is left without a
    # word, and the ratio is still 0.8, so only the size shows it)
    log = json.loads((repo / 'sponsor-log' / 'voice.json').read_text())
    log['items']['tess_resized_1']['bytes'] += 4096
    (repo / 'sponsor-log' / 'voice.json').write_text(json.dumps(log, indent=2) + '\n')
    c = (v / 'tess_cutnoxing_1.mp3').read_bytes()
    (v / 'tess_cutnoxing_1.mp3').write_bytes(c[: frame_cut(c)])
    return repo


def build_mixed_models():
    """The clean pack, but the bake log says one line was made with eleven_multilingual_v2."""
    src = REPOS / 'clean'
    repo = fresh('mixed-models')
    for f in (src / 'public' / 'voice').iterdir():
        shutil.copy(f, repo / 'public' / 'voice' / f.name)
    ids = json.loads((src / 'public' / 'voice' / 'index.json').read_text())
    write_log(repo, {i: TEXT[i] for i in ids})
    log = json.loads((repo / 'sponsor-log' / 'voice.json').read_text())
    log['items']['mags_pass_1']['model'] = 'eleven_multilingual_v2'
    log['items']['mags_pass_1']['sent'] = TEXT['mags_pass_1']  # that model is sent no tag
    (repo / 'sponsor-log' / 'voice.json').write_text(json.dumps(log, indent=2) + '\n')
    return repo


def build_lines_only():
    """The clean pack without a bake log: texts come from --lines."""
    src = REPOS / 'clean'
    repo = fresh('lines-only')
    for f in (src / 'public' / 'voice').iterdir():
        shutil.copy(f, repo / 'public' / 'voice' / f.name)
    texts = {i: TEXT[i] for i in json.loads((src / 'public' / 'voice' / 'index.json').read_text())}
    (WORK / 'lines.json').write_text(json.dumps(texts, indent=2) + '\n')
    wrong = dict(texts)
    wrong['tess_ring_1'] = TEXT['tess_long_ok_1']  # a much longer text than the file says
    (WORK / 'lines-wrong.tsv').write_text(''.join(f'{i}\ttess\t{t}\n' for i, t in wrong.items()))
    return repo


FAKE_GEN_VOICE = """// Stand-in for scripts/gen-voice.ts: check-voice only calls planVoiceJobs().
export function planVoiceJobs() {
  const L = (id: string, who: string, text: string) => ({ id, who, text, group: 'g', baseGroup: 'g', tag: '', sent: text });
  const lines = [
    L('tess_a_1', 'tess', 'Lights are out soon. Keep it tidy and chase that sun.'),
    L('tess_b_1', 'tess', 'Final lap. Everything you have got.'),
    L('tess_c_1', 'tess', 'Reset. Shake it off.'),
  ];
  return { lines, wanted: lines, speakers: ['tess'], model: 'eleven_v4' };
}
"""


def build_tsx_repo():
    """Texts from 'gen-voice' through tsx: a changed line, a stray file, an unbaked line."""
    repo = fresh('tsx-repo')
    (repo / 'scripts').mkdir()
    (repo / 'scripts' / 'gen-voice.ts').write_text(FAKE_GEN_VOICE)
    os.symlink(NODE_MODULES, repo / 'node_modules')
    v = repo / 'public' / 'voice'
    old_b = 'Last lap now. Give it everything you have got.'
    tone(v / 'tess_a_1.mp3', secs_for('Lights are out soon. Keep it tidy and chase that sun.', 1.0))
    tone(v / 'tess_b_1.mp3', secs_for(old_b, 1.0))
    tone(v / 'tess_x_1.mp3', 2.0)
    write_index(repo, ['tess_a_1', 'tess_b_1', 'tess_x_1'])
    write_log(repo, {'tess_a_1': 'Lights are out soon. Keep it tidy and chase that sun.', 'tess_b_1': old_b})
    return repo


PILOT = ['tess_start_1', 'mags_pass_1', 'nyx_pass_1', 'dario_flight_1', 'celeste_pass_1']


def load_checker():
    import importlib.util
    spec = importlib.util.spec_from_file_location('check_voice', CHECKER)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def build_real_lines():
    """Synthetic files for five real line ids, texts from the real gen-voice.ts via tsx."""
    repo = fresh('real-lines')
    for name in ('scripts', 'src', 'package.json', 'tsconfig.json'):
        if (ROOT / name).exists():
            os.symlink(ROOT / name, repo / name)
    os.symlink(NODE_MODULES, repo / 'node_modules')
    lines, err = load_checker().texts_from_gen_voice(repo)
    assert lines is not None, err
    v = repo / 'public' / 'voice'
    pilot = [i for i in PILOT if i in lines]
    assert len(pilot) == 5, pilot
    for i in pilot:  # all in line with their texts, but dario_flight_1 is 2.5 times too long
        tone(v / f'{i}.mp3', secs_for(lines[i], 2.5 if i == 'dario_flight_1' else 1.0), 0.08, 0.3)
    write_index(repo, sorted(pilot))
    return repo, lines, pilot


# ---------- running and judging ----------

def check(repo, *opts):
    r = subprocess.run([sys.executable, '-I', str(CHECKER), str(repo), *opts], capture_output=True, text=True)
    lines = [l for l in r.stdout.splitlines() if l.strip()]
    problems = [l for l in lines if not l.startswith('check-voice:') and not l.startswith('  ')]
    return r.returncode, problems, r.stdout, r.stderr


def judge(name, code, problems, out, err, want_code, expect, quiet=False):
    ok = True
    report = [f'=== {name}: exit {code} (want {want_code})']
    if code != want_code:
        ok = False
    matched = set()
    for key, words in expect:
        hit = [p for p in problems if p.startswith(key + ': ') and words in p]
        if not quiet or not hit:
            report.append(f'  {"caught " if hit else "MISSED "} {key}: {words}')
        if not hit:
            ok = False
        matched.update(hit)
    extra = [p for p in problems if p not in matched]
    for p in extra:
        report.append(f'  UNEXPECTED {p}')
        ok = False
    if quiet:
        report.append(f'  caught all {len(matched)} of {len(expect)} expected problems' if len(matched) == len(expect)
                      else f'  caught {len(matched)} of {len(expect)}')
    report.append('  --- checker output' + (' (first 4 and last 2 lines) ---' if quiet else ' ---'))
    shown = out.splitlines()
    if quiet and len(shown) > 6:
        shown = shown[:4] + [f'... {len(shown) - 6} more ...'] + shown[-2:]
    report.extend('  | ' + l for l in shown)
    if err.strip():
        report.extend('  ! ' + l for l in err.splitlines())
    report.append(f'  => {"PASS" if ok else "FAIL"}')
    print('\n'.join(report))
    return ok


def main(argv=None):
    global WORK, REPOS
    args = sys.argv[1:] if argv is None else argv
    keep = '--keep' in args
    if any(a != '--keep' for a in args):
        print('usage: test_check_voice.py [--keep]', file=sys.stderr)
        return 2
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            print(f'test_check_voice: {tool} is not installed', file=sys.stderr)
            return 2
    WORK = Path(tempfile.mkdtemp(prefix='check-voice-tests-'))
    REPOS = WORK / 'repos'
    REPOS.mkdir()
    (WORK / 'tmp').mkdir()
    os.environ['TMPDIR'] = str(WORK / 'tmp')
    try:
        return run_all()
    finally:
        if keep:
            print(f'(kept {WORK})')
        else:
            shutil.rmtree(WORK, ignore_errors=True)


def run_all():
    tsx = (NODE_MODULES / '.bin' / 'tsx').exists()
    clean = build_clean()
    bad = build_bad()
    lines_only = build_lines_only()
    results = []
    results.append(judge('clean pack, texts from sponsor-log/voice.json, --model eleven_v4_turbo',
                         *check(clean, '--model', 'eleven_v4_turbo'), 0, []))
    results.append(judge('bad pack (every kind of problem)', *check(bad), 1, BAD_EXPECT))
    results.append(judge('clean pack without a log, texts from --lines JSON', *check(lines_only, '--lines', str(WORK / 'lines.json')), 0, []))
    results.append(judge('same pack, --lines TSV giving tess_ring_1 a much longer text', *check(lines_only, '--lines', str(WORK / 'lines-wrong.tsv')), 1,
                         [('tess_ring_1', 'too short for its text')]))
    if tsx:
        results.append(judge('texts from gen-voice via tsx, with --all', *check(build_tsx_repo(), '--all'), 1,
                             [('tess_b_1', 'text changed since this file was made'),
                              ('tess_x_1', 'not one of the radio lines'),
                              ('tess_c_1', 'no voice file')]))
    results.append(judge('no public/voice/index.json at all', *check_no_index(), 1,
                         [('index.json', 'public/voice/index.json is missing')]))
    results.append(judge('clean pack, --all --no-tsx: the radio list is unknown, so --all must say so',
                         *check(lines_only, '--all', '--no-tsx'), 1,
                         [('gen-voice', "can't list the radio lines")]
                         + [(i, 'no text known for this line, so its length can\'t be checked (--no-tsx was given)')
                            for i in sorted(TEXT)]))
    mixed = build_mixed_models()
    results.append(judge('clean files, but the log says mags_pass_1 was made with another model; --model eleven_v4_turbo',
                         *check(mixed, '--model', 'eleven_v4_turbo'), 1,
                         [('mags_pass_1', 'made with eleven_multilingual_v2, not eleven_v4_turbo')]))
    results.append(judge('same pack, --model eleven_v4_turbo,eleven_multilingual_v2 allows both',
                         *check(mixed, '--model', 'eleven_v4_turbo,eleven_multilingual_v2'), 0, []))
    if tsx:
        real, lines, pilot = build_real_lines()
        print(f'(the real gen-voice.ts lists {len(lines)} radio lines from '
              f'{len({i.split("_")[0] for i in lines})} speakers)')
        results.append(judge(f'real line list from gen-voice.ts via tsx, --all ({len(lines)} lines, files for 5)',
                             *check(real, '--all'), 1,
                             [('dario_flight_1', 'too long for its text')]
                             + [(i, 'no voice file') for i in sorted(lines) if i not in pilot], quiet=True))
    skipped = '' if tsx else f' (2 skipped: no {NODE_MODULES / ".bin" / "tsx"}; run npm install to run them)'
    print(f'\n{sum(results)} of {len(results)} scenarios passed{skipped}')
    return 0 if all(results) else 1


def check_no_index():
    repo = fresh('no-index')
    return check(repo)


if __name__ == '__main__':
    sys.exit(main())
