# Madrid build decisions

Choices made while building, in plain language. Package agents write their own notes in
`DECISIONS-<package>.md`; the important ones are folded in here.

## Orchestration (7 December 2026)

- **Packages run as parallel agents, each in its own git worktree** (`../wt-<pkg>`, branch `work/madrid-<pkg>`),
  as the brief and the owner asked ("10 agents per city").
- **Wave 1 (two agents):** P1 (ground, routes, events: the M1 blocker) and the first half of P2 (the look core:
  materials, atlases, the Kit and district manager, stubs for every art module). P2's core needs none of P1's files,
  so it starts at once instead of waiting an hour.
- **Wave 2 (about eight agents) branches from the merged wave 1:** La Caldera (P2's second half); P3 split four ways
  (towers D1; civic D3–D4; Avenida D5; Cuesta and river D6–D7); P4 split three ways (fabric, furniture and props;
  trees and ponds; horizon, sky art and effects).
- **One headless browser at a time** across all agents (a shared lock file), and one `npm run build` at a time:
  the container has 4 CPUs, and the brief caps browsers at two.
- **The `sim/` prototypes are missing** from the docs folder; `critic/madridTerrain.ts` and `critic/madrid.ts` stand in.

## Usage cap (8 December 2026)

- The lead asked for at most 3 agents at a time (the owner's weekly usage is near its limit). Seven wave-2 agents were
  stopped mid-work, their files kept in their worktrees: towers, civic, Avenida, river, props, trees and ponds, sky and
  effects. Kept running: the look core, La Caldera and the building fabric. Each stopped one is resumed when a slot
  frees, in the milestone's order (core look first): towers, trees, props, sky, river, civic, Avenida.

## M2 (8 December 2026)

- **The Avenida (D5)** was finished by its agent before the pause; its files were committed from the worktree as they
  stood (typecheck and its tests green) rather than restarting the agent.
- **La Caldera's gate has `minApex: 12`** (the lead's E1 landed): Ring B flies 27 m over the pitch, and every
  clearance test was re-run at 12.
- **La Caldera reads as a modern stadium** (the lead's steer, to stay apart from Rome's arena): steel fins with a
  copper accent, pale concrete, cool glass, an off-white membrane roof, floodlight masts, no brick or ochre.
- **Streets are cool grey stone, not tan**, and the stadium bowl is lawn: the warm paving read as desert sand at golden
  hour. The city floor is paved down to 30 m (was 40) so the bowl's rim and cuttings don't show fields.
- **Cypress became shrubs and rocks**: the shared scenery-float test needs rocks and shrubs near both roads, and a kit
  allows six kinds.
- **Budget:** Japan's own Medium grid measures 287 calls / 1.05 M triangles with today's engine, so the brief's
  200 / 625 k isn't reachable by any city yet; the lead is cutting the cars' calls. Madrid stays at or under Japan.
- **The per-package test files were folded** into `tests/cities/madrid.test.ts` (the brief allows one file).

## M3 (8 December 2026)

- **La Caldera has no red left:** the bronze concourse glass mirrored the sunset as red bands between white fins (a
  club's colours, the lead's review), and the every-7th copper fin read the same way. Both are graphite now.
- **The start's pennants carry three-band patterns** in the GP colours (ink, amber, cream, chevrons) instead of plain
  colour boards, which looked like placeholders.
- **Calima's drift medal targets stay provisional**: the timing script sets none for drift events; the lead sets them
  when the gameplay branch merges.
- **Not testable yet:** R1's landing impacts and airtime need ramps that lift cars, which arrive with the gameplay
  branch; the placements follow the contract and pass its validators.

## Budget trim (8 December 2026)

Goal: Madrid's Medium grid view at or under Japan's. The totals swing by 20-40 calls between runs (mostly the
cars in view), so the trim was judged by Madrid's own share of a profiled frame (every `renderBufferDirect`
attributed to its object), and the totals by medians of three runs. Engine parts (terrain, road, cars, the
shadow pass itself) are untouched.

