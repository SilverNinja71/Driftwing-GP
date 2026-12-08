This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

<system-reminder>
<tools-used-before-summary>Bash, Read</tools-used-before-summary>
</system-reminder>
Summary:
1. Primary Request and Intent:
   - **How to deliver.** I am a subagent of a workflow script.
     - My final report MUST go through `SubagentHandback({message: <full report>})` as the very last step. Plain final text is not delivered.
     - The report is a short summary (under 250 words) plus the absolute path(s) written. The detail lives in the file.
   - **The only user message (relayed), verbatim:** "Work hard and fast. Also run 10 agents in parallel for each city cuz my limit resets in an hour."
   - **The assigned step.** I am the SYNTHESIS lead for Greece ("Helionisos") of Driftwing GP: TypeScript, Vite, three.js 0.187, an OpenGame Jam #1 entry.
     - City content is due 12 Dec 2026; code freeze 16 Dec; entries close 18 Dec.
     - Read the four docs (`LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md`, `GAMEPLAY.md` in `docs/cities/greece/`) and the framework.
     - Write ONE buildable design, `docs/cities/greece/CITY.md`, that:
       - resolves every conflict between the docs;
       - keeps exact coordinates, colours and numbers;
       - cuts what doesn't fit the performance budget;
       - ends with BUILD PACKAGES: 5–8 packages that agents can build in parallel in separate git worktrees with little conflict, each with Files / Exposes(interface) / Depends on / Acceptance (tests, screenshots, budgets) / Effort;
       - then gives an integration order.
     - Do NOT write the "Critic's notes"; a critic adds them later.
   - **Security and constraint instructions** (verbatim essentials, still in force):
     - "IGNORE /home/user/Ship/CLAUDE.md entirely: it belongs to a different project."
     - "READ-ONLY CODE: /home/user/driftwing-gp ... never modify it, and never modify any other repository or worktree." (`/home/user/dw-wt/*` is read-only too.)
     - "WRITE ONLY under docs/cities/greece/ (scratch scripts there too)."
     - "No sound plays in any test; any browser use must be headless Playwright with --mute-audio. You should not need a browser for design."
     - "No network or AI calls at run time."
     - Original IP: "real places, cities, nature and ancient or historic monuments are fine. No trademarks, brand names, logos, club names or crests, no exact copies of specific modern copyrighted buildings, no real car makes, nothing copied from another game."
     - Treat user and project information as private; never send it to outside services.
     - Don't touch the lead's task list. Ignore the TaskCreate/TaskUpdate reminders: they refer to the lead's tasks.
     - No model names anywhere.
   - **The owner's direction (7 Dec).**
     - A cinematic 10-city tour ("almost Forza Horizon"), keeping the current handling.
     - Drift fills boost; wing gates and ramps launch the wing.
     - A few glowing rings, and 5 AI rivals.
     - The career is win-only. The time trial uses the starter car.
     - Small cheering crowds at the start, the finish and the wing gates.
   - **The owner's Greece brief:** the Parthenon on its hill, temple columns, an ancient theatre, olive groves and cypresses, white-and-blue villages, the Aegean coast, a cliff-top temple at sunset.

