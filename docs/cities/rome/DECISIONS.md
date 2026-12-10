# Rome: build decisions

Choices made while building Rome, with the reason for each. CITY.md is the design; this file
records where the build differs from it or settles something it left open.

## The lead's answers (CITY.md 14.2)
- Decisions 1-9 and 11: CITY.md's defaults are built (the Aracoeli on the west shoulder, Tier 1b;
  stone barriers on the quay; the current rival tune; invented titles only; nothing in the game
  for the heritage flag; Japan keeps the first event; the wet time trial kept; the tip density
  kept; Tier 2 order E3, E7, E1, E8, E10, E9; flights checked once the gameplay merge lands).
- Decision 10: Rome keeps its arena hero.
- Decision 12: the gate has `minApex: 10`. The checks pass with it: the computed apex was 6.3 m,
  now 10.0 m; Ring A (`{ gate: 0, t: 0.5 }`) follows it to y 26.0 and still validates.

## Build choices
1. **Lamp posts stand 14.2 m from the centre line, not 13.7 m.** The engine drops any fixed prop
   closer than 4.5 m to the corridor's edge (9.1 m out at width 13), so a post of radius 0.35 at
   13.7 m would be dropped silently. The road shader's pools are unchanged.
2. **The sixth scenery kind's id is `rock`, drawn as ruins.** The shared test
   `tests/scenery-float.test.ts` checks kinds named `rock` and `shrub` on every route. The ruins
   (broken drums, wall stubs) are Rome's rocks, so the id changed and the look did not.
