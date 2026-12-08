import sys
p = sys.argv[1]
s = open(p).read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit(f'expected {count} of {old[:80]!r}, found {n}')
    s = s.replace(old, new)

def rep_line(prefix, new):
    global s
    lines = s.split('\n')
    hits = [i for i, l in enumerate(lines) if l.startswith(prefix)]
    if len(hits) != 1:
        raise SystemExit(f'expected 1 line starting {prefix[:60]!r}, found {len(hits)}')
    lines[hits[0]] = new
    s = '\n'.join(lines)

def rep_block(start, end, new):
    """replace from the line that starts with `start` up to (not including) the line that starts with `end`"""
    global s
    lines = s.split('\n')
    a = [i for i, l in enumerate(lines) if l.startswith(start)]
    b = [i for i, l in enumerate(lines) if l.startswith(end)]
    if len(a) != 1 or len(b) != 1 or b[0] <= a[0]:
        raise SystemExit(f'block {start[:40]!r} .. {end[:40]!r}: {a} {b}')
    lines[a[0]:b[0]] = new.rstrip('\n').split('\n') + ['']
    s = '\n'.join(lines)

# ---- section 0
rep("the base branch `claude/cool-knuth-tk6bhd` (9d4304d):",
    "the base branch `claude/cool-knuth-tk6bhd` (bfd6dae, 8 December: the coast retired, Japan the only city):")
rep("""  6. **The shared tests in `tests/` run on every city's routes and events**, so New York fits them rather than changing
     them: the Lumen Leap is shortened from 239 m to about 225 m (`tests/routes.test.ts` wants every glide under 230 m;
     section 5.1), every gate keeps the default `minSpeed` of 24 m/s (`tests/halvard.test.ts`), the radio keys follow
     `tests/radio.test.ts`, and the weather keys and the cup's order are set so the career cards read right (section
     11.1).""",
"""  6. **The shared tests in `tests/` run on every city's routes and events**, so New York fits them rather than changing
     them: the Lumen Leap is shortened from 239 m to about 225 m (`tests/routes.test.ts` wants every glide under 230 m;
     section 5.1); the engine scenery grows more than 1,000 items a route and puts rocks and shrubs beside both roads
     (`tests/scenery.test.ts`, `tests/scenery-float.test.ts`; section 9); the radio keys follow `tests/radio.test.ts`;
     and the weather keys and the cup's order are set so the career cards read right (section 11.1). The Leap keeps the
     default `minSpeed` (24 m/s).""")
rep("- **No coast words in New York's code.** The coast is being removed, and its names are grepped for: never use",
    "- **No coast words in New York's code.** The coast was retired on 8 December, and its names are grepped for: never use")

# ---- section 1
rep("Medium worst views about 125–150 draw calls", "Medium worst views about 125–155 draw calls")
rep("about 5.75 agent-days in seven packages (section 15)", "about 6.25 agent-days in seven packages (section 15)")

# ---- section 2.1
rep("`STEAM_VENTS`, `CROWD_GROUPS`, `PLACES` (LAYOUT 4.1's table, renamed) |",
    "`STEAM_VENTS`, `CROWD_GROUPS`, `BEDS` (section 9), `PLACES` (LAYOUT 4.1's table, renamed) |")
rep_line("| `districts.ts` | P2 |",
    "| `districts.ts` | P2 | yes | `lots(): Lot[]` (seeded; section 8.1): each lot's centre, frontage, depth, heading, zone and height, `open` for a wharf yard left unbuilt, `frontage` when it faces a race road; `LOT_RULES` |")
rep_line("| `trees.ts` | P5 |",
    "| `trees.ts` | P5 (P1 writes the first working version) | yes | `SCENERY: SceneryKit` (six kinds through `pick`, read from its ground-use grid) and `FIXED_TREES` (the rows, the park, the plaza, the planters; section 9) |")
rep_line("| `art.ts` | P2 |",
    "| `art.ts` | P2 | no | `newyorkArt: CityArt` (assembles every art module; its `postcard` is `postcard.ts`'s) |")
