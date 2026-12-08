# Rome package brief (for the parallel build agents)

You build one package of Rome, a city in Driftwing GP (three.js 0.187, strict TypeScript, Vite,
Vitest). The integrator merges your branch into `claude/city-rome`.

## Where and how
- Work ONLY in your git worktree (`/home/user/wt-<pkg>`, branch `work/rome-<pkg>`; `node_modules` is
  linked). Never touch `/home/user/driftwing-gp` itself or another worktree.
- Change ONLY the files your task names. Need a change elsewhere (for example `places.ts`,
  `art.ts`, `checkProps.ts`)? Don't make it: say so in your final report and the integrator does it.
- Commit in your worktree when done (small plain-language commits are fine). End each commit
  message with these two lines:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01CBgdaUhnqLCur12fUf4Y2C`
  Do not push. No model names in code, comments or commits.
- Do NOT start a browser, dev server or `npm run build`: the integrator takes the screenshots.
- The machine is shared by 9 agents (4 cores). Run heavy commands through the lock, e.g.
  `flock /tmp/claude-0/s/138491910370/scratchpad/heavy.lock npx vitest run`
  `flock /tmp/claude-0/s/138491910370/scratchpad/heavy.lock npm run check:world`
  `npm run typecheck` and `npx vitest run tests/cities/rome.test.ts` may run without it.
- Before your final commit: `npm run typecheck` passes, and the full `npx vitest run` (with the lock)
  passes. If you touched anything check-world reads (trees.ts, furniture.ts), `npm run check:world` too.

## What to read
- `docs/cities/rome/CITY.md` (the design; wins over the other docs): sections 0-3, your package in
  15, and the sections it points to. Then the source docs it adopts for your items
  (`LANDMARKS.md`, `ATMOSPHERE.md`, `LAYOUT.md`, `GAMEPLAY.md` in `docs/cities/rome/`).
- Prototypes to PORT (don't redraw): `docs/cities/rome/lm/rome.ts` (colosseum, vittoriano,
  aqueduct, archConstantine, trajanColumn, stPeters, umbrellaPine, palazzo ...), `lm/geo.ts`,
  `atmo/kinds.ts`, `atmo/scatter.ts`, `atmo/sun.ts`.
- The built core: `src/cities/rome/art/geo.ts` (Kit, primitives, helpers, `kitGeometry(kit, { fine })`),
  `art/stone.ts` (`romeStone()`, `CELLS`, `cellFor`, `rmFor`; atlas alpha 1 = solid stone, the
  holes/panes glow at night; `aGlow` is the floodlight weight), `art/groups.ts` (`GroupPart`,
  `buildGroups`, `GROUPS` budgets, `lodDistances`). `kitGeometry` box-projects uv per cell unless
  you use `cellUv`/`planarUv`. Plain `stucco` is grey unless you tint it.
- Pure data to place against: `src/cities/rome/places.ts` (`LANDMARKS_AT` footprints after the
  moves, `COLOSSEUM`, `APPARATO`, `AQUEDUCT_ARCH`, `FABRICIO_UNDERPASS`, `VEXILLA_S`, `TUNNEL`,
  `ARACOELI`, `FLIGHTS`, `CROWD_GROUPS`, `L()`), `terrain.ts` (`naturalHeight`, `waterDist`,
  `inRiver`, `TIBER`, `HILLS`, `BASINS`), `land.ts` (`biomeAt`), `checkProps.ts` (`palazzi`,
  `lampPosts`, `lampHeads`, `EXTRA_KINDS`), `routes.ts`, `sky.ts`.
- `FixedProp` rot is three.js `rotation.y`; LANDMARKS 4.x tables quote the layout's angle, so
  `rot = -(layout rot)`. A group part builds WORLD-space geometry: place your kit at the
  landmark's centre with its yaw, and its base on `ctx.land.height` / `ctx.track.terrainHeight`
  as the design says.
- Japan (`src/cities/japan/`) is the reference city: copy patterns, not its look.

## Rules that always hold
- No lettering: never call `fillText`/`strokeText`. No brands, crests, SPQR, eagles, fasces.
  Cloths are crimson `#7A1F1F` with ivory `#EFE6D2`, gold `#D9A441` only as a thin fringe.
- No per-frame allocation in any `update()`. No new post effects. No network, no AI calls.
- Stay within the triangle budgets of CITY.md 3.3 (+10 %). One merged mesh per group; instancing
  for repeats.
- Your checks go in `src/cities/rome/verify/<pkg>.ts` as
  `export const CHECKS: Record<string, () => string[] | Promise<string[]>>` (each returns [] when
  it passes, or its failures). To run them, write a throwaway test in the scratch folder or a
  temporary file under `tests/` that you delete before committing (copy the canvas stub from
  `tests/cities/rome.test.ts`). The integrator wires `verify/<pkg>.ts` into the test file.

## Final report (at most 25 lines)
The commit hash; what you built (files and exports); triangle counts per LOD; draw calls your
items add in view on Medium; anything the integrator must wire or change in files you don't own;
known gaps.
