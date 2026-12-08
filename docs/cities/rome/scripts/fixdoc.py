import re, sys
P='/tmp/claude-0/s/739445758018/scratchpad/cities/rome/LAYOUT.md'
doc=open(P).read()
R=[]
def r(old,new): R.append((old,new))

r("runs dead straight at bearing 115° for 470 m and points at the Colosseum.","runs dead straight at bearing 115° for 500 m and points at the Colosseum.")
r("for 7 seconds the car flies 210 m along","for 5–7 seconds the car flies 210 m along")
r("Glowing ring A hangs at the midpoint, level with the amphitheatre's centre.","Glowing ring A hangs at the midpoint, abreast of the amphitheatre's centre.")
r("Ahead, Via Labicana and the lilac Alban Hills.","Ahead, Via Labicana; ahead-right, the lilac Alban Hills.")
r("  id: 'rome-anello', name: 'Anello Imperiale', area: 'Rome', city: 'rome', theme: 'city', closed: true,","  id: 'rome-anello', name: 'Anello Imperiale', area: 'Rome', city: 'rome', land: ROME_LAND, theme: 'fora', closed: true,")
r("  id: 'rome-trionfi', name: 'Via dei Trionfi', area: 'Rome', city: 'rome', theme: 'city', closed: false,","  id: 'rome-trionfi', name: 'Via dei Trionfi', area: 'Rome', city: 'rome', land: ROME_LAND, theme: 'circus', closed: false,")
r("  points: ANELLO_POINTS,\n}\n```\n","  points: ANELLO_POINTS,\n}\n```\n\nIn the framework `theme` is a free city tag (the scripts use the current engine's `'city'`) and `land` is the city's `Land` (3.2). Ramps, rings, set pieces, lamps and arches are in 2.4.\n")

# the lap table
i=doc.index("| s (m) | Stretch | Heading | Road y | Notes |"); j=doc.index("\n\n",doc.index("| 3000–3156 |",i))
LAP="""| s (m) | Stretch | Heading | Road y | Notes |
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
| 3000–3156 | Left (64°, r 48) past the Vittoriano's east wing (12.7 m right of the corridor, s 3076) onto the Fori line and the start line. | 179° → 115° | 15.5 → 14.5 | The Colosseum at the end of the avenue again. |"""
doc=doc[:i]+LAP+doc[j:]

r("**Wing gate: Volo del Colosseo** (both routes). Lip s 414 (524.8, 15.2, 285.4)... the glide's own lip point is (522.5, 16.4, 290.1) (`GLIDE.kickH` lifts it), landing s 680 (714.9, 15.5, 374.1).",
  "**Wing gate: Volo del Colosseo** (both routes). Kicker s 396–414 (sprint 1950–1968). The glide line runs from the lip (522.5, 16.4, 290.1), lifted by the kicker and on the right of the lane, to the landing at s 680 (714.9, 15.5, 374.1).")
r("| Speed at the lip | 101 km/h on the AI's profile; 103 km/h for a player from the grid (min 86 km/h) |",
  "| Speed at the lip | 101 km/h on the AI's speed profile, which brakes for the loop (103 km/h from a standing start at that pace; more flat out); the gate opens from 86 km/h |")
r("- **Finish** at s 3,030, at (440, 755) on Via di San Gregorio, 35 m after R1's landing:","- **Finish** at s 3,030, at (440, 754) on Via di San Gregorio, 34 m after R1's landing:")
r("- **Run-off** (250 m): south down Viale delle Terme di Caracalla, straight 60 m (+2 %), then a gentle 150 m left-hand bend (curvature −4 per km... the run-off's `curv` unit as in `routes.ts`), then 40 m straight, stopping at 170 m. It ends at (478.9, 1017.1), y 15.9, stone barriers. Its corridor stays **23.4 m** from the race road at its closest (run-off s 3,126 against the race start). The trestle closure at its end faces the Baths of Caracalla, 250 m beyond.",
  "- **Run-off** (250 m): south down Viale delle Terme di Caracalla, easing into a gentle left (curvature −4 per km, r 250 m) over 80 m, holding it for 70 m and straightening over the last 40 m, rising about 3.5 m; finishers stop 170 m past the line. It ends at (478.9, 1017.1), y 15.9, with stone barriers. Its corridor stays **23.4 m** from the rest of the road at its closest (run-off s 3,126, beside the sprint road's first metres behind the grid). The trestle closure at its end faces the Baths of Caracalla, about 140 m ahead.")
