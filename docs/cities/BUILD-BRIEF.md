# Building one city for Driftwing GP

This brief is for a session that builds **one city**. Read it all before you start. Where it disagrees with a design doc, this brief wins, except on what the city looks and plays like: there the city's own `CITY.md` wins.

## 1. The game and the deadline

- **The game.** Driftwing GP is an original 3D racing game that runs in a web browser. It's built with three.js 0.187 (WebGL2), TypeScript (strict mode), Vite 8 and Vitest. It's an entry for OpenGame Game Jam #1.
- **The new direction.** The game is becoming a cinematic world tour of up to 10 cities. Japan (Lake Kagami) is the reference city, and the lead session builds it. The old coast routes (the Solmara Coast: Corniche Alta, Gull Point, Porto Lume, Greywater Pines, Halvard Pass) were removed on 8 December: `src/cities/` now holds only Japan until your city joins it.
- **The dates.** City content must be finished by **12 December 2026**. The jam's code freeze is 16 December, and entries close on 18 December.
- **The owner** is new to coding. Write every report in plain language and keep it short.

## 2. What to read, in this order

1. `docs/cities/<key>/CITY.md`: your city's buildable design. It ends with **BUILD PACKAGES** and the **Critic's notes**.
2. `docs/cities/FRAMEWORK.md`: the city framework and Japan's design. Read at least:
   - section 1: the framework, its types, the check-world rules and the recipe for cities 2–10;
   - section 2.11: the performance budget;
   - section 2.12: respect and originality.
3. `src/cities/`: the framework code.
   - `types.ts`, `index.ts` and `art.ts`.
   - `japan/`: the reference city. Copy its patterns, not its look.
4. `docs/GAMEPLAY.md`, section 11, "Placing ramps, rings and crowds": the rules for each, the tools that find and check them, and Japan's placements as an example.
5. Your city's other docs (`LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md`, `GAMEPLAY.md`), for the detail behind `CITY.md`.
6. `PLAN.md`, section "Direction change (7 December 2026)": the owner's decisions.

**Paths in the design docs.** They were written in the lead session's scratch space. Read them like this:
- `/tmp/claude-0/s/739445758018/scratchpad/cities/<key>/…` means `docs/cities/<key>/…`;
- `/home/user/driftwing-gp/…` and `/home/user/dw-wt/japan/…` mean this repository's root.

Large binary outputs (renders, dumps) were left out, so some scripts may need a path fixed before they run.

## 3. What you may change

**Yours:**
- `src/cities/<key>/**`;
- `tests/cities/<key>.test.ts`;
- `docs/cities/<key>/**`.

**One added line each** in the two registries:
- `src/cities/index.ts`;
- `src/cities/art.ts`.

Add your city **at the end** of `CITIES` in `src/cities/index.ts`; the lead sets the final career order. A merge conflict there is two added lines; keep both.

**The engine is shared.** Avoid changing it. If your city truly needs something the engine lacks (rain on a city street, a cave, a rope bridge's sway, an animated animal, a tumbleweed), then:
- prefer a **new file**, named for the feature, not the city: for example `src/world/ropeBridge.ts` or `src/render/caveLight.ts`;
- or add a **new optional field** with a default that changes nothing for other cities;
- never change existing behaviour, defaults, signatures or numbers that other cities rely on;
- record each engine change in `docs/cities/<key>/ENGINE-CHANGES.md`: the file, what was added, and why. Keep the list short.

**Don't touch:**
- other cities' folders, including `japan/` (the coast's `solmara/` is gone);
- the gameplay files: `src/car/physics.ts`, `src/game/race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`, `src/audio/crowd.ts` and the internals of `src/world/placements.ts`;
- `src/core/save.ts`, `package.json`, `package-lock.json` (no new dependencies), `vite.config.ts`, `.github/`, `public/*/index.json`;
- `CHANGELOG.md`, `README.md`, `PLAN.md` and `CREDITS.md`. Write your changelog entry in `docs/cities/<key>/CHANGELOG-ENTRY.md`; the lead merges it. Credits rows go in your `CityDef.credits`.
- `FIRST_EVENT`: Japan's first race stays the game's first race. The lead sets the career order across cities.

