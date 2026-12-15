export const meta = {
  name: 'gameplay-onto-main',
  description: 'Merge the gameplay branch onto the 10-city main, keeping the owner\'s nitro, flight and F1 handling',
  phases: [
    { title: 'Map', detail: 'two readers: owner changes on main; gameplay branch features' },
    { title: 'Plan', detail: 'one boost, one flight system, per-file resolution' },
    { title: 'Merge', detail: 'merge in a worktree, run every check and playtest' },
    { title: 'Verify', detail: 'owner features kept; design rules met; playtests and budgets' },
    { title: 'Fix', detail: 'apply confirmed fixes, re-run checks' },
  ],
}

const COMMON = `
Ignore /home/user/Ship/CLAUDE.md entirely: it belongs to an unrelated project.
Project: Driftwing GP, an original three.js 0.187 + TypeScript + Vite 8 + Vitest browser racing game for a game jam.
Main checkout: /home/user/driftwing-gp, on branch claude/cool-knuth-tk6bhd at ${args.head}: origin/main (${args.main}) plus all 10 cities merged (japan amazon rome everest newyork baycity wildwest madrid greece venice) plus a playtest timeout fix. NEVER edit, check out, reset or commit in /home/user/driftwing-gp itself, and NEVER push or touch any remote.
Gameplay branch: integrate/gameplay at ${args.gameplay} (65 commits, worktree /home/user/dw-wt/gp-merge, which holds one UNCOMMITTED, unverified edit to scripts/playtest-flight.mjs left by an earlier agent: longer timeouts and a steering note; judge it on its merits). Its merge base with main is fb43499b. It conflicts with main in: CHANGELOG.md scripts/gen-sfx.ts scripts/playtest.mjs src/audio/audio.ts src/car/physics.ts src/core/input.ts src/game/camera.ts src/game/finishStop.ts src/game/race.ts src/main.ts src/ui/hud.ts src/ui/settings.ts src/ui/title.ts.
The owner's own work on main since bebc291 (non-merge commits): 1266dc0c drift-charged nitro (N), smoother handling, F1 car models, HUD/effects; 03456e50 higher F1 traction/downforce, all 9 cars as F1 racers, rear dust/wake spray; d3299b3f Blender GLB models (F1 chassis, trophy, turntable via src/car/blenderShell.ts), save export/import, 9:16 photo, bloom guard; 5d0559e0 locked Driftwing mid-air flight controls; 18440f71 sponsor scripts; c2a17ae7 CI playtest and --shots. The owner's intent is written in docs/HANDLING_AND_NITRO_NOTES.md (read it): keep the TS engine and the gameplay contract, the nitro IS the gameplay branch's drift-filled boost bar, fired with N (plus Shift/Space, gamepad, touch), deterministic.
The owner's game design rules (binding): drifting is the only boost source; wing gates and ramps launch for free; steer and dive in the air; ramps are a mix plus rings; 5 rivals; no takedowns; career: only 1st advances; races 1-3 rubber-band with a guaranteed podium, from race 4 harder but fair; after 3 losses a skippable perfect-AI demo; car unlocks come with trade-offs; time trial uses the starter car; a steering sensitivity setting; crowd and engine sound.
Hard rules: no API keys anywhere; nothing calls an AI service at runtime; no payments, ads, tracking or monetization. Test only in muted headless Chromium (no sound, no pop-ups). The machine has 4 shared cores: use npx vitest run --maxWorkers=2, and run one browser playtest at a time. Use the preinstalled Playwright (node_modules/playwright is a symlink to it). Foreground sleep is blocked: wait with until-loops.
To make a worktree: git -C /home/user/driftwing-gp worktree add <dir> <ref>, then mkdir <dir>/node_modules and symlink every entry of /home/user/driftwing-gp/node_modules into it (including .bin and .package-lock.json).
Commits: plain descriptive messages, no model names, each ending with these two lines after a blank line:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01CBgdaSkC8uXnkAr5dqtRXZ
`

