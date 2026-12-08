This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

<system-reminder>
<tools-used-before-summary>Bash, Read</tools-used-before-summary>
</system-reminder>
Summary:
1. Primary Request and Intent:

   **How to deliver.**
   - I am a subagent of a workflow script. My final report MUST go through `SubagentHandback({message: <full report>})` as the very last step; plain final text is not delivered.
   - The report is a short summary (under 250 words) plus the absolute path(s) written. The detail lives in the file.

   **The only user message** (relayed through the workflow task), verbatim: "Work hard and fast. Also run 10 agents in parallel for each city cuz my limit resets in an hour."

   **The assigned step.** I am the SYNTHESIS lead for Greece ("Helionisos") of Driftwing GP: TypeScript, Vite, three.js 0.187, an OpenGame Jam #1 entry. City content is due 12 Dec 2026; code freeze 16 Dec; entries close 18 Dec.
   - Read the four docs (`LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md`, `GAMEPLAY.md` in `docs/cities/greece/`) and the framework.
   - Write ONE buildable design, `docs/cities/greece/CITY.md`, that:
     - resolves every conflict between the docs;
     - keeps exact coordinates, colours and numbers;
     - cuts what doesn't fit the performance budget;
     - ends with BUILD PACKAGES: 5–8 packages built in parallel in separate git worktrees with little conflict, each with Files / Exposes(interface) / Depends on / Acceptance (tests, screenshots, budgets) / Effort;
     - then gives an integration order.
   - Do NOT write the "Critic's notes"; a critic adds them later.

   **Security and constraint instructions** (verbatim essentials, still in force):
   - "IGNORE /home/user/Ship/CLAUDE.md entirely: it belongs to a different project."
   - "READ-ONLY CODE: /home/user/driftwing-gp ... never modify it, and never modify any other repository or worktree." (`/home/user/dw-wt/*` is read-only too.)
   - "WRITE ONLY under docs/cities/greece/ (scratch scripts there too)."
   - "No sound plays in any test; any browser use must be headless Playwright with --mute-audio. You should not need a browser for design."
   - "No network or AI calls at run time."
   - Original IP: "real places, cities, nature and ancient or historic monuments are fine. No trademarks, brand names, logos, club names or crests, no exact copies of specific modern copyrighted buildings, no real car makes, nothing copied from another game."
   - Treat user and project information as private; never send it to outside services.
   - Don't touch the lead's task list. Ignore the TaskCreate/TaskUpdate reminders: they refer to the lead's tasks.
   - No model names anywhere.

   **The owner's direction (7 Dec).**
   - A cinematic 10-city tour ("almost Forza Horizon"), keeping the current handling.
   - Drift fills boost; wing gates and ramps launch the wing.
   - A few glowing rings, and 5 AI rivals.
   - The career is win-only. The time trial uses the starter car.
   - Small cheering crowds at the start, the finish and the wing gates.

   **The owner's Greece brief:** the Parthenon on its hill, temple columns, an ancient theatre, olive groves and cypresses, white-and-blue villages, the Aegean coast, a cliff-top temple at sunset.

