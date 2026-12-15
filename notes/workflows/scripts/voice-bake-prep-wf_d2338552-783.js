export const meta = {
  name: 'voice-bake-prep',
  description: 'Find which radio lines can really play, cast built-in ElevenLabs voices, pick the file format and budget, and write a post-bake checker, spending no credits',
  phases: [
    { title: 'Prepare', detail: 'reachability audit of all 227 radio lines; casting, format, budget and a checker script' },
    { title: 'Verify', detail: 'adversarial re-check of each result' },
  ],
}

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/voice'
const WT = '/home/user/dw-wt/voice-count'

const CONTEXT = `CONTEXT
- Project: Driftwing GP, an original three.js browser racing game for a game jam. Your checkout is ${WT}: a throwaway detached git worktree at commit a4efe414 (the head of the gameplay merge). node_modules is a symlink; don't install anything there.
- Ignore /home/user/Ship/CLAUDE.md: it belongs to an unrelated project.
- Another workflow is running long, timing-sensitive checks on this 4-core machine in /home/user/dw-wt/gp-main. Never touch that directory. Don't run vitest, vite build, typecheck or playtests. Reading files, grep, and \`npx tsx scripts/gen-voice.ts --dry-run [--model X] [--only ...]\` (it sends nothing) are fine.
- Don't change files in any git worktree, except where your task explicitly allows ${WT}/scripts/sponsor/voices.json. Write your outputs only under ${OUT}/ (mkdir -p it).
- ElevenLabs: the network proxy injects the real API key into requests to api.elevenlabs.io when you send the header \`xi-api-key: sk_placeholder\` (curl works as is). Never print, log or try to read the real key. You may call ONLY these free GET endpoints: /v1/voices, /v1/models, /v1/user/subscription. Never call anything that makes audio or spends credits: no text-to-speech, sound generation, voice design or remix, speech-to-speech, dubbing or music.
- The account is on ElevenLabs' free plan: 9,420 credits left of 10,000 until 7 Jan 2027, and 3 custom-voice slots (0 used). Cost per character, from /v1/models: eleven_v4 1.0, eleven_v4_turbo 0.5, eleven_v3 1.0, eleven_multilingual_v2 1.0, eleven_flash_v2_5 0.5. Both v4 models are open to free users through the API.
- The radio lines: scripts/gen-voice.ts gathers them from src/game/radio.ts and each city's radio file. A dry run at this commit says 227 lines from 5 speakers: Tess Marlow (crew chief) 188, Marisol "Mags" Ferro 8, Nyx Calder 11, Dario Venn 11 and Celeste Arden 9. That is 14,308 characters as sent to eleven_v4 or eleven_v4_turbo (v3 and v4 models are sent delivery tags such as [calm]), or 12,797 without tags.
- Your final answer is data for the lead engineer, not a message to a person.`

const AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    total_lines: { type: 'number' },
    reachable_count: { type: 'number' },
    unreachable: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, speaker: { type: 'string' }, reason: { type: 'string' }, evidence: { type: 'string' } }, required: ['id', 'reason', 'evidence'] } },
    doubtful: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, speaker: { type: 'string' }, reason: { type: 'string' }, evidence: { type: 'string' } }, required: ['id', 'reason', 'evidence'] } },
    missing_groups: { type: 'array', items: { type: 'object', properties: { group: { type: 'string' }, where: { type: 'string' } }, required: ['group', 'where'] } },
    how_lines_are_picked: { type: 'string' },
    notes: { type: 'string' },
  },
  required: ['total_lines', 'reachable_count', 'unreachable', 'doubtful', 'missing_groups', 'how_lines_are_picked', 'notes'],
}

const CAST_SCHEMA = {
  type: 'object',
  properties: {
    cast: { type: 'array', items: { type: 'object', properties: { speaker: { type: 'string' }, voice_name: { type: 'string' }, voice_id: { type: 'string' }, runner_up: { type: 'string' }, why: { type: 'string' } }, required: ['speaker', 'voice_name', 'voice_id', 'why'] } },
    voices_json_path: { type: 'string' },
    dry_run_confirms_cast: { type: 'boolean' },
    output_format_now: { type: 'string' },
    output_format_recommended: { type: 'string' },
    size_estimate: { type: 'string' },
    build_budget: { type: 'string' },
    playback_path: { type: 'string' },
    budget_options: { type: 'array', items: { type: 'object', properties: { plan: { type: 'string' }, credits: { type: 'number' }, left_for_retakes: { type: 'number' }, how_to_run: { type: 'string' } }, required: ['plan', 'credits', 'left_for_retakes', 'how_to_run'] } },
    reruns_skip_made_files: { type: 'string' },
    checker_path: { type: 'string' },
    checker_tested: { type: 'string' },
    risks: { type: 'array', items: { type: 'string' } },
  },
  required: ['cast', 'voices_json_path', 'dry_run_confirms_cast', 'output_format_now', 'output_format_recommended', 'size_estimate', 'build_budget', 'playback_path', 'budget_options', 'reruns_skip_made_files', 'checker_path', 'checker_tested', 'risks'],
}

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    confirmed: { type: 'array', items: { type: 'string' } },
    refuted: { type: 'array', items: { type: 'object', properties: { claim: { type: 'string' }, why: { type: 'string' }, evidence: { type: 'string' } }, required: ['claim', 'why'] } },
    corrections_made: { type: 'array', items: { type: 'string' } },
    extra_findings: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['confirmed', 'refuted', 'corrections_made', 'extra_findings', 'summary'],
}