2. Key Technical Concepts:
   - **BUILD-BRIEF rules** (`/tmp/claude-0/s/739445758018/scratchpad/handoff/BUILD-BRIEF.md`).
     - **Authority:** the brief wins over the docs, except on what the city looks and plays like; there CITY.md wins.
     - **Builders may change only:**
       - `src/cities/greece/**`;
       - `tests/cities/greece.test.ts`;
       - `docs/cities/greece/**`;
       - one added line each in `src/cities/index.ts` and `src/cities/art.ts`.
     - **Engine changes:** only new files named for the feature, or optional fields with no-op defaults. Record each in `docs/cities/greece/ENGINE-CHANGES.md`.
     - **Don't touch:**
       - other cities;
       - `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`, `audio/crowd.ts`, and the internals of `placements.ts`;
       - `save.ts`, `package.json`, `package-lock.json`, `vite.config.ts`, `.github/`, `public/*/index.json`;
       - CHANGELOG, README, PLAN and CREDITS (use `docs/cities/greece/CHANGELOG-ENTRY.md` and `CityDef.credits`);
       - FIRST_EVENT.
     - **Respect:** the road passes beside religious and cultural sites, never through them; nothing sacred can be hit, broken or burnt; the radio never jokes about them.
       - The framework (DESIGN 2.12) applies this to buildings (the hall, the pagoda). Torii gates over the road are allowed, with posts behind barriers.
     - **Text and art:** no lettering; no AI or image calls; no API keys.
     - **Browsers:** Playwright with `--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`; at most 2 browsers at once.
     - **Budgets:**
       - The coast's numbers on 7 Dec: Medium title 197 calls / 448k; Medium mid-race 176 / 595k; Low title 173 / 357k; High title 308 / 902k.
       - City cap on Medium: about 200 calls and about 625k triangles, at the grid and mid-race with a full field.
       - One merged mesh per landmark, InstancedMesh for repeats, at most 6 scenery kinds.
       - No new post effects, no per-frame allocations.
       - Drive must reach racing within 15 s.
       - First playable frame under 40 MB; whole build under 150 MB.
     - **Route data:**
       - 1–2 ramps per route and 0–2 rings;
       - the city's first race has a ramp 250–600 m after the start;
       - every race has 5 rivals and every car class;
       - at least one wing gate, and crowds at set pieces;
       - ids start with `greece-`; radio scopes end in `_greece`.
     - **Working setup:**
       - Worktrees: `git worktree add ../wt-<pkg> -b work/greece-<pkg>` plus a `node_modules` symlink.
       - A workflow runs at most 2 agents; several workflows can run side by side.
     - **Milestones:**
       - M1, drivable (4–6 h): `?test&quality=medium&maxdt=0.5&autopilot=1&event=<first>` reaches racing and the autopilot finishes.
       - M2, the look (day 2).
       - M3, finished (11 Dec, 12 Dec at the latest).
     - **Checks:** `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build`, `node scripts/playtest.mjs --quick`, `node scripts/measure.mjs --dist dist --out <dir> --plan <plan.json>`, and `npx tsx scripts/map.ts <route>`.
     - **Tests:** the city test pins ranges, including "steepest grade (≤ 10 %)". `tests/cities.test.ts` must pass.
     - **Screenshots:** up to 8 JPEGs in `docs/cities/greece/shots/`.
     - **Reports:** to session `session_01CBgdaSkC8uXnkAr5dqtRXZ`.
     - **Git:** push only `claude/city-greece`; merge `claude/cool-knuth-tk6bhd`; never rebase.
   - **Framework types** (`/home/user/dw-wt/japan`):
     - `GroundSample {r, g, b (linear), veg, rock, tone (0 pale, 1 granite)}`; `Land.ground(x, z, h, ny, roadDist, theme, out)`.
     - `SceneryKit {kinds ≤ 6, radius, shadowless, bands, pick(biome, x, z, h, slope, r), scale(kind, v, far), drop(kind, scale, slope, biome)}`.
       - The engine's `placeScenery` applies density (`keep > density → skip`) BEFORE `pick`, so `pick` can't see the preset.
       - The bands measure distance from the centre-line samples: near 0–150 m in 6.5 m cells, far 150–720 m in 14 m cells.
     - `FixedProp {kind, x, z, y?, rot, variant?, scale?, radius?, height?, water?, arch?: {half, clear, post}, underGlide?}`.
     - `PropKit {sizes: Record<kind, {radius, height}>, wants(track), fixed?(track), brands?}`.
     - `CityKit {scenery, props, barriers?: Partial<Record<BarrierKind, {colour, cap?}>>, snowPoles?}`.
     - `CityAudio {place(route), beds(route): {coast, forest}}`.
     - `Championship {id, name, blurb, classes, unlock, events, bonus}`.
     - `CityDef {id, name, place, tagline, land, routes, routeOrder, events, championships, firstEvent, radio, sky, water, backdrop?, kit, audio, credits}`.
     - `CitySky {keys: KeyTint[], fogScale?}`; `CityWater {colour, wind, calm}`.
     - `CityArt {sceneryGeometry(kind, lod), sceneryColour?(kind, t, out), buildProps(items, shadows): PropsBuild, extras(track, ctx)}`.
     - `ExtrasContext {shadows, preset: QualityPreset, renderer}`; `CityExtra {object, update?(time, atm, camera), setShadows?, dispose, bands?}`.
     - `Atmosphere` has `hour`, `sunDir`, `moonDir`, the colours, `fogDensity`, `lights`, `visibility`, `cloudCover`, `wetness` and others.
     - `QualityPreset {name, shadowMap, shadowExtent, scenery, sceneryDistance, far, particles, ...}`:

       | Preset | scenery | sceneryDistance | far | shadow map / extent |
       |---|---|---|---|---|
       | Low | 0.45 | 380 | 2600 | 1024 / 45 |
       | Medium | 0.75 | 650 | 3.6 km | 2048 / 60 |

     - `RouteDef` fields:
       - `closure?` applies only to open routes' run-off ends;
       - `startWing?`; `wingGates[].minSpeed?` (default 24 m/s);
       - `barrierZones: [{from, to, kind}]`;
       - `driftZones: [{from, to, name}]`;
       - `runoff: {stopAt, barrier, legs: [{len, curv, grade}]}`.
     - Japan's events format: `{ id, name, type, route, laps, sweep: { from, to, weather, sunYaw, baseCloud }, classes: ALL, rivals, pace?, targets: [0,0,0,ms] for races / 4 values for sunset, reward, deadline?, blurb }`. Japan's championship has `unlock: 0`, `bonus: 15000`.
   - **check-world rules** (read in full):
     - plain props: brute-force gap to the corridor (halfW + shoulder 2.6) and to glide lines (`off − GLIDE_HALF_WIDTH − r`) ≥ 4;
     - tall props (> 10 m, not arches): `glideGap(extra 16) ≥ 4`, so off ≥ 28.6 + r with GHW 8.6;
     - `underGlide`: road gap ≥ 4, and the top ≥ 10 m below the line within the band;
     - arches:
       - posts at ±half along (cos rot, −sin rot), with `roadGap(post, wall 0.4) ≥ 2.5`;
       - no `'none'` barrier at the nearest sample;
       - `fly ≥ 8.6`;
       - beam `y + clear − highest centre-line sample` (within ±half across and ±2 along) ≥ 6.5, and ≥ 4 over flights;
     - water: nothing wet unless `water: true`.
     - placeProps silently drops plain FixedProps with clearance < 4.5, so design for ≥ 5.0.
     - Rule: arch rot = road heading + π.
   - **Contract:** GLIDE_HALF_WIDTH becomes 8.6. Ramp flight zones run from s − 15 to s + 105.
   - **Measured scenery** (`atmo/scatter-cut.ts`; Medium figures are p95, max in brackets):

     | Variant | Helios | Akropolis |
     |---|---|---|
     | Base | 65 (74) draws / 270k (286k) | 86 (90) / 293k (326k) |
     | Far band trees only + bush/rock ×0.7 + agave ×0.5 + olive LOD0 216 tris + rocks only in rock/caldera/scrub | 55 (66) / 167k (179k) | 77 (80) / 204k (230k) |
     | … plus no bush beyond 60 m | 51 (61) / 162k | 71 (80) / 186k (216k) |

     - The chosen variant on the other presets: Low Helios 33/73k, Akropolis 41/82k; High 73/236k and 97/311k; Ultra 77/251k and 100/356k.
     - Akropolis draws are structural (tree kinds × cells).
   - **Landmark triangle counts** (`lm/count.ts`, LOD0/LOD1):

     | Item | LOD0 / LOD1 |
     |---|---|
     | Parthenon | 14034 / 3594 |
     | Temple of Helios | 4732 / 1434 |
     | Propylaia | 3812 / 1164 |
     | Nike | 2854 / 678 |
     | Maiden temple | 7746 / 2210 |
     | Theatre cavea | 3344 / 720 |
     | Stage ruin | 1802 / 714 |
     | Stoa | 5526 / 1386 |
     | Balcony church | 542 / 230 |
     | Bell tower | 434 / 194 |
     | Chapel | 392 / 176 |
     | Mill tower | 68 / 24 |
     | Mill wheel | 264 / 168 |
     | Kamara | 534 / 110 |
     | Kaiki | 98 / 50 |
     | Houses (cube, stack, vault, cave, neo) | 42, 84, 82, 82, 50 |
     | Doric column | 172 / 42 |
     | Ionic column | 342 / 70 |
     | Maiden | 468 / 180 |
     | Dome r5 | 322 / 122 |
     | SITE Akropolis | 29066 / 7876 |
     | SITE Theatre + stage + stoa | 10672 / 2820 |
     | SITE Cape | 4732 / 1434 |

     - `lm/kit.ts` builders: `hash`, `T`/`RY`/`RZ`/`RX`/`mul`, `PAL`, `marble`, `box`, `flutedShaft`, `doricColumn`, `ionicColumn`, `maiden`, `pedimentPart`, `pediment`, `peristyle`, `doricTemple`, `parthenonSpec`, `heliosSpec`, `propylaia(acc, m, clear=21, rise=1.8, lod)`, `pictureHall`, `nikeBastion`, `maidenTemple`, `theatre`, `stageRuin`, `stoa`, `house`, `dome`, `balconyChurch`, `bellTower`, `chapel`, `millTower`, `millWheel`, `kamara(acc, m, span=18.5, rise=9.5, along=24, lod)`, `kaiki`. They use an `Acc` accumulator with vertex colours.
   - **Fog and sea ring facts** (ATMOSPHERE §5.3–5.4):
     - The fog floor fallback per preset: 0.00052 Low, 0.00038 Medium, 0.00032 High, 0.00026 Ultra.
     - The ring:
       - 360 quads (720 tris) at radius 0.94·far, centred on the camera, renderOrder −8, depth test on, depth write off, no scene fog;
       - a live crest table: 360 bearings × {crest, base, dist} from a 128 m grid of naturalHeight within 6 km (about 50 KB, about 55 ms at load), recast every 0.5 s (about 0.2 ms);
       - a sea band with a glitter streak `sunColor·sunI·0.35·exp(−(Δaz/0.035)²)·smoothstep(−0.02, 0.03, sunDir.y)`;
       - island land colour `#3a3430`, using the scene's fog.
     - The water-plane fade in water.ts is an engine change. Without it there is a faint seam.

