# Driftwing GP: plan

## Direction change (7 December 2026)

Decided with the owner in an interview on 7 December. Where this section disagrees with anything below it, this section wins.

- **A cinematic world tour.** The fictional Solmara Coast routes (Corniche Alta, Gull Point, Porto Lume, Greywater Pines, Halvard Pass) are replaced by up to 10 cities or islands, each with its own unique look and one unforgettable cinematic moment. Build order:
  1. Japan: a shrine, a zen garden and a view of Mount Fuji.
  2. Amazon rainforest: towering trees, driving through them and over rope bridges, crocodiles below, no barriers.
  3. Rome: the Colosseum, tunnels and underpasses, hairpins at a grand piazza.
  4. Everest: a tunnel into a cave with stalagmites.
  5. New York in light rain.
  6. A hilly bay city with a red suspension bridge and steep, narrow streets (no trademarked bridge name).
  7. A Wild West gold-rush town in the desert, with tumbleweeds.
  8. Madrid: skyscrapers, a beach and a huge football stadium (no club name or crest).
  9. Greece: monuments such as the Parthenon.
  10. Venice: canal-side roads with gondolas below.
  Realistically 4 to 6 cities by the code freeze; the rest after the jam.
- **Retired (7 December 2026):** the Solmara Coast and its five routes and 18 events left the game with the first city. Old saves keep their money and cars; their medals, best times, results and ghosts on the coast are cleared. The tables below describe the world tour.
- **Spectacle over realism**, but the current handling stays. Drifting fills a boost bar. Wing gates and ramps launch the wing for free; in the air the player steers and dives. Ramps are believable, plus a few glowing rings in the air.
- **Rivals:** 5 per race. They use boost, ramps and the wing fully.
- **Career:** only 1st place moves you on. Races 1 to 3: rivals rubber-band so a top-3 finish is guaranteed. From race 4: no rubber-banding, clearly harder but fair (no crashing out). After 3 losses on one race, offer a skippable demo of a perfect AI run.
- **Cars** unlock by winning, each with its own strengths and weaknesses, plus paint and decals.
- **Time trial:** always in the balanced starter car.
- **Settings:** steering sensitivity.
- **Sound:** engine and crowd cheers, plus voice lines from the free ElevenLabs plan (generated ahead of time; no key in the build).
- **Prize focus:** Racing & sports.
- **Cut:** takedowns, upgrades, ghosts outside time trial. If time runs short, cut paint and decals, then the demo run, then crowds.

OpenGame Game Jam #1 entry. Solo. Started 3 December 2026, code freeze 16 December 2026, entries close 18 December 2026 at 11:59 pm PT.

## The hook (one sentence)

**Every race in Driftwing GP chases the sun: light, weather, grip and music sweep from night to dawn or golden hour to dusk while you race, and the drift you build up powers a fold-out wing that glides you across shortcuts.**

## Pillars

1. **Driving in 15 seconds.** The page opens on a live golden-hour title scene. One click on **Drive** and you're racing. Menus, career and garage come after the first race.
2. **Feels great in 10 seconds.** An arcade-sim car: grippy, readable, with moderate drift angles that hold speed. Speed-sensitive steering tuned for keyboards.
3. **Chasing the Sun.** Each event runs a time-of-day and weather sweep keyed to race progress, so every lap looks and drives differently. Wet roads really are slippier, and the AI brakes earlier in the rain.
4. **The Driftwing.** Drifting charges the wing meter. Charged, a wing gate at a ramp turns green: drive through, the wing deploys, and you glide a fair, capped shortcut. It's the name of the game, so it gets the best effects and sound.
5. **Restart is free.** Enter restarts and R respawns at the last checkpoint, both under 0.5 s with no loading. A 5-second rewind on Backspace.

## Art direction

Reference words: **golden, cinematic, warm chrome, wet neon, one unforgettable view per city.**

The world is a tour of real places, each built as an original, invented corner of it (no real buildings copied, no trademarks). The first is **Lake Kagami**, Japan: a cedar hill with a shrine and a tunnel of vermilion gates, a koi garden, a lantern-lit lake town and the snow-capped volcano Mount Takane over all of it.

| Time of day | Palette | Notes |
|---|---|---|
| Night | indigo `#0b1030`, sodium amber `#ffb347`, neon magenta `#ff3ea5`, cyan `#2de2e6` | streetlights and neon bloom; wet roads mirror them |
| Dawn | rose `#f7a1a8`, lavender `#9a8fd1`, pale gold `#ffd59e` | low fog in the valleys, long soft shadows |
| Day | azure `#4aa3df`, white haze `#e8f1f8`, sea teal `#1f8a9e` | crisp, high contrast, deep blue sea |
| Golden hour | amber `#ffb35c`, coral `#ff7a59`, shadow blue `#2b3a67` | the money shot: low sun, rim light on the paint |
| Dusk | magenta `#c2477d`, violet `#4b3a7a`, ember `#ff8a3d` | lights switch on, sky burns out |
| Storm | slate `#4a5560`, steel teal `#3e6a70`, wet black `#15191d` | rain, spray, lens drops, then clearing light shafts |

