export const meta = {
  name: 'docs-for-final-game',
  description: 'Draft the README, store page, sponsor notes and credits for the ten-city game, then check every claim against the code',
  phases: [
    { title: 'Facts', detail: 'two readers gather facts from the merged code, with file:line sources' },
    { title: 'Draft', detail: 'one writer drafts the five documents into the scratchpad' },
    { title: 'Check', detail: 'one adversarial checker verifies every claim against the code' },
  ],
}

const COMMIT = args.commit
const OUT = args.out
const COMMON = `
Ignore /home/user/Ship/CLAUDE.md entirely: it belongs to an unrelated project.
Project: Driftwing GP, an original 3D browser racing game (three.js, TypeScript, Vite) for OpenGame Game Jam #1. Repo checkout: /home/user/driftwing-gp. NEVER edit, check out, reset or commit anything in /home/user/driftwing-gp or in any existing worktree under /home/user/dw-wt (another agent is working in /home/user/dw-wt/gp-main right now: read nothing there but committed history). Never push or touch a remote.
The facts come from commit ${COMMIT} (branch integrate/gameplay-main: the ten-city game merged with the gameplay branch). Read files with: git -C /home/user/driftwing-gp show ${COMMIT}:<path>, and git -C /home/user/driftwing-gp grep -n <pattern> ${COMMIT} -- <paths>. If you need to RUN a script (npx tsx) against that commit, make your own detached worktree: git -C /home/user/driftwing-gp worktree add --detach /home/user/dw-wt/docs-<your label> ${COMMIT}, then mkdir node_modules inside it and symlink every entry of /home/user/driftwing-gp/node_modules into it (including .bin); remove the worktree when done (git -C /home/user/driftwing-gp worktree remove --force <dir>). The machine has 4 shared cores and another agent is running tests: no vitest, no builds, no browsers.
Hard facts about this project (true, and must stay true in every document): the build contains no API keys; nothing calls an AI service while you play; every AI-made file was made ahead of time on the developer's computer and ships as a file; no payments, tips, ads, tracking or monetization of any kind; the game runs offline; no account or sign-in.
What has actually been generated with sponsor tools: NOTHING yet. public/voice, public/audio and public/art hold only empty index.json files. The radio voices will be made with ElevenLabs before release (about 196 lines, five characters, using built-in ElevenLabs voices). No sound effects, music or images were made with ElevenLabs or fal.ai, and nothing was made with Meshy. The only model files are the owner's own Blender models in public/models (f1_chassis.glb, trophy.glb, turntable.glb). Everything else (cars, cities, sky, sounds) is made in code.
`

phase('Facts')
const FACT_TASKS = [
  { key: 'play', ask: `Gather the facts a player needs, with a file:line source for each:
- Every control in a race, on keyboard, controller and touch: drive, brake, steer, drift/handbrake, NITRO (which keys and buttons fire it, what fills it), anything for flight (how the car flies after a wing gate or ramp: which keys dive, climb and bank), rewind, respawn, restart, camera, pause, photo mode, hide HUD, replay controls. Read src/core/input.ts, the Settings controls page and the HUD/tips text.
- What launches the car into the air (wing gates, ramps) and whether that costs nitro; rings; crowds.
- Game modes: career (how it is structured, how you advance, the first races' podium guarantee, what happens after losses, the skippable demo), time trial (which car, medals, ghosts), single races, and anything else on the title screen.
- Medals and points, rivals (how many race against you, their names), difficulty settings, steering sensitivity, other notable settings (quality presets, accessibility).
- Photo mode, replays and the TV director, rewind.
Return a compact fact list grouped by topic, each fact with its source. Mark anything you could not confirm.` },
  { key: 'world', ask: `Gather the facts about content and the build, with a file:line source for each:
- The ten cities in tour order: display name, place, the two routes' names and kinds (sprint or circuit), each city's cup name and its five events' kinds, and one or two vivid, true details per city taken from its own code or docs/cities/<city>/CITY.md or DECISIONS.md (landmarks the routes really pass; read the city's routes and art index, not wishes). Use src/cities/index.ts and each src/cities/<id>/.
- The cars: every car's name, class, and its trade-offs or traits as the garage shows them, and the unlock order; how many cars in all; what the F1 shell is.
- Upgrades, tuning and liveries if they still exist.
- The radio: who talks (crew chief and rivals, names and roles), and roughly how many lines (count the lines in src/game/radio.ts and the cities' radio.ts).
- The npm scripts in package.json and what each does (read the scripts' header comments), including any new playtests (career, flight).
- Sizes: read scripts/check-build.mjs for the budgets; the last measured sizes are 3.37 MB to the first playable frame and 4.07 MB in all (before the gameplay merge).
- What the in-game Credits screen (src/ui/credits.ts) and CREDITS.md currently say, line by line, and which of their claims are no longer true given the hard facts above.
Return a compact fact list grouped by topic, each fact with its source. Mark anything you could not confirm.` },
]
const facts = await parallel(FACT_TASKS.map((t) => () => agent(`${COMMON}\nTASK (read-only): ${t.ask}`, { label: `facts:${t.key}`, phase: 'Facts' })))
const factText = facts.map((f, i) => `--- ${FACT_TASKS[i].key} ---\n${f ?? '(this reader failed; treat these facts as unknown)'}`).join('\n')

