import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
E = []
def r(old, new):
    E.append((old, new))

# E1: cross-reference
r("The pinned numbers in §4.6 were measured with `gp/final-check.ts`.",
  "The pinned numbers in §4.5 were measured with `gp/final-check.ts`.")

# E2: the time trials' skies
r("There are also two time trials, in recipes F and D.",
  "There are also two time trials in the starter car, meant for recipes F (the circuit) and D (the sprint). They need R11 (§2.3); without it they run in H and B.")

# E3: index.ts owner
r("| `index.ts` | yes | the `CityDef` `venice` | P1 (skeleton) → P8 (final) |",
  "| `index.ts` | yes | the `CityDef` `venice` | P1 |")

# E4: places.ts
r("`CLEAR` (§5.1's numbers), `GOLD`/`STONE` palette roles | P1 |",
  "`CLEAR` (§5.1's numbers), `GATE_DRESS` (§13.1), `PT_CABLE` (§8.1), `GOLD`/`STONE` palette roles | P1 |")

# E5: checks.ts
r("| `checks.ts` | yes | `landmarkChecks(track)`: check-only `FixedProp` footprints for every `LM` box, and `CHECK_KINDS` | P1 |",
  "| `checks.ts` | yes | `landmarkChecks(track)`: check-only `FixedProp`s for every `LM` box (kind `lm-<tag>`; AR and the Porta di Terra cable as arches, §7 and §8.1), and `CHECK_KINDS`, complete from the skeleton on: every `lm-<tag>`, `fabric`, `campanile`, `pt-cable`, `pylon-globo` and `board-punta` | P1 |")

# E10: kit.ts
r("| `kit.ts` | yes | the `CityKit`: composes `trees.ts`, `checks.ts`, `fabricLayout.ts`, `waterfrontLayout.ts`, `furniture.ts`, `raceday.ts` | P1 (final form, importing stubs) |",
  "| `kit.ts` | yes | the `CityKit`: `barriers` (§2.2), and the scenery and props composed from `trees.ts`, `checks.ts`, `fabricLayout.ts`, `waterfrontLayout.ts`, `furniture.ts` and `raceday.ts`. `props.sizes` lists every kind, check-only ones included | P1 (final form, importing stubs) |")

# E6: sky.ts
r("the recipes `A`–`H` and `N` (§12.2) | P1 (verbatim copy); P7 may tune it, with tests |",
  "the recipes `A`–`H` and `N` (§11.3) | P1 (verbatim, by M1); then P7's (changes only with tests) |")

# E7: events and radio
r("| `events.ts`, `radio.ts` | yes | the cup, five events, `TIME_TRIALS`, the radio lines | P1 (verbatim) → P8 (targets) |",
  "| `events.ts`, `radio.ts` | yes | the cup and its five events; `TIME_TRIALS` (data for the lead, §12.1); `RADIO` and `RADIO_PENDING` (§12.2) | P1 (verbatim) → P8 (targets) |")

# E8: raceday.ts
r("| `raceday.ts` | yes | the gate pylons and braking boards (`FixedProp`s), `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING`, TV bands | P8 |",
  "| `raceday.ts` | yes | `racedayFixed(track)`: the gate's pylons and the Punta's boards as check-only `FixedProp`s (§13.1); `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING`, `TITLE_SHOT` | P8 |")

# E9: art/raceday
r("| `art/raceday/*` | no | pylons, boards, pennants, the camera bands' extra (§13) | P8 |",
  "| `art/raceday/*` | no | the pylons and boards (`ArchPiece`s) and the pennant extra (§13.1) | P8 |")

# E11: kit row and barriers
r("| `kit` | §2.1 |",
  "| `kit` | §2.1; `barriers` below; no `snowPoles`; `props.brands` empty |")
