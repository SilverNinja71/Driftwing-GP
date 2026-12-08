# Rome: layout (Anello Imperiale and Via dei Trionfi)

Layout design for the city `rome` of the Driftwing GP world tour. It follows `scratchpad/japan/DESIGN.md` (the city framework): ids are prefixed `rome-`, the data goes into `src/cities/rome/` and every number below was produced by the scripts in `scripts/` against a copy of the game's own `Track` (`scripts/romeTrack.ts` is `src/world/track.ts` with `naturalHeight` taken from Rome's land). Nothing in the game repository was changed.

Coordinates: metres, +x east, +z south, y up. The origin is the fountain in the middle of Piazza Venezia. Compass bearings: 0° = north (−z), 90° = east. **Yaws are the game's convention, `atan2(dx, dz)`** (as `WingGate.bearing`, `car.heading`, props' `rot`). `s` is metres along the route from its start line.

| | Anello Imperiale (`rome-anello`) | Via dei Trionfi (`rome-trionfi`) |
|---|---|---|
| Type | circuit, 3,156 m | sprint, 3,060 m road (2,994 m raced, start at s 36, finish at s 3,030) plus a 250 m run-off |
| Width | 13 m | 13 m |
| Wing gate | Volo del Colosseo: 210 m glide along the Colosseum | the same gate |
| Ramps (kickers) | R1 Arco Neroniano, R2 Salto della Spina, R3 Tuffo sul Tevere | the same three |
| Rings | A Colosseo, B Arco Neroniano, C Obelisco | the same three |
| Tunnel | Traforo Capitolino, 157 m under the Capitoline | the same |
| Underpasses | the aqueduct's road arch; Ponte Fabricio's quay underpass | the same |
| Danger stretch | the open Tiber quay, s 2,300–2,440 | s 697–837 |
| Lap / run at the AI's speed profile | 95.9 s (119 km/h) | 87.2 s (126 km/h) |

Files: `LAYOUT.md` (this), `scripts/` (route, land and landmark data plus the checks), `out/` (reports and maps). Re-run any check from the game folder: `cd /home/user/driftwing-gp && npx tsx docs/cities/rome/scripts/<check>.ts <route-id>`.

---

## 1. Concept

**The fantasy.** You race the Eternal City at golden hour as if Rome had cleared its streets for one last triumph: down the Via dei Fori Imperiali, airborne along the Colosseum's arcades, through the Circus Maximus where chariots raced, and onto the banks of the Tiber. Two thousand years of monuments stand a few metres from your door mirrors, and the travertine glows the colour of honey.

