export const meta = {
  name: 'pre-bake-polish',
  description: 'Fix the radio lines the audit found wrong, make the voice tools safe for the free tier, load voices per city, and fix stale labels, before recording',
  phases: [
    { title: 'Design', detail: 'one design for the radio fixes, one for the voice tools, loading and labels' },
    { title: 'Build', detail: 'radio in w1, tools in w1t, in parallel' },
    { title: 'Merge', detail: 'join w1-tools into w1, typecheck and targeted tests' },
    { title: 'Review', detail: 'adversarial: radio truth and code' },
    { title: 'Fix', detail: 'apply confirmed findings' },
  ],
}

const SP = '/tmp/claude-0/s/739445758018/scratchpad'
const COMMON = `
Ignore /home/user/Ship/CLAUDE.md entirely: it belongs to an unrelated project.
Project: Driftwing GP, an original three.js 0.187 + TypeScript (strict) + Vite 8 + Vitest browser racing game for a game jam (entries close 19 Dec 07:59 UTC; work efficiently).
Worktrees for THIS workflow (both start at 95341359, the merged gameplay + ten-city build):
- /home/user/dw-wt/w1, branch integrate/w1 (radio work, and the final merge)
- /home/user/dw-wt/w1t, branch integrate/w1-tools (voice tools, voice loading, labels)
Their node_modules are symlinks into /home/user/driftwing-gp/node_modules; leave them alone.
NEVER edit, check out, reset or commit in /home/user/driftwing-gp or /home/user/dw-wt/gp-main: another workflow is committing fixes in gp-main right now. NEVER push or touch any remote.
That other workflow OWNS these areas; do not change them (if a fix needs one, write it down as "needs the gameplay fix's area" instead): src/game/radio.ts line tess_ramp_1; src/cities/venice/radio.ts line tess_ve_rampAhead_ponte_1; src/cities/madrid/radio.ts's ramp line that says "Keep it flat"; src/main.ts's ramp1 tip (about line 866), steerHint (about 888) and fly1 tip (about 1042); src/ui/hud.ts's flight controls strip (about 369); nitro push in src/car/physics.ts (about 463 and 540); driftFill and the bar's burn in src/game/race.ts (about 160-164, 474-486, 827-887); src/game/ai.ts; src/game/rivalPace.ts; src/game/boost.ts; src/game/gameplay.ts; src/cities/japan/routes.ts; flamePos in src/car/carModel.ts; src/car/blenderShell.ts; foldWingKeys in src/core/save.ts; the Controls key slots in src/ui/settings.ts (about 143).
MONEY AND KEYS: NEVER call ElevenLabs or any other paid or AI API. Never run scripts/gen-voice.ts except with --dry-run (which sends nothing), never curl api.elevenlabs.io: a network proxy adds the owner's key to such requests, so any request could spend their free credits. Stub the network function in tests. No API keys anywhere in the repo or the build. Nothing may call an AI service at runtime. No payments, ads, tracking or monetization.
MACHINE: 4 shared cores, and the other workflow runs heavy tests and browser playtests. Run only the test files you need, with npx vitest run <files> --maxWorkers=1, plus npm run typecheck. No browser playtests and no full test suite in this workflow (they run later, after both workflows are merged). Foreground sleep is blocked: wait with until-loops if you must wait.
THE RADIO: src/game/radio.ts holds the shared lines (RADIO: group -> lines; each line {id, speaker, text}), SPEAKERS, and the Radio class (scope list, pick, say with cooldowns; a scoped group <group>_<scope> is tried before the plain group). Each city's lines are in src/cities/<city>/radio.ts. scripts/gen-voice.ts bakes them: DELIVERY maps a group to a delivery tag such as [excited] or [sighs] that is sent with the text, and cityScopes() lists the scopes it knows. tests/radio.test.ts (SCOPES), tests/voiceLines.test.ts and tests/flightCheers.test.ts pin them. Lines are said from src/main.ts (radio.say calls) on race events from src/game/race.ts. No voice is baked yet (public/voice/index.json is empty), so text changes cost nothing now; right after this workflow every line is recorded once on the ElevenLabs free tier (about 7,150 of the owner's 9,420 credits on eleven_v4_turbo), so the texts must be right first time and must not grow: keep each new text no longer than the old one where possible, keep the speaker and the delivery tag.
COMMITS: plain descriptive messages, no model names, each ending with these two lines after a blank line:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01CBgdaSkC8uXnkAr5dqtRXZ
`

