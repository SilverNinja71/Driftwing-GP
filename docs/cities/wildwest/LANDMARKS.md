# Sundown Mesas (the Wild West city): landmarks and architecture

This file is the building kit for Sundown Mesas and its town, Goldspur. It covers every landmark, building type and prop the city needs to read at once as the Wild West. For each one it gives:
- a recipe from primitives;
- atlas cells;
- detail levels;
- draw-call and triangle costs;
- placement rules;
- an IP note.

Coordinates, names and route stations follow `LAYOUT.md`. Where this file changes LAYOUT, section 1 says so, with the reason and the numbers.

**Prototypes.** Every hero recipe below was built and measured. Nothing is an estimate unless marked as one. The files:
- `docs/cities/wildwest/lm/kit.ts`: the builders, in plain three.js. Each part has a flat colour, and the game maps each colour to an atlas cell.
- `lm/geo.ts`: the primitive helpers.
- `lm/count.ts`: triangle counts per model and LOD, written to `lm/out/counts.txt`.
- `lm/render.ts` and `lm/shot.cjs`: an 18-view contact sheet, rendered in muted headless Chromium with swiftshader. The current sheet is `docs/cities/wildwest/landmarks-sheet.png`.
- `lm/clear.ts`, `lm/corridor.ts` and `lm/gatecheck.ts`: corridor clearances, measured on the real `Track` from `scripts/wwRoutes.ts`.
- `lm/probe.ts` and `lm/probez.ts`: ground profiles from `naturalHeight`.
- `lm/archcheck.ts`, `lm/legcheck2.ts` and `lm/undercheck2.ts`: the arch's legs, clear span and underside, at P4's position.
- `lm/suncheck.ts`: the sun in the arch's opening, seen from the lip and from Ring A.
- `lm/trusscheck.ts`: the Narrows truss. `lm/setcheck.ts`: the tunnel set. `lm/bentcount.ts`: the Sundown Trestle's bents.

Run any of them from `lm/` with `node_modules/.bin/tsx <file>`; `lm/node_modules` links to the game's packages. To re-render, run `node_modules/.bin/esbuild render.ts --bundle --format=esm --outfile=out/render.js`, then `node shot.cjs`.

**Conventions**
- Units are metres, with y up. Bearings are as in LAYOUT.
- Each builder has its own local frame, stated with it. Ground, or the rail top, is at y = 0.
- "Tris" means triangles as drawn: non-indexed, with hidden bottom faces dropped.
- LOD0 is near, LOD1 far, and LOD2 very far (only the arch and the saguaros have one).
- Medium figures use the Medium preset: scenery 0.75 / 650 m, shadows 2048 / 60 m.
- The corridor is the road plus its shoulders: ±9.1 m on plain road and wider at bends (measured per station below). The wall line is the corridor plus 0.4 m.

---

## 0. What makes it read as the Wild West (in priority order)

1. **Silhouettes against a low sun.**
   - A natural sandstone arch over the road, with the sun inside its opening.
   - Saguaros with J-shaped arms.
   - A timber water tower with the town's name on its tank.
   - A 4-4-0 with a balloon stack crossing a spindly timber trestle above a gorge.

   One frame from the lip holds the trestle, the train, the arch, a saguaro and the sun. That frame is the city's postcard.
2. **Main Street.**
   - False fronts of different heights and outlines: shouldered, stepped, flat, and a bank's parapet.
   - Boardwalks under porch roofs on posts, and a saloon balcony and hotel galleries with people on them.
   - Horses at hitch rails and bunting across the street.
   - The water tower closing the view.
3. **The railway.** A timber trestle over the road, a depot with a semaphore, an idling engine in steam, telegraph poles marching along the line, and a water stop at the finish.
4. **The mine.** A timber headframe with its sheave wheel, a mill whose tin roofs step down the hill, ore buckets crossing the road on a cable, a timbered tunnel portal, and ore carts on rails.
5. **The land.** Strata in bands (cream, vermilion, salmon caprock), mesas, the gorge and the river. The terrain owner paints these; the arch and the Cut use the same bands.
6. **Things that move.** Tumbleweeds, dust devils, steam, the windmill's wheel, ore buckets and the train's rods.
7. **Colour discipline.**
   - Buildings: weathered timber, oxblood, cream, sage, ochre, rust and grey tin.
   - The train: bottle green, red and brass.
   - The rock: the strata palette.

   Everything is sun-bleached and dusty, and nothing is saturated except the sky and the sunset. The only lettering is GOLDSPUR.

**Budget headline** (Medium, from the measured prototypes plus the estimated production extras in section 14):
- The city's architecture costs **7–11 draw calls plus 1–3 shadow copies, and 22–53k triangles in the worst views**.
- LAYOUT allows about 18 draws (5 shadow) and 70–100k triangles for these items plus steam, dust devils, cliff skirts, the horizon ring and the river.

---

## 1. Proposed changes to LAYOUT (each needs the layout owner's OK)

