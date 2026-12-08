```

**Wet grip** is `lerp(1, 0.72, wet)`: E reaches 0.72, H 0.76 and D 0.94.

**F's `fog: -0.25` stays verbatim.** P7's test checks that `evaluate()` gives a finite fog density ≥ 0 for it. If the engine clamps it to 0, F is merely clear.

**Temporale's rainbow lands on lap 3's Volo**, because progress follows the leader: 0.9217 = 17.69 h, at lap 3's lip.

### 11.4 Weather, particles and small life (ATMOSPHERE §7–8, adopted with these limits)

Mist, the rainbow and the flood film switch on from the atmosphere state the extra's `update(time, atm)` receives; no `EventDef` field is needed. Photo mode at other hours may show them, and that is fine.

| Effect | When | Counts by preset | Draws |
|---|---|---|---|
| **Mist sheets** (caligo) | D, E, H | 120 × 40 m sheets: 8 / 24 / 32 / 40 (Low / Medium / High / Ultra) | 1 |
| **Rainbow** | laguna, hour 17.2–17.9, rain falling under 0.3 after it was over 0.6 | ATMOSPHERE §7.2's formula and colours. Test: top 18–26° up, bearing within 25° of the nose at lap 3's Volo | 1, every preset |
| **Acqua alta film** | laguna, hour 10.0–10.6, wetness ≥ 0.75 | a 190 × 72 m sheet at y 2.06 over the Piazza, `#5a6e66`, opacity 0.75; Low has no passerelle | 1 |
| **Passerelle** | with the film | about 40 timber walkways × 12 triangles | 1 |
| **Fireworks** | laguna, hour ≥ 21 | barges at (300, 330), (420, 340) and (520, 300); 1,000 / 2,500 / 4,000 / 5,000 sparks. **Photosensitivity cap: no large white flash more than 3 times a second; cap each burst's size** | 2 |
| **Birds** | always | gulls 24 (+8 perched), pigeons 60, swallows 16, bats 8 (at night), × 0.4 / 0.7 / 1 / 1.3 | 1 |
| **Leaves and fluff** | as ATMOSPHERE §8.3 | | 0 (they join the birds' draw) |

### 11.5 Windows and monuments (ATMOSPHERE §9.4–9.5)

- **Windows:** lit shares come from §6.1, through `veniceUniforms.litShare`.
- **Monuments are floodlit** through the atlas's flood rows, scaled by `lights`: the Campanile, the Basilica, the Palazzo dei Rombi, Bonaccia's dome, the Torre del Globo's globe (it blooms), the columns and the Chiesa dell'Isola.

### 11.6 Lamps, glows and streaks (ATMOSPHERE §9.1–9.3)

- **Lamp heads** come from `lampPosts(track)` (P1); P6 draws the posts.
- **Glows:** one billboard draw, using `VENICE_LAMP`. 250 on Medium, High and Ultra; 120 on Low.
- **Streaks:** one draw of water reflections under the lamps by the water. 24 / 64 / 96 / 96.
- **Beacons and the lighthouse cone:** one draw. Isola del Faro, San Giorgio's lantern, the channel bricole and the training ship's lights (recipe N).

All of them show at dusk and at night only (`lights > 0.05`). There are no road light pools (R2).

### 11.7 Signs (ATMOSPHERE §9.7, changed)

There is **no lettering anywhere**. Shop and café signs are plain colour panels or simple neon shapes (a gondola, a cup, a key), in the atlas's sign cells.

### 11.8 Sound (`audio.ts`; ATMOSPHERE §10, cut to the built API)

```ts
export const AUDIO: CityAudio = {
  place: () => 'harbour', // the amb_harbour stream on both routes
  beds: (r) => (r.id === 'venice-ponte' ? { coast: 0.45, forest: 0.15 } : { coast: 0.3, forest: 0.1 }),
};
```

**Cut:**
- the procedural bells, gulls and lapping water (they need R6);
- ATMOSPHERE §10.3's baked streams (made by the sponsor generation scripts, and new stream files would mean editing `public/*/index.json`).

**Sound stays off in every test.** No test creates an audio node.

### 11.9 The canal overlay (optional, M3)

Only if the budget allows (§3.4). P7 builds it last, behind a constant `CANAL_OVERLAY = false` by default.

---

## 12. Events, career, radio (P1 writes them verbatim at M1; P8 times them)

### 12.1 The Coppa della Laguna (`venice-cup`, bonus 15,000)

**The contract's rules** (GAMEPLAY §1):
- Every Venice race is career race 4 or later: eff 0.935.
- Only P1 advances. Non-race events need Gold.
- The fourth medal is Zenith.
- Classes are `['A', 'B', 'C', 'D']`, as Japan's.

| # | id | Name | Type | Route | Laps | Sweep | Rivals | Targets (ms) | Reward |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `venice-arrivo` | Arrivo | sprint | venice-ponte | 1 | B | mags, dario, nyx, rook, pia | [0, 0, 0, 69000] provisional | 4,000 |
| 2 | `venice-acqua-alta` | Acqua Alta | drift | venice-laguna | 2 | H | none (solo) | drift scores set from the pilot's score (P8) | 4,500 |
| 3 | `venice-temporale` | Temporale | circuit | venice-laguna | 3 | E | celeste, pia, mags, nyx, dario | [0, 0, 0, 212000] | 6,000 |
| 4 | `venice-ultimo-raggio` | L'Ultimo Raggio | sunset | venice-laguna | 3 | A, `deadline: 19.0` (= `sweep.to`) | none | [236000, 212500, 196000, 183000] | 8,000 |
| 5 | `venice-notte-dei-fuochi` | Notte dei Fuochi | circuit | venice-laguna | 3 | N | mags, nyx, celeste, dario, rook | [0, 0, 0, 185500] | 15,000 |

**`TIME_TRIALS`** (exported data; the starter car, the albatross):

| Route | Laps | Sweep | Targets (ms) |
|---|---|---|---|
| venice-laguna | 2 | F | [159000, 143000, 132000, 123500] |
| venice-ponte | 1 | D | provisional [88000, 79000, 73000, 68000] |

**Blurbs:** one plain sentence per event, about the light and the moment (no jokes about sacred places).

**Targets:**
- P8 re-times every target with `scripts/time-events.ts` once the routes and placements are in:
  - races: [0, 0, 0, 0.98 × the pilot];
  - sunset and time trials: [1.25, 1.125, 1.04, 0.97] × the pilot;
  - all rounded to 500 ms.
- Arrivo's target and the sprint's time trial stay provisional until the contract's crest flights land (today the R3 hop ends in a respawn).

### 12.2 Radio (`radio.ts`, Japan's format; GAMEPLAY §10 verbatim, all spoken by Tess)

| Group | Line |
|---|---|
| `start_venice-arrivo` | "Golden hour over the lagoon. Fly the Passerella, then the Volo brings you home." |
| `start_venice-ultimo-raggio` | "Three Volos before the sun goes. Every one is a medal." |
| `start_venice-notte-dei-fuochi` | "Last race of the tour. They've saved the fireworks for you." |
| `gateAhead_venice` | "Kicker's up on the Zattere. Stay off the brakes till the lip!" |
| `gateRefused_venice` | "Too slow for the Volo. The Punta's next: brake now!" |
| `rampAhead_venice-laguna` | "Ponte Grande, the big one. Keep it straight." |
| `rampAhead_venice-ponte` | "Ramp ahead. Stay flat out, the wing does the rest." |
| `glideClean_venice-laguna` | "Under the globe and onto the Molo. The whole Bacino saw that." |
| `glideClean_venice-ponte` | "That's how you arrive in Venice." |
| `glideRough_venice` | "Lean right as you cross the quay: the Molo runs east." |
| `landPerfect_venice` | "Straight down the Molo. That's the Volo." |
| `driftZone_venice-laguna` | "Campo dei Remi. Slide it: points count double." |
| `driftZone_venice-ponte` | "Porta di Terra. Drift the gate!" |
| `win_venice-notte-dei-fuochi` | "Ten cities. And you finished it on the Molo." |

There are no lines for Rook or Pia. The "Ten cities" line assumes Venice is the tour's last city; P8 checks this against `CITIES` order at integration, and the lead may reword it.

---
