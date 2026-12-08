p = '/tmp/claude-0/s/739445758018/scratchpad/cities/venice/CITY.md'
s = open(p, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)
def block(start, end, new, inclusive=False):
    global s
    a = s.index(start); assert s.count(start) == 1, start[:80]
    b = s.index(end, a); assert s.count(end) == 1, end[:80]
    if inclusive: b += len(end)
    s = s[:a] + new + s[b:]

# --- top: critic's pass
rep("It ends with the build packages and the order they merge in.\n",
"It ends with the build packages and the order they merge in.\n\n"
"**Critic's pass (8 December).** An adversarial review rebuilt both routes in the current engine and checked every engine claim against the code. It changed: the sprint's road under R3, which threw cars into Rio Foscari (§4.3, §4.4); the terrain's `fine` rule, which tripled the terrain (§3.2); the quay edges (§3.5); the draw plan, now merged cells on every browser instead of `BatchedMesh` (§6.3, §6.5); the budget, now Venice's own share over a measured base (§17); the scope, from about 7–9 agent-days to about 2.1 with a Tier 2 list (§18); and one name (§14). Section 20 lists every change and the open risks. Where this pass contradicts older text, this pass wins.\n")

# --- section 0 / 1
rep("The pinned numbers in §4.5 were measured with `gp/final-check.ts`.",
"The pinned numbers in §4.5 were measured with `gp/final-check.ts` against an older engine copy. The critic re-measured them against the current `src/world/track.ts` (with EC1's hook) and `src/world/placements.ts` (`critic/check.ts`); the circuit's are unchanged, the sprint's follow §4.3's straightening.")
rep("- **Ponte Lungo** (`venice-ponte`): a sprint over the lagoon causeway into the city, 3,408 m raced.",
    "- **Ponte Lungo** (`venice-ponte`): a sprint over the lagoon causeway into the city, 3,406 m raced.")
rep("**Ponte Lungo (sprint, 3,408 m raced).**", "**Ponte Lungo (sprint, 3,406 m raced).**")
rep("They never drive on water: the barriers keep them out, and a car that leaves an open edge is respawned by the engine's safety net.",
    "They never drive on water: the engine keeps a wall at the corridor edge everywhere except at the gate's gaps, `none` zones included (they only drop the barrier mesh), so only an airborne car can reach the water, and the engine's safety net respawns it.")
rep("- Span 208–209 m, apex 8.0 m, minimum speed 24 m/s. It is worth about 11.9 s against the detour.",
    "- Span 208 m, apex 8.0 m, minimum speed 24 m/s. It is worth 11.3–11.9 s against the detour (the A-class autopilot in the current engine).")

# --- section 2
rep("| `land.ts`, `ground.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: 0`, waters, `waterAt`, fine, `ground` (ATMOSPHERE §2.1–2.2) | P1 |",
    "| `land.ts`, `ground.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: 0`, waters, `waterAt`, `fine` (always false, §3.2), `ground` (ATMOSPHERE §2.1–2.2) | P1 |")
rep("| `art/core/*` | no | atlas, cells, material, kit primitives, `ArchBatch`, skyline batch, shadow proxies, LOD manager, merge helper, multi-draw fallback, `veniceUniforms` | P2 |",
    "| `art/core/*` | no | atlas, cells, material, kit primitives, `ArchBatch` (merged cells, §6.3), skyline sectors, shadow proxies, the per-cell LOD switch, merge helper, `veniceUniforms` | P2 |")
rep("Venice sets `seaLevel: 0`; canal beds (−2.6) and the lagoon bed (−3.4) show through the transparent plane.",
    "Venice sets `seaLevel: 0`; canal beds (−2.6) and the lagoon bed (−3.4) lie under it. The plane is drawn at opacity 0.9 (`render/water.ts`), so a bed tints the water only slightly: canals read as canals from their walls, paline, boats and shade (§3.4).")
rep("| R10 | confirm `renderer.info` counts a multi-draw as one call | the budget numbers | P2 measures it; if not, the chunk fallback (§6.5) |",
    "| R10 | answered by the critic, no request: three r187 counts one multi-draw as one call, but a browser without `WEBGL_multi_draw` draws a `BatchedMesh` one call per instance | the budget numbers | Tier 1 uses merged cells only (§6.3, §6.5) |")

