import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

a = s.index('### 12.1 Medium, the worst views (estimates; P7 measures them)')
b = s.index('### 12.3 The cut list (in this order, Medium first)')
s = s[:a] + """### 12.1 Medium: the whole frame, and Everest's share of it (rewritten by the critic)

The first version of this table started from GAMEPLAY 9's "Common ≈ 86 draws": the retired coast's race frame minus its
scenery, with one car in view, and terrain assumed at 150 k triangles. It put every whole frame at 125–175 draws and
250–340 k triangles. Frames measured on this engine say otherwise (Japan on Medium, `japan/shots/measure.json` and a
per-group tally of its tunnel exit with the field in view):
- terrain about 31 draws and 300 k triangles; road, walls and gantry about 30 draws and 125 k with their shadow
  casters; sky, backdrop and post about 6 draws;
- each car about 20 draws and 10–15 k triangles: six bunched cars cost 120–135 draws;
- Japan's whole frames: grid 341 draws and 1.07 M triangles; tunnel 174 / 789 k; tunnel exit 243 / 937 k; glide
  198 / 788 k; garden 152 / 764 k; finish 175 / 674 k; dusk 171 / 653 k; night 280 / 839 k.

So the engine's base is about 90–100 draws and 450–500 k triangles with one car in view, and about 200 draws and
550 k with six cars at the grid, before a city adds anything. **No city can meet the brief's 200-draw grid cap while a
car costs about 20 draws** (question 8 in 14.3). And `measure.mjs` moves only the player, so only the grid rows have the
whole field in view; every other row shows one car.

Everest is held to what it controls, **its share**: everything it adds (extras, props, scatter, the cave and the deck,
with their shadow casters). P7 measures it as the difference between two builds running the same plan: `dist`, and
`dist-bare` (`VITE_EVEREST_BARE=1 npx vite build --outDir dist-bare`), in which `art.ts` returns no extras and draws
no props, and `scenery.ts`'s `pick` returns `null`. The switch is read as `(import.meta as any).env?.VITE_EVEREST_BARE
=== '1'` in Everest's own two files, so it is inert in every normal build and in Node; the terrain, road, cars and sky
are identical in both builds.

| View (Medium) | Plan (`plans/m3.json`) | Everest's share: cap (estimate) | Whole frame (estimate) | Japan's matching frame |
|---|---|---|---|---|
| Windhorse Ascent grid, 6 cars | `everest-ascent`, `at: 'race'`, s 0 | ≤ 90 draws, ≤ 250 k (75–90, 150–200 k) | 275–295 draws, 0.7–0.85 M | grid 341 / 1.07 M |
| Base Camp Dawn grid, 6 cars (tents, crowds, lamp posts) | `everest-basecamp-dawn`, s 0 | ≤ 90, ≤ 250 k (80–90) | 280–300, 0.7–0.85 M | grid 341 / 1.07 M |
| The Double Kicker, the player | `everest-ascent`, s 1330 | ≤ 90, ≤ 250 k (55–70) | 150–170, 0.6–0.75 M | garden 152 / 764 k |
| The Sky Gate glide, the Sky Ring | `everest-ascent`, s 3700 | ≤ 90, ≤ 250 k (40–50) | 135–150, 0.55–0.7 M | glide 198 / 788 k |
| Inside the Cathedral S | `everest-ascent`, s 3480 | ≤ 60, ≤ 150 k (30–40) | 125–135, 0.5–0.65 M (about 80 with F4) | tunnel 174 / 789 k |
| Roof Col finish | `everest-ascent`, s 4270 | ≤ 90, ≤ 250 k (50–60) | 145–160, 0.55–0.7 M | finish 175 / 674 k |
| Yak Bends Drift, peak snow, 1 car | `everest-yak-drift`, s 1700, `hour` 15.2 | ≤ 90, ≤ 250 k (65–80) | 160–175, 0.6–0.75 M | dusk 171 / 653 k |
| Starlight Ascent on the Stairs | `everest-starlight`, s 2600 | ≤ 90, ≤ 250 k (45–55) | 140–155, 0.55–0.7 M | night 280 / 839 k |

The share's estimate at the grids is scatter about 63 instanced draws (9.3) and 3 shadow groups, P4's pieces up to 8,
P5's up to 10 and P3's up to 9: about 80–90, so the grid rows sit at their cap and 12.3's first two cuts are the
margin. **Acceptance (P7):** every row's share within its cap. Whole frames are reported beside Japan's matching
frames, measured in the same run (P7 adds Japan's views to the plan, so the machine and the build are the same); a whole
frame more than 5 % worse than Japan's matching frame in draws, or 10 % in triangles, goes to the lead with the share
that caused it.

### 12.2 By preset

**Adopted:** ATMOSPHERE 11 and GAMEPLAY 9's preset table, with this file's changes: headlamps 8 / 14 / 14 / 20; snow
on Low only for Yak Bends Drift (400 flakes, 1 draw); incense smoke, yak breath and the distant avalanche not built
(Tier 2); prayer wheels static on every preset; the Low massif 2,283 triangles, Medium 4,845, High and Ultra 9,517.
The caps are Everest's share (12.1); the engine's base comes on top.

| Preset | Everest's share: cap | Estimate, worst view | What changes |
|---|---|---|---|
| Low | ≤ 60 draws, ≤ 150 k | ≈ 45–55 | scatter 0.45 to 380 m; zones' LOD0 to 250 m, hidden past 1 km; flags within 400 m of a route, one string in two; yaks 12, pinnacles 20, icefall seracs 30; stalactites 250, stalagmites 60, no light shafts; deck 1 octave; plume 16 × 4; no mist or spindrift; points are headlamps only |
| Medium | ≤ 90, ≤ 250 k (60, 150 k in the cave) | ≈ 75–90 | section 12.1 |
| High | ≤ 120, ≤ 400 k | ≈ 100–115 | scatter 1.0 to 850 m; zones' LOD0 to 500 m; yaks 24 + 6; stalactites 900; snow 3,000; spindrift 18 / 60; points 720; the High massif |
| Ultra | ≤ 150, ≤ 550 k | ≈ 125–145 | scatter 1.25 to 1,100 m; zones' LOD0 to 700 m; yaks 30 + 6; icefall seracs 80; stalactites 1,200, stalagmites 160; 6 light shafts; snow 4,500; spindrift 24 / 80; points 1,126 |

""" + s[b:]

