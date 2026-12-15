# Check of the five drafts against 6529ff75

Every claim in README.md, STORE_PAGE.md, SPONSOR_USAGE.md, CREDITS.md and credits.ts was checked against the code at `6529ff75` (`integrate/gameplay-main`). I checked the code itself, not CLAIMS.md. I read files with `git show` and `git grep`. In a detached worktree at that commit I ran small tsx scripts and nothing heavier. They counted the cities, routes, events, cars and radio lines, ran `gen:voice -- --dry-run` and worked out the launch speed of each ramp crest. Line numbers below are for `6529ff75`, unless a draft is named.

## 1. Claims I changed

### 1.1 Voice files claimed before they exist (all five files)

Each draft said that ElevenLabs made the radio voices and that the voice files ship with the game. At `6529ff75` nothing has been made:
- `public/voice/index.json` is `[]`;
- there is no `sponsor-log/` and no `scripts/sponsor/voices.json` in the tree;
- `npm run gen:voice -- --dry-run` reports "0 made" for all five speakers.

Every passage now says the voices are planned and not made yet, and that the radio shows as subtitles until then.

| Where (draft line now) | Before | After |
|---|---|---|
| README.md:70 | "One sponsor tool made files for the game … The voices were made ahead of time … and ship as ordinary MP3 files in `public/voice/` … Without the voice files, the same lines show as subtitles." | "One sponsor tool is used for the game … The voices will be made ahead of time … and will ship as … MP3 files … They haven't been made yet: in this build `public/voice/index.json` is an empty list, so the radio shows as subtitles only (Settings → Audio → Radio subtitles, on at first). Any voice, sound, picture or model an AI tool makes for the game is made the same way, ahead of time, and ships as a file." |
| README.md:72 | "Nothing else in the game was made with AI:" | "No voice, sound, picture or model in this build was made with AI (the code was written with Claude; see CREDITS.md):" (see 1.2) |
| README.md:92 | `gen:voice` in this build: "the radio voices" | "nothing yet (the radio voices are next)" |
| README.md:98 | "Everything a script makes is recorded in `sponsor-log/`. SPONSOR_USAGE.md records what was made and how." | adds "there's no log yet, since nothing has been made"; SPONSOR_USAGE.md "explains how the voices are made and records them once they are" |
| README.md:115 | "public/ … the radio voices and the Blender models" | "the Blender models and the file lists the game reads (no voices, sounds or pictures yet)" |
| STORE_PAGE.md:43 | "A crew chief and four voiced rivals on the radio, with subtitles." | "A crew chief and four rivals on the radio, shown as subtitles." |
| STORE_PAGE.md:65 | "every sound but the radio voices are made in code" | "every sound are made in code" |
| STORE_PAGE.md:69–70 | "ElevenLabs made the radio voices … The voice files ship with the game." | "ElevenLabs is the one sponsor tool the game uses: the radio voices … are to be made with it ahead of time, on the developer's computer, and shipped as files. They haven't been made yet, so in this build the radio shows as subtitles." Also adds "No voice, sound, picture or model made by an AI tool is in this build." |
| STORE_PAGE.md:73 | "lists what ElevenLabs made and how" | "explains how the voices are made" |
| STORE_PAGE.md:78 | (track condition) | condition kept; adds "At the moment the list is empty." |
| SPONSOR_USAGE.md:1 | "what was made and how" | "what they're used for, and how" |
| SPONSOR_USAGE.md:3 | "used one sponsor tool … asked ElevenLabs … and the files ship with the game" | "uses … asks … saves it as a file, to ship with the game. The voices haven't been made yet." It adds the empty index, subtitles only, and no AI-made voice, sound, picture or model in the game. |
| SPONSOR_USAGE.md:7 | "Every file a script makes is logged …" | adds the scoped AI-files rule and "There's no log yet, since nothing has been made." |
| SPONSOR_USAGE.md:10–14 | "## What ElevenLabs made" | "## The radio voices (not made yet)", plus "The voices will be made with ElevenLabs before release. This table is filled in from `sponsor-log/voice.json` once they are." Placeholders kept. |
| SPONSOR_USAGE.md:25 | "The voices are ElevenLabs' own built-in voices, one per character." | "The plan is one of ElevenLabs' own built-in voices for each character … which it uses to pick a voice (or, with `--design`, to design one)." Source: brief only; scripts/gen-voice.ts:12–14, 264–284. |
| SPONSOR_USAGE.md:26 | "The files are MP3s … `public/voice/index.json` lists them" | "The script saves MP3s … and lists them … so with an empty list it fetches none" (src/audio/audio.ts:786–810) |
| SPONSOR_USAGE.md:29 | "`sponsor-log/voice.json` records each line … `voices.json` records …" | "When the script runs, … Neither file exists yet." |
| SPONSOR_USAGE.md:35 | "The voices use that plan's character allowance." | removed (unverified; see 3.2). The PLAN.md reference is reworded to match PLAN.md:26: "the engines and crowd cheers, plus voice lines from ElevenLabs' free plan". |
| SPONSOR_USAGE.md:49 | "The log in `sponsor-log/` and the cast list …" | "The log the scripts write in `sponsor-log/` and the cast list …" |
| SPONSOR_USAGE.md:51 | "## Making the voice files again" | "## Making the voice files" |
| CREDITS.md:24–28 | "## AI tool used ahead of time / ElevenLabs: the radio voices … The voice files were made on the developer's computer and ship with the game." | "## AI tools / ElevenLabs: the radio voices … to be made ahead of time on the developer's computer and shipped as files. They aren't in this build yet: the radio shows as subtitles. No voice, sound, picture or model made by an AI tool is in this build …" |
| credits.ts:33–36 | title 'Made ahead of time with an AI tool'; 'Radio voices of the crew chief and four rivals'; '… the voice files ship with the game.' | title 'AI tools'; 'Radio voices of the crew chief and four rivals, to be made ahead of time (not in this build yet)'; 'Nothing calls an AI service while you play, and no AI-made sound, picture or model is in this build.' |
| credits.ts:81 | "… and SPONSOR_USAGE.md what ElevenLabs made." | "… and SPONSOR_USAGE.md how the radio voices are made with ElevenLabs." |

