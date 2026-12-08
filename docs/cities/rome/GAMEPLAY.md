# Rome: gameplay and cinematics

Driftwing GP, city `rome`, routes `rome-anello` (Anello Imperiale, circuit, 3,156 m) and `rome-trionfi` (Via dei Trionfi, sprint, 2,994 race m). This file covers:
- the career events;
- the wing gate, the ramps and the rings, and what each flight shows;
- hazards and crowds;
- the camera at the signature moment, photo-mode spots and the trailer;
- AI concerns, the first 30 seconds, and a performance plan per preset.

It follows `LAYOUT.md` (coordinates, names, s values), `ATMOSPHERE.md` (sweeps, sky, extras) and `LANDMARKS.md` (groups, draws). It applies the gameplay contract (`src/world/placements.ts` and `docs/GAMEPLAY.md` section 11) and the build brief. Where this file changes one of those, section 10 lists the change.

Every number marked *measured* comes from `gp/place.ts` and `gp/clear.ts` in this folder. They build Rome's routes with `scripts/romeTrack.ts` and run the contract's own `validateRamps`, `rampSpots`, `validateRings`, `resolveRings`, `nominalFlight` and `rampFlightZones` on them. Run them from the game repo with `npx tsx <path>`.

---

## 0. The short version

- **Five events.** Two races (golden-hour circuit, morning sprint), a wet time attack at dawn, a night drift, and a sunset finale. Five rivals in each race, led by Dario, the grid's Italian drifter.
- **One wing gate, two ramps per route, two rings per route.** The brief caps ramps and rings at 2 per route; LAYOUT had 3 of each.
  - The circuit: the **Volo del Colosseo** gate (lip at s 414), **R1 Arco Neroniano** through the aqueduct's road arch (s 1323), and **R3 Tuffo sul Tevere** down to the river quay (s 2263). Rings sit beside the Colosseum (A) and inside the aqueduct's arch (B).
  - The sprint: **R2 Salto della Spina** in the Circus Maximus at race m 250 (s 286), R3 (s 660) and the same gate (s 1968). Rings: A, and C on R2.
  - Every site passes the contract's checks (*measured*: no problems).
- **The signature moment** is the Volo del Colosseo: 210 m of flight along the Colosseum's arcades, about 7 m up and 24 m from the wall, 14 s after the lights go out.
- **Two decisions need the lead** (section 10.2):
  1. Rome's first race can't have a kicker 250–600 m in on the circuit. The gate blocks the run-up and the drift zone blocks the rest.
     - Either the gate (race m 414) counts as the circuit's early launch,
     - or the sprint becomes Rome's first race; its R2 already sits at race m 250.
  2. The open quay works as a real hazard only with an engine change. Without it, the quay keeps an honest stone parapet.
