---

## 5. The first 30 seconds

The first event is `wildwest-sundown-run` (section 7), at 18.55 h. Times are AI pace from section 2.5 (Appendix F). A first-time player is a little slower, so each beat lands a second or two later.

### 5.1 Before GO

**The title shot.** In the framework's `TitleShot`: `title: { side: -1, lookUp: 1.4 }`.
- **Where the camera is.** The hero camera stands ahead of the car and to its left (the west side), 7.8 m out. It swings 7–34° off the car's nose and looks back south-south-east down Main Street. `lookUp` aims 1.4 m above the car's root instead of 0.7 m, which tilts the frame up about 5° to take in the hotel's balconies.
- **The light.** The sun is 7.3° up at 267°, over the camera's right shoulder and behind the saloon row. At that height every false front on the west side throws its shadow right across the street; the saloon's is 86 m long. So the grid sits in warm shadow.
- **In frame:**
  - the car, in shadow, with the lit hotel reflected gold in its paint;
  - behind the car, the Goldspur Hotel. Its top storey and false front are gold above a shadow line about 6.6 m up, with spectators on its balconies in the sun;
  - the start crowd on the hotel's boardwalk, in shadow, and dust hanging in the air;
  - down the street, the church's white steeple in full sun, 175 m away;
  - beyond the town, the painted badlands and Sentinel Butte's 90 m tower (1.8 km, 4° up), lit from the side.
- **The grid in the light.** The back row (s 14) stands just south of the saloon's corner, so it is in the sun. The front rows are in the saloon's shadow.

**The countdown** (the chase camera behind the car, looking north up the street):
- **Dead ahead** is the water tower, about 270 m away and 4° up, with GOLDSPUR on its tank and its spout swung over the track. Behind it, Broken Bow Mesa's 90 m red cliff fills the end of the street about 1.5 km away, from about 2° to 6° up. The low sun lights it from the side, so its buttresses throw shadows.
- **Overhead**, bunting crosses the street every 25 m from s 60 to 180.
- **Four blades of low sun** cross the street through the alleys of the west row, and the bunting catches the light in them:

  | Alley (z) | s |
  |---|---|
  | 17 to 27 | 50–60 |
  | −15 to −1 | 77–91 |
  | −52 to −41 | 117–128 |
  | −88 to −80 | 156–164 |

  The street is in full sun from s 180, where the west row ends. `LANDMARKS.md` keeps those alley mouths open for 30 m behind the facades.
- **On the right**, steam from the Sundown Mail rises over the east row's roofs. The depot itself is hidden behind the east row.
- **At "3"**, a gust rolls a tumbleweed off the saloon's boardwalk. It crosses about 12 m in front of the pole car, is mid-street at GO and is gone a second later. This is the scripted crossing in 4.7.
- **At GO**, the Sundown Mail whistles and pulls out (4.6).

### 5.2 After GO

| AI time | s | Speed | What the judge sees |
|---|---|---|---|
| 0–2.2 s | 14–36 | 0 → 39 km/h | Six cars leave the line in their own dust (6.8), between the crowds at the saloon and the hotel. |
| 3–7 s | 50–164 | up to about 110 km/h | The four blades of sun flick light and shade over the car. It passes under the bunting and along the boardwalks. The water tower grows dead ahead, and the train's steam drifts across the top of the frame from the right. |
| 7.7 s | 170 | 115 km/h | Braking for Depot Corner, with the water tower 130 m ahead. The depot, the platform and the idling locomotive are on the right. |
| 9.6 s | 215 | 66 km/h | **Depot Corner** (left, R 28 m). The car swings to face due west, and the sun fills the windscreen, 7° up and 2–3° left of dead ahead: the first flare. The Sundown Mail's locomotive passes under the water tower's spout, about 80 m off to the right. The replay's crane camera is here (4.8). |
| 13.6 s | 300 | 108 km/h | **The Rail Run.** The Sundown Mail runs alongside on the right, 62–74 m off and keeping pace, its steam streaming back east, with telegraph poles ticking past beyond it. The stockyards are on the left: cattle, pens and dust. The first hero cactus (13 m) stands black against the gold sky, ahead and to the right, and Broken Bow Mesa's south face is on the right the whole way. The sun is 6.7° up and 2° left of dead ahead. |
| 15–24 s | 350–780 | flat out | Tumbleweeds bounce across the road with the wind (x −150 to −450). The second hero cactus (14 m) passes on the left, and the Washout Trestle shows ahead and to the right, across the wash. |
| 25.5 s | 805 | 54 km/h | **Wash Turn**, right in two parts, off the bench and down onto the sandy floor of Long Wash, between cutbanks. |
| 28.7 s | 870 | 101 km/h | **Under the Washout Trestle** (10.5 m headroom), with the Sundown Mail's coaches crossing overhead: the field races under the train. The replay's low camera is here. |
| 31.3 s | 960 | 148 km/h | **R1 Slickrock Ramp**, the first jump: a sandstone ledge across the wash. About a second and 40 m in the air, landing on the sand at s 996–1,026 in a puff of dust. |
| 35.2 s | 1,114 | 107 km/h | Into **Prospector's Bends**. The drift zone starts, the radio calls it, the boost bar starts to fill, and the Reef's red wall stands ahead. |

