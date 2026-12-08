### Engine: a lighter frame, the same picture up close

- Trees, shrubs and rocks are drawn tree by tree in every city: each kind is one instanced mesh
  holding just the trees in view, each tree at its own level of detail, refilled half the kinds per
  frame. On Medium, Japan's trees take 16 draws at the start instead of 110, and 205k triangles
  instead of 387k. `?scenery=cells` (the old way) or `?scenery=batched` (multi-draw batches) in the
  address draws them another way, to compare; the frame-rate box names the way in use.
- The terrain leaves out the pieces off screen and draws far pieces coarser only where the
  difference stays under half a pixel; the ground next to the road, gorge walls and shorelines
  keep their full detail.
- Road barriers, rail posts and bridge pillars cast their shadows through short shadow-only
  copies, so the shadow map draws only the stretch near the car instead of the whole route.
- New tool: `scripts/frame-breakdown.mjs` shows where a frame's draw calls and triangles go, by
  pass (view, shadow map, post effects) and by part of the scene.
