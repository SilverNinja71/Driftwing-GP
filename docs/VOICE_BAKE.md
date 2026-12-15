# Baking the team radio

The radio's lines are text in `src/game/radio.ts` and `src/cities/*/radio.ts`. `scripts/gen-voice.ts` turns them into `public/voice/<id>.mp3` once, ahead of time, on ElevenLabs' free plan; the game never calls ElevenLabs. Each line is recorded once: get the texts right first, because a remade line is billed again.

- Cast: `scripts/sponsor/voices.json` (Tess Lily, Mags Sarah, Nyx Laura, Dario Liam, Celeste Bella: ElevenLabs premade voices).
- Model: `eleven_v4_turbo`, 0.5 credits a character, delivery tags such as `[excited] ` included. All lines: about 14,000 characters sent, about 7,000 credits (the dry run prints the exact numbers). The free plan has 10,000 credits a month.
- Format: `mp3_44100_64` (mono, 44.1 kHz, about 8 KB a second). The text and its tag, the voice, model, settings, seed and format are in each line's hash: changing any of them re-bills that line.

## The key

Only in the environment, for these commands; never in a file, `.env` or the repo:

    read -rs ELEVENLABS_API_KEY && export ELEVENLABS_API_KEY     # paste, Enter; unset ELEVENLABS_API_KEY afterwards

In a Claude Code cloud session the network proxy adds the key: put `NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=from-proxy` in front of the command instead.

Run the script with `npx tsx scripts/gen-voice.ts …`. With `npm run gen:voice`, every option must come after `--`, or npm keeps it (`npm run gen:voice --dry-run` is not a dry run: the script refuses it).

## 1. Dry run (free, sends nothing)

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo

Check: every line, five speakers with their "(chosen)" voices, the credits, and no `~` (re-billed) rows. Before the first bake also run the checker's tests (they need ffmpeg; the second also numpy):

    python3 -I scripts/voice/tests/test_check_voice.py && python3 -I scripts/voice/tests/test_check_voice_speech.py

## 2. Pilot: five lines, one per voice (about 115 credits)

    set -o pipefail
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --only tess_start_1,mags_pass_1,nyx_bump_1,dario_pass_1,celeste_bump_1 --max-credits 150 2>&1 | tee voice-pilot.log
    python3 scripts/voice/check-voice.py . --model eleven_v4_turbo -v

Then listen to all five on headphones: the right voice and accent; `[laughs]` laughs and `[sighs]` sighs, and no tag is read out as a word; nothing cut off. The script prints the credits the account used: about the plan. `-v` prints each file's length and peak: if real lines sit near the checker's limits (length ratios, silences, a peak over 0 dBFS), adjust its options before the full run. If a voice or a setting is wrong, stop and fix it now: only these five are re-billed.

## 3. Everything else (about 7,000 credits)

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo        # the pilot's five show as =
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --all --max-credits 7300 2>&1 | tee voice-bake.log
    python3 scripts/voice/check-voice.py . --all --model eleven_v4_turbo

Then: listen to a few lines of each speaker and every `[laughs]` and `[sighs]` line; compare the credits used with the plan; `npm run build && npm run check:build` (the voices add about 8 MB to the build).

A stopped run keeps what it made and lists it in `public/voice/index.json`; the same command carries on with only the missing lines.

## Retaking one line

The seed is fixed per line, so the same text gives the same take: `--force` alone just bills it again. Give the line a new take in `scripts/sponsor/voice-takes.json` (`{ "dario_pass_1": 2 }`), then:

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo --only dario_pass_1     # ~ dario_pass_1 ... (re-billed: a new take)
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --only dario_pass_1 --max-credits 40

Changing the text or its delivery tag also makes a new recording. Every retake bills the line again (about half its length in credits).

## Commit

`public/voice/*.mp3`, `public/voice/index.json`, `sponsor-log/voice.json` and `scripts/sponsor/voice-takes.json`, together. Not the `.log` files.

## Traps

- npm and options: see "The key". `npx tsx` avoids it.
- Don't use `--design` or `--match`: the cast is chosen, and the free plan has 3 voice slots.
- A real run says what to make (`--all`, or `--only` with line ids or speakers) and the most it may spend (`--max-credits`), and checks the account's credits before it sends anything.
- Requests already sent when a run stops are still billed; a network timeout is retried, so that line can be billed twice (the before and after credits show it).
- ElevenLabs refusing the model stops the run; nothing switches model. Out of credits stops it too.
- The free plan's terms (attribution, non-commercial use) apply to these files: check ElevenLabs' current terms and keep the credit in the game's Credits screen.