**Why it works.** In half a minute the judge sees:
- a whole gold-rush street with its crowds;
- a steam train that races the field and then crosses over it;
- the sun dead ahead over red rock;
- tumbleweeds;
- a jump.

A new beat arrives every 4–7 s. Then come the drift zone at 35 s, the tunnel at 53 s and the Sundown Leap at 60 s.

**On the Goldspur Loop**, the first 15 s are the same: Main Street, Depot Corner and the Rail Run. Then come the stockyards on both sides, R3 and its ring on the Chute Straight, and the gully gate at lap s 954.

---

## 6. Engine requests (through the lead)

Every request is additive: an optional field with a default, as the recipe asks (1.11, step 7).
- **The city needs:** 6.1, 6.2, 6.4, 6.7, 6.8 and 6.10.
- **Nice to have:** the rest.

Each request has a fallback, so a refusal changes the look and never the layout.

### 6.1 A road tunnel

The new field is `RouteDef.tunnels?: { from: number; to: number; name: string }[]`. Last Chance Tunnel is `{ from: 1758, to: 1966, name: 'Last Chance Tunnel' }`.

**Height and terrain**
- Inside the span, `Track.terrainHeight` returns the natural ground (the rock above the bore), not the carved road. The prototype's `track.ts` already does this; apart from the land import, that is its only change from the game's copy.
- The terrain is not carved inside the span. At each portal, the fine mesh (the boxes in 3.6) makes the cliff face. A portal mesh, a timber frame with a rock collar, hides the seam between the face and the road's cutting.

**The lining**
- The bore is 19 m wide and 7 m clear at the centre line, with its walls on the wall line.
- Timber sets stand every 4 m (instanced).
- Lanterns hang every 24 m, from `lampZones`.

**Light**
- A cover factor runs from 0 to 1 along s: 1 inside, ramping over 15 m at each portal.
- It dims the sun and sky light on the cars, the road and the camera's exposure, and turns off the sun's shadows inside. The shadow map is too coarse to darken a bore by itself.
- Leaving the west portal, the exposure overshoots for half a second: the burst into the sun.

**Cameras**
- Inside the span, the chase camera stays below the lining's ceiling (0.8 m under it) instead of above `terrainHeight`, which there is 30 m of rock.
- The TV planner never puts a camera inside, except the set piece at the west portal (4.8).

**Unchanged**
- Collision walls and the AI.
- No wing gate or ramp flight uses the bore; R4 stays off (2.3).

**check-world:** skip the "ground above the road" warning inside a tunnel. Scenery may stand on the rock above it.

**Fallback: the Last Chance Slot.** With no `tunnels` field, the road is carved through the Reef as an open slot:
- 208 m long and 30–45 m deep, with near-vertical walls in the fine mesh;
- timber cribbing on the walls;
- three timber portal frames over the road, as `arches` of a `portal` style at s 1,762, 1,862 and 1,962. Their lintels are 7 m over the road, set into the walls.

With the sun 3–4° up, the slot is in deep shadow, so the burst into the sun at its west end still works. From the mine yard it reads as a second notch, beside the railway's Cut.

### 6.2 Fixed props over a road

The new field is `PropFixed.overhead?: { clear: number; legs: [x: number, z: number, r: number][] }`.

These span the sprint:

