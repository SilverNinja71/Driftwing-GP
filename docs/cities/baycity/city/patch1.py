import sys
p = '/tmp/claude-0/s/739445758018/scratchpad/cities/baycity/CITY.md'
s = open(p, encoding='utf-8').read()
R = [
("(`handoff/BUILD-BRIEF.md`). It ends with seven build packages",
 "(`docs/cities/BUILD-BRIEF.md`). It ends with seven build packages"),
("  - `japan/DESIGN.md` §1 (the framework's rules); `src/world/placements.ts` (the contract:",
 "  - `docs/cities/FRAMEWORK.md` §1 on the lead branch (the framework's rules; the scratchpad's `japan/DESIGN.md`);\n    `src/world/placements.ts` (the contract:"),
("  - `handoff/BUILD-BRIEF.md`: the rules every city session follows.",
 "  - `docs/cities/BUILD-BRIEF.md` on the lead branch (the scratchpad's `handoff/BUILD-BRIEF.md`): the rules every city\n    session follows."),
("- **Budget.** The city's own share on Medium at its worst views: about 50 draw calls by day (about 56 at night or\n  in the squall) and about 150–200 k triangles; the Medium totals stay at or under Japan's for the same kind of view\n  (the brief's 8 December rule; section 12).",
 "- **Budget.** The city's own share on Medium, at any view: at most 50 draw calls by day and 56 at night or in the\n  squall, and 250 k triangles (estimated worst views: 48, 51 and about 190 k); the Medium totals stay at or under\n  Japan's for the same kind of view (the brief's 8 December rule; section 12)."),
("about 5 agent-days in seven packages, two at a time.",
 "about 4.2 agent-days in seven packages, two at a time (about 2.5 days; section 16)."),
("| `sky.ts` | yes | `SKY`, `MARINE_LAYER`, `SQUALL`, `clear()`, `THE_EYE`, `FOG` (cover table, edge, top, band), `BACKDROP` | P1 |",
 "| `sky.ts` | yes | `SKY`, `MARINE_LAYER`, `SQUALL`, `clear()`, `THE_EYE`, `FOG` (cover table, edge, top, band), `BACKDROP`, `litFrac(hour)` | P1 |"),
("| `art/fabric.ts` (+ `houses.ts`, `streets.ts`) | no | `fabricExtras(track, ctx)`: houses, streets, kerbs, rails | P1 stub → P4 |",
 "| `art/fabric.ts` (+ `houses.ts`, `streets.ts`, `paintedRow.ts`) | no | `fabricExtras(track, ctx)`: houses, Painted Row, streets, kerbs, rails | P1 stub → P4 |"),
("`ENGINE-CHANGES.md` (P1), `CHANGELOG-ENTRY.md`, `measure-plan.json`, `shots/` (P7) | |",
 "`ENGINE-CHANGES.md` (P1), `CHANGELOG-ENTRY.md`, `measure-plan.json`, `DECISIONS.md`, `shots/` (P7) | |"),
("The shadow pass uses a\n  `customDepthMaterial` with the same test, built once with the material.",
 "The fabric's shadows come from its L1\n  meshes alone, drawn with the default depth material (no test, so every block's L1 house casts); its L0 tiles and\n  far mesh cast none (section 8.2), so no custom depth material is needed."),
("The engine draws the kicker\n(`style: 'plate'`, an h·t² curve to a 1.7 m lip); the dress makes it read as the approach leaf:",
 "The kicker is the contract's (`style: 'plate'`, a 1.7 m lip; on the lead branch `rampAt` still returns 0: ramps\ndon't lift cars until the gameplay branch merges); the dress makes it read as the approach leaf:"),
("whose tops follow the kicker's curve × `track.kickRaise[0]` (a uniform set in `update`, so they rise with the plate);",
 "whose tops follow the kicker's height from the contract's `rampAt(track, …)`, sampled at build time (flat until the\n  gameplay branch makes `rampAt` return the plate; `kickRaise` belongs to wing gates, not to placement kickers);"),
("A tile's L0 or L1 mesh is\n  `visible` only while one of its blocks shows that level; the far mesh is always on.",
 "A tile's L0 mesh is\n  `visible` only while one of its blocks shows L0, its L1 mesh while any of its blocks is within D1 (its L1 vertices are\n  dropped wherever a block shows L0, but it still casts that block's shadow); the far mesh is always on."),
("about 12–16 tile meshes in view at the worst views plus the far mesh; shadows only for the\n  tile meshes inside the shadow extent (1–3). Section 12 carries the totals.",
 "about 12–16 tile meshes in view at the worst views plus the far mesh; shadows come only from\n  the L1 tile meshes inside the shadow extent (1–3, about 5–14 k triangles; L0 houses and the far mesh cast none).\n  Section 12 carries the totals."),
("(`MARINE_LAYER`, `SQUALL`) and `clear(cloud)` are GAMEPLAY §1.2's, in `events.ts` (section 11.1).",
 "(`MARINE_LAYER`, `SQUALL`) and `clear(cloud)` are GAMEPLAY §1.2's, in `sky.ts` (written out in section 11.1;\n`events.ts` imports them)."),
("- **North, the backdrop** (`index.ts`):",
 "- **North, the backdrop** (`sky.ts`'s `BACKDROP`, which `index.ts` uses):"),
("const clear = (cloud = 0.2): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];\nconst MARINE_LAYER: WeatherKey[] = [ /* GAMEPLAY §1.2, three keys, verbatim */ ];\nconst SQUALL: WeatherKey[] = [ /* GAMEPLAY §1.2, five keys, verbatim */ ];\nconst ALL = ['A', 'B', 'C', 'D'];                 // every class, as Japan's\n",
 "// sky.ts (pure; events.ts, the tests and the art import these)\nexport const clear = (cloud = 0.2): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];\nexport const MARINE_LAYER: WeatherKey[] = [ /* GAMEPLAY §1.2, three keys, verbatim */ ];\nexport const SQUALL: WeatherKey[] = [ /* GAMEPLAY §1.2, five keys, verbatim */ ];\n"),
("export const THE_EYE = { hour: 18.75, yaw: 0.218 };\nexport const EVENTS: EventDef[] = [",
 "export const THE_EYE = { hour: 18.75, yaw: 0.218 };\n// events.ts\nconst ALL = ['A', 'B', 'C', 'D'];                 // every class, as Japan's\nexport const EVENTS: EventDef[] = ["),
("P7 runs `scripts/tt-targets.ts` and pins whatever it writes.",
 "When B6 lands (the gameplay branch; its target script is not on the lead branch yet), P7 runs it and pins what it\nwrites; until then there is no trial to time."),
("Fogline carries\n  about 660 figures in all, Lantern about 620.",
 "Fogline carries\n  about 630 figures in all, Lantern about 620."),
("1 call, plus 1\n  shadow call on High and Ultra; Low draws every other figure and none beyond 150 m.",
 "Only groups within 400 m of the\n  camera are drawn: every 0.25 s their prebuilt matrices and colours are copied to the front of the instance buffers and\n  `count` is set (no allocation), so about 300 figures (12 k triangles) at the busiest views. 1 call, plus 1 shadow\n  call on High and Ultra; Low draws every other figure and none beyond 150 m."),
]
bad = 0
for a, b in R:
    n = s.count(a)
    if n != 1:
        print('NOT UNIQUE', n, repr(a[:70])); bad += 1; continue
    s = s.replace(a, b)
if bad:
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('ok', len(R))
