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