- **Performance:** on Medium the worst frame (the circuit's grid) comes to about 195 draws after one scenery cut, against 200. Triangles are about 0.6 M, against 625 k. Low comes to about 135 draws.

---

## 1. Career events

The sweeps are ATMOSPHERE 6.2's (measured there). Rewards are LAYOUT 6's. The race targets follow the coast's style: `[0, 0, 0, par]` for races, times in ms for the time attack and sunset, and points for drift. They are provisional; set them at M3 from autopilot runs, as the coast's were.

| # | id | Name | Type | Route | Laps | Sweep | Rivals | Targets | Win rule | Reward |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `rome-oro` | Oro sul Colosseo | circuit | rome-anello | 1 | 18.2 → 19.3, `clear(0.05)`, `sunYaw` 0.907, `baseCloud` 0.2 | dario, mags, celeste, nyx, pia | `[0, 0, 0, 92000]` | P1 | 3,000 |
| 2 | `rome-sampietrini` | Sampietrini Bagnati | timeattack | rome-trionfi | 1 | 7.2 → 8.0, `AFTER_RAIN`, `sunYaw` 0.30, `baseCloud` 0.5 | none (own ghost) | `[120000, 108500, 100500, 93500]` | Gold | 4,500 |
| 3 | `rome-trionfo` | Il Trionfo | sprint | rome-trionfi | 1 | 9.5 → 10.3, `clear(0.05)`, `baseCloud` 0.15 | dario, nyx, rook, mags, celeste | `[0, 0, 0, 85000]` | P1 | 3,500 |
| 4 | `rome-carosello` | Carosello | drift | rome-anello | 2 | 21.0 → 22.0, `clear(0.05)`, `sunYaw` −2.896, `baseCloud` 0.12 | none | `[8000, 16000, 26000, 42000]` | Gold | 5,000 |
| 5 | `rome-cupolone` | Tramonto sul Cupolone | sunset | rome-anello | 2 | 17.77 → 19.10, `clear(0.05)`, `sunYaw` 0.681, `baseCloud` 0.15, `deadline` 19.10 | none | `[232500, 209500, 193500, 180500]` | any medal (beat the sun) | 12,000 |

All five events are open to every car class (`ALL`). Each route also gets its automatic time trial in the starter Albatross: `rome-anello-tt` (2 laps) and `rome-trionfi-tt` (1 run).

**Target sources** (provisional):
- `rome-oro` par: 0.9 × the standing-start clock with the gate flown (102.6 s, LAYOUT 2.6). That's the coast's ratio (`golden-corniche`: 96 s over a 106.4 s profile).
- `rome-trionfo` par: 0.9 × 94.2 s.
- `rome-sampietrini`: Halvard Hillclimb's ratios to its profile time (1.316 / 1.184 / 1.095 / 1.021). They're applied to the sprint's 87.2 s profile time × 1.05 for the wet road.
- `rome-carosello`: the coast drift targets (one 600 m zone, 1 lap) × 2. Rome has 635 m of drift zone a lap: the Giro 380, Porta Capena 105 and Piazza Venezia 150, at 2 laps.
- `rome-cupolone`: ATMOSPHERE's assumption. If they change, re-solve the sweep with its formula (6.2).

**Order inside Rome.** The lead sets the order across cities. Inside Rome:
- race first, then the time attack, the second race and the drift;
- the sunset is the finale, as in Japan.

The first race is open; see 10.2 (1). This table assumes the default, `rome-oro`. If the lead swaps, it becomes oro ↔ trionfo.

**Why each event is different:**

| Event | Time and light | What it asks of the player | Rivals, and why |
|---|---|---|---|
| **Oro sul Colosseo** | Golden hour into dusk. The sun stays behind the grid and lights the Colosseum's glide face (55 % in sun during the flight). R3 gets the last direct sun; the hairpin and the line are at dusk under the lamps. | The headline lap: fly the Colosseum, drift round it, thread the aqueduct, dive to the Tiber, then the tunnel and the hairpin. One lap, no second chances. | **Dario** is the home hero (drift 0.95), made for the Giro and the hairpin. **Mags** (line 0.97) and **Celeste** (line 0.92) are clean and quick through the gate and the arch. **Nyx** brings aggression, and **Pia** (drift 0.85) is a second drifter. A drift-heavy lap needs drifters to beat. |
| **Sampietrini Bagnati** | Dawn after rain. The road is wet (0.6 → 0.3) and the river mist burns off. The sun rises over the Colosseum, 12° right of the nose on the Fori, and its reflection runs down the wet cobbles. | A clean run on a slippery road: braking into the Forum Boarium and the hairpin, and landing R2 and R3 on wet stone. It teaches that a perfect landing pays more than raw speed. | Alone, against your own ghost. |
| **Il Trionfo** | Bright morning with high sun: a postcard Rome. | A sprint that opens with the whole pack flying R2 10 s in, then the quay and the tunnel. The gate comes late, at 1:02. | Two bruisers, **Nyx** (aggression 0.85) and **Rook** (0.9), make the six-car launch and the narrow quay a fight. **Mags** is fastest on the long straights. **Celeste** races clean. **Dario** is the face of the poster. |
| **Carosello** | Night. The monuments are floodlit, the moon hangs over the Colosseum down the Fori, and the lamps line the quay and the tunnel. | Two laps of drift. The Giro del Colosseo, Porta Capena and the Piazza Venezia hairpin score double. Flights and clean landings keep the chain alive. | None. |
| **Tramonto sul Cupolone** | Sunset race against the sky. On lap 2's Chariot Straight, at silver pace, the sun sits on St Peter's dome, 2.3 km away. | Beat the sunset. A fast first lap makes the sun stand higher on lap 2, so the picture rewards pace. | None. |

**Blurbs** (one line each):
- `rome-oro`: "One lap at golden hour: fly the Colosseum, drift round it, and race the dusk to the line."
- `rome-sampietrini`: "The cobbles are still wet from the night's rain. One run against the clock while the mist lifts off the Tiber."
- `rome-trionfo`: "A triumph's route, from the Circus Maximus to the arches of the aqueduct. The whole field flies in the first ten seconds."
- `rome-carosello`: "Night in Rome, the monuments lit gold. Two laps, three drift zones, and every slide counts double."
- `rome-cupolone`: "Two laps before the sun sets behind the great dome. Miss it and the day is over."

**Radio starts** (Tess; scope `_rome`):

| Key | Line |
|---|---|
| `start_rome-oro` | Golden hour on the Fori. Fly the Colosseum, then drift right round it. |
| `start_rome-sampietrini` | The cobbles are still wet. Land it straight and the run is yours. |
| `start_rome-trionfo` | The whole field flies the Circus in ten seconds. Pick your gap now. |
| `start_rome-carosello` | Rome by night. Three drift zones, two laps, all of it lit up. |
| `start_rome-cupolone` | Two laps before the sun sets behind the dome. Go. |
| `respawn_rome` | Back on the cobbles. Rome has waited longer than this. (LAYOUT 6) |

None of these joke about a church or a monument (BUILD-BRIEF 4).

---

## 2. Flights: the wing gate, the ramps and the rings

### 2.1 Route data (contract form)

```ts
// rome-anello
ramps: [
  { s: 1323, kind: 'kicker', flight: 90, style: 'planks' }, // R1 Arco Neroniano: through the aqueduct's road arch
  { s: 2263, kind: 'kicker', flight: 90, style: 'planks' }, // R3 Tuffo sul Tevere: down to the river quay
],
rings: [
  { gate: 0, t: 0.5 },   // A Anello del Colosseo: abreast of the Colosseum's centre
  { ramp: 0, t: 0.667 }, // B Arco Neroniano: inside the aqueduct's road arch (60 m past R1's lip)
],
// rome-trionfi
ramps: [
  { s: 286, kind: 'kicker', flight: 75, style: 'stone' },  // R2 Salto della Spina: race m 250, the whole field
  { s: 660, kind: 'kicker', flight: 90, style: 'planks' }, // R3 Tuffo sul Tevere
],
rings: [
  { gate: 0, t: 0.5 },  // A Anello del Colosseo
  { ramp: 0, t: 0.5 },  // C Anello del Circo: R2's flight, the round temple dead ahead
],
```

- Kickers use the contract's default shape: 16 m long, 1.5 m lip, full width, slope 0.19 rad.
- The style is looks only. LAYOUT's dress is kept as set dressing around each kicker:
  - R1: timber hung with crimson cloth, with no eagles or fasces;
  - R2: a travertine threshold like the Circus's starting gates, framed by the seven bronze dolphins, the Circus's own lap counters;
  - R3: restoration scaffolding.
- Rings use the contract's radius (4.5 m), not LAYOUT's 5.5 m.

### 2.2 The flights, *measured*

| Flight | Route s (lip → landing) | Race time and lip speed (standing start, AI profile) | Flight | Clearances | What it shows |
|---|---|---|---|---|---|
| **Volo del Colosseo** (wing gate) | circuit 396 → **414** → 680; sprint 1950 → 1968 → 2234 | 0:14.2 at 103 km/h (AI); flat out about 165 km/h | 210 m, apex 6.3 m, heading 114° (ESE), about 7 m over the piazza, 24 m from the wall. 7.3 s at AI pace, about 4.5 s flat out. | Ring A at t 0.5: centre 7.5 m up, 20.5 m from the ring's rim to the wall | The **Colosseum's three arcaded tiers and attic slide past on the right**, close enough to see through the arches. The Colle Oppio's pines and the loop road, where non-fliers go, are on the left. The landing on Via Labicana faces the Ludus Magnus. |
| **R1 Arco Neroniano** (circuit only) | kicker 1307 → **1323** → about 1400 | 0:46.6 at 109 km/h (0:42.4 with the gate flown) | 64–90 m by speed (78 m at 109 km/h, 2.6 s), apex up to 10 m, heading 180° (S) | The aqueduct's road arch is 60 m past the lip. At AI speed the car passes it 5.8–8.0 m up (8.5 m flat out); at 90 km/h it passes 0.8 m up, just before landing. **Ring B** is inside the arch: centre 8.5 m, top 13.0 m over the road. The soffit is 17.5 m (18.0 m after the change in 10.1). | **A dive through a 2,000-year-old arch.** The aqueduct's 300 m arcade crosses the valley ahead, the Palatine palace ruins rise on the right and the Celian's trees on the left. The Circus Maximus opens beyond the landing. |
| **R2 Salto della Spina** (sprint only) | kicker 270 → **286** → about 376 (race m 250) | 0:10.3 at 155 km/h, the whole field together | 90 m (2.1 s), apex 9 m, heading 298° (WNW) | Ring C at t 0.5: centre 9.9 m over the road. The flight zone is 45 m from the Palatine substructures and 46 m from the obelisk. | Six cars airborne over the Chariot Straight with **the round Temple of Hercules Victor dead ahead**, 265 m from the lip on the flight's own axis. The Palatine's palace ruins are on the right, the Aventine bank's crowd on the left, and Santa Maria in Cosmedin's bell tower ahead-left. The obelisk flashes past just before the lip. |
| **R3 Tuffo sul Tevere** | circuit kicker 2247 → **2263** → about 2335; sprint 644 → **660** → about 731 | Circuit 1:15.3 at 99 km/h (1:11.1 with the gate); sprint 0:21.4 at 99 km/h | 71 m at AI speed (2.6 s), 90 m flat out, **descending**: the road falls 8.7 m under the nominal flight | Ponte Palatino 28.0 m, Ponte Rotto 30.6 m and the Temple of Portunus 44.7 m from the flight zone (20 m needed). The zone ends 78 m before Ponte Fabricio's underpass. | Off the Lungotevere's edge with **the Tiber beside the left wing**: Ponte Rotto's lone arch in mid-river, then the Tiber Island with its church and Ponte Fabricio ahead. In `rome-oro` this flight gets the day's last direct sun. |

**The contract's checks, *measured*:**
- `validateRamps` and `validateRings` find nothing on either route.
- Flight zones: circuit 1308–1428 and 2248–2368; sprint 271–391 and 645–765. All have a 12 m top.
- Valid default-kicker lips (`rampSpots`):
  - circuit 150–198, 1269–1377, 1631–1863, 2241–2361 and 2637–2667. The last run is inside the tunnel: never use it.
  - sprint 186–286, 640–758, 1034–1066 and 1452–1750.
- **R2 sits at the end of its window.** Rule 4 (no braking in the air) passes at s 286 with about 0.3 m/s to spare, and fails at s 290.
  - If a route edit breaks it, move R2 to s 280 (race m 244). Then it no longer meets the brief's 250 m, only GAMEPLAY 11.5's 150 m.
  - The city test should pin it (2.4).

**Why these four.** The brief allows at most 2 ramps per route.
- The sprint can't carry R1: its lip would be 154 m from the finish, and the rule asks for 250.
- The circuit keeps **R1 and R3**:
  - they make the lap's rhythm even: gate 0:14, R1 0:46, R3 1:15, about 30 s apart;
  - their flights differ: precision through an arch, then speed down a slope;
  - they leave the Chariot Straight free as the lap's boost straight. Drift at Porta Capena fills the bar; burn it down the Circus.
- The sprint keeps **R2 and R3**. The field's first flight at 0:10 is the sprint's identity.
- The circuit's `crane` set piece still films the Circus (section 5).

### 2.3 Rings, plainly

| Ring | Route | Where | To take it |
|---|---|---|---|
| **A** | both | the gate glide's middle, abreast of the Colosseum | Fly the gate's line; it's on the neutral line. |
| **B** | circuit | inside the aqueduct's road arch | Hit R1 at 110 km/h or more and stay central. Slower cars pass under it, though flights ease toward a ring by up to 4 m. |
| **C** | sprint | R2's mid-flight over the west end of the Circus | Neutral line: the whole pack can take it. Six rings in one second is the sprint's opening fireworks. |

Each ring pays +3 m/s and 300 points, and adds 0.25 s to the landing burst. Rings are additive emissive, never casting shadows, in one InstancedMesh.

### 2.4 What `tests/cities/rome.test.ts` should pin

- `validateRamps(track)` and `validateRings(track)` are empty on both routes.
- Ramps ≤ 2 and rings ≤ 2 per route.
- R2's lip is at race m ≥ 250 if `rome-trionfo` is the city's first race, otherwise ≥ 150.
- The aqueduct's road arch: soffit ≥ road + 16 m across the asphalt, wherever it lies inside a flight zone (1308–1428).
- Ring B's top is ≥ 4 m under the soffit.
- No flight zone reaches the tunnel (2585–2765 circuit, 982–1162 sprint) or Ponte Fabricio (2446–2458, 843–855).
- Every landmark over 10 m is ≥ 20 m from every flight zone and glide line, except the two structures that span the road, which are checked as arches.

---

## 3. Hazards

Under the contract, a **ramp flight can't leave the road**: it leans at most to halfW − 2.6 m. A **gate glide can't land early**: speed dives are held at least 3 m above the ground from t 0.35, and an off-corridor touch before t 0.6 is rescued to the landing. So Rome's flights have no fall of their own. The hazards are on the ground.

| Hazard | Where | What happens | Status |
|---|---|---|---|
| **H1 The open quay** (Banchina del Tevere) | circuit 2300–2440, sprint 697–837: the quay after R3's landing, the river side only. The Tiber is 4–9 m beyond the left edge, the road 2.6–5 m above the water. | A car that runs wide left, lands crooked from R3 into its burst, or is bumped by a rival drops off the quay into the Tiber. **It is respawned on the road** at the last checkpoint behind it (the AI already is, on `splash`). | **Needs the lead** (10.2 (2)): physics walls skipped where the barrier is `none`, an optional `side` on barrier zones so only the river side opens, and an automatic respawn for the player on a splash, like the AI's. Without all three, use LAYOUT's `stone` parapet here. It's low, so the Tiber stays in view, and it's an honest wall rather than an invisible one. |
| **H2 The gate's piazza** | Under the Volo del Colosseo glide: Piazza del Colosseo, off the corridor | The contract's rescue: a glide that touches the piazza before t 0.6 goes straight to the landing (s 680) with no time lost. A car that misses the gate (under 86 km/h, or over 0.45 rad off the line) drives the Oppian loop, which costs about 4.2 s. | Engine as is. The piazza's spectators stand 9.5 m outside the glide's flight corridor (LAYOUT crowds), so a rescue never passes through people. |
| **H3 Missing the gate** | The kicker at s 396–414 | Not a fall: the cost is the 266 m Oppian loop. It's the city's real risk and reward, and the reason the radio says "fast and straight". | As designed. |

Nothing sacred sits in a hazard. The Tiber Island's church, Santa Maria in Cosmedin and the Vittoriano are all beyond barriers or across water, and no respawn point is placed in front of a church or the Vittoriano's steps.

---

## 4. Crowds

**Automatic crowds** (gameplay B): the start and finish (size 1), the gate's lip (0.8) and each ramp (0.7). They cheer for the green light, a gate launch, a big flight (≥ 1.8 s or ≥ 70 m: all of Rome's do), a clean landing and the win.

