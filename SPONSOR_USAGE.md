# Sponsor tools: what they make and where it goes

Driftwing GP uses three sponsor tools: **ElevenLabs**, **fal.ai** and **Meshy**. All three are used **ahead of time only**. A script on the developer's computer asks the tool for a file, and that file ships with the game.

- Nothing in the game calls an AI service while you play. The build makes no requests to any other website: the offline playtest blocks every other address and fails if the game tries one.
- API keys are read from environment variables on the developer's computer, only while a script runs. They are never written to a file in the repository or the build.
- `npm run build` scans the build for anything that looks like a key (`sk_`, `Bearer`, `FAL_KEY`, `ELEVEN`, `MESHY` and similar) and fails if it finds one.
- Every file a script makes is logged in `sponsor-log/<tool>.json`: its prompt, model, seed or task id, size and date. That way each file can be traced, and made again the same way.
- Until a tool's files exist, the game uses fallbacks made in code: synthesised sounds, drawn postcards, built props and subtitles without voices. Each file replaces its fallback as soon as it is in `public/`.

## Status (4 December 2026)

The five scripts are written and tested with `--dry-run`, which shows what each would make and its rough cost without sending anything. **No files have been generated yet**: the keys haven't been supplied. This file will list the real results once they are.

| Tool | Script | Files | Rough size of the job |
|---|---|---|---|
| ElevenLabs | `gen:voice` | 56 voice lines | about 2,680 characters of speech |
| ElevenLabs | `gen:sfx` | 7 ambience loops, 5 one-shot effects | about 200 s of sound |
| ElevenLabs | `gen:music` | 5 instrumental tracks | about 9 minutes of music |
| fal.ai | `gen:images` | 18 illustrations | about 11 megapixels |
| Meshy | `gen:models` | 8 textured 3D props | about 240 credits |

## ElevenLabs

### Voices (`npm run gen:voice`, files in `public/voice/`)

The team radio: **Tess Marlow**, your crew chief, has 40 lines (the start, gates, glides, laps, the finish and more), 20 of them for Halvard Pass and its drift zone. Each of the four rivals has 4 lines, 2 of them for Halvard Pass: **Mags Ferro**, **Nyx Calder**, **Dario Venn** and **Celeste Arden**.

- The lines themselves live in `src/game/radio.ts`. The game shows them as subtitles whether or not the voice files exist.
- Model: `eleven_v4`, falling back to `eleven_multilingual_v2`. Voices are cast from `scripts/sponsor/voices.json`, from a voice in the account named after the character, or (with `--design`) designed from each character's brief with `eleven_ttv_v3`.
- Audio tags such as `[calm]` or `[sighs]` set the delivery. The Halvard Pass lines have none yet.

### Sound effects and ambience (`npm run gen:sfx`, files in `public/audio/`)

Model: `eleven_text_to_sound_v3`, falling back to v2.

| File | Plays |
|---|---|
| `amb_coast` | Corniche Alta and Gull Point by day (loop) |
| `amb_harbour` | Porto Lume (loop) |
| `amb_forest` | Greywater Pines and Halvard Pass (loop) |
| `amb_night` | every route after sunset (loop) |
| `amb_rain` | rain showers (loop) |
| `amb_crowd` | the start and finish area (loop) |
| `amb_glide` | while the Driftwing glides (loop) |
| `sfx_wing_deploy` | the wing unfolding at a gate |
| `sfx_glide_land` | touching down after a glide |
| `sfx_gate_ready` | a wing gate opening for you |
| `sfx_crowd_win` | winning a race |
| `sfx_shutter` | taking a photo in photo mode |

Engines, tyres, wind, impacts and the interface are synthesised live in code (`src/audio/audio.ts`). Generated clips can't follow an engine's revs.

### Music (`npm run gen:music`, files in `public/audio/`)

Model: `music_v2_5`, instrumental only.

| File | Plays |
|---|---|
| `music_title` | the title screen and menus |
| `music_race_day` | racing in daylight and golden hour |
| `music_race_dusk` | racing at sunset |
| `music_race_night` | racing after dark |
| `music_results` | the results screen |

The race music crossfades between day, dusk and night as the sun moves during a race ("Chasing the Sun").

## fal.ai (`npm run gen:images`, files in `public/art/`)

Model: `fal-ai/flux/dev`. Every prompt ends with "no text, no letters, no logos", so no fake brands or garbled words appear.

| File | Used for |
|---|---|
| `boot` | the key art: the Credits page and the jam's cover image |
| `postcard_corniche`, `postcard_gull`, `postcard_porto`, `postcard_greywater`, `postcard_halvard` | the event cards in Career, one per route |
| `bb_citrus`, `bb_ferry`, `bb_tyres`, `bb_radio`, `bb_gelato` | trackside billboards for invented local businesses |
| `portrait_tess`, `_mags`, `_nyx`, `_dario`, `_celeste`, `_rook`, `_pia` | radio subtitles and the standings |

Without these files, the postcards are drawn in code (`src/ui/postcard.ts`) and the billboards show a drawn panel with the advertiser's name.

## Meshy (`npm run gen:models`, files in `public/models/`)

Text to 3D on Meshy's latest model, textured with PBR materials and remeshed to a triangle budget. Props that appear many times get small budgets.

| File | Triangles | Where |
|---|---|---|
| `lighthouse` | 12,000 | the Gull Point landmark |
| `chapel` | 10,000 | Corniche Alta's hilltops (Halvard Pass's granite chapel is always built in code) |
| `windmill` | 10,000 | Gull Point and the cliffs |
| `fishing_boat` | 5,000 | Porto Lume harbour and coves |
| `market_stall` | 4,000 | the Porto Lume waterfront |
| `beach_umbrella` | 2,500 | beaches and terraces |
| `cafe_table` | 2,500 | the Porto Lume quayside |
| `trophy` | 12,000 | the winner's trophy on the results screen (shown for a gold medal or better) |

Each model is checked as it arrives (it must really be a GLB file), then listed in `public/models/index.json`. The game swaps a model in for the prop it builds in code, at the same place and size. The trophy is drawn once into a picture by a small renderer of its own; without the file, a cup built in code stands in.

The cars are not made with Meshy. They're built in code, so liveries, upgrades and the Driftwing can change them.

## Making the files

```bash
npm run gen:voice -- --dry-run     # see what would be made; no key needed
ELEVENLABS_API_KEY=… npm run gen:voice
ELEVENLABS_API_KEY=… npm run gen:sfx
ELEVENLABS_API_KEY=… npm run gen:music
FAL_KEY=… npm run gen:images
MESHY_API_KEY=… npm run gen:models
npm run build                      # also scans the build for keys
```

Each script only makes the files that are missing or whose prompt changed. `--force` remakes them, and `--only <ids>` limits a run to some files.
