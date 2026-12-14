# P1 API: what Madrid's pure files export

All under `src/cities/madrid/`. Pure (no three.js) unless noted. Names are frozen; values may still be tuned.

## places.ts
| Export | Meaning | Signature |
|---|---|---|
| `MADRID` | terrain constants (river, park, plateau, bluff, stadium, rail, underpass with ramp 130) | `const` object |
| `CUESTA_Z` | z of the Cuesta valley (−60) | `number` |
| `CALDERA` | stadium frame: centre, semi-axes 84 × 76, pitch 37.8, plazas 52.4 / 51.4, `rim`, `north`/`south` portals (x, z, half 20.6, clear 11.2, soffit 3.6), `slot` (half 13.5, under 10.4), `standsFrom` 40, `grass`, `albero` | `const` object |
| `calderaRim(x)` | rim height above the plaza at x: `max(48·smoothstep(30, 72, |x|), 18)` | `(x: number) => number` |
| `CALDERA_LINE` | the sprint's gate line `{ start, target, apex: 8.3 }` (set apex 12 if E1 lands) | `{ start: [x,y,z]; target: [x,y,z]; apex }` |
| `CALDERA_LINE_CIRCUIT` | the circuit's gate line (apex 8.16) | same shape |
| `lineAt(z, line?)` | the design line at world z: its x, y and t (engine `glideShape`) | `(z: number, line = CALDERA_LINE) => { x; y; t }` |
| `GEMELAS` | twin towers: shafts at x ±52, z −1527, 36 m square, h 150, inner faces |x| 34, road 58.4, `bridge` (half 34, depth 9, height 7, underside y 100.4) | `const` object |
| `Place` | `{ x, z, y (ground), w (along x), d (along z), r (check radius), h, rot }` | interface |
| `LM` | every landmark's `Place`: caldera, lumbre, abanico, celosia, gnomon, gemelasW/E, globo, columna, alamedaPavilion, alamedaColonnade, diosa, telegrafo, puerta, ave, cine, jinetes, torrePlaza, arcos, templo, cuesta, ocaso, basilica, playa, puente, pasarela, telefericoEast/West | `Record<name, Place>` |
| `AVENIDA` | Avenida de las Luces frontages: x −790…−130, setback 14.5, heights 30–55, corner x's | `const` |
| `PROMENADE` | promenade x −1433 z 375–1173, canal walls (−1446 / −1494, 7 m), open edge, jet curtain, beach box, the Puente's land arch | `const` |
| `RAIL` | cutting z −1470 (half 13, depth 9, from x −1250), bridges at x 0 / −280 deck z −1483…−1457, pylons (off 14.7, 1.8 m, 3 m, r 0.9) | `const` |
| `UNDERPASS` | x 0, floor z −600…−500 at 41.8, ramp 130, slot −730…−370, lid (34 wide, slab 1.2, clear 6.9, plaza 49.9) | `const` |
| `TELEFERICO` | stations `from`/`to` and four `pylons` | `const` |
| `PUENTE` | z 900, x −1261.5…−1541.5, deck y 17 / 12 wide, pier centres, land-arch posts | `const` |

## land.ts
| Export | Meaning | Signature |
|---|---|---|
| `land` | the `Land` (seaLevel 0, waters, waterAt, fine, ground) | `Land` |
| `madridHeight(x, z)` | the height function (LAYOUT 3.1 + pond hollows) | `(x, z) => number` |
| `baseHeight(x, z)` | LAYOUT 3.1 without the hollows | `(x, z) => number` |
| `cityPlateau(x, z)`, `bluffToeX(z)`, `bluffTopX(z)` | plateau before cuts; escarpment foot and top x | functions |
| `biomeAt(x, z)`, `Biome` | one of canal, beach, terrace, garden, escarpment, dehesa, park, avenue, plaza, sierra, meseta | `(x, z) => Biome` |
| `treeDensity`, `regionNoise` | tree cover 0..1; shared noise −1..1 | `(x, z, f?) => number` |
| `waterAt(x, z)` | pond level inside a pond, 0 inside the canal walls, else null | `(x, z) => number \| null` |
| `WATERS`, `DIOSA`, `ALAMEDA`, `CANAL`, `alamedaD` | the two ponds (P4 draws them with `Water`), their numbers, the canal box | consts / fn |
| `GROUND` | ground colours (linear RGB triples) by ATMOSPHERE 2.1 name | `Record<string, [r,g,b]>` |

## routes.ts
`ROUTES` (`Record<id, () => RouteDef>`), `ROUTE_ORDER` (`['madrid-paseo', 'madrid-anillo']`), `paseoDorado()`,
`anilloCaldera()`, `PASEO` and `ANILLO` (control points `[x, z, y?][]`).

## checks.ts
| Export | Meaning | Signature |
|---|---|---|
| `CHECK_SIZES` | footprint radius and height of every check-only kind | `Record<kind, { radius; height }>` |
| `CHECK_KINDS` | the check-only kinds: `buildProps` draws nothing for them | `ReadonlySet<string>` |
| `checkProps()` | every check-only `FixedProp` (CITY.md 6.5 + 7.9) | `() => FixedProp[]` |
| `calderaChecks()`, `landmarkChecks()` | the two halves | `() => FixedProp[]` |

## sky.ts
`SKY` (`CitySky`, fogScale 1), `SKY_KEYS` (ATMOSPHERE 5.1 verbatim), `MADRID_LAMP` `'#ffc070'`, `MADRID_ALPENGLOW`
`'#ffb4a0'`, `BACKDROP` (the E3 ridge), `RING_CREST` (`segments` with a/b crest degrees, `sierra`, `over`, `under`,
`day`/`dusk`/`night` mixes), `GOLDEN_YAW` −0.6, `NIGHT_YAW` −1.8, `BASE_CLOUD` 0.2, weather keys `GOLDEN_DUST`,
`CALIMA`, `TORMENTA`, `SUNSET_DUST`, `BALDEO` (`WeatherKey[]`), `DUST` (per-key dust for E4).

## events.ts, radio.ts, audio.ts, index.ts
- `EVENTS` (`EventDef[]`, five), `CHAMPIONSHIPS` (`madrid-cup`), `FIRST_EVENT` `'madrid-hora-dorada'`,
  `ULTIMO_SOL_DEADLINE` 18.9, `ULTIMO_SOL_FACTORS`.
- `RADIO` (`Record<key, RadioLine[]>`), `RADIO_LATER` (gateAhead / rampAhead groups for later).
- `audio` (`CityAudio`).
- `madrid` (`CityDef`).

## kit.ts, trees.ts, furniture.ts (skeletons)
- `kit` (`CityKit`), `PROP_SIZES` (check sizes + furniture sizes).
- `scenery` (`SceneryKit`: kinds `plane`, `poplar`, `grove`, `pine`, `cypress`), `SCENERY_KINDS`.
- `FURNITURE_SIZES`, `furnitureFixed(track)`, `furnitureWants(track)` (empty; P4 fills).

## art.ts (three.js; stub)
`art` (`CityArt`): empty; P2 replaces it.
