import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

rep("""- Every extra outside the cave sets `object.visible = !CAVE_VIEW.hideOutside` in its `update` (section 6.7). Until P2
  merges, the flag stays `false`.""",
"""- Every extra outside the cave sets `object.visible = !CAVE_VIEW.hideOutside` in its `update` (section 6.7). Until P2
  merges, the flag stays `false`. The massif, the plume and the deck also take their haze and light from
  `CAVE_VIEW.outside` while it is `valid`.""")
rep("""### P1. Spine: land, routes, events and sound (makes M1) · 0.5 agent-day; the skeleton within 1 hour""",
"""### P1. Spine: land, routes, events and sound (makes M1) · 0.3 agent-day (ports `city/` as it is); the skeleton within 1 hour""")
rep("""(`tunnel.ts` with
    `CAVE_VIEW = { hideOutside: false }`);""",
"""(`tunnel.ts` with
    `CAVE_VIEW = { hideOutside: false, outside: { valid: false, r: 0, g: 0, b: 0, fogDensity: 0, sunIntensity: 0 } }`);""")

rep("""### P2. The cave and the Sky Gate · 0.6 agent-day (the riskiest)""",
"""### P2. The cave and the Sky Gate · 0.45 agent-day (the riskiest; ports `lm/cave.ts`)""")
rep("""  the glow and the bands; and the portal's timber frame, lamp shelves and flag strings into the `stairs` zone
  (LANDMARKS 9.1).""",
"""  the glow and the bands; and the portal's timber frame and flag strings into the `stairs` zone (LANDMARKS 9.1). The
  portal's lamp shelves and 6.6's snow drifts are Tier 2.""")
rep("""    s 3260–3655, no sprint TV camera outside the shell in s 3254–3660, E3 inert).""",
"""    s 3260–3655, no sprint TV camera outside the shell in s 3254–3660, E3 inert, and the reveal test).""")
rep("""  - Budget: at most 7 draws and 25 k triangles on Medium for the cave's pieces, and at most 130 draws with the camera in
    the Cathedral S.""",
"""  - Budget: at most 7 draws and 25 k triangles on Medium for the cave's pieces, and Everest's share at most 60 draws
    and 150 k with the camera in the Cathedral S (12.1).""")
rep("""    - the portal approach, `everest-ascent` s 3200;""", """    - the portal approach, `everest-last-light` s 3200;""")
rep("""    - the exit passage, s 3630;""", """    - the reveal strip: `everest-ascent` at s 3560, 3630 and 3656, and `everest-last-light` at s 3630;""")
rep("""    Check that the summit shows through the arch, and that it never vanishes while the arch is in view.""",
"""    Check that the summit shows through the arch, untinted, and that it never vanishes while the arch is in view.""")

rep("""### P3. Massif, sky and weather · 0.5 agent-day""", """### P3. Massif, sky and weather · 0.3 agent-day (ports `lm/hero.ts` and `lm/massifMesh.ts`)""")
rep("""  - the postcard (7.7), points and birds (7.8).""", """  - the postcard (7.7), and the points' ice crystals and headlamps (7.8; glints, drips and birds are Tier 2).""")
rep("""    - the deck at y 60 with its far fade at 0.5–0.95 of the far plane;""",
"""    - the deck at y 60 with its far fade at 0.5–0.95 of the far plane;
    - the massif, the plume and the deck read `CAVE_VIEW.outside` whenever it is `valid` (6.7);""")
rep("""    - the Windhorse Ascent grid at 17.3 h (summit, plume and deck);""",
"""    - the Windhorse Ascent grid at 15.4 h (summit, plume and deck under the cobalt sky);""")

rep("""### P4. Look core, sacred sites and the village · 0.5 agent-day; the API within 1 hour of the skeleton""",
"""### P4. Look core, sacred sites and the village · 0.35 agent-day (ports `lm/kits.ts` and `lm/helpers.ts`); the API within 1 hour of the skeleton""")
rep("""  - the gompa, compound wall, colonnade and wheels, the village and lodges, the kani gate, the start stands and the
    courtyard darchor (LANDMARKS 5);""",
"""  - the gompa, compound wall, colonnade and wheels (static), the village and lodges, the start stands and the
    courtyard darchor (LANDMARKS 5; the kani gate is Tier 2);""")
rep("""  - the rift-head chorten and the col's darchor (LANDMARKS 10.3, 10.4), and the Mani Sweep walls (LANDMARKS 11);""",
"""  - the col's darchor (LANDMARKS 10.4) and the Mani Sweep walls (LANDMARKS 11); the rift-head chorten (10.3) is
    Tier 2;""")