r("The registry line **appends** `venice` to `CITIES`. The game's `FIRST_EVENT` (`CITIES[0].firstEvent`) does not change.",
  "**`kit.barriers`** (LANDMARKS §11; which road gets which kind is the routes' own `barrierZones`):\n"
  "- `stone: { colour: '#e7e0d0', cap: '#cfc6b2' }`: Istrian, on the causeway, the quays and the bridges;\n"
  "- `wood: { colour: '#6b4a2e' }`: the detour over the Ponte di Legno (C 2060–2420, S 2990–3350);\n"
  "- `concrete: { colour: '#b9b2a5' }`: the mainland start (S 0–200).\n"
  "\n"
  "The kit has no gate, gantry or road-end slots, so LANDMARKS §11's gate dress becomes Venice's own props (§13.1), the start gantry stays the shared one, and the road end is the sprint's `closure` (§4.3).\n"
  "\n"
  "The registry line **appends** `venice` at the end of `CITIES`, as the brief asks; the lead sets the final career order. The game's `FIRST_EVENT` (`CITIES[0].firstEvent`) does not change.")

# E12: R11
r("| R10 | confirm `renderer.info` counts a multi-draw as one call | the budget numbers | P2 measures it; if not, the chunk fallback (§6.5) |",
  "| R10 | confirm `renderer.info` counts a multi-draw as one call | the budget numbers | P2 measures it; if not, the chunk fallback (§6.5) |\n"
  "| R11 | a time-trial sweep per route, for the planned time trial (`ttEvent(routeId)` in the contract's docs takes the route's first non-sunset event's sweep) | the bora noon (F) on the circuit and the dawn mist (D) on the sprint | the default: H (Acqua Alta's sky) on the circuit and B (Arrivo's) on the sprint; `TIME_TRIALS` stays data |")

# E13, E14: cross-references
r("(§9.4, §11.4, §11.6)", "(§9.3, §11.4, §11.6)")
r("The skyline mesh keeps the Campanile's silhouette (§8.5).", "The skyline mesh keeps the Campanile's silhouette (§8.4).")

# E15: AR as an arch
r("spans the road at C 1125: an arch `FixedProp` with `arch: { half, clear ≥ 7.0, post }`, posts ≥ 2.5 m beyond the wall line, in the `stone` zone 320–1850 |",
  "spans the road at C 1125 (its west mouth at C 1135): the arch is 26 m wide and 12 m clear. Registered as an arch `FixedProp` (`lm-ar`), `arch: { half: 16, clear: 12, post: 3 }` across the road (check-world needs 6.5 m clear and posts 2.5 m beyond the wall line), in the `stone` zone 320–1850 |")
r("- Each box becomes 1–4 circles that cover it, with `height` = the landmark's height and `variant` = its tag.\n- They are drawn by nothing.",
  "- Each box becomes 1–4 circles that cover it, of kind `lm-<tag>` in lower case (`lm-bt`, `lm-sa`), with `radius` and `height` set (the landmark's height). The built `variant` is a number, so the tag goes in the kind.\n"
  "- AR's box spans the road, so it is registered as the arch above instead of circles.\n"
  "- They are drawn by nothing.\n"
  "- `placeProps` silently leaves out a fixed prop that comes within 4.5 m of a corridor, so Venice's own tests hold the raw lists to `CLEAR` (§16).")

# E16: the Porta di Terra cable
r("| PT1, PT2 | Porta di Terra towers | (−1505, −754), (−1505, −700), 12 × 12 | 24 m | brick, with lanterns; TV bands |",
  "| PT1, PT2 | Porta di Terra towers | (−1505, −754), (−1505, −700), 12 × 12 | 24 m | brick with Istrian quoins, a machicolated crown, swallow-tail merlons; TV bands. **The cable** (`PT_CABLE`, LANDMARKS §6): a catenary between the towers at 14 m, lowest 12.5 m over the road, carrying 5 iron lanterns; two thin strips in the ArchBatch; P7 adds the 5 glows. `checks.ts` registers it as an arch (`pt-cable`: centred between the towers, `half` 27, `post` 6, `clear` 12.5 over the road's height at S 1062; the `stone` zone) |")

# E17: props.ts
r("- it also draws P8's pylons and braking boards, which are `FixedProp`s. (FL and LN are P3's `ArchPiece`s; every waving pennant is P8's pennant extra, §13.1.)",
  "- P8's pylons and boards are check-only kinds too: P8 draws them itself as `ArchPiece`s (§13.1). FL and LN are P3's `ArchPiece`s; FL's banners are P8's pennant extra.")