# --- section 3
rep("Port `sim/veniceRegion.ts` unchanged:", "Port `sim/veniceRegion.ts` with the two edits below:")
rep("**There is one edit (GAMEPLAY L3).** R3's hump moves 8 m along the road, so the Rio di San Polo moves with it. Its last three points become `[-560, -152, 6]`, `[-700, -142, 6]` and `[-820, -132, 6]`. The rio then crosses the sprint at about (−668, −144), under the moved hump top (−668, −142).",
    "**Edit 1 (GAMEPLAY L3, and the critic's straightening in §4.3).** The Rio di San Polo's last three points become `[-560, -152, 6]`, `[-700, -142, 6]` and `[-820, -132, 6]`. The rio then crosses the straightened sprint at about (−656, −145), under R3's hump top (−656, −141).\n\n"
    "**Edit 2 (the critic).** `naturalHeight` returns `CANAL_BED` (−2.6) where `inCanal(x, z)` finds a canal, and `LAGOON_BED` (−3.4) on other water. The prototype returned −3.4 on all water, against §3.1 and P1's land test. No bridge flag and no §4.5 number changes with it (checked).")
rep("- `waterAt(x, z) = isWater(x, z)`;",
    "- `waterAt(x, z) = isWater(x, z) ? 0 : null` (the built type is `number | null`: the water's surface, here the sea plane);")
rep("- `fine(x, z)`: true within 40 m of a quay edge, so the terrain mesh resolves the walls.",
    "- `fine(x0, z0, x1, z1)` (the built signature takes a chunk's rectangle): **always `false`**. A fine rule near every quay would put 174 of the circuit's near chunks and 216 of the sprint's on the 44-segment grid and triple the terrain: on Medium 132k → 411k triangles in the circuit's near ring and 231k → 557k in the sprint's (the engine's own chunk rules, `critic/terr.ts`). A 3.9 m grid still can't draw a vertical wall; the walls are P5's geometry (§3.5).")
rep("- **No canal water mesh.** A second plane at y 0 would z-fight. Canals read as canals because the canal bed `#1e2a24` (deep green-black silt) shows through the transparent sea plane, while the lagoon bed `#3c4a3a` is milky green.",
    "- **No canal water mesh.** A second plane at y 0 would z-fight. The beds are still painted (canal `#1e2a24`, deep green-black silt; lagoon `#3c4a3a`, milky green), but the sea plane's opacity is 0.9, so they move the water's colour only a little. Canals read as canals from the quay walls, the paline, the moored boats and the shade between the palazzi. If M2's screenshots show canal and lagoon as one flat sheet, P7 brings the overlay below forward from Tier 2.")
rep("It is one draw, and only on Medium and up, if all five budget views stay ≤ 165 draws after it.",
    "It is one draw, and only on Medium and up, if Venice's share stays within §17.2 after it.")
rep("- Where the road meets water, the wall face stands 0.1 m outside the engine's edge skirt, so the skirt never shows.",
    "- **Where the road runs along the water** (the Riva, the Molo, the Zattere, the Riva del Vin), the engine's fill sets the ground, not the polygon: the region's water starts 10 m from the centre line, but `track.terrainHeight` stays above 0 out to about 13 m (fills fade over `min(3 + diff·0.3, 16)` m; measured at C 60, C 200, C 1980, S 1500 and S 2900). There the wall's face stands where `track.terrainHeight` first drops below 0, plus 0.3 m, and the coping and paving run back to the corridor edge, so no earth slope shows in front of a wall. Elsewhere the face follows the polygon edge.\n"
    "- **The terrain's own step** from quay to bed spans one grid cell (5–8 m near the road). `ground()` paints every vertex below 1.0 m in the tide-zone stone `#3e3a30`, so a sliver of that slope in front of a wall reads as the wall's wet foot.\n"
    "- The walls are solid blocks from y −4.5 to the coping, with a 6.5 m paving strip on the land side, as the coast's `quays.ts` built them. The road's edge skirt stays behind the face.")
open(p, 'w', encoding='utf-8').write(s)
print('ok part 1')
