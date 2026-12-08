# Sundown Mesas: engine changes (package PE)

The four Tier 1 engine changes of CITY.md §3.2. Each is a new optional field or argument; absent,
every uniform takes today's constant, so every other city renders exactly as before. Each landed as
its own small commit, so the lead can keep or revert each one alone. `src/cities/wildwest/selftest/engine.ts`
and `tests/cities/wildwest-engine.test.ts` check the defaults and the plumbing.

## E1: terrain rock mix and bare colour

- **Files:** `src/cities/types.ts` (`CityDef.terrain?: { rockMix?: number; bare?: string }`),
  `src/world/terrainMesh.ts` (`terrainLook()`, the `uRockMix` and `uBare` uniforms;
  `createTerrainMaterial(terrain?)`), `src/game/world.ts` (passes `this.city.terrain`).
- **What:** the terrain shader's `vKind.y * 0.45` (how much of its own colour steep rock keeps)
  reads `uRockMix`, and the bare patches' `vec3(0.3, 0.235, 0.16)` reads `uBare` (sRGB hex,
  converted to linear like every other city colour).
- **Why:** at 0.45 the mesas' red walls come out dusty rose (ATMOSPHERE W1); the bare patches are
  a grey-brown where the desert wants pale caliche (W2).
- **Default:** `rockMix` 0.45, `bare` the linear colour (0.3, 0.235, 0.16): the old constants.
- **Here:** `{ rockMix: 0.9, bare: '#e8d3ac' }`, and `ROCK_MIX = 0.9` in `land.ts` (§5.3).
- **Fallback if removed:** delete the city's `terrain` field and set `ROCK_MIX` back to 0.45 in
  `land.ts`: `ground()` pre-compensates the rock colours (§5.3), and the cliff skirts (§11.3) keep
  their true colours.

## E2: the road surface

- **Files:** `src/cities/types.ts` (`CityKit.road?: { colour: string; lines?: boolean; kerbs?: boolean; ruts?: string; verge?: string }`),
  `src/world/roadMesh.ts` (`roadLook()`, six road-shader uniforms; `buildRoad` reads the city's `kit.road`).
- **What:** `uRoadColour` replaces the asphalt base `vec3(0.078, 0.078, 0.082)`; `uRoadLines`
  multiplies the edge and centre paint; `uRoadKerbs` multiplies the red-and-white kerb zone on
  tight corners; `uRoadVerge` replaces the shoulder gravel `vec3(0.30, 0.27, 0.23)`; `uRoadRuts`
  with `uRoadRutK` paints two darker wheel tracks per lane (0.85 m either side of the lane's
  middle), behind an `if` on the uniform so the default path skips it.
- **Why:** a dirt road for the Wild West (LAYOUT 6.8, ATMOSPHERE W10). The road-dress ribbon
  above the road was withdrawn (CITY.md D12, §11.12): it would fight the skid marks, the wet
  sheen and the kerbs, and still leave the white lines showing.
- **Default:** asphalt and gravel at the old constants, lines 1, kerbs 1, ruts off (`uRoadRutK` 0).
- **Here:** `{ colour: '#a8835a', lines: false, kerbs: false, ruts: '#8a6a46', verge: '#b89668' }`.
- **Fallback if removed:** none needed: delete the city's `kit.road`, and the road stays asphalt
  with white lines and kerbs (CITY.md §18, open risk 2).

## E3: the gate frame

- **Files:** `src/cities/types.ts` (`CityKit.gateFrame?: 'cantilever' | 'none'`),
  `src/world/roadMesh.ts` (one flag; with `'none'` the gate's `gate-steel` and `gate-sign` meshes
  are still built and added, but hidden (`visible = false`), so they cost no draw and the shared
  `tests/roadMesh.test.ts` still finds each gate's arm).
- **What:** `'none'` leaves out the steel pylon, its arm and the sign lettered DRIFTWING GATE over
  each wing gate's kicker lane. The kicker plate and the holographic barrier along the wall gap
  are built as before.
- **Why:** the city's ranch gate stands over the kicker in their place (LANDMARKS 12, CITY.md
  D18, §12.2); the steel and the lettering don't belong in 1880s Arizona (BUILD-BRIEF §4, D35).
- **Default:** `'cantilever'`: the frame and sign are built exactly as before.
- **Here:** `'none'`.
- **Fallback if removed:** delete `gateFrame`; the ranch gate then stands 20 m before the kicker's
  start (`track.gates[i].kickFrom`), clear of the cantilever (§12.2, §11.14).

## E6′: the focus car for extras

- **Files:** `src/cities/artTypes.ts` (`CityExtra.update`'s optional 4th argument
  `focus?: THREE.Vector3`), `src/game/world.ts` (`World.update` passes the `focus` it already
  receives).
- **What:** a city's extra pieces learn where the focus car is each frame. It is the same vector
  `World.update` hands the sky; extras read it and must not change it.
- **Why:** the Sundown Mail is driven from the focus car's progress (CITY.md D17, §9.6) and the
  tumbleweeds react to its hits (§11.8). The camera's position misleads both under TV and replay
  cameras. The full race context LAYOUT 6.7 asked for (E6) is cut down to this position.
- **Default:** existing extras declare three parameters and ignore the fourth: nothing changes
  for Japan.
- **Here:** read by the train's driver (`art/rail.ts`) and the tumbleweeds (`art/life.ts`).
- **Fallback if removed:** those extras use the camera's position (the train projects it onto the
  road; the tumbleweeds take the camera's projected point, ±2 m).
