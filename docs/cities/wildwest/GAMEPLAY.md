# Sundown Mesas (the Wild West city): gameplay and cinematics

The gameplay and cinematics plan for **Sundown Mesas** (`wildwest`), whose town is Goldspur. It covers the career events, ramps, rings and wing gates, hazards, crowds, the signature moment's cameras, photo mode, the AI, the first 30 seconds and performance by quality level.

**Inputs** (read, not changed):
- `LAYOUT.md`, the source of every coordinate and name here.
- `ATMOSPHERE.md` and `LANDMARKS.md`.
- The gameplay design, `scratchpad/gameplay/GAMEPLAY.md`. Its sections are cited as A1–A10, B1–B11 and §11.
- The game's code in `/home/user/driftwing-gp`, read only.

**Measured, not guessed.** Every ramp, ring, flight zone, camera spot and sun angle in this file was checked against the layout's own `Track`, using the gameplay contract's `validateRamps` and `validateRings`:
- the script is `gp/check-gp.ts`;
- its output is `gp/check-gp-output.txt`;
- the inputs are `gp/proposal.json` and `gp/cams.json`.

Times marked "AI" come from LAYOUT's race clock (2.5) or from the speed profile, and are estimates until `scripts/time-events.ts` runs on the built routes.

**Conventions:**
- +x is east and +z is south, so north is −z. y is up, in metres.
- Bearings are compass bearings.
- "Right" and "left" are as the car drives. Heading west, right is north.
- `s` is road metres on the route (`Track.sAt`).
- On the shared road, sprint s = circuit s + 36, from Main Street to the Rail Run (up to circuit s ~300).
- Proposed changes are numbered:
  - **L** for LAYOUT;
  - **M** for LANDMARKS and ATMOSPHERE;
  - **G** for the engine and the gameplay branch.

  Section 10 lists them all.

---

## 0. In one page

**Five events, one cup** (`wildwest-cup`, "Sundown Cup"). Each has its own light, its own goal and a different way to win:

| # | Event | Type | What makes it |
|---|---|---|---|
| 1 | **Sundown Run** | sprint, 1 lap, dusk | The hero race: four flights in 76 s, racing the Sundown Mail, the Sundown Leap at 60 s, and the sun setting in the Sundown Gap at the line. |
| 2 | **First Light** | circuit, 3 laps, dawn | The opener's mirror image: blue twilight, mist in the gully, and the sun rising inside the Gully Ring on lap 3. |
| 3 | **Prospector's Drift** | drift, sprint route, afternoon | Score, not position: the 520 m double-points Bends, and clean landings to keep the chain. |
| 4 | **Beat the Sundown** | sunset, 3 laps | Against the sun itself, which sits in the Tie-Pile Ring every lap. |
| 5 | **Lantern Night** | circuit, 4 laps, night | The longest race and the finale: amber lamps, the forge, and the church bell on the last lap. |

**Flights:**
- **Sundown Run:** 3 kickers and 1 wing gate. They come at about 14, 30, 60 and 76 s (AI time), with 4 glowing rings.
- **Goldspur Loop:** 2 kickers and 1 gate a lap, at about 14, 24 and 34 s into lap 1, with 3 rings.
- **R0, the Tie-Pile Jump,** is new. It gives the city's first race a flight at about 14 s, as §11.5 asks of career race 1, and both routes share it. Its flight runs level with the Sundown Mail, with the sun inside its ring.

**Hazards.** A fall is possible only at the two **lip gaps**:
- the Sundown Leap's (an 86 m drop to the river);
- the gully gate's (12 m to the sand).

The landing gaps are already solid to cars on the ground, in today's code. G3 asks for an automatic respawn that gives the car a second run at the gate.

**The signature moment.** The car bursts out of Last Chance Tunnel into a 3° sun, launches off the rim, and flies through the Sundown Ring with the sun inside it, level with the locomotive. It lands on the west rim and passes under Sundown Arch on a boost burst. The trailer cut is 8 shots and about 11 s (section 5).

**Biggest risk: AI gate access (G1).** The leap saves 14.3 s, the most of any gate in the game. But today's rules let one rival glide only every 8 s, so a rival who doesn't glide loses the race on that alone. The gameplay owner needs to agree to G1 and G2.

**Performance.** On Medium the city's own draws, gameplay's 3 and one crowd draw come to about 21–29 with their shadow passes. Against the coast baseline B, the sparse desert frees 45–79 scenery draws and the missing coast extras about 14 more, so the city sits about 30–70 draws **under** B. The worst view's triangles are estimated at 430–450k. Low drops or thins the city's extras and the crowds, but keeps every gameplay object (section 9).

---

## 1. Career events

### 1.1 The five events

In career order. The framework's rules (LAYOUT 7) hold:
- ids start with `wildwest-`;
- every race has 5 rivals;
- the sunset event's `deadline` equals `sweep.to`;
- one championship lists exactly these events;
- the first event is a race.

| # | id | Type, route, laps | Sweep (h) | Weather, sunYaw, baseCloud | Rivals | `pace` (Quick Race only) | targets | Reward | A career win needs |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `wildwest-sundown-run` | sprint, `wildwest-sundown`, 1 | 18.55 → 19.15, following the leader | `clear(0.1)`, 0.0816, 0.2 | mags, nyx, dario, celeste, rook | 0.92 | [0, 0, 0, 93500] | 3000 | P1 |
| 2 | `wildwest-first-light` | circuit, `wildwest-goldspur`, 3 | 5.6 → 6.67, following the leader | `DAWN_HAZE`, −0.0905, 0.25 | celeste, mags, pia, dario, nyx | 0.95 | [0, 0, 0, 152500] | 3500 | P1 |
| 3 | `wildwest-prospectors-drift` | drift, `wildwest-sundown`, 1 | 16.6 → 17.4 | `clear(0.15)`, 0.0816, 0.15 | none | (none) | [5000, 10000, 16500, 26500] points | 4000 | Gold (16,500) |
| 4 | `wildwest-beat-the-sundown` | sunset, `wildwest-goldspur`, 3 | 18.6 → 18.97 on time; `deadline` 18.97 | `clear(0.15)`, 0.0816, 0.2 | none | (none) | [180000, 168000, 160000, 153500] | 6000 | beat the sun (bronze, 3:00) |
| 5 | `wildwest-lantern-night` | circuit, `wildwest-goldspur`, 4 | 20.8 → 21.6 | `clear(0.1)`, 0.0816, 0.1 | nyx, rook, mags, celeste, pia | 1 | [0, 0, 0, 202000] | 12000 | P1 |

**Classes and sun.**
- All five events use `classes: ALL`. Rivals race in the player's class (§11.7).
- The weather, yaw and cloud come from ATMOSPHERE 6, and the suns from ATMOSPHERE 5.2.

**Where the targets come from:**
- **Races:** zenith is P1 under the target. The targets are LAYOUT's race clock with the glides:
  - 93.6 s for the sprint;
  - about 53.4 s for a standing lap and 49.5 s for flying laps on the loop, so 3 laps ≈ 152.4 s and 4 ≈ 201.9 s.
- **Beat the Sundown:** bronze is the deadline, LAYOUT's "about 3:00". The sun's clock is `time ÷ targets[0]`, so changing bronze moves the sunset. Zenith sits just above the 2:32 AI pace.
- **Prospector's Drift:** placeholders until the drift pilot's runs set them. They are Solmara's Tarnside Drift [4000, 8000, 13000, 21000] × 1.25, rounded up to 500, for this long run and its 520 m double-points zone.

All four sets are replaced by the timed numbers:

```
GATES=1 npx tsx scripts/time-events.ts wildwest-sundown-run wildwest-first-light wildwest-prospectors-drift wildwest-beat-the-sundown wildwest-lantern-night
```

The drift targets are scaled from the drift pilot's runs, as Tarnside's were.

**The cup:**

```ts
{ id: 'wildwest-cup', name: 'Sundown Cup', classes: ALL, unlock: 0, events: EVENTS.map((e) => e.id),
  blurb: 'Five events round Goldspur, from a hazy dawn in the gully to four laps under the lamps.', bonus: 15000 }
```

`FIRST_EVENT` is `wildwest-sundown-run`.