rep_line("| `art/boats.ts`, `art/skyline.ts`, `art/trees.ts` | P5 |",
    "| `art/boats.ts`, `art/skyline.ts`, `art/trees.ts` | P5 | no | boats, the far skyline, tree meshes and the fixed-tree extra (sections 7.5, 8.5, 9); P1's stub of `art/trees.ts` already returns simple real shapes for all six kinds (the rock flat-bottomed), so the shared scenery tests run from M1 |\n"
    "| `postcard.ts` | P5 | yes (draws on the canvas it is given) | `postcard(theme, scene)`: the career cards' land (section 8.6) |")

# ---- section 2.2
rep("""- **`CityAudio`**: `place: (r) => (r.id === 'newyork-rainlight' ? 'harbour' : 'city')`. The engine plays
  `amb_harbour` if it is ever baked and nothing for `'city'`; the rain, night and crowd beds carry the sound.
  `beds: (r) => (r.id === 'newyork-rainlight' ? { coast: 0.2, forest: 0.05 } : { coast: 0.1, forest: 0.05 })`.""",
"""- **`CityAudio`** (the base's shape since 8 December): `places: ['wharf', 'avenue']`,
  `place: (r) => (r.theme === 'wharf' ? 'wharf' : 'avenue')`,
  `beds: (r) => (r.theme === 'wharf' ? { water: 0.3, trees: 0.08 } : { water: 0.15, trees: 0.06 })` (section 10.6).""")
rep("""- **`SceneryKit`**: four kinds through `pick` (locust, plane, maple, ailanthus) for the random fill only. Street rows,
  the park, the plaza and the planters are fixed trees drawn by P5's extra (section 9), because check-world holds every
  engine tree 4 m off the corridor.""",
"""- **`SceneryKit`**: six kinds through `pick`: four trees (plane, locust, maple, ailanthus), `shrub` and `rock`, placed
  by a ground-use grid built from the lots: side-street tree pits, open wharf yards, the back gardens and beds beside
  the race roads (section 9). The race roads' street rows, the park, the plaza and the planters are fixed trees drawn by
  P5's extra (section 9), because check-world holds every engine tree 4 m off the corridor.""")
rep("""  `PropsBuild`; `extras(track, ctx)` returns every art module's `CityExtra`s.""",
"""  `PropsBuild`; `extras(track, ctx)` returns every art module's `CityExtra`s; `postcard(theme, scene)` draws the
  career cards' land (section 8.6).""")
rep("""- **Route data**: `wingGates`, `driftZones`, `barrierZones`, `checkpointSpacing`, `runoff`, and the contract's
  `ramps`, `rings` and `crowds`.""",
"""- **Route data**: `wingGates`, `driftZones`, `barrierZones`, `checkpointSpacing`, `runoff`, and the contract's
  `ramps`, `rings` and `crowds`.
- **Themes**: the sprint is `'wharf'` and the circuit `'avenue'`. The engine reads a theme only for a run-off's closure
  (neither name is in its table, so the sprint's run-off ends in the default trestles and blocks), snow poles (none)
  and `'mountain'` barrier colours; New York uses it for the postcards and the audio place.""")

# ---- section 2.3
rep("""E7 per-place sound beds (`'city'` stays silent until the lead
bakes a stream);""", """E7 one-shot sounds (none; per-place beds are already in the
engine, section 10.6);""")