**Track names.** `rome-anello`, **Anello Imperiale** ("the Imperial Ring"): the circuit. `rome-trionfi`, **Via dei Trionfi** ("Road of the Triumphs", the 1930s name of Via di San Gregorio, where the triumphal processions passed): the sprint. City: `name: 'Italy'` or `'Rome'` for the tour screens (lead's choice), `place: 'Rome'`, `tagline: 'Race the Eternal City at golden hour.'`. Championship `rome-cup`, **Coppa dei Sette Colli** (the Seven Hills Cup).

**Visual identity: warm stone, flat pines, a green river.**
- *Materials:* travertine (`#E8DCC4`, honey in low sun), Roman brick and tuff (`#B5653A`, `#A88B6A`), white Botticino marble for the Vittoriano (`#F4F1EA`), terracotta roofs and ochre palazzi (`#C8743C`, `#D9A441`), black basalt sampietrini cobbles laid in fans (`#4A4A4E`).
- *Silhouettes:* the umbrella pine (a tall bare trunk carrying a flat dark crown, `#3E5A2F`) and the cypress spire against a peach sky; arcades everywhere (Colosseum, aqueduct, Theatre of Marcellus, bridges), so the city reads as rhythm: arch, pier, arch.
- *Water:* the Tiber's opaque olive green (`#5D7A5A`) between 12.5 m embankment walls with a dark waterline stain.
- *Light:* the sun low in the WNW. Facades facing the camera on the main straights are lit gold and their arches throw deep shadow; distant hills go lilac (`#9C8AB0`) in the haze.
- Nothing in it is a copy of another game's Rome: the layout is built from the real street plan, squeezed (section 3), and the monuments are generic procedural shapes from public-domain plans.

**The signature moment: the Volo del Colosseo (circuit s 414–680, about 0:14–0:22 into the first race).**
- *Where:* the Via dei Fori Imperiali runs dead straight at bearing 115° for 500 m and points at the Colosseum. At its end a timber kicker under a painted-canvas triumphal arch (an *apparato effimero*, the temporary arches Rome built for processions) launches the car. The road ducks left round the Colle Oppio; the glide flies straight on.
- *What the player sees:* for 5–7 seconds the car flies 210 m along the Colosseum's intact north face, about 7 m up and 24 m from a 48 m wall of four tiers of arches, close enough to see the travertine pitting. The low sun from behind the car rakes along the arcades, so every arch is a bright frame with a black hole in it. Glowing ring A hangs at the midpoint, abreast of the amphitheatre's centre. Below on the right, a crowd in the Piazza del Colosseo; below on the left, the rivals who didn't fly, flicking through the Oppian loop under the pines. Ahead, Via Labicana; ahead-right, the lilac Alban Hills.
- *What the camera does:* the replay director's `glide` set piece puts a camera on the Colosseum's attic at the midpoint looking back along the wall, so the car comes straight at it with the whole arcade receding behind; the chase camera's FOV kick on launch makes the wall rush past.
- *Why it's unforgettable:* every racing fan has seen the Colosseum; nobody has flown along it at arm's length. It is the first thing that happens in the first race, it is visible from the grid as the end of the avenue, and it lands straight into a 380 m drift sweeper round the Colosseum's other end, so the boost earned by the landing goes straight back into a drift that keeps the monument in frame for another 15 seconds.

---

## 2. Routes

### 2.1 The frame and the helpers (`scripts/romeRoutes.ts`)

- **The Fori line.** `P0 = (95, 85)`, direction `U = (sin 115°, −cos 115°) = (0.906, 0.423)`, right `R = (−0.423, 0.906)`. `L(s, o)` is the point `s` m along the line and `o` m to its right (towards the Colosseum). Via dei Fori Imperiali and Via Labicana lie on it.
- **The Colosseum** is centred at `L(566, 105) = (563.6, 419.4)`: an ellipse 189 × 156 m (half-axes 94.5 × 78), 48 m tall, its long axis along the line.
- **The Circus Maximus.** Axis centre `(186, 760)`, rotation 0.49 rad (WNW–ESE); `C(t, o)` is a point `t` m along the axis (east positive) and `o` m north of it. The road runs along the north side at `o = 20`.
- `arc()`, `turtle()` (straights and arcs in the line's frame) and `withY()` build the points. The dumps below are what they produce, rounded to 0.1 m.

### 2.2 `rome-anello`: Anello Imperiale (circuit)

```ts
{
  id: 'rome-anello', name: 'Anello Imperiale', area: 'Rome', city: 'rome', land: ROME_LAND, theme: 'fora', closed: true,
  width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 320,
  barrierZones: [
    { from: 1625, to: 2020, kind: 'wood' },     // the Circus Maximus: a low timber rail on the grass
    { from: 2300, to: 2440, kind: 'none' },     // the danger stretch: R3's flight and the open Tiber quay
    { from: 2585, to: 2765, kind: 'concrete' }, // the Traforo Capitolino's tube walls
  ],
  driftZones: [
    { from: 690, to: 1070, name: 'Giro del Colosseo' },
    { from: 1525, to: 1630, name: 'Porta Capena' },
    { from: 2850, to: 3000, name: 'Piazza Venezia' },
  ],
  wingGates: [{ launch: [524.4, 285.5], land: [714.6, 374.2] }], // L(474), L(683.8)
  points: ANELLO_POINTS,
}
```

In the framework `theme` is a free city tag (the scripts use the current engine's `'city'`) and `land` is the city's `Land` (3.2). Ramps, rings, set pieces, lamps and arches are in 2.4.

```ts
// rome-anello: 94 control points (y only where the height is pinned)
const ANELLO_POINTS: RoutePoint[] = [
  { x: 149.4, z: 110.4 }, { x: 221.9, z: 144.2 }, { x: 294.4, z: 178 }, { x: 366.9, z: 211.8 },
  { x: 439.4, z: 245.6 }, { x: 493.8, z: 271 }, { x: 524.6, z: 285.3 }, { x: 533.7, z: 289.5 },
  { x: 558.7, z: 293.5 }, { x: 582, z: 283.6 }, { x: 594.5, z: 273.5 }, { x: 616.8, z: 264.1 },
  { x: 640.8, z: 267.9 }, { x: 659.1, z: 283.8 }, { x: 666.2, z: 307 }, { x: 666.4, z: 323 },
  { x: 673.9, z: 347.2 }, { x: 693, z: 363.8 }, { x: 714.7, z: 374 }, { x: 729.2, z: 380.8 },
  { x: 749.3, z: 392.8 }, { x: 766.4, z: 408.8 }, { x: 779.9, z: 428 }, { x: 789, z: 449.5 },
  { x: 793.5, z: 472.5 }, { x: 793.1, z: 495.9 }, { x: 787.8, z: 518.7 }, { x: 777.9, z: 539.9 },
  { x: 763.8, z: 558.6 }, { x: 746.2, z: 574 }, { x: 725.7, z: 585.4 }, { x: 703.3, z: 592.2 },
  { x: 680, z: 594.2 }, { x: 656.7, z: 591.4 }, { x: 634.6, z: 583.8 }, { x: 611.8, z: 573.1 },
  { x: 589, z: 562.5 }, { x: 566.2, z: 551.9 }, { x: 543.5, z: 541.3 }, { x: 520.7, z: 530.7 },
  { x: 497.9, z: 520 }, { x: 471.8, z: 517.4 }, { x: 449.6, z: 531.5 }, { x: 441, z: 556.3 },
  { x: 440, z: 610 }, { x: 440, z: 660, y: 14.5 }, { x: 440, z: 720, y: 13.5 }, { x: 440, z: 775, y: 12.5 },
  { x: 440, z: 819.7, y: 11.5 }, { x: 435.7, z: 835.7, y: 11.5 }, { x: 424, z: 847.4, y: 11.5 }, { x: 408, z: 851.7, y: 11.5 },
  { x: 392, z: 847.4, y: 11.5 }, { x: 345.4, z: 822.4, y: 10.5 }, { x: 283.6, z: 789.4, y: 10.5 }, { x: 221.9, z: 756.5, y: 10.5 },
  { x: 160.1, z: 723.5, y: 10.5 }, { x: 98.4, z: 690.6, y: 10.5 }, { x: 36.6, z: 657.6, y: 10.5 }, { x: -7.5, z: 634.1, y: 11.2 },
  { x: -42, z: 628, y: 12.4 }, { x: -82, z: 628, y: 13.9 }, { x: -118, z: 630, y: 14.8 }, { x: -146, z: 622, y: 14.8 },
  { x: -163, z: 602, y: 13.8 }, { x: -169, z: 572, y: 11.2 }, { x: -169, z: 540, y: 8.3 }, { x: -169, z: 505, y: 5.2 },
  { x: -169, z: 470, y: 2.9 }, { x: -169, z: 440, y: 2.6 }, { x: -169, z: 410, y: 3.6 }, { x: -169, z: 380, y: 6 },
  { x: -169, z: 350, y: 8.6 }, { x: -168, z: 320, y: 11.2 }, { x: -164, z: 292, y: 13.4 }, { x: -150, z: 270, y: 14.7 },
  { x: -126, z: 258, y: 15 }, { x: -106, z: 240, y: 14.6 }, { x: -98, z: 210, y: 14.6 }, { x: -96, z: 178, y: 15 },
  { x: -96, z: 145, y: 15.5 }, { x: -95, z: 110, y: 15.5 }, { x: -84, z: 74, y: 15.5 }, { x: -60, z: 42, y: 15.5 },
  { x: -32, z: 0, y: 15.5 }, { x: -27.7, z: -16, y: 15.5 }, { x: -16, z: -27.7, y: 15.5 }, { x: 0, z: -32, y: 15.5 },
  { x: 16, z: -27.7, y: 15.5 }, { x: 27.7, z: -16, y: 15.5 }, { x: 32, z: 0, y: 15.5 }, { x: 34, z: 26, y: 15.5 },
  { x: 46, z: 50, y: 15.5 }, { x: 70, z: 72, y: 15.5 },
];
```

**The lap** (s from the start line; compass heading; road height after smoothing):

| s (m) | Stretch | Heading | Road y | Notes |
|---|---|---|---|---|
| 0–396 | **Via dei Fori Imperiali.** Start line at `L(60)` = (149.4, 110.4); the avenue runs on its embankment 6 m above the excavated fora on both sides. | 115° | 14.4–15.1 | Basilica of Maxentius on the right at s 238, Trajan's Markets and Column behind on the left. |
| 396–414 | Wing gate kicker; lip at s 414. | 115° | 15.1–15.3 | Under the *apparato effimero* arch. |
| 414–680 | **Volo del Colosseo** (glide). The road takes the **Oppian loop** round the Colle Oppio: left 66° (tightest r 31, s 450), right 131° (r 35, s 514–566), left 66° (r 32.5, s 630) back onto the line. | 115° → 49° → 180° → 114° | 14.7–16.3 | The loop bulges 63 m north of the glide line and holds the lap's highest point (16.3 m, s 540); it is the ground route for cars that don't fly. |
| 680 | Landing on **Via Labicana** at (714.9, 15.5, 374.1). | 114° | 15.3 | |
| 690–1070 | **Giro del Colosseo** (drift zone): one 184° right-hand sweeper, r 111–113, round the Colosseum's east end. | 114° → 295° | 14.6–15.6 | The Ludus Magnus (gladiator school) on the right at s 860, inside the curve; the Colosseum 63–142 m away across the piazza. |
| 1070–1180 | Straight west along the Colosseum's open south side, past the Meta Sudans. | 295° | 15.1–15.3 | The Colosseum 32–44 m from the corridor (30.7 m at s 1191). |
| 1180–1290 | Left at the **Arch of Constantine** (118°, r 31.5–44). | 298° → 180° | 15.1–15.3 | The arch 11.7 m right of the corridor at s 1239. |
| 1290–1525 | **Via di San Gregorio**, south. R1 kicker s 1301–1323, flight to s 1443 under the **aqueduct's road arch** (s 1383). | 180° | 15.3 → 12.0 | Palatine substructures on the right, the Celian's pines on the left. |
| 1525–1630 | **Porta Capena** (drift zone): 119° right, r 27–32. | 179° → 298° | 11.4–12.0 | |
| 1630–2020 | **The Chariot Straight** along the Circus Maximus (timber rail). R2 kicker s 1741–1763, flight to s 1903, abreast of the obelisk. | 298° | 10.4–10.8 | St Peter's dome on the horizon 5–6° right of the road, 2.2–2.5 km away. |
| 2020–2170 | **Forum Boarium**: a gentle left and up past Santa Maria in Cosmedin (left, s 2099) and the round Temple of Hercules Victor (right, s 2145). | 300° → 264° | 10.7 → 14.6 | |
| 2170–2263 | Right (96°, r 41 at s 2205) onto the Lungotevere and straight into the **rampa** down to the quay, past the head of **Ponte Palatino** (14.5 m left of the corridor, s 2227). R3 kicker s 2241–2263. | 264° → 0° | 14.8 → 10.9 | Grade up to 9.1 % (s 2265–2305). |
| 2263–2383 | **Tuffo sul Tevere** (R3 flight) down the rampa to the quay, with no barrier on the river side (danger stretch from s 2300). | 0° | 10.9 → 2.7 | Water 6.5–8.5 m beyond the left edge; Ponte Rotto's lone arch in mid-river, the Isola Tiberina ahead-left. |
| 2383–2440 | The **open quay**, past the island. | 0° | 2.7–5.0 | Danger stretch: water 7–11.5 m beyond the left edge. |
| 2440–2460 | **Ponte Fabricio's underpass** (stone barriers again from s 2440). | 0° | 5.0–6.7 | 6.9 m headroom (s 2453). |
| 2460–2595 | Climb back to the street past the **Theatre of Marcellus**'s arcades (7.9 m right of the corridor, s 2497) and the Portico of Octavia (left, s 2569), then right (r 31, s 2569) into the cutting. | 0° → 61° | 6.7 → 14.9 | Grade 8.7 %. |
| 2595–2752 | **Traforo Capitolino**, the tunnel under the Capitoline (concrete tube walls 2585–2765): a 61° left inside (r 34.6 at s 2619), then straight north. | 61° → 0° | 14.6–15.5 | Up to 23.6 m of hill over the road (s 2649). |
| 2752–2870 | Out into **Piazza Venezia**, the Vittoriano's white west flank 14–19 m to the right. | 8° → 40° → 32° | 15.5 | Palazzo Venezia ahead-left. |
| 2870–3000 | **Piazza Venezia** (drift zone 2850–3000): a flick left, then the right-hand hairpin round the fountain (173°, r 19.5 at s 2897, the lap's tightest). | 32° → 6° → 179° | 15.5 | Palazzo Venezia on the left as the car turns in. |
| 3000–3156 | Left (64°, r 48) past the Vittoriano's east wing (12.7 m right of the corridor, s 3076) onto the Fori line and the start line. | 179° → 115° | 15.5 → 14.5 | The Colosseum at the end of the avenue again. |

**Wing gate: Volo del Colosseo** (both routes). Kicker s 396–414 (sprint 1950–1968). The glide line runs from the lip (522.5, 16.4, 290.1), lifted by the kicker and on the right of the lane, to the landing at s 680 (714.9, 15.5, 374.1).

| | Value |
|---|---|
| Span | 210 m (limit 120–230) |
| Road round | 266 m, 1.27 × the span (limit > 1.15) |
| Apex | 6.3 m computed and used (limit 16) |
| Heading error | lip 2.8°, landing 0.5° |
| Drop | −0.9 m |
| Speed at the lip | 101 km/h on the AI's speed profile, which brakes for the loop (103 km/h from a standing start at that pace; more flat out); the gate opens from 86 km/h |
| Height over the ground along it | 1.4, 1.9, 4.3, 6.2, **6.9**, 6.0, 3.7, 1.7, 0.4 m at t 0, 1/8 … 1 |
| Colosseum | 24.0 m from the glide line (19.4 m from the 4.6 m tube): rule (e) needs 20 m from the line |
| Glide side | 1 (right): the glide leaves over the outside of the loop's first (left) turn |
| Dress (`kit.gate.dress = 'apparato'`) | a timber kicker clad in crimson cloth with a gold fringe; over it a painted-canvas triumphal arch (coffered vault, painted marble pilasters, a laurel wreath in the attic panel, **no lettering**); the red/cyan signal and the holographic barrier unchanged |

*Why the gate is believable:* the Fori line really does point at the Colosseum, and a festival arch over a ramp at the end of a closed parade avenue is what Rome did for centuries. *Why it's safe:* the glide's ground is the paved Piazza del Colosseo and the Colle Oppio's lawn (y 15.2–15.3), flat, so the glide never meets ground early, and an early dive lands on paving that the rivals' loop doesn't cross (it bulges the other way). `feat/gp-spectacle`: an early dive lands on open piazza; respawn at the gate's landing (s 680) if the car is off the corridor, as Japan does for its dives.

**Checkpoints** (spacing 320): 320, 694, 960, 1281, 1601, 1921, 2241, 2561, 2881, 0. None falls inside the gate's or a ramp's flight (the 2241 checkpoint is at R3's kicker foot, 22 m before its lip).

**Grid.** The framework's closed-route grid at `idx(−3 − row·5)`: rows 6, 16 and 26 m behind the line, on the straight Fori line between the hairpin exit (`L(−28)`) and the line. The Colosseum is straight ahead at the end of the avenue (bearing 127°, 517 m to its centre), the Vittoriano's white mass behind-right.

### 2.3 `rome-trionfi`: Via dei Trionfi (sprint)

One lap of the same road, from the Circus Maximus's east end round to Via di San Gregorio, so the sprint gets all three ramps, the gate and the tunnel and finishes after R1's flight under the aqueduct. Instead of turning into the Circus at Porta Capena, the finish carries on south into the run-off towards the Baths of Caracalla.

```ts
{
  id: 'rome-trionfi', name: 'Via dei Trionfi', area: 'Rome', city: 'rome', land: ROME_LAND, theme: 'circus', closed: false,
  width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 300,
  barrierZones: [
    { from: 0, to: 417, kind: 'wood' },        // the Chariot Straight
    { from: 697, to: 837, kind: 'none' },      // R3's flight and the open quay
    { from: 982, to: 1162, kind: 'concrete' }, // the Traforo Capitolino
  ],
  driftZones: [
    { from: 1247, to: 1397, name: 'Piazza Venezia' },
    { from: 2243, to: 2623, name: 'Giro del Colosseo' },
  ],
  wingGates: [{ launch: [524.4, 285.5], land: [714.6, 374.2] }],
  runoff: { stopAt: 170, barrier: 'stone', legs: [
    { len: 60, curv: 0, grade: 0.02 }, { len: 80, curv: -4, grade: 0.03 },
    { len: 70, curv: -4, grade: 0 }, { len: 40, curv: 0, grade: 0 },
  ] },
  closure: { style: 'trestle', extras: ['blocks'] },
  points: TRIONFI_POINTS,
}
```

```ts
// rome-trionfi: 92 control points
const TRIONFI_POINTS: RoutePoint[] = [
  { x: 398.3, z: 850.6, y: 10.8 }, { x: 371.9, z: 836.5, y: 10.8 }, { x: 345.4, z: 822.4, y: 10.5 }, { x: 283.6, z: 789.4, y: 10.5 },
  { x: 221.9, z: 756.5, y: 10.5 }, { x: 160.1, z: 723.5, y: 10.5 }, { x: 98.4, z: 690.6, y: 10.5 }, { x: 36.6, z: 657.6, y: 10.5 },
  { x: -7.5, z: 634.1, y: 11.2 }, { x: -42, z: 628, y: 12.4 }, { x: -82, z: 628, y: 13.9 }, { x: -118, z: 630, y: 14.8 },
  { x: -146, z: 622, y: 14.8 }, { x: -163, z: 602, y: 13.8 }, { x: -169, z: 572, y: 11.2 }, { x: -169, z: 540, y: 8.3 },
  { x: -169, z: 505, y: 5.2 }, { x: -169, z: 470, y: 2.9 }, { x: -169, z: 440, y: 2.6 }, { x: -169, z: 410, y: 3.6 },
  { x: -169, z: 380, y: 6 }, { x: -169, z: 350, y: 8.6 }, { x: -168, z: 320, y: 11.2 }, { x: -164, z: 292, y: 13.4 },
  { x: -150, z: 270, y: 14.7 }, { x: -126, z: 258, y: 15 }, { x: -106, z: 240, y: 14.6 }, { x: -98, z: 210, y: 14.6 },
  { x: -96, z: 178, y: 15 }, { x: -96, z: 145, y: 15.5 }, { x: -95, z: 110, y: 15.5 }, { x: -84, z: 74, y: 15.5 },
  { x: -60, z: 42, y: 15.5 }, { x: -32, z: 0, y: 15.5 }, { x: -27.7, z: -16, y: 15.5 }, { x: -16, z: -27.7, y: 15.5 },
  { x: 0, z: -32, y: 15.5 }, { x: 16, z: -27.7, y: 15.5 }, { x: 27.7, z: -16, y: 15.5 }, { x: 32, z: 0, y: 15.5 },
  { x: 34, z: 26, y: 15.5 }, { x: 46, z: 50, y: 15.5 }, { x: 70, z: 72, y: 15.5 }, { x: 149.4, z: 110.4 },
  { x: 221.9, z: 144.2 }, { x: 294.4, z: 178 }, { x: 366.9, z: 211.8 }, { x: 439.4, z: 245.6 },
  { x: 493.8, z: 271 }, { x: 524.6, z: 285.3 }, { x: 533.7, z: 289.5 }, { x: 558.7, z: 293.5 },
  { x: 582, z: 283.6 }, { x: 594.5, z: 273.5 }, { x: 616.8, z: 264.1 }, { x: 640.8, z: 267.9 },
  { x: 659.1, z: 283.8 }, { x: 666.2, z: 307 }, { x: 666.4, z: 323 }, { x: 673.9, z: 347.2 },
  { x: 693, z: 363.8 }, { x: 714.7, z: 374 }, { x: 729.2, z: 380.8 }, { x: 749.3, z: 392.8 },
  { x: 766.4, z: 408.8 }, { x: 779.9, z: 428 }, { x: 789, z: 449.5 }, { x: 793.5, z: 472.5 },
  { x: 793.1, z: 495.9 }, { x: 787.8, z: 518.7 }, { x: 777.9, z: 539.9 }, { x: 763.8, z: 558.6 },
  { x: 746.2, z: 574 }, { x: 725.7, z: 585.4 }, { x: 703.3, z: 592.2 }, { x: 680, z: 594.2 },
  { x: 656.7, z: 591.4 }, { x: 634.6, z: 583.8 }, { x: 611.8, z: 573.1 }, { x: 589, z: 562.5 },
  { x: 566.2, z: 551.9 }, { x: 543.5, z: 541.3 }, { x: 520.7, z: 530.7 }, { x: 497.9, z: 520 },
  { x: 471.8, z: 517.4 }, { x: 449.6, z: 531.5 }, { x: 441, z: 556.3 }, { x: 440, z: 610 },
  { x: 440, z: 660, y: 14.5 }, { x: 440, z: 720, y: 13.5 }, { x: 440, z: 750, y: 12.9 }, { x: 440, z: 785, y: 12.3 },
];
```

- **Start.** Open-route start at s 36, at about `C(194)` on the Chariot Straight's east end, facing 298° down the Circus; the grid sits on the straight between `C(230)` and `C(200)`. Behind the grid the road ends at the Piazza di Porta Capena: `closure` trestles and travertine blocks.
- **Shared road.** From `C(170)` on, the sprint is the circuit's road: sprint s = circuit s − 1,603 (mod 3,156). The zones above are the circuit's, shifted (`SPRINT_SHIFT`, checked with `sprobe.ts`: `C(170)` is circuit s 1,663 and sprint s 60). Porta Capena isn't on the sprint, so it has two drift zones.
- **Finish** at s 3,030, at (440, 754) on Via di San Gregorio, 34 m after R1's landing: the last thing the sprint does is fly under the aqueduct. The finish crowds stand either side of the landing.
- **Run-off** (250 m): south down Viale delle Terme di Caracalla, easing into a gentle left (curvature −4 per km, r 250 m) over 80 m, holding it for 70 m and straightening over the last 40 m, rising about 3.5 m; finishers stop 170 m past the line. It ends at (478.9, 1017.1), y 15.9, with stone barriers. Its corridor stays **23.4 m** from the rest of the road at its closest (run-off s 3,126, beside the sprint road's first metres behind the grid). The trestle closure at its end faces the Baths of Caracalla, about 140 m ahead.
- **Checkpoints** (spacing 300): 336, 636, 936, 1236, 1536, 1836, 2248, 2436, 2736, finish 3030. None is inside a flight (R2 160–300, R3 660–780, gate 1968–2234, R1 2876–2996).
- **Gate:** kick 1,950, lip 1,968, landing 2,234; span 210, apex 6.2, lip error 3.1°, landing 0.5°, drop −1.0.
- **Set-piece order in the sprint** (from a standing start at the AI's pace, 2.6): R2 at 0:07, R3 at 0:21, the tunnel at 0:32, Piazza Venezia at 0:41, the Colosseum glide at 1:02, R1 at about 1:30 and the finish at about 1:34.

### 2.4 Ramps, rings and the other route data

Ramps are full-width kickers that are always up (22 m long, 1.4 m lip): every car launches and flies the existing glide from the lip to the landing. Framework data: `ramps: [{ s, kind: 'kicker' }]`; the landing s, a minimum apex and a minimum speed are suggestions for `feat/gp-spectacle`.

| Ramp | Circuit kicker → lip → landing (s) | Sprint (s) | Lip / landing (x, y, z) | Span | Apex (computed → used) | Heading | Drop | Speed at the lip | Height over the road along the flight |
|---|---|---|---|---|---|---|---|---|---|
| **R1 Arco Neroniano** | 1301 → 1323 → 1443 | 2854 → 2876 → 2996 | (440.0, 16.5, 600.1) / (440.0, 13.7, 720.2) | 120 m | 5.6 → **7.0** | 180° (yaw 0), lip error 0.2° | −2.8 | 121 km/h (profile), 109 km/h (from the grid) | 1.6, 2.8, 5.1, 7.2, **7.9**, 6.9, 4.6, 1.9, 0.4 |
| **R2 Salto della Spina** | 1741 → 1763 → 1903 | 138 → 160 → 300 | (256.6, 11.9, 775.0) / (133.0, 10.7, 709.1) | 140 m | 5.4 → **8.0** | 298° (yaw −2.061), 0.0° | −1.2 | 173 km/h (profile); 118 km/h in the sprint, 7.0 s after the start | 1.7, 3.0, 5.9, 8.2, **9.1**, 7.9, 5.3, 2.1, 0.4 |
| **R3 Tuffo sul Tevere** | 2241 → 2263 → 2383 | 638 → 660 → 780 | (−169.2, 12.3, 569.2) / (−169.0, 2.8, 449.1) | 120 m | 5.0 → 5.0 | 0° (yaw ±π), 3.8° (sprint 4.2°) | **−9.5** | 109 km/h (profile), 99 km/h in the sprint | 1.7, 2.8, 4.8, 6.6, **7.3**, 6.6, 4.8, 2.4, 0.5 |

- **R1** sits on Via di San Gregorio's straight. The flight threads the aqueduct's road arch: the glide line passes it at t 0.50, 7.6 m over the road, with **9.9 m** from the line to the soffit (rule (c): 4 m) and 5.3 m over the 4.6 m tube's top. `minSpeed` default (86 km/h). *Dress:* a timber ramp hung with crimson triumphal cloth, the aqueduct framing the landing like a finish arch.
- **R2** is on the Chariot Straight; its glide tube passes 26.4 m from the spina and 28.4 m from the obelisk (31.0 and 33.0 m from the line; rule (e) asks 20 m of the 32 m obelisk). `minSpeed: 20` m/s, so the whole sprint pack launches together 124 m after the start. *Dress:* a timber ramp built like the Circus's ancient starting stalls (*carceres*), painted to look like marble, with a frame of seven bronze dolphins, the Circus's own lap counters.
- **R3** launches off the top of the rampa down to the quay. It is a **descending flight**: the road falls 9.5 m over 120 m and the glide stays above it all the way (the recipe's "road falls at least as fast" holds). The water is 6.5–8.5 m beyond the road's left edge under the flight, with no barrier on that side: steering left in the air lands in the Tiber, and `feat/gp-spectacle` respawns the car at the landing (s 2383). `minSpeed: 20`. *Dress:* restoration scaffolding (*ponteggio*) at the top of the ramp, green mesh and timber boards, the oldest Roman street furniture there is.

**Rings** (`rings: RingSite[]`, `{ x, y, z, yaw }`; the 5.5 m radius is a suggestion). Each sits at its flight's midpoint and faces along it, as Japan puts one at a glide's middle.

| Ring | x, y, z | yaw | Over the ground below | Note |
|---|---|---|---|---|
| A Anello del Colosseo | 618.7, 22.2, 332.1 | 1.159 (compass 114°) | 6.9 m | the gate's glide, abreast of the Colosseum's centre: 25.0 m from its wall (19.5 m from the ring's rim) |
| B Arco Neroniano | 440.0, 22.1, 660.1 | 0 (compass 180°) | 7.9 m (7.6 m over the road) | inside the aqueduct's road arch, its top 4.4 m under the soffit |
| C Obelisco | 194.8, 19.3, 742.0 | −2.061 (compass 298°) | 9.0 m (8.8 m over the road) | R2's flight, abreast of the obelisk |

Rings B and C sit over the road, with 2.1 m and 3.3 m from the ring's bottom to the road; ring A floats over the piazza.

**Set pieces** (replay director hints, each used once):

| kind | circuit s | sprint s | Shot |
|---|---|---|---|
| `glide` | 414 | 1968 | on the Colosseum's attic at the glide's midpoint, looking back along the arcades |
| `crane` | 1763 | 160 | high over the Circus Maximus as the pack flies R2, the Palatine ruins behind |
| `low` | 2383 | 780 | on the quay at R3's landing, the Tiber and the island behind |
| `tunnel` | 2752 | 1149 | at the north portal, looking back into the tube as cars burst out into Piazza Venezia |

**Lamp zones** (at most four; warm `#ffc27a`):

| from–to (circuit) | sprint | spacing | side | Where |
|---|---|---|---|---|
| 0–414 | 1553–1967 | 30 m | 0 (both) | Via dei Fori Imperiali's cast-iron lamps |
| 2233–2585 | 630–982 | 25 m | 1 (right) | the quay, lamps on the embankment wall |
| 2585–2765 | 982–1162 | 12 m | 0 | the tunnel |
| 2850–3156 | 1247–1553 | 30 m | 0 | Piazza Venezia and the run to the line |

**Arches** (`arches: ArchRun[]`): one run of festival banners (*vexilla*) across Via dei Fori Imperiali, circuit s 60–380 (sprint 1613–1933), style `vexilla`, every 40 m (9 arches).
- `ArchStyle` `vexilla`: `{ span: 34, clear: 9, post: 0.5, spacing: [40, 40] }`. Two bronze poles, a crossbar and one long crimson-and-gold banner hanging to 7 m above the road (plain cloth, no lettering, no emblems).
- Rule (c): the posts stand 17 m from the centre line, 7.5 m beyond the wall line and behind the stone barrier; the run ends 34 m before the gate's lip, so no glide passes under it.
- The aqueduct's road arch and Ponte Fabricio's underpass are landmarks that span the road; check them with the arch rule (section 3.5).

**The route data as literals** (ring and set-piece values from `out/ramps.txt`; a ramp's `s` is its lip):

```ts
const ROME_RINGS: RingSite[] = [
  { x: 618.7, y: 22.2, z: 332.1, yaw: 1.159 },  // A: the gate's glide, beside the Colosseum
  { x: 440.0, y: 22.1, z: 660.1, yaw: 0 },      // B: R1, inside the aqueduct's road arch
  { x: 194.8, y: 19.3, z: 742.0, yaw: -2.061 }, // C: R2, abreast of the obelisk
];
// rome-anello
ramps: [{ s: 1323, kind: 'kicker' }, { s: 1763, kind: 'kicker' }, { s: 2263, kind: 'kicker' }],
rings: ROME_RINGS,
setPieces: [{ s: 414, kind: 'glide' }, { s: 1763, kind: 'crane' }, { s: 2383, kind: 'low' }, { s: 2752, kind: 'tunnel' }],
lampZones: [
  { from: 0, to: 414, spacing: 30, side: 0 }, { from: 2233, to: 2585, spacing: 25, side: 1 },
  { from: 2585, to: 2765, spacing: 12, side: 0 }, { from: 2850, to: 3156, spacing: 30, side: 0 },
],
arches: [{ from: 60, to: 380, style: 'vexilla', spacing: 40 }],
// rome-trionfi (sprint s = circuit s - 1603, mod 3156)
ramps: [{ s: 160, kind: 'kicker' }, { s: 660, kind: 'kicker' }, { s: 2876, kind: 'kicker' }],
rings: ROME_RINGS,
setPieces: [{ s: 160, kind: 'crane' }, { s: 780, kind: 'low' }, { s: 1149, kind: 'tunnel' }, { s: 1968, kind: 'glide' }],
lampZones: [
  { from: 630, to: 982, spacing: 25, side: 1 }, { from: 982, to: 1162, spacing: 12, side: 0 },
  { from: 1247, to: 1967, spacing: 30, side: 0 },
],
arches: [{ from: 1613, to: 1933, style: 'vexilla', spacing: 40 }],
```

**Dressed spans:** none (no bridge carries the road).

**Danger stretch and the engine** (for the lead). In the current `Track`, `kind: 'none'` hides the barrier mesh but **the physics wall is still built** (`computeWalls` only skips the gate gaps). For a real open quay:
1. skip physics walls where `barrierAt(i) === 'none'` (one condition in `computeWalls`);
2. give barrier zones an optional `side?: 1 | -1`, so the quay is open on the river side (`side: -1`) while the right keeps its stone parapet at the foot of the embankment wall: `{ from: 2300, to: 2440, kind: 'none', side: -1 }`;
3. respawn a car that splashes (the AI already does on `events.splash`; the player needs the same or a prompt).

Without these, the stretch still looks open and the flight over it is still a real danger (walls are only 1.25 m tall, so a car steered left in the air clears them and splashes), but a car on the ground is held by an invisible wall.

### 2.5 Script-verified stats, beside the current routes

`scripts/all.ts` (pasted from `out/stats.md`; the current routes are the coast routes in `src/world/routes.ts`, built by the same `Track`):

| route | type | length m | width | min radius m (centre) @s | min radius m (line) | corners r<25/50/100 | max grade | climb m | y range | bridge m | self-crossings | nearest other stretch m (>120 m along) | min corridor gap m (>60 m along) | speed-profile lap | wing gates (span/apex/road-around ratio/heading error at lip and landing/drop) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| rome-anello | circuit | 3156 | 13 | 19.5 @2897 | 20.3 | 1/17/17 | 9.1% (9.1% over 30 m) | 23 | 2.6..16.3 | 0 | 0 | 67.7 (dy 0.0) | 28.0 | 95.9 s (119 km/h) | 210 m/apex 6.3/x1.27/lip 3deg/land 0deg/drop -0.9 |
| rome-trionfi | sprint | 3060 | 13 | 19.4 @1296 | 20.2 | 1/16/16 | 9.1% (9.1% over 30 m) | 23 | 2.6..16.3 | 0 | 0 | 67.6 (dy 0.0) | 28.0 | 87.2 s (126 km/h) | 210 m/apex 6.2/x1.27/lip 3deg/land 1deg/drop -1.0 |
| corniche | sprint | 3546 | 13.5 | 13.5 @2096 | 6.7 | 5/10/22 | 13.0% (13.0% over 30 m) | 35 | 34.5..81.1 | 0 | 0 | 85.5 (dy -2.2) | 26.1 | 106.4 s (120 km/h) | 194 m/apex 7.7/x1.89/lip 1deg/land 5deg/drop 2.0; 188 m/apex 7.7/x1.89/lip 2deg/land 5deg/drop -4.8 |
| gull | circuit | 2244 | 14 | 15.8 @334 | 10.3 | 2/7/14 | 13.0% (13.0% over 30 m) | 48 | 15.9..41.0 | 0 | 0 | 95.6 (dy 1.9) | 28.7 | 63.7 s (127 km/h) | 198 m/apex 6.8/x1.59/lip 1deg/land 3deg/drop -2.6 |
| porto | circuit | 1168 | 13 | 12.3 @792 | 10.7 | 2/5/11 | 5.1% (5.0% over 30 m) | 5 | 3.2..7.3 | 170 | 0 | 105.0 (dy 0.1) | 32.1 | 37.7 s (112 km/h) | 167 m/apex 5.4/x1.20/lip 6deg/land 1deg/drop -0.3 |
| greywater | sprint | 3690 | 12.5 | 18.8 @2624 | 15.9 | 2/4/8 | 12.2% (12.0% over 30 m) | 123 | 90.4..173.3 | 0 | 0 | 53.9 (dy -12.3) | 23.2 | 94.2 s (141 km/h) | 224 m/apex 5.0/x1.90/lip 3deg/land 1deg/drop 2.3 |
| halvard | sprint | 2604 | 13 | 22.5 @2342 | 15.9 | 3/12/27 | 12.6% (12.3% over 30 m) | 199 | 241.8..417.4 | 0 | 0 | 51.9 (dy 13.0) | 22.0 | 95.0 s (99 km/h) | 149 m/apex 9.0/x1.70/lip 2deg/land 2deg/drop 21.5 |

**Against the framework's recipe** (DESIGN.md 1.9 and the recipe limits):

| Limit | Anello | Trionfi | |
|---|---|---|---|
| Length 2.2–3.7 km | 3.16 km | 3.06 km | ✓ |
| Gate span 120–230 m | 210 | 210 | ✓ |
| Road round > 1.15 × span | 1.27 | 1.27 | ✓ |
| Apex ≤ 16 m | 6.3 | 6.2 | ✓ |
| Grades ≤ 10 % | 9.1 % (s 2265–2305, the rampa) | 9.1 % | ✓ |
| No unwanted bridges | 0 m | 0 m | ✓ |
| Self-crossings | 0 | 0 | ✓ |
| A descending flight has the road falling at least as fast | R3: the flight is above the road all the way (min 0.5 m at the touchdown) | same | ✓ |
| Tightest corner within the current routes' range (12.3–22.5 m) | 19.5 m (the hairpin) | 19.4 m | ✓ |
| Closest pass between stretches (current 51.9–105 m; corridor gaps 22.0–32.1 m) | 67.7 m; 28.0 m | 67.6 m; 28.0 m | ✓ |

**Drivability.** Every corner is within the current routes' radii; the grades are below every current route except Porto; nothing climbs more than 23 m. The tightest corners (all ≥ 26.9 m except the hairpin) are listed in `out/check-rome-anello.txt`: the Oppian loop (r 30.9–34.9, 78–85 km/h), the Arch of Constantine (31.5, 72 km/h), Porta Capena (26.9–28.0, 68–70 km/h), the turn onto the Lungotevere (40.8, 75 km/h), the turn into the tunnel's cutting (31.2, 86 km/h), the tunnel's left (34.6, 83 km/h), the hairpin (19.5, 58 km/h) and its exit (28.4, 68 km/h).

### 2.6 The clock from a standing start

`scripts/clock.ts`: a standing start with a = 6(1 − v/80) m/s², capped by the route's speed profile (the AI's target speeds, so it brakes where the AI brakes). It drives the road. A ramp flight is as long as the road under it (R1, R2, R3), so it costs the same time. The gate's 210 m flight replaces 266 m of the Oppian loop and saves about 4.2 s: the clock reaches s 680 at 25.7 s on the road, and at 21.5 s through the air at the lip speed.

| Circuit | road clock | gate flown | speed |
|---|---|---|---|
| s 100 | 6.2 s | | 107 km/h |
| s 200 (Basilica of Maxentius at s 238) | 9.1 s | | 143 km/h |
| s 300 | 11.4 s | | 166 km/h |
| gate kicker / lip (s 396 / 414) | 13.7 / 14.2 s | | 121 / 103 km/h |
| landing (s 680) | 25.7 s | 21.5 s | 98 km/h on the road |
| s 800, the carousel | 29.5 s | 25.3 s | 119 km/h |
| drift zone's end (s 1070) | 37.5 s | 33.3 s | 135 km/h |
| R1 lip (s 1323) | 46.6 s | 42.4 s | 109 km/h |
| R3 lip (s 2263) | 75.3 s | 71.1 s | 99 km/h |
| Ponte Fabricio (s 2453) | 80.5 s | 76.3 s | 160 km/h |
| tunnel, south portal (s 2595) | 85.3 s | 81.1 s | 97 km/h |
| the hairpin (s 2897) | 95.8 s | 91.6 s | 55 km/h |
| first lap (s 3156) | 106.8 s | 102.6 s | 137 km/h |

| Sprint | road clock | gate flown | speed |
|---|---|---|---|
| R2 kicker / lip (s 138 / 160) | 6.3 / 7.0 s | | 109 / 118 km/h |
| R2 landing (s 300) | 10.6 s | | 158 km/h |
| Forum Boarium (s 500) | 15.5 s | | 127 km/h |
| R3 kicker / lip (s 638 / 660) | 20.5 / 21.4 s | | 86 / 99 km/h |
| R3 landing (s 780) | 24.9 s | | 143 km/h |
| Ponte Fabricio (s 850) | 26.6 s | | 160 km/h |
| tunnel portal / exit (s 998 / 1148) | 31.6 / 36.8 s | | 99 / 132 km/h |
| the hairpin (s 1286) | 41.2 s | | 65 km/h |
| gate lip (s 1968) | 61.9 s | | 103 km/h |
| R1 lip (s 2876) | 94.3 s | 90.1 s | 108 km/h |
| finish (s 3030) | 98.4 s | 94.2 s | 156 km/h |

---

## 3. Terrain and water

### 3.1 The height function (`scripts/romeRegion.ts`, pasted whole)

The real map is squeezed to about 70 % between the hills so a lap stays near 3 km; monuments keep their real sizes. The plain is the old city at y 15; the hills are tuff plateaus with steep sides; the fora and the Circus are carved below the street; the Tiber runs between vertical quay walls and embankment walls.

```ts
// Roma, the Eternal City: one height function for the Rome track (a draft for the city framework).
// +x is east, +z is south, y is up. The Tiber's water is the global water plane at y = 0; every
// other bit of ground stays above it. Distances between the hills are squeezed to about 70% of the
// real city so a lap stays near 3 km; monuments keep their real sizes. Pure TS, runs in Node.

import { Simplex } from 'src/core/rng';
import { clamp, lerp, smoothstep } from 'src/core/math';

const noise = new Simplex(753);

export const RIVER_BED = -4;
/** the banchine: paved quays at the water's edge, under the embankment walls */
export const QUAY_Y = 2.5;
/** the city's flat ground, which is also the top of the embankment walls (the Lungotevere) */
export const PLAIN_Y = 15;

/** The Tiber's centre line, upstream (north-west) to downstream (south). */
export const TIBER: [number, number][] = [
  [-560, -1750], [-520, -1200], [-600, -820], [-800, -560], [-960, -360], [-1000, -120],
  [-900, 90], [-720, 210], [-560, 262], [-430, 290], [-320, 318], [-245, 360], [-222, 420],
  [-220, 500], [-220, 640], [-232, 720], [-262, 820], [-300, 940], [-350, 1100], [-430, 1330],
  [-600, 1660], [-780, 2050],
];
export const TIBER_HALF = 40;
/** quay strip between the water and the embankment wall, on both banks */
export const QUAY_W = 26;

/** The river widens west round Isola Tiberina: a pool of water, and the boat-shaped island in it.
 *  The east bank (the quay the road runs along) stays straight. */
export const POOL = { x: -268, z: 445, rx: 66, rz: 118, rot: 0.08 };
export const ISLAND = { x: -272, z: 445, rx: 27, rz: 92, rot: 0.08, top: 9 };

export interface Hill { name: string; x: number; z: number; rx: number; rz: number; rot: number; top: number; flat: number }
/** The hills, as tuff plateaus: flat on top (inside `flat` of the radius) with steep sides. `top`
 *  is the height above the plain. */
export const HILLS: Hill[] = [
  { name: 'Capitoline', x: -40, z: 196, rx: 112, rz: 122, rot: 0.2, top: 23, flat: 0.66 },
  { name: 'Palatine', x: 232, z: 600, rx: 165, rz: 112, rot: 0.49, top: 21, flat: 0.6 },
  { name: 'Oppian', x: 700, z: 190, rx: 190, rz: 120, rot: 0.45, top: 9, flat: 0.3 },
  { name: 'Celian', x: 690, z: 830, rx: 210, rz: 150, rot: 0.3, top: 17, flat: 0.5 },
  { name: 'Aventine', x: 60, z: 960, rx: 210, rz: 150, rot: 0.49, top: 19, flat: 0.55 },
  { name: 'Quirinal', x: 260, z: -330, rx: 260, rz: 150, rot: -0.3, top: 30, flat: 0.45 },
  { name: 'Esquiline', x: 900, z: 120, rx: 300, rz: 200, rot: 0.2, top: 26, flat: 0.4 },
  { name: 'Pincio', x: -120, z: -1150, rx: 380, rz: 220, rot: 0.1, top: 34, flat: 0.45 },
  { name: 'Vatican', x: -1750, z: -520, rx: 330, rz: 300, rot: 0, top: 22, flat: 0.35 },
  { name: 'Monte Mario', x: -1550, z: -1900, rx: 520, rz: 360, rot: 0.5, top: 105, flat: 0.15 },
  { name: 'Testaccio', x: -260, z: 1720, rx: 110, rz: 90, rot: 0, top: 26, flat: 0.1 },
];

/** The Janiculum: a long ridge west of the Tiber, from the Vatican south past Trastevere. */
export const JANICULUM: [number, number][] = [[-1450, -260], [-1260, 120], [-1180, 520], [-1200, 980], [-1320, 1400]];

export interface Basin { name: string; x: number; z: number; rx: number; rz: number; rot: number; y: number; edge: number }
/** Low ground carved below the plain: the valleys between the hills and the excavated fora.
 *  `y` is the floor's height, `edge` the width of the sloping rim (m). */
export const BASINS: Basin[] = [
  // the Circus Maximus: the long grass valley between the Palatine and the Aventine
  { name: 'Circus Maximus', x: 186, z: 760, rx: 250, rz: 64, rot: 0.49, y: 10, edge: 26 },
  // the Roman Forum, dug out below the street
  { name: 'Forum Romanum', x: 205, z: 330, rx: 150, rz: 56, rot: 0.56, y: 8.5, edge: 10 },
  // Trajan's Forum, beside Piazza Venezia
  { name: "Trajan's Forum", x: 175, z: 35, rx: 70, rz: 42, rot: 0.67, y: 9.5, edge: 6 },
  // the Imperial Fora either side of Via dei Fori Imperiali: the avenue runs on its old embankment
  // between them, 6 m above the excavations (their rims start 13 m beyond the corridor's edge)
  { name: 'Forum of Caesar', x: 214.0, z: 184.6, rx: 60, rz: 18, rot: 0.436, y: 9, edge: 6 },
  { name: 'Fora of Augustus and Nerva', x: 313.8, z: 136.3, rx: 80, rz: 24, rot: 0.436, y: 9.5, edge: 6 },
];

/** Smooth plateau profile: 1 inside `flat` of the radius, 0 beyond it. */
function plateauK(r: number, flat: number) {
  return 1 - smoothstep(flat, 1, r);
}

function ellR(x: number, z: number, cx: number, cz: number, rx: number, rz: number, rot: number) {
  const dx = x - cx, dz = z - cz;
  const c = Math.cos(rot), s = Math.sin(rot);
  const u = (dx * c + dz * s) / rx, v = (-dx * s + dz * c) / rz;
  return Math.hypot(u, v);
}

/** Distance from (x, z) to a polyline, and the index of its nearest segment. */
export function polyDist(p: [number, number][], x: number, z: number) {
  let best = Infinity, seg = 0, along = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; seg = i - 1; along = t; }
  }
  return { d: best, seg, along };
}

/** Signed distance from (x, z) to the Tiber's water (negative in the water). */
export function waterDist(x: number, z: number) {
  const main = polyDist(TIBER, x, z).d - TIBER_HALF;
  const r = ellR(x, z, POOL.x, POOL.z, POOL.rx, POOL.rz, POOL.rot);
  const dist = Math.hypot(x - POOL.x, z - POOL.z);
  const pool = r > 1e-6 ? dist - dist / r : -Math.min(POOL.rx, POOL.rz);
  return Math.min(main, pool);
}

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  // the plain: old city ground, barely rolling
  let h = PLAIN_Y + 0.9 * noise.fbm(x * 0.006, z * 0.006, 3);
  // the hills: steep tuff plateaus with a little relief on top
  for (const hl of HILLS) {
    const r = ellR(x, z, hl.x, hl.z, hl.rx, hl.rz, hl.rot);
    if (r < 1) h += hl.top * plateauK(r, hl.flat) * (1 + 0.06 * noise.noise(x * 0.02, z * 0.02));
  }
  // the Janiculum ridge west of the river
  const jd = polyDist(JANICULUM, x, z).d;
  h += 62 * (1 - smoothstep(90, 420, jd));
  // the Campagna swelling towards the Alban Hills, 2-3 km out to the south-east: low enough to hide
  // only the foot of the hills themselves, which are the backdrop ridge 17 km away
  h += 45 * (1 - smoothstep(0, 1, ellR(x, z, 2300, 2400, 1200, 500, -0.75)));
  // valleys and excavations
  for (const b of BASINS) {
    const r = ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot);
    if (r > 1.6) continue;
    const rim = Math.min(b.rx, b.rz);
    const k = 1 - smoothstep(1 - b.edge / rim, 1, r);
    h = lerp(h, b.y, k);
  }
  // the Tiber: water at 0 between vertical quay walls; a paved quay at QUAY_Y along each bank;
  // then the embankment walls straight up to the Lungotevere (the plain)
  const t = waterDist(x, z);
  if (t < QUAY_W + 8) {
    const quay = QUAY_Y + 0.15 * noise.noise(x * 0.05, z * 0.05);
    const wall = smoothstep(QUAY_W, QUAY_W + 3, t); // the embankment wall (muraglione)
    let g = lerp(quay, Math.max(h, PLAIN_Y - 0.5), wall);
    g = lerp(RIVER_BED, g, smoothstep(-1.5, 0.5, t)); // the quay wall into the water
    h = Math.min(h, g);
  }
  // Isola Tiberina rises out of the water
  const ir = ellR(x, z, ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz, ISLAND.rot);
  if (ir < 1.15) h = Math.max(h, lerp(RIVER_BED, ISLAND.top, 1 - smoothstep(0.86, 1.04, ir)));
  return h;
}

/** Where the Tiber's water is (land.waterAt, the map and the checks): inside the river's outline
 *  wherever the ground is below the water, so the island's shelving shore counts as water too. */
export function inRiver(x: number, z: number) {
  return waterDist(x, z) < 0.5 && naturalHeight(x, z) < 0;
}
```

In the city module the imports become the game's own (`../../core/rng`, `../../core/math`), and `Land.noise` reuses the `Simplex(753)`.

**Checked:** ground below y 0 outside the water: 0 of 1,442,401 samples (a 5 m grid over 6 × 6 km, `scripts/neg.ts`). `inRiver` follows the ground, so the island's shelving shore counts as water and `waterAt` never puts a tree on a submerged spot. Road heights 2.6–16.3. The only far relief to the south-east is a 45 m swell of the Campagna 2–3 km out, the front range that hides the foot of the Alban Hills backdrop (4.4). The hills themselves are not terrain: an earlier draft's 230 m terrain lump there rose past the far plane and hid the whole backdrop.

### 3.2 `Land` for the framework

```ts
const land: Land = {
  height: naturalHeight,
  biome,                         // the table in 4.2, from the zones below
  trees,                         // hills 0.5, campagna 0.4, isola 0.3, fora 0.15, quarter 0.1, piazza/quay/circus floor 0
  noise: (x, z, f = 1) => noise.noise(x * f, z * f),
  seaLevel: null,                // a dry city: the Tiber is a WaterBody
  waters: [
    { id: 'tiber', kind: 'river', level: 0, line: TIBER, half: TIBER_HALF, colour: '#5D7A5A', calm: 0.25 },
    // the wider channel west of the island (its 0.08 rad tilt dropped: under 5 m at the tips)
    { id: 'tiber-pool', kind: 'pond', level: 0, ellipses: [{ x: -268, z: 445, rx: 66, rz: 118 }], colour: '#5D7A5A', calm: 0.25 },
  ],
  waterAt: (x, z) => (inRiver(x, z) ? 0 : null),
  // the 3 m embankment walls, the quay walls, the fora rims and the tunnel portals need fine cells
  fine: (x0, z0, x1, z1) => rectNear(x0, z0, x1, z1, (x, z) => Math.abs(waterDist(x, z) - 13) < 32)
    || rectTouchesBasinRim(x0, z0, x1, z1) || rectContains(x0, z0, x1, z1, [-125, 257], [-95, 111]),
  paint,                         // 4.2: the quays' travertine, the embankment's waterline stain
};
```

Zones for `biome(x, z)` (first match wins): `quay` where 0 ≤ waterDist < 26 and the ground is under 5 m; `isola` on the island; `lungotevere` for waterDist 26–60; `circus` inside the Circus basin (r < 1); `fora` inside the Forum Romanum, Trajan's and the Imperial fora basins (r < 1.1); `piazza` within 45 m of Piazza Venezia's fountain or 70 m of the Colosseum's outline; `hill` on a hill where its plateau factor > 0.3 and on the Janiculum's slopes; `campagna` beyond 1,400 m from the origin; `quarter` everywhere else.

### 3.3 Water: the Tiber

- **Level** 0; river bed −4. Width 80 m (half 40) along the polyline `TIBER`, widening west round the island into the pool (66 × 118 m half-axes round (−268, 445)).
- **Isola Tiberina:** a boat-shaped island, half-axes 27 × 92 m round (−272, 445), top y 9, joined to the east bank by Ponte Fabricio and to Trastevere by Ponte Cestio.
- **Banks:** vertical quay walls from the water to the **quays (banchine)** at y 2.5, 26 m wide on both banks; then the **embankment walls (muraglioni)**, 12.5 m tall over 3 m, up to the Lungotevere at y 15, lined with plane trees.
- **Where the road meets it:** the rampa down from the Lungotevere starts at Ponte Palatino's head (s 2230). The road runs down onto the east quay and along it to Ponte Fabricio (s 2453), then climbs away through the bridge's underpass. The water is 6.5–8.5 m beyond the road's left edge from s 2281 to 2401 (4–6 m beyond the shoulder), 11.5 m at s 2431 and 23 m at s 2461 (`check.ts`).
- **CityWater:** `{ colour: '#5D7A5A', deep: '#2F4A3A', wind: 0.2, calm: 0.25, roughness: 0.6 }`: opaque, slightly milky green, small chop; at sunset it mirrors the gold bank opposite.
- **Splash and respawn:** a car in the water raises `events.splash`; the AI already respawns on it. See 2.4 for the player.

### 3.4 Tunnel: the Traforo Capitolino

A fictional sister of the real Traforo Umberto I (1902), which bores under the Quirinal: here a 157 m tunnel under the Capitoline from Via del Teatro di Marcello to Piazza Venezia.

| | Value |
|---|---|
| Portals | south at s 2595, (−124.9, 257.3), road y 14.9, ground 20.1; north at s 2752, (−95.2, 111.1), road y 15.5, ground 22.8 |
| Length | 157 m (cover over 9 m for s 2601–2749) |
| Cover | up to **23.6 m** of hill over the road at s 2649 (ground 38.3, road 14.6) |
| Line | a right (r 31, s 2569) lines the road up in the cutting before the south portal; inside, a 61° left (r 34.6 at s 2619, 83 km/h) hides the exit until the bend; then straight north, with a gentle right (r 105) at the north portal |
| Tube | inner width 20.2 m (walls 0.6 m behind the barrier line, 10.1 m from the centre line); vertical walls to 4.5 m, then a segmental vault to a 9.0 m crown; pale concrete walls with a travertine dado, lamps every 12 m at the springing line |
| Portals | rusticated travertine facades 34 m wide and 14 m tall with a single round arch, set into the tuff cliff; ivy and a pine above each |
| Barrier | `concrete` from 2585 to 2765 (the tube's dado) |
| Lamp zone | 12 m spacing, both sides |
| Set piece | `tunnel` at s 2752, looking back into the tube |

**Engine feature (for the lead): `RouteDef.tunnels?: { from: number; to: number }[]`.** The physics needs nothing new: inside the corridor the car already rides `terrainHeight`'s road level, and the tube walls stand on the barrier line. Only the look changes:
1. the near terrain chunks use the **natural** height over a tunnel span more than 6 m inside its portals (`Track.visualHeight()` wrapping `terrainHeight`), so the hill closes over the roof; the scenery's `groundAt` uses the same, so the Aracoeli and the hill's pines stand on the hill, not on a cutting;
2. the art draws the tube (vault, walls, lamps) and the two portals, merged: about 4 k triangles, 2 draw calls; the portal facades hide the seam where carved ground meets natural ground;
3. the sun's shadow reaches the tube if the terrain casts shadows; if not, the tube's own material is dark and only the lamp pools light the road.

*Fallback with no engine change:* the current carving makes the tunnel span an open cutting up to 23 m deep, its sides leaning back over up to 26 m. Dress it as a *trincea* with an `ArchRun` of travertine buttress arches across it every 12 m (style `{ span: 26, clear: 9, post: 1.8, spacing: [12, 12] }`: posts 13 m from the centre line, 3.5 m beyond the wall line, behind the concrete barrier). Then **move Santa Maria in Aracoeli 15 m east** (to x −37), or the cutting's slope undercuts it: it is only 12.6 m from the corridor, above the tube.

### 3.5 Bridges, underpasses and embankments

No bridge carries the road (`bridge m` = 0 on both routes). Two structures pass over it, and four bridges are scenery.

| Structure | Where | Size | Clearance | Role |
|---|---|---|---|---|
| **Arcus Neroniani** (Nero's branch of the Aqua Claudia) | crosses Via di San Gregorio at z 660 (circuit s 1383, sprint 2936); a 300 m arcade from the Celian (east) to the Palatine (west), axis rotated −0.18 rad | arches 30 m tall; the **road arch spans 26 m** (25.6 m square to the road): a round arch of radius 12.8 m springing 4.7 m above the road, crown at y 32 | **17.5 m** over the road's centre, 15.7 m over its edges, 13.3 m at the wall line | R1's flight passes through it 7.6 m up, 9.9 m under the soffit; ring B inside the arch |
| **Ponte Fabricio** (62 BC, the oldest bridge in Rome still in use) | at the island's north end, z 380 (circuit s 2453, sprint 850) | 100 × 12 m from the island (x −253) to the embankment (x −153): two 25 m river arches on a central pier, then the east abutment over the quay, deck at y about 15.3 | the quay road ducks through a **flat-soffit underpass** in the abutment, 25 m wide (walls 12.5 m either side of the centre line, 3 m beyond the wall line, behind stone barriers), soffit y 13.3: **6.8–6.9 m** over the climbing road | an underpass like those on the real Lungotevere |
| **Ponte Palatino** | (−230, 624), from the head of the rampa to Trastevere | 92 × 16 m, 16 m tall | 14.5 m left of the corridor (s 2227) | the bridgehead marks the start of the descent |
| **Ponte Rotto** | (−222, 560), rotated 0.25 rad | one surviving 28 m arch standing alone in mid-river | 28.0 m left of the corridor; 32.9 m from R3's tube | the image under R3's flight |
| **Ponte Cestio** | (−317, 448), the island to Trastevere | 44 × 10 m, 12 m tall | 116.9 m left, across the water | scenery |
| **Fori embankment** | Via dei Fori Imperiali, s 0–330 | the avenue on its 1930s embankment, 6 m above the Forum of Caesar (south) and the Fora of Augustus and Nerva (north), whose rims start 13 m beyond the corridor's edge | | the fora's columns stand below eye level on both sides |

Arch rule (c) for the two structures over the road: the aqueduct's piers stand 12.8 m from the centre line (3.3 m beyond the wall line) and 12.8 m from R1's glide line (8.6 m needed); its soffit is 9.9 m above R1's flight line (4 m needed) and at least 13.3 m above the road at the wall line (6.5 m needed). Ponte Fabricio's underpass walls stand behind the stone barrier that resumes at s 2440, and its soffit clears the road by 6.9 m (6.8 m on the sprint; 6.5 m needed).

---

## 4. Placement map

Maps: `out/map-rome-anello.png` and `out/map-rome-trionfi.png` (1.5 m/px; north up; red: landmarks over 10 m; orange: lower ones; purple: overhead structures; the gate's glide in orange, ramps in cyan, rings in magenta, white dots every 50 m).

### 4.1 Landmarks, relative to the circuit

From `scripts/sides.ts` (`out/sides-rome-anello.md`). *Clearance* is from the drivable corridor's edge (half-width + shoulder) to the footprint, at its closest. Sprint s = circuit s − 1,603 (mod 3,156). All are fixed props (`kit.props.fixed`), merged (4.5).

| Landmark | Centre (x, z) | Footprint, height | Nearest s | Side | Clearance | Notes |
|---|---|---|---|---|---|---|
| Vittoriano | (0, 162) | 136 × 132 m, 70 m | 3076 | right | 12.7 m | white marble; its colonnade crowns Piazza Venezia |
| Piazza Venezia fountain | (0, 0) | r 13 m, 5 m | 2887 | right (inside the hairpin) | 6.4 m | |
| Palazzo Venezia | (−150, −16) | 64 × 144 m, 26 m | 2791 | left | 28.5 m | crenellated Renaissance palace, tower at the corner |
| East-side palazzo (generic) | (132, −42) | 56 × 80 m, 24 m | 2982 | left | 62.0 m | matches Palazzo Venezia; **no insurer's lion or name** |
| Trajan's Column | (150, 30) | r 3 m, 38 m | 3122 | left | 61.0 m | |
| Trajan's Markets | (222, −8) | 110 × 40 m, 28 m, rot −0.35 | 3148 | left | 75.7 m | brick hemicycle |
| Basilica of Maxentius | (366, 297) | 100 × 64 m, 35 m | 238 | right | 36.9 m | three giant coffered vaults face the avenue |
| Temple of Venus and Rome | (446, 355) | 132 × 60 m, 18 m | 420 | right | 55.6 m | 60.8 m from the glide line |
| **Colosseum** | (563.6, 419.4) | 189 × 156 m, 48 m | 1191 | right | 30.7 m | 24.0 m from the glide line; the north face intact, the south side broken as today |
| Arch of Constantine | (438, 494) | 26 × 8 m, 21 m, rot 0.57 | 1239 | right | 11.7 m | |
| Meta Sudans (base) | (462, 468) | r 9 m, 4 m | 1225 | right | 30.2 m | |
| Ludus Magnus | (726, 495) | 80 × 54 m, 3 m | 860 | right | 16.7 m | the gladiator school's oval, excavated |
| Baths of Trajan exedra | (702, 203) | 60 × 24 m, 20 m | 540 | left | 62.4 m | on the Colle Oppio, inside the loop |
| **Arcus Neroniani** | (440, 660) | 300 × 7 m, 30 m | 1383 | over | 17.5 m headroom | section 3.5 |
| Palatine palace substructures | (255, 694) | 210 × 44 m, 32 m, rot 0.53 | 1699 | right | 35.4 m | brick arches above the Circus |
| Circus obelisk | (178.5, 774.1) | r 3 m, 32 m | 1833 | left | 23.9 m | on the spina |
| Circus spina | (178.5, 774.1) | 340 × 10 m, 2 m | 1663 | left | 21.9 m | the long central barrier, with turning posts (metae) |
| Baths of Caracalla | (640, 1230) | 220 × 160 m, 38 m | 1575 | left | 292.6 m | beyond the sprint's run-off |
| Temple of Hercules Victor | (−92, 592) | r 8 m, 18 m | 2145 | right | 19.2 m | round, 20 columns |
| Temple of Portunus | (−110, 560) | 12 × 24 m, 15 m | 2255 | right | 42.1 m | |
| Santa Maria in Cosmedin | (−40, 676) | 24 × 44 m, 34 m | 2099 | left | 14.2 m | Romanesque bell tower (34 m) |
| Ponte Fabricio | (−203, 380) | 100 × 12 m, 15 m | 2453 | over | 6.9 m headroom (sprint 6.8) | |
| Ponte Cestio | (−317, 448) | 44 × 10 m, 12 m | 2381 | left | 116.9 m | |
| Ponte Rotto | (−222, 560) | 28 × 14 m, 15 m | 2273 | left | 28.0 m | |
| Ponte Palatino | (−230, 624) | 92 × 16 m, 16 m | 2227 | left | 14.5 m | |
| Theatre of Marcellus | (−95, 345) | 116 × 84 m, 32 m (half-ring) | 2497 | right | 7.9 m | two tiers of arches with houses on top |
| Portico of Octavia | (−175, 240) | 28 × 12 m, 14 m | 2569 | left | 15.0 m | |
| Santa Maria in Aracoeli | (−52, 178) | 44 × 80 m, 25 m | 2691 | right (above the tunnel) | 12.6 m | the long stair down to the piazza |
| Campidoglio (Palazzo Senatorio) | (−10, 240) | 80 × 28 m, 30 m | 2643 | right (above the tunnel) | 40.5 m | |
| St Peter's dome | (−1760, −560) | r 22 m, 136 m | | far | 1.76 km | a fixed prop with a far LOD (4.4) |
| Castel Sant'Angelo | (−930, −470) | r 32 m, 48 m | | far | 0.96 km | |
| Pyramid of Cestius | (−150, 1480) | 30 × 30 m, 36 m | | far | 0.78 km | |
| San Giovanni in Laterano | (1260, 860) | 140 × 80 m, 45 m | | far | 0.49 km | the facade's statue line on the skyline |
| Island buildings | on the Isola Tiberina | a church front, a bell tower and the hospital block, 15–20 m | | left, across the water | 84 m | generic |

Rules checked here: (a) every landmark clears the corridor by at least 6.4 m (the fountain); (e) every landmark over 10 m keeps 20 m from the gate's glide line and the ramps' flights (closest: the Colosseum 24.0 m from the gate's line, the obelisk 33.0 m from R2's, Ponte Rotto 37.5 m from R3's; the aqueduct and Ponte Fabricio span the road and are checked as arches, 3.5; `out/rule-e.txt`); (d) nothing stands in the water but the bridges' river piers (`ground: 'water'`, like Japan's floating torii).

### 4.2 Zones, scenery and props

**Biomes and what grows there** (`kit.scenery`, six kinds as on the coast):

| Kind | Look | Radius | TV bands |
|---|---|---|---|
| `pine` | Umbrella pine (*Pinus pinea*): a 9–14 m bare, leaning trunk with a flat, wide, dark crown | 4.0 | `[[0.5, 0, 9], [6.5, 9, 15]]` |
| `cypress` | Italian cypress: a narrow dark spire, 12–18 m | 1.4 | `[[1.4, 0, 16]]` |
| `plane` | London plane on the Lungotevere: mottled trunk, big round crown | 4.5 | `[[0.6, 0, 4], [5, 4, 18]]` |
| `oak` | Holm oak: a dense, dark, round crown | 3.5 | `[[0.5, 0, 2], [4, 2, 10]]` |
| `shrub` | Oleander (pink/white per instance), box and laurel | 1.2 | `[[1.2, 0, 2.2]]` |
| `ruin` | Fallen column drums, broken shafts, marble blocks, travertine footings | 1.3 | `[[1.0, 0, 3]]` |

| Biome | Ground (base / alt) | Plants |
|---|---|---|
| `piazza` | sampietrini `#4A4A4E` / `#5A5752` | none (props only); a few pines at the edges |
| `fora` | ochre earth `#B89A6A` / dry grass `#9C9A5C` | ruin 0.45, cypress 0.2, pine 0.2, shrub 0.15 |
| `hill` | lawn `#6F7F45` / `#7F8A4E` | pine 0.45, oak 0.25, cypress 0.15, shrub 0.15 |
| `circus` | summer grass `#8A9A55` / `#9EA662` | none on the valley floor (open sight lines); pines on the slopes |
| `lungotevere` | paving `#C9BCA0` / `#B5A88C` | plane 0.9 in rows every 12 m along both embankments, shrub 0.1 |
| `quay` | travertine slabs `#D8CCB0` / `#C4B79A` | none |
| `isola` | travertine `#D8CCB0` | plane 0.6, pine 0.4 |
| `quarter` | ochre `#C79A5C` / terracotta `#B86A3C` | pine 0.3, plane 0.3, shrub 0.4, sparse (palazzo props first) |
| `campagna` | dry grass `#A49A5E` / `#8E8A4E` | pine 0.6, cypress 0.2, oak 0.2 |

**`land.paint`:** the quays' travertine; the embankment walls in pale travertine with a dark green-brown waterline stain (`#6B6A55`) below y 4; the far `quarter` ground beyond 900 m from the road as a roofscape (terracotta and ochre noise with darker street lines), so the far terrain ring reads as city.

**Props** (`kit.props`):
- `sizes`: `palazzo` (a city block 24 × 24 × 20 m, two variants: ochre with green shutters, salmon with a cornice; terracotta roof), `nasone` (cast-iron drinking fountain, 1.2 m), `bollard` (travertine), `umbrella` (café umbrellas in cream and terracotta, no names), `scooter` (a generic parked scooter, no make), `lamppost` (cast-iron).
- `fixed`: the landmarks of 4.1, and about 12 generic far domes and bell towers on the horizon (4.4).
- `wants`: palazzo rows along the `quarter` streets, café umbrellas round the piazzas, nasoni at the corners. `brands`: none.

**Barriers** (`kit.barriers`): `stone` travertine parapet `#E8DCC4`, cap `#D2C4A6`; `wood` oak rail `#9A6B3F` (the Circus); `concrete` pale `#BDB6A8` with a travertine cap (the tunnel). **Gantry** colours `['#7A1F1F', '#D9A441']` (Pompeian red, ochre-gold). **Road end**: `{ style: 'trestle', extras: ['blocks'], colour: '#E8DCC4' }`.

**Road surface** (an engine request, like `lampZones`): sampietrini as the road's detail texture on circuit s 0–414 and 2850–3156 (the Fori and Piazza Venezia) and 2020–2230 (Forum Boarium), asphalt elsewhere. The physics keeps asphalt grip.

**Spectator groups** (for `feat/gp-spectacle`; checked against both routes' corridors and every flight with `scripts/crowds.ts`; all on dry ground; yaw faces the nearest road sample):

| Group | Centre (x, z) | People | Length | Yaw | Clearance |
|---|---|---|---|---|---|
| Circuit start/finish, north stand (left of the line) | (164, 88) | 120 | 30 m | −0.44 | 16.9 m from the corridor (s 4) |
| Circuit start/finish, south stand (right of the line) | (135, 132) | 120 | 30 m | 2.71 | 16.9 m (s 3152) |
| Sprint start, Palatine side (inside the Porta Capena bend) | (389, 816) | 100 | 30 m | −0.47 | 16.9 m from the sprint, 17.2 m from the circuit |
| Sprint start, Circus side (on the grass) | (364, 862) | 100 | 30 m | 2.63 | 16.4 m |
| Gate: Piazza del Colosseo, between the glide and the wall | (601, 340) | 60 | 60 m | −2.63 | 48.1 m from the corridor, 14.1 m from the glide line |
| Gate: Colle Oppio, inside the loop under the pines | (622, 297) | 70 | 40 m | −3.02 | 22.7 m; 32.9 m from the glide line |
| R2: Palatine slope above the Chariot Straight | (212, 711) | 150 | 80 m | −0.51 | 25.9 m; 35.0 m from R2's line |
| R2: Aventine bank across the Circus | (151, 826) | 200 | 120 m | 2.66 | 85.9 m: the big chariot-race crowd across the valley |
| R3: Isola Tiberina, across the water | (−262, 480) | 60 | 30 m | 1.58 | 83.9 m, ground y 9 |
| R3: Lungotevere parapet above the quay | (−141, 505) | 50 | 50 m | −1.57 | 18.9 m, on the embankment top 10 m above the cars |
| R1 and the sprint finish: Celian side of San Gregorio | (468, 700) | 80 | 40 m | −1.56 | 18.9 m |
| R1 and the sprint finish: Palatine side | (412, 735) | 80 | 40 m | 1.60 | 18.9 m |
| Piazza Venezia: outside of the hairpin | (0, −60) | 80 | 40 m | 0.01 | 16.8 m |

No crowd stands on the Vittoriano's steps or in front of a church door.

### 4.3 Sightlines

| Where (circuit s) | What the player sees |
|---|---|
| The grid (s −26 to 0), facing 115° | The Colosseum fills the end of the 500 m avenue (bearing 127°, 517 m to its centre, about 20° wide). The Basilica of Maxentius's three vaults on the right at 240 m; the fora's columns below the avenue on both sides; the festival banners every 40 m. Behind: the Vittoriano's white colonnade (158 m, bearing 251°). |
| Gate lip (414) | The Colosseum's north face from end to end, 48 m tall, on the right; the apparato arch overhead; ahead the Ludus Magnus and the Esquiline's roofs; left, the Oppian loop's pines. |
| The carousel (690–1070) | The Colosseum on the right all the way round, across the piazza (63–142 m: the sweep's centre is east of the amphitheatre), with the Ludus Magnus's oval inside the curve; the Alban Hills dead ahead at s 740 (bearing 136°); then the Colosseum's south side 32–44 m away and the Arch of Constantine framed ahead at s 1200. |
| San Gregorio (1260–1520) | The aqueduct's arcade crossing the road ahead, its 26 m road arch dead centre; the Palatine's brick substructures on the right; the Celian's pines and the Baths of Caracalla to the left-front. |
| Chariot Straight (1630–2020), facing 298° | The Circus valley on the left with the obelisk; the Palatine palace ruins on the right; **St Peter's dome on the horizon 5–6° right of the road** (bearing 303–304°, 2.2–2.5 km), its top about 4° up, clearing the Janiculum's north end with 55 m to spare; Castel Sant'Angelo 17–21° right. |
| Forum Boarium (2020–2230) | Santa Maria in Cosmedin's bell tower on the left, the round temple on the right, then the Tiber opens on the left with Ponte Palatino, Ponte Rotto's lone arch and the Janiculum's pine-topped ridge beyond. |
| The quay (2263–2453) | The island ahead-left with its church and tower; Ponte Cestio beyond it; Ponte Fabricio's arches crossing ahead; the embankment wall towering on the right. |
| The climb (2459–2585) | The Theatre of Marcellus's arches 8 m to the right; then the tunnel's travertine portal in the Capitoline's tuff cliff. |
| Tunnel exit (2752) | Daylight, then the Vittoriano's white flank filling the right side of the frame, Palazzo Venezia's tower ahead-left. |

**Horizon in every direction** (from the Colosseum; the near city's palazzi and pines frame everything below about 2°):

| Bearing | What fills it |
|---|---|
| N (0°) | the Quirinal and the Pincio (30–34 m plateaus, 0.6–1.3 km) with generic domes and bell towers; Monte Mario's 105 m wooded ridge behind (2.3 km, NNW) |
| NE (45°) | the Esquiline plateau (26 m) with a generic basilica's bell tower and dome |
| E (90°) | the Esquiline's roofscape; the far ring painted as city |
| ESE (122°) | San Giovanni in Laterano's facade and its statue line (0.8 km) |
| SE (135–137°) | **the Alban Hills**: the backdrop ridge 17 km away, about 3° up and lilac in the haze, its foot hidden by the Campagna's 45 m swell 2–3 km out |
| S (175°) | the Baths of Caracalla's great walls (0.8 km), the Aventine's churches and pines |
| SSW (214°) | the Pyramid of Cestius (1.3 km), Testaccio's mound |
| W (250–270°) | the Palatine and the Capitoline close by; the Janiculum's 62 m ridge with its pines (1.2–1.4 km) |
| WNW (293–301°) | **St Peter's dome** (2.5 km) and Castel Sant'Angelo (1.7 km); the Vittoriano (0.6 km, 295°) |

### 4.4 The backdrop and the far landmarks

- **Backdrop** (`kind: 'ridge'`): the Alban Hills. `{ kind: 'ridge', x: 12000, z: 12500, height: 900, radius: 9000, profile: 1.3, haze: [0.9, 0.45], segments: [48, 96] }`: its centre at bearing 135–137° from the whole track, 16.4–17.1 km away, its crest about 3° up. The real hills (Monte Cavo, 949 m) stand 20–25 km from the centre; this keeps the city's 70 % squeeze. Its foot is hidden by the 45 m swell of the Campagna in `naturalHeight`, which peaks at 0.8–1.0° from the circuit.
  - **Rule (f)** (`scripts/sight.ts`, `out/sight.txt`: terrain along the bearing to the ridge's centre, out to the far plane). From the circuit's grid and finish the terrain peaks at 0.81° and the ridge's upper half starts at 1.45°: **clear**. Also clear from Via Labicana (0.90° against 1.50°) and the carousel's east end (0.96° against 1.51°). **Hidden** (a warning only) from the sprint's grid, down in the Circus valley (4.5°, its rim 30 m away), from the sprint's finish and from San Gregorio (3.0–3.4°, the Celian's flank 140–270 m away). Both of those face away from it or lie in the valley between the hills.
  - From the circuit's grid the ridge's centre sits behind the Colosseum; its southern part shows to the right of the amphitheatre.
- **St Peter's dome** is a fixed prop, not the backdrop: from 1.8–2.5 km it must sit at its true bearing from every part of the track. Its far LOD (a ribbed dome, lantern and drum on a block for the facade, about 1.5 k triangles) is always in range: the camera's far plane is 4.2 km.
- **About 12 far domes and bell towers** (generic shapes, not copies), merged into one mesh: north (−300, −900), (150, −1100); north-east (900, −600); east (1600, 300); south (−50, 1350); south-west (−700, 900) and (−900, 400); west on the Janiculum (−1180, 500) (a fountain front); plus San Giovanni, Castel Sant'Angelo and the Pyramid from 4.1.

### 4.5 Budget

| Item | Draws (Medium) | Triangles (LOD0) |
|---|---|---|
| Landmarks, merged in **three area groups** (Venezia–Fori–Capitoline; Colosseum–Palatine–Circus; Forum Boarium–Tiber) so each group is frustum-culled on its own, two materials each | 6 (the framework's two, ×3) | about 120 k in all, the Colosseum about 36 k (its 80 bays × 3 tiers as instanced bays merged); 60–80 k in view; each group's LOD1 at 25 % beyond 600 m |
| Far landmarks and domes | 2 | 8 k |
| Palazzo blocks (2 variants, instanced) | 4 | 20–40 k in view |
| Tiber (river and pool) | 2 | |
| Festival banners (`vexilla`) | 2 | 3 k |
| Ramps (3 kickers, instanced) and rings | 2 | 2 k |
| Tunnel tube and portals | 2 | 4 k |
| Backdrop | 1 | 4.6 k (96 × 24) |

Japan's frees about 14 draws by dropping billboards, quays and coast stand-ins; Rome drops the same and adds about 8 over Japan's landmark pair. If Medium goes over: drop the far domes to Low's list (−2), fold the banners into the landmark groups (−2), then scale the scenery distance down 10 %. **Low** drops the banners, café umbrellas, scooters and the far domes; it keeps every named landmark. Everything is procedural geometry and canvas atlases (the sampietrini, travertine, brick and banner cloth canvases: about 2 MB of textures in memory); nothing is downloaded.

### 4.6 Respect and originality

- **The Vittoriano** holds the Altare della Patria and the Tomb of the Unknown Soldier: no ramps, crowds, banners or crashes on or in front of its steps; the eternal flame and the guards are not modelled; the route passes its flank behind stone barriers.
- **Churches** (Aracoeli, Cosmedin, the island's church, San Giovanni, St Peter's): behind barriers or far away; nothing staged at their doors.
- **The old Ghetto** beside the Portico of Octavia: generic palazzi; the Great Synagogue is not modelled.
- **No emblems:** no Comune di Roma crest, no SPQR lettering on street furniture, no Vatican or state insignia; the banners and the gate's arch are plain cloth with a laurel motif. The palazzo on Piazza Venezia's east side is generic: no insurer's lion or name. Scooters and parked cars have no makes.
- **Original names:** Anello Imperiale, Via dei Trionfi, Volo del Colosseo, Tuffo sul Tevere, Salto della Spina, Arco Neroniano and the Traforo Capitolino are invented for the game from real place names.
- **Cultural heritage law:** Italy's Codice dei beni culturali (arts. 107–108) lets the state charge for commercial reproductions of its cultural property, and courts have applied it to images. Every monument here is a stylized procedural shape built from public-domain plans and proportions, not a scan or a photo. Flag this for the release check.

---

## 5. The first 30 seconds (the judge's first race)

`firstEvent: 'rome-oro'`, the circuit at golden hour (5.1), sun at compass 300° behind the grid.

| Time | What happens |
|---|---|
| Title shot | The car on the grid, the Colosseum at the end of the avenue beyond it, the low sun behind the camera lighting both (`title: { side: 1, lookUp: 0.08 }`). |
| 0:00 | Lights out on **Via dei Fori Imperiali**. The pack of six launches straight at the Colosseum; festival banners flick overhead every 40 m; the fora's columns slide by below the avenue on both sides. |
| 0:09 | 143 km/h past the Basilica of Maxentius's vaults on the right. The apparato arch grows at the avenue's end. |
| 0:14 | Off the kicker's lip at 103 km/h at the AI's pace (faster flat out): the wing unfolds. |
| 0:14–0:21.5 | **The Volo del Colosseo.** 210 m along the arcades at 7 m, 24 m from the wall, through ring A at 0:18. The crowd below cheers; on the left the rivals who didn't fly brake into the Oppian loop. |
| 0:21.5 | Clean landing on Via Labicana: boost. |
| 0:22–0:33 | **Giro del Colosseo**: the 380 m drift zone round the Colosseum's east end at 110–150 km/h, the boost bar filling while the arcades sweep past on the right and the Alban Hills swing into view. |
| 0:30 | Mid-drift, the Colosseum's broken south side ahead, the Arch of Constantine about to appear. |

What makes it land: the first frame is the most famous building in the world at the end of an avenue; the first action is the flight beside it; and the first drift keeps it in frame. Nothing in the first 30 s is filler.

**The sprint's first 30 s** (`rome-trionfo`, 5.1) for comparison: grid on the Circus's east end; 0:07 the whole pack flies R2 over the Chariot Straight beside the obelisk; 0:11 landing, the Palatine's ruins on the right; 0:15 the Forum Boarium's temples; 0:21 R3 off the Lungotevere, a 9.5 m descending flight with the Tiber beside the wing; 0:25 landing on the open quay; 0:27 under Ponte Fabricio; 0:32 into the tunnel. Busier, with less monument per second; better as the second event.

---

## 6. Proposals for the rest of the city (brief)

**Events** (5 per city; the races have 5 rivals; the sunset event's `deadline === sweep.to`). Sun azimuth: tod.ts puts the sun at `az = dayT·π + sunYaw` (x = cos, z = sin), so a sun at compass 300° at the hour `h` needs `sunYaw = π + π/6 − dayT(h)·π`.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | Sun | Rivals | Pace | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `rome-oro` | Oro sul Colosseo | circuit | rome-anello | 1 (2 if the career wants it longer) | 18.7 → 19.5 | `clear(0.2)` | compass 300° | 5 | 0.90 | 3,000 |
| 2 | `rome-trionfo` | Il Trionfo | sprint | rome-trionfi | 1 | 9.5 → 10.3 | `clear(0.1)` | default | 5 | 0.93 | 3,500 |
| 3 | `rome-sampietrini` | Sampietrini Bagnati | timeattack | rome-trionfi | 1 | 7.2 → 8.0 | after rain: wet 0.6 → 0.3, cloud 0.7 → 0.3 | default | 0 | – | 4,500 |
| 4 | `rome-carosello` | Carosello | drift | rome-anello | 2 | 21.0 → 22.0 | `clear(0.2)`, floodlit monuments | – | 0 | – | 5,000 |
| 5 | `rome-cupolone` | Tramonto sul Cupolone | sunset | rome-anello | 2 | 19.0 → deadline (solved) | `clear(0.15)` | solved with `sunToward` so the sun sits on St Peter's dome seen from the Chariot Straight on the last lap | 0 | – | 12,000 |

**Sky:** golden key: sun `#ffb35c`, horizon `#f2a66b`, haze `#e9c9a0`, zenith `#3e6fb0`; dusk `#d9708a` over `#2a2f66`; night lamps `#ffc27a`; `fogScale` 0.9 (dry summer air). **Audio places:** `piazza` (the Fori and Venezia: distant crowd, fountains, scooters), `ruins` (Colosseum, Palatine, Circus: cicadas and swifts), `river` (the quays: lapping water, gulls), with the tunnel's reverb on the tunnel span. **Radio** scopes end `_rome`, e.g. `respawn_rome`: "Back on the cobbles. Rome has waited longer than this."

---

## 7. Open items for the lead

1. **Tunnels** (3.4): `RouteDef.tunnels` with visual-only natural terrain over the span, or the open-cutting fallback with the Aracoeli moved.
2. **Danger stretches** (2.4): physics walls skipped in `'none'` zones, a `side` on barrier zones, and the player's respawn on a splash.
3. **Road surface zones** for the sampietrini texture (4.2), optional.
4. **The real check-world** should re-run rules (a)–(g) on the city's props: the checks here cover the landmarks, crowds, ramps and rings, not the scenery placement.
5. **Ponte Fabricio and the aqueduct** are landmarks that span the road: the arch rule (c) should treat their openings as arches (3.5 gives the numbers).

## Files

- `docs/cities/rome/LAYOUT.md`: this document.
- `scripts/romeRegion.ts` (land), `scripts/romeRoutes.ts` (routes, ramps, rings), `scripts/romeLandmarks.ts` (landmarks), `scripts/romeTrack.ts` (the game's `Track` on Rome's land).
- Checks: `check.ts` (stats, corners, grades, landmark clearances, tunnel cover, water, map), `ramps.ts`, `crowds.ts`, `sides.ts`, `runoff.ts`, `clock.ts`, `lap.ts` (the lap profile), `rulee.ts` (rule (e) and the rings), `sight.ts` (rule (f)), `near.ts`, `all.ts`, `sprobe.ts`, `dump.ts`, `tun.ts`, `neg.ts`, `probe.ts`, `stats.ts`, `current.ts`.
- Outputs in `out/`: `stats.md`, `check-rome-anello.txt`, `check-rome-trionfi.txt`, `ramps.txt`, `crowds.txt`, `sides-rome-anello.md`, `sides-rome-trionfi.md`, `sight.txt`, `rule-e.txt`, `lap-rome-anello.txt`, `dump-anello.txt`, `dump-trionfi.txt`, `map-rome-anello.png`, `map-rome-trionfi.png`.