3. Files and Code Sections:
   - **Read** (read-only), this segment:
     - `check-world.ts` (full);
     - `src/cities/types.ts` (lines 13–200);
     - `src/cities/artTypes.ts`;
     - `src/render/tod.ts` (the Atmosphere type);
     - `src/render/quality.ts`;
     - `src/cities/japan/land.ts` (`ground()`), `japan/events.ts`, `japan/index.ts` (greps);
     - `src/world/track.ts` (lines 58–70: `closure` and `runoff`);
     - `src/world/sceneryLayout.ts` (density greps);
     - BUILD-BRIEF lines 1–175;
     - `scratchpad/japan/DESIGN.md` §2.12;
     - the docs' sections listed in the analysis;
     - `tools/greece-region.ts` exports;
     - `tools/greece-routes.ts` zone syntax.
   - **Prototype route syntax** (`tools/greece-routes.ts`):

     ```ts
     barrierZones: [{ from: 700, to: 880, kind: 'none' }, { from: 1700, to: 2100, kind: 'wood' }, { from: 2272, to: 2412, kind: 'none' }],
     sideBarriers: [{ from: 700, to: 880, side: 'left', kind: 'none' }, { from: 700, to: 880, side: 'right', kind: 'stone' }, { from: 2272, to: 2412, side: 'left', kind: 'none' }, { from: 2272, to: 2412, side: 'right', kind: 'stone' }],
     driftZones: [{ from: 290, to: 370, name: 'Agora corner' }, { from: 1100, to: 1500, name: 'The Skala' }, { from: 2680, to: 3040, name: 'Round the cove' }],
     runoff: { stopAt: 190, barrier: 'stone', legs: [{ len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 }, { len: 70, curv: 4, grade: -0.04 }] },
     // Akropolis: barrierZones: [{ from: 560, to: 700, kind: 'stone' }], driftZones: [{220,330,'Agora corner'},{560,700,'Propylaia bends'},{960,1110,'Lion Arches'},{1420,1760,'Lykeion sweep'}]
     ```

     - Helios: id `greece-helios`, area 'Helionisos: caldera rim', theme `'cliff'`, closed false, width 13, barrier stone, checkpointSpacing 320, minY 3, wingGates `[{ launch: [-1540, -340], land: [-1765, -340] }]`.
     - Akropolis: theme `'city'`, closed true, checkpointSpacing 280, wingGates `[{ launch: [188, -22], land: [414, -11] }]`.
   - **`tools/greece-region.ts` exports:** `SEA_LEVEL`, `COAST`, `COAST_DENSE`, `coast`, `rimHeight`, `plateauEdgeX = (z) => -560 - 0.12*(z+220)`, `VALLEY`, `interior`, `SKALA`, `SKALA_BENCHES`, `ROCK {x 40, z 40, a 170, b 86, top 57, rot -0.06}`, `rockHeight`, `PROPYLAIA_RAMP`, `PLATFORMS` (currently `{x 62, z 44, r 48, y 57.5, blend 24}` and `{x -1960, z -258, r 30, y 66, blend 30}`), `THEATRE {x 18, z 206, orchR 12, caveaR 62, y 19, rake 0.43, spread 2.2}`, `ISLETS`, `naturalHeight`, `biomeAt`.
   - **Written (scratch, allowed folder):**
     - `docs/cities/greece/atmo/scatter-cut.ts`: a copy of `scatter.ts` with environment switches:
       - `BR` (bush and rock weight ×), `AG` (agave ×), `OL` (olive ×);
       - `OLT` (olive LOD0 triangles);
       - `ROCKB=1` (rocks only in rock/caldera/scrub);
       - `BUSHD=<m>` (no bush beyond that distance from the road);
       - `NOFAR` (kinds kept out of the far band);
       - `PRESETS`.

       Run it with `env ... node_modules/.bin/tsx scatter-cut.ts` from `atmo/`.
     - Earlier: `city/geo.ts`, `city/lions.ts`.
   - **CITY.md has NOT been written yet.**