const AUDIT_PROMPT = `${CONTEXT}

TASK: find which of the 227 radio lines the running game can actually play, so no credits go on lines nobody will hear.
1. Read scripts/gen-voice.ts (how it gathers lines and builds ids), src/game/radio.ts (the line table, groups, the RENAMED aliases and which way they map, how a group plus a city picks a line, fallbacks), every city's radio file that gen-voice reads, and every place in src/ that asks the radio to speak (grep widely: the radio's exported functions, group-name strings, template strings that build group names, event handlers in src/main.ts and src/game/*).
2. For every group, and so every line id, decide whether some code path can request it, and in which cities. Account for:
   - city-specific groups (prefixes such as jp_, amz_, rm_, ny_, bay_, ww_, md_, gr_ and the others) and any fallback from a city group to a shared group;
   - RENAMED aliases;
   - rival lines: which rivals can be in a race in each city (read the roster and how a race picks its rivals), and whether each rival speaker can ever be on the grid where their city lines apply;
   - a random pick inside a reachable group: every line in that group counts as reachable;
   - settings that mute the radio or hide subtitles: they don't make a line unreachable.
3. List every unreachable line id with the reason and file:line evidence, and every line whose reachability is doubtful. List any group the code asks for that has no lines.
Check all 227 ids; don't sample. Write your full table (id, speaker, group, reachable yes/no/doubtful, evidence) to ${OUT}/reachability.tsv as well, then return the structured result.`

const CAST_PROMPT = `${CONTEXT}

TASK: prepare the casting, file format and budget for the voice bake so the bake itself is quick, and write a checker for the files it makes. Spend no credits.
1. Read scripts/gen-voice.ts and scripts/sponsor/common.ts fully:
   - the BRIEFS for the five speakers;
   - how it casts: scripts/sponsor/voices.json first, then a voice named after the character, then --design, then the best score;
   - the Cast type, which is the exact JSON shape voices.json must have;
   - DEFAULT_MODEL, the output format it asks for and the voice settings;
   - what it writes: public/voice/*.mp3, public/voice/index.json and sponsor-log/voice.json;
   - whether a rerun skips files already made, and how --model and --only combine.
2. GET /v1/voices and list the premade (built-in) voices with their labels (gender, age, accent, description, use case) and descriptions. For each brief, pick the best premade voice and a runner-up, and say why.
   - Check this proposal: Tess = Lily (pFZP5JQG7iQjIQuC4Bku; alternative Alice), Mags = Sarah (EXAVITQu4vr4xnSDxMaL), Nyx = Laura (FGY2WhTYpPnrIDTdsKH5), Celeste = Alice (Xb7hH8MSUJpSbSDYk0k2; alternative Bella), Dario = Chris (iP95p4xoKVk53GoZ742B; alternative Callum, N2lVS1w4EtoT3dr4eOWO).
   - The five voices must be distinct and easy to tell apart over a radio (vary pitch, age and accent), and no two speakers may share a voice.
   - Use premade voices only: they need no voice slot.
3. Write the cast file. Use exactly the Cast shape, with how set to whatever value means "chosen by hand". Write it to ${OUT}/voices.json, and also to ${WT}/scripts/sponsor/voices.json (allowed: that worktree is a throwaway). Then run \`npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo\` in ${WT}, and confirm each speaker shows the voice you chose.
4. File format and size.
   - Find the output_format gen-voice asks for.
   - Estimate the total size of the 227 files: seconds from the plain text without tags, at a racing crew chief's fast pace of about 15 characters a second, multiplied by the bitrate.
   - Read scripts/check-build.mjs for any budget on the whole build, on dist/ or on public/ files.
   - Read how the game fetches and plays voice files: up front or lazily, and through a radio band-pass or other filter. Give file:line.
   - Recommend an output_format that keeps the build within budget and sounds fine through the game's radio effect. Say whether the free plan allows it, and say so plainly if you're unsure.
5. Budget. Using the sent characters per speaker from dry runs with --model, compute the credits for each plan, and how many of the 9,420 it leaves for retakes:
   - (a) everyone on eleven_v4_turbo;
   - (b) Tess on eleven_v4_turbo and the rivals on eleven_v4;
   - (c) everyone on eleven_flash_v2_5, with no tags.

   For each plan, give the exact commands. They run with \`NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=sk_placeholder npx tsx scripts/gen-voice.ts ...\`; Node's fetch needs NODE_USE_ENV_PROXY=1 to go through the proxy that adds the key.
6. Write a post-bake checker, ${OUT}/check-voice.py. Use Python 3 with the standard library, plus ffprobe and ffmpeg, which are installed. Given a repo dir, it reads public/voice/index.json and every mp3, and reports one line per problem:
   - a missing, empty or unreadable file;
   - a file that isn't in the index, or an index entry with no file;
   - a duration out of line with the line's text: take the expected seconds from the plain text without tags, and flag a ratio under 0.5 or over 2.0, or anything over 10 s. Get each line's text the same way gen-voice does, or from sponsor-log/voice.json if it records the text;
   - leading or trailing silence over 0.8 s, using ffmpeg's silencedetect.

   It exits non-zero if anything is flagged. Test it only in ${OUT}/test/, on synthetic files you make with ffmpeg: sine tones of the right and wrong lengths, an empty file, a missing file and padded silence. Show that it catches each case and passes a clean set.
Return the structured result.`