**Rome's own `crowds`** (`CrowdSite` world spots). Positions are LAYOUT's spectator groups, *measured* in `out/crowds.txt`. Each crowd is heard within 220 m (`smoothstep(220, 30, d) · size`, capped at 1).

```ts
const ROME_CROWDS: CrowdSite[] = [
  { x: 601, z: 340, size: 2.5 }, // Piazza del Colosseo, between the glide and the wall: the signature moment's crowd
  { x: 622, z: 297, size: 1.5 }, // Colle Oppio, inside the loop under the pines
  { x: 468, z: 700, size: 1 },   // Via di San Gregorio, Celian side (R1 and the sprint's finish)
  { x: 412, z: 735, size: 1 },   // Via di San Gregorio, Palatine side
  { x: 212, z: 711, size: 2 },   // the Palatine slope above the Chariot Straight
  { x: 151, z: 826, size: 3 },   // the Aventine bank: the Circus Maximus's grandstand, the loudest place in Rome
  { x: -141, z: 505, size: 1 },  // the Lungotevere parapet above the quay (R3)
  { x: -262, z: 480, size: 1 },  // the Tiber Island, across the water
  { x: 0, z: -60, size: 2 },     // Piazza Venezia, north of the hairpin, facing away from the Vittoriano's steps
];
// rome-anello: crowds: ROME_CROWDS
// rome-trionfi: crowds: [...ROME_CROWDS, { x: 389, z: 816, size: 1 }, { x: 364, z: 862, size: 1 }] (the sprint's start, both sides)
```