| Structure | Headroom |
|---|---|
| Washout Trestle | 10.5 m |
| Ore tramway | 12 m |
| Each tunnel portal | 7 m |
| Sundown Arch | 34 m |

**What's asked:**
- check-world's arch rule (1.9 c) covers them:
  - legs at least 2.5 m beyond the wall line, and at least 8.6 m from any glide line;
  - the underside at least 6.5 m above the highest road point under it, and at least 4 m above any ramp flight.
- The TV planner's blockers take one band per leg, not the whole box.

Narrows Bridge's truss is a `dressedSpans` dress, not a prop. Its portal bracing clears the deck by 6.5 m.

**Fallback:** check-world lists them as named exceptions, as `check-ww.ts` does (Appendix C).

### 6.3 Ramp lanes

`RampSite.lane?: -1 | 0 | 1`:
- −1 is the left lane;
- 1 is the right lane;
- 0, the default, is the whole width.

| Ramp | Lane |
|---|---|
| R1 | left |
| R2 | both |
| R3 | right |
| R4 | right |

**Fallback:** every ramp across the whole width. Every straight reach in 2.3 still holds.

### 6.4 A ring backdrop

The new field is `BackdropDef.ring?: [x: number, z: number, y: number][]`, used with kind `'ridge'`. Here it holds `HORIZON_RIDGE` (Appendix J): a closed loop of 45 ridge points at 7–8.5 km.

**How it's drawn:**
- one strip mesh, from a base at 60 m (below the lowest far ground; the playa is at 104 m) up to each point's height;
- subdivided along the loop, with a little noise on the crest: 4 segments per span on Low, 8 on Medium and High, 12 on Ultra;
- drawn like Japan's backdrop: after the sky, at the far plane;
- hazed toward the fog colour, by 0.85 at the base and 0.6 at the top.

**Cost:** 1 draw and about 1.5–3k triangles.

**Fallback:** Japan's single `ridge` backdrop, covering only the western arc: the Ember Range, from 215° to 325°, which carries the sunset. In every other direction the view then ends at the far terrain's edge, in haze.

### 6.5 Set-piece camera spots

The new fields are `SetPiece.at?: [x, y, z]` and `look?: [x, y, z]`, for the spots in 4.8. Without them, the director chooses its own spot for each kind.

### 6.6 Mesa cliff skirts and fine cells

**Cliff skirts**
- The far terrain's 32 m cells round the mesas' 44–110 m cliffs into hills.
- So each mesa gets a skirt: its rim outline, extruded down from the cap to the cliff's foot. The outline is the same superellipse and noise as `mesaHeight`.
- The skirts are painted with the strata by world height (3.6).
- Each skirt sits 0.5 m proud of the heightfield's cliff, and hides it at every distance.
- All 11 mesas are one merged mesh: about 7k triangles, 1 draw and 1 shadow draw.

**Fine cells.** The framework already has `land.fine`. This city needs:
- 4 m cells in the boxes listed in 3.6. The gorge's box is then about 12k triangles.
- 2 m cells in the gorge from z −700 to −490, if its walls look soft at 4 m.

### 6.7 The scripted train

**The hook.** The world's art extras get `update(dt, ctx)`. `ctx` carries:
- the player's progress along the route, which every replay records;
- the race clock;
- the phase: title, countdown, race or finished.

**How the Sundown Mail moves**
- Its target along the line is a piecewise-linear function of the player's s: the table in 4.6.
- It follows the target within its caps: 36 m/s, accelerating at 2.2 m/s², braking at 1.5 m/s², and never below 3 m/s after GO.
- Its motion is integrated in fixed 1/60 s steps from GO.
- A replay rebuilds the train from the recorded progress, so the replay format doesn't change. A skip re-integrates from GO; 100 s is 6,000 steps, which is trivial.

**Other times**
- **Title and countdown:** at the platform, with steam up.
- **Photo mode and pause:** frozen.
- **The Goldspur Loop:** it stays at the platform with steam up, and whistles as the leader passes Depot Corner on the last lap.

It never comes within 39.5 m of a corridor, so it needs no collision.

**Fallback:** run it on time instead: it leaves at GO and runs at 25 m/s. The beats then land at AI pace only.

### 6.8 Desert effects and a dirt road

