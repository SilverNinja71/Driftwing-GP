# Decisions, P4 nature (trees and ponds)

- **East-bank poplars at x −1,435**, not ATMOSPHERE's −1,452: that line lies inside the canal's walls (−1,494 to
  −1,446). At −1,435 the row also stays inside one column of the scatter's 160 m near cells (x −1,440 to −1,280).
- **Jardines de la Cuesta split by place, not at random:** stone pines west of x −1,200 (the lower slopes), cypresses
  east of it (the upper terraces). A random 65/35 mix put both kinds in every cell and cost about 9 calls at the
  Cuesta (35 max on Medium).
- **Paseo avenue windows are ATMOSPHERE's + 150 m** (s 710–840 and 1,300–1,990): the frozen Paseo starts 150 m
  further north than the prototype's.
- **Rows without E11** are loose lines: avenue planes take every cell 18.1–20.1 m from the centre line in the
  windows (p 1, not CITY's 0.8: with 6.5 m cells and a 2 m band, 0.8 left one tree per 30 m); bank poplars and beach
  pines take p = cell / (window × spacing), one tree per 11 or 12 m on average, and a 14 m window in the far band so
  every row of 14 m cells catches one.
- **Belt and Plaza de España rates tuned to the scatter's grid:** the Alameda belts are 30 m strips that the 14 m grid
  samples about 10 % short, so 180 m² per tree, not 200; the Plaza de España garden keeps 45 trees on what the
  monument's 22 m clearing leaves (175 m² per tree).
- **No trees** within 14 m of either route, in ATMOSPHERE 3.2's no-tree areas, in the city blocks (`plaza` biome) and
  on any landmark over 3 m tall (its `LM` radius plus the tree's).
- **Counts are tested as the scatter's expectation** (each cell's chance summed over the world's grid, with the
  engine's clearance to both routes), not as one random draw: deterministic and within 10 % of ATMOSPHERE 3.2.
- **Ponds** are the engine's `Water` on the union of each pond's ellipses grown 3 % (rays from the middle), so the
  banks hide the edge.
- **Six kinds: `shrub` and `rock` replace `cypress`** (the kit allows six; the shared `scenery-float` test needs rocks
  and shrubs near both roads). `shrub` is a clipped topiary column between two box balls: it stands where the
  cypresses stood (the Cuesta's upper terraces, east of x −1,120, now the split line so the near cells don't mix) and
  in the box verges (16–18 m) of one short avenue stretch per route (Paseo s 710–840, Anillo s 120–420), with a few
  granite guard stones (`rock`). Both sink by slope × radius so their flat bases never hang.
- **Street trees** (shared `scenery` test wants over 1,000 items a route; the Anillo is an urban lap with about 250):
  planes in the old city's open ground (`plaza` biome, off the fabric), one per 650 m², only over 150 m from both
  routes (far cells: the 64-triangle shape, few calls) and east of x −450 (the Avenida and Cuesta views are full).
  Anillo 1,382 items at density 1, Paseo 3,161.
- **Centre lines from the Tracks' own samples** (every 4 m, run-off included; 0.25 m spare for the chords).
- **Fabric:** nothing grows where `fabricOccupied(x, z, r)` says a building or church stands.
- **Verge stretches after the boulevard's trees** (furniture.ts's `avenue-plane` rows over Paseo s 690-834
  keep most of that stretch's box and stones out): the Paseo gets a second verge (s 1,300-1,400) and the
  Anillo's runs s 100-440, so the shared floating test still finds over 20 flat-based items on each route.
