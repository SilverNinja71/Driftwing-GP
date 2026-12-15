#!/usr/bin/env python3
"""Post-bake check for Driftwing GP's radio voice files (scripts/gen-voice.ts output).

    python3 scripts/voice/check-voice.py REPO [--all] [options]

Reads REPO/public/voice/index.json and every REPO/public/voice/*.mp3, and prints one line per
problem, "<id>: <what is wrong>", then a one-line summary. Exits 1 if anything was flagged,
0 if nothing was, 2 if it couldn't run (bad arguments, no ffmpeg).

It flags:
  - index.json missing, not JSON, not a list of line ids, an id listed twice or not a plain name;
  - an index entry with no file, and an .mp3 that isn't in the index (the game never plays it);
  - an empty, unreadable or non-MP3 file, decode errors, or a file with no sound in it;
  - a file that isn't mono at 44.1 kHz (gen-voice asks ElevenLabs for mp3_44100_64);
  - a peak over --max-peak (0 dBFS): the voice may be clipped (ffmpeg astats, on the decoded audio);
  - speech out of line with the line's text. Expected seconds = characters of the plain text
    (delivery tags such as [calm] removed) / 15. The speech is the file minus its leading and
    trailing silence, so the padding ElevenLabs adds doesn't count. Too short: speech under
    0.6 x expected (over 25 characters a second: words are missing). Too long: speech over
    1.7 x expected and over expected + 0.75 s (+ 1 s more when the line's delivery tag is a
    sound such as [laughs] or [sighs]). Also any file over 10 s;
  - leading or trailing silence over 0.8 s (ffmpeg silencedetect, quieter than -50 dB);
  - dead air: a silence over 1.2 s inside the line (between its first and last sound);
  - a line whose text changed since its file was made (when both texts are known);
  - a file whose size differs from the size gen-voice logged when it made it;
  - with --all: radio lines that have no file at all;
  - with --model M[,M2]: files the log says another model made (gen-voice never switches model,
    but a run with another --model, or a file made before, can leave a set that mixes models).

Each line's text comes from --lines FILE if given; otherwise from REPO/sponsor-log/voice.json
(gen-voice records the plain text of every file it makes, and the text it sent with its tag);
and for anything still missing, from gen-voice's own planVoiceJobs(), run through the repo's
tsx (no network, nothing written). The thresholds are guesses until real files exist: run -v on
the pilot and adjust --min-ratio, --max-ratio, --slack, --max-gap and --max-peak if real lines sit
near them. Its tests are in scripts/voice/tests/ (see docs/VOICE_BAKE.md).
Needs Python 3.8+ (standard library only), ffprobe and ffmpeg.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

TAG = re.compile(r'\[[^\[\]]*\]\s*')
# delivery tags that add a sound of their own (a laugh, a sigh), so the line runs longer
SOUND_TAG = re.compile(r'\[[^\[\]]*(laugh|sigh|exhale|snort|wheez|giggl|chuckl|cry|crying|gasp|breath)[^\[\]]*\]', re.I)
SAFE_ID = re.compile(r'^[A-Za-z0-9_-]+$')
LEVEL = re.compile(r'\[(panic|fatal|error)\]\s*(.*)')
SIL_START = re.compile(r'silence_start:\s*(-?[0-9.]+)')
SIL_END = re.compile(r'silence_end:\s*(-?[0-9.]+)')
PEAK = re.compile(r'Peak level dB:\s*(-?(?:[0-9.]+|inf))')
EDGE = 0.05            # s: a silence this close to either end counts as touching it
DETECT_MIN = 0.05      # s: silencedetect's shortest silence (lets us measure short pads too)
PCM_RATE = 8000        # decoded to 8 kHz mono s16 only to count samples for the duration
MARK = '@@DRIFTWING_VOICE_LINES@@'

# Run by tsx inside the repo: gen-voice's own list of lines (the same call its dry run makes).
TSX_SNIPPET = """
import { pathToFileURL } from 'node:url';
const mod = await import(pathToFileURL(process.argv[2]).href);
const { lines } = mod.planVoiceJobs({});
process.stdout.write('\\n%s' + JSON.stringify(lines.map((l) => ({ id: l.id, who: l.who, text: l.text, sent: l.sent }))));
""" % MARK


def plain(text):
    """The words as the subtitle shows them: delivery tags such as [calm] removed."""
    return re.sub(r'\s+', ' ', TAG.sub('', text)).strip()


def short(text, n=60):
    text = text.replace('\n', ' ')
    return text if len(text) <= n else text[: n - 1] + '…'


# ---------- where each line's text comes from ----------

def texts_from_file(path):
    """--lines: JSON {id: text} or [{id, text}], or TSV with the id first and the text last."""
    raw = Path(path).read_text(encoding='utf-8')
    first = raw.lstrip()[:1]
    if path.lower().endswith('.json') or (first and first in '{['):
        data = json.loads(raw)
        if isinstance(data, dict):
            return {str(k): str(v) for k, v in data.items()}
        return {str(x['id']): str(x['text']) for x in data}
    out = {}
    for row in raw.splitlines():
        cols = row.split('\t')
        if len(cols) >= 2 and cols[0].strip():
            out[cols[0].strip()] = cols[-1]
    return out


def read_log(repo):
    """sponsor-log/voice.json: gen-voice writes {items: {id: {text, sent, bytes, model, ...}}}.

    Returns (texts by id, raw entries by id, error or None)."""
    p = repo / 'sponsor-log' / 'voice.json'
    if not p.exists():
        return {}, {}, None
    try:
        items = json.loads(p.read_text(encoding='utf-8')).get('items', {})
        if not isinstance(items, dict):
            raise ValueError('its "items" is not an object')
    except (ValueError, AttributeError, OSError) as e:
        return {}, {}, f'not readable as gen-voice\'s log ({e})'
    entries = {k: v for k, v in items.items() if isinstance(v, dict)}
    texts = {}
    for k, v in entries.items():
        if isinstance(v.get('text'), str):
            texts[k] = v['text']
        elif isinstance(v.get('sent'), str):
            texts[k] = plain(v['sent'])
    return texts, entries, None


def texts_from_gen_voice(repo, timeout=240):
    """Every radio line's plain text, {id: text}, from gen-voice's planVoiceJobs() via tsx."""
    lines, err = lines_from_gen_voice(repo, timeout)
    return ({i: x['text'] for i, x in lines.items()} if lines is not None else None), err


def lines_from_gen_voice(repo, timeout=240):
    """Every radio line, {id: {text, sent}}, from gen-voice's planVoiceJobs() run with the repo's own
    tsx. sent is the text with the delivery tag gen-voice's default model would be sent."""
    gen = repo / 'scripts' / 'gen-voice.ts'
    if not gen.exists():
        return None, 'the repo has no scripts/gen-voice.ts'
    local = repo / 'node_modules' / '.bin' / 'tsx'
    if local.exists():
        cmd = [str(local)]
    elif shutil.which('npx'):
        cmd = [shutil.which('npx'), '--no-install', 'tsx']
    else:
        return None, 'neither node_modules/.bin/tsx nor npx was found'
    with tempfile.TemporaryDirectory(prefix='check-voice-') as d:
        snippet = Path(d) / 'voice-lines.mts'
        snippet.write_text(TSX_SNIPPET, encoding='utf-8')
        try:
            r = subprocess.run(cmd + [str(snippet), str(gen)], cwd=str(repo), capture_output=True,
                               text=True, timeout=timeout)
        except (OSError, subprocess.TimeoutExpired) as e:
            return None, f'running tsx failed: {e}'
    if r.returncode != 0 or MARK not in r.stdout:
        err = [l for l in (r.stderr or '').splitlines() if l.strip()]
        return None, f'tsx could not list the lines: {short(err[-1] if err else "no output", 160)}'
    try:
        data = json.loads(r.stdout.split(MARK, 1)[1])
        return {x['id']: {'text': x['text'], 'sent': x.get('sent') or x['text']} for x in data}, None
    except (ValueError, KeyError, TypeError) as e:
        return None, f'unexpected output from gen-voice: {e}'


