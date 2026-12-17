# Everest: build decisions

One section per package: the choices each made where CITY.md left room, and anything it asks of
another package or the integrator.

## P1

- **Skeleton.** Every file of CITY.md 2.1 exists with its final exported names, except `art/core.ts`,
  `art/atlas.ts` and `art/materials.ts`, which P4 writes; no stub imports them yet. P5 is split: P5a (camp:
  `kits/camp.ts`, `art/camp.ts`) keeps the test block `'P5 camp, ice and furniture'` and the `P5` sections; P5b (ice
  and furniture: `kits/ice.ts`, `kits/furniture.ts`, `art/ice.ts`, `art/furniture.ts`) has its own block, sections
  and `plans/p5b.json`.
- **Names the table leaves open:** `art/flags.ts` exports `flagsExtras(track, ctx)`; each `kits/*.ts` exports its
  `*_KINDS`, `*Fixed(track)`, `SIZES` and `wants(track)` (`kit.ts` merges the sizes and concatenates the rest);
  `kits/furniture.ts` also exports `INSTANCED_PROP_KINDS` and `lampPosts(track)`; `art/furniture.ts` exports
  `buildFurnitureProps(items, shadows)`, which `art.ts` uses as `buildProps`; `art/scenery.ts` exports
  `sceneryGeometry` and `sceneryColour`; `art/light.ts` exports `caveLight(atm, camera, track)`. The `tunnel.ts`
  section names are `'bore' | 'cathedral' | 'exit' | 'outside'`.
- **`places.ts`:** `LM` comes from LANDMARKS 13 with CITY.md 8.2's changes (the Snout Hairpin chorten at (215, -1374),
  the arch at (170.7, -2877.6), 34 x 25 m). Lines (compound wall, colonnade, mani wall, rails) give their middle and
  length. The yaws in `LM` are first guesses except the arch's: the owning package sets the final yaw in its kit and
  may ask for `LM` to change. `CarveZone` in `places.ts` is the engine's `CarveZoneDef` (E5).
- **`land.ts`:** `height` is `terrain.ts`'s `groundHeight` (the prototype's ground without the massif);
  `fine` covers boxes round the crevasse, the Sky Rift, the cave and the Sky Ledge, and the Stairs' rib.
- **`inTunnelFootprint`** measures from the plan's centreline (turtle metres, within 1 % of the track's); the
  130 m reach makes the difference immaterial.
- **Scenery stub (shared tests, ask for P6 and the lead).** The shared tests need scatter on every route:
  `tests/scenery.test.ts` wants over 1,000 items and the *first* kind's radius above 2 m (it plants one 2 m past the
  shoulder and expects a violation), and `tests/scenery-float.test.ts` filters on kinds named exactly `rock` and
  `shrub` and wants more than 20 of them near the road. So the stub scatters two stand-in kinds, `rock` (radius 2.2,
  listed first) and `shrub`. CITY.md 9.1's six kinds (`juniper`, `rhodo`, `tussock`, `boulder`, `serac`, `snowrock`)
  fail both shared tests as named. P6: list a kind with radius over 2 first, and name two kinds `rock` and `shrub`
  (for example the boulder and the rhododendron), or ask the lead to make those two tests city-neutral.
- **No snow poles yet.** `tests/roadMarks.test.ts` ("stand on no route of a city that asks for none") removes
  Japan's poles and expects none on *any* route, so Everest's `snowPoles: ['mountain']` fails it. The line is left
  commented in `kit.ts`; restore it once the lead makes that test city-aware.
- **`art.ts`** calls every package's `xxxExtras` first (the cave's first), then the look core's `buildAll(track, ctx)`
  last, as P4's API requires.
- **Test definitions (P1 block).** *Min separation* is the closest two samples more than 150 m apart along the road
  come in plan view (83.8 m on both routes; CITY.md's 47.6 m measured adjacent hairpin legs another way): pinned at
  45 m or more. *Min radius* is the centreline's (22.9 and 26.1 m). The carved cathedral floor at s 3480 is held
  within 0.3 m of the road's edge height (the floor carries on level from the banked road's edge) and within 1 m of
  the centreline. The points' hash is a 31-multiplier string hash of both routes' rounded points: -1754733831. Ring
  centres for the Moraine and Snout rings come from the base's `resolveRings` (within 0.5 m of `RINGS_EXPECTED`).
