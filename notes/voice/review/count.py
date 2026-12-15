# Count the characters each dry run says it would send, per speaker and in total.
import re, sys, json, collections
def parse(path):
    rows = []
    speaker = None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        m = re.match(r'^  (\S.*?)\s+(\d+) lines\s+(\d+) characters\s+(\d+) made\s+voice: (.*)$', line)
        if m:
            speaker = m.group(1); continue
        if line.startswith('      + ') or line.startswith('      = '):
            rest = line[8:]
            ident = rest.split(' ')[0]
            sent = rest[max(24, len(ident)) + 1:]
            rows.append((speaker, ident, sent))
    return rows
def u16(s): return len(s.encode('utf-16-le')) // 2
out = {}
for path in sys.argv[1:]:
    rows = parse(path)
    per = collections.OrderedDict()
    for sp, ident, sent in rows:
        d = per.setdefault(sp, [0, 0, 0])
        d[0] += 1; d[1] += len(sent); d[2] += u16(sent)
    tot = sum(v[1] for v in per.values()); tot16 = sum(v[2] for v in per.values())
    nonascii = sorted({c for _, _, s in rows for c in s if ord(c) > 127})
    print(f'{path.split("/")[-1]}: {len(rows)} lines, {tot} code points ({tot16} UTF-16 units); non-ASCII: {nonascii}')
    for sp, (n, c, c16) in per.items():
        print(f'    {sp:24s} {n:3d} lines {c:6d}')
    out[path] = rows
json.dump({k: v for k, v in out.items()}, open('/tmp/claude-0/s/739445758018/scratchpad/voice/review/sent.json', 'w'), indent=0)
