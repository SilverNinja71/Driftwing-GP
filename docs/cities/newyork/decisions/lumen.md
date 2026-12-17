# lumen (P4: Lumen Square, neon and screens): decisions

- Gate towers stand from y 5.0 (0.5 m sunk into the 5.5 m paving) to 155.5 (the arch prop's y 5.5 + height 150); the lintel's underside is absolute y 129.5 (124 m clear, as the arch prop), its top 135.5.
- Tower body 0-135 m, aluminium band 135-136 m, crown 24 x 24 m to 150 m (heights above the paving), the inner-east corner rounded (r 6) so the wrap screen can turn it 0.3 m proud.
- Lintel: four 0.8 m chords and a 0.3 m deck (hero near mesh, lit), truss panels on both sides in the lattice (pattern 1), a 1.2 m cyan `underline` neon strip 5 cm under the underside, cyan lines along both sides.
- Screen blocks: podium (full CHECK_RECTS footprint, 12 m, shops) + a tower (w-6) x (d-6) set 1 m back from the square to the full height; their base sinks 0.6 m under the lowest natural ground; top = lowest ground + h. The audit measures footprints and heights from the built mesh.
- No rooftop sign frames above the blocks (they would break the check heights): each block's lattice sign frame hangs on the square face near the top instead.
- Main screens are centred at CITY 7.4's heights (north/south 40 m, NE/SE 35 m); 2-4 more screens stack above to at most 96 m; a ticker band on each podium fascia.
- The gate's south tower carries the leaderboard (8 car-colour bars that shuffle every 3 s as a permutation, a chequer header; no digits) over its wrap; the north tower's wrap shows ads.
- LED skin: a dim scanning-gradient screen on each tower's square (west) face; the window grid (class 4) shows elsewhere.
- Screens are registered by lumen.ts through `addScreen(c, ...)` (a WeakMap per NyCtx in screens.ts), so screens.ts draws them all in one mesh.
- Neon atlas is channel-coded (red: main tubes, green: animated part) and tinted per quad; the unlit half shows glass tubes by day. Picture names any module may use: `NEON_PICTURES` in art/neon.ts, plus composites 'blade' (frame + stacked icons) and 'underline' (flat strip facing down). Unknown names fall back to 'disc'. A NeonSign may carry an extra `colour2` (second part's colour).
- One sign in ten flickers by hash when a NeonSign leaves `flicker` undefined; `flicker: true/false` is respected.
- Lumen Square, for the 0.35 neon floor and always-on halos: x -1100..-660, |z| < 130.
- The radio mast sign moves to the west theatre's street (east) face at x -1015.6 (the table's (-1040, 58, 160) is inside that 70 m block).
- Marquees stand on the theatre faces (x -1015.6 / -980.4), facing Lantern Avenue; other table signs face the nearest race road; the refinery's cube and the terminal's ferry face west.
- Screens push c.lights (gain 1.2, r 60) and a dim always-on `screen` glow at CITY 7.4's six positions; neon pushes one `neon` glow per sign (strips one per 8 m) and a light (gain 1.6).
- Request to heroes.ts: the refinery's sign frame should leave its west face at x ~295.6, y 35.8-45.8, z -585..-575 clear for the sugar-cube quad.
- Not built here: the lower second truss (Tier 2); the Courthouse, Clockworks and steam-works floods (CITY 7.4 lists them under P4; they belong with heroes.ts).