| # | Change | Why (measured) |
|---|---|---|
| **P1** | **The Sundown Trestle runs rim to rim, x −1596 to −1708 (112 m), not −1572 to −1742.** In `RAILWAY`: keep −1572 as `grade` (or `notch`), add a `trestle` point at −1596, and add a `grade` point at −1708. Its centre becomes (−1652, −510), half size 56 × 4. | Along z −510 the ground at x −1576 to −1592 is 156.0–156.2 m, **5.5–5.7 m above the rail top** (150.5). Under the `trestle` kind the ground stays natural, so the deck would run into a hump. The east rim is at −1596 (149.7 m), and the gorge drops to 129.5 m by −1600. The west rim is at −1708 (150.0 m), and the ground stays at 149.8–150.0 m beyond it (`probe.ts`). The rail positions along the line become 1,766–1,878 m (LAYOUT G). Nothing else moves: the train beats keep their s values, and the trestle stays 41 m from the glide line. |
| **P2** | **Move the depot from (92, −212) to (92, −222.5).** The body is 30 × 8 m, from z −226.5 to −218.5. The platform is 100 × 4.6 m, 0.9 m high, at x 42–142, with its edge at z −231.1. | At x 92 the track's centre is at z −232.65. At LAYOUT's spot the depot's track-side wall is 14.6 m from the rails, so the platform would have to be 13 m deep. Moved, the platform's edge is 1.55 m from the rails' centre, which suits a 2.6 m narrow-gauge car. It stays at least 82.5 m from both routes' corridors (`clear.ts`). |
| **P3** | **Fix three set-piece camera spots.** <br>• s 870 `low`: (−626, 117.6, −280), not (−600, 115, −290). <br>• s 2,080 alternative `low`: (−1640, 80.0, −580), not (−1628, 80.5, −580). <br>• s 215 `crane`: (16, 142, −214), not (8, 141, −221). | • LAYOUT's s 870 spot is inside the corridor and 0.4 m below the road (115.4). The new one stands 1.4 m over the wash floor (116.2), 10.4 m outside the corridor, and still sees the field pass under the train. <br>• LAYOUT's s 2,080 spot is 1.4 m underground: the river bank there is 81.9. The new spot is over the water (ground 75.6, water 78). <br>• LAYOUT's s 215 spot is on the water tower's own axis, 0.5 m above its finial (the tower tops out at 140.5 m). The new spot is 10.6 m south-east of the axis, clear of the tank, and 1.5 m above the finial's top, looking down on Depot Corner. |
| **P4** | **Move the Sundown Arch 2.5 m north, to (−1862, −562.5), and give its footprint as built: half 12 × 34 m at the ground** (x along the road, z across), with the talus out to ±38 in z. It rises 42.4–43.2 m above the road (the north shoulder is the high point). LAYOUT gives (−1862, −560) and half 8 × 30. | • **The sun** (3.2° up, bearing 271.4°; `suncheck.ts`). At LAYOUT's spot, the lip sees it 1.35° north of the opening's middle, so its disc touches the north leg for any car more than 2.9 m right of the centre line. Moved, it is 0.88° north of the middle from the lip, and the disc stays whole for cars up to 5.4 m right of the centre line; from Ring A it is 0.19° south of the middle. <br>• **The legs** flare over their bottom 9 m (section 2.1). At road level they run from z −595.3 to −579.5 (north) and −545.4 to −532.1 (south), against LAYOUT's −590 to −577 and −543 to −530. Up to 6.5 m above the road, their inner faces are 19.4 m (north) and 14.5 m (south) from the road's centre line: 9.9 m and 5.0 m beyond the wall line (rule: ≥ 2.5; `legcheck2.ts`). <br>• **The underside** is at least 27.8 m over the corridor (27.0 m over the wall line) and 34 m at the apex (`undercheck2.ts`). |
| **P5** | **Narrows Bridge: put the truss planes at ±12.0 m and make it 10 m tall** (LAYOUT says 9 m). Its footprint becomes half 34 × 12.3 m (LAYOUT: 40 × 6). Planks run between the barrier and the truss. **Hold the corridor at ±9.1 m over the span** (s 2,226–2,296), moving the corner widening onto the approaches. | Measured corridor: ±10.2 at s 2,226, ±9.1–9.25 mid-span, ±9.8 at s 2,296 (`corridor.ts`). <br>• At ±10 m, as prototyped, the diagonals stand 0.5 m behind the barrier, where the chase camera swings out in a drift. <br>• At ±12.0 m they stand 2.5 m beyond the wall line: the arch rule's margin, as everywhere else. <br>• The portal strut's underside is 8.2 m above the deck, and the knee braces start at 6.8 m, at the planes, outside the corridor (`trusscheck.ts`). <br>• If the corridor can't stay at ±9.1 on the span, the planes must go to ±13.1. |
| **P6** | **Raise the small false fronts from 6 to 7.5 m:** assay, sheriff, barber, telegraph and blacksmith. **Build the livery as a 12 m central gable at 35° between two 5 m lean-to sheds** (ridge 9.8 m; LAYOUT says 9 m). Heights stay under 10 m, so no new rule applies. | • From the grid (`landmarks-sheet.png`, view 1), the 6 m fronts on 4.4 m single storeys sit below the neighbours' balcony roofs. Facade to facade the street is 34.4 m, so at 6 m its height-to-width ratio drops to 0.17 and it reads as a field. At 7.5 m the skyline steps 11 / 7.5 / 10 / 9.8 / 7.5 down the west side, and the gaps close. <br>• The prototype's livery is one 35° gable across its whole 22 m frontage, which rises to 13.4 m and dwarfs the saloon. The central gable keeps the barn's outline at 9.8 m. |
| **P7** | **Add an adit and an ore-cart track in the mine yard.** A timbered adit (a 3 × 3 m opening) at about (−1219, −604) in the Reef's cliff foot (ground 160.2 m), facing east. 0.6 m-gauge rails run from it to the headframe's ore bin (57 m) and to the mill's top step (about 80 m), with 3–4 ore carts and one tipped at the tailings. | The brief asks for "a gold mine with a tunnel and rail carts". Last Chance Tunnel is a road tunnel, not a mine tunnel. The adit is 26.6 m from the sprint's corridor (`clear.ts`) and only 1.7 m above the road, so it is in plain view as the car leaves the yard for the portal. |
| **P8** | **Optional: generic trade words on the sign boards**: SALOON, HOTEL, BANK, GENERAL STORE, LIVERY, BLACKSMITH, ASSAY OFFICE, BARBER. LAYOUT 9 allows only GOLDSPUR. | Pictograms stay the default (section 3.4). Generic words help a first-time viewer at 100 km/h and carry no IP risk; they're the owner's call. |
| **P9** | **Optional: `gantry.dress: 'timber'`** (needs a new framework field). It draws the start gantry as a timber ranch frame in the gantry's colours. | Without the field, only the colours change (section 12). |
| **P10** | **Two check-world exemptions:** <br>• **tunnel lining**: sets and lanterns inside a `tunnels` span stand just behind the bore's collision wall, which is on the wall line (LAYOUT 6.1). The sets' faces are 0.25 m behind it (section 5.5); <br>• **guard rails**: the timber rails of `barrierZones` with a `side` are barriers, not props. | Otherwise the corridor rule (props 4 m out) flags every set. |
| **P11** | **Change the street behind the grid** (LAYOUT 6.11: boardwalks on both sides from z 76 to 110): <br>• **west:** the boardwalk carries on to z 110, but only 2.4 m wide (x −14.7 to −17.1) from z 56 to 80; a gable-front feed barn (12 × 14 m) at z 60–74; a small house with a porch at z 82–98; <br>• **east:** the boardwalk stops at z 72; a small flat false front at z 60–72. <br>South of z 72 the east side stays open, with a corral fence 4 m clear of the circuit. | The Goldspur Loop drives through here, from (15, 110) to (0, 74), corridor ±9.9–10.1. Measured from its corridor (`clear.ts`; the sprint's is farther everywhere): <br>• west boardwalk: at full width its edge (x −14.1) would come within 3.6 m at z 72 (rule: ≥ 4); narrowed, it keeps 4.2 m; <br>• feed barn front (x −17.2): ≥ 6.6 m; house: porch posts (x −14.8) ≥ 5.6 m, front wall ≥ 7.9 m; <br>• east boardwalk: 4.4 m at z 72, but 3.8 m at z 76, and the circuit's corridor reaches x 17 by about z 95, so LAYOUT's east boardwalk can't continue; <br>• east false front (x 17.2): ≥ 7.5 m. <br>These buildings frame the title shot looking south toward the church. |
| **P12** | **Use one 2048 × 1024 atlas (RGBA), not two.** It holds about 14 large 256 px cells (the 11 wall finishes and the 3 main timbers) and about 65 small 128 px cells. Alpha is the glow mask on opaque cells and the coverage on cut-out cells (section 11). | One material serves all the architecture, so every zone mesh is one opaque draw (plus one cut-out draw where it has any). GPU memory is 11.2 MB with mips, against 7.0 MB for LAYOUT's 1024² facade atlas and 512² timber-and-rock atlas: 4.2 MB more, for 1.6 times the texels. Canvas time is about the same (30–60 ms). |
| **P13** | **Merge the architecture into 13 zone meshes (section 14), not LAYOUT 8's two city-wide kits. Merge, don't instance, the trestle's bents, Boot Hill's crosses and the tunnel's sets.** | • LAYOUT 8 merges the town into one kit (3 draws: opaque, cut-outs and night windows) and the landmarks into another (2 draws). Merged per zone instead, the night windows need no draw of their own (their glow mask is in the atlas, P12), each zone is frustum-culled and switches LOD by distance, and only 2–4 zones are drawn at a time, for about the same number of draws (section 14). <br>• Instancing only pays for identical copies. The bents vary from 11 to 75 m, the crosses lean and the sets follow the bore's width, and merged copies cost no extra draws. |

R4 stays off, as LAYOUT already says. The ore tramway crosses the road at s 1,690, inside R4's flight span plus 40 m. Everything else in LAYOUT's tables stands as written: centres, heights, names and clearances.

---

## 2. Hero landmarks

### 2.1 Sundown Arch (hero 1, the postcard)

**Where:** (−1862, −562.5), 2.5 m north of LAYOUT's spot (P4); road 149.7 m, sprint s 2,554. The road's centre line runs along z −559.9. From the road up to 6.5 m, the legs' inner faces are 19.4 m (north) and 14.5 m (south) from it.

**Seen from:**
- the lip, 306 m away, with the sun in the opening;
- the whole glide, and the landing straight;
- the west-rim spectators;
- the set-piece camera at s 2,556, looking back east.

**Silhouette.**
- The opening is a tall, slightly pointed parabola, 34 m wide at the road and 34 m high, with its apex 1 m north of the arch's centre.
- The outer line is deliberately unequal: a heavy north shoulder rises to 43.2 m, and the south leg is slimmer and straighter (42.4 m).
- The span thins to 12.6–13.6 m (along the road) at the crown. The legs thicken to 16–17 m above their flared feet, which are about 23 m long at the road.
- The opening is about as tall as it is wide, and the lintel is 8–10 m thick. That is a sturdy, weathered fin, not a delicate ribbon.

**Recipe** (`sundownArch(lod)`; local frame: x along the road, z across with −z to the north, y up from the road):
1. **Two outlines in the arch's plane.** These are centripetal Catmull-Rom curves through 20 outer points and 19 inner points (the lists in `kit.ts`). Both run 7 m below the road into the bench, and they are paired by arc length (u from 0 to 1).
2. **A sweep.** At each u there is a ring of 22 points: a superellipse (exponent 0.6 across the arch, 0.7 along the road) spanning the inner curve to the outer curve, and ±W(u) along the road, where W(u) = 8.0 − 1.7·sin(πu), plus 0.5 on the north half, the heavier shoulder. Segments: 72 × 22 at LOD0, 36 × 12 at LOD1, 18 × 8 at LOD2.
3. **Feet.** The bottom 9 m of each leg flares by up to 40 %, by 1 + 0.4·(1 − h/9)². The flare goes **outward and along the road only**, so the inner faces keep the 34 m span.
4. **Weathering.**
   - fbm noise: 4 octaves, 0.9 m, at frequency 0.09.
   - Bedding: soft layers recessed 0.45 m on a 3.4 m period, as 0.45·(½ + ½·sin(2π·y/3.4))⁴.
   - A 0.6 m notch at the 170 m contact.
   - A 0.18 m detail octave at LOD0.

   The legs' inner faces are never pushed toward the road below 20 m.
5. **Talus.** Eight flat-topped, angular blocks at the feet: dodecahedra 2.8–6.4 m across, squashed to 1.6–3.2 m tall, partly sunk and turned at random. LOD1 keeps 4, and LOD2 none. They all stand beyond the wall line.

**Materials and colours.** Cells are chosen by world height, as the strata (LAYOUT 3.2):
- R11 cream `#e9c89a` below 170 m: the legs' lower 20 m;
- R12 vermilion `#c4552d` from 170 to 200 m: the span;
- R13 salmon `#de8c63` on the caprock lip's top faces above 190 m;
- R15 desert varnish `#8a5a3e`, only on the faces that look along the road, east and west (|normal.x| > 0.55), between 160 and 182 m, in streaks.

In production the bedding and varnish come from the cells: R11–R13 are drawn with horizontal bedding lines on a 3.4 m period, and R15 with vertical streaks. They are mapped by world position (u from x or z, v from world y), using the in-cell tiling in section 11.

**Light.** Its best angle is the sun 2–4° up, behind it: a dark rim on the arch, the opening glowing, the inner faces catching bounce light from the bench. In the afternoon (view 7 on the sheet) the strata read clearly.

**The sun in the opening** (`suncheck.ts`: the sun 3.2° up at a bearing of 271.4°, against the opening's outline at the height where the sun meets it). The opening spans ±2.2° in bearing from the lip and ±3.3° from Ring A.
- From the lip (306 m, eye about 160 m), the sun meets the arch 27.4 m above its road, 0.88° north of the opening's middle: 1.28° from the north leg and 3.04° from the south leg. Its 0.53° disc stays whole for every car up to 5.4 m right (north) of the centre line, and for every car left of it.
- From Ring A (−1650, 164.3, −556.8), 212 m away, it is 0.19° south of the middle, with 3.47° and 3.10° to spare.
- At LAYOUT's spot the lip saw it 1.35° north of the middle, and the disc touched the north leg for cars more than 2.9 m right of the centre line. That is why P4 moves the arch.

**Cost:**

| LOD | Tris | Range on Medium |
|---|---|---|
| LOD0 | 3,456 | within 350 m, so the lip, 306 m away, sees it |
| LOD1 | 1,008 | to 900 m |
| LOD2 | 288 | beyond 900 m (from the flats) |

It is part of the West-bench zone mesh: 1 opaque draw, plus 1 shadow when within the shadow range.

**Placement and check-world:**
- Inner faces 9.9 m (north) and 5.0 m (south) beyond the wall line (rule: ≥ 2.5).
- Underside at least 27.8 m over the corridor (27.0 m over the wall line, both at the south edge) and 34 m at the apex (rule: ≥ 6.5 m).
- 65 m beyond the end of the Sundown Leap's glide line, which lands at x −1785 (rule for landmarks over 10 m: ≥ 20 m).
- No ramp flight within 40 m.
- The west-rim spectators (−1805, −590) stand 45 m east of its north foot.

**IP:** it copies no real arch. The outline was drawn from scratch: an opening as tall as it is wide, a heavy north shoulder and a straighter south leg, spanning a road between two rims. It is not traced from a photograph of Delicate Arch, Landscape Arch or any other named formation. Its strata use the city's own palette.

### 2.2 The Sundown Trestle (hero 2)

**Where:** along z −510, from x −1596 to −1708 (P1), rail top 150.5 m, over the river bed (75.5 m). The Sundown Mail crosses it during the leap, 41 m from the glide line at its closest.

**Recipe** (`trestle(x0, x1, rail, ground, lod, 5)` and `trestleBent(h, lod)`):
- **Bents** every 5 m: 22 of them, from 20.2 m (the west end) and 10.8 m (the east end) to 74.7 m at the river (cap 149.2 m, footing 1 m into the bed; `bentcount.ts`). The deck's ends rest on dry-stone abutments on the rims.
- **Each bent** has:
  - a cap, 0.4 × 0.4 m;
  - two battered outer posts at 1 in 6 (half spacing 1.6 m at the cap, so 13.9 m at the foot of the tallest: a 29 m base with the sill);
  - two plumb inner posts at ±0.55 m;
  - a sash every 8 m storey, and X-braces on both faces of every storey;
  - a sill on a stone footing.
- **Longitudinal struts** between neighbouring bents, along both outer post lines, every 8 m of depth.
- **The deck:**
  - four stringers, 0.28 × 0.55 m;
  - a tie slab, 2.6 × 0.18 m (tie cell);
  - guard timbers at ±1.25 m;
  - two rails at ±0.46 m (3 ft gauge).

**Materials:** R1 weathered timber `#6e5039` for the posts and braces, R2 bleached timber `#7d6b58` for the sashes and caps, R4 ties on ballast for the deck top, R5 iron for the rails, and R16 stone for the footings.

**Cost.**
- **Merged, not instanced** (P13). The bents vary from 11 to 75 m, and stretching one instanced bent would distort its batter.
- All 22 bents plus the deck are **one mesh per LOD: 1 draw plus 1 shadow**, the same draw count LAYOUT's instanced plan had:
  - LOD0: 7,204 tris, with every strut and every X-brace;
  - LOD1: 4,020 tris, with X-braces only in the top 40 m and no struts.
- LOD0 is used within LAYOUT 8's distances: 150 / 400 / 600 / 800 m.

**Look.** The lace is the beauty, so keep it as real geometry: no cut-out cards. From the river camera (P3) and from the glide, its shadow lines on the far wall matter more than any texture.

**Clearance:** 41 m from the glide line (LAYOUT; rule for landmarks over 10 m: ≥ 20 m), and outside every corridor.

**IP:** a generic 19th-century framed timber trestle, a type built across the American West. It is not modelled on any surviving bridge.

### 2.3 The Sundown Mail and the idling engine (hero 3)

**The train** is about 58 m long, rail top at y = 0: loco 9.5 m, tender 5.4 m, two coaches of 15.5 m, a caboose of 10 m, and couplers.

**Locomotive** (`loco(lod)`): a narrow-gauge 4-4-0, facing +x.
- **Running gear:**
  - frame and running boards (black);
  - two pairs of driving wheels, r 0.56 m (1.12 m), at x ±0.9: spoked and red at LOD0, discs at LOD1 (counterweights are a production addition);
  - pilot-truck wheels, r 0.33 m, at x 3.5 and 4.4;
  - iron side rods.
- **Boiler and smokebox:**
  - boiler r 0.64 × 4.6 m, bottle green, with four brass bands;
  - smokebox r 0.68 × 1.1 m, black, with its door.
- **On top:**
  - a balloon stack (a lathe flaring to r 0.66 m, 4.2 m above the rail);
  - sand dome and steam dome (brass lathes), bell and whistle.
- **Front:**
  - a box headlamp, 0.75 × 0.85 × 0.7 m, with a lit lens;
  - cylinders and steam chests;
  - a red pilot (cowcatcher), a 1.25 × 0.95 × 1.9 m wedge with a slat cell.
- **Cab:** oxblood, 2.5 × 2.3 × 2.3 m, with six windows and a flat roof with a raised centre and a brass trim line.

**Tender** (`tender(lod)`): a 5.2 × 1.6 × 2.3 m bottle-green tank with a gold lining band, a cordwood load (log cell) and two trucks.

**Coaches** (`coach(lod)`):
- a 13.5 × 2.55 m body, bottle green, with a cream window band and nine windows a side;
- a shallow arched roof (an ellipse 1.45 m across by 0.23 m high) with a clerestory carrying 8 small windows a side, 4.2 m above the rail;
- end platforms with brass railings (steps are a production addition);
- two trucks.

**Caboose:** 8 m, mustard with a red band, a cupola with windows, and a stovepipe.

**Colours** (F cells, section 11): F27 bottle green `#27443a` with gold lining `#d4ae54`, F28 oxblood `#76291f`, F29 mustard `#c8a040`, F30 brass `#c9a24c`, F31 black iron `#1c1a19`, F32 red wheels `#9a2c1f`, F33 the coach window band, F34 cowcatcher slats.

**Animation** (LAYOUT 6.7 drives the train; the art's hooks cost no extra draws):
- **Bodies:** one mesh with a per-vertex car index (0–4) and `uniform mat4 uCar[5]`. Each matrix comes from the car's two truck points on the rail polyline, which give its yaw and pitch. **1 draw, plus 1 shadow.**
- **Wheels:** one InstancedMesh of 40 wheels: 4 drivers, 4 pilot wheels, and 32 tender and car wheels. They spin through their matrices. **1 draw, no shadow.**
- **Side rods:** vertices tagged `aRod` move by the crank circle, (0.22·cos θ, 0.22·sin θ), with θ the drivers' angle. No extra draw.
- **Emitters** (the effects owner's particles):
  - the stack top, local (4.55, 4.2, 0);
  - the cylinder cocks, puffing at the start;
  - the headlamp, a glow sprite in the city's one glow draw.

**Cost** (with `count.ts`'s fixed coach roof):

| | LOD0 | LOD1 |
|---|---|---|
| Locomotive | 2,384 | 1,144 |
| Tender | 456 | 328 |
| Coach (×2) | 1,008 | 600 |
| Caboose | 732 | 516 |
| **Train** | **5,588** | **3,188** |

LOD0 is used within 120 m on Medium. LAYOUT allows 12–16k.

**The idling engine** at (150, −241) is the same loco and tender: static, facing west, merged into the Town-North zone (2,840 / 1,472 tris). It costs no draw of its own. It has steam emitters at the stack and the safety valve, and its headlamp is lit at dusk.

**IP:** a generic American 4-4-0 of the 1870s and 1880s, a type many builders made. Green and red with brass is a common period scheme. There is no builder's plate, road name, number, herald or real engine's name; it is not modelled on any preserved locomotive.

### 2.4 The water tower (hero 4, the end of Main Street)

**Where:** (8, −221). The tower is 20.5 m to the finial, and it is dead ahead up Main Street from the grid.

**Recipe** (`waterTower(lod)`):
- **Tank:** a stave cylinder, r 3.6 m × 6 m (20 sides at LOD0, 12 at LOD1), with five iron hoops at LOD0.
- **Roof:** a shallow cone (rise 1.6 m, eave radius 3.95 m) and an iron finial.
- **Lettering:** **GOLDSPUR** across the **south face (+z), toward Main Street**: cream letters 0.8 m high in a band 1.0 m tall, painted on the staves across a 5.6 m chord, so over about 100° of the tank. (The prototype stands in a flat strip.)
- **Tower:** four battered posts (0.36 m) from ±4.5 m at the ground to ±3.0 m under the tank, girts at 0.6 / 4.2 / 8.1 / 11.6 m, and iron X-rods in every panel at LOD0.
- **Under the tank:** a 7.8 m deck of joists, and a catwalk ring at R + 1.0 with 12 posts and a rail.
- **Ladder:** on the north-east post.
- **Spout:** a hinged iron chute (r 0.32 m) swung **north, over the track**, 11.5 m out to z −232.5, and **stowed raised**, as real spouts are between trains. Its mouth is 7.0 m above the town's ground and the flare's bottom 6.1 m (6.6 m above the rail), clear of the 4.2 m train. A chain from a pulley block on the tank's rim holds it up.

**Colours:**
- F37 oxblood staves `#76291f`, sun-faded toward the top;
- F18 shingle roof `#5f4a3c`;
- R1 timber;
- R5 iron;
- F22 the GOLDSPUR strip: cream `#e6d8b8` letters with a thin dark outline.

**Cost:** 1,176 / 464 tris, in Town-North.

**Clearance:** 55.7 m from both routes' corridors.

**IP:** a generic railroad water tank. The lettering is the town's invented name.

### 2.5 Hero saguaros (five, LAYOUT 4.1)

**Where:**
- Rail Run north (−150, −195), 13 m;
- Rail Run south (−470, −130), 14 m;
- the east rim (−1525, −592), 15 m;
- the west rim (−1835, −612), 14 m;
- Sundown Grade (−2600, −625), 13 m.

**Recipe** (`saguaro(H, arms, lod, r)`):
- **The trunk** is a lathe: 24 sides, with 12 ribs as a 9 % radial lobe, radius 0.5 m tapering 5 %, and a rounded crown (5 rings).
- **Each arm** is `[height on the trunk, bearing, reach, rise]`:
  - a horizontal stub of length reach − Re leaves the trunk;
  - it turns up through a quarter-torus elbow of bend radius Re = max(0.55, 1.7 · ar), where ar = 0.74 · r is the arm's radius;
  - it climbs as a vertical riser with its own crown.

  **The J-curve elbow is what reads as a saguaro at sunset.** Straight tubes meeting at a right angle read as plumbing.
- **The hero spec** is `saguaro(14, [[4.4, 0.2, 2.1, 4.6], [6.6, 2.5, 1.8, 3.4], [5.4, 4.0, 2.2, 5.0], [8.8, 5.6, 1.5, 2.4]], lod, 0.5)`.
- **Vary each spot:**
  - Rail Run north: 3 arms;
  - Rail Run south: 4;
  - east rim: 5, one drooping (its elbow turns down 1 m, then up);
  - west rim: 2 tall arms, framing the arch;
  - Sundown Grade: 4.

**Colours** (R cells, section 11): R17 rib stripes `#5d7344` / `#465a33` and R18 crown `#7d9a5c`.

**Cost.** The prototype is 3,792 / 1,032 / 612 tris. **The production target is 1,600 / 600 / 240**: 16 sides, ribs from the stripe cell plus the lobe on the trunk only, and 4-segment elbows. LOD0 within 150 m, LOD1 to 500 m, LOD2 beyond. Each one is merged into its zone mesh.

**Clearance:** each is at least 21 m off the corridor and outside every glide lane (LAYOUT). The east-rim cactus is exactly 21.0 m out (`clear.ts`), and 32 m from the glide line.

**Note to the atmosphere owner.** `atmo/kinds.ts` builds `heroCactus` (724 tris) and the `cactus` kind (198/57) with straight tubes meeting at right angles. Building both with `saguaro()` costs about the same: 8 sides and 2-segment elbows give about 200 / 60 for the kind. One builder in `art.ts` should serve both.

**IP:** a real plant. No cartoon faces or hats.

### 2.6 The headframe (hero 5, the mine's silhouette)

**Where:** (−1162, −618). It is 20.2 m to the sheave deck and 23.5 m to the top of its wheel. LAYOUT says 22 m; the wheel adds 1.5 m, and no rule changes.

**Recipe** (`headframe(lod)`):
- **Frame:**
  - four posts (0.45 m), battered from ±3.2 m at the collar to ±1.4 m under the deck;
  - girts at 1.0 / 5.6 / 10.2 / 14.8 / 19.4 m, with diagonals in every panel at LOD0;
  - two backstays from the top to (−13.5, 0, ±1.6), leaning toward the hoist house, with a strut between them;
  - a 3.4 m square sheave deck.
- **Wheel and cables:**
  - a 3 m sheave wheel (8 spokes at LOD0, 4 at LOD1) on two posts;
  - hoist cables from the wheel to the hoist house's drum, 24 m away, and down the shaft.
- **Ore bin and collar:**
  - a 4.5 × 4 × 4.5 m bin, from 7.5 to 11.5 m up, on four posts, with an inclined chute;
  - the shaft collar, 7.5 m square.

**Colours:** R2 bleached timber, R5 iron for the wheel and cables, R3 planks for the bin.

**Cost:** 732 / 500 tris. **IP:** a generic timber headframe.

### 2.7 The Gilded Spur saloon and the Goldspur Hotel (the grid's two big fronts)

**The saloon** is at (−28.5, 42). See section 3.1 for the builder.
- **Body:** a 28 m frontage, 21 m deep, two storeys (4.6 + 3.8 m).
- **False front:** shouldered, to 11 m, with quarter-round shoulders falling 1.6 m and a 14 m-wide flat centre.
- **Trim:** oxblood boards with cream trim, and a cornice with a bracket every 1.6 m.
- **Balcony:** across the whole front on 9 posts, its deck at 4.6 m with a rail and a baluster screen, and a shed roof at 7.9 m. It is 3.2 m deep in the prototype and 2.9 m in production, with the posts at |x| 14.4 (section 3.3).
- **Front, ground floor:** 7 bays: six shop windows, and **batwing doors** in the middle bay (a black opening with two short cream louvred doors).
- **Upstairs:** 7 sash windows with hoods.
- **Sign:** swinging doors.

**The hotel** is at (29.5, 42).
- **Body:** a 30 m frontage, 23 m deep, three storeys (4.4 + 3.6 + 3.6 m).
- **False front:** stepped, to 14 m: a 13.2 m-wide centre, with sides 1.4 m lower.
- **Colours:** cream with bottle-green trim.
- **Gallery:** two levels, with decks at 4.4 and 8.0 m.
- **Front:** 9 bays and double doors.
- **Sign:** a bed.

**Cost:** saloon 1,266 / 534 tris; hotel 2,146 / 706.

**Crowds:** the start crowds stand on both boardwalks and on the balcony and gallery decks (section 9).

**IP:** generic false-front commercial buildings of the 1870s–1890s. Neither copies a surviving building, a film set or a game's town.

---

## 3. Goldspur (the town)

### 3.1 The false-front builder (one function, ten buildings)

`building(spec, lod)`. Its local frame puts the front at x = 0, facing +x (the street). The body runs to −x, and the frontage runs along z. These are the parts, in order:

- **Body:** a box, frontage × total height × depth. The bottom face is dropped.
- **Roof:**
  - an 8° gable hidden behind the false front;
  - or, for `gable` fronts (the livery), a 35° gable with its end to the street.
- **False front:** a 0.3 m board wall rising above the roof to `front`. Its outline is one of:
  - `flat`;
  - `step`: a centre 44 % of the frontage wide, the sides 1.4 m lower;
  - `shoulder`: quarter-circle shoulders, 1.6 m;
  - `parapet`: flat, with a low pediment (6.4 × 1.6 m).
- **Cornice and sign:**
  - a cornice, 0.75 × 0.45 m, along each straight top run, with a bracket every 1.6 m (LOD0);
  - a sign board 1.6 m tall and up to 12 m wide, at 45 % of the false front's height above the roof line.
- **Walls:** corner boards, and a belt course between storeys.
- **Windows and doors:**
  - ground-floor shop windows, at most 2.4 × 2.4 m, framed at LOD0;
  - doors: `double` (1.9 × 2.7 m), `batwing`, `single`, `barn` (4.5 × 4.5 m) or `open` (the forge);
  - upper sash windows, 1.05 × 1.9 m, with sills and hoods at LOD0.
- **Porch:**
  - `awning`: a shed roof on posts at the boardwalk's edge, 3.7 m up;
  - `balcony`: one deck level;
  - `gallery`: two deck levels.

  Posts stand every ~3.6 m, with knee braces at LOD0. The decks have a top rail and a baluster screen (cut-out cell).

**Production additions** (LOD0 and High, estimated at +40 % of the measured counts):
- two windows per storey on the side walls;
- a stovepipe or brick chimney on every roof;
- rear stairs to the upper floors of the saloon and hotel;
- rain barrels, and hanging sign boards under the porch roofs on iron brackets.

### 3.2 The ten street buildings

Frontage runs along z and depth along x. The front walls stand on x ±17.2, just behind the boardwalks. Each building fits inside LAYOUT's box, with up to 1 m of frontage left at each side for the alleys. Where the prototype's depth is larger, production uses LAYOUT's.

| Building | Centre | Frontage × depth | Storeys (m) | False front | Porch | Bays, door | Wall / trim / roof | Sign | LOD0 / LOD1 |
|---|---|---|---|---|---|---|---|---|---|
| Gilded Spur saloon | (−28.5, 42) | 28 × 21 | 4.6 + 3.8 | shoulder, 11 | balcony | 7, batwing | F3 oxblood / F13 cream / F18 shingle | swinging doors | 1,266 / 534 |
| Assay office | (−25.5, 8) | 16 × 15 | 4.4 | flat, **7.5** (P6) | awning | 3, single | F11 adobe / R1 timber / F21 tarpaper | pick and pan | 466 / 234 |
| Goldspur Mercantile | (−28.5, −28) | 24 × 22 | 4.6 + 3.4 | flat, 10 | awning, with barrels and crates | 6, double | F5 sage / cream / F19 tin | a barrel (proposed) | 1,078 / 402 |
| Livery stable | (−29.5, −66) | 22 × 24 | 5.6 | none: a 35° gable end, with a loft door, hay beam and hood. Production: a 12 m central gable (ridge 9.8 m) between 5 m lean-to sheds (P6) | none | 3, barn | F4 barn red / white / tin | horseshoe | 206 / 134 (+ extras 40) |
| Blacksmith | (−25.5, −96) | 14 × 15 | 4.6 | flat, **7.5** | awning | 3, open forge | F12 grey board / dark board / F20 rust tin | anvil | 478 / 222 |
| Goldspur Hotel | (29.5, 42) | 30 × 23 | 4.4 + 3.6 + 3.6 | step, 14 | gallery | 9, double | F1 cream / bottle / shingle | bed | 2,146 / 706 |
| Bank | (26.5, 8) | 18 × 18 | 4.4 + 3.6 | parapet, 9, with a pediment | none | 4, double | F9 brick / F10 stone / tarpaper | key | 638 / 242 |
| Sheriff's office | (25.5, −22) | 16 × 15 | 4.4 | step, **7.5** | awning | 3, single | F10 stone / dark board / tarpaper | none (a plain board) | 506 / 274 |
| Barber and bath house | (25.5, −52) | 16 × 15 | 4.4 | shoulder, **7.5** | awning | 3, single | F7 white / red / tin | a striped barber pole (prop) | 446 / 274 |
| Telegraph office | (25.5, −86) | 14 × 15 | 4.4 | flat, **7.5** | awning | 3, single | F6 ochre / dark board / tin | none; its poles and wires say it | 454 / 234 |

- **Measured sum:** 7,684 / 3,256 tris.
- **With the production additions:** about 10.8k / 4.2k.
- **Built** as one merged mesh with the rest of Main Street (section 14).

### 3.3 Boardwalks, porches and street furniture

**Boardwalks:**
- x ±14.1 to ±17.1, z −104 to 56, 0.6 m high. Behind the grid (P11) the west one carries on to z 110 (only 2.4 m wide, x −14.7 to −17.1, from z 56 to 80) and the east one to z 72.
- Plank deck (F38: planks across, nail dots), a 0.25 m fascia board, and a dark skirt cell below (the space underneath reads black).
- Two steps down at every alley mouth and at both ends.
- About 1.2k / 0.3k tris for both.

**Porch posts:** at |x| ≈ 14.4 m, 0.3 m inside the boardwalk's street edge: 5.3 m beyond the corridor. Porches and balconies are 2.9 m deep to the front walls (x ±17.2).

**Street furniture** is merged into Town-Main. It is placed by a seeded placer along the boardwalks, never in front of a door:

| Item | Recipe | Where | Tris |
|---|---|---|---|
| Hitch rail | two posts and a rail, 3 m long, 1.0 m high | on the boardwalk's edge, posts at |x| 14.25 | 28 |
| Horse | body, neck, head, legs and tail (`horse()`); four coats: bay `#6b3e24`, dun `#b08a5a`, black, grey | **side-on to the street**, centres at |x| 13.6: bodies span 13.25–13.95, 4.15 m beyond the corridor. Never nose-out: a horse facing the street would put its body inside the 4 m margin. | 212 (LOD1 target 50) |
| Water trough | box with an inner face (water cell) | livery, hotel | 20 |
| Barrel, crate, sack heap | lathe (8 sides) and boxes | Mercantile porch (LAYOUT), blacksmith, alleys | 32 / 12 / 20 |
| Bench, rocking chair | boxes | saloon and hotel boardwalks, barber | 30–40 |
| Barber pole | a cylinder with a spiral-stripe cell, F8 | barber's porch post | 24 |
| Forge | an emissive forge mouth inside the open door, a glow sprite, and an anvil on a stump outside | blacksmith | 60 |
| Hay bales | boxes, hay cell R20 | livery, behind the grid | 12 |

On Medium the furniture is about 120 items, about 4.5k tris.

**Kerosene street lamps** (section 3.10):
- a 4.2 m post at |x| 14.3, on the porch post line;
- spaced to match the `lampZones` pools: every 22 m, both sides, s 0–205.

**Bunting** (LAYOUT 3.4, `arches: [{ from: 60, to: 180, style: 'bunting' }]`):
- **Poles:** timber, 9 m (0.3 m), at x ±17, 7.5 m beyond the wall line.
- **Strings:** tied at 8.4 m, sagging 1.2 m to 7.2 m at mid-street.
- **Pennants:** 30 per string, each a single **opaque** triangle, 0.6 × 0.45 m, so no cut-out is needed. Their tips stay at or above 6.75 m (rule: ≥ 6.5 m). Colours cycle cream, oxblood, mustard, sage and faded blue `#6f8fa8`. There's no lettering.
- **Spacing:** every 25 m, keeping 15 m clear of the start gantry.
- **Cost:** about 60 tris a string. They sway in the vertex shader, by an `aSway` weight that is largest at mid-string.

**IP:** generic period street furniture. No brands on barrels or crates: their stencil cells carry only stripes and hoops.

### 3.4 Signs and the GOLDSPUR lettering

**Lettering.** GOLDSPUR on the water tower is the only text unless P8 is accepted.
- **Font:** drawn at load from rectangles: a small slab-serif "wood type" alphabet of the 8 letters G O L D S P U R, defined in code. No font file is used, and the result doesn't depend on the system's fonts.
- **Atlas:** a strip of 4 cells, 512 × 128 px: cream letters with a 2 px dark outline on oxblood staves.

**Pictograms.** One 128 px cell each:
- the six from LAYOUT 9: horseshoe, anvil, pick and pan, swinging doors, bed, key;
- proposed: a barrel for the Mercantile.

They are drawn as canvas paths: cream on a dark board, with a thin cream border. They appear in two places:
- on the false fronts' sign boards;
- on small hanging shingles under the porch roofs, 0.9 × 0.6 m, on iron brackets 2.6 m up, 0.3 m inside the post line.

The sheriff's and telegraph offices carry plain boards with two painted bands. Nothing depicts a weapon.

**The depot** carries no name (LAYOUT). Its gable board has two painted bands, and its clock face has tick marks, no numerals.

### 3.5 Alleys, back lots, and the street behind the grid

**Alleys** stay open, as LAYOUT has them.
- **West row:** z 17–27, −15 to −1, −52 to −41 and −88 to −80.
- **East row**, from the frontages: z 18–26, −13 to −2, −43 to −31 and −78 to −61.

Through them the camera glimpses:
- stacked firewood, rain barrels, a laundry line (cut-out, High and above);
- the back lots' sheds;
- the windmill, west of the street.

**Back lots**, at (−70, −20), half 18 × 70, and at (72, −10), half 20 × 80. All of it is merged into Town-Main:

| Item | Recipe | Count | Tris each |
|---|---|---|---|
| Sheds, 5 m tall | board-and-batten boxes 6 × 4 m with shed roofs | 12 | 40 |
| Outhouses | 1.2 × 1.2 × 2.4 m boxes with a shed roof | 8 | 30 |
| Corrals | 3-rail fence: posts as boxes, rails as a cut-out panel per 2.4 m bay | about 300 m | 5 per metre |
| Buckboard and freight wagons | spoked wheels as cut-out discs | 4 | 450 (LOD1 160) |
| Haystacks | hay cell | 6 | 40 |

The buildings' backs are plain board walls with two windows per storey, plus the saloon's and hotel's rear stairs.

**Street behind the grid** (LAYOUT 6.11 plus P11):
- **West:** the boardwalk carries on to z 110, only 2.4 m wide from z 56 to 80. A gable-front feed barn stands at z 60–74 (the livery's builder, 12 × 14 m), and a small house with a porch at z 82–98.
- **East:** the boardwalk stops at z 72. A small flat false front, a plain-board stage office, stands at z 60–72.
- **The east side south of z 72 stays open,** because the Goldspur Loop's corridor bends through it to Church Corner: it reaches x 17 by about z 95. A corral fence stands 4 m clear of that corridor.
- **The title shot** looking south sees the street, these three buildings and the church beyond.

### 3.6 The depot, platform and siding (Depot Corner)

**Depot** (`depot(lod)`, at its P2 position (92, −222.5), turned so its track side faces north):
- **Building:** 30 × 8 m, board-and-batten, walls 4.4 m, cream F1, with an oxblood gable roof rising 2.2 m.
- **Canopy:** 4.6 m deep, on 9 brackets, over the platform.
- **Operator's bay window:** on the track side, with a 9 m semaphore mast above it (red arm, F32).
- **Openings:** seven windows and doors on the track side.

**Platform:** 100 × 4.6 × 0.9 m, at x 42–142, grey boards (F38).

**Props:** two baggage carts, mail sacks, a bench and the plain clock.

**The siding** north of the main line:
- a second track at z ≈ −241 from x 110 to 190, with drawn switches (a frog cell);
- the idling engine at (150, −241);
- a timber buffer stop at x 190, a cordwood stack, and a water column.

**Cost:** depot and platform 262 / 190 tris (prototype); production with the props about 800 / 300. All of it is in Town-North.

**Clearance:** 82.5 m from both corridors at its nearest corner.

**IP:** a generic small-town station of the period. There is no railroad name or herald.

### 3.7 The windmill pump (−120, 60)

**Recipe** (`windmill(lod)`):
- **Tower:** timber, 10.6 m: four battered posts, girts at four levels (iron X-rods in every panel in production), and a platform.
- **Wheel:** 18 blades between two iron rings, 3.6 m across, on a hub, with a blank tail vane. The wheel's top is 13.2 m up (LAYOUT says 14 m).
- **Pump:** a pump rod down to a galvanized stock tank (r 3 × 1 m, tin cell F19), with a float valve and a timber trough.

**The wheel turns in the vertex shader.**
- Its vertices carry `aSpin = 1` and rotate about the hub pivot (a uniform) at 0.7 revolutions per second.
- The wheel faces the wind, which comes from 250°, so the tail points ENE.
- This costs no draw of its own.

**Cost:** 752 / 572 tris, in the West zone.

**Clearance:** 52.6 m from the circuit, 104.9 m from the sprint.

**IP:** a generic multi-blade farm pump windmill, with nothing on its vane (LAYOUT 9).

### 3.8 The church and Boot Hill (Church Corner, Goldspur Loop)

**The church** (`church(lod)`, (12, 206), facing north toward the town):
- **Nave:** white clapboard (F2), 10 × 20 m, walls 4.5 m, with a 40° shingle roof and four lancet windows a side (a glass box under a small pointed head).
- **North tower,** centred at (12, 194.4):
  - 3.2 m square to 12 m;
  - an open belfry to 14 m on four corner posts, holding a brass bell;
  - a four-sided shingled spire to 18.3 m;
  - an iron cross to 19 m.
- **Entrance:** a door at the tower's foot with a pointed transom, and steps.
- **Yard:** a picket fence (cut-out F25), about 70 m around.

**Cost:** 404 / 364 tris; about 900 / 400 in production, with the fence, a side porch and a stovepipe.

**Clearance:** 26.1 m from the circuit's corridor at its nearest corner (the nave's south-east corner); the tower is 36.3 m from it.

**Boot Hill** (−40, 192), on a 6 m knoll (126 m):
- **Crosses:** 36 plain timber crosses (1.3 m, 24 tris each), with no names. They stand in loose rows following the slope, some leaning by up to 8°.
- **Fences:** a broken picket fence, and a low picket gate. There's **no overhead crossbar or frame anywhere on Boot Hill**, so nothing reads as a gallows.
- **A dead tree** (`bootHillBits`): a trunk and three crooked limbs, black against the sky.

**Cost:** about 1k / 0.5k tris, in the Church zone.

**Keep every cross and fence within 22 m of the knoll's centre.** That ring's nearest point is 13.1 m from the circuit's corridor, while the south-west corner of LAYOUT's 24 × 22 box is only 4.4 m from it.

**IP and respect:** a generic frontier church and graveyard. There are no names, epitaphs or jokes (LAYOUT 9).

### 3.9 The stockyards (−270, −48) and the Cattle Chute (R3)

**Pens.** Six to eight pens in a grid within half 44 × 58, with alleys between them.
- **Fences:** 3-rail timber. Posts are boxes, 1.6 m, every 2.4 m; the rails are a cut-out panel per bay (F24 variant).
- **Inside:** water troughs, a hay rack and a loading platform.
- **Size:** about 900 m of fence at about 5 tris a metre: about 4.5k / 2.5k tris. On Low the panels become two opaque rails.

**Clearance:** the pens' nearest corners are 16.2 m from the circuit (the north-west corner) and 48.2 m from the sprint (the north-east corner).

**Cattle** (instanced, 20 / 40 / 40 / 60 by preset; LAYOUT):
- **Model:** a longhorn of about 120 tris in production (prototype `steer()`: 200), with horns spanning 1.8 m (`#e4d6b4`).
- **Hides:** by instance colour: red-brown `#7b4a2e`, white with patches `#d9cbb2`, and dun.
- **Movement:** a head bob in the vertex shader (head vertices tagged). The cattle stay in the pens.
- **Cost:** 1 draw.

**R3, the Cattle Chute** (circuit s 700.4, right lane, at (−346.6, 30.9)):
- The ramp is the framework's `planks` ramp.
- The city adds a slatted chute fence, 1.6 m, running from the pens to the road, ending 4 m clear of the corridor, plus a pen gate beside it. So the composition reads as cattle loaded from the pens onto the road, without putting anything inside the corridor.

### 3.10 Lamps and night

**The kerosene lamp:**
- a 4.2 m timber post, 0.18 m square, with an iron arm and a four-sided glass lantern (0.3 × 0.45 m) at 3.9 m;
- about 80 tris, merged into the zone meshes;
- the lantern's glass is a glow-mask cell, in amber `#ffa64d`, with a halo sprite in the city's one additive glow draw.

**Where the lamps stand** (they follow the `lampZones` pools: a lamp at every pool's s):

| Zone | Spacing and side | How the lamp stands |
|---|---|---|
| Main Street, s 0–205 | 22 m, both sides | on the porch post line |
| Mine yard, s 1,634–1,758 | 30 m, right | timber posts |
| Tunnel, s 1,758–1,966 | 24 m, both sides | hung from the sets' posts at 5.2 m |
| Finish, s 3,880–4,006 | 30 m, left | on wagon poles |
| Church Corner (circuit), s 1,300–1,460 | 30 m, left | timber posts |

**After dusk:**
- **Windows:** glow cells × `aGlow` × `uLights`. 40 % are lit; the saloon and hotel are lit at 70 %.
- **Other lights:** the blacksmith's forge (`#ff7a2a`), the depot's lamps, both headlamps, the wagon camp's campfire (a glow sprite and embers), and the mine yard's lanterns.
- **Low** folds the glow sprites into the emissive (LAYOUT 8's first fallback).

---

## 4. The railway

### 4.1 Track

The city art draws the track along `RAILWAY`. It is about 4.3 km.
- **Ballast:** a 3.2 m ribbon at +0.05 m above the bed, in the tie cell R4: ties every 0.6 m on ballast.
- **Rails:** two 3-faced strips, 0.07 × 0.14 m.
- **Segments:** 5 m on curves, 10 m on straights.
- **Cost:** about 6k tris for the whole line, chunked by zone and merged into each zone mesh. The track costs no draws of its own.
- **Over the trestles,** the deck replaces the ribbon.

### 4.2 The Washout Trestle (railway over the road, s 870)

**Where:** x −555 to −665, turned 0.055 rad, rail top 125.6 m at the east end and 126.0 m at the west. The road (113.7 m) passes under at (−605.6, −236.3).

**Recipe:**
- **The main span** is a **31 m Howe pony truss**, x −590.1 to −621.1 (`howeTruss(31, 5, 1.9, 6, lod, false)`):
  - two planes at ±1.9 m from the track's centre, 5 m deep;
  - 6 panels of 5.17 m;
  - timber chords and diagonals, with X-bracing in every panel at LOD0;
  - paired iron rods at every panel point.

  The truss carries the floor beams, with the floor at 124.2 m: **10.5 m of headroom** (LAYOUT).
- **Piers:** a doubled bent at each end of the truss (two bents 1.5 m apart, braced together).
- **Approaches:** bents every 5 m on both sides.

**Cost:**
- approaches 948 / 932 tris;
- truss 368 / 224;
- about 1.4k / 1.2k in all, in the Wash zone.

**Clearance:** the nearest bents' feet stand **5.7–6.3 m beyond the corridor**, measured at both feet of both piers with `clear.ts`. That is 5.3–5.9 m beyond the wall line (rule: ≥ 2.5).

**R1** (s 960) is 90 m on. Its flight plus 40 m (s 920–1,066) has nothing overhead.

### 4.3 The Cut

The Cut is terrain (LAYOUT). The city adds:
- timber cribbing at both mouths: 4 crib walls, about 200 tris;
- a few fallen blocks on the floor, beside the track.

### 4.4 The finish water stop (−3240, −446)

**Recipe** (`waterStop(lod)`):
- **Tank:** r 4 × 5 m, dark staves, four hoops.
- **Tower:** a 6 m timber tower of 12 posts, with a shingled cone roof.
- **Spout:** swung over the track and stowed raised, its mouth 7.4 m above the ground, clear of the 4.2 m train. The Mail stops here 20–25 s after the player finishes (LAYOUT's last train beat), its tender under the spout.

**Nearby:** a 6 × 4 m section house, a cordwood stack, and the finish crowd's wagons and horses (LAYOUT).

**Cost:** 492 / 268 tris for the tank; about 3.8k / 1.4k for the Finish zone, with its wagons, horses and lamps.

**Clearance:** 89.9 m from the corridor.

### 4.5 Telegraph line

**Poles:**
- every 50 m along the line, on the side away from the road (LAYOUT): about 86 poles;
- 7.5 m tall, with one crossarm and four teal glass insulators (`#4f7a78`);
- 72 tris each;
- **one InstancedMesh: 1 draw.** At 72 tris, about 40 poles in view are 2.9k, so the poles need no LOD.

**Wires:**
- four per span, one per insulator, as LineSegments: 6 segments per span, sagging 0.4 m, in `#2b2826`;
- **1 draw**; off on Low (LAYOUT 8).

---

## 5. Last Chance Mine and the tunnel

### 5.1 The hoist house (−1188, −628)

`hoistHouse(lod)`:
- 18 × 12 m of corrugated tin (R6: ribs and rust streaks), with 6 m walls and a rust roof (R8) rising 2.2 m;
- four windows toward the headframe;
- a 12.5 m boiler stack (r 0.55–0.65 m) on three guy wires, smoking (an effects emitter);
- the hoist cable leaving a wall slot for the sheave.

**Cost:** 148 / 114 tris.

### 5.2 The stamp mill (−1172, −522)

**Where:** half 14 × 12 m, 16 m tall.

**Recipe** (`stampMill(lod)`):
- **Three stepped buildings,** 16 / 11.5 / 7.5 m tall, falling north toward the railway's loading siding. They are grey board (F12), with rust tin roofs pitched 12.6°.
- clerestory window bands;
- a monitor (a raised ventilator) on the top step;
- an inclined ore chute from the low step over the siding;
- foundation posts showing on the downhill side.

**Production additions:**
- an ore bin at the top;
- a conveyor gallery (an inclined box) up to the tramway's terminal on the top step;
- stamp stems, seen through the top step's open windows (a dark cell with vertical stems);
- water pipes.

**Cost:** 278 / 206 tris (prototype); about 1.2k / 400 in production.

### 5.3 The ore tramway over the road (x −1166, sprint s 1,690)

**Towers:**
- two timber A-frames, 18 m tall, at z −590 (north) and −554 (south), either side of the road. Each frame's legs spread along the cable (world z), 5.2 m apart at the foot, and its crossarm runs across the cable;
- the road there is centred at (−1165.6, −572.2), corridor ±9.22;
- the feet nearest the road stand **5.3 m (north) and 5.7 m (south) beyond the corridor** (`clear.ts`), at least 4.9 m beyond the wall line: well over the 2.5 m arch rule.

**Cables:**
- full and return cables 2.6 m apart, from the headframe to the mill, about 95 m (LAYOUT's box gives 92 m), over the towers' crossarms at 18.35 m;
- they sag at most 4 m between the towers, so the cable is at least 14.35 m above the road.

**Buckets:**
- rust-coloured lathes on hangers, 2.3 m deep, every 12 m along both cables;
- their bottoms are at least 12.05 m above the road: **12 m of headroom**, as LAYOUT has it;
- they ride the cables as one InstancedMesh of 16 buckets, 52 tris each, with their matrices updated each frame: **1 draw, no shadow.**

**Cost:** towers 96 / 64 tris each, plus the two terminals, about 200.

### 5.4 Tailings

The tailings heap at (−1120, −650) is terrain: the `mine` biome. The city adds:
- a 30 m timber chute trestle, at most 6 m tall (built with `trestle()`), from the headframe's bin to the heap's top: about 400 tris;
- a tipped ore cart at its end.

### 5.5 The tunnel portals and lining (Last Chance Tunnel, s 1,758–1,966)

**Portal** (`tunnelPortal(lod)`), at both ends: the east portal at (−1233, −563.5), road 158.5 m; the west at (−1441, −560), road 155.3 m.
- **Legs:** 0.8 m square, at **±12.8 m** (moved from the prototype's 12.3). At the east portal the corridor is ±9.26, so the wall line is ±9.66, and the legs' inner faces are 2.74 m beyond it (rule: ≥ 2.5). At the west portal (corridor ±9.10) they are 2.9 m beyond.
- **Frame:**
  - corbels on the legs;
  - knee beams rising from (±12.8, 6.4) to a polygonal cap from ±7.2 m, at 8.6 m;
  - **8.6 m clear at the centre and 7.4 m over the corridor's edges** (LAYOUT asks for 7 m).
- **Lagging and struts:**
  - 4.2 m of dark lagging (R22) above the cap, 26.8 m wide;
  - side lagging between the bore wall and the legs;
  - diagonal struts.
- **Collar:** big angular boulders at both legs (one a side in the prototype, two or three in production), which with the cliff's fine mesh hide the seam (LAYOUT 6.1).
- **Height:** the prototype's lagging tops out 13.3 m above the road (LAYOUT says 12 m). Production keeps it under the cliff's top: 13.3 m at the east portal, where the rock is 14.1 m over the road, and 11.5 m at the west portal, where it is 12.0 m.
- **Lanterns:** on iron hooks at both legs, 4.85 m up.

There's no lettering and no date board.

**Cost:** 240 tris each in the prototype, about 450 with production's fuller collar.

**The lining** is its own small mesh (the Tunnel zone), so it is culled while the car is outside:
- **Sets** (`tunnelSet()`) every 4 m: 52 sets of 52 tris, 2.7k in all, **merged, not instanced** (P13): the sets follow the bore's width, and merged copies cost no extra draws.
  - Each set's posts (0.45 m) stand just behind the collision wall: their centres are at the local wall line + 0.475 m, taken from the track at each set's s, so their faces are 0.25 m behind the wall all along the bore's 19.0–19.3 m width. A car scraping the wall never clips a post.
  - Short knee braces rise from 6.65 m on the posts to a full-width cap whose underside is 7.2 m up. **Nothing in a set is lower than 6.7 m over the corridor** (6.6 m over the wall line; `setcheck.ts`).
- **The bore shell** stands behind the posts: lagging (cell R22) on walls to 5.5 m, and a three-facet ceiling just above the caps, with rock between. About 520 tris.
- **Lanterns** every 24 m on both sides, hung from the sets' posts at 5.2 m, matching the `lampZones` pools.
- **The chase camera** stays 0.8 m under this lining (LAYOUT 6.1).

**Fallback slot** (with no `tunnels` field):
- three portal frames as `portal` arches at s 1,762, 1,862 and 1,962 (`ArchStyle` in section 12);
- timber cribbing on the slot's walls: crib boxes every 8 m, in two rows.

### 5.6 The adit, ore carts and the yard (P7)

**The adit:** a 3 × 3 m opening in the Reef's cliff foot at about (−1219, −604), facing east.
- two posts and a cap, with lagging;
- a 4 m-deep dark interior (cell R23);
- a lantern.

**Rails:** 0.6 m gauge, from the adit to the headframe's bin and to the mill, on the ballast cell. A buffer stop at the end.

**Ore carts** (`oreCart()`, 136 tris): three or four, in rust (F20 / R8). One stands at the adit, two on the line, and one is tipped at the tailings.

**Yard props:** mine timbers stacked, a wheelbarrow, a water tank on a stand, and a blacksmith's lean-to. There are **no powder kegs or explosives signs.**

**The Mine zone in all:** about 7.2k / 4k tris (estimated from the measured parts), including the Cut's cribbing (section 4.3).

---

## 6. Sundown Gorge

### 6.1 The Narrows Bridge (sprint s 2,226–2,296)

**Where:** along z −670, x −1613.8 to −1681.8, deck 153.4 → 150.4 m. It is a `dressedSpans` entry with dress `'truss'`.

**Recipe** (`howeTruss(68, 10, 12, 14, lod, true)`, P5). The whole frame is turned by atan(3/68) = 2.5° about the road's cross axis, to follow the deck's fall.
- **Truss planes** at ±12.0 m, 10 m tall, with 14 panels of 4.86 m:
  - bottom chords along the deck's edges, and top chords;
  - inclined end posts;
  - Howe timber diagonals, with X counters at LOD0;
  - paired iron rods at every panel point.
- **Bracing:**
  - portal struts at both ends, their underside at 8.2 m;
  - knee braces from 6.8 m at the planes to 8.4 m at ±10.4 m, outside the corridor;
  - top lateral X-rods.
- **Deck and supports:**
  - floor beams every panel, seen from the river camera;
  - a plank outrigger deck from the barrier (±9.5 m) to the truss;
  - dry-stone abutments (R16) at both rims.

The road deck itself is the pipeline's.

**Colours:** R1 timber, R5 iron.

**Cost:** 1,280 / 704 tris, plus about 200 for the outriggers and abutments, in the Gorge zone. With the corridor held at ±9.1 (P5), nothing over the corridor is lower than 8.2 m.

**IP:** a generic timber-and-iron Howe truss, a 19th-century type.

### 6.2 Rim rope lines and guard rails

**Rope lines.** They run along the spectator areas: the east rim at (−1540, −532) and the west rim at (−1805, −590).
- timber posts, 1.1 m, every 3 m;
- a sagging rope (rope cell R21) between them;
- about 40 tris a bay, merged into the Gorge and West-bench zones.

They stay outside the glide's 4.6 + 4 m lane, as LAYOUT's spectator boxes already do.

**Timber guard rails** (LAYOUT 6.12): the existing `wood` barrier (post and rail), on the rim side only. They run along the Ledge (s 2,108–2,186) and the west rim road (s 2,296–2,392). The engine draws them; the city sets their colours (section 12).

---

## 7. The Sundown Flats and the finish

**The wagon camp** (−3000, −700), half 40 × 25. It is 99 m from the corridor.
- **Wagons:** eight covered wagons parked in a ring, 16 m across. This is a camp circle, with no tongues chained in a defensive ring.
- **The fire:** a central campfire with a stone ring, a glow sprite and embers, and a cooking tripod.
- **Around it:** crates, barrels and six tethered horses.

**The covered wagon** (`wagon(lod)`):
- **Body:** a 3.6 × 1.3 × 0.7 m bed (flared sides in production), and a tongue.
- **Bonnet:** canvas (F35) over a half cylinder of radius 0.95 m that flares 12 % toward the ends: its top is 2.55 m above the ground at mid-length and 2.66 m at the ends. Production adds five hoops under the canvas.
- **Wheels:** four spoked wheels, radius 0.55 m at the front and 0.75 m at the rear.

| Wagon | LOD0 | LOD1 |
|---|---|---|
| Prototype | 1,068 | 196 |
| Production | 450, with the spokes as a cut-out disc cell | 160 |

**The camp in all:** about 5.3k / 1.8k tris. It is off on Low (LAYOUT).

**The Lake Road:**
- blank timber marker posts, each with a painted band, on the outside of bends;
- a two-wire fence line along the playa (LineSegments, merged into the wire draw).

**The finish:**
- **Water stop:** section 4.4.
- **Run-off closure** at (−3877.7, −505.5): `roadEnd` style `'trestle'`, extras `['heap']`, in weathered timber. Through `closurePlan()` the art adds four hay bales and an old freight wagon beside the heap.

---

## 8. Scenery kinds

The six kinds belong to the atmosphere owner (`atmo/kinds.ts`, ATMOSPHERE.md). Their measured triangles (LOD0 / LOD1):

| Kind | Tris |
|---|---|
| scrub | 40 / 20 |
| cactus | 198 / 57 |
| pear | 136 / 60 |
| yucca | 64 / 28 |
| boulder | 80 / 20 |
| cottonwood | 304 / 48 |

The tumbleweed is 160.

Two requests from the landmarks side, both already adopted in ATMOSPHERE.md (its 3.2 and 3.3):
- **Saguaro arms:** build `cactus` and `heroCactus` with `saguaro()` (section 2.5). It costs the same, and only the curved elbow reads as a saguaro.
- **Hoodoos at no extra cost:** in the badlands and slickrock biomes, let `pick()` return `boulder` with `stretch` 2.5–4 on a few slopes. A tall, narrow boulder in the strata colours reads as a hoodoo. The sightline spot LAYOUT checked, (−2470, −500), is 27.9 m from the corridor.

---

## 9. Animals, tumbleweeds and figures

**Horses**
- **Where:** 12 at the town's hitch rails, 6 at the wagon camp, 6 at the finish, and 2 behind the grid.
- **Mesh:** 212 tris (the prototype's LOD1 is 200; production's target is 50), merged statically into the zones.
- **Movement:** the tail swishes in the vertex shader (`aSway`); still on Low.

**Cattle:** section 3.9.

**Tumbleweeds** belong to the atmosphere owner, with the lanes in LAYOUT 4.7. They cost nothing here.

**Spectator figures.** No one owns crowd visuals, so this is a proposal:
- **Figure:** about 60 tris: body, head, and a wide-brimmed hat or a bonnet.
- **Colours:** a period palette of dusty shirts, waistcoats, and calico dresses in cream, oxblood, sage, ochre and faded blue.
- **Drawing:** instanced, with per-instance colours, waving.
- **Where:** on the boardwalks and the balcony and gallery decks at the start; behind the rim ropes; at the finish and the Gully gate.
- **No** guns, holsters or badges.

---

## 10. Ramp dressing

The framework draws each ramp; the city adds the dress around it, always 4 m clear of the corridor.

| Ramp | Framework style | City dress |
|---|---|---|
| **R1 Slickrock Ramp**, sprint s 960, left lane | `'stone'`, tinted with the cream stratum `#e9c89a` | Two slabs of slickrock beside the road and six talus blocks (about 300 tris, in the Wash zone), so the ramp reads as a ledge of the same rock across the wash floor. |
| **R2 Culvert Jump**, sprint s 3,034, both lanes | `'planks'` | Two dry-stone culvert headwalls (R16): a 3 m box opening with wing walls, at ±13.5 m from the centre line (corridor ±9.14, so 4.4 m clear). A sand wash bed crosses under the road between them. About 300 tris, in the Grade zone. |
| **R3 Cattle Chute**, circuit s 700.4, right lane | `'planks'` | Section 3.9: the chute fence from the pens toward the road, and a pen gate. |
| R4, sprint s 1,652 (off) | `'planks'` | Only if it is ever kept: the planks lie across the P7 ore-cart rails. |

---

## 11. The atlas and materials

**One atlas** (P12): 2048 × 1024 RGBA, drawn at load with no downloaded images.
- **Cells.** About 14 large cells of 256 px hold what fills the screen: the 11 wall finishes (F1–F7 and F9–F12) and the 3 main timbers (R1–R3). About 65 small cells of 128 px hold everything else. Every cell keeps an 8 px gutter (content 240 or 112 px) and sits on a 128 px grid, so the gutters cover mips 0–3. The 14 large cells fill the top half, with two 256 px places to spare, and the 65 small cells fill the bottom half and those two places, F cells before R cells. That uses 121 of the atlas's 128 places of 128 px, leaving 7 spare.
- **In-cell tiling.** Each vertex carries `aTile`, the cell's rectangle (u0, v0, du, dv, as four half-floats), and a UV in metres scaled to the cell's repeat. The fragment shader samples `aTile.xy + fract(uv) * aTile.zw` with `textureGrad`, using the derivatives of the unwrapped UV, so the wrap leaves no seam or mip pop.
- **Texel density.** Wall boards repeat every 2 m in a 240 px tile, 120 px per metre: sharp from the boardwalk. Small cells repeat every 2 m in 112 px, 56 px per metre.
- **Alpha.** On opaque cells, alpha is the **glow mask** (1 = no glow). On cut-out cells it is the **coverage**. Three.js forces an opaque material's output alpha to 1, so the mask never shows as transparency.
- **How it's drawn.** A 2D canvas stores premultiplied alpha, so painting the mask into a canvas's alpha would wipe the colour wherever the mask is low (lit glass). Colour and mask are painted on two canvases instead, the colour one opaque. `getImageData` reads both, and their bytes are combined into one `DataTexture` (sRGB, mipmapped, anisotropic filtering where available).
- **Optional grain.** A 512² single-channel (R8) grain texture, tiled finely and faded in close up, adds texture to boards and rock: 0.35 MB with mips.
- **Memory:** 11.2 MB with mips, against 7.0 MB for LAYOUT's two atlases.

**Materials** (all `MeshStandardMaterial`, metalness 0, with the framework's `nightGlow` hook on `uLights`):
1. **`ww.arch`:** the atlas, roughness 0.85. Glow = `aGlow` (RGB, 3 bytes per vertex: the colour, and 0 for off) × (1 − alpha) × `uLights`. Every zone mesh's opaque draw uses it.
2. **`ww.cutout`:** the same atlas with `alphaTest` 0.5 (plus alpha-to-coverage when MSAA is on), double-sided. It is used for balusters, pickets, corral panels, wagon spokes and laundry. On Low these parts are built as opaque boards in `ww.arch`. They cast shadows only on High and Ultra, through an alpha-tested depth material.

**F cells** (facades, paint and the train):

| Cell | Colour (base → accent) | Drawn as | Used on |
|---|---|---|---|
| F1 clapboard, cream | `#e6d8b8` → laps `#b9a98a` | 0.2 m horizontal laps, sun-faded | hotel, depot |
| F2 clapboard, white | `#ece6d6` → `#c8c0ae` | the same | church, barber |
| F3 board and batten, oxblood | `#76291f` → `#5a1f18` | 0.3 m boards, darker battens, flaking at the foot | saloon |
| F4 barn red | `#8d3a28`, white trim | vertical boards | livery, feed barn |
| F5 sage | `#7f8c69` | clapboard | Mercantile |
| F6 ochre | `#c59a45` | clapboard | telegraph office |
| F7 white paint | `#ece6d6` | boards, faint dirt line at 0.5 m | barber |
| F8 barber stripes | red `#9a2c1f`, white, blue `#3d5a80` | a diagonal spiral | barber pole |
| F9 brick | `#8e4a35`, mortar `#c9b79a` | running bond, each brick ±6 % | bank |
| F10 ashlar | `#a7957c` | 0.6 × 0.3 m blocks | sheriff, bank trim, footings |
| F11 adobe plaster | `#c9a27a` | mottled, a few bricks showing | assay office |
| F12 weathered board | `#8c8170` | grey grain, nail lines | blacksmith, mill, sheds, fascia |
| F13 trim (4 cells) | cream, bottle `#27443a`, red `#9a2c1f`, dark `#5e4936` | flat colour with one bevel line | cornices, corner boards, porches |
| F14 shop window | `#26303a` | mullions, faint shelves inside; glow mask on the glass | ground floors |
| F15 sash window | `#26303a` | 2 over 2, a lace-curtain hint; glow mask | upper floors |
| F16 panel door | `#5e4936` | four panels | doors |
| F17 batwing doors | cream louvres over black | | saloon |
| F18 shingles | `#5f4a3c` | rows, a few lifted | saloon, hotel, church, water tower |
| F19 tin | `#a2a6a4` | corrugation, rust streaks | roofs, stock tank |
| F20 rust tin | `#8a5236` | | blacksmith, mill, ore carts |
| F21 tarpaper | `#3e3a36` | seams | flat roofs |
| F22 GOLDSPUR (4 cells) | cream `#e6d8b8` on oxblood | the rectangle slab-serif letters | water tower |
| F23 pictograms (7 cells) | cream on `#3a2e26` | horseshoe, anvil, pick and pan, swinging doors, bed, key, barrel | signs |
| F24 baluster screen *(cut-out)* | `#8c8170` | turned balusters | balconies, galleries, corral panels (variant) |
| F25 pickets *(cut-out)* | `#ece6d6` | | church yard, house behind the grid |
| F26 laundry *(cut-out, High)* | mixed | | alleys |
| F27–F34 train | bottle `#27443a` + gold `#d4ae54`; oxblood; mustard `#c8a040` + red band; brass `#c9a24c`; black `#1c1a19`; red `#9a2c1f`; coach window band; cowcatcher slats | | Sundown Mail, idling engine |
| F35 canvas | `#e8dfc6` | weave, dust at the bottom | wagon bonnets |
| F36 pennants | 5 flat colours | | bunting |
| F37 tank staves | `#76291f`, faded toward the top | vertical staves | water tower, water stop (dark variant) |
| F38 planks | `#8c8170` | across, nail dots | boardwalks, platform |
| F39 skirt | `#2a221c` | dark | under boardwalks and porches |
| F40 lamp glass, headlamp, forge mouth | glow masks | | night |

**R cells** (timber, rock, metal, plants and animals):

| Cell | Colour | Drawn as | Used on |
|---|---|---|---|
| R1 weathered timber | `#6e5039` | grain, knots, end checks | trestles, posts, frames, porches |
| R2 bleached timber | `#7d6b58` | | mine timbers, tunnel sets, headframe |
| R3 planks | `#9a7650` | 0.2 m boards | ore bins, decks, wagons |
| R4 ties on ballast | ties `#5e4936` every 0.6 m on `#8a7a62` | | track ribbon, trestle decks |
| R5 iron | `#2b2826` | rivets | rails, rods, wheels, lantern frames |
| R6 corrugated tin | `#a2a6a4` | ribs, rust streaks | hoist house |
| R8 rust | `#8a5236` | | roofs, buckets |
| R9–R14 strata | `#7d3b2a`, `#a8482c`, `#e9c89a` (R11), `#c4552d` (R12), `#de8c63` (R13), `#ecd9b0` (R14) | bedding lines on a 3.4 m period, speckle | arch, talus, R1's slickrock, Cut cribbing rocks |
| R15 desert varnish | `#8a5a3e` | vertical streaks | arch |
| R16 dry stone | `#a7957c` | irregular stones | culvert, abutments, footings |
| R17 saguaro | `#5d7344` / `#465a33` | vertical rib stripes | saguaros |
| R18 crown | `#7d9a5c` | | saguaro crowns |
| R19 tailings | `#d8c37a` | | chute spill |
| R20 hay | `#d1b35e` | | bales, stacks |
| R21 rope | `#b49a72` | twist | rope lines, chains |
| R22 lagging | `#4a3a2c` | dark boards | tunnel, portals, adit |
| R23 bore | `#3a2f28` | rock and soot | adit interior, bore shell |
| R24–R27 coats | bay `#6b3e24`, dun `#b08a5a`, black `#2a2420`, grey `#8a8580` | | horses |
| R28 hide | `#d9cbb2` base, tinted per instance | | cattle |

R7 is not used. R6 and R8 repeat F19's and F20's drawings under the mine's own names; the builder may point each pair at one cell, which frees two small places.

---

## 12. Gates, gantries, ramps, barriers and road ends (CityKit)

| Kit slot | Sundown Mesas dress |
|---|---|
| `gantry.colours` | weathered timber `#6e5039` and oxblood `#76291f` (optional timber frame: P9) |
| `gate.dress` | `'ranch-gate'` (see below) |
| Ramps | R1 `'stone'` (sandstone tint); R2, R3 and R4 `'planks'`. Dress in section 10. |
| `barriers` | `wood: { colour: '#8a7560', cap: '#6e5039' }`, the weathered post and rail and the default. `stone: { colour: '#c9a27a' }`, a sandstone tint, wherever a stone barrier is used. |
| `roadEnd` | `{ style: 'trestle', extras: ['heap'], colour: '#7d6b58' }`. The art adds four hay bales and an old freight wagon through `closurePlan()`. |
| `arches` | `bunting: { span: 34, clear: 7, post: 0.3, spacing: [25, 25] }` (Main Street, LAYOUT); `portal: { span: 25.6, clear: 7, post: 0.8, spacing: [100, 100] }` (the fallback slot only; posts at ±12.8). |
| `lampZones` | as LAYOUT, at most 4 per route. The lamp colour is `#ffa64d`, and the fixtures follow section 3.10. |
| `dressedSpans` | `{ from: 2226, to: 2296, dress: 'truss' }` (Narrows Bridge) |
| `props.sizes` | `{radius, height}` per kind: barrel {0.35, 0.9}, crate {0.5, 0.7}, hay {0.8, 0.9}, trough {1.4, 0.7}, hitch {1.6, 1.0}, lamp {0.3, 4.2}, horse {1.3, 2.1}, wagon {3.2, 3.0}, marker {0.2, 1.2}, rope {0.2, 1.1} |
| `props.wants(track)` | Lamps at the `lampZones` pools' stations; hay and barrels at the grid's back and the finish; rope posts at the rims; marker posts on the outside of bends along the Lake Road, every 100 m |
| `props.fixed` | every landmark in sections 2–7, by zone (section 14) |
| `props.brands` | none |

**The gate dress, `'ranch-gate'`.** It is used at both wing gates: the Sundown Leap, launch (−1554, −560), and the Gully gate, launch (−262, 216).
- **The frame** is two peeled-log posts, 0.6 m across and 9.5 m tall, and a log lintel. The span is 28–30 m, so a king post and two log braces truss the lintel from above. It stands over the run-up where the framework puts the gate's structure, so the car drives under it and then launches.
- **Both gates sit on widening bends,** so each gate's posts are set for the widest wall line anywhere on its run-up, plus 2.5 m, plus the post's half width (`gatecheck.ts`):

  | Gate | Corridor on the run-up (s) | Wall line | Post centres from the road's centre line |
  |---|---|---|---|
  | Sundown Leap | ±9.25 to ±10.71 (s 2,070–2,086) | ±9.65 to ±11.11 | ±14.0 m |
  | Gully gate | ±10.07 to ±11.58 (s 940–964) | up to ±11.98 | ±14.8 m |

  That also keeps them ≥ 8.6 m from the glide line.
- **Under the lintel:**
  - the lintel's underside is 8 m above the road;
  - a "DRIFTWING GATE" board (in the game's own type, as Japan's) hangs from it on two chains, its bottom at 6.6 m (rule: ≥ 6.5);
  - an iron horseshoe emblem sits at the lintel's centre, opening upward.
- **The signal:** two lanterns on the posts carry the framework's red/cyan signal. The holographic barrier stays.
- **The launch:** a planked ramp with an iron lip plate.
- **Two posts and a lintel, always: never a single post with an arm,** which would read as a gallows.
- **Cost:** about 700 tris, merged into the gate's own mesh.

---

## 13. Detail levels per quality

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Town zones (Main, North, West, Church): LOD0 within | 120 m | 200 m | 300 m | 400 m |
| Mine, Wash, Grade, Flats, Finish: LOD0 within | 150 m | 250 m | 375 m | 500 m |
| Gorge and West bench (arch): LOD0 within | LOD1 always | 350 m | 500 m | 700 m |
| Sundown Trestle: LOD0 within (LAYOUT 8) | 150 m | 400 m | 600 m | 800 m |
| Arch and saguaros' LOD2 | beyond 600 m | beyond 900 m | beyond 900 m | beyond 1,200 m |
| The Sundown Mail: LOD0 within | 60 m | 120 m | 180 m | 240 m |
| Cut-out parts (balusters, pickets, corral panels, wagon spokes) | opaque boards | cut-out | cut-out, shadows | as High |
| Telegraph wires (LAYOUT) | off | on | on | on |
| Cattle (LAYOUT) | 20 | 40 | 40 | 60 |
| Horses | half | all | all | all |
| Wagon camp (LAYOUT) | off | on | on | on |
| Bunting | every second string | all | all | all |
| Production extras (side windows, rear stairs, laundry, extra boardwalk props, Cut cribbing, 8 more talus blocks at the arch, mill stems) | none | some (side windows, rear stairs) | all | all |
| Shadow copies (town, landmarks, train: on in every preset, LAYOUT) | LOD1 copies | LOD1 within 60 m | LOD0 | LOD0 |
| Night glow | emissive only (sprites folded in) | emissive + sprites | as Medium | as Medium |
| Windmill wheel, rods, buckets | moving | moving | moving | moving |

LOD switches use 10 % hysteresis, and each zone switches as a whole: one mesh visible at a time.

---

## 14. Draw calls and triangles

**The merging plan** (P13). Static architecture is merged per **zone**: one mesh per LOD, one opaque draw, plus a cut-out draw where the zone has cut-out parts. Each zone is frustum-culled by its bounding box, and only 2–4 are ever in view.

| Zone | Contents | LOD0 / LOD1 tris |
|---|---|---|
| Town-Main | the 10 street buildings (production), the 3 behind the grid, boardwalks, porches, signs, 20 lamps, 14 horses, street furniture, bunting, back lots, alleys | about 28k / 9.5k (cut-out part about 1k) |
| Town-North | water tower, depot, platform and siding, idling engine and tender, cordwood, baggage carts | about 6k / 2.8k |
| West | windmill and stock tank, stockyards' pens, R3's chute, the Rail Run north saguaro | about 7.4k / 3.9k |
| Church | church, picket fence, Boot Hill's crosses, fences and dead tree, Church Corner's lamps | about 2.4k / 1k |
| Wash | Washout Trestle, R1's dress, the Rail Run south saguaro | about 3.7k / 2.3k |
| Mine | headframe, hoist house, mill, tram towers and terminals, adit, rails, carts, tailings chute, portals, yard props and lamps, the Cut's cribbing | about 7.2k / 4k |
| Tunnel | 52 sets, bore shell, 18 lanterns | about 3.9k (no LOD) |
| Gorge | Narrows Bridge, east-rim rope lines, east-rim saguaro | about 4k / 1.8k |
| Sundown Trestle | its own mesh, for LAYOUT 8's distances | 7,204 / 4,020 (measured) |
| West bench | Sundown Arch, west-rim saguaro, rope lines, talus | about 6k / 1.9k |
| Grade | Sundown Grade saguaro, R2's culvert headwalls | about 1.9k / 0.7k |
| Flats | wagon camp | about 5.3k / 1.8k |
| Finish | water stop, section house, wagons and horses, lamps, closure extras | about 4k / 1.4k |

The train, track and lamps are counted as follows:
- **Track:** inside each zone.
- **Lamps:** inside the zones they light.
- **The Sundown Mail:** its own 2 draws (+1 shadow): 5.6k / 3.2k.
- **Instanced or line draws:** telegraph poles 1, wires 1, cattle 1, tram buckets 1, and the city-wide glow sprites 1.

**Worst views, Medium** (city architecture only; terrain, roads, scenery, crowds and cars are as LAYOUT has them):

| View | What is drawn | Draws (+ shadow) | Tris |
|---|---|---|---|
| Sprint grid, row 2, looking north | Town-Main LOD0 + cut-out, North LOD1, Mail LOD1 (2), poles, wires, glow | **8 (+1)** | 28 + 2.8 + 3.2 + 1.5 + 0.5 ≈ **36k** |
| Depot Corner, s 215, into the sun | Main LOD0 + cut-out, North LOD0, Mail LOD0 (2), West LOD1, Wash LOD1, poles, wires, cattle, glow | **11 (+2–3)** | 28 + 6 + 5.6 + 3.9 + 2.3 + 2 + 4.8 ≈ **53k** (the worst view) |
| The lip, s 2,080 | Gorge LOD0, Sundown Trestle LOD0, West bench LOD0, Mail LOD0 (2), poles, wires, glow | **8 (+3)** | 4 + 7.2 + 6 + 5.6 + 1 ≈ **24k** |
| Mine yard, s 1,690 | Mine LOD0, Tunnel, buckets, Mail LOD1 (2), Gorge LOD1, Trestle LOD1, poles, wires, glow | **10 (+1)** | 7.2 + 3.9 + 0.8 + 3.2 + 1.8 + 4.0 + 1 ≈ **22k** |
| Circuit, Church Corner | Church LOD0 + cut-out, Town-Main LOD0 + cut-out (its box is within 200 m), West LOD1, cattle, glow | **7 (+1)** | 2.4 + 28 + 3.9 + 4.8 ≈ **39k** |

**So the city's architecture costs about 7–11 draws (+1–3 shadow) and 22–53k triangles.** LAYOUT counts another 6 draws (+1 shadow) for this city's non-architecture items: steam 1, dust devils 1, cliff skirts 1 (+1), horizon ring 1, river 1 and tumbleweeds 1. With those, the city's own total is about **13–17 draws (+2–4 shadow)**, inside LAYOUT's about 18 (5). Their triangles (cliff skirts, horizon ring, river and tumbleweeds, about 16k) bring the worst view to about 69k, inside LAYOUT's 70–100k.

If a playtest still shows the city over budget, LAYOUT 8's fallbacks apply in order. Before them, two cuts change nothing visible:
- drop the cattle to 20 when the camera is more than 150 m from the stockyards;
- skip Town-Main's cut-out draw beyond 120 m (its LOD1 has no cut-outs).

**Memory and time:**
- **Geometry:** all zones at every LOD come to about 124k triangles (87k of them at LOD0), plus the train's 9k. Non-indexed, that is about 18 MB of GPU memory as plain floats (position, normal, uv, `aTile` as four half-floats and `aGlow` as bytes), or about 13 MB packed (normals as bytes, UVs as half-floats).
- **Atlas:** 11.2 MB with mips, plus 0.35 MB for the optional grain.
- **Build:** about 40–70 ms for the geometry and about 40 ms for the canvas. Town-Main, North, West and Church (about 60k triangles with both LODs) are built before the first frame. The sprint's other zones are built after it, in idle slices, as LAYOUT already plans for the train and the trestle's far LOD.
- **The Goldspur Loop** never builds the sprint-only zones: Wash, Mine, Tunnel, Gorge, Trestle, West bench, Grade, Flats and Finish.
- **Download size:** zero. Everything is procedural, so none of it counts toward the 40 MB first-frame limit, which counts files.

---

## 15. Placement rules (check-world)

Every item is checked against the framework's rules, using LAYOUT's `scripts/check-ww.ts` and the measurements above. Distances are beyond the corridor unless marked otherwise.

**Corridor** (props at least 4 m beyond the corridor):

| Item | Clearance |
|---|---|
| Facades | 8.1–8.4 m (LAYOUT gives 7.6 m as its minimum) |
| Boardwalk edges | 5.0 m (LAYOUT: 4.4–5.0) |
| Porch posts | 5.3 m |
| Lamps | 5.2 m |
| Hitch rails | 5.15 m |
| Horses (side-on) | 4.15 m |
| Buildings behind the grid (P11) | feed barn ≥ 6.6 m; house porch ≥ 5.6 m; east false front ≥ 7.5 m |
| Boardwalks behind the grid (P11) | ≥ 4.2 m |
| Culvert headwalls | 4.4 m |
| Chute fences | 4 m |
| Water tower | 55.7 m |
| Depot | 82.5 m |
| Windmill | 52.6 m |
| Church | 26.1 m |
| Boot Hill (crosses and fences within 22 m of its centre) | 13.1 m |
| Stockyards | 16.2 m |
| Adit | 26.6 m |
| Wagon camp | 99 m |
| Water stop | 89.9 m |

**Overhead structures** (arch rule: legs ≥ 2.5 m beyond the wall line and ≥ 8.6 m from glide lines; underside ≥ 6.5 m above the road and ≥ 4 m above flights):

| Structure | Legs beyond the wall line | Underside |
|---|---|---|
| Sundown Arch (P4) | 9.9 m (north) / 5.0 m (south) | 27.8 m over the corridor, 34 m at the apex |
| Washout Trestle | feet 5.3–5.9 m | 10.5 m |
| Ore tramway | feet ≥ 4.9 m | buckets ≥ 12 m |
| Tunnel portals | 2.74 / 2.9 m | 7.4 m at the corridor's edge, 8.6 m at the centre |
| Tunnel sets (P10) | faces 0.25 m behind the wall line | 6.7 m over the corridor; cap 7.2 m |
| Narrows truss (P5) | planes 2.5 m | 8.2 m |
| Gate dress | posts ≥ 2.5 m (from the widest wall line on the run-up) | 6.6 m (board) / 8 m (lintel) |
| Bunting | poles 7.5 m | pennant tips 6.75 m |

**Glide lines and tall landmarks** (over 10 m: at least 20 m from glide lines and ramp flights):
- Sundown Trestle: 41 m.
- Sundown Arch: 65 m beyond the leap's landing.
- Hero saguaros: ≥ 21 m from the corridor, and outside the glide lanes. The east-rim one is 32 m from the glide line.
- Headframe, mill and water tower: nowhere near a flight.

**Ramp flights:**

| Ramp | Overhead-free span | Nearest overhead structure |
|---|---|---|
| R1 | s 920–1,066 | the Washout Trestle, at s 870 |
| R2 | s 2,994–3,140 | none: the culvert is under the road |
| R3 | circuit s 660–806 | none |

R4 stays off: the tramway would be inside its span.

**Rings:**
- Ring A, over the gorge: nothing near it.
- Ring B, 30 m past R2: the headwalls are 30 m before it.
- Ring C, past R3: the chute fences are outside the corridor.

**Inside the tunnel:** the lining exemption (P10).

**Crowds:**
- On the boardwalks (0.6 m), the balcony deck (4.6 m) and the gallery decks (4.4 and 8.0 m).
- Behind the rim rope lines.
- The Gully gate's figures stand south of the lip (LAYOUT).

**Train:** it never comes within 39.5 m of a corridor (LAYOUT), and P1 and P2 don't change that.

---

## 16. IP safety

**What the city uses, and why it's safe:**
- **Generic types:** false-front commercial buildings and boardwalks, a frontier church, Boot Hill, a timber headframe, a stepped stamp mill, a cable tramway, framed timber trestles, a Howe truss, a multi-blade pump windmill, a narrow-gauge 4-4-0 with its cars, and covered wagons. All are 19th-century types that many builders made.
- **No copies:** none is modelled on a surviving building, a preserved locomotive, a film set or a theme-park ride.
- **The arch** was drawn from scratch (section 2.1).
- **The mesas** belong to the terrain owner (LAYOUT 9).
- **Names:** all come from LAYOUT 9 (Goldspur, the Gilded Spur, Last Chance, the Sundown Mail and the rest). This file adds none, except the plain-board "stage office" and "feed barn" behind the grid.

**What it never uses:**
- lettering other than GOLDSPUR (and, if P8 is accepted, generic trade words);
- brand marks on barrels, sacks or crates;
- a windmill maker's name on the vane;
- a railroad name, herald, number or builder's plate;
- "Wanted" posters, or any poster with faces or names;
- guns, holsters or badges on figures;
- gallows, nooses or anything shaped like them: the gate dress always has two posts and a lintel, and Boot Hill has no overhead frame;
- explosives or powder kegs at the mine;
- Native American imagery of any kind (LAYOUT 9);
- a clock tower in the street. A courthouse clock tower over a western main street is a famous film image, so the town has none.

**Avoided references:**
- the towns of the Red Dead games (Valentine, Armadillo, Blackwater);
- Big Thunder Mountain and Frontierland (Disney);
- Sweetwater (Westworld);
- Hill Valley, 1885 (Back to the Future Part III);
- Monument Valley's buttes, and Delicate Arch.

No layout, building or silhouette is traced from them.

**Nothing is copied from another game:** all geometry comes from the recipes above.

---

## 17. Test views for the builder (screenshots on every change)

**The contact sheet.** `landmarks-sheet.png` (rendered by `lm/render.ts` from the prototypes: flat colours, no textures) holds 18 reference silhouettes, numbered left to right and top to bottom:
1. Main Street from the grid (row 2), north to the water tower.
2. The title shot, back south past the saloon and hotel.
3. The water tower over Depot Corner, with the GOLDSPUR band on its south face.
4. The west row from the hotel boardwalk (afternoon).
5. The east row from the saloon balcony (afternoon).
6. Sundown Arch from the lip, with the sun 3.2° up.
7. Sundown Arch from the landing straight (afternoon).
8. The Sundown Trestle from the river, at P3's camera spot.
9. The Sundown Trestle from the glide, over the rim.
10. The Sundown Mail.
11. The mine yard from the road east of the tramway.
12. The east portal and the tramway over the road.
13. The Washout Trestle from the wash floor, at P3's camera spot.
14. The Washout Trestle from above the east bank.
15. Narrows Bridge from the east approach.
16. Church Corner: the church, Boot Hill and its crosses against the sky.
17. The wagon camp and hero saguaros against the sun.
18. A hero saguaro (14 m) and scenery cacti at LOD1 and LOD2.

**Game test views.** The builder should screenshot these in the game on every change, and compare them with the sheet:

1. Sprint grid, row 2, chase camera, looking north. The street, the stepping false fronts, the bunting, and the water tower closing the view with GOLDSPUR readable.
2. Title shot looking south, past the saloon and hotel. The street behind the grid (P11), and the church framed at the end.
3. Depot Corner crane, at P3's spot. The field turning into the sun, the Mail pulling out, the tower's spout over the track.
4. Washout from the wash floor, at P3's spot. The field under the truss with the train on it.
5. R1 in the wash: the ledge reads as the same rock.
6. Mine yard at s 1,690: the headframe, the mill's stepped roofs, buckets on the cable over the road, the adit and carts (P7).
7. The west portal looking out, the s 1,966 set piece: the burst into the sun, with the arch in frame.
8. The lip at s 2,080: the sun inside the arch's opening, the Mail on the trestle to the left, the east-rim saguaro on the right.
9. The glide over the gorge: the trestle's lace and its shadow on the far wall.
10. The river camera, at P3's spot: the trestle from below, and a car crossing the sun.
11. Narrows Bridge from the east approach: the truss at ±12 m (P5), nothing over the corridor below 8.2 m.
12. The arch from the west, the s 2,556 set piece: the car coming through, the rims behind.
13. The Flats at sunset: the wagon camp and the Sundown Grade saguaro against the sun.
14. The finish: the water stop, the wagons, the closure with its hay bales.
15. Church Corner crane, circuit s 1,383: the church, Boot Hill's crosses and the dead tree against the sky.
16. Night variants of 1, 6, 7 and 13: lit windows, the forge, the tunnel's lanterns, the campfire.

---

## Appendix A. Prototype counts (`lm/out/counts.txt`)

```
model                                LOD0    LOD1    LOD2   bounds (x y z, m)
Sundown Arch (+ talus)               3456    1008     288   27.7 x 50.2 x 75.5
Water tower                          1176     464     464   9.9 x 20.5 x 16.7
Building: saloon                     1266     534     534   24.8 x 11.3 x 28.3
Building: hotel                      2146     706     706   26.8 x 14.3 x 30.5
Building: mercantile                 1078     402     402   28.8 x 10.3 x 24.5
Building: bank                        638     242     242   19.8 x 10.9 x 18.5
Building: assay                       466     234     234   18.8 x 6.3 x 16.5
Building: sheriff                     506     274     274   18.8 x 6.3 x 16.5
Building: barber                      446     274     274   18.8 x 6.3 x 16.3
Building: telegraph                   454     234     234   18.8 x 6.3 x 14.5
Building: livery                      206     134     134   27.9 x 13.4 x 23.0
Building: blacksmith                  478     222     222   18.8 x 6.3 x 14.5
Church                                404     364     364   11.0 x 19.0 x 24.8
Depot (+100 m platform)               262     190     190   100.0 x 9.0 x 30.6
Windmill + stock tank                 752     572     572   11.2 x 13.2 x 6.0
Headframe                             732     500     500   31.2 x 23.6 x 7.5
Hoist house                           148     114     114   18.8 x 12.5 x 12.9
Stamp mill                            278     206     206   32.9 x 18.3 x 24.6
Tram tower                             96      64      64   5.5 x 18.6 x 4.8
Tunnel portal                         240     240     240   34.1 x 14.0 x 3.9
Tunnel set (one)                       52      52      52   20.4 x 7.7 x 0.4
Trestle bent 74 m                     272     192     192   0.6 x 74.2 x 28.9
Trestle bent 12 m                     104     104     104   0.6 x 12.2 x 8.2
Howe pony truss 30 m (Washout)        368     224     224   30.6 x 5.3 x 4.3
Howe through truss 68 m (Narrows)    1280     704     704   68.6 x 9.3 x 20.5
Locomotive 4-4-0                     2384    1144    1144   9.5 x 4.2 x 2.8
Tender                                456     328     328   5.4 x 3.2 x 2.3
Coach                                1008     600     600   15.5 x 4.2 x 2.9
Caboose                               732     516     516   10.0 x 4.9 x 2.9
Hero saguaro 14 m, 4 arms            3792    1032     612   4.3 x 13.9 x 3.5
Scenery saguaro 6 m, 2 arms          2208     600     348   2.4 x 6.0 x 1.2
Tumbleweed                            160      40      40   1.5 x 1.5 x 1.5
Covered wagon                        1068     196     196   6.4 x 2.7 x 2.1
Horse                                 212     200     200   2.6 x 2.1 x 0.7
Longhorn                              200     200     200   2.1 x 1.5 x 1.8
Cross                                  24      24      24   0.1 x 1.3 x 0.6
Telegraph pole                         72      20      20   0.3 x 7.5 x 1.6
Water stop                            492     268     268   8.6 x 12.4 x 12.4
Ore bucket                             52      52      52   1.2 x 2.3 x 1.2
Ore cart                              136     136     136   1.3 x 1.2 x 0.8
Barrel                                 32      32      32   0.6 x 0.9 x 0.6
SITE Sundown Trestle rim to rim (-1708..-1596): 7204 4020
SITE Washout Trestle approaches (truss gap -621..-590): 948 932
```

Notes on the table:
- `count.ts` measures the Narrows truss in the prototype's ±10 m, 9 m form. P5's ±12 m, 10 m form has the same counts (`trusscheck.ts`).
- The tunnel portal is measured with the legs at ±12.8 m, and the tunnel set with P10's posts (centres at ±9.975 for a ±9.1 m corridor).
- The arch's bounds include the talus. The wagon's are with the bonnet arching up (the first prototype had it upside down).
- The scenery saguaro is a builder test; the scenery kinds are the atmosphere owner's (section 8).
- Production targets for the heavy items: hero saguaro 1,600 / 600 / 240, wagon 450 / 160, longhorn 120, horse LOD1 50.

## Appendix B. Measured clearances (`clear.ts`, `corridor.ts`, `gatecheck.ts`)

| Point | Clearance from the nearest corridor |
|---|---|
| Depot platform, west end (42, −226.5) | 82.5 m |
| Depot body, south-west corner (77, −218.5) | 100.5 m |
| Water tower (8, −221), r 5 | 55.7 m |
| Windmill (−120, 60), r 6 | 52.6 m (circuit) |
| Church, tower (12, 194.4), r 2.3 | 36.3 m (circuit) |
| Church nave, south-east corner (17, 216) | 26.1 m (circuit) |
| Boot Hill (−40, 192), r 22 | 13.1 m (circuit) |
| Boot Hill, LAYOUT's box, south-west corner (−64, 214) | 4.4 m (circuit) |
| Stockyards, north-west corner (−314, −106) | 16.2 m (circuit) |
| Stockyards, north-east corner (−226, −106) | 48.2 m (sprint; circuit too) |
| Stockyards, south-west corner (−314, 10) | 22.4 m (circuit) |
| Adit (−1219, −604), r 3 | 26.6 m (sprint, s 1,740) |
| Tram tower, north (−1166, −590), r 3 | 5.4 m |
| Tram tower, south (−1166, −554), r 3 | 5.7 m |
| Tram towers' feet nearest the road, r 0.175 | 5.3 m (north) / 5.7 m (south) |
| Sundown Arch's inner faces (P4), road to 6.5 m | 10.3 m (north) / 5.4 m (south) |
| Washout piers' feet | 5.7 to 6.3 m |
| East-rim saguaro (−1525, −592), r 2 | 21.0 m |
| Wagon camp (−3000, −700), r 40 | 99.1 m |
| Water stop (−3240, −446), r 6 | 89.9 m |
| West boardwalk edge behind the grid at full width (x −14.1), z 56 / 64 / 72 / 80 | 4.4 / 3.7 / 3.6 / 4.5 m (circuit) |
| The same narrowed (x −14.7), z 56 / 64 / 72 / 80 | 5.0 / 4.3 / 4.2 / 5.1 m |
| East boardwalk edge (x 14.1), z 72 / 76 / 80 | 4.4 / 3.8 / 2.9 m |
| Feed barn front (x −17.2), z 60–74 | 6.6–7.1 m |
| House, porch posts (x −14.8) / front wall (x −17.2), at z 82 | 5.6 / 7.9 m |
| East false front (x 17.2), z 60–72 | 7.5–8.4 m |
| The line x 17 at z 88 / 92 / 96 | 3.1 / 1.3 m / inside the circuit's corridor |

**Corridor half widths:**

| Where | Corridor |
|---|---|
| Washout, s 870 | ±9.15 |
| Tramway, s 1,690 | ±9.22 |
| East portal, s 1,758 | ±9.26 |
| West portal, s 1,966 | ±9.10 |
| Narrows, s 2,226 / 2,260 / 2,296 | ±10.20 / ±9.10 / ±9.81 |
| Arch, s 2,554 | ±9.13 |
| R2, s 3,034 | ±9.14 |
| Sundown Leap run-up, s 2,070–2,086 | ±9.25 to ±10.71 |
| Gully gate run-up, s 940–964 | ±10.07 to ±11.58 |