- **Tumbleweeds** (1 instanced draw):
  - They roll with the wind along the four lanes of 4.7, following `land.height` with small bounces.
  - They are seeded from the race clock, so replays match.
  - A car that hits one breaks it into a puff of twigs (particles), with no effect on the car.
  - There are 6 on Low, 12 on Medium, 24 on High and 32 on Ultra.
- **Dust devils** (1 draw for all three):
  - Each is a soft sprite column, 60–80 m tall, with a ground skirt of dust.
  - It wanders inside its box (4.7) and drifts with the wind.
  - They are off on Low.
- **Wheel dust.** The smoke in `tyreFx.ts` gets a city colour and a dust mode:
  - a light plume from every car on the packed-earth road above about 60 km/h;
  - heavier when sliding;
  - a puff on every landing after a jump or a glide.

  The new field is `kit.dust?: { colour: string; rate: number }`; here the colour is `#c9a477`.
- **A dirt road.** The new field is `kit.road?: { colour: string; centreLine: boolean; edgeLines: boolean; ruts?: string }`.
  - Here it is packed earth, `#a8835a`, with darker wheel ruts and no painted lines.
  - Grip and handling stay exactly as they are.
  - Narrows Bridge keeps its dressed span's deck of planks.

**Fallbacks:** asphalt tinted a warm tan with the lines off, and dust from the existing tyre smoke, tinted.

### 6.9 Dust in the weather

The new fields are `WeatherKey.dust?: number` and `CitySky.dust?: string`. Dust:
- mixes the fog colour toward the city's dust colour, `#b8875a`;
- adds fog density;
- dims the sun's disc to a red coin.

It is for the spare dust-storm event (section 7), and at 0.1 over the flats for a mirage haze.

**Fallback:** fog alone.

### 6.10 Respawn after a fall

**Where cars can fall.** The collision walls hold everywhere except at the gate gaps, so a car can only fall at a gap:

| Into | Gap | Side |
|---|---|---|
| Sundown Gorge, at the lip | s 2,062–2,108 | left |
| Sundown Gorge, at the landing | s 2,406–2,492 | left |
| Rattlesnake Gully's floor | s 936–969 and 1,207–1,261 | right |

Two things are needed from the gameplay branch.

**A fall trigger.**
- A car that is off the corridor and more than 6 m below the road for 1 s respawns.
- `minY` isn't such a trigger: it is the road's floor in `Track`.
- The gully's floor is only 12 m down, at 108 m.

**Where the car goes back.** Today's `respawn()` steps back out of a glide shortcut. Take a car that runs wide on the west-rim corner (s 2,392) and drops through the landing gap: it would go all the way back to the lip at s 2,080. The rule should depend on which gap the car fell through:
- **The landing gap.** The car has already driven the road round, so it goes to the end of the shortcut (the landing, s 2,492), facing on.
- **The lip's gap.** The car tried the glide, so it goes back to the lip, as now.

The gully works the same way: s 1,261 for its landing gap and s 954 for its lip.

### 6.11 The street behind the grid

Main Street carries on 34 m south of the first control point, from z 76 to 110, as a flat packed-earth apron with its boardwalks.
- The city art draws it. It has no collision and no AI.
- The hero shot looks back south, so it sees a street and the church, not a road end.
- The sprint has no closure at the start.

### 6.12 Barriers on one side (optional)

The new field is `barrierZones[].side?: 1 | -1`. It gives a timber guard rail on the rim side, with none on the cliff side, in two places:
- the Ledge, s 2,108–2,186, on the left;
- the west rim road, s 2,296–2,392, on the left.

**Fallback:** `none`, as now. The invisible walls hold.

---

## 7. Events (suggested)

`GAMEPLAY.md` and `CITY.md` own the events. These are the layout's suggestions, matched to the light and the routes. They follow the framework's rules (1.10):
- ids are prefixed `wildwest-`;
- races have 5 rivals;
- sunset events have `deadline === sweep.to`;
- one championship lists exactly these events;
- `firstEvent` is a race.

**The championship:** `wildwest-cup`, "Sundown Cup", with the bonus the lead sets for every city.

