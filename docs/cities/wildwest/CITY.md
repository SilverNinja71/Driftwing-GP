# Sundown Mesas (`wildwest`): the build design

**What this is.** The one design that builder agents build Sundown Mesas from. Its town is Goldspur. It merges four specialist documents, resolves every conflict between them, maps them onto the game's real code, and ends with eight build packages (§16) and the order they merge in (§17).

**The sources** sit in this folder. They keep their detail; this file says which of it to build.

| File | What it owns | Used for |
|---|---|---|
| `LAYOUT.md` | the terrain, both routes, the railway, every place, the sun geometry | coordinates, terrain code (`scripts/wwTerrain.ts`), route code (`scripts/wwRoutes.ts`) |
| `LANDMARKS.md` | the architecture: recipes, the atlas, zones, LODs, clearances | geometry recipes (prototypes in `lm/kit.ts`, `lm/geo.ts`) |
| `ATMOSPHERE.md` | the ground colours, scenery, sky, fog, weather, particles, night, sound | colours, the scenery kit (`atmo/kinds.ts`), sky keys |
| `GAMEPLAY.md` | events, ramps, rings, crowds, hazards, cameras, AI | events, placements, camera spots (`gp/cams.json`) |

**Which one wins.** This file wins over all four. Where it is silent, each document wins in its own field: GAMEPLAY for play, LANDMARKS for buildings, ATMOSPHERE for colour and light, LAYOUT for everything else. "Accepted" changes from one document to another (§2) are part of the plan.

**Critic's pass (8 December 2026).** An adversarial review checked this file against the real engine (read only) and re-ran its numbers with the engine's own `Track`, validators, physics, AI pilot, terrain builder and tests' rules (scripts and outputs in `critic/`). It fixed the radio keys, which would have failed the shared radio test, the scenery count, which would have failed the shared scenery test, the train's driver, which kept the Mail off screen through the whole glide, two pieces of lettering, the Boot Hill radio line, the engine changes (now four small Tier 1 fields the city adds itself), the budget's base, and the effort (55–75 agent-hours to about 49, 2.0 agent-days, with Tier 1b and Tier 2 lists). §18 lists every change and the open risks. Where §18 and an older line disagree, §18 wins.

**The code it targets.** The lead's branch `claude/cool-knuth-tk6bhd` (commit ad260b6, read on 2026-12-08). It holds the city framework, Japan, the gameplay contract's typed `ramps`, `rings` and `crowds` on `RouteDef` with their checks (`src/world/placements.ts`, `tests/contract.test.ts`), `RouteDef.dressedSpans`, `WingGateDef.minApex`, `SceneryKit.minItems`, the 8.6 m glide lane and `scripts/measure.mjs`. The first draft of this file read `feat/japan` (a393363); §18 lists what changed. Builders branch from the lead's branch, push `claude/city-wildwest` and merge the lead's branch at each milestone (BUILD-BRIEF §5). They change engine files only as BUILD-BRIEF §3 allows (§3.2).

**Conventions.**
- +x is east, +z is south (north is −z), y is up, in metres.
- Bearings are compass bearings: bearing = atan2(dx, −dz).
- "Left" and "right" are as the car drives.
- `s` is road metres from the route's first point. On the sprint, race metres = s − 36. On the shared road (Main Street to the Rail Run, up to loop s ≈ 300), sprint s = loop s + 36.
- Every id starts `wildwest-`. Radio scopes end `_wildwest` or `_wildwest-<route or event>`.
- **P1–P8 and PE** are this file's build packages (§16). The other documents' proposals always carry their source: LANDMARKS P1, GAMEPLAY L10, ATMOSPHERE A4.
- **Tier 1** is what ships by M3 (11 December, 12 at the latest); **Tier 1b** is built right after M3; **Tier 2** is polish, after Tier 1b or left to the lead (§16).

---

## 1. The city in one page

**Two routes.**
- **Sundown Run** (`wildwest-sundown`), a 3,940 m sprint:
  - out of Goldspur's Main Street and along the Rail Run beside the Sundown Mail;
  - under the Washout Trestle, up Long Wash and through Prospector's Bends;
  - across the Last Chance Mine yard and through Last Chance Tunnel;
  - off the rim over Sundown Gorge (the Sundown Leap, 230 m), under Sundown Arch;
  - down the Sundown Grade and across the dry lake to the water stop.
- **Goldspur Loop** (`wildwest-goldspur`), a 1,635 m circuit round the town: the stockyards, Rattlesnake Gully (a 159 m wing gate), Boot Hill and Church Corner.

**Five events, one cup** (GAMEPLAY 1.1): Sundown Run (sprint, dusk), First Light (3 laps, dawn), Prospector's Drift (drift, afternoon), Beat the Sundown (sunset), Lantern Night (4 laps, night). The cup is the Sundown Cup, `wildwest-cup`.

**The signature moment.** The car bursts out of the tunnel into a 3° sun and launches off the rim through the Sundown Ring, with the sun inside the ring and the ring inside Sundown Arch (the ring comes with the gameplay merge, §6.5; until then the sun sits inside the arch alone). It races the steam train across: the Sundown Mail runs on its trestle 35–70 m ahead on the left, in the chase camera's frame for the whole glide (§9.6), 86 m above a jade river.

**The look.** Red-rock strata, cream sandstone, a packed-earth road, false fronts on boardwalks, timber trestles, saguaro silhouettes against a low sun, dust and steam lit from behind, and amber kerosene lamps at night.

**The budget.** The city's own share in its worst Medium view is about 24 draws (+4 shadow) and about 85k triangles, plus its scenery (33 draws at p95, 22k) and its fine terrain cells (up to about 16k in the gorge's view). The engine's base now costs over 200 draws and 625k triangles by itself (BUILD-BRIEF, 8 December), so the target is relative: Medium totals at or under Japan's for the same view (about 240–290 draws and 1.0–1.05 M triangles at the start with the pack; about 180 and 0.8 M mid-race), measured with `scripts/measure.mjs` (§13).

**The scope.** Tier 1 is about 2.0 agent-days (49 agent-hours) in nine packages, P1–P8 and PE (§16), mostly ported from the prototypes in `scripts/`, `lm/`, `atmo/` and `gp/`. Everything on the owner's list is in it: the town with its saloon, store, water tower and boardwalks, the mesas and red-rock canyons, the mine with its tunnel and ore carts, the railway and the Sundown Mail, cacti, tumbleweeds, dust devils and the sunset. Secondary art (cattle, the telegraph and the idling engine, the tramway and the stamp mill, the wagon camp and the finish's section house, wagons and horses, the handcar, motes, birds, mist, and the photo, trailer and set-piece spots) waits in Tier 1b; the mirage, the Milky Way, bats, wheel dust, lamp pools and sound wait in Tier 2.

---

## 2. Decisions and resolved conflicts

| # | Topic | What the documents said | Decision |
|---|---|---|---|
| D1 | Which plan | four documents, with proposals to one another | As the table above. LANDMARKS P1–P7 and P11–P13 are **accepted** (P5 with its own fallback: the corridor can't be held at ±9.1 m over the Narrows, so the truss's planes go out, D5); P8 (trade words) is **refused**, since BUILD-BRIEF §4 allows no lettering; P9 (timber start gantry) is **off** and left for the owner; P10 (check-world exemptions) is **withdrawn**, since the gallery's sets stand at ±12.8 m and pass as arches (§8.4), and no barrier is one-sided. ATMOSPHERE A1–A14 are **accepted**, except where this table says otherwise. GAMEPLAY L1–L14 and M1–M6 are **accepted**. |
| D2 | The API | the documents target the DESIGN.md sketch | Build against the lead's branch's real types (§3). Everything they lack is city art or an optional engine field (E1–E8). The city adds the Tier 1 fields itself, as BUILD-BRIEF §3 allows (package PE, §16); the rest wait for the lead. Each keeps a fallback in case the lead takes it out. |
| D3 | Last Chance Tunnel | LAYOUT 6.1 asks for an engine tunnel (uncarved terrain, cover lighting, a camera ceiling). LANDMARKS lines it as a bore. | **A timber gallery in a cut** is the plan (§9.5). The engine carves the road through the Reef as it carves any cutting, and the city roofs the 208 m with LANDMARKS 5.5's own lining, moved out to ±12.8 m: `tunnelSet()` every 4 m, with the bore shell as the gallery's walls and roof. A real bore needs holes in the terrain heightfield, which is too much engine work before the code freeze, so LAYOUT 6.1 is withdrawn. The name stays Last Chance Tunnel. |
| D4 | The tunnel's barrier | `none` at s 1,758–1,966 (the bore was the edge) | Drop that zone, so the default `wood` post-and-rail lines the gallery at the wall line. |
| D5 | Narrows Bridge's truss | `dressedSpans` (now on the lead's branch, where it only stops the engine's pillars) | City art in the Gorge zone, with its 15 panel points declared as arch props (§8.4). The planes move out to about ±13.35 m (the corridor is ±10.2 m at s 2,226), with floor beams under the deck, and a `wood` barrier zone (s 2,210–2,312) stands in front of them, because check-world wants a barrier in front of every arch post. The engine still builds the deck (`bridgeAbove` 9). The sprint's `dressedSpans: [{ from: 2226, to: 2296, dress: 'narrows' }]` stops its three pillar pairs (76 m tall, at s 2,232, 2,256 and 2,280; the engine's bridge is exactly s 2,226–2,296), so the truss carries the deck from rim to rim (critic). |
| D6 | Overhead structures | LAYOUT 6.2 asks for an `overhead` field | Not needed. A structure over the road is an `arch` `FixedProp` where a barrier stands in front of its posts. Where the road has none (Main Street, Long Wash, the leap, the west bench), only its legs are declared, as plain footprints, and the city's `spanCheck()` holds the span to check-world's beam rule (§8.2, §8.4). |
| D7 | Ramp lanes | LAYOUT 6.3 (`lane`) | Dropped (GAMEPLAY L7). Every kicker is full width. |
| D8 | Ramps and rings | LAYOUT 2.3: R1 960, R2 3,034, R3 700.4, R4 optional; rings A–C | GAMEPLAY 2.1 wins (validated against the contract). Add R0 (sprint 316, loop 280); move R1 to 922, R2 to 2,960 and R3 to 610; drop R4. The rings are Tie-Pile, Slickrock, Sundown (A), Culvert (B), Chute (C) and Gully. LANDMARKS' ramp dress moves with them (M1–M4). |
| D9 | Events | LAYOUT 7 has Noonday Hot Lap as event 4 | GAMEPLAY 1.1 wins: Lantern Night replaces it (L11). Noonday and Dust Devil Run stay spares and are **not built**. So `HEAT`, `DUST`, the haboob, W4 (road mirage) and W5 (dust weather) are cut. |
| D10 | The horizon ring | LAYOUT 6.4 extends `BackdropDef` (volcano only today) | City art: a far-plane extra drawn like `render/backdrop.ts`, with ATMOSPHERE 5.4's colours and alpenglow (§11.2). |
| D11 | The river | `WaterBody` with `line` and `half` (not in the API) | `waters` carries the body with no ellipses. `waterAt` returns 78 m inside the gorge. A `Water` ribbon extra draws it, as Japan's pond does (§11.1). |
| D12 | The road surface | LAYOUT 6.8's `kit.road`, ATMOSPHERE's verge (W10) | **E2**, added by the city itself (PE), with `kerbs: false`: the road shader paints red-and-white kerbs on tight corners. The road-dress ribbon (§11.12) is withdrawn. |
| D13 | Terrain rock colour | ATMOSPHERE W1 (`rockMix` 0.9) | **E1**, added by the city itself (PE), the most valuable. The cliff skirts stay. §5.3's pre-compensation is only the fallback if the lead takes E1 out. |
| D14 | Scenery | ATMOSPHERE 3: `pick` returns a scale and a stretch, and uses road distance | The real `pick` returns a kind only, and the engine already stretches every item 0.85–1.2 vertically. So: the zoned plan (A1) is kept with a **city-side road-distance grid** (§10.3); the stretch is dropped; the **hoodoos are cut** (they need a 2.5–4× stretch). |
| D15 | Cottonwood radius | LAYOUT 3.0 m; ATMOSPHERE 4.5 m (measured) | 4.5 m (A2). |
| D16 | Low preset thinning | LAYOUT: Low halves cacti and scrub | Dropped (A3): Low's density of 0.45 already does it. |
| D17 | The train's hook | LAYOUT 6.7 asks for race context in `update` | The city drives the train from the **focus car's progress** (§9.6), through E6′: a fourth, optional `focus` argument to `CityExtra.update`, the focus car's position that `World.update` already holds (PE). The camera's position stands in only if the lead takes E6′ out: TV and replay cameras would mislead it. The driver's limits and targets are retuned (§9.6): LAYOUT's couldn't keep the train on screen. |
| D18 | Gate dress | LANDMARKS 12's `'ranch-gate'` (no such kit slot) | **E3**, added by the city itself (PE), replaces the steel cantilever and its lettered sign with the ranch gate. If the lead takes it out, the ranch gate stands 20 m before the cantilever (§12.2). |
| D19 | Lamp pools | `lampZones` (not in the API; the road shader has a dormant pool term) | Engine change **E5**, Tier 2. Without it, the lamps' glass and halos carry the night, and the road has no pools. |
| D20 | Audio places | ATMOSPHERE 10.1: 13 places by s | The API gives **one place per route**: `mesas` (sprint) and `goldspur` (loop). The synth beds are `{ water: 0, trees: 0.5 }` and `{ water: 0, trees: 0.4 }`. No baked streams. W14's layers wait for an engine hook (E8). |
| D21 | Varnish | LANDMARKS R15 `#8a5a3e`; the terrain's varnish `#4a2e24` | R15 is painted as `#4a2e24` streaks at 33 % over the R12 base, which comes to about `#9c482a`. The arch then matches the cliffs. |
| D22 | Steam and dust devils | two draws (LAYOUT) | One city sprite extra, "puffs", for steam, smoke and devils: 1 draw (§11.6). |
| D23 | Crowd figures | no owner (G6, M5) | The city draws them: 1 instanced draw, idle bob only, until a cheer hook exists (§12.4). The engine's crowds are sound only (`src/audio/crowd.ts`; the gameplay branches draw kickers and rings, no figures), so nothing doubles up. |
| D24 | Set pieces and title shot | LAYOUT 4.8, 5.1, GAMEPLAY 5.2 (not in the API) | The spots are data in `cams.ts`, for capture scripts and photo notes: the capture spots in Tier 1, the rest in Tier 1b (§12.5). The director keeps its own cameras until G4 or E7 (Tier 2) land. |
| D25 | Lights | LANDMARKS merges lamps into zones | Every light is **data** (`lights.ts`, §8.5), so the halo extra can find it. Lamps and lanterns are zone geometry, as LANDMARKS 14 merges them; each area's spot functions in `fixed/<area>.ts` give their positions to both the zone and `lights()`. `buildProps` draws only barrels, crates, hay and markers (§8.1). |
| D26 | Tests | one city test file | `tests/cities/wildwest.test.ts` is owned by P1 and runs every package's `selftest/<area>.ts` (§15.1), so packages never edit the same file. |
| D27 | The rail line | track inside each zone (LANDMARKS) | The track is its own ribbon in 1 km chunks (§9.6), since 10 km of line has stretches no zone covers. |
| D28 | Ramp dress | merged into four zones (LANDMARKS 10) | One gameplay-dress mesh per route (P8): 1 draw. This keeps P8 independent of the area packages. |
| D29 | Hero cacti | merged into zones (LANDMARKS 2.5) | One extra of five `THREE.LOD` cacti (P6): 1–2 draws in view. Every zone package stays free of the saguaro builder. |
| D30 | Radio keys | LAYOUT's `wingFull_*`; GAMEPLAY's `gateAhead_*` (L12) | **`wingFull_*`**, as Japan files them. On the lead's branch `tests/radio.test.ts` accepts only its plain groups and their scoped forms, and `gateAhead` isn't one, so GAMEPLAY's two `gateAhead_*` groups would fail `npx vitest run` (critic, `critic/radio-keys.mjs`). `main.ts` says `wingFull` only while a gate is still ahead, so the lines fit. When the gameplay branch merges, the lead renames them with Japan's (§7.2). |
| D31 | The far ring's Ember Range | | LAYOUT Appendix I's 21 points, which are `HORIZON_RIDGE`'s points 25–45 (Appendix J). The Sundown Gap is at bearings 272.2–275.3° and dips to −0.46°. |
| D32 | Optional extras | Milky Way (W8), playa cracks (W3) | The Milky Way is Tier 2 (§11.11, §16). The cracks are cut. |
| D33 | The scenery count | ATMOSPHERE 3: about 1,810 items on the sprint and 495 on the loop | `tests/scenery.test.ts` wants more than `kit.scenery.minItems ?? 1000` on **every** route, so the loop would fail. The kit sets `minItems: 300` (P1, kept by P6). P1's stub picks scrub at 5 % outside the town, since the loop has only about 15,800 cells outside it and 2 % gives about 316 (critic, `critic/scenery-cells.ts`). |
| D34 | Boot Hill and the church | GAMEPLAY 1.5: "Boot Hill Bends! Slide it past the graveyard, and mind the church."; bats from the belfry; photo spot 15 among the crosses | BUILD-BRIEF §4: the radio never jokes about religious sites, and nothing sacred is played with. The loop's drift zone is **Hillside Bends**, and its line names Church Corner as a waypoint, as Japan's lines name the shrine. The Lantern Night win line drops the church bell, which has no sound until E8. The bats (Tier 2) roost in the water tower. Photo spot 15 stands outside Boot Hill's fence. Boot Hill and the church stay beside the road, behind its barrier. |
| D35 | Lettering | LANDMARKS: GOLDSPUR on the water tower; a "DRIFTWING GATE" board on the ranch gates | **None** (BUILD-BRIEF §4: no lettering on signs, as Japan). The water tower carries the town's emblem, a gold spur rowel on a red band (cell F22); the gates' board carries a cyan swept-wing pictogram (§9.4, §12.2, §14). |
| D36 | Kicker styles | GAMEPLAY 2.1: planks, stone, planks (sprint); planks, planks (loop) | R2 becomes **`'earth'`**, the style BUILD-BRIEF §4 names for the Wild West: a graded dirt ramp over the culvert's fill, between M3's headwalls. R0 and R3 stay timber (a stack of ties, a stock chute) and R1 stays stone (slickrock). |
| D37 | The sprint's `startWing` | LAYOUT: 0.4 | **Not set**, as Japan sets none. After the gameplay merge it isn't read for the player, and before it, it would also fill every rival's wing at the start (Rome's critic). Until the merge, Prospector's Bends, 520 m of drift zone before the tunnel, fills the wing for the leap. |

---

## 3. The real framework

### 3.1 What each idea maps to