**Changed from LAYOUT 7 (L11).** Lantern Night (LAYOUT's spare) replaces Noonday Hot Lap as event 5. The reasons:
- **Time Trial already covers Noonday.** B6 gives every route a starter-car time attack, made from its first non-sunset event, so a cup time attack would repeat it.
- **The cup needs a finale.** Japan's cup ends at night, and the lamps, forge and bell need an event to be seen in.
- **The cup keeps four event types**, sprint, circuit, drift and sunset, one more than Japan's.

Noonday Hot Lap and Dust Devil Run (which needs the dust weather, LAYOUT 6.9) stay in LAYOUT as spares, outside `EVENTS`.

### 1.2 Why each event is different

1. **Sundown Run** (the hero sprint):
   - **The sky follows the leader.** The sun is 7.3° up at the grid and drops into the Sundown Gap 3.5 s before the line.
   - **The Sundown Mail pulls out at GO** and races the field. The field passes under its coaches at the Washout Trestle, then flies level with it at the leap.
   - **Four flights:** R0, R1, the leap and R2. The sun sits inside the Tie-Pile Ring and the Sundown Ring (2.4).
   - **Last Chance Tunnel**, at up to 246 km/h, leads straight into the leap.
2. **First Light** (the opener's mirror image):
   - **The same town in reverse light.** Lap 1 is blue twilight with mist in the gully and among Boot Hill's crosses (ATMOSPHERE 7.3), and the lamps are still lit.
   - **The sun rises on lap 2.**
   - **On lap 3 the sun stands inside the Gully Ring** as the leader flies the gate, on top of Lone Chimney Butte, just right of the church steeple. It sits 0.8–1.4° off the ring's centre from 80, 40 and 10 m out.
   - **The moon** is low in the west behind the grid, so R0's flight heads toward it.
   - **The field:** Celeste and Mags, the line specialists, for the loop's 13 corners.
3. **Prospector's Drift** (score, not position):
   - **No rivals.** The sun is 31° to 22° up in the west-south-west, so the red walls of the Bends are in full light.
   - **Points double** through Prospector's Bends (s 1,114–1,634).
   - **A clean landing keeps the chain.** That applies after R1, after the leap and after R2.
   - **The route plays differently here.** R1 lands at about s 1,000, where the braking for the Bends' first corner (s 1,058) begins, and the leap is worth flying for the chain, not for the time.
4. **Beat the Sundown** (the clock is the sun):
   - **The sun runs on time.** It starts 6.6° up and touches the hills west of town at 3:00.
   - **The sun is dead ahead** on every lap's Rail Run, in or beside the Tie-Pile Ring.
   - **The low sun dazzles** each lap at Depot Corner.
   - **No rivals to draft or block:** a gully glide missed costs 9.4 s with nothing to win it back.
5. **Lantern Night** (the night finale):
   - **Four laps by lamplight**, the longest race: about 202 s.
   - **Night dressing** (ATMOSPHERE 9): amber pools on Main Street, the forge's glow, and the church's lanterns, with bats round the lamps.
   - **The Milky Way** sits over the water tower, with a crescent moon low in the west-north-west.
   - **The gully gate is lit.** A new lamp pool on its run-up (L10) and the gate's own lanterns show the way.
   - **The church bell** rings on the last lap at Church Corner (ATMOSPHERE 10.3).
   - **The field:** Nyx and Rook, the two most aggressive rivals, make it a brawl in the dark.

**Who races where.** There are six rivals: four voiced (Mags, Nyx, Dario and Celeste) and two unvoiced (Rook and Pia). Each race takes five and leaves out a different one:

| Race | Left out | Reason |
|---|---|---|
| Sundown Run | Pia | Dario already brings the drifting for the Bends. |
| First Light | Rook | The loop's 13 corners want line drivers. |
| Lantern Night | Dario | The night belongs to the aggressive pair, Nyx and Rook. |

From career race 4 on, every rival's effective pace is the same `eff` (B3), so the roster changes the character of a race (aggression, drift, line), not its difficulty.

### 1.3 Blurbs (player-facing)

1. **Sundown Run:** "Race the evening mail train out of Goldspur, through the Last Chance Mine and off the rim of Sundown Gorge. The sun sets on the dry lake: be there first." (LAYOUT)
2. **First Light:** "Three laps of Goldspur at dawn, with the haze still in the gully. Fly it on the last lap and watch the sun come up over Lone Chimney Butte." (LAYOUT)
3. **Prospector's Drift:** "No rivals and no clock. Chain slides up the wash and through Prospector's Bends, then land the leap clean to keep the chain going." (LAYOUT)
4. **Beat the Sundown:** "Three laps before the sun touches the hills west of town. It won't wait for you." (LAYOUT)
5. **Lantern Night** (new): "Four laps of Goldspur by lamplight. The forge is lit, the church bell rings, and the gully gate's lanterns show you the way."

### 1.4 `cities/wildwest/events.ts` (sketch, in Japan's format)

```ts
// The Sundown Cup: five events round Goldspur, from a hazy dawn in Rattlesnake Gully to four laps
// under the lamps. Each event sweeps the sky from its start hour to its end hour as the race goes
// on; in the Sundown Run the sun sits inside Sundown Arch at the leap and drops into the Sundown Gap
// at the line. Medal targets come from timing the AI driver (scripts/time-events.ts).

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

const clear = (cloud = 0.15): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Haze in the gully and over the flats at dawn, burning off as the sun clears the butte. */
const DAWN_HAZE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.2, fog: 0.45 },
  { t: 0.5, wet: 0, rain: 0, cloud: 0.2, fog: 0.2 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0.05 },
];

const ALL = ['A', 'B', 'C', 'D'];

/** Evening events: the sun dead ahead on the Rail Run, out of the tunnel and inside Sundown Arch. */
const EVENING_YAW = 0.0816;
/** First Light: solved from the gully lip, so the sun stands on Lone Chimney Butte at 6.525 h
 *  (LAYOUT Appendix L). */
const DAWN_YAW = -0.0905;

export const EVENTS: EventDef[] = [
  {
    id: 'wildwest-sundown-run', name: 'Sundown Run', type: 'sprint', route: 'wildwest-sundown', laps: 1,
    sweep: { from: 18.55, to: 19.15, weather: clear(0.1), sunYaw: EVENING_YAW, baseCloud: 0.2 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 0.92,
    targets: [0, 0, 0, 93500], reward: 3000,
    blurb: 'Race the evening mail train out of Goldspur, through the Last Chance Mine and off the rim of Sundown Gorge. The sun sets on the dry lake: be there first.',
  },
  {
    id: 'wildwest-first-light', name: 'First Light', type: 'circuit', route: 'wildwest-goldspur', laps: 3,
    sweep: { from: 5.6, to: 6.67, weather: DAWN_HAZE, sunYaw: DAWN_YAW, baseCloud: 0.25 },
    classes: ALL, rivals: ['celeste', 'mags', 'pia', 'dario', 'nyx'], pace: 0.95,
    targets: [0, 0, 0, 152500], reward: 3500,
    blurb: 'Three laps of Goldspur at dawn, with the haze still in the gully. Fly it on the last lap and watch the sun come up over Lone Chimney Butte.',
  },
  {
    id: 'wildwest-prospectors-drift', name: 'Prospector\'s Drift', type: 'drift', route: 'wildwest-sundown', laps: 1,
    sweep: { from: 16.6, to: 17.4, weather: clear(0.15), sunYaw: EVENING_YAW, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [5000, 10000, 16500, 26500], reward: 4000,
    blurb: 'No rivals and no clock. Chain slides up the wash and through Prospector\'s Bends, then land the leap clean to keep the chain going.',
  },
  {
    id: 'wildwest-beat-the-sundown', name: 'Beat the Sundown', type: 'sunset', route: 'wildwest-goldspur', laps: 3,
    sweep: { from: 18.6, to: 18.97, weather: clear(0.15), sunYaw: EVENING_YAW, baseCloud: 0.2 },
    classes: ALL, rivals: [],
    targets: [180000, 168000, 160000, 153500], reward: 6000,
    deadline: 18.97,
    blurb: 'Three laps before the sun touches the hills west of town. It won\'t wait for you.',
  },
  {
    id: 'wildwest-lantern-night', name: 'Lantern Night', type: 'circuit', route: 'wildwest-goldspur', laps: 4,
    sweep: { from: 20.8, to: 21.6, weather: clear(0.1), sunYaw: EVENING_YAW, baseCloud: 0.1 },
    classes: ALL, rivals: ['nyx', 'rook', 'mags', 'celeste', 'pia'], pace: 1,
    targets: [0, 0, 0, 202000], reward: 12000,
    blurb: 'Four laps of Goldspur by lamplight. The forge is lit, the church bell rings, and the gully gate\'s lanterns show you the way.',
  },
];

/** The event the Drive button starts on a first visit. */
export const FIRST_EVENT = 'wildwest-sundown-run';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'wildwest-cup', name: 'Sundown Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five events round Goldspur, from a hazy dawn in the gully to four laps under the lamps.',
    bonus: 15000,
  },
];
```

**Time Trial.** B6's `ttEvent` stretches each route's first non-sunset event over the trial, with the starter car:
- **the sprint** takes Sundown Run's evening, over 1 lap;
- **the loop** takes First Light's dawn, over 2 laps.

On the loop's lap 2 the gully glide comes at about 6.447 h. The sun is then 3.27° up at 88.3°, just behind the butte's top (4.3° at 89.4°), so the butte stands rim-lit in the gate's frame. The targets come from `tt-targets` (B6: 1.25 / 1.125 / 1.04 / 0.97 × the pilot's time).

### 1.5 Radio (`cities/wildwest/radio.ts`, sketch)

**What changes from LAYOUT 7's lines (L12):**
- **Re-keyed.** LAYOUT's `wingFull_wildwest-*` lines become `gateAhead_wildwest-*`. B11 retires `wingFull` (its scoped groups are LEGACY and never play), and the gate call is now `gateAhead`, 250 m before each gate (A2).
- **New lines:**
  - the drift and Lantern Night starts;
  - the loop's drift zone, refused gate and win;
  - a rough landing for the sprint;
  - lead and lost-lead lines;
  - rival pass lines for the four voiced rivals.
- **Voicing.** All of Tess's lines are about 1,000 characters for `gen:voice`; the four pass lines add about 200 more. Only voiced speakers are used.
- **Where the gate calls land:**
  - **the leap:** s 1,830, inside the tunnel;
  - **the gully:** lap s 704.5, 20 m after R3's touchdown. G5 covers that.

```ts
// Sundown Mesas' own radio lines, scoped by event, route or city id (src/game/radio.ts tries them in
// that order before the shared lines).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_wildwest-sundown-run': [L('tess_ww_sundown_start_1', 'tess', 'The mail train leaves at GO. Beat it to the gorge, then beat the sun to the lake.')],
  'start_wildwest-first-light': [L('tess_ww_dawn_start_1', 'tess', 'First light in Goldspur. Three laps, and keep your eyes east on the last one.')],
  'start_wildwest-prospectors-drift': [L('tess_ww_drift_start_1', 'tess', 'No rivals, no clock. Slide the wash and the Bends, and land the leap clean to keep the chain.')],
  'start_wildwest-beat-the-sundown': [L('tess_ww_sundown3_start_1', 'tess', 'Three laps before the sun touches the hills. It won\'t wait.')],
  'start_wildwest-lantern-night': [L('tess_ww_night_start_1', 'tess', 'Four laps by lamplight. The gully gate\'s lanterns show you the way in.')],
  'gateAhead_wildwest-sundown': [L('tess_ww_gate_sundown_1', 'tess', 'Gate\'s past the tunnel. Out into the sun and straight off the rim: aim for the arch.')],
  'gateAhead_wildwest-goldspur': [L('tess_ww_gate_goldspur_1', 'tess', 'Gully gate after the corner. Square up and fly it.')],
  // fires for "Too slow" and "Bad angle" alike, so it names neither
  'gateRefused_wildwest-sundown': [L('tess_ww_refused_1', 'tess', 'The gate stayed shut. Ledge, bridge, rim road: brake early for the bridge.')],
  'gateRefused_wildwest-goldspur': [L('tess_ww_refused_goldspur_1', 'tess', 'Gate stayed shut. Round the head of the gully, and carry more speed next lap.')],
  'glideClean_wildwest-sundown': [L('tess_ww_glide_sundown_1', 'tess', 'Over the gorge and under the arch. That train never stood a chance.')],
  'glideClean_wildwest-goldspur': [L('tess_ww_glide_goldspur_1', 'tess', 'Clean over the gully. The rattlesnakes didn\'t even wake up.')],
  'glideRough_wildwest-sundown': [L('tess_ww_rough_sundown_1', 'tess', 'Heavy landing. Straighten it up before the arch.')],
  'driftZone_wildwest-sundown': [L('tess_ww_zone_1', 'tess', 'Prospector\'s Bends! Every slide counts double up to the mine.')],
  'driftZone_wildwest-goldspur': [L('tess_ww_zone_goldspur_1', 'tess', 'Boot Hill Bends! Slide it past the graveyard, and mind the church.')],
  lead_wildwest: [L('tess_ww_lead_1', 'tess', 'You\'re out front. Keep it tidy on the rim: one slip and they\'re through.')],
  lostLead_wildwest: [L('tess_ww_lost_1', 'tess', 'They got by. Plenty of desert left.')],
  respawn_wildwest: [L('tess_ww_reset_1', 'tess', 'Reset. Dust yourself off and go.')],
  'win_wildwest-beat-the-sundown': [L('tess_ww_sundown3_win_1', 'tess', 'Home before the sun touched the hills. Look at that sky.')],
  'win_wildwest-lantern-night': [L('tess_ww_night_win_1', 'tess', 'First home under the lamps! Hear that church bell?')],
  passed_mags_wildwest: [L('mags_ww_pass_1', 'mags', 'Eat my dust, rookie. There\'s plenty of it.')],
  passed_nyx_wildwest: [L('nyx_ww_pass_1', 'nyx', 'Sun in your eyes? Mine are fine.')],
  passed_dario_wildwest: [L('dario_ww_pass_1', 'dario', 'A slide like that deserves a whole saloon of applause!')],
  passed_celeste_wildwest: [L('celeste_ww_pass_1', 'celeste', 'Patience, like water in a wash. Smooth is fast.')],
};
```

`tests/radio.test.ts` (B11) accepts `gateAhead_<scope>` because `gateAhead` is a plain key. None of these keys is in the LEGACY list.

---

## 2. Ramps, rings and the wing gates

### 2.1 The placement data (`RouteDef.ramps`, `.rings`, `.crowds`)

```ts
// wildwest-sundown
ramps: [
  { s: 316, kind: 'kicker', style: 'planks' },   // R0 Tie-Pile Jump (race m 280), new
  { s: 922, kind: 'kicker', style: 'stone' },    // R1 Slickrock Ramp (LAYOUT: 960)
  { s: 2960, kind: 'kicker', style: 'planks' },  // R2 Culvert Jump (LAYOUT: 3,034)
],
rings: [
  { ramp: 0, t: 0.5, lat: -3 },  // the Tie-Pile Ring, 3 m left (south) so the low sun sits in it
  { ramp: 1, t: 0.5 },           // the Slickrock Ring
  { gate: 0, t: 0.413 },         // the Sundown Ring: LAYOUT's ring A, the same centre
  { ramp: 2, t: 0.5 },           // the Culvert Ring (LAYOUT's ring B, moved onto R2's flight)
],
crowds: [ // section 4
  { x: 90, z: -205, size: 1 },       // the depot forecourt and platform
  { x: -1175, z: -600, size: 0.8 },  // the mine yard
  { x: -1540, z: -532, size: 1.5 },  // the east rim, beside the leap's lip
  { x: -1805, z: -590, size: 1.5 },  // the west rim, at the landing
],

// wildwest-goldspur
ramps: [
  { s: 280, kind: 'kicker', style: 'planks' },   // R0 Tie-Pile Jump: the same lip as the sprint's
  { s: 610, kind: 'kicker', style: 'planks' },   // R3 Cattle Chute (LAYOUT: 700.4)
],
rings: [
  { ramp: 0, t: 0.5, lat: -3 },  // the Tie-Pile Ring
  { ramp: 1, t: 0.5 },           // the Chute Ring (LAYOUT's ring C, moved onto R3's flight)
  { gate: 0, t: 0.45 },          // the Gully Ring, new
],
crowds: [
  { x: 90, z: -205, size: 1 },       // the depot
  { x: -318, z: -60, size: 1 },      // the stockyards, at R3
  { x: -282, z: 244, size: 1.5 },    // the gully crowd, beside the lip (LAYOUT's box)
  { x: -96, z: 238, size: 1 },       // the far rim, past the landing
  { x: 12, z: 206, size: 1 },        // the church's picket fence, Church Corner
],
```

**Every kicker:**
- is full width, with the contract's defaults: a 16 m slope, a 1.5 m lip and a 70 m nominal flight;
- needs no `lat` or `w` (L7).

**`validateRamps` and `validateRings` pass on both routes** (`check-gp-output.txt`, item 4):

| Rule | Sprint | Loop |
|---|---|---|
| Ramps (1–2, at most 3) | 3, the cap | 2 |
| Rings (0–4) | 4, the cap | 3 |
| Rings per flight (at most 3) | 1 each | 1 each |

- The first kicker is 280 race m after the start, and the last is 1,016 m before the finish.
- Every kicker is at least 60 m from a gate and out of the drift zones.
- No corner within 110 m makes a car brake in the air.

**Styles.** §11.3 suggests `'earth'` for the Wild West. These keep LANDMARKS 10 and 12's made-up-but-believable sources instead:
- a stack of railway ties;
- a slickrock ledge;
- a timber ramp over a culvert;
- a cattle loading chute.

`'earth'` is the fallback for any of them.

### 2.2 The flights

| Flight | Route, s (race m) | Lip (x, y, z) | Heading | Arrival (profile) | Flight, air time | Flight zone (s) | AI time | Lands |
|---|---|---|---|---|---|---|---|---|
| **R0 Tie-Pile Jump** | sprint 316 (280); loop 280 | (−96.6, 120.0, −159.4) | 272.1° | 125 km/h | 69.2 m, 2.0 s | sprint 301–421; loop 265–385 | about 14.1 s | about s 385 (loop 349) on the flat Rail Run |
| **R1 Slickrock Ramp** | sprint 922 (886) | (−606.7, 115.3, −288.3) | 357.9° | 140 km/h | 77.6 m, 2.0 s | 907–1,027 | about 30.1 s | about s 1,000, on +7.4 % |
| **R2 Culvert Jump** | sprint 2,960 (2,924) | (−2248.6, 136.6, −605.1) | 247.6° | 196 km/h | 90 m (the cap), 1.6 s | 2,945–3,065 | about 75.7 s | about s 3,050 |
| **R3 Cattle Chute** | loop 610 | (−342.1, 118.8, −59.1) | 183.1° | 131 km/h | 72.6 m, 2.0 s | 595–715 | about 24 s into lap 1 | about s 683, with the pens 24 m to the left |
| **The Sundown Leap** (gate) | sprint 2,080 → 2,484 | (−1555.1, 159.4, −554.6) → (−1785.1, 149.8, −560.0) | 268.6° | profile 79 km/h; AI launches at about 119 (section 7) | 230 m span, apex 9.4 m, about 5.7 s | gaps: lip 2,062–2,108, landing 2,406–2,492 (left) | 59.8 s | saves about 14.3 s |
| **The gully gate** | loop 954.5 → 1,252.7 | (−260.9, 120.5, 215.9) → (−102.1, 120.3, 215.6) | 90.1° | profile 72 km/h | 158.8 m span, apex 7.5 m | gaps: lip 936–969, landing 1,207–1,261 (right) | about 34 s into lap 1 | saves about 9.4 s a lap |

**How the ramp numbers are worked out:**
- **Flight length** is `70 × v / 35` at the profile's arrival speed (capped at 55 m/s), clamped to 30–90 m, for a car with wingLift 1.
- **A boosted player** arrives faster and flies further, up to the 90 m cap.
- **Apex height** is 0.12 × the flight: 8.3–10 m. The contract's nominal line uses 8.4 m.
- **No flight zone has anything overhead.** A flight zone runs from 15 m before the lip to 105 m past it, and up to 12 m over the road.

  | Overhead | s | Headroom |
  |---|---|---|
  | Washout Trestle | 870 | 10.5 m |
  | Ore tramway | 1,690 | 12 m |
  | Tunnel portals | 1,758 and 1,966 | 7 m |
  | Narrows Bridge | 2,260 | 6.5 m |
  | Sundown Arch | 2,560 | 34 m |

  The trestle is 37 m before R1's zone.
- **The 20 m rule for tall landmarks holds.** The Rail Run's north saguaro (13 m) stands beside R0's flight, at least 21 m off the corridor (LANDMARKS 2.5).

### 2.3 What each flight shows

**Sundown Run** (at 18.6–19.05 h; the sun is 7° to 1° up, ahead):

1. **R0, the Tie-Pile Jump, at about 14 s.** All six cars fly it together, a second or two apart, out of Depot Corner and onto the Rail Run.
   - **The kicker** is planked with fresh railway ties, with the section gang's tie stack and handcar beside the line (M1).
   - **The Sundown Mail** runs level 61–73 m to the right, its steam streaming back.
   - **The sun** is 6.8° up and 2–5° left of the nose, and sits inside the Tie-Pile Ring from 40 m out.
   - **On the left** are the stockyards' dust and cattle.
   - **The north saguaro** passes on the right, black against the gold sky.
   - **The calls:** the first flight of the race gives the `launch` line ("Wing out! Steer to lean, brake to dive."). The 2.0 s in the air sets off the big-flight horn (B10: 1.8 s or more).
   - **The landing** pays a 1.75 s burst down the Rail Run.
2. **R1, the Slickrock Ramp, at about 30 s.** The field passes under the Washout Trestle, under the Mail's coaches, and 52 m later a cream sandstone ledge across the wash throws the car north.
   - **Dead ahead** are Broken Bow Mesa's 90 m red cliffs, 1.4 km away.
   - **The sun** rakes in from the left, 89° off the nose and 5.6° up. The cutbanks lay long shadows across the sand, and the car's left flank glows.
   - **The ring:** the Slickrock Ring is 9.5 m over the road.
   - **It lands** at about s 1,000, on the rise, in a puff of sand, right where the braking for Prospector's Bends begins.
3. **The Sundown Leap, at about 60 s.** The signature moment (section 5).
   - **The sun** sits inside the Sundown Ring, and the ring sits inside Sundown Arch.
   - **The Sundown Mail** is level with the glide on its trestle, 45–50 m to the left. Its locomotive is 24 m ahead when the car is at the ring.
   - **Below** is the jade river, 86 m down.
   - **After the landing** at s 2,484, the car passes under the arch at s 2,556.
4. **R2, the Culvert Jump, at about 76 s.** The fastest flight, at 196 km/h and 90 m, over a flood culvert in the Grade's esses.
   - **Ahead and below** is the dry lake, with the Ember Range on the horizon and the Sundown Gap in it.
   - **The sun** is 1.5° up, 19–26° right of the nose. The saguaros' shadows run 100 m across the road (ATMOSPHERE 6).
   - **R1 is the one to drop** if a critic wants two ramps on the sprint. R0 is the early flight (§11.5), and R2 is the big flight.

**Goldspur Loop** (each lap, at about 14, 24 and 34 s on lap 1; flying laps are about 49.5 s):

5. **R0 on the loop** is the same flight as the sprint's, but each event lights it differently:
   - **First Light:** the sun is behind the car and the moon low ahead in the west.
   - **Beat the Sundown:** the sun is in or beside the ring on every lap.
   - **Lantern Night:** the glowing ring is a cyan beacon over the dark Rail Run.
6. **R3, the Cattle Chute, at about 24 s.** A timber loading chute laid as a ramp.
   - **Beside it:** the pens 24 m to the left, with the chute fence pointing at the kicker (M4) and the stockyards crowd on the rails.
   - **The car** flies south down the Chute Straight through the Chute Ring, 9.3 m over the road.
   - **The light comes from the side:** from the left at dawn, and from the right at sunset.
7. **The gully gate, at about 34 s.** The car squares up in the right lane under the ranch gate and flies due east across Rattlesnake Gully, 50 m below the gully's head.
   - **Ahead:** the church steeple and Lone Chimney Butte.
   - **Below:** the Gully Ring, 20 m over the sandy floor, at 45 % of the span.
   - **It lands** on the far rim and goes straight into Boot Hill Bends, past the graveyard.
   - **On First Light's lap 3** the sun stands inside the ring.

### 2.4 The rings and the sun

The sun's position was measured from a car's eye (1.1 m over the road, centred) at 80, 40 and 10 m before each lip, using the engine's sun formula (`tod.ts`) for each event's hours (`check-gp-output.txt`, item 8). A ring's own radius looks 1.5–5.7° wide from there.

| Ring | Route | Centre (x, y, z) | Facing | Height | The sun |
|---|---|---|---|---|---|
| **Tie-Pile Ring** | both | (−131.7, 129.3, −157.7) | 272.0° | 9.2 m over the road | **In it** from 40 and 10 m out in the Sundown Run. In or beside it on all three laps of Beat the Sundown. |
| **Slickrock Ring** | sprint | (−610.6, 126.3, −323.1) | 353.6° | 9.5 m | 84–88° to the left: raking side light |
| **Sundown Ring** (A) | sprint | (−1650.1, 164.3, −556.8) | 271.4° | on the glide line, 88.8 m over the ground below | **In it** from 80, 40 and 10 m out, 0.4–1.1° off centre |
| **Culvert Ring** (B) | sprint | (−2280.8, 144.0, −591.4) | 246.8° | 9.2 m | 19–26° to the right, 1.5° up |
| **Chute Ring** (C) | loop | (−343.8, 128.0, −24.1) | 182.9° | 9.3 m | side light from 94–106° off the nose |
| **Gully Ring** | loop | (−189.4, 127.7, 215.8) | 89.9° | 19.9 m over the gully floor | **In it** on First Light's lap 3, 0.8–1.4° off centre, with the sun on Lone Chimney Butte |

### 2.5 Changes from LAYOUT 2.3, and why

The validator's results are items 1–4 of `check-gp-output.txt`.

**Where a full-width kicker's lip may go:**

| Route | Valid lip runs (s) |
|---|---|
| Sprint | 244–556, 840–942, 1,634–1,846, 2,560–2,596, 2,680–2,702, 2,908–3,034, 3,228–3,256, 3,468–3,550, 3,580–3,726 |
| Loop | 208–324, 532–668 |

**The changes:**
- **L1: add R0, the Tie-Pile Jump** (sprint s 316, loop s 280, `'planks'`).
  - §11.5 asks for a kicker 150–600 m in, so a judge flies within 40 s. The rule binds only career race 1 (Japan's), but a judge who picks this city from the city select or Quick Race starts here too. LAYOUT's first ramp, R1 at 960, is 924 race m in: about 31 s.
  - The sprint's run 244–556 and the loop's 208–324 share road, so one lip at (−96.6, −159.4) serves both routes. One dress and one crowd serve both.
  - Its flight puts the car level with the Sundown Mail and the sun in the ring.
- **L2: R1 moves from 960 to 922, full width, `'stone'`.**
  - **At 960 it fails:** the road turns more than 0.25 rad under the flight, and a car arriving at 44 m/s would have to brake in the air.
  - **Long Wash has no valid left-lane spot** (scan: none from 880 to 1,060).
  - **Why 922:** its flight zone must start after the Washout Trestle (s 870, 10.5 m headroom), so the lip must be past 885. 922 leaves the trestle beat 52 m, about 1.3 s, before the jump, and lands before the Bends' braking.
- **L3: R2 moves from 3,034 to 2,960, full width.**
  - 3,034 passes, but it is the last metre of its run (2,908–3,034), so a metre of drift in a rebuilt route would fail it.
  - At 2,960 it is 52 m inside the run's start and 74 m inside its end.
  - The culvert and its wash move with it (M3).
- **L4: R3 moves from 700.4 to 610, full width.**
  - At 700.4 it fails: a car arriving at 49 m/s would brake in the air for Gully Corner.
  - At 610 it lands at about s 683, before that braking (from about s 730), and sits beside the pens instead of past them.
- **L5: drop R4, the Ore-cart Plank.** A 70 m flight from it leaves the road, and the ore tramway (12 m headroom) is inside its flight zone. LANDMARKS 1 already keeps it off.
- **L6: rings in the contract's forms** (2.1).
  - Ring A gives the same centre as LAYOUT's, (−1650.0, 164.3, −556.8).
  - B and C move onto the real flights at t 0.5, the arc's top. LAYOUT 2.3 asked for that once ramp physics existed.
  - Three rings are new: Tie-Pile, Slickrock and Gully.
- **L7: drop LAYOUT 6.3's `lane` ask.** All kickers are full width, and the contract already has `lat` and `w` if a lane kicker is ever wanted.

### 2.6 Dressing the kickers (asks to LANDMARKS and ATMOSPHERE)

Every piece of dressing stays 4 m clear of the corridor.

- **M1, R0's dress:**
  - a planked stack of fresh ties beside the kicker;
  - a handcar on the main line, which runs 61–73 m to the right;
  - six section-gang figures (section 4).

  About 400 triangles, merged into the West zone (LANDMARKS 14).
- **M2:** R1's slickrock slabs and talus (LANDMARKS 10) move 38 m south with the lip.
- **M3:** R2's culvert headwalls (±13.5 m) and the wash bed under the road move 74 m up the Grade, to s 2,960.
- **M4:** R3's chute fence and pen gate move 90 m north, beside the pens (x −314 to −226, z −106 to 10), so the fence points at the kicker.
- **M6:** two kerosene lanterns on posts at each kicker, for Lantern Night and First Light's twilight.
  - They are emissive only, merged into each zone's mesh: no new draws.
  - On Low they fold into the emissive like every lamp.

---

## 3. Hazards: where a fall means a respawn

### 3.1 Where a car can leave the road

The collision walls stand at `halfW + shoulder + 0.4` everywhere, including the barrier-free sections:
- Main Street;
- Long Wash;
- the road round;
- the Lake Road.

They are missing only at the wing gates' gaps:

| Gap | Route, s | Side | What is past it | Can a car get through? |
|---|---|---|---|---|
| **Sundown Leap, lip** | sprint 2,062–2,108 | left (south) | 42 m of level bench, then the gorge: 86 m down to the river (water at 78 m) | **Yes**, when the gate's holographic barrier is open (see below) |
| **Gully gate, lip** | loop 936–969 | right (south) | the gully's sandy floor, 12 m down (108 m) | **Yes**, the same way |
| Sundown Leap, landing | sprint 2,406–2,492 | left | the west rim's edge | **No.** The landing gap's walls (`Wall.land`) are solid to any car that isn't gliding: `physics.ts` skips them only for `glideGate` |
| Gully gate, landing | loop 1,207–1,261 | right | the gully | **No**, the same |

So LAYOUT 6.10's landing-gap respawn isn't needed (L13). A test confirms it (section 11).

**How a car ends up past a lip gap.** The holographic barrier is open to the player whenever the kicker is raised (`kickRaise > 0.5`), and it rises for a rival too. Then:
- **No glide.** The car crosses the raised kicker without a latched glide: too slow (under 26 m/s at the lip), at a bad angle, or on a kicker raised for a rival. It flies off the kicker and drops past the bench into the gorge or the gully.
- **Stranded.** The car rolls through the open barrier at low speed onto the bench. When the kicker lowers, the barrier closes behind it, and the car is stuck between a solid wall and the edge.

**What happens today:**
- **The player** stays there until they press R (KeyR or D-pad ↑) or rewind (X):
  - nothing at 78 m counts as a splash, because `physics.ts` tests for water only below 0.6 m (sea level);
  - `y < −2` never happens here.
- **Rivals** recover through the AI's unstick (stuck 2.5 s, or more than corridor + 6 m off the line), but `respawn()` then walks back out of the shortcut.

### 3.2 What is already safe

- **Ramp flights stay over the road.** That is the validator's rule: no braking in the air, and less than 0.25 rad of turn under the flight.
- **Gate dives can't land early.** A dive keeps at least 3 m over the ground and no more than 6 m under the line. Over the gully that is still 14 m above the sand. The safety net (water, or off the corridor before t 0.6) rescues to the landing.
- **The railway never crosses the road at grade.** The Washout Trestle carries it over.
- **Tumbleweeds** break into twigs, with no effect on handling.
- **The Narrows Bridge** has its truss, and the rim roads have invisible walls.

### 3.3 The respawn rule (G3, for the gameplay owner; replaces LAYOUT 6.10's ask)

**The trigger**, for the player and rivals, while not gliding (and not in a gate dive's rescue):
- more than 6 m below the road's height for 1 s; or
- more than 1.5 m outside the wall line for 1.5 s, which catches the stranded case;
- or a `'water'` surface, if the land reports the river as water (ask the layout owner, as for G3).

**Where the car goes:**
- **The first fall through a lip gap in a lap** puts the car on the gate's run-up lane, 25 m before `kickFrom`, facing the gate's bearing, ghosted for 2.5 s. It gets a second run at the gate:

  | Gate | Respawn s | Speed | Lip reached at |
  |---|---|---|---|
  | The leap | about 2,037 | 28 m/s | about 34 m/s |
  | The gully | about 911.5 | 25 m/s | about 32 m/s |

  Both arrive over the 26 m/s that opens the wing, if the player stays flat out.
- **Clear the car's gate latch on any respawn past `kickFrom`.** The kicker must not rise under a car that has just come back.
- **A second fall at the same gate in the same lap** uses today's rule: back on the road before the lip, at 12–30 m/s. With the latch cleared, the barrier stays shut, and the car takes the road round.
- **On the road round, respawn there.** A car that crashes or sticks on the road round respawns there, at `lastIndex − 3`. That covers the R key and the AI's unstick. Today `inShortcut` spans the whole road round (launch − 6 to land + 6). So a car stuck at the Narrows Bridge corner (13.6 m radius, the route's tightest) is sent 100–200 m back, to 14 m before the lip, where it may even fly the gate.
- **Respawn radio** stays `respawn_wildwest` ("Reset. Dust yourself off and go.").

---

## 4. Crowds

### 4.1 Sound (B10)

**The automatic spots:**

| Spot | Size |
|---|---|
| Start line | 1 |
| Finish line | 1 |
| Each wing gate's lip | 0.8 |
| Each ramp | 0.7 |

The route data adds four more on the sprint and five on the loop (2.1). Each is a real group of figures (4.2):

| Spot | Where | Why |
|---|---|---|
| **The depot** (90, −205), size 1 | the forecourt, right of Depot Corner | The town's crowd hears the field brake for the first corner and the train pull out. |
| **The mine yard** (−1175, −600), 0.8 | miners at the hoist house | A cheer before the tunnel. |
| **The east rim** (−1540, −532), 1.5 | LAYOUT's crowd beside the lip, 17.4 m from the glide lane | The loudest cheer of the race, at the gate launch. |
| **The west rim** (−1805, −590), 1.5 | behind the rope lines inside the landing corner | The big-flight horn and the landing cheer. |
| **The stockyards** (−318, −60), 1 | on the pen rails at R3 | |
| **The gully crowd** (−282, 244), 1.5 | LAYOUT's box at the lip, 28 m south of the line | |
| **The far rim** (−96, 238), 1 | past the gully landing | |
| **The church fence** (12, 206), 1 | Church Corner | The last-lap cheer. On Lantern Night the bell rings over it. |

**When the crowd cheers** (B10's levels, times the listener's proximity):
- the green light: 0.8;
- a gate launch by any car: 0.6;
- a big flight: 0.7. Every ramp flight qualifies: R0, R1 and R3 last 2.0 s in the air, and R2 lasts 1.6 s but covers 90 m. So does every glide;
- the player's clean landing: 0.5;
- P1: 1.0.

At most three cheers play at once, so the R0 pack flight gives one rolling cheer, not six.

### 4.2 Figures (no owner yet: G6 and M5)

No one owns crowd visuals (LANDMARKS 9). This file proposes LANDMARKS 9's figure:
- **The figure:** about 60 triangles, made of a body, a head and a wide-brimmed hat or bonnet.
- **The colours:** a period palette of dusty shirts, waistcoats and calico, in cream, oxblood, sage, ochre and faded blue.
- **Nothing violent:** no guns, holsters or badges.
- **One instanced draw** for the whole route, with per-instance colour and a group id.
- **They move in the vertex shader.** Each group's level is a uniform array of 8 values set from the same cheer events as the sound: arms up and a hat wave when its group cheers, and an idle bob otherwise. On Low they stand still.

| Group | Medium | Low |
|---|---|---|
| **Sprint** | **116** | **40** |
| Start: the saloon and hotel boardwalks, the hotel balconies | 40 | 16 |
| Depot: 5 on the forecourt, 3 at the platform's west end | 8 | 0 |
| The tie gang at R0 (M1) | 6 | 0 |
| On R1's slabs | 4 | 0 |
| The mine yard | 6 | 0 |
| The east rim | 18 | 8 |
| The west rim | 14 | 8 |
| On R2's culvert headwalls | 4 | 0 |
| Finish: the water stop and the line | 16 | 8 |
| **Loop** | **102** | **40** |
| Start | 40 | 16 |
| Depot | 8 | 0 |
| The tie gang | 6 | 0 |
| The stockyards' rails | 10 | 0 |
| The gully crowd | 16 | 8 |
| The far rim, at the landing | 10 | 8 |
| The church fence | 12 | 8 |

High and Ultra take each Medium group times about 1.7 and 2.2, up to 200 and 260 figures. Every group stands at least 4 m off the corridor and 12.6 m from a glide line (§11.4).

---

## 5. The signature moment: the Sundown Leap

### 5.1 In the race

The player's own chase camera runs the whole time. A7 swaps in the existing glide camera for the flight, widens the view by 4° in a dive and by 8° on the boost burst. AI times are from LAYOUT 2.5.

| s | AI time | What the player gets |
|---|---|---|
| 1,758 | 53.2 s | Into Last Chance Tunnel at 205 km/h. Kerosene lanterns on the timber sets flick past every 24 m. |
| 1,830 | about 54.5 s | Tess: "Gate's past the tunnel. Out into the sun and straight off the rim: aim for the arch." (`gateAhead`). On a first visit, the `gate2` tip too. |
| 1,860 | about 55 s | Top speed, 246 km/h. 220 m from the lip the gate latches, as long as `gateReason` has no objection (it checks speed and angle only inside 70 m). The ranch gate's lanterns turn cyan. |
| 1,966 | 56.7 s | Out of the west portal into a 3.3° sun, dead ahead. Sundown Arch is framed about 420 m away, and the east-rim crowd lines the bench on the left. |
| 2,062 | about 59 s | The kicker rises in the left lane under the ranch gate's lintel (the board 6.6 m up, two lanterns). |
| 2,080 | 59.8 s | **Launch.** "Wing out!" (cyan, 1 s), and the gate cheer from the east rim (0.6 × size 1.5). The glide camera takes over. The strip under the speedometer reads "← → steer · S dive". |
| t 0.35 | | Dives are allowed from here on. |
| t 0.413 | about 62 s | **The Sundown Ring.** +3 m/s, "Ring +300", the C6-E6-G6 chime, and Tess's `ring` line. The sun is inside the ring and the ring is inside the arch. The Mail's locomotive is level, 45–50 m to the left and 24 m ahead. The river is 86 m below. |
| 2,484 | 65.3 s | **The landing.** "Clean landing +BOOST" pays a 1.75 s burst (1.5 + 0.25 for the ring). A perfect one pays 2.25 s and Tess's `landPerfect`. The big-flight horn sounds, and the west rim cheers. |
| 2,556 | 67.5 s | Under Sundown Arch on the burst, with the flames lit and the sun still in the opening. Tess: "Over the gorge and under the arch. That train never stood a chance." (`glideClean`) |

### 5.2 In the replay

The replay director is Japan's, so this file adds no shots of its own (A9). The city gives it set pieces, used once per replay as the leader passes each `s`. G4 asks for `at`, `look` and `side`; without them, the director's own camera for each kind applies.

```ts
// wildwest-sundown
setPieces: [
  { s: 215, kind: 'crane', at: [16, 142, -214] },                                   // Depot Corner, over the water tower's shoulder
  { s: 316, kind: 'low', at: [-122, 121.6, -147], look: [-140, 128, -160] },       // the Tie-Pile flight, the train behind
  { s: 870, kind: 'low', at: [-626, 117.6, -280] },                                 // the field under the Mail's coaches
  { s: 1966, kind: 'tunnel', at: [-1452, 156.5, -571.5], look: [-1441, 157, -560] }, // the burst out of the portal
  { s: 2080, kind: 'glide', side: 1 },                                              // glideSide from the north
  { s: 2556, kind: 'low', at: [-1905, 151.5, -548], look: [-1857, 150, -560] },     // through the arch
],
// wildwest-goldspur
setPieces: [
  { s: 610, kind: 'low', at: [-329, 120.3, -52], look: [-342, 120, -59] },          // R3 beside the pens
  { s: 954, kind: 'glide' },
  { s: 1383, kind: 'crane', at: [30, 140, 176], look: [20, 121, 252] },             // Church Corner and Boot Hill
],
```

**The leap's three cuts** (the director's default timing):
1. **The tunnel camera.** It stands 11 m outside the west portal on the north verge. LAYOUT says "just inside", but the spot is outside. It can't see into the bore: the rock blocks a point 38 m in. So the car bursts out of the dark straight at it, 15 m away. L14 moves it 1.5 m north, to z −571.5: it is now only 0.5 m outside the wall line.
2. **The glide.** Today the director picks glideFront 55 % of the time and glideSide 45 %.
   - **glideFront** looks back at the car from ahead, so the car is front-lit by the sun over the camera's shoulder, with the east rim and the crowd behind it.
   - **glideSide** from the north (`side: 1`, the line's right) frames the car with the Sundown Trestle and the train behind it, and the sun at the right of the frame. From the south it would look into the gorge's shade instead.
3. **The arch, low,** from the west, looking back east. The car comes through the arch with the burst lit and the rims and the gorge behind.

A9 also makes ramp flights set `FLAG.GLIDE`, which the director already favours. So the replay also flies R0, R1 and R2 on its glide cameras.

### 5.3 The trailer cut (about 11 s)

These are fixed spots, all measured clear of terrain, with a line of sight to the car (`check-gp-output.txt`, item 7). The hour is 18.86, the leader's hour at the lip.

| # | Shot | Spot (x, y, z) | Length | Speed | In frame |
|---|---|---|---|---|---|
| 1 | Out of the dark | S5 (−1452, 156.5, −571.5) | 1.0 s | 1× | The car bursts out of the portal, 15 m off, into the sun's glare. |
| 2 | Over the crowd | S7 (−1536, 162, −528), over the east-rim crowd's hats | 1.2 s | 1× | Hats and arms in silhouette; the car hits the kicker under the ranch gate. The sun is about 16° left of the car. |
| 3 | Into the sun | S6 (−1536, 160.5, −572), north verge 19 m before the lip | 1.5 s | 1× | The car leaves the lip and flies away toward the sun. The sun closes from 30° to 19° to 12° right of the car at t 0.05, 0.15 and 0.3. |
| 4 | The whole gorge | S10 (−1660, 232, −775), a high spot north of the glide over the Narrows | 2.0 s | 1× | The car small over the 86 m drop, the Mail on its trestle beyond, the arch ahead and the Narrows truss below. |
| 5 | With the train | S9 (−1650, 163, −486), south of the glide, above the train | 1.5 s | 0.5× | Looking north past the locomotive's smoke. The car crosses the Sundown Ring. |
| 6 | From the river | S8 (−1640, 80, −580), on the water | 1.2 s | 0.5× | The car passes 73° overhead, its underside lit by the ring's glow, with the trestle in frame. The sun can't be framed from here. |
| 7 | Head-on | S11 (−1802, 153.5, −575), west rim, north verge past the landing | 1.2 s | 1× | The car comes down at the camera. Landing dust, and the burst flames light. |
| 8 | Through the arch | S12 (−1905, 151.5, −548) | 1.5 s | 1× | The car under the 43 m arch on the burst. Hold on the arch as the dust settles. |

**Two more beats for the same trailer:**
- **First Light's gully** at 6.525 h:
  - C3, the gully crowd (−282, 122, 246), with the sun on the butte behind the car;
  - C2, the gully floor (−186, 110, 232), looking up at the car crossing the ring;
  - C4, the far rim (−96, 122, 230), head-on, with the church and Boot Hill behind.
- **Lantern Night's Main Street** at 21.0 h: the title-shot spot (LAYOUT 5.1) with the lamps, the forge's glow and the water tower against the Milky Way. Then S2 (−122, 121.6, −147) with six cars in the air over the Rail Run.

### 5.4 Capturing it

Capture with a headless Playwright script, launched with `--mute-audio` and using `?test` so that `window.__dw` is exposed:
1. Record a Sundown Run with the autopilot.
2. Play the replay, putting the camera at each shot's spot through `__dw`.
3. Save the frames.

G6 asks the gameplay owner for two test-only overrides, for capture only, so that two or three cars fly the leap together: the rival gate gap set to 2 s, and `RIVAL_CLEAR` set to 0. Nothing ships changed.

---

## 6. Photo mode

**What photo mode allows** (`ui/photo.ts`, `game/photoCam.ts`):
- **The camera** can be up to 40 m from its target, and the target up to 40 m from the car. So every spot below is a place to pause, close to the car.
- **The time-of-day slider** sets any hour in 5-minute steps.
- **Settings:** field of view 15–100°, roll, exposure, depth of field and focus. The field of view is the camera's vertical angle, so a 16:9 frame takes in about 1.7 times as much across, and Cinema about 2.2 times. The Lens column gives that slider's value.
- **Filters:** None, Vivid, Warm film, Chrome, Matte and Mono.
- **Frames:** Screen, 16:9, Cinema (2.39), Square and 4:5.

The hour given is the event's own hour at that spot, or a slider suggestion.

| # | Shot | Event, hour | Pause at | Camera | In frame | Lens, look |
|---|---|---|---|---|---|---|
| 1 | **The grid at golden hour** | Sundown Run, 18.55 (or Lantern Night, 21.0) | on the grid before GO (s 14–36) | LAYOUT 5.1's title shot: ahead of the pole car and to its left, 7.8 m out, looking back south-south-east | the car in the saloon's shadow; the Goldspur Hotel's gold top storey with spectators on its balconies; the church steeple in the sun down the street | 35°, Cinema, Warm film |
| 2 | **Depot Corner flare** | Sundown Run, 18.6 | mid-drift, s 215–240 (about 10 s) | 8 m behind the car, low, looking west down the Rail Run | the car sideways with the sun just above its roof; R0's tie stack and the Rail Run's north saguaro ahead. The water tower and the Mail are behind the camera's right shoulder. | 28°, 16:9, Warm film, −0.3 EV |
| 3 | **Tie-Pile Jump with the train** | Sundown Run, 18.62 | mid-flight, s 330–360 (about 15 s) | S2 (−122, 121.6, −147): south verge, 13 m off, low | the car in the air through the Tie-Pile Ring, the Mail level behind it, steam streaming back | 40°, 16:9 |
| 4 | **Under the trestle** | Sundown Run, 18.65 | s 865–875 (about 29 s) | S3 (−626, 117.6, −280): on the wash floor, 20 m off the road, looking up to the north-north-east. The car is 48 m away, so set the target between. | the car under the Mail's coaches on the Washout Trestle, the bents striping the sand | 24°, Cinema |
| 5 | **Slickrock** | Prospector's Drift, 17.0 | mid-flight, s 935–960 | S4 (−594, 118.5, −300): the east cutbank, 13 m off | the car over the cream ledge, Broken Bow Mesa's red cliffs ahead, raking light | 35°, Vivid |
| 6 | **Prospector's Bends** | Prospector's Drift, 17.0 | full drift into the +83° right-hander, s 1,262–1,290 | low, 10 m behind the car on the inside, looking west-south-west into the sun | the car at full lock, its smoke backlit, the low red dry-stone walls on both sides | 50°, Chrome |
| 7 | **The mine yard** | slider 12.2 (noon, short hard shadows) or 20.9 (lanterns) | s 1,680–1,700, under the ore tramway | low on the south verge by the tramway's south tower, 25 m off, looking north along the cable | the car under the buckets, the cable running over it to the headframe's sheave wheel 45 m beyond, the hoist house's smoking stack beside it | 30°, 4:5 |
| 8 | **The leap in the ring** | Sundown Run, 18.86 | glide t 0.38–0.41 | 10 m behind the car and 2 m below, looking west | the car inside the Sundown Ring, the sun inside the ring, the arch beyond | 30°, Cinema, Warm film |
| 9 | **The Narrows truss** | any hour | on the road round, s 2,240–2,280 (after a refused gate, or in Prospector's Drift) | inside the truss at deck level, looking along it | the car between the diagonals, 74 m over the river | 20°, Mono |
| 10 | **Sundown Arch** | Sundown Run, 18.9 | s 2,540–2,556 | 30 m behind the car, low, looking west | the car under the span, with the low sun in the opening | 24°, Cinema |
| 11 | **The Grade saguaro** | Sundown Run, 19.0–19.05 | s 3,310–3,330 | low, 10 m right of the road and 30 m behind the car, looking west-north-west | the sun just left of the car; the Sundown Grade saguaro's J-curved arms (−2600, −625) black against the glow at the right of the frame | 35°, 16:9 |
| 12 | **The dry lake** | after the Sundown Run's finish, about 19.15 (the slider to 19.3 deepens the afterglow) | in the run-off, s 3,990–4,050 | low on the playa, 10 m behind the car, looking west, tilted up a little | the car's silhouette on the playa's orange sheen, the Sundown Gap glowing in the Ember Range, and the crescent moon 20° up at the upper right (298°) | 45°, 16:9 |
| 13 | **Cattle Chute** | First Light, 6.0 (or Beat the Sundown, 18.7) | mid-flight, loop s 625–650 | C1 (−329, 120.3, −52): the east verge between the road and the pens, 13 m off, looking south-south-west | the car through the Chute Ring, the pens' rails and cattle at the left of the frame, dust in the side light | 40°, 16:9 |
| 14 | **The gully at sunrise** | First Light, 6.525 (lap 3) | glide t 0.40 | 12 m behind the car, 2 m below, looking east | the car inside the Gully Ring, the sun on Lone Chimney Butte's top, the church steeple just to the left | 30°, Cinema, Warm film |
| 15 | **Church Corner and Boot Hill** | First Light, 5.8 (blue hour, mist), or Lantern Night, 21.0 | mid-drift into Church Corner, loop s 1,383–1,410 | on Boot Hill's south-east slope among the crosses, looking east-south-east. The car is 60–70 m away, so set the target between. | crosses and the dead tree in front, the church's white side and lanterns at the left, the car sliding into the corner at the right | 35°, 16:9, Matte or Mono |

**For the store page:** shots 1, 3, 8 and 14 are the four strongest stills: the town, the train, the leap and the dawn. Shot 12 is the closing image.

---

## 7. AI difficulty on this layout

The concerns, in order of impact. Each has its evidence and its fix or test.

### 7.1 Gate access decides the race (G1)

**What the gates are worth.** The Sundown Leap saves 14.3 s, the most of any gate in the game. The others save 9.4–12.6 s:

| Route | Gate saves |
|---|---|
| Corniche | 11.4 s |
| Gull | 9.5 s |
| Halvard | 9.8 s |
| Greywater | 12.6 s |

The gully gate saves 9.4 s a lap, which comes to about 37 s over Lantern Night's 4 laps.

**Today's rules.** A2 keeps them (`race.ts` 120–127, 753–790):
- **One rival at a time** lines up, 80–170 m before the lip.
- **The next rival waits** until 8 s after the last one glided (`RIVAL_GATE_GAP`).
- **No rival may start lining up** while the player is 220–320 m out and not yet latched (`RIVAL_CLEAR`). Inside 220 m the player latches, unless refused.

**What that does here.** In a pack only the first rival to line up glides. The rest take the road round, 20.1 s against 5.7 s, and fall about 14 s behind.
- A player who flies the leap passes four of five rivals in the air and has only one left to beat.
- A player who is refused is 14 s behind that one.

Either way, the pace difference the career is tuned on is noise. From race 9, B3's margin is about 1.3 %, about 1.2 s on this sprint.

**The ask** (to the gameplay owner, as a change to A2):
- For gates with spans of 150 m or more, let rivals glide 3 s apart.
- Block a rival's line-up only while the player is 220–320 m out **and** on course to be refused (`gateReason` would object at the player's current speed and heading), not merely while the player is unlatched.

**The test:** a Sundown Run with the player 1.5 s behind the leader at the tunnel. At least 3 rivals must glide the leap, and no glide may cause a respawn.

**If G1 is refused,** the sprint is "glide or lose". career-sim run with the gates (7.3) will show it, and B5's offer of a demo run after three losses is the only safety valve.

### 7.2 Rivals launch slowly (G2)

**What happens.** `ai.ts` 203–208 raises a committed, lined-up rival's target to at least 33 m/s (119 km/h) inside 75 m of the lip. Everywhere else it follows the profile, and the profile brakes for the road round:
- at the leap, to 79 km/h at the lip, because the Ledge's corner (R 23 m, +88°, 50 km/h) starts at s 2,082;
- at the gully, to 72 km/h, because of Gully Corner's 61 km/h.

So a rival brakes from 246 km/h in the tunnel to about 119 km/h at the lip, while a player launches at 150–200 km/h. The player gains about 1.5–3 s per leap, from the glide's speed and the braking skipped. That is more than the hard tier's whole margin.

**The ask:**
- Once a rival is committed and lined up, ignore the profile's braking for the road round from the run-up's start, 170 m out.
- Target min(55 m/s, the profile's speed where the run-up starts): about 44 m/s at the leap.

**The test:** rivals' lip speed is at least 40 m/s at the leap.

### 7.3 The hard tier's margin

B3 calibrated the margin without boost or flights: 2.7 % at race 4, 1.3 % from race 9. On a 94 s sprint with four flights, one heavy landing or one overshoot after R1 costs about that much.

**The check.** Run `scripts/career-sim.ts` with boost, flights and `GATES=1` on Sundown Run, First Light and Lantern Night, after G1 and G2. The gameplay doc's section 7 says to adjust the 0.91 base if the race-4 margin falls outside 2–4 %.

### 7.4 R0 is a pack flight

At about 14 s the field is still bunched after Depot Corner, so six cars fly the full-width kicker 1–2 s apart.

**The risks:**
- contact in the air;
- a car landing on another;
- a nose-down landing into the next car's tail.

A6's target, "no flight causes a respawn", must hold here specifically.

**The test:** 20 seeded autopilot starts. Count air contacts and respawns between s 301 and 421.

**The fallback**, for the sprint only, if contact is common: move R0 to sprint s 400. That is still inside its run (244–556), and the field is more strung out by then. The loop's run ends at 324, so the loop keeps 280.

### 7.5 Depot Corner from a standing start

**What it is.** The first corner (R 28 m, −84°, 57 km/h) comes 9.6 s in. Six cars from three rows brake from 115 km/h at s 170 on packed earth.

**The risk:** first-corner contact. B4's fair contact softens it.

**The check:** count lap-1 contacts in the same 20 runs.

### 7.6 Wash Turn

**What it is.** R 18 m, +44°, 49 km/h, on a −7.3 % drop off the bench into the wash. It has no visible barrier: the cutbanks are the edge.

**The risk.** Rivals brake from 238 km/h at s 580 to 60 km/h at s 820, the last stretch downhill at −5 to −7 %, so watch for overshoots into the cutbanks.

### 7.7 R1's landing for a boosted player

A boosted car flies the full 90 m and lands at about s 1,012. It then needs about 9.9 m/s² (1 g) of braking for the Bends' first two corners:
- s 1,058: R 86 m, 123 km/h;
- s 1,094: R 71 m, 105 km/h.

That is the risk and the reward of boosting into R1. The AI doesn't boost there (A6: no braking zone in the next 120 m), so it is a player matter. The validator passes at the expected speed.

### 7.8 The tunnel line-up

**What it is.** The profile peaks at 246 km/h at s 1,860, inside the bore: 19 m wall to wall, 13 m of road, 7 m clear at the centre line. Rivals line up 80–170 m before the lip, at s 1,910–2,000, so the line-up starts inside the tunnel, moving to the left lane (lat −5.3) at over 200 km/h.

**The risk:** contact with the lining.

**The test:** no wall contacts in the bore over 20 runs.

**The fallback:** a per-gate line-up start at the portal, an ask to the gameplay owner.

### 7.9 The gully's run-up lane

**What it is.** The gate's lane is 6 m right of the centre at the lip (2 m at s 912). Meanwhile the road turns left through Gully Corner's second part (s 934: R 26 m, −71°).

**The risk.** The AI's "lined up" test is |lat − lane| < 2.5 m. A rival on the racing line, on the inside, is never lined up and never commits, so it pays 9.4 s every lap.

**The test:** with `airWill` 1, count rival glides per lap. A6 asks for at least one glide in a race. On this loop the bar should be one a lap, or the circuit events turn on the gate alone.

### 7.10 The gully landing runs straight into Boot Hill Bends

**What it is.** The landing (s 1,252.7, profile 92 km/h) meets the first bend at s 1,255 (R 51 m, 93 km/h). A rival landing at about 119 km/h must brake at once.

**The risk.** The landing gap's walls are solid, so the risk is a wall hit, not a fall.

**The check:** count wall hits.

### 7.11 Lantern Night: reading the road and lapping

**Reading the road.** The loop may have at most four lamp pools (`lampZones`): Main Street's two, Church Corner's and L10's gully run-up. The Rail Run, Stockyard Turn and the Chute Straight are dark, so the braking points for Stockyard Turn and Gully Corner rely on headlights. The AI is unaffected. For players, this file adds reflective marker posts on those two corners to M6 (10.2).

**Lapping** is unlikely. A lap is about 50 s, and even a rival who misses the gully gate on every lap loses only about 37 s over the four.

---

## 8. The first 30 seconds

The Sundown Run is the city's first race (`FIRST_EVENT`). Times are AI pace; a first-time player is a second or two later at each beat.

| Time | s | The beat | Boost, tips, radio, crowd |
|---|---|---|---|
| Before GO | | LAYOUT 5.1's title shot: the hotel's gold balconies and the church steeple. Then the countdown, with the water tower and Broken Bow Mesa ahead, four blades of sun across the street, and a tumbleweed at "3". | |
| 0–2.2 s | 14–36 | **GO.** The Sundown Mail whistles and pulls out. Six cars leave in their own dust. | The start crowd cheers (0.8). The bar starts empty: only the career's very first race, Japan's, starts at 0.6 (B1). |
| 3–7 s | 50–164 | Under the bunting, through the sun's blades. The train's steam crosses the top of the frame. | |
| 7.7 s | 170 | Braking for Depot Corner. | `ramp1` and `rampAhead` fire 150 m before R0, here in the braking zone. G5 moves them to the corner's exit. |
| 9.6 s | 215 | **Depot Corner** (left, R 28 m) and the first flare. | A 2–2.5 s drift here fills about 0.24 of the bar: at the corner's 16–22 m/s the speed factor is only about a half. That is enough to start a boost (0.1) out of the corner, at about 11 s. |
| about 14 s | 316 | **R0, the Tie-Pile Jump.** Six cars in the air beside the train, with the sun in the ring. | The "Wing out!" banner and Tess's `launch` line; "Ring +300" (+3 m/s). |
| about 16 s | 385 | **Landing.** "Clean landing +BOOST", a 1.75 s burst down the Rail Run. | The big-flight horn and cheer (2.0 s in the air). `drift2` shows when the bar first runs dry after a boost. |
| 15–24 s | 385–780 | **The Rail Run.** The Mail level on the right, tumbleweeds across the road, the second saguaro on the left, the Washout Trestle ahead. | Rivals boost on this straight (A6), and so can a player with bar left. |
| 25.5 s | 805 | **Wash Turn**, down onto the sand. | |
| 28.7 s | 870 | **Under the Washout Trestle**, with the Mail's coaches overhead. | |
| about 30 s | 922 | **R1, the Slickrock Ramp**, toward Broken Bow Mesa: the second flight and the second ring. | |
| 35.2 s | 1,114 | **Prospector's Bends.** | `driftZone`: "Prospector's Bends! Every slide counts double up to the mine." |

**What a judge gets in 30 s:**
- a gold-rush street and its crowd;
- a steam train that races the field, then crosses over it;
- the sun dead ahead;
- two flights through two rings;
- a boost from the bar and a burst from the landing.

**The bar starts empty here.** The first boost comes from the Depot Corner drift, at about 11 s, or from R0's landing burst, at about 16 s. Tips show once per save, so a player arriving from Japan has seen them all. But a fresh save that starts here, in Quick Race say, never sees `boost1`: it needs the bar at 0.1 half a second after the green light (A8). And `drift2` waits for a boost to run the bar dry. G5 asks for `boost1` to fire the first time the bar reaches 0.1 instead.

**A10's browser check** (`scripts/playtest-flight.mjs --strict`):
- The flight-before-40 s check passes, with R0 at about 14 s.
- The boost-before-10 s check is A10's rule for career race 1, which starts at 0.6. Run here, it fails by about a second, since the first boost comes at about 11 s. Set the bar to 0.6 through the test hook if `__dw` allows it, or read that line as a note.

**The Goldspur Loop's first 34 s** follow the same road to s 300, with R0 at about 14 s. Then come:

| Time | Beat |
|---|---|
| about 19 s | Stockyard Turn |
| about 24 s | R3 and the Chute Ring |
| about 26 s | `gateAhead` |
| about 31 s | Gully Corner |
| about 34 s | the gully glide |

So the loop gives three flights in 34 s.

---

## 9. Performance by quality level

### 9.1 Against the baseline

The framework's budget (2.11):
- **Medium** at or under B: about 190–200 draw calls, main and shadow passes, for the full field.
- **Triangles** at most 5 % over the coast's baseline.

**Draws on Medium, against the coast:**

| | Draws |
|---|---|
| **Freed:** the sparse desert's scenery (78–112 down to 33, or 19 with W6; ATMOSPHERE 11) | 45–79 |
| **Freed:** the coast's extras (LAYOUT 8) | about 14 |
| **Added:** the city's own (LANDMARKS 14, LAYOUT 8, ATMOSPHERE 11) | 15–21, +2–4 shadow (the 21 is First Light, with its mist) |
| **Added:** gameplay: kickers, rings and boost flames, none casting shadows (A7) | 3 |
| **Added:** crowd figures | 1 |
| **Net** | **about 30–70 draws under B** (59–93 freed, 21–29 added) |

**Triangles on Medium, against the coast:**

| | Triangles |
|---|---|
| **Freed:** the coast's scenery, 177–387k down to the desert's 22k | 155–365k |
| **Added:** the city's own, in its worst view | 70–100k |
| **Added:** gameplay | about 4k |
| **Added:** figures | 7.2k |
| **Net** | **well under the baseline** |

### 9.2 The worst view on Medium, in absolute terms (estimate)

| Source | Draws (main + shadow) | Triangles in view |
|---|---|---|
| Engine: terrain, road, barriers, gantry, sky, six cars, tyre effects. This is B (190) less the coast's scenery and extras. | 64–98 | 210–420k |
| Scenery cells | 33 (19 with W6) | 22k |
| The city's own | 15–21 (+2–4) | 70–100k |
| Gameplay: kickers, rings, flames | 3 | about 4k |
| Crowd figures | 1 | 7.2k |
| **Total** | **about 118–160** | **315–555k. The worst real frame (the grid or Depot Corner) is likely 430–450k.** |

The top of the triangle range adds every source's worst view, and those never coincide (ATMOSPHERE 11 makes the same point). Japan's step-0 playtest gives the engine's real row. Either way, Medium keeps about 30–80 draws of headroom under the 190–200 target. That headroom also covers the figures' shadow draw on High, and whatever the playtest finds that these estimates missed.

### 9.3 By preset (what this file adds, plus the engine's settings it relies on)

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Shadow map, extent (`quality.ts`) | 1024, 45 m | 2048, 60 m | 2048, 75 m | 4096, 90 m |
| Particle scale (`quality.ts`): landing puffs, ring flashes, wheel dust | 0.4 | 0.7 | 1 | 1.3 |
| Gameplay draws: kickers 1, rings 1, flames 1 | 3 | 3 | 3 | 3 |
| Do kickers and rings cast shadows? | no | no | no | no |
| Ring tori: segments, and triangles for the sprint's 4 rings | 24 × 6, 1.2k | 48 × 8, 3.1k | 48 × 8, 3.1k | 64 × 10, 5.1k |
| Crowd figures (cap; sprint / loop) | 40 (40 / 40) | 120 (116 / 102) | 200 | 260 |
| Crowd draws (+ shadow) | 1 (0) | 1 (0) | 1 (+1) | 1 (+1) |
| Crowd motion | still | cheers | cheers and idle | as High |
| Kicker lanterns (M6) | emissive only | emissive and halos | as Medium | as Medium |
| Draw-call budget for the whole frame, full field (LAYOUT 8) | ≤ 0.8 B | ≤ B | ≤ 1.2 B | ≤ 1.45 B |

### 9.4 What Low drops, and what it keeps

**Low drops** (from LAYOUT 8, LANDMARKS 13 and ATMOSPHERE 11, plus this file's own):
- the dust devils, the mirage, the telegraph wires and the wagon camp;
- the lamp halo sprites, folded into the emissive;
- cattle down to 20, tumbleweeds down to 6, and half the horses;
- every second bunting string;
- the Sundown Trestle's full detail beyond 150 m, and the gorge's LOD0 (LOD1 always);
- the production extras: side windows, rear stairs, laundry and extra props;
- steam and smoke particles, to half (250 at most);
- cut-outs, drawn as opaque boards;
- wheel dust, at half rate;
- crowd figures, except at the start, the finish, the gates' rims and the church fence;
- crowd motion: the figures stand still;
- ring detail, down to 24 × 6.

**Low keeps everything that plays or tells the story:**
- every kicker and ring;
- the gates' dress and their signal lanterns;
- the rims;
- the Sundown Mail;
- the crowds at the start, the finish, the gates' rims and the church fence (40 figures);
- every crowd sound spot (sound doesn't depend on the preset).

### 9.5 Size and load

- **Gameplay data** (ramps, rings, crowds, set pieces): under 5 kB.
- **The figure's mesh** is built in code: under 10 kB of geometry, with no textures.
- **Building** the figures and rings takes under 2 ms, so they can be built before the first frame.
- **No downloads.** The first frame stays well under 40 MB and the build far under 150 MB. The city as a whole is code only (LAYOUT 8, LANDMARKS 14).

### 9.6 If Medium is over budget, cut in this order

1. Crowd figures from 120 to 80. That saves 2.4k triangles but no draws.
2. Ring tori from 48 × 8 to 32 × 6.
3. ATMOSPHERE 11's list, starting with W6's bigger scenery cells (−14 calls).
4. LAYOUT 8's list.

The 3 gameplay draws are A7's fixed budget.

---

## 10. Every proposed change

### 10.1 To LAYOUT.md (each needs the layout owner's OK)

| # | Change | Section |
|---|---|---|
| L1 | Add R0, the Tie-Pile Jump: sprint s 316, loop s 280, `'planks'`, full width. | 2.5 |
| L2 | R1: s 960 → 922, full width, `'stone'`. | 2.5 |
| L3 | R2: s 3,034 → 2,960, full width; the culvert moves with it. | 2.5 |
| L4 | R3: s 700.4 → 610, full width. | 2.5 |
| L5 | Drop R4, the Ore-cart Plank. | 2.5 |
| L6 | Rings in the contract's forms: A unchanged; B and C moved onto their flights; Tie-Pile, Slickrock and Gully new. | 2.1, 2.4 |
| L7 | Drop 6.3's `lane` field. | 2.1 |
| L8 | Set pieces with spots, replacing 4.8's table: adds s 316 and moves the loop's 700 to 610. | 5.2 |
| L9 | `crowds` data on both routes. | 2.1, 4.1 |
| L10 | A fourth lamp pool on the loop: s 890–960, right, 30 m spacing (the gully gate's run-up). | 1.2 |
| L11 | The cup: Lantern Night replaces Noonday Hot Lap. Noonday and Dust Devil Run stay spares. | 1.1 |
| L12 | The radio: `wingFull_*` re-keyed to `gateAhead_*`, plus the new lines. | 1.5 |
| L13 | 6.10: the landing gaps are solid to cars on the ground, so no landing-gap respawn is needed. The lip gaps' rule is G3. | 3.1 |
| L14 | The tunnel camera spot moves to (−1452, 156.5, −571.5), and its note says it is outside the portal. | 5.2 |

### 10.2 To LANDMARKS.md and ATMOSPHERE.md

| # | Change | Owner |
|---|---|---|
| M1 | R0's dress: a tie stack, a handcar on the line, and the section gang's six figures, 4 m clear of the corridor. | LANDMARKS |
| M2 | R1's slabs and talus move 38 m south. | LANDMARKS |
| M3 | R2's culvert headwalls and wash bed move 74 m up the Grade, to s 2,960. | LANDMARKS |
| M4 | R3's chute fence and pen gate move 90 m north, beside the pens. | LANDMARKS |
| M5 | The crowd figure (LANDMARKS 9's proposal) and the group counts in 4.2. | LANDMARKS, once G6 names an owner |
| M6 | Lanterns on posts at each kicker (emissive, merged); reflective marker posts at Stockyard Turn and Gully Corner for Lantern Night. | LANDMARKS, ATMOSPHERE |

### 10.3 To the engine and the gameplay branch (through the lead)

| # | Ask | Owner | Priority |
|---|---|---|---|
| G1 | Rival gate access on long gates: 3 s apart; block a line-up only when the player would be refused. | gameplay (A2) | **high**: it decides the race |
| G2 | A committed rival doesn't brake for the road round on the run-up; targets about 44 m/s at the leap. | gameplay (A6), `ai.ts` | high |
| G3 | The fall trigger and the respawn rule (3.3), plus `'water'` for the river. | gameplay (`race.ts`), layout (`Land`) | **high**: players can get stuck |
| G4 | `SetPiece.at`, `look` (LAYOUT 6.5) and `side` for `'glide'`. | the lead (`director.ts` is Japan's) | medium |
| G5 | Tips and radio out of braking zones: `ramp1` and `rampAhead` at the corner's exit (sprint s 240, loop s 204). On the loop, `gateAhead` waits for R3's landing banner. And `boost1` fires the first time the bar reaches 0.1, not only at the green light, so a save that starts in this city still learns the boost (8). | gameplay (A8) | low: the tips show once per save |
| G6 | An owner for the crowd figures; a test-only capture hook (gate gap 2 s, `RIVAL_CLEAR` 0, through `__dw`). | the lead | medium |

---

## 11. Verification

Run these once the routes are built. Every browser run is headless Playwright with `--mute-audio`, and no test plays sound.

1. **Ramp spots.** `npx tsx scripts/ramp-spots.ts wildwest-sundown` and `… wildwest-goldspur`. R0, R1 and R2 (and the loop's R0 and R3) must fall inside the runs listed in 2.5, with no ring problems.
2. **Unit tests.** `npx vitest run`:
   - the contract test checks every route's placements;
   - `radio.test.ts` accepts the scoped keys.
3. **Medal targets.** `GATES=1 npx tsx scripts/time-events.ts` on the five events, to replace the targets in 1.1. Then the time-trial targets (`tt-targets`) for both routes.
4. **The browser check.** `node scripts/playtest-flight.mjs --strict` on `wildwest-sundown-run`:
   - a flight before 40 s;
   - a boost before 10 s, which holds only with a 0.6 starting bar (see 8);
   - draw calls at most 3 above `?noPlacements`;
   - the three screenshots.
5. **Career balance.** `scripts/career-sim.ts` with the gates on, before and after G1 and G2 (7.3).
6. **This file's checker.** `gp/check-gp.ts` reads LAYOUT's prototype `Track`. Re-run it if the built routes differ:

   ```
   cd gp && node_modules/.bin/tsx check-gp.ts proposal.json cams.json
   ```

7. **New tests** (proposed):
   - **Solid landing gaps.** Drive wide at sprint s 2,392 and loop s 1,195: no car falls.
   - **G3.** A car dropped through the leap's lip gap respawns at about s 2,037, on the lane. A car that respawns on the road round stays on it.
   - **G1.** At least 3 rivals glide the leap with the player 1.5 s behind.
   - **R0.** 20 seeded starts: no respawns, and air contacts counted.
   - **The tunnel.** No wall contacts during line-ups.
   - **Rings and the sun.** A test pinning each event's `sunYaw` and hours, like Japan's DIAMOND test. It holds the sun inside the Sundown Ring and the Gully Ring, using the measurements in 2.4.

---

## Appendix: the scratch files (`gp/`)

| File | What it is |
|---|---|
| `check-gp.ts` | Builds both routes with LAYOUT's prototype `Track` (`../scripts/`). Then: the ramp windows and the layout's own ramps against the contract; scans; the proposal through `validateRamps` and `validateRings`; overhead structures; the speed profile at the hard places; the camera spots' clearance and lines of sight; the sun against every ring for each event. |
| `check-gp-output.txt` | Its output, with both routes "all pass". |
| `proposal.json` | The ramps and rings in 2.1. |
| `cams.json` | The camera spots S1–S14 and C1–C5. |
| `where.ts` | Prints route points (`pt:route:s`, with the compass bearing, half-width, profile speed and grade) and the nearest road to a world spot (`near:route:label:x:z`). |
| `placements.ts`, `track.ts` | A copy of the gameplay contract, and a re-export of the layout's `Track`, so the checker type-checks here. |