r("- **Set-piece order in the sprint:** R2 at 0:07, R3 at 0:21, tunnel at 0:31, Piazza Venezia at 0:41, the Colosseum glide at about 1:05, R1 and the finish at about 1:32.",
  "- **Set-piece order in the sprint** (from a standing start at the AI's pace, 2.6): R2 at 0:07, R3 at 0:21, the tunnel at 0:32, Piazza Venezia at 0:41, the Colosseum glide at 1:02, R1 at about 1:30 and the finish at about 1:34.")
r("- **R2** is on the Chariot Straight, its glide 26–28 m from the obelisk and spina (rule (e)).",
  "- **R2** is on the Chariot Straight; its glide tube passes 26.4 m from the spina and 28.4 m from the obelisk (31.0 and 33.0 m from the line; rule (e) asks 20 m of the 32 m obelisk).")
r("The water is 5–6 m off the left edge under the flight with no barrier:","The water is 6.5–8.5 m beyond the road's left edge under the flight, with no barrier on that side:")
r("| the gate's glide, level with the Colosseum's centre, 18.5 m from its wall |","| the gate's glide, abreast of the Colosseum's centre: 25.0 m from its wall (19.5 m from the ring's rim) |")
r("circuit s 60–380 (sprint 1663–1983)","circuit s 60–380 (sprint 1613–1933)")
r("**Dressed spans:** none (no bridge carries the road).", """**The route data as literals** (ring and set-piece values from `out/ramps.txt`; a ramp's `s` is its lip):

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

**Dressed spans:** none (no bridge carries the road).""")
r("the Oppian loop (r 30.9–34.9, 78–85 km/h), the Arch of Constantine (31.5, 72 km/h), Porta Capena (26.9–28.0, 68–70 km/h), the tunnel's left (34.6, 83 km/h), the hairpin (19.5, 58 km/h) and its exit (28.4, 68 km/h).",
  "the Oppian loop (r 30.9–34.9, 78–85 km/h), the Arch of Constantine (31.5, 72 km/h), Porta Capena (26.9–28.0, 68–70 km/h), the turn onto the Lungotevere (40.8, 75 km/h), the turn into the tunnel's cutting (31.2, 86 km/h), the tunnel's left (34.6, 83 km/h), the hairpin (19.5, 58 km/h) and its exit (28.4, 68 km/h).")

# the clock section
i=doc.index("`scripts/clock.ts`: a = 6(1 − v/80)"); j=doc.index("\n\n---",i)
CLOCK="""`scripts/clock.ts`: a standing start with a = 6(1 − v/80) m/s², capped by the route's speed profile (the AI's target speeds, so it brakes where the AI brakes). It drives the road. A ramp flight is as long as the road under it (R1, R2, R3), so it costs the same time. The gate's 210 m flight replaces 266 m of the Oppian loop and saves about 4.2 s: the clock reaches s 680 at 25.7 s on the road, and at 21.5 s through the air at the lip speed.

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
| finish (s 3030) | 98.4 s | 94.2 s | 156 km/h |"""
doc=doc[:i]+CLOCK+doc[j:]

# the pasted height code: the file as it is now
i=doc.index("```ts\n// Roma, the Eternal City"); j=doc.index("\n```",i+6)
doc=doc[:i]+"```ts\n"+open('/tmp/claude-0/s/739445758018/scratchpad/cities/rome/scripts/romeRegion.ts').read().rstrip('\n')+doc[j:]