# ---- section 5
rep("  city: 'newyork', theme: 'city', closed: false, land,", "  city: 'newyork', theme: 'wharf', closed: false, land,")
rep("  city: 'newyork', theme: 'city', closed: true, land,", "  city: 'newyork', theme: 'avenue', closed: true, land,")
rep_line("| Shared tests |",
    "| Shared tests | every test in `tests/` passes with New York registered: among them `routes.test.ts` (every span 120–230 m, the road round longer than 1.15 × the span, landing gaps, wings fold), `scenery.test.ts` (more than 1,000 engine scenery items a route, all 4 m clear), `scenery-float.test.ts` (rocks and shrubs beside each road, on the ground), `cities.test.ts` (registries, audio places and beds, credits, radio scopes), `contract.test.ts`, `radio.test.ts`, `career.test.ts` (rivals only in races; `EVENTS` in the cup's order), `postcard.test.ts`, `roadMesh.test.ts`, `terrain.test.ts` and `replay.test.ts` |\n"
    "| Scenery counts | at density 1, at least 1,200 engine scenery items on each route; at Medium's 0.75, at least 30 rocks and shrubs within 40 m of each corridor, at least 8 of each, at most 5 % of each hanging over 0.5 m (section 9) |")

# ---- section 8
rep("8. the count is within ±5 % of 4,953 plus the start's new lots.",
    "8. the count is within ±5 % of 4,953 plus the start's new lots;\n"
    "9. **beds and yards**: no lot within 2 m of a bed (section 9); the wharf lots left open (55 %, LANDMARKS 5) are\n"
    "   returned too, flagged `open`, and don't count in rule 8.")
