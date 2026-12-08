import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

rep("""(`CATHEDRAL_NOON`, 12.0 → 12.6, yaw 0) | the trial wears the golden look |""",
"""(`CATHEDRAL_NOON`, 12.0 → 12.6, yaw 0) | the trial wears the ascent's cobalt afternoon (little lost since the critic's change) |""")

rep("""## 17. Critic's notes

(Left empty for the critic.)
""", """## 17. Critic's notes (8 December 2026)

An adversarial pass checked this file against the real engine (`/home/user/driftwing-gp`, read only) and the brief.
The numbers come from scripts in `critic/` that load the base's own `Track`, `placements.ts` and `Race` with the
repo's `tsx`: `check.ts` (`out-stats.txt`, `out-race-albatross.txt`, `out-race-puffin.txt`, `out-race-gannet.txt`)
and `arch.ts` (`out-arch.txt`). The file as it stood before this pass is `critic/CITY.before-critic.md`. Where this
section and an older line disagree, this section wins.

### 17.1 Checked and sound

- **Routes**, with the base's `Track` on `everestTerrain`'s heights: windhorse 4,308.0 m, steepest 9.77 % at s 2440,
  tightest radius 22.9 m; basecamp 2,117.1 m, 6.20 %, 26.1 m; checkpoints exactly 5.4's lists; gate spans 188.3,
  198.7 and 180.0 m with apexes 6.6, 8.5 and 7.1 m. The base's `validateRamps` and `validateRings` pass on both.
- **Races**, six cars with the base's `Race` and the autopilot: windhorse Albatross 109.6 s, Puffin 126.3 s, Gannet
  116.3 s; basecamp (two laps) 123.3, 137.0 and 130.3 s; no respawns, every gate flown. It drives with the current
  handling: slowest 46–63 km/h on the Stairs' hairpins, fastest about 233 km/h into the Double Kicker.
- **The sun** (`sweepHour` by progress, `sunDirection`): in Last Light it stands 1.4° up at bearing 268 when the car
  reaches the Sky Gate, so the summit is in full alpenglow; in the re-timed ascent, 35° up at bearing 230.
- **Engine fit:** E3's `light`, E5's `carveZones`, E14's `gantry` and E16's seventh `pick` argument are absent from the
  base, as 2.3 says; `seaLevel: null`, `WaterBody.calm`, `snowPoles`, `postcard?` and the `extras` contract are as 2.2
  says; `world.update` calls the sky and the extras before it sets the fog from `atm`, so E3's order works.
- **IP and respect:** no brand, logo, real car make, real monastery, person's name or national flag; real peaks appear
  only as inspirations under original names (the Wall, the West Spire, the Lantern); no lettering; strict sacred-site
  rules. Nothing to change.
- **Parallel packages:** file ownership is disjoint (2.1); the shared files take one line or one block per package;
  dependencies run P1's skeleton, then P4's API, then the rest (16).

### 17.2 What changed

1. **The budget** (1, 6.9, 12, 14.3 q8, 15, 16). "Common ≈ 86" was the retired coast's one-car frame minus its scenery,
   with terrain at 150 k. Japan's measured frames put the engine's base at about 95 draws and 450–500 k triangles with
   one car, and about 200 draws with six at the grid (Japan's grid: 341 and 1.07 M). No city can meet the 200-draw grid
   cap, so Everest now answers for its share (≤ 90 draws and 250 k on Medium, 60 and 150 k in the cave), measured as
   `dist` minus `dist-bare`, with whole frames reported beside Japan's.
2. **The reveal was fogged** (6.7–6.9). One weight kept the cave's teal fog (0.0055, total past about 400 m) until 18 m
   before the mouth, but the arch is in view from s 3500: the doorway, the far rim and the sky's horizon band would
   have been dark teal until the last half second. Now `kFog` clears by s 3560 and `kLight` (exposure, bloom, sun)
   fades from 30 m before to 15 m past the mouth, so the doorway blooms white and resolves; the massif, plume and deck
   read the outside's haze from `CAVE_VIEW.outside`; the additive glow cone fades round the camera instead of washing
   the summit cyan. A test and a four-shot strip pin it, and the Key fields are mapped to `Atmosphere`'s names.
3. **Too close to Japan** (1, 6.10, 7.2, 11). Japan's signature is a golden climb through a tunnel and a 199 m glide
   toward its mountain; Everest's was the same at the same hour, and its two windhorse events ran at back-to-back
   golden hours. Windhorse Ascent now runs 15.4 → 16.4 h, yaw 0, `COBALT`: the deep cobalt sky over white snow that only
   Everest has. Gold and alpenglow are Last Light's. 6.10 lists the Everest-only beats to keep.
4. **Base Camp Dawn is two laps** (11.1, 11.3): three made the city's first race about 3 minutes on one 2.1 km lap.
   Target placeholder 121.0 s.
5. **Scope 3.25 → about 2.0 agent-days** (1, 15). Packages port the prototypes as they are; the glints, drips, birds,
   kani gate, rift-head chorten, black tent and corral, mess domes, puja altar, helipad, col platforms, the portal's
   lamp shelves, the cave's snow drifts, the meltwater strip, the trailer, `points.txt` and the photo plan moved to
   Tier 2. Seven packages stay, still parallel.
6. **Engine and wording:** atlases and materials are made on first use, never at import, since `src/cities/art.ts`
   imports every city statically (3.3); the 10 % grade cap is the brief's, pinned in `tests/cities/everest.test.ts`,
   and `tests/cities.test.ts` doesn't check it (5.1); the base has no `ttEvent` or `scripts/tt-targets.ts` (11.4, P7);
   the Snout ring's centre is the base's `resolveRings` value (5.3).

### 17.3 Open risks

1. **The grid cap is the lead's call** (14.3 q8). Until it is restated, every city's grid fails it; Everest's estimated
   275–300 draws are under Japan's 341.
2. **The grid share sits at its cap** (about 80–90 of 90; scatter is about 63 of it). 12.3's first two cuts are the
   margin. If P1's M1 numbers come in higher, cut scatter before kits.
3. **The summit is small from the grid:** 10.3° up with only its top 329 m over a 7.3° foreground, about 3° tall (about
   55 px at 1080p). The plume (about 20° wide), the flags and the gompa carry the first read, and the big view is kept
   for the cave mouth on purpose. If the M1 grid shot doesn't read as Everest, the cheap lever is the grid camera or the
   title's `lookUp`, not the terrain.
4. **The cobalt afternoon hasn't been seen.** ATMOSPHERE wrote the 16.2 h key but never shot it as the hero look. P3's
   grid shot at 15.4 h and P2's reveal strip are the first look; if the doorway blooms too hard, lower the cave's
   `bloom` before touching the outside keys.
5. **The haze lifts inside the cathedral** from s 3480, so its last 170 m lose the teal fog. The emissive ice and the
   cave light keep it turquoise; check the strip.
6. **Rivals rarely fly** until C1 and C2 land (2.4): the player wins Everest's races by 11–15 %, and on the windhorse
   the two gates save about 186 m and 211 m of road.
7. **The share needs a dev switch** in Everest's `art.ts` and `scenery.ts`. It must stay inert; P7 checks that a build
   without `VITE_EVEREST_BARE` draws the same frame.
8. **Shared engine files:** E3, E5, E14 and E16 touch `world.ts`, `track.ts`, `gantry.ts`, `sceneryLayout.ts` and
   `types.ts`, which other cities may change too. Each is its own commit; name them in the M1 report.
9. **Not checked:** frame time on real integrated graphics (only draw and triangle counts), the fill cost of the deck,
   plume, mist and glow at 1080p, the atlases' paint time in a browser, and the prototypes inside the engine (`lm/` and
   `atmo/` have never run in the game).
10. **Browser time** is the bottleneck: software rendering runs at about a frame a second, two browsers serve the whole
    city, and P7 now runs the m3 plan on two builds plus Japan's views.
""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
