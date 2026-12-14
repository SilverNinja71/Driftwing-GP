# P4 props: decisions

- All furniture is laid out once against BOTH routes (furniture.ts builds the other route's Track), so the same set
  stands whatever route is loaded and every piece clears both corridors and both glide bands. `furnitureWants` is empty.
- Post footprints are r 0.1 (the post itself). With the placer's 4.5 m drop rule, a 0.6 m footprint at the 8.2 rule's
  edge + 4.6 m would be dropped; the Báculo's 0.6 m bracket overhangs and keeps 4.0 m, as 8.2 says. Posts sit at
  edge + 4.62 (float margin); glide clearance needs 13.2 m from the line in practice (placer: 8.6 + 4.5 + r).
- 8.2's "every post at edge + 4.6" is read as: road-lining posts on that line; the plaza rings (Diosa r 28 / r 64,
  globe r 20) further out, never nearer. Of the Diosa's outer 10, 6 fit (the rest hit roads or landmarks).
- Crowds are fixed props: clusters of 10 (`crowd`) or 5 (`crowd-5`), rows of 10 on tribuna tiers (`crowd-row`), and
  the Puente deck's 30 as one `crowd-deck` with an `arch` (posts 20 m either side of the run-off, y = deck 17) so
  check-world holds it to the arch rule. The Diosa island band sits at r 29.2 (r 30.5 left 3.9 m to the corridor).
- Tribunas are three 10 x 8 x 6 m modules each (a single 30 m footprint circle would not clear the corridor).
- Bollards: iron bollards line the Glorieta and Diosa kerbs on the 8.2 rule; Balizas between the promenade lanterns.
- Churches: art/blocks.ts draws them; furniture.ts emits them as check-only `church` props (r 22, h 48.6) from `fabricLayout()` and buildProps skips them. Furniture keeps out of `fabricOccupied`. no Low-preset crowd culling beyond 150 m (needs a per-frame camera).
- Draws: 8 instanced meshes (baculo, villa, small posts, lanterns, furniture, kiosks/metro/shelters, tribunas, crowd
  + pennant flags); shadows only from the Báculos and tribunas.
- **The Paseo's boulevard** (grid to La Caldera, after the lead's review): plane trees as fixed props
  (`avenue-plane`), not scenery rows, so the rows are exact (level pairs every 12 m, 14 m on the tower plazas) and cost one instanced
  draw (plus one shadow caster) whatever their number; drawn with the scenery's own plane (LOD0) and its
  swaying material. Trunks at 24 m on the tower plazas (behind the pennants and the start's stands), 18.6 m
  south of them (the crowns 4.5 m and more off both corridors); scale 0.9-1.0 keeps them under 10 m, so the
  12.6 m glide rule holds. No trees beside either ramp's flight (10 m spare): R1's s 255-375 and the
  Anillo's z -1531 to -1411 over the rail cutting, nor in the Glorieta's no-tree circle. The road has no
  median, so no median row. The scatter's own avenue planes (s 710-840) stay; the props' footprints keep
  them out of the new rows. A bench under every other gap, two more kiosks, two fountains (a granite basin,
  pedestal and bowl as `basin` props; 14 jets in fx.ts's merged jets, from Medium up) at (+-44, -1738).
