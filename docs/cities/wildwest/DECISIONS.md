# Sundown Mesas: build decisions

Each package records its own choices in `decisions/<package>.md`; this file lists the integrator's and the lead's.

## Lead decisions (8 December)
- Route lengths approved as designed (3,940 m sprint, 1,635 m loop); the shorter-finish fallback only if Drive-to-racing goes over 15 s or the sprint's medal time over 2 min.
- Last Chance Tunnel is a timber gallery in a cut (D3).
- PE's four engine fields (E1, E2, E3, E6′) approved as optional fields, one commit each (`ENGINE-CHANGES.md`).
- Danger stretches stay walled for now (they wait for the lead's wall-gap/fall engine change and G3's fall trigger and respawn rule, at the gameplay merge). They are marked in `src/cities/wildwest/routes.ts` as `DANGER_SPANS`: the leap's wall gaps (sprint s 2,062–2,108 and 2,406–2,492) and the gully gate's (loop s 936–969 and 1,207–1,261).
- Tier 1 first, Tier 1b second, Tier 2 only if everything else is done.
- The shared atlas materials outlive their last `release()` by one tick (M3 review C5): main.ts disposes the old World before it builds the next, so a route change takes them straight back with no repaint; if nothing has taken them when the `setTimeout(0)` fires, the three materials and the atlas texture are disposed and dropped (the 8 MB of bytes go with them).

## Integrator decisions
- Packages ran as parallel agents in their own worktrees; wave 2 (P3–P8) branched from a staging merge of P1's early contracts, PE and P2.
- E3 hides the gate's steel and sign (`visible = false`) instead of leaving them out, so the shared `tests/roadMesh.test.ts` still finds each gate's arm and the frame still costs no draw.
- Drive-to-racing measured 17.3 s in headless software rendering (Japan 9.7 s on the same machine). Not yet treated as over the 15 s limit: see the M1 report; the terrain build (1.26 s) and deferred art are the levers.
- M2 review: the low-sun sky keys (18.55 h, 18.9 h) trim saturation from 1.2/1.18 to 1.1, so sunlit slopes read rust and brick rather than Mars-red (the lead's M2 note); the sunset's hues are unchanged. The M3 review's dry sundown (L5) re-keyed those hues and kept the 1.1 trim on both keys.
- The dry lake gets a warm "playa glow" sheet at low sun (the sun is under 1° up at the finish, so the flat bed lit only by the blue sky read as water).
- From the road before the lip the rim hides the Mail whatever its timing; it enters the frame as the glide starts (AI-pilot test: 33–72 m ahead). Its schedule is unchanged.
- Lead (M2): the 1.3 s Drive-to-racing gap is accepted; shared shader precompile is the lead's at integration.
- Tier 1b budget: the telegraph wires (one LineSegments) draw on High and Ultra only, so the Medium grid stays within a few calls of Japan's (267 vs 261 before this cut).
- Stage 0 (lead, 8 Dec): `fall: { hold: 1 }` on both routes; `rivals: { gap: 3 }` on both wing gates (G1); no barrier zone sets `open` (sprint 'none' zones 0–205, 780–1050, 2062–2210, 2312–2700, 3700–4006 and the run-off; loop 0–140, 1460–1636 all stay walled).
- The ground's colour mottle (land.ts ground(), regionNoise at 0.012) is at half amplitude (±0.25), so the loop's terrain can build coarser levels: at full amplitude no goldspur chunk had one and tests/terrainLod.2 failed after the base merge. Heights unchanged.
- 14 Dec, main's flight model: the AI pilot now dives across the gorge in ~3.8 s at 48-78 m/s (the critic's glide was 6.8 s at 121 km/h). The Mail keeps §9.6's beat: over the gorge (progress 2,060-2,484) its driver follows the target's own pace (feed-forward) with a 72 m/s cap and 9 m/s² acceleration, and the lip target moves from line metre 1,815 to 1,825. focusProgress tells the glide from the road by distance off the road (> 10 m), not height (the gliding car can be lower than the road round the gorge, which made progress jump back mid-glide). The beats test keeps the loco 30-75 m ahead, within 40 m of its target at the landing and the coaches over the road at s 870; the glide's length is the car's, so its absolute 6 s / 6.5 s became "a clean glide (> 3 s)" and "in the 16:9 frame for 95 % of it" (the critic's 6.5 of 6.8 s). Pilot skill 1: in frame 3.7 of 3.8 s, 32-61 m ahead.