rep("section 6.6's overhead", "section 6.3's overhead", 2)
rep_block("## 9. Nature", "## 10. Sky, weather, light and sound", """### 8.6 Postcards (P5: `postcard.ts`)

The career cards draw each route's land over the event's sky through `CityArt.postcard(theme, scene)`; a city without
one gets the engine's hills. Canvas only, no lettering, under 2 ms a card, with `scene`'s colours (`haze`, `water`,
`land`, `near`, darkened by `night`):
- **`'wharf'`** (Rainlight Run, Arch Sunset): the river across the lower third; the Granite Bridge's two towers, each
  with its pointed arch cut out, and the cable's curve between them; behind it the Manhattan skyline, the Aurelian's
  four tiers with amber lantern rings and Vela's sail crown among plain blocks; Brooklyn's warehouse roofs and two water
  towers along the bottom. After dark: warm window dots, the bridge's necklace lights, and their streaks on the water.
- **`'avenue'`** (Steam at Sunrise, Iron & Steam, Lumen Nights): Lumen Square from the street: the two towers framing the
  card with the lit lintel truss between them, the El's green girders across the lower third, neon colour blocks
  (pictograms only) mirrored in the wet street, two steam columns.

P5's test records both, as `tests/postcard.test.ts` does for Japan: they differ from each other, from the hills, and
from themselves after dark.

## 9. Nature (P5: `trees.ts`, `ground.ts`, `art/trees.ts`)

Two shared tests count the engine scenery (what `placeScenery` places: `SCENERY`'s kinds only, never the fixed trees)
on every route:
- `tests/scenery.test.ts`: more than 1,000 items at density 1, all 4 m clear;
- `tests/scenery-float.test.ts`: at Medium's density (0.75), more than 20 rocks and shrubs together within 40 m of the
  corridor, at least one of each, and at most 5 % of each with its base more than 0.5 m over the drawn ground.

New York's own test keeps a margin (section 5.4): at least 1,200 items a route at density 1, and at least 30 rocks and
shrubs within 40 m, at least 8 of each.

- **Six engine kinds** (`SCENERY.kinds`, the framework's maximum): ATMOSPHERE 3.1's trees, ported from
  `atmo/trees4.ts`, and two small kinds.

  | Kind | What | Radius | Scale | Triangles (L0 / L1) | Shadow |
  |---|---|---|---|---|---|
  | `plane` | London plane | 4.2 | 0.9–1.15 | 340 / 64 | yes |
  | `locust` | honey locust | 3.6 | 0.85–1.1 | 300 / 48 | yes |
  | `maple` | red maple | 3.4 | 0.85–1.1 | 320 / 56 | yes |
  | `ailanthus` | tree-of-heaven, the wharf weed | 2.8 | 0.7–1.0 | 260 / 44 | yes |
  | `shrub` | privet and sumac: three or four lumpy blobs, privet `#3e4a2c`, 30 % sumac `#8a3a22` | 1.0 | 0.7–1.4 | 80 / 24 | no |
  | `rock` | schist and granite rubble: a low boulder whose lowest vertices sit flat at y 0; `#6f6c66`, `tint` toward granite `#8a8780` | 1.1 | 0.5–1.5 | 60 / 20 | no |

  `drop` is Japan's (`src/cities/japan/kit.ts`): rock `(0.3 + 0.75·slope)·scale`, shrub `0.2 + 0.6·slope·scale`,
  trees 0.25. TV bands as ATMOSPHERE 3.1, plus shrub `[1.0, 0, 1.4]` and rock `[1.1, 0, 0.9]`.
- **Where they grow: the ground-use grid.** `pick` gets no road distance and knows nothing of the buildings, so
  `trees.ts` builds a grid on its first call: 4 m cells over x −2,200…1,600 and z −1,300…1,500, one byte each (about
  0.67 MB, about 50 ms, built once from P2's `lots()`, the footprints `places.ts` names, and `BEDS`). Each cell has one
  use:

  | Use | Cells | `pick` (r is its 0–1 pick) |
  |---|---|---|
  | closed | inside a built lot or a named footprint, plus 1.5 m | nothing |
  | yard | inside a wharf lot left open (`open`) | shrub r < 0.3, rock < 0.45, ailanthus < 0.6 |
  | pit | 0.5–4 m outside a built lot's street face, where that lot doesn't face a race road (race roads have the fixed rows) | brooklyn and heights: locust < 0.38, plane < 0.66, maple < 0.85; manhattan, civic, downtown and midtown: plane < 0.5, locust < 0.85; wharf and lumen: nothing |
  | bed | inside a `BEDS` box | shrub < 0.55, rock < 0.85, ailanthus < 0.95 |
  | garden | the Heights' back gardens and Lamplighter Park's lawn (section 4's `paint`) | maple < 0.25, locust < 0.45, shrub < 0.75 |
  | open | everything else: streets, plazas, quays, water | nothing |

  Shrubs and rocks also need `slope ≤ 0.35`. **While `lots()` returns no lots** (P1's stub, until P2 merges), every land
  cell of the brooklyn, heights, manhattan, civic, downtown and midtown zones is a pit at a quarter of those odds, so
  both counts hold from M1. If a route falls under 1,200 with the real lots, widen the pit band to 0.5–5 m, then let
  pits line the race roads' side streets beyond 30 m of the corridor.
- **`BEDS`** (P1, `places.ts`): weedy banks and planted strips beside the race roads, as boxes along a route (`side` −1
  left, 1 right, 0 both; `lat` in metres from the centre line). Start from these; P1 moves a box along its road (never
  nearer than lat 15) if a footprint, a quay edge (keep 8 m), the water or a lot is in it, and P2's lots keep 2 m clear
  of every bed (section 8.1, rule 9):

  ```ts
  export const BEDS = [
    { route: 'newyork-rainlight', from: 1606, to: 1630, side: 0, lat: [15, 40] },  // the canal's west bank, by the bascule
    { route: 'newyork-rainlight', from: 1694, to: 1720, side: 0, lat: [15, 40] },  // the canal's east bank, on Dock Street
    { route: 'newyork-rainlight', from: 1980, to: 2120, side: -1, lat: [15, 34] }, // the anchorage green, inside the curve
    { route: 'newyork-lumen', from: 1760, to: 2040, side: 1, lat: [15, 40] },      // the Flyover meadow, toward the river
    { route: 'newyork-lumen', from: 1200, to: 1420, side: 1, lat: [15, 34] },      // the works yard, south of Pier Street
  ];
  ```

  Together they cover about 5,000 m² beside each route: at Medium about 70 rocks and shrubs on the sprint and over 100
  on the circuit, all within 40 m. Beds are flat ground (the quays stand 5 m over the water and beds keep 8 m from their
  edges), so nothing hangs.
- **Fixed trees** (`FIXED_TREES`, drawn by P5's extra in `art/trees.ts`): the race roads' street rows (planes and
  locusts on the avenues, pears in pits), Lamplighter Park (−415, 65), the square's plaza trees and the planters
  (radius 1.1). Merged per 400 m cell; cells beyond 650 m hidden; street-row trees at most scale 1.0. They are not
  engine scenery because street trees stand closer than 4 m to the road. P5's audit holds LAYOUT 6 #9's rule instead: a
  trunk at least 4.35 m beyond the corridor edge, a crown at least 0.5 m beyond it (radius included), and at least
  8.6 m + radius from any glide segment; no row inside a flight zone's 16 m overhead box.
- **Small life** (seabirds over the river, pigeons on the El): Tier 2.
""")

