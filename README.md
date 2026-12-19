# Driftwing GP

> **AI Disclosure:** Some parts of this project (including portions of code, 3D scene scripting/assets, and optional generated media) were created with the assistance of AI tools.

An original 3D racing game for the browser, made from scratch for **OpenGame Game Jam #1**.

**Every race chases the sun.** The light, sky and weather sweep through the day while you race, and the drift you build up charges a fold-out wing that glides you across shortcuts.

The game is a world tour of the most cinematic roads. It starts at **Lake Kagami**, in an invented corner of Japan: a sprint up the Thousand Gates, a tunnel of vermilion shrine gates, with a glide over the Koi Garden, and a circuit round a mirror-still lake under Mount Takane, a snow-capped volcano. More cities are on the way.

- Runs in a desktop browser with keyboard and mouse; a controller works too.
- No install, account, sign-in or email. No payments, ads or tracking.
- Everything is in the build: it starts and races with the internet off.

## Play

Open the built game (`dist/index.html` served by any static web server), click **Drive**, and you're racing.

| Action | Keyboard | Controller |
|---|---|---|
| Accelerate | W or ↑ | right trigger |
| Brake and reverse | S or ↓ | left trigger |
| Steer | A / D or ← / → | left stick |
| Drift (handbrake) | Space | A / cross |
| Driftwing (at a wing gate) | Left Shift or E | B / circle or right bumper |
| Rewind (hold) | Q or Backspace | X / square |
| Respawn at the last checkpoint | R | d-pad up |
| Restart the event | Enter | View / Select |
| Change camera | C | Y / triangle |
| Pause | Esc or P | Menu / Start |
| Photo mode | F | d-pad down |
| Hide the HUD | H | |

**Menus.** Every menu works with a controller: the d-pad or left stick moves, A chooses, B goes back, the bumpers change tab and the right stick scrolls. The tips and the title's help switch to the controller's buttons once you use one.

**Replays.** Pick **Replay** on the results, or **Watch replay** in the pause menu for the last 20 seconds. Space plays or pauses, ← and → skip 5 s, ↑ and ↓ change the speed, Tab follows the next car, C changes the camera, F takes a photo, H hides the bar and Esc leaves. On a controller: A plays or pauses, the bumpers skip, the triggers change the speed, X follows the next car and B leaves.

## Develop

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

That serves the game at http://localhost:5173 and reloads it when you change the code.

| Command | What it does |
|---|---|
| `npm run build` | Builds the static site into `dist/`, with three checks that fail the build: no scenery within 4 m of the road, nothing shaped like an API key, and the size limits (40 MB to the first frame, 150 MB in all). |
| `npm run preview` | Serves `dist/` at http://localhost:4173. |
| `npm test` | Unit tests (Vitest). |
| `npm run typecheck` | TypeScript checks for the game, tests and scripts. |
| `npm run playtest` | Plays the built game in a muted headless browser with the network blocked: first frame, one click to racing, respawn and restart timing, memory leaks, pause, hidden tab, window resizing, an autopilot race to the finish and frame rates per quality preset. Add `-- --quick` to skip the last two. |

Test-only page options (they need `?test`): `quality=low|medium|high|ultra`, `event=<id>` (the event the title and the Drive button start, for example `event=japan-mirror-dawn`), `autopilot=1` (the game drives itself) and `maxdt=1` (lets slow software renderers run the race at real speed).

## Sponsor assets (ElevenLabs, fal.ai, Meshy)

AI-made voices, sounds, images and models are generated **ahead of time on your own computer** and saved into `public/` as ordinary files. The game never calls an AI service, and no key ever goes into the build: the scripts read keys from environment variables, and `npm run build` fails if anything shaped like a key gets into `dist/`.

Every script has a dry run that needs no key and shows what it would make and roughly what it costs:

```bash
npm run gen:voice -- --dry-run
```

Then run it for real with your key in the environment (never in a file inside the project):

```bash
ELEVENLABS_API_KEY=your-key npm run gen:voice
```

| Script | Key | Makes |
|---|---|---|
| `gen:voice` | `ELEVENLABS_API_KEY` | the crew chief's and rivals' radio lines; add `-- --design` to design each character's voice from their written brief |
| `gen:sfx` | `ELEVENLABS_API_KEY` | ambient sound beds (one per place: Lake Kagami's cedar hill and lake shore; night, rain, crowd and glide wind everywhere) and the wing, landing, gate, win and camera sounds |
| `gen:music` | `ELEVENLABS_API_KEY` | the title theme, three race tracks (day, dusk, night) the game crossfades as the sun sets, and the results fanfare |
| `gen:images` | `FAL_KEY` | the loading art, route postcards and character portraits |
| `gen:models` | `MESHY_API_KEY` | the winner's trophy (every city's trackside props are built in code) |

Each script skips what it has already made, so running it again only makes what's missing or changed. `--only <ids>` makes just those items, and `--force` remakes them. Everything a script made is recorded in `sponsor-log/`.

The game works without any of them: every sponsor asset has a fallback made in code. [SPONSOR_USAGE.md](SPONSOR_USAGE.md) records what each tool made.

## How it's built

TypeScript, [three.js](https://threejs.org) (WebGL2) and [postprocessing](https://github.com/pmndrs/postprocessing), bundled with [Vite](https://vite.dev). No UI framework.

```text
src/
  main.ts       the game loop: title, race, pause, results
  car/          car physics (120 Hz) and the procedural car models
  cities/       the world tour: each city's land, routes, events, radio and art (one folder each)
  world/        routes, road, terrain, scenery and its placement rules
  render/       sky, time of day, water, post-processing, quality presets
  game/         race rules, AI rivals, camera, ghosts, radio, events
  audio/        engine and effects synthesised with Web Audio
  ui/           HUD, title, pause and results screens
scripts/        build checks, playtest and the sponsor generation scripts
tests/          unit tests
```

See [PLAN.md](PLAN.md) for the design and schedule, [CHANGELOG.md](CHANGELOG.md) for progress and [CREDITS.md](CREDITS.md) for credits.

## License

The code is under the [Mozilla Public License 2.0](LICENSE). Fonts and libraries keep their own licenses; see [CREDITS.md](CREDITS.md).
