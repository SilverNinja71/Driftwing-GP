# Sponsor tools: what they're used for, and how

Driftwing GP uses one sponsor tool for files in the game: **ElevenLabs**, for the radio voices. It is used **ahead of time only**: a script on the developer's computer asks ElevenLabs for each voice line and saves it as a file, to ship with the game. **The voices haven't been made yet.** In this build `public/voice/index.json` is an empty list, so the radio shows as subtitles only, and no voice, sound, picture or model made by an AI tool is in the game.

- Nothing in the game calls an AI service while you play. The build makes no requests to any other website: the offline playtest blocks every other address and fails if the game tries one.
- No key is in the build. Keys are read from environment variables on the developer's computer, only while a script runs (see "How keys are kept out of the build" below).
- Any voice, sound, picture or model an AI tool makes for the game is made this way, ahead of time, and ships as a file. Every file a script makes is logged in `sponsor-log/<tool>.json`, so each one can be traced to the text, model and voice that made it. There's no log yet, since nothing has been made.
- The game has no payments, tips, ads, tracking or monetisation of any kind, and no accounts or sign-in.

## The radio voices (not made yet)

The team radio. **Tess Marlow** is your crew chief, and four rivals talk back: **Marisol "Mags" Ferro**, **Nyx Calder**, **Dario Venn** and **Celeste Arden**. The other two rivals, Hollis Rook and Pia Okafor, have no radio lines.

The voices will be made with ElevenLabs before release. This table is filled in from `sponsor-log/voice.json` once they are.

| | |
|---|---|
| Voice lines | {{VOICE_LINES}} |
| Characters of text sent | {{VOICE_CHARACTERS}} |
| Credits used | {{VOICE_CREDITS}} |
| Model | {{VOICE_MODELS}} |
| Voices | {{VOICE_CAST}} |
| Made on | {{VOICE_DATE}} |

- The plan is one of ElevenLabs' own built-in voices for each character. `scripts/gen-voice.ts` holds a written brief for each character, which it uses to pick a voice (or, with `--design`, to design one).
- The script saves MP3s (44.1 kHz, 64 kbps) as `public/voice/<line id>.mp3` and lists them in `public/voice/index.json`. The game reads that list before it fetches any voice, so with an empty list it fetches none.
- The lines themselves are in `src/game/radio.ts` and in each city's `src/cities/<city>/radio.ts`. The game also shows every line as a subtitle (Settings → Audio → Radio subtitles, on at first), so it reads the same with or without the voice files.
- With `eleven_v3` or `eleven_v4`, some lines are sent with an audio tag that sets the delivery, such as `[excited]`, `[calm]` or `[sighs]`. The fallback model gets the plain text.
- When the script runs, `sponsor-log/voice.json` records each line: its text, the text sent, the model, the voice, the file's size and the date. `scripts/sponsor/voices.json` records which voice plays which character. Neither file exists yet.

## What was not made, and why

The repository also has scripts for ElevenLabs sound effects and music (`gen:sfx`, `gen:music`), fal.ai images (`gen:images`) and a Meshy model (`gen:models`). **None of them made anything for this build.** `public/audio/index.json` and `public/art/index.json` are empty, and `public/models/` holds only the project's own Blender models.

- **Why:** the plan for sound (`PLAN.md`) was the engines and crowd cheers, plus voice lines from ElevenLabs' free plan. Everything else is made in code, apart from the three Blender models.
- **Sound:** engines, tyres, wind, impacts, the crowd, the nitro, the wing and the interface are synthesised live with the Web Audio API. There is no music track: without music files, the game races to its engines alone.
- **Pictures:** the route postcards are drawn in code. There is no AI-made key art, postcard or portrait.
- **3D models:** the car body, the winner's trophy and the garage turntable are the project's own, made in Blender 5.3 with `scripts/blender/build_models.py`. Every city's buildings and landmarks are built in code.
- The game reads each folder's `index.json` and uses its own code-made sounds and drawings for anything that isn't listed (`src/core/assets.ts`).

## How keys are kept out of the build

- The scripts read keys only from environment variables, set in the terminal for one command (`ELEVENLABS_API_KEY` or `ELEVEN_API_KEY` for the voices).
- They never write a key to a file. They print only its first three and last two characters, and they take the key out of any error message before showing it.
- `.env` and `.env.*` files are in `.gitignore`, as a safety net.
- The game's own code never talks to ElevenLabs or any other website. Every file it fetches comes from its own folder; for the voices, that's `./voice/index.json` and `./voice/<id>.mp3`.
- `npm run build` scans every text file in `dist/` and fails if it finds anything shaped like a key or naming a sponsor key variable: `sk_` secrets, `Bearer` tokens, `FAL_KEY`, `ELEVEN`, `MESHY`, the `xi-api-key` header, hard-coded keys and Google API keys. It also fails if the HTML, scripts or styles in `dist/` load anything from a full web address (a `src`, `href`, `url()`, `fetch` or `import` that starts with `http`). The offline playtest then checks the running game.
- Every push to `main` runs that build and the offline playtest before the game is published.
- The log the scripts write in `sponsor-log/` and the cast list in `scripts/sponsor/voices.json` hold voice names and ids, never keys.

## Making the voice files

```bash
npm run gen:voice -- --dry-run                            # what would be made; needs no key, sends nothing
ELEVENLABS_API_KEY=… npm run gen:voice                     # make the missing or changed lines
ELEVENLABS_API_KEY=… npm run gen:voice -- --list-voices    # list the voices in your account
npm run build                                             # also scans the build for keys
```

- The dry run lists every line, speaker by speaker, and counts the characters of text to be spoken. ElevenLabs bills by the character, so check that against your plan's allowance first.
- Casting, in order: `scripts/sponsor/voices.json` (edit it to choose a voice by id); a voice in your account named after the character (for example "Driftwing Tess"); with `--design`, a new voice designed from the character's brief (with `eleven_ttv_v3`); otherwise the closest match among your voices. Each choice is saved in `voices.json`, so the next run uses the same voices.
- Each line is sent with a fixed seed, taken from its id.
- A line is made again only when its text, voice, model or settings change. `--force` remakes it anyway, and `--only tess,mags_pass_1` limits a run to some speakers or line ids.
- A file already in `public/voice/` that the script didn't make is kept, unless you add `--force`.
- If ElevenLabs won't take the default model (`eleven_v4`), the run switches to `eleven_multilingual_v2`. `--model <id>` picks another model, and `--concurrency <n>` sets how many lines are made at once (2 by default).
- After each run, the script rewrites `public/voice/index.json` and names any voice file that no line uses any more.