**The events:**

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `wildwest-sundown-run` | Sundown Run | sprint | `wildwest-sundown` | 1 | 18.55 → 19.15 | `clear(0.1)` | 0.0816 | 5 |
| 2 | `wildwest-first-light` | First Light | circuit | `wildwest-goldspur` | 3 | 5.6 → 6.67 | `DAWN_HAZE` | −0.0905 (solved) | 5 |
| 3 | `wildwest-prospectors-drift` | Prospector's Drift | drift | `wildwest-sundown` | 1 | 16.6 → 17.4 | `clear(0.15)` | 0.0816 | 0 |
| 4 | `wildwest-noonday` | Noonday Hot Lap | timeattack | `wildwest-goldspur` | 2 | 12.0 → 12.4 | `HEAT` | 0 | 0 |
| 5 | `wildwest-beat-the-sundown` | Beat the Sundown | sunset | `wildwest-goldspur` | 3 | 18.6 → 18.97 (= `deadline`) | `clear(0.15)` | 0.0816 | 0 |

`FIRST_EVENT` is `wildwest-sundown-run`.

**Why each one:**
1. **Sundown Run.** The sky follows the leader. The sun sits inside Sundown Arch at the leap and drops into the Sundown Gap at s 3,686, 3.5 s before the line (4.4).
2. **First Light.** The sky also follows the leader:
   - lap 1 runs in blue twilight;
   - the sun comes up during lap 2;
   - as the leader flies the gully gate on lap 3, the sun crowns Lone Chimney Butte, just right of the church's steeple.

   The yaw is solved from the gully lip: the butte's top is 1,411 m away, at a bearing of 89.4°, 4.3° up (Appendix L).
3. **Prospector's Drift.** The sun is 31° → 22° up in the west-south-west, so the Bends' red walls are in full light. Points count along the whole run, and double in Prospector's Bends. A clean landing after the leap keeps the chain going.
4. **Noonday Hot Lap.** The sun is 54° up in the south. Shadows are short, except under the boardwalk awnings.
5. **Beat the Sundown.** The sky runs on time. The sun starts 6.6° up and touches the hills west of town at the deadline, as seen from the Rail Run: 1.5–1.9° up at 273° (Appendix L). It is the same evening sun as event 1.

**If the cup keeps to races plus one sunset event**, as Japan's does, use the two spares below in place of events 3 and 4. The drift and time-attack events then become extras.

**Spares:**

| id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals |
|---|---|---|---|---|---|---|---|---|
| `wildwest-dust-devil-run` | Dust Devil Run | sprint | `wildwest-sundown` | 1 | 17.2 → 18.2 | `DUST` (needs 6.9) | 0.0816 | 5 |
| `wildwest-lantern-night` | Lantern Night | circuit | `wildwest-goldspur` | 4 | 20.8 → 21.6 | `clear(0.1)` | 0.0816 | 5 |

- **Dust Devil Run:** a dust storm rolls in off the flats. It is clear in town, thick on the Grade and the Lake Road, with the sun a red disc in the brown.
- **Lantern Night:** kerosene lamps on the boardwalks, the blacksmith's forge, lanterns at the church and the depot, stars over the mesas and the water tower black against the sky.

**An alternative sunset event.** The sunset event could run on the Sundown Run instead: reach the dry lake before the sun drops into the Sundown Gap. Seen from the finish line, the gap spans 272.9°–277.0°. It would use sweep 18.7 → 19.1 (the deadline), with sunYaw 0.0873, which puts the setting sun in the middle of the gap. The cup then runs the sprint three times, so this file prefers the loop.

**Weather keys** (in `cities/wildwest/events.ts`; rain and wet are 0 throughout):

| Key | t | cloud | fog | dust |
|---|---|---|---|---|
| `DAWN_HAZE` | 0 | 0.2 | 0.45 | |
| | 0.5 | 0.2 | 0.2 | |
| | 1 | 0.15 | 0.05 | |
| `HEAT` | 0 | 0.05 | 0.03 | |
| | 1 | 0.08 | 0.04 | |
| `DUST` (spare) | 0 | 0.25 | 0.04 | 0.1 |
| | 0.45 | 0.5 | 0.2 | 0.5 |
| | 0.75 | 0.6 | 0.35 | 0.9 |
| | 1 | 0.55 | 0.3 | 0.8 |

`HEAT` adds `ATMOSPHERE.md`'s heat shimmer.