- **Visual groups** (art, LAYOUT 4.2 and its 13 groups) sit at the same spots: one InstancedMesh of low figures, with flags and cards in the same mesh.
  - The Aventine bank's group holds up coloured cards, with no lettering.
  - The Piazza del Colosseo's group waves crimson-and-gold cloths.
- **Respect:** no crowd on or in front of the Vittoriano's steps, at a church door, or on the Tiber Island's church steps (that group stands on the island's quay).

---

## 5. The signature moment on camera

The signature moment is the **Volo del Colosseo**: the gate at circuit s 414, 0:14 into `rome-oro`.

### 5.1 In the race (the player drives; no cuts)

| Beat | Camera |
|---|---|
| Title and grid | The car on the grid, the Colosseum at the end of the avenue, the low sun behind the camera (LAYOUT 5: `title: { side: 1, lookUp: 0.08 }`). The title orbit eases into the chase camera at the lights. |
| Run-up, s 0–396 | Chase camera. The festival banners flick overhead every 40 m and the apparato arch (s 344) frames the kicker. Boost adds +6° of field of view. |
| Launch, s 414 | The engine's glide kick adds +9° of field of view as the wing opens, and the arcades fill the right half of the frame. Use no shake and no slow motion: the player is steering. |
| The ring, 0:18 | The ring's flash and sound, and Tess's `ring` line if it's free. |
| Landing, 0:21.5 | Field of view eases back. The burst's flame and the crowd's landing cheer. |
| Finish | Results orbit at the line. The circuit's line is on the Fori, with the Colosseum behind at dusk. The sprint's finish is 94 m past the aqueduct, with its arches behind. |

### 5.2 In replays (the TV director)

The director already cuts to `glideSide` / `glideFront` on every glide, and ramp flights are recorded as glides. The **set pieces** are used once per replay when the leader passes their `s`:

| kind | Circuit s | Sprint s | Shot |
|---|---|---|---|
| `glide` | 414 | 1968 | On the Colosseum's attic (about 48 m up) at the glide's midpoint, looking back along the arcades. The leader flies toward and past the camera, through ring A. A 35 mm feel; the crowd below is in focus at the end. |
| `crane` | 1763 | **286** (was 160) | Circuit: high over the Circus Maximus as the pack burns boost down the Chariot Straight, the Palatine behind. Sprint: the same crane catching the whole field airborne off R2. |
| `low` | **2350** (was 2383) | **747** (was 780) | On the quay at water level where R3's flights land (contract flights land 70–90 m past the lip, not LAYOUT's 120 m). The Tiber and the island are behind. |
| `tunnel` | 2752 | 1149 | At the north portal, looking back into the lamp-lit tube as cars burst into Piazza Venezia. |