phase('Map')
const [ownerMap, gpMap] = await parallel([
  () => agent(`${COMMON}
TASK (read-only, no edits): map the OWNER's changes on main since bebc291 that touch gameplay: nitro, handling/physics, flight controls, input, HUD, settings, audio, camera, race, finishStop, title, gen-sfx, playtest. Use git log/diff bebc291..origin/main in /home/user/driftwing-gp (read with git show, never check out). For each feature: what it does for the player, the main code paths (file:function), its tunable numbers, the tests that pin it, the keys/buttons it uses, and anything a merge must not break. Also note where the owner's code assumes things the gameplay branch changes (e.g. Vehicle.boost, glide landing boost, flight state). Return a compact report (at most 1500 words).`, { label: 'map:owner', phase: 'Map' }),
  () => agent(`${COMMON}
TASK (read-only, no edits): map the GAMEPLAY branch integrate/gameplay (fb43499b..${args.gameplay}) per feature: boost (src/game/boost.ts, boostFx), flight (src/game/flight.ts), ramps/rings/crowds (placements, placementsView), career rules (careerRules.ts, rubber-band, guaranteed podium, demo after 3 losses), rival pace and AI boosting/gliding, time trial (starter car, medals, ghost), car unlock trade-offs, steering sensitivity, radio changes (RENAMED wingFull->boostFull: the cities' wingFull_* lines become dead and should move to gateAhead_*), tips, HUD, results, settings, playtests (playtest.mjs, playtest-career.mjs, playtest-flight.mjs) and their known state. For each: what it does, main code paths, the tests that pin it, and which of the 13 conflicting files it touches. Also list what each city needs from it (defaults for routes without their own ramps/rings/crowds). Return a compact report (at most 1500 words).`, { label: 'map:gameplay', phase: 'Map' }),
])

phase('Plan')
const plan = await agent(`${COMMON}
Two reports follow. OWNER MAP:
${ownerMap}

GAMEPLAY MAP:
${gpMap}

TASK (read-only, no edits): write the merge plan for bringing integrate/gameplay onto ${args.head}. Decide, with reasons tied to the owner's notes and design rules:
1. ONE boost system: the owner's nitro (keys N plus Shift/Space if the notes ask, gamepad LB, touch; rebinding in Settings; flames; afterburner audio) as the player's control and look, with the gameplay branch's drift-fill rules, rival boosting, radio, career-race-1 start boost and HUD bar folded in, or the reverse; say exactly which code survives and what is deleted, so no second meter or second trigger remains.
2. ONE flight system: the owner's locked mid-air flight controls vs src/game/flight.ts (free launches at gates and ramps, steer and dive, landing rules, rival flights). Same exactness.
3. Physics: keep the owner's F1 handling; list the gameplay hooks that must be ported into it.
4. A resolution for every one of the 13 conflicting files, hunk by hunk where they overlap.
5. The cities: the wingFull_* -> gateAhead_* move in all 10 cities' radio lines (and the voice script's list), defaults for cities without their own ramps/rings/crowds, and tests that will need their timing headroom (2x) under the merged load.
6. The checks to run and which tests are expected to change, and why.
Return the plan as numbered steps an engineer can follow (at most 2000 words).`, { label: 'plan', phase: 'Plan' })

phase('Merge')
const merged = await agent(`${COMMON}
THE PLAN (follow it; where it is wrong, do better and say so):
${plan}

TASK (CONTINUE an interrupted merge). The container restarted under the previous merge agent at about 00:05 UTC on 15 December; its files survived. The worktree /home/user/dw-wt/gp-main exists on branch integrate/gameplay-main. Do NOT recreate it, reset it or redo the merge. Note: the main checkout's branch claude/cool-knuth-tk6bhd has moved on to 5d97191b since this brief was written (see step 4 below).
Its state now:
- 5775f2a3 Merge integrate/gameplay: one Nitro bar, the owner's flight law in gameplay's flights (all 13 conflicts resolved per the plan).
- 085fcdc8 Flight playtest: longer waits, steer the first flight at 0.4, fail fast on an early finish (the playtest-flight.mjs edit from gp-merge, judged and kept).
- 6529ff75 Cars: the Frigate F1 gets its trade-offs and a career win.
- 27 UNCOMMITTED files (see git status and git diff), the plan's cities-and-radio step, mostly done: the cities' wingFull_* lines renamed to gateAhead_* (full-wing openers dropped); the pending city radio lines promoted (Amazon, Bay City, Greece, Venice, Madrid); the old full-wing alias dropped from src/game/radio.ts, with tests/flightCheers.test.ts and tests/voiceLines.test.ts re-pinned to the boostFull group; delivery tags for the new radio groups; crowd spots skipped at ramps marked crowd: false (with a test in tests/crowd.test.ts); the New York bascule note; Bay City's unread startWing deleted.
- The previous agent then ran the radio, crowd and touched city tests. Wild West's rail beats self-test (src/cities/wildwest/selftest/rail.ts, with MAIL_DRIVE and MAIL_TABLE in src/cities/wildwest/art/rail.ts) failed after the merge, and it was tuning the Mail train's driver over a recorded AI run when it stopped. It may have left a half-tuned edit in those files, and scratch scripts outside the repo.
Do this:
1. Review the uncommitted diff for correctness against the plan. Keep what is right, finish what is half-done, and commit it in a few logical commits (radio and cities; crowds and placements; Wild West's train).
2. Fix the Wild West rail beats failure at its root: the train set piece must stay in frame for the merged flight. Main's own fix (f13df4e3) tuned MAIL_DRIVE for the owner's flight law (glideCap 72, glideAcc 9, glideFrom 2060, glideTo 2484, rateK 4 feed-forward, MAIL_TABLE lip target 1825), and the self-test asserts glide.time > 3 and in-frame >= 0.95. Don't weaken those thresholds.
3. The plan's step 10: run every check: npm run typecheck; npx tsx scripts/check-world.ts; npx vitest run --maxWorkers=2; npx vite build && node scripts/check-build.mjs; node scripts/playtest.mjs --quick; node scripts/playtest-career.mjs; node scripts/playtest-flight.mjs (use their own flags; read their headers). Fix what fails at its root; never skip, weaken or delete a test to get green unless the plan shows the test pinned behaviour the owner replaced, and then say so in the commit.
4. The plan's step 11, CHANGED: merge claude/cool-knuth-tk6bhd at 5d97191b instead of cbef5cd9, as one merge commit. It contains cbef5cd9 plus 98cf5e97 (a changelog rewording) and 5d97191b (Everest's polish from the city's own review: only Everest's own files, including its Stage 0 race data and radio). Make sure Everest's new data and lines use the merged names (gateAhead_*, no wingFull_*, no startWing, nothing the merge removed). Then repeat every check in step 3.
5. Commit each step with a clear message. Do not push. Never edit, check out or commit in /home/user/driftwing-gp itself.
Return: the branch head, the list of commits with one line each, each check's result with numbers (tests passed/total, build sizes vs the budget, playtest checks), every decision you took that differs from the plan, and anything left broken or unverified.`, { label: 'merge', phase: 'Merge' })

