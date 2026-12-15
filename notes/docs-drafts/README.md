# Driftwing GP

An original 3D racing game for the browser, made from scratch for **OpenGame Game Jam #1**.

**Every race chases the sun.** The light, sky and weather sweep through the day while you race. Drifting fills your nitro. Wing gates and ramps launch you into the air for free, and in the air you steer, dive and climb.

The game is a world tour of ten places: Lake Kagami in Japan, Sumaúma Falls in the Amazon, Rome, Everest, New York, San Francisco, the Sundown Mesas of the Wild West, Madrid, the Greek island of Helionisos and Venice. Some are real places under their own names, and some are invented. Every route, event, car and character is invented. Each place has a sprint, a circuit and a cup of five events. Every event moves the sky from its own start time to its own end time, and some bring the weather in with them.

- Runs in a desktop browser with keyboard and mouse; a controller works too.
- No install, account, sign-in or email. No payments, tips, ads, tracking or monetisation of any kind.
- Everything is in the build: it starts and races with the internet off.

## Play

Open the built game (`dist/index.html` served by any static web server), click **Drive**, and you're racing. **Drive** always starts the next career event you still have to win.

| Action | Keyboard | Controller |
|---|---|---|
| Accelerate | W or ↑ | right trigger |
| Brake and reverse | S or ↓ | left trigger |
| Steer | A / D or ← / → | left stick |
| Drift (handbrake) | Space | A / cross |
| Nitro (hold) | N or Left Shift | LB, RB or B / L1, R1 or circle |
| Rewind (hold) | Q or Backspace | X / square |
| Respawn on the road | R | d-pad up |
| Restart the event | Enter | Back / Create |
| Change camera | C | Y / triangle |
| Pause | Esc or P | Start / Options |
| Photo mode | F | d-pad down |
| Hide the HUD | H | |

In the air, Accelerate dives, Brake climbs and Steer banks the wing. C cycles the Chase, Far chase, Hood and Bumper cameras. Rewind goes back up to 6 seconds, and R and Enter each take a single frame. Settings → Controls remaps every action, with two keys each. On a touch screen, a **NITRO** button appears.

**Nitro and flight.** Only drifting fills the nitro bar. About 5 seconds of full drifting fills it, and some cars fill it faster than others. Hold Nitro to burn it on the ground: a full bar lasts 2.5 seconds. Wing gates and ramps cost nothing. Reach a wing gate fast and lined up with it (about 94 km/h at most gates) and it opens. Cross a ramp at about 80 km/h or more and you fly. In the air, diving trades height for speed, and climbing bleeds speed away. Bank past 60° and the wing folds. Glowing rings add speed. Land straight on the road and the car boosts by itself: 1.5 s for a clean landing, 2 s for a perfect one, and 0.25 s more for every ring you flew through. Rivals drift, burn nitro and fly too.

**Menus.** Every menu works with a controller: the d-pad or left stick moves, A chooses, B goes back, the bumpers change tab and the right stick scrolls. The tips and the title's help switch to the controller's buttons once you use one.

**Photo mode.** Press F in a race, in the pause menu, on the results or in a replay. Move the camera, then change the lens, the time of day, the depth of field, the filter and the frame. Save photo draws the shot at least 1920 pixels wide, crops it to your frame and downloads it as a PNG.

**Replays.** Pick **Replay** on the results, or **Watch replay** in the pause menu for the last 20 seconds. Space plays or pauses, ← and → skip 5 s, ↑ and ↓ change the speed, Tab and Shift+Tab change the car you follow, C changes the camera, F opens photo mode, H hides the bar and Esc leaves. On a controller: A plays or pauses, the bumpers or d-pad left and right skip, the triggers change the speed, X follows the next car and B leaves. The TV director cuts between trackside, chase, onboard and helicopter shots, and to a dramatic angle whenever the car glides.

## Develop

