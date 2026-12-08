# fixC decisions (M3 review L9, L5)

- L9: the tumbleweed's normals are each vertex's unit direction from the ball's centre (no computeVertexNormals), so the shell and core shade round instead of as 160 facets.
- L9: shell UVs stay two tiles round (u 0..2); a triangle whose u spans more than one tile gets +2 on its vertices below 1, and a pole vertex (none on today's icosahedron, kept for safety) takes the mean u of the triangle's others. The selftest pins that no shell triangle spans more than 0.6 in u.
- L9: the twig texture's mips are built with a 4 × 4 tent (a box gives only four alpha steps at 32², so the cut could not be placed), then each level's alpha is scaled so the texel at the 30 % edge sits exactly at the 0.4 cut; ties go to whichever side lands nearer 30 %. Levels 64² to 4² hold 29-31 %; 2² and 1² can't be split finer. Strokes went from 60 to 68 so the full-size level is also ~30 % (was 26 %). No alphaToCoverage (no MSAA).
- L9: the core shrank from 0.36 × 0.32 m radii (up to ~0.5 m with lumps) to 0.20 × 0.18 with a 0.2 lump, at most 0.24 m from the centre, and darkened from #8a6f4c to #5c4630, so it reads as shade inside the ball, not a second solid ball.