**Blurbs** (player-facing):
1. Sundown Run: "Race the evening mail train out of Goldspur, through the Last Chance Mine and off the rim of Sundown Gorge. The sun sets on the dry lake: be there first."
2. First Light: "Three laps of Goldspur at dawn, with the haze still in the gully. Fly it on the last lap and watch the sun come up over Lone Chimney Butte."
3. Prospector's Drift: "No rivals and no clock. Chain slides up the wash and through Prospector's Bends, then land the leap clean to keep the chain going."
4. Noonday Hot Lap: "Two laps of town with the sun straight overhead. Nobody's out in this heat but you."
5. Beat the Sundown: "Three laps before the sun touches the hills west of town. It won't wait for you."

**Radio** (suggestions, in `cities/wildwest/radio.ts`):

| Scope | id | Line |
|---|---|---|
| `start_wildwest-sundown-run` | `tess_ww_sundown_start_1` | The mail train leaves at GO. Beat it to the gorge, then beat the sun to the lake. |
| `start_wildwest-first-light` | `tess_ww_dawn_start_1` | First light in Goldspur. Three laps, and keep your eyes east on the last one. |
| `start_wildwest-beat-the-sundown` | `tess_ww_sundown3_start_1` | Three laps before the sun touches the hills. It won't wait. |
| `driftZone_wildwest-sundown` | `tess_ww_zone_1` | Prospector's Bends! Every slide counts double up to the mine. |
| `wingFull_wildwest-sundown` | `tess_ww_wing_sundown_1` | Wing's full. Straight out of the tunnel and off the rim: aim for the arch. |
| `gateRefused_wildwest-sundown` | `tess_ww_refused_1` | The gate stayed shut. Ledge, bridge, rim road: brake early for the bridge. |
| `glideClean_wildwest-sundown` | `tess_ww_glide_sundown_1` | Over the gorge and under the arch. That train never stood a chance. |
| `wingFull_wildwest-goldspur` | `tess_ww_wing_goldspur_1` | Wing's full. Straight on at Gully Corner and fly the gully. |
| `glideClean_wildwest-goldspur` | `tess_ww_glide_goldspur_1` | Clean over the gully. The rattlesnakes didn't even wake up. |
| `respawn_wildwest` | `tess_ww_reset_1` | Reset. Dust yourself off and go. |
| `win_wildwest-beat-the-sundown` | `tess_ww_sundown3_win_1` | Home before the sun touched the hills. Look at that sky. |

**Medal targets.** Once the routes are built, run:

```
GATES=1 npx tsx scripts/time-events.ts wildwest-sundown-run wildwest-first-light wildwest-prospectors-drift wildwest-noonday wildwest-beat-the-sundown
```

Estimates from this prototype's speed model (sections 2.4 and 2.5):

| Event | With the glides | By road |
|---|---|---|
| Sundown Run | 93.6 s | 108.7 s |
| First Light (3 laps) | about 2:32 | 3:01 |
| Noonday Hot Lap (2 laps) | about 1:43 | 2:02 |
| Beat the Sundown (3 laps) | about 2:32 at AI pace | |

For Beat the Sundown, the bronze target (which sets the deadline) should be about 3:00. The drift targets scale from the drift pilot's runs, as Tarnside Drift's did.

---

## 8. Performance and size

**The budget** is the framework's (2.11): Medium at or under B, about 200 draw calls in total for the full field, cars and effects included, with triangles at most 5 % over the baseline.