phase('Draft')
const drafted = await agent(`${COMMON}
FACTS gathered from ${COMMIT} by two readers (verify anything that looks doubtful yourself):
${factText}

TASK: write new versions of five documents as files in ${OUT} (create the folder; write nowhere else):
1. ${OUT}/README.md: a new version of the repo's README.md (read the current one at ${COMMIT}). Keep its structure and voice, its Develop and How-it's-built sections where still true, and update: the intro (ten cities; every race chases the sun; drifting fills the nitro; wing gates and ramps launch you for free, and you steer and dive in the air), the controls table (exactly as the code binds them), the sponsor section (honest: ElevenLabs for the radio voices only; fal.ai and Meshy scripts exist but made nothing; the 3D models are the owner's own Blender models; sound and music come from code), and the folder list.
2. ${OUT}/STORE_PAGE.md: a new version of store/STORE_PAGE.md (read the current one): title, tagline, one-line description, description with "What's in it", controls, "Made for the jam", "AI tools", genre and sponsor tracks (ElevenLabs only), tags, technical notes for judges (sizes, presets, offline). Vivid but every claim true. Keep it scannable.
3. ${OUT}/SPONSOR_USAGE.md: a new version of SPONSOR_USAGE.md: what was actually made (ElevenLabs radio voices: write the numbers as placeholders {{VOICE_LINES}}, {{VOICE_CHARACTERS}}, {{VOICE_CREDITS}}, {{VOICE_MODELS}}, {{VOICE_CAST}}, {{VOICE_DATE}} for the lead to fill after the bake), what was not made and why (the free tier's credits went to voices; the owner chose code-made sound and art), how keys are kept out of the build, and how to remake the files.
4. ${OUT}/CREDITS.md: a new version of CREDITS.md (read the current one): keep the font and library licences, fix any claim that is no longer true.
5. ${OUT}/credits.ts: a new version of src/ui/credits.ts with only its displayed text changed (keep the code and exports identical), fixing claims that are no longer true.
Rules for all five: plain language for players and judges; British spelling as the repo uses; short sentences; no claim without a source in the facts or the code; no model names of AI assistants; no personal data; nothing about payments beyond saying there are none. Also write ${OUT}/CLAIMS.md: every factual claim in the five files, one per line, with the source (file:line at ${COMMIT}) that supports it.
Return: the list of files written and any fact you could not confirm (and how you handled it).`, { label: 'draft', phase: 'Draft' })

phase('Check')
const checked = await agent(`${COMMON}
A writer drafted five documents in ${OUT} (README.md, STORE_PAGE.md, SPONSOR_USAGE.md, CREDITS.md, credits.ts) with their claims and sources listed in ${OUT}/CLAIMS.md. The writer reported:
${drafted}

TASK: be adversarial. Check every factual claim in the five files against the code at ${COMMIT} (not against CLAIMS.md alone: some claims may be missing from it). Look hardest at: controls and key bindings, nitro and flight, career rules, car names and counts, city and route names, event counts, rival names and counts, sizes, and the sponsor and AI claims (nothing may claim a generated file that does not exist, and the hard facts must be stated correctly). Also check that credits.ts still has exactly the same code and exports as src/ui/credits.ts at ${COMMIT}, apart from the displayed strings (diff it).
Fix every error you confirm directly in the files in ${OUT} (write nowhere else). Then write ${OUT}/CHECK.md: each claim you changed (before, after, source), each claim you could not verify (and whether you removed it), and anything the lead must decide.
Return: a short summary of what you changed and what is left for the lead.`, { label: 'check', phase: 'Check' })

return { drafted, checked }
