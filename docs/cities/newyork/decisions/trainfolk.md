# trainfolk (P6's El train, P7's crowds)

## The El train (art/train.ts, audit/p6train.ts)
- "The middle car" is the middle of the four-car train (the joint between cars 2 and 3); every z in the steering is that point. Cars are 15 m bodies 15.6 m apart, centres at -23.4, -7.8, 7.8, 23.4.
- The steering is `TrainSteer` (pure, no three.js, no allocation per step); it keeps the camera's last 64 positions in a ring and takes its velocity from the newest sample at least 0.5 s old.
- Speed is chosen each frame by bisection: the cruise speed u (6-30 m/s) that, eased to at 3 m/s² and then held, brings the middle to z 0 in t = (cam.x + 640)/|vx|. Re-solved every frame; it holds the 8 m with braking 60 -> 35 m/s where a plain "need + lead" rule missed by 17-24 m.
- Pace window is 20-90.5 m/s: the smoothed speed of a camera at exactly 90 m/s rounds a hair over 90.
- Two additions to 10.4's capsule, both needed to pass its own test: (1) before the capsule, over the Granite Bridge (x -220 ... 700, |z| <= 30, y > 15, same pace and heading rules), the train is also timed, so the one allowed jump happens while the El is still more than 900 m away or out of frame instead of never; (2) once timed, the steering holds on over the glide (x -520 ... -650) until the camera crosses the El; without it the train went back to cruising for the last 120 m and missed by 24 m when braking.
- A jump needs both the current and the wanted spot out of the frustum (within 900 m), so the train never pops in either.
- At the loop's south end (z 1,150) it brakes to a stop at 3 m/s² and waits there while seen; it restarts at z -1,700 only when neither end is in view.
- Loop phase at load: due at z 0 at 80 s after load on the sprint, 76 s on the circuit (countdown plus the Leap at race pace); the bridge-side timing corrects whatever that guess misses.
- One draw: the train uses the shared city material (window band as a glow strip, stainless body, dark roof, green ends, black trucks); 296 triangles. The third-rail flash ('#b8d8ff', always lit) is in the same geometry at the end of the buffer and shown by the draw range for 80 ms every 3-8 s, so it costs no draw. Shadow cast only on High and Ultra.
- No second (northbound) train: Tier 2 per P6's cuts.
- The audit drives 30/60/90 m/s from x 900 with the train started anywhere on its loop, 60 -> 35 m/s braking at 12 m/s² from x -430 (halfway between the capsule's entry and the El), a start at x 100 / 400 with the train already in view, and a 30 fps run: all within 0.7 m, no frame in view moves more than speed x dt + 0.1 m.

## Crowds (art/crowds.ts, audit/p7.ts)
- One InstancedMesh of camera-facing (about y) two-triangle quads, a patched MeshLambertMaterial (scene lights and fog for free), not cast into shadows. Medium: 780 people on the sprint, 660 on the circuit (about 1.6 k triangles); Low 391 / 330; High and Ultra 1,171 / 990.
- The atlas is a 512 x 128 mask (red coat, green skin, blue canopy, black trousers/hair/pole), 5 poses + an umbrella cell; per-person coat, skin and umbrella colours are instance attributes. No text.
- Umbrellas: 60 % of people carry the flag; the shader shows the umbrella (and the holding pose) only while uNyRain > 0.05.
- Poses: stand (sway), cheer (arms up and down with a hop), wave (two frames), clap; the market group mostly stands.
- The ferry group's quads go through NY_BOB with pivot (303, 0, -215) and phase 0.37 (FERRY_BOB in crowds.ts). **Request to the boats agent (P5): use exactly this pivot and phase for the ferry so its crowd rides the deck.**
- Ground: a group's own y where places.ts gives one; else `track.terrainHeight`, except under a raised deck (road more than 4 m over the land: the market under the Brooklyn arches), where it stands on the land.
- Grandstand groups (start, finish-n, finish-s) sit on rows: 1.1 m apart, first seat top 1.65 m up, each row 1.1 m higher, rising away from the road (lm/blocks.ts' scaffold stand). **Request to whoever draws the grandstands (P2, 8.3): keep that row pitch and height so the people sit on the seats.**
- Nobody stands on a race corridor (half-width + shoulder + 0.5) within 6 m of the road's height; P7's audit checks every person against both routes.