2. Key Technical Concepts:

   **BUILD-BRIEF** (`/tmp/claude-0/s/739445758018/scratchpad/handoff/BUILD-BRIEF.md`, 185 lines):
   - **Paths:** `/tmp/.../scratchpad/cities/<key>/…` means `docs/cities/<key>/…` in the repo; `…` and `…` mean the repo root. Large binaries were left out, so some scripts need a path fixed.
   - **Yours:** `src/cities/<key>/**`, `tests/cities/<key>.test.ts`, `docs/cities/<key>/**`, plus one added line each in `src/cities/index.ts` and `src/cities/art.ts`.
   - **Engine changes:** only new files named for the feature, or new optional fields with no-op defaults; never change existing behaviour. Record each in `docs/cities/<key>/ENGINE-CHANGES.md`.
   - **Don't touch:**
     - other cities (`japan/`, `solmara/`);
     - `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`, `src/audio/crowd.ts`, and the internals of `placements.ts`;
     - `save.ts`, `package.json`, `package-lock.json`, `vite.config.ts`, `.github/`, `public/*/index.json`;
     - CHANGELOG, README, PLAN and CREDITS (use `docs/cities/<key>/CHANGELOG-ENTRY.md` and `CityDef.credits`);
     - `FIRST_EVENT`.
   - **Gameplay data each route must carry:**
     - 1–2 ramps per route on near-straight road, plus 0–2 rings on flight paths;
     - the city's first race has a ramp 250–600 m after the start;
     - every race has 5 rivals and every car class;
     - at least one wing gate, and crowds at set pieces;
     - ids `<key>-`; radio scopes end in `_<key>`.
   - **Working setup:**
     - `npm ci`, then check typecheck, vitest and check:world pass before changing anything.
     - Worktrees: `git worktree add ../wt-<pkg> -b work/<key>-<pkg>` and `ln -s "$PWD/node_modules" ../wt-<pkg>/node_modules`.
     - A workflow runs at most 2 agents; at most 2 browsers at once.
   - **Milestones:**
     - M1, drivable (4–6 h): `?test&quality=medium&maxdt=0.5&autopilot=1&event=<first>` reaches racing and the autopilot finishes.
     - M2, the look (day 2).
     - M3, finished (11 Dec, 12 Dec at the latest).
   - **Checks:** `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build`, `node scripts/playtest.mjs --quick`, `node scripts/measure.mjs --dist dist --out <dir> --plan <plan.json>` (plan entries like `{ "name": "grid-medium", "quality": "medium", "event": "<id>", "at": "race", "s": 0 }`), and `npx tsx scripts/map.ts <route>`.
   - **Tests:** the city test pins ranges, including "steepest grade (≤ 10 %)". `tests/cities.test.ts` must pass.
   - **Commits and reports:**
     - Push only to `claude/city-<key>`, with no pull request; merge `claude/cool-knuth-tk6bhd` with `git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`; never rebase.
     - Screenshots: ≤ 8 JPEGs (quality 80, ≤ 300 kB) in `docs/cities/<key>/shots/`.
     - Reports (≤ 12 lines) to session `session_01CBgdaSkC8uXnkAr5dqtRXZ` at M1, M2 and M3.
     - Browser flags: `--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.

   **Framework** (`/home/user/dw-wt/japan`, commit 2a9673f plus uncommitted framework files):
   - `RouteDef`:
     - `name`, `area`, `city`, `land`, `theme: Theme` (`type Theme = string`), `closed`, `points: RoutePoint {x, z, y?}`;
     - `width?`, `shoulder?`, `barrier`, `wingGates?: {launch, land, minSpeed?}`, `checkpointSpacing?`, `minY?`;
     - `barrierZones?: {from, to, kind}[]`, `bridgeAbove?` (default 7), `startWing?`, `driftZones?`;
     - `runoff?: {stopAt, barrier, legs: [{len, curv, grade}]}`;
     - `closure?: { style: 'trestle' | 'gate'; extras: ('blocks' | 'logs' | 'heap')[] }`, which applies to open routes.
   - `CityDef` (as Japan): `id`, `name`, `place`, `tagline`, `land`, `routes`, `routeOrder`, `events`, `championships`, `firstEvent`, `radio`, `sky {fogScale?, keys: KeyTint[]}`, `water {colour, wind, calm}`, `backdrop?`, `kit`, `audio {place(r), beds(r)}`, `credits`. Japan's water is `{ colour: '#1d4f5a', wind: 0.35, calm: 0.08 }`.
   - **Registries:** `src/cities/index.ts` has `CITIES = [solmara, japan]` (an import plus an array entry) and `FIRST_EVENT = CITIES[0].firstEvent`; `src/cities/art.ts` has `ART = { solmara, japan }`.
   - `Land`: `height`, `biome`, `trees`, `noise`, `seaLevel`, `waters`, `waterAt`, `fine`, `ground(x, z, h, ny, roadDist (m past the shoulder, 99 far off), theme, out: GroundSample {r, g, b linear, veg, rock, tone})`.
   - **Terrain shader:**
     - `dwRock = max(vKind.y, smoothstep(0.3, 0.46, steep + noise)) * step(1.2, y)`;
     - `stone *= mix(1, (0.44, 0.46, 0.5), vKind.z)`;
     - `stone = mix(stone, diffuseColor.rgb, vKind.y * 0.45)`.

     So painted rock shows at only 45 %: the `rockPaint` request remains, with the fallback of raising saturation ×1.6.
   - `SceneryKit {kinds ≤ 6, radius, shadowless, bands [radius, y0, y1][], pick(biome, x, z, h, slope, r), scale(kind, v, far), drop(kind, scale, slope, biome)}`.
   - `PropWant {kind, at, reach, ground: 'land'|'water'|'shore', maxRoad?, facing?, count?, spacing?, level?}`.
   - `FixedProp {kind, x, z, y?, rot, variant?, scale?, radius?, height?, water?, arch?: {half, clear, post}, underGlide?}`.
   - `PropKit {sizes, wants(track), fixed?(track), brands?}`; `CityKit {scenery, props, barriers?: Partial<Record<BarrierKind, {colour, cap?}>>, snowPoles?}`.
   - `placeProps`:
     - fixed props come first;
     - `fixedItem` y defaults to the lowest ground under `min(radius, 6)` − 0.12;
     - plain fixed props (not arch, underGlide or water) with `itemClearance < 4.5` are DROPPED silently, so design for ≥ 5.0;
     - searched props keep out of: start −40..+80 m, finish −90..end, each gate's kickFrom −140 .. land +40.
   - `CityArt {sceneryGeometry(kind, lod), sceneryColour?(kind, t, out), buildProps(items, shadows): PropsBuild, extras(track, ctx): CityExtra[]}`.
   - `CityExtra {object, update?(time, atm, camera), setShadows?, dispose, bands?}`; `ExtrasContext {shadows, preset, renderer | null}`.
   - `PropsBuild {group: THREE.Group; update(time, lights); setShadows(on); loadBaked(): Promise<void>; dispose()}`.
   - `SCENERY_SHADOW_LAYER = 7`; the shadow camera enables that layer.
   - `tod.ts`:
     - `sunDirection(hour, yaw)`: `dayT = (hour − 6.2)/12.9`, `elev = sin(dayT π)·0.95`, `az = dayT π + yaw`;
     - `cityKeys(tints)` overlays tints by hour;
     - `KeyTint {h; [field]: number | string}` is free-form.
   - **Audio:** only places `'coast'`, `'harbour'` and `'forest'` have streams (`amb_coast`, `amb_harbour`, `amb_forest`); others play no stream.
   - **Radio:** `PLAIN` keys are `start`, `wingFull`, `gateRefused`, `glideClean`, `glideRough`, `driftZone`, `lead`, `lostLead`, `finalLap`, `respawn`, `win`, `podium`, `finish`, `passed_<rival>`, `bump_<rival>`. Scopes are event ids, route ids, city ids and `'sunset'`. The format is `L(id, who, text)`.
   - **Japan's events:**
     - `clear = (cloud = 0.25) => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }]`;
     - `WeatherKey {t, wet, rain, cloud, fog}`;
     - `ALL = ['A','B','C','D']`;
     - championship `unlock: 0`, `bonus: 15000`.
   - The Halvard test pins grade ≤ 0.125 and drop > −0.13. This is the precedent for the 13 % deviation.

   **Gameplay contract** (`docs/gameplay/contract.patch`):
   - `RampSite {s; kind: 'kicker'|'crest'; len?; h?; w?; lat?; flight?; style?: 'plate'|'planks'|'stone'|'earth'}`.
   - `RingSite {gate?; ramp?; t?; s?; x?; y?; z?; yaw?; lat?; up?; r?}`, in exactly one of four forms.
   - `CrowdSite {s?; side?: 1|-1|0; x?; z?; size? 0.5..3}`.
   - `RAMP = {len 16, h 1.5, flight 70, wingSpeed 22, minFlight 30, maxFlight 90, maxHeight 12, crestBefore 25, crestAfter 20, crestSpeed 45, perRoute 3}`.
   - `FLY = {wingHalfSpan 2.6, gateLean 6, ringReach 4}`, so `GLIDE_HALF_WIDTH` = 8.6 (was 4.6).
   - `RING = {r 4.5, tMin .15, tMax .85, perRoute 4, perFlight 3}`.
   - Functions: `routePlacements`, `rampFlightZones`, `nominalFlight`, `validateRamps`, `rampSpots`, `resolveRings`, `validateRings`, `rampAt`. `RouteDef` gains `ramps?`, `rings?`, `crowds?`.
   - `src/audio/crowd.ts` is audio only, so the visual crowd is Greece's own. The automatic spots are start/finish (1), gate lip (0.8) and ramp lips (0.7).
   - Ramp flight zones run from s − 15 to s + 105.

   **check-world rules** (read in full), with GHW = 8.6:
   - Plain props: brute-force gap to the corridor edge (halfW + shoulder 2.6) and to glide lines (off − GHW − r) must be ≥ 4.
   - Props > 10 m tall (not arches): `glideGap(extra 16) ≥ 4`, so off ≥ 28.6 + r.
   - `underGlide`: road gap ≥ 4; within the band, the top must be ≥ 10 m below the line.
   - Arches:
     - posts at p ± (cos rot, −sin rot)·half with `roadGap(post, wall 0.4) ≥ 2.5`;
     - `barrierAt(nearestGlobal)` !== `'none'`;
     - fly ≥ 8.6;
     - beam `y + clear − max centre-line y` (|along-span| ≤ half, |perp| ≤ 2) ≥ 6.5, and ≥ 4 over flights (k −1..1 step .25 across the span).
   - Wet if h < `waterAt` or h < `seaLevel`, unless `water: true`.
   - Densities: unique `min(1, preset.scenery)`.
   - **Arch rot rule:** rot = bearing(rad) ± π (Propylaia −1.7461 at bearing 80.0°; kamara 1.6991 at −82.6°).

   **Measured scenery** (`atmo/scatter-cut.ts`; Medium figures are p95, max in brackets):

   | Variant | Helios | Akropolis |
   |---|---|---|
   | Base | 65 (74) draws / 270k (286k) | 86 (90) / 293k (326k) |
   | Chosen cut: far band trees only + bush/rock ×0.7 + agave ×0.5 + olive LOD0 216 tris + rocks only in rock/caldera/scrub | 55 (66) / 167k (179k) | 77 (80) / 204k (230k) |
   | … plus no bush beyond 60 m | 51 (61) / 162k | 71 (80) / 186k (216k) |

   - The chosen variant on the other presets: Low Helios 33/73k, Akropolis 41/82k; High 73/236k and 97/311k; Ultra 77/251k and 100/356k.

   **Landmark triangle counts** (`lm/count.ts`, LOD0/LOD1):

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

3. Files and Code Sections:

   **Read this segment** (all read-only):
   - `scripts/check-world.ts` (full; rules above).
   - `/tmp/.../scratchpad/cities/madrid/CITY.md`, the template (1,059 lines). Its sections, in order:
     - title and intro paragraph;
     - §0 Read me first (authority, sources, prototypes, hard rules);
     - §1 one page;
     - §2 Framework fit: 2.1 the files and owners table with a Pure column; 2.2 the built API (including "check-world's real thresholds"); 2.3 the engine requests table (# | Request | Owner | Used for | Without it) with a value order;
     - §3 Look core: 3.1 palette, 3.2 materials, 3.3 atlases, 3.4 the LOD and API freeze;
     - §4 Ground and water: 4.1 height, 4.2 heights to check, 4.3 biomes, 4.4 water, 4.5 cut structures;
     - §5 Routes: control points as `[x, z, y?][]` code blocks, then checkpoint spacing, start/finish, `barrierZones`, `driftZones`, `runoff` and `closure` bullets; 5.3 placements in the contract's form; 5.4 planned fields; 5.5 the pins table with tolerances and accepted deviations;
     - §6 the hero flight line; §7 landmarks (7.9 check entries); §8 fabric, lamps and crowds; §9 nature; §10 sky, light, sound; §11 events, radio, cameras;
     - §12 budget and cuts; §13 originality;
     - §14 the conflicts table (57 rows);
     - §15 build packages (Files / Exposes / Depends on / Acceptance / Effort; P1 first commit within 2 h; P2 API commit within 2 h after);
     - §16 integration order 0–5 (merge P1 → P2 → P7 → P6 → P3 → P4 → P5 → P8; typecheck, vitest and check:world after each).

     Madrid used a per-package test folder. Greece instead uses one test file plus spec modules, to follow the brief.
   - `tools/greece-routes.ts` (full; the prototype). Control points to freeze into CITY.md:

     ```ts
     const THEATRE_STRAIGHT = [P(110, 268), P(40, 268), P(-40, 266), P(-115, 262)];
     // helios
     P(70, 268), ...THEATRE_STRAIGHT.slice(1),
     P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115), P(-304, 50), P(-312, -12),
     P(-338, -70), P(-385, -118), P(-440, -155), P(-495, -185),
     P(-554, -207), P(-613, -252), P(-672, -296), P(-731, -341), // leg A, west
     P(-742.6, -351), P(-743.8, -366.2), P(-733.9, -377.8), // hairpin 1 (right)
     P(-718.6, -379), P(-645, -380), P(-571, -381), P(-497, -382), // leg B, east
     P(-481.8, -383.2), P(-471.8, -394.8), P(-473, -410), // hairpin 2 (left)
     P(-484.6, -420), P(-544, -465), P(-603, -509), P(-662, -553), // leg C, west
     P(-705, -578), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
     P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346),
     P(-1450, -343), P(-1500, -340),
     P(-1525, -340), P(-1545, -340), P(-1560, -352), P(-1566, -380), P(-1568, -410), P(-1580, -440),
     P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
     P(-1740, -352), P(-1755, -341), P(-1785, -338),
     P(-1840, -336), P(-1900, -335), P(-1950, -336), P(-1994, -337),
     // akropolis
     P(40, 268), P(-40, 266), P(-115, 262),
     P(-180, 248), P(-222, 214), P(-240, 150), P(-246, 80), P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48),
     P(-125, -42), P(-85, -32),
     P(-20, -24), P(50, -22), P(120, -22), P(172, -22), P(190, -22),
     P(206, -30), P(216, -55), P(230, -85), P(258, -108), P(300, -118), P(340, -110), P(368, -88),
     P(380, -58), P(384, -32), P(396, -15), P(420, -10), P(460, -6),
     P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258), P(484, 273), P(390, 271), P(250, 270),
     P(120, 269),
     ```

     - Helios: `runoff: { stopAt: 190, barrier: 'stone', legs: [{ len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 }, { len: 70, curv: 4, grade: -0.04 }] }`.
     - Map marks: Theatre (18, 206); Parthenon (62, 44), which moves to (62, 76); Temple of Helios (−1960, −258); Icarus Cove (−1650, −330); Asprochori (−1150, −300); Mill Ridge (−780, −458); Old port (−560, −180); Kameni (−2560, 300); Lykeion (505, 135).
   - **LANDMARKS:**
     - §0: priorities.
     - §1 changes P1–P9:
       - P1: terrace to (62, 60, 76) r 36 blend 12, with a 2–7 m ashlar terrace wall on its south and east sides;
       - P2: the maiden temple to (−5, rock, 8), porches facing the Sacred Way, 20.6 m from the centre line;
       - P3: stage ruin ≤ 2.5 m, end fragments 6.5 m;
       - P4: Helios temple at Sounion ×1.5 (stylobate 20.2 × 46.7, 6 × 13 columns 9.15 m, 16 flutes, axis bearing −79.9/100.1, east front facing the lip);
       - P5: a sun-window camera;
       - P6: no lintel over the Propylaia;
       - P7: the kamara;
       - P8: a solid parapet at the Balcony;
       - P9: neoclassical fronts plus a Byzantine church.
     - §3.6 lions and viaduct recipe:
       - plinth 2.6 × 1.1 × 1.4; body box 1.9 × 0.8 × 0.9 tilted 35°; about 180 tris each; lions 720/160;
       - viaduct ashlar `#C9A97E`; viaduct 1,500/600.
     - §3.7 dig recipe:
       - 40 rubble boxes on a 6 m grid; 24 drums; 3 stumps; plank walkways;
       - 4 canvas shades; fence posts every 3 m with 2 rails; hut 4 × 3 × 2.6; 2 wheelbarrows; a sieve;
       - 3,000/700 tris; Low drops it.
     - §3.8 palaestra: a 40 × 40 court with 44 stumps, 3 columns 5.5 m tall, 1,400/500 tris.
     - §6 atlas cell table:

       | Cell | Colour | Used on |
       |---|---|---|
       | M1 marble | `#E9DCC4` → `#D8BE94` | columns, entablature |
       | M2 weathered marble | `#B8A888` → `#8E8470` | risers, lower drums |
       | M3 new marble | `#F1EBDF` | restoration blocks, maidens |
       | M4 ashlar | `#D9C7A4` | walls, terraces |
       | M5 poros | `#C9B28C` | foundations, stage ruin |
       | M6 flute | M1 | fluted facets |
       | M7 triglyph | `#D3C2A3`, grooves `#8C7D63` | triglyphs |
       | M8 paving | `#DDD0B6` | stylobates, terraces |
       | M9 seats | `#D9CCB3`, shadow `#8D7F69` | theatre treads |
       | M10 Naxian marble | `#DCD6C8` | lions |
       | S1 rubble | `#9B8E7C` | dry-stone walls |
       | W1 whitewash | `#F4F1EA` | houses, churches, mills |
       | W2 whitewash shade | `#E6E1D6` → `#C9D3DD` | soffits, porches |
       | P1 village paving | `#8E8E8A` with `#F4F1EA` joints | streets, stairs |
       | D1 door blue | `#1F5FA8`, frame `#173F78` | doors |
       | D2 shutters | `#2A5D9C` | shutters |
       | D3 / D4 | green `#3F7D5A`, oxblood `#8A3B2E` | 30 % of houses |
       | G1 window | `#2B3A4A` | windows |
       | R1 dome | `#1F5FA8` → `#2B6CB8` | domes |
       | R2 tiles | `#B75B3A`, rows `#8E4630` | stoa, `house_neo` roofs |
       | N1–N3 stucco | `#D9A560`, `#D8A0A0`, `#E3C3A3` | `house_neo` |
       | C1 cloisonné | `#C9A27A` in `#9A4B32` | Kato Poli church |
       | T1 timber | `#6B4A30` | |
       | K1 canvas | `#F3EEE2` | |
       | B1 bronze | `#A07A3A` | |
       | I1 iron | `#2B2D31` | |
       | H1–H4 hulls | `#1F5FA8`, `#D0A032`, `#B23A2E`, `#3F7D5A`; antifouling `#7A2B23` | kaikia |
       | F1 bougainvillea | `#B8327A` | |
       | E1–E3 emissive | window `#FFC27A`, lamp `#FFE2A8`, flood `#FFD9A0` | night |

       Night rules: windows × uLights × aLit (35 %); flood = albedo × 0.45 × uLights × aGlow (1.0 at the foot → 0.35 at the cornice, 0.15 inside the cella); whitewash lifted 0.05.
     - §7 kit dress:
       - gantry colours `#EDE6D8`, `#1F5FA8`, `#D2A24C`;
       - a Doric portal gate dress (~900 tris; CUT);
       - stone barrier `0xd8c8ad`, optional whitewash tint `#EDE8DD`;
       - a roadEnd dress (CUT).
     - §8 LOD table, §9 merging and worst views, §10 placement rules, §11 IP, §12 test views 1–9.
   - **ATMOSPHERE:**
     - §0 season, meltemi, look.
     - §1 signatures.
     - §2.1 ground palette (hexes as listed in the earlier decisions).
     - §2.2:
       - biome code: village if −1470 < x < −990, −450 < z < −265, h > 55; plateau if not caldera, z < −400, x < plateauEdgeX(z) − 30, x > −1900;
       - trees: town .12, village .05, caldera 0, olive .6, scrub .3, plateau .15, beach .04, rock .15;
       - ground styles:

         | Biome | base | alt | mix | veg | rock | beach |
         |---|---|---|---|---|---|---|
         | town | `#cbbfa8` | `#b5a587` | .35 | .25 | `#c2b49b` | below 2.2 `#d9c9a3` |
         | village | `#d6cfc0` | `#bdb3a0` | .3 | .15 | `#5d4438` | |
         | rock | `#b9a98c` | `#a8977a` | .4 | .35 | `#c4b393` | |
         | olive | `#8f5a3c` | `#b89c5a` | .55 | .8 | `#b7a68a` | |
         | scrub | `#b7a46a` | `#8c8a5a` | .45 | .9 | `#a69a84` | |
         | plateau | `#b9b1a0` | `#a39886` | .4 | .5 | `#7d746b` | |
         | caldera | `#7a3e2c` | `#5d4438` | .5 | .1 | `#5d4438` | |
         | beach | `#d9c9a3` | `#c9b48a` | .3 | 0 | `#9a8c78` | below 2.2 |

     - §2.3 bands:
       - w = h + 5·noise(0.008) + 2·noise(0.05);
       - w > 80: PUMICE `#d8ccb2`;
       - 62–80: `(w·0.17 + noise(0.02) + 3) % 3` gives ASH `#7b746c`, TUFF `#b08a52` or RUST `#7a3e2c`;
       - 35–62: rust lerped to ash;
       - below 35: LAVA `#4a2f27` lerped to rust;
       - black sand `#2a2624` → `#3b3633`.
     - §2.4 patterns (G2).
     - §8 particles:
       - birds (count Low/Medium/High/Ultra; Medium 51 at once, 408 tris):

         | Bird | Count | Span | Colour |
         |---|---|---|---|
         | swift | 12/30/44/60 | | `#1f1c1a` |
         | gull | 6/12/18/24 | 1.4 m | |
         | Eleonora's falcon | 2/3/4/6 | | |
         | rock dove | 0/6/8/10 | | |
         | bat | 0/6/8/10 | | |

       - motes: petals `#c42a78`, dust `#cbb896`, grill smoke `#a8a29a`, moths, Kameni steam; Medium about 400;
       - fauna: 10 cats, 3 donkeys, 8 goats, 6.3k tris.
     - §9 night:
       - lamps: Fanari Limani 4.2 m `#ffb35c`; Kandili Toichou 2.8 m `#ffc47a`; Lychnos Skalas 1.1 m `#ffb35c`; Girlanda 3.5 m `#ffd27a`; Provolea `#ffd9a0`;
       - billboards: 1 call, ≤ 350 quads, thresholds 0.2–0.35;
       - lampZones code;
       - windows `#ffc47a` × 1.6 where hash < lights·0.55; church windows `#ffe0a8` from 19.3 h;
       - neon CUT (it has lettering);
       - lighthouse flash every 5 s (0.4 s ramp to 3× bloom, beam 1.2° at alpha 0.08);
       - floods `#ffd9a0` · strength · lights · (0.75 − 0.45·smoothstep(0, H, yLocal)) · facing, with the lights in a ring 15 m out:

         | Monument | H | Strength |
         |---|---|---|
         | Parthenon | 14 m | 1.0 |
         | Propylaia | 14 m | .65 |
         | maiden temple | 9 m | .7 |
         | theatre | seat rows | .3 (`#ffcf8a`) |
         | Temple of Helios | 9 m | .6 |
         | bell tower | 14 m | .5 |

     - §10 sound recipes:
       - cicadas: 5.2 kHz Q 6, a 42 Hz pulse, gain .05;
       - swifts .04; goat bells .03;
       - Balcony bell: 7 strokes 2.2 s apart, partials × 392 Hz, .08, from s 2250;
       - scops owl 1,250 Hz, .025; harbour .03.
     - §11 cost table.
     - §12.3 requests: `ring`, `rows`, `wind`, `fogLayer`, `rockPaint`, `patterns`, `colour`, `bloom`, `bed`, `glitter`, `whitecaps`, `mirage`, `storm`/`flash`, `audio`. Value order: ring, rockPaint, wind, rows, fogLayer, colour + bloom, bed.
   - **GAMEPLAY:**
     - §0: G1–G8 changes and R1–R5 requests.
     - §1: the events table and solves (details under Problem Solving).
     - §2: flights with arrival times:
       - Quay Steps 12.1 s at 176 km/h (Albatross) / 14.3 s (Puffin);
       - Stair Jump 63.0 s / 74.1 s;
       - Icarus glide from 68.5 s / 80.4 s, 7.6 s in the air;
       - Lion Leap 26.3 s / 31.0 s, 7.8 s in the air;
       - Dig Ramp 51.1 s / 58.1 s;
       - the gates save 8.7–9.4 s (Helios) and 5.5 s a lap (Akropolis);
       - the Dig Ramp lip must be ≤ s 1989.
     - §3 hazards and R2 respawn; §4 crowds; §5 cameras (5.2 sequence, sun window at 50 m; 5.3 trailer; 5.4 photo spots).
     - §6 AI concerns 1–7.
     - §7 first 30 s.
     - §8 caps: Low ≤ 160, Medium ≤ 200, High ≤ 240, Ultra ≤ 290 calls; triangles +5 % (Low/Medium) or +10 % (High/Ultra). Gameplay adds about 4 draws and 5k tris; the list of what Low drops.
   - **LAYOUT:**
     - header (framework fit, recipe checks, grade 13 %);
     - §2.4 verification (stats);
     - §3 terrain: ISLETS `[-2560,300,170,46]`, `[-4700,-900,900,190]`, `[-3600,2600,700,140]`, `[800,3300,900,230]`, `[-5200,1200,420,70]`; sea floor −3 falling 22 % to −43; minY 3;
     - §3.2 FINE chunks `[-290,-80,370,280]`, `[-800,-600,-430,-180]`, `[-1760,-480,-1540,-220]`, `[-2020,-320,-1900,-195]`;
     - §4.1 landmark table, §4.2 zones, §4.3–4.6, §5 first 30 s (sunset Helios), §7 files.
   - **Japan city files** read for format: `japan/index.ts`, `japan/events.ts` (head), `japan/kit.ts` (head), the registries, `artTypes.ts`, `types.ts`, `propsLayout.ts` (fixedItem, placeProps), `meshKit.ts` (PropsBuild), `terrainMesh.ts` (shader lines), `audio.ts` (STREAMS, place fade), `tests/radio.test.ts` (PLAIN), `tests/halvard.test.ts` (grade pins).
   - `atmo/tints.ts`: the full GREECE keys, to embed verbatim as `SKY.keys` (all fields), at hours 0, 4.6, 5.6, 6.4, 8.5, 12.5, 16.2, 17.9, 18.9, 19.6, 20.6, 24. For example:
     - `{ h: 12.5, zenith: '#1d62cc', horizon: '#dbe9f6', away: '#b8d6f2', ground: '#454036', sun: '#fff8ee', sunI: 4.2, env: 0.92, fog: '#c2d8ee', fogSun: '#e2ecf6', fogD: 0.0003, exp: 0.98, cloudLit: '#ffffff', cloudShade: '#a6b6cc', stars: 0, lights: 0, bloom: 0.62, tint: '#fffbf6', sat: 1.07, con: 1.1, lift: 0.0, glow: 0.42 }`
     - `{ h: 18.9, zenith: '#28397c', horizon: '#ff8640', away: '#c494be', ground: '#3a2828', sun: '#ff8e4c', sunI: 2.3, env: 0.66, fog: '#a47e9e', fogSun: '#ff9058', fogD: 0.00048, exp: 1.08, cloudLit: '#ffa06a', cloudShade: '#5a3b66', stars: 0.04, lights: 0.35, bloom: 1.12, tint: '#ffe8d8', sat: 1.2, con: 1.08, lift: 0.008, glow: 1.6 }`

     Re-read the file when writing, for all 12 rows.
   - `atmo/rows.ts` and `rows.json`: 78 trees in five groups.
     - Avenue (37): OFF 6 m beyond the corridor edge; SKIP gaps `[1, −40, 80]`, `[−1, 20, 60]`, `[0, 205, 340]`; spacing ≥ 9 m; from both routes.
     - Lykeion (18): x 505 ± 6, z 60 + 16k, scale 1.1.
     - Temple (5): at [48°, 27], [66, 25], [86, 27], [104, 26], [124, 27] from (−1960, −258), y 66.
     - Bench (6): 3 per Skala chapel, 9 m beyond it, 5 m apart.
     - Cemetery (12): x −1380 + (k % 6)·5, z −400 + ⌊k/6⌋·9.
     - The prototype filters with GHW 4.6 and clearance 4.5; these must become 8.6 and ≥ 5.0.
   - `lm/kit.ts` API (to port into `art/geo.ts` and `art/orders.ts`):
     - `class Acc {pos, nor, col; tris; add(g, colour, m?, noBottom?); tri(...); merge(o); geometry()}`;
     - `T`/`RY`/`RZ`/`RX`/`mul`; `hash`;
     - `PAL` (marble `#e9dcc4`, marbleWarm `#e2c9a2`, marbleNew `#f1ebdf`, marbleDark `#b8a888`, poros `#c9b28c`, whitewash `#f4f1ea`, whitewashShade `#e6e1d6`, blue `#1f5fa8`, blueDeep `#173f78`, door `#2a5d9c`, terracotta `#b75b3a`, tileDark `#8e4630`, timber `#6b4a30`, canvas `#f3eee2`, glass `#2b3a4a`, ochre `#d9a560`, pink `#d8a0a0`, iron `#2b2d31`, rope `#8a7a60`, lava `#4a2f28`, drystone `#9b8e7c`);
     - `marble(base, seed, course, newShare)`;
     - builders: `box`, `flutedShaft`, `doricColumn`, `ionicColumn`, `maiden`, `pedimentPart`, `pediment`, `TempleSpec`, `peristyle`, `doricTemple`, `parthenonSpec`, `heliosSpec`, `propylaia(acc, m, clear=21, …)`, `pictureHall`, `nikeBastion`, `maidenTemple`, `TheatreSpec`, `theatre`, `stageRuin`, `stoa`, `House {kind: 'cube'|'stack'|'vault'|'cave'|'neo', …}`, `house`, `dome`, `balconyChurch`, `bellTower`, `chapel`, `millTower`, `millWheel`, `kamara(acc, m, span=18.5, rise=9.5, along=24, …)`, `kaiki`.
     - Defaults to change: the Propylaia's clear becomes 27; the kamara becomes 25.4 span, springing 4.2, rise 6.8.

   **Written this segment:** `docs/cities/greece/city/pins.ts`.
   - What it does: sets `PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 }` and adds a DIG wrapper (min(h, 28) inside x 270–330, z 284–324, smoothstep blend 3 m). It then prints the route stats and heights.
   - Run with: `node_modules/.bin/tsx pins.ts` from `city/`.

   **pins.ts output (after both terrain changes; the routes are unchanged):**
   - **Helios:**
     - length 3280 (race 3214), ideal 90.6 s;
     - min radius 15.9 at s 1170 (racing line 10.4); R60 218 m, R30 132 m;
     - grade +13.4 % at 1136, −13.0 % at 626; climb 116, descent 74; y 3.0..111.6; halfW 6.5..9.5; profile 37..244 km/h; bridge 0;
     - closest other stretch 27.6 m (s 1396/1476, height gap 2.9);
     - gate span 224, apex 8.6, lip 2664, lands 3052, drop 22.0; metres over 10 %: 542;
     - start s 36 (34.0, 22.4, 267.9); finish s 3250 (−1962.1, 67.8, −336.3);
     - glide (−1540.5, 96.0, −333.1) → (−1764.2, 74.1, −339.3), apex 8.55.

     | s | Position | halfW | Grade |
     |---|---|---|---|
     | 36 | (34.0, 22.4, 267.9) | 6.52 | −4.3 % |
     | 470 | (−302.0, 12.0, 94.1) | 6.71 | −6.1 % |
     | 2222 | (−1100.5, 109.9, −348.1) | 6.60 | +3.0 % |
     | 2311 | (−1189.4, 111.2, −334.4) | 6.69 | 0.3 % |
     | 2410 | (−1287.0, 110.2, −335.0) | 6.53 | −4.7 % |
     | 2664 | (−1540.1, 94.5, −339.2) | 8.58 | −8.5 % |
     | 3250 | (−1962.1, 67.8, −336.3) | 6.50 | −12.9 % |

   - **Akropolis:**
     - length 2239 (race 2239), ideal 58.5 s;
     - min radius 19.5 at 964 (line 20.7); R60 118, R30 32;
     - grade +13.0 % at 284, −13.1 % at 964; climb/descent 59; y 9.1..56.9; halfW 6.5..9.4; profile 53..293;
     - bridge 112 m (s 978.3..1088.3); closest other 48.6 m (1220/1300, 1.7);
     - gate span 225, apex 5.0, lip 946, lands 1282, drop 21.9; metres over 10 %: 322;
     - start/finish s 0 (40.0, 22.7, 268.0);
     - glide (189.0, 57.9, −15.9) → (413.9, 36.0, −10.8), apex 5.00.

     | s | Position | halfW | Grade |
     |---|---|---|---|
     | 0 | (40.0, 22.7, 268.0) | 6.51 | −3.0 % |
     | 672 | (−85.3, 49.6, −32.1) | 6.79 | +8.1 % |
     | 820 | (62.2, 56.4, −21.9) | 6.54 | 0.8 % |
     | 900 | (142.2, 56.5, −22.0) | 6.50 | 1.0 % |
     | 946 | (188.2, 56.4, −21.7) | 8.18 | −11.3 % |
     | 1982 | (296.1, 29.9, 270.3) | 6.50 | −6.0 % |

   - **Heights** (h, biome):

     | Place | Point | h | Biome |
     |---|---|---|---|
     | quay | (−304, 50) | 9.33 | town |
     | Rock summit | (40, 40) | 58.24 | rock |
     | Parthenon terrace | (62, 76) | 60.00 | |
     | terrace S edge | (62, 112) | 60.00 | |
     | cape platform | (−1960, −258) | 66.00 | |
     | orchestra | (18, 206) | 19.00 | |
     | dig floor | (300, 304) | 28.00 | |
     | dig N edge | (300, 284) | 28.00 | |
     | Kameni | (−2560, 300) | 41.87 | |
     | Icarus slot | (−1650, −360) | −11.02 | |
     | Balcony church | (−1180, −312) | 111.30 | village (Greek biome) |
     | bell tower | (−1240, −306) | 111.07 | |
     | mill 1 | (−805, −540) | 77.91 | scrub |
     | lighthouse | (−2110, −295) | 50.64 | |
     | Kato Poli church | (−170, 322) | 14.36 | town |
     | Lykeion | (505, 135) | 38.91 | |
     | hairpin 1 chapel | (−785, −362) | 32.90 | |
     | hairpin 2 chapel | (−445, −410) | 60.00 | |
     | cove chapel | (−1650, −438) | 80.17 | |

   - **`city/lions.ts` run:**
     - The Sacred Way is straight at z −22 from x 120 to 172. Side +1 (right) is south.
     - At lat ±15.2 the gap is 4.6, with glide offsets of 51.4/47.6 (s 900), 42.5/37.9 (s 910), 34.2/28.3 (s 920) and 27.2/19.3 (s 930).
     - Engine pillars at s 984.3 (212.8, 51.4, −46.4) fill 10.2; 1008.3 (221.4, 48.3, −68.8) fill 13.0; 1032.3 (233.6, 45.2, −89.3) fill 12.2; 1056.3 (251.9, 42.1, −104.7) fill 12.2; 1080.3 (274.0, 38.9, −113.8) fill 8.4.

   **Earlier scratch files:**
   - `atmo/scatter-cut.ts` (env switches BR, AG, OL, OLT, ROCKB, BUSHD, NOFAR, PRESETS);
   - `city/geo.ts`, `city/lions.ts`.

   **CITY.md has NOT been written yet.**