### 5.3 The trailer (about 45 s; captured muted from replays and photo mode)

| # | Time | Event (time of day) | Shot |
|---|---|---|---|
| 1 | 0:00–0:03 | Sampietrini (dawn, wet) | Low, on the Fori: a car's tyres hiss past on wet cobbles, steam rising, the Colosseum backlit by the rising sun. |
| 2 | 0:03–0:06 | Oro (golden) | The grid down the avenue toward the Colosseum; lights out. |
| 3 | 0:06–0:10 | Oro | `glide` set piece: the car rises past the attic camera along the arcades. |
| 4 | 0:10–0:12 | Oro | `glideFront`: through ring A, the sun flaring between the arches. |
| 5 | 0:12–0:15 | Oro | Chase: drifting round the Colosseum's east end, smoke lit gold. |
| 6 | 0:15–0:18 | Oro | `glideFront` from the landing, looking north: R1's car dropping through the aqueduct's arch toward the camera. |
| 7 | 0:18–0:22 | Trionfo (morning) | `crane`: six cars airborne over the Circus Maximus, the obelisk below. |
| 8 | 0:22–0:25 | Trionfo | Photo-mode orbit, frozen mid-air: the round temple through the windscreen. |
| 9 | 0:25–0:29 | Oro (last sun) | `low` on the quay: R3's flight descending toward the camera with the Tiber beside it. |
| 10 | 0:29–0:32 | Carosello (night) | `tunnel`: bursting out of the tube into the lamp-lit piazza. |
| 11 | 0:32–0:36 | Carosello | Heli: the hairpin drift round the fountain, the floodlit palazzi beyond. Frame the fountain and the palazzi, not the Vittoriano's steps. |
| 12 | 0:36–0:41 | Cupolone (sunset, lap 2) | Long lens down the Chariot Straight: the sun sitting on the dome, a car's silhouette crossing it. |
| 13 | 0:41–0:45 | Carosello | Wide: the Colosseum floodlit under the moon, cars streaming past. End card. |

The trailer is cut from replays: no sound in capture, and music is added in the edit. No lettering appears in the game's frames.

---

## 6. Photo-mode spots

Pause at these places (event and moment), then orbit or move the photo camera.

| # | Spot | When | Frame |
|---|---|---|---|
| 1 | The grid, circuit s 0 | `rome-oro`, the countdown | Low behind the field, the Colosseum at the end of the avenue in gold light, the banners above. |
| 2 | Mid-glide, circuit s 500 | `rome-oro` | From below and right: the car and wing against the arcades, ring A glowing. The Piazza del Colosseo's crowd is in the foreground. |
| 3 | The Arch of Constantine, (438, 494) | Any, mid-drift (circuit s about 1100) | The car sideways in front of the triple arch, the Colosseum's broken south side behind. |
| 4 | Inside the aqueduct's arch, circuit s 1383 | `rome-oro` or `rome-carosello` | From the landing, looking up the road: the car framed by the arch with ring B. |
| 5 | The Circus Maximus, sprint s 330 | `rome-trionfo`, 0:11 | From the Aventine bank (151, 826): the field airborne, the obelisk and the Palatine's ruins behind. |
| 6 | Over the Tiber, circuit s 2300 | `rome-oro`, the last sun | From the Tiber Island (−262, 480) looking east: the car mid-air, Ponte Rotto's lone arch in front. |
| 7 | Ponte Fabricio, circuit s 2452 | Any | Low on the quay: the car under the ancient bridge's underpass, the island's church beyond the water. |
| 8 | The tunnel's north portal, circuit s 2752 | `rome-carosello` | Looking back into the lamp-lit tube, the car's lights flaring. |
| 9 | The hairpin, circuit s 2900 | `rome-carosello` | High on the north side: the drift arc round the fountain, the lamps and palazzi. Keep the Vittoriano as a distant backdrop only. |
| 10 | The Chariot Straight, circuit s 1825, lap 2 | `rome-cupolone` at silver pace | Long lens: the sun on the dome. |

---

## 7. AI difficulty concerns

