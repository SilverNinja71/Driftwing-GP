# Package PE: decisions

- Each engine field's default is the old shader constant itself (the uniform's value equals the
  float the shader used to hold), so Japan's shaders compute exactly what they did; the rut term
  sits behind `if (uRoadRutK > 0.0)` so the default path doesn't run it at all.
- City colours in the new fields are sRGB hex and go through `THREE.Color` (to linear), like every
  other city colour; ATMOSPHERE W2 already reads the old bare constant as `#95856f` that way.
- E2's ruts: two darker tracks per lane, 0.85 m either side of the lane's middle (hw / 2), 0.3 m
  soft width, 85 % strength, shaded with the road's own noise. `kerbs: false` also lets the edge
  lines (if on) run through the corners, since the kerb zone no longer masks them.
- E3: the steel and sign are still built but not added to the road when `gateFrame` is `'none'`,
  which keeps the diff to three lines (no re-indented block); the unused geometry is never
  uploaded and is garbage-collected.
- E1 passes the city's terrain look through `createTerrainMaterial(terrain?)` from `World`, the
  one caller, rather than through the shared `worldUniforms` (which the road and barriers also
  read).
- `selftest/engine.ts` exports `selftest()` (as the lead asked) and also `TESTS`, the shape
  CITY.md §15.1 gives every selftest, so P1's harness can run it either way. It holds the city's
  values as constants (`WILDWEST_TERRAIN`, `WILDWEST_ROAD`, `WILDWEST_GATE_FRAME`) for the
  integrator to import, and once the city sets its fields it checks they match.
- The node test `tests/cities/wildwest-engine.test.ts` sets Japan's kit fields for one build and
  restores them, to check the road shader's uniforms and the missing gate steel and sign.