The other hard facts were already stated correctly: no API keys in the build, no AI service called while you play, offline play, no account or sign-in. I added the words that were missing from the monetisation fact:
- README.md:10: "No payments, ads or tracking." became "No payments, tips, ads, tracking or monetisation of any kind."
- STORE_PAGE.md:65 and SPONSOR_USAGE.md:8 now say "or monetisation of any kind".

### 1.2 "Nothing else was made with AI" contradicted the credits

README.md:72 said "Nothing else in the game was made with AI", but CREDITS.md credits Claude (Anthropic) for the code. Most commits up to `6529ff75` are Claude's, and 692 commit messages carry claude.ai/code session links.

Every "AI-made" statement is now about voices, sounds, pictures and models:
- README.md:70 and 72;
- STORE_PAGE.md:70;
- SPONSOR_USAGE.md:3 and 7;
- CREDITS.md:28;
- credits.ts:36.

README.md:72 now points to the Claude credit. See 4.5.

### 1.3 Photo PNG width

| Where | Before | After |
|---|---|---|
| README.md:38 | "Save photo downloads a PNG at least 1920 pixels wide." | "Save photo draws the shot at least 1920 pixels wide, crops it to your frame and downloads it as a PNG." |
| STORE_PAGE.md:46 | "… frames, saving PNGs at least 1920 pixels wide." | "… frames. A full-screen shot saves as a PNG at least 1920 pixels wide." |