rep("""### P5. Camp, ice and furniture · 0.5 agent-day""", """### P5. Camp, ice and furniture · 0.3 agent-day (ports `lm/kits.ts`)""")
rep("""  - yaks, the black tent and corral, cairns, base camp's 80 tents and platforms, the mess domes, puja altar and mast,
    the helipad, barrels, rails, banners and the kicker dress (LANDMARKS 7, with section 8.2's changes 4–6);""",
"""  - yaks, cairns, base camp's 80 tents and platforms, the puja mast and its flags, barrels, rails, banners and the
    kicker dress (LANDMARKS 7, with section 8.2's changes 4–6); the black tent and corral, the mess domes, the puja
    altar and the helipad are Tier 2;""")
rep("""  - the Sky Gate balcony, the Rift Bridge and flag lines, the col's platforms and the finish floods (LANDMARKS 10.1,
    10.2, 10.4);""",
"""  - the Sky Gate balcony, the Rift Bridge and flag lines, and the finish floods (LANDMARKS 10.1, 10.2, 10.4); the
    col's platforms are Tier 2;""")

rep("""### P6. Nature, ground paint and water · 0.35 agent-day""", """### P6. Nature, ground paint and water · 0.15 agent-day (ports `atmo/scatter.ts`)""")
rep("""- **Builds:** ground paint (4.2, 4.3), the ice sheet and meltwater (4.4), and scatter (9).""",
"""- **Builds:** ground paint (4.2, 4.3), the ice sheet (4.4), and scatter (9). The meltwater strip is Tier 2.""")

rep("""### P7. Assembly, targets and proof (makes M2's measure and M3) · 0.3 agent-day""",
"""### P7. Assembly, targets and proof (makes M2's measure and M3) · 0.15 agent-day""")
rep("""  - the docs: `DECISIONS.md` and `ENGINE-CHANGES.md` finished, `CHANGELOG-ENTRY.md`, `TRAILER.md`, `points.txt`;
  - the plans: `plans/photo.json` (11.6) and `plans/m3.json` (the rows of 12.1, plus the grid on Low, High and Ultra);""",
"""  - the docs: `DECISIONS.md` and `ENGINE-CHANGES.md` finished, and `CHANGELOG-ENTRY.md` (`TRAILER.md`, `points.txt`
    and `plans/photo.json` are Tier 2);
  - `plans/m3.json`: the rows of 12.1, the grid on Low, High and Ultra, and Japan's matching views, run on `dist` and
    on `dist-bare` for every share (12.1);""")
rep("""  - `scripts/time-events.ts` and `scripts/tt-targets.ts`;""",
"""  - `scripts/time-events.ts`, and `scripts/tt-targets.ts` if the gameplay merge brings it (11.4);""")
rep("""    - the photo spots' heights (11.6);
""", "")
rep("""  - Every row of 12.1 is measured at or under 200 draws and 625 k triangles. Low, High and Ultra are under 160, 240 and
    290 at the grid.""",
"""  - Every row of 12.1 has its share within its cap, and the grid's share on Low, High and Ultra is within 12.2's caps;
    whole frames are reported beside Japan's (12.1).""")
rep("""**Total:** about 3.25 agent-days, run as three workflows of two agents (section 16).""",
"""**Total:** about 2.0 agent-days (0.3 + 0.45 + 0.3 + 0.35 + 0.3 + 0.15 + 0.15), run as three workflows of two agents
(section 16); the critical path (P1's skeleton, P4's API, P2, P7) is about 0.75 agent-days. The first estimate was
3.25: the critic cut it by porting the prototypes as they are and moving the decoration listed under Tier 2 out of
Tier 1.""")
rep("""- the distant avalanche, incense smoke, yaks' breath and the road's snow dust.""",
"""- the distant avalanche, incense smoke, yaks' breath and the road's snow dust;
- the critic's cuts: the glints, drips and birds (7.8); the kani gate and the rift-head chorten (P4); the black tent
  and corral, the mess domes, the puja altar, the helipad and the col's platforms (P5); the portal's lamp shelves and
  the cave's snow drifts (P2); the meltwater strip (P6); `TRAILER.md`, `points.txt` and the photo plan (P7).""")

rep("""| every row of 12.1 within budget, or 12.3's cuts applied;""", """| every row's share within its cap (12.1), or 12.3's cuts applied;""")
rep("""- A view over 190 draws on Medium: the owning package applies 12.3's cuts in order, and P7 measures again.""",
"""- A share over its cap on Medium (12.1): the owning package applies 12.3's cuts in order, and P7 measures again.""")
rep("""whether to cut car draws (one merged body per car would save about 60 at the grid) or restate the cap.*""",
"""whether to cut car draws (merging each car's parts by material and instancing the wheels across cars might save
   50–60 at the grid) or restate the cap.*""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