Rome's races are hard-tier career races: fair rivals at 0.91–0.935 of full pace, `airWill` and `boostWill` both 1, with no rubber band. Check each concern in autopilot runs at M1 (20 races per route).

| # | Where | Concern | What to check, and the fallback |
|---|---|---|---|
| 1 | **The gate's lip** (s 414) | The AI's speed profile brakes for the Oppian loop, so rivals reach the lip at about 103 km/h even though they fly. A flat-out player gains about 3 s in the air, more than the rest of the lap's spread. | The rivals' lip speed. If they lift for the loop, either accept it (it's the move Tess's "fast and straight" teaches, and it eases a hard-tier race) or ask gameplay A's rival tune to keep the throttle over a gate it will fly. |
| 2 | **The gate's landing** (s 680) | A rival bumped under 86 km/h drives the Oppian loop and rejoins where the fliers land, about 4 s later. Landing on top of it is possible. | Collisions at s 660–720. The loop exit's merge should be clear in 20 races. |
| 3 | **R1's landing into Porta Capena** (s 1400 → 1525) | The landing burst (1.5–2 s) carries rivals hot into the braking zone for a 120° right (r 26.9, 68 km/h). | Wall hits at Porta Capena, at most 1 in 5 races. Fallback: `flight: 80` (lands about 8 m sooner); never move the lip before s 1305, or the flight misses the arch. |
| 4 | **Six-car launch, sprint R2** (s 286, 0:10) | The whole field flies within about 1 s, two abreast, and lands together on a 13 m road. Nyx and Rook are aggressive. | Mid-air contact and respawns at s 330–420. If more than 1 rival respawns per race, stagger the grid or move R2 to s 270. |
| 5 | **R3 and the quay** | Landings at 100–160 km/h with the burst on a quay that may be open. A bump at the landing can put a rival in the Tiber; the AI respawns on `splash`. | AI splashes, at most 1 per 5 races. If more, keep the `stone` parapet. |
| 6 | **The Arch of Constantine** (s about 1100) | Drifters leave the Giro drift zone at about 135 km/h straight into a 115° left (r 31.5, 72 km/h). The pack compresses. | Contact at s 1070–1120. |
| 7 | **The hairpin** (s 2897, r 19.5, 58 km/h) | The tightest corner in Rome, though within the current routes' 12.3–22.5 m. Six cars bunch there, and rivals stuck over 2.5 s respawn. | At most 1 AI respawn per race at the hairpin. It's also the lap's last passing place before the line: good drama. |
| 8 | **The tunnel's left** (r 34.6, 83 km/h, blind) | Fine for the AI. For the player, the lamp zone (12 m spacing) and the concrete barrier must show the curve. | Screenshot inside the tube on Medium at night. |
| 9 | **Boost use** | Rivals boost on straights where the profile rises: Via dei Fori (0–330), the Chariot Straight (1640–2000), the quay (2340–2560) and the run to the line (3000–3156). Rome's three drift zones fill their bars, so they will. | Rivals' boost burns per lap: 3–4 expected. |

---

## 8. The first 30 seconds

### 8.1 `rome-oro` (the default first race)

Times are the standing-start clock at the AI's profile (*measured*), with the gate flown.

| Time | Race m | What happens |
|---|---|---|
| Title | — | The field on Via dei Fori Imperiali, the Colosseum at the avenue's end, the low sun behind the camera. |
| 0:00 | 0 | Lights out; the start stands cheer. Six cars charge at the Colosseum under the festival banners. The fora's columns slide by below the avenue on both sides. |
| 0:08 | 164 | Tess, `gateAhead`: "Wing gate ahead. Fast and straight, and it's yours." |
| 0:09 | 200 | 143 km/h past the Basilica of Maxentius's vaults on the right. The apparato arch grows ahead. |
| 0:14.2 | 414 | **Off the lip.** The wing opens with the gate crowd's roar. Rivals who flew nearby trigger Dario's `flight_dario`: "Magnifico! Did you see that?" |
| 0:14–0:21.5 | 414–680 | **The Volo del Colosseo**: 210 m along the arcades at 7 m, through ring A at 0:18. The non-fliers brake into the Oppian loop on the left. |
| 0:21.5 | 680 | Clean landing on Via Labicana: the burst (2.0 s perfect, +0.25 s for the ring). |
| 0:22–0:33 | 690–1070 | **Giro del Colosseo**: a 380 m drift round the Colosseum's east end at 110–150 km/h. The boost bar fills while the arcades sweep past on the right and the Alban Hills swing into view. |
| 0:30 | about 1000 | Mid-drift, the Colosseum's broken south side ahead and the Arch of Constantine about to appear. |

The rule's kicker 250–600 m in isn't here: the gate is the early launch (10.2 (1)). Rome's first ramp, R1, comes at 0:42 (Tess's `rampAhead` at s 1173).

### 8.2 `rome-trionfo` (the first race if the lead swaps)

| Time | Race m | What happens |
|---|---|---|
| 0:00 | 0 | The grid at the Circus Maximus's east end, the Palatine's ruins on the right. |
| 0:06 | 100 | Tess, `rampAhead` (150 m before R2). |
| 0:08.9 | about 195 | The field thunders past the obelisk on the spina. |
| 0:10.3 | 250 | **R2: all six fly**, the round temple dead ahead. The Aventine bank's crowd (the loudest in Rome) roars. |
| 0:11.3 | about 295 | Ring C, often taken by several cars at once. |
| 0:12.4 | about 340 | Landing. Bursts and elbows. |
| 0:15.5 | 464 | The Forum Boarium: the round temple and Portunus's temple flash by. |
| 0:21.4 | 624 | **R3** off the Lungotevere, descending with the Tiber beside the wing. |
| 0:24.0 | about 695 | Landing on the quay. |
| 0:26.6 | 814 | Under Ponte Fabricio. |
| 0:31.6 | 962 | Into the tunnel. |

