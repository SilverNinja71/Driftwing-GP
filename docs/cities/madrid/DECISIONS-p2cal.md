# Decisions, La Caldera (D2)

- **Files:** `art/caldera.ts` (the builder and the camera staging) and `art/caldera/frame.ts` (pure frame maths the
  builder and the test share). Test: `tests/cities/madrid-p2cal.test.ts`.
- **Plaza level** is the terrain sampled 6 % outside the façade (LANDMARKS' `plazaAt`): 52.58 at the north portal,
  51.49 at the south (CITY.md rounds to 52.4 / 51.4). The lintel is that plus 11.2.
- **Soffit depth 3.6 m** as CITY.md 6.2 says (the prototype's 4.4 left the inner edge 5.58 m over the line at apex 12).
- **Piers:** every inward offset near a portal (plinth, glass, fins, skin) keeps the façade point's x (`ellIn`), so the
  pier faces stay a plane at ±20.6 m from the portal's centre; blades beside an opening hang from above it.
- **Roof inner edge** at |x| = 40 (`40/|sin θ|`, skipped where that is within 6 m of the façade), as the prototype;
  CITY.md's `max(...)` reads as a typo (it would leave 6 m roofs).
- **Nothing is draped on the terrain** under the line between the portals (the slot's floor is the terrain's own ramp),
  so rule 6 holds with no exemption. The prototype's flush LED ribbon across each portal's floor became the LED outline
  across the lintel (LANDMARKS: "a flush LED ribbon crosses each lintel").
- **Rule-test readings:** rule 3's "pier" is any end-wall vertex (within 7 m of the façade) higher than plaza + 1 and
  below the opening's top; vertices of the arch over the opening (its r 3 corners too) must lie on or above the
  opening's edge. Rule 4's 2 m floor is checked in the façade's plane (inside it the ground falls into the bowl).
  The lines tested: each route's real gate line (`Track`) at its own apex, at 8.3 and at 12.
- **LED day floor:** `uLedDay` is shared with other districts' screens, so La Caldera leaves it at 0.55 and drives
  `uGateLive` with the wake instead: by day the ribbon and outline glow at 0.55 × 3, and 0.88 × 3 while awake.
- **Floods:** `uFloodFloor` eases to 1 when `atm.cloudCover > 0.8` (the storm-light rule), else 0.
- **Pitch and seats glow at night** through the stone class (flat stone faces carry its 0.22 uplight), since `PITCH`
  and `SEATS` have no emissive term; the pitch's stripes are two tinted greens.
- **Tifo:** the Kit's UVs start at world multiples of the tile, so one centred image is impossible on a stand
  crossing x = 0; the tifo is a pattern of four wing-over-sun panels (2 × 2.2 H wide), held up on 5 rows of leaning
  cards, kept 0.3 m under the slot's cap.
- **TV blockers:** 22 stand circles (r 12, on the ellipse 12 m in, skipping |x| < 36) and one r 4 circle beside each
  pier (its edge on the opening's edge).
- **Upside-down wall textures (for P2-core):** on walls the Kit writes `v = height above the piece's base`, and the
  shader reads `v` down from the canvas top, so every wall cell (crowd strips, storeys, the tifo) draws upside down.
  The fix belongs in `core.ts`/`materials.ts` (e.g. `v = -(y - y0)`, or `1 - fract` in `SAMPLE`); La Caldera follows
  the Kit's convention and turns right side up with it.
- **Modern look (the lead's steer, so it never reads like Rome's arena):** brushed-steel fins with every 7th copper
  as the only copper accent, a steel rim tube, pale board-marked concrete for the plinth (no brick), cool glass,
  an off-white membrane roof (stucco-class flat speckle) on white steel ribs, graphite roof edges and jambs, steel
  soffits, one-colour slate-teal seats, a dark-green run-off instead of the ochre albero, and four floodlight masts
  (steel, 20 m over the roof ends at ±53° from the axis, lamp banks aimed at the centre spot, flood-class glow).
- **Apex 12:** the gate now has `minApex` 12 and `CALDERA_LINE.apex` is 12; the slot follows the line, so the
  stadium is only valid for apex ≥ 12 lines (8.3 is no longer tested).
- **Wall textures:** `materials.ts` now samples `1 - fract(mG.y)`, so wall cells are upright; nothing to change here.