# ---- section 10
rep_block("### 10.6 Sound (P1 data)", "### 10.7 Tier 2", """### 10.6 Sound (P1 data)

`CityAudio` (section 2.2) names two places, `wharf` (the sprint) and `avenue` (the circuit). Their baked beds,
`amb_wharf` and `amb_avenue`, don't exist until the lead bakes them with `scripts/gen-sfx.ts` (suggested: water
slapping the bulkheads, a far ship's horn and rain on tin roofs; a far city hum, steam hiss and the El's distant
rumble). Until then the engine plays its synthesized water and tree beds at full level, with the rain, night and crowd
beds. New York adds no audio files, and nothing plays in tests. One-shots (the El's rumble, steam hiss, horns, the
bascule's bell) are Tier 2 (E7). `art/life.ts` stays a stub returning `[]`.
""")
rep("5. E7 sounds.", "5. E7 one-shot sounds.")

# ---- section 12
rep_line("| Engine scenery trees |", "| Engine scenery (six kinds) | about 8 (18 at most) | ≤ 45 k | P5 |")
rep_line("| **New York, total** |", "| **New York, total** | **about 36–60** | **target ≤ 250 k** | |")
rep("so the frame lands near 125–150 draws.", "so the frame lands near 125–155 draws.")
rep("(3) engine\nscenery density −10 %;", "(3) pits more than\n400 m from the road grow planes only (fewer kinds a far cell; the counts don't change);")

# ---- section 14
rep_line("| 21 |", "| 21 | Audio places that don't exist (`ny_street`); the base's audio changed on 8 December (`places`, beds `{ water, trees }`) | `places: ['wharf', 'avenue']` (2.2, 10.6) |")
rep_line("| 41 |", "| 41 | The Leap's `minSpeed: 22` | The default 24 m/s: cars arrive far faster; the coast's test that held every other gate at 24 went with the coast (5.2) |")
rep_line("| 44 |", "| 44 | LANDMARKS' start grandstand at (520, −464) | At the new start, (770, −464) (8.3) |\n"
    "| 45 | Four engine kinds growing only in green zones: under `tests/scenery.test.ts`'s 1,000 items, and no rocks or shrubs for `tests/scenery-float.test.ts` | Six kinds with `shrub` and `rock`, placed by the ground-use grid: side-street pits, open wharf yards, gardens and beds by the roads (9) |\n"
    "| 46 | Both routes on theme `'city'`: one picture (or the engine's hills) on every career card | Themes `'wharf'` and `'avenue'`, and New York's own postcards (2.2, 8.6) |\n"
    "| 47 | Written against the base at 9d4304d; the base is now bfd6dae (the coast retired, `tests/halvard.test.ts` gone, the scenery tests on every route, `CityAudio` and `CityArt.postcard` new) | Checked against bfd6dae (0, 2.2, 9) |")

# ---- section 15
rep("Seven packages, about 5.75 agent-days.", "Seven packages, about 6.25 agent-days.")
rep("""  `index.ts`; a stub of every other file in section 2.1; the two registry lines;""",
"""  `index.ts`; a stub of every other file in section 2.1, except that `trees.ts` gets its first working version (the
  six kinds, the grid with its M1 fallback, `BEDS`, Japan's `scale` and `drop`) and `art/trees.ts`'s stub returns
  simple real shapes (section 9); the two registry lines;""")
