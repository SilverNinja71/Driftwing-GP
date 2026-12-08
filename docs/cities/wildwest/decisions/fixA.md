# fixA: decisions (M3 review C1, C2, C4, C5, L3, L4)

- C2: the deferred-build check is an async function in selftest/art.ts's TESTS (vitest awaits it); the engine area's road/gate checks build Japan's `japan-gates` road lazily on first use, and read src/game/world.ts through a `?raw` import instead of node:fs.
- C5: a selftest (`the last release frees the materials and atlas a tick later`) uses plain identity checks: vitest's `toBe` on these objects deep-compares the atlas for its message and took 7 s. `wwMaterialUsers()` is exported so the check only expects a rebuild when nothing else held the materials.
