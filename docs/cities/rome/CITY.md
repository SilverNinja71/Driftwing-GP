# Rome: the buildable design (CITY.md)

This is the one document the Rome builders follow. It merges four documents in this folder: `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and `GAMEPLAY.md`. It fits them to three things:
- the game as it is now: branch `claude/cool-knuth-tk6bhd` in `/home/user/driftwing-gp`, in particular `src/cities/types.ts`, `src/cities/artTypes.ts`, `src/world/world.ts`, `src/world/propsLayout.ts`, `src/world/placements.ts` and `scripts/check-world.ts`;
- the gameplay contract (`gameplay/GAMEPLAY.md` §11);
- the build brief (`docs/cities/BUILD-BRIEF.md` in the game).

It ends with eight build packages (section 15), their integration order (section 16) and the critic's notes (section 17).

**Critic's pass (8 December 2026).** An adversarial review checked this file against the real engine (read only) and re-ran its numbers with the engine's own `Track`, validators, physics and AI driver (`critic/` in this folder). It fixed the audio contract, the registry lines, the TV cameras in the tunnel's cut, the budget's base, the effort (3.3 agent-days to about 2.0), four names and the cloth colours, and marked what waits for the gameplay merge. Section 17 lists every change and the open risks. Where section 17 and an older line disagree, section 17 wins.

## 0. Read me first

### Authority
- A value in this file wins over the four source documents.
- "Adopted" means: build that source section exactly as written, with only the changes this file lists.
- Anything a source says that this file contradicts is void. Section 14 lists every conflict and how it was settled.
- The build brief wins over this file, except on how Rome looks and plays.

### Sources
Paths are relative to `/tmp/claude-0/s/739445758018/scratchpad/`. The builders copy them to `docs/cities/rome/`.
- `cities/rome/LAYOUT.md`: the frame, terrain, both routes, the tunnel, bridges and where every landmark goes. It is the geometric anchor.
- `cities/rome/LANDMARKS.md`: the stone kit, every landmark, LOD, groups and placement.
- `cities/rome/ATMOSPHERE.md`: ground paint, trees, water, sky, weather, night, particles and sound.
- `cities/rome/GAMEPLAY.md`: events, flights, rings, crowds, hazards, set pieces, AI concerns and tests.
- `japan/DESIGN.md` §1: the framework's rules. Japan is the reference city, so copy its file shapes (`src/cities/japan/*.ts`, `tests/cities/japan.test.ts`).
- `gameplay/GAMEPLAY.md` §11 and `src/world/placements.ts`: the contract's `RampSite`, `RingSite`, `CrowdSite`, `RAMP`, `FLY`, `RING`, `validateRamps`, `validateRings` and `rampFlightZones`.

### Prototypes you may port
All are in `cities/rome/`.
- `scripts/romeRegion.ts` is the height function, with the Tiber, the hills and the basins.
- `scripts/romeRoutes.ts` has the frame `L()` and the route builders. Where it differs from the frozen point lists in LAYOUT §2, the point lists win.
- `scripts/romeLandmarks.ts` and `lm/` are LANDMARKS' prototypes; `lm/geo.ts` is the kit. `atmo/` holds ATMOSPHERE's tints, trees and solves.
- `gp/place.ts` validates every ramp and ring in section 5 under the contract; its last run passed with no problems.
- `city/` holds this file's own checks:
  - `colmove.py`: the Colosseum's move;
  - `gaps.py` and `overlap.py`: the landmark footprints;
  - `gatecrowd.py`: the gate crowd;
  - `aracoeli.ts`, `aracoeli2.ts` and `tube.ts`: the Aracoeli and the tunnel.

  Run the `.ts` files from the game folder with `npx tsx <path>`.

### Hard rules (the brief)
**Rome's files.** They are `src/cities/rome/**`, the one test file `tests/cities/rome.test.ts` and `docs/cities/rome/**`. Add one line each, appended, to:
- `src/cities/index.ts`: import `rome` and append it at the end of `CITIES`. Today the list is `[japan]` (the coast is gone, and "solmara" never existed on this branch); other cities may land first, so always append last;
- `src/cities/art.ts`: add `rome` to `ART` (today `{ japan }`).

**No engine change.** Rome builds and passes every check without one.
- The optional asks in section 2.3 are Tier 2. Each is a new file, or a new optional field with a do-nothing default, and is recorded in `docs/cities/rome/ENGINE-CHANGES.md`.
- Never touch:
  - `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts` and `src/audio/crowd.ts`;
  - the internals of `placements.ts`, and `save.ts`;
  - the package files, `vite.config.ts`, `.github/` and `public/*/index.json`;
  - CHANGELOG, README, PLAN and CREDITS. Write `docs/cities/rome/CHANGELOG-ENTRY.md` and `CityDef.credits` instead.
- `FIRST_EVENT` stays Japan's.

**Code only.** Everything is procedural geometry and canvas textures painted at load. No downloaded models or images, and no network or AI calls at run time.

**No sound in any test.** Browser runs are headless Playwright with `--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, and at most 2 browsers run at once across all packages.

**Original IP** (section 13):
- no lettering anywhere: signs are pictograms;
- no brand, logo, club, crest, real car make or copied modern building;
- no SPQR, fasces, eagles or civic crests.

**Naming.** Ids start with `rome-`. Radio lines use the scope `_rome` and its route and event scopes.

## 1. Rome in one page

### The city
Golden-hour Rome in travertine, ochre and terracotta:
- a wide avenue over the excavated Fori, with the Colosseum at its end;
- the white Vittoriano over Piazza Venezia;
- the Capitoline, with a road tunnel under it;
- the Tiber between high stone quays, with its island and bridges;
- the Circus Maximus as a chariot straight under the Palatine;
- the arches of the Arcus Neroniani at San Gregorio;
- umbrella pines, cobbles, fountains and ruins.

Far off are St Peter's dome and the Alban Hills, a volcano backdrop.

### The hero
The wing gate on the Fori avenue:
1. The kick is at circuit s 414, under a festival arch, the *apparato*.
2. A 210 m straight glide runs along the Colosseum's wall, 29.6 m from its cornice after the move in section 6.1, through Ring A.
3. The landing is at s 680, straight into the 380 m Giro dell'Arena drift round the arena's other side.

### Two routes
- **Circuito dei Fori** (`rome-anello`) is a 3,156 m circuit. Its order: the Fori avenue, the gate, the Giro, the Arch of Constantine, the aqueduct arch at San Gregorio, Porta Capena, the Chariot Straight in the Circus, the Tiber quay, the tunnel under the Capitoline, and the Piazza Venezia hairpin.
  - Three ramps: R0 at s 180, R1 through the aqueduct arch at s 1323, and R3 down to the quay at s 2263.
  - Two rings.