You need [Node.js](https://nodejs.org) 22.12 or newer (Vitest asks for 22, 24, or 26 and up).

```bash
npm install
```

```bash
npm run dev
```

That serves the game at http://localhost:5173 and reloads it when you change the code.

| Command | What it does |
|---|---|
| `npm run build` | Builds the static site into `dist/`, with checks that fail the build: no scenery within 4 m of the road or a glide path, every file `index.html` and its scripts and styles link to is there, nothing shaped like an API key, nothing in the HTML, scripts or styles that loads from another website, and the size limits (40 MB to the first frame, 150 MB in all). |
| `npm run preview` | Serves `dist/` at http://localhost:4173. |
| `npm test` | Unit tests (Vitest). |
| `npm run typecheck` | TypeScript checks for the game, tests and scripts. |
| `npm run playtest` | Plays the built game in a muted headless browser that blocks every other website: first frame, one click to racing, respawn and restart timing, GPU memory over ten restarts, pause, photo mode, the pause menu's replay, hidden tab, window resizing, an autopilot race to the finish and its replay, and frame rates per quality preset. Add `-- --quick` to skip the last two, or `-- --shots` to take the store screenshots instead (into `store/`). |

Page options: `?quality=low|medium|high|ultra` forces a preset (and turns dynamic resolution off), `?autopilot=1` lets the game drive itself and `?fps` shows the frame rate. Two more need `?test`: `maxdt=1` (lets slow software renderers run the race at real speed) and `event=<id>` (Drive starts that event).

Every push to `main` runs the type check, the unit tests, the build with its checks and the quick playtest, then publishes `dist/` to GitHub Pages (`.github/workflows/pages.yml`).

## Sponsor tools and 3D models

One sponsor tool is used for the game: **ElevenLabs**, for the radio voices of the crew chief and the four rivals who talk on the radio. The voices will be made **ahead of time on the developer's computer** by `npm run gen:voice` and will ship as ordinary MP3 files in `public/voice/`. **They haven't been made yet:** in this build `public/voice/index.json` is an empty list, so the radio shows as subtitles only (Settings → Audio → Radio subtitles, on at first). Any voice, sound, picture or model an AI tool makes for the game is made the same way, ahead of time, and ships as a file. The game never calls an AI service, and no key goes into the build: the scripts read keys from environment variables, and `npm run build` fails if anything shaped like a key gets into `dist/`.

No voice, sound, picture or model in this build was made with AI (the code was written with Claude; see [CREDITS.md](CREDITS.md)):

- **3D models:** the car body, the winner's trophy and the garage turntable are the project's own models, made in Blender 5.3 by `scripts/blender/build_models.py` and saved in `public/models/`. `npm run gen:blender` makes them again; it expects Blender at `/Applications/Blender.app`.
- **Sound:** engines, effects and the crowd are synthesised in code while you play (`src/audio/`). There is no music track.
- **Everything else**, from the cars' wheels and wings to the cities, the sky, the water and the weather, is made in code.

The voice script has a dry run that needs no key. It shows what it would make and how many characters of text that is:

```bash
npm run gen:voice -- --dry-run
```

Then run it for real with your key in the environment (never in a file inside the project):

```bash
ELEVENLABS_API_KEY=your-key npm run gen:voice
```

| Script | Key | Makes | In this build |
|---|---|---|---|
| `gen:voice` | `ELEVENLABS_API_KEY` | the crew chief's and rivals' radio lines; add `-- --design` to design each character's voice from their written brief | nothing yet (the radio voices are next) |
| `gen:sfx` | `ELEVENLABS_API_KEY` | ambient sound beds and a few signature sound effects | nothing |
| `gen:music` | `ELEVENLABS_API_KEY` | a title theme, three race tracks and a results track | nothing |
| `gen:images` | `FAL_KEY` | the loading art, route postcards and character portraits | nothing |
| `gen:models` | `MESHY_API_KEY` | a winner's trophy | nothing |

Each script skips what it has already made, so running it again only makes what's missing or changed. `--only <ids>` makes just those items, and `--force` remakes them. A script keeps any file in `public/` that it didn't make unless you add `--force`, so `gen:models` leaves the Blender trophy alone. Everything a script makes is recorded in `sponsor-log/`; there's no log yet, since nothing has been made. [SPONSOR_USAGE.md](SPONSOR_USAGE.md) explains how the voices are made and records them once they are.

## How it's built

TypeScript, [three.js](https://threejs.org) (WebGL2) and [postprocessing](https://github.com/pmndrs/postprocessing), bundled with [Vite](https://vite.dev). No UI framework.

```text
src/
  main.ts       the game loop: title, race, pause, photo mode, replays and results
  car/          car physics (120 Hz), the cars built in code, and the Blender body fitted to each
  cities/       the world tour: each city's land, routes, events, radio and art (one folder each)
  core/         input, saves, and the list of files made ahead of time
  world/        routes, road, terrain, scenery, ramps and rings, and their placement rules
  render/       sky, time of day, water, nitro flames, tyre smoke, post-processing, quality presets
  game/         race rules, nitro and flight, AI rivals, career, time trials, cameras, radio, replays
  audio/        engines, effects, the crowd and flight sounds, synthesised with Web Audio
  ui/           HUD, title, career, garage, settings, photo mode, replay bar and results screens
public/         files that ship as they are: the Blender models and the file lists the game reads (no voices, sounds or pictures yet)
scripts/        build checks, playtests, the Blender script and the sponsor scripts
tests/          unit tests
docs/           design notes for the gameplay and for each city
store/          the store page and its screenshots
```

See [PLAN.md](PLAN.md) for the design and schedule, [CHANGELOG.md](CHANGELOG.md) for progress and [CREDITS.md](CREDITS.md) for credits.

## Licence

The code is under the [Mozilla Public License 2.0](LICENSE). Fonts and libraries keep their own licences; see [CREDITS.md](CREDITS.md).
