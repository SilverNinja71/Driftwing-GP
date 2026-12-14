# P3 decisions: D6 Cuesta and D7 Río

- **Rail bridges' fascias are not D7's:** CITY.md 7 gives the x 0 bridge to D1 (built in `towers.ts`) and the x −280
  bridge to D3; `rio.ts` builds none.
- **Arch springings** all at the promenade's level (y 7): the land arch needs it (6.59 m over the road edge) and the
  same springing keeps every arch's 8 m rise under the 17 m deck; at the east end the slope buries the arches' feet.
- **The land arch's west post** (x −1,449.75, faces −1,448…−1,451.5) stands 2 m inside the canal's east wall, as 7.9's
  numbers put it; its footing goes to the bed. `puentePiers()` marks it and pier −1,480.25 as wet. P1's `puente-arch`
  check entry carries no `water` flag for it.
- **Canal walls and coping count as terrain** in the clearance test (a vertex within 0.3 m of the land within 2 m
  either side): the coping is flush with the promenade (CITY.md 7 D7) and the face drops below the road.
- **East wall railing** stops at z 350, 25 m north of the open edge: the road leaving the River Bend closes on the
  wall and its corridor edge would come within 4 m of a railing by z 365.
- **Pasarela abutments** 2.8 × 4.4 m (inside the r 3 check) so the east one stops short of the wall's 1.5 m slope cell.
- **Massing (Tier 1):** Jardines (walls, 12 flights where the road allows, 3 basins, 2 pergolas), Palacio del Ocaso,
  Pasarela, teleférico. Full recipe: Basílica, beach, canal walls, Puente. Loungers are folded sheets (8 tris).
- **Glow pieces are dark by day** (globes, lanterns, kiosk sun): the look core's glow material has no day colour.
- **Basílica faces north** (to the palace); the rose window has no night glow (atlas C has no rose cell).
- The Jardines' basins have no jets (effects' module); a stone finial stands in each.
