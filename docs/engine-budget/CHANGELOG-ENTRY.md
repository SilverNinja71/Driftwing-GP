### Engine: a lighter frame, same picture

- Trees, shrubs and rocks are drawn as a few batched meshes where the browser supports multi-draw
  (WEBGL_multi_draw), with each tree culled against the view: on Medium, Japan's scenery takes 8
  draw calls at the start instead of 110. Every tree keeps its shape, colour and level of detail;
  where multi-draw is missing, the old per-cell meshes draw as before.
- The terrain leaves out the pieces off screen and draws far pieces coarser only where the
  difference stays under half a pixel; the ground next to the road, gorge walls and shorelines
  keep their full detail.
- Road barriers, rail posts and bridge pillars cast their shadows through short shadow-only
  copies, so the shadow map draws only the stretch near the car instead of the whole route.
- New tool: `scripts/frame-breakdown.mjs` shows where a frame's draw calls and triangles go, by
  pass (view, shadow map, post effects) and by part of the scene.
