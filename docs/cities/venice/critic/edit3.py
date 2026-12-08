p = '/tmp/claude-0/s/739445758018/scratchpad/cities/venice/CITY.md'
s = open(p, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)
def block(start, end, new, inclusive=False):
    global s
    assert s.count(start) == 1, start[:80]
    a = s.index(start)
    assert s.count(end) == 1, end[:80]
    b = s.index(end, a)
    if inclusive: b += len(end)
    s = s[:a] + new + s[b:]

# --- 6.3
block("**ArchBatch: one `THREE.BatchedMesh` for everything static in the atlas material.** It holds:",
      "**LOD.** LANDMARKS §12's table is adopted as written:",
"""**ArchBatch: everything static in the atlas material, merged per 160 m cell** (the critic: one path, the same on every browser). It holds:
- every landmark, building, fabric cell, campanile, bridge, quay wall and its furniture;
- every static boat, pontoon, lamp post, bollard and the Piazza stripes.

How it is built and run:
- Built once, after every art module has added its pieces. Each instance is baked into its piece's geometry (the matrix applied, the tint multiplied into the vertex colour, the flood row written to a vertex attribute `aFlood`), then `mergeKeep` merges each cell's pieces into one LOD0 and one LOD1 mesh. A hero larger than a cell goes whole into the cell that holds its centre.
- three.js culls each cell mesh against the frustum: **about 12–20 draws** in a Medium view.
- **Why not a `BatchedMesh`.** three r187 draws one multi-draw call where `WEBGL_multi_draw` exists, but one call per instance where it doesn't, and its per-instance culling and LOD cost CPU every frame. Merged cells cost the same on every browser and need nothing per frame but the LOD switch. A multi-draw path is Tier 2 (§18), only if P8's measurements ask for fewer draws.

**Shadow proxies: merged per cell, on layer 7 only** (`SCENERY_SHADOW_LAYER`).
- Each caster's LOD2 box (LOD1 for arcades), merged per 160 m cell.
- Only the cells that touch the preset's shadow box (45/60/75/90 m around the car) are visible: **1–4 draws** in the shadow pass.
- The detailed pieces only receive shadows (GAMEPLAY §9).
- Casters: the Portici's arcades, the Arco della Sera, the Molo palazzi, the Campanile, the columns, the Libreria, the fabric near the road, and the Torre del Globo.

**Skyline sectors** in ATMOSPHERE §5.4's skyline haze material: the heroes' LOD2 beyond the scenery distance, the far city silhouettes, umbrella pines and far greenery, merged per 1 km sector. **2–4 draws.** Their haze uses 0.5 × the total fog density until R3 lands.

""")
rep("- **LOD switching** runs in the ArchBatch extra's `update()`, round-robin, at most 1/8 of the instances per frame. It never runs in `onBeforeRender`, which the shadow pass also calls.",
    "- **LOD switching** runs per cell in the ArchBatch extra's `update()` (a few hundred cells at most, so every frame is fine). A cell holding a hero switches at that hero's LOD0 radius. It never runs in `onBeforeRender`, which the shadow pass also calls.")
rep("With no renderer, the batch assumes multi-draw; nothing is drawn in a test anyway.",
    "With no renderer (in tests) the cells are still merged; nothing is drawn in a test anyway.")
block("### 6.5 Multi-draw, and the fallback (LANDMARKS §3.5)",
      "Over that, merge fabric cells into bigger pieces.",
"""### 6.5 One draw path (the critic replaced the multi-draw plan)

Tier 1 has one path, §6.3's merged cells, on every browser: no `WEBGL_multi_draw` check, no `BatchedMesh`, no `?venice-chunks` flag. The movers (§9.3) are one `InstancedMesh` per boat type, and the props (§10.5) are merged per cell like Japan's.

**Memory.** Merging copies a repeated piece's vertices once per instance. P2 keeps the index buffers and packs the attributes (normals as normalized `Int8`, colour as normalized `Uint8`, `aCell` and `aFlood` as one `Uint8` pair), about 28 bytes a vertex. P2 reports the merged buffers' size at M2: expect 30–60 MB; over 80 MB, the fabric's LOD0 radius comes down first (§17.2).

**CPU:** the ArchBatch's `update()` (the LOD switch) stays under 0.2 ms a frame on Medium, measured with `performance.now()` in the playtest.""", inclusive=True)