## 4. Hard rules

**Originality (the jam requires original IP):**
- **Real geography is fine.** The city, its rivers, districts and streets can keep their real names (Madrid, the Gran Vía).
- **Everything we build gets an invented name:** routes, events, championships, buildings, bridges, stadiums and venues.
  - No real brands, sports clubs, crests, club colours or teams.
  - No real people. No F1 or other real racetracks.
- **Famous modern buildings and bridges** can be trademarks, in both their name and their shape. Make them original or plainly generic, never a copy, and never name them. A bay city's red suspension bridge is fine: it stays unnamed, and its towers are our own design.
- **Ancient monuments**, such as an amphitheatre or a temple on a hill, can be shown in our own stylised way.
- Shapes are stylised, not copied from photographs.
- **No lettering** on signs, banners, screens or billboards: use colours and patterns. Japan does the same.
- **Show religious and cultural sites with respect:**
  - the road passes beside them, never through them;
  - nothing sacred can be hit, broken or burnt;
  - the radio never jokes about them.

**Security and money:**
- No API keys anywhere.
- No network requests to other sites at run time. No analytics, ads, tracking, payments, tips or crypto.
- **No AI generation in this session:** no calls to any AI or image API. Art is three.js geometry and canvas textures drawn in code.

**Browsers:**
- Only muted headless Chromium through Playwright (`require('playwright')`, already installed; never run `playwright install`). Launch it with:

  ```
  --mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist
  ```

- No sound and no pop-ups. Stop every server you start.

**Performance**, measured with `scripts/measure.mjs` (see section 6). The coast's numbers on 7 December:

| Frame | Draw calls | Triangles |
|---|---|---|
| Medium, title | 197 | 448 k |
| Medium, mid-race | 176 | 595 k |
| Low, title | 173 | 357 k |
| High, title | 308 | 902 k |

- **Budget update (8 December).** The engine's shared base (terrain, road, cars and the shadow pass) now costs more than about 200 draw calls and 625 k triangles by itself, so those absolute numbers are on hold until the lead's engine cuts land (the cars first, then terrain triangles and the shadow pass). Until then:
  - keep your city's own share within your `CITY.md` budget;
  - keep your Medium totals at or under Japan's for the same kind of view, measured the same way. Japan (`japan-golden-gates`, Medium) is about 240–290 draw calls and 1.0–1.05 M triangles at the start with the pack in view, and about 180 calls and 0.8 M triangles mid-race;
  - don't cut shared engine parts yourself, and don't strip your city's look to chase the old numbers;
  - report your totals and your own share.
  The lead restates the targets when the engine cuts land.
- Use one merged mesh for landmarks, InstancedMesh for repeats, and at most 6 scenery kinds.
- Add no new post effects and no per-frame allocations.
- Drive must reach racing within 15 s.
- First playable frame under 40 MB; whole build under 150 MB (`npm run build` checks both).

**Gameplay data your routes must carry** (`docs/GAMEPLAY.md`, section 11; the types and checks are in `src/world/placements.ts`):
- **Ramps:** 1–2 per route (3 at most), as kickers, plus any real crest that throws a car.
  - Kickers go on near-straight road.
  - Pick a believable style for the place: `'planks'`, `'plate'` (New York, the bay city), `'stone'` (Rome, Greece, Madrid) or `'earth'` (Amazon, Wild West, Everest).
  - `npx tsx scripts/ramp-spots.ts <route id>` lists where a kicker fits.
- **Rings:** 0–4 glowing rings per route, on flight paths, at most 3 on one flight.
- **Overhead things:** keep arches, banners, strings, bridges over the road and tunnel portals out of the flight zones (section 11.4).
- **The first race** of your city needs a kicker 150–600 m after the start.
- **Every race:** 5 rivals, and every car class allowed.
- **Wing gates:** keep any your design has. Wing gates and ramps launch the wing for free; drifting is the only source of boost.
- **Crowds:** add them at set pieces such as a stadium, a plaza or a market. Start, finish, gate and ramp crowds come automatically.
- **Ids** start with `<key>-`, and radio scopes end in `_<key>`.