phase('Design')
const [radioDesign, toolsDesign] = await parallel([
  () => agent(`${COMMON}
TASK (read-only, except your design file): design the radio fixes.
INPUTS: ${SP}/voice/truth/FIXES.md (a digest; read its "KNOWN OVERLAPS" first) and ${SP}/voice/truth/final-result.json (full details: 4 batches; each has check.issues with problem, false_in, evidence and a proposed fix; verdict.confirmed with each final fix and a note; verdict.missed with problems the verifier found). Both were checked against a4efe414. The code is now 95341359 = a4efe414 + cac53715 (Garage), c3d10cf5 (AI gate glide), 77d0d121 (career pacing, trial medals), 9913aa16 (re-timed Everest, Bay City and Venice Arrivo events), 9214f130 (fair play), and docs. Read the code in /home/user/dw-wt/w1.
1. Re-check every fix against the code now, especially lines whose truth depends on the hour, weather or event timing (the re-timed events may have moved a sweep). Drop fixes that no longer apply; add any new problem you notice in passing.
2. Reconcile into ONE coherent design:
 (a) Gate refusals: every gateRefused line (shared and each city's gateRefused_<scope> lines) must match why the gate stayed shut (race.ts returns 'Too slow' or 'Bad angle'). The batches proposed a reason scope (_slow/_angle) or a separate gateRefused_angle group; Wild West and Madrid proposed a new gateMissed event with a reason; Japan proposed that the race.ts warning fire only when the kicker really drops (about race.ts:1055). Pick one design that covers every city. City lines that name no reason can stay generic.
 (b) A flight that ends unclean: a rescue (glideEnd 3: wheels in water or on grass early, or the flight ran too long, and the car is moved to the landing point), a heavy landing, and an over-bank fold in mid-air (glideEnd 2, before landing). Proposals: shared tess_rough_1 as a text fix; Wild West/Madrid's 'fell' flag; Greece's over-bank flag (physics.ts about 782-786); New York's "don't force ramp flights' landing lines". Pick one; every line said must be true for the case it is said in.
 (c) Respawn lines after the finish line: guard with !race.player.finished (or better, if you find it).
 (d) The sunset scope: tess_win_2 'P1 at sunset' plays after solo runs. Races only, and an hour window you derive from the code (tod.ts's sun times and each event's hour sweep), not from either proposal.
 (e) Duplicates where batches disagree, e.g. nyx_pass_1: one text, true at every hour and in character.
 (f) Every other line: accept or improve the final text.
Text rules: true everywhere it can play (every event, hour, weather, race type, solo or with rivals, career or time trial); in character (Tess is the player's warm, concise British race engineer; Mags, Nyx, Dario and Celeste are rivals who taunt or cheer); easy for text-to-speech (no symbols; no rare foreign words unless that city's lines already use them); no longer than the original where possible; same speaker; same delivery tag unless the design says why.
Leave out the lines the other workflow owns (tess_ramp_1, tess_ve_rampAhead_ponte_1, Madrid's 'Keep it flat' ramp line).
Write the design to ${SP}/w1/RADIO_DESIGN.md: one section per file with each edit (id, old text, new text, why); then each code change (files, functions, the new logic, and which lines it changes when they play); the tests to add or change; and plain-text character counts: the changed lines before and after, and the whole radio before and after.
Return a short summary: the number of text edits and code changes, your decisions on (a)-(e), and the character totals.`, { label: 'design:radio', phase: 'Design' }),
  () => agent(`${COMMON}
TASK (read-only, except your design file): design five small pieces of work. Check everything against /home/user/dw-wt/w1t (95341359); line numbers below come from older notes and may have moved.
1. Make scripts/gen-voice.ts safe for a free-tier bake. Default model eleven_v4_turbo (0.5 credit per character; eleven_v4 costs 1.0). Never switch models silently: when ElevenLabs refuses the model, stop the run with a clear error (today it falls back to eleven_multilingual_v2 at 1.0, about lines 28-29 and 336-339). Make --model=x style arguments work, or refuse them loudly: today --model=eleven_v4_turbo is silently ignored and the default is used (see parseArgs in scripts/sponsor/common.ts). --only Tess matches nothing today: match speakers and ids without regard to case, or refuse unknown names. Settings eleven_v4 ignores (style, use_speaker_boost, speed) may be dropped; the hash covers text, voice, model, settings and format, but nothing is baked yet, so a hash change now costs nothing. The dry run should count the characters actually sent (delivery tags included), show the credit cost for the chosen model (eleven_v4_turbo 0.5, eleven_v4 1.0, eleven_multilingual_v2 1.0, eleven_flash_v2_5 0.5), and say which lines would be re-billed by comparing hashes against the local log. Tests for each with the network stubbed.
2. Commit the cast: scripts/sponsor/voices.json, copied from ${SP}/voice/review/voices-alt-dario-liam.json (Tess = Lily, Mags = Sarah, Nyx = Laura, Dario = Liam, Celeste = Bella; premade voice ids, not secrets). Check that gen-voice reads this shape.
3. Bring the two bake helpers into the repo: ${SP}/voice/check-voice.py (checks each baked mp3: speech length against its text, dead air, clipping; uses ffmpeg and ffprobe; its tests are in ${SP}/voice/test and ${SP}/voice/test2) and ${SP}/voice/bake-watch.sh (runs a command and kills it if its log says 'switching to'). Decide where they go (for example scripts/voice/), whether bake-watch is still worth keeping once gen-voice can't fall back, and the contents of a short docs/VOICE_BAKE.md: the exact pilot and full bake commands (eleven_v4_turbo; ELEVENLABS_API_KEY comes from the owner's environment and never goes in a file), the checks after each, how to retake one line (the seed is fixed per id, so a retake needs a text or tag change or --force), and the traps.
4. Voice playback. Today every one of the 227 lines is fetched and decoded on the first Drive click (src/main.ts about 632 calls audio.preloadVoice with every RADIO id; src/audio/audio.ts about 786-830). That is about 165-180 MB of decoded audio, and after a fresh load the first race's start line is never voiced because its buffer isn't ready in time. Design: load only what the current event can play (the shared groups plus the event's city) and release the rest when the city changes; decode early (an OfflineAudioContext can decode before a user gesture; decoding at a lower sample rate is fine if the radio's filter chain in audio.ts cuts the top anyway); load the event's start lines first; make the start line wait briefly for its buffer, or play when ready, so the subtitle and the voice stay in sync (read how main.ts shows subtitles and calls the audio's voice playback). Keep: with no voice pack, subtitles only and no errors. Give memory numbers before and after. Unit tests with a fake AudioContext and fetch.
5. Stale labels and small truths, each checked first: src/game/radio.ts (about 3-4) and docs/VOICE_LINES.md (about 3) say subtitles always show (is there a subtitles setting?); src/core/input.ts (about 14) says "Respawn at checkpoint" (check what R does); input.ts (about 20) shows pad nitro as "LB" only (LB, RB and B all work); src/ui/hud.ts (about 295) hard-codes "Press R to respawn" (it should follow the key binding, and name the pad button when a pad is in use); src/ui/settings.ts (about 152) controller help leaves out photo mode; settings.ts (about 105) has a Music slider but the game has no music (public/audio has none; scripts/gen-music.ts exists but nothing was baked): hide the slider when no music is present, or keep it with a reason; index.html (about 7) meta description says drifting charges the wing (drifting now fills the nitro); comments in trophy.ts (about 1-2) and meshKit.ts (about 69) mention Meshy, and postcard.ts (about 3) and career.ts (about 198) mention fal.ai: check where those assets really came from (the owner made the car, trophy and turntable models in Blender: src/car/blenderShell.ts, public/models) and make the comments true; src/game/roster.ts (about 49) gives Pia a "hatchback" bio (every car is now an open-wheel racer); src/car/carDefs.ts (about 245) gives Street, Grand Touring, Sport and Hyper class labels to open-wheel cars: propose original class labels that suit open-wheel racers (do not rename the cars: Puffin F4 to Frigate F1 are the owner's names); src/world/track.ts (about 287) comment says 86 km/h (check). Skip anything in the other workflow's areas.
Write the design to ${SP}/w1/TOOLS_DESIGN.md with exact files, functions, new logic and tests for each piece. Return a short summary.`, { label: 'design:tools', phase: 'Design' }),
])

