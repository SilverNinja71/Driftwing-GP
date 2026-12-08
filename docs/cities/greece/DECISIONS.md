# Greece (Helionisos): build decisions

Choices made while building, where CITY.md left room or had to change. Package notes are in `decisions/pN.md`; this file collects the ones that matter to the lead and owner.

## Session-level

- **How it was built.** One foundation commit (P1's first commit and P2's freeze, together), then seven package agents (P1 rest, P2–P7) in parallel, each in its own git worktree and branch (`work/greece-pN`), merged into `claude/city-greece` in CITY.md section 16's order. P8 (assembly, budget, finish) is done by the city session itself.
- **Danger stretches stay walled (lead's note, 8 December).** The old port (Helios s 700–880) and the Balcony (Helios s 2272–2412) are walled road: `barrierZones` `'none'` hides the rails but the collision walls stay. `PLANNED.sideBarriers` in `src/cities/greece/routes.ts` marks both stretches (open edge on the left, the sea side) so the lead can open them when E1 (open edges) and E2 (falls and respawns) merge with the gameplay branch. The Balcony church keeps its stone parapet (s 2296–2326) with no open edge in front of it, open or not.
- **The cup** is the Helionisos Cup (critic's C4).
- **No engine changes in Tier 1** (see `ENGINE-CHANGES.md`).