The contract test (`tests/contract.test.ts`) checks every route's ramps and rings, so a bad placement fails `npx vitest run`. Ramps don't lift cars yet: the gameplay branch that makes them fly is merged later. Place them by the rules and check them with the tools.

## 5. How to work

**1. Set up.**
- Run `npm ci`.
- Check that `npm run typecheck`, `npx vitest run` and `npm run check:world` pass before you change anything.

**2. Plan from `CITY.md`'s BUILD PACKAGES.** The owner asked for many agents per city. If you have the Workflow tool, run the packages as parallel agents, each in its own git worktree:

```bash
git worktree add ../wt-<pkg> -b work/<key>-<pkg>
ln -s "$PWD/node_modules" ../wt-<pkg>/node_modules
```

Merge the work into your branch as packages finish.
- A workflow runs at most 2 agents at a time. Several workflows can run side by side.
- Headless rendering is heavy, so keep it to 2 browsers at once.

**3. Milestones, in order:**

**M1, drivable** (aim: the first 4–6 hours). The land and routes are in, the events and championship registered, and a minimal kit added. `?test&quality=medium&maxdt=0.5&autopilot=1&event=<your first event>` reaches racing, and the autopilot finishes.

**M2, the look** (aim: day 2). Hero landmarks, secondary buildings, plants and scatter, sky, weather, water, backdrop and set pieces are in, within budget.

**M3, finished** (by 11 December, 12 December at the latest). Radio lines, medal targets, tests, polish and a review pass are done.

**4. Review your own work** at each milestone. Take screenshots at the grid, at the signature moment, mid-glide and at the finish, and look at them. Check them against `CITY.md`. Fix what looks wrong before moving on.

**5. Keep up with the lead.** The lead pushes framework and Japan updates to `claude/cool-knuth-tk6bhd`.
- Merge them in at the start of each milestone, and whenever the lead says the base moved:

  ```bash
  git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD
  ```

- Never rebase or force-push.

## 6. Checks (run them all before each push that ends a milestone)

```bash
npm run typecheck
npx vitest run
npm run check:world
npm run build                     # includes the size checks
node scripts/playtest.mjs --quick
node scripts/measure.mjs --dist dist --out <dir> --plan <plan.json>   # draw calls, triangles, screenshots
```

- `scripts/measure.mjs` takes a plan, a list of shots like `{ "name": "grid-medium", "quality": "medium", "event": "<id>", "at": "race", "s": 0 }`. Read the top of the file for the fields.
- **Don't edit the shared tests** in `tests/` (outside `tests/cities/`). They check every city's routes and events where a rule applies to all, and count only the lead's cities where they list events or labels. If one fails just because your city is registered, tell the lead rather than changing it.
- `tests/cities/<key>.test.ts` pins your city's numbers as ranges: lengths, gate spans and apexes, steepest grade (≤ 10 %), arch clearances, and ramp and ring rules. Pin your own events, your cup's order through the day, weather labels and drift zones there too. `tests/cities.test.ts` must pass for your city.
- `npx tsx scripts/map.ts <route id>` draws a top-down map.

## 7. Commits, pushes and reports

**Commits and pushes:**
- Commit small, with plain-language subjects. End each message with the attribution lines your session's instructions give.
- No model names in code, comments, docs or commit text.
- Push to **your outcome branch only**, `claude/city-<key>`, and push often: at least at each milestone and at the end of each work block.
- Open **no pull request**. The lead integrates.

**Screenshots for the lead:**
- Commit up to 8 JPEGs (quality 80, at most 300 kB each) to `docs/cities/<key>/shots/`.
- Overwrite them at each milestone; never put them in `public/`.

**Reports.** Send them to the lead session with `send_message` (session `session_01CBgdaSkC8uXnkAr5dqtRXZ`):
- at M1, M2 and M3;
- when you're blocked on something only the lead can decide (an engine change that isn't additive, a rule that can't be met).

A report has at most 12 lines:
- the branch and last commit;
- what works;
- the check results (test count; check-world pass or fail);
- Medium draw calls and triangles at the grid and mid-race;
- the screenshot paths;
- engine changes;
- open problems.

After a report, keep working; don't wait for an answer unless you're blocked.