- **Landmark LOD0 out to 845 m on Medium** (half way from the LOD0 edge to the LOD1 edge, `NO_LOD1_SPAN`), not to
  the LOD1 edge (1,300 m): with no LOD1 built, LOD0 drew every district in full at a kilometre (D7's riverside at
  the grid, D4/D5/D7 from the stadium crane), where its detail is a pixel or less. LOD2 beyond; High 1,105 m.
- **Fabric near tiles within 0.45 x the scenery distance** (292 m on Medium, was 390): the 800 m tiles switch whole,
  so at 390 m a 450-building tile a third of a kilometre away drew its full roofs and cornices.
- **Sparse fabric tiles fold into the nearest full tile** (`MIN_TILE` 100 buildings): the city's thin edges (1, 16,
  25, 41 and 83 buildings) cost a near and a far draw each; 13 tiles are 8 now, about 4 calls fewer in most views.
- **Shadows only from casters in reach of the sun's shadow box** (`art/shadowReach.ts`, the engine scenery's own
  method): the box is 120 m across on Medium, but the fabric's per-tile shadow shells (4-5 calls), the props'
  lamps, tribunas and boulevard trees (city-wide instanced meshes, ~26 k triangles) and the churches' merged mesh
  all drew into the shadow map every frame. Now one fabric shadow copy and one copy per props caster hold just the
  instances in reach (rebuilt when the box moves 16 m past the gathering), and the churches cast only while one is in
  reach. Shadows near the car are the same.
- **Props drawn within the scenery distance** (650 m on Medium, like the scenery's trees): each instanced family
  is gathered to the instances near the camera, again every 60 m. The engine updates props without the camera, so
  the districts extra writes it to `art/view.ts` and the props read it a frame later (they draw everything until it
  is known).
- **Fountain jets drawn only within the scenery distance:** the one merged draw now covers just the run of sites
  near the camera (`setDrawRange`), and hides when none is; the 0.1-0.2 m tubes are sub-pixel beyond.
- **Ponds hidden beyond 2 x the scenery distance** (1,300 m): both sit in hollows behind blocks.
- Not cut: the terrain's fine chunks round the rail cutting (the biggest single item at the grid, ~560 k
  triangles in 45 calls, but the engine's mesh), the trees the engine scatters, the horizon ring, night glows.
- **Result** (Medium, medians of three runs on one build; Madrid's own share from the profiled frame): grid
  266 calls / 1.09 M triangles before, 267 / 0.98 M after, with Japan's grid at 265 / 1.04 M on the same build
  (base build: 269 / 1.03 M). Madrid's share at the grid 51 calls / 264 k -> 40 / 154 k; mid-race (s 2000)
  147 / 0.77 M -> 141 / 0.70 M; the stadium crane 209 / 1.03 M -> 198 / 0.92 M. The rest of the swing is the cars.

## M3b polish (8 December 2026)

- **Paved city:** asphalt streets, granite pavements and squares, and kerbs are painted into the ground (no draw calls),
  from a 2 m grid built once from the building layout (`paving.ts`).
- **The boulevard** from the grid to La Caldera has 52 plane trees in rows, benches, kiosks and two fountains.
- **No plain colour boards:** pennant flags carry chevrons, chequer or stripes, never the amber wing that read as a
  plain yellow board; the tower plaza's three-band pennants lost their plain amber band too.
- **Softer night towers:** office glass lights about a third of its windows at a dimmer cool white.
- **Shot 8** is now the player's view of the finish (the road by the canal, the bridge's land arch ahead); the old one
  was a free camera in the canal, which no player sees.
- **Rail cutting:** its fine terrain only where the routes cross it.

## Stage 0 data (8 December 2026)

- **E2:** the promenade stays walled (`stone`, both sides) until W3-W6; the open canal edge is written as
  `CANAL_EDGE_OPEN` in `routes.ts` (the canal is the road's right, +1), ready to swap in.
- **La Caldera's gate:** `rivals: { clearLane: 150 }` (Madrid never had the old `clearLane`/`rivalClear` fields).
- **Title** `{ side: 1, lookUp: 1.4 }`; **lamp** `#ffc070` on `CitySky.lamp`; **lampZones**, **setPieces** and
  **dressedSpans** as the lead listed; the circuit's **ttSweep** is Hora Dorada's sky (`HORA_DORADA_SWEEP` in `sky.ts`,
  shared with the event so they can't drift apart).
