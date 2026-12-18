# The formula-car body (public/models/f1_chassis.glb)

Every car in the game wears this body: "2026 Formula 1 Car" by Abu Saif (Sketchfab), CC BY 4.0
(credited in CREDITS.md and the in-game credits). These scripts turn the download into the game's
shell. Each step is a plain script; the browser steps run in Playwright's Chromium against a local
static server (any `python3 -m http.server` in this folder, with `three` linked from node_modules).

1. `node 1-weld-and-list.mjs <download.glb> <work>`: welds the mesh and writes every triangle for step 2.
2. `2-visibility.html` (run `window.run(300)`, save `counts.bin`): renders the car from 300 directions
   with an id per triangle and counts which triangles any camera sees.
3. `node 3-cull-and-simplify.mjs <work> out.glb 0.00025 -1` (with `LOCK=1`): drops the parts no camera
   ever sees and simplifies the rest with meshoptimizer, seams locked (2.17M -> 183k triangles).
4. `node dequantize.mjs`, then `node 4-game-weight.mjs base.glb lo_0.002.glb 0.002` (about 47k).
5. `shell.html` (with `bake.js`, `livery.js`): puts the car in the shell's frame (axles at z = +-1.5,
   ground at y = 0), removes the wheels, tyres and brakes (the game draws its own, which spin and
   steer), widens it 10% to meet the game's wheel track, merges parts into the slots the game
   recolours per car (F1_Paint, F1_Carbon, F1_Chrome, F1_Visor, F1_BrakeLight) and projects the
   livery decals: F1_DecalWhite (lettering and wing mark) and F1_DecalAccent (stripes, tinted with
   each car's accent). `window.exportGLB()` gives the GLB; the wheel track and size ride in its extras.
6. `node 6-compress.mjs raw.glb public/models/f1_chassis.glb`: quantises it (1.46 MB).
7. `LOCK=0 node 7-shadow-proxy-and-lod.mjs public/models/f1_chassis.glb out.glb 2500 0.2 0.006`: adds
   `F1_ShadowProxy` (about 2K triangles that only the sun's shadow camera draws, in place of the body's
   37K) and the distant-car copies `F1_Paint_LOD`, `F1_Carbon_LOD` and `F1_Chrome_LOD` (about 9K in
   all), which `blenderShell.ts` swaps in beyond `SHELL_LOD_DISTANCE` (55 m). 1.68 MB.
