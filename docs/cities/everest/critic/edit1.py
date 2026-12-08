import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

# header
rep("""integration order (section 16); section 17 is left empty for the critic. Written 8 December 2026; nothing in any
repository was changed.""",
"""integration order (section 16). Written 8 December 2026; nothing in any repository was changed.

**Critic's pass (8 December 2026).** An adversarial review re-checked the routes with the base's own `Track`,
`placements.ts` and `Race` (every number holds), then changed the budget (Everest is now held to its own share of each
frame), the light at the cave's exit, the headline event's hour, Base Camp Dawn's laps and the scope (3.25 to about
2.0 agent-days). Section 17 lists every change and the open risks; where it and an older line disagree, section 17
wins.""")

# section 1
rep("""- **The signature.** The Sky Gate at 98.8 s of the headline race: 50 s of withheld summit, a blue tube of ice, then
  the doorway becomes open air 230 m above a gold cloud sea, with 846 m of the summit in view 16° up and the Sky Ring
  in front of it.
- **Five events** (the *Roof of the World Cup*, `everest-cup`): Base Camp Dawn (circuit, dawn), Yak Bends Drift (drift
  in falling snow), Windhorse Ascent (sprint, golden hour, the headline), Last Light on the Roof (sunset: the sun sets
  into the cloud sea at the deadline), Starlight Ascent (night sprint under the Milky Way). Plus the two time trials
  the contract makes.
- **Budget.** Medium worst views about 140–175 draw calls and 260–340 k triangles (cap: about 200 and 625 k); the cave
  is about 125 draws until F4 lands, then about 80. Low about 125–135. Code only, about 160–220 kB minified.
- **Scope.** Tier 1 ships by M3 in seven packages, about 3.25 agent-days (section 15). Tier 2 is polish, started only
  once M3 passes.""",
"""- **The signature.** The Sky Gate at 98.8 s of the headline race: 50 s of withheld summit, a blue tube of ice, then
  a blinding doorway that resolves into open air 232 m above a white cloud sea under a cobalt sky, with 846 m of the
  summit in view 16° up, its plume streaming east, and the Sky Ring in front of it. In Last Light the same doorway
  opens on a gold sea and a summit in alpenglow. Japan's signature is also a tunnel and a 199 m glide toward a
  mountain, so this one leans on what only Everest has: dark to dazzling light, a 510 m drop into cloud under the
  wing, spindrift and the plume, and the cobalt sky (section 6.10).
- **Five events** (the *Roof of the World Cup*, `everest-cup`): Base Camp Dawn (circuit, two laps at dawn), Yak Bends
  Drift (drift in falling snow), Windhorse Ascent (sprint, a cobalt high-altitude afternoon, the headline), Last Light
  on the Roof (sunset: the golden run, the sun setting into the cloud sea at the deadline), Starlight Ascent (night
  sprint under the Milky Way). Plus the two time trials the contract makes.
- **Budget.** Everest is held to its own share of each frame (its extras, props, scatter and cave, with their shadow
  casters): at most 90 draws and 250 k triangles in any Medium view (60 and 150 k inside the cave), estimated at
  30–90 draws. The engine's base comes on top (about 95 draws and 450–500 k triangles with one car in view, about 200
  draws with six cars at the grid), so whole Medium frames are about 125–175 draws mid-race and 275–300 at the grid,
  against Japan's measured 152–280 and 341 (section 12). Code only, about 160–220 kB minified.
- **Scope.** Tier 1 ships by M3 in seven packages, about 2.0 agent-days (section 15). Tier 2 is polish, started only
  once M3 passes.""")

# 2.1 docs row
rep("""`CHANGELOG-ENTRY.md`, `TRAILER.md`, `points.txt`, `plans/*.json` (one measure plan per package, plus `photo.json` and `m3.json`), `shots/` (up to 8 JPEGs) |""",
"""`CHANGELOG-ENTRY.md`, `plans/*.json` (one measure plan per package, plus `m3.json`), `shots/` (up to 8 JPEGs); `TRAILER.md`, `points.txt` and `plans/photo.json` are Tier 2 |""")

# 3.3 atlases
rep("""### 3.3 Atlases (`art/atlas.ts`), painted on canvases at load""", """### 3.3 Atlases (`art/atlas.ts`), painted on canvases on first use""")
rep("""8 × 8 cells of 64 px with 2 px gutters; atlas F 256 × 128, 8 cells), with
two changes:""", """8 × 8 cells of 64 px with 2 px gutters; atlas F 256 × 128, 8 cells), with
three changes:""")
rep("""- Row 5 cell 4 (the game's sign blank) stays blank: the engine draws its own START, FINISH and gate text.
""", """- Row 5 cell 4 (the game's sign blank) stays blank: the engine draws its own START, FINISH and gate text.
- **Painted on first use, never at import** (critic). `src/cities/art.ts` imports every city's art statically, so
  anything an Everest module does at import runs at every boot, whichever city is raced. Atlases, materials, geometry
  and the massif are made by the first builder or extra that needs them (a cached getter); module scope holds only
  plain data and the `EV` object.
""")

# 5.1 grade wording and the critic's re-run
rep("""LAYOUT's Stairs climb at 12 % (12.1 % at s 2412), and the per-city test in `tests/cities.test.ts` caps the grade at
10 %.""", """LAYOUT's Stairs climb at 12 % (12.1 % at s 2412), and the brief caps every grade at 10 % (FRAMEWORK §1.11; pinned in
`tests/cities/everest.test.ts`, since the shared `tests/cities.test.ts` doesn't check grades).""")
rep("""  the Serac at 1484 and records them in its test notes.
""", """  the Serac at 1484 and records them in its test notes. The critic re-ran them with the base's own `Track` and `Race`
  and the Serac at 1484 (`critic/check.ts`, `critic/out-race-*.txt`): Albatross 109.6 s, Puffin 126.3 s, Gannet
  116.3 s, no respawns, both gates flown, slowest at 46–63 km/h on the Stairs' hairpins; lengths, grades, radii,
  checkpoints and gate spans as in the tables (`critic/out-stats.txt`).
""")

# 5.3 Snout ring and validators
rep("""| Snout | circuit `{ ramp: 0, t: 0.5 }` | about (44.9, 138.7, −1187.3), 4 m earlier with the lip at 596 | 230 |""",
"""| Snout | circuit `{ ramp: 0, t: 0.5 }` | (47.8, 138.8, −1190.0) with the lip at 596 (the base's `resolveRings`) | 230 |""")
rep("""  and `validateRings` (`gp/vramps3.ts`, `gp/out-vramps3.txt`): more than 60 m from every gate,""",
"""  and `validateRings` (`gp/vramps3.ts`, `gp/out-vramps3.txt`; re-run by the critic with the base's own `placements.ts`
  on the re-profiled routes, `critic/out-stats.txt`): more than 60 m from every gate,""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
