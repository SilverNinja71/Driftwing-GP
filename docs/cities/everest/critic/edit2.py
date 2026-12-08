import sys
P = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/CITY.md'
s = open(P, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'FAIL ({n} matches): {old[:90]!r}')
    s = s.replace(old, new)

# 6.7 the cave light: two weights
rep("""- **`caveLight(atm, camera, track)`** in `art/light.ts`: `k` rises from 0 to 1 over the 18 m after the camera passes
  the portal, and falls over the 18 m before the mouth (by `caveDepth`). Inside, it blends `atm` toward ATMOSPHERE 7.4:
  `sunI` 0, `env` 0.3, `fog` `#0f5866`, `fogD` 0.0055, `exp` 1.12, `bloom` 1.25, `tint` `#d6f8ff`, `sat` 1.15. In the
  bore (s 3254–3324) the fog is `#10181c` and the ambient 0.25.
- One `HemisphereLight` (`#5fd0e0` over `#0f5866`) is added at load at intensity 0, so the shader programs compile once;
  it rises to 0.6 × k inside (0.25 in the bore). `EV.uCaveGlow = k` in the cathedral.""",
"""- **`caveLight(atm, camera, track)`** in `art/light.ts` blends `atm` toward ATMOSPHERE 7.4 with two weights, found from
  the camera's road s (its nearest sample, searched from last frame's) and `caveDepth` (critic: one weight hid the
  reveal):
  - **`kLight`** rises from 0 to 1 over the 18 m after the camera passes the portal, and falls from 1 to 0 between 30 m
    before the mouth (s 3626) and 15 m past it (s 3671): about 1.3 s at 120 km/h, the eye adapting. It drives
    `atm.sunIntensity` → 0, `envIntensity` → 0.3, `exposure` → 1.12, `bloom` → 1.25, `grade.tint` → `#d6f8ff` and
    `grade.saturation` → 1.15 (ATMOSPHERE's `sunI`, `env`, `exp`, `bloom`, `tint`, `sat`).
  - **`kFog`** rises with `kLight` at the portal but falls from 1 to 0 between s 3480 and 3560. It drives
    `atm.fogColor` → `#0f5866` and `atm.fogDensity` → 0.0055 (`fog`, `fogD`). The arch is within 15° of the road's
    heading from s 3500 on (`critic/out-arch.txt`), and the scene's fog also tints the sky dome's horizon band: a cave
    fog still on there would paint the doorway, the far rim and the sky's lower band dark teal (at 0.0055 the fog is
    total beyond about 400 m) until the last half second. The haze lifting toward the bright doorway is the look.
  - In the bore (s 3254–3324) the fog is `#10181c` and the ambient 0.25.
  - Before blending, it copies the outside values into `CAVE_VIEW.outside` (`valid`, the fog colour as `r`, `g`, `b`,
    `fogDensity`, `sunIntensity`: plain numbers, so `tunnel.ts` stays pure). The massif, the plume and the deck take
    their haze and light from there whenever `valid` is true, never the cave's.
- One `HemisphereLight` (`#5fd0e0` over `#0f5866`) is added at load at intensity 0, so the shader programs compile once;
  it rises to 0.6 × `kLight` inside (0.25 in the bore). `EV.uCaveGlow = kLight` in the cathedral.""")

# 6.8 the glow cone fades round the camera
rep("""  shimmering 0.9–1.0, with a soft spill quad on the snow outside. 1 draw.""",
"""  shimmering 0.9–1.0, with a soft spill quad on the snow outside. 1 draw. **The cone's alpha is multiplied by
  `smoothstep(25, 60, d)`**, d the camera's distance from the arch's centre (critic): the chase camera flies through the
  cone at the reveal, and an additive layer over the whole screen would wash the summit cyan. The spill quad keeps its
  alpha.""")

# 6.9 tests, shots, budget
rep("""  `check:world`; E3 is inert (a city without `light` gets a bit-identical `atm`).""",
"""  `check:world`; E3 is inert (a city without `light` gets a bit-identical `atm`); **the reveal** (critic): with the
  camera on the road at s 3560, 3600, 3630 and 3656, `caveLight` leaves `atm.fogColor` and `atm.fogDensity` exactly
  the outside's; `CAVE_VIEW.outside` equals the un-blended `atm` at every s; the cone's alpha is 0 at the arch.""")