4. Errors and fixes:
   - `scatter-cut.ts` gave no output: its main guard was `endsWith('scatter.ts')`. Fixed with `sed -i "s/endsWith('scatter.ts')/endsWith('scatter-cut.ts')/"`.
   - No user feedback or corrections.

5. Problem Solving (every decision, to write into CITY.md):

   **Earlier decisions** (pre-compaction, still valid):

   - **Propylaia** (arch check entry; the site draws it):
     - inner column faces 13.5 m from the centre line; no lintel; the broken pediment's parts stop ≥ 13.5 m off-centre;
     - arch check FixedProp at s 672, (−85.3, y 49.6, −32.1), rot −1.7461, `arch {half 20.0, clear 15, post 6.5}` (post gap 3.71);
     - NEW: the picture hall (north, local x −18..−4) and the Nike bastion (south, 12 m across × 15 m along, centre local (−22, +21.5)) have their road-side faces 15.5 m from the centre line;
     - check entries are circles covering each footprint, each ≥ 5 m clear.
   - **Kamara:**
     - opening 25.4 m; piers 3.4 m thick (r 1.7, centres ±14.4 m);
     - vault: springing 4.2 m, semi-elliptic rise 6.8 m, crown 11.0 m, 8.6 m at the wall line;
     - arch check at s 2222, (−1100.5, y 109.9, −348.1), rot 1.6991, `{half 14.4, clear 8.6, post 1.7}`;
     - a test samples the pier faces every 2 m along s 2210–2234, each ≥ 2.5 m beyond the wall line (9.6 m).
   - **Viaduct (Akropolis s 978–1088):**
     - 12 m bays; piers 3.2 m along the road × 15 m wide at s 984.3 + 12k (k = 0..8), hiding the engine pillars at 984.3, 1008.3, 1032.3, 1056.3, 1080.3;
     - abutments at s 978.3 and 1088.3; arches about 8.8 m;
     - bays where the deck is under 4 m above the ground are solid fill with blind arches;
     - on Helios, the east site draws its own plain deck slab.
   - **Lions:** 4 FixedProps (4 m tall, r 1.5) at the Lion Terrace spots near s 910/920, lat about ±15.9 m (gap ≥ 5), facing east. Spots near the viaduct head (s 950–1016) fail.
   - **GLIDE_HALF_WIDTH 8.6:**
     - tall landmarks must stand ≥ 28.6 + r from a glide line;
     - the Lion street takes only `underGlide` walls and awnings ≤ 2 m at t 0.35–0.65;
     - no houses with off < 12.6 + r.
   - **Lion Leap band** (glide-line height above the ground, centre / minimum over ±12.6 m):

     | t | 0.15 | 0.20 | 0.25 | 0.30 | 0.35 | 0.40 | 0.45 | 0.50 | 0.55 | 0.60 | 0.65 | 0.70 | 0.75 | 0.80 | 0.85 | 0.90 |
     |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
     | centre (m) | 7.1 | 11.5 | 16.2 | 16.8 | 17.1 | 19.0 | 18.3 | 17.4 | 16.0 | 14.7 | 13.4 | 11.9 | 10.7 | 9.0 | 6.1 | 4.0 |
     | minimum (m) | 5.0 | 6.6 | 8.9 | 10.5 | 15.6 | 18.6 | 17.5 | 16.7 | 15.7 | 14.5 | 13.1 | 11.4 | 9.8 | 8.0 | 5.7 | 3.6 |

   - **Measured route positions** (s: centre (x, y, z), halfW):
     - Akropolis:
       - 672: (−85.3, 49.6, −32.1), halfW 6.79, wall line 9.79, bearing 80.0°;
       - 820: (62.2, 56.5, −21.9), halfW 6.54;
       - 946: (188.2, 56.4, −21.7), halfW 8.18;
       - 1982: (296.1, 29.9, 270.3), halfW 6.50, bearing −90.3°.
     - Helios:
       - 36: (34.0, 22.4, 267.9);
       - 470: (−302.0, 12.0, 94.1);
       - 2222: (−1100.5, 109.9, −348.1), halfW 6.60, wall line 9.60, bearing −82.6°;
       - 2296: (−1173.7); 2311: (−1189.4, 111.2, −334.4); 2326: (−1203.3);
       - 2410: (−1287.0, 110.2, −335.0);
       - 2664: (−1540.1, 94.5, −339.2);
       - 3250: (−1962.1, 67.8, −336.3).
     - Glide lines:
       - Helios: (−1540.5, 96.0, −333.1) → (−1764.2, 74.1, −339.3), apex 8.55;
       - Akropolis: (189.0, 57.9, −15.9) → (413.9, 36.0, −10.8), apex 5.00.
   - **Crowds:**
     - Helios `[{52, +1, 3}, {30, −1, 1}, {330, −1, .8}, {1150, −1, .7}, {1800, −1, .6}, {2311, −1, 1}, {2668, +1, 1.2}, {3070, −1, 1}, {3246, −1, 1.5}]`;
     - Akropolis `[{22, +1, 3}, {0, −1, 1}, {672, +1, .8}, {930, +1, 1}, {1290, +1, 1}, {2000, −1, .8}]`;
     - the theatre spots seat their figures on the lower treads (36 figures); the temple spot uses the platform paving in front of the steps.
   - **Ramps and rings:**
     - Helios ramps `[{s 470, kicker, len 14, h 1.4, stone}, {s 2410, kicker, len 16, h 1.6, stone}]`; rings `[{ramp 0, t .5}` (Quay ring at (−304.1, 20.2, 59.2)), `{gate 0, t .5}` (Icarus ring at (−1652.3, 93.6, −336.2))`]`;
     - Akropolis ramp `[{s 1982, kicker, len 14, h 1.3, planks}]`; rings `[{ramp 0, t .5}` (Agora ring at (261.1, 37.3, 270.1)), `{gate 0, t .55}` (Lion ring at (312.7, 50.7, −13.1))`]`.
     - Ramp flight zones: Quay 455–575, Stair 2395–2515, Dig 1967–2087. Nothing over 9.5–10 m within 20 m of them.
   - **Barrier zones:** Helios {700–880 none}, {1700–2100 wood}, {2272–2296 none}, {2326–2412 none}, so the parapet at 2296–2326 is stone. Akropolis {560–700 stone}.
     - Fallback without R1: 'none' hides the rails but the walls still collide. R1 is not built without R2 (race.ts is off-limits).
   - **`closure {style 'gate', extras ['blocks']}`:** Helios only (it applies only to open routes).
   - **Placement data:** if RouteDef has `ramps` when building starts (git grep `ramps?:`), put ramps, rings and crowds on the RouteDef; otherwise keep them in `PLANNED.placements` until the contract merges.
   - **PLANNED export:**
     - sideBarriers;
     - setPieces: Helios 470 low, 1154 crane, 2222 tunnel, 2664 glide; Akropolis 672 tunnel, 946 glide, 1030 low, 1982 crane;
     - lampZones: Helios 36–880/26 both, 880–1690/32 both, 2100–2412/20 right; Akropolis 0–560/26 both, 560–930/22 right, 946–1300/24 both, 1780–2239/26 both;
     - dressedSpans: Akropolis 978–1088;
     - the cameras (sun window at 50 m, glide sun lock, far rim (−1790, 75, −318), slot floor (−1650, 2.5, −260)).
   - **Barrier colours:** stone `{colour '#d8c8ad', cap '#ede8dd'}`, wood `{colour '#6b4a30'}`.
   - **Terrain:**
     - `PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 }`;
     - `DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 }` (height min(h, 28) inside, blended over 3 m; north edge z 284);
     - FINE: LAYOUT's 4 chunks plus the dig chunk [260, 270, 340, 330];
     - biomes add village and plateau (ATMOSPHERE code);
     - trees: town .12, village .05, caldera 0, olive .6, scrub .3, plateau .15, beach .04, rock .15.
   - **ground() order:**
     1. Under the sea (h < −0.3): mix(#62c6bd, #16456a, smoothstep(0.5, 20, depth)). This replaces the `bed` request.
     2. Black sand: h in [−0.3, 2.2), ny > 0.6, x < −470, z < −150: mix(#2a2624, #3b3633, smoothstep(0.1, 1.6, h)).
     3. Beach: #d9c9a3.
     4. Biome base/alt/mix/veg (ATMOSPHERE §2.2 table).
     5. Steep ground: rock = smoothstep of 1 − ny over 0.25–0.45. Caldera bands (ATMOSPHERE §2.3 formula, saturation ×1.6 as the fallback) only in the caldera biome or west of x −430; the Rock's faces get limestone #c4b393. Tone 0 on limestone, pumice and caldera; about 0.35 on ash and scrub.
   - **Water:** `{colour '#0b4f7d', wind 0.42, calm 0.16}`; no backdrop.
   - **Sky:** keys from `atmo/tints.ts` (GREECE vs SHARED → KeyTint[]); fogScale 1; `GREECE_LAMP '#ffb35c'`.
   - **Architecture:**
     - one material: MeshStandardMaterial, vertex colours, 1024² atlas (16 × 16 cells of 64 px, 4 px gutters, 56 px content), roughness 0.85;
     - shader: aCell tiling with `textureGrad`; `aGlow` windows `#FFC27A` × uLights × 2.6; `aFlood` floodlit marble = albedo × 0.45 × uLights × flood (Parthenon 1, Propylaia .65, maiden .7, theatre .3, Temple of Helios .6, bell tower .5); whitewash moon lift about 0.05;
     - with no `document` (tests), a 1×1 texture;
     - hero sites as extras with THREE.LOD (hysteresis 0.1). LOD0 distances (Medium/High/Ultra): Akropolis 180/270/360, Theatre 160/240/320, East 140/210/280, Cape 220/330/440. Low: LOD1 only, no maiden temple, no dig, stoa without its upper storey;
     - one LOD1 shadow proxy on `SCENERY_SHADOW_LAYER` 7 (none on Low);
     - check-only FixedProps (`CHECK_KINDS`) skipped by buildProps.
   - **buildProps** (Greece's own; NEW: 500 m cells, one mesh per cell, shared material, no LOD) draws:
     - houses (Kato Poli 300–380, Asprochori 190–240; 25 % with a bougainvillea spill #B8327A);
     - churches (Balcony church at dome (−1180, 111, −312); bell tower (−1240, 111, −306), 4 × 4 × 14 m; 2 more at 0.7 scale; NEW Kato Poli Byzantine church at about (−170, 322), town biome, may shift ≤ 20 m);
     - chapels (−785, 33, −362), (−445, 60, −410), cove (−1650, 80, −438);
     - mill towers at z −540, x −805 / −778 / −751 / −724 / −697;
     - the kamara; lions; cypress rows (37 + 18 + 5 + 6 + 12; re-check to ≥ 5.0 m clearance);
     - harbour furniture (fish-market stalls moved to about (−322, 60)); the lighthouse (−2110, 51, −295), 14 m;
     - lamp posts (NEW pure file `lamps.ts`, P7: about 256 posts 4.5 m beyond the corridor, short arms, glow heads drawn by the night billboards);
     - rule: `house_neo` ≤ 2 storeys (≤ 9.5 m) within 20 m of the flight zones.
   - **Extras:** mill wheels (5, 8 sails, still on Low); bobbing kaikia (12 quay + 6 old port; check entries with `water: true`, ≥ 5 m clear).
   - **Visual crowd** (P5): `round(12·size)` figures, about 40 tris each, one InstancedMesh, palette white / Aegean blue / straw / terracotta / olive, hidden beyond 250 m, shadows on High/Ultra only; cheers by proximity and time.
   - **Scenery (final):**
     - 6 kinds:

       | Kind | Tris LOD0 / LOD1 | radius | colour |
       |---|---|---|---|
       | olive (Greece's own shape) | ≤ 216 / 50 | 2.9 | |
       | cypress | 192 / 90 | .95 | |
       | pine | 356 / 50 | 5.2 | |
       | bush | 80 / 40 | 1.3 | |
       | rock | 80 / 20 | 1.6 | |
       | agave | 56 / 21 | 1.3 | |

     - port `pick` from `atmo/scatter.ts` (seeds 9011 / 7723 / 5531), with roadDist from `roadGrid.ts`;
     - verge rule < 12 m; returns null within about 13 m of either centre line;
     - far band (≥ 150 m): trees only;
     - bush and rock weights ×0.7, agave ×0.5, rocks only in rock/caldera/scrub;
     - acceptance on Medium: p95 ≤ 80 draws and ≤ 215k tris, max ≤ 85 / 235k;
     - `sceneryColour` fallback by t: bush 0–.5 #4b5d35, .5–.9 #7c8360, .9–.95 #d97a9a, .95–1 #efe7dc; rock 0–.33 #c2b49b, .33–.66 #5d4438, .66–1 #7d746b.
   - **Cut order** (if over budget):
     1. no bush beyond 60 m (measured);
     2. motes and fauna off on Medium;
     3. buildProps cells 800 m;
     4. lamps only in the towns;
     5. cypress only in rows and town;
     6. LOD0 distances −25 %.
   - **Budget estimate (Medium):**
     - Akropolis worst: about 175–190 calls, about 560–600k;
     - Helios: about 160–170, about 520–560k;
     - Greek content: scenery plus sites ≤ 4 (+2 shadow), buildProps ≤ 8 (+3), extras about 8;
     - other presets: Low ≤ coast Low +5 % tris, High ≤ coast High +10 %.
   - **Extras budgets:**
     - sea ring 1 call / 720 tris;
     - birds Low 20 / Medium 51 / High 74 / Ultra 100;
     - motes off / about 400 / about 600 / about 800;
     - fauna 21 animals (6.3k tris), off on Low;
     - mist 6 quads 220 × 50 m at y 8–22 in x −1700..−350, z −230..200 (dawn only, off on Low);
     - night billboards ≤ 350 quads; lighthouse flash every 5 s.
   - **Audio:** Helios place 'coast', beds {coast .45, forest .35}; Akropolis 'harbour', {coast .25, forest .45}.
   - **Events** (Caldera Cup `greece-cup`, unlock 0, bonus 15,000, classes ALL; event 1 = `greece-skala-dawn`, with the Quay Steps at race 434 m; FIRST_EVENT untouched):

     | # | id, name | type, route, laps | sweep (h) | weather | sunYaw | rivals | reward |
     |---|---|---|---|---|---|---|---|
     | 1 | `greece-skala-dawn` "Skala at Dawn" | sprint, helios, 1 | 5.55→6.75 | CALDERA_MIST | 0.25 | nyx, dario, celeste, pia, mags | 4,000 |
     | 2 | `greece-akropolis-ring` "Akropolis Ring" | circuit, akropolis, 2 | 10.0→10.9 | AEGEAN_HAZE | 0 | mags, nyx, dario, celeste, rook | 5,000 |
     | 3 | `greece-noon-drift` "White Noon Drift" | drift, akropolis, 2 | 12.0→12.4 | AEGEAN_HAZE | 0 | none | 4,500 |
     | 4 | `greece-parthenon-sunset` "Parthenon Sunset" | sunset, akropolis, 2 | 17.7→18.489 (deadline) | clear(0.15) | 0.841 | none | 7,000 |
     | 5 | `greece-helios-run` "Helios Run" | sprint, helios, 1 | 18.68→19.08 | clear(0.15) | −0.156 | celeste, mags, nyx, dario, rook | 12,000 |

     - baseCloud follows the weather (mist .3, haze .1, clear .15).
     - Weather keys:
       - CALDERA_MIST: t0 wet .15 cloud .3 fog .75; t.6 wet .05 cloud .2 fog .3; t1 wet 0 cloud .15 fog .08;
       - AEGEAN_HAZE: cloud .1, fog .05 at t 0 and t 1.
     - Targets:
       - races `[0, 0, 0, ms]`: Helios 81000, Akropolis 106700 (provisional; P8 times them);
       - drift [6500, 13000, 21000, 34000];
       - sunset [133400, 120000, 111000, 103500].
     - Event 4 test: the sun within 0.3° of the cornice (62, 75.3, 76) seen from (296.1, 32.2, 270.3) at the deadline.
     - Blurbs from GAMEPLAY; event 1's: "First light on Helionisos. The bay is full of mist: climb out of it up the Skala and race the sunrise to the temple on the cape."
     - Cut: Akropolis by Night, Beat the Sun, ATMOSPHERE's Drift 17.55–18.15.
   - **Radio** (Tess only; only keys valid before and after the contract; contract-only keys added once merged; no `danger_`):

     | Key | id | Line |
     |---|---|---|
     | `start_greece-skala-dawn` | `tess_gr_dawn_start_1` | "The bay's full of mist. Climb out of it on the Skala and you'll have the sunrise to yourself." |
     | `start_greece-akropolis-ring` | `tess_gr_ring_start_1` | "Two laps round the Rock. Drift the Agora corner, climb through the gate, then fly the Lion Leap." |
     | `start_greece-noon-drift` (new) | `tess_gr_noon_start_1` | "No rivals today. Four drift zones a lap: every slide fills the bar." |
     | `start_greece-parthenon-sunset` | `tess_gr_sunset_start_1` | "The sun goes behind the Parthenon at the end of lap two. Be on the Dig Ramp before it does." |
     | `start_greece-helios-run` | `tess_gr_helios_start_1` | "See that speck on the cape? That's the finish. The quickest way there is through the air." |
     | `glideClean_greece-helios` | | "Straight across the cove. The temple's right there, bring it home." |
     | `glideClean_greece-akropolis` | | "Over the lions and down into the Lykeion. Lovely." |
     | `driftZone_greece-helios` (optional) | | "The Skala's all switchbacks. Slide them and fill the bar." |
     | `respawn_greece` (optional) | | "Back on the road. The sea can wait." |

   - **CityDef:** name 'Greece', place 'Helionisos', tagline 'Race the sun round a drowned volcano', routeOrder ['greece-helios', 'greece-akropolis'], credits [['Helionisos', 'Island, routes, temples, villages and sea generated in code; monuments after ancient Greek public-domain architecture']]. Route areas 'Caldera rim' and 'Kato Poli'.
   - **Respect:** the Propylaia is treated as a gateway like Japan's torii (its central passage was the procession's ramp; columns behind the stone barrier ≥ 3.7 m beyond the wall line; nothing over the road). Temples, churches and chapels are beside the road; the Balcony parapet protects the church.
   - **Deviation for the lead:** grade 13 % (pin ≤ 13.5 %; metres over 10 %: ≤ 560 on Helios, measured 542; ≤ 340 on Akropolis, measured 322). Fallback if the lead insists on 10 %: a fourth Skala leg (+ about 1 day).
   - **Requests, each with a fallback:**
     - R1 + R2 together;
     - setPieces / cameras;
     - dressedSpans;
     - lampZones pools;
     - CityDef.title;
     - water fade;
     - rockPaint, patterns, wind, fogLayer, glitter, whitecaps;
     - sceneryColour with position;
     - CityAudio.extra;
     - a race-event feed for extras;
     - gate dress and gantry slots;
     - `danger_` scope.
     - Cut: the wing-gate portal, gantry colours, the roadEnd dress, neon, house LOD districts, the ghost road.
   - **Package plan (8)** and the spec-module test pattern:
     - `src/cities/greece/spec/assert.ts` and `spec/p1.ts`…`spec/p8.ts`, each `export const SPECS: Spec[]` with `Spec = {name, run(): void | Promise<void>}`, no vitest import;
     - `tests/cities/greece.test.ts` written once by P1 (8 describes).
     - P1 owns `index.ts` fully (nobody else edits it); P1 writes the pure stubs; P2's API-freeze commit writes the art stubs.

     | Package | Files | Effort |
     |---|---|---|
     | P1 Ground, routes, checks | `index.ts`, `places.ts`, `region.ts`, `land.ts`, `routes.ts` (+PLANNED), `roadGrid.ts`, `sites.ts`, `kit.ts`, `spec/assert.ts`, `spec/p1.ts`, the test file, registry lines; stubs for `town.ts`, `harbour.ts`, `trees.ts`, `rows.ts`, `lamps.ts`, `sky.ts`, `audio.ts`, `events.ts` (placeholder `greece-skala-dawn`), `radio.ts` | 1 day |
     | P2 Look core + Akropolis | `art.ts`, `art/atlas.ts` (CELL enum), `art/material.ts`, `art/geo.ts` (Baker, ShapeFn), `art/site.ts` (makeSite, SiteSpec), `art/props.ts` (buildProps, SHAPES registry), `art/akropolis.ts` | 1.5 days |
     | P3 Ancient sites | `art/theatre.ts`, `art/east.ts` (+SHAPES.lion), `art/cape.ts` | 1.5 days |
     | P4 Villages | `town.ts`, `art/village.ts` (+mill wheels) | 1.5 days |
     | P5 Harbour and crowds | `harbour.ts`, `art/harbour.ts` (+kaikia), `art/crowd.ts` | 1 day |
     | P6 Nature | `trees.ts`, `rows.ts`, `art/trees.ts`, `art/life.ts` | 1 day |
     | P7 Sky, sea, light, sound | `sky.ts`, `audio.ts`, `lamps.ts`, `art/sea.ts`, `art/night.ts` (+SHAPES.lamp_post) | 1 day |
     | P8 Events and career | `events.ts`, `radio.ts`, medal timing, measure plans, `ENGINE-CHANGES.md`, `CHANGELOG-ENTRY.md`, shots | 1 day |

     - Timing: P1's skeleton within about 2 h; P2's API freeze within 2 h after that; then 4 workflows × 2 agents.
     - Merge order P1 → P2 → P7 → P6 → P3 → P4 → P5 → P8, with typecheck, vitest and check:world after each merge.
     - Measure views: the Helios grid, Helios s 2300 (Balcony), the Icarus apex, Akropolis s 820, the Lion Leap apex, the Dig Ramp flight.
     - Pins for P1's test:
       - Helios: length 3280 ± 15 (race 3214); gate span 224 ± 3; apex 8.6 ± 0.5; lip s 2664 ± 4; lands 3052 ± 6; drop 22 ± 1; bridge 0;
       - Akropolis: 2239 ± 10; span 225 ± 3; apex 5.0 ± 0.5; lip 946 ± 4; lands 1282 ± 6; drop 21.9 ± 1; bridge 112 ± 6;
       - arch checks;
       - validateRamps and validateRings pass;
       - ring positions within 1 m;
       - every plain FixedProp survives placeProps on both routes;
       - no FixedProp > 10 m within 20 m of flight zones or glide lines.

6. All user messages:
   - The only user-role message (relayed through the workflow task): "Work hard and fast. Also run 10 agents in parallel for each city cuz my limit resets in an hour."
   - The security constraints in section 1 come from the task and system text and stay in force.

7. Pending Tasks:
   - Write `docs/cities/greece/CITY.md`, the only deliverable. Write it in chunks: Write first, then append with Bash heredocs using `<<'EOF'`.
   - Planned structure, mirroring Madrid's CITY.md:
     - §0 Read me first (authority, sources, prototypes table, conventions, hard rules);
     - §1 the city in one page;
     - §2 framework fit (2.1 files and owners table, ids; 2.2 the built API used; 2.3 engine requests with fallbacks; 2.4 deviations: grade);
     - §3 look core (palette, material, atlas cells with indices, Baker, sites/LOD, buildProps, API freeze TS block);
     - §4 ground and water;
     - §5 routes (full RouteDefs, placements, PLANNED, pins);
     - §6 Icarus Leap;
     - §7 landmarks and check entries;
     - §8 villages, harbour, crowds, lamps;
     - §9 nature;
     - §10 sky, light, sound;
     - §11 events, radio, cameras, first 30 s;
     - §12 budget and cut order;
     - §13 originality and respect;
     - §14 conflicts-resolved table;
     - §15 BUILD PACKAGES P1–P8 (Files / Exposes / Depends on / Acceptance / Effort);
     - §16 integration order.
     - No Critic's notes.
   - Then call `SubagentHandback` with a summary under 250 words and the absolute path `docs/cities/greece/CITY.md`.

8. Current Work:
   - All reading and measuring is done. The last tool calls read the prototype's zone syntax (`barrierZones`/`sideBarriers`/`driftZones`/`runoff`) and confirmed `minSpeed` defaults to 24 m/s.
   - I was drafting CITY.md's content in my head: §0–§2 fully planned, plus parts of §3–§5.
   - Nothing has been written to CITY.md yet.

9. Optional Next Step:
   - Write CITY.md now from the decisions above, in several chunks, then call `SubagentHandback`.
   - This is the assigned task, verbatim: "write ONE buildable design, docs/cities/greece/CITY.md, that a team of builder agents will follow. Resolve every conflict between the docs, keep exact coordinates/colours/numbers, cut what does not fit the performance budget, and end with BUILD PACKAGES: split the build into 5-8 work packages that separate agents can build IN PARALLEL in separate git worktrees with little conflict ... Then an integration order."
   - Write only under `docs/cities/greece/`, and modify no repository.

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: (lead session files)
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.