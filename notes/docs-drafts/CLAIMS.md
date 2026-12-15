# Claims and their sources

Every factual claim in the five drafts, one per line, with what supports it at commit `6529ff75` (branch `integrate/gameplay-main`).

How to read it:

- Each line is `draft:line | claim | sources`.
- A source written `path:line` is that file at `6529ff75` (`git show 6529ff75:<path>`). "At 6529ff75" after a doc's name means the old version of that doc, which these drafts replace.
- **Brief** means the facts given with this task: the build holds no API keys; nothing calls an AI service while you play; AI-made files are made ahead of time and ship as files; there are no payments, tips, ads, tracking or monetisation; the game runs offline; there is no account or sign-in; the radio voices will be made with ElevenLabs' built-in voices before release; nothing else was made with a sponsor tool; the three Blender models are the owner's own.
- **Counted** means worked out by importing the game's own modules with `tsx` in a detached worktree at `6529ff75` (cities from `src/cities/index.ts`, routes from `src/world/routes.ts`, cups and events from `src/game/events.ts`, time trials from `src/game/timeTrial.ts`, cars from `src/car/carDefs.ts`, radio from `src/game/radio.ts`).
- **git** means the commit history up to `6529ff75`.
- **[after bake]** marks a claim that is only true once the ElevenLabs voice files are in `public/voice/`. At `6529ff75`, `public/voice/index.json` is `[]`.
- `{{...}}` placeholders are not claims. Advice ("slide through the corners") is not listed.

## README.md