phase('Prepare')
const results = await pipeline(
  [
    { key: 'audit', prompt: AUDIT_PROMPT, schema: AUDIT_SCHEMA },
    { key: 'cast', prompt: CAST_PROMPT, schema: CAST_SCHEMA },
  ],
  (item) => agent(item.prompt, { label: `prepare:${item.key}`, phase: 'Prepare', schema: item.schema }),
  (res, item) => {
    if (!res) return null
    const verifyPrompt = item.key === 'audit'
      ? `${CONTEXT}

TASK: adversarially check another agent's audit of which radio lines the game can play. Its result is below, and its full table is in ${OUT}/reachability.tsv.
1. For EACH line it calls unreachable, try hard to find a code path that plays it: read radio.ts, main.ts, the race and career code, the roster and the city files. A line wrongly called unreachable would be cut from the bake and go silent in the game, so default to "reachable" when in doubt, and say what you found.
2. Decide every doubtful line.
3. Take 30 lines it calls reachable, spread over all five speakers and at least six cities. Confirm a code path for each: the event, the group requested and the city.
4. Check its missing-groups list the same way.
5. If you find errors, correct ${OUT}/reachability.tsv and say what you changed.

THE AUDIT:
${JSON.stringify(res, null, 1)}`
      : `${CONTEXT}

TASK: adversarially check another agent's casting, format, budget and checker work. Its result is below.
1. Re-derive every credit number from your own dry runs with --model, using the characters actually sent, which include delivery tags for v3 and v4 models.
2. Check ${OUT}/voices.json against the Cast type in scripts/gen-voice.ts, field by field. Check a dry run in ${WT} shows each speaker cast with the chosen voice. Check every voice id exists in GET /v1/voices with category premade.
3. Judge the casting against the BRIEFS: gender, age, accent and energy. Can a listener tell all five apart? Suggest better premade picks if there are any.
4. Check the format recommendation and the size estimate. Use check-build.mjs, the game's voice playback code, and what you know of ElevenLabs' output formats on the free plan. Mark anything you're unsure of.
5. Run ${OUT}/check-voice.py on fresh synthetic cases of your own, in ${OUT}/test2/, including a file whose audio is far longer than its text. Fix the script if it misses one.
6. Check the commands it gives would really do what it says, including whether a second run (e.g. --only Tess, then the rivals with another --model) skips files already made and doesn't pay twice.
Correct the scratch outputs in ${OUT}/ (and ${WT}/scripts/sponsor/voices.json) where they're wrong, and list your corrections.

THE RESULT:
${JSON.stringify(res, null, 1)}`
    return agent(verifyPrompt, { label: `verify:${item.key}`, phase: 'Verify', schema: VERDICT_SCHEMA })
      .then((v) => ({ key: item.key, result: res, verdict: v }), (e) => ({ key: item.key, result: res, verdict: null, error: String(e && e.message || e) }))
  },
)
log('Voice prep done: reachability audit and cast/format/budget, each adversarially checked.')
return results