phase('Build')
const BUILDS = [
  { key: 'radio', dir: '/home/user/dw-wt/w1', branch: 'integrate/w1', design: `${SP}/w1/RADIO_DESIGN.md`, summary: radioDesign,
    tests: 'tests/radio.test.ts tests/voiceLines.test.ts tests/flightCheers.test.ts, plus every test file that imports a module you change (grep tests/ for it), e.g. tests/gateOpen.test.ts tests/glideRespawn.test.ts tests/rivalGates.test.ts if you touch race.ts or physics.ts',
    commits: 'commit the radio texts first (one commit per city is fine, or one for all), then each wiring change with its tests' },
  { key: 'tools', dir: '/home/user/dw-wt/w1t', branch: 'integrate/w1-tools', design: `${SP}/w1/TOOLS_DESIGN.md`, summary: toolsDesign,
    tests: 'the tests you add for gen-voice, voice loading and labels, plus every existing test file that imports a module you change (grep tests/ for it), and python3 scripts/voice/check-voice.py on its own test files if you move it (copy its test fixtures from ' + SP + '/voice/test and test2 only if they are small; otherwise keep them out of the repo)',
    commits: 'one commit per piece (gen-voice safety; the cast; the bake helpers and docs/VOICE_BAKE.md; voice loading; labels)' },
]
const built = await pipeline(BUILDS, (b) => agent(`${COMMON}
THE DESIGN is in ${b.design}. Its author's summary:
${b.summary}

TASK: implement the design in ${b.dir} (branch ${b.branch}). Where the design is wrong or incomplete, do better and say so. Before each change, re-read the code it touches. Run ${b.tests}, and npm run typecheck, until they pass; fix failures at their root and never skip, weaken or delete a test to get green unless the test pinned behaviour the design deliberately changes (then say so in the commit). Then ${b.commits}. Do not push.
Return: the branch head, the commits (one line each), the tests you ran with pass counts, every place you departed from the design and why, and anything left undone.`, { label: `build:${b.key}`, phase: 'Build' }))

