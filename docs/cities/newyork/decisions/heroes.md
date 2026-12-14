# heroes (P4: art/heroes.ts, audit/p4.ts)

- Every hero stands on the lowest natural ground over its footprint (`heroBase`), so no corner floats; heights are measured from there.
- Footprints are the whole built bounding box (near and far, lattice included) and match CHECK_RECTS within 0.5 m; overhangs (cornices, the Clockworks' 25.6 m cornice, the Aurelian's 35.8 m podium cornice) are trimmed to stay inside it.
- The Aurelian: LANDMARKS 3.2's stages, spines, chevron reliefs, pinnacle fins, four amber drums with copper fins; the spire tip at exactly 380 m, the blinking red aviation light is a glow (0.5 Hz, noFog), the white beacon a steady glow below the tip.
- Vela: roof at 370 m (not 366) so the sail's top (48 m) and the luff spar end at exactly 420 m above the foot; the sail bows to the south-west; no 20 s brightness wave yet (Tier 2, needs a shader).
- Theatres: ground floors set back 4 m so the marquee canopies (4.2-6.0 m above the ground, lit soffits) stay inside the footprint; canopy fronts lie on the footprint lines x -1016 (west row) and x -980 (east row). Canopies at z 70, 125, 180, 232 (west) and 85, 135, 185, 250 (east).
- Request (neon): CITY 7.4's marquee at (-1016, 6, 330) is outside both theatre footprints (beside the Clockworks); there is no canopy there. Its y values read as height above ground here (ground 6.5).
- Refinery: the sign frame faces west with its lattice back at x 296.3 (legs 296.8, rails 296.5), z +-20, 31-46 m above ground, following CITY 7.4's (296, 40, -580); the neon pictogram belongs at x <= 296.0. If the neon module follows LANDMARKS' x 286 instead, ask heroes to move the frame.
- Terrace: the roof terrace is at absolute y 22 (CROWD_GROUPS' terrace y 22 is absolute, as the ferry's 12.5 is); the glass pavilion and ten pennant poles on the north edge (z 35.9) reach 22 m above the ground, the check height. North face exactly z 35.5.
- Ferry terminal: the clock turret is inside the 56 m footprint (its north end, z -243..-238.6), not 2 m beyond it as in the prototype.
- Courthouse: the attic plus a glazed roof lantern makes the 38 m check height; portico on the north (-z) face, slightly self-lit (glow) for the floods; flood glows at z 125, 4 m above ground, x -460/-440/-420.
- Clock faces (Clockworks, terminal) show four hour bars and fixed hands (no numerals); hands are not driven by the race hour (Tier 2).
- Glow kinds used: 'aviation', 'beacon', 'crown', 'clock', 'flood', 'marquee'. Lights: Clockworks faces, Courthouse floods, the eight marquees.
- Bands: circles along every banded hero's long axis (Terrace, sheds, terminal, refinery, Clockworks, Courthouse, theatres).
- Budget: about 4.3 k near + 1.4 k far triangles for all heroes (audit caps near + far at 15 k), 2 draws (+ the shared lattice: 8 triangles).
