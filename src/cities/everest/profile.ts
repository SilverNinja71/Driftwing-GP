// Road heights for the sprint (s along the turtle's road, y in metres). Before the Stairs the road
// follows the valley floor (floorY); from the Stairs on it has an explicit, designed profile.
// CITY.md 5.1 re-profile: legs, transitions, bore and cathedral at 9.57 %, hairpins at 9.1 %, the climb starting at s 2290 (the per-city test caps grade at 10 %);
// the Sky Ledge eases down round the rift; the arete climbs 5.4 % to the Roof Col.
export const STAIRS_FROM = 2290;
export const SPRINT_PROFILE: [number, number][] = [
  [2290, 161.6], [2381, 170.3], [2541, 185.6], [2596, 190.6], [2766, 206.8], [2821, 211.8], [2990, 228.0],
  [3045, 232.9], [3145, 242.5], [3213, 249.0], [3253, 252.8], [3323, 259.5], [3609, 286.9], [3659, 291.7],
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