rep("""- **Screenshots** (muted headless, Medium): the portal approach in golden light; the Cathedral S at noon (photo spot
  12); the exit passage with the arch filling the frame; the far rim looking back at the mouth (photo spot 13).""",
"""- **Screenshots** (muted headless, Medium): the portal approach (`everest-last-light`, golden); the Cathedral S at noon
  (photo spot 12); the reveal as a strip, `everest-ascent` at s 3560, 3630 and 3656 and `everest-last-light` at s 3630
  (the doorway bright and untinted, the summit through the arch in all four); the far rim looking back at the mouth
  (photo spot 13).""")
rep("""  lid's shadow, ≤ 25 k triangles on Medium; the view inside the cathedral ≤ 130 draws.""",
"""  lid's shadow, ≤ 25 k triangles on Medium. Inside the cathedral, Everest's share of the frame is ≤ 60 draws and
  150 k triangles (section 12.1); the whole frame is about 125–135 draws with one car until F4.

### 6.10 Keeping the reveal Everest's (critic)

Japan's signature climbs a tunnel of torii in golden light and glides 199 m toward Mount Takane. Everest's, at golden
hour, would read as the same beat. What only Everest has, and what the builders keep:
1. **Dark to dazzling.** The cave is closed and dim; from s 3560 the doorway blooms white (cave exposure and bloom on,
   no cave fog: 6.7), then resolves over 1.3 s as `kLight` falls. Japan's torii tunnel is open to the sky.
2. **The drop.** The glide leaves the lip 232 m above the cloud deck, over a rift whose floor is 510 m down, with the
   rift's three mist banks rising through it (7.6). They stay Tier 1.
3. **Spindrift and the plume.** The snow snakes cross the landing and the arête (s 4042–4232) and the plume streams
   east off the summit through the whole glide (7.4, 7.6). Both stay Tier 1.
4. **Cobalt in the headline, gold in Last Light.** Windhorse Ascent runs 15.4 → 16.4 h (11.1): a cobalt zenith over
   white snow, the summit's south-west face lit from behind the driver's left and its south-east face in blue shade.
   The golden light and the alpenglow belong to Last Light on the Roof, on the same route at 18.4 → 19.1 h, where the
   sun is under 2° at the Sky Gate and the summit glows pink. The cup no longer runs two golden sprints back to back.""")

# 7.2 sun yaw for the ascent
rep("""**Adopted:** ATMOSPHERE 5.2 and its two yaw changes: Base Camp Dawn −0.35, Windhorse Ascent **+0.31** (the low sun sits
in the Sky Ledge's only western window, 9.2° up at bearing 278 at the Sky Gate), Yak Bends Drift 0,""",
"""**Adopted:** ATMOSPHERE 5.2 with one change: Base Camp Dawn −0.35, Windhorse Ascent **0** (critic: the event moved to
15.4 → 16.4 h, section 6.10; the sun stands about 35° up at bearing 230 at the Sky Gate, behind the driver's left.
ATMOSPHERE's +0.31 put a 9° sun in the Sky Ledge's western window), Yak Bends Drift 0,""")

# 7.3 massif haze reads the outside copy
rep("""- **Haze:** the scene's fog colour and density, applied in its own shader by true distance and height (copied from
  `atm` in `update`);""", """- **Haze:** the scene's fog colour and density, applied in its own shader by true distance and height (copied in
  `update` from `CAVE_VIEW.outside` when it is `valid`, else from `atm`: section 6.7);""")

# 7.8 points: birds, glints and drips to Tier 2
rep("""**Adopted:** ATMOSPHERE 8, one points draw and one birds draw:""",
"""**Adopted:** ATMOSPHERE 8, one points draw. Tier 1 builds the ice crystals and the headlamps; the glints, the drips
and the birds' draw are Tier 2 (critic, scope):""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