# E18: E's storm key
r("### 11.3 The event recipes (`sky.ts`: ATMOSPHERE §6.1, verbatim)",
  "### 11.3 The event recipes (`sky.ts`: ATMOSPHERE §6.1, verbatim but for one number)")
r("{ t: 0.15, wet: 1, rain: 0.9, cloud: 1, fog: 0.3 },",
  "{ t: 0.15, wet: 1, rain: 0.95, cloud: 1, fog: 0.3 }, // rain 0.95, not 0.9: the card reads Storm (12.1)")

# E19: glows
r("- **Glows:** one billboard draw, using `VENICE_LAMP`. 250 on Medium, High and Ultra; 120 on Low.",
  "- **Glows:** one billboard draw, using `VENICE_LAMP`. 250 on Medium, High and Ultra; 120 on Low. They cover the lamp heads, the gate pylons' two lanterns (§13.1) and the Porta di Terra's 5 cable lanterns (`#ffb060` × 2.4, ATMOSPHERE §9).")

# E20: events
r("  - sunset and time trials: [1.25, 1.125, 1.04, 0.97] × the pilot;",
  "  - the sunset event: [1.25, 1.125, 1.04, 0.97] × the pilot (`TIME_TRIALS` records the same ladder, as data);")
r("- Arrivo's target and the sprint's time trial stay provisional until the contract's crest flights land (today the R3 hop ends in a respawn).",
  "- Arrivo's target and the sprint's time trial stay provisional until the contract's crest flights land (today the R3 hop ends in a respawn).\n"
  "\n"
  "**Through the day** (the brief: each city pins its cup's order in its own test). The cup opens with a golden-hour showcase, then starts the day again, as the Kagami Cup does: Arrivo ends at 18.6, then Acqua Alta 10.6, Temporale 17.8, L'Ultimo Raggio 19.0 and Notte dei Fuochi 22.4. After the opener, no event ends before the one before it.\n"
  "\n"
  "**Weather labels** (`weatherLabel`, pinned in Venice's test): Arrivo Clear, Acqua Alta Low cloud, Temporale Storm (needs E's 0.95, §11.3), L'Ultimo Raggio Clear, Notte dei Fuochi Clear.\n"
  "\n"
  "**The time trials** are the contract's (docs/GAMEPLAY.md B6): `ttEvent(routeId)` builds them from each route's first non-sunset event, and `scripts/tt-targets.ts` writes their targets into `src/game/ttTargets.ts`. Both are the lead's files; Venice never writes them. `TIME_TRIALS` is the pilot data the lead needs, and the skies are F and D only with R11.")

# E21: radio format and RADIO_PENDING
r("There are no lines for Rook or Pia. The \"Ten cities\" line assumes Venice is the tour's last city; P8 checks this against `CITIES` order at integration, and the lead may reword it.",
  "**Format:** Japan's, `const L = (id, who, text): RadioLine => ({ id, who, text })`, with ids `tess_ve_<group>_<n>` (for example `tess_ve_start_arrivo_1`) and `who: 'tess'`.\n"
  "\n"
  "**`RADIO_PENDING`:** `gateAhead_venice`, `rampAhead_venice-laguna`, `rampAhead_venice-ponte` and `landPerfect_venice` use plain groups the gameplay contract adds (`gateAhead`, `rampAhead`, `landPerfect`), which `tests/radio.test.ts`'s `PLAIN` doesn't list yet. They live in an exported `RADIO_PENDING`, and move into `RADIO` only once `PLAIN` has them. Until then the `CityDef`'s `radio` is `RADIO` alone, so the shared radio test passes unedited. The other ten lines use existing groups and scopes (event ids, route ids and `venice`).\n"
  "\n"
  "There are no lines for Rook or Pia. The \"Ten cities\" line assumes Venice ends the tour, and the lead sets the order. If Venice isn't last, use \"Fireworks over the Bacino, and every one of them is for you.\" P8 checks at integration.")

bad = []
for old, new in E:
    n = s.count(old)
    if n != 1:
        bad.append((n, old[:80]))
        continue
    s = s.replace(old, new)
if bad:
    for b in bad: print('NOT UNIQUE', b)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('applied', len(E))