UI: deep ink `#0e1116`, paper `#f4f1ea`, Driftwing amber `#ffb020`, wing cyan `#33e1ff`. Italic condensed type (Barlow Condensed, OFL), motion on every transition.

Cars: original designs named after seabirds. Each suggests a class (a 90s rally hatch, a long-bonnet GT, a mid-engine wedge hypercar) without copying any real car. No real makes, badges or sponsor brands.

## Content

### Routes (each city's own region; src/cities/<city>)

| City | Route | Type | Feature |
|---|---|---|---|
| Lake Kagami (Japan) | Thousand Gates | sprint | the Bamboo Esses drift zone, a tunnel of torii gates that opens onto Mount Takane, a wing gate over the Koi Garden |
| Lake Kagami (Japan) | Mirror Lake | circuit | the lake shore under the volcano, the lantern town, the shrine inlet |
| Amazon, Rome, Everest… | (planned) | | see the build order above |

If time runs short, cut cities from the end of the build order, never the polish of the first.

### Events (career: one championship per city, each from dawn to night)

Lake Kagami's Kagami Cup has 5 events: Golden Gates, Mirror at Dawn, Plum Rain, Diamond Takane (race the sunset into the volcano's crater) and Thousand Lanterns. Types: **circuit race** (vs AI), **sprint** (vs AI), **drift zone** (score chain with multiplier), **time attack** (vs your ghost), **beat the sunset** (checkpoint run against the light). Medals: Bronze, Silver, Gold and **Zenith** (the top tier, above gold). Championship points 25-18-15-12-10-8-6-4-2-1 against the four rivals.

### Cars (6–8 across 4 classes, plus 2–3 joke unlocks)

| Class | Car | Suggests |
|---|---|---|
| D | Puffin | a boxy 90s rally hatch |
| D | Kittiwake | a light open roadster |
| C | Shearwater | a long-bonnet front-engine GT |
| C | Cormorant | a wide muscle coupe |
| B | Gannet | a mid-engine sports car |
| B | Skua | a track special with a big wing |
| A | Albatross | a mid-engine wedge hypercar |
| A | Petrel | an electric hypercar |

Upgrades: engine, tyres, suspension, weight (3 levels each). Tuning: tyre pressure, brake bias, differential lock. All of them change the physics, and the garage shows the effect.

### Characters

- **Tess Marlow**, crew chief: calls corners, gaps and the weather on the radio.
- **Marisol "Mags" Ferro**: three-time world tour champion. Clean lines, never misses a braking point. Albatross.
- **Nyx Calder**: races after sundown, late on the brakes. Gannet.
- **Dario Venn**: a showman from a Mediterranean harbour town who would rather slide past you. Cormorant.
- **Celeste Arden**: a rookie test pilot, calm and precise. Shearwater.
- **Hollis Rook**: drives like the road owes him money. Cormorant.
- **Pia Okafor**: a rally kid in a hatchback older than she is. Puffin.

Rivals bring a car from your class when theirs doesn't fit the event.

## Assets and where they come from

| Asset | Source | Fallback in the build today |
|---|---|---|
| Crew chief and rival voice lines (≈200) | ElevenLabs text-to-speech, generated at build time (`npm run gen:voice`) | radio subtitles with a procedural radio crackle |
| Ambient beds (one per place, plus night, rain, crowd and glide wind) | ElevenLabs sound generation (`npm run gen:sfx`) | procedural Web Audio noise beds |
| Music that builds with intensity | ElevenLabs music, or the procedural synth score | procedural 4-layer synthwave score (original) |
| Hero F1 chassis, winner's trophy & garage turntable | Blender 5.3.0 procedural Python script (`npm run gen:blender` → `public/models/*.glb`) or Meshy (`npm run gen:models`) | synchronous procedural car body & cup built in code |
| Loading art, route postcards, portraits | fal.ai image models (`npm run gen:images`) | postcards and a live 3D title scene drawn in code |
| Engine, tyre, wind, impact sound | procedural Web Audio (AudioWorklet engine synth) | (this is the shipping version) |
| Sky and lighting | procedural sky shader, image-based lighting re-baked from it as the time of day changes | (this is the shipping version) |
| Fonts | Barlow and Barlow Condensed, SIL Open Font License, bundled | system fonts |