- **Corsa dei Trionfi** (`rome-trionfi`) is a 2,994 m sprint (the engine's `Track.length` is 3,060 m; section 5.2) over the same road in the same direction (sprint s = circuit s − 1603).
  - It starts in the Circus Maximus, where the whole field flies R2 10 s in.
  - It runs through the quay, the tunnel, Piazza Venezia, the gate and the Giro to the finish at San Gregorio.
  - Two ramps and two rings.

### Five events
The cup is the *Coppa del Travertino*:
1. **Ponentino** (named after Rome's evening west breeze): a circuit race at golden hour, and the first race.
2. **Sampietrini Bagnati**: a time attack at a wet dawn.
3. **Il Trionfo**: a sprint on a bright morning.
4. **Giostra di Notte**: a night drift.
5. **Tramonto sulla Cupola**: a sunset event. Beat the sun before it sets behind the great dome.

### Budget
- The brief's limit applies at two frames, the grid and mid-race with a full field: about 200 draws and 625 k triangles on Medium. The bottom-up estimate at the grid is about 196 draws and 625–640 k triangles, but it rests on an unmeasured base of about 70 draws. The reference city measured more than that (section 12.1), so P1 measures the base at M1, and the cuts in section 12.3 are chosen then, not at M3.
- Low is at most 160 draws (GAMEPLAY §9's estimate). If P1's M1 measure of the base rules that out, the limit becomes the coast's Low title, 173.
- Five merged landmark groups and a far group, instanced palazzi, six scenery kinds and one crowd draw.

### Scope
- Tier 1 ships by M3: 11 Dec, or 12 Dec at the latest. After the critic's cuts it is about 2.0 agent-days in eight packages built in parallel (section 15). The cut items wait in Tier 1b, built right after M3.
- Tier 2 is polish, started only once M3 passes.
- The flights (ramps lifting cars, gates opening on lap 1) need the gameplay branch (GAMEPLAY A1–A3) merged into the lead's branch. Until then the flight checks are pure (the contract's validators); the in-game ones run once it lands (sections 10.3 and 11).

## 2. Framework fit

### 2.1 Files and owners

All paths are under `src/cities/rome/` unless they start with `tests/` or `docs/`.

| File | Owner | What |
|---|---|---|
| `index.ts` | P1 | the `CityDef` `rome` |
| `names.ts` | P1 | every string a player can see or hear (section 10.1) |
| `places.ts` | P1 | pure data everyone imports: the frame (`P0`, `U`, `R`, `L()`), every landmark's centre, footprint, yaw and height after section 6.1, the cuts, the flight segments (`FLIGHTS`), the crowd groups and the photo spots |
| `terrain.ts` | P1 | the height function (a port of `scripts/romeRegion.ts`) plus section 4.1's cuts |
| `land.ts` | P1 | the `Land` |
| `routes.ts` | P1 | both `RouteDef`s with their ramps, rings and crowds (section 5) |
| `checkProps.ts` | P1 | the check-only `FixedProp`s (section 6.2), `palazzi()` and `EXTRA_KINDS` |
| `events.ts` | P1 | events, the cup, the weather keys' use |
| `radio.ts` | P1 | the radio lines (section 10.4) |
| `sky.ts` | P1 (P7 may tune values only) | `ROME_TINTS`, `AFTER_RAIN`, `clear()`, `ROME_LAMP`, the backdrop and the water look |
| `audio.ts` | P1 | the `CityAudio` |
| `kit.ts` | P1 | the `CityKit`: scenery (from `trees.ts`), props (`PropKit`) and barrier colours |
| `trees.ts` | P6 (P1 writes a stub) | the `SceneryKit` |
| `furniture.ts` | P5 (P1 writes a stub) | pure lists: `lampPosts(track)`, `lampHeads(track)`, `furnitureWants(track)`, `signs(track)`, `CAT_SPOTS` |
| `art.ts` | P2 (P1 writes a stub) | the `CityArt`, which collects every package's parts and extras |
| `art/stone.ts`, `art/geo.ts`, `art/groups.ts`, `art/g3.ts` | P2 | the material and atlas, the kit helpers, the group builder, and G3 |
| `art/g1.ts`, `art/g2.ts`, `art/far.ts` | P3 | G1 (without the Aracoeli and the north portal), G2 and the far group |
| `art/g4.ts`, `art/g5.ts`, `art/tunnel.ts` | P4 | G4, G5 (without the south portal), the tube, both portals, the lid (with its replay `bands`) and all ramp dress; the Aracoeli is Tier 1b |
| `art/fabric.ts`, `art/props.ts`, `art/crowds.ts`, `art/vexilla.ts` | P5 | palazzi, furniture (`buildProps`), visible crowds, festival banners; signs and cats are Tier 1b |
| `art/trees.ts`, `art/tiber.ts` | P6 | the six scenery shapes and the river's water mesh |
| `art/night.ts`, `art/mist.ts`, `postcard.ts` | P7 (P2 stubs them all) | lamp glows and the lamp-pool uniform, mist banks, the career postcards (`CityArt.postcard`); particles (`art/life.ts`) are Tier 1b |
| `verify/p1.ts` … `verify/p8.ts` | each package its own | a `CHECKS` record (section 15) |
| `tests/cities/rome.test.ts` | P1, written once | runs every package's `CHECKS` |
| `docs/cities/rome/**` | P8 (each package adds its notes) | this file, `DECISIONS.md`, `CHANGELOG-ENTRY.md`, `ENGINE-CHANGES.md`, `measure-plan.json` and `shots/` |
| `src/cities/index.ts`, `src/cities/art.ts` | P1 | one appended line each, with stubs, so Rome loads at M1 |

### 2.2 The built API Rome uses (no change needed)

**City definition and land**
- `CityDef`: `{ id: 'rome', name, place, tagline, land, routes, routeOrder, events, championships, firstEvent, radio, sky, water, backdrop, kit, audio, credits }`.
- `Land`: `height` (the ground before the roads carve it), `biome`, `trees`, `noise`, `seaLevel` (`null`), `waters`, `waterAt`, `fine` and `ground`.
- `WaterBody`: `{ id, kind: 'pond' | 'tarn' | 'river', level, ellipses?, edge?, colour, calm }`. It has no `line` or `half` field (section 4.3).

**Kits**
- `SceneryKit`: `{ kinds, radius, shadowless, bands, pick(biome, x, z, h, slope, r), scale(kind, v, far), drop(kind, scale, slope, biome) }`. There is no stretch field.
- `PropKit`: `{ sizes, wants(track), fixed?(track), brands? }`.
  - `FixedProp`: `{ kind, x, z, y?, rot, variant?, scale?, radius?, height?, water?, arch?: { half, clear, post }, underGlide? }`.
  - `PropWant` searches outward from `at` for legal ground.
- `CityKit`: `{ scenery, props, barriers?, snowPoles? }`.

**Audio** (checked against `src/cities/types.ts` and `src/audio/audio.ts`)
- `CityAudio`: `{ places: string[], place(route): string, beds(route): { water, trees } }`.
- `places` lists every place a city names. Each is a baked bed `public/audio/amb_<place>`, and `audio.ts` adds them to its streams. None is baked today (`public/audio/index.json` is `{}`), so the synthesised surf and pine wind play at the `beds` levels. A place with no bed costs nothing.
- `place` picks which of the city's places plays on a route.

**Art**
- `CityArt`: `{ sceneryGeometry(kind, lod), sceneryColour?(kind, t, out), buildProps(items, shadows): PropsBuild, extras(track, ctx): CityExtra[], postcard?(theme, scene) }`. Without `postcard`, the career screen's event cards show the event's sky over generic hills; Japan draws its own land (`src/cities/japan/postcard.ts`), and so does Rome (P7).
- `PropsBuild`: `{ group, update(time, lights), setShadows, loadBaked(), dispose }`.
- `CityExtra`: `{ object, update?(time, atm, camera), setShadows?(on), dispose(), bands?: BandLike[] }`. `bands` are circles `{ x, z, r, y0, y1 }` that the replay's TV cameras can't see through or stand in (`src/game/tvCams.ts`, `world.ts`'s `bands()`). An extra that stands near the road and isn't a prop must give them, or replay cameras see through it.
- `ExtrasContext`: `{ shadows, preset, renderer }`. `QualityPreset` carries `scenery`, `sceneryDistance`, `particles`, `far` and `shadowMap`.

**World build order** (`world.ts`):
1. the big water, hidden because `seaLevel` is null;
2. the backdrop;
3. the terrain;
4. the road;
5. `extras(track, ctx)`;
6. `placeProps(track)`;
7. `buildProps(props, shadows)`;
8. the scenery, which avoids props.

So `art.ts` keeps `ctx.preset` from `extras()` for `buildProps`, defaulting to Medium.

**Water.** The city draws its own water mesh, as Japan does with `new Water({ colour, ripple }, shape)`.
- `sceneryLayout` refuses a tree where `h < waterAt + 0.6`.
- check-world's `wet()` reads `waterAt` and `seaLevel`.

**The road shader** (`src/world/roadMesh.ts`) draws lamp pools when `roadUniforms.uLampSpacing > 0`:
- on the right, at lateral `hw − 1.2`, at s = spacing/2 + k·spacing;
- emissive `(1, 0.62, 0.3) × (pool·0.11 + streak·0.5) × uLights`.

Nothing in the game sets it today. Rome's lamp fallback does (section 9.5).

**check-world's rules.** At width 13 the corridor edge is 9.1 m from the centre line, and the wall line 9.5 m.
- Props stay at least 4 m from the corridor edge and at least 12.6 m from glide lines.
- Props over 10 m tall stay at least 28.6 m from glide lines.
- An arch's posts have their inner edge (`half − post`) at least 12.0 m from the centre line. The beam is at least 6.5 m over the road, and at least 4 m over a gate flight.
- `placeProps` silently drops a fixed prop that breaks a rule, so Rome's test asserts that none is dropped.

**Tests** run in vitest's `node` environment over `tests/**/*.test.ts`. Canvases are stubbed as `tests/cities/japan.test.ts` does: `vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) })`.

### 2.3 Engine asks (Tier 2), each with its Tier 1 fallback

None is needed for M3. Each, if built at all, comes after M3 as a new optional field or file with a do-nothing default.

**Value order:** E3, E7, then E1, E8, E10, E9. The rest only if time is left.

| # | Ask | From | Tier 1 fallback (what ships if it never lands) |
|---|---|---|---|
| E1 | `RouteDef.tunnels?: { from, to }[]`: terrain chunks and the scenery's ground use the natural height over a tunnel span, so the hill closes over the tube | LAYOUT §3.4 | the art-only lid (section 4.4) |
| E2 | the open quay: three changes outside Rome (a barrier gap, a fall into the river, its respawn). Lead only; it touches `race.ts` | GAMEPLAY §3 H1, §10.2.2 | the quay keeps `stone` barriers |
| E3 | per-route lamp zones with staggered pools on both sides | ATMOSPHERE §9.1, §12 | one `uLampSpacing = 30` while Rome is loaded (section 9.5) |
| E4 | set-piece cameras and a per-route title view | GAMEPLAY §5.2 | the set pieces stay documented photo spots; P8 frames the title shot with the existing camera |
| E5 | `ArchRun`: a run of arches over the road as route data | LANDMARKS §5.4, LAYOUT §3.4 | arches are `FixedProp`s with `arch`, drawn by Rome's extras (section 6.5) |
| E6 | gate dress: gantry colours `['#7A1F1F', '#EFE6D2']` and a road-end colour | LANDMARKS §9 | the default gantry; Rome's crimson-and-ivory cloths hang on the apparato arch |
| E7 | paving: sampietrini spans with their own tile and a per-city road tint | ATMOSPHERE §2.3 | the engine's asphalt. If `roadUniforms` already exposes a tint uniform, P7 sets `#4d4b4a` while Rome is loaded (counted like the lamp spacing); otherwise nothing |
| E8 | scenery rows: planes in lines along the quays | ATMOSPHERE §3.3 | §3.3's rows fallback in `pick` (section 8) |
| E9 | a city skyglow and the engine's lamp colour | ATMOSPHERE §5, §9 | the night keys in `ROME_TINTS`; `ROME_LAMP` colours Rome's own glows |
| E10 | an audio extra and `place(route, s)` for ambience that changes along the road | ATMOSPHERE §10 | one place, `'rome'`, with no baked bed: the synthesised beds play (section 9.7) |
| E11 | water opacity and foam (ATMOSPHERE's A6) and flow | ATMOSPHERE §4.1, §12 | Rome's own `Water` with colour and ripple only |
| E12 | extra wet-road light streaks for Rome's lamps | ATMOSPHERE §9 | the road shader's own pool and streak |
| E13 | a ridge backdrop (the Janiculum's skyline) | ATMOSPHERE §5.3 | the Janiculum is terrain (`JANICULUM` in the height function); the backdrop is the Alban Hills volcano |
| E14 | rivals lifting at the gate's lip (a rival-tune question for gameplay A) | GAMEPLAY §7 item 1, §10.2.3 | the current rival tune; P8 measures how often rivals make the gate (section 11) |

## 3. Look core (P2 builds it; everyone uses it)

### 3.1 The stone material `romeStone` (Adopted: LANDMARKS §1.1–§1.4)

**The material.** It is one `MeshStandardMaterial` with:
- a 1024² atlas of 16 cells of 256 px, painted on a canvas at load (LANDMARKS §1.2);
- `vertexColors`;
- `onBeforeCompile` with `customProgramCacheKey: () => 'romeStone'`.

**Per-vertex attributes:**
- `aCell`: the atlas cell;
- `aRM`: roughness and metalness;
- `aGlow`: the night-flood weight, from LANDMARKS §1.4's table.

That is about 40 B a vertex.

**Night.** The emissive is LANDMARKS §1.4's formula, scaled by the atmosphere's lights level. Rome adds no other material for landmarks. The tube, the portals and the Aracoeli use it too; the lid uses ground paint (section 4.4).

**Kit helpers.** They are ported from `lm/geo.ts` to `art/geo.ts`, with LANDMARKS §1.3's names:
- `openingBay`, `archOutline`, `ellipse`, `bendOnEllipse`, `column`, `stair`, the roofs, `lathe`, `slab` and `blk`;
- the `fine` tag, which marks parts that LOD1 drops.

### 3.2 LOD per preset (Adopted: LANDMARKS §1.5)

Each cell gives the distance to LOD1, then the distance to LOD2 or the cull.

| Preset | Groups | G3 |
|---|---|---|
| Low | 250 / 840 m | 336 / 840 m |
| Medium | 420 / 1400 m | 560 / 1400 m |
| High | 520 / 1750 m | 700 / 1750 m |
| Ultra | 680 / 2240 m | 900 / 2240 m |

The far group is always the same level and casts no shadow.

### 3.3 Groups and the frozen part API (P2's first commit)

```ts
// src/cities/rome/art/groups.ts (frozen in P2's first commit; everyone builds parts against it)
export type GroupId = 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'far';
export interface PartContext { land: Land; track: Track; preset: QualityPreset }
export interface GroupPart {
  group: GroupId;
  name: string;                       // unique: tests and budgets key on it
  /** world-space geometry with romeStone's attributes (position, normal, uv, color, aCell, aRM, aGlow);
   *  null when the part has nothing at this LOD */
  build(lod: 0 | 1 | 2, ctx: PartContext): THREE.BufferGeometry | null;
  shadow?: boolean;                   // default true; the far group ignores it
}
/** Merge parts by group and LOD: one mesh per group per LOD, switched by camera distance to the group centre
 *  (section 3.2), one draw (+1 shadow draw) per group in view. */
export function buildGroups(parts: GroupPart[], ctx: ExtrasContext, track: Track): CityExtra[];
export const GROUPS: Record<GroupId, { x: number; z: number; r: number; budget: number }>;
```

**Centres and LOD0 budgets** (Adopted: LANDMARKS §2):

| Group | Centre, radius | LOD0 budget |
|---|---|---|
| G1 Venezia–Capitoline | (20, 90), 270 m | 13.5 k |
| G2 Fori | (330, 260), 190 m | 4.3 k |
| G3 Colosseum | (580, 400), 220 m | 18.1 k |
| G4 Circus–San Gregorio | (330, 700), 250 m | 5.2 k |
| G5 Tiber | (−150, 470), 250 m | 8.6 k |
| far | | 5.0 k |

Three items outside the groups have budgets too:
- the tube: 2.8 k, its own mesh;
- the banners: 1.0 k, their own draw;
- the palazzi: 240/40 triangles (A) and 280/50 (B) per instance.

Each package's `verify` asserts that its parts' triangles per LOD stay within +10 % of their share.

**Who builds which part:**
- G3 is P2's.
- G1, G2 and the far group are P3's, except the Aracoeli and the north portal.
- G4 and G5 are P4's, plus the tube, both portals, the lid, the Aracoeli (a `g1` part) and every ramp dress. R0's dress is a `g2` part.

`art.ts` collects every package's `GroupPart[]` and calls `buildGroups` once. A package exports `parts(): GroupPart[]` and never edits another package's file.

### 3.4 Palette (sRGB)

| Role | Colour |
|---|---|
| Stone barrier, travertine | `#E8DCC4`, cap `#D2C4A6` |
| Wood barrier (the Circus) | `#9A6B3F` |
| Concrete barrier (the tube's dado) | `#BDB6A8`, cap `#D8CCB0` |
| Asphalt | `#3b3a38` (E7's fallback tint `#4d4b4a`) |
| Ground | ATMOSPHERE §2.1's table, Adopted (the circus biome `#8f9654` / `#b3a865`) |
| River bed | `#2a4536` |
| Quay wall foot | `#6b6a55` |
| Water | `#4f6e52` |
| Lamps | `#ffc27a` (`ROME_LAMP`) |
| Lit windows | `#ffcf8a` |
| Cloths and flags | crimson `#7A1F1F` with ivory `#EFE6D2` borders; gold `#D9A441` only as a thin fringe (at most a tenth of a cloth), so no cloth reads as the city's football colours (section 13) |
| Sign pictograms (section 7.3) | `#fff0d8`, `#ff4a3a`, `#ff7ab8`, `#ffb040`, `#4aff9a`, `#3cff6a` |

## 4. Ground and water (P1; the art by P4 and P6)

### 4.1 The height function (Adopted: LAYOUT §3 and `scripts/romeRegion.ts`)

**Ported as is:**
- `HILLS` and `JANICULUM`;
- `BASINS`:
  - the Circus at (186, 760): rx 250, rz 64, rot 0.49, y 10, edge 26;
  - the Forum Romanum at (205, 330): 150 × 56, rot 0.56, y 8.5, edge 10;
  - Trajan's forum at (175, 35): 70 × 42, rot 0.67, y 9.5, edge 6;
  - Caesar's at (214.0, 184.6): 60 × 18, rot 0.436, y 9, edge 6;
  - Augustus–Nerva at (313.8, 136.3): 80 × 24, rot 0.436, y 9.5, edge 6;
- the Tiber:
  - `TIBER` (the polyline), `TIBER_HALF` 40, `QUAY_W` 26, `QUAY_Y` 2.5, `PLAIN_Y` 15 and `RIVER_BED` −4;
  - `POOL` at (−268, 445): 66 × 118, rot 0.08;
  - `ISLAND` at (−272, 445): 27 × 92, top 9;
- LAYOUT's `fine` rule.

**Two additions:**

1. **`VITTORIANO_CUT`** (LANDMARKS §7.1). Over x −70…70 and z 94–230, the ground is clamped to at most `15.53 + top(x, z) − 0.6`. Here `top` is the monument's own stepped roof above its base (LANDMARKS §3.2).
   - The clamp is feathered over 6 m, and `fine` is true there.
   - It keeps the hill out of the monument without changing its outline.
2. **The arena basin** (LANDMARKS §7.3). It is a basin at the Colosseum's moved centre (section 6.1): `{ name: 'arena', x: 560.8, z: 425.3, rx: 43, rz: 27, rot: 0.4363, y: 8.6, edge: 3 }`.
   - Its floor is the Colosseum's base (14.6) less 6.
   - `fine` is true there.
   - It is seen from high cameras and through the arena's broken south side.

**`trees(x, z)`** returns 0:
- within 35 m of the centre line over circuit s 2595–2752 (the tunnel's cut);
- inside `VITTORIANO_CUT`;
- inside every landmark footprint, plus 1 m.

### 4.2 Biomes and ground paint

Adopted:
- LAYOUT's biome zones (the first match wins);
- ATMOSPHERE §2.1's ground table;
- ATMOSPHERE §2.2's paint rules 1–5.

Added:
- `inRiver` ground below the quay paints the river bed, `#2a4536`;
- the 2 m strip at the foot of a quay wall paints `#6b6a55`.

The other route's 14 m rule and the ground's veg and rock follow ATMOSPHERE §2.2.

### 4.3 Water

`seaLevel: null`. Rome is a dry city, and its river is a water body.

```ts
waters: [
  { id: 'tiber', kind: 'river', level: 0, colour: '#4f6e52', calm: 0.12 },            // its shape is waterAt (inRiver)
  { id: 'tiber-pool', kind: 'pond', level: 0, ellipses: [{ x: -268, z: 445, rx: 66, rz: 118 }], colour: '#4f6e52', calm: 0.07 },
],
waterAt: (x, z) => (inRiver(x, z) ? 0 : null),
// CityDef.water, the hidden big plane's look (required by CityDef):
water: { colour: '#4f6e52', wind: 0.30, calm: 0.10 },
```

**Rome's own water mesh** is P6's `art/tiber.ts`:
- One `Water` at y 0 covers the river's outline: a strip along `TIBER` at ±`TIBER_HALF`, with the pool's ellipse merged in.
- It is 1 draw with no shadow, at roughness 0.12 and ripple 0.12. The pool's 0.07 is data only: one mesh takes one value.
- It is drawn on every preset.

### 4.4 The tunnel (art only in Tier 1)

**Adopted: LAYOUT §3.4.**
- The south portal is at s 2595, (−124.9, 257.3), road y 14.9.
- The north portal is at s 2752, (−95.2, 111.1), road y 15.5.
- The tube's inner width is 20.2 m. Its walls stand 0.6 m behind the barrier line, 10.1 m from the centre line. The outer wall is about 10.7 m from the centre line.
- Vertical walls rise to 4.5 m, then a segmental vault rises to a 9.0 m crown.
- The concrete is pale, with a travertine dado.
- Lamps stand every 12 m at the springing line, on both sides.
- The barrier is `concrete` from 2585 to 2765.

**Changes:**

1. **The portals' openings follow the tube's segmental section** (LANDMARKS §7.8): walls 4.5 m, crown 9.0 m. The opening is not a round arch.
   - The facades are rusticated travertine, 34 m wide and 14 m tall, set into the tuff, with ivy and a pine above each.
   - The north portal is a `g1` part and the south portal a `g5` part, both built in `art/tunnel.ts`.
2. **The lid.** E1 is Tier 2, so the hill is closed by a lid mesh.
   - It is a 2 m grid over circuit s 2601–2746, out to ±35 m from the centre line.
   - Its vertices sit at the natural ground, `land.height(x, z) + 0.15`, wherever the carved ground (the engine's `terrainHeight`) is more than 0.3 m below the natural ground. Elsewhere the lid has no faces.
   - A skirt hangs from its free edges, sunk 0.6 m below the carved ground.
   - It is painted with Rome's ground paint, so it reads as the hill.
   - It is about 5 k triangles: 1 draw and 1 shadow draw.

   With E1 the lid is deleted.
3. **Nothing stands in the cut:**
   - `trees()` is 0 there;
   - `checkProps.ts` and `furniture.ts` skip it;
   - there are no crowds and no lamp posts.

   The tube's own lamps every 12 m are tube geometry with `aGlow` 1, not road pools.
4. **Replay cameras** (critic). The engine's terrain is still the open cut, so `tvCams.ts` would put TV spots in the cut beside the road (12.3–17.6 m out, inside the tube's walls and the lid) and see through the hill. The tunnel extra returns `bands` (section 2.2):
   - circles of radius 7 m every 6 m of s over the tube's span (circuit s 2595–2752, sprint 992–1149);
   - centred 16 m and 28 m either side of the centre line, so they cover 9–35 m out;
   - from the road's y − 1 to the natural ground + 1.

   That is about 110 bands a route. No TV spot then stands in the cut, and none sees into the tube from outside.
5. **The tube by day** (critic). Daylight reaches the tube's inside through the ambient and sky light, so it would read as a lit gallery. The tube's inner faces bake darkness into `romeStone`'s vertex colours: 0.45 × the stone colour from 12 m inside each portal, ramping to 1 at the portal. The lamp strips stay at 1. There is no new material.

**P4's checks:**
- The tube's walls are 10.1 m from the centre line.
- The vault's crown is 9.0 m over the road at every 2 m of s.
- Over s 2605–2742, the lid is at least 0.3 m above the vault's outer skin. The portal facades cover the ends.
- No lid face lies over the road outside s 2601–2746.
- With the tunnel extra's `bands` in `buildBlockers`, a `TvPlanner` run to the end (`finish()`) on both routes puts no spot within the tube's span, and no spot's view crosses the tube's walls (a pure test, as `tests/` already runs `tvCams.ts` in Node).

### 4.5 Bridges, underpasses and embankments (Adopted: LAYOUT §3.5)

Two changes:
- The aqueduct's road arch springs at 5.2 m, not 4.7 (GAMEPLAY §10.1.5).
- The Fabricio underpass is its own check-only arch prop (section 6.5).

## 5. Routes and placements (P1)

### 5.1 Circuito dei Fori (`rome-anello`, circuit, 3,156 m)

**Adopted: LAYOUT §2.2's literal.** That is: `area: 'Rome'`, `city: 'rome'`, `theme: 'fora'`, `closed: true`, `width: 13`, `barrier: 'stone'`, `minY: 2.5`, `bridgeAbove: 14`, `checkpointSpacing: 320`, the 94 points `ANELLO_POINTS` and the framework's closed-route grid. These fields change:

```ts
{
  id: 'rome-anello', name: N.routes.anello /* 'Circuito dei Fori' */, area: 'Rome', city: 'rome', land: ROME_LAND,
  theme: 'fora', closed: true, width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 320,
  barrierZones: [
    { from: 1625, to: 2020, kind: 'wood' },     // the Circus Maximus: a low timber rail on the grass
    { from: 2585, to: 2765, kind: 'concrete' }, // the tunnel's tube walls
  ],                                            // the open quay (2300–2440, 'none') is E2: Tier 1 keeps it stone
  driftZones: [
    { from: 690, to: 1070, name: N.drift.arena },   // 'Giro dell'Arena'
    { from: 1525, to: 1630, name: N.drift.capena }, // 'Porta Capena'
    { from: 2850, to: 3000, name: N.drift.venezia },// 'Piazza Venezia'
  ],
  wingGates: [{ launch: [524.4, 285.5], land: [714.6, 374.2] }], // L(474), L(683.8): span 210 m, apex 6.3 m
  ramps: [
    { s: 180, kind: 'kicker', flight: 75, style: 'stone' },   // R0: race m 180, the first race's early kicker
    { s: 1323, kind: 'kicker', flight: 90, style: 'planks' }, // R1: through the aqueduct's road arch
    { s: 2263, kind: 'kicker', flight: 90, style: 'planks' }, // R3: off the Lungotevere, down to the quay
  ],
  rings: [{ gate: 0, t: 0.5 }, { ramp: 1, t: 0.667 }],         // Ring A on the gate, Ring B in the aqueduct arch
  crowds: ROME_CROWDS,
  points: ANELLO_POINTS,
}
```

### 5.2 Corsa dei Trionfi (`rome-trionfi`, sprint, 3,060 m)

3,060 m is the engine's `Track.length` (to `raceEnd`). The race itself runs 2,994 m, from the start at s 36 to the finish at s 3,030 (`critic/verify.ts`).

**Adopted: LAYOUT §2.3's literal.** That is: `theme: 'circus'`, `closed: false`, the 92 points `TRIONFI_POINTS`, the run-off and the closure. These fields change:

```ts
{
  id: 'rome-trionfi', name: N.routes.trionfi /* 'Corsa dei Trionfi' */, area: 'Rome', city: 'rome', land: ROME_LAND,
  theme: 'circus', closed: false, width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14,
  checkpointSpacing: 380,                        // was 300: 336 fell inside R2's flight
  barrierZones: [
    { from: 0, to: 417, kind: 'wood' },          // the Chariot Straight
    { from: 982, to: 1162, kind: 'concrete' },   // the tunnel (the open quay 697–837 is E2)
  ],
  driftZones: [
    { from: 1247, to: 1397, name: N.drift.venezia },
    { from: 2243, to: 2623, name: N.drift.arena },
  ],
  wingGates: [{ launch: [524.4, 285.5], land: [714.6, 374.2] }],
  ramps: [
    { s: 286, kind: 'kicker', flight: 75, style: 'stone' },   // R2: race m 250 on the Chariot Straight (fallback s 280)
    { s: 660, kind: 'kicker', flight: 90, style: 'planks' },  // R3: the circuit's lip at 2263
  ],
  rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }],          // Ring A, and Ring C on R2's flight
  crowds: ROME_CROWDS,
  runoff: { stopAt: 170, barrier: 'stone', legs: [
    { len: 60, curv: 0, grade: 0.02 }, { len: 80, curv: -4, grade: 0.03 },
    { len: 70, curv: -4, grade: 0 }, { len: 40, curv: 0, grade: 0 },
  ] },
  closure: { style: 'trestle', extras: ['blocks'] },
  points: TRIONFI_POINTS,
}
```

### 5.3 Flights and rings: the validated numbers

These come from `gp/place.ts`'s run against the contract's `validateRamps`, `validateRings` and `rampFlightZones`; it found no problems. P1's test pins them to ±0.5 m and ±0.3 s.

**Circuit**

| Item | Values |
|---|---|
| R0 | lip at s 180 (race m 180), 8.5 s after the start at 137 km/h; lip at (312.6, 16.4, 186.5); landing at (379.7, 15.2, 217.8); apex 9.0 m. The brief's early kicker must be 150–600 m in; the valid lips here are only s 150–198 (the gate's run-up and the Giro block the rest) |
| R1 | s 1323 |
| R3 | s 2263 |
| Ring A | (618.7, 22.2, 332.1), yaw 1.159, 7.5 m over the glide, top 12.0 m |
| Ring B | (440.0, 23.0, 660.2), in the aqueduct arch: 8.5 m up, bottom 4.0 m, top 13.0 m. The arch's soffit is 16.2 m at the asphalt edge and 18.0 m at the crown |
| Flight zones ([lip − 15, lip + 105]) | 165–285, 1308–1428 and 2248–2368. The gate flies s 414 → 680 (its kicker spans s 396–414) |

**Sprint**

| Item | Values |
|---|---|
| R2 | race m 250, 10.3 s at 155 km/h |
| R3 | race m 624, 21.4 s at 99 km/h |
| Flight zones | 271–391 and 645–765. The gate flies sprint s 1967 → 2233 |
| Ring C | (112.5, 20.4, 698.1), 9.9 m up, top 14.4 m |
| The finish | sprint s 3030; the AI's finish time is 98.4 s |

The other flight numbers are Adopted from GAMEPLAY §2.2.

**Ramp dress** is P4's, set dressing beside the corridor and never on it:
- **R0:** a travertine threshold, low blocks beside the road at s 170–200. It is a `g2` part and stays on both routes.
- **R1:** crimson cloths on the aqueduct's piers.
- **R2:** a travertine threshold, plus seven bronze dolphins on the spina (the Circus's lap counters).
- **R3:** scaffolding marking the lip, on both routes.

### 5.4 Checkpoints, barriers and drift

- **Circuit checkpoints**, at spacing 320 as the framework places them: 320, 694, 960, 1281, 1601, 1921, 2241, 2561, 2881 and the line at 0.
- **Sprint checkpoints**, at spacing 380: 416, 796, 1176, 1556, 1936, 2316, 2696 and the finish at 3030.
- **Test:** no checkpoint lies inside a ramp's [lip − 6, landing + 6] or the gate's [kick, landing].
- **Barrier colours** (`CityKit.barriers`):
  - stone `#E8DCC4`, cap `#D2C4A6`;
  - wood `#9A6B3F`;
  - concrete `#BDB6A8`, cap `#D8CCB0`.
- **Drift:** the circuit has 635 m of drift zone a lap: the Giro 380, Porta Capena 105 and Piazza Venezia 150.

### 5.5 Hazards (Adopted: GAMEPLAY §3, with H1 deferred)

- **H1, the open quay,** needs E2, so Tier 1 keeps the quay's stone barriers.
- **H2, the gate's piazza:** the contract's rescue sends a glide that touches the piazza before t 0.6 to the landing at s 680.
- **H3, missing the gate:** it costs the 266 m Oppian loop. This is as designed, and it is why the radio says "fast and straight".

## 6. Landmarks (P2, P3, P4)

### 6.1 Moves and changes to LANDMARKS §6.1

`rot` is three.js's `rotation.y`, as in LANDMARKS §6.1. Footprints are the full lengths along and across the landmark's axis. Every row of LANDMARKS §6.1 not listed here stands as written.

| Kind | LANDMARKS §6.1 | Now | Why |
|---|---|---|---|
| `rome-lm-colosseum` | (563.6, 419.4) | (560.8, 425.3) = `L(566, 111.5)`; y 14.6; rot −0.4363; 189 × 156 m, 48 m tall | Props over 10 m tall must be at least 28.6 m from a glide line. The gate's line was 24.0 m from the wall (23.1 m from the cornice); now it is 30.5 m (29.6 m). The circuit's south corridor edge moves from 31.9 to 25.4 m from the wall. Ring A's rim is 26.1 m from the wall. Clearances to the other landmarks: Meta Sudans 14.2 m, the Arch 44.1 m, the Ludus 44.8 m (`city/colmove.py`) |
| `rome-lm-maxentius` | (365.7, 297.3) | (352.4, 290.6); 100 × 64 m | it overlapped Venus and Rome by 820 m² |
| `rome-lm-venus-roma` | (446.0, 354.6) | (436.2, 350.0); 90 × 54 m | it overlapped the Colosseum by 1,406 m² |
| `rome-lm-campidoglio` | (−10, 240) | (−10, 245); 80 × 28 m | it overlapped the Vittoriano by 243 m² |
| `rome-lm-aracoeli` | (−98, 192), on the hill over the tube | (−136, 186); 36 × 26 m on a podium (section 6.4) | No church stands over the tube. LAYOUT's other spot (x −37) overlapped the Vittoriano by about 3,159 m² |
| `rome-lm-apparato` | `arch: { half: 15, clear: 12.8, post: 3.2 }` | (516.4, 281.5), y 15.13 (the road at circuit s 405), rot 1.1345, `arch: { half: 16.6, clear: 9, post: 1.6 }` | the framework's arch semantics (section 6.5). GAMEPLAY §5.1's "s 344" is wrong: it stands at s 405 |
| `rome-lm-aqueduct` | y per pier; `arch: { half: 12.8, clear: 13.3, post: 4.4 }` | (440, 660), y 14.5, rot 0.18, `arch: { half: 14.5, clear: 14.2, post: 1.5 }` | the semantics. It is built as a skew arch (LANDMARKS §7.5) springing at 5.2 m, crown y 32.5 |
| `rome-lm-fabricio` | the river bridge with an underpass `arch` | the bridge keeps only its river piers (`water: true`) | one prop can't be both a river bridge and an arch over the quay road |
| `rome-lm-fabricio-underpass` (new) | | (−169, 380), y 6.0, rot 0, `arch: { half: 14.0, clear: 7.3, post: 1.5 }`; the underside is at y 13.3 | the quay road's arch under the bridge's approach |
| `rome-lm-vexillum` (new) | LANDMARKS §5.4: every 40 m over circuit s 60–380 | at circuit s 60, 100, 140, 300, 340 and 380, which are `L(120 + 40k)` for k = 0, 1, 2, 6, 7, 8 (sprint s 1613, 1653, 1693, 1853, 1893, 1933); y = the road; rot 1.1345; `arch: { half: 17, clear: 9.5, post: 0.3 }` | the beam is 9.5 m clear (LANDMARKS §7.6). None stands in R0's flight zone, s 165–285 |

**Tightest gaps after the moves** (`city/gaps.py`; the test needs at least 0.5 m):

| Pair | Gap |
|---|---|
| aqueduct / Palatine | 1.00 m |
| east palazzo / Trajan's Markets | 2.75 m |
| Vittoriano / Campidoglio | 3.00 m |
| Fabricio / Marcellus | 3.00 m |
| Venus and Rome / Colosseum | 5.25 m |

No two footprints overlap (`city/overlap.py`).

### 6.2 What check-world sees (`checkProps.ts`, P1)

**Check-only circles.** One `FixedProp` with a 95 m radius would fail the corridor rule even where the building is 30 m away. So `places.ts` holds each landmark's footprint as an ellipse or rectangle, and `checkProps.ts` covers it with circles:
- each circle has a radius of at most 12 m;
- the circles' union covers the footprint and reaches at most 2 m past it;
- each circle's kind is the landmark's kind, its `variant` the circle's index, its `height` the landmark's height there, and its `y` the landmark's base.

**Also in `fixed(track)`:**
- the arch props of section 6.1;
- the river piers (`water: true`);
- the palazzi (section 7.1);
- the lamp posts (section 7.2).

**`EXTRA_KINDS`** lists every `rome-lm-*` kind, `rome-palazzo-a` and `rome-palazzo-b`.
- `buildProps` skips them: the extras draw them.
- `buildProps` instances the rest: the lamp posts and the street furniture.

**P1's tests:**
- On both routes, `placeProps(track)` keeps every prop `fixed(track)` returns. A dropped prop would be drawn but never checked.
- check-world passes.
- Every footprint point lies inside some circle.

### 6.3 Clearances (GAMEPLAY §11.4 as Rome's own test, P1)

**Flight zones.** These are the circuit's 165–285, 1308–1428, 2248–2368 and the gate's [414, 680], and the sprint's 271–391, 645–765 and [1967, 2233]. Along them:
- every landmark part whose top is more than 10 m above the road stays at least 20 m from the corridor edge, which is 29.1 m from the centre line;
- this covers the fora's columns and walls near R0. Maxentius's near face is about 36.5 m from the corridor edge.

**Overhead items** (arches, the aqueduct, bridges) stay out of flight zones, or sit at least 16 m above the road there. The aqueduct's soffit is 16.2 m at the asphalt edge over s 1308–1428.

**Glide lines.**
- Props stay at least 12.6 m from glide lines, and tall props at least 28.6 m.
- The Colosseum's cornice is at least 29.6 m from the gate's line in plan.

**Footprints.** None overlaps another, and every gap is at least 0.5 m.

**The Aracoeli** is at least 5 m in plan from the tube's outer wall (section 6.4).

### 6.4 The Aracoeli (P4; a `g1` part in `art/tunnel.ts`)

LANDMARKS §7.2 put the church on the hill directly over the tunnel's tube. LAYOUT §4.6's respect rule says the road passes beside a church, never through it. The summit east of the tube is only 16–19 m wide before the Vittoriano's cut (`city/tube.ts`), too narrow for the church. So it moves to the hill's west shoulder.

**Where it stands**
- The footprint is 36 m along x and 26 m along z, centred at (−136, 186). The facade faces west (−x), at x −154; the apse end is at x −118.
- The floor is at y 35.0. The podium's walls reach down to the ground, which is 14.5 m at the west face and up to 37.6 m at the east end, where the church is set into the hill.
- The stair is 12 m wide and runs 34 m west from the facade, over x −188 to −154 and z 180–192. It descends from y 35.0 to the plain at about y 14.5, like the real church's long, steep stair.

**Measured** (`city/aracoeli2.ts`):
- the podium is 20.6 m from both routes' centre lines, which is 9.9 m in plan from the tube's outer wall;
- it is dry: at least 125 m from the water;
- the stair is 57.0 m from both centre lines.

**P4's test** asserts all of this on the built geometry, with at least 5 m to the tube's outer wall.

**Fallback.** Use it if the test fails, or if the podium reads badly in the M2 shots: a facade card on the same podium, the facade and a 12 m nave stub.

The lead may still prefer LANDMARKS' spot; see section 14.2.

### 6.5 Arches: the framework's semantics

In `arch: { half, clear, post }`:
- `half` is the distance from the centre line to each post's centre;
- `post` is each post's half-width, so the inner edge is `half − post`, which must be at least 12.0 m;
- `clear` is the beam's underside over the road: at least 6.5 m, and at least 4 m over a gate's flight.

The check treats the beam as flat at `clear`. A curved soffit that is higher than `clear` everywhere over the road passes.

| Arch | Post centres | Inner edge | Clear | Notes |
|---|---|---|---|---|
| apparato | (523.42, 266.46), (509.38, 296.54) | 15.0 m | 9.0 m | the posts are 22.1 m and 13.0 m from the gate's glide line, against a minimum of 12.6 m. The gate kicks at s 414, 9 m past it |
| aqueduct | (454.27, 657.40), (425.73, 662.60) | 12.77 m (skew) | 14.2 m | the true soffit is 16.2 m at the asphalt edge and 18.0 m at the crown. Ring B's top is at 13.0 m |
| Fabricio underpass | | 12.5 m | 7.3 m | the underside is at y 13.3 |
| vexillum | ±17 m | 16.7 m | 9.5 m | 0.3 m poles with a cloth between |

### 6.6 Everything else (Adopted: LANDMARKS §3–§5 and §8)

Adopted as written:
- the heroes (§3.1–§3.6);
- the other landmarks (§4.1–§4.5);
- the far group (§4.6): St Peter's, Castel Sant'Angelo, the Pyramid, San Giovanni, Caracalla, and LAYOUT §4.4's far domes and towers. All are over 290 m from the corridor; the group is one draw with no shadow, at P3's LOD only.

Notes:
- §5.1's campanile and dome are kit builders that the group parts use. They are not instanced fabric.
- §5.2's scenery kinds are replaced by ATMOSPHERE §3.1 (section 8).
- The Vittoriano's sculpture is generic massing (section 13).

## 7. Fabric, furniture and crowds (P5)

### 7.1 Palazzi (Adopted: LANDMARKS §5.1 and §6.2)

**The variants.** Two variants: A (240/40 triangles at LOD0/LOD1) and B (280/50), with random tints. They stand in rows of 3–6 in the `quarter` zones, facades parallel to the nearest road.

**Placement rules** (§6.2's):
- at least 4 m from the corridor;
- never on the Fori embankment, in the fora basins, within a landmark's footprint plus 6 m, or on the Vittoriano's, Colosseum's or Circus's open ground.

**They are check-world props.** `palazzi(track)` in `checkProps.ts` (P1) lists them as `FixedProp`s of kind `rome-palazzo-a` or `rome-palazzo-b`.
- They are over 10 m tall, so they stand at least 28.6 m from glide lines.
- P1 owns the list. P5 owns only how they are drawn.

**How they are drawn** (`art/fabric.ts`):
- per variant, a near `InstancedMesh` holds up to 100 instances within 250 m of the camera, with shadows;
- one far `InstancedMesh` of a simple box with the facade atlas holds up to 300 instances at 250–900 m, with no shadows;
- the meshes are refilled every 20 frames into preallocated buffers, with no per-frame allocation;
- that is 3 main draws and 2 shadow draws in view;
- on Low, variant B is drawn as A and the caps are halved;
- at night, 45 % of the windows are lit `#ffcf8a`, through a per-instance glow.

### 7.2 Street furniture and lamps

**The kinds** (Adopted: LANDMARKS §5.3): nasone (80 triangles), lamppost (70), bollard (30), umbrella (60) and scooter (120). There are no brands.
- **Tier 1** builds the nasone, the lamppost and the bollard. The umbrellas and scooters are Tier 1b (section 15.9); their wants return nothing until then.
- The scooter, when built, is a generic boxy step-through. It must not take the curved steel-monocoque shape of the classic Italian scooter, whose shape is protected (section 13).

**Wants** (`furnitureWants(track)` in `furniture.ts`, returned by `PropKit.wants`). Following §6.2:
- a nasone every 80–120 m at corners and piazza edges;
- bollards in rows of 6–12;
- umbrellas in groups of 4–10 on Piazza Venezia's west side and in the Ghetto's piazzas;
- scooters in rows of 3–6 against palazzi.

Never on the corridor, in the gate's landing gap, on or in front of the Vittoriano's steps, or in front of a church door.

**Lamp posts** (`lampPosts(track)`) are `FixedProp`s of kind `rome-lamppost`:
- on the right, 13.7 m from the centre line, at s = 15 + 30k;
- built per track, skipping any spot that would break a check-world rule, the tunnel (circuit s 2595–2752, sprint 982–1162), water and footprints.

`lampHeads(track)` gives their head positions for P7's glows.

**How it is drawn** (`buildProps`, `art/props.ts`):
- all furniture is merged into 400 m tiles, one mesh per tile, about 2 tiles in view;
- shadowless on Low and Medium, with shadows on High and Ultra;
- umbrellas and scooters are left out on Low, using the preset `art.ts` stored from `extras()`.

### 7.3 Signs: pictograms only (ATMOSPHERE §9.3, changed; Tier 1b)

Signs are Tier 1b (section 15.9): Tier 1's `signs(track)` returns an empty list. When built, shop and café signs are small emissive panels with a pictogram and no lettering:

| Pictogram | Colour |
|---|---|
| cup | `#fff0d8` |
| fork and knife | `#ff4a3a` |
| cone | `#ff7ab8` |
| loaf | `#ffb040` |
| wine glass | `#4aff9a` |
| green cross | `#3cff6a` |

"BAR" and the tabacchi T are dropped.
- `signs(track)` places them on palazzo ground floors, facing the road.
- They are one merged draw, on Medium and up, with `aGlow` 1 at night.

### 7.4 Visible crowds (Adopted: LAYOUT §4.2's 13 groups, changed)

**How they are drawn** (`art/crowds.ts`):
- one `InstancedMesh` of low figures, about 26 triangles each;
- they bounce to cheer in the vertex shader, with no per-frame CPU work;
- the gate group waves cloths of many festival colours (never a two-colour scarf: a Roman crowd waving dark red and gold reads as a football end), and the Aventine group holds up coloured cards with no lettering.

**Changes** (checked by P1's test from `places.ts`):
- **The gate group** (Piazza del Colosseo) is laid out again, because LAYOUT's group crossed the glide line.
  - Its centre is (598.9, 344.5). It is a 60 × 4 m block of 60 figures in 3 ranks 2 m apart, along the glide axis (0.9165, 0.4001), facing the line (yaw 2.73).
  - The front rank is 17.3 m from the glide line, against a minimum of 12.6 m. The back rank is at least 9.2 m from the Colosseum's wall (`city/gatecrowd.py`).
- **A 14th group for R0** at `L(240, −15)` = (318.9, 172.8): 40 figures, 30 m long, in 2 ranks. The front rank is 13.6 m from the centre line, with yaw −0.436.

**Per preset:**
- Low: a quarter of each group;
- Medium: half, except the gate group, which keeps all 60;
- High and Ultra: all, 1,310 figures.

**Respect:** no crowd on or in front of the Vittoriano's steps, at a church door, or on the island church's steps. That group stands on the island's quay.

### 7.5 Gameplay crowds (`crowds` on both routes)

`ROME_CROWDS` is GAMEPLAY §4's list with the gate site moved to `{ x: 599, z: 344.5, size: 2.5 }`, the re-laid group's centre.
- The sprint's extra start pair is dropped: the contract's automatic start crowd (size 1) already stands there.
- The automatic crowds at the start, the finish, the gate's lip and each ramp (R0's included) need nothing from Rome.

### 7.6 Banners and cats

- **The vexilla** (`art/vexilla.ts`): six crimson cloths with ivory borders and a thin gold fringe (section 3.4) on thin poles at the arch props of section 6.1. They are one draw (about 1.0 k triangles) and sway in the vertex shader.
- **Cats** (Tier 1b; `CAT_SPOTS` is empty in Tier 1): up to 24 cats sitting on ruins at `CAT_SPOTS` (in `furniture.ts`, P5's), at least 6 m from the corridor edge, on the fora basins' edges and the ruins near Marcellus. One instanced draw, on High and Ultra only.

## 8. Nature (P6)

### The six kinds (Adopted: ATMOSPHERE §3.1)
Bands, colours and sway are as ATMOSPHERE §3.1 gives them.

| Kind | Triangles (LOD0/LOD1) | Radius |
|---|---|---|
| pine (the umbrella pine) | 552/50 | 5.1 |
| cypress | 192/60 | 0.9 |
| plane | 472/50 | 4.9 |
| oak (holm oak) | 372/50 | 3.4 |
| shrub (shadowless) | 80/40 | 1.5 |
| ruin (broken column drums and wall stubs) | 120/48 | 1.8 |

LANDMARKS §5.2's kinds are void.

### `pick`, `scale` and `drop` (Adopted: ATMOSPHERE §3.2), with these changes

1. **The far band picks pine only.** It keeps its extra 0.5 chance of none. This is cut from two kinds, and saves about 5 Medium draws (ATMOSPHERE §3.4: from 101 to 96 at the grid).
2. **Rows fallback for E8** (ATMOSPHERE §3.3). `pick` returns `plane` with p 0.85 where the water distance is 31.5–34.5 m, along the quays' tops, so the planes line up.
3. **Flights.** `trees.ts` imports `FLIGHTS` (both routes' ramp and gate flight segments in world space, from `places.ts`) and returns null:
   - within 20 m of a glide or flight line for pines, whose crowns reach 21 m;
   - within 12.6 m for the other kinds.
4. **Kept as written:** landmark radius + 1 (the footprints are props, which the scenery avoids anyway), the other route's 14 m rule, the slope rule and the scale ranges.

### Costs and test
- **Cost:** about 96 Medium draws at the worst view (the grid). On Low, `QualityPreset.scenery` thins it.
- **P6's test:** the kinds' triangle counts, `pick` over a 10 m grid never returns a kind inside the tunnel cut, the Vittoriano cut, the river or a flight band, and the kit's `radius` and `shadowless` match the table.

## 9. Sky, weather, light and sound (P1's data, P7's art)

### 9.1 Sky
- `sky: { keys: ROME_TINTS, fogScale: 0.85 }`. `ROME_TINTS` is ATMOSPHERE §6.1's table verbatim.
- `CitySky` has no star field. ATMOSPHERE §5.3's star level 0.55 lives in the night keys only if `KeyTint` already carries a star value; otherwise it is dropped.
- `ROME_LAMP = '#ffc27a'`.

### 9.2 Weather keys

```ts
export const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
export const AFTER_RAIN: WeatherKey[] = [
  { t: 0, wet: 0.6, rain: 0, cloud: 0.7, fog: 0.35 },
  { t: 0.55, wet: 0.42, rain: 0, cloud: 0.45, fog: 0.15 },
  { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0.05 },
];
```

- Each event's sweep is in section 10.2.
- The sunset event's sun sets behind the far group's dome at 19.10, by ATMOSPHERE §6.2's solve (`sunYaw` 0.681). If the dome, the route or the targets move, re-solve with §6.2's formula.

### 9.3 Backdrop: the Alban Hills

```ts
backdrop: { kind: 'volcano', x: 12000, z: 12500, height: 1350, radius: 9000, profile: 1.3, crater: 4800,
            snowline: 2, segments: [[48, 16], [96, 24], [128, 32]] },
```

- The crater is a diameter, so the rim is at about y 902, 2.6–3.5° above the horizon from the city.
- The real hills are a volcanic caldera, so the shape suits them.
- A `snowline` of 2 is above the peak: there is no snow.
- ATMOSPHERE's ridge (E13) is Tier 2.

### 9.4 Night lighting

- **Landmark floods:** `aGlow` (LANDMARKS §1.4).
- **Windows:** the palazzi's (section 7.1).
- **The tube's lamps:** emissive tube geometry every 12 m.
- **Lamp glows** (`art/night.ts`): one instanced billboard draw at `lampHeads(track)`, in `ROME_LAMP`, scaled by the lights level, on every preset.

### 9.5 Lamp pools (E3's fallback, `art/night.ts`)

While a Rome world is alive, `roadUniforms.uLampSpacing.value = 30`, so pools fall at s = 15 + 30k on the right, under the posts.
- The value is reference-counted: it is set when the first Rome world builds its extras, and reset to 0 when the last is disposed. That matters when the title world and the race world overlap.
- P7's test: build two Rome worlds and dispose them in either order, and the uniform ends at 0.
- ATMOSPHERE §9.1's lamp zones, with spacings and sides per stretch, are E3.

### 9.6 Particles and mist (Adopted: ATMOSPHERE §8.1 and §7)

**Particles** (`art/life.ts`, Tier 1b: P2's stub returns no extras until then) follow ATMOSPHERE §8.1's table. They are Medium and up, and scaled by `QualityPreset.particles`.

**Mist banks** (`art/mist.ts`) follow §7:
- over the Tiber at dawn (Sampietrini Bagnati, with `AFTER_RAIN`'s fog) and at dusk;
- one draw, on Medium and up;
- none on Low.

### 9.7 Sound

```ts
audio: {
  places: ['rome'],            // its bed would be public/audio/amb_rome; none is baked, so the synthesised beds play
  place: () => 'rome',
  beds: () => ({ water: 0.25, trees: 0.3 }), // a distant wash of the Tiber and the wind in the pines
},
```

- This is `CityAudio`'s real shape (section 2.2). The old draft's `place: () => 'harbour'` and `{ coast, forest }` beds failed both typecheck and `tests/cities.test.ts`, which checks that `places` contains `place(route)` and that `beds` gives `water` and `trees` in 0–1.
- A baked `amb_rome` is Tier 2, and only if the lead bakes beds at all.
- ATMOSPHERE §10's ambience that changes along the road (the tube's echo, the Circus's roar) is E10. The crowd stream follows the `crowds` sites already.
- Sound stays off in every test.

## 10. Events, career, radio and cameras (P1; P8 sets the targets)

### 10.1 Names (`names.ts`: every string a player sees or hears)

**The rule.** The brief says every name is invented, while the owner's Rome brief allows real places and ancient monuments. So shipped strings use:
- real *places*: Rome, the Fori, the Tiber, Piazza Venezia, Porta Capena;
- invented titles;
- no monument's proper name: no Colosseum, Vittoriano, St Peter's, Campidoglio or Aracoeli.

Code ids and comments may use real names. A P1 test scans `names.ts` and `radio.ts` for a word list of monument names.

| What | String |
|---|---|
| `CityDef.name`, `place` | `Rome`, `Rome` |
| tagline | `Race the Eternal City at golden hour.` |
| route `rome-anello` | `Circuito dei Fori` (was "Anello Imperiale": Madrid's circuit round its arena is the "Anillo", the same word) |
| route `rome-trionfi` | `Corsa dei Trionfi` (LAYOUT's "Via dei Trionfi" was the 1930s regime's name for today's Via di San Gregorio, so it is not used) |
| route areas | `Rome` |
| cup `rome-cup` | `Coppa del Travertino` (was "Coppa dei Sette Colli", too close to Rome's long-running international swimming meet, the Settecolli) |
| cup blurb | `Five events in Rome, from a wet dawn on the cobbles to a sunset behind the great dome.` |
| `rome-oro` | `Ponentino`, Rome's cool evening breeze off the sea (was "Anello d'Oro": Venice's circuit is "Laguna d'Oro", and Madrid opens with "Hora Dorada") |
| `rome-sampietrini` | `Sampietrini Bagnati` |
| `rome-trionfo` | `Il Trionfo` |
| `rome-carosello` | `Giostra di Notte` (was "Carosello", the name of a long-running and revived Italian television brand) |
| `rome-cupolone` | `Tramonto sulla Cupola` |
| drift zones | `Giro dell'Arena`, `Porta Capena`, `Piazza Venezia` |
| credits | `[['Rome', 'Terrain, roads, monuments, river and bridges generated from the route data']]` |

**Blurbs:**
- `rome-oro`: "One lap at golden hour: fly past the great arena, drift right round it, and race the dusk to the line."
- `rome-sampietrini`: "The cobbles are still wet from the night's rain. One run against the clock while the mist lifts off the Tiber."
- `rome-trionfo`: "A triumph's route, from the old chariot track to the aqueduct's arches. The whole field flies in the first ten seconds."
- `rome-carosello`: "Night in Rome, the monuments lit gold. Two laps, three drift zones, and every slide counts double."
- `rome-cupolone`: "Two laps before the sun sets behind the great dome. Miss it and the day is over."

### 10.2 The cup and its events (`events.ts`, Japan's `EventDef` format)

**The format.** `const clear = …` and `AFTER_RAIN` come from `sky.ts`. Every event has `classes: ALL` (`['A', 'B', 'C', 'D']`).

**The cup.** `championships: [{ id: 'rome-cup', … }]` holds the five events in this order: oro → sampietrini → trionfo → carosello → cupolone.
- The bonus is 15,000.
- The tour owner sets its unlock and its place in the tour.
- `firstEvent: 'rome-oro'`; `routeOrder: ['rome-anello', 'rome-trionfi']`.

| # | id | Type | Route | Laps | Sweep (`from → to`, weather, `sunYaw`, `baseCloud`) | Rivals | Pace | Targets | Reward |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `rome-oro` | circuit | `rome-anello` | 1 | 18.2 → 19.3, `clear(0.05)`, 0.907, 0.2 | dario, mags, celeste, nyx, pia | 0.92 | `[0, 0, 0, 92000]` | 3,000 |
| 2 | `rome-sampietrini` | timeattack | `rome-trionfi` | 1 | 7.2 → 8.0, `AFTER_RAIN`, 0.30, 0.5 | none | | `[120000, 108500, 100500, 93500]` | 4,500 |
| 3 | `rome-trionfo` | sprint | `rome-trionfi` | 1 | 9.5 → 10.3, `clear(0.05)`, (default), 0.15 | dario, nyx, rook, mags, celeste | 0.94 | `[0, 0, 0, 85000]` | 3,500 |
| 4 | `rome-carosello` | drift | `rome-anello` | 2 | 21.0 → 22.0, `clear(0.05)`, −2.896, 0.12 | none | | `[8000, 16000, 26000, 42000]` | 5,000 |
| 5 | `rome-cupolone` | sunset | `rome-anello` | 2 | 17.77 → 19.10, `clear(0.05)`, 0.681, 0.15; `deadline: 19.10` | none | | `[232500, 209500, 193500, 180500]` | 12,000 |

**Notes on the table:**
- The races' targets are `[0, 0, 0, par]`. Times are in ms; drift targets are points.
- All targets are provisional. P8 sets them at M3 from autopilot runs, using GAMEPLAY §1's target sources.
- The contract uses pace only in quick races, not career races.
- Giostra di Notte's (`rome-carosello`) moon hangs at 127°. The Colosseum is now at 127.4° from the grid, so the moon sits over it down the Fori.
- The win rules are GAMEPLAY §1's: P1 in races, Gold in the time attack and the drift, and any medal in the sunset.
- `rome-oro` stays 1 lap (GAMEPLAY §10.1.9).

**Time trials.** They are automatic, from the contract's `ttEvent`, in the starter Albatross, with `ttTargets`:
- `rome-anello-tt`: 2 laps, taking `rome-oro`'s golden-hour sweep;
- `rome-trionfi-tt`: 1 run, taking `rome-sampietrini`'s wet dawn, because the contract takes the route's first non-sunset event.

Keep both. P8 checks that the wet trial's targets can be reached.

### 10.3 The first race: the first 30 seconds (`rome-oro`)

| When | What |
|---|---|
| green + 0.5 s | `boost1` tip |
| race m 30 (about 2.6 s) | `ramp1` tip and `rampAhead`, 150 m before R0 |
| race m 164 | `gate2`, 250 m before the gate. It may queue behind `fly1`; queued tips expire, so P8 records whether it plays |
| race m 180 (8.5 s, 137 km/h) | R0 launches the whole field: `fly1` tip and `launch` radio, apex 9.0 m, a 75 m flight past the 40-strong R0 crowd |
| s 405 → 414 | under the apparato's cloths, then the gate's kick |
| s 414 → 680 | the glide along the arena wall, through Ring A, past the 60-strong gate crowd |
| s 680 | the landing, straight into the 380 m Giro dell'Arena |

So the first race gives a kicker, a gate flight past the Colosseum, a ring and a drift, all inside the first 30 s.

**Only after the gameplay merge** (critic). On the lead's branch today:
- `rampAt` returns height 0, so R0 lifts nobody;
- a gate needs a full wing meter (`race.ts`: "Wing not charged"), and the meter starts at 0. Nobody, player or rival, can fill it in the 11 s before s 414, so in the 1-lap `rome-oro` nobody flies the gate.

The table above is true only once GAMEPLAY A1–A3 (free gate launches, ramps that lift) are merged into the lead's branch, which P8 merges at each milestone. Don't add `startWing` to work round it: after A2 it is no longer read for the player, and before A2 it would also change the rivals' wing at the start. Until the merge:
- the flight checks are pure: `validateRamps`, `validateRings`, `rampFlightZones`, `nominalFlight` and the glide-landing tests of `tests/routes.test.ts`, which already run every route's gate under the real physics;
- the glide's look is checked with a fixed camera (the `glide-medium` shot in section 12.2);
- P8 records the in-game first-30-seconds check as pending in `DECISIONS.md`, and the M3 report says so.

The critic ran both glide tests on Rome's gate with the real physics (`critic/glide.ts`): at 26, 34 and 45 m/s the wings open and the car lands on its wheels after about 7 s, 30 m past s 680, never rescued. The landing gap holds a car sliding wide (0.0 m past the edge; the test allows 1.5).

### 10.4 Radio (`radio.ts`, Japan's format)

**Format:** `const L = (id, who, text): RadioLine => ({ id, who, text })`, with `RADIO: Record<string, RadioLine[]>`. Ids are `tess_rm_*` and `dario_rm_*`.

| Key | Who | Line |
|---|---|---|
| `start_rome-oro` | tess | Golden hour on the Fori. Jump the avenue, fly the arena, then drift right round it. |
| `start_rome-sampietrini` | tess | The cobbles are still wet. Land it straight and the run is yours. |
| `start_rome-trionfo` | tess | The whole field flies the chariot straight in ten seconds. Pick your gap now. |
| `start_rome-carosello` | tess | Rome by night. Three drift zones, two laps, all of it lit up. |
| `start_rome-cupolone` | tess | Two laps before the sun sets behind the dome. Go. |
| `gateAhead_rome-anello`, `gateAhead_rome-trionfi` | tess | The gate's under the festival arch at the end of the avenue. Fast and straight. |
| `gateRefused_rome-anello`, `gateRefused_rome-trionfi` | tess | The gate stayed shut. Take the avenue flat out and dead straight. |
| `glideClean_rome-anello`, `glideClean_rome-trionfi` | tess | Right along the arena wall, and not a stone touched. |
| `glideRough_rome` | tess | Heavy landing. Settle it before the long right. |
| `finalLap_rome-anello` | tess | Last lap. Once more along the arena. |
| `win_rome-cupolone` | tess | Home before the sun went down behind the dome. Look at that sky. |
| `respawn_rome` | tess | Back on the cobbles. Rome has waited longer than this. |
| `passed_dario_rome` | dario | Ciao! My city, my line. |

**What is left out on purpose:**
- `wingFull_*` groups: the key is now `boostFull`, and Rome adds none.
- A route-scoped `rampAhead`: the contract's plain line plays 150 m before R0.

**Rules:**
- No line jokes about a church or a monument.
- `tests/cities.test.ts` takes each key's scope from after its last `_`, and the scope must be a city id (`rome`), a route id or an event id. Every key above passes; a key scoped `sunset` would not.

### 10.5 Set pieces, title and photo spots (Adopted: GAMEPLAY §5.2 and §6)

**Set pieces:**
- circuit: glide 414, crane 1763, low 2350, tunnel 2752;
- sprint: glide 1968, crane 286, low 747, tunnel 1149.

**Changes:**
- The apparato is at s 405.
- Until E4 lands, these are photo spots and the screenshot plan. They are not cameras.
- **The title shot can't be framed at the glide** (critic). The title camera is the engine's hero sweep round the player's car on the selected event's grid (`camera.ts` `hero`), and the title shows `FIRST_EVENT`, which stays Japan's. So Rome's title frame is the grid of a Rome event once the player picks one. P8 checks `rome-oro`'s grid frame on the Fori avenue (the `title-medium` shot): it must show the avenue's stone and at least one landmark across the sweep, and it is held to the budget like the grid. A glide title needs E4.

## 11. AI and fair play (Adopted: GAMEPLAY §7; P8 runs it)

GAMEPLAY §7's nine concerns stand with their checks. They include:
- rivals at the gate's lip (E14);
- R1's landing into Porta Capena: wall hits at most 1 race in 5, with the fallback `flight: 80`; never move the lip before s 1305;
- the Arch of Constantine's 115° left (contact at s 1070–1120);
- the narrow quay and the tunnel;
- boost burns of 3–4 a lap.

R0 adds a tenth: the six-car launch at race m 180, 8.5 s in, with the pack still tight.
- **Check:** in 10 autopilot runs of `rome-oro` at Medium, no rival lands off the road and none is respawned before s 300.
- **Fallback:** move R0 to s 165 (still in the valid 150–198), then run `gp/place.ts` again.

**P8 also records:**
- how many rivals make the gate per run (expected at least 4 of 5);
- the finishing spread;
- whether `gate2` plays in the first race.

**When these runs mean something** (critic). R0's launch check and the gate counts need the gameplay merge (section 10.3). On today's branch R0 is flat and no rival can open the gate on lap 1, so the R0 check would pass without testing anything. P8 runs them after the merge, or records them as pending at M3.

**Measured before any build** (critic, `critic/glide.ts` and `critic/pilotjp.ts`, results in `critic/pilot-out.txt` and `critic/pilot-runs.txt`: the game's own `AIDriver` with `PILOT` in the Albatross, on the real `Track` with Rome's height function, no ramps lifting):
- Seven laps of each Rome route and six of each of Japan's (the driver varies from run to run). All finish with no stuck frames: the circuit in 96.6–97.3 s and the sprint in 87.6–89.7 s; Japan's two routes take 72.0–72.2 and 76.6–76.9 s.
- Wall contact is about three times Japan's: a median of 192 frames a lap at 120 Hz on the circuit (167–213) and 166 on the sprint (66–190), against about 50 and 61 on Japan's (33–99). The same places carry it on both routes:
  - the Oppian loop (circuit s ≈ 570, off the gate's line), in every circuit run;
  - the exit of the 64 km/h corner before R1 (s ≈ 1267–1291), in 6 circuit runs of 7;
  - Porta Capena's exit (s ≈ 1615) and Piazza Venezia's (s ≈ 2970);
  - on the sprint also R3's approach (its s ≈ 650–675, circuit s ≈ 2255–2275).
- So the Porta Capena worry in GAMEPLAY §7 exists even without R1's flight, and R1 has a second one: rivals reach its lip (s 1323) 30–55 m after scraping the corner before it. Once ramps lift, P8 watches R1's take-offs as well as its landings. If rivals hit the walls at either end more than 1 race in 5, the fallback is `flight: 80` for R1, as before. If the contact is on the road itself, P8 reports the run numbers to the lead instead of moving the frozen points: every clearance in sections 5 and 6 was solved on them.
- Rome's corners are gentler than Japan's: the tightest radius is 19.5 m (Japan's routes have 9.5 and 11.5 m) and the slowest corner on the racing line is 52 km/h (Japan's: 19 and 25 km/h). The steepest grade is 9.1 % (Japan's: 9.5 and 10.1 %).

`fairPlay.ts` and `rivalPace.ts` are not touched.

## 12. Budget and cuts

### 12.1 The worst Medium view (the grid, `rome-oro` s 0): an integrated estimate

| Item | Draws |
|---|---|
| base: terrain, road, barriers, sky, cars, HUD (P1 measures it at M1) | ≈ 70 |
| scenery (ATMOSPHERE §3.4, after the far-band cut) | 96 |
| shadow draws (landmark groups, lid) | 4 |
| landmark groups in view | 6 |
| palazzi (3 + 2 shadow) | 5 |
| banners | 1 |
| backdrop | 1 |
| Rome's other extras: tube, lid, Tiber, lamp glows, signs, mist, particles | 7 |
| gameplay: ramps, rings, gate | 3 |
| crowds | 1 |
| furniture tiles | 2 |
| **total** | **≈ 196** |

- Triangles are about 625–640 k.
- The landmarks are about 57 k of that over all groups (LANDMARKS §2). The scenery and terrain carry the rest.
- The other views (LANDMARKS §2's frame costs: glide 5 + 2, San Gregorio 3 + 1, hairpin 6 + 1 landmark draws) stay within ±3 draws of the grid.
- The coast's measured baselines:
  - Medium title: 197 draws, 448 k triangles;
  - Medium mid-race: 176 draws, 595 k triangles;
  - Low title: 173 draws, 357 k triangles;
  - High title: 308 draws, 902 k triangles.

**Reality check** (critic). The table's base of about 70 draws is a guess, and it is the biggest number Rome doesn't control.
- Japan, built on the same framework, measured 157–318 draws and 442–947 k triangles across its Medium shots (`scratchpad/japan/step2/m2`, `tally/`). Its exit view drew 318 and 947 k.
- The game's changelog puts the busiest grid frames at about 390 draws before the draw-call pass. A full field on the grid, with shadows, is the base's worst case.
- Rome's own items in the table come to about 126 draws at the grid, 96 of them scenery. So Rome fits the brief's 200 only if the measured base at the grid is about 74 or less.
- Triangles are the likelier failure: the estimate is already at the cap, and every shadow-casting group counts twice (the measure counts every pass).

**The M1 gate** (critic). P1 measures `grid-medium` and `midrace-medium` on the M1 build, which has the routes, the terrain and stub art (no scenery picked, no extras). The base is that measure.
- Rome's allowance at the grid is 200 − base draws, and 625 k − base triangles.
- If the table's Rome items don't fit the allowance, the integrator picks cuts from section 12.3 at M1, in order, until they fit with 5 draws and 25 k triangles to spare. Each cut goes into `DECISIONS.md` before M2.
- The integrator then measures `grid-medium` after each art merge (section 16), so an overrun shows when it lands, not at M3.

### 12.2 Acceptance per preset

**The measurement.** `node scripts/measure.mjs --dist dist --out <dir> --plan docs/cities/rome/measure-plan.json`. The plan is GAMEPLAY §9's ten shots plus R0, with the critic's fixes and three more shots.
- Every race shot sets `at: 'race'` and `pause: true`. A shot with `s` places the player's car there (`placeOnRoad`); the rest of the field stays where it is.
- `measure.mjs` has no glide mode. A car placed at s 520 sits on the Oppian loop, not on the glide (the gate flies s 414 → 680 over the gap). So `glide-medium` uses the script's free camera, `cam`.

| Shot | Event and position |
|---|---|
| `title-medium` | oro, the title (no `at`): the grid's hero sweep (section 10.5) |
| `grid-medium` | oro, `at: 'race'`, `frames: 2`: the full field on the line. **Brief frame** |
| `midrace-medium` | oro, `at: 'race'`, autopilot, `frames: 110` (about 55 s, near the Circus), no `s`: the field strung out behind. **Brief frame**; P8 records where it lands |
| `glide-medium` | oro, `at: 'race'`, `s: 414`, `cam: { pos: [572, 24.5, 311.7], look: [618.7, 22.2, 332.1], fov: 60 }`: 9 m behind and 3 m above a glider at t 0.3 (the engine's lip is at (522.5, 16.4, 290.1), the landing at (714.9, 15.5, 374.1)), looking through Ring A with the arena on the right |
| `giro-medium` | oro, s 880: inside the Giro, the arena at LOD0 with G2 and G4 in view (new) |
| `aqueduct-medium` | oro, s 1383 |
| `circus-medium` | oro, s 1763 |
| `quay-medium` | oro, s 2350 |
| `capitol-medium` | trionfo, s 900 (circuit s 2503): the approach to the tunnel under the Capitoline's pines, which ATMOSPHERE's scatter counts at 95 scenery draws, as many as the grid (new) |
| `hairpin-medium` | carosello, s 2897 |
| `sprint-grid-medium` | trionfo, `at: 'race'`, `frames: 2` |
| `sprint-r2-medium` | trionfo, s 330 |
| `grid-low` | oro, as `grid-medium` |
| `grid-high` | oro, as `grid-medium` |
| `r0-medium` | oro, s 170 |

**Limits:**

| What | Limit |
|---|---|
| The brief's frames (`grid-medium`, `midrace-medium`, `sprint-grid-medium`) | ≤ 200 draws and ≤ 625 k triangles. This is the brief's limit, and it applies at the grid and mid-race with a full field |
| Every other Medium shot | a target of ≤ 230 draws and ≤ 750 k triangles, and a hard ceiling of Japan's worst measured Medium frame, 318 draws and 947 k triangles. Over the target, P8 applies section 12.3's cuts; over the ceiling, the shot fails |
| Low | ≤ 160 draws (or 173, the coast's Low title, if P1's M1 base measure rules 160 out), ≤ 400 k triangles |
| High | ≤ 320 draws, ≤ 950 k triangles |
| The first playable frame | < 40 MB |
| The build | < 150 MB (Rome's code is about 200–300 kB minified) |
| Drive → racing | < 15 s |
| Rome's extras built at Medium in the headless browser | < 1.5 s (they are built synchronously) |
| Per frame | no allocation in any `update()` |
| New post effects | none |

**Low drops:**
- signs, cats, particles and mist;
- umbrellas and scooters;
- palazzo B, with the palazzo caps halved;
- crowds to a quarter;
- G3's LOD1 from 336 m.

### 12.3 If a Medium shot is over: cut in this order

1. G3's LOD1 from 400 m (not 560).
2. Palazzi: near cap 80, and the simple far mesh from 250 m on.
3. Pull the scenery's far band in by 10 % (the kit's `bands`).
4. No shrubs in the `quarter` biome.
5. Fold the banners into G2 (saves 1 draw).
6. Split G1 into a near and a far half. This is a triangle cut, only if G1 is the cause.

**Triangle cuts** (critic; triangles are the likelier failure), in this order:
1. The umbrella pine's LOD0 from 552 to about 380 triangles, one ring of the crown fewer. Pines are most of the scenery's 108 k at the grid, so this saves about 20–30 k there.
2. On Medium, the groups' LOD1 from 320 m (not 420) and G3's from 420 m (not 560).
3. Shadows off for G2 on Medium (its broken columns cast little a racer sees). Each shadow-casting group counts twice.
4. Visible crowds on Medium at a third, with the gate group's 60 kept.

Each cut is recorded in `DECISIONS.md` with the shot it fixed.

### 12.4 Cut from the source documents (not built in Tier 1)

**No such field in the framework:**
- the scenery stretch;
- a sky star field;
- the `line`/`half` water fields.

**Engine asks, Tier 2:**
- water flow, opacity and foam (E11);
- `place(route, s)` audio (E10);
- the open quay H1 (E2);
- tunnels as route data (E1; the lid stands in).

**Changed or cut:**
- lettered signs, the "BAR" and the tabacchi T;
- the far band's second kind;
- LAYOUT's always-up 22 m ramps with fixed 120–140 m glides: the contract's ramps replace them;
- the sprint's extra start crowd;
- per-stretch lamp zones (E3);
- the cobble spans (E7).

## 13. Originality and respect

**What may be built.** Real places and historic monuments are fine (the owner's brief).
- Every monument here is ancient, or a public monument whose architects died more than 70 years ago.
- No modern copyrighted building is copied.
- Everything is a stylised procedural massing in Rome's own atlas.

**Symbols.** No SPQR, fasces, eagles, papal or civic arms, crests, club colours or flags with emblems.
- Rome's festival cloths are crimson with ivory borders and a thin gold fringe (section 3.4). The old draft's crimson-and-gold pair, and a crowd waving it, is the city's biggest football club's dark red and gold, so the gold stays a trim.
- The gate crowd waves cloths of many colours.

**Shapes with owners** (critic).
- The scooter (Tier 1b) is a generic boxy step-through, never the curved steel-monocoque shape of the classic Italian scooter. That shape is protected as a design and as a three-dimensional mark.
- The Vittoriano's two bronze quadrigas date from the late 1920s, and one of their sculptors died in 1956, so they stay protected in Italy until the end of 2026. Like all its sculpture, they are generic masses: a chariot block and four horse blocks, no likeness.

**No lettering anywhere:** signs are pictograms, the crowds' cards are plain colours, and the apparato's cloths are plain.

**The Vittoriano.** It is a national memorial.
- Its sculptures are generic massings (LANDMARKS §8).
- Nothing stands on or in front of its steps, and no crowd is placed there.
- The road passes beside it.

**Churches.** The road passes beside them, never through or over them: the Aracoeli moves off the tube (section 6.4). Nothing stands in front of a church door.

**Not modelled:** the Great Synagogue and the Bocca della Verità (LANDMARKS §8).

**Names.** Section 10.1's are invented:
- "Via dei Trionfi" is not used: it was the regime's name for Via di San Gregorio.
- "Ultimo Sole" (GAMEPLAY's suggestion) is not used: it is too close to Madrid's "Último Sol".
- The critic also renamed four (section 10.1): the cup ("Sette Colli" is a long-running swimming meet's name), "Carosello" (a television brand), and "Anello Imperiale" and "Anello d'Oro" (they echoed Madrid's "Anillo" and Venice's "Laguna d'Oro"). The code ids (`rome-anello`, `rome-oro`, `rome-carosello`) don't change; nobody sees them.

**Cars.** The rivals and cars are the game's own.

**Flag for the lead.** Italy's Codice dei beni culturali governs commercial reproductions of images of state-owned cultural heritage (LANDMARKS §8).
- Rome uses no photographs, scans or measured models, only stylised massings made in code.
- Default: nothing in the game. The lead decides whether the entry needs a note (section 14.2).

## 14. Conflicts resolved, and the lead's open decisions

### 14.1 Conflicts resolved

| # | Topic | The sources | Settled |
|---|---|---|---|
| 1 | The Colosseum and the gate's glide | LAYOUT and LANDMARKS: `L(566, 105)`, 23.1 m from the cornice, which passed LANDMARKS' own 20 m rule | check-world wants 28.6 m for tall props: it moves to `L(566, 111.5)`, 29.6 m (section 6.1) |
| 2 | Overlapping footprints | LANDMARKS §6.1: Maxentius × Venus and Rome 820 m², Venus and Rome × Colosseum 1,406 m², Vittoriano × Campidoglio 243 m² | three moves; every gap at least 0.5 m |
| 3 | The Aracoeli | LAYOUT: on the hill, or x −37 without E1 (overlapping the Vittoriano by about 3,159 m²); LANDMARKS §7.2: over the tube | the west shoulder at (−136, 186) on a podium (section 6.4) |
| 4 | The tunnel | LAYOUT: needs `RouteDef.tunnels` (E1) | Tier 1 is art only: tube, portals and lid (section 4.4) |
| 5 | Portal openings | LAYOUT: a single round arch | LANDMARKS §7.8: the tube's segmental section |
| 6 | Arch semantics | LANDMARKS: `clear` at the wall line, half to the inner face | the framework's: `half` to the post centre, `clear` the beam over the road. All arches recomputed (section 6.5) |
| 7 | The apparato's s | GAMEPLAY §5.1: s 344 | s 405 |
| 8 | Fabricio's underpass | LANDMARKS: an `arch` on the river-bridge prop | its own prop |
| 9 | Vexilla | LANDMARKS §5.4: every 40 m over s 60–380 | six arches, none in R0's flight zone, 9.5 m clear |
| 10 | Ramps | LAYOUT: always-up 22 × 1.4 m kickers with fixed 120–140 m glides | the contract's `RampSite` (GAMEPLAY §10.1.2) |
| 11 | Ramps per route | GAMEPLAY §10.1.1: at most 2; the brief: 1–2, 3 at most | circuit 3 (R0, R1, R3), sprint 2 |
| 12 | The first race's kicker | GAMEPLAY §10.2.1: none fits 231–755 m in on the circuit; ask the lead | R0 at s 180 (the valid lips are 150–198), validated by `gp/place.ts` |
| 13 | Rings | GAMEPLAY §10.1.4: A, B `{ramp: 0}`, C | the circuit has A and B `{ramp: 1}` (R0 is ramp 0 now); the sprint has A and C |
| 14 | The sprint's R2 | LAYOUT: s 160 (race m 124) | s 286 (race m 250), as GAMEPLAY §10.1.3 says |
| 15 | Sprint checkpoints | LAYOUT: spacing 300, which puts one at 336, inside R2's flight | spacing 380 |
| 16 | The open quay | LAYOUT: barrier `none` at circuit 2300–2440 and sprint 697–837 | `stone` until E2 (GAMEPLAY §10.1.8) |
| 17 | The gate crowd | LAYOUT §4.2's group crossed the glide line | laid out again (section 7.4) |
| 18 | Crowd sites | GAMEPLAY §4: the gate site at (601, 340), plus the sprint's start pair | (599, 344.5); the pair is dropped |
| 19 | Names | "Oro sul Colosseo", "Via dei Trionfi", "Tramonto sul Cupolone", "Giro del Colosseo", "Ultimo Sole"; then the critic's four ("Coppa dei Sette Colli", "Carosello", "Anello Imperiale", "Anello d'Oro") | section 10.1 |
| 20 | Pace | LAYOUT: oro 0.90, trionfo 0.93 | 0.92 and 0.94 (quick races only) |
| 21 | Water colour and ripple | LAYOUT: `#5D7A5A`, calm 0.25. ATMOSPHERE: `#4f6e52`, with `calm` read the wrong way round | `#4f6e52`; ripple 0.12 (river) and 0.07 (pool); `CityDef.water` wind 0.30, calm 0.10 |
| 22 | The water body's shape | LAYOUT: `line` and `half` on the river | not `WaterBody` fields: the river has no ellipses, and `waterAt` and Rome's mesh carry the shape |
| 23 | Audio | ATMOSPHERE §10: an audio API and `place(route, s)` that don't exist; this file's first draft: `place: () => 'harbour'` with `{ coast, forest }` beds, which is not `CityAudio` | `places: ['rome']`, `place: () => 'rome'`, `beds` → `{ water, trees }` (section 9.7; E10 later) |
| 24 | Backdrop crater | ATMOSPHERE: crater given as a radius | 4,800 as a diameter; the rim at about y 902 |
| 25 | Signs | ATMOSPHERE §9.3: lettered signs, "BAR", the tabacchi T | pictograms |
| 26 | Scenery kinds | LANDMARKS §5.2 against ATMOSPHERE §3.1 | ATMOSPHERE §3.1; the far band is pine only |
| 27 | The aqueduct's spring | LAYOUT: 4.7 m | 5.2 m (GAMEPLAY §10.1.5) |
| 28 | Lamps | ATMOSPHERE §9.1: lamp zones per stretch | one 30 m spacing (E3's fallback); the tube's own lamps every 12 m |
| 29 | Portal and Aracoeli ownership | LANDMARKS: in G1 and G5 | still `g1` and `g5` parts, built by P4 in `art/tunnel.ts` |
| 30 | The scenery stretch, water flow and foam, ATMOSPHERE's A6 | ATMOSPHERE | dropped (no fields), or E11 |

### 14.2 Open decisions for the lead (each with the default this file builds)

1. **The Aracoeli.** Default: on the west shoulder. The alternative is LANDMARKS' spot on the hill over the tube, which needs E1 or the lid to carry it.
2. **The open quay** (E2: three changes outside Rome, one in `race.ts`). Default: stone barriers.
3. **Rivals lifting at the gate** (E14; gameplay A). Default: the current tune.
4. **Names.** Default: invented titles with real places only. The owner's brief would allow monument names ("Oro sul Colosseo").
5. **The cultural-heritage flag** (section 13). Default: nothing in the game; one line in `DECISIONS.md`.
6. **The cup's unlock and its place in the tour.** `FIRST_EVENT` stays Japan's.
7. **The wet time trial on the sprint** (the contract's choice). Default: keep it.
8. **The first race's tip density** (`gate2` at race m 164, against `fly1` at 180). Default: keep it; P8 reports what plays.
9. **Which engine asks to fund after M3.** Default order: E3, E7, E1, E8, E10, E9.
10. **Rome and Madrid share a hero pattern** (critic). Madrid's design glides past an invented elliptical stadium, La Caldera, and its circuit rings it; Rome glides past the Colosseum and drifts round it. Both open at golden hour in ochre and terracotta, and both have a night event at their arena. Default: Rome keeps its hero, which is a real monument and can't move; if the lead wants the two further apart, Madrid's invented stadium is the one to change. Rome's renames (section 10.1) and the M2 "reads as Rome" check (P8) keep the rest apart.
11. **The gameplay merge** (critic). Rome's first race only shows its flights once GAMEPLAY A1–A3 are on the lead's branch (section 10.3). Default: build Tier 1 now and run the flight checks when it lands.
12. **A higher glide** (critic). The engine sets the gate's apex from the ground under the line: Rome's is 6.3 m, lower than Japan's 7.8 and 11.9 m. Madrid asks for `WingGateDef.minApex` (its E1). If the lead adds it, Rome sets `minApex: 10`, putting the glide level with the arena's second storey. Ring A follows the flight, because it is placed as `{ gate: 0, t: 0.5 }`; the apparato stands before the kick, so nothing overhead changes. P1 re-runs `gp/place.ts` and section 6.3's checks. Default: no change.

## 15. Build packages

### 15.0 Rules every package follows

**Branches.**
- The integration branch is `claude/city-rome`. P1 creates it from the lead's `claude/cool-knuth-tk6bhd`.
- Each package works in its own worktree:
  ```bash
  git worktree add ../wt-<pkg> -b work/rome-<pkg> claude/city-rome
  ```
  Then it links `node_modules` from the main checkout.

**Checks.** Each package owns `src/cities/rome/verify/pN.ts`:
```ts
export const CHECKS: Record<string, () => string[] | Promise<string[]>>; // [] passes; each string is a failure
```
- P1 writes `tests/cities/rome.test.ts` once, with 8 `describe` blocks that run every `CHECKS` entry as an `it`, and an `it.todo` while a package's record is empty.
- No package edits the test file after that.

**Stubs and frozen exports.** P1 and P2 write stubs first, so every package can build against the final names from the start.

P1's stubs:
- `trees.ts`: a `SceneryKit` with the six kinds and `pick` returning null;
- `furniture.ts`: the real `lampPosts` and `lampHeads`, and empty lists for the rest;
- `art.ts`.

P2's API commit stubs every `art/*.ts` with its frozen export:
- `parts(): GroupPart[]` in `g1`–`g5`, `far` and `tunnel`;
- `extras(track, ctx): CityExtra[]` in `fabric`, `crowds`, `vexilla`, `tiber`, `night`, `life` and `mist`;
- `buildRomeProps(items, shadows, preset): PropsBuild` in `props`;
- `sceneryGeometry(kind, lod)` and `sceneryColour(kind, t, out)` in `trees`;
- `postcard(theme, scene)` in `postcard.ts` (Japan's signature; an empty body until P7), so P7 never touches `art.ts` (critic).

`art.ts` wires them all once.

**Ownership.** A package changes only its own files.
- A change to another package's file, most often P1's `places.ts`, goes to the integrator, who makes it on `claude/city-rome`.
- P7 edits only the *values* in `sky.ts`, and only after P1 is merged.

**Before handing over**, run `npm run typecheck`, `npx vitest run`, `npm run check:world` and `npm run build`.
- Art packages also take their screenshots: `node scripts/measure.mjs --dist dist --out <dir> --plan <plan.json>` with their shots from section 12.2.
- At most 2 browsers run at once across all packages, all muted and headless with the brief's flags.

**Effort** below is in agent-days. Tier 1 totals about 2.0, down from the first draft's 3.3, which was well over the brief's 1.5–2 days.
- The savings come from porting the prototypes instead of rewriting them (`scripts/`, `lm/`, `atmo/`, `gp/`, `city/`), and from moving about 0.9 days of secondary art to Tier 1b (section 15.9), built right after M3.
- Nothing in Tier 1b is needed for Rome to read as Rome, for the hero moment, or for any check.
- Each moved item keeps its data and its reserved ground in `places.ts`, so it slots in later without moving anything.

| Package | First draft | Now | What moved to Tier 1b |
|---|---|---|---|
| P1 | 0.45 | 0.35 | nothing: a port of `scripts/romeRegion.ts`, `romeRoutes.ts` and the `gp/` and `city/` checks |
| P2 | 0.5 | 0.3 | G3's Ludus Magnus and the Baths of Trajan's exedra |
| P3 | 0.45 | 0.3 | Trajan's Markets' Torre, San Giovanni and Caracalla (the far domes stand in) |
| P4 | 0.5 | 0.3 | the Aracoeli; G5's Portunus, Santa Maria in Cosmedin, the Portico of Octavia, the island's travertine ship and two of the four bridges |
| P5 | 0.4 | 0.2 | signs, cats, umbrellas and scooters |
| P6 | 0.3 | 0.2 | nothing: a port of `atmo/kinds.ts` and `atmo/scatter.ts` |
| P7 | 0.35 | 0.2 | particles; it gains the postcards |
| P8 | 0.35 | 0.2 | the flight runs wait for the gameplay merge |
| **Total** | **3.3** | **2.05** | about 0.9 days |

### P1 Ground, routes and data (pure; M1) — 0.35 d

**Files:** `index.ts`, `names.ts`, `places.ts`, `terrain.ts`, `land.ts`, `routes.ts`, `checkProps.ts`, `events.ts`, `radio.ts`, `sky.ts`, `audio.ts` and `kit.ts`. Also the stubs above, `verify/p1.ts` … `p8.ts` (empty records for the others), `tests/cities/rome.test.ts`, and the appended lines in `src/cities/index.ts` and `src/cities/art.ts`.

**Exposes:**
- `rome: CityDef`;
- from `places.ts`:
  - `P0`, `U`, `R`, `L()`;
  - `LANDMARKS_AT`, with each landmark's centre, yaw, footprint, base and height after section 6.1;
  - `VITTORIANO_CUT`, `ARENA_BASIN`, `TUNNEL` (the portals, the span, the tube's dimensions), `ARACOELI` (section 6.4) and `FLIGHTS` (both routes' ramp and gate flight segments in world space);
  - `CROWD_GROUPS` (13 + 1, with section 7.4's changes) and `PHOTO_SPOTS`;
- from `terrain.ts`: `naturalHeight`, `inRiver`, `waterDist`, `TIBER`;
- from `checkProps.ts`: `checkProps(track)`, `palazzi(track)`, `EXTRA_KINDS`;
- from `sky.ts`: `ROME_TINTS`, `AFTER_RAIN`, `clear`, `ROME_LAMP`;
- `N` from `names.ts`.

**Depends on:** nothing but the framework.

**First commit (within 1 hour):**
- `places.ts`, `names.ts`, every stub, the registry lines, the test file and the empty `verify` files;
- a drivable port of `terrain.ts`, `land.ts` and `routes.ts`, so every other package can start;
- the inputs other packages draw from, with real data even before their checks pass: `palazzi(track)` (P5), `CROWD_GROUPS` (P5), `lampPosts` and `lampHeads` (P5, P7), `FLIGHTS` (P6) and `TUNNEL` (P4). Without them P5 and P7 would wait for P1's whole package.

Registering Rome puts it into the game's existing tests at once: `tests/routes.test.ts` flies its gate under the real physics and `tests/cities.test.ts` checks its audio, art and radio scopes. Those are part of P1's vitest from the first commit.

**Tier 1:**
- sections 4.1–4.3, 5, 6.1–6.3 (data and checks), 7.5, 9.1–9.3, 9.7 and 10;
- `kit.ts` with the barrier colours and `PropKit`: `sizes`, `wants` (calling `furnitureWants`) and `fixed` (`checkProps` + `palazzi` + `lampPosts`).

**Acceptance.** Typecheck, vitest, check:world and build pass, and `verify/p1` checks the following.

*Terrain*
- Heights at LAYOUT §3's pinned points, ±0.15 m.
- `VITTORIANO_CUT`'s clamp holds, and the arena floor is 8.6 ± 0.2 m.
- No ground below y 0 outside the water, on a 10 m grid over 6 × 6 km.

*Routes*
- `Track.length` is 3,156 and 3,060 m, ±2 m (the sprint races 2,994 m of it).
- Section 5.3's numbers hold, ±0.5 m and ±0.3 s.
- `validateRamps`, `validateRings` and `rampFlightZones` are clean on both routes.
- The checkpoints are section 5.4's, and none lies in a flight.

*Props and placement*
- Section 6.3's clearances hold.
- `placeProps` keeps every fixed prop on both routes.
- No footprints overlap, and every gap is at least 0.5 m.
- The crowd groups' clearances are as in section 7.4.

*Strings and events*
- The monument-name word list finds nothing in `names.ts` or `radio.ts`.
- Every radio key's scope is known.
- Races have 5 rivals, and every event has `classes: ALL`.

**M1 (drivable).** In the headless, muted browser, `?test&quality=medium&maxdt=0.5&autopilot=1&event=rome-oro` finishes with no console errors, and so does `event=rome-trionfo`. Drive → racing takes under 15 s.
- Save the outputs of `npx tsx scripts/ramp-spots.ts <route>` and `npx tsx scripts/map.ts <route>` for both routes to `docs/cities/rome/`.
- Measure the base at `grid-medium`, `midrace-medium` and `sprint-grid-medium`, draws and triangles (section 12.1's M1 gate), and send the allowance to the integrator.
- Send the M1 report: at most 12 lines.

### P2 Stone core and G3 (M2) — 0.3 d

**Files:** `art.ts` (replacing the stub), `art/stone.ts`, `art/geo.ts`, `art/groups.ts`, `art/g3.ts` and `verify/p2.ts`.

**Exposes:**
- `romeStone()` and the atlas cells;
- the kit helpers (section 3.1);
- `GroupPart`, `PartContext`, `buildGroups` and `GROUPS` (section 3.3);
- G3's `parts()`;
- the `CityArt`.

**Depends on:** P1's first commit.

**First commit (within 1 hour of P1's):**
- the frozen API in `art/groups.ts`;
- `art/geo.ts` working, not stubbed: it is a straight port of `lm/geo.ts` (300 lines), so P3 and P4 build, check and count their real geometry from their first hour (critic: with signatures only, they could not run a single vertex or budget check until P2 merged);
- `art/stone.ts` with its frozen cell names and `romeStone()` returning a flat-colour stand-in, which the atlas replaces later (draws and triangles don't depend on it);
- every `art/*.ts` stub;
- `art.ts`'s wiring.

**Tier 1:**
- sections 3.1–3.3;
- G3 (LANDMARKS §3.1, §3.4, §4.3): the Colosseum at its moved centre, the Arch of Constantine, the Meta Sudans, and the apparato with its cloths (section 6.5). The Ludus Magnus and the Baths of Trajan's exedra are Tier 1b; their footprints stay reserved in `places.ts`.
- Port `lm/geo.ts` and LANDMARKS' Colosseum prototype; don't redraw them.

**Acceptance** (`verify/p2`):
- The atlas paints 16 cells on the stubbed canvas.
- All groups share one program key, `romeStone`.
- `buildGroups` gives three LOD meshes per group, switched at section 3.2's distances.
- G3 stays within +10 % of 18.1 k / 2.0 k / 0.3 k triangles.
- Every Colosseum vertex is at least 29.6 m in plan from the gate's glide line.
- The apparato's posts are within 0.1 m of section 6.5's.
- Screenshots `glide-medium` and `grid-medium`: G3 is 1 draw plus 1 shadow draw in view.

### P3 G1, G2 and the far group (M2) — 0.3 d

**Files:** `art/g1.ts`, `art/g2.ts`, `art/far.ts` and `verify/p3.ts`.

**Depends on:** P2's API commit.

**Tier 1:**
- G1 (LANDMARKS §3.2, §3.5, §4.1), without the Aracoeli and the north portal: the Vittoriano inside `VITTORIANO_CUT`, the Piazza Venezia fountain, Palazzo Venezia and the east palazzo as plain crenellated blocks, Trajan's Column and the Basilica Ulpia's columns, Trajan's Markets as one stepped hemicycle (the Torre is Tier 1b), the twin domes, and the Campidoglio with the Tabularium at its moved centre;
- G2 (§4.2): Maxentius and Venus and Rome at their moved centres with the campanile, the fora's columns and Augustus's firewall;
- the far group (§3.6, §4.6): St Peter's dome (the sunset's target), Castel Sant'Angelo, the Pyramid and LAYOUT §4.4's far domes and towers. San Giovanni and Caracalla are Tier 1b; generic far domes stand in for them.

**Acceptance** (`verify/p3`):
- Budgets: G1 13.5 k / 2.4 k / 0.9 k; G2 4.3 k / 0.8 k / 0.3 k; far 5.0 k (+10 %).
- Section 6.3's flight rule holds for every part near R0: a top more than 10 m over the road means at least 29.1 m from the centre line.
- Every vertex above road height is at least 4 m outside the corridor. The Vittoriano's nearest part is at least 12.6 m outside it.
- Every far-group vertex is at least 290 m from both corridors.
- Screenshots: `grid-medium`, and `hairpin-medium` at night.

### P4 G4, G5, the tunnel and the ramp dress (M2) — 0.3 d

**Files:** `art/g4.ts`, `art/g5.ts`, `art/tunnel.ts` and `verify/p4.ts`.

**Depends on:** P2's API commit.

**Tier 1:**
- G4 (LANDMARKS §3.3, §4.4): the Arcus Neroniani with the skew road arch springing at 5.2 m, the Palatine's substructures, and the Circus's spina, metae, obelisk and seven dolphins;
- G5 (§4.5): the round temple of Hercules Victor, the Theatre of Marcellus, the two island bridges (Fabricio, with the underpass's arch, and Cestio), and the island's church and campanile as plain masses. Portunus, Santa Maria in Cosmedin, the Portico of Octavia, the travertine ship and §4.5's other two bridges are Tier 1b;
- the tube, both portals and the lid (section 4.4), with the lid's replay `bands` and the tube's baked daytime darkness;
- the dress for R0–R3 (section 5.3).

The Aracoeli (section 6.4) is Tier 1b. Its footprint stays reserved in `places.ts`, and P1's checks still hold it 5 m clear of the tube, so it slots in without moving anything.

**Acceptance** (`verify/p4`):
- *Tube:* the walls are 10.1 ± 0.05 m from the centre line, and the crown is 9.0 ± 0.1 m over the road at every 2 m of s.
- *Lid:* at least 0.3 m above the vault over s 2605–2742, and no lid face over the road outside s 2601–2746.
- *Replay cameras:* the TV-spot test of section 4.4 passes on both routes.
- *Aracoeli* (when built in Tier 1b): at least 5 m in plan from the tube's outer wall, and dry.
- *Aqueduct:* the soffit is at least 16.0 m over the road at the asphalt edge over s 1308–1428, with Ring B's top at least 3 m below it.
- *Bridges:* their river piers are inside the water.
- *Ramp dress:* never inside the corridor.
- *Budgets:* G4 5.2 k / 1.8 k / 1.2 k; G5 8.6 k / 1.6 k / 0.5 k (Tier 1 uses about 6 k of it); tube 2.8 k; lid about 5 k.
- *Screenshots:* `aqueduct-medium`, `quay-medium`, and the tunnel set piece at circuit s 2752, looking back into the tube.

### P5 Fabric, props and crowds (M2) — 0.2 d

**Files:** `furniture.ts` (adding to P1's stub; `lampPosts` and `lampHeads` stay as they are), `art/fabric.ts`, `art/props.ts`, `art/crowds.ts`, `art/vexilla.ts` and `verify/p5.ts`.

**Depends on:** P1's first commit (`palazzi`, `CROWD_GROUPS`, the footprints) and P2's API commit (`romeStone`).

**Tier 1:** sections 7.1, 7.2 (the nasone, the lamppost and the bollard), 7.4 and 7.6's vexilla. Signs, cats, umbrellas and scooters are Tier 1b; their lists stay empty until then.

**Acceptance** (`verify/p5`):
- *Palazzi:*
  - at most 100 near instances per variant within 250 m, and at most 300 far;
  - the instance arrays keep their identity across 100 `update()` calls (no allocation).
- *Crowds:*
  - the figures per preset are Low a quarter, Medium a half plus all 60 of the gate group, and High 1,310;
  - the gate group's front rank is at least 17 m from the glide line.
- *Furniture:*
  - none within the corridor plus 4 m, in the Vittoriano's steps zone or in front of a church door;
  - lamp posts are on the right at 13.7 m, with none in the tunnel.
- *Lettering:* nothing P5 paints (the facade atlas, the cards, the cloths) calls `fillText` or `strokeText` on the stubbed canvas. The sign painter is held to the same when Tier 1b builds it.
- *Colours:* no cloth or card is a two-colour dark-red-and-gold pair (section 13).
- *Draws in view at Medium:* palazzi 3 + 2, furniture at most 2 tiles, crowds 1, banners 1 (signs add 1 in Tier 1b).
- *Screenshots:* `grid-medium` (R0's crowd and the Fori's palazzi) and `glide-medium` (the gate crowd).

### P6 Nature and water — 0.2 d

**Files:** `trees.ts` (replacing the stub), `art/trees.ts`, `art/tiber.ts` and `verify/p6.ts`.

**Depends on:** P1 (`land`, `FLIGHTS`) and P2's API commit (the stub names).

**Tier 1:** section 8, and the water mesh in section 4.3.

**Acceptance** (`verify/p6`):
- The kinds' triangles and radii are section 8's.
- `pick` returns no kind inside the cuts, the river or a flight band, on a 10 m grid.
- The rows fallback gives `plane` at a water distance of 31.5–34.5 m with p 0.85 ± 0.05.
- The water mesh covers every `inRiver` sample on a 5 m grid and reaches at most 1 m past the outline. It is 1 draw.
- Screenshots: `quay-medium` and `circus-medium`.

### P7 Sky, night and postcards — 0.2 d

**Files:** `art/night.ts`, `art/mist.ts`, `postcard.ts` and `verify/p7.ts`, plus the values in `sky.ts` after P1's merge. `art/life.ts` (particles) is Tier 1b.

**Depends on:** P1 (`sky.ts`, and `lampHeads` in `furniture.ts`) and P2's API commit.

**Tier 1:**
- sections 9.4, 9.5 and 9.6's mist;
- checking the five events' looks against ATMOSPHERE §6: oro's golden hour into dusk, sampietrini's wet dawn and mist, trionfo's bright morning, carosello's night with the moon over the Colosseum, and cupolone's sun on the dome;
- **the postcards** (critic; about 0.05 d). `CityArt.postcard(theme, scene)` paints each route's land under the event's sky, as Japan's `postcard.ts` does, in about 100 lines of canvas paths and no lettering:
  - `fora`: the arena's arcaded ellipse, broken on one side, with umbrella pines and the white monument's colonnade beyond;
  - `circus`: the long grass hollow under the Palatine's arches, with the great dome on the horizon.

  These cards are the first look at Rome in the career screen. Without them the cup's cards show generic hills.

**Acceptance** (`verify/p7`):
- *The lamp-pool uniform:* two worlds disposed in either order end at 0.
- *Glows:* one glow instance per `lampHeads(track)` entry.
- *Low preset:* no mist (and no particles once Tier 1b adds them).
- *Postcards:* both themes paint on the stubbed canvas with no `fillText` or `strokeText`, and each differs from the generic hills (`drawPostcard` with no land), as `tests/postcard.test.ts` checks for Japan.
- *Allocation:* the buffers are reused in `update()`.
- *`rome-cupolone`'s sun:* ATMOSPHERE §6.2's solve, re-run on the final route, puts the sun within 1° of the dome at 19.10, seen from lap 2's Chariot Straight.
- *Screenshots:*
  - `hairpin-medium` (carosello);
  - `grid-medium` at 19.0 (oro's dusk);
  - `circus-medium` in cupolone at 19.0.

### P8 Assembly and finish (M3) — 0.2 d

**Files:**
- `docs/cities/rome/**`: this file, `DECISIONS.md`, `CHANGELOG-ENTRY.md`, `ENGINE-CHANGES.md` (empty in Tier 1), `measure-plan.json` and `shots/`;
- the targets' values in `events.ts`, and fixes to `radio.ts`;
- `verify/p8.ts`.

**Depends on:** every other package, merged.

**Tier 1:**
- section 11's runs;
- section 12's measurements, with cuts from section 12.3 where needed;
- the targets, from autopilot runs;
- the first 30 seconds (section 10.3), once the gameplay merge is in;
- the M2 "reads as Rome" check (below);
- the docs, the screenshots and the M3 report.

**The M2 "reads as Rome" check** (critic). Each M2 screenshot (`grid`, `glide`, `aqueduct`, `quay`, `hairpin`) must show at least two of: the arena's arcades, an arch over or beside the road, an umbrella pine's flat crown, a dome on the skyline, the white monument. None may be carried by what other cities lead with: free-standing white columns alone (Greece), water lined with palazzi alone (Venice), or ochre blocks under a stadium alone (Madrid). P8 notes in `DECISIONS.md` which items each shot shows, and sends a shot that fails back to its package.

**Acceptance:**
- *Checks:* typecheck, vitest, check:world, build and `node scripts/playtest.mjs --quick` all pass.
- *Budget:* every shot in the measure plan meets section 12.2's limits.
- *Autopilot runs:* 10 of `rome-oro` and `rome-trionfo` and 3 of each other event, and all finish. Before the gameplay merge these prove only that the road is drivable: R0 doesn't lift anybody, and nobody opens the gate on lap 1 (section 10.3). The flight records (R0's launch, rivals through the gate, whether `gate2` plays) are taken after the merge, or marked pending in `DECISIONS.md` and the M3 report.
- *Records:* section 11's numbers are in `DECISIONS.md`.
- *Lettering:* a spy on the stubbed canvas finds no `fillText` or `strokeText` anywhere in Rome's art.
- *Screenshots:* at most 8 JPEGs in `docs/cities/rome/shots/`, at quality 80 and at most 300 kB each.
- *Delivery:* `claude/city-rome` is pushed, with no PR, and the M3 report sent: at most 12 lines, with no model names.

### 15.9 Tier 1b, then Tier 2 (only after M3 passes)

**Tier 1b** (about 0.9 agent-days, the critic's cuts from Tier 1, in this order; each package builds its own items, and each item re-runs its package's budget and checks):
1. P4: the Aracoeli on its podium, with section 6.4's test (or its fallback card).
2. P7: particles (`art/life.ts`), section 9.6.
3. P5: signs (pictograms, section 7.3), then umbrellas and the generic scooters (section 7.2), then cats.
4. P4: G5's Portunus, Santa Maria in Cosmedin, the Portico of Octavia, the travertine ship and the other two bridges.
5. P2 and P3: the Ludus Magnus, the Baths of Trajan's exedra, Trajan's Markets' Torre, San Giovanni and Caracalla.

**Tier 2** (about 1.5 more agent-days, in this order):

1. **E3, lamp zones:** ATMOSPHERE §9.1's spacings and sides. The global 30 m uniform goes.
2. **E7, the cobbles:** the sampietrini spans and tint.
3. **E1, tunnels as route data:** the lid is deleted.
4. **E8, scenery rows.**
5. **E10, ambience along the road:** the tube's echo, the Circus's roar.
6. **E9, skyglow.**
7. **E2, the open quay:** only if the lead takes on the three changes. Then H1's barrier gap and the quay's dress follow.
8. **Art polish,** each with its budget re-measured:
   - the Aracoeli's full nave, if the fallback shipped;
   - G1's third LOD;
   - more motion in the crowds.

Every engine change is recorded in `ENGINE-CHANGES.md`, and each one is a new optional field with a do-nothing default.

## 16. Integration order

1. **P1's first commit** on `claude/city-rome`, within 1 hour: the data, the stubs, the registry lines and the test file. It is drivable soon after. P1 then finishes, and reports M1.
2. **P2's API commit,** within 1 hour after that: `art/groups.ts` frozen, `art/geo.ts` working (the port), `romeStone()`'s stand-in, and every `art/*.ts` stub with its frozen export.
3. **Three workflows of 2 agents** in parallel worktrees: (P2, P3), (P4, P5) and (P6, P7). Browsers are shared, at most 2 at once in total; packages queue their screenshots.
4. **Merges** into `claude/city-rome` in this order: P1 (its rest), P6, P7, P2, P3, P4, P5.
   - After each merge, run typecheck, vitest and check:world.
   - After each art merge (P6 on), also build and measure `grid-medium` against M1's allowance (section 12.1). An overrun is cut (section 12.3) before the next merge, not at M3.
   - Fix forward on the branch. Never edit another package's files in a worktree.
   - The order runs from small and independent to the groups, with the fabric last, once every footprint is final for its avoidance rules.
5. **M2, the look:** the screenshots `grid-medium`, `glide-medium`, `aqueduct-medium`, `quay-medium` and `hairpin-medium`, the "reads as Rome" check on each (section 15, P8), and the M2 report.
6. **P8, M3:** targets, AI runs, budget, docs and shots, by 11 Dec (12 Dec at the latest).
   - Merge the lead's branch at each milestone: `git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`.
   - The in-game flight checks (section 10.3's first 30 seconds: R0 lifting the field and the gate's glide through Ring A; and R1's flight through Ring B in the aqueduct arch) count only once that merge brings GAMEPLAY A1–A3. Before it, M3 records them as pending, not passed.
   - Push `claude/city-rome`, with no PR.
   - Report at M1, M2 and M3, at most 12 lines each, to session `session_01CBgdaSkC8uXnkAr5dqtRXZ`.
7. **Tier 1b, then Tier 2** (section 15.9), only after M3 passes.

## 17. Critic's notes (8 December 2026)

**How this was checked.** Read only, against the game's branch `claude/cool-knuth-tk6bhd`: `src/cities/` (types, art types, the registry, Japan), `src/audio/audio.ts`, `src/world/track.ts`, `placements.ts` and `roadMesh.ts`, `src/game/race.ts`, `tvCams.ts`, `world.ts` and `camera.ts`, `src/car/physics.ts`, `scripts/measure.mjs`, `docs/cities/BUILD-BRIEF.md`, and `tests/routes.test.ts`, `cities.test.ts` and `postcard.test.ts`. Madrid's, Venice's and Greece's designs were read for overlap. The numbers were re-run with the engine's own code in `critic/` (run from the game folder with `npx tsx <path>`):
- `verify.ts` → `verify-out.txt`: both routes on the engine's `Track` with Rome's height function and river, and section 5's ramps, rings and zones through `validateRamps` and `validateRings`;
- `glide.ts` → `glide-out.txt`: `tests/routes.test.ts`'s two gate tests on Rome's gate under the real physics, and an AI lap of each route;
- `pilotjp.ts`: the same AI lap on Japan's routes; both laps' runs are in `pilot-out.txt` and `pilot-runs.txt`;
- `japan.ts` → `japan-out.txt`: Japan's route numbers; `len.ts`: the routes' lengths as the engine reports them.

**Confirmed in the engine:**
- The circuit is 3,156 m; its tightest radius is 19.5 m (s 2897) and its steepest grade 9.1 %. The sprint's `Track.length` is 3,060 m and its race 2,994 m.
- The gate: kick 396, lip 414, landing 680, a 210 m span, apex 6.3 m. The checkpoints, ramps and rings validate clean on both routes at section 5's positions.
- The glide lands on its wheels at 26, 34 and 45 m/s after about 7 s, never rescued. The landing gap holds a sliding car (0.0 m past the edge; the test allows 1.5).
- The AI finishes both routes with no stuck frames.
- Rome reads as Rome and as no other city: the Colosseum's arcades, triumphal arches, umbrella pines, domes on the skyline and the white monument, on its own colours once the cloths changed (below).

**What changed:**
1. **Registry** (section 0). `CITIES` is `[japan]` and `ART` is `{ japan }` today; the draft named a coast city and "solmara", which aren't on the branch. Rome appends; `FIRST_EVENT` stays Japan's.
2. **Audio** (sections 2.2, 9.7, 14.1). The draft's `place: () => 'harbour'` and `{ coast, forest }` beds failed typecheck and `tests/cities.test.ts`. It is now the real `CityAudio`: `places: ['rome']`, `place()`, and `beds()` giving `water` and `trees`.
3. **The API Rome uses** (section 2.2). `CityArt.postcard` and `CityExtra.bands` were missing. P7 now draws the two route postcards (without them the career cards show generic hills), and P2 stubs `postcard.ts` so P7 never edits `art.ts`.
4. **Replay cameras in the tunnel's cut** (section 4.4, P4). The engine's terrain stays the open cut, so `tvCams.ts` put TV spots 12.3–17.6 m from the centre line, inside the hill, looking through it. The tunnel extra now returns about 110 `bands` a route, and P4 has a pure `TvPlanner` test.
5. **The tube by day** (section 4.4). Daylight lit the tube's inside like a gallery. Darkness is now baked into its vertex colours, with no new material.
6. **Flights wait for the gameplay merge** (sections 10.3, 11, 14.2, 16). On today's branch `rampAt` is flat, and a gate needs a full wing meter that starts at 0, so nobody flies R0 or the gate in the 1-lap `rome-oro`. Until GAMEPLAY A1–A3 land, the flight checks are pure and the in-game ones are recorded as pending. `startWing` is not to be used as a workaround.
7. **The screenshot plan** (section 12.2). `measure.mjs` has no glide mode, and a car placed at s 520 sits on the Oppian loop, so `glide-medium` uses the free camera, aimed from the engine's own lip and landing. Every race shot sets `at: 'race'` and `pause: true`. Two shots are new: `giro-medium`, and `capitol-medium`, where the scenery alone is 95 draws, as at the grid.
8. **The title** (section 10.5). The title camera sweeps round the car on the selected event's grid, and the title shows Japan's event, so it can't frame the glide. P8 checks `rome-oro`'s grid frame instead.
9. **The budget** (sections 1, 12.1–12.3, 16). The draft's base of about 70 draws was a guess. Japan measured 157–318 draws and 442–947 k triangles on Medium, and Rome's own items come to about 126 draws at the grid, so Rome fits the brief's 200 only if the base is about 74 or less.
   - M1 now measures the base and sets Rome's allowance, with cuts chosen there.
   - The integrator measures `grid-medium` after every art merge.
   - The limits follow the brief: 200 draws and 625 k triangles at the grid and mid-race. Other shots have a target and a hard ceiling.
   - Four triangle cuts were added.
10. **Effort** (sections 1, 15.0, 15.9). The draft's 3.3 agent-days became about 2.0, at the top of the brief's 1.5–2. About 0.9 days of secondary art moved to Tier 1b, which is listed in order. Nothing that Rome's read, the hero moment or any check needs was moved.
11. **Parallel work** (P2, section 16). P2's first commit now ships `art/geo.ts` working, as a port of `lm/geo.ts`, and a stand-in `romeStone()`. P3 and P4 can then build and count real geometry from their first hour, not only after P2 merges. P1's first commit carries the real data the others place against: palazzi, crowd groups, lamps, `FLIGHTS` and `TUNNEL`.
12. **Names** (sections 1, 10.1, 13). The cup's "Sette Colli" is a long-running swimming meet's name; "Carosello" is a television brand; "Anello Imperiale" and "Anello d'Oro" echoed Madrid's "Anillo" and Venice's "Laguna d'Oro". They are now Coppa del Travertino, Giostra di Notte, Circuito dei Fori and Ponentino. The code ids don't change.
13. **Colours** (sections 2.3, 3.4, 7.4, 7.6, 13). Crimson-and-gold cloths waved by a crowd are the city's biggest football club's colours. The cloths are now crimson with ivory borders, gold is only a thin fringe, the gate crowd waves many colours, and the gantry is crimson and ivory.
14. **Shapes with owners** (sections 7.2, 13). The scooter is a generic boxy step-through, not the protected monocoque shape. The Vittoriano's quadrigas stay generic masses, because one sculptor died in 1956, which keeps them protected in Italy to the end of 2026.
15. **Radio** (section 10.4). A key's scope is the part after its last `_`, and it must be a city, route or event id. The draft's rule also allowed a `sunset` scope, which `tests/cities.test.ts` refuses.
16. **The M2 "reads as Rome" check** (P8, section 16). Each look shot must show at least two Roman markers, and none may rest on what Greece, Venice or Madrid lead with.
17. **Smaller fixes.**
    - Section 5.2's 3,060 m is the engine's `Track.length`, not the race distance.
    - E6's gantry colours and E10's fallback match the real API.
    - The AI-lap results are ranges over seven runs, because the driver varies.
    - The Porta Capena fallback is a report to the lead; the frozen points don't move.

**Open risks:**
1. **The performance base is unmeasured.** Japan, on the same framework, went past the brief's limits in its busiest Medium frames (318 draws, 947 k triangles). If Rome's M1 base is over about 74 draws, the M1 cuts thin Rome's detail. Triangles are the likelier failure: the estimate already sits at the cap, and every shadow-casting group counts twice.
2. **60 fps on real integrated graphics can't be proven here.** The headless measure counts draws and triangles. It doesn't give a laptop GPU's frame time, and nobody ran Rome on one.
3. **The flights are unverified in game until the gameplay merge.** If GAMEPLAY A1–A3 land after M3, Rome's hero moment rests on the pure glide tests and a fixed-camera screenshot.
4. **The AI scrapes walls about three times as much as on Japan's routes,** nearly always at the same four places: the Oppian loop, the corner before R1, and Porta Capena's and Piazza Venezia's exits. Rivals reach R1's lip 30–55 m after scraping. It stays drivable (no stuck frames, and each route's laps within about 2 s of each other), but it may look clumsy, and R1's take-offs are a new thing for P8 to watch.
5. **A low glide.** At an apex of 6.3 m (Japan's are 7.8 and 11.9 m), the glide skims beside the arena's lower storeys and reads as fast rather than soaring. The fix is `minApex: 10` if the lead adds Madrid's E1 (decision 12).
6. **Rome and Madrid share a hero pattern:** an arena glide, golden hour, ochre, and a night event at the arena. Madrid's critic flagged the same thing from its side. The renames and the M2 check narrow it, but the lead may still move one (decision 10).
7. **The lid without E1.** The hill over the tunnel is a separate mesh over an open cut, so seams at its skirt and its shadows are a risk. The `bands` cover the replays, not the look; P4's screenshot looking back into the tube is the check.
8. **The effort assumes the ports work.** About 2.0 agent-days holds only if `scripts/`, `lm/`, `atmo/`, `gp/` and `city/` port with light changes. A package that has to redraw a prototype about doubles. Tier 1b's 0.9 days is outside the brief's budget; without it, the Tiber quarter is thinner and there are no signs, cats or particles.
9. **The cultural-heritage flag** (Italy's Codice dei beni culturali) stays the lead's decision. Rome uses only stylised massings made in code, never photographs, scans or measured models.
