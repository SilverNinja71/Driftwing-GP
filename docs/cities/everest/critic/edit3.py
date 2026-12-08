import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

rep("""**Adopted:** GAMEPLAY 1 and 1.1: five events, one cup, the rivals, paces and rewards as written. Every Everest race is""",
"""**Adopted:** GAMEPLAY 1 and 1.1: five events, one cup, the rivals, paces and rewards as written, with the critic's two
changes: Base Camp Dawn is two laps, not three (a 3-minute first race on one 2.1 km lap was too long for a judge), and
Windhorse Ascent runs 15.4 → 16.4 h with yaw 0 and `COBALT` instead of 17.3 → 18.6 h, +0.31 and `GOLD` (section 6.10).
Every Everest race is""")
rep("""| 1 | `everest-basecamp-dawn` | Base Camp Dawn | circuit | everest-basecamp | 3 | 5.9 → 7.1 |""",
"""| 1 | `everest-basecamp-dawn` | Base Camp Dawn | circuit | everest-basecamp | 2 | 5.9 → 7.1 |""")
rep("""| 3 | `everest-ascent` | Windhorse Ascent | sprint | everest-windhorse | 1 | 17.3 → 18.6 | `GOLD` | +0.31 | 0.2 |""",
"""| 3 | `everest-ascent` | Windhorse Ascent | sprint | everest-windhorse | 1 | 15.4 → 16.4 | `COBALT` | 0 | 0.15 |""")
rep("""runs through the day in event order (5.9, 14.8, 17.3, 18.4, 21.2 h).""",
"""runs through the day in event order (5.9, 14.8, 15.4, 18.4, 21.2 h).""")
rep("""1. "Three laps of base camp before the sun clears the wall.""", """1. "Two laps of base camp before the sun clears the wall.""")
rep("""3. "Four kilometres up the mountain at golden hour: the Double Kicker, the Crevasse, the Stairs and the ice cave, then
   out through the Sky Gate into open air.\"""",
"""3. "Four kilometres up the mountain under a cobalt sky: the Double Kicker, the Crevasse, the Stairs and the ice cave,
   then out through the Sky Gate into open air.\"""")
rep("""export const GOLD = clear(0.2);""", """export const COBALT = clear(0.15);""")
rep("""| Base Camp Dawn | `[0, 0, 0, 177500]` (0.98 × the pilot's 181.04 s, to 0.5 s) |""",
"""| Base Camp Dawn | `[0, 0, 0, 121000]` (two laps: 0.98 × 123.3 s, the critic's Albatross run with the base's `Race`, to 0.5 s; placeholder) |""")
rep("""`scripts/tt-targets.ts` (P7 runs it after the gameplay merge). With F1 the windhorse trial wears `CATHEDRAL_NOON`.""",
"""`scripts/tt-targets.ts` (P7 runs it after the gameplay merge). Neither `ttEvent` nor `scripts/tt-targets.ts` is in
the base yet: if the merge doesn't bring them, Everest has no time trials and P7 reports it. The windhorse trial copies
the ascent's afternoon look, so F1's `CATHEDRAL_NOON` adds little for Everest.""")
rep("""changed. They are not game data: P7 writes them as `cam` shots in `docs/cities/everest/plans/photo.json` for""",
"""changed. They are not game data, and they are Tier 2 (critic, scope): after M3, P7 writes them as `cam` shots in
`docs/cities/everest/plans/photo.json` for""")
rep("""- **Trailer:** GAMEPLAY 5.3's seven shots are adopted as `docs/cities/everest/TRAILER.md` (P7), captured with
  photo-mode positions; shot 4 wears the golden look until F1.""",
"""- **Trailer:** GAMEPLAY 5.3's seven shots are adopted as `docs/cities/everest/TRAILER.md`, Tier 2 (critic: written
  after M3), captured with photo-mode positions; shot 4 takes Last Light's golden look.""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
