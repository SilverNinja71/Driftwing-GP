# Amazon: Sumaúma Falls (layout)

7 December 2026. This is a layout design only: nothing in the repository changed. It follows the city framework in `docs/cities/FRAMEWORK.md` (sections 1.3, 1.9 and 1.11). Where this city needs something the framework doesn't have yet, it is listed under "Asks of the lead" in 2.0.

**Files.** Everything is in `docs/cities/amazon/`:

| File | What |
|---|---|
| `LAYOUT.md` | this document |
| `routes.json` | both RouteDefs with final, profiled control points, plus the ramps and rings |
| `map-full.png` | the whole map at 3 m/px, north up |
| `map-plateau.png` | the Leap at 1 m/px |
| `map-circuit.png` | the circuit at 1.5 m/px |
| `sim/` | the prototype: the repo's `src` copied, with two marked patches, and the scripts |
| `when-sprint.txt` | when the autopilot reaches each feature, with and without the gate |
| `stats-*.txt`, `sim-*.txt`, `ramps.txt`, `timeline-*.txt`, `clearances.txt`, `sightlines.txt` | the script outputs pasted below |

**Map legend.**
- Routes: magenta for the sprint, cyan for the circuit (the circuit is drawn over the shared road).
- On the route lines: orange marks bridges, white marks no barrier, and a black dot is every 100 m.
- Start is a green dot, finish a red dot. The wing-gate glide lines are yellow.
- Ramps are orange blobs and rings are cyan circles. Crowds are magenta blocks.
- White marks the Mother Tree (buttresses, with the crown in pale green), the Sun Terrace (square) and the Turnstile Tree. Sumaúma Falls is the blue bar, the Hollow is brown, and pale green circles are clearings.

**Re-running.** Run from `sim/`:
- `npx tsx verify.ts`: stats, gates, bridges and open edges.
- `npx tsx stats.ts`: the five coast routes.
- `npx tsx racesim.ts <sumauma|varzea> <laps> <gates 0|1> 1 why`: six cars with open edges.
- `npx tsx racesim-coast.ts <id> …`: the same race on a coast route.
- `npx tsx ramp.ts`: ramp flights.
- `npx tsx timeline.ts <sumauma|varzea>`: the first 35 s (`timeline-sprint.txt`, `timeline-circuit.txt`).
- `npx tsx when.ts` and `npx tsx when.ts wing`: when the autopilot reaches each feature, without and with the wing meter held full (`when-sprint.txt`).
- `npx tsx wet.ts`: how far the plateau river's water reaches from its line (for the ribbon's `half`).
- `npx tsx clear.ts`: landmark clearances.
- `npx tsx caimans.ts`: where caimans may lie on the Caiman Crossing sandbar.
- `npx tsx sight.ts` and `npx tsx sight2.ts`: sightlines.
- `npx tsx land.ts`: probes the framework `Land`.
- `npx tsx map.ts <out.png> x0 z0 x1 z1 m-per-px`: draws a map.
- `npx tsx dump.ts`: writes `routes.json`.
- `npx tsc --noEmit -p .`: typechecks everything (it passes).

---

## 1. Concept

**Sumaúma Falls.** You race up out of the Amazon. The route starts on a brown river beach, threads the buttress roots of giant kapok trees and a fallen hollow trunk, and crosses caiman creeks on plank bridges with no rails. A trestle-and-rope stair then climbs through the canopy to a plateau, where a river pours 47 m into a gorge. You fly across the gorge, then dive back down an ancient stone causeway to a beach finish on the river.

It is the only stop on the tour with no city in it. Its streets are roots, branches and bridges. Its skyline is a waterfall, a 100 m "Mother Tree" and two tabletop mountains. The danger is the drop, not the wall: 1.03 km of the sprint has no barrier at all.

**How it differs from the other nine:**
- **The forest goes vertical.** The sprint climbs 51 m from the river into and above the canopy, then comes back down.
- **Falling is the threat, not crashing.** Four bridges and a causeway are open-edged.
- **The palette.** Brown water, green-gold light shafts, white spray, red laterite, macaw red and blue.

**Names.** All the names are invented:
- the place: Sumaúma Falls;
- the routes: Sumaúma Canopy Run (sprint) and Várzea Loop (circuit);
- the landmarks: the Mother Tree, the Hollow, Caiman Crossing, the Turnstile Tree, the Canopy Stair, the Caiman Steps, the Leap, Brink Bridge, the Sun Terrace, Jaguar Causeway, Temple Steps, the Lianas, Beach Launch, Lily Lagoon, Várzea Boardwalk, Root Hop and Caiman Corner.

"Sumaúma" (the kapok tree) and "várzea" (seasonally flooded forest) are ordinary Portuguese words. The ruins are generic stepped platforms, not copies of any real site, and there are no brands or lettering anywhere.

