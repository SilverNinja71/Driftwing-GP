# skyline (P5's far skyline): decisions

- One mesh `ny-skyline` (1 draw, no shadow, `frustumCulled = false`), built with core.ts's `Kit` but drawn with its own patched `MeshStandardMaterial` (same aSurf/aUv conventions as the city material), so it can carry the depth pull and distance-averaged windows without touching the frozen core.
- Depth: real depth everywhere; in the vertex shader, only vertices farther than 0.9 x far are pulled along their view ray to d' = 0.9f + 0.09f(1 - exp(-(d - 0.9f)/f)). `gl_Position` changes, `mvPosition` doesn't, so fog and lighting use the true distance. `far` comes from the camera each frame into a uniform (no allocation; starts at the preset's far). No depth slab.
- Windows: the city shader's per-window grid shimmers at 2-5 km, so the skyline's windows fade (by `fwidth`) to their dimmed average once a cell is under a pixel, with 16 x 12 m patches of lit and dark floors so the far facades stay patchy at night instead of a beige haze.
- Glowing parts (necklace bulbs, jib lights, the lighthouse lamp, the far lights) take only 40 % of the fog, so the night horizon keeps its lights in rain.
- Clearance: the audit holds every vertex 1.2 km from both corridors (road half-width + shoulder). Towers keep 1.26 km, the plain blocks 1.6 km (beyond the districts' lots).
- Downtown Brooklyn moved from x ~1,300 to around (2,150, -180): at x 1,300 it would stand about 0.5 km from Ropewalk Street, against the 1.2 km rule. Its 18 towers are 120-220 m.
- Downtown (z > 640, x < -300) has room for only 14 towers beyond 1.26 km (Manhattan ends at z 1,470), all in its west part; Midtown has 72 (150-330 m, Art Deco set-backs with lit crowns, glass with slanted or lit caps, brick slabs).
- The Riveter Bridge stays where LANDMARKS 4 puts it (towers at x +-200 on z -1,650), about 1.16 km from Ropewalk Street; the audit exempts its box from the 1.2 km rule and holds it to 1.1 km instead.
- The Riveter: steel legs, X-braced panels, struts, a solid 7 m deck truss, granite piers and anchorages at x +-560, two cables as beams, necklace bulbs every 30 m (glow parts); its tower tops flash red (2 extra aviation glows).
- The Northgate Arch: two rusty ribs (16 segments, top and bottom chords, verticals), a faint red floodlit glow on the steel, red lamps along the top chord, a steady red light at the crown, the deck at 44 m, concrete abutments.
- Cranes: eight at x 1,940-2,860 on the Brooklyn shore, booms south over the water, steady red jib lights (lit day and night); the container ship lies alongside at x 2,400.
- Lighthouse: at PLACES' (-900, 3200), a 4 m lawn-and-rock island, the 22-point star fort (radii 26/40, 1-6 m), a 26 m granite tower tapering 4.4 -> 2.8 m, a cast-iron gallery, a lit lantern room and an iron dome; plus one warm 'beacon' glow. No statue; no sweeping beam (Tier 2).
- Far lights: octahedron dots in the mesh (not sprites), so the depth pull keeps them inside the far plane: about 90 along the far cliffs' top, about 120 on the far shore 4.35-4.85 km south.
- Aviation: 40 blinkers (0.5 Hz, random phase, noFog, kind 'aviation') on random towers over 170 m, plus the Riveter's two tower tops: 42 glows in all.
- Plain blocks: a 110 m grid on Manhattan and Brooklyn land out to 5.3 km, merged 2 x 2 beyond 3.5 km and 3 x 3 beyond 4.6 km, Manhattan's rising towards Midtown and Downtown; they skip the tower footprints and the two bridges' approaches.
- Cost: about 20.1 k triangles (cap 25 k), built in about 90 ms.
- Request for the districts agent: no district lot reaches 1.26 km from the corridors in this mesh's tower zones without checking `skylinePlan().towers` (exported from art/skyline.ts) for overlaps; towers are 1.26 km+ off the roads, lots are up to about 1.6 km.