r("**Checked:** ground below y 0 outside the water: 3 of 54,467 map samples (all on the Isola Tiberina's submerged shore ring, under the river's water surface). Road heights 2.6–16.3. The Alban Hills lump (230 m at 4.7 km) sits inside the 4.2 km far terrain ring as the front range under the backdrop (3.4).",
  "**Checked:** ground below y 0 outside the water: 0 of 1,442,401 samples (a 5 m grid over 6 × 6 km, `scripts/neg.ts`). `inRiver` follows the ground, so the island's shelving shore counts as water and `waterAt` never puts a tree on a submerged spot. Road heights 2.6–16.3. The only far relief to the south-east is a 45 m swell of the Campagna 2–3 km out, the front range that hides the foot of the Alban Hills backdrop (4.4). The hills themselves are not terrain: an earlier draft's 230 m terrain lump there rose past the far plane and hid the whole backdrop.")
r("- **Where the road meets it:** the rampa down from the Lungotevere starts at Ponte Palatino's head (s 2230); the road runs on the east quay from s 2263 to about 2453, with its left edge 5–6 m from the water at s 2300–2390 and 6–14 m at s 2390–2440, then climbs away through Ponte Fabricio's underpass.",
  "- **Where the road meets it:** the rampa down from the Lungotevere starts at Ponte Palatino's head (s 2230). The road runs down onto the east quay and along it to Ponte Fabricio (s 2453), then climbs away through the bridge's underpass. The water is 6.5–8.5 m beyond the road's left edge from s 2281 to 2401 (4–6 m beyond the shoulder), 11.5 m at s 2431 and 23 m at s 2461 (`check.ts`).")
r("| Line | a gentle right as it enters, then a left at s 2619 (r 34.6, 83 km/h), so the exit is hidden until the bend; then straight north (8°) to the portal |",
  "| Line | a right (r 31, s 2569) lines the road up in the cutting before the south portal; inside, a 61° left (r 34.6 at s 2619, 83 km/h) hides the exit until the bend; then straight north, with a gentle right (r 105) at the north portal |")
r("| arches 30 m tall; the **road arch spans 26 m** (25.6 m square to the road), soffit crown at y 32 | **17.5 m** over the road; the soffit is 15.5 m up over the road's edges and 13.1 m at the wall line |",
  "| arches 30 m tall; the **road arch spans 26 m** (25.6 m square to the road): a round arch of radius 12.8 m springing 4.7 m above the road, crown at y 32 | **17.5 m** over the road's centre, 15.7 m over its edges, 13.3 m at the wall line |")
r("and at least 13.1 m above the road over the corridor (6.5 m needed)","and at least 13.3 m above the road at the wall line (6.5 m needed)")
r("and its soffit clears the road by 6.8 m (6.5 m needed).","and its soffit clears the road by 6.9 m (6.8 m on the sprint; 6.5 m needed).")
r("| Ponte Fabricio | (−203, 380) | 100 × 12 m, 15 m | 2453 | over | 6.8 m headroom | |","| Ponte Fabricio | (−203, 380) | 100 × 12 m, 15 m | 2453 | over | 6.9 m headroom (sprint 6.8) | |")
r("(closest: the Colosseum 24.0 m, Ponte Fabricio 24.1 m from R3's line, the obelisk 33.0 m);",
  "(closest: the Colosseum 24.0 m from the gate's line, the obelisk 33.0 m from R2's, Ponte Rotto 37.5 m from R3's; the aqueduct and Ponte Fabricio span the road and are checked as arches, 3.5; `out/rule-e.txt`);")
r("The Colosseum fills the end of the 470 m avenue","The Colosseum fills the end of the 500 m avenue")
r("Castel Sant'Angelo 17–20° right","Castel Sant'Angelo 17–21° right")
r("| The carousel (690–1070) | The Colosseum on the right all the way round, 31–45 m from the road; the Alban Hills ahead as the road turns south (bearing 136°); then the Arch of Constantine framed ahead at s 1200. |",
  "| The carousel (690–1070) | The Colosseum on the right all the way round, across the piazza (63–142 m: the sweep's centre is east of the amphitheatre), with the Ludus Magnus's oval inside the curve; the Alban Hills dead ahead at s 740 (bearing 136°); then the Colosseum's south side 32–44 m away and the Arch of Constantine framed ahead at s 1200. |")