4. Errors and fixes:
   - Earlier: `scatter-cut.ts` printed nothing because its main guard was `endsWith('scatter.ts')`. Fixed with `sed -i "s/endsWith('scatter.ts')/endsWith('scatter-cut.ts')/"`.
   - No errors this segment, and no user feedback.

5. Problem Solving (all decisions, to write into CITY.md):

   **Earlier decisions (still valid).**

   - **Propylaia** (arch check entry; the site draws it):
     - inner column faces 13.5 m from the centre line; no lintel; the broken pediment's parts stop ≥ 13.5 m off-centre;
     - arch check at s 672, (−85.3, y 49.6, −32.1), rot −1.7461, `arch {half 20.0, clear 15, post 6.5}` (post gap 3.71);
     - the picture hall (north) and the Nike bastion (south, 12 × 15 m, centre local (−22, +21.5)) have road-side faces 15.5 m from the centre line;
     - check entries are circles covering each footprint, each ≥ 5 m clear.
   - **Kamara:**
     - opening 25.4 m; piers 3.4 m thick (r 1.7, centres ±14.4 m);
     - vault: springing 4.2 m, semi-elliptic rise 6.8 m, crown 11.0 m, 8.6 m at the wall line;
     - arch check at s 2222, (−1100.5, y 109.9, −348.1), rot 1.6991, `{half 14.4, clear 8.6, post 1.7}`;
     - a test samples the pier faces every 2 m along s 2210–2234, each ≥ 2.5 m beyond the wall line (9.6 m).
   - **Viaduct (Akropolis s 978–1088):**
     - 12 m bays; piers 3.2 m along the road × 15 m wide at s 984.3 + 12k (k = 0..8), hiding the engine pillars;
     - abutments at s 978.3 and 1088.3; arches about 8.8 m;
     - bays where the deck is under 4 m above the ground are solid fill with blind arches;
     - on Helios, the east site draws its own plain deck slab.
   - **GLIDE_HALF_WIDTH 8.6:**
     - tall landmarks must stand ≥ 28.6 + r from a glide line;
     - the Lion street takes only `underGlide` walls and awnings ≤ 2 m at t 0.35–0.65;
     - no houses with off < 12.6 + r;
     - `house_neo` ≤ 2 storeys (≤ 9.5 m) within 20 m of the flight zones;
     - nothing over 9.5–10 m within 20 m of the flight zones.
   - **Lion Leap band** (glide-line height above the ground, centre / minimum over ±12.6 m):

     | t | 0.15 | 0.20 | 0.25 | 0.30 | 0.35 | 0.40 | 0.45 | 0.50 | 0.55 | 0.60 | 0.65 | 0.70 | 0.75 | 0.80 | 0.85 | 0.90 |
     |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
     | centre (m) | 7.1 | 11.5 | 16.2 | 16.8 | 17.1 | 19.0 | 18.3 | 17.4 | 16.0 | 14.7 | 13.4 | 11.9 | 10.7 | 9.0 | 6.1 | 4.0 |
     | minimum (m) | 5.0 | 6.6 | 8.9 | 10.5 | 15.6 | 18.6 | 17.5 | 16.7 | 15.7 | 14.5 | 13.1 | 11.4 | 9.8 | 8.0 | 5.7 | 3.6 |

   - **Ramps and rings** (contract form):
     - Helios: `ramps: [{ s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' }, { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }]`; `rings: [{ ramp: 0, t: 0.5 }` (Quay ring (−304.1, 20.2, 59.2)), `{ gate: 0, t: 0.5 }` (Icarus ring (−1652.3, 93.6, −336.2))`]`.
     - Akropolis: `ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }]`; `rings: [{ ramp: 0, t: 0.5 }` (Agora ring (261.1, 37.3, 270.1)), `{ gate: 0, t: 0.55 }` (Lion ring (312.7, 50.7, −13.1))`]`.
     - Flight zones: Quay 455–575, Stair 2395–2515, Dig 1967–2087.
     - Other valid kicker spots: Helios 406–476, 672–748, 780–832, 1500–1600, 1874–1980, 2174–2274, 2322–2420; Akropolis 330–350, 700–726, 1761–1989.
     - If RouteDef has `ramps` when building starts (git grep `ramps?:`), put ramps, rings and crowds on the RouteDef; otherwise keep them in `PLANNED.placements` until the contract merges.
   - **Crowds** (CrowdSite):
     - Helios `[{s 52, +1, 3}, {30, −1, 1}, {330, −1, .8}, {1150, −1, .7}, {1800, −1, .6}, {2311, −1, 1}, {2668, +1, 1.2}, {3070, −1, 1}, {3246, −1, 1.5}]`;
     - Akropolis `[{22, +1, 3}, {0, −1, 1}, {672, +1, .8}, {930, +1, 1}, {1290, +1, 1}, {2000, −1, .8}]`.
     - Akropolis s 2000 is on side −1 because the dig is on the left: GAMEPLAY said +1, and I corrected it.
     - Visual figures: Helios about 129 + automatic about 50 ≈ 179; Akropolis about 92 + automatic ≈ 122.
     - The theatre crowd sits on the lower treads from the `THEATRE` constants (36 figures). The temple crowd stands on the platform paving south of the temple (z −275..−287).
   - **Barrier zones:**
     - Helios `[{700, 880, 'none'}, {1700, 2100, 'wood'}, {2272, 2296, 'none'}, {2326, 2412, 'none'}]`, so the parapet at 2296–2326 is stone.
     - Akropolis `[{560, 700, 'stone'}]`.
     - Fallback without R1: `'none'` only hides the rails and the walls still collide. R1 is not built without R2 (race.ts is off-limits).
   - **Drift zones:**
     - Helios: `{290, 370, 'Agora corner'}`, `{1100, 1500, 'The Skala'}`, `{2680, 3040, 'Round the cove'}`;
     - Akropolis: `{220, 330, 'Agora corner'}`, `{560, 700, 'Propylaia bends'}`, `{960, 1110, 'Lion Arches'}`, `{1420, 1760, 'Lykeion sweep'}`.
   - **Route definitions:**
     - Helios: theme `'cliff'`, area 'Caldera rim', checkpointSpacing 320, wingGates `[{ launch: [−1540, −340], land: [−1765, −340] }]`, `closure: { style: 'gate', extras: ['blocks'] }`.
     - Akropolis: theme `'city'`, area 'Kato Poli', closed, checkpointSpacing 280, wingGates `[{ launch: [188, −22], land: [414, −11] }]`.
     - Both: `city: 'greece'`, width 13, barrier stone, minY 3, no startWing.
   - **PLANNED export:**
     - sideBarriers;
     - setPieces: Helios 470 low, 1154 crane, 2222 tunnel, 2664 glide; Akropolis 672 tunnel, 946 glide, 1030 low, 1982 crane;
     - lampZones: Helios 36–880/26 both, 880–1690/32 both, 2100–2412/20 right; Akropolis 0–560/26 both, 560–930/22 right, 946–1300/24 both, 1780–2239/26 both;
     - dressedSpans: Akropolis 978–1088;
     - cameras: the sun window at 50 m; the glide sun lock; far rim (−1790, 75, −318) looking east 97° with pitch 7°; slot floor (−1650, 2.5, −260) with 60° vertical FOV; the sun lock 60 m back along the sun with 14° vertical FOV from t 0.35, falling back to a temple lock when the sun is more than 40° off or above 15°; the finish trackside at (−1975, 67.6, −285).
   - **Barrier colours:** stone `{colour '#d8c8ad', cap '#ede8dd'}`, wood `{colour '#6b4a30'}`.
   - **Terrain:**
     - `PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 }`; keep `PLATFORMS[1]` `{x −1960, z −258, r 30, y 66, blend 30}`;
     - `DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 }` (north edge z 284);
     - FINE: LAYOUT's 4 chunks plus the dig chunk [260, 270, 340, 330];
     - biomes add village and plateau.
   - **ground() order:**
     1. Under the sea (h < −0.3): mix(`#62c6bd`, `#16456a`, smoothstep(0.5, 20, depth)).
     2. Black sand: h in [−0.3, 2.2), ny > 0.6, x < −470, z < −150.
     3. Beach `#d9c9a3`.
     4. Biome base/alt/mix/veg.
     5. Steep ground: rock = smoothstep of 1 − ny over 0.25–0.45. Caldera bands (saturation ×1.6 as the fallback) only in the caldera biome or west of x −430. The Rock's faces get limestone `#c4b393`. Tone 0 on limestone, pumice and caldera; about 0.35 on ash and scrub.
   - **Water and sky:**
     - water `{colour '#0b4f7d', wind 0.42, calm 0.16}`; no backdrop;
     - `SKY.keys` = the full 12 GREECE rows verbatim, `fogScale` 1;
     - `GREECE_LAMP '#ffb35c'`;
     - weather keys in `sky.ts`: `CALDERA_MIST` (t0 wet .15, cloud .3, fog .75; t.6 wet .05, cloud .2, fog .3; t1 wet 0, cloud .15, fog .08), `AEGEAN_HAZE` (cloud .1, fog .05 at t 0 and t 1), and `clear(cloud)`.
   - **Architecture (P2), decided this segment:**
     - One `MeshStandardMaterial` (vertexColors, roughness .85, metalness 0) shared by every site and every buildProps cell.
     - The atlas is a **luminance detail atlas**: 1024², 16 × 16 cells of 64 px, 4 px gutters, 56 px content, mean 0.5, multiplied ×2 by the vertex colour in the shader. The prototype's vertex colours carry the hues, so the port stays mechanical; with no `document` (tests) it is a 1×1 texture at 0.5.
     - Cells, as an `as const` object (no `const enum`): FLAT, MARBLE, MARBLE_OLD, FLUTE, ASHLAR, POROS, TRIGLYPH, PAVING, SEATS, NAXIAN, RUBBLE, WHITEWASH, LANE, PLANKS, LOUVRES, WINDOW, DOME, TILES, STUCCO, CLOISONNE, GRAIN, WEAVE, METAL, HULL, BLOOM, MEANDER, CHURCH_WINDOW.
     - Attributes: position, normal, uv (metres per repeat), color, `aCell`, `aLit` (x = window hash or −1; y = flood 0..1). Sampling uses `textureGrad` per cell.
     - Windows: `#FFC27A` × 2.6 where hash < uLights·0.55. Church windows `#ffe0a8` when uLights > 0.5.
     - Flood: emissive = albedo × `#FFD9A0` × 0.45 × uLights × aLit.y. The bake is strength × (1 at the foot → 0.35 at the cornice) × facing, ×0.15 inside cellae.
     - Moon lift 0.05 on whitewash and domes.
     - `Baker` replaces `Acc`. `art/orders.ts` is a port of lm/kit.ts's builders, delivered by P2.
     - Sites use THREE.LOD-style switching with 10 % hysteresis. LOD0 distances (Medium/High/Ultra): Akropolis 180/270/360, Theatre 160/240/320, East 140/210/280, Cape 220/330/440. Low: LOD1 only, no maiden temple, no dig, stoa without its upper storey.
     - One LOD1 shadow proxy per site on layer 7 (none on Low).
     - Check-only `FixedProp`s (`CHECK_KINDS`) are skipped by buildProps.
   - **buildProps:** 500 m cells, one mesh per cell, no LOD. The `SHAPES` registry is assembled from per-module records (`EAST_SHAPES`, `VILLAGE_SHAPES`, `HARBOUR_SHAPES`, `TREE_SHAPES`, `NIGHT_SHAPES`) stubbed empty in P2's freeze. It draws:
     - houses: Kato Poli 300–380, Asprochori 190–240, 25 % with a bougainvillea spill;
     - churches: Balcony dome (−1180, 111, −312) and bell tower (−1240, 111, −306), 4 × 4 × 14 m; two more at 0.7 scale; the Kato Poli Byzantine church at about (−170, 322), which may shift ≤ 20 m;
     - chapels (−785, 33, −362), (−445, 60, −410) and the cove (−1650, 80, −438);
     - mill towers at z −540, x −805/−778/−751/−724/−697;
     - the kamara;
     - lions, **decided this segment**: at s 900 and 912, lat ±15.9: (142.2, −37.9), (142.2, −6.1), (154.2, −37.9), (154.2, −6.1); gap 5.3; 4 m tall, r 1.5; facing east; LANDMARKS' viaduct-head spots fail;
     - cypress rows (78, re-checked to ≥ 5.0 and GHW 8.6);
     - harbour furniture (fish-market stalls at about (−322, 60)); the lighthouse (−2110, 51, −295), 14 m;
     - lamp posts, **decided this segment**: kinds `lamp_post` (4.2 m) and `lamp_pier` (1.1 m); centres 5.9 m beyond the corridor edge, r 0.9, so clearance 5.0; about 257 posts by zone; none on the viaduct span.
   - **Extras:**
     - mill wheels (5, 8 sails, still on Low); bobbing kaikia (12 quay + 6 old port, `water: true` check entries);
     - the visual crowd (P5): `round(12·size)` figures, about 40 tris each, one InstancedMesh, hidden beyond 250 m, shadows on High/Ultra only, cheers by proximity and time; palette white, Aegean blue, straw, terracotta, olive;
     - sea ring 1 call / 720 tris;
     - birds Low 20 / Medium 51 / High 74 / Ultra 100; motes off / ~400 / ~600 / ~800; fauna 21 (off on Low);
     - mist: 6 quads 220 × 50 m, dawn only, off on Low;
     - night billboards ≤ 350 quads; the lighthouse flash.
   - **Scenery:**
     - 6 kinds (LOD0 / LOD1 tris, radius): olive ≤ 216/50, r 2.9; cypress 192/90, r .95; pine 356/50, r 5.2; bush 80/40, r 1.3; rock 80/20, r 1.6; agave 56/21, r 1.3;
     - port `pick` from `atmo/scatter.ts` (seeds 9011/7723/5531) with `roadGrid` covering both routes; returns null within about 13 m of either centre line; far band (≥ 150 m) trees only; bush/rock ×0.7, agave ×0.5, rocks only in rock/caldera/scrub;
     - acceptance on Medium: p95 ≤ 80 draws and ≤ 215k tris, max ≤ 85 / 235k;
     - `sceneryColour` by t: bush 0–.5 `#4b5d35`, .5–.9 `#7c8360`, .9–.95 `#d97a9a`, .95–1 `#efe7dc`; rock 0–.33 `#c2b49b`, .33–.66 `#5d4438`, .66–1 `#7d746b`.
   - **Cut order** (if over budget):
     1. no bush beyond 60 m;
     2. motes and fauna off on Medium;
     3. buildProps cells 800 m;
     4. lamps only in the towns;
     5. cypress only in rows and town;
     6. LOD0 distances −25 %.
   - **Budget estimate (Medium):** Akropolis worst about 175–190 calls and 560–600k; Helios about 160–170 and 520–560k. Low ≤ coast Low +5 %; High ≤ coast High +10 %.
   - **Audio** (framework): Helios place `'coast'`, beds `{coast .45, forest .35}`; Akropolis `'harbour'`, `{coast .25, forest .45}`.
   - **Events** (the Caldera Cup `greece-cup`: unlock 0, bonus 15,000, classes ALL). The order is swapped so event 1 has the Quay Steps 434 m in; FIRST_EVENT is untouched.

     | # | id, name | type, route, laps | sweep (h) | weather | sunYaw | rivals | reward |
     |---|---|---|---|---|---|---|---|
     | 1 | `greece-skala-dawn` "Skala at Dawn" | sprint, helios, 1 | 5.55→6.75 | CALDERA_MIST | 0.25 | nyx, dario, celeste, pia, mags | 4,000 |
     | 2 | `greece-akropolis-ring` "Akropolis Ring" | circuit, akropolis, 2 | 10.0→10.9 | AEGEAN_HAZE | 0 | mags, nyx, dario, celeste, rook | 5,000 |
     | 3 | `greece-noon-drift` "White Noon Drift" | drift, akropolis, 2 | 12.0→12.4 | AEGEAN_HAZE | 0 | none | 4,500 |
     | 4 | `greece-parthenon-sunset` "Parthenon Sunset" | sunset, akropolis, 2 | 17.7→18.489 (deadline) | clear(0.15) | 0.841 | none | 7,000 |
     | 5 | `greece-helios-run` "Helios Run" | sprint, helios, 1 | 18.68→19.08 | clear(0.15) | −0.156 | celeste, mags, nyx, dario, rook | 12,000 |

     - baseCloud follows the weather (mist .3, haze .1, clear .15).
     - Targets: races `[0, 0, 0, ms]` (Helios 81000, Akropolis 106700; P8 times them); drift [6500, 13000, 21000, 34000]; sunset [133400, 120000, 111000, 103500].
     - Event 4 test: the sun within 0.3° of the cornice (62, 75.3, 76) seen from (296.1, 32.2, 270.3) at the deadline.
     - Blurbs from GAMEPLAY. Event 1's is rewritten: "First light on Helionisos. The bay is full of mist: climb out of it up the Skala and race the sunrise to the temple on the cape."
     - Cut: Akropolis by Night, Beat the Sun, ATMOSPHERE's Drift 17.55–18.15.
     - Time trials (package B, automatic): `tt-greece-helios` and `tt-greece-akropolis`.
   - **Radio** (Tess only; no `danger_`, no `wingFull_`):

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

     `win_`, `lead_` and `passed_` lines may be added, since they are valid keys.
   - **CityDef:** name 'Greece', place 'Helionisos', tagline 'Race the sun round a drowned volcano', routeOrder ['greece-helios', 'greece-akropolis'], credits [['Helionisos', 'Island, routes, temples, villages and sea generated in code; monuments after ancient Greek public-domain architecture']].
   - **Respect:** the Propylaia is treated as a gateway like Japan's torii (nothing over the road; columns behind the stone barrier ≥ 3.7 m beyond the wall line). Temples, churches and chapels stand beside the road; the Balcony parapet protects the church. No lettering, so ATMOSPHERE §9.4's neon is cut.
   - **Deviation for the lead:** grade 13 %.
     - Pins: ≤ 13.5 %; metres over 10 % ≤ 560 on Helios (measured 542) and ≤ 340 on Akropolis (measured 322).
     - Precedent: the Halvard test (12.5 % / −13 %) and every current route.
     - Fallback if the lead insists on 10 %: a fourth Skala leg (+ about 1 day).
   - **Engine requests, each with a fallback:**
     - R1 + R2 together (per-side barriers with a real `'none'`, plus a fall respawn);
     - setPieces and cameras;
     - dressedSpans;
     - lampZones pools;
     - CityDef.title;
     - the water fade;
     - rockPaint, patterns, wind, fogLayer, glitter, whitecaps;
     - sceneryColour with position;
     - CityAudio.extra;
     - a race-event feed for extras;
     - gate and gantry dress slots;
     - the `danger_` scope.

     Cut: the wing-gate portal, gantry colours, the roadEnd dress, neon, house LOD districts.

   **Package plan (8)**, with the spec-module test pattern:
   - `src/cities/greece/spec/assert.ts` plus `spec/p1.ts`…`spec/p8.ts`, each `export const SPECS: Spec[]` with `Spec = {name, run(): void | Promise<void>}` and no vitest import.
   - `tests/cities/greece.test.ts` is written once by P1, with 8 describe blocks.
   - P1 owns `index.ts` (final in the skeleton) and writes stubs for every pure file. `kit.ts` imports `townFixed`, `harbourFixed`, `rowsFixed` and `lampsFixed` (stubs return []).
   - P2's API-freeze commit writes the art stubs: `art.ts` imports each module's extras function, and `art/props.ts` imports each module's SHAPES record.

   | Package | Files | Effort |
   |---|---|---|
   | P1 Ground, routes, checks | `index.ts`, `places.ts`, `region.ts`, `land.ts`, `routes.ts` (+PLANNED), `roadGrid.ts`, `sites.ts` (CHECK_KINDS, CHECK_SIZES, siteChecks), `kit.ts`, `spec/assert.ts`, `spec/p1.ts`, the test file, registry lines; stubs for the rest | 1 day |
   | P2 Look core + Akropolis | `art.ts`, `art/atlas.ts`, `art/material.ts`, `art/geo.ts`, `art/orders.ts`, `art/site.ts`, `art/props.ts`, `art/akropolis.ts` | 1.5 days |
   | P3 Ancient sites | `art/theatre.ts`, `art/east.ts` (+EAST_SHAPES.lion), `art/cape.ts` | 1.5 days |
   | P4 Villages | `town.ts`, `art/village.ts` (+mill wheels) | 1.5 days |
   | P5 Harbour and crowds | `harbour.ts`, `art/harbour.ts` (+kaikia), `art/crowd.ts` | 1 day |
   | P6 Nature | `trees.ts`, `rows.ts`, `art/trees.ts`, `art/life.ts` | 1 day |
   | P7 Sky, sea, light, sound | `sky.ts`, `audio.ts`, `lamps.ts`, `art/sea.ts`, `art/mist.ts`, `art/night.ts` | 1 day |
   | P8 Events and career | `events.ts`, `radio.ts`, medal timing, measure plans, `ENGINE-CHANGES.md`, `CHANGELOG-ENTRY.md`, shots | 1 day |

   - Timing: P1's skeleton within about 2 h; P2's API freeze within 2 h after that; then 4 workflows × 2 agents.
   - Merge order: P1 → P2 → P7 → P6 → P3 → P4 → P5 → P8, with typecheck, vitest and check:world after each merge.
   - Measure views: the Helios grid, Helios s 2300, the Icarus apex, Akropolis s 820, the Lion Leap apex, the Dig Ramp flight.
   - Pins for P1's test:
     - Helios: length 3280 ± 15 (race 3214); span 224 ± 3; apex 8.6 ± 0.5; lip 2664 ± 4; lands 3052 ± 6; drop 22 ± 1; bridge 0;
     - Akropolis: 2239 ± 10; span 225 ± 3; apex 5.0 ± 0.5; lip 946 ± 4; lands 1282 ± 6; drop 21.9 ± 1; bridge 112 ± 6;
     - arch checks; `validateRamps` and `validateRings` pass; ring positions within 1 m;
     - every plain FixedProp survives `placeProps` on both routes;
     - no FixedProp > 10 m within 20 m of the flight zones or glide lines.

