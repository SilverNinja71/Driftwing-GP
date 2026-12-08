# The lead's M3 review (8 December): fix list

One small commit per item. Items in brackets name the package that owns them in this round.

CODE (quick) [fixA]
- C1 rail.ts ~694-707 and ~722-730: placeCars and the wheel loop each make a CARS.forEach closure every frame (2.7 kB a call). Switch to index loops, including c.wheels, so the "no per-frame allocation" comment (~687) is true.
- C2 tests/cities/wildwest-art.test.ts and wildwest-engine.test.ts break the one-test-file rule, and the engine file runs selftest/engine's selftest() a second time. Move their checks into the TESTS of selftest/art.ts and selftest/engine.ts (the engine area already gets the stand-in canvas), then delete both files.
- C4 routes.ts:30 and DECISIONS.md:9 say the danger stretches wait for "E1/E2". Write instead: "the lead's wall-gap/fall engine change and G3's fall trigger and respawn rule, at the gameplay merge".
- C5 atlas.ts ~266 and ~353: after the last release(), the 8 MB of atlas bytes and the 3 materials stay on the heap. Don't simply null them (main.ts disposes the old World before building the next, so each route change would repaint the atlas). In release(), when users reaches 0, setTimeout(0); when it fires, if users===0 && shared===s, dispose the materials and texture and null both. Record in DECISIONS.md.

LOOK, MAJORS
- L2 [fixB] The cliff skirts read as painted boards (mine yard's right wall; the mesa in heli S10). In ground.ts skirtMaterial:
  1. Band wander from 2D noise on vWPos.xz (0.02 plus a 0.08 octave, ±2.5 m); today keyed on x+z, so a wall along (1,-1) gets none.
  2. Blend each band edge over 1.5-2 m (smoothstep on uTops[i]); the 1.2 m dark ledge a gradient.
  3. Varnish as land.ts ~177-186 does: streaks hang from the cap and from the 215 and 170 edges, fade over ~18 m, two width octaves on xz (0.35 and ~0.9).
  4. Keep the cream band (selftest/land.ts pins it). Fade the skirt's lowest 4-6 m above each mesa's cliff foot to a darker talus colour, via a per-vertex foot-height attribute.
  5. Geometry: 2 more rows per segment, 0.5-1.5 m inset at the 170 and 200 band tops; jitter the top edge ±0.5 m; taper the last segment at each road cut. Raise the 7k cap in selftest/ground.ts if needed.
- L3 [fixA] Sundown Arch's cream band is a white zigzag staircase (tilted rings, each quad takes its corner's cell; worse at LOD1/LOD2, Low uses LOD1). Choose R10/R11/R12 per fragment from world y (LANDMARKS 2.1); keep the pinned triangle counts (3,456/1,008/288). Make the 170 m notch a smooth falloff, not a step. Keep W(u).
- L8 [fixB] Last Chance Tunnel's headwall is a flat-topped dark slab (~500×200 px) dead ahead against the brightest sky before the leap. In ground.ts ~398 and ~433: crest follows naturalHeight (drop/raise the 20 m cap) to join the cut walls; 4-6 m low-frequency crest noise with ledges at band tops; slope the ±34 m ends into the cut walls; keep the foot out of the cream band or match the terrain.

LOOK, MINORS (after the majors)
- L6 [fixB] The playa glow sheet spans the railway fill as a cream ramp floating 3-7 m up (ground.ts ~263 splits cells only near the road). Also split where railDist(x,z) < 40; multiply alpha by 1 - smoothstep(PLAYA.y+0.5, PLAYA.y+2, h), alpha stays 0.62; selftest sampling cell midpoints vs terrainHeight: within 0.5 m wherever alpha > 0.02. No mud cracks (D32).
- L9 [fixC] Tumbleweeds read as faceted lumps: life.ts ~233 computeVertexNormals → use the unit direction as normal; raw atan2 UVs (~229) break the seam — per triangle, when it spans tiles add 2 to any u < 1, pole vertices take the triangle's mean u; scale each mip's alpha so ~30% of texels pass 0.4 at every level; shrink and darken the core to ≤ 0.25 m. No MSAA, so no alphaToCoverage.
- L7 [fixB] Sundown Gorge's walls are smooth orange curtains: thin beds or 2-3 ledge steps in the gorge branch of heightAt, OR a strata wall with the skirt material at ~0.9× half width, rim down, cut within 30 m of the road (lip, landing, Narrows), merged into wildwest-skirts (no new draw). Vary GORGE.w only away from points 5-10. Sparse boulders and scrub within ~300 m of the rims.
- L4 [fixA] Night: window lights come from a running counter, so 3 of 10 fronts have no lit street window, and upper floors change at the LOD switch (~200 m). Hash each window by (seed, floor, bay, wall); if a front would have none lit, light the one by the door. Don't lift the night sky.
- L5 [fixC] The 18.9 sundown matches the tour's shared key (looks like the bay city's Lamplighter). Make it a dry desert sundown: zenith dark navy under an amber-gold horizon (a brighter cobalt zenith blends to lilac); tint a warm neutral #fff0dc, not pink; cloud low; red rock in the finish frame.

NOT TAKEN: L1 mesa colour, L10 S6 lip frame, C3, C6.
LATER (with the base broadcast): radio wingFull_* → gateAhead_*, Stage 0/1 items, rail §9.6 re-time.

Report: same-run Medium numbers vs Japan, re-shot frames of the grid, mine yard, lip arch, lake, finish, the night grid, First Light and Prospector's Drift.