| In the documents | In the real code (the lead's branch, ad260b6) | Here |
|---|---|---|
| `paint`, `GroundStyle`, strata | `Land.ground(x, z, h, ny, roadDist, theme, out: GroundSample)`; GroundSample is `{r, g, b}` linear plus `veg`, `rock` and `tone` | §5.2–5.3 |
| River `line`/`half` | `WaterBody { id, kind: 'river', level, colour, calm }`, `waterAt`. Nothing in the engine draws `waters` | data plus a `Water` extra (§11.1) |
| `BackdropDef` ring | volcano only | city extra (§11.2) |
| `title` | no field | the default title (E7) |
| `arches`, gate dress, `roadEnd` colour | `FixedProp.arch { half, clear, post }`; `RouteDef.closure` | §8.4; the gate per D18; closure `{ style: 'trestle', extras: ['heap'] }` |
| `tunnels`, `lampZones`, `setPieces` | none | D3, D19, D24 |
| `dressedSpans` | `RouteDef.dressedSpans`: stops the engine's bridge pillars on a span, nothing more | the Narrows (D5) |
| `kit.road`, `kit.dust` | the road shader is fixed asphalt with edge and centre lines and red-and-white kerbs on tight corners; tyre smoke is grey | E2 (PE, Tier 1); E4 (Tier 2) |
| `RampSite.lane` | the contract has `lat` and `w` | unused (D7) |
| `ramps`, `rings`, `crowds` | typed optional `RouteDef` fields (`src/world/placements.ts`), validated by `tests/contract.test.ts`; nothing builds or flies them until the gameplay branch merges | `placements.ts`, spread into each `RouteDef` (§6.5) |
| Train context | `CityExtra.update(time, atm, camera)`; `World.update(time, camera, focus)` already holds the focus car's position | E6′ passes `focus` on (PE); the driver projects it (§9.6) |
| `CitySky.lamp`, `alpenglow`, `night`, `dust` | `CitySky { keys, fogScale? }` | colours live in the city's own materials; W5 is cut |
| `CityAudio.place(route, s)`, `extra` | `place(route)`, `beds(route): { water, trees }` | D20 |
| `SceneryKit.pick → {kind, scale, stretch}` | `pick(biome, x, z, h, slope, r): string \| null`, `scale(kind, v, far)` | D14 |
| A 13th zone's LOD | three.js `THREE.LOD` updates itself during render | §9.2 |
| `PropsBuild.update(time, lights)` | no camera, no preset | small props only (§8.1); zones are extras |
| Wing gate structure | `roadMesh.ts` builds a steel cantilever over the kicker lane, with a sign lettered DRIFTWING GATE, and a holographic barrier along the wall gap | E3 (PE) |
| Barriers | `CityKit.barriers` | `wood { colour: '#8a7560', cap: '#6e5039' }`, `stone { colour: '#a86a4e' }` (red sandstone, M3 review) |
| `RouteDef.theme` | any string | `'mesas'` (sprint) and `'goldspur'` (loop) |

### 3.2 Engine changes: four in Tier 1 (package PE), four later

Each is a **new optional field or argument** whose default changes nothing, so every other city stays exactly as it is (BUILD-BRIEF §3). No change touches the gameplay files the brief lists.
- **E1, E2, E3 and E6′ are Tier 1.** Package PE adds them on the city's branch (§16) and records each in `docs/cities/wildwest/ENGINE-CHANGES.md`: the file, what was added, and why. Each is a few lines.
- **E4, E5, E7 and E8 are Tier 2**, built only after Tier 1b, the same way, or left to the lead.
- **Each keeps its fallback** in case the lead takes it out.

| # | Change | Shape | Default | Here | Tier | Fallback |
|---|---|---|---|---|---|---|
| E1 | Terrain rock colour and bare patches (ATMOSPHERE W1, W2) | `CityDef.terrain?: { rockMix?: number; bare?: string }`, read as two uniforms in `terrainMesh.ts`, replacing the `0.45` in `mix(stone, diffuseColor.rgb, vKind.y * 0.45)` and the bare colour `vec3(0.3, 0.235, 0.16)` | 0.45, today's colour | `{ rockMix: 0.9, bare: '#e8d3ac' }` | **1** (the red walls) | pre-compensated ground colours (§5.3) and the cliff skirts (§11.3) |
| E2 | A dirt road (LAYOUT 6.8, W10) | `CityKit.road?: { colour: string; lines?: boolean; kerbs?: boolean; ruts?: string; verge?: string }`, read as uniforms in `roadMesh.ts`'s road shader: `colour` replaces the asphalt base, `lines: false` drops the edge and centre paint, `kerbs: false` drops the red-and-white kerbs, `ruts` and `verge` paint two darker wheel tracks per lane and the shoulder | asphalt, lines and kerbs on | `{ colour: '#a8835a', lines: false, kerbs: false, ruts: '#8a6a46', verge: '#b89668' }` | **1** | none: the road stays asphalt with white lines (the ribbon is withdrawn, D12) |
| E3 | The gate frame | `CityKit.gateFrame?: 'cantilever' \| 'none'`; `'none'` skips the steel pylon, arm and lettered sign, and keeps the kicker and the holographic barrier | `'cantilever'` | `'none'` | **1** | the ranch gate 20 m before the cantilever (§12.2) |
| E6′ | The focus car for extras (LAYOUT 6.7, cut down) | a 4th, optional argument to `CityExtra.update`: `focus?: THREE.Vector3`, the position `World.update` already receives; `src/game/world.ts` passes it on | absent | the train's driver (§9.6) and the tumbleweeds' hits (§11.8) | **1** | the camera's position (TV and replay cameras mislead it) |
| E4 | Wheel dust (LAYOUT 6.8) | `CityKit.dust?: { colour: string; rate?: number }`: the tyre smoke's colour, plus a light plume above 60 km/h | none | `{ colour: '#c9a477', rate: 1 }` | 2 | grey tyre smoke |
| E5 | Lamp pools by zone (LAYOUT 2, W11) | `RouteDef.lampZones?: { from, to, side: 1\|-1\|0, spacing }[]` and `CitySky.lamp?`, waking the road shader's dormant `uLampSpacing` term | none | LAYOUT's zones plus GAMEPLAY L10; lamp `#ffa64d` | 2 | no pools |
| E7 | Set-piece spots and a title spot (G4, LAYOUT 5.1) | `SetPiece.at/look/side`; `CityDef.title?` | the director's own | `cams.ts` | 2 | the director's own cameras |
| E8 | Night sky and sound (W8, W12, W14) | `CitySky.night`, a particle backlight term, `CityAudio.extra` | none | ATMOSPHERE 5.5, 8.3, 10.2 | 2 (the lead's call) | shared stars; plain dust; the synth beds |

**E6 is cut down to E6′.** LAYOUT asked for `{ s, lap, phase, raceClock }`; the position is enough for the train, the tumbleweeds and the whistle's plume at Depot Corner, and needs no race code. The whistle's sound waits for E8.

**Gameplay-owner asks, passed on unchanged** (GAMEPLAY 10.3):
- **G1, high:** rival gate access on long gates.
- **G2, high:** committed rivals don't brake for the road round.
- **G3, high:** the fall trigger and respawn rule.
- **G5, low:** tips out of braking zones.
- **G6, medium:** a cheer hook and a capture hook.

The city adds nothing for them. Their tests are in §15.4.

### 3.3 Withdrawn asks

| Ask | Why it is withdrawn |
|---|---|
| LAYOUT 6.1 (tunnels) | D3 |
| LAYOUT 6.2 (overhead) | D6 |
| LAYOUT 6.3 (lanes) | D7 |
| LAYOUT 6.4 (ring backdrop) | city art |
| LAYOUT 6.6 (cliff skirts) | city art; fine cells already exist |
| LAYOUT 6.9 and W5 (dust weather) | D9 |
| LAYOUT 6.10 | G3 replaces it |
| LAYOUT 6.11 (street behind the grid) | city art |
| LAYOUT 6.12 (one-sided barriers) | `none` already; the invisible walls hold |
| W3 (playa cracks) | cut |
| W4 (road mirage) | D9 |
| W6 (bigger cells) | the budget doesn't need it; kept only as the last resort in §13.3 |
| W7, W9 | small value |
| W11 | D3 |
| W13 (export `Particles`) | D22 |
| LANDMARKS P10 (check-world exemptions) | the gallery's sets pass as arches at ±12.8 m (§8.4) |

---

## 4. Files and module contracts

Everything lives in `src/cities/wildwest/`. The only files outside it are:
- `tests/cities/wildwest.test.ts` and one line each in `src/cities/index.ts` and `src/cities/art.ts` (all owned by P1);
- `docs/cities/wildwest/` (this file and its sources; P1 adds `measure-plan.json`, PE adds `ENGINE-CHANGES.md`);
- PE's four engine changes (§3.2), each an optional field or argument: `src/cities/types.ts`, `src/cities/artTypes.ts`, `src/world/terrainMesh.ts`, `src/world/roadMesh.ts` and `src/game/world.ts`.

The letters in brackets name the owning package (§16).

```text
src/cities/wildwest/
  index.ts            [P1] the CityDef
  terrain.ts          [P1] the height function and its constants (from scripts/wwTerrain.ts)
  land.ts             [P1] Land: biome, ground, trees, waters, waterAt, fine, noise
  routes.ts           [P1] ROUTES, ROUTE_ORDER, named spans; attaches placements
  places.ts           [P1] every named spot (§8.3): the single source of positions
  events.ts           [P1] EVENTS, CHAMPIONSHIPS, FIRST_EVENT
  radio.ts            [P1] RADIO
  sky.ts              [P1] SKY (KeyTints), WATER, AUDIO
  kit.ts              [P1] CityKit: imports scenery.ts and props.ts
  props.ts            [P1] PropKit: sizes, wants, and fixed, which concatenates fixed/*.ts
  lights.ts           [P1] the Light type and cityLights(track), which concatenates fixed/*.ts
  fixed/util.ts       [P1] footprint helpers and spanCheck() (§8.2–8.4)
  fixed/town.ts       [P3]  fixed/rail.ts [P4]  fixed/mine.ts [P4]  fixed/gorge.ts [P5]
  fixed/flats.ts      [P5]  fixed/plants.ts [P6]  fixed/gameplay.ts [P8]   (P1 writes each as an empty stub)
  placements.ts       [P8] ramps, rings and crowds per route (P1 writes an empty stub)
  cams.ts             [P8] camera spots for capture (photo, trailer and set-piece spots: Tier 1b)
  scenery.ts          [P6] SceneryKit, including the road-distance grid (P1 writes a stub)
  art.ts              [P1] CityArt: concatenates every art/*.ts module's extras
  art/geo.ts          [P2] geometry helpers (a port of lm/geo.ts)
  art/atlas.ts        [P2] the cell table, the lazy atlas texture, the materials
  art/atlasPaint.ts   [P3] the real cell painting (P2 paints each cell flat until then)
  art/model.ts        [P2] Model: parts → merged geometry with aTile and aGlow
  art/zone.ts         [P2] zone(): THREE.LOD per zone, preset distances, hysteresis, shadow copies
  art/defer.ts        [P2] building in idle slices after the first frame
  art/props.ts        [P3] buildProps for the small kinds
  art/town.ts         [P3] Town-Main, Town-North, West, Church; cattle
  art/rail.ts         [P4] track chunks, Washout and Sundown trestles, the Mail, the idling engine, telegraph, water stop
  art/mine.ts         [P4] Mine zone, the gallery, buckets
  art/gorge.ts        [P5] Gorge (Narrows truss, rope lines), West bench (the arch), Grade, Flats, Finish
  art/ground.ts       [P6] river, horizon ring, cliff skirts (the mirage and the Milky Way: Tier 2)
  art/plants.ts       [P6] sceneryGeometry, sceneryColour, saguaro(), hero cacti
  art/postcard.ts     [P6] postcard(theme, scene)
  art/life.ts         [P7] tumbleweeds, puffs, halos (motes, birds and mist: Tier 1b)
  art/gameplay.ts     [P8] ranch gates, kicker dress, crowd figures
  selftest/<area>.ts  [owner] each package's checks (§15.1); P1 fills land, routes, events and props
  selftest/engine.ts  [PE]  the engine fields' defaults change nothing (§15.3)
```

**The contracts.** P1 and P2 write these signatures first, with stub bodies where the work is another package's. A package codes against them and never edits another package's file.

```ts
// places.ts
export interface Spot { x: number; z: number; y?: number; rot?: number; hx?: number; hz?: number; h?: number }
export const PLACE: Record<string, Spot>;          // ids in §8.3, e.g. PLACE.saloon, PLACE.depot

// lights.ts
export type LightKind = 'post' | 'lantern' | 'candle' | 'forge' | 'campfire' | 'semaphore';
export interface Light { kind: LightKind; x: number; y: number; z: number; phase?: number }
export function cityLights(track: Track): Light[];  // [...town, ...rail, ...mine, ...gorge, ...flats, ...plants, ...gameplay]

// fixed/<area>.ts (pure: no three.js)
export function fixed(track: Track): FixedProp[];
export function lights(track: Track): Light[];
export function lamps(track: Track): Spot[];         // where the area has lamps: §8.1's spots, for the zone and lights()

// art/<area>.ts
export function extras(track: Track, ctx: ExtrasContext): CityExtra[];

// art/atlas.ts
export type CellId = 'F1' | ... | 'F40' | 'R1' | ... | 'R28' | 'F13a' ... ;   // §9.1
export function cellRect(id: CellId): [u0: number, v0: number, du: number, dv: number];
export function wwMaterials(preset: QualityPreset): { arch: THREE.Material; cutout: THREE.Material };
export function atlasTexture(): THREE.Texture;      // lazy: no canvas work until first called

// art/model.ts
export class Model {
  add(geo: THREE.BufferGeometry, cell: CellId, o?: { tile?: [number, number]; glow?: string; cutout?: boolean }): this;
  bake(): { opaque: THREE.BufferGeometry; cutout?: THREE.BufferGeometry };
  triangles(): number;
}

// art/zone.ts
export interface ZoneSpec {
  id: string;                               // 'wildwest-zone-town-main'
  lods: Model[];                            // [LOD0, LOD1, (LOD2)]
  near: [low: number, medium: number, high: number, ultra: number];  // LOD0 radius (§9.2); Infinity = always LOD0
  lowUsesLod1?: boolean;
  shadows: 'lod1-near' | 'lod0' | 'none';
}
export function zone(spec: ZoneSpec, ctx: ExtrasContext): CityExtra;

// art/defer.ts
export function deferBuild(group: THREE.Group, steps: (() => void)[]): () => void;   // returns cancel
```

---

## 5. Land

### 5.1 `terrain.ts`

Copy `scripts/wwTerrain.ts` (287 lines) and make these edits only:
1. **Imports:** `../../core/rng` and `../../core/math` (the game's own `Simplex`, `clamp`, `lerp`, `smoothstep`).
2. **LANDMARKS P1, the Sundown Trestle runs rim to rim.** In `RAILWAY`:
   - change the point at −1572 from `'trestle'` to `'grade'`;
   - insert `{ x: -1596, z: -510, y: 150.5, kind: 'trestle' }` after it;
   - insert `{ x: -1708, z: -510, y: 150.5, kind: 'grade' }` before the −1742 point.

   The trestle then spans x −1596 to −1708, centred (−1652, −510), half size 56 × 4.
3. **Remove** `terrainDebug`.
4. **Add `railDist(x, z)`:** the horizontal distance to the `RAILWAY` polyline, with a 100 m bucket grid built on first call.
5. **Add `HORIZON_RIDGE`:** the 45 `[x, z, y]` points from LAYOUT Appendix J, verbatim.

**The values stay as written.**
- Seeds: nA 18490124, nB 1869, nC 5150.
- `TOWN`: x −15, z 30, rx 300, rz 340, y 120.
- The 11 `MESAS`, `GORGE` (points, rim half-widths, water 78, bed 75.5) and `PLAYA` (−4300, −520, 1500 × 1200, y 104).
- `GULLY`, `WASH`, `BOOT_HILL_KNOLL` (−40, 192, r 34, h 6) and `BADLANDS` (150, 1050, 1300 × 620).
- `naturalHeight`'s order: base, badlands, mesas (max), playa, town, Boot Hill, wash, gully, rail bed, gorge.

### 5.2 `land.ts`

- **`height`** is `naturalHeight`.
- **`seaLevel`** is `null`.
- **`noise`** is the shared `Simplex` at seed nA, −1..1.
- **`biome(x, z)`** follows ATMOSPHERE 2.2's code, with 11 biomes: town, townrim, desert, bench, bank, wash, slickrock (slope over 0.3), riparian (below 86 m in the gorge), mine (the yard's box), playa, badlands.
- **`trees(x, z)`** is 0, except riparian (0.6) and within 12 m of the windmill's tank at (−120, 60) (0.3).
- **`waters`** is `[{ id: 'sundown-river', kind: 'river', level: 78, colour: '#2f7c78', calm: 0.55 }]`.
- **`waterAt(x, z)`**: `const g = gorgeAt(x, z); return g && g.d < g.w ? 78 : null;`. That is the river's level across the gorge's floor; check-world and the scenery placer compare it with the ground.
- **`fine(x0, z0, x1, z1)`** is true where the box overlaps any of these:

  | Box | x | z |
  |---|---|---|
  | Gorge | −1720..−1570 | −1000..−380 |
  | Long Wash | −680..−540 | −480..−180 |
  | Rattlesnake Gully | −300..−80 | 120..320 |
  | The Reef at the gallery, east | −1270..−1205 | −610..−515 |
  | The Reef at the gallery, west | −1470..−1415 | −610..−515 |
  | Arch site | −1890..−1830 | −610..−510 |
  | Boot Hill | −80..0 | 150..235 |

- **`ground(x, z, h, ny, roadDist, theme, out)`** takes the biome's style from ATMOSPHERE 2.2's table (base / alt / mix / veg / rock colour; riparian's wet beach band `#5e5040` below 79.5 m). It then applies ATMOSPHERE 2.3's `paint`:
  - the strata by world height: below 100 m `#7d3b2a`, 100–150 `#a8482c`, 150–170 `#e9c89a`, 170–200 `#c4552d`, 200–215 `#de8c63`, above 215 `#ecd9b0`;
  - each band edge wanders ±1.5 m, and the top 1.2 m of each band is 10 % darker;
  - varnish `#4a2e24` and bleach `#f4e6c8`;
  - the badlands' five stripes: `#8f8096`, `#c98a7a`, `#e6d3b3`, `#b07868`, `#a89aa6`;
  - the townrim and bank blends (A4, A5, A6).

  Set `rock` to ATMOSPHERE's slope ramp, `smoothstep(0.22, 0.42, 1 − ny)`, the same ramp the paint uses, so the shader's stone and the strata fall on the same faces. Set `tone` to 0 everywhere (warm sandstone, never grey granite). Write colours as linear RGB.

### 5.3 Rock colour without E1

The terrain shader (`terrainMesh.ts`) makes steep ground `stone = mix(S, own, 0.45·rock)`, then `mix(own, stone, rock)`, so red walls come out dusty rose. Until E1 lands, `ground()` pre-compensates wherever it sets `rock > 0`:

```ts
// want: T, the colour paint() gives (linear). With r = rock, the shader gives w·own + (1 − w)·S, where
// S is its mid stone (0.49, 0.455, 0.405) and w = 1 − r·(1 − ROCK_MIX·r). Solve for own and clamp.
// At 0.45 the reds still fall short; the skirts carry the mesas.
const w = 1 - r * (1 - ROCK_MIX * r);
own = clamp((T - (1 - w) * S) / w, 0, 1);
```

The shader really mixes by `max(rock, its own slope ramp)`. Its ramp starts later than ours (0.30–0.46 with ±0.11 of noise, against 0.22–0.42), so it seldom wins; where it does, the wall is a little greyer than planned.

- Put this behind one flag, `ROCK_MIX` in `land.ts` (0.45 today).
- When PE lands E1 with 0.9, PE sets `ROCK_MIX = 0.9` in the same commit (one of the lines P1 marks for it, §16), and the same formula becomes almost the identity. If the lead later takes E1 out, setting it back to 0.45 is the whole fallback.
- A test pins both cases (§15.3).

---

## 6. Routes

### 6.1 Shared

- Copy `scripts/wwRoutes.ts`, keeping `arc()`, `profiled()`, `T()`, the constants (`LEAP_Z` −560, `E_LEG` −1586, `W_LEG` −1716, `BRIDGE_Z` −670, `R_TURN` 28, `R_BRIDGE` 26, `PORTALS`, `BENDS`, `BOOT_HILL`) and both point lists **verbatim**.
- Import `naturalHeight` from `./terrain`.
- Return real `RouteDef`s, with no `as` cast:
  - `id` is `'wildwest-sundown'` or `'wildwest-goldspur'`;
  - `city: 'wildwest'`;
  - `land` is the city's land;
  - `theme` is `'mesas'` or `'goldspur'`;
  - remove `tunnels`.
- `ROUTE_ORDER` is `['wildwest-sundown', 'wildwest-goldspur']`.

**Named spans** (exported constants, used by art, tests and radio):

```ts
export const TUNNEL = { from: 1758, to: 1966, name: 'Last Chance Tunnel' };
export const PROSPECTORS_BENDS = { from: 1114, to: 1634 };
export const HILLSIDE_BENDS = { from: 1247, to: 1457 };   // the loop's drift zone, past Boot Hill (D34)
export const NARROWS = { from: 2226, to: 2296 };   // deck 153.4 → 150.4 m along z −670, x −1613.8 to −1681.8
export const ARCH_S = 2556; export const WASHOUT_S = 870; export const TRAMWAY_S = 1690;
```

### 6.2 Sundown Run (`wildwest-sundown`)

| Field | Value |
|---|---|
| `name`, `area` | 'Sundown Run', 'Goldspur to the Sundown Flats' |
| `closed` | false |
| `points` | `profiled(pts, 50, 0.088)` |
| `width` | 13 (shoulder: the default 2.6, so the corridor is ±9.1 and the wall line ±9.5) |
| `barrier` | `'wood'` |
| `barrierZones` | none 0–205; none 780–1,050; stone 1,050–1,640; none 2,062–2,210; wood 2,210–2,312; none 2,312–2,700; none 3,700–4,006 (no zone at 1,758–1,966: D4; the `wood` zone puts a rail in front of the Narrows truss's posts: D5, §8.4) |
| `wingGates` | `[{ launch: [-1554, -560], land: [-1785, -560] }]` |
| `checkpointSpacing`, `minY`, `bridgeAbove` | 330 (12 checkpoints), 100, 9; no `startWing` (D37) |
| `driftZones` | `[{ from: 1114, to: 1634, name: "Prospector's Bends" }]` |
| `runoff` | `{ stopAt: 480, barrier: 'none', legs: [{ len: 140, curv: 0, grade: 0 }, { len: 200, curv: -0.5, grade: 0 }, { len: 160, curv: -1, grade: 0 }, { len: 120, curv: -0.3, grade: 0 }] }` |
| `closure` | `{ style: 'trestle', extras: ['heap'] }` |
| `dressedSpans` | `[{ from: 2226, to: 2296, dress: 'narrows' }]` (D5) |
| `ramps`, `rings`, `crowds` | from `placements.ts` (§6.5, §12.1) |

**Checks it must still meet** (LAYOUT 2.1, Appendix C):

| Check | Value |
|---|---|
| Race | s 36–3,976 (3,940 m) |
| Road, and with the run-off | 4,006 m; 4,626 m |
| Tightest corner | 13.6 m radius (centre line) / 7.6 m (racing line) |
| Steepest grade | 9.2 % (s 1,186) |
| Heights | 104–158.5 m |
| Grid | rows at s 34 / 24 / 14, ±2.6 m; start line at (0, 40) |
| Finish | s 3,976 at (−3231.5, 104.0, −551.0); run-off end (−3877.7, −505.5) |
| Leap | lip s 2,080 at (−1555.1, 159.4, −554.6); landing s 2,484 at (−1785.1, 149.8, −560.0); bearing 268.6°; span 230 m; apex 9.4 m; road round 404 m (1.76 × the span); wall gaps s 2,062–2,108 and 2,406–2,492, both left |
| Time | LAYOUT: 93.6 s with the glide, 108.7 s by road (AI). The critic's run of the real AI pilot on the real physics, wing full: 90.6 s with a clean 6.8 s glide launched at 121 km/h, 102.1 s by road, no respawns (`critic/sim-output-ad260b6.txt`) |

### 6.3 Goldspur Loop (`wildwest-goldspur`)

| Field | Value |
|---|---|
| `name`, `area` | 'Goldspur Loop', 'Goldspur town' |
| `closed`, `points`, `width`, `barrier` | true, `profiled(pts, 40, 0.08)`, 13, `'wood'` |
| `barrierZones` | none 0–140; stone 830–1,250; none 1,460–1,636 |
| `wingGates` | `[{ launch: [-262, 216], land: [-102, 216] }]` |
| `checkpointSpacing`, `minY` | 280 (6 checkpoints), 100 |
| `driftZones` | `[{ from: 1247, to: 1457, name: 'Hillside Bends' }]` (D34) |
| `ramps`, `rings`, `crowds` | from `placements.ts` (§6.5, §12.1) |

**Checks it must meet:**

| Check | Value |
|---|---|
| Lap | 1,635 m |
| Tightest corner | 25.6 m / 24.6 m |
| Steepest grade | 2.8 % |
| Heights | 117.3–120.1 m |
| Grid | rows at s 1,628.9 / 1,618.9 / 1,608.8 |
| Gully gate | lip s 954.5 at (−260.9, 120.5, 215.9); landing s 1,252.7 at (−102.1, 120.3, 215.6); bearing 90.1°; span 158.8 m; apex 7.5 m; road round 298.2 m; wall gaps s 936–969 and 1,207–1,261, both right |
| Time (the critic's AI-pilot run) | 3 laps: 147.0 s with the gate (three clean glides), 170.1 s by road, no respawns |
| Length | 1,635 m is under FRAMEWORK §1.11's 2.2–3.7 km, and the sprint's 3,940 m race is over it. Both drive well; the loop's short laps (about 49 s) are why its events run 3–4 laps. |

### 6.4 Shared road

From Main Street to the Rail Run, the two routes run on the same road. R0's lip, at (−96.6, 120.0, −159.4), serves both: sprint s 316 and loop s 280.

### 6.5 Gameplay placements

The lead's branch already types them (`RouteDef.ramps`, `rings` and `crowds`, from `src/world/placements.ts`), so `routes.ts` ends each builder with a plain spread:

```ts
import { PLACEMENTS } from './placements';
// ...
return { ...def, ...PLACEMENTS[def.id] };
```

- P8 fills `PLACEMENTS` in `placements.ts` as `Record<string, Pick<RouteDef, 'ramps' | 'rings' | 'crowds'>>`, importing the engine's own `RampSite`, `RingSite` and `CrowdSite` types (types only; never edit `placements.ts`'s internals). P1's stub is `{}`.
- `tests/contract.test.ts` runs `validateRamps` and `validateRings` on both routes in `npx vitest run`, so a bad placement fails the build. §12.1's data passes them today (`critic/check.ts`).
- **Nothing flies yet.** On the lead's branch nothing builds kickers or rings, and a wing gate still opens only with a full wing meter, filled by drifting, slipstream, near misses and air time. Prospector's Bends fills it before the tunnel (D37). The flights, free gate launches and ramps that lift arrive with the gameplay branch, which the lead merges; no city code changes then.

---

## 7. Events, cup, radio, sky, water, audio

### 7.1 `events.ts`

GAMEPLAY 1.4's file, **verbatim**: the five events, `FIRST_EVENT = 'wildwest-sundown-run'`, and the cup.

| # | id | Type, route, laps | Sweep (h) | Weather, sunYaw, baseCloud | Rivals | Pace | Targets | Reward |
|---|---|---|---|---|---|---|---|---|
| 1 | `wildwest-sundown-run` | sprint, sundown, 1 | 18.55 → 19.15 | `clear(0.1)`, 0.0816, 0.2 | mags, nyx, dario, celeste, rook | 0.92 | [0, 0, 0, 93500] | 3000 |
| 2 | `wildwest-first-light` | circuit, goldspur, 3 | 5.6 → 6.67 | `DAWN_HAZE`, −0.0905, 0.25 | celeste, mags, pia, dario, nyx | 0.95 | [0, 0, 0, 152500] | 3500 |
| 3 | `wildwest-prospectors-drift` | drift, sundown, 1 | 16.6 → 17.4 | `clear(0.15)`, 0.0816, 0.15 | none | | [5000, 10000, 16500, 26500] | 4000 |
| 4 | `wildwest-beat-the-sundown` | sunset, goldspur, 3 | 18.6 → 18.97, `deadline: 18.97` | `clear(0.15)`, 0.0816, 0.2 | none | | [180000, 168000, 160000, 153500] | 6000 |
| 5 | `wildwest-lantern-night` | circuit, goldspur, 4 | 20.8 → 21.6 | `clear(0.1)`, 0.0816, 0.1 | nyx, rook, mags, celeste, pia | 1 | [0, 0, 0, 202000] | 12000 |

- **`DAWN_HAZE`:**

  | t | cloud | fog |
  |---|---|---|
  | 0 | 0.2 | 0.45 |
  | 0.5 | 0.2 | 0.2 |
  | 1 | 0.15 | 0.05 |

- **Every event** uses `classes: ALL`.
- **The cup:** `wildwest-cup`, "Sundown Cup", unlock 0, bonus 15,000.
- **The targets are placeholders** until `GATES=1 npx tsx scripts/time-events.ts` runs on the five events (§15.4).
- **The blurbs** are GAMEPLAY 1.3's.

### 7.2 `radio.ts`

GAMEPLAY 1.5's file, with six changes (D30, D34, and two lines that now match the train): 23 groups (not 24), Tess plus the four voiced rivals. Every scope passes `tests/cities.test.ts` (each group's last `_` segment is the city, a route or an event id), and every key passes `tests/radio.test.ts`'s rule on the lead's branch: a plain group, or a plain group with a scope (`critic/radio-keys-fixed.mjs`: 23 groups, none failing; `critic/radio-keys.mjs` shows GAMEPLAY's two failing).

1. `'gateAhead_wildwest-sundown'` becomes **`'wingFull_wildwest-sundown'`**: `'Wing\'s full. The gate is past the tunnel: out into the sun and straight off the rim, aim for the arch.'` (id `tess_ww_wing_sundown_1`).
2. `'gateAhead_wildwest-goldspur'` becomes **`'wingFull_wildwest-goldspur'`**: `'Wing\'s full. Gully gate after the corner: square up and fly it.'` (id `tess_ww_wing_goldspur_1`).
3. `'driftZone_wildwest-goldspur'` (`tess_ww_zone_goldspur_1`): `'Hillside Bends! Every slide counts double, all the way round to Church Corner.'`
4. `'win_wildwest-lantern-night'` (`tess_ww_night_win_1`): `'First home under the lamps! Goldspur will talk about that one.'`
5. `'start_wildwest-sundown-run'` (`tess_ww_sundown_start_1`): `'The mail train leaves at GO. Race it to the gorge, then beat the sun to the lake.'`
6. `'glideClean_wildwest-sundown'` (`tess_ww_glide_sundown_1`): `'Over the gorge, neck and neck with the Mail! Now leave it in the dust.'`

Lines 5 and 6 follow the train's beats (§9.6): it reaches the gorge ahead of the focus car, runs level with the glide, and the car passes it after the landing. GAMEPLAY's lines ("Beat it to the gorge", "That train never stood a chance") promised a race the train is built to lead.

The lead's `main.ts` says `wingFull` only while a gate is still ahead (`race.gateAhead()`), so lines 1 and 2 land where GAMEPLAY wanted its gate calls. When the gameplay branch merges, its radio says `gateAhead` instead; the lead then renames these two groups to `gateAhead_*`, along with Japan's `wingFull_*` groups. No line jokes about Boot Hill or the church (BUILD-BRIEF §4).

### 7.3 `sky.ts`: `SKY: CitySky`

- `fogScale: 1`.
- `keys`: every row of ATMOSPHERE 5.1's two tables, as one `KeyTint` per hour, **in ascending hour order**: 0, 4.6, 5.6, 6.0, 6.4, 8.5, 12.5, 16.2, 17.9, 18.55, 18.9, 19.15, 19.6, 20.6, 24.
- The columns map one to one onto `Key` fields: `zenith`, `horizon`, `away`, `ground`, `sun`, `fog`, `fogSun`, `cloudLit`, `cloudShade`, `tint`, `sunI`, `env`, `fogD`, `exp`, `stars`, `lights`, `bloom`, `sat`, `con`, `lift`, `glow`.
- The night rows (0, 20.6, 24) carry ATMOSPHERE's night values:

  | Field | Value |
  |---|---|
  | zenith | `#050816` |
  | horizon | `#1e2450` |
  | away | `#111733` |
  | ground | `#0b0c14` |
  | fog | `#11163a` |
  | fogSun | `#1a1f46` |
  | fogD | 0.0007 |
  | stars | 1 |
  | lights | 1 |
  | tint | `#c8cfff` |

**How new hours merge.** `cityKeys()` copies the **previous** key for a new hour, then applies the tint. So 6.0 starts from 5.6, 18.55 from 17.9, and 19.15 from 18.9, each with this city's tint already applied, since the list is ascending. A blank cell in ATMOSPHERE's table means that inherited value. That is intended, so leave the blanks blank.

The lamp colour `#ffa64d` and the alpenglow `#ff7a4a` are not sky fields. P3 and P7 use the lamp colour in their own materials; P6 uses the alpenglow in the ring.

### 7.4 Water and audio

```ts
export const WATER: CityWater = { colour: '#2f7c78', wind: 0.25, calm: 0.55 };   // only the river uses it
export const AUDIO: CityAudio = {
  places: ['mesas', 'goldspur'],
  place: (r) => (r.theme === 'mesas' ? 'mesas' : 'goldspur'),
  beds: (r) => (r.theme === 'mesas' ? { water: 0, trees: 0.5 } : { water: 0, trees: 0.4 }),
};
```

No `amb_mesas` or `amb_goldspur` file is shipped, so the synth beds play. ATMOSPHERE 10.4's baked loops stay optional.

### 7.5 `index.ts`

```ts
export const wildwest: CityDef = {
  id: 'wildwest', name: 'Wild West', place: 'Sundown Mesas',
  tagline: 'Race the mail train into the sunset',
  land, routes: ROUTES, routeOrder: ROUTE_ORDER, events: EVENTS, championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT, radio: RADIO, sky: SKY, water: WATER, kit, audio: AUDIO,
  credits: [['Sundown Mesas', 'Terrain, roads, Goldspur, the mine and the railway generated from the route data']],
};
```

- There is no `backdrop` (D10).
- **The registries:** in `src/cities/index.ts`, `CITIES = [japan, wildwest]`; in `src/cities/art.ts`, `ART = { japan, wildwest }`. Where the lead orders the tour is the lead's call.

---

## 8. Props, footprints, arches and lights

### 8.1 Small kinds and zone lamps (`props.ts` `sizes`; small props built by P3's `art/props.ts`)

`buildProps` draws only these four kinds. The street's lamps, horses, hitch rails, troughs, wagons and rope lines are zone geometry (§9.3), placed exactly and merged with their zone (D25).

| Kind | radius | height | Notes |
|---|---|---|---|
| `barrel` | 0.35 | 0.9 | |
| `crate` | 0.5 | 0.7 | |
| `hay` | 0.8 | 0.9 | |
| `marker` | 0.2 | 1.2 | reflective posts |

Every footprint kind of §8.3 also has a `sizes` entry: its radius and height at scale 1. `buildProps` draws **nothing** for any kind starting `ww-` (the zone extras draw those). It merges the small kinds into one mesh per 400 m cell, as Japan's does.

**`wants(track)`** (the placer searches out from each `at` and keeps 4.5 m off the corridor):
- hay and barrels at the back of the grid and at the finish;
- one `marker` want every 100 m on the outside of the Lake Road's bends and along the run-off. M6's markers at Stockyard Turn and Gully Corner are P8's dress (§12.3).

**Zone lamps.** Each area's `fixed/<area>.ts` exports `lamps(track)`; the zone draws them, and `lights()` lists them (§8.5).

| Where | Spacing, side, count | Place | Zone (owner) |
|---|---|---|---|
| Main Street, s 0–205 | 22 m, both sides, 20 | the porch-post line, \|x\| 14.3 (5.2 m off the corridor) | Town-Main (P3) |
| Church Corner, loop s 1,300–1,460 | 30 m, left, 6 | 5.2 m off the corridor | Church (P3) |
| Mine yard, s 1,634–1,758 | 30 m, right, 5 | 5.2 m off the corridor | Mine (P4) |
| The gallery, s 1,758–1,966 | 24 m, both sides, 18 lanterns | on the sets' posts at 5.2 m (§9.5) | Tunnel (P4) |
| Finish, s 3,880–4,006 | 30 m, left, 5, on wagon poles | 5.2 m off the corridor | Finish (P5) |
| Gully run-up, loop s 890–960 (GAMEPLAY L10) | right, 3 | 5.2 m off the corridor | gameplay dress (P8) |

- **The lamp** ("Brightwick No. 2"): a 4.2 m post, 0.18 m square, with its glass (`#ffa64d`) at 3.9 m.
- **Horses** (Town-Main): 14, side-on, centres at \|x\| 13.6, tied to hitch rails whose posts stand at \|x\| 14.25; four coats R24–R27; Low draws half. They stand 4.15 m off the corridor, so they are not declared (§8.2).
- **Rope lines:** posts 1.1 m tall every 3 m, rope R21, drawn by the zone they stand in: the rims' and the finish box's by P5, the gully box's by P8's dress (§12.4).

### 8.2 The rules every fixed item meets (`placeProps` and `scripts/check-world.ts`, read from the code)

1. **Plain footprints** (no `arch`, `underGlide` or `water`). `placeProps` **silently drops** any whose clearance is under 4.5 m (4 m plus its 0.5 m margin). Nothing fails: the footprint just vanishes, and scenery can then grow through the structure. So a declared footprint stands ≥ 4.5 m beyond the corridor: on straights its edge is ≥ 13.6 m from the centre line (corridor ±9.1). Bends widen the road by up to 3 m a side (`halfW = 6.5 + clamp(70·|curv|, 0, 3)`, smoothed), so measure at the spot.
2. **Glide lines.** Plain footprints keep ≥ 4 m from a glide corridor (4.6 m either side of the line). Anything over 10 m tall that isn't an arch keeps ≥ 20 m from it.
3. **Arches** (`arch: { half, clear, post }`). Each post is a circle of radius `post` at ±`half` along the span. Each post must:
   - stand ≥ 2.5 m beyond the wall line (the corridor + 0.4 m, so ≥ 12.0 m + `post` from the centre line on straights);
   - **have a barrier in front of it**: `track.barrierAt(track.nearestGlobal(post))` must not be `'none'`;
   - stand ≥ 8.6 m from a glide line.

   The lowest beam, `y + clear`, must be ≥ 6.5 m above the highest centre-line point within ±`half` along the span and ±2 m across it, and ≥ 4 m above any flight under it.
4. **Height.** A fixed prop stands at its `y`, or else at the lowest ground within min(radius, 6) m of its centre, less 0.12 m. **Every arch gives `y` = `track.y` at its sample**, as Japan's torii do, so the beam rule measures from the road.
5. **Water.** A prop whose centre's ground lies below `waterAt` fails unless it has `water: true`.

**What follows for this city:**
- **No arch where the road has no barrier:** Main Street (s 0–205), Long Wash (780–1,050), the leap (2,062–2,210), the west bench (2,312–2,700) and the finish (3,700–4,006). There, the bunting, the Washout Trestle, the Sundown Arch and a ranch gate over the leap's kicker declare **only their legs**, as plain footprints. `spanCheck()` (`fixed/util.ts`) holds each span to the beam rule, in the owner's selftest.
- **Zone geometry 4.0–4.5 m off the corridor is not declared,** since it would vanish: the horses (4.15 m), R2's culvert headwalls (4.4 m), R3's chute fence (4.0 m), and the boardwalk and porch behind the grid (4.2–4.4 m). The owner's selftest checks it is ≥ 4.0 m off both corridors.
- **Every declared footprint survives `placeProps`** on every route that builds its zone. A selftest counts them in and out.

### 8.3 Footprints (`fixed/<area>.ts`)

Every structure a zone draws is declared as footprint-only `FixedProp`s, kind `ww-<piece>`, wherever it stands ≥ 4.5 m off the corridor (§8.2). That way check-world checks it, and scenery never grows through it (`propBlocks`). Never declare a deck or a span over the road, only its legs.

`fixed/util.ts` gives:

```ts
/** circles covering a rectangle: radius r = min(hx, hz), centres every r/2 along the long axis */
footprintRect(kind: string, cx: number, cz: number, hx: number, hz: number, rot: number, height: number, o?: { water?: boolean }): FixedProp[];
footprintCircle(kind: string, x: number, z: number, r: number, height: number, o?: { water?: boolean }): FixedProp;
/** an arch centred on the centre line at road metre s, turned across the road (+ turn),
 *  with y = track.y there and radius half + 1 */
archProp(track: Track, kind: string, s: number, half: number, clear: number, post: number, height: number, o?: { turn?: number; water?: boolean }): FixedProp;
/** check-world's beam rule for a span that isn't an arch prop: the underside's height above the highest
 *  centre-line point within ±half along the span and ±2 m across it. Must be ≥ 6.5. */
spanCheck(track: Track, x: number, z: number, rot: number, half: number, under: number): number;
```

**`places.ts` holds every spot.** These are LAYOUT 4.1's, with LANDMARKS' refinements applied. Copy `scripts/wwPlaces.ts`'s rectangles (`hx`, `hz`, `h`) unless a row below changes them.

| Id | Spot | Footprint (half sizes) / notes | Owner |
|---|---|---|---|
| `saloon` | (−28.5, 42) | 11 × 15, 11 m | P3 |
| `assay` | (−25.5, 8) | 8 × 9 | P3 |
| `mercantile` | (−28.5, −28) | 11 × 13 | P3 |
| `livery` | (−29.5, −66) | 12 × 14; LANDMARKS P6's roof: 12 m central gable at 35° between 5 m lean-tos, ridge 9.8 m | P3 |
| `blacksmith` | (−25.5, −96) | 8 × 8; forge mouth `#ff7a2a` | P3 |
| `hotel` | (29.5, 42) | 12 × 16, 14 m | P3 |
| `bank` | (26.5, 8) | 9 × 10 | P3 |
| `sheriff` | (25.5, −22) | 8 × 9 | P3 |
| `barber` | (25.5, −52) | 8 × 9 | P3 |
| `telegraph` | (25.5, −86) | 8 × 8 | P3 |
| `boardwalkW`, `boardwalkE` | x ±14.1..±17.1, z −104..56, 0.6 m high | LANDMARKS P11's extensions in the next table | P3 |
| `backlotW`, `backlotE` | (−70, −20) 18 × 70; (72, −10) 20 × 80 | | P3 |
| `waterTower` | (8, −221) | r 5, 20.5 m to the finial; spout over the track to z −232.5 | P3 |
| `depot` | (92, −222.5) | body 30 × 8 m (z −226.5..−218.5); platform x 42–142, 4.6 m deep, edge at z −231.1, 0.9 m high (LANDMARKS P2) | P3 |
| `idler` | (150, −241) | the idling engine, merged into the depot's track chunk (§9.6) | P4 |
| `windmill` | (−120, 60) | 4 × 4, 14 m; stock tank water `#3d6a5a` | P3 |
| `church` | (12, 206) | 8 × 14; tower centred (12, 194.4), cross at 19 m | P3 |
| `bootHill` | (−40, 192) | 36 crosses within 22 m of the centre; no overhead frame | P3 |
| `stockyards` | (−270, −48) | 44 × 58; pens x −314..−226, z −106..10; chute fence moved 90 m north (M4) | P3 |
| `washout` | (−610, −237), rot 0.055 | 55 × 4 overall; only the piers' feet are declared (§8.4) | P4 |
| `cut` | (−1350, −508) | the rail notch (terrain); cribbing | P4 |
| `sundownTrestle` | (−1652, −510) | 56 × 4 (LANDMARKS P1); the circles over the river get `water: true` | P4 |
| `headframe` | (−1162, −618) | 6 × 6, 22 m | P4 |
| `hoist` | (−1188, −628) | 9 × 6 | P4 |
| `mill` | (−1172, −522) | 14 × 12, 16 m | P4 |
| `tramway` | (−1166, −572) | 2 × 46 overall; only the towers' feet are declared (§8.4) | P4 |
| `tailings` | (−1120, −650) | 40 × 25 | P4 |
| `adit` | (−1219, −604), facing east | 3 × 3 m opening; rails to the headframe bin (57 m) and the mill (about 80 m); 3–4 carts, one tipped (LANDMARKS P7) | P4 |
| `portalE`, `portalW` | (−1233.0, −563.5), (−1441.0, −560.0) | arches (§8.4) | P4 |
| `narrows` | (−1648, −670) | 15 truss panel arches (§8.4) | P5 |
| `arch` | (−1862, −562.5) | only the legs are declared (§8.4); talus out to ±38 m along its span | P5 |
| `waterStop` | (−3240, −446) | 8 × 8, 14 m | P5 |
| `wagonCamp` | (−3000, −700) | 40 × 25 | P5 |
| `heroCactus1`–`5` | (−150, −195) 13 m; (−470, −130) 14 m; (−1525, −592) 15 m; (−1835, −612) 14 m; (−2600, −625) 13 m | r 2 | P6 |
| `crowd*` | §12.4 | | P8 |

**The street behind the grid (LANDMARKS P11):**

| Side | What |
|---|---|
| West | The boardwalk continues to z 110, but only 2.4 m wide (x −14.7..−17.1) from z 56 to 80. A gable-front feed barn, 12 × 14 m, at z 60–74 (front at x −17.2). A small house with a porch at z 82–98 (porch posts at x −14.8). |
| East | The boardwalk stops at z 72. A flat false front ("stage office") at z 60–72, front at x 17.2. South of z 72 the side stays open, with a corral fence 4 m clear of the loop's corridor, which reaches x 17 by about z 95. |

### 8.4 Spans over the road (exact)

`rot` makes the span's local +x run along (cos rot, −sin rot). Arches come from `archProp()`: centred on the centre line at their s, turned across the road, with `y` = `track.y` there and a radius of `half` + 1 m, so no scenery grows under them.

**Declared as arches** (a barrier stands in front of every post):

| Structure | Where | half | clear | post | Notes |
|---|---|---|---|---|---|
| East and west portals | s 1,758 at `portalE` (−1233.0, −563.5); s 1,966 at `portalW` (−1441.0, −560.0) | 12.8 | 7.4 | 0.4 | legs 0.8 m square; the corridor is ±9.26 m at the east portal, so the legs' inner faces are 2.74 m beyond the wall line (2.9 m at the west portal) |
| Gallery sets × 52 | every 4 m between the portals | 12.8 | 6.65 | 0.225 | posts 0.45 m square; knees from 6.65 m; cap underside 7.2 m (§9.5) |
| Narrows truss, 15 panel points | every 4.86 m (14 panels), s 2,226–2,296 | about 13.35 | 6.8 | 0.15 | `turn` 2.5°; `water: true` (the river runs under the deck). The corridor is ±10.2 m at s 2,226, so the planes move from ±12.0 m out to the widest wall line over s 2,216–2,306 + 2.5 + the post's 0.15 + 0.1 m of margin: about ±13.35 m (LANDMARKS' fallback of ±13.1 forgot the post's radius). `fixed/gorge.ts` computes it from the track, as Japan's torii do, and exports it for `art/gorge.ts`. 10 m tall; knee braces from 6.8 m at the planes to 8.4 m 1.6 m inboard; portal struts' underside 8.2 m. The `wood` zone at s 2,210–2,312 stands in front of the posts. |
| Gully ranch gate (loop) | over the gate's run-up (§12.2) | 14.8 | 6.6 | 0.3 | in the `stone` zone (830–1,250), so an arch with or without E3 |
| Leap ranch gate, without E3 | 20 m before the kicker, s ≈ 2,042 (`wood`) | 14.0 | 6.6 | 0.3 | With E3 it stands over the kicker (s 2,062–2,080, no barrier): then its posts are plain footprints ≥ 4.5 m beyond the corridor, and `spanCheck()` holds the lintel. |

**Declared by their legs only** (the road has no barrier there), with `spanCheck()` on the span:

| Structure | Legs (plain footprints) | Span | Notes |
|---|---|---|---|
| Bunting × 5 (Low: s 60, 110 and 160 only) | poles at x ±17, r 0.15, at z 16, −9, −34, −59 and −84 (s 60, 85, 110, 135 and 160) | strings tied at 8.4 m, sagging to 7.2 m; pennant tips ≥ 6.75 m | poles 9 m tall; 30 opaque pennants each |
| Washout Trestle (s 870) | the piers' feet, 5.7–6.3 m off the corridor | a 31 m Howe pony truss, x −590.1..−621.1, rot 0.055: floor 124.2 m, 10.5 m over the road (113.7 m); rail top 125.8 m | |
| Ore tramway (s 1,690) | the two A-frame towers' feet, at z −590 and −554, 5.3 m and 5.7 m off the corridor | cable ≥ 14.35 m over the road; bucket bottoms ≥ 12.05 m | towers 18 m. A `wood` barrier stands here, but the feet are far enough out that plain footprints are simpler. |
| Sundown Arch (s 2,556) | the legs as `footprintRect`s: north z −595.3..−579.5, south z −545.4..−532.1, both x −1874..−1850 | underside 27.8 m over the corridor, 34 m at the apex | legs' inner faces 19.4 m (north) and 14.5 m (south) from the centre line |

**The tall-landmark rule** applies to the arch's legs, the Washout's piers and the tramway's towers (plain footprints over 10 m). All are far from the glide lines: the arch's legs are 65 m beyond the leap's landing.

**If check-world refuses one:**
- for an arch, move its centre onto the road's true centre line at that s (`track.project`), and keep the half and the post (they are measured to pass);
- for legs, move them out, never in;
- only then raise it with the lead.

### 8.5 Lights (`lights.ts`)

Every light the halos draw is a `Light` returned by its area's `lights(track)`.

| Kind | Where | Halo | Flicker |
|---|---|---|---|
| `post` | the zone lamps of §8.1 (Main Street, Church Corner, the mine yard, the finish's wagon poles, the gully run-up); the kicker posts (M6) | `#ff9e4a`, 1.4 m, at 3.9 m | 0.85–1.0 at 7–11 Hz, per-light phase |
| `lantern` | the gallery (every 24 m both sides at 5.2 m: 18), the portals (4.85 m), the depot platform, the ranch gates (signal colour from the engine's state is not readable, so warm) | `#ff9e4a`, 1.1 m | as above |
| `candle` | the church's 8 lancets | `#ffc27a`, 0.6 m | 0.9–1.0 at 3 Hz |
| `forge` | (−25.5, −96) | `#ff7a2a`, 2 m | pulse 0.7–1.0 at 0.4 Hz |
| `campfire` | (−3000, −700) | `#ff7a2a`, 2.4 m | 0.75–1.0 at 5–9 Hz |
| `semaphore` | the depot's signal | red `#ff3a2a`, 0.5 m | none |

**Halos and the night:**
- Halos scale with `atm.lights` × flicker × (1 + 0.5 × fog), per ATMOSPHERE 9.1.
- On Low they are folded into the emissive: no halo draw.
- The gallery's lanterns and the portals' lanterns use `max(lights, 0.6)`, so the gallery is lit at every hour (the W11 fallback).
- The train's headlamps ("Railbeam", `#fff0c8` glass, 1.8 m halo `#ffe2a8`) move, so the train draws its own.
- `lights` by hour, from the sky keys:

  | Hour | 5.6 | 6.0 | 6.4 | 18.55 | 18.9 | 19.15 | 19.6 | Night |
  |---|---|---|---|---|---|---|---|---|
  | `lights` | 0.6 | 0.45 | 0.2 | 0.25 | 0.5 | 0.7 | 0.9 | 1 |

**Windows** glow through the atlas's `aGlow`:
- 40 % lit, picked by a hash;
- 70 % of the saloon's and the hotel's;
- **100 % of the church's**;
- colour `#ffb060`, or `#ff9850` behind lace (F15); the church `#ffc27a`.

---

## 9. Architecture

### 9.1 The atlas and materials (`art/atlas.ts`, P2; painting in `art/atlasPaint.ts`, P3)

LANDMARKS 11 and P12 hold. **One** 2048 × 1024 RGBA atlas, drawn at load from canvases with nothing downloaded.

**The layout** (fixed here so every package can address cells before the painting exists):
- **Large cells:** 256 px places in the top half, 8 per row, row-major, in this order: F1, F2, F3, F4, F5, F6, F7, F9, F10, F11, F12, R1, R2, R3 (places 0–13). Places 14 and 15 hold small cells.
- **Small cells:** 128 px places in the bottom half, 16 per row, row-major, then the 4 small places inside each of large places 14 and 15. The order is:
  - F8;
  - F13a, F13b, F13c, F13d (cream, bottle `#27443a`, red `#9a2c1f`, dark `#5e4936`);
  - F14 to F21;
  - F22a to F22d;
  - F23a to F23g (horseshoe, anvil, pick and pan, swinging doors, bed, key, barrel);
  - F24, F25, F26;
  - F27 to F34;
  - F35 to F40;
  - R4, R5, R6, R8;
  - R9 to R14;
  - R15 to R23;
  - R24 to R27;
  - R28.

  That is 65 small cells, with 7 places spare.
- **Gutters:** every cell keeps an 8 px gutter, so the content is 240 or 112 px.
- **`cellRect(id)`** returns `[u0, v0, du, dv]` in UV of the content area, with v counted the way the `DataTexture` is uploaded. One function owns the flip.

**The two materials.** `ww.arch` (roughness 0.85) and `ww.cutout` (`alphaTest` 0.5, double-sided; built as opaque boards on Low):
- `aTile` (u0, v0, du, dv as half-floats) and `textureGrad` sampling of `aTile.xy + fract(uv) * aTile.zw`;
- glow = `aGlow` (RGB bytes) × (1 − alpha) × `uLights`, where `uLights` is a material uniform set from `atm.lights` by the zone's `update`.

**Before P3 lands:** P2's `atlasTexture()` fills each cell with its base colour (LANDMARKS 11's tables) and alpha 255. Glass cells get alpha 0, so they glow.

**The colour changes this file makes:**
- R15 per D21;
- R6 and R8 point at F19's and F20's drawings (LANDMARKS allows it).

**Rules:**
- **No canvas work at import.** Tests import the art without a DOM.
- **Memory:** 11.2 MB with mips.

### 9.2 Zones and LOD (`art/zone.ts`, P2)

- **One `THREE.LOD` per zone.** Each level is one opaque mesh plus, at LOD0 only, one cut-out mesh. `hysteresis` is 0.1, and three.js switches LOD during render.
- **The distances** come from LANDMARKS 13, by preset (Low / Medium / High / Ultra):

  | Zones | LOD0 within |
  |---|---|
  | Town zones (Main, North, West, Church) | 120 / 200 / 300 / 400 m |
  | Mine, Wash, Grade, Flats and Finish | 150 / 250 / 375 / 500 m |
  | Gorge and West bench | LOD1 always on Low; then 350 / 500 / 700 m |
  | The Sundown Trestle | 150 / 400 / 600 / 800 m |
  | The arch's LOD2 | beyond 600 / 900 / 900 / 1,200 m |

- **Shadow copies:** Low casts from LOD1; Medium casts LOD1 within 60 m; High and Ultra cast LOD0.
- **Building time:** Town-Main, Town-North, West and Church are built before the first frame. Every sprint-only zone is built after it, through `deferBuild`.
- **The loop** never builds the sprint-only zones: Wash, Mine, Tunnel, Gorge, Sundown Trestle, West bench, Grade, Flats and Finish. Each `art/<area>.ts` checks `track.def.id`.

### 9.3 The zones

The triangle counts are **ceilings**: LANDMARKS 14's figures, less the parts this plan moves to other packages. A zone may come in under its ceiling, never over.

| Zone | Owner | Contents | Ceiling, LOD0 / LOD1 triangles |
|---|---|---|---|
| Town-Main | P3 | the 10 street buildings (`building()` from `lm/kit.ts` `SPECS`, false fronts up to 7.5 m by LANDMARKS P6), the 3 behind the grid (LANDMARKS P11), boardwalks, porches (posts at \|x\| 14.4), pictogram signs (F23), 20 lamps, 14 horses and their hitch rails, troughs and street furniture, the bunting's poles and strings, back lots, alleys, the forge | 28k / 9.5k (cut-out about 1k) |
| Town-North | P3 | water tower (with the town's emblem, D35), depot, platform and siding, cordwood, baggage carts | 3.2k / 1.3k: LANDMARKS' 6k / 2.8k less the idling engine (2,840 / 1,472), which P4 merges into the depot's track chunk (same material, no extra draw) |
| West | P3 | windmill and stock tank, the stockyards' pens | 7.4k / 3.9k, less R3's chute (P8) and the Rail Run's north saguaro (P6) |
| Church | P3 | church, picket fence, Boot Hill's crosses and fences, the dead tree, Church Corner's 6 lamps | 2.4k / 1k |
| Wash | P4 | Washout Trestle and its bents | 3.7k / 2.3k, less R1's dress (P8) and the south saguaro (P6) |
| Mine | P4 | headframe, hoist house, stamp mill, tram towers and terminals, adit, rails, ore carts, tailings chute, **both portals** (§9.5), yard props and the yard's 5 lamps, the Cut's cribbing (the stamp mill and the tramway are Tier 1b) | 7.2k / 4k |
| Tunnel | P4 | the gallery: 52 sets, the bore shell, 18 lanterns (§9.5) | 3.9k, one level |
| Sundown Trestle | P4 | 22 bents at 5 m, 10.8–74.7 m tall, caps at 149.2 m; ties; rails at ±0.46 m | 7,204 / 4,020 |
| Gorge | P5 | the Narrows truss (`howeTruss(68, 10, NARROWS_HALF, 14, lod, true)` with `fixed/gorge.ts`'s computed half, about 13.35; turned 2.5°) with its floor beams, the east-rim rope lines | 4k / 1.8k, less the east-rim saguaro |
| West bench | P5 | Sundown Arch (`sundownArch(lod)`: 3,456 / 1,008 / 288), talus (8 blocks; Low none), rope lines | 6k / 1.9k, less the west-rim saguaro |
| Grade | P5 | a few rocks | 1.9k / 0.7k, less the saguaro and R2's headwalls (about 300, P8) |
| Flats | P5 | wagon camp (off on Low; Tier 1b) | 5.3k / 1.8k |
| Finish | P5 | water stop, section house, wagons and horses, the 5 lamps on wagon poles, the finish box's rope line, closure extras (4 hay bales and an old freight wagon). The section house, wagons and horses are Tier 1b; until then the lamps stand on plain poles. | 4k / 1.4k |
| The Sundown Mail | P4 | §9.6 | 5,588 / 3,188: loco 2,384 / 1,144, tender 456 / 328, coaches 1,008 / 600 each, caboose 732 / 516 |
| Each hero saguaro | P6 | §10.4 | 1,600 / 600 / 240 |

**The Narrows' floor beams.** The truss's planes stand outside the engine's deck. So 15 floor beams (0.4 × 0.5 m timber), one at each panel point, run under the deck from plane to plane, with plank (cell R3) outriggers from the deck's edge to each plane. The truss visibly carries the deck.

**The recipes** are LANDMARKS 2–7. Port the prototypes from `lm/kit.ts`:
- `sundownArch`, `waterTower`, `building` and `SPECS`, `liveryExtras`, `church`;
- `headframe`, `hoistHouse`, `stampMill`, `tramTower`, `bucket`, `oreCart`, `tunnelPortal`;
- `trestleBent`, `trestle`, `howeTruss`;
- `loco`, `tender`, `coach`, `windmill`, `wagon`, `horse`, `steer`, `cross`;
- `barrel`, `crate`, `telegraphPole`, `depot`, `waterStop`, `bootHillBits`.

Replace their flat colours with the cells LANDMARKS names. `lm/out/counts.txt` holds the prototype counts to check against.

### 9.4 The town's text and furniture

- **No lettering anywhere** (D35, BUILD-BRIEF §4). The water tower's south face carries the town's emblem instead: a gold spur rowel, 2.4 m across, on a 1.2 m oxblood band (cell F22, repainted). Every shop sign is a pictogram (F23).
- **Horses:** zone geometry, side-on, centres at |x| 13.6 (§8.1). They stand 4.15 m off the corridor, so they are not declared: `placeProps` would drop them (§8.2). On Low, half of them.

### 9.5 Last Chance Tunnel: the gallery (D3; P4)

**What the terrain does.** The engine carves the road through the Reef like any cutting. Inside the road's edge (10.3 m) the ground is the road; beyond it, the cut's walls lean back over up to 45 m. The road keeps LAYOUT's fixed heights (158.5 → 155.3 m).

**What the city adds:** LANDMARKS 5.5's portals and lining. The lining moves out from the wall line to ±12.8 m, so it passes as arches and LANDMARKS P10's exemption isn't needed.

| Part | What |
|---|---|
| Portals (in the Mine zone) | `tunnelPortal(lod)` at `portalE` (road 158.5 m) and `portalW` (155.3 m). Legs 0.8 m square at ±12.8 m, with corbels. Knee beams rise from (±12.8, 6.4) to a polygonal cap from ±7.2 m at 8.6 m: 8.6 m clear at the centre, 7.4 m over the corridor's edges. 4.2 m of R22 lagging above the cap, 26.8 m wide, kept under the cliff's top (13.3 m at the east portal, 11.5 m at the west). Side lagging and diagonal struts; two or three collar boulders a leg; lanterns on iron hooks at 4.85 m. About 450 triangles each. |
| 52 sets, every 4 m | `tunnelSet()`, 52 triangles each, merged. Posts 0.45 m square at ±12.8 m; short knee braces from 6.65 m on the posts to a full-width cap whose underside is 7.2 m up. Nothing in a set is lower than 6.65 m over the corridor. |
| The bore shell | the gallery's walls and roof: R22 lagging (painted boards, opaque) on the posts' outer faces, from the ground up to the caps, and the three-facet ceiling just above the caps, with rock and soot (R23) over it. About 520 triangles. |
| Lanterns | "Tinhood" lanterns hung from the sets' posts at 5.2 m, every 24 m on both sides (18). |
| Barrier | the default `wood` post-and-rail at the wall line (D4). |

**How it reads.** A timber snow-shed through a notch in the Reef. At 18.8 h the sun, 3° up dead ahead, pours in through the west mouth: the burst into the sun is the bright opening and the ranch gate framed in it.

**Cameras.** The set-piece spot at (−1452, 156.5, −571.5) is 11 m outside the west mouth and now sees into the gallery. That's fine.

**Cost:** the Tunnel zone is about 3.9k triangles, one level, 1 draw (+1 shadow on Medium within 60 m). The portals count in the Mine zone.

### 9.6 The railway and the Sundown Mail (P4)

**The track ribbon:**
- follows `RAILWAY`'s polyline at its `y`: a 3.2 m ballast strip in R4 with two rail boxes (R5);
- split into 1 km chunks, each its own mesh, frustum-culled;
- beyond 400 m from the camera, ballast only (the chunk's LOD1);
- on the trestles, the deck replaces the ballast.

**Telegraph (Tier 1b):** 86 poles of 72 triangles, every 50 m on the side away from the road, as one `InstancedMesh`. The wires are `LineSegments`, off on Low.

**The Sundown Mail** (LANDMARKS 2.3):
- a 4-4-0, its tender, 2 coaches and a caboose;
- bodies as 1 draw with `uCar[5]` (+1 shadow), wheels as one `InstancedMesh` of 40, side rods through `aRod`;
- colours: bottle `#27443a` with gold `#d4ae54`, oxblood `#76291f`, mustard `#c8a040`, brass `#c9a24c`, black `#1c1a19`, red `#9a2c1f`;
- 5,588 / 3,188 triangles, with LOD0 within 60 / 120 / 180 / 240 m;
- the steam emitter at the stack, local (4.55, 4.2, 0), feeds P7's puffs through an exported `mailState()` (position, speed, chuff phase);
- its headlamp halo is its own 1.8 m sprite, drawn when lights > 0.05.

**The idling engine (Tier 1b)** stands at (150, −241) on the siding: the same `loco()` and `tender()` at LOD1 (1,472 triangles), merged into the depot's track chunk (the same `ww.arch` material, so no extra draw), with its own steam point.

**The train's driver (D17; retuned by the critic).** Each frame, in `update(time, atm, camera, focus?)`:
1. **The focus car's progress p.** With E6′, `focus` is the focus car's position: `p = track.sAt(track.nearestGlobal(focus.x, focus.z))`. While that car glides over the gorge (within 12 m of the gate's line from the lip to its target, its t along that line between 0 and 1, and more than 3 m above the road beneath it), p runs along the gate instead: `p = sLip + t × (sLand − sLip)`, with `sLip` 2,080 and `sLand` 2,484. Projected onto the road, a gliding car would jump to the road round. Without E6′ the camera's position stands in.
2. **The target distance along the line** is a piecewise-linear function of p:

   | Player s | 0 | 300 | 870 | 1,966 | 2,080 | 2,484 | 3,976 |
   |---|---|---|---|---|---|---|---|
   | Metres along the line, from x +100 at the depot | 0 | 230 | 745 | 1,700 | 1,815 | 1,990 | 2,800 |

3. Integrate in fixed 1/60 s steps: at most **48 m/s**, accelerating at **3.5 m/s²**, braking at **2.5 m/s²**, and never below 3 m/s once the target has passed 5 m.
4. If p drops by more than 200 m in a frame (a replay restart, a new race), or the time jumps by more than 2 s, snap the train to its target.
5. After the finish it runs on to the water stop at line metre 3,411 and stops 20–25 s later.

**Why it changed.** LAYOUT 4.6's driver (36 m/s, +2.2 / −1.5 m/s², its table, p from the road) was run against the real physics and AI pilot (`critic/train.ts`): through the whole 6.8 s glide the locomotive trailed 110–160 m behind the car, so it was in the chase camera's frame for **0 s**. The signature moment had no train in it.

**The beats it gives now** (`critic/train-output-tuned.txt`, the AI pilot at skill 1, 0.7 and 0.5, finishing in 90.1, 93.4 and 96.0 s):
- at the Washout (s 870) the train is within 8 m of its target, with the coaches over the road;
- at the lip it is 33–50 m ahead, 46–56° to the left;
- through the glide the locomotive stays 33–71 m ahead and 35–56° to the left: inside the 16:9 frame for 6.7–6.8 s of the 6.8 s glide (6.2–6.8 s in 4:3; at skill 1 it sits just outside the left edge for the first moments);
- at s 2,484 it is 18–33 m past its target, level with the landing car.

**Fallback** (LAYOUT 6.7), if the driver misbehaves: run it on time instead, leaving when the camera first moves off the grid and running at 25 m/s. The beats then land at AI pace only.

**Elsewhere:**
- On the title screen and in the countdown, p ≈ 0, so the train waits at the platform with steam up.
- On the Goldspur Loop it stays at the platform with steam up. Each time the focus car passes Depot Corner it blows a whistle plume: steam only, since extras have no sound hook until E8 (Tier 2).
- It never comes within 39.5 m of a corridor, so it needs no collision.

### 9.7 Low, High and Ultra

LANDMARKS 13 holds in full:
- **Low:** cut-outs as opaque boards; half the horses; every second bunting string; no wagon camp; no telegraph wires; no production extras; cattle 20.
- **High and Ultra:** add the production extras; cut-outs cast shadows.
- **Cattle by preset:** 20 / 40 / 40 / 60, one instanced draw of about 120 triangles each (P3, in the pens).

---

## 10. Scenery (`scenery.ts`, `art/plants.ts`; P6)

### 10.1 The six kinds

| Kind | Triangles LOD0 / LOD1 | radius | bands | shadowless | Shape |
|---|---|---|---|---|---|
| `scrub` | 40 / 20 | 0.9 | none | yes | `atmo/kinds.ts` |
| `cactus` | about 200 / 60 | 1.2 | `[[0.5, 0, 7.4]]` | no | `saguaro()` at 8 sides |
| `pear` | 136 / 60 | 1.0 | none | yes | `atmo/kinds.ts` |
| `yucca` | 64 / 28 | 0.8 | `[[0.4, 0, 2.0]]` | no | `atmo/kinds.ts` |
| `boulder` | 80 / 20 | 1.5 | `[[1.0, 0, 1.15]]` | no | `atmo/kinds.ts` |
| `cottonwood` | 304 / 48 | **4.5** | `[[0.4, 0, 5.0], [4.5, 5.0, 12.0]]` | no | `atmo/kinds.ts` |

So `shadowless` is `['scrub', 'pear']`.

**Sway.** `sceneryGeometry` builds each kind from `world/treeShapes.ts`'s `Part`s through `assemble()`, as Japan's `trees.ts` does. Each part's `sway`: scrub 0.5, cactus 0.12, pear 0, yucca 0.6, boulder 0; the cottonwood's crown 0.9, limbs 0.2 and trunk 0.05.

**`saguaro(H, arms, lod, r)`** (LANDMARKS 2.5, `lm/kit.ts`):
- J-elbows with Re = max(0.55, 1.7 × 0.74 r);
- the cells R17 (`#5d7344` / `#465a33`) and R18 (`#7d9a5c`);
- production triangles 1,600 / 600 / 240.

### 10.2 `scale(kind, v, far)` and `drop`

| Kind | Scale |
|---|---|
| scrub | 0.6 + 0.9v |
| cactus | 0.6 + 0.65v |
| pear | 0.6 + 0.55v |
| yucca | 0.8 + 0.7v |
| boulder | 0.4 + 1.25v |
| cottonwood | 0.7 + 0.45v |

- **`drop`:** 0.1 × scale, plus 0.3 × slope for boulders.
- **The engine's own stretch** (0.85–1.2) stands in for ATMOSPHERE's.

**`sceneryColour(kind, t, out)`:**
- boulders run through the strata `#a8482c` → `#c4552d` → `#de8c63` by t;
- cacti vary ±8 % in value;
- cottonwoods run from `#7d9a5c` to `#6b8a4c`.

### 10.3 `pick(biome, x, z, h, slope, r)`

ATMOSPHERE 3.3's zoned plan, adapted:
- **Road distance.** `rd = roadDist(x, z)` is the city's own grid: both routes' points densified to ≤ 10 m, then a 10 m grid of the distance, built lazily on first call and cached. `pick` isn't told the band or the route, so `rd` is the distance to the nearer of the two roads. Round the town, where the other route's road is near, that is less than this route's own distance. There `pick` uses the near densities and the near cell area inside this route's 14 m far cells (about 0.22× the near density), and can plant scrub 75–150 m from the other road. Both effects are harmless and inside the counts below.
- **Bands.** `far = rd ≥ 150`, which matches the engine's bands (near 0–150 m in 6.5 m cells, far 150–720 m in 14 m cells).
- **Densities:** `perHa(biome, far, rd, slope, inStand(x, z))` from ATMOSPHERE 3.3. `cellHa` is 42.25e-4 near and 196e-4 far. Return the first kind whose cumulative density × `cellHa` exceeds `r`.
- **The ten stands** are ATMOSPHERE 3.3's ellipses, verbatim:

  | # | Centre | Radii |
  |---|---|---|
  | 1 | (−335, −201) | 185 × 21 |
  | 2 | (−400, −110) | 200 × 45 |
  | 3 | (−900, −400) | 140 × 40 |
  | 4 | (−1000, −660) | 110 × 45 |
  | 5 | (−2140, −680) | 160 × 45 |
  | 6 | (−2420, −490) | 170 × 40 |
  | 7 | (−2600, −670) | 150 × 40 |
  | 8 | (−2800, −520) | 130 × 35 |
  | 9 | (−430, 40) | 45 × 150 |
  | 10 | (−250, 330) | 80 × 60 |

- **The rail bed:** `null` within 8 m of the railway (`railDist`).
- **The badlands:** boulders only (`slope > 0.2`: 6 near, 2 far). No hoodoos (D14).
- **Determinism:** no other randomness; every result comes from (x, z, r).

**Expected counts:**
- **Items at density 1:** sprint about 1,810, loop about 495, slightly fewer than ATMOSPHERE measured, since there are no hoodoos.
- **`minItems: 300`** (D33). `tests/scenery.test.ts` places each route at density 1 and wants more items than `minItems ?? 1000`; the loop's 495 would fail the default. The loop offers only about 15,800 cells outside the town (`critic/scenery-cells.ts`), so its count can't reach 1,000 without carpeting the desert.
- **Medium calls per view:** 17 / 33 / 36 (median / p95 / max).

### 10.4 The hero cacti (`art/plants.ts`)

- **Five `THREE.LOD`s**, one per `heroCactus*` spot, using LANDMARKS' hero spec (heights 13–15 m):

  ```ts
  saguaro(14, [[4.4, 0.2, 2.1, 4.6], [6.6, 2.5, 1.8, 3.4], [5.4, 4.0, 2.2, 5.0], [8.8, 5.6, 1.5, 2.4]], lod, 0.5)
  ```

  Scale it to each spot's height. LOD distances follow the arch's, with LOD2 at the far distance.
- **Yaw:** each is turned so its widest pair of arms lies across the line from the approaching car to the sun (ATMOSPHERE 3.5).
- **Clearance:** each is ≥ 21 m from the corridor and outside the glide lanes.

---

## 11. Ground, sky and effects extras

### 11.1 The river (P6, `art/ground.ts`)

- **The shape:** a ribbon along `GORGE.pts` at y 78. Its half-width is the gorge's water width there (where `naturalHeight < 78`), plus 2 m tucked under the banks. Segments every 10 m: about 280 triangles.
- **The material:** `new Water({ colour: '#2f7c78', ripple: 0.55 }, geometry)`, as Japan's pond. `Water` takes its outline in the xz plane at y 0, so build the ribbon flat and set `mesh.position.y = 78`; a shaped `Water` never follows the camera. It has no deep colour: its own alpha (0.72 near, 0.97 far) lets the dark bed at 75.5 m show through.
- **Where it's built:** sprint only, after the first frame.
- **Cost:** 1 draw.

### 11.2 The horizon ring (P6)

- **The shape:** a strip through `HORIZON_RIDGE`'s 45 points (7–8.5 km), from a base at 60 m to each point's height. Crest noise; 4 / 8 / 8 / 12 subdivisions per span by preset; 1.5–3k triangles.
- **How it's drawn:** like `render/backdrop.ts`: after the sky, `gl_Position.z = gl_Position.w`, no depth write, not in the env map.
- **Colour:**
  - crest `#c86a44`, base `#8a4a34`, Lambert on the outward normal with the sun's colour;
  - hazed toward `fogColor`/`fogSun` by 0.85 at the base and 0.6 at the top;
  - alpenglow `#ff7a4a` on the sun-facing side: `k = smoothstep(6°, 1°, elev) · smoothstep(−3°, 0°, elev)`, `mix(colour, alpenglow × 1.4, 0.6·k·lambert)`.
- **The Ember Range** (215°–325°) is backlit at sunset.
- **Cost:** 1 draw.

### 11.3 Cliff skirts (P6)

- **The shape:** each of the 11 mesas' rim outline (the same superellipse and noise as `mesaHeight`), extruded from its cap down to the cliff's foot, 0.5 m proud of the heightfield.
- **The paint:** the strata by world height (§5.2): the same colours, at full strength, so the mesas keep their red even without E1.
- **Merged** into one mesh, about 7k triangles: 1 draw (+1 shadow).
- **Built** before the first frame. Broken Bow and Anvil are in the town's views.

### 11.4 The mirage (P6, Medium and up; Tier 2)

`wildwest-mirage`:
- **The mesh:** a 48-segment fan over `PLAYA` (centre (−4300, −520), radii 1500 × 1200), at the playa's height + 0.03 m, `polygonOffset(−2, −4)`.
- **The shader:** ATMOSPHERE 4.3's code, with `uStrength = (0.1 + 0.2·smoothstep(2.4, 3.8, sunI)) · smoothstep(0.6, 1.2, sunI)`. With no `HEAT` event there is no ×1.6.
- **Read `sunI`** from `atm.sunIntensity`.
- **Cost:** 1 draw.

### 11.5 Mist (P7, Tier 1b)

`wildwest-mist` (ATMOSPHERE 7.3):
- **The sheets:** six quads from a 64² soft disc canvas:
  - four along Rattlesnake Gully's floor, 50 × 22 m, 3 m up;
  - two over Boot Hill, 40 × 30 m, 1.5 m up.
- **When it shows:** only while `atm.hour < 7.5`, at opacity `0.35 × smoothstep(0.0009, 0.0016, atm.fogDensity)`. Through First Light's `DAWN_HAZE` the smoothstep gives 1 at the start, 0.88 at 20 % of the race, 0.54 at 35 %, 0.09 at 55 % and 0 after: it burns off as the haze thins. On a clear morning it never shows.
- **Colour:** `mix(fogColor, #d8c8d8, 0.5)`. It drifts toward 70° at 0.3 m/s.
- **Low:** 3 sheets.
- **Where:** loop only.
- **Cost:** 1 draw.

### 11.6 Puffs: steam, smoke and dust devils (P7)

One instanced draw of camera-facing soft quads, with normal blending and per-instance colour, alpha, size and age.

**Sources:** ATMOSPHERE 8.4's table, at most 250 / 500 / 600 / 800 by preset:
- the Mail's stack (from `mailState()`, one puff per chuff);
- its cylinder cocks;
- the idling engine;
- the forge;
- five chimneys (before 8.5 and after 19.0);
- the wagon camp's fire;
- the stamp mill.

The Mail's steam never crosses the glide line: puffs above 158 m within 10 m of it are culled.

Sources whose art is Tier 1b (the idling engine, the wagon camp's fire, the stamp mill) are skipped until that art lands.

**Dust devils** (ATMOSPHERE 8.2; off on Low), 44 sprites each:
- on the sprint, at (−2950, −720) and (−3700, −640), H 80 m;
- on the loop only, the badlands devil at (250, 620), H 70 m;
- the column and skirt formulas as written;
- colour `#c9a477`, × (1 + 2·back⁴).

**Backlight:** every puff × (1 + 2.5·back⁴·sunUp). W12 is done here, city-side.

### 11.7 Motes (P7, Tier 1b)

One premultiplied `Points` draw (ATMOSPHERE 8.6), with buffers of 300 / 550 / 800 / 1,000:
- cottonwood cotton (the gorge, sprint);
- sun motes;
- moths at the nearest lit lights (`cityLights`);
- embers from the forge and the campfire;
- the water tower's 4 drips;
- twig bits from tumbleweed hits.

There are no storm motes (D9).

### 11.8 Tumbleweeds (P7)

`wildwest-tumbleweeds` (ATMOSPHERE 8.1):
- **The shape:** 160 triangles each, from a 64² twig canvas (`alphaTest` 0.4).
- **Counts:** 6 / 12 / 24 / 32.
- **The lanes:** LAYOUT 4.7's four lanes, plus its scripted crossing of Main Street at "3". With no race clock, the crossing is timed from the first frame where the camera is on the grid and the world clock has advanced 2 s.
- **Motion:** 5 m/s × (0.6 + 0.4·hash), hopping 0.3–1.2 m every 0.6–1.1 s, spinning v/r.
- **Recycling:** from the downwind end of the lane, seeded from the world clock.
- **A hit:** within 1.2 m of the focus car (E6′'s `focus`; the camera's projected point, ±2 m, stands in only if the lead takes E6′ out), the weed hides for 4 s and sheds 18 twigs and a puff (the twigs come with Tier 1b's motes).
- **Shadows:** High and up.

### 11.9 Birds (P7, Tier 1b; bats Tier 2)

`wildwest-birds` (ATMOSPHERE 8.5): one `InstancedMesh` of 8-triangle birds, flapped in the vertex shader.

| Bird | Count (Low / Medium / High / Ultra) |
|---|---|
| Vultures (3 thermals) | 6 / 10 / 14 / 18 |
| Ravens | 2 |
| Cliff swallows (sprint only) | 0 / 40 / 60 / 80 |
| Bats (Tier 2), from the water tower, never the church (D34), when `stars` > 0.1 | 12 / 20 / 30 / 40 |

No shadows.

### 11.10 Halos (P7)

`wildwest-halos`: one additive instanced draw of camera-facing quads, one per `cityLights(track)` entry, sized and flickered per §8.5. **Off on Low** (folded into the emissive).

### 11.11 Milky Way (P6, Tier 2)

A textured band on a far-plane strip:
- a great circle meeting the horizon at bearings 20° and 200°, peaking 30° up at 110°, with its core at 160°, 19° up;
- colour `#c8c0d8`, brightness 0.55;
- alpha × smoothstep(0.6, 1.0, `atm.stars`).

It costs 1 draw, and only at night.

### 11.12 The road-dress ribbon (withdrawn, D12)

Not built. E2 (PE, Tier 1) paints the dirt road in the road's own shader. A second surface 0.012 m above the road would fight the skid marks, the wet sheen and the kerbs, cost about 10k triangles, and still leave the shader's lines underneath. If the lead takes E2 out, the road stays asphalt (§18, open risk 2).

---

## 12. Gameplay dress (P8)

### 12.1 `placements.ts`

GAMEPLAY 2.1's data, verbatim except R2's style, which is `'earth'` (D36).

```ts
// wildwest-sundown
ramps: [{ s: 316, kind: 'kicker', style: 'planks' }, { s: 922, kind: 'kicker', style: 'stone' }, { s: 2960, kind: 'kicker', style: 'earth' }],
rings: [{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.413 }, { ramp: 2, t: 0.5 }],
crowds: [{ x: 90, z: -205, size: 1 }, { x: -1175, z: -600, size: 0.8 }, { x: -1540, z: -532, size: 1.5 }, { x: -1805, z: -590, size: 1.5 }],
// wildwest-goldspur
ramps: [{ s: 280, kind: 'kicker', style: 'planks' }, { s: 610, kind: 'kicker', style: 'planks' }],
rings: [{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.45 }],
crowds: [{ x: 90, z: -205, size: 1 }, { x: -318, z: -60, size: 1 }, { x: -282, z: 244, size: 1.5 }, { x: -96, z: 238, size: 1 }, { x: 12, z: 206, size: 1 }],
```

**The flights** (GAMEPLAY 2.2), for reference and tests:

| Flight | Lip | Heading | Arrival | Flight zone |
|---|---|---|---|---|
| R0 | (−96.6, 120.0, −159.4) | 272.1° | 125 km/h | sprint 301–421, loop 265–385 |
| R1 | (−606.7, 115.3, −288.3) | 357.9° | 140 km/h | 907–1,027 |
| R2 | (−2248.6, 136.6, −605.1) | 247.6° | 196 km/h | 2,945–3,065 |
| R3 | (−342.1, 118.8, −59.1) | 183.1° | 131 km/h | 595–715 |

**The rings' centres** (GAMEPLAY 2.4):

| Ring | Centre |
|---|---|
| Tie-Pile | (−131.7, 129.3, −157.7) |
| Slickrock | (−610.6, 126.3, −323.1) |
| Sundown | (−1650.1, 164.3, −556.8) |
| Culvert | (−2280.8, 144.0, −591.4) |
| Chute | (−343.8, 128.0, −24.1) |
| Gully | (−189.4, 127.7, 215.8) |

### 12.2 Ranch gates

LANDMARKS 12:
- two peeled-log posts 0.6 m across and 9.5 m tall, with a log lintel trussed by a king post and two braces;
- the lintel's underside at 8 m;
- a plain board on chains, its bottom at 6.6 m, with a cyan swept-wing pictogram and no letters (D35);
- an iron horseshoe opening upward;
- two warm lanterns;
- **always two posts and a lintel**;
- about 700 triangles each.

**Where they stand:**
- **With E3 (`gateFrame: 'none'`):** at the engine's gantry position, over the kicker, with posts at ±14.0 m (the leap) and ±14.8 m (the gully).
- **Without E3:** 20 m before the kicker's start (`track.gates[i].kickFrom`), with the posts measured from the widest wall line at that s, plus 2.5 m and the post's half width. Check the screenshot: the steel cantilever must not cut through it.
- **Arch or not:** a gate is an arch prop where the barrier at its s isn't `'none'`. Otherwise its posts are plain footprints ≥ 4.5 m beyond the corridor, and `spanCheck()` holds the lintel (§8.4).

### 12.3 Kicker dress (merged into one mesh per route)

| Dress | What |
|---|---|
| M1 | R0: a planked stack of fresh ties beside the kicker; a handcar on the main line (61–73 m to the right); six section-gang figures (from §12.4's figure). About 400 triangles. The handcar is Tier 1b; the tie stack and the gang (six of §12.4's crowd figures) are Tier 1. |
| M2 | R1: slickrock slabs and talus, R11 tinted `#e9c89a`, moved 38 m south with the lip. |
| M3 | R2: culvert headwalls at ±13.5 m (R16 dry stone), plus a dry wash strip under the road (ground decal quads), at s 2,960, either side of the earth kicker (D36). |
| M4 | R3: the chute fence and pen gate beside the pens, pointing at the kicker. |
| M6 | two lanterns on posts at each kicker (emissive; the lights go into `fixed/gameplay.ts`'s `lights()`); reflective markers at Stockyard Turn and Gully Corner. |

**Rules:**
- Declared dress footprints ≥ 4.5 m off the corridor (§8.2). Undeclared dress (R2's culvert headwalls at 4.4 m, R3's chute fence at 4.0 m) ≥ 4.0 m, checked by P8's selftest.
- The engine builds the kickers themselves (style `'planks'`, `'stone'` or `'earth'`) once the gameplay branch merges; on the lead's branch nothing builds them, so until then the dress stands beside plain road. The dress only surrounds them.
- Together with the ranch gates, 1 draw per route.

### 12.4 Crowd figures

- **The figure:** about 60 triangles (body, head, wide-brimmed hat or bonnet).
- **Colours:** a period palette of cream, oxblood, sage, ochre and faded blue.
- **Never:** guns, holsters or badges.
- **One instanced draw** per route, with per-instance colour and group. They bob idly in the vertex shader; still on Low. With G6 they cheer.

**Counts** (GAMEPLAY 4.2):

| | Medium | Low |
|---|---|---|
| Sprint | 116 | 40 |
| Loop | 102 | 40 |

High and Ultra are ×1.7 and ×2.2, at most 200 and 260.

**The groups:**
- **Sprint:** start 40 (the saloon and hotel boardwalks and the hotel balconies); depot 8; tie gang 6; R1's slabs 4; mine yard 6; east rim 18; west rim 14; R2's headwalls 4; finish 16.
- **Loop:** start 40; depot 8; tie gang 6; the stockyards' rails 10; gully 16; far rim 10; church fence 12, standing outside the picket fence on the road's side, never in the churchyard or on Boot Hill (D34). GAMEPLAY's crowd point for them, (12, 206), is the church's own middle; it is sound only (D23), so P8 moves it to the group, between the fence and the road.
- **The spectator boxes:**

  | Box | Centre | Size |
  |---|---|---|
  | East rim | (−1540, −532) | 10 × 6 |
  | West rim | (−1805, −590) | 12 × 6 |
  | Finish | (−3236, −530) | 14 × 5 |
  | Gully | (−282, 244) | 12 × 6 |
  | Start | x ±15.8, z 42 | 1.2 × 12 |

  Every figure is ≥ 4 m off the corridor and ≥ 12.6 m from a glide line.

### 12.5 `cams.ts`

**Tier 1:** copy `gp/cams.json`'s spots S1–S14 and C1–C5 as typed data. They are the capture spots: §15.5's screenshots and `measure-plan.json`'s `cam` shots use them.

**Tier 1b** adds the rest, which nothing in the game reads until E7:
- the set pieces of GAMEPLAY 5.2 (with `at`, `look`, `side`);
- the trailer's 8 shots (GAMEPLAY 5.3);
- the 15 photo spots (GAMEPLAY 6). Spot 15 stands on the path below Boot Hill's fence, outside it, looking east-south-east past the fence to Church Corner: the fence and the knoll at the left edge, never crosses in the foreground (D34);
- LAYOUT 5.1's title spot.

---

## 13. Budget

### 13.1 Medium, the worst views (city-side; the full frame is in §13.2)

| View | Architecture (LANDMARKS 14) | Ground and sky | Life | Plants | Gameplay | Draws (+ shadow) | City triangles |
|---|---|---|---|---|---|---|---|
| Depot Corner, s 215 (the worst) | Main + cut-out, North, Mail ×2, West LOD1, Wash LOD1, track, poles, wires, cattle: 11 | ring, skirts: 2 | puffs, motes, tumbleweeds, birds, halos: 5 | hero cacti: 1 | dress, figures: 2 | **21 (+4)** | 53k + 9k + 3k + 1.6k + 10k ≈ **77k** |
| The lip, s 2,080 | Gorge, Trestle, West bench, Mail ×2, track, poles, wires: 8 | ring, skirts, river: 3 | 5 | 1 | 2 | **19 (+4)** | 24k + 10k + 3k + 1.6k + 10k ≈ **49k** |
| Grid, row 2 | Main + cut-out, North LOD1, Mail ×2, track, poles, wires: 8 | 2 | 5 | 1 | 2 | **18 (+3)** | about 60k |

**Adding the engine-side gameplay and the scenery:**
- **The engine's gameplay** (kickers, rings, boost flames): 3 draws, about 4k triangles.
- **Scenery:** 33 draws at p95, 22k triangles.
- **Everything the city adds to the frame, scenery not included:** about **24 draws (+4 shadow)** and about **85k triangles** (the road ribbon is withdrawn, D12).
- **Tier 1 alone:** Depot Corner is about 16 (+4) draws without the telegraph poles and wires, the cattle, the motes and the birds (Tier 1b), and the city's whole share about 20 (+4) draws and 80k triangles.

### 13.2 Against the target

The absolute targets are on hold (BUILD-BRIEF §4, budget update of 8 December). The engine's shared base (terrain, road, cars and the shadow pass) costs over 200 draws and 625k triangles by itself, and it is not the city's to cut. So the city keeps two rules and reports both numbers at each milestone:

1. **Its own share stays within §13.1:** about 24 draws (+4 shadow) and 85k triangles in the worst view, plus the scenery's 33 draws (p95) and 22k triangles. Tier 1 alone is about 20 (+4) draws and 80k.
2. **Its Medium totals stay at or under Japan's for the same kind of view,** measured the same way: Japan (`japan-golden-gates`) is about 240–290 draws and 1.0–1.05 M triangles at the start with the pack in view, and about 180 draws and 0.8 M triangles mid-race. Each other preset stays at or under Japan's too.

**The terrain is the part to watch.** The city's land decides how much terrain the engine builds. Counted with the engine's own builder at Medium's detail, whole routes rather than one view (`critic/terrain-count.ts`):

| Route | Terrain meshes | Triangles | Japan's route of the same kind |
|---|---|---|---|
| Sundown Run (sprint, 3,940 m) | 65 | 528k (485k without the `fine` boxes) | `japan-gates` (sprint): 53 meshes, 386k |
| Goldspur Loop (circuit, 1,635 m) | 38 | 226k | `japan-lake` (circuit): 43 meshes, 283k |

The sprint builds 37 % more terrain than Japan's sprint. In any one view the gap is smaller, since chunks out of view aren't drawn, but it is the likeliest way for the sprint to go over Japan's mid-race totals. The loop is under Japan's.

**P1 measures at M1** with `docs/cities/wildwest/measure-plan.json` and `node scripts/measure.mjs --dist dist --out <dir> --plan docs/cities/wildwest/measure-plan.json`. The plan's shots, all at Medium with the pack in view where there is one: the sprint grid; the Rail Run at s 600; the lip at s 2,080 (also from S6); the dry lake at s 3,400; the loop grid; the gully at s 954 (also from C3); and `japan-golden-gates` at the grid and mid-race, as the yardstick. Every package re-measures its own views before it lands, and the integrator runs the whole plan at M2 and M3.

### 13.3 If Medium is over, cut in this order

Only if a total is over Japan's for the same view; never strip the look to chase the old numbers (BUILD-BRIEF §4). Items that name Tier 1b or Tier 2 art apply only once it is built.

0. **If the sprint's terrain is what puts it over:** drop `fine` boxes, the city's own lever, in this order: Long Wash, Boot Hill, the Reef's two; the gorge and the arch last (up to 43k triangles on the sprint in all). Rattlesnake Gully's box stays: it is the loop's wing gate, and the loop is under Japan's. The engine's terrain detail is the lead's, not the city's.
1. Crowd figures 120 → 80 (−2.4k triangles).
2. The Milky Way off (Tier 2).
3. Birds folded into the motes' `Points` (−1 draw; Tier 1b).
4. The mirage off on Medium (−1; Tier 2).
5. No near pears or yuccas on Medium (−2.5 calls on average).
6. Telegraph wires off (Tier 1b); the Sundown Trestle's LOD0 within 250 m; the scenery distance −10 %.
7. Town-Main's cut-out draw skipped beyond 120 m; cattle (Tier 1b) to 20 when the camera is more than 150 m from the stockyards.
8. Ring tori 48 × 8 → 32 × 6 (gameplay owner).
9. Only then ask for W6 (bigger scenery cells, −14 calls).

### 13.4 Size, memory and load

| Item | Cost |
|---|---|
| Downloads | none: everything is code and canvas |
| First-frame limit (40 MB) and build (150 MB) | unaffected |
| GPU memory | atlas 11.2 MB; geometry about 13–18 MB; small canvases under 0.1 MB |
| Build before the first frame | the four town zones, the skirts, the ring, the scenery and the props: target under 150 ms |
| Everything else | in idle slices after it |

---

## 14. Names, text and IP

Everything in LAYOUT 9 and LANDMARKS 16 holds.

**Names in use:** Goldspur, the Gilded Spur, the Goldspur Mercantile, Last Chance Mine, Last Chance Tunnel, Last Chance Reef, the Sundown Mail, Sundown Gorge, Sundown Arch, Sundown Trestle, Washout Trestle, Narrows Bridge, Broken Bow Mesa, Lone Chimney Butte, Rattlesnake Gully, Boot Hill, Church Corner, Depot Corner, Stockyard Turn, Gully Corner, Hillside Bends, Long Wash, Prospector's Bends, the Sundown Grade, the Sundown Flats, the Ember Range, the Sundown Gap.

**Text:** none (D35, BUILD-BRIEF §4). The water tower carries the town's emblem, a gold spur rowel on an oxblood band (F22); the ranch gates' boards carry a cyan swept-wing pictogram; every other sign is a pictogram. With E3 the engine's lettered gate sign isn't built here; without it, that sign is the engine's own, as in every city.

**Never:**
- trademarked or real western names: Red Dead's towns, Bonanza, Silverado, Big Thunder, Frontierland, Sweetwater, Hill Valley, Monument Valley, Delicate Arch, and LAYOUT 9's full list;
- a railroad name, number or herald; maker's marks;
- "Wanted" posters; guns, holsters or badges; gallows shapes; explosives;
- a clock tower;
- Native American imagery;
- a joke, a crash or a stunt at Boot Hill or the church: the road passes beside them, behind a barrier (D34).

---

## 15. Tests and acceptance

### 15.1 One test file, many owners

`tests/cities/wildwest.test.ts` (P1):

```ts
import { TESTS as land } from '../../src/cities/wildwest/selftest/land';
// ... one import per area: land, routes, events, props, scenery, art (P2), town, rail, mine, gorge, ground, life, gameplay
for (const [area, tests] of Object.entries({ land, routes, events, props, scenery, art, town, rail, mine, gorge, ground, life, gameplay }))
  describe(`wildwest ${area}`, () => { for (const [name, fn] of tests) it(name, fn); });
```

Each `selftest/<area>.ts` exports `TESTS: [string, () => void][]` and uses `expect` from vitest. P1 writes every file with `export const TESTS = []`, and each package fills only its own.

### 15.2 What the framework's own tests already require

`tests/cities.test.ts` (DESIGN 1.10):
- ids carry the prefix;
- every route builds a `Track`;
- `land.height` is finite and deterministic;
- races have 5 rivals;
- `deadline === sweep.to` for sunset events;
- the cup lists exactly the city's events;
- `firstEvent` is a race;
- ≤ 6 scenery kinds, each with a radius and bands;
- every prop kind has a size;
- sky tint hours are in 0..24 with valid hex;
- radio scopes are valid;
- the art builds without WebGL, with canvas work lazy.

### 15.3 This city's tests (by owner)

| Owner | Test |
|---|---|
| P1 | Route stats within ±1 m of §6.2–6.3: lengths, the lip and landing s and positions, gate spans 230 and 158.8 m. |
| P1 | `waterAt` is 78 at (−1650, −600) and `null` in town. |
| P1 | `biome` at six named spots (town, wash, riparian, mine, playa, badlands). |
| P1 | `ground()` is pure and gives `tone` 0. |
| P1 | Pre-compensation, through the shader's mix: with `ROCK_MIX` 0.45, every stratum comes back at least as close to its target as without it, and exactly where the target is reachable (the cream's red still falls 0.095 short, in linear); with 0.9 and rock 1, every stratum is within 0.02. |
| P1 | `sky.keys` ascending; the new hours 6.0, 18.55 and 19.15 present; night values on 0, 20.6 and 24. |
| P1 | The five events and the cup as §7.1; `FIRST_EVENT`. |
| P1 | A sun test for every event, like Japan's: `sunDirection` at 18.862 h with yaw 0.0816 is 3.2° ± 0.3 up at 271.4° ± 0.5 (the lip); First Light at 6.525 h with yaw −0.0905 is 4.3° ± 0.3 up at 89.4° ± 0.5. |
| P1 | Pinned as ranges (BUILD-BRIEF §6): the steepest grade ≤ 10 % (9.2 % on the sprint, 2.8 % on the loop), the gate apexes (9.4 and 7.5 m), the drift zones (Prospector's Bends 1,114–1,634, Hillside Bends 1,247–1,457), the cup's order through the day, and the weather labels. |
| P1 | `kit.scenery.minItems` is 300, and both routes place more items than that with the stub kit (D33). No radio group is `gateAhead_*`, which the shared `tests/radio.test.ts` would refuse (D30). |
| P2 | `cellRect` covers 79 cells with no overlap, inside the atlas. |
| P2 | `Model.bake` carries `aTile` and `aGlow`. |
| P2 | `zone()` gives a `THREE.LOD` with the preset distances. |
| P2 | Importing `art.ts` creates no canvas. |
| P3–P5 | Each zone's triangle count at or under its §9.3 ceiling. |
| P3–P5 | Every `ww-` kind has a size. |
| P3–P5 | `fixed(track)` meets §8.2 on both routes: every declared footprint survives `placeProps` on each route that builds its zone; every span that isn't an arch prop passes `spanCheck()`; undeclared zone geometry (horses, fences, the boardwalk behind the grid) is ≥ 4.0 m off both corridors. |
| P4 | The train driver (§9.6): at p 870 the target is 745, and at p 2,080 it is 1,815; 48 m/s, +3.5 and −2.5 m/s² hold; no reverse; a snap after a 200 m drop in p or a 2 s jump in time; a focus point 6 m above the gate's midpoint gives p 2,282. Fed the AI pilot's progress through the race (recorded once into the selftest, as `critic/train.ts` reads it from the real race), the locomotive stays 30–75 m ahead of the gliding car from the lip to the landing. |
| P6 | `pick` deterministic. |
| P6 | Placement counts on both routes within ±20 % of §10.3, and above `minItems` (300). |
| P6 | Nothing within 8 m of the railway. |
| P6 | Cottonwood radius 4.5. |
| P6 | Ring and skirts build without WebGL. |
| P7 | The extras dispose cleanly; per-preset counts as §11; nothing allocates per frame (spy on `BufferAttribute` creation over 100 updates). |
| P8 | `PLACEMENTS` equal §12.1 (GAMEPLAY 2.1 with R2 `'earth'`, D36), and the engine's own `validateRamps` and `validateRings` (`src/world/placements.ts`) find nothing on either route. |
| P8 | Nothing overhead (an arch prop, a span, wires, a trestle, the gallery) stands over the road inside the flight zones of `rampFlightZones()`: sprint 301–421, 907–1,027 and 2,945–3,065; loop 265–385 and 595–715. `check:world` doesn't check this (GAMEPLAY §11.4). |
| P8 | Each ramp's lip within ±0.5 m of §12.1's positions (`track.at(s)`). |
| P8 | The ranch gates pass the arch rule where they are arches, and where they aren't, their posts are ≥ 4.5 m off the corridor and `spanCheck()` gives ≥ 6.5; the dress meets the same §8.2 checks. |
| P8 | `cams.ts` spots stand above the terrain. |
| PE | `selftest/engine.ts`: with no city setting them, the new fields change nothing (Japan's terrain material keeps 0.45 and its bare colour; its road shader keeps asphalt, lines and kerbs; its gates keep the cantilever and sign; extras still get their first three arguments). With the Wild West's values: the terrain uniforms read 0.9 and `#e8d3ac`, the road reads `#a8835a` with no lines or kerbs, no gate steel or sign is built, and the train's extra receives the focus car's position. |

### 15.4 The runs (each package runs what applies; integration runs all)

```bash
npm run typecheck && npx vitest run && npm run check:world && npm run build
node scripts/playtest.mjs --quick                                                   # headless, --mute-audio
node scripts/measure.mjs --dist dist --out <dir> --plan docs/cities/wildwest/measure-plan.json   # draws, triangles, shots (§13.2)
GATES=1 npx tsx scripts/time-events.ts wildwest-sundown-run wildwest-first-light wildwest-prospectors-drift wildwest-beat-the-sundown wildwest-lantern-night
# headless views: ?test&quality=medium&maxdt=0.5&event=<id>
```

**`check:world`:** no errors on either route. It has no warnings, and no sight-line or budget checks (the first draft expected both): §13's budget is held by `measure.mjs`, and GAMEPLAY §11.4's rule for overheads in flight zones by P8's selftest (§15.3).

**After `time-events`,** P1 (later the integrator) replaces the targets in `events.ts`, and the drift targets per GAMEPLAY 1.1.

**The gameplay branch's tests** (GAMEPLAY 11, once it merges):
- the solid landing gaps;
- G3's respawn at about s 2,037 (leap) and 911.5 (gully);
- G1: ≥ 3 rivals glide the leap;
- R0: 20 seeded starts with no respawns;
- no wall contacts in the gallery;
- the sun in the Sundown and Gully rings.

### 15.5 Screenshots

Each package screenshots its views from LANDMARKS 17's "game test views" list, headless Playwright with `--mute-audio`, at Medium, with at most 2 browsers running at once across all lanes:

| Package | Views |
|---|---|
| P3 | 1, 2, 3, 15, and 16's night variant of 1 |
| P4 | 4, 6, 7 (the gallery's west mouth), 8, 9 and 10 |
| P5 | 11, 12, 13, 14 |
| P6 | 1, 8 and 13 again, for the ground colours; the dry lake from the Grade at 17.0 h |
| P7 | night 1 and 6; the leap at 18.86 h for the steam (the cotton comes with Tier 1b's motes) |
| P8 | R0's kicker dress from S2 (the kicker itself comes with the gameplay merge), the ranch gate at the leap from S6, the gully's gate from C3 at 6.525 h |
| PE | `japan-golden-gates` at the grid before and after (no change); the Wild West grid (the dirt road, no lines or kerbs) and the lip from S6 (red walls, the ranch gate, no cantilever) |

Compare each with `landmarks-sheet.png`, and record draws and triangles from `measure.mjs` at Medium.

---

## 16. BUILD PACKAGES

**The scope.** Tier 1, everything M3 needs, is nine packages and about **49 agent-hours, 2.0 agent-days** (at 24 agent-hours a day); the first draft's eight packages came to 55–75 hours. The integrator's merges, checks and review add about 5 hours (§17). Tier 1b is about 12.5 hours more, built after M3, and Tier 2 after that.

| Package | Lane | Tier 1 (h) | Tier 1b (h) | Tier 1b items |
|---|---|---|---|---|
| P1 Foundation | W0 | 5 | | |
| PE Engine fields | W0 | 4 | | |
| P2 Art core | W1 | 4.5 | | |
| P6 Ground and sky | W1 | 6 | | (Tier 2: the mirage, the Milky Way) |
| P3 Goldspur | W2 | 7.5 | 2 | the cattle; the High and Ultra production extras (§9.7) |
| P8 Gameplay dress | W2 | 4 | 1.5 | the handcar; the set-piece, trailer, photo and title spots (§12.5) |
| P4 Railway and mine | W3 | 7.5 | 4 | the tramway and the stamp mill (2.5); the telegraph and the idling engine (1.5) |
| P5 Gorge to finish | W3 | 6.5 | 2.5 | the finish's section house, wagons and horses; the wagon camp |
| P7 Life and light | W4 | 4 | 2.5 | the motes and the birds, then the mist (Tier 2: the bats) |
| **Total** | | **49** | **12.5** | |

**Tier 1b's order,** once M3 has passed:
1. P4's tramway and stamp mill;
2. P7's motes and birds, then the mist;
3. P3's cattle and production extras;
4. P4's telegraph and idling engine;
5. P5's finish dressing and wagon camp;
6. P8's handcar and spots.

**Tier 2** comes only after Tier 1b, or is left to the lead: the mirage, the Milky Way, the bats, and the engine changes E4, E5, E7 and E8 (§3.2).

**The lanes.** BUILD-BRIEF §5 allows at most 2 agents per workflow, with several workflows side by side, so the packages run as five lanes:

| Lane | Work | Hours |
|---|---|---|
| W0 | P1, then PE, then the integration (§17) | 5 + 4, then about 5 |
| W1 | P2, then P6 | 4.5 + 6 |
| W2 | P3 and P8 side by side | 7.5 and 4 |
| W3 | P4 and P5 side by side | 7.5 and 6.5 |
| W4 | P7 | 4 |

That is at most 7 agents at once, and at most 2 browsers at once across all of them. Every package starts at hour 0 against §4's contracts, except PE (after P1) and P6 (after P2). The last package lands at about 10.5 h (P6), so the merges and checks put M2 at about 14–15 h. The critical path is W1, then the integration.

**Milestones** (BUILD-BRIEF §5):
- **M1, drivable** (about 5 h): P1 merged. `?test&quality=medium&maxdt=0.5&autopilot=1&event=wildwest-sundown-run` reaches racing, and the autopilot finishes.
- **M2, the look** (about 15 h; day 2 at the latest): every Tier 1 package merged; §15.4 passes; the totals measured against Japan's (§13.2).
- **M3, finished** (11 December, 12 at the latest): the medal targets from `time-events`, the review screenshots, the radio and the tests, and the report to the lead. Then Tier 1b.

**How to work:**
- Each package runs in its own git worktree from the city's branch (BUILD-BRIEF §5): `git worktree add ../wt-<pkg> -b work/wildwest-<pkg>`, then `ln -s "$PWD/node_modules" ../wt-<pkg>/node_modules`. Merge P1's work in once it lands, about 5 h after the start. Never rebase or force-push; only the integrator pushes `claude/city-wildwest`.
- Touch only the files §4 gives your package. PE also edits the lines P1 marks `// PE`.
- If you need another package's work before it lands, code against §4's contracts. Put throwaway stand-ins under `src/cities/wildwest/_stub/<your package>-*.ts`, and delete them before you hand back.
- Build Tier 1 first. Start your Tier 1b items only after M3, in the order above.
- No sound in any test; every browser run is headless with `--mute-audio`.
- Report the draws and triangles you measured (`measure.mjs`): the city's share and the totals.

### P1 Foundation: data, shell and registry

| | |
|---|---|
| **Goal** | M1: the city exists and is drivable end to end: terrain, both routes, five events, radio, sky, water, audio, every stub and the measure plan. |
| **Files** | `index.ts`, `terrain.ts`, `land.ts`, `routes.ts`, `places.ts`, `events.ts`, `radio.ts` (with §7.2's six changes), `sky.ts`, `kit.ts`, `props.ts` (sizes for §8.1 and every `ww-` kind in §8.3, `wants`, `fixed` concatenating `fixed/*`), `lights.ts`, `fixed/util.ts` (with `spanCheck()`), `selftest/land.ts`, `selftest/routes.ts`, `selftest/events.ts`, `selftest/props.ts`; stubs (every `fixed/*.ts` including `fixed/plants.ts`, `placements.ts`, `scenery.ts`, `art.ts` concatenating `art/*.ts` extras, each `art/*.ts`, and the other `selftest/*.ts`, `selftest/engine.ts` included); the registry lines; `tests/cities/wildwest.test.ts`; `docs/cities/wildwest/measure-plan.json` (§13.2). It marks with `// PE` the lines where PE sets the city's engine fields (in `index.ts` and `kit.ts`) and `ROCK_MIX` (in `land.ts`). |
| **Stub `scenery.ts`** | `kinds: ['scrub']`, `minItems: 300`; `pick` returns `'scrub'` on desert ground at 5 % (D33) |
| **Stub art** | uses the engine's defaults; extras return `[]` |
| **Exposes** | §4's contracts; `ROUTES`, `ROUTE_ORDER`, the named spans; `land`; `PLACE`; `HORIZON_RIDGE`; `railDist`; `gorgeAt` |
| **Depends on** | nothing |
| **Acceptance** | typecheck; vitest (the shared tests, `tests/scenery.test.ts`, `tests/radio.test.ts` and `tests/contract.test.ts` included, and P1's rows of §15.3); `check:world` clean with the stub kit; `npm run build`; `playtest --quick`; M1's autopilot run; `time-events` gives targets (P1 replaces the placeholders); `measure.mjs` runs the plan, and P1 reports the totals |
| **Effort** | about 5 h |

### PE Engine fields

| | |
|---|---|
| **Goal** | §3.2's four Tier 1 engine changes, each an optional field or argument that changes nothing for any other city: E1 (the red rock walls), E2 (the dirt road), E3 (the ranch gate in place of the steel cantilever) and E6′ (the focus car for extras). |
| **Files** | `src/cities/types.ts` (`CityDef.terrain?`, `CityKit.road?`, `CityKit.gateFrame?`), `src/cities/artTypes.ts` (`CityExtra.update`'s optional `focus`), `src/world/terrainMesh.ts` (two uniforms, for the rock mix and the bare colour), `src/world/roadMesh.ts` (the road shader's colour, lines, kerbs, ruts and verge; skipping the gate's steel and sign), `src/game/world.ts` (the terrain uniforms from the city; `focus` passed to extras), `docs/cities/wildwest/ENGINE-CHANGES.md`, `selftest/engine.ts`; and the lines P1 marks `// PE` (the city's values, and `ROCK_MIX = 0.9` in `land.ts`, §5.3) |
| **Exposes** | the four fields. Every package works on the fallbacks until PE lands. |
| **Depends on** | P1. It touches none of the gameplay files BUILD-BRIEF §3 forbids. |
| **Acceptance** | PE's row of §15.3; `npx vitest run` and `npm run check:world` pass for every city; `measure.mjs`'s `japan-golden-gates` grid gives the same draws and triangles before and after, and the screenshots match by eye; PE's views of §15.5; `ENGINE-CHANGES.md` names each file, what was added and why |
| **Effort** | about 4 h |

### P2 Art core: geometry, atlas layout, materials, zones

| | |
|---|---|
| **Goal** | Every art package can build merged, atlas-textured, LOD-switched zones from the first hour. |
| **Files** | `art/geo.ts` (port `lm/geo.ts`: box, cyl, beam, rod, gable, roofSheets, lathe, extrude, wheel, discWheel, sag, hash3, vnoise, fbm3), `art/atlas.ts` (§9.1: the cell table, `cellRect`, lazy `atlasTexture()` painting flat base colours, `wwMaterials(preset)` with `aTile`/`aGlow`/`uLights` and the cut-out variant), `art/model.ts`, `art/zone.ts`, `art/defer.ts`, `selftest/art.ts` |
| **Exposes** | §4's art contracts |
| **Depends on** | nothing (three.js and the lead's branch) |
| **Acceptance** | the P2 tests of §15.3; a sample zone (a box house with a glowing window) renders in the headless game with the glow on at night and off by day, and switches LOD with no pop beyond the 10 % hysteresis |
| **Effort** | about 4.5 h |

### P3 Goldspur: the town, the atlas painting and the small props

| | |
|---|---|
| **Goal** | The first frame and the title: Main Street, the depot and water tower, the west edge, the church and Boot Hill, with lamps, horses and props. |
| **Files** | `art/atlasPaint.ts` (all 79 cells per LANDMARKS 11, D21's R15, F22's emblem, D35), `art/town.ts` (Town-Main, Town-North, West, Church; the cattle in Tier 1b), `art/props.ts` (`buildProps` for §8.1's kinds; `ww-*` draw nothing), `fixed/town.ts` (footprints; the bunting poles with `spanCheck()`; `lamps()` for Main Street and Church Corner; `lights()`), `selftest/town.ts` |
| **Exposes** | `extras()` for the town; `fixed()`, `lights()`; the painted atlas |
| **Depends on** | P1 (places, props), P2 (art core) |
| **Acceptance** | views 1, 2, 3, 15 and night 1 (§15.5); `check:world` clean on both routes; Town-Main ≤ 28k / 9.5k triangles; the grid view on Medium ≤ 8 (+1) city architecture draws; the atlas paints in ≤ 60 ms with no canvas at import; no letters on any sign (D35) |
| **Tier 1b** | the cattle and the High and Ultra production extras (§9.7): about 2 h |
| **Effort** | about 7.5 h |

### P4 The railway and the mine

| | |
|---|---|
| **Goal** | The train that races the field, both trestles, the mine yard and the gallery. |
| **Files** | `art/rail.ts` (track chunks, the Washout Trestle zone, the Sundown Trestle zone, the Mail with its driver and `mailState()`; in Tier 1b the telegraph, and the idling engine merged into the depot's track chunk; the water stop's tank stays P5), `art/mine.ts` (the Mine zone with both portals, the gallery §9.5; in Tier 1b the stamp mill and the tramway with its buckets), `fixed/rail.ts`, `fixed/mine.ts` (footprints; the Washout's piers as plain footprints with `spanCheck()`, and the tramway's towers once it is built; the portal and 52 set arches; `lamps()` for the mine yard and the gallery; `lights()`), `selftest/rail.ts`, `selftest/mine.ts` |
| **Exposes** | `extras()` for both areas; `mailState()`; `fixed()`, `lights()` |
| **Depends on** | P1, P2; PE's E6′ for the focus car (the camera's position stands in until it lands) |
| **Acceptance** | views 4, 6, 7, 8, 9 and 10; P4's rows of §15.3; §9.6's beats in a run of the AI pilot (`critic/train.ts`'s method): the coaches over the road as the focus car passes s 870, the locomotive 30–75 m ahead through the glide and inside the 16:9 frame for at least 6.5 s of it, and within 40 m of its target at s 2,484; `check:world` clean; Mine ≤ 7.2k / 4k, Tunnel ≤ 3.9k, Sundown Trestle 7,204 / 4,020, Mail 5,588 / 3,188 triangles |
| **Tier 1b** | the tramway and the stamp mill (about 2.5 h); the telegraph and the idling engine (about 1.5 h) |
| **Effort** | about 7.5 h |

### P5 The gorge, the west bench, the Grade and the Flats

| | |
|---|---|
| **Goal** | The postcard: the Narrows truss, Sundown Arch, the rims' rope lines, the Grade, the Flats and the finish. |
| **Files** | `art/gorge.ts` (the Gorge, West bench, Grade, Flats and Finish zones; the water stop; in Tier 1b the finish's section house, wagons and horses, and the wagon camp), `fixed/gorge.ts`, `fixed/flats.ts` (footprints; the 15 truss panel arches; the arch's legs with `spanCheck()`; `lamps()` for the finish, on plain poles until Tier 1b's wagons; `lights()` for the finish lamps, and for the campfire once the wagon camp is built), `selftest/gorge.ts` |
| **Exposes** | `extras()`, `fixed()`, `lights()` |
| **Depends on** | P1, P2 |
| **Acceptance** | views 11–14; from the lip at 18.862 h the sun stands inside the arch's opening (0.88° north of its middle, disc whole for cars up to 5.4 m right of the centre line); `check:world` clean (the truss's panel points as arches behind the `wood` zone at s 2,210–2,312; the arch's legs as plain footprints); the arch 3,456 / 1,008 / 288 triangles |
| **Tier 1b** | the finish's section house, wagons and horses, and the wagon camp: about 2.5 h |
| **Effort** | about 6.5 h |

### P6 Ground and sky: scenery, cacti, river, ring, skirts, postcard

| | |
|---|---|
| **Goal** | The land reads as red-rock desert in every direction. |
| **Files** | `scenery.ts` (the full SceneryKit, §10, with `minItems: 300`; the road-distance grid), `art/plants.ts` (`sceneryGeometry`, `sceneryColour`, `saguaro()`, hero cacti), `art/ground.ts` (river, ring, skirts; in Tier 2 the mirage and the Milky Way), `art/postcard.ts` (the mesas' silhouette for `mesas`; false fronts and the water tower for `goldspur`), `selftest/scenery.ts`, `selftest/ground.ts` |
| **Also owns** | `fixed/plants.ts`: the hero cacti's footprints (P1 writes its stub, so no other package's file is edited) |
| **Exposes** | `kit.scenery`; `extras()`; `saguaro()` |
| **Depends on** | P1 (land, routes, `railDist`), P2 (geo only); PE for the E1 screenshot |
| **Acceptance** | Medium scenery calls ≤ 33 at p95 and ≤ 22k triangles (ATMOSPHERE's `atmo/scatter.ts` method, or `measure.mjs`); both routes above `minItems`; `check:world` clean; views of §15.5; the walls at Prospector's Bends read red, not rose, with E1 (a screenshot with and without it) |
| **Tier 2** | the mirage and the Milky Way |
| **Effort** | about 6 h |

### P7 Life and light: particles, halos, then birds and mist

| | |
|---|---|
| **Goal** | Movement and night: steam, dust devils, tumbleweeds and lamp halos. |
| **Files** | `art/life.ts` (§11.5–11.10), `selftest/life.ts` |
| **Exposes** | `extras()` |
| **Depends on** | P1 (`cityLights`, places, routes), P2 (geo); reads `mailState()` from P4 through `art/rail.ts` (stub it until P4 lands); PE's E6′ for the tumbleweeds' hits |
| **Acceptance** | Medium draws ≤ 3 in any view in Tier 1 (puffs, tumbleweeds, halos), ≤ 5 with Tier 1b's motes and birds, +1 mist at dawn; nothing per frame but uniforms and ≤ 32 tumbleweed matrices; Low drops the devils and the halos; the night views; nothing visible from the halos by day (`lights` < 0.05) |
| **Tier 1b** | the motes and the birds, then the mist: about 2.5 h (the bats are Tier 2) |
| **Effort** | about 4 h |

### P8 Gameplay dress and cameras

| | |
|---|---|
| **Goal** | Ramps, rings and crowds ride on the routes; the kickers and gates are dressed; the capture spots are recorded. |
| **Files** | `placements.ts` (§12.1, typed with the engine's own types), `fixed/gameplay.ts` (the ranch gates as arches or plain posts by §8.4's rule, dress footprints ≥ 4.5 m out, the kicker lanterns and `lamps()` for the gully run-up; `lights()`), `art/gameplay.ts` (the ranch gates in both of §12.2's positions, chosen by `kit.gateFrame`; M1–M4 and M6 dress; crowd figures), `cams.ts` (S1–S14 and C1–C5), `selftest/gameplay.ts` |
| **Exposes** | `PLACEMENTS`, `CAMS`, `extras()`, `fixed()`, `lights()` |
| **Depends on** | P1, P2; the engine's own `validateRamps`, `validateRings` and `rampFlightZones` (`src/world/placements.ts`, read only: no copy); PE's E3 for the gates' position |
| **Acceptance** | P8's rows of §15.3 (the shared contract test runs the validators too); `npx tsx scripts/ramp-spots.ts <route>` lists a spot around each kicker's lip (the critic's run: 316 in 244–556, 922 in 840–942 and 2,960 in 2,908–3,034; on the loop 280 in 208–324 and 610 in 532–668); the ranch gates pass the arch rule and, without E3, clear the cantilever (screenshot); ≤ 2 draws; figure counts as §12.4; no letters on the gate boards (D35) |
| **Tier 1b** | the handcar; the set-piece, trailer, photo and title spots (§12.5): about 1.5 h |
| **Effort** | about 4 h |

---

## 17. Integration order

The integrator (lane W0, after P1 and PE) merges each package into `claude/city-wildwest` with a plain merge as it lands, and never rebases (BUILD-BRIEF §5). When several are waiting, this is the order; nobody waits for a late one:

1. **P1, Foundation** (M1). Every package merges it in.
2. **P2, Art core.** Separate files from P1's.
3. **PE, Engine fields.** Early, so every later screenshot shows the dirt road, the red walls and the ranch gate.
4. **P6, Ground and sky.** The scenery kit changes every view, so it settles before the architecture is judged.
5. **P3, Goldspur.** It brings the painted atlas, which every zone's final look needs.
6. **P4, Railway and mine.**
7. **P5, Gorge to finish.**
8. **P8, Gameplay dress.** The kicker dress and the gates are judged against the finished land.
9. **P7, Life and light.** Last, because it reads `cityLights` and `mailState()` from all the others.

**Between merges,** run the whole of §15.4 at least after steps 4, 7 and 9.

**Merge conflicts** should be limited to the stubs, which are replaced, not merged, and to PE's marked lines.

**The lead's branch:** merge it in at the start of each milestone and whenever the lead says the base moved (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`).

**Then the integrator:**
1. Re-runs `time-events` and fixes the targets.
2. Runs `measure.mjs` with the plan, at all four presets at the grid and at Medium for the rest, and checks §13.
3. Takes the review screenshots (the grid, the lip, mid-glide and the finish; BUILD-BRIEF §5), compares them with `landmarks-sheet.png`, and fixes what looks wrong.
4. Commits up to 8 JPEGs to `docs/cities/wildwest/shots/`, and reports to the lead at M1, M2 and M3 (BUILD-BRIEF §7).
5. After M3, builds Tier 1b in §16's order while time allows.

**The project lead** (outside this city's packages):
- reviews `ENGINE-CHANGES.md`, and keeps E1–E3 and E6′ or takes one out (each has its fallback, §3.2);
- merges the gameplay branch, which brings the kickers, rings and flights, and renames `wingFull_wildwest-*` to `gateAhead_wildwest-*` along with Japan's (§7.2);
- runs GAMEPLAY 11's tests (§15.4).

**The timeline** (at most seven agents, starting together):

| Hours | Work |
|---|---|
| 0–5 | P1 (M1 at about 5 h) and P2; P3, P4, P5, P7 and P8 build geometry, kits and data against §4's contracts |
| 5–11 | PE; P6 after P2; the others wire in, test, screenshot and land |
| 11–15 | merges in the order above, and the full checks (M2) |
| then to 11 December | M3: targets, measurements, review and the report; then Tier 1b |

The code freeze is 16 Dec 2026.

---

## 18. Critic's notes (8 December 2026)

An adversarial review of this file against the lead's branch at ad260b6 (read only) and BUILD-BRIEF. It resumed an earlier pass that had stopped part way, kept that pass's edits where they were right, and finished the job. Every number below was re-run with the engine's own code. The scripts and their outputs are in `critic/`, next to this file; `critic/CITY.before-critic.md` is the file as it was before either pass.

### How it was checked

- **Routes** (`critic/check.ts`, `stats-lib.ts`): both routes built with the engine's `Track` from the prototypes' points (`critic/routes-real.ts`); corners, grades, gate spans and apexes, flight zones, `validateRamps`, `validateRings` and `ramp-spots`, against Japan's two routes.
- **Driving** (`critic/sim.ts`, `sim2.ts`): the real AI pilot on the real physics, gate taken and by road, on both routes and Japan's.
- **The train** (`critic/train.ts`, `washout.ts`): §9.6's driver run in a real race against the chase camera's field of view, at pilot skill 1, 0.7 and 0.5; where the railway crosses the road.
- **The shared tests' rules** (`critic/radio-keys.mjs`, `radio-keys-fixed.mjs`, `scenery-cells.ts`): every radio key, GAMEPLAY's and §7.2's, against `tests/radio.test.ts`, and the loop's scenery against `tests/scenery.test.ts`.
- **Terrain** (`critic/terrain-count.ts`, `fine-cost.mjs`): the engine's terrain builder at Medium's detail, for both routes and Japan's two.
- **Clearances** (`critic/glide-clear.ts`, `bridge.ts`, `church.ts`): every place against the glide lanes, the engine's bridge spans, and the church against the loop.
- **The sun:** `sunDirection` at the lip's hour and yaw: 3.15° up at 271.35°.

No browser was run.

### What holds

- **The read.** Red-rock strata, false fronts on boardwalks, a steam train on timber trestles, saguaros against a low sun: unlike the other nine cities, and everything on the owner's list is in Tier 1.
- **It drives with today's physics.** Grades at most 9.2 % (sprint) and 2.8 % (loop). The sprint's tightest corner, 13.6 m, is wider than Japan's sprint's 11.5 m. The AI pilot finishes the sprint in 90.6 s with a clean 6.8 s glide (102.1 s by road), and three laps of the loop in 147.0 s (170.1 s by road), with no respawns.
- **The leap.** A 230 m span with a 9.4 m apex, launched at about 121 km/h. R0's kicker is at race metre 280, inside the first race's 150–600 m. Every ramp and ring passes the engine's validators.
- **The sunset.** At the lip the sun is 3.15° up at 271.35°, inside Sundown Arch's opening.
- **IP.** Every built thing has an invented name; no brands, railroad heralds, real towns or landmarks; no guns, badges or "Wanted" posters.

### What changed

1. **The target code** (header, §3): the lead's branch at ad260b6, not `feat/japan`. `dressedSpans`, `minItems`, typed placements and `measure.mjs` already exist there.
2. **LANDMARKS P8 refused** (D1): trade words on signs are lettering.
3. **The engine changes** (D2, §3.2): E1, E2, E3 and E6′ are Tier 1, added by the city's own package PE as optional fields with inert defaults (BUILD-BRIEF §3), each recorded in `ENGINE-CHANGES.md` with its fallback. E4, E5, E7 and E8 are Tier 2.
4. **The Narrows** (D5): `dressedSpans` stops the engine's three 76 m pillar pairs under the truss.
5. **The road** (D12): E2 gains `kerbs: false`, since the road shader paints kerbs on tight corners. The road-dress ribbon is withdrawn (§11.12).
6. **The rock colour** (D13, §5.3): E1, with `ROCK_MIX` set to 0.9 in the same commit; the pre-compensation is only the fallback.
7. **The train's hook** (D17, E6′): the focus car's position, not the camera's, which TV and replay cameras would mislead. The tumbleweeds use it too.
8. **Crowds** (D23): the engine's crowds are sound only, so the city's figures don't double up.
9. **The train's driver** (§9.6). LAYOUT's driver kept the Mail 110–160 m behind the gliding car: **0 s** in frame. The retuned driver (48 m/s, +3.5 / −2.5 m/s², a new table, progress along the gate's line while gliding) keeps the locomotive 33–71 m ahead and inside the 16:9 frame for 6.7–6.8 s of the 6.8 s glide, with the coaches over the road at the Washout. Two radio lines now match it (§7.2).
10. **Radio keys** (D30, §7.2): GAMEPLAY's two `gateAhead_*` groups fail the lead's `tests/radio.test.ts`, so they're filed as `wingFull_*`, as Japan's are. 23 groups.
11. **Respect** (D34): "Boot Hill Bends! Slide it past the graveyard, and mind the church." broke BUILD-BRIEF §4. The zone is Hillside Bends, the church-bell line is gone, the bats roost in the water tower, photo spot 15 stands outside Boot Hill's fence, and the church-fence crowd stands outside the church's.
12. **No lettering** (D35): GOLDSPUR on the water tower became the spur-rowel emblem, and the gate boards' "DRIFTWING GATE" a pictogram.
13. **The scenery count** (D33): the loop's 495 items would fail `tests/scenery.test.ts`'s default of 1,000, so `minItems` is 300 and P1's stub picks at 5 %.
14. **Placements** (§6.5, §12.1): typed spreads checked by the shared contract test; P8 uses the engine's validators, not a copy. R2's kicker is `'earth'` (D36).
15. **No `startWing`** (D37), and **nothing flies yet** (§6.5): kickers, rings and free gate launches come with the gameplay merge; until then Prospector's Bends fills the wing for the leap.
16. **`check:world`** has no warnings and no sight-line or budget checks. The budget is `measure.mjs`'s, and the overhead rule in flight zones is P8's selftest (§15.3, §15.4).
17. **The budget** (§1, §13.2): relative to Japan's, as BUILD-BRIEF's 8 December update says, with the terrain comparison and a measure plan. The old absolute targets are gone.
18. **The scope** (§1, §16): Tier 1 is nine packages and about 49 agent-hours (2.0 agent-days), down from 55–75, by moving secondary art to Tier 1b (about 12.5 h) and polish to Tier 2. Five lanes of at most 2 agents; milestones M1–M3; package branches from the city's branch, merged, never rebased.
19. **Integration** (§17): the city's integrator and the project lead have separate lists; PE merges early.
20. **Tests** (§15.3–15.5): the new driver's numbers, the ranges BUILD-BRIEF §6 asks to pin, `minItems`, the radio rule, the flight-zone overheads, PE's inert defaults, and screenshots from the capture spots, since photo spots are Tier 1b.
21. **Small fixes:** the puffs skip Tier 1b sources until they are built (§11.6); capture spots are Tier 1 and the other spots Tier 1b (D24, §12.5); the routes' lengths outside FRAMEWORK §1.11's range are noted (§6.3); the signature paragraph says the ring comes with the gameplay merge (§1).

### Open risks

1. **Performance is unmeasured.** Nothing ran in a browser. The engine's base is over 200 draws and 625k triangles before the city adds anything, the sprint builds 37 % more terrain than Japan's sprint, and 60 fps on integrated graphics can't be shown in headless SwiftShader. P1's measure plan at M1 gives the first real numbers; §13.3 lists the levers.
2. **PE meets the lead's engine work.** BUILD-BRIEF's 8 December update has the lead cutting terrain triangles and the shadow pass, in files PE also touches (`terrainMesh.ts`, `world.ts`), so merges may conflict, and the lead may take a field out. Each has a fallback, but losing E2 costs the most: the road stays asphalt with white lines.
3. **Flights wait for the gameplay merge.** Until it lands, the leap needs a full wing meter from drifting, and the signature moment has no ring. Whether rivals glide long gates (G1) and commit past the road round (G2) is the gameplay owner's.
4. **The train is tuned at AI pace.** Slower drives, respawns and replays are unmeasured. At skill 1 the locomotive sits just outside the left edge of a 4:3 frame for up to 0.6 s at the lip.
5. **The effort assumes the prototype ports work as they are.** If the packages take the first draft's hours, Tier 1 is about 2.5 agent-days, and Tier 1b slips past M3. The integrator's 5 hours come on top of the 49.
6. **The routes' lengths** (1,635 m and 3,940 m) sit outside FRAMEWORK §1.11's 2.2–3.7 km. Both drive well; the lead may want the range waived.
7. **The sun line follows the leader.** The sprint's sweep is timed for the leader at the lip; a car 100 m behind sees the sun about 0.2° lower in the arch.
8. **Steam and tumbleweeds near the glide** are culled by rule (§11.6, §11.8) but untested in a browser.
9. **No look has been seen.** The red walls, the arch's framing, the lamps at night and the train in frame all come from numbers and prototypes; the M1 and M2 screenshots are their first test.