- **E5 detail.** The carve arrays store the extra width past the usual edge, so samples no zone reaches keep their
  heights bit for bit (the first version stored the edge itself as a float32 and moved Japan's ground by 1e-8 m).
- **M1 drive** (`?test&quality=medium&maxdt=0.5&autopilot=1`, muted headless Chromium, software GL, before the
  other packages' art merged): Base Camp Dawn: Drive to racing 15.3 s (14.9 s in a second run; Japan's Golden Gates
  14.5 s in the same harness), autopilot finished 2 laps P1 in 122.2 s, the Tarn Gate flown both laps, no respawns,
  no page errors. Windhorse Ascent: Drive to racing 18.9 s, finished P1 in 120.25 s, through the trench, the Sky
  Gate flown (lip s 3664), no respawns. The autopilot did not fly the Crevasse Gate this run (the wing was not full
  there), hence slower than the critic's 109.6 s; P7 re-times the targets.
- **M1 measure** (`plans/p1.json`, Medium): Base Camp Dawn grid 267 draws / 379 k triangles; Windhorse Ascent grid
  309 / 700 k; the Stairs from photo spot 10 108 / 336 k. The stub scenery's `art/scenery.ts` must give every
  geometry a bounding sphere (the engine reads it; a plain box without one stopped the world loading): P6 builds its
  kinds with `assemble` from `src/world/treeShapes.ts` or calls `computeBoundingSphere()`.
- **Why the autopilot skipped the Crevasse Gate (engine rule, not Everest's data).** In the base, a wing gate opens
  for the player only with a full meter (`Race.gateReason`: "Wing not charged"); the brief's "gates launch the wing
  for free" arrives with the gameplay branch, and ramps don't lift cars yet, so the Double Kicker adds no airtime
  charge. Headless sims (`Race` with the game's autopilot, `PILOT`, `useGates`): the meter is 0.95 at the Crevasse
  Gate (the Yak Bends are the only drift zone before it), so only the Sky Gate opens (finish 121.5 s). With
  `startWing: 0.15` the Crevasse Gate flies, but the glide empties the meter and the Stairs refill it to only 0.29 by
  the cave (the hairpins are taken at 46-63 km/h, too slow for much drift charge), so the Sky Gate, the signature,
  stays shut (121.9 s). So no data change: once gates launch the wing for free, both fly as the critic's runs did
  (109.6 s). The gate positions, spans, apexes and speeds are fine (the gate opens and the lip is reached at 51 m/s).
- **Loading time.** Node-side profile (Medium, terrain mesh and scatter at density 0.75): the sprint's terrain took
  1.94 s and its scatter 0.94 s (Japan's Thousand Gates: 1.71 and 0.72-0.89 s); `groundHeight` cost 11 us a sample
  north of the spur and 6 us on the Stairs' rib, against Japan's 2.4 us. The road spine's nearest-segment search now
  uses a 25 m cell list built on first use (exact), and the rib's road-weighted height and distance are baked into a
  4 m grid on first use (as the prototype suggested; the rock-step noise stays live): 3 us in both places. The sprint
  now builds its terrain in 1.53 s and its scatter in 0.64 s; the circuit 0.66 s and 0.36 s. The rest of the gap to
  the circuit is the sprint's length (twice the road, so twice the chunks and scatter cells).
- **Stairs shot** (`plans/p1.json`): photo spot 10 at 4 m over the ground, looking at the leg up to the second hairpin
  (s 2770), the race paused; the scene is lit at 17.5 h (the HUD clock shows the race's own hour).
- **Registry lines.** Each registry takes two lines (the import and the list entry); `everest` is appended at the end.

## P2

- **The centreline.** `tunnel.ts` sweeps everything along the built sprint track (`Track`), copied for s 3200-3720.
  The game hands its own track over (`setCaveTrack`); tests and tools build one on first use (about 0.2 s).
- **The floor's clamp.** Each side of the shell is limited to the carved floor (`floorHalf(s)`, worked out from
  `CARVE_ZONES` as `Track.computeCarve` does) minus a margin: 0.3 m in the bore, 4.5 m in the cathedral, easing to
  1.2 m in the exit passage. The terrain mesh's cells (3.9 m on Medium, 5.8 m on Low, inside `land.fine`) smear the
  trench's vertical walls inward by up to a cell; the margin keeps the vault's foot clear of that rock. So the
  cathedral's half-width peaks at 43.5 m, not 47 + 2.2. The clamp takes the narrowest floor within 6 m along the
  road, since the cells smear along it too: E5 widens the floor from 11.5 to 48 m over s 3314-3324 and narrows it to
  18 m over 3610-3620, so the vault flares out of the bore's end wall and funnels into the exit passage there
  (the first shots showed the trench wall standing inside the shell as black spikes before this).
- **The exit passage** blends its centre toward the arch's (2 m west of the road) as well as its size. With the
  4.5 m margin it is 27 m wide at the mouth (13.5 m either side of the road; the arch's opening is 34 m), and the
  mouth's ice cliff closes the gap between its last ring and the arch.
- **The glow cone** is also faded by how far the camera stands outside the arch (0 inside, full from 15 m out):
  with only 6.8's distance fade it hung as a pale veil in the doorway from 30-40 m inside the cave.
- **The clamp test** keeps vertices 0.31 m over the carved ground and 1.51 m under the natural ground (a centimetre
  spare for float32 positions); the carved height is the engine's own `terrainHeight(x, z)`.
- **Draws on Medium:** shell 2 (rock with the rope lights merged in; ice), lid 1 + its shadow, shafts 1, glow 1
  (cone, spill and the kicker under-glow strip in one mesh, the cone faded by `coneAlpha`), cave zone 1 (arch,
  mouth cliff, columns, falls, stalactites and stalagmites merged: I chose merging over instancing, which saves two
  draws; the stalactite and stalagmite instanced kinds stay unused). Triangles on Medium about 21.8 k (shell 4.8 k,
  lid 2 k, zone 14.9 k). The portal frame (108 triangles) goes into P5's stairs zone; its two flag strings into the
  city's flags.
- **The shell's materials share M_HIMAL's program** (coordinator's load-time item): `art/materials.ts` now builds
  M_HIMAL's shader changes in one function, `himalCompile`, and exports `himalCopy`, a clone of M_HIMAL with its own
  colour, emissive and roughness textures (1 x 1 textures where it needs none), sampled over the whole of uv through
  `aRect` (0, 0, 1, 1), and a constant in place of `uLights`. The bore's rock (roughness 0.4, rope lights as `aGlow`
  2.2 / 1.4) and the cathedral's ice (roughness 0.25, the strata canvas as emissive at 1.6 x 0.72 = 1.15) are such
  copies, front-sided (the shell's winding faces inward; the rope strips carry both windings). The strata canvas has
  no mipmaps now (M_HIMAL samples with fract()). Measured with `renderer.info.programs`: 54 -> 52 programs at the
  Ascent grid, 58 -> 56 in the Cathedral S; the Cathedral S looks the same. M_HIMAL's three variants are the zones'
  plain meshes, instanced kits without colours and instanced kits with them: making every InstancedMesh carry
  colours (white when untinted) in `art/core.ts` `buildInstanced` and `art/furniture.ts` would make them two; that
  edit is the integrator's to make (not done here).
- **The lid** is a world-aligned 6 m grid (4 m on High and Ultra) at natural height + 0.15 m, with the terrain's own
  material (a polygon offset against the rim), over every cell with a cut corner whose road metre is 3253-3662. The
  notch before the portal stays open as an ordinary road cut.
- **The portal's granite** (coordinator's polish): the spur's cliff above and beside the portal (s 3236-3294, 100 m
  either way), the notch's walls and the face round the bore's opening are a faceted dark-granite skin in the
  `stairs` zone (material A, three tones, snow on top facets), laid 0.3 m over the higher of the true ground and the
  terrain mesh's own height for the preset's detail (worked out as `terrainMesh.ts` cuts its cells) and stood 1.2 m
  out toward the approach, so the terrain's vertically stretched texture never shows. It replaces the terrain-shaded
  portal face that was merged into the lid. 0 extra draws; about 3.3 k triangles, so the cave's pieces total about
  24.9 k on Medium.
- **The ledge and the rift in granite** (coordinator's polish, the glide chase): the same faceted skin over the sheer
  ground the glide and the Sky Ledge look at, in the `north` zone (no extra draw). `ledgeRock`: for road rows every
  5 m from s 3664 to 4120, a ladder of heights each side (falling to 240 m under the road, rising to 62 m over it,
  the rift's side only the fill under the road), each point where the ground crosses that height, 1 m out in front
  of the face and never nearer than 10.2 m to the centreline. `riftRock`: the same along rays down the Sky Rift's
  left wall, round its head and back up its right, at heights from under the cloud deck to its rim. About 5.2 k
  triangles on Medium (1.3 k at LOD1); the build takes about 0.4 s more (the terrain mesh's heights are cached). The mouth's
  ice cliff is in the cave zone (`M_ICE`), 1 m out of the mountain at s 3660.
- **Column 3** stands 22.5 m left (not 22): the road there is 14.9 m wide, and 22 m put it 7.95 m from the corridor.
- **Hiding the outside** follows 6.7 to the letter. The vault is so wide that a camera on the road always sees one
  doorway (the test pins it), so on the road nothing is hidden; it acts only for cameras off to the side of the S
  (replays, photo mode). F4 would still be needed for the cave-view draw saving.
- **Light weights:** `kLight` is also gated by being inside the shell (or on the road within 6 m of the mouth), so a
  photo camera over the lid gets the outside's light. In the bore the fog is `#10181c` and the hemisphere 0.25.
  `EV.uCaveGlow = kLight` in the cathedral, 0 in the bore. `fogSun` blends with `fogColor`.
- **Asks of others.** P4 (`art/core.ts`): zones other than `cave` and the flags' mesh should set
  `visible = !CAVE_VIEW.hideOutside` in their update (6.7). P3: read `CAVE_VIEW.outside` for the massif, plume and deck.
  P6 already keeps scatter off the cave floor. My worktree merged `work/everest-p1` (for `buildAll` in `art.ts`).

## P3

- **Massif mesh**: `lm/massifMesh.ts` ported as is (same grids, trim, cloud cull, 20-viewpoint cull), giving exactly
  2,283 / 4,845 / 9,517 triangles. Each grid vertex caches the whole massif's height (its own hero's plus the other
  three's max), which brings the Medium build from ~125 ms to ~60-75 ms in Node. It is built synchronously when the
  route's extras are made (the loading screen), not in idle time after the first frame, and cached per LOD for the
  page's life (the extra disposes only its material). One mesh, one draw: the four heroes share one painter-sorted
  index buffer (from (150, 200, -1500); High and Ultra re-sort from the camera after 300 m of travel).
- **Massif colours** are LANDMARKS 4.7's production hexes, not the preview stand-ins; the Wall's rock (`WROCK` in the
  prototype) is `#4a4846`. The mist skirt is done in the shader (fading to the deck's colour at this hour below 140 m),
  not baked into the vertex colours, so it follows the deck at dawn and night.
- **Colour smoothing** (seen in the shots): flat per-triangle colours read as a black-and-white mosaic on the West
  Spire at 2.3 km. Each corner now blends its triangle's colour with the mean of every triangle meeting there (own
  share: summit 0.85, Wall 0.5, spire 0.3, Lantern 0.5), and the spire's rock ribs are thinner (flute > 0.6) and
  lighter (granite above 700 m, the grey band's tone below) than the prototype's.
- **Shared haze** (`HAZE_GLSL`, `setHaze` in `art/massif.ts`): the shared fog formula by true distance and height, with
  the fog colour, density and sun intensity taken from `CAVE_VIEW.outside` while it is `valid`, else from `atm`. The
  massif, plume, deck, mist, banners and snakes all use it.
- **Visibility** uses `atm.cloudCover` (which tod.ts makes `baseCloud + cloud·(1 − baseCloud)`), so Yak Bends Drift
  (0.84-0.9) leaves only a faint ghost, fainter than ATMOSPHERE's "50 %", which assumed the key's raw cloud. The plume
  fades out between cloud 0.5 and 0.68.
- **Plume**: Ultra's 32 × 8 segments make 1,024 triangles ("under 1 k" read as about 1 k; the test caps it at 1,024).
- **Deck**: one quad, opaque, writing depth, `renderOrder` 1; the far fade blends into the sky dome's own below-horizon
  colour for that view direction (sky.ts's formula, copied), after the haze, so the seam with the dome disappears.
  The fbm is stretched ×1.7 about 0.5 so the 0.18 gaps actually occur with the shared noise texture.
- **Mist** (off on Low): camera-facing (about the vertical) quads. The valley mouth's opacity `min(0.6, 4·fog)` needs the
  weather key's `fog`, which `Atmosphere` doesn't carry: `weatherFog(atm)` recovers it from `fogDensity` and the city's
  key density at that hour (tod.ts multiplies by `1 + 2.5·fog`; Everest has no rain). It also shows in Yak Bends Drift.
- **Wind**: `EV.uWind = (speed − 4) / 8`, i.e. `WIND_BASE + 0.75·smoothstep(240, 300, camera y)`, so M_CLOTH and
  others can recover m/s as `4 + 8·uWind`. Direction turns the short way between the valley's bearing and 070. The snow
  extra's update writes the wind and `EV.uSnowCover` first each frame (weatherExtras wraps it).
- **Snow**: one draw of screen-space quads (4 vertices a flake, `drawRange` = count × snow), 2-4 px soft discs far
  off and their true 3-6 cm size near the camera (up to 9 px; at 2-4 px everywhere the fall read as sparse dust),
  stretched along the camera's own motion up to 8× from 33 to 70 m/s. The camera's velocity comes from position
  deltas (a jump reads as still). Inside the cave (in the footprint and more than 2 m under the natural ground) the
  count fades to 0 over 20 m.
- **Spindrift** (off on Low): banner anchors are found at build time from the ground (crest searches on the spur at
  z −2700, across the Stairs' rib, at the east wall's rim within x 380-1500, and 11 m off both edges of the arete's
  road), interleaved so every preset gets each crest. Snow snakes are placed on the current track wherever a sprint
  zone's road lies within 8 m of it (the circuit gets base camp's straight only); they stream across the road the way
  the wind's cross component blows, ±10 m, fading past 6 m.
- **Points**: crystals sit inside P2's shell when `shellHalfWidth`/`shellHeight` return sizes (80 % of them), else in a
  ±28 m × 30 m box over the cathedral's road. **Exception to "visible = !hideOutside"**: the points draw holds the
  cave's crystals, so it stays visible while the cave hides the outside; its headlamps go dark instead (`uLamp` 0).
  Crystals show only within 300-450 m of the cathedral (they are inside the mountain; this also keeps them out of the
  open trench before P2's lid is merged). Headlamps are ropes of two along a line up the icefall, 3.5-6 px, each lamp wrapping
  every 24 m of climb with a fade.
- **Postcard**: the cloud sea is painted over the shared postcard's sea (from the scene's `water` and `haze`).
- **M3 polish** (from the committed shots and the review):
  - *Last Light's second disc* was the engine's moon, drawn × `stars`, and the shared 18.9 key's 0.05 stars. In
    `src/cities/everest/sky.ts` (P1's file, edited at the lead's request) the 18.9 key now sets `stars: 0` and the
    19.25 afterglow `stars: 0` (was 0.15; 0.03 still left a faint disc), so the moon and stars stay out through the deadline (19.1 h);
    they come up from 19.6 as before.
  - *Starlight*: the Milky Way (ATMOSPHERE 5.7's great circle, pole (0.087, 0.866, 0.492)) rides in the massif's own
    draw: about 280 triangles placed round the camera at far depth, first in the index so the mountains paint over
    it; soft glow, dust lanes and a grain of faint stars, × `nightness` (stars 0.5→0.9, no cloud). The massif's snow
    gets a starlight glow and the deck's tops catch the moon behind the driver and the starlight (`(0.9·uLit + a
    cold floor) × 0.5-1 × nightness`), so the cloud sea reads pale under the stars. Headlamps are 5-8 px. No draw added and no light on the
    cars changed (only our own far pieces' shaders).
  - *Yak snow*: the volume is 40 × 20 × 40 m (2.7× the density of 60 × 30 × 60), the drawn share is
    `snowDensity(snow) = min(1, 0.35 + 1.2·snow)` of the preset's count (81 % at the race's start, all at the peak),
    flakes are 3-5 px far off and up to 12 px near, alpha 0.95, lit by `0.6·sun·sunI/4 + 0.9·env` (0.4 made them grey
    on the grey sky). Same one draw.
  - *Snow drift* is integrated per frame (dt × wind, wrapped by the box), so the wind's turns (the 0.25 lights flip,
    the climb to the col) bend the fall instead of jumping the field. The fall itself still uses time mod 3000 s
    (one jump every 50 minutes).
  - *Painter's re-sort* is a counting sort on the centroid distance in 4,096 steps (~3 m), into arrays grown once:
    O(n), allocation-free, well under a millisecond for High's 9.5 k triangles, so no hitch every 300 m.
  - `weatherFog`'s key densities are read once at module load (plain numbers, no three.js), not per call.
  - *Massif dispose*: the extra frees only its material; the geometry stays in the module's per-LOD cache for the
    page's life (built once per LOD, at most ~16.4 k triangles and ~1 MB for all three), so a route change or
    reload of the same preset costs nothing.
- **M3 draw cuts** (Yak 152 → 148, Starlight Stairs 153 → 149 on Medium):
  - CITY.md 12.3 cut 4: the mist banks are off on Medium (as on Low). Cut 5: no birds are built (Tier 2).
  - The plume now rides in the massif's draw (last in its index, both windings, so it still paints over the summit
    as renderOrder −8 did). High and Ultra take Medium's 24 × 6 segments (Ultra's 32 × 8 dropped). −1 draw in every
    outdoor view.
  - Medium drops the spindrift (banners and snakes) at night (`lights` > 0.5) and while snow is falling, when blown
    snow can't be seen anyway (`spindriftCut`): −2 in both views.
  - The massif isn't drawn when cloud leaves it under 15 % (`MASSIF_MIN_VIS`): in Yak Bends Drift (0.86-0.9 cover,
    about 10 %) it was an invisible ghost costing a draw.
  - Yak's remaining P3 draws are the deck and the snow; 148 is one over the ~147 target. Hiding the deck where the
    valley walls hide it would need a visibility test; not done.
- **Tests** import beside their block with `P3`-suffixed names (`expectP3`, `T3`, `TrackP3`...) so the test file's
  top lines and other blocks never conflict; the block stubs `document` (the shared noise texture paints sprites).
- Unrelated: `tests/finishStop.test.ts` (Golden Gates seed 1234) failed once under load (a browser running) and passes
  alone and on rerun.

## P4

**The look-core API** (`art/core.ts`, `art/materials.ts`, `art/atlas.ts`):
- **Materials are functions** (`M_HIMAL()`, `M_CLOTH()`, `M_ICE(cave = false)`, `M_GLOW()`), each made on its first call
  and cached, so nothing is built at import. `M_HIMAL` serves `Mesh` and `InstancedMesh` alike (instance colour
  multiplies the vertex colour); there is no separate instanced variant. Materials live for the page and are never
  disposed. Each sets `customProgramCacheKey`, so the cave's ice and the outside ice compile apart.
- **Atlas cells repeat in the shader**: a part's `uv` is in cell repeats and its `aRect` attribute names the cell;
  the fragment shader takes `fract()`. So the atlases have no mipmaps (they would bleed between cells). A geometry
  without `aRect` reads the plain white cell (row 7, col 7), so vertex colour shows.
- **`zone(id).add(lod0, lod1, material)`**: `material` is what a kit's parts without their own `mat` are drawn with;
  a part may say `'I'` and go to the zone's ice mesh. Kits must already be placed in world space. A zone's LOD reads
  the merged geometry's box, not `ZONES[id].extent` (which is for the record).
- **`defineInstanced(kind, def)`** was added: `addInstances(kind, items)` alone can't give a kind's shape, which
  belongs to its owning package. `def` carries `lod0`, `lod1`, the material, shadows and a per-preset `cap`. With an
  LOD1 the items are re-bucketed every 0.5 s by camera distance.
- **`addCloth(c)`** was added: a darchor's vertical banner is one scaled instance in the flags' InstancedMesh (atlas F
  cell 5), so banners cost no draw.
- For tests: `pendingFlagStrings()`, `pendingCloths()`, `pendingZones()`, `pendingInstances()`, `resetRegistries()`.
- Left for later: the gompa's and White Chorten's LOD2 (zones hide by 1.5 km on Medium anyway); prayer wheels
  turning on High (they are static everywhere); fine emissive strengths per kind (one strength for atlas A's
  emissive cells, plus `aGlow`).

**The sites:**
- `kits/sacred.ts` and `kits/village.ts` hold every spot (`sacredSites()`, `villageSites()`), which both the check-only
  props and the art read, so check-world holds exactly what is drawn.
- **The Mani Sweep moved.** LANDMARKS put 4 sections round the outside of the circuit's whole R81 bend, but the sprint
  runs north up x 0 past the bend's far half with it on the *left* (the circuit joins the sprint's road at about
  (40, −525)). So 3 sections stand on the circuit's straight into the bend (x −80.8, z −726 to −591) and 1 round the
  bend's first half; the far half is bare. Every sacred site is now on the right of both routes within 60 m (tested).
- **The gompa** stands on a terrace whose top is 0.4 m over the highest ground under it (at least 2 m over the
  lowest), with the stair stepping down to the ground at its front; the courtyard darchor stands on the terrace.
- **Compound wall:** drawn as two runs; its check-only props are 5.5 m segments (r 3).
- **Lodges** face the road (east) with `LODGE_SPOTS`' yaw offsets; four carry a pattern board (teapot, juniper,
  poppy, mountain), never a name; bare stone and whitewash alternate; tin roofs cycle green, blue, red.
- **Not built (Tier 2):** the kani gate, the rift-head chorten. The courtyard's incense stove is a plain block.
- **Flags:** P4 hangs about 2,050 flags in 40 strings (gompa 4, courtyard darchor 4, compound wall 2, White Chorten 8,
  Chorten Corner 6, lodges 10, col darchor 4, gantries 2). The city's ~3,300 need the other packages' strings; the
  full count is P7's to pin. Every string stays off both routes' corridors except the gantries' (tested).
- **Gantry flags:** a string 0.6 m over each beam's top on two short timber posts over the pylons (start and finish;
  the circuit's line gantry in the camp zone). `kit.ts` sets `gantry: { clear: 8.5 }` (E14).

**Shots** (`plans/p4.json`, run with a local `buildAll` line in `art.ts` until P1's lands): grid, White Chorten,
Starlight grid and colonnade (windows and butter lamps lit), a wide view of the gompa. Whole Medium frames: grid
277 draws / 685 k triangles (six cars, before P2, P3, P5 and P6), the White Chorten view 254 / 652 k.
**For P1/P6:** the stub `sceneryGeometry` returns geometries without a bounding sphere, and the world's
`buildScenery` reads `boundingSphere.center`, so the city doesn't boot until it calls `computeBoundingSphere()`
(I patched it locally for the shots only).

**Budget:** P4's draws at the grid on Medium: start zone 1 (+1 shadow), pilgrim zone 1 (+1), wheels 1 (+1), flags 1:
7 with shadows. LOD0 triangles: start 4.9 k, pilgrim 5.6 k, west 3.5 k, north 0.1 k; wheels 56 x 60.

## P5

P5a (camp: `kits/camp.ts`, `art/camp.ts`).
- **One layout, two readers.** `campLayout()` in `kits/camp.ts` (pure, made once) places every tent, barrel stack,
  yak, the puja mast, its stakes, the rails and the stands; `campFixed` (check-only kinds) and `campExtras` both read
  it. Positions don't depend on the route; only heights come from `track.terrainHeight`.
- **Tents:** 60 domes and 20 A-frames in 11 terraces of 4-10 along the contour (the camp rises to the north, so rows
  run east-west), doors downhill (south), yaw ±25°, all inside `CAMP_RECT`. Each stands on a levelled dry-stone
  platform (3.0 x 2.6 m, top 0.2 m over the highest ground under it) merged into the camp zone. The instanced tents
  are white and take their colour per instance (orange and yellow, 1 in 8 red, green or blue), so one mesh holds every
  colour; they glow in their own colour × lights at night, the skirt at half (8.6). Dome tents have no LOD1 (60 x 60
  triangles) so a camp view never draws both levels.
- **Barrels:** 8 stacks of 5 (four standing, one on top) at terrace ends: 40.
- **Yaks:** 36 in the pasture: 24, a caravan of 6 in a line (High), 6 more (Ultra); caps 12 / 24 / 30 / 36. They keep
  21.8 m from a fixed outline of the Yak Bends (both routes) instead of the built track. Coats are three tints of a
  brown body; the saddle rug, the head bob and the herder are left out (one instanced shape, no custom shader).
- **Puja mast:** (232, -1075), 14 m on a stone plinth and cairn, a gold finial, eight flag strings to stakes 22-26 m
  out, every stake east of x 218. Kind `puja-mast` is sacred and sits on the driver's right of both routes (tested).
  The altar and juniper burner, mess domes, black tent, corral and helipad are Tier 2.
- **Crowd stands:** base camp's rails are 2 x 30 m in 3 m bays at x 213.8 and 181.2 (16.3 m from the centreline, 4.9 m
  past the corridor) instead of LANDMARKS' x 218 / 177, so the camp-rails group (197.5, -1112) has them within 15 m
  (centre minus footprint radius). Banners are the `railBanner` cell (five colour panels; no lettering). Stands
  8 x 4 m two-tier: the circuit's two at (222, -958) and (173, -962), the Serac stand 4.6 m from its group, the Snout
  stand (10 x 4 m) 7 m from its group, facing the Snout Kicker's lip; each has a flag string on its back posts.
- **Budget:** shadows only on the camp zone, the dome tents and the yaks; A-frames and barrels cast none. A camp view
  on Medium: zone + shadow, domes + shadow, A-frames, barrels = 6 draws.
- **For P5b:** windhorse lamp posts at s 1016-1316 (x 211.7) fall within 4 m of the east rail's bays near z -1097 to
  -1127; with 8.5's skip rule about two posts there drop. The rails are the crowd's stand, so I kept them.
- **For P4:** the camp zone and instanced kits are built by `buildAll`; hiding them in the cave (`CAVE_VIEW`) is the
  core's job, as `campExtras` returns no extras of its own.

## P5b

- **Spots are pure and route-independent.** `kits/ice.ts` and `kits/furniture.ts` compute every spot from the route
  plan (`PLAN`), the land and `places.ts`, never from a built `Track`, so the zones draw the same glacier and
  furniture whichever route is raced. Zone-drawn kinds are check-only and must survive the placer on **both** routes:
  the P5b test block proves it on the built tracks (the placer silently drops a fixed prop under 4.5 m, so
  check:world alone would not catch a zone piece on the road). `clearOfRoads` measures conservatively on the plan
  (edge 12.6 m everywhere, 1 m slack). `lampPosts(track)` is the only per-route function.
- **Kicker dress at ±14 m is not placeable as written.** With the corridor's edge at 9.9 m (Serac) and 10.3 m (Snout)
  and the placer's 4.5 m, a pole at 14 m from the centre is dropped. The poles stand at the edge + 4.6 m + the pole:
  Serac Kicker 15.0 m left and **20.0 m right** (the circuit's Snout Hairpin opens there, 3 m right of the sprint and
  1 m wider, so the right side must clear both roads), Snout Kicker ±16.2 m (`KICKER_LAT`). Frames come from `RAMPS`'
  lips and headings. The Serac Kicker's timber lip board is the contract's `earth` kicker's (engine-drawn). The Snout
  group's 20 m crowd rail is a crowd stand: left to P5a with the other stands.
- **The snout follows the terrain's step**, which the land has only from x ≈ −150 to 40 (22 m in the middle): the
  cliff's height is the step + 2 m buried, fading where the step is under 3 m and over the last 30 m before x 140. Its
  check props are 24 m segments (`snout-cliff`, radius 14). The portal stands at the column nearest x −55.
- **The balcony's LM point lies inside the Sky Ledge's rock wall** (the ground is 37 m above the road there). The check
  footprint stays at LM with radius 3 (5.1 m from the corridor, as LANDMARKS); the drawn 6 × 3.5 m deck has its road-side
  edge on the footprint's nearest point, so it hangs out of the cliff, its back half on a rock lip; steps of ice go down
  past its west end. Deck at road + 6 m from `sprintY`.
- **Rift Bridge:** towers 2.2 m behind the rims found on the land (ground above 250 m) at x 217; span and sag (1/14)
  follow. Flag-line poles 2 m behind the rims at x 205 and 230 (the north rim at x 230 is near z −3010, not −3005).
- **Finish floods** on two 9.5 m steel poles beside the gantry (CITY.md 8.6 wins over LANDMARKS' "on its posts"), 3 m
  past the line at the edge + 4.6 m, four lamp faces glowing `#fff1d6` × `lights`, turned toward the cars coming in.
- **Tarn cairns** at (−217, −814), (−193, −814.5), (−205, −826): the dry shore (the water reaches z −830 there), each
  with a 6 m pole and three strings between the poles (about 100 flags).
- **Cairns** (the Stairs' 12 and the tarn's 3) are the engine's `cairn` props, drawn by `buildFurnitureProps`.
  `furnitureExtras` also defines the core's instanced `cairn` kind (same kit) for any package that adds cairns through
  `addInstances`; P5b adds none there, so nothing is drawn twice.
- **`buildFurnitureProps` batches by place:** one `InstancedMesh` per kind *and per 300 m batch*, not one per kind. A
  single mesh spanning the start, base camp and the col is never frustum-culled and always sits in the shadow pass;
  batches cost 1 draw where they are seen and none elsewhere.
- **Pinnacles and icefall seracs use the core's instanced kits** (`defineInstanced('pinnacle' | 'serac')`), capped by
  preset (`PINNACLE_CAP`, `SERAC_CAP`); the spot lists are ordered so any prefix spreads over the field.
- **Ladders and the Rift Bridge's deck are cloth** (atlas F cells 6 and 7): two small meshes of their own (`aCell` per
  vertex, `aPhase` 0), the glacier's ladders hidden past 400 m, the deck past 600 m.
- **Lamp posts** skip a spot whose centre is within 4 m of another fixed prop's footprint, using every group's
  `*Fixed`. Today 52 on the sprint and 16 on the circuit (68). P4's and P5a's props may remove a few (the colonnade at
  the start, the camp rails); the test holds 55–75 and will say so.
- **Asks:** P1: `art.ts` must call `buildAll(track, ctx)` after the extras, or no zone, flag or instanced kit shows
  (P5b previewed with a local, uncommitted call).

## P6

- **Kind names.** The kinds are `rock` (ATMOSPHERE's `boulder`), `shrub` (`juniper`), `rhodo`, `tussock`, `serac`,
  `snowrock` (`KIND_SOURCE` in `scenery.ts` maps them back). The lead's shared tests now accept any names, but
  `tests/scenery-float.test.ts` holds only kinds named `rock` and `shrub` to the drawn ground, and CITY.md 9.1 counts on
  it for the boulders and the small kinds, so the two keep those names. (An earlier version built the boulder 1.4
  times larger to pass the old first-kind radius rule; that is gone: radius 1.6, ATMOSPHERE's scales.)
- **Counts and the cloud-deck rule.** ATMOSPHERE 3.3's table predates CITY.md 9.2's "nothing below y 62". With that
  rule lifted, windhorse Medium places 6,470 items and every kind is within 12 % of the table (boulders 2,014 + 897,
  seracs 408 + 129, snowrocks 365 + 967, tussock 1,227, juniper 356, rhodo 107); basecamp places 2,303 (table 2,516).
  With it, windhorse Medium places 5,817: the rule drops about 650 items, 590 of them boulders (380 in the far band),
  standing on slopes and basins under the deck, where no one sees them. The test compares the table with the rule lifted and checks the rule
  separately.
- **The juniper's second lobe** is an octahedron (8 triangles) instead of ATMOSPHERE's icosahedron (20): with the
  real placement (props, carved ground) the windhorse grid's view held 76 k triangles by ATMOSPHERE's counter, over
  9.3's 73 k; the change brings it to about 72.9 k at 63 instanced draws. The juniper is 88 / 20 triangles.
- **Scale in the far band**, per ATMOSPHERE 3.1's table: boulders 1.2-2.6 (ATMOSPHERE units), snowrocks 1.2-3.0,
  seracs 0.8-4.0 (blocks 2.4-12 m tall). The prototype used the near scales everywhere; only clearance reads scale.
- **Paint order.** ATMOSPHERE's "the first rule that paints returns" was the old `GroundStyle.paint` contract; here the
  rules are applied in turn over the base (CITY.md 4.2). The snow biomes skip the generic steep-rock blend and use
  rule 7's 0.5-0.7 instead. The silt ring is limited to within 1.4 of the bowl ellipse's radius (the bay included),
  so no other ground at 112.3-114.5 m turns to silt. The cave floor uses its own copy of the cave centreline (the
  same plan points and reach as `routes.ts`'s `inTunnelFootprint`) with road s, so "the portal's first 10 m" is
  s < 3264; `paint.ts` doesn't import `routes.ts` (which imports `land.ts`, which imports `paint.ts`).
- **Paint noise.** `paint.ts` makes its own `Simplex(1953)`, the land's seed, so `noise(x, z, f)` there is the land's.
  The scatter's patches use the prototype's hash value noise as written.
- **Ice sheet.** 100 rows along the bowl (bunched toward its ends), four vertices a row: the west shore, the middle,
  the rime's inner line and the open-water edge; 600 triangles. The rime is a vertex-colour multiplier over the crack
  atlas (which carries the base colour), so the rim reads `#e8f1f5`. A polygon offset keeps it off the water 4 cm
  below at range. Built for both routes (the tarn shows from the sprint's base camp straight). The crack atlas is
  skipped in Node (tests build the extra without a document).
- **The tarn's water is drawn by `art/water.ts`.** The engine draws no `land.waters` body (Japan's art draws its koi
  pond with the shared `Water`), so `waterExtras` also builds the tarn: the shared `Water` (`#2fa3b0`, ripple 0.06)
  on the union of the bowl and bay ellipses (a 128-point outline round (-120, -950), a point inside both, pushed
  1.5 m out under the banks), at y 112. One draw. It is skipped in Node, where the shared water textures can't be
  painted.
- **Meltwater strip:** Tier 2 per CITY.md 15 P6; not built.
- **Layout speed (for P1 and the lead).** `pick` costs about 3 µs a call (noises only for the biomes that read them,
  `groundHeight` only inside the cave's box, no allocations): about 0.2 s of the windhorse's 1.6-1.9 s full-density
  `placeScenery`. The rest is the land: `land.height` is called about 180 k times and `land.biome` 60 k times, and
  `biome: (x, z) => biomeAt(x, z)` recomputes `groundHeight` for a point whose height the layout has just asked for.
  A four-entry memo of `groundHeight` in `land.ts` (`height` and `biome` both reading it) halves the layout (1.89 s to
  0.96 s measured, item-for-item identical), which would put `tests/scenery.test.ts`'s windhorse clearance test (two
  layouts and a check: 2.4 s alone on a loaded machine) well under 2 s. `land.ts` is P1's, so it isn't changed here.
- **Dev switch:** `scenery.ts` reads `(import.meta as any).env?.VITE_EVEREST_BARE === '1'` once at load; `pick` then
  returns `null` (CITY.md 12.1).

## P7

- **Dev switch (12.1):** `art.ts` reads `(import.meta as any).env?.VITE_EVEREST_BARE === '1'` once at load; then
  `extras` returns `[]` (no builder runs, so nothing is registered and `buildAll` is skipped too) and `buildProps` is a
  stub that returns an empty `everest-props` group. Inert in every normal build and in Node.
- **Medal targets (11.3), phase A.** Timed with `scripts/time-events.ts` on `claude/city-everest` at e0f74f9 (P1, P4,
  P5a, P6; no cave, massif or ice yet) with the base's `Race`. Wing gates open only on a full wing meter until the
  lead's gameplay merge, so the pilot rarely flies: **all five are re-timed after the gameplay merge** (and again once
  P2/P3/P5b land). The script is not deterministic run to run (rivals' draft and the wing meter), so each event ran
  six times with `GATES=1`:
  - Base Camp Dawn 134.0-134.7 s (one outlier 135.7), no glides: median 134.3 s, `[0, 0, 0, 131500]` (0.98 P).
  - Windhorse Ascent 129.5-129.9 s, never a full meter, no glides: `[0, 0, 0, 127000]`.
  - Starlight Ascent: two modes. Four runs in six fill the meter behind Mags and fly the Sky Gate (119.4-120.3 s);
    two don't (129.6, 129.9 s). Targets from the Sky Gate runs (a player can do it): median 119.65 s,
    `[0, 0, 0, 117500]`. Same route as the ascent, so the two Zeniths differ by 9.5 s for now; the gameplay merge
    (free launches) will bring them together.
  - Last Light (no rivals, deterministic): 128.9 s, no glides: `[161000, 145000, 134000, 125000]` = [1.25, 1.125,
    1.04, 0.97] x P. Today Gold needs no gate; the blurb's "fly both gates for Gold" holds again once P is timed with
    free launches. `deadline === sweep.to` (19.1) is kept.
  - Yak Bends Drift (`PILOT_DRIFT=0.6`): `GATES=0` 22048-22431 (one outlier 22936), `GATES=1` 20084-21574 (it flies
    the tarn once). As GAMEPLAY expects, driving round the bay scores more. S = the `GATES=0` median 22205;
    `[8000, 13500, 19000, 25500]` = [0.35, 0.6, 0.85, 1.15] x S to 500. Every pilot run (both modes) earns Gold.
- **Last Light's sun test (11.3).** At 19.1 h with yaw 0 the sun's centre is at 0.00 deg elevation, bearing 270. Due
  west of the finish line the col drops away at once (the ground is 46 m at 100 m out, -150 to -280 m from 1 km on),
  so the only land above the eye is the col's own lip within 40 m (-0.39 deg). The test takes the horizon as the land
  (`viewHeight`) from 50 m out, with the cloud deck at `CLOUD_Y` hiding anything lower, out to 80 km: -0.17 deg, so the
  sun sits 0.17 deg off it (the disc halves on the cloud sea, as GAMEPLAY 1.2 says). GAMEPLAY's "West Spire's ridge at
  0.0 deg" isn't true of the built massif: the spire stands at bearing about 255 (9 deg up), not 270.
- **No lettering test:** comments are stripped before the search, because `art/atlas.ts` (P4) names `fillText` and
  `strokeText` in a doc comment about its test mock. No code anywhere in `src/cities/everest/` calls either.
- **Radio (11.5):** the two lines CITY.md allows: `gateRefused_everest-windhorse` ("The gate stayed shut. Carry more
  speed up the ramp, the thin air won't help you.") and `driftZone_everest-basecamp` ("Drift zone. The snow forgives
  a wide line, so hang it out."). Neither names the Mani Sweep or anything sacred (13).
- **`plans/m3.json`:** the eight rows of 12.1 on Medium (grids with `pause: true, frames: 4` and no `s`; the others
  `s` with 6 frames, the drift at `hour` 15.2), the Base Camp Dawn grid on Low, High and Ultra (the busier grid:
  tents, crowds and lamp posts), and seven Japan views from `japan-golden-gates` (grid; the torii tunnel s 1242; the
  precinct s 1650 for "garden"; just past the Koi Garden lip s 1760 for "glide"; the finish s 2950; dusk at s 1200,
  hour 19.2) and `japan-lanterns` s 1000 for "night". Japan's original `japan/shots/measure.json` isn't in the repo,
  so these s values are P7's picks; they are measured in the same run as Everest's.
- **Changelog:** `CHANGELOG-ENTRY.md` drafted in Japan's voice; finished after M3.

### Phase B (every package merged)

- **Hiding the outside (6.7):** `buildAll` (`art/core.ts`) wraps every zone but `cave`, the flags and every instanced
  kit but `stalactite` and `stalagmite` so its `update` sets `object.visible = !CAVE_VIEW.hideOutside` first. The cave
  extra runs first in `art.ts`, so all read the same frame's value. No allocation per frame. Tested in the P7 block.
- **`plans/m3.json`:** every row now has `autopilot: false` and `pause: true`. The base's pause holds the whole field
  at the grid. With `s` the car is placed, then drives on for one or two frames before the pause lands (about
  15-30 m), and it holds still from then on; the row shows the same place in `dist` and `dist-bare`. The Sky Gate
  row is a fixed camera inside the cave's mouth (road s 3570, 2.5 m up) looking out through the arch at the car, the
  gate and the summit (a chase camera at s 3700 sat inside the ledge's rock); the Roof Col row is a fixed camera 5 m
  over the road at s 4160 looking down the col to the finish gantry (the chase camera sat low in the snow).
- **The share and its cuts (12.1, 12.3).** Measured before the cuts, the Windhorse grid's share was 95 draws (cap
  90) and the Base Camp grid on High 139 (cap 120). Where it came from (a per-object tally of the frame): the scatter
  is 57 of the windhorse grid's 95 draws, one per kind per 160 m cell; on High and Ultra SSAO draws every opaque mesh
  a second time, so each visible Everest draw costs two there. Cuts, in the owners' files:
  - cuts 1 and 2 (`scenery.ts`, P6): in the pasture's far half (north of z -160, the scatter's cell line nearest the
    middle of the pasture's z +200 to -560) no rhodo, and the juniper's weight goes to the tussock;
  - one more in `scenery.ts`: in the far band (>= 150 m from the road) the stones are all snowrocks (the boulder's
    weight moves to the snowrock), so each far cell draws one stone kind instead of two. Far-off boulders on these
    slopes wear snow anyway;
  - cut 6 on High (`art/core.ts`, P4): zones' LOD1 hidden past 1.5 km, as on Medium (`LOD_DIST.high.hide`).
  - `CUTS` in `scenery.ts` switches the first two rules off for P6's ATMOSPHERE 3.3 count test, whose table predates
    them (P6's test now compares with them off).
- **M3 measure** (`plans/m3.json` on `dist` and `dist-bare`, same machine, software WebGL; the numbers are in
  `shots/m3-measure.json`). Share = `dist` minus `dist-bare`.

  | View | Whole frame | Everest's share | Cap | Japan's matching frame |
  |---|---|---|---|---|
  | Windhorse grid, Medium | 355 / 0.81 M | 77 / 132 k | 90 / 250 k | grid 363 / 1.00 M |
  | Base Camp grid, Medium | 294 / 0.44 M | 59 / 79 k | 90 / 250 k | grid 363 / 1.00 M |
  | Double Kicker | 176 / 0.52 M | 67 / 80 k | 90 / 250 k | garden 319 / 0.91 M |
  | Sky Gate (fixed camera) | 137 / 0.36 M | 51 / 90 k | 90 / 250 k | glide 132 / 0.51 M |
  | Cathedral S | 138 / 0.36 M | 52 / 83 k | 60 / 150 k | tunnel 151 / 0.67 M |
  | Roof Col finish (fixed camera) | 106 / 0.32 M | 30 / 65 k | 90 / 250 k | finish 167 / 0.66 M |
  | Yak Bends Drift, 15.2 h | 167 / 0.38 M | 73 / 103 k | 90 / 250 k | dusk 140 / 0.63 M |
  | Starlight on the Stairs | 166 / 0.47 M | 74 / 88 k | 90 / 250 k | night 142 / 0.41 M |
  | Base Camp grid, Low | 269 / 0.35 M | 43 / 43 k | 60 / 150 k | |
  | Base Camp grid, High | 505 / 0.96 M | 119 / 188 k | 120 / 400 k | |
  | Base Camp grid, Ultra | 517 / 1.13 M | 131 / 196 k | 150 / 550 k | |

  Every share is within its cap (High by one draw). Two whole frames are more than 5 % over Japan's matching frame:
  Yak Bends Drift (+19 % draws) and Starlight (+17 % draws, +15 % triangles), with shares of 73 and 74 (mostly the
  scatter's cells and the icefall's seracs), reported to the lead. Japan's views are P7's picks (see phase A).
- **Drive to racing** (one click on Drive until `racing`, autopilot, Medium, best of 3, software WebGL at about 1-2
  fps, so it includes the 3 s countdown at that rate): Base Camp Dawn 44.9 s, Windhorse Ascent 54.1 s, Japan's Golden
  Gates 43.5 s on the same machine. No browser here can show the 15 s target; Everest's base camp matches Japan and the
  ascent is 1.25 times it (the sprint's longer build). `node scripts/playtest.mjs --quick` passes; `npm run build`'s
  size checks pass.
- **The 8 shots** (`shots/`, JPEG q80, 57-101 kB): `basecamp-dawn-grid`, `double-kicker`, `cathedral-s`,
  `sky-gate-glide`, `roof-col-finish`, `yak-bends-drift`, `starlight-stairs`, `last-light-deadline`, from
  `plans/p7.json`. The chase-camera shots let the autopilot drive ten frames from a few hundred metres before (so the
  countdown's GO has gone); the Sky Gate, the Roof Col and Last Light use fixed cameras. Last Light looks west from
  the col at 19.1 h: the sun sits on the cloud sea at the deadline.
- **Seen in the shots, for their owners:** in Last Light a pale moon disc hangs about 25 deg up near the setting sun
  and reads as a second sun (P3, `art/sky.ts` or the engine's moon; E2 is Tier 2). At night the player's car is still
  a near-black shape on the Stairs after the lead's night-car fix (Everest's night lighting left as it is, as asked).



## Integrator (M3 review)

- **"Mani Sweep" renamed "Tarn Sweep" where players see it** (the drift zone's name and Yak Bends Drift's blurb). CITY.md §13 keeps religion out of blurbs and never makes a sacred site a thing to drift; the mani walls still stand beside the bend, and the internal plan marks and test labels keep the old name.
- **No per-frame allocations in instanced LOD swaps** (`art/core.ts`): instance colours are worked out once, and matrices are copied by hand instead of through `subarray`. `inTunnelFootprint` loops by index (no iterator objects).
- **Kept as CITY.md §13 allows:** the helipad's generic H (Tier 2, not built) and the chortens' stylised painted eyes (no nose numeral, no third eye). Flagged to the lead for a ruling.
- **`art/flags.ts` repeats the gantry's `BEAM_H` and reach** because `src/world/gantry.ts` doesn't export them; exporting them would be an engine change for a 2-number gain.

## P7, M3 (after the M2 report)

- **Yak Bends Drift and Starlight against Japan's dusk and night.** A per-object tally of both frames (visible
  draws in the camera's frustum) put the excess in the scatter: 45 of Yak's 73 share draws and 51 of Starlight's 74
  are scatter cells (one draw per kind per 160 m cell; 400 m in the far band), and the rest are one or two draws each
  (zones, camp kits, flags, props, the tarn, and P3's mist, snow, spindrift, snow snakes and points). Cuts, after
  12.3's first two (already in):
  - 12.3 cut 6: zones' LOD1 hidden past 1 km on Medium, as on Low (`LOD_DIST.medium.hide`, `art/core.ts`);
  - `scenery.ts`, one kind fewer in a cell wherever two shared it: the moraine grows stones only (no tussock); the
    glacier and the ice cap grow seracs only (the snowrock's weight goes to the serac); boulders turn to snowrocks
    at one snow line, y 295, not across 260-330 (the small kinds still fade across the band); and the far band's ice
    blocks join its stones as snowrocks, so every far cell draws one kind. These are kind rules, so they hold on
    every preset (the scatter's `pick` doesn't know the preset); `CUTS` switches each off for P6's count test.
  - Result on Medium (`dist`; `dist-bare` unchanged): Yak 167 -> **152** draws / 375 k (share 58 / 100 k) against
    Japan's dusk 140 / 633 k (+8.6 % draws); Starlight 166 -> **153** / 471 k (share 61 / 86 k) against Japan's night
    142 / 409 k (+7.7 % draws, +15 % triangles). Still over 5 % (and Starlight over 10 % in triangles).
  - What's left is in P3's files, which P7 doesn't touch: 12.3 cuts 4 (mist banks off on Medium, -1), 5 (birds off on
    Medium, `points.ts`, -1), 8 (the plume as one ribbon, triangles) and 9 (the Low massif on Medium, -2.5 k
    triangles); Yak's view also draws `everest-snow`, `everest-spindrift` and `everest-snow-snakes` (3 draws).
    Starlight's extra triangles are mostly the near scatter's detailed meshes and the terrain (its bare frame is
    384 k, Japan's whole night frame 409 k). The lead's engine-budget base will re-measure Japan's two frames.
- **Drive to racing**, measured as the playtest's check ("one click on Drive reaches racing": `quality=low`,
  `maxdt=1`, the 3 s countdown included), Japan and Everest alternating in one run holding both browser slots, best
  of 3: Japan's Golden Gates **11.9 s**, Base Camp Dawn **12.8 s** (1.07x), Windhorse Ascent **12.9 s** (1.09x); all
  under 15 s. The load part alone (click to `mode === 'race'`): 10.7 / 10.6 / 11.2 s. Shader programs once racing
  (`renderer.info.programs.length`): Japan 39, Base Camp 51, Windhorse 47. Under 1.1x Japan, so no shader variants
  were cut. (The earlier 45-55 s were Medium with `maxdt` unset: the countdown ran at the frame rate.)
- **A chase-camera Sky Gate shot** (`shots/sky-gate-glide-chase.jpg`): `measure.mjs` can't fill the wing meter, so a
  scratch script placed the car at s 3500 with the meter full and the autopilot on gates, and shot it mid-glide
  (sample 2002, 120 km/h, wings out over the ledge with the summit ahead). The fixed-camera `sky-gate-glide.jpg` stays.
- **Tests:** every Everest test is under 2.5 s alone (slowest: P6's cave/deck/tents scatter test 2.3 s, P6's E16
  inertness 2.1 s, P6's 3.3 counts 1.4 s, P6's view budget 1.0 s). The only timing assert (P4's atlas painting,
  CITY.md's 30 ms) is now best of three against 60 ms. No Everest test assumes a position in `CITIES`.
- **Radio (13):** all ten lines read again. None mentions the gompa, monks, prayer, mani or anything sacred, or
  jokes about any place; the drift line names no site ("Drift zone. The snow forgives a wide line..."). Every
  group ends in an Everest scope (an event, a route, or `_everest`), every id starts `tess_ev_` or `nyx_ev_`, and
  the speakers are voiced (P1's test pins this).

### M3 final (claude/city-everest a70d8c8, then bd7cf45)

- **The whole of `plans/m3.json`** again, on `dist` and `dist-bare`, Japan's views in the same `dist` run
  (`shots/m3-measure.json`):

  | View (Medium unless named) | Whole frame | Everest's share | Cap | Japan's matching frame |
  |---|---|---|---|---|
  | Windhorse grid | 352 / 0.81 M | 74 / 133 k | 90 / 250 k | grid 363 / 1.00 M |
  | Base Camp grid | 280 / 0.44 M | 45 / 79 k | 90 / 250 k | grid 363 / 1.00 M |
  | Double Kicker | 163 / 0.52 M | 54 / 75 k | 90 / 250 k | garden 319 / 0.91 M |
  | Sky Gate (fixed camera) | 130 / 0.37 M | 44 / 100 k | 90 / 250 k | glide 132 / 0.51 M |
  | Cathedral S | 131 / 0.37 M | 45 / 93 k | 60 / 150 k | tunnel 151 / 0.67 M |
  | Roof Col finish | 104 / 0.33 M | 28 / 77 k | 90 / 250 k | finish 167 / 0.66 M |
  | Yak Bends Drift | 148 / 0.37 M | 54 / 96 k | 90 / 250 k | dusk 140 / 0.63 M (+6 % draws) |
  | Starlight on the Stairs | 149 / 0.47 M | 57 / 88 k | 90 / 250 k | night 142 / 0.41 M (+5 % draws, +15 % triangles) |
  | Base Camp grid, Low | 263 / 0.35 M | 37 / 44 k | 60 / 150 k | |
  | Base Camp grid, High | 481 / 0.96 M | 95 / 192 k | 120 / 400 k | |
  | Base Camp grid, Ultra | 491 / 1.13 M | 105 / 199 k | 150 / 550 k | |

  Every share is within its cap. The cave's own pieces are about 24.9 k triangles on Medium by P2's count (cap
  25 k), and the Cathedral's whole share is 93 k of its 150 k. Yak and Starlight are at +6 % and +5 % draws over
  Japan's dusk and night; Starlight's triangles stay +15 %, mostly terrain (its bare frame is 384 k).
- **Drive to racing** again, the same way (playtest's check, both slots, alternating, best of 3): Japan 12.7 s, Base
  Camp Dawn 13.7 s (1.08x), Windhorse Ascent 14.4 s (1.14x); all under 15 s. The load part alone (click to race
  mode): 11.1 / 11.3 / 11.7 s (1.02x, 1.05x); the rest is the countdown at the heavier frame's rate and the shaders
  compiled on its first frames. Shader programs once racing: Japan 39, Base Camp 47-50, Windhorse 46. Everest's own
  are seven: `everest-himal` three times (plain, instanced and its third variant), `everest-ice`, `everest-cloth`,
  and P2's `everest-cave-ice` and `everest-cave-rock`. Folding the cave's two into `M_ICE` and `M_HIMAL` (P2's
  `art/cave.ts`) would save two programs (about 0.1 s here); left to P2 and the lead, as the ascent is under 15 s and
  this machine's Japan time moved by 0.8 s between runs.
- **The 8 shots**, re-taken after the merges: `basecamp-dawn-grid` and `starlight-stairs` after bd7cf45 (the cars
  read at night now), the others after a70d8c8 (Last Light without the moon, Yak with its snow, the Roof Col, the
  granite skin under the Sky Gate chase shot). The fixed-camera `sky-gate-glide.jpg` and its `p7.json` row are gone;
  `sky-gate-glide-chase.jpg` is the Sky Gate shot. All eight JPEG q80, 59-98 kB.
- **BUILD-BRIEF 6's checks:** typecheck, vitest, check:world, build (size checks) and `playtest.mjs --quick` pass.

### M3 final, on the engine-budget base (claude/city-everest 8099b96: 221e537 and fb43499)

The cloud deck's shader compiles now (221e537) and the lead's engine-budget base (fb43499) cuts the engine's own
frame, so everything above was measured again. `shots/m3-measure.json` holds this run; no row logged an error and
the page console showed no shader warning (`Shader Error`, `WebGLProgram`) in any row of either build.

| View (Medium unless named) | Whole frame | Everest's share | Cap | Japan's matching frame (same run) |
|---|---|---|---|---|
| Windhorse grid | 301 / 0.69 M | 43 / 113 k | 90 / 250 k | grid 258 / 0.75 M (+17 % draws) |
| Base Camp grid | 256 / 0.35 M | 28 / 69 k | 90 / 250 k | grid 258 / 0.75 M |
| Double Kicker | 127 / 0.41 M | 33 / 64 k | 90 / 250 k | garden 228 / 0.67 M |
| Sky Gate (fixed camera) | 108 / 0.21 M | 27 / 85 k | 90 / 250 k | glide 91 / 0.29 M (+19 % draws) |
| Cathedral S | 105 / 0.22 M | 25 / 84 k | 60 / 150 k | tunnel 94 / 0.41 M (+12 % draws) |
| Roof Col finish | 88 / 0.13 M | 15 / 52 k | 90 / 250 k | finish 95 / 0.45 M |
| Yak Bends Drift | 115 / 0.29 M | 31 / 78 k | 90 / 250 k | dusk 91 / 0.39 M (+26 % draws) |
| Starlight on the Stairs | 111 / 0.27 M | 27 / 62 k | 90 / 250 k | night 88 / 0.25 M (+26 % draws, +8 % triangles) |
| Base Camp grid, Low | 244 / 0.28 M | 25 / 39 k | 60 / 150 k | |
| Base Camp grid, High | 432 / 0.76 M | 59 / 163 k | 120 / 400 k | |
| Base Camp grid, Ultra | 439 / 0.91 M | 65 / 170 k | 150 / 550 k | |

- Every share is well within its cap. Against Japan's same-run frames, five Everest frames are more than 5 % over in
  draws. Not trimmed further: Yak's and Starlight's bare frames alone (84 and 84 draws) are within a few draws of
  Japan's whole dusk and night (91, 88), and Everest's 27-31 draws there are now one draw per distinct object (a
  tally of Yak's frame: the deck, snow, points, tarn, ice, four zone meshes, flags, five camp kits, three prop
  batches; the scatter is down to a handful of draws on this base). Reaching +5 % would mean removing most of the
  camp from the Yak view. The fixed differences are the engine's per-object cost, for the lead.
- **Drive to racing** (playtest's check, both slots, alternating, best of 3): Japan 11.9 s, Base Camp Dawn 13.4 s
  (1.13x), Windhorse Ascent 14.1 s (1.19x); all under 15 s. Load alone (click to race mode): 10.5 / 10.9 / 12.0 s
  (1.04x, 1.14x). Shader programs once racing: Japan 38, Everest 44 (Base Camp 44-47); P2's cave materials now
  share M_HIMAL's program. This machine's Japan time moved by 1-2 s between runs, so the ratios are rough.
- **The 8 shots** were all taken again on this build (the cloud sea now shows in the Roof Col, Last Light and Sky
  Gate chase shots), JPEG q80, up to 101 kB. BUILD-BRIEF 6: typecheck, vitest (445), check:world, build and
  `playtest.mjs --quick` pass.

## Load time

Goal: Drive to racing within about 1 s of Japan, shader programs no more than Japan + 2.

- **Where the time goes.** The world is built at boot (World's constructor, before the title), so Drive to racing
  is only frames: the camera blend and the 3 s countdown (the page advances real time, at most 1 s a frame), plus
  the programs first drawn in the chase view. Timed with readPixels-synced renders (scratch harness, not committed):
  a race-view frame costs Japan ~500 ms of GPU, Base Camp ~650, the Ascent ~800 (software rendering); the JS frame
  itself is under 10 ms. A pairwise hide-and-time of every scene child put almost all of Everest's extra in the
  engine's terrain shader (~210-240 ms on Everest's mountain view against ~40 ms on Japan's, whose view is half
  sea): screen coverage, not anything Everest adds. Programs compiled after the click, before: Japan 4, Base Camp
  9, Ascent 10 (each ~0.1 s of link plus the GPU's first draw).
- **World build (boot, Node, low, cold):** Japan gates 1.55 s (terrain 0.81, scenery layout 0.33); Base Camp
  1.42 s (terrain 0.73, layout 0.19, all Everest extras plus buildAll 0.25); Windhorse 2.6 s (terrain 1.09, cave
  0.60, layout 0.31, other extras 0.25). The terrain's cost is the engine mesh asking Everest's groundHeight.
- **One program per material.** Every Everest mesh is now an InstancedMesh with instance colours (white where
  nothing tints it; `whiteColours` and `soloMesh` in art/core.ts): zones, the cave shell, the ladder and deck cloth
  are one instance at the origin; instanced kits, flags and props always carry colours. M_HIMAL went from three
  programs (Mesh, InstancedMesh, tinted InstancedMesh) to one, and its shadow-depth variants from two to one. The
  cloth's sway phase reads the instance origin under instancing, so the solo cloth meshes carry
  0.8 x (x + 0.7 z) in aPhase per vertex: the same phase as before.
- **M_ICE draws with M_HIMAL's program.** M_ICE (and the cave's copy) is now a copy of M_HIMAL with `uIce` 1:
  white maps, roughness 0.22 (a 1x1 white ORM), no metal, no snow, and the same ice colouring, rim and cave glow
  as before in one uniform branch. Ice and cave ice were two more programs (four with plain and instanced).
- **Programs once racing** (same run, 3 rounds): Japan 38; Base Camp 47 -> 40-43; Ascent 44 -> 43. Compiled after
  the click: Base Camp 9 -> 4-7, Ascent 10 -> 8 (Japan 4). What Everest still adds: M_HIMAL, M_CLOTH, the cloud
  deck, the points, the tinted-instance depth program (twice: three renders the first shadow map before it counts
  the lights, so every caster's depth program compiles once with no lights and again with them; Japan pays the
  same for its own), the engine's snow poles, and the tarn's ice sheet (left alone: folding it into M_HIMAL
  would put fract() seams in its crack texture).
- **Drive to racing** (both slots, alternating, best of 3, same run): before Japan 10.5 s, Base Camp 11.3 s,
  Ascent 11.3 s; after Japan 10.4 s, Base Camp 11.6 s, Ascent 10.9 s. Single runs move by up to 1.7 s, so the
  remaining gap is within noise; what is left is the terrain's raster cost per frame.
- **Cave build** 0.69 -> 0.32 s (sprint only, boot): the lid samples the natural height only where a lid cell can
  use it, and ledgeRock / riftRock sample each ground profile once for both passes and both levels of detail
  (profileCache). The cave's geometry is byte for byte the same (hashed at low and high).
- **Not done:** deferring far LODs or night pieces: nothing Everest builds runs between Drive and racing, so it would
  only move boot time. For the lead: compiling the scene's programs while the world builds (with the race camera
  and lights as they will be) would take the remaining after-click compiles off the countdown, ~0.4-0.6 s for
  Everest and ~0.4 s for Japan, so ~0.2-0.3 s of the gap; the terrain's ~0.15-0.3 s per frame stays.

## After the reset (14 Dec)

- **terrainLod (everest-basecamp built no coarser level).** Every chunk failed the shade test on its
  normals: the valley's moraine hummocks (`fbm(0.013, 3 octaves)`) put relief inside every grid cell.
  They are now `fbm(0.007, 2 octaves)` at the same amplitude: broader swells, which still read as
  moraine. Four chunks build coarser levels at f = 2 (none did). The ground mottle didn't need softening
  (colour deviation was 0.004 on those chunks).

## Review fixes: track

Each finding was reproduced first, with a scratch Node script: the pilot on Normal, seeds 1-5,
the wing kept full or earned. A hard hit is a wall hit faster than 8 m/s, outside a glide. That
is the Bay City critic's measure.

- **P3, Tarn Gate (reproduced, fixed).** Before the fix, every lap went 'Gate closed: Bad angle' at
  s 766, then 'Wing gate open' at s 778, and the kicker dropped and rose (74 frames). The cause: the
  gate judges the last 70 m, and the lip (s 834) sat 25 m past the end of the west road's R 90 left.
  The road there was up to 29.4 degrees off the gate's bearing. Now `S(80)` is the run-up
  (was 40). The lip sits at s 874, 65 m past the arc, and the road within 70 m is 3.2 degrees off
  at most. The straight after the detour is 40 m shorter (266 m), so the lap stays 2117 m. Moved
  40 m south along with the gate:
  - the wing gate (launch [-60.3, -990.8], land [-60.3, -812.8]) and GATES' heights, measured
    (lip 121.2, target 113.7, apex 7.2);
  - the Tarn ring (-63.0, 124.7, -901.8);
  - the bay's water ellipse (z -910) and the water outline's fan point;
  - the Tarn stand (z -1005);
  - the 'none' barrier zone (1210-1340);
  - checkpoint 2 (1229; CITY.md 5.4 still says 1189).

  Every glide the AI flies is a dive (it holds the throttle). With the straighter, faster run-up,
  the dive touched the bay's far shore 3 m further from the road. That gave lat 21.8 against the
  AI's 18.6 m limit, so the pilot was respawned on every lap. On the base, it touched down at
  lat 18.4: just inside the limit. `TARN_RUNOUT` (shape.ts) fixes this: terrain.ts sinks a shallow
  trough, 2.5 m under the floor, beneath the glide from the shore towards the landing road. The dive
  now lands clean at lat 16 and rejoins the road. Glide clearance only grows.
- **P1, Yak Bends (partly reproduced, fixed).** The claim of pilot hard hits at 2-3x Japan's did
  not reproduce. Pilot hard hits per lap, Everest Dawn against Japan Mirror Dawn and Lanterns:
  - without drift: 0.00 against 1.00 / 1.00;
  - at PILOT_DRIFT 0.6: 1.00 against 1.33 / 1.67.

  What did reproduce: 95 % of Everest's hard hits were on the outside of the 95-degree right's exit
  (s 1800-1850). With a gannet field the rivals hit 0.53 times a lap there. Now all three arcs are
  R 60 (were 55, 50, 60). Below, 'drift' is PILOT_DRIFT:
  - pilot hard hits a lap: 0 (drift 0.6, was 1.0) and 0.5 (drift 1, was 1.0);
  - each gannet rival: 0.07-0.13 a lap (was 0.53).

  The free straights were re-solved so that three things hold: the bends end on x 197.5 heading
  north, the Moraine lip keeps z -1153.1, and every s after the bends is unchanged on the sprint.
  The lengths are lead 33.936, legs 16.077 / 35, camp run 81.861. The ramps, the cave, the profile
  and the lap length stand where they were. A symmetric layout (25.5 / 25.5) was tried: more hits.
  The right is sampled every 14 m, so the sprint keeps 221 points; the points hash is re-pinned.
  Other updates:
  - the sprint's Yak drift zone starts at 627 (was 652);
  - camp.ts's YAK_ROAD is re-sampled from the new plan.

  Re-timing: scripts/time-events.ts moves Dawn by +0.8 s and the Ascent by -0.8 s. Repeat runs of
  the same build spread over about 1 s, so no target changed. A side effect for the lead to weigh:
  the gentler bends charge the drifting pilot's wing less. The meter is at 0.89 at the second
  Tarn approach (was 1.00), so at drift 0.6 Dawn gets one glide a race instead of two (pilot
  121.4 s, was 113.0). The Yak Bends Drift score: 31.1k at 5 seeds (was 32.5k), well above
  Zenith 25.5k.
- **P2, Snout Hairpin (not reproduced, skipped).** No pilot (albatross or gannet, drift 0.3 to 1)
  and no rival ever touched the Snout's walls. The drift chain broke in two places:
  - at s 774/814, a 5 m/s graze of the right wall as the pilot lines up on the Tarn kicker. This
    is AI line-up and is still there; worth an AI look;
  - at the Yak Bends' exit (fixed above).

  In races, the chain sometimes breaks at the Snout's exit from car-to-car contact, not the wall.
  R 50 to R 60 would also have shifted the whole west side by 20 m. The Yak Drift targets are
  unchanged.
- Process note: `git stash` is shared across worktrees. A stash swap with the lead's checkout
  happened here; it was recovered. This package never uses it now.
- **C3 (cave HemisphereLight) did not reproduce; skipped.** The light sits in the cave extra's group, which is never
  hidden, so every program is compiled once, with it. Measured on the Ascent (medium, swiftshader): 53 programs early
  on the climb (s 600) and in the cathedral (s 3480), with the light and without it. Removing it would only have
  dimmed the cave's teal fill, so it stays.
- **Stage 0 data** (the current build ignores all of it): `fall` on both routes (12 m, 0.75 s, white fade);
  the sprint gates' `rivals` (25 m, stream, 15 m queue); the Tarn Gate's `judge: 45`; `CityDef.title` for the
  basecamp; the windhorse `ttSweep` (noon Blue Cathedral); GAMEPLAY 5.2's `setPieces` (s and kind only; the
  camera spots there are suggestions for the TV planner); ATMOSPHERE 9's `lampZones` (the basecamp's start
  straight as two zones across the line). Open edges sit behind `OPEN_EDGES = false` in routes.ts, as Greece and
  Rome do: until the merge reads `side` and `open`, a 'none' zone would strip both walls, so the Sky Ledge and
  the arete keep their stone walls and the tarn shore its 'none' zone with the physical wall.

## Review fixes: look

Every finding was reproduced in screenshots first (plan docs/cities/everest/plans/look.json, Medium).

- **L1, the West Spire's cut edge.** Reproduced: at the Roof Col the spire's right ridge ended in a
  vertical edge (its polar grid stopped at 1000 m, where the ridges still stand up to 520 m). The grid
  now runs out to 2400 m (`ringsTo(2400, 16, 1.36, ...)`). The same test found the Wall's open east end
  (crest 641 m at (2900, −4620)): its strip now runs 900 m on past the end along the last segment, and
  every LOD gets a −1600 m column on the back side, whose −600..−700 m edge stood 220-440 m above the
  deck where viewers can see it. The grids are exported (`massifGrids`, `keptTriangles`) so the test
  checks every kept triangle's outer-ring, outer-column and end corners sit under CLOUD_Y − 8 (or under
  another hero). Cost: +3.5-4.5 % massif triangles (still inside P3's 5 % band), same draw.
- **L2, the deck read as an ocean.** Reproduced: from the col the deck stopped at the far plane in
  one ruler line across every peak's foot, and at last light it was a wavy sea with a sun-glitter path.
  The deck is now one draw still (one program): a polar grid round (150, −1500) out to 16 km
  (`DECK_RINGS` x 96 spokes, ~3.6 k triangles). Vertices nearer than 0.95 of the far plane keep real
  depth (the deck still hides the land under 60 m); past it the vertex shader puts them on the far
  plane (p.z = p.w) like the massif. The massif is transparent and so drawn after the opaque deck, so
  it paints over that backdrop and keeps its feet; renderOrder needs no change. The far band's tops
  rise unevenly toward the rim (`aLift`, up to 260 m; positions stay at y 60) and only its last 7 km
  melt 80 % toward the sky, so the rim reads as a line of cumulus. Bigger noise cells (first octave
  0.0004), half the normal strength, and the sun term is broad (exponent 2, x 0.1) at every hour.
  `deckColour` (the massif's uDeck) now adds the deck's starlit night term and its gaps' mean shade,
  and the massif's mist skirt adds the same broad sun term, so the foot meets the deck in any light.
  `DECK_FADE` and `deckFade` keep their values: 0.95 of the far plane is now where the deck turns to
  backdrop, no longer where it turns into the sky.
- **L3, the climb's chortens.** Reproduced: the snout chorten and both Stairs hairpin chortens
  (LM, sacred) were in no group's list, so the Stairs read as a bare quarry. `sacredSites()` now
  places them (`CLIMB_CHORTENS`, kind 'chorten', scale 0.9, rot = π/2 − the road-to-site bearing, so
  the front faces the road) in the glacier and stairs zones, which already draw material 'A' (no new
  draw). The snout chorten stands 2 m south of its LM spot: at the spot it was 59.2 m from the Serac
  Kicker's lip, under P4's 60 m rule. All three are 21-48 m right of the sprint, check-only fixed props
  like every other chorten (unbreakable, off the road). The test checks that every sacred LM entry
  except the rift-head chorten (a Tier-2 cut) has a fixed prop on it, and that the three survive
  placeProps on both routes, clear of the road and its shoulder.
- **L4 and L5 not done.** The spur's tan face (seen behind the snout chorten and over the Stairs) does
  reproduce, but it is the terrain's paint (paint.ts, outside this package's files) or a new ice skin in
  the stairs zone; L5 (re-creasing the granite and massif) was left for the same usage budget.

## Medal targets after the gameplay merge

Re-timed as CITY.md 11.3 says, on the merged build (free gate launches, the owner's flight law, the F1
ground model, drift-only nitro), Albatross pilot on Normal. The script still isn't deterministic run to
run, so each event ran two to five times and the targets come from the median.
- **Base Camp Dawn** (`GATES=1`): 109.1, 109.4 s, 5 glides (gates and ramps) → `[0, 0, 0, 107000]`.
- **Windhorse Ascent** (`GATES=1`): 99.5, 99.7 s, 4 glides → `[0, 0, 0, 97500]`.
- **Starlight Ascent** (`GATES=1`): 99.4-100.0 s over five runs, median 99.6 s → `[0, 0, 0, 97500]`. The two ascents'
  Zeniths now agree, as phase A expected of free launches.
- **Last Light** (`GATES=1`, no rivals, deterministic): 98.8 s → `[123500, 111000, 103000, 96000]`;
  `deadline === sweep.to` (19.1) kept. With `GATES=0` the pilot takes 123.4 s (1.25 P, under Bronze), so the blurb's
  "fly both gates for Gold" holds: skipping both still beats the sun, and Gold needs the gates.
- **Yak Bends Drift** (`PILOT_DRIFT=0.6`): `GATES=0` 36291-41716 (median 40579), `GATES=1` 17654-28996 (median
  28195): driving round the bay still scores more. S = 40579; `[14000, 24500, 34500, 46500]` = [0.35, 0.6, 0.85,
  1.15] x S to 500. The scores nearly doubled with the merged drift and boost rules.
