p = '/tmp/claude-0/s/739445758018/scratchpad/cities/venice/CITY.md'
s = open(p, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)
def block(start, end, new, inclusive=False):
    global s
    assert s.count(start) == 1, start[:80]
    a = s.index(start)
    assert s.count(end) == 1, end[:80]
    b = s.index(end, a)
    if inclusive: b += len(end)
    s = s[:a] + new + s[b:]

# --- 17.1-17.2
block("### 17.1 Draw calls on Medium, by piece (estimate)", "**Over a target,** cut in this order:",
"""### 17.1 Venice's share on Medium, by piece (estimate; recast by the critic)

The first draft put the engine's "common" pieces at about 93 draws, far too low. Japan, measured on Medium with `scripts/measure.mjs` on 7–8 December, spends 149–280 draws and 457k–937k triangles a frame; in its busiest view the base alone (terrain 31 draws and 300k triangles, road 30 draws, six cars about 130 with their shadows, sky, water and the rest about 40) is about 230 draws. The base moves with the cars in view, so this file budgets **Venice's own share**, and P1 measures the base at M1 (§18).

| Piece | Draws | Notes |
|---|---|---|
| ArchBatch (merged cells) | 12–20 | §6.3 |
| its shadow proxies | 1–4 | shadow pass |
| Skyline sectors | 2–4 | |
| Props (merged cells), and their shadow copy | 3–6 + 1–3 | furniture and fixed trees |
| Movers | 3 | vaporetti, gondolas, launches |
| Trees (the one scenery kind) | 3–6 | the engine draws one instanced mesh per visible cell that has trees, plus its caster set; Venice's trees grow only in the campi, gardens, parks and islands |
| Cypresses, and their shadow | 0–2 | the mainland and the islands only |
| Atmosphere extras | 2–6 | mist, rainbow, flood film, fireworks, glows: never all at once |
| Gameplay: rings, boost flames, La Passerella, crowds | 2–4 | the contract's |
| **Venice's share** | **≈ 30–55** | the target is ≤ 50 draws and ≤ 220k triangles at every view (§17.2) |

Venice's terrain is cheap with `fine` off (§3.2): flat islands give 132k (circuit) and 231k (sprint) triangles in the whole near ring on Medium, about a third of it in view, against Japan's 300k in one view.

### 17.2 The five budget views

| View (Medium) | Venice's share: draws | Venice's share: triangles |
|---|---|---|
| The circuit grid on the Piazzetta, 6 cars (Notte) | ≤ 50 | ≤ 220k |
| The Volo at u 0.5, 6 cars | ≤ 50 | ≤ 220k |
| R2 over the Grand Canal | ≤ 45 | ≤ 200k |
| The causeway at La Passerella, 6 cars | ≤ 35 | ≤ 150k |
| Acqua Alta in the Piazza (1 car) | ≤ 45 | ≤ 200k |

**Targets** (P8 measures them with the measure plan, §13.6; the share is the frame minus P1's base at the same view):
- **Venice's share** as above on Medium; on Low ≤ 40 draws and ≤ 140k triangles; on High ≤ 60 draws and ≤ 320k.
- **The totals** against the brief: about 200 draws and 625k triangles on Medium, at the grid and mid-race with a full field. Where the base alone breaks them (Japan's does in its busiest views), P8 reports it with the base's numbers and the lead decides; Venice answers for its share.
- **Frame time:** 60 fps on Medium in the playtest's frame-rate check.

""")
rep("- **VRAM:** the two atlases, about 28 MB with mipmaps (7 MB on Low).",
    "- **VRAM:** the two atlases, about 28 MB with mipmaps (7 MB on Low), plus the merged cells' buffers, 30–60 MB (§6.5).")
rep("- **CPU:** the batch's culling and LOD under 0.5 ms a frame on Medium (§6.5).",
    "- **CPU:** the ArchBatch's LOD switch under 0.2 ms a frame on Medium (§6.5).")

