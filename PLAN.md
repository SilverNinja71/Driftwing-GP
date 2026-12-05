# Driftwing GP: plan

OpenGame Game Jam #1 entry. Solo. Started 3 December 2026, code freeze 16 December 2026, entries close 18 December 2026 at 11:59 pm PT.

## The hook (one sentence)

**Every race in Driftwing GP chases the sun: light, weather, grip and music sweep from night to dawn or golden hour to dusk while you race, and the drift you build up powers a fold-out wing that glides you across cliff and harbour shortcuts.**

## Pillars

1. **Driving in 15 seconds.** The page opens on a live golden-hour title scene. One click on **Drive** and you're racing. Menus, career and garage come after the first race.
2. **Feels great in 10 seconds.** An arcade-sim car: grippy, readable, with moderate drift angles that hold speed. Speed-sensitive steering tuned for keyboards.
3. **Chasing the Sun.** Each event runs a time-of-day and weather sweep keyed to race progress, so every lap looks and drives differently. Wet roads really are slippier, and the AI brakes earlier in the rain.
4. **The Driftwing.** Drifting charges the wing meter. Charged, a wing gate at a ramp turns green: drive through, the wing deploys, and you glide a fair, capped shortcut. It's the name of the game, so it gets the best effects and sound.
5. **Restart is free.** Enter restarts and R respawns at the last checkpoint, both under 0.5 s with no loading. A 5-second rewind on Backspace.

## Art direction

Reference words: **golden, salt-air, cinematic, warm chrome, wet neon.**

The world is the fictional **Solmara Coast**: Amalfi-style cliffs and pastel harbour towns meeting Pacific Northwest pines and mountains, with a neon city at the far end.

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

### Routes (stretches of one connected region)

| Route | Area | Type | Feature |
|---|---|---|---|
| Corniche Alta | cliffside switchbacks above the sea | sprint | two wing gates over the switchbacks |
| Porto Lume | pastel harbour town and quays | circuit | harbour wing jump over the boats |
| Gull Point | lighthouse headland | circuit | fast sweepers, a wing gate across the cove |
| Greywater Pines | pine forest | sprint | storm rolls in, then clears |
| Halvard Pass | mountain pass | sprint (hillclimb) | hairpins, a drift zone on the Flats and the Rim, an uphill wing gate through the Gap |
| Meridian Neon | city stretch | circuit | night, wet streets, neon |

If time runs short, cut from the bottom of this table, never the polish of the first two.

### Events (career: one season from dawn to midnight)

About 15 events over 5 stops, moving through the region and through the day. Types: **circuit race** (vs AI), **sprint** (vs AI), **drift zone** (score chain with multiplier), **time attack** (vs your ghost), **beat the sunset** (checkpoint run against the light). Medals: Bronze, Silver, Gold and **Zenith** (the top tier, above gold). Championship points 25-18-15-12-10-8-6-4-2-1 against the four rivals.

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
- **Marisol "Mags" Ferro**: three-time Solmara champion. Clean lines, never misses a braking point. Albatross.
- **Nyx Calder**: races after sundown, late on the brakes. Gannet.
- **Dario Venn**: a showman from Porto Lume who would rather slide past you. Cormorant.
- **Celeste Arden**: a rookie test pilot, calm and precise. Shearwater.
- **Hollis Rook**: drives like the road owes him money. Cormorant.
- **Pia Okafor**: a rally kid in a hatchback older than she is. Puffin.

Rivals bring a car from your class when theirs doesn't fit the event.

## Assets and where they come from

| Asset | Source | Fallback in the build today |
|---|---|---|
| Crew chief and rival voice lines (≈200) | ElevenLabs text-to-speech, generated at build time (`npm run gen:voice`) | radio subtitles with a procedural radio crackle |
| Ambient beds (surf, wind, rain, city) | ElevenLabs sound generation (`npm run gen:sfx`) | procedural Web Audio noise beds |
| Music that builds with intensity | ElevenLabs music, or the procedural synth score | procedural 4-layer synthwave score (original) |
| Car bodies, trackside props (lighthouse, boats, café, rocks) | Meshy (`npm run gen:models`), then decimated, LOD'd, materials split, meshopt + KTX2 | hand-built procedural cars and props in code |
| Title and loading art, livery decals, billboard art, road and terrain texture variations, sky references | fal.ai image models (`npm run gen:images`) | procedural canvas textures and a live 3D title scene |
| Engine, tyre, wind, impact sound | procedural Web Audio (AudioWorklet engine synth) | (this is the shipping version) |
| Sky and lighting | procedural sky shader, image-based lighting re-baked from it as the time of day changes | (this is the shipping version) |
| Fonts | Barlow and Barlow Condensed, SIL Open Font License, bundled | system fonts |

No sponsor key is in this cloud environment, so every sponsor asset has a procedural fallback, and the game is complete without them. The generation scripts read keys from environment variables at build time only; nothing calls an AI API at runtime and no key ever enters the build. `SPONSOR_USAGE.md` records what each tool made.

## Technical architecture

- **Stack:** TypeScript, Vite, three.js (WebGL2), pmndrs `postprocessing`. No UI framework: plain DOM overlays. Static build in `dist/` with `index.html` at the root and relative paths.
- **Simulation:** fixed 120 Hz physics step, interpolated rendering. Custom raycast vehicle: 4 suspension rays against the ground function, weight transfer, slip-angle tyre model with a friction circle, handbrake, drift assist that holds speed and caps drift angle, speed-sensitive steering, optional traction and stability control.
- **World:** one terrain function for the whole region; the active route is built in well under a second: spline road ribbon with banking, gravel shoulders, barriers with gaps at wing gates, carved terrain chunks, instanced vegetation and props. Collision against walls is 2D against segments in a spatial hash: remove the velocity into the wall, keep the velocity along it, small speed penalty. Scrape and slide, never bounce.
- **Guards from the last prototype:** a build-failing check that no scenery comes within 4 m of the drivable area or hangs over it; checkpoints count only when crossed inside the road width and below the gate top; Driftwing glide capped in time, height and distance, with landing prediction that retracts the wing early when a landing would be unsafe; generous trigger volumes; save data always loaded and merged before the first write; every timer cancelled on restart; driving input blocked while any menu is open.
- **Lighting:** procedural sky dome (sun, moon, stars, clouds) driving a directional sun with a shadow map that follows the car, hemisphere fill and an environment map re-baked from the sky in tiers. Height fog. Night lights: emissive and bloom, plus streak reflections on wet roads.
- **Materials:** MeshPhysicalMaterial car paint with clearcoat and flake normals, tinted fresnel glass, chrome, emissive light bars; road and terrain shaders injected into the standard material so they keep lighting, shadows and fog; wetness lowers roughness and adds puddles.
- **Post:** AgX tone mapping, bloom, SMAA, per-time-of-day colour grade, radial speed blur, chromatic aberration, vignette, lens rain; depth of field in photo mode.
- **Performance:** Low/Medium/High/Ultra presets picked by a benchmark on the title screen (GPU timer queries when available, frame time otherwise), dynamic resolution to hold 60 fps, instancing, chunked culling, rendering paused in hidden tabs, everything disposed on route change.
- **Audio:** Web Audio with buses (music, effects, voice) into a limiter. Started on the first click. Music ducks under the radio.
- **Save:** localStorage in try/catch, versioned, merged on load (faster times and higher medals win, newer settings win).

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
- **Scope.** Six routes is the target, and the first five in the table are built; five polished routes beat six average ones.