r("| SE (135–137°) | **the Alban Hills**: the backdrop ridge, lilac in the haze, over the 230 m front range at 4.7 km |",
  "| SE (135–137°) | **the Alban Hills**: the backdrop ridge 17 km away, about 3° up and lilac in the haze, its foot hidden by the Campagna's 45 m swell 2–3 km out |")
r("- **Backdrop** (`kind: 'ridge'`): the Alban Hills. `{ x: 12000, z: 12500, height: 900, radius: 9000, profile: 1.3, haze: [0.9, 0.45], segments: [48, 96] }`, at bearing 135–137° from the whole track, 16.5–17 km, about 3° up. Its foot is hidden by the 230 m front range in `naturalHeight` and by the city. It is seen on Via Labicana, the carousel's east end, San Gregorio and the run-off; from the grid the Colosseum hides it.",
  """- **Backdrop** (`kind: 'ridge'`): the Alban Hills. `{ kind: 'ridge', x: 12000, z: 12500, height: 900, radius: 9000, profile: 1.3, haze: [0.9, 0.45], segments: [48, 96] }`: its centre at bearing 135–137° from the whole track, 16.4–17.1 km away, its crest about 3° up. The real hills (Monte Cavo, 949 m) stand 20–25 km from the centre; this keeps the city's 70 % squeeze. Its foot is hidden by the 45 m swell of the Campagna in `naturalHeight`, which peaks at 0.8–1.0° from the circuit.
  - **Rule (f)** (`scripts/sight.ts`, `out/sight.txt`: terrain along the bearing to the ridge's centre, out to the far plane). From the circuit's grid and finish the terrain peaks at 0.81° and the ridge's upper half starts at 1.45°: **clear**. Also clear from Via Labicana (0.90° against 1.50°) and the carousel's east end (0.96° against 1.51°). **Hidden** (a warning only) from the sprint's grid, down in the Circus valley (4.5°, its rim 30 m away), from the sprint's finish and from San Gregorio (3.0–3.4°, the Celian's flank 140–270 m away). Both of those face away from it or lie in the valley between the hills.
  - From the circuit's grid the ridge's centre sits behind the Colosseum; its southern part shows to the right of the amphitheatre.""")
r("| 0:13.7 | The kicker: the wing unfolds at 103 km/h. |","| 0:14 | Off the kicker's lip at 103 km/h at the AI's pace (faster flat out): the wing unfolds. |")
r("| 0:22–0:37 | **Giro del Colosseo**:","| 0:22–0:33 | **Giro del Colosseo**:")
r("0:26 landing on the open quay; 0:27 under Ponte Fabricio; 0:31 into the tunnel.","0:25 landing on the open quay; 0:27 under Ponte Fabricio; 0:32 into the tunnel.")
r("needs `sunYaw = π + 0.52 − dayT(h)·π`.","needs `sunYaw = π + π/6 − dayT(h)·π`.")
r("`clock.ts`, `all.ts`, `sprobe.ts`,","`clock.ts`, `lap.ts` (the lap profile), `rulee.ts` (rule (e) and the rings), `sight.ts` (rule (f)), `near.ts`, `all.ts`, `sprobe.ts`,")
r("`sides-rome-anello.md`, `sides-rome-trionfi.md`, `map-rome-anello.png`, `map-rome-trionfi.png`.","`sides-rome-anello.md`, `sides-rome-trionfi.md`, `sight.txt`, `rule-e.txt`, `lap-rome-anello.txt`, `dump-anello.txt`, `dump-trionfi.txt`, `map-rome-anello.png`, `map-rome-trionfi.png`.")

bad=[]
for old,new in R:
    c=doc.count(old)
    if c!=1: bad.append((c,old[:90])); continue
    doc=doc.replace(old,new)
if bad:
    for c,o in bad: print('MATCH',c,':',o)
    sys.exit(1)
open(P,'w').write(doc)
print('applied',len(R),'replacements plus 3 block rewrites; length',len(doc))
