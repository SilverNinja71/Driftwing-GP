export const meta = {
  name: 'radio-line-truth',
  description: 'Before recording, check every radio line is true and fitting wherever the game can play it, and propose the smallest fixes',
  phases: [
    { title: 'Check', detail: 'four batches of radio lines, every line against every run where it plays' },
    { title: 'Verify', detail: 'adversarial second pass per batch' },
  ],
}

const V = '/tmp/claude-0/s/739445758018/scratchpad/voice'
const WT = '/home/user/dw-wt/voice-count'

const CONTEXT = `CONTEXT
- Project: Driftwing GP, an original three.js browser racing game for a game jam. It has a world tour of ten cities, two routes each and five events per city.
- Read-only checkout: ${WT}, a detached worktree at commit a4efe414, the gameplay merge head. Don't change any file in any git worktree. Write only under ${V}/truth/ (mkdir -p it).
- Ignore /home/user/Ship/CLAUDE.md: it belongs to an unrelated project.
- Another workflow is running long, timing-sensitive checks on this 4-core machine in /home/user/dw-wt/gp-main; never touch that directory. Don't run vitest, vite build, typecheck or playtests. Reading, grep, and small read-only \`nice -n 19 npx tsx\` scripts of your own (kept under ${V}/truth/) are fine.
- Call no network service.
- Why this matters: the 227 radio lines are about to be recorded with ElevenLabs on a free plan with a fixed number of credits. Once a line is recorded, changing its words costs credits again. Fixing words now is free. The aim is that no line ever says something false or odd where it plays.
- Your final answer is data for the lead engineer, not a message to a person.

THE GAME'S RULES after the gameplay merge. Lines that describe mechanics must match these; confirm in the code wherever a line depends on one:
- Drifting is the only way to fill the Nitro bar. Nitro fires with N or Left Shift (pad LB, RB or B). Find out in the code what rings and gates do and don't give.
- Wing gates and ramps launch the car for free. A gate needs enough speed and a straight approach, and refuses otherwise. In the air, W dives, S climbs, and A and D bank.
- Sprint and circuit races have 5 rivals. Find out from events.tsv and the code which event types are solo. There are no takedowns.
- Career: only 1st place advances. Races 1-3 rubber-band with a guaranteed podium; from race 4 it's harder but fair. After 3 losses there's a skippable demo lap.
- Car unlocks come with trade-offs. Time trials use the starter car.

INPUTS
- ${V}/reachability.tsv: one row per line (id, speaker, group, reachable, evidence). The evidence gives the trigger (file:line), the pick rule, the runs (events and time trials) where the line plays, and where it is written.
- ${V}/events.tsv: every event, with city, type (sprint, circuit, drift, sunset, timeattack), route, laps, time-of-day window (from/to, in hours), rivals and car classes.
- ${V}/adv/tracks.txt: each route's ramps, wing gates, rings and drift zones by distance.
- The code:
  - src/game/radio.ts: the shared lines, Radio.say and Radio.pick, scopes, cooldowns;
  - src/main.ts: every say() call and what triggers it, the race scope, and the 'sunset' scope added at the finish;
  - src/game/race.ts, src/game/careerRules.ts, src/game/roster.ts and src/car/carDefs.ts;
  - each city's src/cities/<city>/radio.ts and events.ts;
  - VOICE_LINES.md;
  - scripts/gen-voice.ts: the speakers' BRIEFS, and the delivery tag each group gets on v4 models (sent before the words).

METHOD for each line in your batch:
- List every run where it can play.
- Check the words against each run:
  - the time of day (dawn, day, sunset, night) from the event's from/to hours;
  - the weather, if the event or city sets it;
  - whether there are rivals: positions, "P1" and passing make no sense in a solo run;
  - the event type;
  - the city and route: does the route really have the gate, ramp, landmark, bridge or canal the line mentions?
  - the moment it's said: the trigger, and the player's state then, such as position, lap or in the air;
  - the speaker: Tess is the player's crew chief; the rivals talk to the player;
  - the mechanics above.
- Also check that the delivery tag suits the words.
Flag a line if it is false or odd in ANY run where it plays. Also note lines that are true but could be clearer; those are optional.

FIXES. Propose the smallest fix for each flagged line:
- kind 'text': new words, true in every run where the line plays, in the speaker's voice, keeping the delivery tag and about the same length. The free-plan budget is tight, so don't make lines longer.
- kind 'scope': move the line to a group that plays only where it's true. Name the group, and say whether the code already requests it.
- kind 'code': a code change, such as passing the gate-refusal reason so the right refusal line plays. Give file:line.

KNOWN ALREADY. If one of these is in your batch, include it with your fix:
- tess_gate_slow and tess_gate_angle, in the shared gateRefused group: picked at random, ignoring the reason. main.ts:1020 doesn't pass e.reason; race.ts:1024 and 1028 set 'Too slow' or 'Bad angle'.
- nyx_pass_1, "Sun is going down on you": plays at any hour in several cities.
- tess_win_2, "P1 at sunset": also plays after venice-ultimo-raggio, a solo sunset run.`

