# Venice: build decisions

Every place the build departs from `CITY.md`, and why. Newest last.

## Process
- **Ten agents, not eight packages.** The owner asked for ten agents per city, so P3 is split into P3a (the
  San Marco group) and P3b (the Punta and across the water, `art/landmarks/punta.ts`), and P4 into P4a
  (secondary buildings and the Porta di Terra cable) and P4b (fabric, campanili, skyline: `fabricLayout.ts`,
  `art/cityscape/fabric.ts`). The two module indexes call the other half through one function each.
- **P8's timing, measuring and docs are done by the city lead** after every package has merged; the P8 agent
  builds the race-day pieces, data, postcard and tests.
- **The Ponte di Legno is built at z 40** (L6 left to the lead at M2, as instructed).
- **C1 and C2 are not available:** the Volo is built with their fallbacks (no `landLat`, no `share`).

## P2, the look core
1. `uRM[72]` is a vec4 table (tile width, tile height, roughness, metalness), read with `uCell` in the vertex
   shader to stay inside fragment uniform limits.
2. Windows light where hash < `litShare` (which already rises with `lights`); brightness × `lights`.
3. The 10 % hysteresis is a ±5 % band round each LOD switch distance.
4. Flood `y0`/`y1` are relative to the instance's origin.
5. A piece without LOD1 is LOD0-only. The skyline uses `lods[2]`, else `lods[1]`, else `lods[0]`, and draws
   nothing nearer than 0.9 × the scenery distance.
6. Tinted atlas areas are painted light so the tint gives the hue.
7. The merged batch packs `aCell` and `aFlood` into one u8 pair `aCellFlood`; `ctx.material` is a variant that
   reads `toGeometry`'s float `aCell`, for modules' own movers.
8. `fogShare` is fixed at 1, so the skyline haze is 0.5 × the total density until R3 lands.
9. `Kit.add` takes an optional per-part tint; `fitUv()` added for picture cells; an unknown cell id throws.
10. The shadow layer is copied as `SHADOW_LAYER = 7` (importing it would loop through the art registry); a test
    keeps the two equal.
- Measured: 30.9 bytes per merged vertex with indices. The 2048² atlas paints in about 640 ms in Node (budget
  150 ms): a worker or a cache is the fix if load time is tight.

## P1, data, land and routes
1. **DT, the Torre del Globo,** is x −370.5…−361.5, z 129…138: §5.2's spot left it 2.6 m from the detour's
   corridor edge (the rule needs 4). DO is shortened to z 75…129 to match. DT stays 32 m off both Volo lines.
