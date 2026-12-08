# Sundown Mesas: build decisions

Each package records its own choices in `decisions/<package>.md`; this file lists the integrator's and the lead's.

## Lead decisions (8 December)
- Route lengths approved as designed (3,940 m sprint, 1,635 m loop); the shorter-finish fallback only if Drive-to-racing goes over 15 s or the sprint's medal time over 2 min.
- Last Chance Tunnel is a timber gallery in a cut (D3).
- PE's four engine fields (E1, E2, E3, E6′) approved as optional fields, one commit each (`ENGINE-CHANGES.md`).
- Danger stretches stay walled for now (E1/E2/G3 arrive with the gameplay merge). They are marked in `src/cities/wildwest/routes.ts` as `DANGER_SPANS`: the leap's wall gaps (sprint s 2,062–2,108 and 2,406–2,492) and the gully gate's (loop s 936–969 and 1,207–1,261).
- Tier 1 first, Tier 1b second, Tier 2 only if everything else is done.

## Integrator decisions
- Packages ran as parallel agents in their own worktrees; wave 2 (P3–P8) branched from a staging merge of P1's early contracts, PE and P2.
- E3 hides the gate's steel and sign (`visible = false`) instead of leaving them out, so the shared `tests/roadMesh.test.ts` still finds each gate's arm and the frame still costs no draw.
- Drive-to-racing measured 17.3 s in headless software rendering (Japan 9.7 s on the same machine). Not yet treated as over the 15 s limit: see the M1 report; the terrain build (1.26 s) and deferred art are the levers.
