
## 13. Race day (P8)

### 13.1 The gate's dress and the Punta's boards (`raceday.ts`, `art/raceday/`)

The built `CityKit` has no gate, gantry or road-end slots, so Venice dresses its gate with its own props.

**The spots** are `GATE_DRESS` in `places.ts` (P1). They were measured with `gp/synth-pylons.ts` against both routes and both `landLat` variants:

| Item | Centre (x, z) | r | Height | Where | Margin beyond the corridor* | Off the Volo lines − r |
|---|---|---|---|---|---|---|
| North pylon (`pylon-globo`) | (−438, 170) | 2.2 | 9.8 | the Zattere's quay, left of the road; C s 2005, S s 2932 | 8.2 m | 29.7 m |
| South pylon (`pylon-globo`, `water: true`) | (−432, 214) | 2.2 | 9.8 above the water | on a stone base in the Giudecca Canal, right of the road; C s 2011, S s 2938 | 12.1 m | 20.6 m |
| Board 1 (`board-punta`) | (−410, 170) | 0.8 | 2.4 | inside the Punta corner; C s 2043, S s 2970 | 7.8 m | 19.6 m |
| Board 2 (`board-punta`) | (−405, 168) | 0.8 | 2.4 | inside the corner; C s 2059, S s 2988 | 6.0 m | 19.7 m |

\* The corridor is the asphalt plus the 2.6 m shoulder; check-world needs 4 m.

- **The pylons** stand 15–20 m before the lip (C s 2025, S s 2952), one each side of the road. The car drives between them, then launches.
  - They are under 10 m tall, so the 28.6 m rule doesn't apply. They keep 12.6 m + r from both lines.
- **The boards** stand after the lip and before the corner's peak (C s 2063, radius 20 m), on the inside (left) only (L7). A player who reaches them has already flown or been refused.
- **The fabric** keeps 3 m clear of every spot (P4 reads `GATE_DRESS`).

**The pylon** is LANDMARKS §11's, shortened to stay under 10 m (about 400 / 60 triangles):
- a rusticated Istrian base, 3 × 3 × 2.0 m;
- a 2.2 m square shaft, 4.6 m tall with rusticated corners;
- a 0.35 m cornice and a 0.45 m drum;
- a gilded globe, r 0.95, its centre at 8.35 m;
- a small bronze sail vane on top, 0.45 m. It stays still (the ArchBatch is static); the pennant on it waves instead;
- a lantern under the globe (P7 adds its glow at night).

The south pylon's base runs down to the canal bed under the water. It is registered with `y: 0` (the water) and `water: true`, so its height is measured from the water and its top stays under y 9.8. (Without `y`, the engine would measure from the lowest ground under it, the canal bed.)

**The boards:** a 1.6 × 1.2 m panel of red-and-white chevrons pointing left, on two posts, 2.4 m to the top. No digits and no text.

**What the gate does not get:**
- no festoon across the road (§5.2);
- no gantry recolour: the built kit has no gantry slot, so the start gantry stays the shared one.

**Registration:** the four spots are check-only `FixedProp`s from `racedayFixed(track)`: kind `pylon-globo` (`radius` 2.2, `height` 9.8) and kind `board-punta` (`radius` 0.8, `height` 2.4). Both kinds are in `CHECK_KINDS`. P8 draws them as `ArchPiece`s. Both routes pass the gate, so both get all four.

**The pennant extra** (P8; 1 draw on every preset) is double-sided cloth quads that wave in the vertex shader with `uTime` and `wind`:
- three great banners on the flagstaffs FL, plain red with a gold border and no emblem, at the staffs' tops from `LM.FL`;
- a short swallow-tail pennant in `#8e1b1b` and `#d4af37` on each pylon's vane.

### 13.2 The Volo's tuning (`VOLO_TUNING`)

`VOLO_TUNING = { landLat: -3, share: true, flare: 1 }` (§2.3, C1 and C2).
- P8 writes `landLat` and `share` into both routes' gate defs only once the contract's `WingGateDef` has the fields. The type-checker refuses them before that.
- `flare` belongs to the contract. Venice records the value its numbers were measured with.
- When C1 lands, P8 re-pins §4.5's gate numbers with `landLat −3` (the target moves 3 m north) and turns on the landing tests (§16).

### 13.3 Replay set pieces (`SET_PIECES`, data until R1)

GAMEPLAY §5.2 is adopted. `raceday.ts` exports the set pieces per route as `{ s, kind, at? }`; the director uses them once R1 lands.