# --- 7 and 14: the mill's name
rep("| GU | Il Voto and the Mulino Rosso |", "| GU | Il Voto and Il Granaio |")
rep("| GU | the brick mill | Mulino Rosso |", "| GU | the brick mill | Il Granaio (the critic: \"Mulino Rosso\" is the Italian form of a famous cabaret's trademarked name) |")

# --- 9
rep("| the rail viaduct | the same unit, 9 m wide, deck y 4.0, 25 m right of the causeway, parallel | 40 / 12 per unit |",
    "| the rail viaduct | the same unit, 9 m wide, deck y 4.0, 25 m right of the causeway, parallel (static; the train on it is Tier 2) | 40 / 12 per unit |")
rep("**Moving things share one BatchedMesh** (the \"movers\", in the atlas material, per-frame matrices): **1 draw.** It holds:",
    "**Moving things are one `InstancedMesh` per type** (the \"movers\", in the atlas material, per-frame matrices): **3 draws** (§6.5). They are:")
rep("- **the train**: 6 carriages", "- **Tier 2: the train**: 6 carriages")
rep("**Wakes:** ATMOSPHERE §4.4 and §8.4, one instanced draw.", "**Wakes (Tier 2):** ATMOSPHERE §4.4 and §8.4, one instanced draw.")

# --- 10.5
rep("### 10.5 Street and campo props (`buildProps`: the props BatchedMesh, 1 draw + 1 shadow; LANDMARKS §10)",
    "### 10.5 Street and campo props (`buildProps`: merged per 160 m cell, 3–6 draws + 1–3 shadow; LANDMARKS §10)")
rep("- one BatchedMesh in the atlas material;",
    "- the items merged per 160 m cell in the atlas material, as Japan's props are (a `BatchedMesh` would cost one call per item without multi-draw);")

# --- 15
rep("\n## 16. Tests (`tests/cities/venice.test.ts`)",
    "\n**After the critic:** rows 5 (R3's place), 14 (R10) and 15 (the draw plan) are superseded by §4.3, §2.3 and §6.3–§6.5; section 20 lists why.\n\n## 16. Tests (`tests/cities/venice.test.ts`)")

# --- 16.2
rep("- The land: quay height 2.0; the canal bed −2.6 at (−328, 40); the lagoon bed −3.4 at (0, 250); the mainland 3.0; `waterAt` true in the canals and the lagoon, false on the quays.",
    "- The land: quay height 2.0; the canal bed −2.6 at (−328, 40); the lagoon bed −3.4 at (0, 250); the mainland 3.0; `waterAt` 0 in the canals and the lagoon, `null` on the quays; `fine` false.")
rep("- The ArchBatch's instance and geometry counts match what the modules added.\n- LOD: 10 % hysteresis, and at most 1/8 of the instances switch per frame.",
    "- The ArchBatch's merged cells hold every piece the modules added (vertex counts match).\n- LOD: 10 % hysteresis, switched per cell.")
rep("- The chunk fallback, forced on, gives at most 20 meshes.\n- R10: `renderer.info.render.calls` for one multi-draw, recorded in the test's output (a browser fact, so the number is read in the playtest and pinned here).",
    "- No `BatchedMesh` anywhere in Venice's Tier 1 art (search the built scene graph).\n- The packed attributes (§6.5) survive the merge: `aCell` and `aFlood` read back per vertex.")
open(p, 'w', encoding='utf-8').write(s)
print('ok part 3')