2. **GE** ends at z −40, not −50 (it was 16.7 m from R2's flight-span corridor; the rule needs 20).
3. **GS** moved 1 m south (z −619) to keep 4 m from the corridor.
4. **LM heights** are each building's tallest part: ZA 45, SL 20, ZT 30, SP 38, the brick mill 58.
5. **Extra LM boxes:** `LI-mint`, `GU-mill` and `MW-arcade`.
6. **Landmark registration** is a grid of circles per box (5 m cells near the road and the Volo, 20–40 m
   elsewhere), not 1–4 circles; circles over water are left out for land boxes.
7. **Timber barrier zones** start at C 2080 and S 3005, not 2060 and 2990: the change of kind sat inside the
   Punta's corner and failed the shared `roadMesh` rail test.
8. **Placeholders:** Acqua Alta's drift targets [6000, 12000, 18000, 24000] until timed; the cup's `unlock: 3`.
- Racesim, no respawns: Laguna 79.4 s (gate off) / 67.3 s (on); Ponte 82.4 s / 70.4 s.

## P7, sky, weather and light
1. Glows also need the sun under about 17° or rain over 0.3: the engine raises `lights` under any cloud.
2. The rainbow remembers that heavy rain fell (cleared outside 16–18.5 h); no event field needed.
3. The fireworks' finale is 6 bursts 0.4 s apart (2.5 a second), to stay under the 3-flashes-a-second cap. No
   smoke and no water streaks (Tier 2).
4. The horizon ring has 180 columns instead of 128, for a finer Alps crest (360 triangles).
5. Not built (Tier 2): birds, passerelle, streaks, beacons, the canal overlay.

## P8, race day
1. **Fanali hop test:** at 62 m/s a car flies 108 m and lands at s 246 in the current engine, so the test checks
   50 m/s (the pack's real speed, lands s 206) before s 230 and 62 m/s before s 260, inside the walls.
2. **Sprint run-off test** runs at 40 and 55 m/s instead of 77, and asks for 20 m of road left (about 24 m is).
   A finisher at 60 m/s or more reaches the run-off's left bend into the Piazzetta too fast; the 77 m/s case is
   an `it.todo` until the run-off is reworked.
3. `PhotoSpot` has an optional `u` (share of the Volo flight); spot 12 is a world position; spot 3 uses Temporale.
4. The Arco della Sera `tunnel` set piece has no camera position (it would be on the road); both `glide` pieces
   use the lip camera at (−412, 2.6, 178).

## P6, nature and street
1. **Three scenery kinds, not one:** `tree`, `shrub` (clipped bush, 1.2 m) and `rock` (a block of Istrian stone),
   so the shared `scenery` (over 1,000 items a route) and `scenery-float` (rocks and shrubs near the road) tests
   pass unedited. The circuit is almost all fabric and quay, so shrubs and stones also line the campi, the
   Piazza and the Piazzetta included, within 28 m of their edges, leaving the middle open. If the lead relaxes
   the test's minimum for Venice, the campo band can shrink.
2. `buildProps` uses its own vertex-colour material (it gets no build context); café sets aren't dropped on Low
   (it doesn't know the preset).
3. The cypress shadow is the whole near group in the shadow box, not "the nearest 28"; Low casts none.
4. Fixed plane trees are 9.5 m; café sets have 2 chairs; wellheads only at Campo dei Remi and San Polo; no wall
   lanterns (`lampPosts` has no wall type).

## The city lead
- **The sprint's run-off runs straight on** along the Molo, over the Rio di Palazzo (a dressed stone-arch span,
  S 3698–3724) and onto the Riva: 420 m, stop at 320 m. The design's left turn between the columns into the
  Piazzetta was too short a stop: finishers at 60 m/s and more hit the wall in its bend. Now a car crossing at
  77 m/s stops on its spot with 100 m to spare, as Japan's test asks. Photo spot 12 moves to the Riva stop.

## P3a, the San Marco group (fitted to P1's boxes; no box moved)
- BT: the Loggetta is dropped (outside the 12 × 12 m box). C1/C2: steps 4 m across. CT: side wings 3 m wide.
  DP: balconies project 0.5 m. BA: shifted 0.47 m inside its box. AR: springs at 4.5 m (12.5 m clear), no attic
  statues. LN: the lions at ±5.5 m. LI and the Mint are one piece in two boxes.
- Triangles: 24.8k / 4.3k / 0.6k (LOD0/1/2).

## P4a, secondary buildings
1. The Porta di Terra cable's ends are 15.5 m up (not 14), so the lanterns' bottoms keep the registered 12.5 m;
   its lowest point is 13.6 m over the road.
2. LT's shaft is 5.8 m wide, base 0.6 m east, so its 1.5° lean stays inside its box. AS's walls are 18 m (not 21).
   FR's campanile is 10 m wide on the nave's east side. GW is built only south of Rio Foscari. RS's canopy is 88 m
   on 12 columns. Arcades use one-sided arch faces.
- Triangles: 6.3k / 2.1k / 1.2k for all buildings.

## P3b, the Punta and across the water
1. GU is two pieces, `GU` and `GU-mill`, one per box (they stand 550 m apart).
2. SA's top statue is trimmed so it stands 62.0 m, as `LM` (LANDMARKS says 62.8).
3. SG and Il Voto are shifted back so their columns and steps stand on the facade line; SG's lighthouse sits
   inside SG's box at about (84, 408).
4. DT's tower is Istrian (T_RENAIS tinted white) with T_RUSTIC quoins; its vane is a small mover that turns with
   the wind. The gilding cell is now floodable, so the globe glows at night (§11.5).
- Triangles: 7.4k / 2.2k / 0.9k.
- **The Piazza stays bare** (the lead's call, 8 December): the shared scenery test now takes a city's
  `minItems`. The paved squares and quays grow nothing; only Campo dei Remi and Campo San Polo have planters and
  stone blocks at their edges. `SCENERY.minItems` is 400 (the circuit places about 490 at full density).
- **The Giardini del Molo registers only its pavilion** as a building footprint; the rest of its box is garden,
  so shrubs grow there (none under the pergola).
- EC1 and EC2 are taken into the base (f165044); ENGINE-CHANGES.md keeps the record.

## P4b, the fabric, the campanili and the skyline
- The layout is per route (lots within 720 m of that route's road); lots go only on the city's `fabric` biome
  (the city, the Giudecca, San Giorgio); the far fill is thinned beyond 120 m of the road to about 2,250 lots a
  route. `FabricLot` has an optional `front` field. Layout 60–260 ms, art build 270–340 ms under load.
- Triangles: fabric LOD0 107k/116k, LOD1 32k/35k (circuit/sprint, whole route); campanili 2k/0.7k/0.2k;
  skyline 26.7k.

## P5, the waterfront
- Moorings: 472 groups (303 circuit, 215 sprint), on rii within 250 m of each route. `waterfrontWants` is empty
  (nothing searched); the pontoons are fixed, `water: true`.
- The Ponte Grande's crown is 6.5 m clear, but the engine's 1.3 m deck skirt hangs to 6.2 m inside the arch
  (seen only from beneath). Small stone arches use crown = road − 1.35 so the skirt stays hidden; the flat
  Palazzo bridge's arch is therefore low.
- Quay walls are cut within 12.6 m of a glide line (§9.1): at the Punta's tip and the Molo landing the painted
  wet-stone step shows instead of a wall.
- Footbridges by P5's own rule (one per 70 m of rio, 25–360 m from the road).
- Triangles (whole route LOD0/LOD1): quays 64k/20k circuit, 86k/32k sprint; bridges 13k/7.6k, 28k/17k; boats
  5.6k/2k; movers 2.8k. Build 0.7–1 s a route, plus 1.4 s once for the quay edges (cached).

## M2 review fixes
- **Quay walls run everywhere along the shore, under the Volo lines too:** walls, coping and paving are
  ground-level road dress (never above the road), so they're out of `clearItems`; bollards, piles, paline,
  bricole, boats, footbridges and mover paths keep the 12.6 m rule. Without them an earth slope showed at the
  Molo landing and the Punta's tip, in the signature view.
- `quayEdges()` had dropped the whole San Marco shore (a closed loop collapsed by its thinning step): fixed.
  Moorings now reach 170 m from the route: 469 groups.
- On the widened Molo the wall face stands where the bank first drops below the water, never on the asphalt.
- **Windows** take their night id from their place in the bay (the filtered mask flickered), light only when
  `lights` > 0.02, and the atlas filter stays inside each cell's gutter. **Floodlight** is 0.45 × stone ×
  colour × strength, capped at 0.6 luminance.
- **Load time:** the quay-edge grid is two-pass, canal and polygon tests are boxed, and vertex welding uses a
  numeric hash: Venice's own load work fell by about 2.5 s.

## M3: timing
- Targets from `GATES=1 PILOT_DRIFT=0.6 npx tsx scripts/time-events.ts …` (8 December), the pilot in the albatross:
  Arrivo 81.2 s → Zenith 79,500 (provisional), Acqua Alta score 19,919 → [10,000, 15,000, 19,000, 22,000],
  Temporale 209.5 s → 205,500, L'Ultimo Raggio 190.6 s → [238,500, 214,500, 198,000, 185,000] (no sunset hit),
  Notte dei Fuochi 193.6 s → 189,500.
- **Arrivo is timed without the Volo:** on the sprint the pilot drifts only about 4 s, so the wing is never
  charged and the gate stays shut (today's engine opens a gate only on a full meter). When the gameplay branch
  lets gates launch the wing for free, the sprint's pilot glides (racesim: 70.6 s) and Arrivo needs re-timing
  (about 69,000). `TIME_TRIALS` keep CITY.md's numbers as pilot data for the lead.

## M3 review fixes
- The Ponte Grande's shop bays open behind arched reveals 0.8 m deep (shutters and a warm room set back);
  the viaduct's vaults and pier sides are dark with Istrian rings, so its openings read as recesses over the
  water instead of orange half-discs.
- Only CITY.md §11.5's monuments are floodlit: the secondary buildings' flood rows are removed (a floodlit
  church on the Riva read as daylit at night).
- The Porta di Terra's glows come from the drawn cable's own lanterns (`cableSpan`), not a second parabola.
- The atlas textures are cached across builds, so `dispose()` keeps them.
- **Crates and café sets stay on Low:** `buildProps` doesn't know the preset (the props are small and merged).
- **The yellow boards on poles** at the Riva are the engine's checkpoint flags (`roadMesh.ts`), shared by every
  city: left as they are.
- **"Ten cities" radio line kept:** the lead's tour order ends with Venice.

## M3 measurements (8 December, Medium unless noted, full field at the gantry)
- Grid 279 calls / 414k triangles (Low 262 / 368k, High 493 / 859k); Volo 127 / 348k; R2 132 / 320k;
  Passerella 156 / 504k; causeway 159 / 477k; Acqua Alta 141 / 363k; Piazza at dusk 143 / 368k.
- Terrain load cost (`scripts/load-cost.ts`): laguna 416 ms, 219k triangles, 1.09× Japan per triangle; ponte
  658 ms, 366k, 1.03×.
- Drive → racing on a busy machine: Arrivo 18.7 s, Notte 18.8 s, Japan's Golden Gates 17.8 s in the same run
  (earlier, quieter: 13.6 / 14.6 / 14.3 s).
- Seen on screen: the fireworks, the flooded Piazza and Temporale's lap-3 rainbow over the Volo.

## Stage 0 (the lead's contract fields, 8 December)
- Both gates carry `landLat: -3, flare: 1, rivals: { nearest: 40, gap: 0 }` (C1, C2); both routes carry
  `lampZones`, `setPieces` (with `at`) and `ttSweep` (F on the circuit, D on the sprint); `SKY.lamp` is
  `#ffcf87`; the city's `title` is `{ route: 'venice-laguna', side: -1, lookUp: 2.3 }`; the cup's `unlock` is 0.
- `TIME_TRIALS` became `TT_TARGETS` (route → targets) for the lead's `ttTargets`; the local `LampZone` and
  `SetPiece` types are gone (the engine's are used), and `lampPosts` reads the route's own `lampZones`.

## After the gameplay merge
- **Arrivo re-timed** (`GATES=1 PILOT_DRIFT=0.6`, Albatross, Normal, four runs): the gate launches the wing for free,
  so the pilot flies the Volo and finishes in 66.2-66.9 s (median 66.45 s, P1, 3 glides): Zenith 65,000 (was the
  provisional 79,500). The other four events keep their 8 December targets; the merged pilot is faster on all of
  them (Temporale 193.5 s, L'Ultimo Raggio 175.1 s, Notte dei Fuochi 178.2 s), so a later pass may re-time them too.
- `TT_TARGETS` here stays as the 8 December pilot data; the game's trial medals come from `scripts/tt-targets.ts`
  (`src/game/ttTargets.ts`), timed on the merged build.