The sprint has more happening, but less monument per second. The circuit has the better first frame, which is why it's the default first race.

---

## 9. Performance plan per preset

### 9.1 Budget and estimate

Budget (DESIGN 2.11 and the brief): **Medium ≤ about 200 draws** at the grid and mid-race with a full field, and **≤ 625 k triangles**. Low ≤ about 160 draws. High and Ultra stay within DESIGN 2.11's ratios of the measured baseline.

The estimate below is the circuit's grid on Medium. ATMOSPHERE 3.4 measures this as the city's worst scenery view.

| Item | Source | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Engine base: six cars, road, barriers, terrain chunks, sky, post, HUD, tyre effects | The coast's mid-race frame minus its scenery and coast-only items (to be measured at M1) | about 62 | about 70 | about 70 + SSAO pass | about 70 + SSAO pass |
| Scenery, worst view (draws / triangles) | ATMOSPHERE 3.4 | 56 / 70 k | 101 / 171 k (96 after cut 1) | 139 / 297 k | 146 / 419 k |
| Scenery shadow sets | ATMOSPHERE 11 | ≤ 3 | ≤ 4 | ≤ 4 | ≤ 4 |
| Landmarks in view (main + shadow) | LANDMARKS 2 | 3 + 1 | 4 + 1 | 4 + 1 | 4 + 1 |
| Palazzi (variants × main and shadow) | LANDMARKS 2 | 1 + 1 | 2 + 2 | 2 + 2 | 2 + 2 |
| Festival banners | LANDMARKS 2 | **0 (dropped)** | 1–2 | 2 | 2 |
| Far group, tunnel tube, Tiber, backdrop | LANDMARKS 2, LAYOUT 4.5 | 1 + 0–1 + 0–2 + 1 | same | same | same |
| Rome's extras (birds, lamp glows, murmuration or mist, leaves, soft particles, signs, cats…) | ATMOSPHERE 11 | 2 | 7 | 8 | 8 |
| **Gameplay**: kickers (merged per route), rings, boost flames | this file | 3 | 3 | 3 | 3 |
| Spectators (one InstancedMesh: figures, cards, cloths) | this file | 1 (half the figures) | 1 | 1 + 1 shadow | 1 + 1 shadow |
| **Worst frame (circuit grid), draws** | | **about 135** | **about 195** (after cut 1) | about 240 | about 255 |
| **Triangles, worst** | | about 0.35 M | **about 0.6 M** | about 0.9 M | about 1.2 M |

**Medium triangles:**

| Part | Triangles |
|---|---|
| Base (cars, terrain, road): the coast's mid-race 595 k minus its scenery 223–268 k | about 330–370 k |
| Scenery | 171 k |
| Landmarks in view | 16–31 k |
| Palazzi | 20–40 k |
| Spectators (about 400 figures in view at 40 triangles) | 16 k |
| Extras | 3 k |
| Kickers and rings | 2 k |
| **Total** | **about 560–630 k**, at the budget's edge |

Measure it; don't trust the estimate. If the total is over 625 k:
1. Colosseum LOD1 from 400 m instead of 600 m;
2. palazzi beyond 300 m drop to the simple level;
3. scenery distance −10 %.

### 9.2 Shadows

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Shadow map and extent (`quality.ts`) | 1024, 45 m | 2048, 60 m | 2048, 75 m, plus SSAO | 4096, 90 m, plus SSAO |
| What casts | cars, landmarks (the Colosseum's shadow over the carousel, the aqueduct's arches across San Gregorio), kickers, scenery ≤ 3 sets | + palazzi, scenery ≤ 4 sets | + spectators and the banners' cloth | same as High |
| Never casts | rings (emissive), lamp glows, particles, the far group, the backdrop | same | same | same |

### 9.3 What Low drops

**Low keeps:**
- every named landmark;
- the gate, the ramps, the rings and their dress;
- the crowd sound;
- the lamp zones.

**Low drops** (LAYOUT 4.5 and ATMOSPHERE 11):
- the festival banners, the café umbrellas, the scooters and the cats;
- the murmuration, leaves, soft particles, signs, petals, motes and moths (12 birds stay);
- the second palazzo variant, and every other Lungotevere plane tree;
- half the spectator figures and their cards;
- the 12 small far domes and bell towers (St Peter's, Castel Sant'Angelo, the Baths of Caracalla, the Pyramid and the Lateran stay);
- the backdrop's resolution, to 48 × 16.

**If Low is still over 160:** the scenery's far band goes first.

**If Medium is over 200, cut in this order:**
1. ATMOSPHERE 3.4's far band to pine only (−5 at the grid, *measured*);
2. no shrubs in `quarter`;
3. fold the banners into the G2 landmark group (−1 to −2);
4. scenery distance −10 %.

The gameplay's 3 draws and the spectators' 1 draw are fixed.

### 9.4 The measuring plan (`scripts/measure.mjs --plan`)

```json
[
  { "name": "grid-medium", "quality": "medium", "event": "rome-oro", "at": "race", "s": 0 },
  { "name": "glide-medium", "quality": "medium", "event": "rome-oro", "at": "race", "s": 520 },
  { "name": "aqueduct-medium", "quality": "medium", "event": "rome-oro", "at": "race", "s": 1383 },
  { "name": "circus-medium", "quality": "medium", "event": "rome-oro", "at": "race", "s": 1763 },
  { "name": "quay-medium", "quality": "medium", "event": "rome-oro", "at": "race", "s": 2350 },
  { "name": "hairpin-medium", "quality": "medium", "event": "rome-carosello", "at": "race", "s": 2897 },
  { "name": "sprint-grid-medium", "quality": "medium", "event": "rome-trionfo", "at": "race", "s": 0 },
  { "name": "sprint-r2-medium", "quality": "medium", "event": "rome-trionfo", "at": "race", "s": 330 },
  { "name": "grid-low", "quality": "low", "event": "rome-oro", "at": "race", "s": 0 },
  { "name": "grid-high", "quality": "high", "event": "rome-oro", "at": "race", "s": 0 }
]
```