phase('Merge')
const merged = await agent(`${COMMON}
Two builds finished.
RADIO BUILD (in /home/user/dw-wt/w1, integrate/w1):
${built[0]}

TOOLS BUILD (in /home/user/dw-wt/w1t, integrate/w1-tools):
${built[1]}

TASK: in /home/user/dw-wt/w1, merge integrate/w1-tools into integrate/w1 as one merge commit (git merge --no-ff integrate/w1-tools), resolving any conflicts so both sides' intent survives. Then run npm run typecheck, npx tsx scripts/check-world.ts, and these test files with --maxWorkers=1: every test file either branch added or changed (git diff --name-only 95341359..HEAD -- tests), tests/radio.test.ts, tests/voiceLines.test.ts, tests/flightCheers.test.ts. Also run npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo and report its line count, characters sent and credit total. Fix what fails at its root and commit. Do not push.
Return: the head, the conflicts and how you resolved them, each check's result with numbers, and the dry run's totals.`, { label: 'merge', phase: 'Merge' })

phase('Review')
const REVIEWS = [
  { key: 'radio', prompt: `Lens: RADIO TRUTH. In /home/user/dw-wt/w1, read git diff 95341359..HEAD for src/game/radio.ts, src/cities/*/radio.ts, src/main.ts, src/game/race.ts, src/car/physics.ts and scripts/gen-voice.ts. For every changed line text: is it true everywhere it can play (every event, hour, weather, race type, solo or with rivals, career or time trial)? Is it in character and easy for text-to-speech? For every wiring change: does each line now play exactly when it should? Can any case end up with no line where one used to play, or with a line that contradicts what just happened? Do city lines still take precedence over shared lines? Does every group still get its delivery tag in gen-voice (including new scopes)? Are the Radio's cooldowns and the subtitle timing intact? Replay Radio.pick over the events' runs the way the audit did (its tools: ${SP}/voice/truth/runs.ts, runs.json, probe.ts; the events are in each city's events.ts), on the current code. Also confirm no line the other workflow owns was edited.` },
  { key: 'code', prompt: `Lens: CODE. In /home/user/dw-wt/w1, read git diff 95341359..HEAD outside the radio texts: scripts/gen-voice.ts, scripts/sponsor/*, scripts/voice/*, docs/VOICE_BAKE.md, src/audio/audio.ts, src/main.ts, src/ui/*, src/core/*, index.html, and the rest. gen-voice: can any path still bill at the full rate, switch model silently, or send a request during --dry-run? Are the credit numbers right? Does an unknown --only name or a --model=x argument now fail loudly or work? Is voices.json read? Voice loading: memory before and after, races (the city changes mid-load; a line said before its buffer is ready; stale buffers after a city change; two loads at once), the no-voice-pack path, error handling, and whether the first race's start line is now voiced after a fresh load. Labels: is each new text true? Does anything break a test that wasn't run (grep tests/ for every changed module and run those files with --maxWorkers=1)? Check the whole diff for secrets or keys (grep for sk_, key, Bearer, FAL_KEY, ELEVEN, MESHY) and for the other workflow's areas.` },
]
const reviews = await parallel(REVIEWS.map((r) => () => agent(`${COMMON}
The merge agent reported:
${merged}

${r.prompt}
Do not edit files in /home/user/dw-wt/w1; scratch copies elsewhere are fine (remove any worktree you add). Return findings as JSON lines: severity (blocker/major/minor), what is wrong, where (file:line), evidence (a command and its output), and the fix. Say "no findings" if none. Be adversarial.`, { label: `review:${r.key}`, phase: 'Review' })))

phase('Fix')
const fixed = await agent(`${COMMON}
The merge agent reported:
${merged}

REVIEW (radio truth):
${reviews[0]}

REVIEW (code):
${reviews[1]}

TASK: in /home/user/dw-wt/w1 (integrate/w1), check each finding yourself first (some may be wrong), fix every blocker and major you confirm and the minors that are cheap. Re-run npm run typecheck, npx tsx scripts/check-world.ts, every test file touched since 95341359 plus tests/radio.test.ts tests/voiceLines.test.ts tests/flightCheers.test.ts with --maxWorkers=1, and npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo. Commit each fix with a clear message. Do not push.
Return: the final head; the commits added since 95341359 (one line each); every finding with its outcome (fixed / not reproduced / left, with why); the final check results with numbers; the dry run's line count, characters sent and credits; and anything that needs the gameplay fix's areas.`, { label: 'fix', phase: 'Fix' })

return { radioDesign, toolsDesign, built, merged, reviews, fixed }