No sponsor key is in this cloud environment, so every sponsor asset has a procedural fallback, and the game is complete without them. The generation scripts read keys from environment variables at build time only; nothing calls an AI API at runtime and no key ever enters the build. `SPONSOR_USAGE.md` records what each tool made.

## Technical architecture

- **Stack:** TypeScript, Vite, three.js (WebGL2), pmndrs `postprocessing`. No UI framework: plain DOM overlays. Static build in `dist/` with `index.html` at the root and relative paths.
- **Simulation:** fixed 120 Hz physics step, interpolated rendering. Custom raycast vehicle: 4 suspension rays against the ground function, weight transfer, slip-angle tyre model with a friction circle, handbrake, drift assist that holds speed and caps drift angle, speed-sensitive steering, optional traction and stability control.
- **World:** one terrain function per city (src/cities/<city>/land.ts); the active route is built in well under a second: spline road ribbon with banking, gravel shoulders, barriers with gaps at wing gates, carved terrain chunks, instanced vegetation and props. Collision against walls is 2D against segments in a spatial hash: remove the velocity into the wall, keep the velocity along it, small speed penalty. Scrape and slide, never bounce.
- **Guards from the last prototype:** a build-failing check that no scenery comes within 4 m of the drivable area or hangs over it; checkpoints count only when crossed inside the road width and below the gate top; Driftwing glide capped in time, height and distance, with landing prediction that retracts the wing early when a landing would be unsafe; generous trigger volumes; save data always loaded and merged before the first write; every timer cancelled on restart; driving input blocked while any menu is open.
- **Lighting:** procedural sky dome (sun, moon, stars, clouds) driving a directional sun with a shadow map that follows the car, hemisphere fill and an environment map re-baked from the sky in tiers. Height fog. Night lights: emissive and bloom, plus streak reflections on wet roads.
- **Materials:** MeshPhysicalMaterial car paint with clearcoat and flake normals, tinted fresnel glass, chrome, emissive light bars; road and terrain shaders injected into the standard material so they keep lighting, shadows and fog; wetness lowers roughness and adds puddles.
- **Post:** ACES filmic tone mapping, bloom (with NaN/Infinity input guard), SMAA, per-time-of-day colour grade, radial speed blur, chromatic aberration, vignette, lens rain; depth of field and `9:16` vertical framing in photo mode.
- **Performance:** Low/Medium/High/Ultra presets picked by a benchmark on the title screen (GPU timer queries when available, frame time otherwise), dynamic resolution to hold 60 fps, instancing, chunked culling, rendering paused in hidden tabs, everything disposed on route change.
- **Audio:** Web Audio with buses (music, effects, voice) into a limiter. Started on the first click. Music ducks under the radio.
- **Save:** localStorage in try/catch, versioned, merged on load (faster times and higher medals win, newer settings win), with JSON backup export/import in Settings.

## Milestones

| Date | Milestone |
|---|---|
| 3 Dec | Plan, empty repo scaffold, renderer, sky and time of day, terrain, first route, procedural car, physics, camera |
| 4–7 Dec | **Vertical slice**: Corniche Alta, one car, full handling, time-of-day sweep, post-processing, engine audio, title → driving in under 15 s. Must look and feel incredible before anything else is added |
| 8–10 Dec | AI rivals, skill chains, Driftwing gates and glide, rewind, ghosts, replay, photo mode |
| 11–13 Dec | All routes, all cars, career, garage, upgrades and tuning, voice lines generated, sponsor assets baked in |
| 14–15 Dec | Polish and performance: tune presets on integrated graphics, profile every route, cut anything that drops frames on Medium |
| 16 Dec | Code freeze. Submission checklist, store page, screenshots and trailer |
| 17–18 Dec | Buffer for review and resubmission |

After each milestone: unit tests, the scenery-clearance check, a Playwright run with the network blocked (first frame, a scripted driver finishing a race, frame rate per preset, no console errors), and a scan of the build for keys.

## Risks (honest)

- **Sponsor tracks need keys.** None are in this environment. The scripts are written; the content is generated when keys are supplied.
- **"Almost Forza" from procedural assets** depends on lighting, materials and post doing the heavy lifting. If Meshy cars don't hold up on the turntable, the procedural cars ship.
- **Frame rate can only be measured for real on a real laptop.** The cloud's headless browser renders on the CPU, so its numbers check for errors and relative cost, not 60 fps. Test on an Intel Iris or M1 laptop before the freeze.
- **Scope.** Ten cities is the dream and 4 to 6 the target; a few polished cities beat ten average ones.