| Route | s | Kind | Camera spot (world) | Frame |
|---|---|---|---|---|
| venice-laguna | 200 | `low` | (230, 2.6, 130), 0.6 m above the Riva's stone | west: the pack coming off the Fanali hop, the prisons and the Palazzo dei Rombi right, the Bacino left |
| venice-laguna | 1135 | `tunnel` | the Arco della Sera's west mouth | east: cars bursting out of the arch's shadow, the Basilica at the far end |
| venice-laguna | 1261 | `crane` | (−333, 40, −120), over water | south: R2's climb between the shops, Ring C, Bonaccia's dome beyond |
| venice-laguna | 2025 | `glide` | the Volo sequence (below) | |
| venice-ponte | 500 | `low` | (−2006, 0.5, −720), at water level north of the causeway | the pack coming off La Passerella, the Isola del Faro beside them |
| venice-ponte | 1052 | `tunnel` | (−1500, 3, −742), on the north shoulder inside the Porta di Terra | back west as the pack funnels through |
| venice-ponte | 2420 | `crane` | (−690, 30, −150), over the Rio di San Polo | south-east along R3's flight through Ring D |
| venice-ponte | 2952 | `glide` | the Volo sequence | the sprint's last 10 s |

**The Volo sequence** (the `glide` set piece):
1. **The lip,** 1.5 s before to 0.5 s after: low at the road's edge at (−412, 2.6, 178), looking west-south-west along the Zattere (into the sun in recipe A). GAMEPLAY put it at (−412, 2.6, 160). It moves to the road's edge because from there the north pylon would hide the approaching car.
2. **u 0.1–0.45:** `glideSide`, 10.5 m right of the car, 3 m ahead and 2.2 m below, FOV 44. The car is framed against the Punta, with the globe above and behind it.
3. **u 0.45–0.8:** the chase framing, with the Campanile about 9° left of the nose.
4. **u 0.8 to 1.5 s after touchdown:** `glideFront` from (−200, 2.6, 108), low in the landing crowd, looking west.

**The tour's last replay** (only if Venice ends the tour): after a win in Notte dei Fuochi, the results replay starts at lap 3's Volo. This needs R1; without it, the director chooses.

**`TITLE_SHOT`** (data; the title shows the first city's grid): `{ route: 'venice-laguna', side: -1, lookUp: 0.2, hour: 18.6, sunYaw: 0.16, baseCloud: 0.22 }`. It looks west from the Molo at the columns, the Libreria, the globe and Bonaccia's dome against the sunset (LAYOUT 4.5, ATMOSPHERE 6.1).

### 13.4 Photo spots (`PHOTO_SPOTS`, data)

GAMEPLAY §6 is adopted with §14's names. Photo mode reaches 40 m from the car, and the hour is the event's. P8 uses these spots for the screenshots.

| # | Pause | Look | Best event | In frame |
|---|---|---|---|---|
| 1 | the circuit grid, beside the car | left, north | Notte dei Fuochi | the Campanile d'Oro just right of the Colonna del Timoniere; the Colonna del Cavalluccio before the Palazzo dei Rombi's arcade; the crowd |
| 2 | the Volo at u 0.3, the camera 25 m to the right | back at the car | L'Ultimo Raggio, lap 1 | the car mid-air under the Torre del Globo's globe, Bonaccia's dome behind, the low sun |
| 3 | the Volo at u 0.5 | down the line | any | the whole waterfront, the car small over the water, the flotilla below |
| 4 | Ring B at u 0.58, behind the car | through the ring | Temporale, lap 3 | the Campanile in the ring, the rainbow ahead-left |
| 5 | R2, 30 m into the flight | back at the car | L'Ultimo Raggio | the car flying at the lens over the Grand Canal, the shops, the sun behind the camera |
| 6 | the Piazza, C s 1150 | east, back at the arch | L'Ultimo Raggio | the car bursting out of the Arco della Sera's shadow, the Basilica's domes beyond |
| 7 | the Fondamenta dei Greci, C s 480 | east, across the rio | Temporale | the Torre Pendente, moored boats, laundry, rain |
| 8 | the causeway, S s 800 | east, along the road | the ponte time trial in D (needs R11); otherwise Arrivo | the sun on the Campanile's spire and the mist lifting (D), or the gold skyline (B) |
| 9 | the Riva, C s 250, low | east | Notte dei Fuochi | the moon over the Lido; fireworks 34–77° to the right and 19–40° up; lamp streaks; the training ship lit |
| 10 | the Piazza, C s 1050 | east | Acqua Alta | the flooded paving reflecting the arcades, the Basilica and the Campanile; the passerelle |
| 11 | the Molo, C s 2405 | west | Notte dei Fuochi | a car touching down in front of the crowd, the globe and Bonaccia lit behind |
| 12 | the sprint's stop, (25, 2.3, 56) | north | Arrivo, after the finish | the car on the Piazzetta, 85 m from the Campanile |
| 13 | La Passerella mid-flight, the camera 25 m to the left | back at the pack | Arrivo | six cars in the air over the causeway, the lighthouse behind them, the low gold sun |

### 13.5 TV bands

The TV planner never puts a camera inside a band (GAMEPLAY §5.2).
- **P3** adds the Campanile d'Oro (12 × 12 m, 98 m), the Torre del Globo, the two columns, the Arco della Sera's piers and the Portici's arcade piers.
- **P4** adds the Porta di Terra's towers.
- **P5** adds every bridge's arch.

Each module adds its bands through `ctx.addBands`, and P2's batch extra returns them all as its `bands`. Registered props (the landmarks' check-only props, the fabric near the road, the pylons) block cameras already. P8's test checks that GAMEPLAY's five bands are present.