# ---------- one file ----------

def run(cmd, binary=False):
    return subprocess.run(cmd, capture_output=True, text=not binary, timeout=120)


def inspect(path, noise_db):
    """ffprobe for the stream, one ffmpeg decode for the duration, silences and decode errors."""
    info = {'problems': []}
    pr = run(['ffprobe', '-v', 'error', '-show_entries',
              'stream=codec_type,codec_name,sample_rate,channels:format=format_name,duration,bit_rate',
              '-of', 'json', str(path)])
    meta = {}
    if pr.returncode == 0:
        try:
            meta = json.loads(pr.stdout)
        except ValueError:
            meta = {}
    audio = [s for s in meta.get('streams', []) if s.get('codec_type') == 'audio']
    if pr.returncode != 0 or not audio:
        why = [l.replace(str(path) + ': ', '') for l in (pr.stderr or '').strip().splitlines()]
        info['problems'].append('unreadable: ' + (short(why[-1], 120) if why else 'ffprobe finds no audio stream'))
        return info
    codec = audio[0].get('codec_name', '?')
    fmt = meta.get('format', {}).get('format_name', '?')
    info.update(codec=codec, rate=audio[0].get('sample_rate'), channels=audio[0].get('channels'),
                bit_rate=meta.get('format', {}).get('bit_rate'))
    if codec != 'mp3':
        info['problems'].append(f'not MP3 audio: ffprobe finds {codec} in a {fmt} file (the game fetches .mp3)')
    elif str(info['channels']) != '1' or str(info['rate']) != '44100':
        info['problems'].append(f'{info["channels"]} channel(s) at {info["rate"]} Hz: gen-voice asks for mp3_44100_64 '
                                f'(mono, 44.1 kHz), so this file was made some other way')

    dec = run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-loglevel', 'level+info', '-i', str(path),
               '-vn', '-af', f'astats=metadata=0,silencedetect=noise={noise_db}dB:d={DETECT_MIN}',
               '-ac', '1', '-ar', str(PCM_RATE), '-f', 's16le', '-'], binary=True)
    log = dec.stderr.decode('utf-8', 'replace')
    errors = [m.group(2).strip() for m in map(LEVEL.search, log.splitlines()) if m]
    samples = len(dec.stdout) // 2
    duration = samples / PCM_RATE
    if dec.returncode != 0 or errors:
        first = errors[0] if errors else f'ffmpeg exited with {dec.returncode}'
        more = f' (+{len(errors) - 1} more)' if len(errors) > 1 else ''
        info['problems'].append(f'decode errors: {short(first, 120)}{more}')
    if 'filesize and duration do not match' in log:
        info['problems'].append('cut short: its MP3 header promises more audio than the file holds')
    if samples == 0:
        info['problems'].append('unreadable: no audio could be decoded')
        return info
    info['duration'] = duration
    # astats prints each channel's numbers, then an Overall block: its peak is the last one
    peaks = PEAK.findall(log)
    if peaks:
        info['peak'] = float(peaks[-1])

    spans = []  # [start, end or None], in order
    for line in log.splitlines():
        s = SIL_START.search(line)
        if s:
            spans.append([max(0.0, float(s.group(1))), None])
            continue
        e = SIL_END.search(line)
        if e:
            end = min(duration, float(e.group(1)))
            if spans and spans[-1][1] is None:
                spans[-1][1] = end
            else:
                spans.append([0.0, end])
    lead = tail = 0.0
    if spans and spans[0][0] <= EDGE:
        lead = spans[0][1] if spans[0][1] is not None else duration
    if spans and (spans[-1][1] is None or spans[-1][1] >= duration - EDGE):
        tail = duration - spans[-1][0]
    info['lead'], info['tail'] = lead, tail
    info['silent'] = bool(spans) and spans[0][0] <= EDGE and (spans[0][1] is None or spans[0][1] >= duration - EDGE)
    # the speech: from the first sound to the last, so ElevenLabs' padding doesn't count
    info['speech'] = max(0.0, duration - lead - tail)
    # dead air: the longest silence between the first and the last sound
    inner = [s for s in spans if s[0] > EDGE and s[1] is not None and s[1] < duration - EDGE]
    info['gap'] = max((s[1] - s[0] for s in inner), default=0.0)
    return info


