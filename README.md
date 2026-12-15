# Session notes (saved when work was paused, 15 Dec 2026, about 08:05 UTC)

This branch holds no game code. It keeps the lead session's notes and its unfinished work's records, so nothing is lost when the cloud container is cleared. The code itself is on the `claude/wip/*` branches listed below.

## Where the work stopped

The owner asked to pause everything at about 08:00 UTC on 15 Dec. Two workflows were stopped part-way:

1. **Gameplay merge, Fix phase** (`notes/workflows/scripts/gameplay-onto-main-wf_3ac9d5ee-968.js`).
   - Code: branch `claude/wip/gameplay-fixes` (head 13f280aa) = draft PR #9's head 95341359 plus 16 fix commits:
     - the owner's nitro push and fill rule restored;
     - rivals drift and boost;
     - career race 4 harder than race 3 again;
     - Japan's hump bridge is a crest with a ring;
     - the ramp advice reworded (W dives);
     - LB/RB/B nitro help, the old wing key folded into at most two nitro keys, flames at the GLB exhaust, and the HUD strip's A/D;
     - test pins.
   - The fix agent was running its final playtests when stopped, so **the full checks have not been run on 13f280aa.**
   - The review findings it was fixing are in `notes/workflows/journals/wf_3ac9d5ee-968.journal.jsonl` (the results of verify:owner, verify:design and verify:play).
2. **Pre-bake polish** (`notes/workflows/scripts/pre-bake-polish-wf_2f6f00e0-7cf.js`).
   - Code: branch `claude/wip/prebake` (head 66df99a5) = 95341359 plus 13 commits:
     - the radio lines the audit found untrue, fixed;
     - gate refusals called with their reason;
     - each kind of flight end gets its own line;
     - quiet after the finish;
     - gen-voice defaults to eleven_v4_turbo and never falls back silently;
     - the cast in scripts/sponsor/voices.json;
     - check-voice and bake-watch moved into scripts/voice/, plus docs/VOICE_BAKE.md;
     - per-city voice loading;
     - stale labels.
   - Its code review found no blocker or major problems, only 7 minor ones. The radio-truth review and the Fix phase had not finished. Targeted tests and typecheck passed in the merge step; the full suite and playtests were not run.
   - A trial merge of 66df99a5 onto 13f280aa had only 2 conflicts:
     - VOICE_LINES.md's totals: regenerate them;
     - `src/cities/madrid/radio.ts`: keep the gameplay fix's ramp line ("Keep it straight"), and choose one wording for the two gateRefused lines.

## What comes next (the plan when paused)

1. Merge `claude/wip/prebake` into `claude/wip/gameplay-fixes`.
2. Run every check:
   - `npm run typecheck`
   - `npx tsx scripts/check-world.ts`
   - `npx vitest run --maxWorkers=2`
   - `npx vite build && node scripts/check-build.mjs`
   - `node scripts/playtest.mjs --quick`
   - `node scripts/playtest-career.mjs`
   - `node scripts/playtest-flight.mjs --strict`
3. Run an adversarial review, then fast-forward `claude/gameplay-on-tour` (draft PR #9) and update its description.
4. Bake the voices with ElevenLabs, free tier, eleven_v4_turbo, about 7,150 of 9,420 credits. See docs/VOICE_BAKE.md on the prebake branch:
   - pilot 5 lines first;
   - check them with scripts/voice/check-voice.py;
   - then the full bake.
5. Docs refresh: the drafts are in `notes/docs-drafts/`. CHECK.md section 4.1 has the text to swap in after the bake, and placeholders such as {{VOICE_LINES}} must be filled in.
6. Store screenshots (`node scripts/playtest.mjs --shots --out <dir>`), and optionally a trailer.

PR #8 (all ten cities, head 5d97191b) is ready and waiting for the owner's merge. Merging PR #9 also needs the owner's go-ahead.

## Folders

- `notes/ORCHESTRATION.md`: the lead session's running log: decisions, IDs, budgets, traps.
- `notes/docs-drafts/`: drafts of README, STORE_PAGE, SPONSOR_USAGE, CREDITS and credits.ts, with CLAIMS.md (276 claims checked) and CHECK.md.
- `notes/designs/`: the pre-bake designs (RADIO_DESIGN.md, TOOLS_DESIGN.md).
- `notes/voice/`: the voice-bake prep:
  - the cast, with Liam as Dario: `review/voices-alt-dario-liam.json`;
  - line reachability (`reachability.tsv`);
  - dry-run costs per model (`review/dry-*.txt`);
  - the radio line-truth audit (`truth/FIXES.md`, `truth/final-result.json`);
  - check-voice.py and bake-watch.sh with their test scripts. The audio fixtures are left out: `test/run_tests.py` rebuilds them with ffmpeg.
- `notes/workflows/`: the workflow scripts and their journals (every agent's returned result). To resume a stopped workflow in a later Claude Code session, put its journal back at `~/.claude/projects/<project>/<session>/subagents/workflows/<runId>/journal.jsonl` in that session, or read the results and start a fresh workflow.
- `notes/uncommitted/`: uncommitted scratch edits found in worktrees when paused. All are superseded or are reviewers' probes:
  - the gp-merge playtest-flight diff (kept on the fix branch as 085fcdc8);
  - the old Chris-as-Dario cast;
  - reviewers' zz*.test.ts probes.

## Other saved branches

| Branch | Head | What it holds |
|---|---|---|
| `claude/wip/car-draws` | 5bd4c1a3 | 8 Dec, cutting the cars' draw calls (task 37), unfinished |
| `claude/wip/perf-cars`, `perf-road`, `perf-sky`, `perf-world` | | 4 Dec performance experiments |
| `claude/wip/rehearsal`, `claude/wip/rehearsal-gp` | 1ecc5bf2, 3fa2250a | integration rehearsals; superseded by the real merge |

Nothing in these notes holds a key; they were scanned before committing.
