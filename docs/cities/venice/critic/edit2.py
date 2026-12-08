p = '/tmp/claude-0/s/739445758018/scratchpad/cities/venice/CITY.md'
s = open(p, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# --- section 4
rep("| `sfide` (R3 Ponte delle Sfide, the Rio di San Polo) | **[−668, −142]** (L3; it was [−668, −150]) | 1.8 | 0.10 | 22 | 40 | S |",
    "| `sfide` (R3 Ponte delle Sfide, the Rio di San Polo) | **[−656, −142]** (L3 and the critic's straightening; it was [−668, −150]) | 1.8 | 0.10 | 22 | 40 | S |")
rep("**Changed:**\n- **`startWing`:** removed",
    "**Changed:**\n"
    "- **`points` (the critic):** `P(-668, -150)` and `P(-664, -82)` become `P(-656, -150)` and `P(-656, -82)`, so the road runs straight from about s 2270 to s 2560, under the whole of R3's real flight. As ported, the road bent about 7° under the flight: in the current engine the A-class autopilot reached R3 at 237 km/h, flew 126 m, landed 17 m off the centre line in Rio Foscari and was respawned, on every run, with the gate or without. Straightened, it flies 128–130 m at 241–243 km/h and lands within 1.6 m of the centre; the Puffin flies 66 m. Every sprint `s` past about s 2440 drops by 2 m; the numbers below include that, and the `dressedSpans` still cover every bridge run unchanged.\n"
    "- **`startWing`:** removed")
rep("{ s: 2930, side: 1, size: 1.2 }, { s: 2957, side: -1 }, { s: 3342, side: -1, size: 1.2 }, { s: 3444, side: -1, size: 1.5 }]",
    "{ s: 2928, side: 1, size: 1.2 }, { s: 2955, side: -1 }, { s: 3340, side: -1, size: 1.2 }, { s: 3442, side: -1, size: 1.5 }]")
rep("{ from: 2780, to: 2940, spacing: 24, side: 1 }, { from: 3350, to: 3474, spacing: 24, side: 1 }]",
    "{ from: 2778, to: 2938, spacing: 24, side: 1 }, { from: 3348, to: 3472, spacing: 24, side: 1 }]")
rep("- **R3's top moves to s 2420.** At s 2412 the road turns 0.258 rad under the flight, over the 0.25 limit. Tops at 2418–2422 pass.",
    "- **R3's top moves to s 2420.** At s 2412 the road turned 0.258 rad under the flight, over the 0.25 limit. Tops at 2418–2422 passed; on the straightened road (§4.3) s 2420 passes with room.\n"
    "- **Real flights are about twice the nominal (the critic).** The contract checks a flight at 35 m/s, but cars reach the crests at 50–67 m/s. Measured in the current engine (the A-class autopilot, `critic/sim3.ts`): the Fanali hump 70–72 m at 180 km/h; R2 100–102 m at 213 km/h, landing at s 1363 (its nominal zone ends at 1386); R3 128–130 m at 241–243 km/h, landing at s 2548–2550 (its zone ends at 2545). All land within 1.6 m of the centre line. §5.1's overhead spans are stretched to cover them, and P1's acceptance re-runs the check (§18).")
rep("- Ponte: 3,474 m of road ± 3, with the finish at s 3,444 ± 3, so 3,408 m raced.",
    "- Ponte: 3,472 m of road ± 3, with the finish at s 3,442 ± 3, so 3,406 m raced.")
rep("| lip | (−418.1, 3.5, 195.5) | (−418.8, 3.5, 195.4) |", "| lip | (−418.1, 3.5, 195.5) | (−417.4, 3.5, 195.5) |")
rep("| target | (−224.1, 2.5, 121.1) | (−223.0, 2.5, 121.1) |", "| target | (−224.1, 2.5, 121.1) | (−223.6, 2.5, 121.1) |")
rep("| apex | 8.03 | 8.04 |", "| apex | 8.03 | 7.99 |")
rep("| span | 208 m | 209 m |", "| span | 208 m | 208 m |")
rep("| Ponte | s 2420 | (−668.2, 4.1, −141.7) | (−662.9, 2.6, −72.0) | 8.4 | 2380–2545 |",
    "| Ponte | s 2420 | (−656.0, 4.1, −141.0) | (−656.2, 2.6, −71.0) | 8.4 | 2380–2545 |")
rep("| Ponte | D | (−666.4, 10.4, −117.8) | 4.5 |", "| Ponte | D | (−656.1, 10.4, −117.0) | 4.5 |")
rep("| Ponte | E | (−360.0, 8.9, 173.1) | 4.5 |", "| Ponte | E | (−359.3, 8.9, 173.2) | 4.5 |")
rep("| Ponte | B | (−303.8, 10.3, 144.3) | 3.5 |", "| Ponte | B | (−303.6, 10.3, 144.3) | 3.5 |")
rep("**The crest heights:** R2 7.5 ± 0.3; R3 4.1 ± 0.3; every hump top within 3 m of its `at`.",
    "**The crest heights:** R2 7.5 ± 0.3; R3 4.1 ± 0.3; every hump top within 3 m of its `at`.\n\n"
    "**The real runs** (P1's acceptance, §18): `scripts/racesim.ts` on both routes, gates off and on, prints no `respawn`. Measured by the critic: the circuit 77.8–79.2 s without the Volo and 65.9–67.4 s with it; the sprint 81.6 s and 69.0–70.3 s.")

# --- section 5
rep("laundry lines, sottoporteghi, bridge porticoes, signs, festoons in s 1221–1386 (C), 415–535 and 2380–2545 (S) |",
    "laundry lines, sottoporteghi, bridge porticoes, signs, festoons in s 1221–1420 (C), 415–535 and 2380–2600 (S): the contract's zones, stretched to cover the real flights (§4.4) |")
rep("    - Ponte (−418.8, 195.4) → (−223.0, 121.1), or (−223.0, 118.1).",
    "    - Ponte (−417.4, 195.5) → (−223.6, 121.1), or (−223.6, 118.1).")
open(p, 'w', encoding='utf-8').write(s)
print('ok part 2')