**The signature cinematic moment: the Leap** (sprint, 1,962 m; 0:59 into the race at the autopilot's pace, `when-sprint.txt`).
- **Where.** On the plateau, 52.9 m above the river. The road runs due east at the head of Sumaúma Gorge, and at the lip the ground ends in a 52 m drop.
- **What the player sees.** The falls are hidden below the rim until the lip (checked: blocked by ground from the approach and from the lip, clear from mid-glide). Then the ground drops away and everything appears at once:
  - the 47.5 m falls, 47–50 m to the left of the glide line;
  - the spray and a rainbow;
  - the Mother Tree's crown towering 50–90 m above, 80 m to the left (its top clears the rim forest);
  - caimans on the falls pool's sandbar right under the glide, about 55 m below;
  - the brown river 1 km south, framed by the gorge mouth (clear from mid-glide).
- **The flight.** The car leaves a timber kicker at about 120 km/h (the autopilot took it at 121 km/h) and glides 198 m east in about 7 s (apex 7.8 m). The Falls Ring hangs 10 m left of the straight line, toward the spray, so taking it means steering at the water.
- **The camera.** During the flight the chase camera eases 25° to the left and down to wing height, so the falls fill the left two-thirds of the frame with the car against white water.
  - On Medium and up, a few spray droplets bead on the lens and run off.
  - The replay's `glide` set piece sits on the gorge's east rim beside the crowd, looking west, so the car flies at it with the falls behind.
- **Why it's unforgettable.** It is the only moment on the tour where you fly level with the top of a waterfall, close enough to get wet. You see how far you have climbed (the river you started beside), and the alternative stays in view: drivers who miss the gate take the road round the gorge head over the rail-less Brink Bridge, 18 m upstream of the lip.

---

## 2. Routes

### 2.0 Framework fit, assumptions and asks

**Ids.**
- City `amazon`, place "Sumaúma Falls".
- Routes `amazon-canopy` (sprint) and `amazon-varzea` (circuit).
- Theme tags `canopy` and `varzea`. The sim still says `'forest'`, because the old `Theme` union is still in force.

The RouteDef additions for each route are given in 2.1 and 2.2. **Prototype patches** (in `sim/src`, both marked `AMAZON PATCH`):
- **`track.ts`:** with `__OPEN_EDGES` set, a wall segment whose ends are both `'none'` is not built.
- **`region.ts`:** with `__CITY = 'amazon'`, `naturalHeight` returns the Amazon's land. This is the stand-in for the framework's `land.height`.

**Asks of the lead** (all optional fields with defaults, per 1.1 rule 2):
1. **`'none'` means no collision wall.** Today the wall is built everywhere and `'none'` only hides the mesh. The brief requires falling off the bridges and canopy roads, and every sim below runs with open edges.
2. **The player falls and respawns automatically.** Today only R does it. Respawn when the car is below the road by more than 6 m or splashes, with the AI's rule (`Race.respawn`: `lastIndex − 3`, never inside a shortcut, at `clamp(v·0.5, 12, 30)`). Add a 1 s fall camera that looks down at the car.
3. **Optional AI caution on open edges.** Keep the line inside `halfW − 3.2` on `'none'` stretches. The sims had 0 rival respawns without it, so this is insurance, not a need.
4. **Visual-only sway.** Rope spans sway in the vertex shader of their dressed span (±0.25 m, 0.4 Hz); collision never moves.
5. **A mesa backdrop.** `BackdropDef` gets `kind: 'mesa'` (a flat top, sheer walls and a talus skirt), or `'ridge'` with a profile, for the two tepuis (see 3.4).
6. **Ramp kickers with sizes.** `RampSite` gains optional `len`, `h`, `w` and `lat`, so a kicker isn't one size for every city (values in 2.3).

**Where this departs from the recipe (1.11):**
- **The sprint is 104 m over the length cap.** The race is 3,804 m (3,870 m road) against 2.2–3.7 km. It is kept for the beach grid beside the river. To meet the cap, start the walk at (92, 450) with `S(140)` instead of (92, 560) with `S(250)`. The grid moves 110 m north, nothing else moves, and the race becomes 3,694 m.
- **The circuit is under the length floor.** Its lap is 1,829 m against a 2.2 km floor. That is between Porto Lume (1,166 m) and Gull (2,244 m). Its events run 4 laps (7.3 km, about 3:35).
- **Within limits:** the steepest grade is 9.9 % (10 % or less), gate spans are 198 and 228 m (120–230), road rounds are 1.38× and 1.17× (over 1.15), apexes are 7.8 and 5.0 m (16 or less), and the glides are level, so risk 5 doesn't apply.

### 2.1 Sprint: Sumaúma Canopy Run (`amazon-canopy`)

Laid out with a turtle: exact arcs and straights from `walk(92, 560, heading north)`. Heights are fixed where the legs give them and profiled from the ground elsewhere (`profiled(points, 50, 0.1)`). In the legs, `T(r, a)` turns `a` degrees at radius `r` (negative is left) and `S(len)` goes straight. Section starts and ends are road metres.

| Section | Road m | Legs | What it is | Barrier |
|---|---|---|---|---|
| A start straight | 0–250 | S(250) | Grid at 0–36 m, heading due north up Falls Creek's west bank. The falls are dead ahead, 1.0 km away (clear from every grid slot). | wood |
| B Buttress Alley | 250–624 | S(20) T(60,−62) S(90) T(45,40) T(40,−58) S(60) T(50,30) T(45,−40) S(10) | Five bends between kapok buttress roots (fins up to 6 m tall, at least 4 m behind the rail). Drift zone 262–622. | wood |
| C The Hollow and Caiman Crossing | 624–834 | S(70, y 5) S(140, y 5) | The Hollow 674–710: a fallen hollow trunk over the road. Caiman Crossing 780–822: a plank bridge 5 m over Caiman Creek, with caimans basking on a sandbar just downstream, 14–23 m to the left and 4.5 m below the deck. | none 765–840 |
| D the Turnstile Tree | 834–1140 | T(60,50) S(110) T(60,−50) T(30,171, y 6) | An S-bend, then a r 30 hairpin round a giant tree (trunk r 7, 11.6 m from the road edge). Drift zone 1040–1140. | wood |
| E Canopy Stair | 1140–1598 | S(300, y 33.8) T(120,−35, y 41) S(85, y 49.3) | Climbs from 6 to 49.3 m at up to 9.9 %. Trestle first, then tree platforms, then a rope span over the Caiman Steps ravine (31 m above its pool at 1,416 m), then a trestle up the face. | none 1150–1585 |
| F plateau run | 1598–1962 | T(60,−46) S(76) T(95,90) S(90) | Through the plateau forest to the lip. The 92 m straight from 1,870 m is the gate approach. | wood |
| G the Leap / road round the head | 1962–2236 | S(14) T(25,−90) T(40,90) S(30) T(40,90) T(25,−90) S(24), y 52.5–53.5 | Wing gate from 1,962 to 2,234 m. The road loops round the gorge head and crosses Brink Bridge (2,076–2,112 m) over the plateau river, 18 m upstream of the falls' lip. | none 2064–2124 |
| H plateau east | 2236–2598 | S(30) T(80,75) S(112) T(100,−66) | The Sun Terrace fills the inside of the r 80 corner (2,266–2,371 m). | stone 2236–2600 (mossy ruin walls) |
| I Jaguar Causeway | 2598–3058 | S(10, y 51.5) S(450, y 8) | A straight stone viaduct down the escarpment, falling about 9.7 %. Jaguar statues at its head (2,600 m). The Temple Steps lip is at 2,680 m. | none 2600–3058 |
| J the Lianas and the beach | 3058–3870 | S(60) T(60,81) S(10) T(50,−50) T(50,75) S(10) T(55,−60) T(55,45) S(115) T(70,−100) S(200) | Drift zone 3,120–3,440 m under liana curtains. Then the run south to the river, a left onto the beach, the Beach Launch at 3,700 m, and the finish at 3,840 m on the beach, 32 m from the water. | wood |

**Open (no barrier) stretches:** 765–840, 1150–1585, 2064–2124 and 2600–3058 m, 1,028 m in all. Everywhere else is wood (log rails on short posts), and 2,236–2,600 m is stone.

**Start grid.** Road 0–36 m, on the creek's west bank, 60 m from the river beach. The pole is at (92, 3.9, 524), heading north. The race starts at 36 m.

**Finish.** Road 3,840 m at (1296, 2.4, 365), heading east along the beach, with the river island ahead to the right.

**Sprint run-off.** `stopAt` 380, along the beach. It turns gently left, away from the water (`curv −1.2/km`, r 833 m), then rises 1 %.

RouteDef as built (`sim/routesAmazon.ts`), with the framework fields added (the sim's typed copy has everything but those):

```ts
{
  id: 'amazon-canopy', city: 'amazon', land: AMAZON_LAND, name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'canopy',
  closed: false, points /* routes.json */, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
  wingGates: [{ launch: [56, -425], land: [254, -425] }],
  barrierZones: [
    { from: 765, to: 840, kind: 'none' },   // Caiman Crossing (plank bridge, 44 m span, deck 5 m over the water)
    { from: 1150, to: 1585, kind: 'none' }, // Canopy Stair (trestle, tree platforms, rope span)
    { from: 2064, to: 2124, kind: 'none' }, // Brink Bridge (38 m, 18 m upstream of the falls' lip)
    { from: 2600, to: 3058, kind: 'none' }, // Jaguar Causeway (stone viaduct down the escarpment)
    { from: 2236, to: 2600, kind: 'stone' }, // mossy ruin walls round the Sun Terrace
  ],
  driftZones: [{ from: 262, to: 622, name: 'Buttress Alley' }, { from: 1040, to: 1140, name: 'Turnstile Tree' }, { from: 3120, to: 3440, name: 'The Lianas' }],
  checkpointSpacing: 330,
  runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
  ramps: [{ s: 2680, kind: 'kicker' /* Temple Steps: len 20, h 1.6, w 7 */ }, { s: 3700, kind: 'kicker' /* Beach Launch: len 14, h 1.2, w 6 */ }],
  rings: [{ x: 150, y: 61, z: -435, yaw: 0 /* Falls Ring, r 4.5 */ }, { x: 1184, y: 6.5, z: 365, yaw: 0 /* Beach Ring, r 3.5 */ }],
  setPieces: [{ s: 692, kind: 'tunnel' }, { s: 801, kind: 'low' }, { s: 1416, kind: 'crane' }, { s: 1962, kind: 'glide' }, { s: 3830, kind: 'low' }],
  dressedSpans: [{ from: 780, to: 822, dress: 'rope-plank' }, { from: 1178, to: 1290, dress: 'trestle' }, { from: 1290, to: 1385, dress: 'tree-platforms' },
                 { from: 1385, to: 1450, dress: 'rope-span' }, { from: 1450, to: 1560, dress: 'trestle' }, { from: 2076, to: 2112, dress: 'rope-plank' },
                 { from: 2732, to: 2944, dress: 'stone-viaduct' }],
  arches: [{ from: 674, to: 710, style: 'hollow' }, { from: 3120, to: 3440, style: 'liana', spacing: 34 }],
  lampZones: [{ from: 2600, to: 3058, spacing: 30, side: 0 /* fire bowls on the causeway */ }, { from: 3640, to: 3870, spacing: 25, side: -1 /* beach torches */ }],
  closure: { style: 'timber', extras: [] /* a driftwood-log barricade with boat lanterns */ },
}
```

`yaw: 0` means you fly through heading east (the framework's `yaw` follows `walk()`: 0 is east, −90° north).

### 2.2 Circuit: Várzea Loop (`amazon-varzea`)

The circuit shares the start straight, Buttress Alley and the Hollow with the sprint. It then turns south-west down Caiman Creek and comes back east along the river bank, through the flooded forest on a boardwalk. Like the sprint it starts with `walk(92, 470, heading north)`.

| Section | Road m | Legs | What it is | Barrier |
|---|---|---|---|---|
| L1 start straight | 0–160 | S(160) | The line is at (92, 3.0, 470), heading north. The grid is behind it, coming out of the last corner. | wood |
| L2 Buttress Alley | 160–524 | the sprint's B, without its last S(10) | Drift zone 170–520. | wood |
| L3 the Hollow | 524–622 | S(98) | The Hollow is at 584–620 (the same trunk as the sprint's). It ends where the next corner begins. | wood |
| L4 creek road | 622–1156 | T(45,−62) S(320) T(150,25) T(40,−143) | Fast along Caiman Creek. The Root Hop lip is at 740 m. Caiman Corner (r 40, 68 km/h) is by the creek mouth. Drift zone 1050–1160. | wood |
| L5 bank road and Várzea Boardwalk | 1156–1829 | S to x −330, then T(40,−60) T(70,120) T(40,−60), S to x 40, T(52,−90) S(20) | The boardwalk is fixed at y 1.8 through the flooded forest (1,207–1,579 m). An omega round Lily Lagoon's inland side, with the wing gate across the lagoon. Then east along the bank and left onto the start straight. | none 1195–1318 and 1543–1592; the omega has a rope-and-post rail (wood) |

The omega is railed because the first runs with it open put rivals in the water there (7 rival respawns, at 1,441–1,567 m). Railing only the omega took that to 0 (2.4), while its two long straights stay open.

```ts
{
  id: 'amazon-varzea', city: 'amazon', land: AMAZON_LAND, name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'varzea',
  closed: true, points /* routes.json */, width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
  wingGates: [{ launch: [-344.3, 543], land: [-115.8, 543] }],   // LAGOON_XA − 14 and xb + 24 on z = 543
  barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
  driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
  ramps: [{ s: 740, kind: 'kicker' /* Root Hop: len 17, h 1.2, w 6 */ }],
  rings: [{ x: -235, y: 7.5, z: 550, yaw: 0 /* Lily Ring, r 4 */ }],
  setPieces: [{ s: 600, kind: 'tunnel' }, { s: 1110, kind: 'low' }, { s: 1301, kind: 'glide' }, { s: 1430, kind: 'crane' }],
  dressedSpans: [{ from: 1207, to: 1579, dress: 'boardwalk' }],
  arches: [{ from: 584, to: 620, style: 'hollow' }],
  lampZones: [{ from: 1195, to: 1592, spacing: 20, side: 0 /* lanterns on boardwalk posts */ }],
}
```

### 2.3 Wing gates, ramps, rings, drift zones, crowds

**Wing gates.** Both pass the route tests; the numbers are from `verify.ts`:

| | Sprint: the Leap | Circuit: Lily Lagoon |
|---|---|---|
| Lip → landing | 1,962 → 2,234 m; (56, −425) → (254, −425) | 1,301 → 1,569 m; (−345, 543) → (−116, 543) |
| Span | 198 m | 228 m |
| Road round | 272 m (1.38×) | 268 m (1.17×) |
| Apex | 7.8 m | 5.0 m |
| Lip y → target y | 52.9 → 52.7 | 3.0 → 2.0 |
| Heading error | 2.0° | 1.6° |
| Below the glide | the gorge, 52 m down to the pool; no trees | the lagoon, open water with giant lilies; the flooded forest's trees keep out of the glide band (hummocks are excluded there) |
| Dress | a timber kicker on a root-bound stone platform at the rim, with macaw-feather streamers (pattern only) | an old timber fishing jetty turned ramp, with net floats and two lantern poles |

**Dives.**
- Diving early at the Leap reaches the gorge pool, a splash at y < 0. Respawn at the gate's landing.
- At the lagoon a dive reaches the water. Respawn at the landing.

**Ramps (free kickers, no gate).** Each is a parabolic rise of `h` over `len` m, so the lip angle is `atan(2h/len)`. They are centred on the centreline, and each is on the racing line (offsets −0.06, −1.56 and −0.27 m, inside the ramp width). Each one lands on a straight, with room left before the line brakes, because a car can't brake in the air (`ramp.ts`):

| Ramp | Route, lip | Size | Dress | Flight at line speed / 1.2× (boost) |
|---|---|---|---|---|
| **Temple Steps** | sprint 2,680 m, (554, 44.5, −172), heading 9° | len 20, h 1.6 (9°), w 7 | The causeway's top step: a heaved stone step where the road leaves the rim. The open-edged viaduct is ahead, with the floodplain below. | 171 km/h: 82 m, 1.72 s, apex 4.5 m, then 142 m before braking. 205 km/h: 114 m, 2.00 s, apex 5.8 m, then 110 m. |
| **Beach Launch** | sprint 3,700 m, (1156, 2.2, 365), heading 0° | len 14, h 1.2 (10°), w 6 | A beached driftwood trunk on a sand ridge, 140 m before the finish. | 131 km/h: 52 m, apex 3.2 m, then 120 m. 157 km/h: 72 m, apex 4.1 m, then 100 m. |
| **Root Hop** | circuit 740 m, (−352, 4.5, 200), heading 118° | len 17, h 1.2 (8°), w 6 | A kapok root arching across the creek road. | 138 km/h: 49 m, apex 2.6 m, then 124 m. 165 km/h: 65 m, apex 3.2 m, then 108 m. |

*Rejected:* a "Root Jump" at the Hollow's exit (sprint 742 m). It landed at 822–854 m, at the end of the open Caiman Crossing, inside the braking zone for the r 60 corner at 834 m. That is unfair for the AI and invites falls.

**Rings** (non-solid; they count only for a car in the air):

| Ring | Where | Facing | r | Why there |
|---|---|---|---|---|
| **Falls Ring** | (150, 61, −435) | east | 4.5 m | Mid-glide, 10 m north of the glide line, toward the spray: you steer at the falls to take it. |
| **Beach Ring** | (1184, 6.5, 365) | east | 3.5 m | At the Beach Launch's apex (1×: (1178, 5.5); 1.2×: (1188, 6.4)). Taken straight, it boosts you into the finish. |
| **Lily Ring** | (−235, 7.5, 550) | east | 4 m | Mid-lagoon, 7 m south of the glide line, above the edge of the lily carpet. |

**Drift zones.** These fill the boost bar:
- Buttress Alley (sprint 262–622, circuit 170–520);
- the Turnstile Tree (sprint 1,040–1,140);
- the Lianas (sprint 3,120–3,440);
- Caiman Corner (circuit 1,050–1,160).

**Spectators** (small groups; clearances are to the road edge, from `clear.ts`; everything is at least 4 m from the corridor):

| Group | Where | Size | Clearance |
|---|---|---|---|
| Start, west | (70, 3, 478): beside the circuit's grid, 30–60 m past the sprint's | 8 × 30 m, about 14 people | sprint 9.2 m, circuit 8.8 m |
| Start, east stilt stand | (108, 4.3, 540): beside the sprint's grid, a timber stand on stilts over the creek bank | 6 × 30 m, about 12 people | sprint 4.2 m, circuit 10.4 m |
| Finish, beach | (1295, 0.6, 384), on the sand between the road and the river | 50 × 5 m, about 16 people | 7.5 m |
| Finish, forest edge | (1295, 3.5, 345) | 30 × 4 m, about 10 people | 9.3 m |
| The Leap, east rim | (230, 51, −398), in a small clearing between the gorge and the road. They watch the launch across the gorge and the landing in front of them. | 16 × 6 m, about 10 people | 13.8 m |
| Lily Lagoon | (−235, −0.7, 518): a stilt fishing platform inside the omega, 25 m north of the glide line (`ground: 'water'`, rule 1.9 d) | 18 × 8 m, about 10 people | 14.9 m |

### 2.4 Verification (script numbers, next to the current routes)

**Stats.** Every number comes from the real `Track` build (`stats.ts`). It uses the same columns as the current routes, and the coast routes are unchanged.

Current coast routes:

```
corniche   sprint  len  3546 m (race 3480) | minR 13.5 m @2096 (line 6.7) | corners r<50: 10 (of them r<30: 6) | max grade 13.0% @2402 avg 2.8% | climb 35 / desc 66 m, y 34.5..81.1 | width 13.5-19.5 | bank 4.0° | crossings 0 | near-self 109.8 m @2032/2182 | v 30-260 km/h, line-profile time 105.0 s | bridge 0 m
gull       circuit len  2244 m (race 2242) | minR 15.8 m @334 (line 10.3) | corners r<50: 7 (of them r<30: 3) | max grade 13.0% @1993 avg 4.3% | climb 48 / desc 48 m, y 15.9..41.0 | width 14.0-19.9 | bank 4.0° | crossings 0 | near-self 119.6 m @1077/927 | v 37-234 km/h, line-profile time 63.7 s | bridge 0 m
porto      circuit len  1168 m (race 1166) | minR 12.3 m @792 (line 10.7) | corners r<50: 5 (of them r<30: 4) | max grade 5.1% @958 avg 0.8% | climb 5 / desc 5 m, y 3.2..7.3 | width 13.2-18.7 | bank 4.0° | crossings 0 | near-self none within 60 m | v 38-212 km/h, line-profile time 37.7 s | bridge 170 m
greywater  sprint  len  3690 m (race 3624) | minR 18.8 m @2624 (line 15.9) | corners r<50: 4 (of them r<30: 4) | max grade 12.2% @748 avg 7.1% | climb 123 / desc 137 m, y 90.4..173.3 | width 12.5-18.4 | bank 4.0° | crossings 0 | near-self 57.2 m @3048/2898 | v 46-315 km/h, line-profile time 93.5 s | bridge 0 m
halvard    sprint  len  2604 m (race 2538) | minR 22.5 m @2342 (line 15.9) | corners r<50: 15 (of them r<30: 6) | max grade 12.6% @512 avg 8.9% | climb 199 / desc 32 m, y 241.8..417.4 | width 13.0-18.9 | bank 4.0° | crossings 0 | near-self 63.3 m @2180/2030 | v 46-193 km/h, line-profile time 93.6 s | bridge 0 m
```

The Amazon routes, with gate checks, bridges and open stretches (`verify.ts`):

```
sumauma    sprint  len  3870 m (race 3804) | minR 22.7 m @2186 (line 21.6) | corners r<50: 16 (of them r<30: 3) | max grade 9.9% @1590 avg 3.0% | climb 57 / desc 59 m, y 2.2..53.5 | width 12.5-18.3 | bank 4.0° | crossings 0 | near-self 71.0 m @1176/1026 | v 54-264 km/h, line-profile time 114.0 s | bridge 680 m
  gate @1962 m -> @2234 m: span 198 m, road around 272 m (x1.38), apex 7.8 m, lip y 52.9 -> target y 52.7, side 1, heading error 2.0 deg, PASSES the route tests
  bridge 780-822 m (44 m) at (-347,115)->(-389,115), deck y 5.0..5.0, max drop under it 7.5 m, over water 28 m
  bridge 1178-1560 m (384 m) at (-532,-78)->(-175,-184), deck y 9.5..45.5, max drop under it 34.6 m, over water 24 m
  bridge 2076-2112 m (38 m) at (132,-490)->(168,-490), deck y 53.4..53.4, max drop under it 9.3 m
  bridge 2732-2944 m (214 m) at (605,-163)->(814,-130), deck y 39.5..19.0, max drop under it 9.5 m
  no barrier 765-840 m (75 m)
  no barrier 1150-1585 m (435 m)
  no barrier 2064-2124 m (60 m)
  no barrier 2600-3058 m (458 m)
varzea     circuit len  1829 m (race 1827) | minR 35.6 m @380 (line 32.7) | corners r<50: 10 (of them r<30: 0) | max grade 7.7% @1619 avg 0.8% | climb 8 / desc 8 m, y 1.8..5.4 | width 12.5-16.2 | bank 4.0° | crossings 0 | near-self 94.4 m @1041/1191 | v 66-214 km/h, line-profile time 58.1 s | bridge 374 m
  gate @1301 m -> @1569 m: span 228 m, road around 268 m (x1.17), apex 5.0 m, lip y 3.0 -> target y 2.0, side 1, heading error 1.6 deg, PASSES the route tests
  bridge 1207-1579 m (374 m) at (-439,543)->(-106,543), deck y 1.8..1.8, max drop under it 2.5 m, over water 374 m
  no barrier 1195-1318 m (123 m)
  no barrier 1543-1592 m (49 m)
```

**What it means.**
- The minimum radius (22.7 m) is gentler than four of the five coast routes.
- The grade (9.9 %) is under every coast route's 12.2–13.0 %.
- The sprint's line-profile time is 114 s, the longest. That is the price of the 3.8 km race (see 2.0).
- Crossings are 0, and near-self passes are 71 m (sprint) and 94 m (circuit), more than Greywater's 57 m.
- The circuit is fast and flowing. It has no corner under 30 m, like Porto Lume's flatness.

**Race sims.** Six cars: the autopilot plus five rivals of skill 0.60–0.92, with open edges (no wall on `'none'`). The coast routes ran with the same script.

| Run | Player (autopilot) | Glides | Impacts (> 8 m/s) | Respawns, all six cars |
|---|---|---|---|---|
| Amazon sprint, gates on | 107.8 s, P1 | 1 clean | 8 (1) | **0** |
| Amazon sprint, player gate off | 114.1 s, P1 | 0 | 6 (1) | **0** |
| Amazon circuit, 3 laps, gates on | 162.6 s (about 54 s a lap) | 3 clean | 7 (4) | **0** |
| Amazon circuit, 3 laps, player gate off | 172.2 s | 0 | 7 (3) | **0** |
| Coast Greywater (sprint), gates on | 84.9 s, P1 | 1 clean | 6 (2) | 0 |
| Coast Gull (circuit), 3 laps, gates on | 164.3 s | 3 clean | 3 (2) | 1 (Nyx, stuck at 5 km/h) |

```
sumauma: player (autopilot) finished in 107.8 s, position 1; player glides 1 (clean 1); impacts 8 (over 8 m/s: 1); open edges true
  P1 You      Albatross  107.8 s respawns 0
  P2 Dario    Shearwater running, 3410 m respawns 0
  P3 Mags     Gannet     running, 3346 m respawns 0
  P4 Nyx      Cormorant  running, 3148 m respawns 0
  P5 Rook     Puffin     running, 3130 m respawns 0
  P6 Celeste  Kittiwake  running, 3090 m respawns 0
sumauma: player (autopilot) finished in 114.1 s, position 1; player glides 0 (clean 0); impacts 6 (over 8 m/s: 1); open edges true
  P1 You      Albatross  114.1 s respawns 0
  P2 Mags     Gannet     running, 3576 m respawns 0
  P3 Dario    Shearwater running, 3396 m respawns 0
  P4 Rook     Puffin     running, 3294 m respawns 0
  P5 Nyx      Cormorant  running, 3278 m respawns 0
  P6 Celeste  Kittiwake  running, 3256 m respawns 0
varzea: player (autopilot) finished in 162.6 s, position 1; player glides 3 (clean 3); impacts 7 (over 8 m/s: 4); open edges true
  P1 You      Albatross  162.6 s respawns 0
  P2 Mags     Gannet     running, 4982 m respawns 0
  P3 Dario    Shearwater running, 4698 m respawns 0
  P4 Rook     Puffin     running, 4543 m respawns 0
  P5 Celeste  Kittiwake  running, 4537 m respawns 0
  P6 Nyx      Cormorant  running, 4531 m respawns 0
varzea: player (autopilot) finished in 172.2 s, position 1; player glides 0 (clean 0); impacts 7 (over 8 m/s: 3); open edges true
  P1 You      Albatross  172.2 s respawns 0
  P2 Mags     Gannet     running, 5214 m respawns 0
  P3 Dario    Shearwater running, 5022 m respawns 0
  P4 Rook     Puffin     running, 4822 m respawns 0
  P5 Nyx      Cormorant  running, 4810 m respawns 0
  P6 Celeste  Kittiwake  running, 4756 m respawns 0
greywater: player (autopilot) finished in 84.9 s, position 1; player glides 1 (clean 1); impacts 6 (over 8 m/s: 2); open edges true
  P1 You      Albatross  84.9 s respawns 0
  P2 Rook     Puffin     running, 3014 m respawns 0
  P3 Mags     Gannet     running, 2888 m respawns 0
  P4 Dario    Shearwater running, 2818 m respawns 0
  P5 Celeste  Kittiwake  running, 2670 m respawns 0
  P6 Nyx      Cormorant  running, 2662 m respawns 0
gull: player (autopilot) finished in 164.3 s, position 1; player glides 3 (clean 3); impacts 3 (over 8 m/s: 2); open edges true
    Nyx @2230 m: y 22.5 lat 2.0 v 5 km/h splash false airborne false road y 22.4
  P1 You      Albatross  164.3 s respawns 0
  P2 Mags     Gannet     running, 6004 m respawns 0
  P3 Dario    Shearwater running, 5304 m respawns 0
  P4 Celeste  Kittiwake  running, 5055 m respawns 0
  P5 Nyx      Cormorant  running, 4987 m respawns 1 at 2230 m
  P6 Rook     Puffin     running, 4975 m respawns 0
```

**Ramp flights** (`ramp.ts`: ballistic with no wing, at the line's speed and at 1.2×):

```
Temple Steps  lip @2680 m (554, 44.5, -172), 1.6 m at 9 deg on a -9.7% road, 171 km/h: lands @2762 m (82 m, 1.72 s), apex 4.5 m over the road @2716 m (589, 45.6, -166), then 142 m before the line brakes
Temple Steps  lip @2680 m (554, 44.5, -172), 1.6 m at 9 deg on a -9.7% road, 205 km/h: lands @2794 m (114 m, 2.00 s), apex 5.8 m over the road @2732 m (605, 45.3, -163), then 110 m before the line brakes
Beach Launch  lip @3700 m (1156, 2.2, 365), 1.2 m at 10 deg on a 0.3% road, 131 km/h: lands @3752 m (52 m, 1.45 s), apex 3.2 m over the road @3722 m (1178, 5.5, 365), then 120 m before the line brakes
Beach Launch  lip @3700 m (1156, 2.2, 365), 1.2 m at 10 deg on a 0.3% road, 157 km/h: lands @3772 m (72 m, 1.68 s), apex 4.1 m over the road @3732 m (1188, 6.4, 365), then 100 m before the line brakes
Root Hop      lip @740 m (-352, 4.5, 200), 1.2 m at 8 deg on a -1.3% road, 138 km/h: lands @789 m (49 m, 1.25 s), apex 2.6 m over the road @761 m (-362, 6.9, 217), then 124 m before the line brakes
Root Hop      lip @740 m (-352, 4.5, 200), 1.2 m at 8 deg on a -1.3% road, 165 km/h: lands @805 m (65 m, 1.41 s), apex 3.2 m over the road @771 m (-366, 7.4, 226), then 108 m before the line brakes
```

---

## 3. Terrain and water

### 3.1 The land in one paragraph

The land has three levels, with water at y 0 everywhere below the plateau. To the south is the main river, about 1.15 km wide and up to 9 m deep. North of it lie the floodplain (várzea, ground 2–7 m) with its creeks, a lagoon and a flooded forest. Further north is the escarpment: its rim is at `rimZ(x)` ≈ z −210, and its face drops about 45–50 m over 95 m (rim to foot, `FACE`). Above it is the plateau (terra firme, ground about 52 m at the rim, rising gently north to about 100 m some 2 km from the rim). Cut into the plateau are:
- **Sumaúma Gorge:** its head is a round pit 40 m in radius at (150, −430), with the falls on its north wall. It runs south and out through the face as Falls Creek, which crosses the floodplain to the river beside the grid.
- **The Caiman Ravine:** the stepped cascade the Canopy Stair crosses. It feeds Caiman Creek.

The plateau river (water 47.5 m) runs into the gorge head from the north. Two tepuis stand on the northern horizon.

### 3.2 Water

| Water | Level | Shape | How it's drawn |
|---|---|---|---|
| Main river, creeks, gorge pool, Lily Lagoon, flooded forest | 0 (`seaLevel`) | The global water plane, under every point where the land is below 0. The river is `bankZ(x)` to `farBankZ(x)`. | The shared 9,000 m plane with Amazon's `CityWater`: colour `#6b4a2a`, deep `#3b2614`, wind 0.25, calm 0.15. Brown, slightly mirrored at dawn. Caimans, lilies and floating leaves are props. |
| Plateau river | 47.5 | `PLATEAU_RIVER` polyline, bed 44, half width 16–20 m | `WaterBody { id: 'plateau-river', kind: 'river', level: 47.5, line, half: 19 }` in `waters.ts` (the ground lies below the water up to 18.5 m from the line, `wet.ts`). `waterAt` (`plateauWaterAt`) is 47.5 only inside the channel, never over the gorge's pit, and the channel's zone is `river`, so no trees or canopy stand in it. |
| Sumaúma Falls | 47.5 → 0 | A curtain 40 m wide at the pit's north wall, z ≈ −472, x 130–170 | Set piece (art): two scrolling-texture curtains (front, back), a spray emitter at the foot (150, 3, −460) and a rainbow card in the spray (additive, sun-facing, only when the sun is behind the camera). |
| Caiman Steps | 47 → −1 | Down `CAIMAN_RAVINE`, stepped | Art: 5 short curtains on the ravine's steps, plus a spray puff at the pool under the Canopy Stair's rope span. |

`cut()` carves every channel. Below 0 the global plane fills it, so the gorge pool, the creeks and the lagoon need no water bodies of their own. Under the boardwalk the flood is 0.7 m deep and the lagoon 2.2 m.

### 3.3 Bridges and the tunnel (from `verify.ts`; drop = deck to ground or bed)

| Name | Route, m | Span | Deck y | Under it | Dress |
|---|---|---|---|---|---|
| Caiman Crossing | sprint 780–822 | 44 m (28 m over water) | 5.0 | 7.5 m to the creek bed; the deck is 5 m above the water | rope-and-plank on two log trestles, no rail |
| Canopy Stair | sprint 1,178–1,560 | 384 m (24 m over water) | 9.5 → 45.5 | up to 34.6 m (the Caiman Steps pool) | trestle, tree platforms round 3 trunks, a 65 m rope span over the ravine, then a trestle up the face |
| Brink Bridge | sprint 2,076–2,112 | 38 m | 53.4 | 9.3 m to the plateau river's bed (about 6 m above its water) | rope-and-plank between two big trees, the falls 18 m downstream |
| Jaguar Causeway | sprint 2,732–2,944 (the causeway itself is 2,600–3,058) | 214 m of viaduct | 39.5 → 19.0 | up to 9.5 m | stone arches every 16 m, jaguar statues at its head, fire bowls |
| Várzea Boardwalk | circuit 1,207–1,579 | 374 m, all over water | 1.8 | 2.5 m to the flooded floor (1.8 m above the water) | planks on stilts; the omega has a rope-and-post rail |

**The Hollow** is the only tunnel: a fallen kapok trunk lying along the road, sprint 674–710 m (circuit 584–620 m).
- **Size.** 36 m long, inner radius 12 m with its axis 3 m above the road, outer radius 14 m. The interior height is 15 m at the centre, and the half-chord at road level is 11.6 m.
- **It passes the arch rule (1.9 c).** Its walls are 11.6 m from the centre, at least the wall line (8.85 m) plus 2.5 m. The ceiling is at least 12 m above the road.
- **Inside.** Light shafts through rot-holes in the roof, moss, bracket fungi glowing faintly at night, and a few bats.

### 3.4 Code: the height function (`sim/src/world/amazon.ts`, complete)

```ts
// The Amazon city ("Sumaúma Falls"): one terrain function for the whole map.
// +x is east, +z is south (towards the main river), y is up. River level is y = 0, the same
// level as the coast's sea, so the existing water plane, splash test and AI respawn rules work
// unchanged: anything below 0 is water.
// Pure TS (no three.js) so world checks run in Node.

import { Simplex } from '../core/rng';
import { clamp, lerp, smoothstep } from '../core/math';

const nA = new Simplex(5150);
const nB = new Simplex(9071);

/** Water level of the main river, the creeks, the gorge pool and the lagoon. */
export const RIVER_LEVEL = 0;

// ---------------------------------------------------------------- the main river
/** z of the main river's north waterline at x. The river is about 1.15 km wide. */
/** East of x = 450 the river swings 250 m north towards the escarpment (the beach finish). */
export function bankZ(x: number) {
  return 600 + 45 * Math.sin(x * 0.0012 + 0.7) + 22 * Math.sin(x * 0.0037 + 2.1) - 250 * smoothstep(450, 950, x);
}
/** z of the far (south) waterline. */
export function farBankZ(x: number) {
  return bankZ(x) + 1150 + 140 * Math.sin(x * 0.0007 + 1.3);
}

// ---------------------------------------------------------------- the escarpment
/** z of the escarpment's top edge (the rim): the plateau lies north of it (smaller z). */
export function rimZ(x: number) {
  return -210 + 35 * Math.sin(x * 0.0021 + 0.4) + 18 * Math.sin(x * 0.0053 + 1.1);
}
/** Horizontal depth of the escarpment face, rim to foot (m). */
export const FACE = 95;

// ---------------------------------------------------------------- channels (polylines)
export interface Channel {
  name: string;
  pts: [number, number][];
  /** half width at each point (m) */
  w: number[];
  /** bed height (m): below 0 the global water fills it */
  bed: number;
  /** wall steepness: 1 = sheer gorge, 0 = soft creek bank */
  sheer: number;
}

/** Sumaúma Gorge: cut back into the plateau by the falls. Round head (the falls pool) at the
 *  first point, the mouth where it leaves the escarpment at the last. */
export const GORGE: Channel = {
  name: 'gorge',
  pts: [[150, -430], [155, -370], [160, -300], [165, -230], [170, -160], [172, -110]],
  w: [40, 44, 50, 56, 60, 62],
  bed: -3.5, sheer: 1,
};

/** Falls Creek: the gorge's outflow, across the floodplain to the main river (the start runs up
 *  its west bank). */
export const FALLS_CREEK: Channel = {
  name: 'falls-creek',
  pts: [[172, -110], [160, 0], [152, 100], [150, 200], [152, 300], [160, 410], [172, 520], [184, 640], [186, 760]],
  w: [56, 50, 47, 45, 44, 42, 42, 48, 60],
  bed: -3, sheer: 0,
};

/** Caiman Creek: falls off the plateau in a cascade (the Caiman Steps), then across the
 *  floodplain to the river. The alley crosses it low, the canopy stair high. */
export const CAIMAN_CREEK: Channel = {
  name: 'caiman-creek',
  pts: [[-300, -130], [-312, -60], [-332, 10], [-372, 125], [-445, 275], [-535, 425], [-605, 590], [-625, 720]],
  w: [24, 22, 21, 20, 21, 22, 30, 44],
  bed: -2.5, sheer: 0,
};

/** The notch the Caiman Steps cascade has cut down the escarpment face (bed stepped, dry rock;
 *  the water is a prop). */
export const CAIMAN_RAVINE: Channel = {
  name: 'caiman-ravine',
  pts: [[-296, -330], [-298, -260], [-299, -200], [-300, -130]],
  w: [9, 11, 14, 22],
  bed: 0, sheer: 1,
};

/** The plateau river that feeds Sumaúma Falls, in a shallow channel: water at PLATEAU_WATER. */
export const PLATEAU_RIVER: Channel = {
  name: 'plateau-river',
  pts: [[160, -1900], [130, -1450], [110, -1080], [140, -800], [152, -600], [150, -470]],
  w: [20, 18, 17, 16, 16, 16],
  bed: 44, sheer: 0.4,
};
/** Water level of the plateau river (a ribbon, like a gorge's in river.ts): the falls drop from
 *  here to the pool at 0. */
export const PLATEAU_WATER = 47.5;

/** Lily Lagoon: a bay on the riverbank, carpeted with giant water lilies (the circuit's wing gate
 *  glides across its mouth). */
export const LAGOON = { x: -235, z: 575, rx: 62, rz: 46 };

/** The flooded forest (várzea) round the lagoon: the river spills in among the trees, 0.7 m deep.
 *  The circuit crosses it on a plank boardwalk. */
export const FLOOD = { x: -270, z: 548, rx: 180, rz: 66 };

/** Sandbars where the caimans bask (raised to just above the water). */
export const SANDBARS: { x: number; z: number; rx: number; rz: number; rot: number }[] = [
  { x: 190, z: 590, rx: 60, rz: 14, rot: 0.5 }, // Falls Creek mouth, beside the grid
  { x: 154, z: 360, rx: 34, rz: 9, rot: 1.4 }, // Falls Creek, east of the start straight
  { x: -360, z: 108, rx: 22, rz: 7, rot: 1.2 }, // Caiman Creek, under the Caiman Crossing
  { x: -298, z: -112, rx: 16, rz: 6, rot: 0.1 }, // the Caiman Steps pool, under the canopy stair
  { x: 170, z: -413, rx: 18, rz: 6, rot: 0.4 }, // the falls pool, under the glide
  { x: -470, z: 310, rx: 26, rz: 7, rot: 1.1 }, // Caiman Creek, beside the circuit's Creek Road
  { x: 1200, z: 485, rx: 130, rz: 20, rot: 0.05 }, // a river island off the finish
];

/** Tabletop mountains (tepuis) on the northern horizon: flat tops, sheer walls. */
export const TEPUIS = [
  { x: 520, z: -2900, rx: 560, rz: 330, top: 380, rot: 0.25 },
  { x: -1450, z: -2650, rx: 320, rz: 220, top: 260, rot: -0.4 },
];

interface Shape { c: Channel; len: number[]; total: number; minx: number; maxx: number; minz: number; maxz: number }
const shape = (c: Channel): Shape => {
  const len = [0];
  for (let i = 1; i < c.pts.length; i++) len.push(len[i - 1] + Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]));
  const pad = Math.max(...c.w) * 1.6;
  const xs = c.pts.map((p) => p[0]), zs = c.pts.map((p) => p[1]);
  return { c, len, total: len[len.length - 1], minx: Math.min(...xs) - pad, maxx: Math.max(...xs) + pad, minz: Math.min(...zs) - pad, maxz: Math.max(...zs) + pad };
};
const SHAPES = {
  gorge: shape(GORGE), falls: shape(FALLS_CREEK), caiman: shape(CAIMAN_CREEK), ravine: shape(CAIMAN_RAVINE), plateau: shape(PLATEAU_RIVER),
};

/** Distance from (x, z) to a channel's centre line, how far along (0..1) and its half width there. */
export function channelAt(s: Shape, x: number, z: number) {
  if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) return null;
  const p = s.c.pts;
  let best = Infinity, along = 0, wi = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) {
      best = d;
      along = (s.len[i - 1] + t * (s.len[i] - s.len[i - 1])) / s.total;
      wi = lerp(s.c.w[i - 1], s.c.w[i], t);
    }
  }
  // banks wander a little so the channels never look drawn with a compass
  const wander = 1 + 0.1 * nB.noise(x * 0.013, z * 0.013);
  return { d: best, along, w: wi * wander };
}

/** The plateau river's water level where its channel holds water, else null: never over the
 *  gorge's pit, where the falls take over. The plateau's land.waterAt, and its 'river' zone. */
export function plateauWaterAt(x: number, z: number): number | null {
  const q = channelAt(SHAPES.plateau, x, z);
  if (!q || q.d > q.w * 1.5) return null;
  const h = naturalHeight(x, z);
  return h < PLATEAU_WATER && h > PLATEAU_RIVER.bed - 1.5 ? PLATEAU_WATER : null;
}

/** Cut a channel into ground height h. */
function cut(s: Shape, x: number, z: number, h: number, bedAt?: (along: number) => number) {
  const q = channelAt(s, x, z);
  if (!q) return h;
  const edge = q.w * (s.c.sheer > 0.5 ? 1.05 : 1.5);
  if (q.d > edge) return h;
  const bed = bedAt ? bedAt(q.along) : s.c.bed;
  if (s.c.sheer > 0.5) {
    // gorge walls: a talus at the foot steepening to a sheer rim (as region.ts's gorgeCut)
    const u = clamp((q.d - q.w * 0.34) / (q.w * 0.71), 0, 1);
    return lerp(h, bed, 1 - Math.pow(u, 2.4));
  }
  // creek banks: a soft bank down to a flat bed
  const u = smoothstep(q.w * 0.55, edge, q.d);
  return Math.min(h, lerp(bed, h, u));
}

// ---------------------------------------------------------------- the height function
/** Floodplain (várzea) ground between the escarpment foot and the river. */
function floodplain(x: number, z: number) {
  const dB = bankZ(x) - z; // metres inland of the north waterline (negative = in the river)
  const far = z - farBankZ(x); // metres south of the far waterline
  if (dB < 0 && far < 0) {
    // the river: shelving to 9 m deep, sandy shallows at each bank
    const off = Math.min(-dB, -far);
    return -0.8 - Math.min(8.5, off * 0.045);
  }
  const d = dB >= 0 ? dB : far;
  // beach for the first 30 m, a natural levee 60-140 m in, then the floodplain rising gently inland
  const beach = lerp(-0.8, 2.4, smoothstep(0, 30, d));
  const levee = 1.1 * Math.exp(-(((d - 95) / 45) ** 2));
  const plain = 3.3 + 3.2 * smoothstep(60, 900, d) + levee + 1.1 * nA.fbm(x * 0.0045, z * 0.0045, 3);
  return d < 30 ? beach : lerp(beach, plain, smoothstep(30, 70, d));
}

function plateau(x: number, z: number) {
  const s = rimZ(x) - z; // metres north of the rim
  const hills = 75 * smoothstep(500, 2600, s) * (0.55 + 0.45 * nA.ridge(x * 0.0009, z * 0.0009, 3));
  return 52 + 3.5 * nA.fbm(x * 0.003, z * 0.003, 3) + hills;
}

function tepui(t: typeof TEPUIS[number], x: number, z: number, h: number) {
  const dx = x - t.x, dz = z - t.z;
  const c = Math.cos(t.rot), s = Math.sin(t.rot);
  const lx = (dx * c - dz * s) / t.rx, lz = (dx * s + dz * c) / t.rz;
  const r = Math.sqrt(lx * lx + lz * lz) * (1 + 0.06 * nB.noise(x * 0.004, z * 0.004));
  if (r > 1.6) return h;
  // a sheer wall from r = 1.0 to 0.94, a talus skirt out to 1.6, a slightly rough top
  const top = t.top + 6 * nA.fbm(x * 0.01, z * 0.01, 2);
  const wall = 1 - smoothstep(0.94, 1.0, r);
  const skirt = (1 - smoothstep(1.0, 1.6, r)) * 0.28;
  return Math.max(h, lerp(h, top, Math.max(wall, skirt * (1 - wall) + wall)));
}

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  const s = rimZ(x) - z; // + on the plateau, - below the rim
  const fl = floodplain(x, z);
  let h: number;
  if (s >= 0) h = plateau(x, z);
  else if (s <= -FACE) h = fl;
  else {
    const t = (s + FACE) / FACE; // 0 at the foot, 1 at the rim
    const k = 0.35 * smoothstep(0, 0.55, t) + 0.65 * smoothstep(0.5, 0.95, t);
    h = lerp(fl, plateau(x, z), k);
  }
  // the flooded forest, then the lagoon: a bowl open to the river. The trees stand on hummocks
  // (islands just above the water: no tree stands in water); none under the boardwalk's band
  // (z 470-560 round the omega, a 16 m band elsewhere) or the lagoon glide, so the deck stays a bridge.
  {
    const r = Math.hypot((x - FLOOD.x) / FLOOD.rx, (z - FLOOD.z) / FLOOD.rz) * (1 + 0.08 * nB.noise(x * 0.01, z * 0.01));
    if (r < 1.15) {
      h = Math.min(h, lerp(-0.7, h, smoothstep(0.85, 1.12, r)));
      const band = x > -345 && x < -120 ? z > 470 && z < 560 : Math.abs(z - 543) < 16;
      const isle = nA.noise(x * 0.05, z * 0.05) + 0.35 * nB.noise(x * 0.13, z * 0.13);
      if (r < 0.85 && !band && isle > 0.25) h = Math.max(h, lerp(-0.7, 0.9, smoothstep(0.25, 0.5, isle)));
    }
  }
  {
    const r = Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz);
    if (r < 1.5) h = lerp(h, -2.2, 1 - smoothstep(0.8, 1.25, r));
  }
  // channels
  h = cut(SHAPES.plateau, x, z, h);
  // the ravine's bed steps down the face: plateau stream level at its head, the pool at its foot
  h = cut(SHAPES.ravine, x, z, h, (a) => lerp(47, -1, smoothstep(0.05, 1, a)));
  h = cut(SHAPES.caiman, x, z, h);
  h = cut(SHAPES.falls, x, z, h);
  h = cut(SHAPES.gorge, x, z, h);
  // sandbars just above the water
  for (const b of SANDBARS) {
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), sn = Math.sin(b.rot);
    const r = Math.hypot((dx * c - dz * sn) / b.rx, (dx * sn + dz * c) / b.rz);
    if (r < 1.3 && h < 0.7) h = lerp(h, 0.55, 1 - smoothstep(0.7, 1.15, r));
  }
  for (const t of TEPUIS) h = tepui(t, x, z, h);
  // fine ground roughness, none in the water
  h += 0.5 * nB.fbm(x * 0.02, z * 0.02, 2) * smoothstep(-0.5, 2, h);
  return h;
}

// ---------------------------------------------------------------- what grows where
export type AmazonZone = 'river' | 'flooded' | 'beach' | 'varzea' | 'face' | 'terra' | 'gorge' | 'tepui';

/** Clearings in the forest (no canopy, grass and shrubs): the Sun Terrace fills the inside of the
 *  corner after the Leap, and the Leap's crowd stands on the gorge's east rim. */
export const CLEARINGS = [
  { name: 'Sun Terrace', x: 284, z: -345, r: 70 },
  { name: 'Leap east rim', x: 232, z: -400, r: 25 },
];

export function zoneAt(x: number, z: number): AmazonZone {
  const h = naturalHeight(x, z);
  if (h < 0.2) return 'river';
  if (plateauWaterAt(x, z) !== null) return 'river'; // the plateau river: no trees, no canopy
  // the flooded forest's hummocks: trees on islands just above the water
  if (Math.hypot((x - FLOOD.x) / FLOOD.rx, (z - FLOOD.z) / FLOOD.rz) < 1) return 'flooded';
  const g = channelAt(SHAPES.gorge, x, z);
  if (g && g.d < g.w * 1.05) return 'gorge';
  if (TEPUIS.some((t) => Math.hypot((x - t.x) / t.rx, (z - t.z) / t.rz) < 1.1)) return 'tepui';
  if (h < 2.6) return 'beach';
  const s = rimZ(x) - z;
  if (s > 0) return 'terra';
  if (s > -FACE) return 'face';
  return 'varzea';
}

/** Height of the forest canopy's top above sea level (0 = open ground: water, beaches, cliffs).
 *  Used for the far terrain's silhouette, the mid-distance canopy shell and the sightline checks. */
export function canopyTop(x: number, z: number): number {
  const zn = zoneAt(x, z);
  if (zn === 'river' || zn === 'beach' || zn === 'gorge') return 0;
  const h = naturalHeight(x, z);
  const lumps = 4 * nA.fbm(x * 0.02, z * 0.02, 2) + 3 * nB.noise(x * 0.006, z * 0.006);
  // the face: rock, vine curtains and shrubs; the flooded forest: trees standing in the water
  let height = zn === 'varzea' ? 27 : zn === 'flooded' ? 24 : zn === 'face' ? 8 : zn === 'tepui' ? 8 : 34;
  for (const c of CLEARINGS) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) height = Math.min(height, lerp(2, height, smoothstep(c.r * 0.8, c.r, d))); }
  return Math.max(h, 0) + height + lumps;
}
```

### 3.5 Code: the framework `Land` (`sim/land.ts`, complete)

```ts
// The Amazon's Land for the city framework (japan/DESIGN.md 1.3), over the heights in amazon.ts.
// It goes to src/cities/amazon/land.ts with amazon.ts folded in; the two interfaces below are local
// copies of the framework's, so this file typechecks before the framework exists.
import { Simplex } from './src/core/rng';
import { naturalHeight, zoneAt, rimZ, FACE, CLEARINGS, GORGE, CAIMAN_RAVINE, PLATEAU_RIVER, PLATEAU_WATER, plateauWaterAt } from './src/world/amazon';

interface WaterBody {
  id: string; kind: 'pond' | 'tarn' | 'river'; level: number;
  ellipses?: { x: number; z: number; rx: number; rz: number }[];
  line?: [number, number][]; half?: number;
  colour: string; calm: number;
}
interface Land {
  height(x: number, z: number): number;
  biome(x: number, z: number): string;
  trees(x: number, z: number): number;
  noise(x: number, z: number, f?: number): number;
  seaLevel: number | null;
  waters: WaterBody[];
  waterAt(x: number, z: number): number | null;
  fine?(x0: number, z0: number, x1: number, z1: number): boolean;
}

const n = new Simplex(4401);

/** Biomes: river, beach, varzea (floodplain forest), flooded (hummocks in the flooded forest),
 *  face (the escarpment: rock, vine curtains, shrubs), terra (plateau forest), gorge, tepui, and
 *  clearing (the Sun Terrace and the Leap's east rim). */
function biome(x: number, z: number): string {
  for (const c of CLEARINGS) if (Math.hypot(x - c.x, z - c.z) < c.r * 0.85) return 'clearing';
  return zoneAt(x, z);
}

const COVER: Record<string, number> = { river: 0, beach: 0.04, varzea: 0.85, flooded: 0.75, face: 0.3, terra: 0.95, gorge: 0, tepui: 0.15, clearing: 0.05 };

const box = (pts: [number, number][], pad: number) => ({
  x0: Math.min(...pts.map((p) => p[0])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad,
  z0: Math.min(...pts.map((p) => p[1])) - pad, z1: Math.max(...pts.map((p) => p[1])) + pad,
});
const FINE = [box(GORGE.pts, 110), box(CAIMAN_RAVINE.pts, 40)];

export const AMAZON_LAND: Land = {
  height: naturalHeight,
  biome,
  trees: (x, z) => COVER[biome(x, z)] ?? 0.5,
  noise: (x, z, f = 1) => n.noise(x * 0.01 * f, z * 0.01 * f),
  // the main river, the creeks, the gorge pool, the lagoon and the flooded forest all sit at the
  // global plane (y 0), painted brown by the city's water style
  seaLevel: 0,
  // half 19: the ground lies below the water up to 18.5 m from the line (wet.ts)
  waters: [{ id: 'plateau-river', kind: 'river', level: PLATEAU_WATER, line: PLATEAU_RIVER.pts, half: 19, colour: '#7a5a36', calm: 0.25 }],
  // in the channel only: not over the gorge's pit, where the falls take over
  waterAt: plateauWaterAt,
  // the gorge, the ravine and the escarpment face need the fine terrain mesh
  fine(x0, z0, x1, z1) {
    if (FINE.some((b) => x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1)) return true;
    for (const x of [x0, (x0 + x1) / 2, x1]) { const r = rimZ(x); if (z1 > r - 10 && z0 < r + FACE + 10) return true; }
    return false;
  },
};

if (process.argv[1]?.endsWith('land.ts')) {
  for (const [x, z] of [[150, -600], [150, -470], [92, 524], [-235, 575], [-300, 520], [290, -345], [78, -508], [-297, -200], [1296, 365]] as [number, number][])
    console.log(`(${x}, ${z}) h ${naturalHeight(x, z).toFixed(1)} biome ${AMAZON_LAND.biome(x, z)} trees ${AMAZON_LAND.trees(x, z)} water ${AMAZON_LAND.waterAt(x, z)} fine ${AMAZON_LAND.fine!(x - 50, z - 50, x + 50, z + 50)}`);
}
```

**The tepuis.** On Medium the far plane is 3,600 m, and the tepuis are 3.4–3.5 km from the grid, so Low's 2,600 m far plane can't show them as terrain. Make them the city's backdrop: two mesas at their bearings, with a flat top, a sheer wall, a talus skirt, haze and a waterfall thread on the eastern one (ask 5). Then drop the `TEPUIS` loop from `land.height`. The plateau's rising hills stay as terrain, in front of the backdrop.

**Ground colours** (`kit.scenery.ground`):

| Biome | Ground |
|---|---|
| `river` | brown water |
| `beach` | sand `#c9ae7c` / wet `#8d7650` |
| `varzea` | dark leaf litter `#3d3322` / mud `#5a4630` |
| `flooded` | mud `#4a3a28` |
| `face` | red laterite `#9a4a2c` / rock `#6f6558`, with vine curtains |
| `terra` | litter `#4a3c26` / moss `#3f5a2a` |
| `gorge` | wet black rock `#2e2b28` with green algae streaks (`paint`) |
| `clearing` | grass `#6b8a3a` |
| `tepui` | sandstone `#8a6f5a` |

### 3.6 The routes' code (`sim/routesAmazon.ts`, complete)

```ts
// The Amazon city's routes, laid out with a turtle (exact arc radii) over the Amazon terrain.
(globalThis as any).__CITY = 'amazon';
import type { RouteDef, RoutePoint } from './src/world/track';
import { walk, deg, profiled, type Leg } from './lib';

const D = deg;
/** a turn of `a` degrees (negative = left) at radius r */
const T = (r: number, a: number, extra: Partial<Leg> = {}): Leg => ({ len: (Math.abs(a) * Math.PI / 180) * r, r: a < 0 ? -r : r, ...extra });
const S = (len: number, extra: Partial<Leg> = {}): Leg => ({ len, ...extra });

export interface Section { name: string; legs: Leg[] }

export const SPRINT: Section[] = [
  { name: 'A start straight', legs: [S(250)] },
  { name: 'B buttress alley', legs: [S(20), T(60, -62), S(90), T(45, 40), T(40, -58), S(60), T(50, 30), T(45, -40), S(10)] },
  { name: 'C the hollow + caiman crossing', legs: [S(70, { y: 5 }), S(140, { y: 5 })] },
  { name: 'D to the turnstile tree', legs: [T(60, 50), S(110), T(60, -50), T(30, 171, { y: 6 })] },
  { name: 'E canopy stair', legs: [S(300, { y: 33.8 }), T(120, -35, { y: 41 }), S(85, { y: 49.3 })] },
  { name: 'F plateau run', legs: [T(60, -46), S(76), T(95, 90), S(90)] },
  { name: 'G the leap (road round the head)', legs: [S(14, { y: 52.5 }), T(25, -90, { y: 52.5 }), T(40, 90, { y: 53.5 }), S(30, { y: 53.5 }), T(40, 90, { y: 52.5 }), T(25, -90, { y: 52.5 }), S(24, { y: 52.5 })] },
  { name: 'H plateau east', legs: [S(30), T(80, 75), S(112), T(100, -66)] },
  { name: 'I jaguar causeway', legs: [S(10, { y: 51.5 }), S(450, { y: 8 })] },
  { name: 'J the lianas + beach', legs: [S(60), T(60, 81), S(10), T(50, -50), T(50, 75), S(10), T(55, -60), T(55, 45), S(115), T(70, -100), S(200)] },
];

export function sprintWalk() { return walk(92, 560, D(-90), SPRINT.flatMap((s) => s.legs), 15); }

export function sprint(): RouteDef {
  const w = sprintWalk();
  const points = profiled(w.pts.map((p) => ({ x: p.x, z: p.z, ...(p.y !== undefined ? { y: p.y } : {}) })), 50, 0.1);
  return {
    id: 'amazon-canopy', name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'forest', closed: false, points, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
    wingGates: [{ launch: [56, -425], land: [254, -425] }],
    // no barrier on the bridges and the canopy road: falling off means a respawn
    barrierZones: [
      { from: 765, to: 840, kind: 'none' }, // Caiman Crossing (plank bridge, 44 m span, 3 m over the water)
      { from: 1150, to: 1585, kind: 'none' }, // Canopy Stair (trestle, tree platforms, rope spans)
      { from: 2064, to: 2124, kind: 'none' }, // Brink Bridge (38 m, 18 m upstream of the falls' lip)
      { from: 2600, to: 3058, kind: 'none' }, // Jaguar Causeway (ancient stone viaduct down the escarpment)
      { from: 2236, to: 2600, kind: 'stone' }, // mossy ruin walls round the Sun Terrace
    ],
    driftZones: [
      { from: 262, to: 622, name: 'Buttress Alley' },
      { from: 1040, to: 1140, name: 'Turnstile Tree' },
      { from: 3120, to: 3440, name: 'The Lianas' },
    ],
    checkpointSpacing: 330,
    runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
  };
}

// ---------------------------------------------------------------- the circuit
import { LAGOON, FLOOD } from './src/world/amazon';
export const BOARDWALK_Y = 1.8;
/** Round the lagoon's inland side on an ellipse (as routes.ts inletDetour), from heading east on z = zRoad. */
function lagoonDetour(zRoad: number, radX: number, radZ: number, steps: number) {
  const c = LAGOON;
  const a0 = Math.asin(Math.max(-0.9, Math.min(0.9, (c.z - zRoad) / radZ)));
  const pts: RoutePoint[] = [];
  const s0 = Math.PI + a0, s1 = 2 * Math.PI - a0;
  for (let i = 0; i <= steps; i++) { const a = s0 + ((s1 - s0) * i) / steps; pts.push({ x: c.x + radX * Math.cos(a), z: c.z + radZ * Math.sin(a) }); }
  const a = pts[0], b = pts[pts.length - 1];
  return { pts, gate: { launch: [a.x - 14, zRoad] as [number, number], land: [b.x + 24, zRoad] as [number, number] }, west: a.x, east: b.x };
}

export const LOOP_ZROAD = 543; // the bank road's line (Caiman Corner's exit)
export const CIRCUIT: Section[] = [
  { name: 'L1 start straight', legs: [S(160)] },
  { name: 'L2 buttress alley', legs: SPRINT[1].legs.slice(0, 8) },
  { name: 'L3 the hollow', legs: [S(98)] },
  { name: 'L4 creek road', legs: [T(45, -62), S(320), T(150, 25), T(40, -143)] },
];

export function circuitWalk() { return walk(92, 470, D(-90), CIRCUIT.flatMap((s) => s.legs), 15); }

/** The lagoon detour: from heading east on z = LOOP_ZROAD at x = xa, a left, a long right round the
 *  lagoon's inland side and a left back onto the line (an omega); the glide flies the line. */
export const LAGOON_LEGS = (): Leg[] => [T(40, -60), T(70, 120), T(40, -60)];
export const LAGOON_W = 2 * 40 * Math.sin(Math.PI / 3) + 2 * 70 * Math.sin(Math.PI / 3);
export const LAGOON_XA = -235 - LAGOON_W / 2;

export function circuit(): RouteDef {
  const w = circuitWalk();
  const e = w.end;
  const head = w.pts.map((p) => ({ x: p.x, z: p.z }));
  // the bank road: straight east to the lagoon, the omega round it, straight east, then left onto the start straight
  const rest = walk(e.x, e.z, e.h, [S(LAGOON_XA - e.x), ...LAGOON_LEGS(), S(40 - (LAGOON_XA + LAGOON_W)), T(52, -90), S(20)], 15, undefined);
  const xb = LAGOON_XA + LAGOON_W;
  // the boardwalk: the bank road and the omega through the flooded forest ride at a fixed 1.8 m
  const inFlood = (x: number, z: number) => Math.hypot((x - FLOOD.x) / FLOOD.rx, (z - FLOOD.z) / FLOOD.rz) < 1.12;
  const pts = [...head, ...rest.pts.slice(1).map((p) => ({ x: p.x, z: p.z, ...(inFlood(p.x, p.z) ? { y: BOARDWALK_Y } : {}) }))];
  const closePts = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[0].x, p.z - pts[0].z) > 8);
  return {
    id: 'amazon-varzea', name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'forest', closed: true,
    points: profiled(closePts, 50, 0.1), width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
    wingGates: [{ launch: [LAGOON_XA - 14, LOOP_ZROAD], land: [xb + 24, LOOP_ZROAD] }],
    // the Várzea Boardwalk through the flooded forest: open on its straights, railed round the lagoon
    barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
    driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
  };
}

// ---------------------------------------------------------------- ramps and rings (for the gameplay team's kit)
/** Ramps (free-standing, not wing-gate kickers): the lip is `at` m along its route; the ramp rises
 *  parabolically over `len` m to `h` m (so its lip angle is atan(2h/len)), `w` m wide, centred `lat` m
 *  right of the centreline (negative = left). Each lands on a straight before the line brakes
 *  (ramp.ts): the car can't brake in the air. */
export const RAMPS = [
  { route: 'amazon-canopy', name: 'Temple Steps', at: 2680, len: 20, h: 1.6, w: 7, lat: 0, kit: 'stone' },
  { route: 'amazon-canopy', name: 'Beach Launch', at: 3700, len: 14, h: 1.2, w: 6, lat: 0, kit: 'driftwood' },
  { route: 'amazon-varzea', name: 'Root Hop', at: 740, len: 17, h: 1.2, w: 6, lat: 0, kit: 'root' },
];
/** Glowing rings: centre (x, y, z), the heading you fly through them (degrees: 0 = east, -90 = north),
 *  radius (m). Non-solid; they count only for a car in the air. */
export const RINGS = [
  { route: 'amazon-canopy', name: 'Falls Ring', at: [150, 61, -435] as [number, number, number], heading: 0, r: 4.5 },
  { route: 'amazon-canopy', name: 'Beach Ring', at: [1184, 6.5, 365] as [number, number, number], heading: 0, r: 3.5 },
  { route: 'amazon-varzea', name: 'Lily Ring', at: [-235, 7.5, 550] as [number, number, number], heading: 0, r: 4 },
];

if (process.argv[1]?.endsWith('routesAmazon.ts')) {
  let x = 92, z = process.argv[3] === 'loop' ? 470 : 560, h = D(-90), y: number | undefined;
  for (const s of (process.argv[3] === 'loop' ? CIRCUIT : SPRINT)) {
    const h0 = h; let hh = h;
    const w = walk(x, z, h, s.legs, 15, y);
    ({ x, z, h } = w.end); y = w.end.y;
    if (process.argv[2] === 'legs') { let xx = w.pts[0].x, zz = w.pts[0].z; let k = 0; for (const l of s.legs) { const ww = walk(xx, zz, k === 0 ? h0 : hh, [l], 15); xx = ww.end.x; zz = ww.end.z; hh = ww.end.h; k++; console.log('    leg', k, l.len.toFixed(0), l.r ?? 0, '->', xx.toFixed(0), zz.toFixed(0), (hh * 180 / Math.PI).toFixed(0)); } }
    console.log(s.name.padEnd(32), 'end', x.toFixed(0), z.toFixed(0), 'hdg', (h * 180 / Math.PI).toFixed(0), 'y', y?.toFixed(1) ?? '-', 'len', s.legs.reduce((a, l) => a + l.len, 0).toFixed(0));
  }
}
```

The turtle (`walk`), `profiled()` and the map renderer are in `sim/lib.ts`.

---

## 4. Placement map

Coordinates are (x, y, z), with x east, z south and y up; the water is at y 0. "Clear" is the distance from the footprint's edge to the nearest road edge, beyond the 2.6 m shoulder, from `clear.ts`.

### 4.1 Landmarks

| Landmark | Where | Size | Relative to the road |
|---|---|---|---|
| **Sumaúma Falls** | x 130–170, z −472, from y 47.5 to 0 | curtain 40 × 47.5 m, spray to about 25 m | Clear 5.5 m from Brink Bridge's west approach (2,068 m), which crosses the river 18 m upstream of the lip. The Leap's glide passes 47–50 m in front of it. Seen from the grid (1.0 km, dead ahead). |
| **The Mother Tree** (an emergent kapok) | (78, 51.7, −508) | trunk r 6; buttress fins to r 18; about 100 m tall (top 146–152); umbrella crown r 38 from y 108 to 152 | Buttresses are 12.6 m clear of the head loop (2,048 m). The crown overhangs the road at least 55 m above it. Its edge is 45 m from the glide line (rule 1.9 e asks 20 m), and the trunk's buttresses 65 m. Its top is seen from every grid slot (clear) and from mid-glide. |
| **The Hollow** | sprint 674–710 m at (−241…−277, 5, 115) | 36 m trunk, r 12/14 | Over the road (3.3). |
| **Caiman Crossing caimans** | sandbar (−360, 0.4, 108), which runs under the bridge; the caimans lie on its downstream end, x −363…−352, z 92…101 | sandbar 44 × 14 m; 4–6 caimans | The caimans are at least 4 m beyond the corridor (rule 1.9 a; 84 m² of the sandbar qualifies, `caimans.ts`), 14–23 m left of the road's centre and 4.5 m below the deck. Plus the `low` set piece. |
| **The Turnstile Tree** | (−565, 5.1, −42), at the hairpin's centre | trunk r 7; about 45 m tall; buttresses r 12 | Trunk 11.6 m clear (1,068 m). |
| **Caiman Steps** | ravine x −296…−300, z −330…−130 | 5 steps over 48 m of drop | Under the Canopy Stair's rope span (1,416 m), 31 m below the deck. `crane` set piece. |
| **Brink Bridge** | sprint 2,076–2,112 m, z −490 | 38 m rope span | It is the road. |
| **Sun Terrace** (a stepped ruin) | centre (290, 50.5, −345), inside the r 80 corner | 40 × 40 m, 12 m tall, four steps, overgrown, a strangler fig on top | 38.2 m clear. It sits in a clearing (r 70) that opens it to the whole corner. Seen from the Leap's landing (clear). |
| **Jaguar statues** (a pair) | (476.8, 49.5, −199.8) and (471.2, 45.3, −168.2), 16 m each side of the causeway head | r 2.5, 7 m tall, crouching | 4.2 / 4.6 m clear. |
| **Jaguar Causeway** | sprint 2,600–3,058 m | 458 m long, 12.5 m wide, stone arches | It is the road, with fire bowls every 30 m on its edges (lamp zone). |
| **The Lianas** | sprint 3,120–3,440 m | 9 curtains, 34 m apart: a high branch over the road with lianas hanging to 4 m above it | Posts are trunks at least 2.5 m beyond the wall line. Branch underside at least 9 m above the road (rule 1.9 c). Cars brush through the hanging tips; a visual vertex-shader sway, no collision. |
| **Lily Lagoon** | (−235, −2.2, 575), rx 62, rz 46 | about 300 giant lily pads (instanced), 1.5–2.5 m | The circuit's glide crosses its mouth. The pads keep 8.6 m from the glide line (rule 1.9 a), so the band over the water is clear. |
| **Flooded forest** (várzea) | ellipse (−270, 548), rx 180, rz 66 | trees on hummocks only, none within the boardwalk's band or the glide band | The boardwalk crosses it. |
| **River island** | (1200, ~0.5, 485), rx 130, rz 20 | sandbar plus a low wooded island | Off the finish, 100–150 m south-west. |
| **Sandbars with caimans** | (190, 590) at the creek mouth by the grid; (154, 360) east of the start straight; (170, −413) in the falls pool, under the glide; (−298, −112) at the Steps pool; (−470, 310) beside the creek road | 2–6 caimans each, instanced and idle (slow jaws and tails in the vertex shader) | Caimans always lie at least 4 m beyond the corridor (rule 1.9 a) and on sand (1.9 d; any swimmers are `ground: 'water'`). The falls pool's are flagged `underGlide`, 55 m below the glide (1.9 b). |
| **Tepuis** (backdrop) | (520, −2900), top 380; (−1450, −2650), top 260 | 1,120 × 660 m and 640 × 440 m | Bearings from the grid: 7° east of north (east tepui) and 26° west of north (west tepui). |

**Living things and effects.** All of them are instanced or points, with no collision:
- **Macaws:** 3 flocks of 5–8. One crosses the start straight in the first 10 s, one flies over the gorge (it crosses the Leap's view), and one is over the finish beach. Red and blue, flapping in the vertex shader.
- **Butterflies:** blue morphos, 200 on High and 400 on Ultra, in Buttress Alley and the Lianas.
- **Fireflies:** 600 on Medium+ at night, in the flooded forest, Buttress Alley and the Lianas.
- **Mist banks:** 6 on Medium+: over the river at dawn and in rain, and in the gorge all day (spray).
- **Light shafts:** god-rays in Buttress Alley and the Hollow, as cheap additive cards.
- **Rain:** the shared weather.

### 4.2 Scenery kit (six kinds, as on the coast and in Japan)

| Kind | Look | Where | Radius |
|---|---|---|---|
| `kapok` | Emergent giant: a pale grey trunk, buttress fins, an umbrella crown at 40–55 m. LOD 0 about 2.4 k triangles, LOD 1 about 600. | varzea and terra, 1 per about 4,000 m²; 2 at each drift zone's edges, behind the rail | 5.0 |
| `canopy` | Broad-crowned tree, 25–35 m, lianas hanging, 3 crown tints per instance | varzea, terra, flooded hummocks (shorter: 18–24 m) | 3.5 |
| `palm` | Açaí-style clumps and tall single palms | beach, river banks, flooded hummocks | 2.0 |
| `understory` | Merged clump of heliconia, giant-leaf shrubs and ferns | road edges at least 4 m out, clearings' rims, the face | 1.6 |
| `strangler` | Strangler fig and liana tangle round a dead trunk, 15–20 m | terra and varzea, near ruins; the Lianas' posts | 2.4 |
| `rock` | Laterite and sandstone boulders | the face, the gorge rim, the ravine | 1.3 |

**Biome mix** (`pick`):

| Biome | Mix |
|---|---|
| `varzea` | canopy 0.55, kapok 0.08, palm 0.17, understory 0.15, strangler 0.05 |
| `flooded` (hummocks) | canopy 0.5, palm 0.4, understory 0.1 |
| `terra` | canopy 0.6, kapok 0.1, strangler 0.1, understory 0.2 |
| `face` | understory 0.5, rock 0.3, palm 0.2 |
| `beach` | palm 0.7, rock 0.3, sparse |
| `clearing` | understory 0.6, rock 0.4, sparse |
| `gorge`, `river` | none |

The TV bands follow the shapes, for example kapok `[[0.9, 0, 6], [2.5, 6, 30], [12, 30, 52]]` and canopy `[[0.5, 0, 12], [6, 12, 30]]`.

**The canopy shell.** Beyond the scenery distance (650 m on Medium), the forest is one heightfield mesh at `canopyTop` with a canvas texture of crowns. It is 1 draw plus 1 for shadow, about 24 k triangles, and it gives the far silhouette (`canopyTop` is in `amazon.ts`). That shell is what lets Medium keep the coast's scenery density (0.75) while the forest still reads as unbroken.

### 4.3 Sightlines (`sight.ts`, `sight2.ts`: terrain plus the canopy model, with the road and glide corridors cleared)

```
sprint grid, pole (36 m) at (92, 524), eye y 6.1:
   -> falls top (150,-474,46)                CLEAR
   -> falls middle (150,-474,25)             CLEAR
   -> falls foot / spray (150,-468,8)        CLEAR
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 697 m (83,-173) canopy 87 > ray 86
   -> Mother Tree top (78,-508,146)          CLEAR
   -> east tepui (520,-2900,380)             blocked by ground at 3111 m (478,-2563) ground 373 > ray 343
   -> west tepui (-1450,-2650,260)           blocked by canopy at 36 m (76,492) canopy 30 > ray 9
sprint grid, last row (0 m) at (92, 560), eye y 6.4:
   -> falls top (150,-474,46)                CLEAR
   -> falls middle (150,-474,25)             CLEAR
   -> falls foot / spray (150,-468,8)        CLEAR
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 749 m (82,-189) canopy 90 > ray 90
   -> Mother Tree top (78,-508,146)          CLEAR
   -> east tepui (520,-2900,380)             blocked by canopy at 116 m (106,445) canopy 33 > ray 19
   -> west tepui (-1450,-2650,260)           blocked by canopy at 52 m (70,513) canopy 34 > ray 10
start straight 150 m at (92, 410), eye y 5.9:
   -> falls top (150,-474,46)                CLEAR
   -> falls middle (150,-474,25)             CLEAR
   -> falls foot / spray (150,-468,8)        CLEAR
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 168 m (89,242) canopy 36 > ray 28
   -> Mother Tree top (78,-508,146)          blocked by canopy at 168 m (89,242) canopy 36 > ray 31
   -> east tepui (520,-2900,380)             blocked by canopy at 2994 m (476,-2559) canopy 348 > ray 341
   -> west tepui (-1450,-2650,260)           blocked by canopy at 32 m (78,381) canopy 29 > ray 8
circuit grid (line) at (92, 470), eye y 5.2:
   -> falls top (150,-474,46)                CLEAR
   -> falls middle (150,-474,25)             CLEAR
   -> falls foot / spray (150,-468,8)        CLEAR
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 228 m (89,242) canopy 36 > ray 33
   -> Mother Tree top (78,-508,146)          CLEAR
   -> east tepui (520,-2900,380)             blocked by canopy at 112 m (106,359) canopy 29 > ray 17
   -> west tepui (-1450,-2650,260)           blocked by canopy at 32 m (78,441) canopy 32 > ray 7
caiman crossing deck (800 m) at (-367, 115), eye y 7.2:
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 84 m (-318,47) canopy 29 > ray 20
   -> Mother Tree top (78,-508,146)          blocked by canopy at 84 m (-318,47) canopy 29 > ray 22
canopy stair, ravine span (1390 m) at (-323, -111), eye y 31.3:
   -> Mother Tree crown (78,-508,125)        blocked by canopy at 120 m (-238,-196) canopy 54 > ray 51
   -> Mother Tree top (78,-508,146)          blocked by canopy at 124 m (-235,-199) canopy 57 > ray 57
   -> east tepui (520,-2900,380)             blocked by canopy at 120 m (-288,-226) canopy 70 > ray 46
plateau approach (1880 m) at (-26, -425), eye y 52.7:
   -> falls top (150,-474,46)                blocked by ground at 48 m (20,-438) ground 51 > ray 51
   -> falls middle (150,-474,25)             blocked by ground at 16 m (-11,-429) ground 51 > ray 50
   -> Mother Tree top (78,-508,146)          blocked by canopy at 31 m (-2,-445) canopy 89 > ray 75
   -> east tepui (520,-2900,380)             blocked by canopy at 32 m (-20,-456) canopy 87 > ray 57
the lip (1955 m) at (50, -425), eye y 53.7:
   -> falls top (150,-474,46)                blocked by ground at 28 m (75,-437) ground 52 > ray 52
   -> falls middle (150,-474,25)             blocked by ground at 8 m (57,-428) ground 52 > ray 52
   -> falls foot / spray (150,-468,8)        blocked by ground at 8 m (57,-428) ground 52 > ray 50
causeway top (2620 m) at (494, -181), eye y 52.4:
   -> the river at the finish (1150,420,0)   blocked by canopy at 363 m (762,64) canopy 31 > ray 31
causeway mid (2830 m) at (702, -148), eye y 32.2:
   -> the river at the finish (1150,420,0)   blocked by canopy at 64 m (741,-98) canopy 31 > ray 29
Temple Steps arc apex (2716 m), in the air at (589, -166), eye y 47.8:
   -> the river at the finish (1150,420,0)           blocked by canopy at 332 m (818,74) canopy 29 > ray 28
   -> river island (1200,485)                        blocked by canopy at 335 m (818,78) canopy 30 > ray 30
   -> main river south of the start (300,0,700)      blocked by canopy at 275 m (502,95) canopy 34 > ray 34
   -> the far bank forest (900,1900 top 30)          blocked by canopy at 1973 m (883,1785) canopy 32 > ray 31
the Leap, mid-glide (150, 60, -430) at (150, -430), eye y 60.0:
   -> falls top (150,-472,46)                        CLEAR
   -> Mother Tree top (78,-508,146)                  CLEAR
   -> Mother Tree crown (78,-508,125)                blocked by canopy at 43 m (121,-462) canopy 89 > ray 86
   -> the main river (150,0,620)                     CLEAR
   -> Sun Terrace top (290,-345,63)                  blocked by canopy at 52 m (194,-403) canopy 82 > ray 61
   -> east tepui (520,-2900,380)                     blocked by canopy at 112 m (167,-541) canopy 81 > ray 74
Leap landing (2234 m) at (253, -425), eye y 54.7:
   -> Sun Terrace top (290,-345,63)                  CLEAR
boardwalk, lagoon lip (circuit 1301 m) at (-345, 543), eye y 4.0:
   -> Lily Ring (-235,7.5,550)                       CLEAR
   -> falls top (150,-472,46)                        blocked by canopy at 60 m (-319,489) canopy 22 > ray 6
   -> the main river (-235,0,700)                    blocked by canopy at 52 m (-315,586) canopy 23 > ray 3
over the lagoon, mid-glide (-235, 7.5, 543) at (-235, 543), eye y 7.5:
   -> the main river through the lagoon mouth (-235,0,700) CLEAR
   -> Lily Ring (-235,7.5,550)                       CLEAR
   -> falls top (150,-472,46)                        blocked by canopy at 72 m (-210,476) canopy 33 > ray 10
finish line (3840 m) at (1296, 365), eye y 4.6:
   -> river island (1200,485)                        CLEAR
   -> the far bank forest (1300,1700 top 30)         CLEAR
   -> escarpment rim above the Lianas (1000,-260,60) blocked by canopy at 32 m (1282,336) canopy 30 > ray 7
```

**What it means.**
- **From the grid** (the pole, the last row and the circuit's grid): the falls' top, middle and spray foot are clear 1.0 km dead ahead. The Mother Tree's top is clear; its crown is blocked by 0–1 m of rim forest, so its upper 20–26 m show above the escarpment.
- **The tepuis:** the east tepui shows from the pole and from the start straight (each ray first meets the tepui itself), but not from the last row or the circuit's grid, where roadside forest 110 m away hides it. The west tepui is hidden from all of them by roadside forest.
- **On the plateau approach and at the lip:** the falls are hidden below the rim. That is the reveal at take-off.
- **From mid-glide:** the falls, the Mother Tree's top and the river 1 km south are all clear. The Sun Terrace and the east tepui are hidden behind the rim and bank forest; the Sun Terrace appears at the landing.
- **From the Temple Steps' apex:** a sea of canopy to the far bank's forest wall 2 km away. The near river is just hidden (by 1 m) behind the floodplain canopy, so the river is the reward at the beach.
- **From the finish:** the island and the far bank are clear.
- **On the circuit:** the Lily Ring is clear from the lip, and the river is clear through the lagoon mouth from mid-glide.

### 4.4 The horizon, in every direction

| Looking | From the start (grid at (92, 524)) | From the plateau (the Leap) | From the finish (1296, 365) |
|---|---|---|---|
| North | Falls Creek's open gap leads to the escarpment (red laterite, vine curtains), the white falls in their notch, the Mother Tree above the rim, and the plateau hills. The east tepui shows above them from the pole and the start straight (not from the back rows); the west tepui is hidden by roadside forest. | The plateau river running north between forest walls, and the plateau rising gently to about 100 m (50 m above the Leap) 1.6 km away. At glide height the bank forest hides the tepuis (checked). | The forest wall 30 m behind the road (canopy about 30 m). The escarpment, 460–560 m away, is hidden behind it (checked). |
| South | The river, about 1.15 km of brown water, then the far bank's forest wall (canopy 30 m), then mist and sky. | Down the gorge and its mouth to the river, 1 km away. | The river, the island 100–150 m out, the far bank 1.3 km away (both clear). |
| East | The creek and its sandbar, then the floodplain forest. | The gorge's east rim and its forest; the Sun Terrace's clearing opens up at the landing (hidden from mid-glide, checked). | The run-off curving gently left along the beach, with the river on the right and forest on the left. |
| West | Floodplain forest, close beside the road. | The plateau forest you came through. | The beach road you came along, the river bank and forest. |

The far plane is 3,600 m on Medium. The river's far bank at about 1.15–1.4 km and the terrain to x ±2 km cover every view. Low (2,600 m) relies on the backdrop for the tepuis and on fog.

### 4.5 Budget (Medium; B is the coast's step-0 count, about 200 draws)

- **New draws** (main + shadow where relevant):
  - landmarks merged into one mesh per material: 2. That covers the Mother Tree, the Sun Terrace, the statues, the Hollow, the Turnstile Tree, the causeway's arches and the Lianas' branches.
  - dressed spans (rope, plank, trestle, stilts): 2;
  - the falls (curtains, spray, rainbow): 3;
  - the plateau river ribbon: 1;
  - caimans: 2;
  - lilies: 1;
  - macaws: 1;
  - mist: 1;
  - fire bowls and lantern glows: 1;
  - the canopy shell: 2;
  - the backdrop: 1;
  - crowds: 2.

  That is about 19 in all.
- **Freed:** no billboards, quays or coast stand-ins, about −14 (Japan's estimate). So the net is about +5, inside B's margin.
- **If it's over:**
  1. fold the fire-bowl glows into the bowls' emissive (−1);
  2. put the crowds into the landmark mesh (−1);
  3. scenery distance −10 %.
- **Triangles.**
  - Six kinds at density 0.75 and 650 m, with kapok LOD 1 past 120 m.
  - The canopy shell's 24 k triangles replace the far trees the coast draws as its tree band.
  - The forest's own geometry is the one risk. The kapok is the heaviest instance at 2.4 k triangles. If the playtest is more than 5 % over, use kapok LOD 1 from 60 m and halve palm clumps on Medium.
- **Low.** Scenery 0.45 / 380 m; mist, fireflies, butterflies and lens droplets off.
- **First frame.** No new files: everything is procedural, with canvas atlases for bark, crowns, leaves and the falls.

---

## 5. The first 30 s a judge sees

This assumes the city's first event is the sprint at golden hour (sweep 17 → 20 h).
- **Pre-race.** The title or hero shot is from the river side of the grid, looking north up the creek. The car sits on the pole, with the caimans' sandbar and a macaw flock to the right, and the falls catching gold light 1 km ahead under the Mother Tree.
- **Countdown, 3.2 s.**
- **Then** times are after the green light, from `timeline.ts` (the autopilot starts last, P6, at road 14 m).

```
t+ 0.0 s  player  -22 m race (road 14 m)   0 km/h P6  y 4.2  leader Rook -2 m
t+ 2.5 s  player   -2 m race (road 34 m)  44 km/h P5  y 3.9  leader Rook 18 m
t+ 5.0 s  player   52 m race (road 88 m) 105 km/h P3  y 3.1  leader Rook 78 m
t+ 7.5 s  player  150 m race (road 186 m) 169 km/h P2  y 4.2  leader Rook 162 m
t+10.0 s  player  242 m race (road 278 m)  93 km/h P1  y 3.5  leader You 242 m
t+12.5 s  player  314 m race (road 350 m) 124 km/h P1  y 3.8  leader You 314 m
t+15.0 s  player  410 m race (road 446 m) 111 km/h P1  y 4.5  leader You 410 m
t+17.5 s  player  478 m race (road 514 m) 108 km/h P1  y 5.3  leader You 478 m
t+20.0 s  player  568 m race (road 604 m) 121 km/h P1  y 4.5  leader You 568 m
t+22.5 s  player  670 m race (road 706 m) 172 km/h P1  y 5.0  leader You 670 m
t+25.0 s  player  780 m race (road 816 m) 119 km/h P1  y 5.0  leader You 780 m
t+27.5 s  player  854 m race (road 890 m) 115 km/h P1  y 5.3  leader You 854 m
t+30.0 s  player  946 m race (road 982 m) 115 km/h P1  y 5.7  leader You 946 m
t+32.5 s  player 1016 m race (road 1052 m)  74 km/h P1  y 5.5  leader You 1016 m
t+35.0 s  player 1070 m race (road 1106 m)  59 km/h P1  y 5.6  leader You 1070 m
```

| Time | Where (road m) | What the judge sees |
|---|---|---|
| −3.2 to 0 | grid | The countdown. A low shot past the rear wheels shows the start crowd on its stilt stand and the falls dead ahead. |
| 0–7.5 s | 14 → 186 | Flat out up the creek bank to 169 km/h, passing four rivals (P6 to P2 by 7.5 s). A macaw flock crosses the road. The falls grow ahead, and the sandbar caimans slide off to the right. |
| 7.5–10 s | 186 → 278 | Brake for Buttress Alley. The road dives between pale kapok trunks with fins taller than the car. Light shafts. Into the lead (P1) at 10 s. |
| 10–20 s | 278 → 604 | The drift zone: five linked bends between the roots. The boost bar fills; butterflies scatter from the understory. |
| 20–22.5 s | 604 → 706 | Out of the alley and accelerating, straight into **the Hollow** at 172 km/h: a 36 m tunnel through a fallen trunk, dark wood flashing past and green light at both ends (the `tunnel` set piece in replays). |
| 22.5–25 s | 706 → 816 | Out into daylight and onto **Caiman Crossing**: planks, no rails, the creek 5 m below and caimans basking on a sandbar just off to the left. The car brakes to 119 km/h on a deck with nothing on either side. |
| 25–30 s | 816 → 982 | Off the bridge (the rails come back at 840 m) and through the S-bend at 115 km/h toward the Turnstile Tree's 45 m trunk. Its hairpin, the second drift zone, follows at 32–35 s (down to 59 km/h). |

By 30 s the judge has seen:
- the city's whole promise: the falls and the Mother Tree as the goal;
- giant roots and a drift section;
- a tunnel through a tree;
- the first open-edged bridge over caimans;
- the falls' gorge in the escarpment, where the route climbs next.

After that, at the autopilot's pace with the gate taken (`when-sprint.txt`):
- the Canopy Stair at 0:37;
- the Leap at 0:59 (landing at 1:06);
- Temple Steps at 1:18;
- the Beach Launch at 1:45;
- the finish at 1:48.

```
# no forced wing meter (the autopilot drives the road round the gorge head)
Canopy Stair         road 1150 m at 0:37.3 (37.3 s), 93 km/h, P1
ravine span          road 1416 m at 0:43.8 (43.8 s), 159 km/h, P1
the Leap lip         road 1962 m at 0:59.6 (59.6 s), 79 km/h, P1
landing              road 2234 m at 1:12.4 (72.4 s), 83 km/h, P1
Sun Terrace corner   road 2300 m at 1:14.7 (74.7 s), 104 km/h, P1
causeway head        road 2600 m at 1:23.1 (83.1 s), 137 km/h, P1
Temple Steps lip     road 2680 m at 1:25.0 (85.0 s), 173 km/h, P1
the Lianas           road 3120 m at 1:33.3 (93.3 s), 100 km/h, P1
Beach Launch lip     road 3700 m at 1:52.2 (112.2 s), 139 km/h, P1
finish               road 3840 m at 1:55.2 (115.2 s), 197 km/h, P1
# wing meter held full (as racesim.ts): the autopilot takes the Leap
Canopy Stair         road 1150 m at 0:37.0 (37.0 s), 93 km/h, P1
ravine span          road 1416 m at 0:43.5 (43.5 s), 159 km/h, P1
the Leap lip         road 1962 m at 0:59.0 (59.0 s), 121 km/h, P1
landing              road 2234 m at 1:05.8 (65.8 s), 107 km/h, P1
Sun Terrace corner   road 2300 m at 1:07.9 (67.9 s), 106 km/h, P1
causeway head        road 2600 m at 1:16.2 (76.2 s), 137 km/h, P1
Temple Steps lip     road 2680 m at 1:18.1 (78.1 s), 173 km/h, P1
the Lianas           road 3120 m at 1:26.4 (86.4 s), 100 km/h, P1
Beach Launch lip     road 3700 m at 1:45.3 (105.3 s), 139 km/h, P1
finish               road 3840 m at 1:48.3 (108.3 s), 197 km/h, P1
```