What changes by preset (the scenery densities and distances are Japan's):

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Draw calls, full field | ≤ 0.8 B | **≤ B (about 200)** | ≤ 1.2 B | ≤ 1.45 B |
| Scenery density / distance | 0.45 / 380 m | 0.75 / 650 m | 1 / 850 m | 1.25 / 1,100 m |
| Town, landmarks, hero cacti | all | all | all | all |
| Sundown Trestle's bents in full detail | to 150 m | to 400 m | to 600 m | to 800 m |
| Cattle | 20 | 40 | 40 | 60 |
| Tumbleweeds | 6 | 12 | 24 | 32 |
| Dust devils | off | 3 | 3 | 3 |
| Wheel dust | light | on | on | on |
| Steam particles | half | full | full | full |
| Telegraph wires | off | on | on | on |
| Wagon camp | off | on | on | on |
| Horizon ring, segments per span | 4 | 8 | 8 | 12 |
| Shadows from the town, landmarks and train | on | on | on | on |

**The city's own draws on Medium** (estimates; the playtest gives the real numbers):

| Item | Draws (shadow pass) | Triangles in view |
|---|---|---|
| Town kit, merged on one atlas: 10 buildings, boardwalks, awnings, water tower, windmill, depot, church, Boot Hill's crosses, the stockyards' pens, back lots, idling locomotive. Opaque, cut-outs and night windows. | 3 (1) | 55–70k, at the grid |
| Landmarks, merged: headframe, hoist house, stamp mill, tramway, portals, Washout Trestle, Narrows truss, Sundown Arch, water stop, wagon camp, hero cacti | 2 (1) | 30–45k in any one area |
| Sundown Trestle's bents (instanced, 2 LODs) | 1 (1) | 8–20k |
| The Sundown Mail | 2 (1) | 12–16k |
| Steam and smoke (both engines, the forge, chimneys) | 1 | sprites |
| Telegraph poles (instanced) and wires | 2 | about 4k |
| Cattle (instanced) | 1 | about 8k |
| Tumbleweeds | 1 | about 4k |
| Dust devils | 1 | sprites |
| Cliff skirts | 1 (1) | 6–8k |
| Horizon ring | 1 | 2–3k |
| River | 1 | about 2k |
| Lantern sprites | 1 | |
| **Total** | **about 18 (5)** | **70–100k in the busiest view** (the grid; the mine yard and the leap are 60–80k) |

The terrain, road, barriers, gantry, scenery cells, crowds, cars and effects are the engine's, and cost what they cost on today's routes.

**How Medium stays inside B:**
- **No coast extras.** There are no billboards, quays or coast stand-ins; Japan counts about 14 draws freed by that.
- **A sparse desert.** Trees grow only on the river banks. Scrub, cacti and boulders are small instanced shapes (six kinds, as on the coast). The scenery costs fewer triangles than the coast's pine forests, which pays for the town.
- **Merged kits.** The town and the landmarks are 2–3 draws each, instead of about 40.
- **Instanced repeats:** the trestle's bents, telegraph poles, cattle, tumbleweeds, Boot Hill's crosses and the tunnel's timber sets.
- **If still over,** in this order:
  1. fold the lantern sprites into the lantern material's emissive (−1);
  2. drop the telegraph wires on Medium (−1);
  3. switch the trestle to its far LOD from 250 m;
  4. as a last resort, scale this city's scenery distance down by 10 %.

**Integrated graphics.** The new overdraw is:
- the dust devils and the steam: soft sprites, few and small on screen;
- wheel dust;
- the horizon ring: one cheap pass.

No full-screen effects are added.

**Drive within 15 s.**
- `Track` builds in Node (`build-time.ts`): 50 ms warm and 77 ms cold for the Sundown Run; 12–16 ms warm and 41 ms cold for the Goldspur Loop. Japan's figure is 58–73 ms.
- The canvas atlases take about 30–60 ms.
- These are built after the first frame: the train, the tumbleweeds, the dust devils, the steam and the trestle's far LOD.

**Size.** The city is code only:
- data (routes, land, places, events): about 15–25 kB minified;
- art: about 40–70 kB;
- canvas atlases drawn at load: one 1024² facade atlas and one 512² timber-and-rock atlas;
- no downloaded or baked files.

The first frame stays well under 40 MB and the whole build under 150 MB.

---

## 9. Names and originality

**Names used:**

| Name | What it is | Notes |
|---|---|---|
| Sundown Mesas; Goldspur | the place; the town | invented |
| Gilded Spur, Goldspur Mercantile, Goldspur Hotel | buildings | invented, from the town's name |
| Last Chance (the mine, tunnel and reef) | | a generic mining-camp name |
| The Cut, Long Wash, Rattlesnake Gully, Boot Hill | | generic terms. Boot Hill is the usual name for a frontier graveyard. |
| Sundown Gorge, Trestle, Arch, Grade, Flats, Gap and Ring | | invented |
| Washout Trestle, Narrows Bridge, Lake Road, Depot Corner, Wash Turn, Prospector's Bends, Stockyard Turn, Chute Straight, Gully Corner, Church Corner | | descriptive |
| The Sundown Mail | the train | invented. No real railroad's name, number scheme or herald. |
| Ember Range, Far Tables, Copper Hills, Painted Hills | the far skyline | invented or generic |
| Broken Bow, Redhorse, Saddleback, Lone Chimney, Teapot, Coffer, Sentinel, Anvil, High Table, Blackhat | mesas and buttes | generic descriptive names. Broken Bow and Sentinel Butte are also real place names, which the brief allows. None is modelled on its namesake. |
| Sundown Run, First Light, Prospector's Drift, Noonday Hot Lap, Beat the Sundown, Dust Devil Run, Lantern Night | events | plain phrases |

**Avoided on purpose:**

| Kind | Names |
|---|---|
| Car models and film or game titles | Red Dead, Bonanza, Silverado, Eldorado, Mustang, Bronco, Sundance, Durango, Tahoe, Sierra, Ranchero, Laramie, Cimarron |
| Theme-park lands and rides | Big Thunder, Thunder Mesa, Rainbow Ridge, Frontierland, Calico |
| Brands | Lucky Strike; Aermotor (the windmill is a generic multi-blade pump with nothing on its vane) |
| Named real formations whose shapes aren't copied | Redwall, Cathedral Rock, Three Sisters, Vermilion Cliffs |
| Others | real train names (the evening train was "Sunset Limited" in an early draft and is now the Sundown Mail); OutRun |

Two names were renamed:
- **High Noon** is a film title and a skin line in another game, so the time attack is the Noonday Hot Lap.
- **Big Dry Wash** is a real battle site, so the wash is Long Wash.

**Shapes**
- The mesas and buttes are superellipses with noise, not modelled on Monument Valley or any photograph.
- Sundown Arch spans a road between two rims; it copies no real arch.
- The gorge is a generic slot canyon.
- The buildings are generic false fronts, not copies of any surviving building.
- The train is a generic narrow-gauge engine.

**Text**
- The only lettering is GOLDSPUR on the water tower: the town's name, not a brand.
- Trade signs are pictograms:

  | Building | Sign |
  |---|---|
  | Livery stable | a horseshoe |
  | Blacksmith | an anvil |
  | Assay office | a pick and pan |
  | Saloon | a pair of swinging doors |
  | Hotel | a bed |
  | Bank | a key |

- There are no adverts or brand signs, and the train and the depot carry no name.

**Respect**
- No Native American imagery is used as decoration: no rock art, sacred sites or costumes. The land is shown as land.
- There are no gunfights, gallows or weapons in the dressing; the sheriff's office is just a building. Boot Hill's crosses are plain, with no names.
- Nothing breaks except tumbleweeds. The cattle stay in their pens, outside the corridor and 38.7 m from the nearest ramp flight (Appendix K).
- The radio never jokes about the graveyard or the church.

---

## Appendix C. `check-ww.ts` output

Both routes built with the game's `Track`, with the gate, the tunnel, the bridges, the railway, every place's clearance, the sun, the sightlines, the ramps and rings, and the grid.

```text
@@FILE:check-output.txt@@
```

## Appendix D. The current routes (`stats-current.ts`)

The same numbers for the five current routes, from the same speed model.

```text
@@FILE:current-stats.txt@@
```

## Appendix E. Wing gates, new and current (`gate-ww.ts`, `gates-current.ts`)

```text
@@FILE:gates-output.txt@@
```

## Appendix F. The race clock (`timeline.ts`)

```text
@@FILE:timeline-output.txt@@
```

## Appendix G. Distances along the railway (`rail-dist.ts`)

Measured from x = +100 at the depot.

```text
@@FILE:rail-dist-output.txt@@
```

## Appendix H. The river by latitude (`river-width.ts`)

```text
@@FILE:river-width-output.txt@@
```

## Appendix I. The Ember Range and the sunset (`ember.ts`)

```text
@@FILE:ember-output.txt@@
```

## Appendix J. The horizon ring (`horizon.ts`)

```text
@@FILE:horizon-output.txt@@
```

## Appendix K. The framework's glide-lane and landmark rules (`framework-rules.ts`)

```text
@@FILE:framework-rules-output.txt@@
```

## Appendix L. The suns for the suggested events (`sun-events.ts`, `horizon-scan.ts`)

```text
@@FILE:sun-events-output.txt@@
```

The skyline west of town, and the evening sun by yaw:

```text
@@FILE:horizon-scan-output.txt@@
```