README.md:3 | An original 3D racing game for the browser. | package.json:5; index.html:42; src/car/carDefs.ts:1–2; src/game/roster.ts:1–2
README.md:3 | Made from scratch for OpenGame Game Jam #1. | PLAN.md:30; git: first commit f73de2cb "Initial commit", 2026-12-03
README.md:5 | Every race chases the sun: the light, sky and weather sweep through the day while you race. | src/game/events.ts:1–3; src/render/tod.ts:1–2; package.json:5
README.md:5 | Drifting fills your nitro. | src/game/boost.ts:1, 5; src/game/race.ts:155–161
README.md:5 | Wing gates and ramps launch you into the air for free. | src/world/placements.ts:7–8; PLAN.md:20; src/game/race.ts:896–910, 1013–1027 (a gate checks only speed and angle; nothing is spent)
README.md:5 | In the air you steer, dive and climb. | src/car/physics.ts:769–773; src/game/boost.ts:18–20
README.md:7 | The tour has ten places, in this order: Japan (Lake Kagami), Amazon (Sumaúma Falls), Rome, Everest, New York, San Francisco, Wild West (Sundown Mesas), Madrid, Greece (Helionisos), Venice. | src/cities/index.ts:19; src/cities/japan/index.ts:14–15; src/cities/amazon/index.ts:17–18; src/cities/rome/names.ts:5–6; src/cities/everest/index.ts:17; src/cities/newyork/index.ts:16; src/cities/baycity/index.ts:17; src/cities/wildwest/index.ts:16–17; src/cities/madrid/index.ts:16; src/cities/greece/index.ts:17–18; src/cities/venice/index.ts:17; counted: 10 cities
README.md:7 | Helionisos is a Greek island. | src/cities/greece/index.ts:1
README.md:7 | Some places are real and keep their names; some are invented. | src/cities/rome/index.ts:3–4; src/cities/newyork/index.ts:3–4; src/cities/japan/index.ts:1–3; src/cities/amazon/index.ts:1–2; src/cities/wildwest/index.ts:1–2; src/cities/greece/index.ts:1
README.md:7 | Every route, event, car and character is invented. | src/cities/rome/index.ts:3–4; src/cities/japan/index.ts:2–3; src/cities/amazon/index.ts:3–4; src/cities/everest/index.ts:4; src/cities/newyork/index.ts:3–4; src/cities/baycity/index.ts:4; src/cities/wildwest/index.ts:3–4; src/cities/madrid/index.ts:3; src/cities/greece/index.ts:3–4; src/cities/venice/index.ts:3; src/car/carDefs.ts:1–2; src/game/roster.ts:1–2
README.md:7 | Each place has a sprint, a circuit and a cup of five events. | counted: 20 routes, one sprint and one circuit per city; 10 cups of 5 events
README.md:7 | Every event moves the sky from its own start time to its own end time, and some bring the weather in with them. | src/game/events.ts:1–3; src/render/tod.ts:1–2; src/game/race.ts:327
README.md:9 | Runs in a desktop browser with keyboard and mouse; a controller works too. | index.html:42; src/core/input.ts:24–39, 198–215; src/ui/padnav.ts:1–3
README.md:10 | No install, account, sign-in or email. | Brief; README.md:10 at 6529ff75 (unchanged); vite.config.ts:3–5 (a static site); `git grep` finds no "email" or "mailto" in src/ or index.html
README.md:10 | No payments, ads or tracking. | Brief
README.md:11 | Everything is in the build: it starts and races with the internet off. | Brief; scripts/playtest.mjs:5–7; scripts/check-build.mjs:5, 64–69
README.md:15 | The built game is dist/index.html, served by any static web server. | vite.config.ts:3–8 ("relative paths so dist/ runs from any folder or host"); scripts/check-build.mjs:2
README.md:15 | Click Drive and you're racing. | src/ui/title.ts:36; scripts/playtest.mjs:13
README.md:15 | Drive always starts the next career event you still have to win. | src/game/careerRules.ts:87–94
README.md:19 | Accelerate: W or ↑; right trigger. | src/core/input.ts:25, 204, 212
README.md:20 | Brake and reverse: S or ↓; left trigger. | src/core/input.ts:13, 26, 205, 213
README.md:21 | Steer: A / D or ← / →; left stick. | src/core/input.ts:27–28, 203, 208–209
README.md:22 | Drift (handbrake): Space; A. | src/core/input.ts:14, 29, 206, 214
README.md:23 | Nitro (hold): N or Left Shift; LB, RB or B. | src/core/input.ts:31, 206, 215; src/ui/settings.ts:152
README.md:24 | Rewind (hold): Q or Backspace; X. | src/core/input.ts:15, 35, 162
README.md:25 | Respawn on the road: R; d-pad up. | src/core/input.ts:33, 162; src/game/race.ts:663
README.md:26 | Restart the event: Enter; Back. | src/core/input.ts:34, 162 (button 8), 21 (labelled "Back")
README.md:27 | Change camera: C; Y. | src/core/input.ts:32, 162
README.md:28 | Pause: Esc or P; Start. | src/core/input.ts:36, 162 (button 9), 21 (labelled "Start")
README.md:29 | Photo mode: F; d-pad down. | src/core/input.ts:37, 162
README.md:30 | Hide the HUD: H; no controller button. | src/core/input.ts:21, 38
README.md:22–28 | On a PlayStation pad the same buttons are cross, circle, square and triangle (A, B, X, Y), L1 and R1 (LB, RB), and Create and Options (Back, Start). | src/core/input.ts:18–21 ("standard mapping"), 162, 206 (the code reads the browser's standard gamepad button indices: 0–3, 4–5, 8–9); the PlayStation names are the standard layout's, not from the code
README.md:32 | In the air, Accelerate dives, Brake climbs and Steer banks the wing. | src/car/physics.ts:769–773; src/game/boost.ts:18–20
README.md:32 | C cycles the Chase, Far chase, Hood and Bumper cameras. | src/game/camera.ts:10; src/main.ts:785–789
README.md:32 | Rewind goes back up to 6 seconds. | src/game/race.ts:424–425, 1099
README.md:32 | R and Enter each take a single frame. | scripts/playtest.mjs:14–15
README.md:32 | Settings → Controls remaps every action, with two keys each. | src/ui/settings.ts:41, 52, 136, 143, 176–180
README.md:32 | On a touch screen, a NITRO button appears. | src/ui/hud.ts:140–149; src/ui/style.css:119; src/main.ts:267; src/core/input.ts:87, 200
README.md:34 | Only drifting fills the nitro bar. | src/game/race.ts:155–161, 341–343
README.md:34 | About 5 seconds of full drifting fills it. | src/game/boost.ts:5
README.md:34 | Some cars fill it faster than others. | src/game/gameplay.ts:28–61 (boostFill from 0.8 to 1.45); src/game/race.ts:160
README.md:34 | Nitro burns on the ground, and a full bar lasts 2.5 seconds. | src/game/boost.ts:7; src/game/race.ts:467–481
README.md:34 | Wing gates and ramps cost nothing. | src/world/placements.ts:7–8; PLAN.md:20; src/game/race.ts:896–910, 1013–1027
README.md:34 | A wing gate opens when you reach it fast and lined up: about 94 km/h at most gates. | src/game/race.ts:1013–1027 (a closed gate needs its minSpeed + 2 m/s and a heading within 0.45 − 0.07 rad); src/world/track.ts:287, 291, 644 (default minSpeed 24 m/s, so 26 m/s = 93.6 km/h); counted: 23 gates, of which three ask less (src/cities/amazon/routes.ts:32; src/cities/baycity/routes.ts:85; src/cities/everest/routes.ts:68)
README.md:34 | Cross a ramp at about 80 km/h or more and you fly. | src/world/placements.ts:7–8, 84–89 (RAMP.wingSpeed 22 m/s = 79.2 km/h); src/game/race.ts:896–908
README.md:34 | Diving trades height for speed; climbing bleeds speed away. | src/game/boost.ts:18–20; src/car/physics.ts:22–25
README.md:34 | Bank past 60° and the wing folds. | src/car/physics.ts:20–21; src/game/boost.ts:20
README.md:34 | Glowing rings add speed. | src/game/boost.ts:14; src/world/placements.ts:1
README.md:34 | Land straight on the road and the car boosts by itself: 1.5 s for a clean landing, 2 s for a perfect one, 0.25 s more per ring. | src/car/physics.ts:1011–1024; src/game/boost.ts:11–13
README.md:34 | Rivals drift, burn nitro and fly too. | src/game/race.ts:155–156, 467–477, 896–899, 1075–1084; PLAN.md:21
README.md:36 | Every menu works with a controller: the d-pad or left stick moves, A chooses, B goes back, the bumpers change tab and the right stick scrolls. | src/ui/padnav.ts:1–3; src/main.ts:1803
README.md:36 | The tips and the title's help switch to the controller's buttons once you use one. | src/ui/title.ts:53–62; src/main.ts:603–604, 806, 1803–1806
README.md:38 | F opens photo mode in a race, in the pause menu, on the results and in a replay. | src/main.ts:1111, 1131–1132, 1141
README.md:38 | Photo mode moves the camera and changes the lens, the time of day, the depth of field, the filter and the frame. | src/ui/photo.ts:81, 172–176, 195, 205–207
README.md:38 | Save photo downloads a PNG at least 1920 pixels wide. | src/main.ts:1232; src/ui/photo.ts:291; scripts/playtest.mjs:17–18
README.md:40 | The results have a Replay button. | src/ui/results.ts:119
README.md:40 | The pause menu's Watch replay plays the last 20 seconds. | src/ui/results.ts:199, 217; src/main.ts:95, 1401
README.md:40 | In a replay, Space plays or pauses, ← and → skip 5 s, ↑ and ↓ change the speed, C changes the camera, F opens photo mode, H hides the bar and Esc leaves. | src/main.ts:1107–1121; src/core/input.ts:24–39; src/ui/replay.ts:126
README.md:40 | Tab and Shift+Tab change the car you follow. | src/ui/replay.ts:151–154
README.md:40 | On a controller, A plays or pauses, the bumpers or the d-pad skip, the triggers change the speed, X follows the next car and B leaves. | src/main.ts:1547–1559
README.md:40 | The TV director cuts between trackside, chase, onboard and helicopter shots, and to a dramatic angle whenever the car glides. | src/game/director.ts:1–3, 14–21
README.md:44 | You need Node.js 22.12 or newer; Vitest asks for 22, 24, or 26 and up. | package-lock.json:1988 (Vite: ^20.19.0 or >=22.12.0), 2075 (Vitest: ^22.12.0, ^24.0.0 or >=26.0.0); .github/workflows/pages.yml:26
README.md:54 | npm run dev serves the game at http://localhost:5173 and reloads it when the code changes. | package.json:9 (plain `vite`: Vite's default port, which vite.config.ts:13 leaves alone); README.md:48 at 6529ff75
README.md:58 | npm run build builds dist/ with checks that fail it: scenery within 4 m of the road or a glide path, a missing file, anything shaped like a key, anything loaded from another website, more than 40 MB to the first frame or 150 MB in all. | package.json:10; scripts/check-world.ts:1–3; scripts/check-build.mjs:1–6, 35–47, 64–69, 82, 95–97, 99–102
README.md:59 | npm run preview serves dist/ at http://localhost:4173. | package.json:11
README.md:60 | npm test runs the unit tests with Vitest. | package.json:13
README.md:61 | npm run typecheck checks the game, the tests and the scripts. | package.json:12; tsconfig.json:17
README.md:62 | npm run playtest plays the built game in a muted headless browser (Chromium) that blocks every other website, and checks the first frame, one click to racing, respawn and restart timing, GPU memory over ten restarts, pause, photo mode, the pause menu's replay, a hidden tab, window resizing, an autopilot race to the finish and its replay, and frame rates per preset. | package.json:14; scripts/playtest.mjs:1–24
README.md:62 | -- --quick skips the last two; -- --shots takes the store screenshots instead, into store/. | scripts/playtest.mjs:3, 22–24, 38–41, 173–176; scripts/playtest/shots.mjs:1–2
README.md:64 | ?quality=low|medium|high|ultra forces a preset and turns dynamic resolution off. | src/main.ts:248–253; src/render/quality.ts:50
README.md:64 | ?autopilot=1 lets the game drive itself. | src/main.ts:203
README.md:64 | ?fps shows the frame rate. | src/main.ts:2065–2067
README.md:64 | maxdt=1 and event=<id> work only with ?test. | src/main.ts:70–73, 398–400
README.md:64 | maxdt=1 lets slow software renderers run the race at real speed. | src/main.ts:71–73; scripts/playtest.mjs:25–26
README.md:64 | event=<id> makes Drive start that event. | src/main.ts:398–400
README.md:66 | Every push to main runs the type check, the unit tests, the build and the quick playtest, then publishes dist/ to GitHub Pages. | .github/workflows/pages.yml:1, 5–7, 28–38, 40–41
README.md:70 | One sponsor tool made files for the game: ElevenLabs, for the radio voices of the crew chief and the four voiced rivals. [after bake] | Brief; src/game/roster.ts:19, 23, 28, 33, 38; src/game/radio.ts:95–97; scripts/gen-voice.ts:1
README.md:70 | The voices are made ahead of time on the developer's computer and ship as MP3 files in public/voice/. [after bake] | Brief; scripts/gen-voice.ts:1–3, 27, 171; scripts/sponsor/common.ts:2
README.md:70 | The game never calls an AI service. | Brief; scripts/gen-voice.ts:2; src/audio/audio.ts:714, 790, 805 and src/core/assets.ts:16, 25–28 (the only fetch calls in src/, all to the game's own folder)
README.md:70 | No key goes into the build; the scripts read keys from environment variables. | Brief; scripts/sponsor/common.ts:2–3, 94–107
README.md:70 | npm run build fails if anything shaped like a key gets into dist/. | scripts/check-build.mjs:35–58, 99–102
README.md:70 | Without the voice files, the same lines show as subtitles. | src/game/radio.ts:2–4; src/audio/audio.ts:794; src/main.ts:274
README.md:72 | Nothing else in the game was made with AI. | Brief; public/audio/index.json and public/art/index.json are `{}`; public/models/index.json lists only the three Blender models
README.md:74 | The car body, the winner's trophy and the garage turntable are the project's own models, made in Blender 5.3 by scripts/blender/build_models.py and saved in public/models/. | Brief; scripts/blender/build_models.py:1–7; public/models/index.json; src/car/blenderShell.ts:1, 33–36; src/main.ts:692; src/ui/trophy.ts:53–58
README.md:74 | npm run gen:blender makes them again and expects Blender at /Applications/Blender.app. | package.json:20; scripts/blender/build_models.py:9–10
README.md:75 | Engines, effects and the crowd are synthesised in code while you play. | src/audio/audio.ts:1–5; src/audio/crowd.ts:1–2; src/audio/flightSound.ts:1–3
README.md:75 | There is no music track. | scripts/gen-music.ts:7; public/audio/index.json is `{}`; src/audio/audio.ts:43–49 (music plays only from baked files)
README.md:76 | Everything else, from the wheels and wings to the cities, the sky, the water and the weather, is made in code. | src/car/carModel.ts:1–2; src/car/blenderShell.ts:64–69; the ten city credit lines (see CREDITS.md:19 below); src/render/sky.ts:1–2; src/render/water.ts:1–2; src/render/tod.ts:1–2
README.md:78 | The voice script's dry run needs no key and shows what it would make and how many characters of text that is. | scripts/gen-voice.ts:5, 173–197, 290
README.md:81 | `npm run gen:voice -- --dry-run` runs that dry run. | package.json:15; scripts/gen-voice.ts:5
README.md:87 | The real run reads the key from ELEVENLABS_API_KEY in the environment. | scripts/gen-voice.ts:6, 291
README.md:92 | gen:voice uses ELEVENLABS_API_KEY and makes the radio lines; --design designs each character's voice from their written brief. | scripts/gen-voice.ts:1, 8, 47, 291
README.md:92 | In this build, gen:voice made the radio voices. [after bake] | Brief; public/voice/index.json is `[]` at 6529ff75
README.md:93 | gen:sfx uses ELEVENLABS_API_KEY and makes ambient sound beds and a few signature sound effects; nothing of it is in this build. | scripts/gen-sfx.ts:1–2, 8, 210; public/audio/index.json is `{}`; Brief
README.md:94 | gen:music uses ELEVENLABS_API_KEY and makes a title theme, three race tracks and a results track; nothing of it is in this build. | scripts/gen-music.ts:1, 10, 39–59, 116; public/audio/index.json is `{}`; Brief
README.md:95 | gen:images uses FAL_KEY and makes the loading art, route postcards and character portraits; nothing of it is in this build. | scripts/gen-images.ts:1–3, 10, 238; public/art/index.json is `{}`; Brief
README.md:96 | gen:models uses MESHY_API_KEY and makes a winner's trophy; nothing of it is in this build. | scripts/gen-models.ts:1–2, 7, 18–20, 79; public/models/index.json (Blender files only); Brief
README.md:98 | Each script skips what it has already made; --only makes just those items and --force remakes them. | scripts/sponsor/common.ts:75–90, 278–285; scripts/gen-voice.ts:8–9, 311–312
README.md:98 | A script keeps a file in public/ that it didn't make unless you add --force, so gen:models leaves the Blender trophy alone. | scripts/sponsor/common.ts:279–285, 301–305; scripts/gen-models.ts:22–24; scripts/gen-voice.ts:313–317; public/models/trophy.glb exists and there is no sponsor-log/ at 6529ff75
README.md:98 | Everything a script makes is recorded in sponsor-log/. | scripts/sponsor/common.ts:2–4, 13
README.md:102 | TypeScript, three.js (WebGL2) and postprocessing, bundled with Vite, with no UI framework. | package.json:24–37; index.html:42
README.md:106 | main.ts runs the title, race, pause, photo mode, replays and results. | src/main.ts:1098–1145
README.md:107 | car/ holds the physics (120 Hz), the cars built in code and the Blender body fitted to each. | src/car/physics.ts:14; src/car/carModel.ts:1–2; src/car/blenderShell.ts:1–3, 64–66
README.md:108 | cities/ has one folder per city with its land, routes, events, radio and art. | git ls-tree 6529ff75 src/cities/<city>/ (each of the ten has land.ts, routes.ts, events.ts, radio.ts and art.ts)
README.md:109 | core/ holds input, saves and the list of files made ahead of time. | src/core/input.ts; src/core/save.ts; src/core/assets.ts:1–4
README.md:110 | world/ holds routes, road, terrain, scenery, ramps and rings, and their placement rules. | src/world/routes.ts; src/world/roadMesh.ts; src/world/terrainMesh.ts; src/world/scenery.ts; src/world/placements.ts:1–2
README.md:111 | render/ holds sky, time of day, water, nitro flames, tyre smoke, post-processing and quality presets. | src/render/sky.ts:1; src/render/tod.ts:1; src/render/water.ts:1; src/render/boostFx.ts:1; src/render/tyreFx.ts:1; src/render/post.ts:1; src/render/quality.ts:27
README.md:112 | game/ holds race rules, nitro and flight, AI rivals, career, time trials, cameras, radio and replays. | src/game/race.ts; src/game/boost.ts:1–2; src/game/flight.ts; src/game/ai.ts; src/game/careerRules.ts:1; src/game/timeTrial.ts:1; src/game/camera.ts:10; src/game/radio.ts:1; src/game/replay.ts:1
README.md:113 | audio/ holds engines, effects, the crowd and flight sounds, synthesised with Web Audio. | src/audio/audio.ts:1–5; src/audio/crowd.ts:1–2; src/audio/flightSound.ts:1–3
README.md:114 | ui/ holds the HUD, title, career, garage, settings, photo mode, replay bar and results screens. | git ls-tree 6529ff75 src/ui/ (hud.ts, title.ts, career.ts, garage.ts, settings.ts, photo.ts, replay.ts, results.ts)
README.md:115 | public/ ships the radio voices and the Blender models as they are. | public/voice/index.json; public/models/index.json
README.md:116–119 | scripts/, tests/, docs/ and store/ hold the build checks, playtests and sponsor scripts; the unit tests; the gameplay and city notes; the store page and screenshots. | git ls-tree 6529ff75 scripts/ tests/ docs/ store/ (78 test files; docs/GAMEPLAY.md and docs/cities/<city>/; store/STORE_PAGE.md and PNG screenshots)
README.md:122 | PLAN.md, CHANGELOG.md and CREDITS.md exist. | git ls-tree 6529ff75 (repository root)
README.md:126 | The code is under the Mozilla Public License 2.0. | package.json:7; LICENSE
README.md:126 | Fonts and libraries keep their own licences. | package-lock.json:480, 489 (OFL-1.1), 1810 (Zlib), 1871 (MIT)

## STORE_PAGE.md

STORE_PAGE.md:3 | npm run build prints the two sizes (to the first frame, and in all). | scripts/check-build.mjs:95
STORE_PAGE.md:3 | npm run playtest -- --shots makes the screenshots in store/. | scripts/playtest.mjs:3, 38–41, 173–176; scripts/playtest/shots.mjs:1–2
STORE_PAGE.md:7 | The game is called Driftwing GP. | package.json:5; index.html:42; README.md:1 at 6529ff75
STORE_PAGE.md:11 | Chase the sun round the world; drift for nitro; fly the shortcuts. | src/game/events.ts:1–3; src/cities/index.ts:19; src/game/race.ts:341–343; src/world/track.ts:751–758; docs/GAMEPLAY.md:714
STORE_PAGE.md:15 | A 3D world-tour racer for the browser: every race sweeps through the time of day, drifting fills your nitro, and wing gates and ramps launch you into the air for free. | package.json:5; src/game/events.ts:1–3; src/game/race.ts:155–161; src/world/placements.ts:7–8; PLAN.md:20
STORE_PAGE.md:19 | Click Drive and you're racing. | src/ui/title.ts:36; scripts/playtest.mjs:13
STORE_PAGE.md:19 | No install and no account. | Brief
STORE_PAGE.md:19 | No loading screen between restarts. | scripts/playtest.mjs:14–15 (Enter restarts in one frame)
STORE_PAGE.md:21 | An arcade racing game on a world tour of ten places, from Japan to Venice. | PLAN.md:20; store/STORE_PAGE.md:69 at 6529ff75 (the Arcade tag); src/cities/index.ts:19; counted: 10 cities
STORE_PAGE.md:21 | Japan's place is a lakeside shrine town; Venice has canals. | src/cities/japan/index.ts:1–2; src/cities/venice/index.ts:1
STORE_PAGE.md:23 | The light, sky and weather move while you drive. | src/game/events.ts:1–3; src/render/tod.ts:1–2
STORE_PAGE.md:23 | One event is two laps before the sun sinks into a volcano's crater. | src/cities/japan/events.ts:70–75; src/cities/japan/index.ts:1–2
STORE_PAGE.md:23 | In one event the sun goes down between the towers of a red suspension bridge. | src/cities/baycity/events.ts:3–4, 35–39; src/cities/baycity/index.ts:2–3
STORE_PAGE.md:23 | One event is three laps of Venice at night, with fireworks over the water. | src/cities/venice/events.ts:45–49
STORE_PAGE.md:24 | Drifting is the only thing that fills the nitro bar. | src/game/race.ts:155–161, 341–343
STORE_PAGE.md:25 | Reach a wing gate fast and straight, and the car launches, unfolds its wing and glides the shortcut. | src/game/race.ts:1013–1027, 1029–1072; src/game/carView.ts:2; src/car/carModel.ts:1–2; src/world/track.ts:751–758; docs/GAMEPLAY.md:714
STORE_PAGE.md:25 | Ramps throw you into the air too. | src/game/race.ts:896–899; src/world/placements.ts:7–8
STORE_PAGE.md:25 | In the air you dive, climb and bank; rings add speed; a clean landing gives a free boost. | src/car/physics.ts:769–773, 1020–1023; src/game/boost.ts:11, 14, 18–20
STORE_PAGE.md:29 | Ten places, each with a sprint, a circuit and a cup of five events. | counted: 20 routes, one sprint and one circuit per city; 10 cups of 5 events
STORE_PAGE.md:30 | Japan, Lake Kagami: up a tunnel of torii gates towards a snow-capped volcano, and a glide over the Koi Garden. | src/cities/japan/index.ts:1–2, 14–15; src/cities/japan/routes.ts:1–3
STORE_PAGE.md:31 | Amazon, Sumaúma Falls: climb out of the rainforest and leap the gorge in front of the falls. | src/cities/amazon/index.ts:17–19; src/cities/amazon/routes.ts:1–4
STORE_PAGE.md:32 | Rome: the Eternal City at golden hour, past the great arena and round the Piazza Venezia hairpin. | src/cities/rome/names.ts:7; src/cities/rome/routes.ts:1–3
STORE_PAGE.md:33 | Everest, Chomolungma: above the clouds, through an ice cave and out of the mountain through the Sky Gate. | src/cities/everest/index.ts:1–3, 17–19
STORE_PAGE.md:34 | New York: wet streets, neon and a leap over the El, with a train timed to pass underneath. | src/cities/newyork/index.ts:18; src/cities/newyork/routes.ts:3–4; src/cities/newyork/art/train.ts:1–5
STORE_PAGE.md:35 | San Francisco: above the fog and down the hills, across a red suspension bridge more than a kilometre long and down the 20 % Cable Drop. | src/cities/baycity/index.ts:1–3, 17, 19; src/cities/baycity/routes.ts:1–6 (the 1,040 m bridge)
STORE_PAGE.md:36 | Wild West, Sundown Mesas: race the mail train into the sunset and leap the river under a natural arch. | src/cities/wildwest/index.ts:1–3, 18; src/cities/wildwest/art/rail.ts:1–3
STORE_PAGE.md:37 | Madrid: fly straight through La Caldera, a copper stadium, and race the sun down to the river. | src/cities/madrid/index.ts:1–3, 18
STORE_PAGE.md:38 | Greece, Helionisos: race the sun round a drowned volcano to the Temple of Helios. | src/cities/greece/index.ts:1–4, 19; src/cities/greece/routes.ts:1
STORE_PAGE.md:39 | Venice: hump the bridges, fly the Bacino and beat the sunset home. | src/cities/venice/index.ts:19
STORE_PAGE.md:40 | 50 events in 10 cups. | counted: 10 cups of 5 events
STORE_PAGE.md:40 | Sprints and circuits are against five rivals. | src/game/roster.ts:104–112; PLAN.md:21
STORE_PAGE.md:40 | There are drift events, a time attack and a race against the sunset in every place. | counted: 9 drift events, 1 time attack (Rome), and one sunset event in each of the 10 cups
STORE_PAGE.md:40 | Only a win moves you on. | src/game/careerRules.ts:1, 61–67; PLAN.md:22
STORE_PAGE.md:40 | Races score 25, 18, 15, 12, 10 and 8 points from first to sixth. | src/game/roster.ts:101 (POINTS), 104–112 (five rivals and you)
STORE_PAGE.md:40 | Medals run from Bronze to Zenith. | src/ui/results.ts:8; src/game/timeTrial.ts:17–19
STORE_PAGE.md:41 | Your first three career races guarantee you a podium. | src/game/rivalPace.ts:4–8; PLAN.md:22
STORE_PAGE.md:41 | After three losses on one event, the game offers a perfect run, or for a drift opens the next event. | src/game/careerRules.ts:1–3, 17–18; src/game/demo.ts:1–3
STORE_PAGE.md:41 | Rivals can be Relaxed, Normal or Fierce. | src/ui/settings.ts:115–116
STORE_PAGE.md:42 | Nine original open-wheel racers, named after seabirds. | src/car/carDefs.ts:1–2, 62, 82, 102, 122, 142, 162, 182, 202, 222; counted: 9 cars
STORE_PAGE.md:42 | You start in the balanced Albatross and win the other eight. | src/game/gameplay.ts:19–23; src/game/careerRules.ts:1, 13–15; src/ui/garage.ts:1–2
STORE_PAGE.md:42 | Each of the other cars trades a strength for a weakness. | src/game/gameplay.ts:26–27
STORE_PAGE.md:42 | The Puffin fills its nitro fastest but its nitro is weak; the Kittiwake was born to fly; the Cormorant has nitro all day but drops like a stone. | src/game/gameplay.ts:30–32, 38–40, 58–60
STORE_PAGE.md:42 | You can tune the tyre pressure, brake balance and differential, and pick the paint, accent and finish. | src/ui/garage.ts:211, 217, 223, 269–271; src/car/blenderShell.ts:53–62, 78–82
STORE_PAGE.md:43 | A crew chief and four voiced rivals talk on the radio, with subtitles. | src/game/roster.ts:19, 23, 28, 33, 38; src/game/radio.ts:95–97; src/ui/settings.ts:108; src/core/save.ts:96
STORE_PAGE.md:43 | Rivals drift, burn nitro and fly the gates and ramps too. | src/game/race.ts:155–156, 467–477, 896–899, 1075–1084
STORE_PAGE.md:44 | 20 time trials, one for every route, always in the starter car, against the ghost of your own best run. | src/game/timeTrial.ts:1–3, 100–110; src/game/gameplay.ts:19; src/main.ts:503–504; counted: 20 time trials
STORE_PAGE.md:45 | Hold Q to rewind up to 6 seconds, press Enter to restart in a single frame, or R to respawn on the road. | src/core/input.ts:33–35; src/game/race.ts:663, 1099; scripts/playtest.mjs:14–15
STORE_PAGE.md:46 | Photo mode has a time-of-day slider, depth of field, filters and frames, and saves PNGs at least 1920 pixels wide. | src/ui/photo.ts:174, 195, 205, 207, 291; src/main.ts:1232
STORE_PAGE.md:47 | Full replays, with a TV director that cuts between trackside, chase, onboard and helicopter shots, and to a dramatic angle whenever the car glides. | src/game/replay.ts:1–2, 8–12; src/game/director.ts:1–3, 14–21
STORE_PAGE.md:48 | The crowd cheers the green light, the finish, launches through wing gates, big flights and your clean landings. | src/audio/crowd.ts:1–2, 7–9, 98–116, 186–191 (no "every": at most three cheers ring at once, and a rival's cheer right after another only lifts that one)
STORE_PAGE.md:49 | Keyboard and mouse or a controller work in the race and in every menu; every key can be remapped. | src/core/input.ts:24–39, 198–215; src/ui/padnav.ts:1–3; src/ui/settings.ts:41, 136
STORE_PAGE.md:55–61 | The short controls table. | as README.md:19–32: src/core/input.ts:24–39, 162, 198–215; src/car/physics.ts:769–773
STORE_PAGE.md:65 | Made from scratch for OpenGame Game Jam #1, starting on 3 December 2026. | PLAN.md:30; git: f73de2cb, 2026-12-03
STORE_PAGE.md:65 | The commit history on GitHub shows the whole build. | CHANGELOG.md:3; git: 940 commits from f73de2cb to 6529ff75
STORE_PAGE.md:65 | The cities, the sky and water, the cars' wheels and wings, and every sound but the radio voices are made in code. | the ten city credit lines (see CREDITS.md:19 below); src/render/sky.ts:1–2; src/render/water.ts:1–2; src/car/carModel.ts:1–2; src/car/blenderShell.ts:64–69; src/audio/audio.ts:1–5; src/audio/crowd.ts:1–2; public/audio/index.json is `{}`
STORE_PAGE.md:65 | The car body, the trophy and the garage turntable are the project's own Blender models. | Brief; scripts/blender/build_models.py:1–7; public/models/index.json
STORE_PAGE.md:65 | The game runs offline, needs no account or sign-in, sends nothing anywhere, and has no payments, tips, ads or tracking. | Brief; scripts/playtest.mjs:5–7; scripts/check-build.mjs:64–69
STORE_PAGE.md:69 | ElevenLabs made the radio voices of the crew chief and the four voiced rivals, ahead of time, and the files ship with the game. [after bake] | Brief; scripts/gen-voice.ts:1–3; src/game/roster.ts:19–41
STORE_PAGE.md:69 | Nothing calls an AI service while you play, and no key is in the build. | Brief; scripts/check-build.mjs:35–58; src/audio/audio.ts:714, 790, 805; src/core/assets.ts:16
STORE_PAGE.md:70 | No sound effects, music or images were made with ElevenLabs or fal.ai, and nothing with Meshy; the repository has scripts for those tools. | Brief; public/audio/index.json and public/art/index.json are `{}`; public/models/index.json (Blender files only); package.json:16–19
STORE_PAGE.md:71 | The code was written with Claude (Anthropic) as the project's engineer, as the credits say. | CREDITS.md:10 at 6529ff75; src/ui/credits.ts:14
STORE_PAGE.md:73 | SPONSOR_USAGE.md is in the repository. | git ls-tree 6529ff75 (repository root); the SPONSOR_USAGE.md draft replaces it
STORE_PAGE.md:77 | Primary genre: Racing & sports. | PLAN.md:27; store/STORE_PAGE.md:64 at 6529ff75
STORE_PAGE.md:78 | Sponsor track: ElevenLabs, for the radio voices. [after bake] | Brief; PLAN.md:26
STORE_PAGE.md:82 | The tags. | store/STORE_PAGE.md:69 at 6529ff75 (unchanged)
STORE_PAGE.md:86 | A static build, served from any web server. | vite.config.ts:3–5
STORE_PAGE.md:86 | The build fails if it passes 40 MB to the first frame or 150 MB in all. | scripts/check-build.mjs:4, 95–97, 99–102
STORE_PAGE.md:87 | Needs WebGL2: a recent desktop Chrome, Edge, Firefox or Safari. | index.html:42
STORE_PAGE.md:88 | Quality presets run from Low to Ultra. | src/render/quality.ts:27, 50; src/ui/settings.ts:92
STORE_PAGE.md:88 | On the first visit, Auto measures your graphics card and picks a preset. | src/ui/settings.ts:93; src/main.ts:2100–2124; src/render/quality.ts:52–73
STORE_PAGE.md:88 | Dynamic resolution holds the frame rate. | src/render/quality.ts:75–76; src/ui/settings.ts:94
STORE_PAGE.md:88 | Settings → Graphics changes the preset and can show the frame rate, as can ?fps. | src/ui/settings.ts:52, 89–97; src/main.ts:2065–2067
STORE_PAGE.md:89 | Everything is in the build: it starts and races with the internet off. | Brief; scripts/playtest.mjs:5–7
STORE_PAGE.md:90 | Sound starts on the first click and can be turned down in Settings → Audio. | src/audio/audio.ts:4–5; scripts/playtest.mjs:7; src/ui/settings.ts:101–108
STORE_PAGE.md:91 | The race pauses when you switch to another tab or window. | src/main.ts:386–392 (a hidden tab pauses the race; leaving the window pauses it except during the countdown)
STORE_PAGE.md:92 | Settings → Driving → Open all events opens every career event. | src/ui/settings.ts:112, 129
STORE_PAGE.md:93 | Progress saves in this browser only; Settings → Save can export it to a file and import it again. | src/ui/settings.ts:52, 194–196, 205–209, 211–229

## SPONSOR_USAGE.md

SPONSOR_USAGE.md:3 | ElevenLabs is the one sponsor tool that made files for the game, for the radio voices, ahead of time only. [after bake] | Brief; scripts/gen-voice.ts:1–3
SPONSOR_USAGE.md:3 | A script on the developer's computer asked ElevenLabs for each line, and the files ship with the game. [after bake] | Brief; scripts/gen-voice.ts:318–327, 349; scripts/sponsor/common.ts:2
SPONSOR_USAGE.md:5 | Nothing in the game calls an AI service while you play. | Brief; scripts/gen-voice.ts:2
SPONSOR_USAGE.md:5 | The build makes no requests to other websites; the offline playtest blocks every other address and fails if the game tries one. | scripts/playtest.mjs:5–7; scripts/check-build.mjs:64–69; src/core/assets.ts:16, 25–28; src/audio/audio.ts:790, 805
SPONSOR_USAGE.md:6 | No key is in the build; keys are read from environment variables, only while a script runs. | Brief; scripts/sponsor/common.ts:2–3, 94–107; scripts/check-build.mjs:35–58
SPONSOR_USAGE.md:7 | Every file a script makes is logged in sponsor-log/<tool>.json, with the text, model and voice that made it. | scripts/sponsor/common.ts:2–4, 13; scripts/gen-voice.ts:327
SPONSOR_USAGE.md:8 | No payments, tips, ads, tracking, accounts or sign-in. | Brief
SPONSOR_USAGE.md:12 | Tess Marlow is the crew chief; Marisol "Mags" Ferro, Nyx Calder, Dario Venn and Celeste Arden talk back. | src/game/roster.ts:19, 23, 28, 33, 38; src/game/radio.ts:95–97
SPONSOR_USAGE.md:12 | Hollis Rook and Pia Okafor have no voice. | src/game/roster.ts:43, 48 (voiced: false); VOICE_LINES.md:7
SPONSOR_USAGE.md:23 | The voices are ElevenLabs' own built-in voices, one per character. [after bake] | Brief only; scripts/gen-voice.ts:108, 264–284 (one voice cast per character)
SPONSOR_USAGE.md:23 | scripts/gen-voice.ts holds a written brief for each character. | scripts/gen-voice.ts:47, 159
SPONSOR_USAGE.md:24 | The files are MP3s (44.1 kHz, 64 kbps) named public/voice/<line id>.mp3. | scripts/gen-voice.ts:27, 171
SPONSOR_USAGE.md:24 | public/voice/index.json lists them, and the game reads it before it fetches any voice. | scripts/gen-voice.ts:346–349; src/audio/audio.ts:788–806
SPONSOR_USAGE.md:25 | The lines are in src/game/radio.ts and in each city's radio.ts. | src/game/radio.ts:7, 93; git ls-tree: src/cities/<city>/radio.ts in all ten cities
SPONSOR_USAGE.md:25 | Every line shows as a subtitle while Settings → Audio → Radio subtitles is on, which it is at first. | src/main.ts:274; src/ui/settings.ts:101, 108; src/core/save.ts:96
SPONSOR_USAGE.md:25 | The game reads the same with or without the voice files. | src/game/radio.ts:2–4; src/audio/audio.ts:794
SPONSOR_USAGE.md:26 | With eleven_v3 or eleven_v4, some lines carry an audio tag such as [excited], [calm] or [sighs]; the fallback model gets the plain text. | scripts/gen-voice.ts:95–106, 132–138, 309, 333–337
SPONSOR_USAGE.md:27 | sponsor-log/voice.json records each line's text, the text sent, the model, the voice, the file's size and the date. | scripts/gen-voice.ts:327
SPONSOR_USAGE.md:27 | scripts/sponsor/voices.json records which voice plays which character. | scripts/gen-voice.ts:31, 108, 167, 281
SPONSOR_USAGE.md:31 | The repository has scripts for ElevenLabs sound effects and music, fal.ai images and a Meshy model. | package.json:16–19; scripts/gen-sfx.ts:1–2; scripts/gen-music.ts:1–2; scripts/gen-images.ts:1–3; scripts/gen-models.ts:1–2
SPONSOR_USAGE.md:31 | None of them made anything for this build: public/audio/index.json and public/art/index.json are empty, and public/models/ holds only the Blender models. | Brief; public/audio/index.json and public/art/index.json are `{}`; public/models/index.json lists f1_chassis, trophy and turntable (scripts/blender/build_models.py:4–7)
SPONSOR_USAGE.md:33 | The plan for sound was the engines, crowd cheers and voice lines from ElevenLabs' free plan. | PLAN.md:26
SPONSOR_USAGE.md:33 | The voices use that plan's character allowance. | PLAN.md:26; VOICE_LINES.md:5; Brief
SPONSOR_USAGE.md:33 | Everything else is made in code, apart from the three Blender models. | Brief; src/core/assets.ts:1–4
SPONSOR_USAGE.md:34 | Engines, tyres, wind, impacts, the crowd, the nitro, the wing and the interface are synthesised live with the Web Audio API. | src/audio/audio.ts:1–5, 634–645; src/audio/crowd.ts:1–2; src/audio/flightSound.ts:1–3
SPONSOR_USAGE.md:34 | There is no music track; without music files the game races to its engines alone. | scripts/gen-music.ts:7; public/audio/index.json is `{}`
SPONSOR_USAGE.md:35 | The route postcards are drawn in code; there is no AI-made key art, postcard or portrait. | src/ui/postcard.ts:1–3; public/art/index.json is `{}`; Brief
SPONSOR_USAGE.md:36 | The car body, the trophy and the turntable are the project's own, made in Blender 5.3 with scripts/blender/build_models.py. | Brief; scripts/blender/build_models.py:1–7
SPONSOR_USAGE.md:36 | Every city's buildings and landmarks are built in code. | the ten city credit lines (see CREDITS.md:19 below); scripts/gen-models.ts:2–3
SPONSOR_USAGE.md:37 | The game reads each folder's index.json and uses its own code-made sounds and drawings for anything not listed. | src/core/assets.ts:1–4, 12–28
SPONSOR_USAGE.md:41 | The scripts read keys only from environment variables, set in the terminal for one command (ELEVENLABS_API_KEY or ELEVEN_API_KEY for the voices). | scripts/sponsor/common.ts:2–3, 94–107 (105: "Set it in your terminal for this one command"); scripts/gen-voice.ts:291
SPONSOR_USAGE.md:42 | They never write a key to a file, print only its first three and last two characters, and take the key out of any error message. | scripts/sponsor/common.ts:2–3, 99, 109, 111–116, 165, 170, 177–178
SPONSOR_USAGE.md:43 | .env and .env.* files are in .gitignore. | .gitignore:3–4
SPONSOR_USAGE.md:44 | The game's own code never talks to ElevenLabs or any other website; every file it fetches comes from its own folder, and for the voices that's ./voice/index.json and ./voice/<id>.mp3. | src/audio/audio.ts:714, 790, 805; src/core/assets.ts:16, 25–28 (the only fetch calls in src/)
SPONSOR_USAGE.md:45 | npm run build scans every text file in dist/ and fails on key shapes and sponsor key names (sk_, Bearer, FAL_KEY, ELEVEN, MESHY, xi-api-key, hard-coded keys, Google API keys), and on anything loaded from another website. | scripts/check-build.mjs:35–58, 64–69, 99–102
SPONSOR_USAGE.md:46 | Every push to main runs that build and the offline playtest before the game is published. | .github/workflows/pages.yml:1, 5–7, 32–34, 40–41
SPONSOR_USAGE.md:47 | The log and the cast list hold voice names and ids, never keys. | scripts/gen-voice.ts:108, 167, 327; scripts/sponsor/common.ts:2–3
SPONSOR_USAGE.md:52 | The dry run needs no key and sends nothing. | scripts/gen-voice.ts:5, 196, 290
SPONSOR_USAGE.md:53 | ELEVENLABS_API_KEY=… npm run gen:voice makes the missing or changed lines. | scripts/gen-voice.ts:6, 311–312
SPONSOR_USAGE.md:54 | --list-voices lists the voices in your account. | scripts/gen-voice.ts:9, 293–296
SPONSOR_USAGE.md:55 | npm run build also scans the build for keys. | package.json:10; scripts/check-build.mjs:35–58
SPONSOR_USAGE.md:58 | The dry run lists every line, speaker by speaker, and counts the characters of text. | scripts/gen-voice.ts:173–197
SPONSOR_USAGE.md:58 | ElevenLabs bills by the character. | scripts/gen-voice.ts:194
SPONSOR_USAGE.md:59 | Casting goes: voices.json; a voice named after the character (such as "Driftwing Tess"); with --design, a new voice from the brief made with eleven_ttv_v3; otherwise the closest match. Each choice is saved in voices.json. | scripts/gen-voice.ts:12–14, 30, 236–262, 264–284 (saved at 281)
SPONSOR_USAGE.md:60 | Each line is sent with a fixed seed taken from its id. | scripts/gen-voice.ts:170, 322
SPONSOR_USAGE.md:61 | A line is made again only when its text, voice, model or settings change; --force remakes it; --only limits a run to some speakers or line ids. | scripts/gen-voice.ts:8–9, 160, 309–312
SPONSOR_USAGE.md:62 | A file already in public/voice/ that the script didn't make is kept unless you add --force. | scripts/gen-voice.ts:313–317
SPONSOR_USAGE.md:63 | If ElevenLabs won't take eleven_v4, the run switches to eleven_multilingual_v2; --model picks another model; --concurrency sets how many lines are made at once (2 by default). | scripts/gen-voice.ts:10, 28–29, 298, 333–337, 345
SPONSOR_USAGE.md:64 | After each run the script rewrites public/voice/index.json and names any voice file no line uses. | scripts/gen-voice.ts:346–352

## CREDITS.md

CREDITS.md:3 | Made from scratch for OpenGame Game Jam #1, 3–18 December 2026. | PLAN.md:30; git: f73de2cb, 2026-12-03
CREDITS.md:3 | The tour visits real places and invented ones; every route, event, car and character is original; no real car makers or people. | src/cities/rome/index.ts:3–4; src/cities/everest/index.ts:4; src/car/carDefs.ts:1–2; src/game/roster.ts:1–2; the city headers listed at README.md:7
CREDITS.md:5 | The same credits are in the game, under Credits on the title screen. | src/ui/title.ts:43; src/ui/credits.ts:1
CREDITS.md:9–10 | Made by: SilverNinja71 for design, direction and production; Claude (Anthropic), as the project's engineer, for code, technical art and game design. | CREDITS.md:9–10 and src/ui/credits.ts:13–14 at 6529ff75 (unchanged)
CREDITS.md:14 | The car body, the winner's trophy and the garage turntable are the project's own 3D models, made in Blender 5.3 with scripts/blender/build_models.py. | Brief; scripts/blender/build_models.py:1–7
CREDITS.md:14 | All nine cars share the body, scaled to each car and painted in its colours. | src/car/carDefs.ts:76, 96, 116, 136, 156, 176, 196, 216, 236 (f1: true on all nine); src/car/blenderShell.ts:53–62, 64–66, 78–84, 160–167; src/main.ts:456; src/game/carView.ts:25
CREDITS.md:16 | What's listed under "Made in code" uses no outside asset files. | CREDITS.md:12 at 6529ff75 (the same heading); src/core/assets.ts:1–4; public/audio/index.json and public/art/index.json are `{}`
CREDITS.md:18 | The wheels, fold-out Driftwings, nitro flames and shadow are made in code and fitted to the Blender body in your paint, accent and finish. | src/car/blenderShell.ts:64–69, 78–82, 181–186; src/car/carModel.ts:1–2; src/render/boostFx.ts:1–2
CREDITS.md:18 | If the body can't load, a car built in code stands in. | src/car/blenderShell.ts:22–24, 181–186 (the code-built body is hidden only once the Blender one is mounted)
CREDITS.md:19 | Terrain, roads, barriers, wing gates, ramps, rings, trees, rocks and every city's buildings and landmarks are generated from the route data. | CREDITS.md:15 at 6529ff75; src/cities/japan/index.ts:51; src/cities/amazon/index.ts:34; src/cities/rome/names.ts:27; src/cities/everest/index.ts:31; src/cities/newyork/index.ts:34; src/cities/baycity/index.ts:32; src/cities/wildwest/index.ts:31; src/cities/madrid/index.ts:32; src/cities/greece/index.ts:34; src/cities/venice/index.ts:32; src/world/placements.ts:1–2; src/world/roadMesh.ts; src/world/scenery.ts; src/world/terrainMesh.ts
CREDITS.md:20 | Sky, clouds, sun, moon, stars, water and weather are shaders written for this game. | src/render/sky.ts:1–2; src/render/water.ts:1–2; src/render/tod.ts:1–2; CREDITS.md:16 and src/ui/credits.ts:22 at 6529ff75
CREDITS.md:21 | The route postcards are drawn in code. | src/ui/postcard.ts:1–3; src/cities/japan/postcard.ts:1
CREDITS.md:22 | Engines, tyres, wind, impacts, the crowd, the nitro, the wing and the interface are synthesised live with Web Audio; there is no music. | src/audio/audio.ts:1–5, 634–645; src/audio/crowd.ts:1–2; src/audio/flightSound.ts:1–3; scripts/gen-music.ts:7; public/audio/index.json is `{}`
CREDITS.md:26 | ElevenLabs made the radio voices of the crew chief and the four voiced rivals. [after bake] | Brief; src/game/roster.ts:19–41
CREDITS.md:28 | The voice files were made on the developer's computer and ship with the game; nothing calls an AI service while you play. [after bake] | Brief; scripts/gen-voice.ts:1–3
CREDITS.md:28 | No files from fal.ai or Meshy are in the game. | Brief; public/art/index.json is `{}`; public/models/index.json (Blender files only)
CREDITS.md:34 | three.js 0.187, MIT. | package-lock.json:1868, 1871
CREDITS.md:35 | postprocessing 6.39 by Raoul van Rüschen, Zlib. | package-lock.json:1807, 1810; the installed node_modules/postprocessing/package.json:51–52 (version 6.39.6); CREDITS.md:34 at 6529ff75
CREDITS.md:36 | Barlow and Barlow Condensed 5.3 by Jeremy Tribby, via Fontsource, under the SIL Open Font License 1.1. | package-lock.json:477, 480, 486, 489; the installed node_modules/@fontsource/barlow/LICENSE:1 ("The Barlow Project Authors (https://github.com/jpt/barlow)"); CREDITS.md:35 at 6529ff75 (the name)
CREDITS.md:38 | Used to build and test, not shipped: Vite (MIT), TypeScript (Apache 2.0), Vitest (MIT), tsx (MIT) and Playwright (Apache 2.0). | package.json:30–37 (devDependencies); package-lock.json:1976, 1934, 2055, 1915, 1753
CREDITS.md:38 | The 3D models were made with Blender 5.3. | scripts/blender/build_models.py:2; CHANGELOG.md:20–21
CREDITS.md:42 | The game's code is under the Mozilla Public License 2.0. | package.json:7; LICENSE

## credits.ts

Only displayed text changed. A `diff` against `src/ui/credits.ts` at 6529ff75 shows changes to string literals and SECTIONS entries only; the imports, interface, class and exports are the same.

credits.ts:13–14 | Made by: unchanged. | src/ui/credits.ts:13–14 at 6529ff75
credits.ts:20 | Car body, trophy and garage turntable: the project's own 3D models, made in Blender 5.3. | Brief; scripts/blender/build_models.py:1–7
credits.ts:26 | Cars: wheels, Driftwings and nitro flames, on the Blender body in your colours. | src/car/blenderShell.ts:64–69, 78–82; src/render/boostFx.ts:1–2
credits.ts:27 | Each city's own credit line: unchanged. | the ten city credit lines listed at CREDITS.md:19
credits.ts:28 | Sky, sea and weather: shaders written for this game (unchanged). | src/ui/credits.ts:22 at 6529ff75; src/render/sky.ts:1–2; src/render/water.ts:1–2
credits.ts:29 | Engines, tyres, wind, crowd and interface sounds are synthesised live with Web Audio. | src/audio/audio.ts:1–5, 634–637; src/audio/crowd.ts:1–2
credits.ts:33 | One AI tool made files ahead of time. | Brief; scripts/gen-voice.ts:1; public/audio/index.json and public/art/index.json are `{}`
credits.ts:35 | ElevenLabs: radio voices of the crew chief and four rivals. [after bake] | Brief; src/game/roster.ts:19–41
credits.ts:36 | Nothing calls an AI service while you play: the voice files ship with the game. | Brief; scripts/gen-voice.ts:1–3
credits.ts:42–44 | three.js (MIT), postprocessing by Raoul van Rüschen (Zlib), Barlow and Barlow Condensed by Jeremy Tribby (SIL Open Font License 1.1): unchanged. | src/ui/credits.ts:38–40 at 6529ff75; package-lock.json:1871, 1810, 480, 489
credits.ts:50–51 | Thanks to OpenGame Game Jam #1, and to you: unchanged. | src/ui/credits.ts:46–47 at 6529ff75
credits.ts:65 | An original racing game made from scratch for OpenGame Game Jam #1, 3–18 December 2026; the tour visits real and invented places; every route, event, car and character is original. | PLAN.md:30; as CREDITS.md:3
credits.ts:81 | The code is under the Mozilla Public License 2.0; CREDITS.md lists the libraries, fonts and tools, and SPONSOR_USAGE.md what ElevenLabs made. | package.json:7; the CREDITS.md and SPONSOR_USAGE.md drafts

## What the code could not confirm

- **The voice bake.** Every claim marked [after bake] depends on the ElevenLabs voice files being made and listed in `public/voice/index.json`. At 6529ff75 the list is `[]`. If the bake doesn't happen, those lines must go, and the store page must not enter the ElevenLabs track.
- **Built-in voices.** Only the brief says the voices will be ElevenLabs' built-in ones. The script can also use a voice designed with `--design` or any voice in the account (scripts/gen-voice.ts:12–14). `{{VOICE_CAST}}` should be filled from `scripts/sponsor/voices.json` after the bake.
- **The number of voice lines.** The brief says "about 196". The code has 211 lines (counted from `RADIO`: 176 for Tess, 8 for Mags and 9 each for Nyx, Dario and Celeste), and `gen:voice` would make all 211. Six of them (the `wingFull_*` groups in the Everest, Madrid, New York and Wild West radio files) can no longer play: the race only says `boostFull` (src/main.ts:1048–1049), and src/game/radio.ts:101 maps `wingFull` to `boostFull`, not back. So 205 can play. The drafts use `{{VOICE_LINES}}` and give no number.
- **Sizes.** The build's sizes weren't measured. The drafts use `{{FIRST_FRAME_MB}}` and `{{BUILD_MB}}`; `npm run build` prints both.

## Where a draft follows the code, not a comment or label

- **Wing gate speed.** The drafts say about 94 km/h. The comment at src/world/track.ts:287 says 86 km/h (24 m/s), but a gate that isn't open yet needs its minSpeed + 2 m/s (src/game/race.ts:1021): 26 m/s, or 93.6 km/h. Three gates ask less (src/cities/amazon/routes.ts:32; src/cities/baycity/routes.ts:85; src/cities/everest/routes.ts:68), hence "at most gates".
- **Respawn.** The drafts say "respawn on the road". The action's label is "Respawn at checkpoint" (src/core/input.ts:14), but the code puts the car "on the road behind its progress" (src/game/race.ts:663).
- **Subtitles.** The comment at src/game/radio.ts:3–4 says subtitles always show. They are a setting, on at first (src/main.ts:274; src/ui/settings.ts:108; src/core/save.ts:96).
- **Nitro on a controller.** The game's tips label nitro "LB" only (src/core/input.ts:20); the code takes LB, RB or B (src/core/input.ts:215), as Settings says (src/ui/settings.ts:152).
- **The trophy.** The comment at src/ui/trophy.ts:1–2 calls it "the Meshy model". The model it loads is `models/trophy` from `public/models/index.json` (src/ui/trophy.ts:53–58), which is the Blender trophy (scripts/blender/build_models.py:6).
- **Postcards.** The comment at src/ui/postcard.ts:1–3 says they're shown until fal.ai's postcards are baked. None were baked (`public/art/index.json` is `{}`), so the drafts say they're drawn in code.
- **Music.** Settings has a Music volume slider (src/ui/settings.ts:105), but there is no music file in the build (`public/audio/index.json` is `{}`; scripts/gen-music.ts:7), so the drafts say there is no music.