const ISSUES_SCHEMA = {
  type: 'object',
  properties: {
    checked: { type: 'number' },
    table_path: { type: 'string' },
    issues: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, speaker: { type: 'string' }, text: { type: 'string' },
      problem: { type: 'string' }, false_in: { type: 'string' },
      fix_kind: { type: 'string', enum: ['text', 'scope', 'code'] },
      proposed_text: { type: 'string' }, proposed_scope: { type: 'string' }, code_change: { type: 'string' },
      evidence: { type: 'string' }, severity: { type: 'string', enum: ['false', 'odd', 'clearer'] },
    }, required: ['id', 'text', 'problem', 'false_in', 'fix_kind', 'evidence', 'severity'] } },
    notes: { type: 'string' },
  },
  required: ['checked', 'table_path', 'issues', 'notes'],
}

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    confirmed: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, final_fix_kind: { type: 'string' }, final_text: { type: 'string' }, final_scope: { type: 'string' }, final_code: { type: 'string' }, note: { type: 'string' } }, required: ['id', 'final_fix_kind', 'note'] } },
    refuted: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, why: { type: 'string' } }, required: ['id', 'why'] } },
    missed: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, text: { type: 'string' }, problem: { type: 'string' }, false_in: { type: 'string' }, fix_kind: { type: 'string' }, proposed_text: { type: 'string' }, proposed_scope: { type: 'string' }, code_change: { type: 'string' }, evidence: { type: 'string' } }, required: ['id', 'text', 'problem', 'false_in', 'fix_kind', 'evidence'] } },
    summary: { type: 'string' },
  },
  required: ['confirmed', 'refuted', 'missed', 'summary'],
}

const BATCHES = [
  { key: 'shared-amazon', files: 'src/game/radio.ts (the 44 shared lines) and src/cities/amazon/radio.ts (13)' },
  { key: 'japan-rome-everest-venice', files: 'src/cities/japan/radio.ts (22), src/cities/rome/radio.ts (15), src/cities/everest/radio.ts (10) and src/cities/venice/radio.ts (14)' },
  { key: 'newyork-baycity-greece', files: 'src/cities/newyork/radio.ts (20), src/cities/baycity/radio.ts (19) and src/cities/greece/radio.ts (23)' },
  { key: 'wildwest-madrid', files: 'src/cities/wildwest/radio.ts (23) and src/cities/madrid/radio.ts (24)' },
]

phase('Check')
const results = await pipeline(
  BATCHES,
  (b) => agent(`${CONTEXT}

YOUR BATCH: every line written in ${b.files}. Check every line; don't sample. Write your full table (id, speaker, text with tag, runs, verdict ok/flag, problem, fix) to ${V}/truth/${b.key}.tsv, then return the structured result.`,
    { label: `check:${b.key}`, phase: 'Check', schema: ISSUES_SCHEMA }),
  (res, b) => {
    if (!res) return null
    return agent(`${CONTEXT}

TASK: adversarially check another agent's truth check of the radio lines written in ${b.files}. Its result is below, and its table is ${V}/truth/${b.key}.tsv.
1. For each flagged line, confirm or refute the problem. Is it really false or odd in a run where the line can play? Use the code and events.tsv, not the other agent's word.
2. For each confirmed problem, check that the proposed fix is true in EVERY run where the line will play after the fix. A scope fix must name a group the code really requests in exactly those runs. Give the final fix. You may improve the words, but keep the speaker's voice, the delivery tag and the length.
3. Then do your own full pass over EVERY line in the batch that the other agent passed as ok, and report any it missed. A missed false line costs a re-record later.
Write your verdicts to ${V}/truth/${b.key}.verify.tsv.

THE CHECK:
${JSON.stringify(res, null, 1)}`,
      { label: `verify:${b.key}`, phase: 'Verify', schema: VERDICT_SCHEMA })
      .then((v) => ({ batch: b.key, check: res, verdict: v }), (e) => ({ batch: b.key, check: res, verdict: null, error: String(e && e.message || e) }))
  },
)
log('Radio line truth check done for all four batches.')
return results