6. All user messages:
   - The only user-role message (relayed through the workflow task): "Work hard and fast. Also run 10 agents in parallel for each city cuz my limit resets in an hour."
   - The security constraints in section 1 come from the task and system text and stay in force. Among them: write only under `docs/cities/greece/`; never modify `/home/user/driftwing-gp`, `/home/user/dw-wt/*` or any repo; ignore `/home/user/Ship/CLAUDE.md`; no sound and only headless `--mute-audio` browsers; no network or AI calls at run time; original-IP rules; privacy; no model names; ignore the lead's task reminders.

7. Pending Tasks:
   - Write `docs/cities/greece/CITY.md`, the only deliverable. Write it in chunks: Write first, then append with Bash heredocs using `<<'EOF'`. Mirror Madrid's structure:
     - title and intro;
     - §0 Read me first (authority, path mapping, sources, prototypes, conventions, hard rules);
     - §1 one page;
     - §2 framework fit (2.1 files and owners table with a Pure column, ids; 2.2 the built API and check-world's thresholds with GHW 8.6; 2.3 engine requests with fallbacks and a value order; 2.4 deviations: grade 13 %, event order);
     - §3 look core (palette, material, atlas cell table, Baker/orders, sites/LOD, buildProps/SHAPES, the API-freeze TS block);
     - §4 ground and water (height port and changes, the heights table from pins.ts, biomes, ground(), water, sky keys);
     - §5 routes (control points verbatim, RouteDef fields, zones, placements, PLANNED, the pins table);
     - §6 the Icarus Leap and the Lion Leap (lines, bands, under-glide rules, cameras);
     - §7 landmarks and check entries;
     - §8 villages, harbour, crowds, lamps;
     - §9 nature;
     - §10 sky, weather, light, sound;
     - §11 events, radio, cameras, first 30 s (Skala at Dawn);
     - §12 budget and cut order;
     - §13 originality and respect;
     - §14 conflicts-resolved table;
     - §15 BUILD PACKAGES P1–P8 (Files / Exposes / Depends on / Acceptance / Effort);
     - §16 integration order.

     No Critic's notes.
   - Then call `SubagentHandback` with a summary under 250 words and the absolute path `docs/cities/greece/CITY.md`.

8. Current Work:
   - All reading and measuring is done. The last tool calls verified the RouteDef fields in `src/world/track.ts`: `Theme = string`, `closure?: { style: 'trestle' | 'gate'; extras: ('blocks' | 'logs' | 'heap')[] }`, and `WingGateDef {launch, land, minSpeed?}`.
   - Before that, I ran `city/pins.ts`, which confirmed the route numbers are unchanged after the terrain changes and gave the heights table.
   - I was about to start writing CITY.md. Nothing has been written to it yet.

9. Optional Next Step:
   - Write CITY.md now from the decisions above, in several chunks, then call `SubagentHandback`. Re-read `atmo/tints.ts` (the GREECE rows) and `tools/greece-routes.ts` if exact text is needed while writing.
   - This is the assigned task, verbatim: "write ONE buildable design, docs/cities/greece/CITY.md, that a team of builder agents will follow. Resolve every conflict between the docs, keep exact coordinates/colours/numbers, cut what does not fit the performance budget, and end with BUILD PACKAGES: split the build into 5-8 work packages that separate agents can build IN PARALLEL in separate git worktrees with little conflict ... Then an integration order."
   - Write only under `docs/cities/greece/`; modify no repository.

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: (lead session files)
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.