Source: `photoPixelRatio` renders at least 1920 px wide (src/game/photoCam.ts:192–196). Then `cropRect` crops it to the frame (photoCam.ts:181–190; src/main.ts:1232–1253). On a landscape window, the Square, 4:5 and 9:16 frames therefore save narrower than 1920. A 1920×1080 render saves 1080, 864 and 608 px wide. The playtest checks the width only for the default Screen frame.

### 1.4 Replay skip on a controller

README.md:40 said "the bumpers or the d-pad skip". It now says "the bumpers or d-pad left and right skip".

Source: `replayPadMap` skips on buttons 4, 5, 14 and 15 (src/main.ts:1550–1560). D-pad up and down (12 and 13) are respawn and photo, not skip (src/core/input.ts:163).

### 1.5 What `npm run build` checks

README.md:58 said "every file the page needs is there" and "nothing loaded from another website". It now says "every file `index.html` and its scripts and styles link to is there" and "nothing in the HTML, scripts or styles that loads from another website".

SPONSOR_USAGE.md:47 said "It also fails if the page loads anything from another website". It now names the static scan (a `src`, `href`, `url()`, `fetch` or `import` that starts with `http`) and says the offline playtest checks the running game.

Source: scripts/check-build.mjs:65–96. It follows index.html, the JS import graph and CSS `url()`s. It doesn't check files fetched at run time (`./voice/index.json`, `./models/*.glb`, `./audio/…`). Its other-origin check is a regex over HTML, JS and CSS. The runtime refusal is in scripts/playtest.mjs:5–7 and 475.

### 1.6 When sound starts

STORE_PAGE.md:90 said "Sound starts on the first click". It now says "Sound starts when you click Drive (or start any event)".

Source: the audio starts only in `startAudio()` (src/main.ts:628–633), which `drive()` and `restart()` call (src/main.ts:568–575 and 609–612). Career and time-trial events go through `drive()` (src/main.ts:651–657). Clicking Settings or Career first starts no sound.

### 1.7 Smaller wording

SPONSOR_USAGE.md:12 said Hollis Rook and Pia Okafor "have no voice". It now says they "have no radio lines". RADIO has lines only for tess, mags, nyx, dario and celeste (src/game/radio.ts:93–97; counted).

## 2. Claims I checked hard and kept

- **Ramps at about 80 km/h.** This also holds for Venice's two crests. I worked out each crest's throw speed from the road's curvature at `6529ff75`, the same way `rampProblems` does (src/world/placements.ts:235–243). venice-laguna throws a car from about 20.6 m/s (74 km/h) and venice-ponte from about 19.8 m/s (71 km/h). Both are under the 22 m/s (79 km/h) wing speed (placements.ts:84–88). Every other ramp is a kicker.
- **Wing gates at about 94 km/h at most gates.** A closed gate needs minSpeed + 2 = 26 m/s (src/game/race.ts `gateReason`; src/world/track.ts GLIDE.minSpeed 24). Three gates ask less: amazon-canopy, everest-basecamp and baycity-fogline.
- **Nitro.**
  - Fill 0.2/s: 5 s.
  - Burn 0.4/s: 2.5 s.
  - Landings 1.5 s and 2 s, plus 0.25 s a ring.
  - Fold past 60°.
  - Only drifting fills it.
  - Sources: src/game/boost.ts, src/car/physics.ts, src/game/race.ts.
- **Controls.** Every keyboard and pad binding in both tables (src/core/input.ts DEFAULT_KEYS and the pad edges at :163).
  - The touch NITRO button shows under `@media (pointer: coarse)` (src/ui/style.css:119).
  - Rewind keeps 120 snapshots at 20 Hz, which is 6 s (src/game/race.ts:1089–1100).
  - The cameras are Chase, Far chase, Hood and Bumper (src/game/camera.ts:10).
  - Restart and respawn in one frame are checked by the playtest (scripts/playtest.mjs:14–15, 287, 307).