rep("""  constants in `places.ts`; `ROUTES` with the final ids; `DRESSED_SPANS`; `CHECK_KINDS`, `CHECK_SIZES` and
  `checkProps(track)`.""",
"""  constants in `places.ts` (with `BEDS`); `ROUTES` with the final ids; `DRESSED_SPANS`; `CHECK_KINDS`, `CHECK_SIZES`
  and `checkProps(track)`.""")
rep("""  3. Every shared test passes with New York registered (section 5.4), and `npm run check:world` passes for both
     routes.""",
"""  3. Every shared test passes with New York registered (section 5.4), the two scenery tests included (section 9's
     fallback while `lots()` is empty), and `npm run check:world` passes for both routes.""")
rep("""  8. The M1 baseline: draws and triangles at the plan views with New York's art stubbed, written in `DECISIONS.md`.
- **Effort:** 0.75 agent-day.""",
"""  8. The M1 baseline: draws and triangles at the plan views with New York's art stubbed, written in `DECISIONS.md`.
  9. `BEDS`: every box beside its road, outside every footprint and 8 m from every quay edge (P1's audit).
- **Effort:** 1.0 agent-day.""")
rep("""  `cell()`, `extra()`, `ArtModule`), `NyMaterials`, the atlas cell names, `NY_BOB`, and `art.ts` calling every module
  in section 3.4's order, each still a stub.""",
"""  `cell()`, `extra()`, `ArtModule`), `NyMaterials`, the atlas cell names, `NY_BOB`, the `Lot` type (section 2.1), and
  `art.ts` calling every module in section 3.4's order, each still a stub.""")
rep("  3. The lot audit (section 8.1's eight rules)", "  3. The lot audit (section 8.1's nine rules)")
rep("""  6. Shots of the canyon grid and Lantern Avenue at night, checked against sections 3 and 8.
- **Effort:** 1.0 agent-day.""",
"""  6. Shots of the canyon grid and Lantern Avenue at night, checked against sections 3 and 8.
  7. With the real lots in, the shared scenery tests and section 5.4's scenery counts still pass (section 9's pits and
     yards replace the M1 fallback).
- **Effort:** 1.0 agent-day.""")
rep("- **Files:** `ground.ts`, `trees.ts`, `art/trees.ts`, `art/boats.ts`, `art/skyline.ts`, `audit/p5.ts`.",
    "- **Files:** `ground.ts`, `trees.ts`, `art/trees.ts`, `art/boats.ts`, `art/skyline.ts`, `postcard.ts`, `audit/p5.ts`.")
rep("""  `ArtModule`s for boats, the skyline and the fixed trees; `sceneryGeometry` and `sceneryColour` for `art.ts`.""",
"""  `ArtModule`s for boats, the skyline and the fixed trees; `sceneryGeometry`, `sceneryColour` and `postcard` for
  `art.ts`.""")
rep("""  2. `SCENERY` has four kinds, and the shared scenery test passes; the fixed-tree audit (section 9) returns `[]`.""",
"""  2. `SCENERY` has six kinds; section 5.4's scenery counts and both shared scenery tests pass on both routes; the
     fixed-tree audit (section 9) returns `[]`.""")
rep("""     building (a shot from the crown); the lighthouse at (−900, 3200).
- **Effort:** 0.75 agent-day.""",
"""     building (a shot from the crown); the lighthouse at (−900, 3200).
  5. The postcards (section 8.6): both themes, by day and after dark, no lettering, and P5's recording test.
- **Effort:** 1.0 agent-day.""")

# ---- section 16
rep("""After each merge run
   typecheck, vitest and check:world; fix forward in the package's own files.""",
"""After each merge run
   typecheck, vitest and check:world; fix forward in the package's own files. P2's real lots change the scenery
   counts, so check section 5.4's scenery row after P2 merges (P5 fixes forward).""")

open(p, 'w').write(s)
print('ok')