3. **Landmark check circles.** Each footprint is covered by circles of at most 12 m reaching at most
   1 m past it (a band along the outline, a grid inside, small circles for what's left), about
   3,300 in all. Three footprints lose the circles that fall on the road, by design: the
   aqueduct and the bridge (they span the road; their arch props carry the crossing), and the
   theatre (its rectangle is the half ring's bounding box; the facade itself stands 7.9 m off).
4. **The tunnel portals and tube are not check props.** A portal is a wall 10.1 m from the centre
   line, which the arch rule (posts 12 m out) can't hold; the tunnel is art in the cut (CITY.md
   4.4), and the cut stays empty of props, trees and crowds.
5. **The radio's `gateAhead` lines are dropped.** The shared radio has no `gateAhead` key, so
   `tests/radio.test.ts` refused it. The circuit gets a plain drift-zone line instead (the zone
   line fires on every zone, so it can't name the gate).
6. **Far roofscape paint** uses the distance from the lap's middle, not from the road: the ground
   callback's road distance stops at 99 m.
7. **Footprint gap test at 0.4 m.** The aqueduct/Palatine gap is 1.00 m by `city/gaps.py`; sampled at
   1 m the check reads 0.43, so the test allows 0.4.

## Pending (needs the gameplay merge)
- The in-game first 30 seconds (R0 lifting the field, the gate's glide through Ring A, R1 through
  Ring B), rivals through the gate, and whether `gate2` plays: recorded once GAMEPLAY A1-A3 are on
  the lead's branch.
8. **The sunset event's sun yaw is 0.587, not 0.681.** Re-solved on the built route from the middle
   of the Chariot Straight (s 1825): at 19.10 the sun's half-set disc sits under the great dome,
   within 1 degree (verify/night). The old value left it 4.4-5.1 degrees to the side.
9. **Two far landmarks moved in the far group's code.** The castle stands about 45 m inland of
   `FAR_AT.castle` (5 m from the Tiber), and the Caracalla stand-in at (730, 1340): (640, 1230) is only
   248 m from the sprint's run-off, inside the far group's 290 m rule. The great dome's lantern top is
   at y 173.1 (the dome stands on the hill at 37.1), as the sunset solve expects.
10. **The tunnel's walls follow the engine's road, not a flat 10.1 m.** The engine widens the road
    through the tunnel's bend (half-width 6.6-8.3 m, barrier line 9.6-11.3 m), so a wall at 10.1 m
    would stand inside the road there. The walls stand at max(10.1, barrier line + 0.7), smoothed:
    10.3-12.1 m. The portal openings follow. The tube and lid also give 135 replay bands a route
    (a centre-line row above the vault added to CITY.md 4.4's two rows).
11. **Medal targets** from `scripts/time-events.ts` (the AI pilot in the starter Albatross, Normal
    rivals), at the script's ratios: Ponentino 95.0 s (Zenith 93.0), Sampietrini Bagnati 91.2 s
    (114.0 / 102.5 / 95.0 / 88.5), Il Trionfo 86.6 s (Zenith 85.0, unchanged), Tramonto sulla Cupola
    183.5 s (229.5 / 206.5 / 191.0 / 178.0). The night drift: a pilot drifting at 0.6 scores 12,672 over
    two laps, so the targets are 6,500 / 12,500 / 20,000 / 33,000 (about 0.5, 1, 1.6 and 2.6 times it).
    All with ramps that don't lift yet: re-time after the gameplay merge.

## M2 measurements (Medium unless said; calls / triangles; the full field in view)
grid 305 / 658k; mid-race 213 / 754k; sprint grid 303 / 783k; title 172 / 510k; glide 95 / 435k;
giro 124 / 496k; aqueduct 109 / 461k; circus 262 / 725k; quay 246 / 587k; capitol 115 / 429k;
hairpin (night) 105 / 410k; sprint R2 131 / 565k; R0 198 / 634k; Low grid 267 / 485k; High grid
563 / 1.75M. Japan on the same build: High grid 732 / 2.75M, Medium mid-race 246 / 887k. The base
(stub art, M1) was 355 / 588k at the grid: Rome's own art adds about 70k triangles there, and the
cut scenery mix gave back more draws than the landmarks cost.

## M2 "reads as Rome" (CITY.md 15, P8)
- grid: the arena at the end of the avenue, the festival cloths, palazzi (2 markers).
- glide: the arena's arcades, umbrella pines, the crowd (2).
- aqueduct: umbrella pines' flat crowns, the Palatine's brick arches (2).
- circus: the Palatine's arches, umbrella pines, the obelisk (3).
- quay: the bridge's arches, the arena on the skyline (2).
- hairpin (night): palazzi lit, the dome on the skyline (2).
12. **Review fixes (M3).** The island's crowd moved to (-262, 492), off the hospital block (its
    check now tests every figure); scenery shapes are handed out as fresh copies (the world disposes
    them); palazzi refill at once after a camera cut and spill past-cap near blocks into the far
    mesh; the height function no longer allocates (it runs every frame for the cameras).
13. **Lead's M2 review (M3).** The arena's piazza is warm travertine paving with fallen ruins and
    pines away from the road; steep faces and the quay walls are tuff, brick and travertine with
    ivy and rain streaks, and the engine's pale rock layer is kept faint (no white faces); the quay
    is grey stone slabs; lamps ring the hairpin's outside (s 2850-3010) so its line shows at night.

## M3 runs (autopilot, Medium, headless; ramps don't lift yet)
- Ponentino 98.3 / 99.0 s, Il Trionfo 85.1 s, Sampietrini Bagnati 94.0 s, Giostra di Notte 186.9 s,
  Tramonto sulla Cupola 187.1 s: all finish, P1, no console errors, 8.0-10.4 s from Drive to racing.
- `node scripts/playtest.mjs --quick`: passed.
- Pending until the gameplay merge (CITY.md 10.3, 11): R0 lifting the field, rivals through the gate
  (expected at least 4 of 5), R1's take-offs and landings at Porta Capena, whether `gate2` plays.
- Not Rome's: `roadUniforms.uLampSpacing` is shared by every road; Rome sets it (reference-counted)
  while a Rome world is alive. Harmless while the game holds one world at a time.

## M3 measurements (Medium; calls / triangles; Japan measured on the same build)
grid 315 / 701k (Japan's golden-gates grid 372 / 1.01M, mirror-dawn grid 340 / 922k); mid-race
200 / 733k; sprint grid 303 / 784k; title 175 / 515k; glide 102 / 490k; giro 130 / 521k;
aqueduct 109 / 461k; circus 264 / 728k; quay 247 / 588k; capitol 116 / 430k; hairpin 106 / 412k;
sprint R2 135 / 573k; R0 205 / 646k. Low grid 273 / 487k. High grid 579 / 1.78M (Japan 732 / 2.75M).
14. **Terrain load time (M3, the lead's ask).** `scripts/load-cost.ts` on Medium, same machine:
    before 2.78 / 2.54 µs a triangle (2.05x / 1.87x Japan) for rome-anello / rome-trionfi; after
    1.75 / 1.76 µs (1.35x / 1.36x Japan; target 1.5x). The fixes: the river and ridge distances no
    longer allocate, and the ground paint reuses the water distance and the vertex's height for its
    biome instead of working the height out again. No height changed.
15. **The lead's M3 review.** Window panes are drawn in the shader (dark glass, half of them lit warm
    at night with a lamp spot and a curtain edge) instead of read from the atlas; the lit/dark hash
    rounds its inputs, since an interpolated per-instance seed wobbled per pixel and made the panes
    sparkle like static. The quay's cut banks are grass with ivy, pines on the steeper banks; the
    arena's piazza is rings of 7 m slabs in two travertine tones, readable from the glide.
16. **Tier 1b.** Built: the hill church on its podium with its long stair (full podium, not the
    fallback card; 10.1 m in plan from the tube's outer wall), the extra river buildings (Portunus,
    Cosmedin with its bell tower, the Portico of Octavia, the island's prow, Ponte Rotto and Ponte
    Palatino), the gladiator school (its oval sunk by a small basin), the baths' exedra, a generic brick
    tower at the markets, the far cathedral front and great baths (the baths at (760, 1400): (730,
    1340) is inside the far group's 290 m), birds (two dusk murmurations and day birds), pictogram
    shop signs, café umbrellas, generic boxy scooters and cats (High and up). The church's stair and
    the apron at its door have their own footprint, so no palazzo, tree or prop stands on them. Not
    built from ATMOSPHERE 8.1: leaves, spray, steam and moths (the 2-draw particle budget).
17. **Tier 1b measurements** (Medium; calls / triangles): grid 318 / 716k, mid-race 189 / 703k,
    circus 265 / 737k, quay 250 / 595k, church view 323 / 680k; High grid 587 / 1.89M (Japan 732 /
    2.75M). Drive to racing on this (slower, restarted) host: rome-oro 14.8 s, rome-trionfo 12.9 s,
    Japan's two first races 14.5 and 13.6 s on the same build. Speed-ups: the landmark check circles
    are worked out once (placing props 529 -> 147 ms in Node), and the trees ask for the exact route
    distance only near a route.
18. **Tier 2 art (the lead's list).** The church front keeps its bare brick and gains two rose windows
    over the side doors, a travertine cornice band and four shallow pilaster strips (LOD1 keeps the
    doors, windows and band as cheap shapes). G1 already has a third LOD (296 triangles), so (b) needs
    nothing; (c) more crowd motion is left as it is. E1-E14 stay parked (the lead may take E3 and E7).
19. **Draw-call cuts (the lead's go, on base fb43499).** One commit each: the Fori, Circus and Tiber
    groups cast no shadow on Low and Medium; birds and mist are High and Ultra only; the shop signs
    ride in the furniture tiles; crowd groups over 450 m from the camera are left out. Same run,
    Medium (calls / triangles): Rome grid 270 / 541k vs Japan grid 259 / 758k; Rome mid-race (80
    frames, the Giro) 150 / 528k vs Japan mid-race 157 / 612k; Rome on the Chariot Straight 92 / 276k
    vs Japan on the gates climb 224 / 699k. Before/after shots of the Giro and the Forum Boarium at
    chase distance look the same (giro 101 -> 99 calls, far side 95 -> 92).
20. **Stage 0 (the lead's integration data; the current build ignores it).** Base bebc291 merged
    (registries keep both Amazon and Rome). Added: the open quay as `{ side: -1, kind: 'none', open:
    true }` behind `OPEN_QUAY` in routes.ts (off: the stone stays until W3-W6); `lampZones` on both
    routes (the city's lamp colour `sky.lamp` '#ffc27a'; the quay '#ffd08a', the tunnel '#ffae52');
    `setPieces` (circuit glide 414, crane 1763, low 2350, tunnel 2752; sprint glide 1968, crane 286,
    low 747, tunnel 1149); `title: { lookUp: 1.3 }`. The cup's unlock was already 0.