# --- 18 scope
rep("**Total:** about 55–70 agent-hours. The critical path is P1 → P4 or P5 → P8's timing and measuring: about 17–22 hours.",
"""**Sized to the brief (the critic).** The first plan came to 55–70 agent-hours, about 7–9 agent-days; the brief allows about 1.5–2. Most geometry already exists as prototypes to port (`lm/kit.ts`, `lm/cells.ts`, `lm/heroes.ts`, `lm/kits.ts`, `atmo/tints.ts`, `sim/`), P2's second draw path is gone (§6.5), and the Tier 2 list below is cut. Tier 1 comes to about **2.1 agent-days**:

| Package | Tier 1 effort (agent-days) | Workflow |
|---|---|---|
| P1 Data, land, routes and the skeleton | 0.35 | A |
| P2 The look core (merged cells only) | 0.25 | A |
| P3 Landmarks | 0.35 | B |
| P4 Cityscape | 0.3 | A |
| P5 Waterfront | 0.3 | A |
| P6 Nature and street | 0.15 | B |
| P7 Sky, weather and light | 0.25 | B |
| P8 Race day, timing, measuring and docs | 0.15 | B |
| **Total** | **≈ 2.1** | |

The critical path is P1's skeleton → P2's freeze → M1 → P4 or P5 → P8, about 1.1 agent-days: about a day and a half of wall clock with two workflows of two agents. If the owner's usage is tight, run each workflow's packages one after the other.

**Tier 2** (only after M3 passes, in this order; for Tier 1, the sections' text on these is void):
1. a multi-draw `BatchedMesh` path (§6.3), only if P8's measurements ask for fewer draws;
2. the train and the wakes (§9.3);
3. the barene (§10.3), the Piazza's stripes decal (§10.4), the laundry lines and the oleanders (§10.5);
4. the passerelle in the flooded Piazza and the birds (§11.4), the water streaks and the beacons (§11.6);
5. the Punta's boards and the pennant extra (§13.1); a detailed career card (§13.7: Tier 1 draws a flat silhouette);
6. the café orchestra stands, the training ship's rigging, the bricole's cormorants, and footbridges away from the routes;
7. the canal overlay (§11.9), unless M2 pulls it forward (§3.4).""")
for old, new in [("### P1: Data, land, routes and the skeleton (6–8 h)", "### P1: Data, land, routes and the skeleton (0.35 agent-days)"),
                 ("### P2: The look core (6–8 h)", "### P2: The look core (0.25 agent-days)"),
                 ("### P3: Landmarks (8–10 h)", "### P3: Landmarks (0.35 agent-days)"),
                 ("### P4: Cityscape (8–10 h)", "### P4: Cityscape (0.3 agent-days)"),
                 ("### P5: Waterfront (9–11 h)", "### P5: Waterfront (0.3 agent-days)"),
                 ("### P6: Nature and street (5–6 h)", "### P6: Nature and street (0.15 agent-days)"),
                 ("### P7: Sky, weather and light (8–10 h)", "### P7: Sky, weather and light (0.25 agent-days)"),
                 ("### P8: Race day, timing, measuring and docs (5–7 h)", "### P8: Race day, timing, measuring and docs (0.15 agent-days)")]:
    rep(old, new)
# P1 acceptance
rep("- `ENGINE-CHANGES.md` lists EC1, EC2 and the two beds, each with its file, its default and why.",
    "- `ENGINE-CHANGES.md` lists EC1, EC2 and the two beds, each with its file, its default and why.\n"
    "- **The real runs (§4.4):** `npx tsx scripts/racesim.ts venice-laguna 1 0` and `… 1 1`, and the same for `venice-ponte`, finish with no `respawn` line.\n"
    "- **The base measurement (§17.1):** at M1, the measure plan's five views with the stub art, on Low, Medium and High; P1 hands the draws and triangles to P8 for `DECISIONS.md`.")
# P2
rep("- the ArchBatch with its LOD and culling, the shadow proxies, and the skyline batch with its haze (§6.3, §11.2);",
    "- the ArchBatch's merged cells with their LOD switch, the merged shadow proxies, and the skyline sectors with their haze (§6.3, §11.2);")
rep("- the multi-draw check and the chunk fallback (§6.5). A Venice-only URL flag, `?venice-chunks`, forces the fallback on for testing.",
    "- the packed attributes and the buffer-size report (§6.5).")
rep("the Medium title shot draws the ArchBatch in 1 call, its proxies in 1 and the skyline in 1, read from `renderer.info`. With `?venice-chunks`, at most 20.\n- R10's answer is recorded (§6.5).\n- The batch's `update()` takes under 0.5 ms a frame on Medium.",
    "the Medium title shot draws the ArchBatch in at most 20 calls, its proxies in at most 4 and the skyline in at most 4, read from `renderer.info`.\n- The batch's `update()` takes under 0.2 ms a frame on Medium.")
# P5
rep("- the static boats, the movers, the wakes and the train (§9.3);",
    "- the static boats and the movers (§9.3); the train and the wakes are Tier 2;")
rep("and the walls meet the road's edge with no skirt showing.",
    "and the walls meet the road's edge with no skirt or earth slope showing (§3.5), seen from the Volo and from across the Bacino.")
rep("- On Medium the movers are 1 draw and the wakes 1.", "- On Medium the movers are 3 draws.")
# P6
rep("- the cypresses (§10.2), the barene (§10.3) and the Piazza's stripes (§10.4);",
    "- the cypresses (§10.2); the barene and the Piazza's stripes are Tier 2;")
rep("- On Medium the props are 1 draw (+ 1 shadow) and the trees 3–6.",
    "- On Medium the props are at most 6 draws (+ 3 in the shadow pass) and the trees 3–6.")
# P7
rep("- mist, birds, the rainbow, the acqua alta film and its passerelle, and the fireworks (§11.4);",
    "- mist, the rainbow, the acqua alta film and the fireworks (§11.4); the birds and the passerelle are Tier 2;")
rep("- glows, streaks and beacons (§11.6), including the pylons' and the cable's lanterns;",
    "- glows (§11.6), including the pylons' and the cable's lanterns; the streaks and beacons are Tier 2;")
rep("- last, the optional canal overlay (§11.9).",
    "- the canal overlay (§11.9) only if M2's screenshots need it (§3.4); otherwise it is Tier 2.")
# P8
rep("- the pylons, the boards and the pennant extra (§13.1);",
    "- the pylons (§13.1); the boards and the pennant extra are Tier 2;")
rep("`VOLO_TUNING`, `SET_PIECES`, `PHOTO_SPOTS` and `TITLE_SHOT` (§13.2–§13.4), and the career card's land (§13.7);",
    "`VOLO_TUNING`, `SET_PIECES`, `PHOTO_SPOTS` and `TITLE_SHOT` (§13.2–§13.4), and the career card's land (§13.7; a flat silhouette in Tier 1);")
open(p, 'w', encoding='utf-8').write(s)
print('ok part 4')
