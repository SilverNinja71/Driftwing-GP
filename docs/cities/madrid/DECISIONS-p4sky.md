# Decisions: P4 sky (horizon ring and effects)

- Ring: transparent pass at renderOrder -8 (depth test on, depth write off) instead of the opaque pass, so its
  crest edge is anti-aliased (alpha from the strip, sharpened with fwidth); nearer terrain still hides it by depth.
- Strip: a DataTexture painted in code (no canvas), 4096 x 256 (2048 x 128 on Low): alpha land, R snow, G shade,
  B Sierra mask; rows run linearly in tan(angle) so the vertical mapping is exact. Each column top is the highest
  crest over its two quads + 2.5 deg (the Sierra's peaks never clip between vertices).
- Day/dusk/night mix by the sun's height: dusk eases in from 8 deg up to the horizon, night from 6 to 14 deg below.
- Sierra without E3: rock #46506a at 0.42 and snow (#eef2fa lit by the sun, alpenglow #ffb4a0 near sunset, moonlit
  #2a3150 at night) at 0.5-0.62 against the fog, so it reads beyond the 0.25 land mix; snow on the top quarter, lower
  down irregular gullies; ends ease over 9.5 deg into the land crest.
- Jets: Diosa's 4 m plume 9 m west of the centre (a central plume would sit inside the goddess); the Jinetes' 6 jets
  in a line 24 m west of the monument (its pool "in front", riders heading west); Columna's 4 at (±10, -550 ± 30)
  on the lid. Water is unlit #eaf6ff scaled by daylight; at night lit from the nozzles (beach/Glorieta teal, curtain
  teal/amber alternating, Diosa/Jinetes/Columna gold per ATMOSPHERE 9.8). Premultiplied blend, alpha 0.55, 30 % additive.
- Night billboards read lamp heads from `furnitureFixed(track)` kinds `lamp-villa` (3 heads at 5.2 m), `lamp-baculo`
  (8.8 m, 0.6 m along the post's front, +z turned by rot) and `lamp-baliza` (cap 0.95 m). Lamps placed as wants
  would not get heads. Beacons on the 8 towers (steady half-height light on those over 150 m); 18 Puente globes.
  Teleférico pylon lights skipped (no pylon heights in places.ts).