- **Menus with a controller.** src/ui/padnav.ts:1–4.
- **Cars.**
  - 9 cars, all open-wheel.
  - Start in the Albatross (neutral traits); the other 8 unlock by winning.
  - Each of the 8 has at least one con (src/game/gameplay.ts:20–60).
- **Career.**
  - 10 cities, 20 routes, 50 events and 10 cups of 5.
  - 20 time trials in the starter car, with a ghost (src/game/timeTrial.ts:1–3).
  - Points 25-18-15-12-10-8.
  - Medals Bronze to Zenith.
  - Podium guaranteed in the first 3 races.
  - Demo after 3 losses, or the skip on a drift.
  - Rivals Relaxed, Normal or Fierce.
  - Drive picks the next unwon event (src/game/careerRules.ts:89–94).
- **Rivals.**
  - 6 in all, 5 per sprint or circuit, 4 with radio lines (src/game/roster.ts).
  - They drift, use nitro and fly (src/game/ai.ts).
- **The crowd.** It cheers the green light, the finish, gate launches, big flights and your clean landings (src/audio/crowd.ts:100–116 and 187–191).
- **Everything else in the technical notes.**
  - WebGL2 (index.html:42).
  - Auto quality and dynamic resolution (src/render/quality.ts:53–70; src/core/save.ts:92).
  - Pause on hiding the tab or losing focus (src/main.ts:386–392). Losing focus during the countdown doesn't pause, which is close enough to keep.
  - Settings paths and save export and import.
- **Node.** Node 22.12 or newer.
  - Lockfile: vite `^20.19.0 || >=22.12.0`, vitest `^22.12.0 || ^24.0.0 || >=26.0.0`, playwright `>=20`.
  - package.json has no `engines` field.
- **Libraries and licences.** These come from package-lock.json: three 0.187.0 (MIT), postprocessing 6.39.6 (Zlib), @fontsource Barlow 5.3.0 (OFL-1.1), Vite (MIT), TypeScript (Apache-2.0), Vitest (MIT), tsx (MIT) and Playwright (Apache-2.0). Blender 5.3 comes from scripts/blender/build_models.py:2.
- **Sponsor scripts.** Every detail SPONSOR_USAGE.md gives matches scripts/gen-voice.ts and scripts/sponsor/common.ts:
  - MP3 at 44.1 kHz and 64 kbps;
  - the eleven_v4 model, falling back to eleven_multilingual_v2, and eleven_ttv_v3 for `--design`;
  - tags only for v3 and v4;
  - a seed from each line's id;
  - concurrency 2;
  - `--list-voices`;
  - the casting order;
  - the log fields;
  - the index rewrite and the unused-file note;
  - files it didn't make are kept;
  - `ELEVEN_API_KEY` is also accepted;
  - the masked key shows its first 3 and last 2 characters (`****` for keys of 8 characters or fewer);
  - errors are scrubbed of the key.

  The other gen scripts' descriptions in README.md:93–96 also match.
- **credits.ts.** Imports, the interface, the class, its methods and its one export (`CreditsPage`) are identical to src/ui/credits.ts at `6529ff75`. With strings and comments ignored, everything outside `SECTIONS` is the same. `SECTIONS` differs in data only (see 4.6). esbuild parses the file.

## 3. Claims I could not verify

1. "The commit history on GitHub shows the whole build" (STORE_PAGE.md:65). **Kept.** The history at `6529ff75` starts with "Initial commit" on 2026-12-03, and CI publishes to GitHub Pages. I didn't look at any remote, so I can't confirm that the repository is public on GitHub.
2. Whether the voices fit ElevenLabs' free plan. **Removed** the claim that they use the plan's allowance (SPONSOR_USAGE.md:35); see 4.2 for the numbers.
3. "3–18 December 2026" (CREDITS.md:3, the credits.ts intro). **Kept**, unchanged from `6529ff75`. PLAN.md says the project started on 3 December and entries close on 18 December; the jam's own dates aren't in the repository.
4. Two statements come from the brief, not the code. **Kept as plans:**
   - "The voices will be made with ElevenLabs before release" (SPONSOR_USAGE.md:14);
   - the built-in voices (SPONSOR_USAGE.md:25).