### 13.6 Measuring and screenshots (P8)

**The plan** is `docs/cities/venice/measure-plan.json`, in `scripts/measure.mjs`'s fields:

```json
[
  { "name": "grid-notte-medium", "quality": "medium", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "grid-notte-low", "quality": "low", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "grid-notte-high", "quality": "high", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "volo-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 2000,
    "cam": { "pos": [-321.1, 13, 158.3], "look": [-224.1, 2.5, 121.1], "fov": 60 } },
  { "name": "r2-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 1261 },
  { "name": "passerella-medium", "quality": "medium", "event": "venice-arrivo", "at": "race", "s": 430 },
  { "name": "causeway-medium", "quality": "medium", "event": "venice-arrivo", "at": "race", "s": 800 },
  { "name": "acqua-alta-medium", "quality": "medium", "event": "venice-acqua-alta", "at": "race", "s": 1050 },
  { "name": "piazza-dusk-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 1050, "hour": 19.6 },
  { "name": "riva-notte-medium", "quality": "medium", "event": "venice-notte-dei-fuochi", "at": "race", "s": 250 },
  { "name": "postcard-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 0,
    "cam": { "pos": [140, 32, 395], "look": [0, 20, 80], "fov": 50 } },
  { "name": "title-arrivo-low", "quality": "low", "event": "venice-arrivo", "at": "title" },
  { "name": "title-arrivo-medium", "quality": "medium", "event": "venice-arrivo", "at": "title" },
  { "name": "title-arrivo-high", "quality": "high", "event": "venice-arrivo", "at": "title" }
]
```

- The first eight race shots are the budget views (§17). Every Medium race shot must meet §17's targets.
- Run at most 2 browsers at once.
- Report each milestone's Medium grid and mid-race numbers (the brief's report format).

