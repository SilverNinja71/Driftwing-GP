// Road heights for the sprint (s along the turtle's road, y in metres). Before the Stairs the road
// follows the valley floor (floorY); from the Stairs on it has an explicit, designed profile.
// The Stairs: legs at 12 %, hairpins at 6.5 %; the rock bore and the Blue Cathedral at 8.5 %;
// the Sky Ledge eases down round the rift; the arete climbs 5.4 % to the Roof Col.
export const STAIRS_FROM = 2313;
export const SPRINT_PROFILE: [number, number][] = [
  [2313, 162], [2381, 166.8], [2541, 186], [2596, 189.5], [2766, 209.9], [2821, 213.4], [2990, 233.7],
  [3045, 237.2], [3145, 249.2], [3213, 254], [3253, 257.2], [3323, 263.2], [3609, 287.5], [3659, 291.7],
  [3669, 292], [3800, 290.2], [4041, 288.5], [4065, 288.6], [4278, 300], [4308, 301],
];
export function sprintY(s: number) {
  const k = SPRINT_PROFILE;
  if (s <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (s <= k[i][0]) {
    const [s0, y0] = k[i - 1], [s1, y1] = k[i];
    return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
  }
  return k[k.length - 1][1];
}

/** The sprint's run-off past the finish: it carries on along the arete, bending gently left and
 *  easing down. Shared by the RouteDef and the terrain's road spine, so the shelf follows the road. */
export const RUNOFF_LEGS = [
  { len: 60, curv: -1.0, grade: 0 },
  { len: 120, curv: -1.0, grade: -0.01 },
  { len: 120, curv: -1.0, grade: -0.01 },
];