5. Behaviour in a real browser. I ran no browser, as instructed. The playtest's checks are the evidence for the frame-timing, photo, replay and offline claims.

## 4. For the lead to decide

### 4.1 After the voices are made

Once `public/voice/index.json` lists the files and `sponsor-log/voice.json` exists, these swaps put back the "made" wording. They keep the other fixes.

- README.md:70:

  > One sponsor tool made files for the game: **ElevenLabs**, for the radio voices of the crew chief and the four rivals who talk on the radio. The voices were made **ahead of time on the developer's computer** by `npm run gen:voice` and ship as ordinary MP3 files in `public/voice/`. Any voice, sound, picture or model an AI tool makes for the game is made the same way, ahead of time, and ships as a file. The game never calls an AI service, and no key goes into the build: the scripts read keys from environment variables, and `npm run build` fails if anything shaped like a key gets into `dist/`. With Settings → Audio → Radio subtitles on (as it is at first), every line also shows as a subtitle.

- README.md:72: "Nothing else in this build was made with AI (the code was written with Claude; see [CREDITS.md](CREDITS.md)):"
- README.md:92: last cell "the radio voices".
- README.md:98:
  - drop "; there's no log yet, since nothing has been made";
  - the end becomes "[SPONSOR_USAGE.md](SPONSOR_USAGE.md) records what was made and how."
- README.md:115: "public/  files that ship as they are: the radio voices, the Blender models and the file lists the game reads".
- STORE_PAGE.md:43: "**A crew chief and four voiced rivals on the radio,** with subtitles. …"
- STORE_PAGE.md:65: "… and every sound but the radio voices are made in code. …"
- STORE_PAGE.md:69: "**ElevenLabs** made the radio voices of the crew chief and the four rivals, ahead of time on the developer's computer. The voice files ship with the game. Nothing calls an AI service while you play, and no key is in the build."
- STORE_PAGE.md:70: the last sentence becomes "No other voice, sound, picture or model made by an AI tool is in this build."
- STORE_PAGE.md:73: "… lists what ElevenLabs made and how."
- STORE_PAGE.md:78: drop "At the moment the list is empty." and enter the ElevenLabs track.
- SPONSOR_USAGE.md:
  - title "# Sponsor tools: what was made and how";
  - line 3: "Driftwing GP used one sponsor tool to make files for the game: **ElevenLabs**, for the radio voices. It was used **ahead of time only**: a script on the developer's computer asked ElevenLabs for each voice line, and the files ship with the game. No other voice, sound, picture or model made by an AI tool is in the game.";
  - line 7: drop "There's no log yet, since nothing has been made.";
  - line 10: "## What ElevenLabs made";
  - line 14: "The numbers come from `sponsor-log/voice.json`.";
  - line 25: say which voices were used, as `scripts/sponsor/voices.json` records them;
  - line 26: "The files are MP3s (44.1 kHz, 64 kbps) named `public/voice/<line id>.mp3`. `public/voice/index.json` lists them, and the game reads that list before it fetches any voice.";
  - line 29: drop "When the script runs," and "Neither file exists yet.";
  - line 51: "## Making the voice files again".
- CREDITS.md:24–28:

  > ## AI tool used ahead of time
  >
  > - **ElevenLabs:** the radio voices of the crew chief and the four rivals who talk on the radio.
  >
  > The voice files were made on the developer's computer and ship with the game. Nothing calls an AI service while you play. No other voice, sound, picture or model made by an AI tool is in the game, and no files from fal.ai or Meshy. See [SPONSOR_USAGE.md](SPONSOR_USAGE.md) for exactly what was made and how.