**The screenshots** (at most 8 JPEGs, quality 80, ≤ 300 kB each, in `docs/cities/venice/shots/`, overwritten at each milestone):
1. `grid.jpg`, the circuit grid at night;
2. `passerella.jpg`;
3. `volo.jpg`, the Volo's midpoint view;
4. `postcard.jpg`, the Molo from San Giorgio (LANDMARKS' `view-postcard`);
5. `r2.jpg`;
6. `piazza-dusk.jpg`, the Piazza westbound at dusk (LANDMARKS' `view-piazza-west`);
7. `acqua-alta.jpg`;
8. `riva-notte.jpg`, the fireworks and the lamp streaks.

Look at every shot against this file before each report (the brief's step 4).

### 13.7 The career card's land (`art/raceday/postcard.ts`)

The built `CityArt.postcard?(theme, scene)` draws a route's land on its career card, over the event's sky and water. Japan's `postcard.ts` is the model.
- **`canals` (the circuit):** the Bacino seen from San Giorgio. The Molo's quay line low across the card; the two columns; the Palazzo dei Rombi's long block to their right; the Campanile d'Oro rising left of centre with the Basilica's domes behind; Bonaccia's dome and the Torre del Globo's globe to the left.
- **`causeway` (the sprint):** the city across the lagoon from the causeway. The arcade's low arches running into the card from the left; the long roofline, with the Campanile d'Oro and four or five campanili; the Isola del Faro's lighthouse on the right.
- Silhouettes only, in the scene's `land` and `near` colours shaded toward its `haze`. A gold glint on the globe and the spire at golden hours; lit windows and lamps when `night`. No lettering.
- Any other theme draws nothing.
- **Test (P8's block):** record the calls on a proxy context, as `tests/postcard.test.ts` does: both themes draw, they differ from each other, and an unknown theme draws nothing.

### 13.8 Docs (P8)

- `DECISIONS.md`: every place the build departed from this file, and why.
- `CHANGELOG-ENTRY.md`: the player-facing entry for the lead.
- `ENGINE-CHANGES.md`: P1 writes EC1 and EC2; P8 checks it at M3.

---

## 14. Names and originality

**The rule** (BUILD-BRIEF, clarified on 7 December):
- Real geography keeps its real names.
- Every route, event, cup, building, bridge and venue gets an invented name.
- Famous modern buildings are never copied. Historic monuments may be stylised and re-proportioned.
- There is no lettering anywhere.

**Real geography (kept):** Venice, the lagoon, the Bacino, the Grand Canal, the Giudecca (island and canal), San Marco, Dorsoduro, Castello, Cannaregio, San Polo, the Zattere, the Molo, the Riva, the Punta, San Giorgio (the island), the Lido, Sant'Elena, the Giardini di Castello, the Alps and the Euganean Hills. Also the rii, fondamente and campi by their place names: the Rio di Palazzo, the Rio dei Greci, the Rio di San Polo, Rio Foscari, the Rio dell'Arsenale, the Fondamenta dei Greci, San Lorenzo, the Riva del Vin and Campo San Polo.

**Renamed buildings** (source name → the name in the game):

| Tag | Source name | In the game |
|---|---|---|
| DP | Palazzo del Doge | Palazzo dei Rombi |
| DO | Dogana da Mar | Magazzini della Punta |
| DT | the Dogana's tower | Torre del Globo |
| ZA | San Zaccaria | Chiesa dei Marinai |
| LT | the campanile dei Greci | Torre Pendente |
| AS | the Arsenale gate | Torri della Darsena |
| ZT | the Gesuati church | Chiesa delle Due Torri |
| FR | the Frari | Ca' dei Mattoni |
| SG | the church on San Giorgio | Chiesa dell'Isola |
| RE | the Pietà | Chiesa della Riva |
| GR | the Giardini Reali | Giardini del Molo |
| PN, PS | the Procuratie | Portici Nord, Portici Sud |
| VI | Villa Foscolo | Villa Brentella |
| C1, C2 | the columns | Colonna del Timoniere, Colonna del Cavalluccio |
| GU | the brick mill | Mulino Rosso |

**Invented names, kept from the sources:** Laguna d'Oro, Ponte Lungo, Coppa della Laguna, Arrivo, Acqua Alta (the event), Temporale, L'Ultimo Raggio, Notte dei Fuochi, Campanile d'Oro, Basilica delle Cinque Cupole, Torre dell'Ora, Arco della Sera, Santa Maria della Bonaccia, Il Voto, Ponte Grande, Ponte di Legno, Ponte dei Fanali, Ponte delle Sfide, Ponte del Silenzio, Isola del Faro, Porta di Terra, Campo dei Remi, La Passerella, Il Volo della Dogana, Palazzo delle Lanterne and Ca' Dorata.

**Rules for the art** (LANDMARKS §15 and LAYOUT 4.7, adopted):
- **No lettering** of any kind: no words, numbers or monograms on signs, banners, boats, the train, boards or screens. Signs are colour panels or simple shapes (§11.7). Mosaics are abstract, with no figures and no lettering.
- **No civic emblems.** No winged lion anywhere: the two lions are wingless, and the flags and banners are plain.
- **Generic transport:**
  - the vaporetti are white with a green band, with no livery or numbers;
  - the train is slate with a cream band, with no operator's livery;
  - the training ship is generic, white with one blue band.
- **No modern designs.** The station is a generic low hall. No 20th- or 21st-century bridge is copied. The mill has no clock and no name.
- **Re-proportioned monuments:**
  - the Campanile carries a winged sea-horse vane;
  - the Basilica carries bronze gulls;
  - the columns carry a helmsman and a sea-horse;
  - the clock tower shows stars and a sun.
- **No brands and no billboards** (`props.brands` stays empty). Nothing is copied from another game.

**In the code,** ids and kinds use the invented names or plain words (`venice-ponte-grande`, `pylon-globo`). The source tags (DP, DO, DT…) stay as tags.

---