def fmt_peak(peak):
    return 'unknown' if peak is None else f'{peak:+.2f} dBFS'


# ---------- the whole set ----------

def main(argv=None):
    ap = argparse.ArgumentParser(description='Check the baked radio voice files of a Driftwing GP checkout.')
    ap.add_argument('repo', help='the repo (or worktree) whose public/voice/ to check')
    ap.add_argument('--lines', help='JSON {id: text} / [{id, text}] or TSV (id first, text last) to use as the texts')
    ap.add_argument('--no-tsx', action='store_true', help="don't ask gen-voice (via tsx) for texts missing from the log")
    ap.add_argument('--all', action='store_true', help='also flag radio lines that have no voice file')
    ap.add_argument('--model', help='flag files the bake log says were made with any other model '
                                    '(comma-separated list, e.g. eleven_v4_turbo,eleven_v4)')
    ap.add_argument('--cps', type=float, default=15.0, help='characters per second for the expected length (15)')
    ap.add_argument('--min-ratio', type=float, default=0.6,
                    help='flag speech/expected below this (0.6): words are missing')
    ap.add_argument('--max-ratio', type=float, default=1.7,
                    help='flag speech/expected above this (1.7), if it is also over expected + --slack')
    ap.add_argument('--slack', type=float, default=0.75,
                    help='seconds over the expected length always allowed, for short lines (0.75)')
    ap.add_argument('--tag-slack', type=float, default=1.0,
                    help='more seconds allowed when the delivery tag is a sound such as [laughs] or [sighs] (1.0)')
    ap.add_argument('--max-gap', type=float, default=1.2,
                    help='flag a silence inside the line (dead air) longer than this (1.2 s)')
    ap.add_argument('--max-seconds', type=float, default=10.0, help='flag any file longer than this (10)')
    ap.add_argument('--max-silence', type=float, default=0.8, help='flag leading or trailing silence over this (0.8 s)')
    ap.add_argument('--noise', type=float, default=-50.0, help='silence is quieter than this many dB (-50)')
    ap.add_argument('--max-peak', type=float, default=0.0,
                    help='flag a decoded peak above this many dBFS (0): the voice may be clipped')
    ap.add_argument('--jobs', type=int, default=2, help='files checked at once (2)')
    ap.add_argument('-v', '--verbose', action='store_true', help='print every file\'s numbers too')
    a = ap.parse_args(argv)

    for tool in ('ffprobe', 'ffmpeg'):
        if not shutil.which(tool):
            print(f'check-voice: {tool} is not installed', file=sys.stderr)
            return 2
    repo = Path(a.repo).resolve()
    if not repo.is_dir():
        print(f'check-voice: {repo} is not a directory', file=sys.stderr)
        return 2
    vdir = repo / 'public' / 'voice'
    problems = []  # (key, message)

    def flag(key, msg):
        problems.append((key, msg))

    # the index the game reads before it fetches any voice file
    index = []
    ipath = vdir / 'index.json'
    if not vdir.is_dir():
        flag('public/voice', 'the folder is missing')
    elif not ipath.exists():
        flag('index.json', 'public/voice/index.json is missing, so the game plays no voice files')
    else:
        try:
            data = json.loads(ipath.read_text(encoding='utf-8'))
        except (ValueError, OSError) as e:
            data = None
            flag('index.json', f'not valid JSON ({e})')
        if data is not None and not (isinstance(data, list) and all(isinstance(x, str) for x in data)):
            flag('index.json', 'not a JSON list of line ids')
            data = [x for x in data if isinstance(x, str)] if isinstance(data, list) else []
        seen = set()
        for x in data or []:
            if x in seen:
                flag(x, 'listed twice in index.json')
                continue
            seen.add(x)
            if not SAFE_ID.match(x):
                flag(x, 'in index.json but not a plain file name (letters, digits, _ and - only)')
                continue
            index.append(x)

    files = {p.stem: p for p in sorted(vdir.glob('*.mp3'))} if vdir.is_dir() else {}

    # texts: --lines, else the bake log, else gen-voice itself
    log_texts, log_items, log_err = read_log(repo)
    if log_err:
        flag('sponsor-log/voice.json', log_err)
    given = None
    if a.lines:
        try:
            given = texts_from_file(a.lines)
        except (OSError, ValueError, KeyError, TypeError) as e:
            print(f'check-voice: can\'t read --lines {a.lines}: {e}', file=sys.stderr)
            return 2
    plan, plan_sent, plan_err = None, {}, None
    wanted = set(index) | set(files)
    need_plan = a.all or any(i not in log_texts for i in wanted) or bool(log_texts)
    if given is None and not a.no_tsx and need_plan:
        plan_lines, plan_err = lines_from_gen_voice(repo)
        if plan_lines is not None:
            plan = {i: x['text'] for i, x in plan_lines.items()}
            plan_sent = {i: x['sent'] for i, x in plan_lines.items()}
    radio = given if given is not None else plan  # the current radio lines, when known

    # index against files
    for i in index:
        if i not in files:
            flag(i, f'missing: listed in index.json but public/voice/{i}.mp3 does not exist')
    for i in files:
        if i not in index and ipath.exists():
            flag(i, 'not in index.json, so the game never plays it')
    if a.all and radio is not None:
        for i in sorted(radio):
            if i not in files:
                flag(i, 'no voice file (the game shows the subtitle only)')
    elif a.all:
        flag('gen-voice', f'can\'t list the radio lines, so --all can\'t look for lines with no file '
                          f'({plan_err or "--no-tsx was given"})')

    # which model made each file, by the bake log
    models = {}
    for i in files:
        m = log_items.get(i, {}).get('model')
        if isinstance(m, str):
            models[m] = models.get(m, 0) + 1
    if a.model:
        allowed = {x.strip() for x in a.model.split(',') if x.strip()}
        for i in sorted(files):
            if i not in log_items:
                flag(i, f'not in the bake log, so whether {a.model} made it can\'t be checked')
                continue
            m = log_items[i].get('model')
            if m not in allowed:
                flag(i, f'made with {m}, not {a.model}')

    # each file
    checked = {}
    todo = []
    for i, p in files.items():
        size = p.stat().st_size
        logged = log_items.get(i, {}).get('bytes')
        if isinstance(logged, int) and not isinstance(logged, bool) and logged != size:
            flag(i, f'{size} bytes, but the bake log recorded {logged}: cut short or replaced since gen-voice made it')
        if size == 0:
            flag(i, 'empty file (0 bytes)')
            continue
        todo.append((i, p, size))
    with ThreadPoolExecutor(max_workers=max(1, a.jobs)) as pool:
        results = list(pool.map(lambda t: (t, inspect(t[1], a.noise)), todo))

    total_bytes = total_secs = 0.0
    for (i, p, size), info in results:
        for m in info['problems']:
            flag(i, m)
        if 'duration' not in info:
            continue
        dur = info['duration']
        checked[i] = info
        total_bytes += size
        total_secs += dur
        if info.get('silent'):
            flag(i, f'no sound in it: all {dur:.2f} s are quieter than {a.noise:g} dB')
        else:
            if info['lead'] > a.max_silence:
                flag(i, f'leading silence {info["lead"]:.2f} s (over {a.max_silence:g} s)')
            if info['tail'] > a.max_silence:
                flag(i, f'trailing silence {info["tail"]:.2f} s (over {a.max_silence:g} s)')
        if dur > a.max_seconds:
            flag(i, f'longer than {a.max_seconds:g} s ({dur:.2f} s)')
        if info.get('peak') is not None and info['peak'] > a.max_peak:
            flag(i, f'peaks at {info["peak"]:+.2f} dBFS (over {a.max_peak:+g}): may be clipped')

        # the text it should be saying
        said = given.get(i) if given is not None else log_texts.get(i)
        if said is None and plan is not None:
            said = plan.get(i)
        if given is None and plan is not None and i in log_texts and i in plan and plain(log_texts[i]) != plain(plan[i]):
            flag(i, f'text changed since this file was made: it says "{short(plain(log_texts[i]), 50)}", '
                    f'the radio now has "{short(plain(plan[i]), 50)}"')
        if said is None:
            if radio is not None:
                flag(i, 'not one of the radio lines, so the game never plays it')
            else:
                why = f' ({plan_err})' if plan_err else ' (--no-tsx was given)' if a.no_tsx else ''
                flag(i, f'no text known for this line, so its length can\'t be checked{why}')
            continue
        words = plain(said)
        if not words:
            flag(i, 'its text is empty')
            continue
        # what was sent, with its delivery tag: the log's record, else gen-voice's, else the text given
        sent = log_items.get(i, {}).get('sent')
        if not isinstance(sent, str):
            sent = plan_sent.get(i, said)
        sound = SOUND_TAG.search(sent)
        expected = len(words) / a.cps
        speech = info['speech']
        ratio = speech / expected
        allowed = max(a.max_ratio * expected, expected + a.slack + (a.tag_slack if sound else 0.0))
        info.update(chars=len(words), expected=expected, ratio=ratio, allowed=allowed,
                    tag=sound.group(0) if sound else '')
        if info.get('silent'):
            pass  # already flagged: no sound in it
        elif ratio < a.min_ratio:
            flag(i, f'too short for its text: {speech:.2f} s of speech for {len(words)} characters (expected about '
                    f'{expected:.2f} s at {a.cps:g} per second; ratio {ratio:.2f}, limit {a.min_ratio:g}): words may be missing')
        elif speech > allowed:
            why = f' with {sound.group(0)}' if sound else ''
            flag(i, f'too long for its text: {speech:.2f} s of speech for {len(words)} characters (expected about '
                    f'{expected:.2f} s at {a.cps:g} per second; ratio {ratio:.2f}; allowed {allowed:.2f} s{why})')
        if not info.get('silent') and info.get('gap', 0.0) > a.max_gap:
            flag(i, f'silence of {info["gap"]:.2f} s inside the line (over {a.max_gap:g} s): dead air, '
                    f'or the voice stopped and started again')

    if a.verbose:
        for i in sorted(checked):
            c = checked[i]
            extra = (f', {c["chars"]} chars, expected {c["expected"]:.2f} s, ratio {c["ratio"]:.2f}, '
                     f'allowed {c["allowed"]:.2f} s{" " + c["tag"] if c["tag"] else ""}') if 'ratio' in c else ''
            print(f'  {i}: {c["duration"]:.2f} s, speech {c["speech"]:.2f} s, lead {c["lead"]:.2f} s, '
                  f'tail {c["tail"]:.2f} s, longest gap {c["gap"]:.2f} s, peak {fmt_peak(c.get("peak"))}, '
                  f'{c.get("codec")} {c.get("rate")} Hz {c.get("channels")} ch{extra}')

    order = {'public/voice': 0, 'index.json': 1, 'sponsor-log/voice.json': 2, 'gen-voice': 3}
    for key, msg in sorted(problems, key=lambda kv: (order.get(kv[0], 9), kv[0], kv[1])):
        print(f'{key}: {msg}')

    kbps = (total_bytes * 8 / total_secs / 1000) if total_secs else 0
    source = ('--lines' if given is not None else
              'sponsor-log/voice.json' + (' and gen-voice' if plan is not None else '') if log_texts else
              'gen-voice' if plan is not None else 'none')
    if given is None and plan is None and plan_err and need_plan:
        source += f' (gen-voice not read: {plan_err})'
    lines_known = f', {len(radio)} radio lines known' if radio is not None else ''
    made_with = ('; made with ' + ', '.join(f'{m} ({n})' for m, n in sorted(models.items()))) if models else ''
    print(f'check-voice: {len(files)} mp3 files ({total_bytes / 1e6:.2f} MB, {total_secs / 60:.1f} min, '
          f'{kbps:.0f} kb/s on average), {len(index)} ids in index.json{lines_known}, texts from {source}'
          f'{made_with}; {len(problems)} problem{"s" if len(problems) != 1 else ""}'
          + (' found' if problems else ', all good'))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