- credits.ts:
  - title 'Made ahead of time with an AI tool';
  - `['ElevenLabs', 'Radio voices of the crew chief and four rivals']`;
  - `['', 'Nothing calls an AI service while you play: the voice files ship with the game.']`;
  - line 81 ends "… and SPONSOR_USAGE.md what ElevenLabs made."

### 4.2 How many lines to make, and the cost

The code has **211** lines: 176 for Tess, 8 for Mags and 9 each for Nyx, Dario and Celeste. The dry run at `6529ff75` says "Would make 211 voice files, about 11999 characters".

- **Delivery tags add characters.** With the default eleven_v4 the tags are sent, so the text sent is **13,200** characters. The dry run counts only the plain text. With eleven_multilingual_v2 it's 11,999.
- **Six lines can never play.** They are the `wingFull_*` groups in the Everest, Madrid, New York and Wild West radio files, 502 characters in all. The race says only `boostFull` (src/main.ts:1048–1049), and `RENAMED` maps `wingFull` to `boostFull`, not back (src/game/radio.ts:99–101). That leaves 205 playable lines.

The brief's "about 196" matches neither 211 nor 205. Decide which lines to make (`--only`), or delete the six. Check the total against the account's allowance before the bake: PLAN.md plans the free plan, and I recall its allowance as about 10,000 credits a month, which I couldn't check. Fill `{{VOICE_LINES}}` and `{{VOICE_CHARACTERS}}` from the log.

### 4.3 Built-in voices

The script doesn't insist on built-in voices. It casts, in order:
1. `voices.json`;
2. a voice in the account named after the character;
3. with `--design`, a designed voice;
4. otherwise the best-scoring voice in the account. A `premade` voice gets only +0.5 (scripts/gen-voice.ts:221–233, 264–284).

To keep "built-in voices", put their ids in `scripts/sponsor/voices.json` before the bake, or check what `voices.json` says afterwards.

### 4.4 Placeholders and sizes

`{{FIRST_FRAME_MB}}`, `{{BUILD_MB}}` and `{{VOICE_*}}` still need filling. check-build's "first playable frame" counts index.html and its JS and CSS only. The Blender GLBs (about 0.7 MB) and any voice files are fetched at run time and aren't in that number.

### 4.5 How "AI-made" is scoped

The brief's fact is "every AI-made file was made ahead of time on the developer's computer". The drafts now apply it to voices, sounds, pictures and models, because the code itself was written with Claude, partly in claude.ai/code sessions, so the blanket version might not hold for code. Keep this scoping or choose other wording.

### 4.6 credits.ts and "strings only"

The code and exports are identical. The non-string differences are in the `SECTIONS` data:
- the writer added one section ("Made in Blender");
- the AI section has 2 lines instead of 4.

If "strings only" has to mean the same number of sections and lines, say so.

### 4.7 The in-game credit before the bake

"(not in this build yet)" is accurate but odd on a credits screen. The options are:
- bake before release, as planned, and swap in 4.1;
- or drop the ElevenLabs line until then.

### 4.8 Stale comments and labels (code, so not changed)

The writer listed these in CLAIMS.md, and they are still open:
- src/game/radio.ts:3–4 says subtitles always show;
- src/core/input.ts:14 labels respawn "Respawn at checkpoint";
- src/core/input.ts:20 labels pad nitro "LB" only;
- src/ui/trophy.ts:1–2 calls it "the Meshy model";
- src/ui/postcard.ts:1–3 mentions fal.ai postcards;
- src/world/track.ts:287 says 86 km/h;
- the credits page's key-art hook;
- Settings has a Music slider with no music.

### 4.9 Car names

The cars carry F4, F3, F2, F1 and FE after their seabird names (src/car/carDefs.ts), which echo the FIA series names. The drafts don't print these names, but "no real car makers" and "original" sit next to them. Your call whether that matters.
