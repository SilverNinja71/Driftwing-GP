# Driftwing GP gameplay design: boost, flights, career and modes

> **The gameplay design (7 December 2026).** City builders need section 11 only. Sections 4–8 are for the gameplay build; where the code differs, the code wins.

7 December 2026, revised about 22:45 UTC. This is a design only: it changes no repository. It replaces the first version of this file.

**Reviewed by the critic** (section 14). The critic's changes are marked "(critic)" where they are made. The biggest: ramp flights need their own vertical model (A3), because today's glide lift law can't land them.

Written for:
- the two build agents, who work in parallel;
- the critic, who reviews it first;
- the Japan team (`feat/japan`, design in `docs/cities/FRAMEWORK.md`);
- the nine city teams;
- the integrator.

**The two packages**

| Package | Worktree | Branch |
|---|---|---|
| A, "Spectacle" | `/home/user/dw-wt/gp-spectacle` | `feat/gp-spectacle` |
| B, "Career & modes" | `/home/user/dw-wt/gp-career` | `feat/gp-career` |

Both worktrees are clean at `a4c2848`, and `node_modules` is a symlink to `node_modules`.

**The shared contract** is `docs/gameplay/contract.patch`: 15 files, 771 lines added and 25 removed.
- Package A turns it into one commit; Package B takes that exact commit. It is commit 1 on both branches.
- Everyone else merges that commit and never re-applies the patch: the lead for the city base, and the Japan team when ready (section 2.1).

It was checked on scratch copies:

| Checked on | How | Typecheck | Tests | check-world |
|---|---|---|---|---|
| `a4c2848` | applied | clean | 382 of 382 (374 old, 8 new) | passes |
| Japan's `2a9673f` (the coast wrapped as a city) | `git apply --3way` | clean | 382 of 382 | not run |
| Japan's current work: `2a9673f` plus its uncommitted files and new folders, about 22:40 UTC | `git merge` of the contract commit: no conflicts | clean | 406 of 406 (Japan's 398 + 8) | passes, japan-gates and japan-lake included |

B's planned radio edits (B11) were also simulated on a scratch copy and merged after that, with Japan writing the same `tess_start_1`. There were no conflicts, and the radio tests pass.

Three seeded races finish exactly as they do without the contract. The player's times:
- golden-corniche: 101.308 s, with one glide;
- harbour-wall: 157.167 s;
- coast-cup-final: 190.858 s.

**Calibration scripts.** Run them from `/home/user/driftwing-gp` with `npx tsx <file>`. They import that repo read-only.
- `docs/gameplay/calibration-podium-guard.ts`: career races 1–3.
- `docs/gameplay/calibration-race4.ts`: career race 4 on.

**Coast routes are for tests only.** The Japan team deletes them (DESIGN.md section 4), and nine more cities are being designed. So everything here is route-agnostic:
- ramps, rings and crowds are data on each route;
- tests loop over whatever routes exist;
- the coast's only placements are one test kicker and one ring, in `DEV`.

**What changed since the first version**
- Placements now have types, validation, a spot finder and flight zones in the contract, so each city can place and check its own.
- The glide lane is wider: `GLIDE_HALF_WIDTH` 8.6 m, because the player can now lean 6 m off a gate's line.
- The flight model was revised: gate dives never land early.
- A no longer edits `world.ts`, `check-world.ts`, `director.ts`, `tvCams.ts` or `playtest.mjs`.
- B no longer edits `career.ts` or `career.test.ts`.
- The contract is one commit: A makes it, B takes the same commit, and the lead and Japan merge it. Nobody re-applies the patch. It merged cleanly with Japan's current work (section 2.1).
- Radio lines are agreed word for word with the Japan design.
- Section 12 reconciles this design with Japan's, section by section.

Contents:
1. Owner decisions and where each one lives
2. The shared contract
3. File ownership
4. Package A: Spectacle
5. Package B: Career and modes
6. Tests
7. Merging and integration
8. Rules for the build agents
9. Cut order
10. Calibration evidence
11. Placing ramps, rings and crowds (for Japan and every city)
12. Reconciling with the Japan design
13. Interpretations to confirm
14. Critic's notes

---

## 1. Owner decisions and where each one lives

