# P5 (nature, without the skyline): decisions

- Ground: ATMOSPHERE 2.2's GROUND styles converted to linear once at load; built zones keep `veg` <= 0.04 (wharf weeds 0.2 dropped to 0.04 so no grass shows), paving by zone (wharf setts, Brooklyn brick patches, Heights bluestone, civic granite, Lumen slate with 24 m granite bands, Manhattan asphalt/concrete), sidewalk concrete within 4.5 m of a race road.
- Ground `tone`: 1 (granite-grey stone) everywhere except the Heights and Brooklyn (0, warm brownstone/brick) and the far shore (0.5).
- `parkAt` and `gardenAt` are exported from ground.ts so the audit (and anyone placing scenery) can use the same masks.
- Fixed trees: Lantern Avenue rows 15 m apart (not 10-12) to keep the avenue's 400 m cell near CITY.md 12's 15 k fixed-tree line (main pass about 8.4 k there; shadow pass doubles it).
- Lantern Avenue's west row (locusts, scale 0.72-0.76) at x -1013.7, z 62-242; east row (planes, 0.82-0.86) at x -986.6, z 69.5-249.5. West crowns touch the west theatres' wall (x -1016) at most 0.3 m.
- Fixed trees sit 0.25 m into `track.terrainHeight` (like engine scenery); cells are shown while the camera is within 650 m of the cell's bounding circle (checked every 0.25 s from `nyUniforms.uNyCam`).
- The "square's plaza trees" are the Courthouse plaza's four planes; Lumen Square itself has only its eight planters (ATMOSPHERE: no trees in the square).
- Tree shapes: ATMOSPHERE 3.1's autumn colours (plane olive, locust gold, maple red, ailanthus olive) with a leaf-litter disc baked into each tree at y 0.31 (0.06 m over flat ground after the engine's 0.25 m drop). Ailanthus L1 is 48 triangles (table: 44).
- Rock: icosahedron with its hidden base triangles dropped (58 / 18 triangles), lowest vertices clamped to y 0.
- Ferry: the stern is a half-ellipse inside the aft check circle (x 270-277.5); full 16 m beam from 277.5 to 322; the bow tapers to the stem at x 336 at hull height (<= 3 m), 2 m past the ferry rectangle (the slip spec says 336). Everything above 5 m is inside x 284-334, z -223..-207 (audited).
- Ferry layout: lower cabin x 284-326, upper cabin x 287-326, wheelhouse x 318-326 on the top deck, funnel at x 299. Its windows are glow panes (dark glass by day).
- Boats: one Kit-built geometry with an `aPivot` attribute, own MeshStandardMaterial + a customDepthMaterial with the same NY_BOB (shadows bob too); 896 triangles.
- Request to P7 (crowds): the ferry's top deck (upper cabin roof) is at 11.4 m, not 12.5 (12.5 is the rail top); the wheelhouse stands at x 318-326 and the funnel at x 299 (r 1.6), inside CROWD_GROUPS.ferry's 40 x 10 box.
- Request to P4 (theatres): Lantern Avenue's street trees stand at x -1013.7 and -986.6 with crowns from about 3.5 m up; marquees deeper than 2 m off the theatre walls would meet them.
- SCENERY's pick logic and odds are unchanged (both scenery tests and check:world pass).