phase('Verify')
const LENSES = [
  { key: 'owner', prompt: `Lens: the OWNER's features must be intact in /home/user/dw-wt/gp-main (branch integrate/gameplay-main) compared with ${args.main}: nitro on N, Shift/Space if they were there, gamepad LB, touch, rebinding in Settings -> Controls; its meter filling only from drifting; flames, afterburner audio, FOV kick; the F1 handling numbers (traction, downforce, drift entry, wall slide); locked mid-air flight controls; Blender GLB chassis/trophy/turntable; save export/import; 9:16 photo; bloom guard; dust and wake spray. Read the code and run the tests that pin each (git worktree is shared; do not edit files there).` },
  { key: 'design', prompt: `Lens: the owner's DESIGN RULES must hold in /home/user/dw-wt/gp-main: check each rule in the code paths and tests, including that there is exactly one boost meter and one boost trigger, exactly one flight system, the gates and ramps launch for free, 5 rivals, no takedowns, the career rules (only 1st advances, races 1-3 guaranteed podium, demo after 3 losses, skippable), time trial with the starter car, unlock trade-offs, steering sensitivity, crowd and engine sound, and that all 10 cities' radio lines resolve (no dead wingFull_* lines). Do not edit files there.` },
  { key: 'play', prompt: `Lens: does it PLAY and fit the budgets? In a fresh worktree of integrate/gameplay-main (make your own, e.g. /home/user/dw-wt/gp-verify, and remove it after), run node scripts/playtest.mjs --quick, node scripts/playtest-career.mjs and node scripts/playtest-flight.mjs one at a time, look at their screenshots yourself, and compare draw calls and triangles at Japan's grid view on Medium against 5d97191b (the ten-city branch claude/cool-knuth-tk6bhd; make a second worktree of it, e.g. /home/user/dw-wt/gp-base, and remove it after) with scripts/measure.mjs or scripts/frame-breakdown.mjs (budget: at most +10 calls and +50k triangles), and the first download (budget: at most +1 MB, from check-build). Report anything that looks wrong in the screenshots.` },
]
const reviews = await parallel(LENSES.map((l) => () => agent(`${COMMON}
The merge agent reported:
${merged}

${l.prompt}
Return findings as JSON-like lines: severity (blocker/major/minor), what is wrong, where (file:line), evidence (a command and its output, or a screenshot path), and the fix. Say "no findings" if none. Be adversarial: try to find what the merge broke.`, { label: `verify:${l.key}`, phase: 'Verify' })))

phase('Fix')
const fixed = await agent(`${COMMON}
The merge agent reported:
${merged}

Three reviewers reported:
${reviews.map((r, i) => `--- ${LENSES[i].key} ---\n${r}`).join('\n')}

TASK: in /home/user/dw-wt/gp-main (branch integrate/gameplay-main), check each finding yourself first (some may be wrong), fix every blocker and major you confirm, and the minors that are cheap. Re-run typecheck, check-world, the full vitest suite, the build with check-build, and the three playtests. Commit each fix with a clear message. Do not push.
Return: the final branch head, the commits you added, every finding with its outcome (fixed / not reproduced / left, with why), and the final check results with numbers.`, { label: 'fix', phase: 'Fix' })

return { plan, merged, reviews, fixed }