The golden-hour murmuration and the night lamps make `rome-oro` and `rome-carosello` the heaviest events. ATMOSPHERE: murmuration and mist never appear together.

---

## 10. Changes and decisions

### 10.1 Changes to LAYOUT, LANDMARKS and ATMOSPHERE (explicit proposals)

1. **At most 2 ramps and 2 rings per route** (the build brief; it wins over GAMEPLAY 11.7's 2–4 rings).
   - The circuit keeps R1 and R3, and drops R2.
   - The sprint keeps R2 and R3, and drops R1: its lip was 154 m from the finish, and the rule asks for 250.
2. **Ramps in the contract's form.** `RampSite` with `s` at the lip and the default 16 m × 1.5 m kicker, replacing LAYOUT's always-up 22 m × 1.4 m ramps flying fixed 120–140 m glides. The contract's flights run 30–90 m by speed, at most 3 s and 12 m above the road.
3. **R2 on the sprint moves from s 160 to s 286.** At s 160 it was race m 124, under the rule's 150; s 286 is race m 250.
4. **Rings in the contract's form**, radius 4.5 m instead of world points with 5.5 m: A `{ gate: 0, t: 0.5 }`, B `{ ramp: 0, t: 0.667 }` and C `{ ramp: 0, t: 0.5 }`.
   - A is at LAYOUT's own spot.
   - B is still inside the aqueduct's arch: 4.5 m under the soffit, 5.0 m after change 5.
   - C moves with R2: it's no longer abreast of the obelisk, but aims at the round temple.
5. **The aqueduct's road arch springs at 5.2 m, not 4.7 m** (LAYOUT 3.5, LANDMARKS' Arcus Neroniani).
   - Its soffit over the asphalt's edges (6.5 m from the centre line) was 15.7 m. Inside R1's flight zone, GAMEPLAY 11.4 asks for road + 16 m.
   - Raising it 0.5 m gives 16.2 m at the edges and 18.0 m at the crown over the road. The crown's world height goes from y 32.0 to y 32.5.
6. **Set pieces:**
   - circuit `low` 2383 → 2350;
   - sprint `crane` 160 → 286, and `low` 780 → 747;
   - the circuit's `crane` stays at 1763: no ramp there now, but the pack burning boost down the Chariot Straight.
7. **Ramp dress (LANDMARKS G4 and G5)** goes with the route that has the ramp, or stays as plain set dressing on both:
   - the seven bronze dolphins can stand on the spina on both routes, as the Circus's lap counters;
   - R2's travertine threshold is the sprint's only;
   - R1's crimson cloth can hang from the aqueduct on both;
   - R3's scaffolding marks the lip on both routes.
8. **The quay's barrier:** `none` only with the lead's three engine changes (section 3). Otherwise `stone`.
9. **`rome-oro` stays 1 lap**, as LAYOUT and ATMOSPHERE measured it. Two laps would put its sunset on the Chariot Straight, which is `rome-cupolone`'s picture.
10. **Crowds as data:** `ROME_CROWDS` (section 4) on both routes, plus the sprint's start pair.

### 10.2 Asks for the lead

1. **Rome's first race and the early-kicker rule** (brief: "a ramp 250–600 m after the start"; GAMEPLAY 11.5 and 11.7: "a kicker 150–600 m in"). On the circuit, no kicker can sit 231–755 m in:
   - the gate's run-up rule blocks s 231–474;
   - the gate's landing and the Giro drift zone block the rest.

   The only window, s 150–198, is under 250 m, and it would need the festival banners at s 180–260 dropped or raised to road + 16 m.

   **Proposal:** keep `rome-oro` first and count the gate (a free launch at race m 414, 0:14) as its early flight. **Fallback:** make `rome-trionfo` Rome's first race; R2 at race m 250 already meets the brief. No data changes either way.
2. **The open quay:** three additions, all outside Rome's folder.
   - Skip the physics walls in barrier zones of kind `none`.
   - Add an optional `side` to barrier zones.
   - Respawn the player automatically on a splash, as the AI already is. This is `race.ts`, a gameplay file.

   Without them, Rome uses a stone parapet and loses H1, nothing else.
3. **Rivals lifting at the gate's lip** (section 7, item 1): a rival-tune question for gameplay A.
4. **Names.** The brief says every name is invented, with no named real landmarks. The owner's Rome brief allows real places and ancient monuments, and LAYOUT's event and route names follow it ("Oro sul Colosseo", "Tramonto sul Cupolone"). If the brief's rule holds, use these instead:
   - "Anello d'Oro" for `rome-oro`;
   - "Ultimo Sole" for `rome-cupolone`.

   The others are already generic Italian words: Il Trionfo, Sampietrini Bagnati, Carosello.

### 10.3 Files

- `docs/cities/rome/GAMEPLAY.md`: this document.
- `docs/cities/rome/gp/place.ts`: the contract's ramp and ring checks on Rome's routes, flight lines, ring positions, lip speeds and clock times. The plan is passed as JSON on the command line.
- `docs/cities/rome/gp/clear.ts`: landmark clearances to each flight zone, and R1's height at the aqueduct by lip speed.