| Decision (the owner's words in quotes where given) | Built by | Where |
|---|---|---|
| Spectacle over realism; the current car handling stays | both | No change to tyre, grip or engine physics. |
| Drifting fills a boost bar, and it is the only source; boost replaces the wing charge | A | `race.ts` (`meter`, `skills`, `playerControls`, rivals' bar); `physics.ts` (`boosting`); new `src/game/boost.ts` |
| Wing gates and ramps launch the wing for free | A | `race.ts` (`gateReason`, rivals' gates); ramp launches in `physics.ts` and `race.ts` |
| In the air: steer left and right, and dive | A | `physics.ts` (the flight step), new `src/game/flight.ts` |
| A clean landing pays boost | A | the landing → an automatic burst |
| Ramps "Mix": believable ramps plus a few glowing rings | A (physics and looks); each city (where) | contract `src/world/placements.ts`; new `src/render/placementsView.ts` |
| Placements are data on routes, so each city places its own | contract | `RouteDef.ramps`, `.rings` and `.crowds`, with validation |
| Rivals: 5 per race, using boost, ramps and the wing fully; no takedowns | A (driving), B (5 rivals, `boostWill`/`airWill`, fair play) | `ai.ts`, `race.ts`; B's `rivalsFor()`, `rivalPace.ts`, `fairPlay.ts` |
| First race: a judge sees a boost and a flight early, each with a one-line hint | A (hints), B (starting boost), the city (a kicker 150–600 m in) | `main.ts` tips; Golden Gates' kicker at race m 220 (section 11.5) |
| Career: only 1st place advances, also in races 1–3 | B | new `src/game/careerRules.ts` |
| "On the first 3 career races, it should be guaranteed to get 1st 2nd or 3rd place and that the ais should rubber band" | B | `rivalPace.ts` (band and podium guard), on the contract's hold |
| "…after the 3rd career race the ais stop rubberbanding and get significantly harder but not too hard in a way that someone crashes out" | B | `rivalPace.ts` (a fixed tier, no band), `fairPlay.ts`, the contract's fair contact |
| After 3 losses on one race: "make a good ai race on it and show it demonstrate though it can also be skippable" | B | new `src/game/demo.ts`, a results button, the replay player |
| "cars unlock as you win and cars plus paint decals and everything has its own benefits and drawbacks but in time trials everything gets discarded and you get the starter car which is the most balanced" | B | `gameplay.ts` (`CAR_TRAITS`), `careerRules.ts` (unlocks), `garage.ts`. Paint and decals are cosmetic (the owner accepted this default). |
| Time trial: the starter car only, an own-best ghost, Bronze/Silver/Gold/Zenith medals | B | new `src/game/timeTrial.ts` and `src/ui/timeTrial.ts` |
| Steering sensitivity for keyboard and gamepad | B (+ a contract hook) | `settings.ts`, `input.ts`, `save.ts`; contract `VehicleAssists.steerRate` and `padSteerSensitivity` |
| Sound: "Mix of engine noise, crowd cheering noise" | B (crowd), A (boost and flight sounds) | `src/audio/crowd.ts`; A's `src/audio/flightSound.ts` |
| Voice lines later, from the free ElevenLabs plan through the existing offline scripts: write the lines as text, and call no API | B | `VOICE_LINES.md` and `radio.ts` |
| Cut: takedowns, upgrades, and ghosts outside time trial | B | garage, `carSetup`, `prepareRace`, `recordResult` |
| If short on time, cut paint and decals, then the demo, then crowds | both | section 9 |
| PLAN guards (listed under the next table) | both | sections 4, 5 and 8 |

The PLAN guards are:
- check:world;
- glides capped, with landing prediction;
- generous triggers;
- the save loaded and merged before the first write;
- every timer cancelled on restart;
- input blocked while a menu is open.

---

## 2. The shared contract

### 2.1 Applying it

**There is one contract commit, made once.** Commits here are signed, so two agents committing the same patch would get two different ids. The lead's plan merges "commit 1 on feat/gp-spectacle / feat/gp-career", so both branches must hold the same commit.

**Package A makes it, as its very first action:**

```bash
cd /home/user/dw-wt/gp-spectacle
git apply --index docs/gameplay/contract.patch
npm run typecheck && npx vitest run      # 382 tests, all passing
git commit -m "Shared gameplay contract: ramps, rings and crowds as route data, car traits, rival tune, fair play and crowd hooks

<the Co-Authored-By and Claude-Session lines from your brief, exactly>"
```

(critic) The two attribution lines aren't written out in this file: it is copied into the repo as `docs/GAMEPLAY.md`, and docs carry no model names. Take them from your brief. Keep the subject as it is: B finds the commit by it.

**Package B takes that exact commit before committing anything of its own:**

```bash
cd /home/user/dw-wt/gp-career
c=$(git log --format=%H --grep='^Shared gameplay contract' a4c2848..feat/gp-spectacle | tail -1)
[ -n "$c" ] && git merge --ff-only "$c"
```

- If `c` is empty, A hasn't committed yet. Wait with an until-loop (in the background or with Monitor: a foreground `sleep` is blocked), and read code meanwhile.
- If 15 minutes pass with nothing, apply the patch yourself with the same message, and say so in your report. Identical changes still merge cleanly; it only costs the lead an extra merge.

**Everyone else merges that commit; nobody re-applies the patch.**
- **The lead** merges it into the city base right after `feat/japan`, as ORCHESTRATION.md's refined gate says: `git merge <contract commit>`.
- **The Japan team** can merge the same commit into `feat/japan` once its current step is committed. It merges cleanly with Japan's work as of about 22:40 UTC (the header table). None of Japan's uncommitted files is among the contract's 15.

Why it matters to Japan and the cities: from that merge on, they get
- typed `ramps`, `rings` and `crowds` on routes;
- `validateRamps`, `validateRings` and `scripts/ramp-spots.ts`;
- the 12.6 m glide lanes in check-world.

After merging, take a fresh check-world baseline. The wider lanes remove a few scenery items (section 10.4), so "the coast is unchanged" checks should compare against a run made after the contract.

### 2.2 Rules for the contract

- **Don't change a contract signature, type, field name or constant.** Add new things in your own files, or append them to the end of a file you own.
- If you truly need a contract change, put it in your report for the integrator. Don't make it alone.
- Never re-apply the patch on a branch that can merge the commit (section 2.1).
- Stub bodies marked "Package X owns this file" are that package's to replace.
- The contract's behaviour that B relies on stays as it is: the hold, `speedCap` and fair contact in `race.ts` and `ai.ts`. A owns those files afterwards but must not change that behaviour.

### 2.3 What it contains (15 files)

**1. `src/world/placements.ts`** (new, 378 lines; A owns it afterwards). Pure TypeScript with no three.js. `track.ts` imports it, so its own imports from `track.ts` are types only; a runtime import would make a cycle.

```ts
interface RampSite {
  s: number;                    // road metres (Track.sAt, like driftZones): a kicker's lip, or a crest's top
  kind: 'kicker' | 'crest';     // kicker: built on the road; crest: the road itself throws the car (a hump bridge)
  len?: number; h?: number;     // kicker slope length and lip height (default RAMP.len, RAMP.h)
  w?: number; lat?: number;     // kicker width (default the full asphalt) and centre across the road (+ = right)
  flight?: number;              // flight length at 35 m/s before wingLift (default RAMP.flight)
  style?: 'plate' | 'planks' | 'stone' | 'earth';   // looks only
}
interface RingSite {            // exactly one form:
  gate?: number; ramp?: number; t?: number;  //   on a gate's glide or a ramp's nominal flight, at t (0..1)
  s?: number;                                //   by the road, inside a ramp's nominal flight
  x?: number; y?: number; z?: number; yaw?: number;  // or in the world
  lat?: number; up?: number; r?: number;     // sideways and upward shifts; radius (default RING.r)
}
interface CrowdSite { s?: number; side?: 1 | -1 | 0; x?: number; z?: number; size?: number }  // size 0.5–3
interface Placements { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }

const RAMP = { len: 16, h: 1.5, flight: 70, wingSpeed: 22, minFlight: 30, maxFlight: 90, maxHeight: 12,
               crestBefore: 25, crestAfter: 20, crestSpeed: 45, perRoute: 3 };
const FLY  = { wingHalfSpan: 2.6, gateLean: 6, ringReach: 4 };
const RING = { r: 4.5, tMin: 0.15, tMax: 0.85, perRoute: 4, perFlight: 3 };
const DEV  = { corniche: { ramps: [{ s: 266, kind: 'kicker', style: 'plate' }], rings: [{ ramp: 0, t: 0.5 }] } };

routePlacements(def): Placements          // the route's own, else DEV, else none
rampFlightZones(def): FlightZone[]        // { from, to, top }: road metres from 15 m before a launch to 105 m
                                          // past it, the whole road wide, up to 12 m above it
nominalFlight(track, ramp): FlightLine    // the flight at 35 m/s with a neutral wing: what rings sit on
validateRamps(track, ramps?): string[]    // empty = fine
rampSpots(track): { from, to }[]          // runs of road metres where a default kicker's lip passes every rule
resolveRings(track): (RingPoint | null)[] // centre, facing (rad, as Vehicle.heading) and radius of each ring
validateRings(track): string[]
rampAt(track, a, f, lat, out: RampHit)    // the stub: no ramp (h = 0). A implements it.
```

**The ramp rules** (`validateRamps`). "Race metres" are road metres minus the start offset on open routes, and lap metres on circuits.
1. **Room.** The first launch point is at least 150 race m after the start, and `s` at most race length − 250 m. This also keeps flights clear of both gantries.
2. **Straight road.** The heading turns no more than 0.25 rad from the first launch point to 105 m past the last.
3. **Room to land.** The half-width is at least 4 m from 30 m to 110 m past the launch.
4. **No braking in the air.** The arrival speed is v0 = min(the speed profile at `s`, 55, and √(10 · race m) on an open route under 400 m). The profile stays at or above v0 − 2 up to 110 m past the launch.
5. **Gates.** The span from 15 m before to 105 m past the launch keeps 60 m from every wing gate's run-up and lip, and from its landing.
6. **Drift zones.** A flight doesn't overlap a drift zone.
7. **Over the asphalt.** Straight flights of 30, 50, 70 and 90 m stay within half-width − 2.6 m of the road's centre: the wing stays over the asphalt.
8. **Height.** The nominal flight stays within 12 m of the road.
9. **A kicker** is 8–30 m long, 0.5–2.5 m high, and no steeper than 0.35 rad (2h/len). If a width `w` is given, it is at least 4 m and fits the asphalt.
10. **A crest** must throw cars at the expected speed. Its road curvature, measured as κ = (grade[s−4] − grade[s+4]) / 8, gives a lift-off speed √(9.81/κ). That must be at most min(45, v0 − 8). The top must also stand at least 0.3 m above the road 20 m either side.

Also: at most 3 ramps per route (a lap, on a circuit), and two ramps' spans may not overlap.

**The ring rules** (`validateRings`):
- one form only, and it must resolve;
- over a flight, 0.15–0.85 of the way along it;
- at most lean + r − 0.5 m off its line. Lean is 6 m on a gate; on a ramp it is max(1.5, half-width − 2.6) minus the kicker's |lat|;
- at most 4 m above or below the line;
- at most 4 rings per route and 3 per flight.

**2. `src/world/track.ts`** (13 lines):
- `RouteDef` gains `ramps?`, `rings?` and `crowds?`.
- `ground()` asks `rampAt()` after the gate kickers. When the answer is h > 0, it adds the ramp's height and slope, and sets `surface = 'ramp'`.

**3. `src/world/sceneryLayout.ts`:** `GLIDE_HALF_WIDTH` goes from 4.6 to **8.6**: the wing's half span (2.6) plus the 6 m a player can now lean off a gate's line. So check-world keeps scenery 12.6 m from glide lines, and a test keeps the two numbers equal.

**4. `src/game/gameplay.ts`** (new; B owns the values):

```ts
interface CarTraits { boostFill; boostThrust; wingLift; wingSteer; pros: string[]; cons: string[] }
STARTER_CAR = 'albatross'
NEUTRAL_TRAITS = { boostFill: 1, boostThrust: 0.45, wingLift: 1, wingSteer: 1, pros: ['Balanced: no weak spot'], cons: [] }
CAR_TRAITS: Record<string, CarTraits> = {}                  // B fills it
traitsFor(carId)                                             // a missing car is neutral
interface RivalTune { boostWill; airWill; fair: boolean; hold: boolean; speedCap; flock: boolean }
DEFAULT_TUNE = { boostWill: 1, airWill: 1, fair: false, hold: false, speedCap: Infinity, flock: false }
HOLD_GAP = 25   // m short of the line
HOLD_DECEL = 4  // m/s²
```

**5. `src/game/rivalPace.ts`** (new; B owns it).
- `tuneRival(race, r, dt)` sets `r.ai.pace` and `r.tune` for each rival, every step, before it drives.
- The stub reproduces today's rules exactly:
  - pace = def.pace × the difficulty (0.94, 1, 1.03) × (1 + clamp(gap / 400) × band), where band is 0.06, 0.04 or 0.025 on Easy, Normal and Hard;
  - `airWill` is 0 on Easy, 1 on Hard, and on Normal 1 only when the rival is more than `RIVAL_CATCHUP` (250 m) behind;
  - a finished rival gets pace 0.7.

**6. `src/game/fairPlay.ts`** (new; B owns it). `fairTraffic(me, player, others, lane, vt, out)` adjusts a fair rival's lane target and target speed. The stub changes nothing.

**7. `src/game/race.ts`** (A owns it afterwards).

New fields:
- `Racer.tune: RivalTune`;
- on `Race`: `careerIndex = −1` (career race 0, 1, 2…), `demo = false` and `timeTrial = false`.

New `RaceEvent` members. A emits them; B's crowd reads them; the racer id `'player'` is the player.

```ts
| { type: 'launch'; racer: string; via: 'gate' | 'ramp' }
| { type: 'land'; racer: string; clean: boolean; perfect: boolean; rescued: boolean; air: number; dist: number }
| { type: 'ring'; racer: string; count: number }
| { type: 'boostOn' } | { type: 'boostOff' } | { type: 'boostFull' }
```

`step()` calls `tuneRival`, then a new `rivalInput()`, which applies the tune:
- **hold:** the target speed is capped at √(2 · 4 · max(0, toLine − 25)), so the car brakes to a stop 25 m short of the line.
  - Within 115 m of the line it is ghosted (no collisions) and pulls over to the edge on its side (`ai.pullOver`).
  - Once standing, it gets brake 1 without running the AI (`HOLD_INPUT`), so its unstick timer can't respawn it past the line.
- **speedCap:** a ceiling on the AI's target speed.
- **fair:** passed to `ai.fair`, with `ai.player` set to the player's car.

Also:
- `rivalMayGlide(r)` is now `r.tune.airWill > 0`.
- **Fair contact** (`collideCars`): when a fair rival touches the player, the player's mass counts ×3 for that contact, and the player's car gets no yaw kick.

**8. `src/game/ai.ts`:**
- New fields set by the race: `speedCap`, `pullOver` (+1 right edge, −1 left, 0 none), `fair` and `player`.
- `pathOff()` honours `pullOver`.
- `update()` calls `fairTraffic` after its own traffic loop when `fair` is on, and applies `vt = min(vt, speedCap)` just before the throttle and brake.

**9. `src/car/physics.ts`:** `VehicleAssists` gains two optional fields:
- `steerRate?`: how fast keyboard steering winds on and off, × (analogue steering ignores it);
- `padSteerSensitivity?`: replaces `steerSensitivity` while a stick steers.

**10. `src/audio/audio.ts`:**
- `SHOTS` gains `sfx_crowd_start`, `sfx_crowd_gate` and `sfx_crowd_flight`.
- New getters `sfxBus` and `noise` (null until audio is unlocked), and `isBaked(id)`.

**11. `src/audio/crowd.ts`** (new; B owns it). The stub class `Crowd`, with `setTrack(track)`, `onEvent(e, race)` and `update(dt, x, z, live, race)`.

**12. `src/main.ts`** (5 lines):
- `import { Crowd } from './audio/crowd';`
- `readonly crowd = new Crowd(this.audio);`
- `this.crowd.setTrack(this.track)` in `loadRoute`;
- `this.crowd.onEvent(e, race)` right after `this.audio.onEvent(e)`;
- `this.crowd.update(dt, this.focus.x, this.focus.z, live && !race.rewinding, race)` right after `this.audio.setScene(...)`.

**13. `tests/contract.test.ts`** (8 tests, route-agnostic):
- `GLIDE_HALF_WIDTH` equals the wing's half span plus the gate lean;
- every route's ramps and rings pass;
- `DEV` names only real routes, with at most 1 placement per mechanic in all;
- a route's own placements beat `DEV`;
- the rules catch bad ramps;
- the crest rule on a synthetic hump: 3.5 m over 35 m passes, 1.5 m fails, and a spot 300 m away is "not the top";
- flight zones and rings follow their ramps;
- the rules catch bad rings.

**14. `scripts/ramp-spots.ts`:** `npx tsx scripts/ramp-spots.ts [routeId ...]` prints where a default kicker fits on each route, and any problem with the placements it already has.

**15. `CHANGELOG.md`:** one "## 7 December 2026" heading at the top, with "### Flying and boosting" (A) and "### Career, cars and modes" (B). Each subheading holds one placeholder line, which only its package replaces.

---

## 3. File ownership

**Off limits to both packages** (owned by the Japan and city teams), beyond the contract's own lines:
- `src/cities/**`;
- `src/world/` except `placements.ts`. That includes `routes.ts`, `track.ts`, `region.ts`, `sceneryLayout.ts`, `terrainMesh.ts`, `scenery.ts`, `props*.ts`, `roadMesh.ts`, `roadEnd.ts`, `gantry.ts`, `quays.ts`, `river.ts` and `routeKit.ts`;
- `src/game/events.ts`, `src/game/career.ts`, `src/game/world.ts`, `src/game/tvCams.ts`, `src/game/director.ts`, `src/game/photoCam.ts`;
- `src/render/tod.ts`, `sky.ts`, `water.ts`, `backdrop.ts`;
- `src/ui/postcard.ts`, `src/ui/credits.ts`;
- `scripts/check-world.ts`, `scripts/playtest.mjs`, `scripts/map.ts`, `scripts/time-events.ts`, `scripts/gen-voice.ts`;
- `tests/career.test.ts` and the coast tests Japan retargets;
- `PLAN.md`, `README.md`, `index.html`, `store/`.

| Area | Package A (Spectacle) | Package B (Career & modes) |
|---|---|---|
| Physics, race, AI | `src/car/physics.ts`, `src/game/race.ts`, `src/game/ai.ts`; new `src/game/boost.ts` and `src/game/flight.ts` | `src/game/rivalPace.ts`, `src/game/fairPlay.ts`, the values in `src/game/gameplay.ts` |
| Placements | `src/world/placements.ts`: the `rampAt` body, and new exports appended at the end only | none (B reads `routePlacements` for crowd spots) |
| Rendering | new `src/render/placementsView.ts` (ramps and rings), new `src/render/boostFx.ts` (flames), `src/game/carView.ts` | none |
| Camera and replays | `src/game/camera.ts` (field of view only; never `hero()`, which Japan edits), `src/game/replay.ts`, `src/game/replayAudio.ts` | `src/ui/replay.ts` (the demo label only) |
| HUD | `src/ui/hud.ts`, new `src/ui/flight.css` (imported from `hud.ts`) | `src/ui/results.ts` |
| Menus | none | `src/ui/garage.ts`, `settings.ts`, `career.ts`, `title.ts` (see the overlap table), new `src/ui/timeTrial.ts`, new `src/ui/modes.css` |
| Audio | new `src/audio/flightSound.ts`, plus at most 6 hook lines in `audio.ts`, inside `onEvent` and `update` only | `src/audio/crowd.ts`; `scripts/gen-sfx.ts` (3 prompts appended) |
| Career, saves, input | none | new `src/game/careerRules.ts`, `demo.ts`, `timeTrial.ts` and `ttTargets.ts` (generated); `src/game/roster.ts` (`rivalsFor`, appended at the end); `src/core/save.ts` (see below); `src/core/input.ts` |
| Radio | calls keys only (the list is in B11) | `src/game/radio.ts` (see the overlap table), `tests/radio.test.ts`, new `VOICE_LINES.md` |
| Scripts | new `scripts/playtest-flight.mjs` | new `scripts/career-sim.ts`, `scripts/tt-targets.ts`, `scripts/playtest-career.mjs` |
| Tests | new `tests/placements.test.ts`, `boost.test.ts`, `flight.test.ts`, `rivalSpectacle.test.ts`, `hold.test.ts` | new `tests/careerRules.test.ts`, `rubberBand.test.ts`, `careerPace.test.ts`, `fairPlay.test.ts`, `demo.test.ts`, `timeTrial.test.ts`, `carTraits.test.ts`, `steering.test.ts`, `crowd.test.ts`, `voiceLines.test.ts` |
| Changelog | its placeholder under "### Flying and boosting" | its placeholder under "### Career, cars and modes" |

**B's changes to `src/core/save.ts`** (all additive):
- `EventRecord.losses?: number`;
- `betterRecord` merges `losses` by the larger count;
- `Settings.padSteerSensitivity` (default 1);
- `defaultProgress().ownedCars` becomes `['albatross']`.

`LAYOUT` and `normalize` stay as they are: Japan changes them.

**`src/main.ts` by function.** Keep each edit inside your own functions. Add a new method next to your other functions, never between the other package's.

| Function or region (line at `a4c2848`) | Owner |
|---|---|
| imports | A appends after `./game/replayAudio`; B after `./ui/credits`. The contract's `Crowd` import and Japan's `cityOf` import stay where they are. |
| fields | A appends after `private halfTipShown = false;`; B after `frames = 0;` |
| constructor | B: the page and title wiring, and `registerTimeTrials()` as its first statement, before `this.save.load()` (line 194). A's objects are field initialisers. |
| `pickDriveEvent` (326) | B |
| `loadRoute` (342) | A, for its ramps-and-rings view only (below). The contract's `crowd.setTrack` line stays. |
| `carSetup` | B (upgrades forced to zero) |
| `prepareRace` (389) | B. Don't touch `this.radio.reset();`, `this.radio.scope = …` or the line either side of them: Japan edits the scope line. Keep `this.halfTipShown = false;`. |
| `beginRace` (488) | A (start tips) |
| `restart` (507) | B (cancels the demo runner) |
| `nextEvent` (521), `startEvent` (528), `toTitle` (536), `showTitle` (546), `openPage` (554) and the `PageName` list, `settingChanged` (593) | B |
| `tip` (696) | A (the tip queue in A8). B calls it only as it is. |
| `recordResult` (707), `resultData` (745) | B |
| `onRaceEvent` (773) | `case 'finish'`: B. Every other case: A, with new cases right after `case 'glideEnd'`. The contract's `crowd.onEvent` line stays. |
| `makePlanner` (1021) | nobody (Japan edits it) |
| `enterReplay` (1045), `exitReplay` (1077), `replayInfo` (1112) | B (demo playback) |
| `stepRace` (1285), `updateCamera` (1323), `updateEffects` (1392) | A |
| the frame's `audio.update` and `setScene` block (~1515–1531) | nobody (Japan edits the place and beds). The contract's `crowd.update` line stays. |
| `placeSound` (1647) and the stray comment above it | nobody (Japan) |
| the body of `crowdNear` (1652) | B |
| (critic) `handleActions` (834), `advanceReplay` (1237), `replayState` (1255) | B: Esc while the demo prepares, and leaving the demo when its replay ends |
| (critic) `poseReplay` (1249), `replaySound` (1275), `tyreStep` (1551), `updateTyreFx` (1562), `fxCar` (1591), `fxFromCar` (1602), `fxFromSample` (1623) | A: flames and boost sound in replays |
| (critic) the frame loop itself | nobody. B drives the demo's preparation from its own `requestAnimationFrame` callback, which `restart()` cancels. |

**Existing tests the packages change** (critic):
- `tests/rivals.test.ts`, the block "rivals and wing gates": A rewrites it for free gates and the boost bar. It deletes the charging and trickle tests and tests `airWill` through a mocked tune, not through difficulty, which is B's to map. B leaves the file alone.
- `tests/halvard.test.ts` and `tests/drift-zone.test.ts` are coast tests Japan retargets. A's changes should leave them passing: they write `race.meter`, which gates no longer read, and the new fill is never below today's.

**A's view of ramps and rings goes in `loadRoute`.** `world.ts` is the Japan team's, so A doesn't touch it.
- After `this.world.dispose();`: `this.placementsView?.dispose();`
- After `this.world.scene.add(this.tyreFx.group);`: `this.placementsView = new PlacementsView(this.track, this.preset); this.world.scene.add(this.placementsView.group);`

Boost flames follow `tyreFx`: one object, created once as a field, whose group is added to each new world's scene in the same spot.

`src/ui/style.css`: neither package edits it. Put new CSS in your own new file, imported from your TS module.

**Files more than one party edits, and how they stay mergeable:**

| File | A | B | Japan (`feat/japan`) | How it merges |
|---|---|---|---|---|
| `src/main.ts` | its functions (above) | its functions (above) | the `cityOf` import, the radio scope line, `makePlanner`, the audio place and beds, the photo place, the tagline | Disjoint functions. Nobody else touches Japan's lines or the line either side of them. |
| `src/game/race.ts`, `ai.ts`, `src/car/physics.ts` | owner after the contract | none | imports only (Japan's risk 2) | clean |
| `src/audio/audio.ts` | hooks in `onEvent` and `update` | none | `place` as a string; streams and beds from the city | different functions |
| `src/game/camera.ts` | field of view only | none | `hero()` | different functions |
| `src/world/placements.ts` | the `rampAt` body; appends at the end | none | deletes `DEV.corniche` in step 7 | different lines |
| `src/game/radio.ts` | none | renames `wingFull` to `boostFull` in place (same ids); new plain groups after `finish`; `tess_start_1` and `tess_podium_1` | step 1 already made `RADIO` into `SHARED` plus `CITY_RADIO` (the coast's scoped groups moved to `src/cities/solmara/radio.ts`); later steps rewrite `tess_start_1`, `tess_glide_2` and `tess_win_2` | `tess_start_1` is edited to the **identical** text on both sides (B11), so git merges it. B leaves `tess_glide_2` and `tess_win_2` to Japan and appends nothing at the end of the table. B's edits, simulated on a scratch copy, merged with Japan's current work with no conflicts. |
| `tests/radio.test.ts` | none | `PLAIN` (see B11), `LEGACY` before `describe('team radio'`, and the known-key check | the `CITIES` import, `SCOPES`, the "is all plain" test, and the step 7 retarget | Hunks at least 2 lines apart. B changes only line 13 and inserts a line after line 14 of `PLAIN`. |
| `src/core/save.ts` | none | the additive fields above | `LAYOUT` 3; `normalize` drops unknown events and ghosts | Japan's `normalize` must keep `${routeId}-tt` records and ghosts while their route exists (section 12). |
| `src/ui/title.ts` | none | a Time Trial button; the key help "wing boost" becomes "boost" | the tagline (line 29) | B keeps 3 lines away from line 29. |
| `src/ui/replay.ts` | none | the demo label | none | clean |
| `scripts/gen-sfx.ts` | none | 3 prompts appended at the end of the list | rewrites the gull, surf and harbour prompts | appends only |
| `src/game/roster.ts` | none | `rivalsFor`, appended at the end | rival bios | clean |
| `CHANGELOG.md` | its placeholder | its placeholder | its own subsection **under the same "## 7 December 2026" heading**, right after it; not a second heading | clean |

---

## 4. Package A: Spectacle

Put the constants in a new `src/game/boost.ts` (pure TS, no three.js):

```ts
export const BOOST = {
  fill: 0.2,              // bar per second of full drift (× the car's boostFill): 5 s fills it
  driftAngle: [0.15, 0.40] as const, driftSpeed: [12, 26] as const,  // smoothstep ranges (rad, m/s)
  burn: 0.4,              // bar per second while boosting: a full bar lasts 2.5 s
  minStart: 0.1,          // bar needed to start a boost
  landClean: 1.5,         // seconds of automatic burst after a clean landing
  landPerfect: 2.0,       // … after a perfect one
  perRing: 0.25,          // extra burst seconds per ring flown through on that flight
  ringKick: 3,            // m/s added at a ring (capped at FLIGHT.maxSpeed)
};
export const FLIGHT = {
  steer: 0.30,            // heading lean per unit of steer (× wingSteer); today 0.12
  correct: 0.05, correctMax: 0.4,  // pull back to the line: lateral × 0.05, clamped ±0.4 rad.
                          // Full steer balances 0.30 / 0.05 = 6 m off the line (FLY.gateLean)
  diveBrake: 0.3,         // brake input that dives
  diveIn: 0.35, diveOut: 0.5,      // s to ease a dive in and out
  diveAccel: 3, diveExtra: 8,      // m/s² forward while diving, up to the flight's starting speed + 8
  gateDiveFrom: 0.35,     // gates: a dive starts at this fraction of the line or later
  gateDiveDepth: 6,       // gates: at most 6 m below the line…
  gateDiveFloor: 3,       // …and never closer than 3 m to the ground or water
  rampDiveFrom: 0.25,     // ramps: a dive starts here or later
  rampDiveVy: [4.5, 10] as const,  // ramps: sink at clamp(1.5 × height above the road, 4.5, 10) m/s
  rampDiveGain: 6,        // ramps: lift gain towards that sink
  landFromGate: 0.6, landFromRamp: 0.15,  // the fraction of the line after which wheels may land
  rampMaxTime: 3.0,       // s: a ramp flight then lands or is rescued
  maxSpeed: 75,           // m/s: the most a flight adds speed up to (dives, rings); see A3's caps (critic)
};
```

(After the merge with main, December 2026.) `src/game/boost.ts` now holds the owner's numbers (`docs/HANDLING_AND_NITRO_NOTES.md`), and the code wins where they differ from the block above:
- The bar fills at 0.28 a second of full drift, over 0.12–0.48 rad and 10–38 m/s. That rate is ×1.15 once the car has gone 2 s without a knock, and ×1.35 in a drift zone.
- It burns at 0.3 a second, so a full bar lasts 3.3 s. It starts at 0.08.
- `FLIGHT` has no `diveBrake`: in the air the throttle dives and the brake climbs (A4).

### A1. The boost bar (replaces the wing charge)

**The bar.** `Race.meter` stays the name of the player's bar (0..1).
- The constructor sets it to 0; `startWing` is no longer read for the player.
- B may write `race.meter` before the first step, and that value is the starting bar. Career race 1 starts at 0.6.

**Filling** (`skills()`). The only gain is drifting on the ground:

```ts
meter += BOOST.fill · dt · smoothstep(0.15, 0.40, driftAngle) · smoothstep(12, 26, speed) · traits.boostFill
```

- Delete the airtime, near-miss and slipstream meter gains. Their skill points stay.
- Delete the slipstream mini-boost.

**Burning** (`playerControls()`). Hold the `wing` action, which is already a "held" input.
- A boost starts when `meter ≥ 0.1`, on the ground and not flying.
- It continues while the key is held and `meter > 0`, with the bar falling by `0.4 · dt`.
- Emit `boostOn` and `boostOff` on the edges.
- Emit `boostFull` once each time the bar reaches 1; it re-arms below 0.95.

**Thrust** (`physics.ts`). Add a `boosting` flag, set by the race every step, next to the existing `boost` seconds used for automatic bursts.
- On the ground, when `boosting || boost > 0`: `drive += power · boostPower / max(10, |u|)`.
- `boostPower = traitsFor(def.id).boostThrust`, set in `addRacer`. The starter's 0.45 is about +13 % top speed (1.45^(1/3)).
- (critic) Let boost push through gear changes. Today the burst's drive sits inside the shift check (`physics.ts` lines 369–375), so it drops out for 0.13 s at every upshift.

(After the merge with main.) The key is the `nitro` action: N or Left Shift, or LB, RB or B on a pad. An old save's wing keys fold into it, at most two keys. While the bar burns, the car gets the owner's push. With k = boostThrust / 0.45, so that the starter's push is exactly the owner's:
- the throttle is held full;
- the drive gains `power · 0.58 · k / max(8, |u|)`;
- a direct push of 8.5 · k m/s² acts along the nose, past the tyres, easing off above 55 m/s;
- drag is ×0.82.

A landing's automatic burst keeps `power · boostThrust / max(15, |u|)`.

**Snapshots.** Add `boosting` to the vehicle snapshot, or clear it on restore. The race snapshot already has `meter` and the rivals' `wing`.

**`wingFull` goes.** Remove the `wingFull` event, its tip and its radio call. `boostFull` replaces them. Keep the `halfTipShown` field and its reset in `prepareRace`; A may reuse it as a once-per-race flag.

**The old `'boost'` event goes too** (critic). It is today's half-bar boost (`race.ts` line 338). Move its readers, `hud.ts` (line 230) and `audio.ts` (line 643), to `boostOn`.

### A2. Wing gates launch for free

- In `gateReason()`, delete the `'Wing not charged'` line, and stop spending the meter on a launch. 'Too slow' and 'Bad angle' stay.
- **The test pilot:** in `step()`, set `this.autopilot.wingReady = true`.
- **Rivals** (`assignRivalGates`): replace `if (r.wing < 1 …) continue` with the `airWill` rule.
  - A rival may glide when `airWill ≥ 1`, or when a deterministic roll `hash(racer index, gate index, lap) < airWill`. Don't use `Math.random`.
  - Keep `RIVAL_CLEAR`, `RIVAL_YIELD`, `RIVAL_GATE_GAP` and "one at a time", except for a rival whose tune says `flock` (B sets it in career races 1–3): it skips `RIVAL_GATE_GAP` and the queue, so the bunch the band gathers glides together (added at integration, B2).
- **Gate ahead.** 250 m before each wing gate the player can still take:
  - call `radio.say('gateAhead', now, { cooldown: 30 })`. `say()` returns false while B's lines don't exist, which is fine;
  - show the `gate2` tip (A8) once per save.

### A3. Ramps

**Data** comes from `routePlacements(def).ramps`, with the contract's defaults.

**Physics** (`rampAt`, in `placements.ts`). Build a per-track cache once, in a `WeakMap<Track, …>`:
- for each kicker: its sample range `[s − len, s]`, its centre `lat`, half-width and height;
- a per-sample `Int16Array` of kicker indices (−1 = none), so that `rampAt` is a lookup plus a little maths. `ground()` calls it for every wheel.

The kicker's shape:
- height `h · t²`, with `t = (s − (lip − len)) / len`;
- sides bevelled over 0.3 m;
- the slope along the road returned with it;
- an abrupt end at the lip.

Crests add nothing: the road itself is the ramp.

**The launch.** A car whose speed is at least `RAMP.wingSpeed` (22 m/s) starts a **ramp flight**:
- on a kicker, when it leaves the lip airborne (`airTime < 0.2`);
- on a crest, when it leaves the ground anywhere from 25 m before the top to 20 m past it.

Slower cars just hop, or roll over. Emit `launch` with `via: 'ramp'` for every car.

**A ramp flight reuses the glide.** Build a runtime line shaped like a `WingGate` and set `car.glideGate` to it. The director, the camera, the HUD, `FLAG.GLIDE` in replays and the audio's `gliding` then work unchanged. Its fields:

| Field | Value |
|---|---|
| start | the car's position and height at lift-off |
| `D` (flight length) | clamp(`flight` × wingLift × v / 35, 30, 90), where v is the lift-off speed. There is no 30 m/s floor (gates keep theirs). (critic) That includes the speed itself: `glideStep` floors every glide at 30 m/s today (`Math.max(30, …)`, `physics.ts` line 601); skip that for ramp flights. |
| landing sample | the sample at the launch's `s` + D; also the rescue sample |
| landing lateral | clamp(car.lat, ±max(1.5, halfW − 2.6)) |
| target height | the road there + 0.3 |
| `apex` | clamp(0.12 · D, 4, 10), through `glideShape` |
| `bearing` | from the start to the target |
| `span` | D |
| `minSpeed` | 22 |
| `launch`, `land` | the lift-off sample and the landing sample |
| `kickFrom`, `side`, `inSide`, `latIn`, `latOut`, `kickH`, `holo`, `gaps` | neutral: `kickFrom = launch`, `side = inSide = 1`, `latIn = latOut = kickH = 0`, `holo = { from: launch, to: launch − 1 }` (empty), `gaps = []`. At `a4c2848` only `race.ts` (lines 769 and 801) and `ai.ts` (lines 67–90 and 196) read these, and only for the gates in `track.gates` ahead, never for a line in flight. |

**But not the glide's lift law (critic).** Ramp flights need their own vertical model.
- Today's law (`glideStep`, `physics.ts` from line 590) keeps the lift between 0.25 G and 2.4 G, and at 0.7 G or more for the first 0.6 s. So a gliding car can sink at only 0.75 G, and at 0.3 G at first. That suits long gate lines, not 30–90 m ramp lines.
- A model of that law on the lines above (`docs/gameplay/critic-rampflight.mjs`, run with `node`) climbs to 10–25 m and is still in the air at t 1.25, so it is **rescued at every speed from 25 to 90 m/s**. Taking away the kicker's upward kick doesn't help. A lift floor of −1 G, or a 2 m apex, lands it only at 25 m/s (`critic-rampflight2.mjs`).
- So a ramp flight's height follows its line directly: the profile's height (with the ring easing and the dive), and `vy` from the profile's slope × the horizontal speed. Blend in from the lift-off height and `vy` over the first 0.25 s.
- Then every flight comes down at its line's end, or sooner when diving. And rings resolved on the contract's `nominalFlight` sit on the path a 35 m/s car really flies.
- Gate glides keep the lift law.
- The ramp dive (A4) takes over from the profile wherever the car is.
- Tests: section 6, `flight.test.ts`.

Audit every reader of `WingGate` fields (physics, race, AI, director, HUD, replay) so a runtime line works. Change none of the off-limits files: their readers already take any `WingGate`.

**Runtime lines belong to the race, not the track.** Tracks are shared: B's demo builds a second race on the same track.
- Each `Race` owns `flights: WingGate[]` and hands it to its cars (`car.flights`).
- The vehicle snapshot stores `glideGateIndex = 1000 + i` for a runtime line, and restore resolves it from `car.flights`. Today's restore reads `track.gates`.
- A new race starts with an empty list.

**Caps** (the PLAN guard: glides capped, with landing prediction):
- a ramp flight lasts at most 3.0 s, then lands or is rescued;
- it stays at most 12 m above the road (the contract's rule 8 checks the nominal line; A clamps the profile's height target);
- speed: (critic) a flight never slows a car as it takes off. Dives and rings add speed only up to max(75, the lift-off speed).
  - Today `glideStep` caps every glide at 70 m/s (`Math.min(sp, 70)`, line 607). On a ramp that would take 15–25 m/s off a boosting car (90–100 m/s) at a kicker that fills the road. So ramp flights skip it.
  - Gate glides keep a cap, raised to 75, because the lift law needs the time a slower glide gives. A test checks that a car at 95 m/s still lands a gate glide (section 6).
- the line itself is the landing prediction, and it is always on asphalt (contract rule 7).

The HUD shows the predicted landing on the mini-map while the car flies.

**Looks** (`src/render/placementsView.ts`):
- All kickers of a track are one merged mesh. The style picks the pattern: a steel plate with chevrons, wooden festival planks, stone, or earth.
- Use a tiny canvas texture or vertex colours, never a downloaded image.
- Ramps receive shadows but don't cast them (critic). On Medium a caster costs a second draw call in the shadow pass, which would break A7's budget of 3. A low wedge's own shadow hardly shows.
- It is wired in `main.ts`'s `loadRoute` (section 3), not `world.ts`.

**check-world.** Kickers are drivable, not scenery, so nothing new is added to the 4 m clearance. Flights stay over the asphalt (rule 7). Anything overhead is the city's check, using `rampFlightZones` (section 11).

### A4. Steering and diving in the air

**After the merge with main, the owner's flight law replaces this section's controls** (`Vehicle.glideStep`; `docs/HANDLING_AND_NITRO_NOTES.md`). The corridors, the safety net, the landing rules and the rings below still hold.
- **The throttle dives.** The nose goes down and the dive trades height for speed, up to 78 m/s. A dive starts from t 0.10 of the line and 0.18 s into the flight, and never sinks faster than 15 m/s.
- **The brake climbs.** The nose goes up, bleeding speed towards a stall at 16 m/s. A climb goes at most 16 m above the line. On a gate, a stalled climb sinks towards the landing.
- **Steering banks the wing to turn.** With no bank, the car tracks the line. Past 60° of bank the wing folds and the car falls, levelling, to the road. From 40° a gate glide's wing lets go of the corridor.
- **Gates:** a dive goes at most 22 m below the line. It stays 2.85 m above the ground under the car and 20 m ahead, and above the landing's own height, and 3 m above the ground or water across the corridor. Over the landing road's last 60 m (from t 0.6) it comes down onto the road from t 0.84. Anywhere else it climbs back to the line from t 0.8.
- **Ramps:** a dive sinks fast while high and flares to a gentle touchdown, and once diving the flight never climbs back. A ramp flight never goes more than 12 m above the road, and after 3 s it lands or is rescued.
- **Rivals** steer 0 and never brake in the air. On gates they dive from t 0.35, up to the fastest landing whose road they can keep to. On ramps they dive only as below.

**Steering**, in the glide step. Today the desired heading is `bearing + clamp(lateral · 0.06, ±0.35) − steer · 0.12`. The new one is:

```ts
desired = bearing + clamp(lateral · FLIGHT.correct, ±FLIGHT.correctMax) − steer · FLIGHT.steer · wingSteer
```

- Keep today's signs: steering right turns right. Only the magnitudes change.
- The yaw rate stays clamped at ±0.9.
- **Gate corridor:** |lateral| ≤ 6 m (`FLY.gateLean`). From t 0.8 it narrows linearly to max(1.5, halfW[landing] − 2.6) at t 1, so the landing is on asphalt.
- **Ramp corridor:** |car.lat| ≤ max(1.5, halfW − 2.6) at every point.
- At an edge, zero the steer term that pushes outwards. A car with `wingSteer` above 1 reaches the edge sooner, but never passes it. Scenery clearance assumes the 6 m.

**Diving** (the design: hold brake ≥ 0.3; since the merge, the throttle, above). The dive amount eases in over 0.35 s, and out over 0.5 s when released. While diving, forward speed grows by 3 m/s², up to the flight's starting speed + 8, never past max(75, the lift-off speed) (critic). Gates and ramps dive differently:

- **Gates: a speed dive that never lands early.** Under a gate's line is a gorge, a pond or water: Japan's garden bowl and inlet, and the coast's coves.
  - It starts at t ≥ 0.35.
  - The height target drops below the line by `depth = 6 · dive · (1 − smoothstep(0.8, 0.95, t))`, but never closer than 3 m to the ground or water under the car (`track.ground(x, z, hint).y`):

    ```ts
    drop = min(depth, max(0, yLine − groundY − 3))
    target = yLine − drop
    ```

  - So the car swoops low for speed, then pulls back onto the line before the landing.
  - It never goes more than 6 m below the line. Japan's check-world lets things stand under a glide only 10 m below it, so a diving car still clears them by about 4 m (less the car's own half height).
  - **Safety net:** during a gate flight, wheels touching water (`surface === 'water'`) at any time, or touching anything off the road corridor before t 0.6, mean a rescue to the gate's landing (`glideEnd` 3). Japan's DESIGN.md 2.6 asks for exactly this.
- **Ramps: a real dive that lands sooner.** Ramp flights are over the road.
  - It starts at t ≥ 0.25.
  - The sink target is `vyDive = −clamp(1.5 · heightAboveRoad, 4.5, 10)`.
  - The lift is `lerp(normalLift, clamp(G + 6 · (vyDive − vy), 0.2G, 2.4G), dive)`.
  - Once diving, the height target is capped at the current height + 0.5, so releasing never climbs back up.
  - Wheels may land from t 0.15.

**Landing** may happen from t > `landFromGate` (0.6) on gates (today's rule) and t > 0.15 on ramps. Today's late-glide rescue stays.

**Rivals** fly with steer 0.
- On gates they always take the speed dive, from t 0.35.
- On ramps they dive only when the speed profile 40 m past their landing is more than 10 m/s below their speed. The ramp rules make that rare.
- They take any ring that lies on their line.

### A5. Landing reward and rings

**Landing** (every car), in the existing glide-end code:
- **clean:** on asphalt, `align < 0.35` and `vy > −9` (today's test);
- **perfect:** clean, with `align < 0.12` and `vy > −5`;
- **rough:** landed, but not clean;
- **rescued:** taken back to the road.

**Rewards** replace today's flat `boost = 1.6`:
- clean: `car.boost = 1.5 + 0.25 · rings` seconds of automatic burst, plus the existing 1000-point 'landing' skill;
- perfect: `2.0 + 0.25 · rings` s, plus 1500 points, labelled 'Perfect landing'.

The burst is automatic. The bar is not touched: only drifting fills it (see section 13).

**Events:**
- emit `land` with `{ clean, perfect, rescued, air: seconds in the air, dist: metres flown }`;
- keep emitting `glideEnd` for the player (1 clean or perfect, 2 rough, 3 rescued), because HUD and radio code use it.

**Rings** come from `resolveRings(track)` once per track: a centre, a facing and a radius each.

A flying car's centre picks a ring up when it comes within `r` of the ring's centre, in the ring's plane, within ±2 m along it. The pick-up gives:
- +3 m/s forward, capped at max(75, the lift-off speed) (critic);
- 300 points (a new `SkillKind` `'ring'`, labelled 'Ring');
- a chime;
- a `ring` event.

Each ring counts once per car per flight (per lap on circuits).

**Easing towards a ring.** While flying, if a ring lies ahead on this flight's line (sideways within r + 2), ease the height target towards the ring's centre by up to ±4 m (`FLY.ringReach`), over ±0.2 in t. This is vertical only; the player steers sideways.

### A6. Rivals use all of it

**Their bar.** Each rival's `r.wing` becomes its boost bar. Keep the field name to limit churn, and comment it.
- `rivalWings()` fills it with the player's formula × the rival car's `boostFill`.
- Delete `RIVAL_TRICKLE` and the airtime gain.
- Every rival must drift: when `tune.boostWill > 0`, the AI uses `max(style.drift, 0.5)` for its flick decisions, and `car.driftEnabled` is true for all rivals. (After the merge with main: `max(style.drift, 0.85)`, ai.ts's `BOOST_DRIFT`. On the F1 handling a car slides only when flicked, and at 0.5 most rivals made no flick in a whole race on Thousand Lanterns. The test pilot keeps its own drift, because it stands in for a player, and the cities' checks and the demo drive it at theirs: at 0.85 it slid into Everest's R 60 Yak Bends and hit the wall. The career proxies drift at `BOOST_DRIFT`, as keenly as the rivals, and the career's paces are fitted with them.)

**When it boosts.** In `AIDriver`, the AI sets `input.wing = true`, and the race burns `r.wing` like the player's bar. All of these must hold:
- the bar is at least 0.25, and `boostWill > 0`. A `boostWill` below 1 uses a deterministic roll per straight;
- it is on the ground, and not on a gate's run-up;
- the speed profile rises by at least 4 m/s over the next 120 m, and its minimum over those 120 m is at least the current speed (no braking zone);
- no car is within 30 m ahead and 3 m to either side.

It keeps boosting until the bar is empty or a condition fails.

**Ramps throw everyone** (physics). Gates follow `airWill` (A2).

**Don't change the contract's hold, `speedCap` and fair contact.** B's podium guarantee relies on them.

**Targets** (`tests/rivalSpectacle.test.ts`), on the first race event whose route has a kicker (golden-corniche on the coast; Golden Gates once Japan places its kicker), with `DEFAULT_TUNE`.

(critic) Get that tune by mocking `tuneRival` (`vi.mock('../src/game/rivalPace')`). Two reasons:
- The contract's stub rewrites `r.tune` every step: hold off, no cap, not fair, and on Normal `airWill` 1 only when a rival is 250 m behind.
- B replaces the stub.

A test that leans on the real `tuneRival` changes meaning when B merges. The targets:
- every rival boosts at least twice in a full race;
- every rival flies the kicker on every pass;
- with `airWill` 1, at least one rival glides a gate, if the route has one;
- no flight causes a respawn.

(After the merge with main.) That first race starts the whole field with career race 1's 0.6 bar, so its two boosts don't show that rivals drift. The test also races each city's career circuit with the most laps from an empty bar: every rival boosts at least twice. Some sprints (Golden Gates and Plum Rain on Thousand Gates, Skala Dawn and Helios Run in Greece, Venice's Arrivo) have no corner a car slides through between 17 and 45 m/s, so nobody fills the bar there, the test pilot included.

### A7. HUD, camera, sound and effects

**HUD** (`hud.ts`):
- The DRIFTWING panel becomes **BOOST**: the bar is `race.meter`, with the boost key shown. It lights up at 0.1 or more, pulses when full, and drains with a bright streak while boosting.
- Banners:
  - 'Wing out!' (cyan, 1 s) on the player's launch;
  - 'Clean landing · burst' or 'Perfect landing · full burst' on landing (the burst is its own push: it never adds to the bar);
  - 'Ring +300' on a ring.
- While flying, a small strip under the speedometer shows the flight law with the bound keys: "W dive · S climb · A/D bank" (the design's "← → steer · S dive" was brake-to-dive, A4).
- The mini-map shows kickers as short orange bars across the road, rings as cyan dots, and the predicted landing as a dot while flying.

**Camera** (`camera.ts`, field of view only):
- Boost adds +8° (in over 0.3 s, out over 0.6 s).
- A dive adds +4°.
- All flights use the existing glide camera.

**Sound.** Synthesised in the new `src/audio/flightSound.ts`, wired by at most 6 lines inside `AudioEngine.onEvent` and `update`.
- **Boost:** a band-passed noise roar (centre 900 Hz, Q 0.8), and the engine voice +3 dB with pitch +4 %. Attack 0.15 s, release 0.4 s.
- **Diving:** the glide wind's frequency +40 % and its gain +30 %.
- **Ring chime:** sine C6-E6-G6, 60 ms each, at −12 dB.
- **Boost full:** a soft ready ping, once.
- The existing wing-deploy and landing sounds play for ramp flights too.

**Effects:**
- **Boost flames:** one additive `InstancedMesh` of exhaust cones for all cars (12 instances), driven by `boosting || boost > 0`, live and in replays (`FLAG.BOOST`).
- **Rings:** one additive `InstancedMesh` of tori per track, with a pick-up flash through a per-instance attribute.
- **Kickers:** one merged mesh.

**Budget:** at most 3 extra draw calls on Medium, the shadow pass included (critic): so kickers don't cast shadows (A3). Check with Settings → Graphics → frame rate and with `scripts/playtest-flight.mjs`.
- Set `frustumCulled = false` on the flames, as `tyreFx` does: their instances move with the cars, and an `InstancedMesh`'s bounding sphere is computed once.
- Compute the rings' bounding sphere after their matrices are set.

### A8. The first race: a boost and a flight early, with one-line hints

These are tips through `this.tip(key, html, seconds)`, shown once per save. They use new keys, so returning players see the new mechanics. Tips never overlap: each waits until none is showing.

**The queue's rules (critic).** A plain first-come queue would show the first race's hints too late.
- **Why:** with the 0.6 starting bar, a player who boosts when `boost1` says so empties the bar by about 2.5 s. `drift2` then shows from about 4.5 s to 9.5 s, which is when `ramp1` (about 5 s) and `fly1` (about 8 s) are due on Golden Gates.
- **`ramp1` and `fly1` come first.** They replace a showing tip, and the replaced tip goes back to the front of the queue unless it has expired.
- **Queued tips expire** when their moment passes: `ramp1` at the ramp's lip, `gate2` at the gate's lip, `fly1` at the landing, and `boost1` after 10 s.
- **A tip is marked seen only when it shows.** Today `tip()` marks it seen at once, so a tip that expired in the queue would never be shown to that save.
- **The queue is emptied** in `beginRace`, and isn't shown outside race mode (a PLAN guard: every timer cancelled on restart).

| Key | When | Text |
|---|---|---|
| `boost1` | green light + 0.5 s, if `meter ≥ 0.08` | "Hold {nitro key} for <b>nitro</b>" (3.5 s) |
| `ramp1` | 150 m before the race's first ramp | "Ramp ahead: hit it fast and straight, the wing opens itself. Ease off W in the air: it dives" (3.5 s) |
| `fly1` | the player's first launch | "{throttle} <b>dive</b> · {brake} climb · {left}/{right} bank" (2.5 s; the flight law, A4) |
| `drift2` | the bar first runs empty after a boost, after 2 s on the ground | "Hold {handbrake} through corners to <b>drift</b>: drifting fills your nitro" (5 s) |
| `gate2` | 250 m before the first wing gate | "Wing gate ahead: fast and straight to fly the shortcut" (3 s) |

- Delete the old `drift` tip in `beginRace`, the half-wing `boost` tip in `stepRace`, and the `gate` tip in `case 'wingFull'`.
- B sets `race.meter = 0.6` for career race 1, so the boost works at the green light.
  - (After the merge with main.) This bar is the one nitro not filled by drifting, and the whole field gets it at the green. The owner's own bar always started at 0. It stays as the first race's exception until the owner confirms it or drops it (14.10 #6). Dropping it means starting at 0 and showing `boost1` after the first drift.
- **The flight** comes from a kicker 150–600 race m into career race 1, which the city places. On Golden Gates it is at race m 220 (section 11.5). A judge then flies at about 10–15 s.
- `ramp1` also calls `radio.say('rampAhead', …)`. The first launch calls `radio.say('launch', …)`.

### A9. Replays

- `FLAG.BOOST` is set when `boosting || boost > 0`.
- New flags: `FLAG.DIVE = 256` and `FLAG.RING = 512` (on the pick-up frame). The tape is a `Float32Array`, so they fit.
- Replay flames read `FLAG.BOOST`. Ramp flights set `FLAG.GLIDE`, which the director already favours.
- `director.ts` and `tvCams.ts` are Japan's: no new shots.

### A10. The browser check (`scripts/playtest-flight.mjs`, new)

Copy the launch and serve pattern of `scripts/playtest.mjs`, which is Japan's file, without editing it. Headless and muted.
- **On the first career event** (`?test&quality=medium&maxdt=0.5&autopilot=1&event=<id>`): the player boosts before 10 s of race time, and flies (a `launch` event, via `window.__dw`) before 40 s. If the route has no kicker yet, skip the flight check and print a note. (critic) With `--strict`, a missing kicker fails instead. The integrator uses it, because 11.5 requires a kicker in career race 1.
- **Screenshots:** the boost flames, a ramp flight with a ring, and the BOOST panel.
- **Draw calls on Medium** before and after a race starts: no more than 3 above the same build with placements switched off (`?noPlacements`, a test-only flag). (critic) The flag hides the boost flames too, so all three new objects and their shadow-pass calls are counted.

---

## 5. Package B: Career and modes

### B1. Career rules: win to advance (`src/game/careerRules.ts`, new)

This is the only place that knows the career's shape. B leaves `src/game/career.ts` and `tests/career.test.ts` untouched, because Japan edits both. Instead, B adds new functions and switches its own call sites to them (`main.ts`'s `pickDriveEvent` and `nextEvent`, `ui/career.ts`, `ui/title.ts`). The old functions stay, unused by the game, so the old tests keep passing.

```ts
export function careerEvents(): EventDef[]           // CHAMPIONSHIPS' events in order, deduplicated, existing only
export function careerRaces(): EventDef[]            // careerEvents() filtered by isRace (sprints and circuits)
export function careerRaceIndex(id: string): number          // its index in careerRaces(), or -1
export function wonEvent(id: string, p: Progress): boolean
export function careerOpen(id: string, p: Progress, all = false): boolean   // the first career event, or the one before it won
export function careerDrive(p: Progress, all = false): string               // the Drive button: the first open, unwon event
export function careerNext(id: string, p: Progress, all = false): string | null
export function careerLockNote(id: string, p: Progress): string             // "Win Golden Gates to unlock"
export const UNLOCK_ORDER = ['kittiwake', 'petrel', 'cormorant', 'shearwater', 'gannet', 'skua', 'puffin'];
export function carsEarned(p: Progress): string[]            // UNLOCK_ORDER[k] for each won career event k
export function demoOffered(id: string, p: Progress): boolean // losses ≥ 3 and unwon (races, sunset, time attack)
```

The argument order follows `career.ts` (`eventOpen(id, p, all)`, `driveEvent(p, all)`, `nextEvent(id, p, all)`).

**What counts as a win.** This uses the existing `EventRecord`, so nothing new needs merging:
- a race: `position === 1` (the best finish);
- a sunset event: medal ≥ 1 (the sun was beaten);
- a drift or time-attack event: medal ≥ 3 (Gold).

**Losses.** `losses` (on `EventRecord`) counts finishes that weren't wins, but only while the event is unwon.
- (critic) A restart or a quit (`restart()`, `toTitle()`) after 30 s of racing in an unwon career event counts as a loss too. Players who are losing often restart, and would otherwise never reach the demo offer.

**Opening.** The next career event opens only once the one before it is won. `unlockAll` (Settings) still opens everything. The career page shows locked events as "Win {previous} to unlock".
- Drive starts `careerDrive()`.
- A won event can be replayed from the career page.
- On the results, "Next event" is enabled only after a win. Otherwise the button reads "Race again".

**Car unlocks.** `ownedCars` becomes the union of what the save owns and `carsEarned(p)`.
- Apply it in `recordResult`, and once after the save loads. The load and merge come first, before any write (a PLAN guard).
- The results show "New car: Kittiwake" when the union grows.
- New saves own only the starter (`['albatross']`). Existing saves keep what they own.

**What this means for Japan's Kagami Cup:**
- career events 0–4: Golden Gates, Mirror at Dawn, Plum Rain, Diamond Takane, Thousand Lanterns;
- races: Golden Gates is 0, Mirror at Dawn 1, Plum Rain 2, Thousand Lanterns 3 (the hard tier). Diamond Takane is a sunset event, won by beating the sun;
- with Japan alone, 5 cars unlock: kittiwake, petrel, cormorant, shearwater and gannet. Later cities' events unlock the rest.

**Cut:**
- **Upgrades:** remove the Upgrades tab, and force `setup.upgrades` to zeros in `carSetup()`. Tuning stays. `career.ts`'s upgrade functions stay, unused.
- **Credits:** hidden. There's no buy button (cars unlock by winning), the results drop the Credits stat, and the title shows "Wins x / N" (career events won).
- **Ghosts outside time trial:** `prepareRace` loads no ghost or splits unless `race.timeTrial`, and `recordResult` saves ghosts only for time trials.

**Rivals:** exactly 5 per race. `rivalsFor(def)` is appended to `roster.ts`:
- races only; solo events keep none;
- start from `def.rivals`, then pad from `['mags', 'nyx', 'dario', 'celeste', 'rook', 'pia']`, skipping ones already in;
- cut the list to 5.

Use it in `prepareRace`, the demo and the scripts. Rivals keep racing in the player's class (`rivalCar`).

**Wiring in `prepareRace`:**
- `race.careerIndex = careerRaceIndex(eventId)`;
- `race.meter = 0.6` when that index is 0;
- `race.timeTrial` for time trials.

Rival tuning happens in `tuneRival`, every step.

### B2. Career races 1–3: a rubber band that guarantees a podium

In `tuneRival`, when `race.careerIndex` k is 0, 1 or 2 and `!race.demo`:

```ts
BASE = [0.86, 0.89, 0.92]; BAND = [0.10, 0.08, 0.07]
diff = { easy: 0.97, normal: 1, hard: 1.02 }[race.difficulty]
gap = player.progress − r.progress                    // + = the rival is behind
pace = BASE[k] · diff · (1 + clamp(gap / 300, −1, 1) · BAND[k])
tune.boostWill = 1; tune.airWill = 1; tune.fair = true
```

`def.pace` is ignored in career races: B owns the pace.

**The podium guard.** Its state is computed once per step and keyed on `race.time`, because `tuneRival` runs once per rival.
- **keepers:** the 2 rivals furthest along (finished ones first, by finish time; then by progress). Every other rival is *guarded*.
- **pRate:** the player's progress per second, smoothed: `pRate += ((Δprogress / DT) − pRate) · min(1, DT / 1.0)`.
- **afk:** the player has gained less than 10 m in the last 60 s. AFK switches the guard off, so a race can always end.

**Guarded rivals.** The guard applies only when all of these hold: the player hasn't finished, the player isn't AFK, and `toLine < max(700, 0.5 · totalLength)`, where `toLine = totalLength − r.progress`. With `ahead = r.progress − player.progress`:
- **leash:** `lead = 15 + 0.3 · toLine`. If `ahead > lead`, then `pace = min(pace, 0.45)`; else if `ahead > 0`, then `pace = min(pace, 0.75)`.
- **hold:** `tune.hold = ahead > −8`. It stays on while the rival is ahead or alongside, and ends only once the player is 8 m past. The contract brakes the rival to a stop 25 m before the line, ghosted and pulled over.
- **behind:** if `−80 < ahead ≤ −8` and it isn't holding, `tune.speedCap = max(3, pRate · (toLine < 80 ? 0.6 : 0.85))`.

**Three more rules (critic):**
- **No late gate glides for guarded rivals.** A guarded rival gets `airWill = 0` while the next gate ahead lands within 500 m of the line.
  - A glide can't brake. One that lands near the line at up to 75 m/s would carry the rival over it before the player: stopping from 75 m/s takes about 250–300 m even braking hard, plus the 25 m hold gap.
  - Earlier gates stay open to everyone, so rivals still use the wing fully.
  - Measure it the way `race.gateAhead()` does (`race.ts` line 199): for a gate whose lip is still ahead, with `d = t.forward(r.lastIndex, g.land)`, skip it when `totalLength − (r.progress + d · t.ds) < 500`. Cars brake at 10.2–13.2 m/s² (`carDefs.ts`), hence about 250–300 m from 75 m/s.
- **Rewinds reset the guard.** When `race.time` goes backwards, set `pRate` to the player's speed and the AFK mark to the player's progress.
  - Otherwise, a 200 m rewind reads as −24,000 m/s for one step.
  - `pRate` then stays below zero for about 1.6 s, and every rival just behind the player is capped at 3 m/s.
- **A held rival makes room early.**
  - The contract's hold brakes a rival at 4 m/s² in the racing line from about 280 m out (at 45 m/s), but ghosts it and pulls it over only inside 115 m.
  - A player close behind could run into it. That is a brake test, which B4 rules out.
  - So when the player is within 40 m behind a held rival, `fairTraffic` moves that rival's lane to the side away from the player.
  - No contract change is needed: inside B's own files, `tuneRival` can mark held rivals for `fairTraffic`.

**Why the hold is needed.** All three failures below were seen in the calibration and fixed (section 10):
- with pace limits alone, a slow player still finished P4–P6, because rivals crawling at 15 % still crossed first;
- a rival stopped in the road was rear-ended across the line, so the held car is ghosted and pulled over near the line;
- a rival released while level with a crawling player beat them by a nose, so the hold lasts until the player is 8 m past.

**The result:** 90 of 90 calibration runs ended on the podium. The pilot won every time, and an average driver won 13 of 15. Visible holds were rare, except for very slow drivers.

**A weak player gets a podium but doesn't advance:** only P1 opens the next race. After 3 losses, the perfect run is offered (B5).

**Flocking at the gates (added at integration, 8 December).** The band gathers the whole field just in front of a slow player. With one rival per gate and 8 s between rival glides, only one of that bunch glided Golden Gates' Koi Garden, and the player's own glide passed the other four: a pilot at 72 % finished P2 with the field 8–10 s behind, not P3 with three rivals 1.5, 3 and 4.5 s behind. So in races 1–3 (not the demo) `tuneRival` sets `tune.flock`, and a flocking rival lines up for a gate without waiting for the rival before it. With it the same race ends P3, +1.46, +2.96 and +4.46 s, and every rival glides the garden. From race 4 the gates are unchanged (the race-4 fit depends on them).

### B3. Career race 4 on: much harder, no band, fair

For career race number n = k + 1 ≥ 4, and for `careerIndex = −1` outside the demo:

```ts
eff = min(0.935, 0.91 + 0.005 · (n − 4)) · { easy: 0.97, normal: 1, hard: 1.02 }[difficulty] · (careerIndex < 0 ? def.pace ?? 1 : 1)
style' = { ...style, consistency: min(1, consistency + 0.1), line: min(1, line + 0.05) }   // no skill bump (critic): see below
pace = eff / lerp(0.8, 0.975, style'.skill)     // the AI multiplies by lerp(0.8, 0.975, skill) itself
tune = { boostWill: 1, airWill: 1, fair: true, hold: false, speedCap: Infinity }
```

- There is no gap term.
- Apply `style'` once per race: set `r.ai.style` on the first call, with a flag on the tune, or build the racers with it in `prepareRace`.
- (critic) The skill bump the first version had (+0.05) cancelled out. The AI's only use of `skill` is that lerp, and the pace divides by it, so a rival's effective pace is exactly `eff`. The calibration script has the same cancellation, so its numbers stand. Consistency and line still apply.
- (critic) At the band's centre, each rival's effective pace (pace × lerp(0.8, 0.975, skill)) is 3.3–6.0 % above race 3's, not the 7–11 % first written. That comes from the roster's skills of 0.76–0.9, and Mags, the best rival, gains the least. The bigger change for most players is that the band, the leash and the hold are gone.
- Calibrated without boost or flights:
  - at race 4 (0.91), the pilot beats the best rival by about 2.7 %, and an average driver loses by about 3 %;
  - from race 9 (0.935), the pilot's margin is about 1.3 %.
- Re-check this once A is merged (section 7).
- (After the merge with main, with the owner's nitro and flight law.) Every race from race 4 is fitted on its own route (`RACE_PACE`, `scripts/career-sim.ts --fit`): the quickest pace at which the pilot wins all four seeds by 1.5 % or more. Where the average driver wins a seed at that pace, the fit tries half a step quicker. Race 4 (Thousand Lanterns) needed it: at 0.99 the average driver won three seeds by about 2 %, at 0.995 it loses all four by 4.9 % while the pilot wins by 7.1 % or more. Race 3's band centre is race 2's, 0.89: at 0.90 and over, Celeste flies Plum Rain's Koi Garden gate beside an average driver and outruns it to the line in her Shearwater, so the average driver lost race 3 by 0.1–0.3 s. At 0.89 nobody flies the gate with it and it wins by about 14 s; the weak and awful drivers still finish P2 or P3. `tests/careerPace.test.ts` checks that an average driver wins each of races 1–3 and loses race 4, on seeds 7 and 18. Four later races stay easier for an average driver, which wins some of their seeds where the rivals miss a gate: Rainlight Run (2 of 4), Skala Dawn (1), Akropolis Ring (2) and Helios Run (2). Neither half a step nor a step quicker fixes them without the pilot losing.

"Not too hard in a way that someone crashes out" is built as fairness (B4 and the contract's fair contact) plus a pace a strong player can beat.

### B4. Fair play (`fairPlay.ts`)

`fairTraffic(me, player, …)` acts only around the player's car. It uses the traffic loop's frame: `f` is forward and `r` is sideways; `lane` has the same sign as `laneTarget`.
- **The player ahead in its lane** (`0 < f < 22`, `|r| < 2.8`): change lane to `r > 0 ? −3.2 : 3.2` if that lane is on the road (`|lane| ≤ halfW − 2`) and the rival's aggression is above 0.3. Otherwise `vt = min(vt, player.speed + 0.5)`, so it never closes in faster than 0.5 m/s.
- **Alongside** (`|f| < 6`, `|r| < 3.6`): move the lane away until they are 3.0 m apart, and leave `vt` alone.
- **Closing in from further back** (`f > 12`, not yet 3 m clear to the side): `vt = min(vt, player.speed + 0.5 + √(2 · 6 · (f − 12)))`, so it can shed its closing speed by 12 m at 6 m/s². A player braking at up to about 7 m/s² in front of it (for a bend) is left room; one stopping harder right in front of it is brake-testing it. (Added in the merge with main: going round from further back, a rival used to arrive alongside still closing fast.)
- It never slows below its own line speed because the player is behind it: no brake tests.

With the contract's fair contact (the player's mass ×3 and no yaw kick for the player), a rival can't spin the player out.

### B5. After three losses: a skippable perfect run

**The offer.** On the results, when `demoOffered(id, p)`, show a secondary button "Watch a perfect run" and the note "Stuck? Watch a perfect run of this race." Then say `radio.say('demoOffer', …)`.

**`src/game/demo.ts`** (pure TS, Node-testable):

```ts
export const PERFECT: AIStyle = { id: 'perfect', name: 'Perfect run', skill: 1, aggression: 0.5, line: 1, consistency: 1, drift: 0.6 };
export function demoRunner(def, track, rivals, carId, setup, seed): { step(n: number): boolean; race: Race; progress: number };
```

- It builds a `Race` with `demo = true`, the same rivals and cars as the live race, and the player's own car and setup. (critic) Add the racers in the live race's order, so `this.views` and the replay's sounds match them. Set `careerIndex` too, so `tuneRival` knows the race.
- The player's car is driven by `AIDriver(PERFECT)` with pace 1.03 and `useGates = true`, so it uses boost, ramps and the wing like any rival.
- Rivals race as in the live race, but with no band and no hold: races 1–3 at `BASE[k] · diff`, race 4 on at the tier × 0.97. They are fair.
- `Math.random` is seeded (`mulberry32(seed)`) and restored afterwards. (critic) Precisely:
  - Use one generator for the whole run.
  - Install it at the start of every `step(n)`, and put the previous `Math.random` back at its end (`try/finally`).
  - Build the `Race` and add its racers inside that scope too: `addRacer` and `AIDriver` draw random numbers (`race.ts` line 210, `ai.ts` line 30).
  - Why: in the browser the live game calls `Math.random` between chunks (tyre smoke, audio, radio). A generator installed once for the whole run would be drawn on by them, and the run would no longer match the tests.
- (critic) **The shared track.** The demo race uses the live race's `Track`, and `Race` writes `track.kickRaise` every step (`race.ts` lines 827–828) and zeroes it when built. So each `step(n)` swaps in the demo's own copy of `kickRaise`, and swaps the live one back afterwards.
- **Success** is P1, beating the sun, or Gold. If the run fails, it retries once at pace 1.06.

**Playback.** `main.ts` runs `step(600)` per frame behind a "Preparing the perfect run… 42 %" overlay, with input blocked and Esc cancelling.

(critic) Budget each frame by time instead: run steps until about 8 ms have passed.
- A 6-car step took 116 µs here (`critic-steptime.ts`), so `step(600)` would take about 70 ms a frame.
- A whole run of 119 s of racing takes about 1.6 s of CPU, so the overlay finishes in about 3–4 s at a smooth frame rate.
- Drive it from B's own `requestAnimationFrame` callback, which `restart()`, `toTitle()` and `prepareRace()` cancel. Esc while preparing is B's, in `handleActions`.

Then:
- swap `this.race` to the demo race, and enter the replay player with `replayFrom = 'demo'`;
- the replay bar shows "Perfect run · {event} · Esc to skip" (`src/ui/replay.ts`).

**Exit** (Esc, the end, or the bar's back button): restore the live race and `track.kickRaise`, then return to the results. Nothing is recorded or saved.

**Cancel on restart.** `restart()`, `toTitle()` and `prepareRace()` cancel a running preparation (a PLAN guard).

### B6. Time trial

**Title:** a "Time Trial" button opens `src/ui/timeTrial.ts`. It lists every route in `ROUTES` with its area, best time and medal.

**`src/game/timeTrial.ts`** builds an event for each route. `ttEvent(routeId)` spreads the route's first non-sunset event and changes:

| Field | Value |
|---|---|
| `id` | `` `${routeId}-tt` `` (it starts with the city id, as Japan's id rule wants) |
| `name` | "{Route name} Time Trial" |
| `type` | `'timeattack'` |
| `laps` | 2 on circuits, 1 on sprints |
| `rivals` | `[]` |
| `targets` | from `ttTargets` |
| `reward` | 0 |

A route with no event gets no time trial. `registerTimeTrials()` adds the time trials to `EVENT_BY_ID` (a plain record in `events.ts`), but not to `EVENTS` or `CHAMPIONSHIPS`, so the career never lists them. B calls it as the first statement of the `Game` constructor, before `this.save.load()`, so a save clean-up that checks `EVENT_BY_ID` keeps their records (section 12). (critic) After Japan's merge, `EVENT_BY_ID` is built in `src/cities/index.ts`, and `events.ts` re-exports that same object. So registering through `./events` reaches everyone's copy. Checked on Japan's working copy.

**In a time trial,** `prepareRace` uses:
- the car `STARTER_CAR` with `defaultCarSetup()`: default paint, no tuning, no upgrades, whatever is owned or selected;
- the player's sensitivity and assists;
- `race.timeTrial = true`;
- the ghost and best splits from `save.loadGhost(id)`.

**Recording.** A new best saves the ghost (`packGhost`) under the event id. The medal comes from the targets. Time trials have no career effects. Radio: `ttStart` at the green light and `ttBest` on a new best.

**Targets** (Bronze, Silver, Gold, Zenith). `scripts/tt-targets.ts` generates `src/game/ttTargets.ts`:
- the pilot drives the starter car, using boost and flights;
- the targets are `[1.25, 1.125, 1.04, 0.97] × pilotMs`, rounded to 0.5 s (as `scripts/time-events.ts` rounds);
- a route without an entry falls back to `profileMs = 1000 · Σ(ds / max(8, speed[i])) · laps · 1.02`, with the same factors.
  - (critic) Compute the fallback lazily, the first time a time trial's medal is needed, and cache it.
  - It needs a built `Track`: golden-corniche took 87 ms here, and Japan's prototype 58–73 ms a route.
  - So it must never run in `registerTimeTrials()`, at start-up. Every city route that lands before the targets are regenerated would add its build time to the 15-second start.

Re-run the script after A merges, and as cities land.

### B7. Cars: unlocks and trade-offs; the garage

The cars' handling (`carDefs`) is unchanged.

**Traits** (`CAR_TRAITS`; the starter is neutral):

| Car | boostFill | boostThrust | wingLift | wingSteer | Pros | Cons |
|---|---|---|---|---|---|---|
| albatross (starter) | 1 | 0.45 | 1 | 1 | Balanced: no weak spot | |
| kittiwake | 1.3 | 0.40 | 1.25 | 1.3 | Born to fly: long, agile flights | Weak boost |
| petrel | 0.8 | 0.55 | 0.85 | 0.9 | Biggest boost kick | Slow to fill boost; heavy in the air |
| cormorant | 1.4 | 0.50 | 0.8 | 0.85 | Drifts and boosts all day | Drops like a stone; stiff in the air |
| shearwater | 1.0 | 0.50 | 1.1 | 0.85 | Strong boost; long flights | Stiff in the air |
| gannet | 0.85 | 0.45 | 1.05 | 1.2 | Sharp in the air | Slow to fill boost |
| skua | 0.85 | 0.45 | 1.2 | 1.0 | Floats far off ramps | Slow to fill boost |
| puffin | 1.45 | 0.40 | 0.95 | 1.1 | Fills boost fastest; nimble wing | Weak boost |

**The rule (tested):** every car except the starter has at least one trait 10 % or more above neutral and one 10 % or more below. For `boostThrust`, neutral is 0.45. The starter has none; that is what "the most balanced" means here. `wingSteer` above 1 turns harder, but the 6 m gate corridor still holds (A4).

**The garage, Cars tab:**
- The existing Speed, Grip, Braking and Drift bars, plus two more:
  - Boost = `unit(boostFill · boostThrust / 0.45, 0.6, 1.5)`;
  - Wing = `unit((wingLift + wingSteer) / 2, 0.75, 1.3)`.
- Pros in green, cons in amber.
- The note "Rivals race in your car's class".
- Locked cars read "Win {event name} to unlock".
- The tabs are Cars, Tuning and Livery; Upgrades goes.

### B8. Paint and decals (cosmetic)

The existing Livery tab stays and is free: paint, accent, finish, wheels and decals. It has no gameplay effect, and time trials ignore it. It is the first cut if time runs short.

### B9. Steering sensitivity, keyboard and gamepad

Settings → Driving gets two sliders, 0.5–1.5 in steps of 0.05, default 1:
- "Steering sensitivity (keyboard)" (`steerSensitivity`);
- "Steering sensitivity (gamepad)" (`padSteerSensitivity`, new).

Wherever the player's assists are set (`prepareRace` and `settingChanged`; (critic) add `padSteerSensitivity` to `settingChanged`'s case list, next to `steerSensitivity`, or the pad slider won't apply mid-race):

```ts
assists = { tcs, stability, steerSensitivity: s.steerSensitivity,
            steerRate: lerp(0.7, 1.3, s.steerSensitivity − 0.5), padSteerSensitivity: s.padSteerSensitivity }
```

In `input.ts`, the pad curve is `w = clamp(0.6 − 0.5 · (sens − 1), 0.35, 0.85)` and `steer = sign · (w · s² + (1 − w) · s)`, with `input.padSensitivity` taken from settings.

At 1.0, both devices behave exactly as today; a test checks it.

Rename the `wing` action's label to "Boost" everywhere it shows: `ACTION_LABELS`, the pad help "B or RB: Boost", and the title's key help.

### B10. Crowd sound (`src/audio/crowd.ts`)

**Spots** (`setTrack`):
- automatic ones: the start line and the finish line (size 1), every wing gate's lip (0.8) and every ramp (0.7);
- plus `routePlacements(def).crowds`.

**Proximity:** `smoothstep(220, 30, distance to the nearest spot) · size`, capped at 1. `crowd.level` is the loudest proximity this frame. `crowdNear()` in `main.ts` returns it (B owns that body), so a baked `amb_crowd` bed follows the spots.

**Murmur:** synthesised only when `!audio.isBaked('amb_crowd')`. Pink noise (`audio.noise`) through formant band-passes at 500, 1100 and 2400 Hz, slowly modulated, at `level · 0.25`.

**Cheers:**
- formant noise swells (attack 0.25 s, release 2.5 s);
- 2–4 whistles (sine glides at 2.2–3.2 kHz);
- claps (noise clicks at 8–12 Hz) for the start;
- an air horn (two sawtooths at 233 and 311 Hz, 0.6 s) at the finish and at big flights.

Each cheer's level is multiplied by the listener's proximity to where it happens:

| Moment | Level | Baked override |
|---|---|---|
| the green light (`race.state` countdown → racing, seen in `update`) | 0.8 | `sfx_crowd_start` |
| a gate launch (`launch` via gate, any car) | 0.6 | `sfx_crowd_gate` |
| a big flight (`land` with air ≥ 1.8 s or dist ≥ 70 m) | 0.7 | `sfx_crowd_flight` |
| the player's clean landing | 0.5 | none |
| the player finishes P1 | 1.0 | `sfx_crowd_win`, already played by `audio.ts`, so skip the synthesised cheer when it is baked |
| the player finishes P2 or lower | 0.6 | none |

**At most 3 cheers at once** (critic). Five rivals launching and landing would otherwise stack swells and horns. A rival's cheer within 1.5 s of the last one only raises that one's level.

**Resets.** When `update` sees a different `race` object (a restart), stop every cheer. Output goes to `audio.sfxBus`. Nothing plays until audio is unlocked, so sound starts only from a click.

**`scripts/gen-sfx.ts`:** append prompts for `sfx_crowd_start`, `sfx_crowd_gate` and `sfx_crowd_flight` (2–3 s each; a festive outdoor crowd; no music) at the end of its list. Don't call any API.

### B11. Radio and voice lines

**`src/game/radio.ts`:**
1. **Rename `wingFull` to `boostFull`** in place, keeping the ids, with new texts:
   - `tess_wing_1`: "Boost is full. Spend it on a straight."
   - `tess_wing_2`: "Full boost. Save a little for the last straight."
2. **`tess_start_1`** becomes exactly "Sun is dropping fast. Drift to fill your boost, then spend it on the straights." Japan writes the identical text (section 12), so the merge is clean.
3. **`tess_podium_1`** becomes "Podium. Close, but only the win moves us on."
4. **Leave alone:**
   - `tess_glide_2` and `tess_win_2` (Japan rewrites them);
   - every scoped group;
   - the end of `RADIO`.
5. **New plain groups**, inserted after the `finish` group and before `// rivals, keyed by id`:

| Key | Who calls it | id | Line |
|---|---|---|---|
| `gateAhead` | A, 250 m before a gate | `tess_gate_ahead_1` | Wing gate ahead. Fast and straight, and it's yours. |
| `rampAhead` | A, 150 m before a ramp | `tess_ramp_1` | Ramp ahead. Hit it straight, then ease off: throttle dives. |
| `launch` | A, the player's first launch in a race | `tess_launch_1` | Wing out! Throttle dives, brake climbs. |
| `landPerfect` | A | `tess_land_perfect_1` | Perfect landing! Full burst, go! |
| `ring` | A | `tess_ring_1` | Through the ring! |
| `flight_mags` | A, a rival flies within 120 m of the player | `mags_flight_1` | Wings are for show-offs. Watch this. |
| `flight_nyx` | A | `nyx_flight_1` | See you on the other side. |
| `flight_dario` | A | `dario_flight_1` | Magnifico! Did you see that? |
| `flight_celeste` | A | `celeste_flight_1` | Textbook flight. Your move. |
| `careerWin` | B, P1 opens the next race | `tess_career_win_1` | That's the win. The next race is open. |
| `careerRetry` | B, a career race that wasn't P1 | `tess_career_retry_1` | Only the win moves us on. Again, cleaner. |
| `demoOffer` | B | `tess_demo_1` | This one's a puzzle. Want to watch a perfect run? |
| `unlockCar` | B | `tess_unlock_1` | New car in the garage. Different strengths, have a look. |
| `ttStart` | B | `tess_tt_start_1` | Just you, the starter car and the clock. |
| `ttBest` | B | `tess_tt_best_1` | New best. The ghost will remember that one. |

**Speakers:** only tess, mags, nyx, dario and celeste. `scripts/gen-voice.ts` throws for a speaker without a brief, so Rook and Pia stay unvoiced.

**`tests/radio.test.ts`:**
- Line 13 of `PLAIN`: `'wingFull'` becomes `'boostFull'`.
- Insert one line after line 14:

  ```ts
  'gateAhead', 'rampAhead', 'launch', 'landPerfect', 'ring', 'careerWin', 'careerRetry', 'demoOffer', 'unlockCar', 'ttStart', 'ttBest', ...RIVALS.filter((r) => r.voiced).map((r) => `flight_${r.id}`),
  ```

- Before `describe('team radio'`, add:

  ```ts
  /** Retired keys whose route- or city-scoped groups may remain until they're renamed or deleted. */
  const LEGACY = ['wingFull'];
  ```

  The known-key test then accepts `${legacy}_${scope}` too. That keeps the coast's `wingFull_halvard`, and Japan's `wingFull_japan-*` until the rename after merging (section 7), passing.

**`VOICE_LINES.md`** (repo root):
- a table of the new and changed lines, with id, speaker, text, a delivery note and the character count, plus the total (about 1,100 characters);
- the note: "Check the free plan's current character allowance before generating. Generate with the existing `npm run gen:voice` (no keys in the build)."

---

## 6. Tests

All tests are deterministic: they stub `Math.random` with `mulberry32(seed)` and restore it.
- Slow simulations get an explicit timeout.
- The whole suite should stay well under 2 minutes; if a career race is long, use 3 seeds.
- **Every test is route-agnostic.** Physics tests run on a synthetic straight fixture road built on `ROUTES[first id]()`, like `humpRoute` in `tests/contract.test.ts`, with its own `ramps` and `rings`. Career tests use `careerRaces()[k]`. Nothing names a coast or city route, so the tests survive the coast's deletion and every new city.

**Package A**
- **`tests/placements.test.ts`:**
  - on the fixture, `rampAt` is 0 off a kicker, `h · t²` on it with the right slope sign, and 0 past the lip;
  - `ground()` reports `surface: 'ramp'` on it;
  - the cache gives the same answers as a brute-force scan.
- **`tests/boost.test.ts`:**
  - a car held in a drift fills at 0.2/s × boostFill (±10 %), and nothing else fills it (air, near miss, slipstream);
  - burn is 0.4/s; a boost can't start below 0.1, and only on the ground;
  - top speed on a long straight is +13 % ± 3 % while boosting;
  - rewind restores the bar;
  - `boostOn`, `boostOff` and `boostFull` fire once per edge.
- **`tests/flight.test.ts`**, on the fixture's kicker and crest, and on a fixture with a gate:
  - at 30 m/s: wing out, at least 50 m flown, landing on asphalt within 3.0 s;
  - (critic) at 45 and 70 m/s, and at 90 m/s while boosting, a kicker flight:
    - lands on asphalt by t 1.1 and within 3.0 s, and is never rescued;
    - stays within 12 m of the road;
    - leaves the lip no slower than it reached it.

    These fail with today's glide lift law (A3).
  - at 18 m/s: a hop, no wing;
  - full steer moves the landing at least 3 m to that side, and stays inside the corridor;
  - a gate glide at full steer stays within 6 m of the line;
  - a ramp dive lands at least 15 m sooner;
  - a gate dive never goes more than 6 m below the line or within 3 m of the ground, and lands at the gate's landing;
  - a dive before t 0.35 on a gate is ignored;
  - (critic) a gate dive reaches the gate's landing sooner, in time, than the same glide without one;
  - (critic) a car at 95 m/s glides the fixture's gate and lands without a rescue;
  - a perfect landing gives 2.0 s of burst, a clean one 1.5 s;
  - a ring adds +3 m/s and 300 points, once;
  - the caps hold: at most 3.0 s and 12 m; dives and rings never take the speed past max(75, the lift-off speed) (critic);
  - rewinding mid-flight restores the runtime line;
  - a second race on the same track doesn't disturb the first race's lines.
- **`tests/rivalSpectacle.test.ts`:** the targets in A6.
- **`tests/hold.test.ts`** (the contract's behaviour). (critic) Mock `tuneRival` to set the tune under test, because the stub turns the hold off every step:
  - a held rival stands 25 ± 3 m short of the line until released, and never respawns;
  - it is ghosted inside 115 m;
  - `speedCap` limits it;
  - fair contact leaves the player's yaw rate unchanged.

**Package B**
- **`tests/careerRules.test.ts`:**
  - `careerEvents()` follows the championships;
  - only P1 opens the next race; sunset events open with any medal, drift and time attack with Gold;
  - losses count while unwon, and stop once won;
  - `carsEarned` follows `UNLOCK_ORDER`, and the union keeps what a save owns;
  - Drive picks the first open, unwon event, and `unlockAll` opens everything;
  - `losses` merges by the larger count;
  - a new save owns only the starter;
  - `rivalsFor` gives 5 rivals for races and none for solo events.
- **`tests/rubberBand.test.ts`** (slow, about 60–90 s): a port of `calibration-podium-guard.ts` on `careerRaces()[0..2]`.
  - (critic) Port the guard's rules into `tuneRival`, and run the real `Race`, so the contract's hold, cap and pull-over do the work. The script overrides `ai.update` with its own brake (at cap < 2, against the contract's < 1) and has no pull-over. So its 90 of 90 is a guide, not the proof.
  - (critic) A player following 10 m behind a guarded rival as its hold starts: no impact above 4 m/s.
  - (critic) Guarded rivals glide no gate that lands within 500 m of the line.
  - (critic) After a 5 s rewind, no rival behind the player is capped below 10 m/s.
  - the weak, awful and awful × 0.8 drivers finish P3 or better in every seed;
  - the pilot wins every run, and the average driver wins at least 4 of 5;
  - with the player AFK from 60 s, every rival finishes within 5 simulated minutes.
- **`tests/careerPace.test.ts`**, on `careerRaces()[0]` with `careerIndex` forced to 3:
  - the pilot (drift 0) wins;
  - the best rival is within 1–6 % of the pilot's time;
  - the average driver doesn't win.

  Also: race 4's effective pace is at least 5 % above race 3's at the band's centre, and easy < normal < hard. (critic) Make that "at least 3 %, for every rival in the roster": the formula gives 3.3–6.0 % (B3), so 5 % would fail for Mags, Celeste and Nyx.
- **`tests/fairPlay.test.ts`:**
  - in 30 seeded close-following set-ups, a fair rival behind the player causes no impact above 4 m/s;
  - a rival alongside keeps at least 2.5 m;
  - with `fair` off, nothing changes.
  - (After the merge with main.) The set-ups are on New York's Rainlight Run, on straights with no flight (ramp, wing gate or crest) and no finish line in the next 500 m. Japan's hump bridge floats a car from 38 m/s, so Thousand Gates has none left. Also: a rival closing fast on a player who brakes for a bend (5.7 or 7 m/s²) causes no impact above 4 m/s and keeps 2.4 m.
- **`tests/demo.test.ts`:**
  - the demo succeeds with 0 respawns on each of `careerEvents()`' first 4 events that can offer it;
  - the same seed gives the same result;
  - the save is untouched;
  - `step()` in chunks equals one long run. (critic) That holds even with `Math.random` called between the chunks, and the live `track.kickRaise` is the same before and after each chunk.
- **`tests/timeTrial.test.ts`:**
  - every route that has an event has a `-tt` event;
  - the starter car with the default setup, whatever is owned or selected;
  - no rivals;
  - ghosts only for time trials;
  - medals from targets, with the fallback when a route has none.
- **`tests/carTraits.test.ts`:** the trade-off rule in B7; every car in `CARS` covered, with pros and cons.
- **`tests/steering.test.ts`:** at 1, exactly today's keyboard rate and pad curve; higher sensitivity steers more, at both ends of the range.
- **`tests/crowd.test.ts`:** automatic spots plus `def.crowds`, the falloff, each event's cheer level, and a null audio context never throws.
- **`tests/voiceLines.test.ts`:** every key in B11 has lines, every speaker has a brief, ids are unique, and `VOICE_LINES.md` lists every new or changed id.

**Browser checks** (headless, muted):
- A's `scripts/playtest-flight.mjs` (A10).
- B's `scripts/playtest-career.mjs`:
  - Drive starts career event 0;
  - after a forced loss, "Next event" is unavailable;
  - after three losses, the demo button runs, and Esc returns to the results;
  - the Time Trial page starts the first route's `-tt` event in the albatross, with a ghost after one run;
  - the Settings sliders save.

---

## 7. Merging and integration

**The city base** (ORCHESTRATION.md's refined gate), on `claude/cool-knuth-tk6bhd`:
1. merge `feat/japan`;
2. merge the contract commit itself: `git log --format=%H --grep='^Shared gameplay contract' a4c2848..feat/gp-spectacle | tail -1`. It is the exact commit, not a re-applied patch. If Japan has already merged it, this step does nothing;
3. add the docs commit.

**Integration, later:**
1. `feat/japan` again, as far as it has got.
2. `feat/gp-spectacle`.
3. `feat/gp-career`.
4. The city branches, in any order: they add folders and registry lines, and don't touch gameplay files.

Every branch holds the same contract commit, so git sees it as already merged.

**Conflicts to expect:**
- In theory, none between A and B: they touch disjoint files and functions (section 3).
- With Japan, the overlap table's files merge cleanly if both sides keep to the line rules there. Any leftover conflict is a few lines; resolve it by keeping both sides' intent.

**After merging, in this order:**
1. **Radio.** Rename Japan's `wingFull_japan-gates` and `wingFull_japan-lake` to `gateAhead_japan-*`, with "Wing is full." gone from their text. Then empty `LEGACY` in `tests/radio.test.ts` once no `wingFull_*` group remains.
2. **`DEV`.** Make sure `DEV` names only routes that exist. Japan's step 7 deletes `corniche`, and the contract test fails until it does.
3. **Career calibration.** Re-run `scripts/career-sim.ts`, which reports placings in races 1–3 and the race-4 margins with boost and flights on. Adjust the 0.91 base if the pilot's race-4 margin falls outside 2–4 %.
   - (critic) First switch the player proxies in `career-sim.ts`, `rubberBand.test.ts` and `careerPace.test.ts` to drift (drift 0.5, `driftEnabled` on).
   - Only drifting fills the boost. So once A is in, a drift-0 pilot never boosts while every rival does, and "the pilot wins" would fail for the wrong reason.
   - B writes the proxies with a drift parameter now, set to 0 until A merges. Re-check every threshold in those tests after the switch.
4. **Time-trial targets.** Re-run `scripts/tt-targets.ts`, and again as each city lands.
5. **Full checks:** `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build` (the size checks), `node scripts/playtest.mjs`, `node scripts/playtest-flight.mjs --strict` (critic: a missing kicker in career race 1 fails) and `node scripts/playtest-career.mjs`.
6. **Near the end, on real integrated graphics:** check 60 fps on Medium during a race with all 6 cars boosting and flying.
   - The owner's 8 GB M1 laptop is the right machine for this, as a check only. The game picks Medium for an M1 (`guessFromGpu`).
   - No build runs on it: the owner declined that, and the cloud worktrees build and test everything.
   - Headless swiftshader can't measure real fps.

---

## 8. Rules for the build agents (copy into your work)

**Commands** (from your worktree):

```bash
npm run typecheck
npx vitest run
npm run check:world
npm run build            # includes the size checks
node scripts/playtest.mjs [--quick] [--out <dir>]
npx tsx scripts/ramp-spots.ts [routeId ...]
```

- **Test URL:** `?test&quality=medium&maxdt=0.5&autopilot=1&event=<id>`. `window.__dw` is the Game, and the Drive button is `.btn-drive`.
- `node_modules` is a symlink. Never run `npm install`.

**Browsers:**
- Only headless Playwright, through `require('playwright')`, muted, with `--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.
- Never open the user's Chrome, never play sound, and no pop-ups.
- Serve with `npx vite preview` or `vite dev` on a free port with `--strictPort`. Kill every server you started.
- A foreground `sleep N; cmd` is blocked; use until-loops.

**Hard rules:**
- No network calls or AI APIs at run time, and no API keys anywhere.
- The first playable frame is under 40 MB, and the whole build under 150 MB.
- 60 fps on Medium on integrated graphics, so no careless draw calls (A: at most 3 extra).
- Desktop keyboard and mouse; a gamepad is optional.
- Original IP only.

**Commits:**
- Small, with plain-language subjects.
- Each message ends with exactly the two attribution lines your brief gives: `Co-Authored-By: …` and `Claude-Session: …`. (critic) They aren't copied here, because this file goes into the repo as `docs/GAMEPLAY.md`, and docs carry no model names.
- No model names in code, commit text or docs, apart from those two required lines.
- Do not push.
- `CHANGELOG.md` entries go only under your own subsection of "## 7 December 2026", in plain player language.

**PLAN guards**, and how this design meets each:

| Guard | How |
|---|---|
| `check:world` | Nothing within 4 m of the drivable area; glide lanes are now 12.6 m. |
| Capped glides with landing prediction | A3 and A4. |
| Generous triggers | A crest launches anywhere in a 45 m window; a ring picks up within 4.5 m, ±2 m along. |
| The save loaded and merged before the first write | B1's unlock union runs after loading. |
| Every timer cancelled on restart | Tips, the demo runner and crowd cheers. |
| Input blocked while a menu is open | The time-trial page and the demo overlay. |

**Also:**
- Scratch space: `docs/gameplay/`.
- Don't edit city-owned files (section 3).
- Use the coast routes only for testing: at most one test placement per mechanic, all in `DEV`, and no route names in tests or scripts.

---

## 9. Cut order (if time runs short)

From PLAN first, then this design's own fallbacks:
1. Paint and decals: leave the Livery tab as it is today.
2. The demo run (B5): hide the button. The losses count stays.
3. Crowd cheers (B10): keep the murmur, then drop that too.
4. Then: rings (keep the kickers), the ramp dive (keep steering), then the boost camera and sound polish.

Never cut boost, free gates, kickers and crests, win-to-advance, the race 1–3 guarantee, a fair race 4 on, time trial in the starter car, or steering sensitivity.

---

## 10. Calibration evidence

### 10.1 Method

- Headless simulations of today's code, using `Race` and `AIDriver` at 120 Hz, seeded.
- The "player" is an AI proxy:

  | Proxy | Driving |
  |---|---|
  | pilot | `PILOT` with drift 0 |
  | avg | skill .55, line .8, consistency .85 |
  | weak | skill .25, line .6, consistency .7 |
  | awful | skill 0, line .3, consistency .4 |
  | awful × 0.8, awful × 0.6 | the awful proxy, held to 80 % and 60 % of its target speed |

- The player drives the car `playerCar` picks for the event's classes, and rivals are padded to 5.
- There is no boost or flight yet, so these numbers are relative. Re-check them after A merges (section 7).

### 10.2 Races 1–3

Golden-corniche, dawn-patrol and harbour-wall, 5 seeds each, with the final guard (`calibration-podium-guard.ts`):

| Driver | Race 1 | Race 2 | Race 3 |
|---|---|---|---|
| pilot | P1 ×5 | P1 ×5 | P1 ×5 |
| avg | P1 ×5 | P1 ×5 | P1 ×3, P2 ×2 |
| weak | P3 ×4, P2 ×1 | P3 ×5 | P3 ×5 |
| awful | P3 ×5 | P3 ×5 | P3 ×5 |
| awful × 0.8 | P3 ×5 | P3 ×5 | P3 ×5 |
| awful × 0.6 | P3 ×5 | P3 ×5 | P3 ×5 |

- With the player AFK from 60 s, the race ended normally, with the player last.
- (critic) The script's hold is not the contract's.
  - The script wraps `ai.update`: over the cap it lifts off and brakes by `(speed − cap) · 0.15`, and it stands the car at cap < 2. It ghosts the car near the line, but has no pull-over.
  - The contract caps the AI's target speed, stands the car at cap < 1, and pulls it over.
  - So these numbers guide the tuning, and B's port test through the real `Race` is the proof (section 6).
- **Earlier variants that failed:**
  - a guard on pace only: the awful driver finished P4–P6;
  - a hold that braked from 25 m out: the rival slid over the line;
  - a held car in the racing line: rear-ended across the line;
  - a release when level: lost by 0.05 s.

### 10.3 The race-4 tier

Golden-corniche, seed 7 (`calibration-race4.ts`):

| eff | Pilot | Best rival | Pilot's margin | Avg driver |
|---|---|---|---|---|
| 0.91 | 104.6 s | 107.4 s | 2.7 % | 110.8 s, P6 |
| 0.92 | 104.0 s | 106.5 s | 2.4 % | 110.1 s, P6 |
| 0.935 | 104.0 s | 105.4 s | 1.3 % | 109.6 s, P6 |

For comparison, today's race-3 rivals at pace 0.92 had their best at 109.9 s, against the pilot's 103.9 s.

### 10.4 The contract's effect on check-world

The glide lane went from 4.6 to 8.6 m. Items removed per density (0.45 / 0.75 / 1.00):

| Route | Removed |
|---|---|
| corniche | 8 / 11 / 16 (of 17,811 at 1.00) |
| greywater | 4 / 7 / 10 |
| gull | 2 / 3 / 7 |
| halvard | 1 / 4 / 4 |
| porto | none |
| japan-gates (Japan's work at about 22:40 UTC) | 5 / 7 / 10 (of 20,315 at 1.00) |
| japan-lake (same) | none |

- **Scenery gaps:** the closest scenery gaps are unchanged, at 4.50–4.73 m against the 4 m needed.
- **Porto's props:** their closest gap to a glide lane fell from 6.36 m to 4.54 m. That still passes.
- **Japan's props:** they pass unchanged (277 on japan-gates, 175 on japan-lake). Japan's arch posts already clear 12.6 m from every glide line, checked by tightening the post rule on a scratch copy (section 12, row 1.9 c).
- **Draw calls:** unchanged, since scenery is instanced.

### 10.5 Crests: physics against the rule

A car leaves the ground when v²κ > g, so it lifts off at about √(9.81/κ). Albatross runs over synthetic humps, with no wing:

| Hump | Predicted lift-off | First air | Air time at 44 / 50 / 60 m/s | Rule |
|---|---|---|---|---|
| 3.5 m over 35 m | 36.6 m/s | 38 m/s (0.45 s) | 0.92 / 1.12 / 1.36 s | passes |
| 3.5 m over 25 m | 32.8 m/s | 35 m/s (0.58 s) | 1.04 / 1.22 / 1.46 s | passes |
| 2.5 m over 35 m | 43.3 m/s | 44 m/s (0.31 s) | 0.31 / 0.72 / 0.98 s | passes |
| 5 m over 40 m | 31.9 m/s | 35 m/s (0.83 s) | 1.39 / 1.58 / 1.92 s | passes |
| 1.5 m over 35 m | | | | fails (contract test) |

The simulator agrees with the prediction within about 2 m/s. Lift-off happens from 12 m before the top to 4 m past it, inside the 25/20 m window.

### 10.6 Car bars today

`carStats`: speed, grip, braking, drift, and top speed in km/h.

| Car | Speed | Grip | Braking | Drift | Top speed |
|---|---|---|---|---|---|
| puffin | .12 | .25 | .30 | .64 | 211 |
| kittiwake | .09 | .25 | .36 | .79 | 206 |
| shearwater | .27 | .35 | .40 | .43 | 270 |
| cormorant | .27 | .20 | .24 | .86 | 265 |
| gannet | .50 | .50 | .60 | .36 | 295 |
| skua | .55 | .55 | .76 | .29 | 283 |
| albatross | .69 | .65 | .80 | .43 | 320 |
| petrel | .56 | .70 | .84 | .21 | 342 |

Rivals race in the player's class, so the trade-offs come from the traits in B7, not from these bars.

---

## 11. Placing ramps, rings and crowds (for Japan and every city)

### 11.1 The data

Put `ramps`, `rings` and `crowds` on your `RouteDef`. Positions are road metres (`Track.sAt`), like `driftZones`. The types, defaults and rules are in `src/world/placements.ts` (section 2.3). The contract test checks every route, so a bad placement fails `npx vitest run`.

### 11.2 The tools

- `npx tsx scripts/ramp-spots.ts <routeId>` prints the runs of road metres where a default kicker's lip passes every rule, and any problem with the route's current ramps and rings.
- `validateRamps(track, candidate)` checks a candidate list; `validateRings(track)` checks the route's rings.
- `nominalFlight(track, ramp)` and `resolveRings(track)` give the world positions, for screenshots and dressing.
- `rampFlightZones(def)` gives where flights can be: road metres, the whole road wide, up to 12 m above it. On a circuit, `to` can pass the lap: wrap it.

### 11.3 The rules, in plain words

- **How many:** 1–2 ramps per route (3 at most), and 0–4 rings per route ("a few"), at most 3 on one flight.
- **Kickers** go on near-straight road (0.25 rad of turn at most, from the lip to 105 m past it), at least 8 m wide where cars land.
  - Place them at least 150 race m after the start and 250 m before the finish.
  - Keep them 60 m from any wing gate and out of drift zones.
  - No corner may follow within 110 m that would make a car brake in the air.
- **Crests** are humps the road itself makes: a hump bridge, a hilltop. One counts only if it throws a car arriving at the expected speed, so its lift-off speed must be at most min(45, expected − 8) m/s, and its top must stand 0.3 m above the road 20 m either side. A low bump is just a bump: list no ramp for it.
- **Rings** sit on a flight: a gate's glide (`gate`, `t`), a ramp's flight (`ramp`, `t`), by the road inside a ramp's flight (`s`), or at a world point. They go 0.15–0.85 along the line, within the lean a player can reach, and within 4 m above or below it.
- **Crowds:** start, finish, gate and ramp spots are automatic. Add `crowds: [{ s, side, size }]` or `{ x, z, size }` for set pieces: a stand, a plaza, a market.

**Pick a believable kicker style for the place:**
- `'planks'`: wooden festival planks (Japan);
- `'plate'`: a steel plate (New York, the bay city);
- `'stone'`: Rome, Greece, Madrid;
- `'earth'`: an earth slope (Amazon, Wild West, Everest).

### 11.4 Overhead things near flights (the city's own check)

Arches, lantern strings, banners, bridges over the road and tunnel portals:
- keep out of every `rampFlightZones` span, or have their underside at least road + 16 m there (the zone's 12 m top, plus 4 m). `check:world` reads an arch's `clear` for its underside; a curved arch whose posts stand well beyond the asphalt (Rome's aqueduct) gives its underside over the asphalt as `arch.overRoad`;
- for gate glides, keep posts `GLIDE_HALF_WIDTH + SCENERY_CLEARANCE` (12.6 m) from the line, and lintels at least 4 m above it.

Landmarks over 10 m tall keep 20 m from glide lines and from flight zones.

### 11.5 Career race 1 needs a kicker 150–600 m after the start

That way a judge flies within 40 s. A flight at about race m 200–300 comes at about 10–15 s.

### 11.6 Japan's live routes

These are measured on the Japan worktree's routes as of about 22:00 UTC on 7 December, with the contract applied on a scratch copy. Re-run `scripts/ramp-spots.ts japan-gates japan-lake` after any land or route edit.

| | japan-gates (Thousand Gates) | japan-lake (Mirror Lake) |
|---|---|---|
| Kind | sprint; race m = road s − 36 | circuit; lap m = road s |
| Length | 2,952 m race | 2,767 m lap |
| Kicker lip spots (race m) | 150–298; 1,376–1,438; 2,130–2,702 | 150–272; 1,092–1,215; 1,501–1,907; 2,185–2,431 |
| Hump bridge top (road s) | 2,638 | 1,767 |

**The hump bridge** (shared by both routes) at each crest height:

| `HUMP_CREST` | Lift-off | Steepest grade | As a crest |
|---|---|---|---|
| 4.2 (today) | about 51 m/s; the top only about 0.6 m above the road 20 m either side | | fails: list no ramp; it is a bump |
| 5.0 | 42 m/s | 6.9 % | passes |
| 5.5 (recommended) | 38 m/s | 8.3 % | passes |
| 6.0 | 35 m/s | 9.7 % | passes |
| 6.5 | | 11.1 % | over Japan's 10 % limit |

**Suggested placements.** They pass every rule with `HUMP_CREST` 5.5 (and with 6.0):

```ts
// japan-gates
ramps: [{ s: 256, kind: 'kicker', style: 'planks' },   // Lantern Street, race m 220: career race 1's early flight
        { s: 2638, kind: 'crest' }],                    // the hump bridge (use the real top after any land edit)
rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.4 }, { gate: 0, t: 0.6 }, { ramp: 1, t: 0.5 }],
// flight zones: road s 241–361 and 2,598–2,763

// japan-lake
ramps: [{ s: 1767, kind: 'crest' }],
rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }],
// flight zone: road s 1,727–1,892
```

Ring centres on japan-gates (x, y, z):

| Ring | Centre |
|---|---|
| Lantern Street | (−529, 21.6, −44) |
| the garden at t 0.4 | (−46, 35.1, 87) |
| the garden at t 0.6 | (−44, 32.4, 48) |
| the hump | (−40, 12.3, −615) |

**Lantern Street on japan-gates:**

| Road s | (x, z) | Note |
|---|---|---|
| 0 | (−530, −335) | road start, y 4.1 |
| 36 | (−530, −299) | the start line |
| 60 | (−530, −275) | the first lantern string |
| 235 | (−530, −99) | the last string before the flight zone |
| 241 | (−530, −93) | the flight zone starts |
| 256 | (−530, −79) | the kicker's lip: y 11.0, half-width 6.3 |
| 361 | (−525, 27) | the flight zone ends |
| 390 | (−522, 55) | the end of the street |

With 25 m spacing from s 60, the strings at s 260, 285, 310, 335 and 360 fall inside the zone. Drop them, or hang them at road + 16 m or higher.

### 11.7 For the nine cities

Do these in the recipe's steps (DESIGN.md 1.11):
- after the routes are built, run `scripts/ramp-spots.ts` and choose 1–2 ramps per route, plus 2–4 rings;
- give the city's first race a kicker 150–600 m in;
- keep overhead dressing out of the flight zones;
- give every career race 5 rivals (or let `rivalsFor` pad the list);
- prefer events open to all car classes: rivals race in the player's class, and cars unlock as trade-offs.

---

## 12. Reconciling with the Japan design (DESIGN.md)

| DESIGN.md section | What changes, and who does it |
|---|---|
| 1.4, `src/game/career.ts` | B doesn't edit it (B1), so Japan's `CHAMPION_BONUS` and `RETIRED_EVENTS` changes merge cleanly. |
| 1.4, `src/game/radio.ts` | Japan: write `tess_start_1` as exactly "Sun is dropping fast. Drift to fill your boost, then spend it on the straights." (B writes the same). `tess_glide_2` and `tess_win_2` as designed; B leaves them. |
| 1.4, `src/core/save.ts` | Japan's `normalize` (step 7) keeps the time trials' records, whose ids are `` `${routeId}-tt` ``. The simplest way is to test ids against `EVENT_BY_ID`: B registers the time trials there before the save loads (B6). Any ghost clean-up also keeps `driftwing-gp:ghost:<routeId>-tt@<LAYOUT>`. Time trials aren't in `EVENTS`, and their ghosts are the only ones left. B keeps owned cars (a union) and doesn't reset the career. |
| 1.4, `src/main.ts`, `camera.ts`, `audio.ts`, `title.ts` | A and B keep off Japan's lines (section 3). |
| 1.4, `src/game/world.ts` | A doesn't edit it: the ramps-and-rings view lives in `main.ts`'s `loadRoute`. |
| 1.7, replays | Ramp flights set `FLAG.GLIDE`, so the glide set piece and the director treat them as glides. A adds no shots. |
| 1.9 a | Glide clearance becomes 12.6 m automatically (`GLIDE_HALF_WIDTH` 8.6 + 4). On Japan's work at about 22:40 UTC that removes 5 / 7 / 10 scenery items on japan-gates and none on japan-lake, and check-world still passes. Take a new baseline after merging the contract (section 10.4). |
| 1.9 b | The under-glide allowance (10 m below the line) still holds: gate dives go at most 6 m below the line, and stay 3 m above the ground or water. |
| 1.9 c | Arch posts keep `GLIDE_HALF_WIDTH + SCENERY_CLEARANCE` (12.6 m) from any glide line, not the literal 8.6 in the working copy's `check-world.ts` (line 118: `if (fly < 8.6)`). With the 6 m lean, a wingtip can reach 8.6 m from the line. Japan's current arches already pass at 12.6 m, so the change costs nothing today. The beam rule (line 131) widens by itself. Lintels stay at least 4 m above glide lines, and at road + 16 m or higher over ramp flight zones. |
| 1.9 e | "Ramp flights" means `rampFlightZones(def)`. |
| 1.10, tests | The contract test already checks every route's ramps and rings. `cities.test.ts` needs nothing more. |
| 1.11, the recipe | Add: run `scripts/ramp-spots.ts`, place ramps and rings, keep overhead dressing out of flight zones (section 11.7). |
| 2.3, Lantern Street | Split the `lanterns` run around road s 241–361, or raise those strings to road + 16 m (11.6). The kicker at s 256 is career race 1's early flight. |
| 2.5, the signature moment | Add at about 0:10: a festival-plank kicker throws the car about 60–70 m down Lantern Street, through a ring. The 1:08 hump becomes a real flight of about 1 s with the wing out (at `HUMP_CREST` 5.5). |
| 2.6, the hump bridge | `ramps: [{ s: <top>, kind: 'crest' }]` is valid only at `HUMP_CREST` 5.0–6.0; 5.5 is recommended. At today's 4.2 it fails the crest rule, so list no ramp: it is a bump. Re-check the 10 % grade limit and `japan.test.ts`'s ranges after raising it. The fallback "lower the crest to 4.0 m" stays as designed, with no ramp listed. |
| 2.6, rings | Use the sets in 11.6: 4 on japan-gates and 2 on japan-lake. (critic) The design's 3 on the garden plus 2 on the hump make 5 on japan-gates, one over the cap of 4 per route. japan-lake's 2 on the hump plus 1 on the inlet would fit. |
| 2.6, "diving early must respawn at the gate's landing" | Met: gate dives never land early, and touching water or off-road ground in a gate flight rescues the car to the landing (A4). |
| 3, career | Progression belongs to B (B1). Golden Gates → Mirror at Dawn → Plum Rain → Diamond Takane (beat the sun) → Thousand Lanterns. Race indexes 0, 1, 2 get the band and Thousand Lanterns the tier. Each event's `pace` is overridden in career races. |
| 3, blurb and radio | Japan, in `src/cities/japan/`, in each case changing only "charge your wing" or "charge the wing" to "fill your boost":<br>• `events.ts` line 53: "Golden hour at Lake Kagami. Slide through the Bamboo Esses to fill your boost, climb through the Thousand Gates and fly the Koi Garden toward Mount Takane."<br>• `radio.ts` line 10, `tess_jp_gates_start_1`: "Golden hour at Lake Kagami. Slide the Bamboo Esses to fill your boost, then fly the Koi Garden."<br>Keep the keys `wingFull_japan-gates` and `wingFull_japan-lake` (lines 25–26), but drop "Wing is full. " from their text. The integrator renames them to `gateAhead_japan-*` after B merges (section 7). The coast's own "charge the wing" lines go with the coast in step 7. |
| 3, time trial | Ids `japan-gates-tt` (1 lap) and `japan-lake-tt` (2 laps), registered by B. Their targets come from `scripts/tt-targets.ts`, not `time-events`. |
| 4, retiring the coast | Delete `DEV.corniche` in `src/world/placements.ts`. The contract test needs `DEV`'s routes to exist, and the coast grep needs it gone. A's and B's code and tests name no coast route. |
| 5, the step order | After committing the current step, merge the contract commit (`git merge <sha>`, section 2.1; never re-apply the patch), then re-baseline check-world. It merged cleanly with the work as of about 22:40 UTC: typecheck clean, 406 of 406 tests, check-world passing. |

**Japan files the gameplay branches also edit:** see the overlap table in section 3:
- `src/main.ts`, `src/audio/audio.ts`, `src/game/camera.ts` and `src/game/radio.ts`;
- `tests/radio.test.ts`, `src/core/save.ts` and `src/ui/title.ts`;
- `scripts/gen-sfx.ts`, `src/game/roster.ts` and `CHANGELOG.md`;
- `src/world/placements.ts` (Japan deletes `DEV.corniche`).

---

## 13. Interpretations to confirm (for the critic and the owner)

1. **"A clean landing pays boost" against "drifting is the only source".** Built as an automatic burst on landing: 1.5 s (2.0 s if perfect), plus 0.25 s per ring. The bar is untouched. The alternative is to add 0.25 to the bar.
2. **"Not too hard in a way that someone crashes out"** (PLAN: "fair (no crashing out)"). Built as:
   - fair AI: rivals leave room and take the knock;
   - a pace a strong player can beat: the pilot proxy wins by about 2.7 % at race 4, shrinking to about 1.3 % from race 9.
3. **The guaranteed podium uses a hold.** In rare cases with a very slow player, a rival stops, ghosted, at the roadside 25 m before the line until the player passes. It was the only way found to make "guaranteed" true (section 10).
4. **A weak player in races 1–3 gets a podium, but must still win to advance.** After 3 losses, the perfect run is offered.
5. **Gate dives are speed dives.** On a wing gate, diving gains speed and swoops low, but lands at the gate's landing, because under the line are gorges, ponds and water. Ramp dives do land sooner.
   - (critic) **This departs from the owner's words**, "left/right and dive to land sooner". On gates the dive reaches the landing sooner in time, because it is faster (a test now checks that), but at the same place.
   - If the owner wants gate dives to come down sooner as well, the safe version is this. From t 0.6, once the ground under the car is the road within 60 m before the gate's landing sample, a gate dive sinks like a ramp dive and may land there.
   - It must not land on any other stretch of road, which can be the loop the gate skips.
   - It never lands over water or off the road; the safety net in A4 stays.
   - (After the merge with main.) The owner's flight law does this. Over the landing road's last 60 m, from t 0.6, a gate dive comes down onto the road from t 0.84. Anywhere else it climbs back to the line (A4).
6. **The career's shape** (`careerEvents()`) follows the championships in order. With Japan alone, 5 of the 7 unlockable cars unlock; later cities unlock the rest.
7. **The hump bridge's height is the Japan team's call.** 5.5 m makes it a real flight; at 4.2 m it stays a bump with no wing.
   - (After the merge with main.) It is 5.5 m, and it is listed as a crest on both routes, each with a ring halfway along its flight, as 11.6 suggests.
8. **Time trials** run 2 laps on circuits and 1 on sprints, in the starter car with the default paint, with the look of the route's first non-sunset event.
9. **Ramp and ring counts:** at most 3 ramps and 4 rings per route, as the reading of "a few glowing rings".
10. (critic) **"Only 1st place moves you on" for events with no places.** A sunset event moves you on when you beat the sun (any medal). A drift or time-attack event needs Gold (B1).
11. (critic) **Restarting counts as losing.** A restart or a quit after 30 s of an unwon career event counts towards the 3 losses that offer the perfect run (B1).

---

## 14. Critic's notes

7 December 2026, about 23:15 UTC.

**What was read:**
- this design, against the owner's decisions;
- `contract.patch`;
- both worktrees at `a4c2848`;
- Japan's working copy and DESIGN.md;
- ORCHESTRATION.md;
- both calibration scripts.

Three small checks were run, read-only on the repo, as scratch files in `docs/gameplay/`:
- `critic-rampflight.mjs` and `critic-rampflight2.mjs` (`node <file>`): today's glide lift law on A3's ramp lines;
- `critic-steptime.ts` (`npx tsx <file>`, from `/home/user/driftwing-gp`): the cost of one race step.

No code was changed.

### 14.1 Verdict

The design is sound, and A and B can be built in parallel. Every owner decision has a home. One reading departs from the owner's words, gate dives (13 #5), and the owner should confirm it.

**One problem would have broken the first race.** Ramp flights reused the glide's lift law, which can't land them: they would all have been rescued (A3). A judge's first flight would have ended in a teleport. Ramp flights now follow their line directly.

The other fixes are smaller (14.4).

### 14.2 The owner's decisions, checked

| Decision | Verdict |
|---|---|
| Spectacle over realism; handling unchanged | Yes. Nothing changes tyres, grip or engines. The critic also stopped flights from slowing cars as they take off. |
| Boost from drifting only; it replaces the wing charge | Yes (A1). The landing burst is automatic and leaves the bar alone (13 #1). The one exception is career race 1's starting bar of 0.6, for the owner (A8, 14.10 #6). |
| Wing gates and ramps launch for free | Yes (A2, A3). |
| In the air, "left/right and dive to land sooner" | On ramps, yes. On gates, the dive is faster but lands at the same place: for the owner (13 #5). After the merge, the owner's flight law steers by banking, dives on the throttle and climbs on the brake. A gate dive over the landing road's last 60 m now comes down onto it (A4, 13 #5). |
| A clean landing pays boost | Yes, as an automatic burst (13 #1). |
| Ramps "Mix" | Yes: kickers, crests, and up to 4 rings per route. After the merge, Japan's hump bridge is listed as a crest on both routes, with a ring. A contract test finds any road crest that throws cars and isn't listed. It lists three hops for their cities to decide: Bay City's Fogline and Lantern Hill crests, and Venice's first bridge on Laguna. |
| 5 rivals using boost, ramps and the wing fully; no takedowns | Yes (`rivalsFor`, `airWill` 1, A6, B4). There are no takedowns in the code. In races 1–3, guarded rivals now skip a gate that lands within 500 m of the line (critic): the guarantee needs it. After the merge, the F1 handling slides only when flicked, so rivals flick as keenly as 0.85 (A6). From an empty bar, every rival boosts at least twice on each city's career circuit with the most laps. The sprints with no corner to slide through are the exception: nobody fills the bar there, the player included (A6). |
| First race: a boost and a flight early, each with a one-line hint | Yes, once A8's queue rules and A3's flight model are in. Japan must place the kicker at road s 256. |
| Only 1st place advances, in every race | Yes (B1). For events with no places, see 13 #10. |
| Races 1–3: a guaranteed podium, with rubber-banding | Yes (B2). The keepers and the hold make P3 the worst case while the player isn't AFK, and the player must still win to advance. |
| Race 4 on: no rubber band, "significantly harder", nobody crashes out | Yes: no band, a fixed tier, and fair play with fair contact. The tier's jump was overstated (B3, now 3.3–6.0 % per rival). In calibration, an average driver wins races 1–3 and loses race 4 (after the merge: race 3's band eased and race 4 refitted, B3; it still wins some seeds of four later races). |
| 3 losses: a skippable perfect run | Yes (B5). Restarts now count as losses. |
| Cars unlock with trade-offs; paint and decals cosmetic; the balanced starter in time trials | Yes (B1, B7, B8, B6). |
| Time trial with an own-best ghost and medals | Yes (B6). |
| Steering sensitivity, keyboard and gamepad | Yes (B9). |
| Engine and crowd cheers at the start, the finish, gates and big flights; voice lines as text, no API | Yes (B10, B11, `VOICE_LINES.md`). |

### 14.3 Claims checked against the code

**True:**
- Every `main.ts` line number in section 3.
- `race.ts` lines 769 and 801.
- Physics' restore reading `track.gates`.
- `tip()` marking a tip seen at once.
- `betterRecord` rebuilding records from known fields, and `normalize` spreading them.
- `LAYOUT` 2 and the ghost key.
- The pad curve (w = 0.6 today), the `wing` bindings and their label.
- Medium's 2048 shadow map, and an M1 guessed as Medium.
- Burst drive only with throttle, on the ground.
- The contract stub's behaviour.
- Japan's `wingFull_japan-*` lines 25–26.
- Both worktrees clean at `a4c2848`, and none of Japan's uncommitted files among the contract's 15.
- `EVENT_BY_ID` being one shared object after Japan's merge.
- 10.3's runs: golden-corniche already has 5 rivals, and the albatross is what `playerCar` picks there.

**Wrong, now fixed:**
- race 4's jump (7–11 %; really 3.3–6.0 %);
- the skill bump that cancelled out;
- "would pass the cap" (5 rings is over it);
- shadow-casting kickers inside a budget of 3;
- a careerPace threshold the roster can't meet (5 %).

**Not re-run by the critic:**
- typecheck, the test suite and the contract's merges;
- check-world, `ramp-spots.ts` and the calibration numbers;
- 10.5's crest table and 10.6's car bars.

### 14.4 What the critic changed

1. **A3, ramp flights.** They get their own vertical model and no longer use the glide's lift law. Tests at 30–90 m/s.
2. **A3, A4, A5, speed in the air.** No take-off slowdown, and no 30 m/s floor on ramps. Dives and rings cap at max(75, the lift-off speed). Gates keep a cap (75), tested at 95 m/s.
3. **A3, A7, A10, draw calls.** Kickers don't cast shadows, and the budget of 3 includes the shadow pass. The flames get `frustumCulled = false`. `?noPlacements` hides the flames too, and `--strict` fails a missing first-race kicker.
4. **A8, tips.** `ramp1` and `fly1` come first, queued tips expire, a tip is marked seen when it shows, and the queue empties each race.
5. **A1.** Boost pushes through gear changes, and the old `'boost'` event goes.
6. **A6, section 6.** A's rival and hold tests mock `tuneRival`.
7. **Section 3.** Owners for the `main.ts` functions the table missed, and for `tests/rivals.test.ts`.
8. **B1.** Restarts count as losses.
9. **B2.** Guarded rivals skip gates that land within 500 m of the line; a rewind resets the guard; a held rival moves aside for a player close behind.
10. **B3.** The tier's real numbers; no skill bump.
11. **B5, the demo.** One random generator installed per chunk, the demo's own `kickRaise`, time-budgeted preparation, and racers in the live order.
12. **B6.** Fallback medal times are computed lazily, never at start-up.
13. **B9.** `settingChanged` handles the pad slider.
14. **B10.** At most 3 cheers at once.
15. **Section 7.** The player proxies drift once A is in, and the flight check runs with `--strict`.
16. **Sections 2.1 and 8.** No model name is written in this file; take the attribution lines from your brief.
17. **10.2.** The calibration's hold isn't the contract's.
18. **12 and 13.** The rings wording, the owner's words on dives, and 13 #10–11.

### 14.5 Building A and B in parallel

- **Files:** disjoint (section 3), now including every `main.ts` function and `tests/rivals.test.ts`.
- **Where one package changes what the other measures:**
  - After A, rivals drift, boost and fly, which shifts B's calibration (section 7).
  - B's `tuneRival` replaces the stub that A's tests would otherwise lean on, so A mocks it (A6).
- **Run-time sharing:** B's demo shares the live track and `Math.random` (B5).
- **The contract commit:** A makes it and B fast-forwards to it, so the lead and Japan merge one commit.

### 14.6 Are the AI rules achievable?

- **The podium guarantee:** yes.
  - The guard leaves 2 rivals free, and holds the rest 25 m short of the line until the player is 8 m past. So P3 is the worst case.
  - Two holes are closed: a late glide can't brake for the hold, and a rewind made the player look as if driving backwards.
  - AFK turns the guard off on purpose, so a race always ends.
  - It never gives a win: P1 is still needed.
- **Race 4 on:** yes.
  - A fixed tier with no band and no hold: the pilot proxy wins by about 2.7 % (1.3 % from race 9), and an average driver loses.
  - It is fair: rivals give room, take the knock, and never brake-test.
  - These numbers have no boost or flight in them. Re-check them with drifting proxies (section 7).

### 14.7 Performance and the 15-second start

- **Draw calls:** at most 3 more on Medium, shadow pass included (the race baseline is 176).
- **Per step:**
  - `rampAt` is a cached lookup for each wheel.
  - The rivals' boost check scans 120 m of the speed profile. That is cheap, and could be precomputed per sample if it ever shows up in a profile.
- **At start-up:** nothing new, now that B6's fallback times are lazy.
  - Each route builds one kicker mesh, the ring instances, the `rampAt` cache and the crowd spots: all small.
  - A route's `Track` took 87 ms to build here, which is why nothing may build tracks at start-up.
- **The demo:** 116 µs per 6-car step here, about 1.6 s of CPU per run, spread over frames at about 8 ms each.
- **Real fps** needs real graphics: section 7, step 6.

### 14.8 Open risks

- **Gate glides above 70 m/s.** With boost, more cars arrive fast. The lift law flies long lines, but fast arrivals are untested until the new 95 m/s test.
- **The look of ramp flights.** The profile leaves the lip flat (`glideShape` has no slope at 0), while a kicker throws the car up at about 10°. The 0.25 s blend should hide the kink; check A10's screenshots.
- **The suite's length.** `rubberBand` (60–90 s), `careerPace`, `demo` and `rivalSpectacle` are all whole races. Keep each file under about 60 s; vitest runs files in parallel.
- **The hold.** A held rival still stops at the roadside in rare cases (13 #3).

### 14.9 Waiting on Japan

- The kicker at road s 256 on japan-gates, and the lantern strings out of its flight zone (11.6).
- `HUMP_CREST` 5.0–6.0 if the hump bridge is to be a ramp.
- `tess_start_1` word for word as in B11, and the city lines' "charge" wording (section 12).
- One "## 7 December 2026" heading in the CHANGELOG.
- `normalize` keeping the `-tt` records and ghosts.
- Deleting `DEV.corniche` in step 7.

### 14.10 For the owner

1. Gate dives: faster, but not down sooner (13 #5).
2. The landing burst against the bar (13 #1).
3. The roadside hold in races 1–3 (13 #3).
4. What "1st place" means for sunset, drift and time-attack events (13 #10).
5. Restarts counting as losses (13 #11).
6. (After the merge with main.) Career race 1's starting bar of 0.6, the one nitro not filled by drifting (A8).