rep("""The engine's shared presets (scatter density, shadow maps) are never changed for Everest.""",
"""Apply them when a view's share (12.1) is over its cap, not for the whole frame. The engine's shared presets
(scatter density, shadow maps) are never changed for Everest.""")

# 14.1 D6
rep("""| D6 | The sun's yaw | LAYOUT: 0 for Windhorse Ascent and Starlight Ascent. ATMOSPHERE: +0.31 and −1.53 (the Sky Gate's western window; the moon behind the driver) | ATMOSPHERE | 7.2 |""",
"""| D6 | The sun's yaw | LAYOUT: 0 for Windhorse Ascent and Starlight Ascent. ATMOSPHERE: +0.31 and −1.53 (the Sky Gate's western window; the moon behind the driver) | ATMOSPHERE's −1.53 for Starlight; Windhorse Ascent moved to 15.4 → 16.4 h with yaw 0 (critic, 6.10) | 7.2, 11.1 |""")

# 14.3 new questions
rep("""7. **The drift targets** are placeholders until P7's calibration (11.3). *Default: P7 sets them.*""",
"""7. **The drift targets** are placeholders until P7's calibration (11.3). *Default: P7 sets them.*
8. **The grid cap** (critic). Six cars cost 120–135 draws, so a grid frame is about 200 draws before any city adds
   anything; Japan's measures 341. The brief's "≤ about 200 draws at the grid with a full field" can't be met by any
   city. *Default: Everest holds to its share caps (12.1) and reports whole frames beside Japan's; the lead decides
   whether to cut car draws (one merged body per car would save about 60 at the grid) or restate the cap.*
9. **The headline's hour and Base Camp Dawn's laps** (critic, 6.10 and 11.1). *Default: the ascent at 15.4 → 16.4 h in
   the cobalt look, the gold and alpenglow in Last Light; Base Camp Dawn two laps.*""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
