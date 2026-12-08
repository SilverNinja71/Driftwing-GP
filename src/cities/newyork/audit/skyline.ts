// The far skyline's checks (CITY.md 8.5, P5 acceptance 4): empty = fine. Never imported by game code.

import { buildSkyline, skylinePlan, roadClearance, SKYLINE_CLEAR, RIVETER, LIGHTHOUSE } from '../art/skyline';
import { PLACES } from '../places';

/** The skyline's triangle cap (CITY.md 12). */
export const SKYLINE_MAX_TRIANGLES = 25000;

export function audit(): string[] {
  const out: string[] = [];
  const { geo } = buildSkyline();
  const pos = geo.getAttribute('position');
  const tris = pos.count / 3;
  if (tris > SKYLINE_MAX_TRIANGLES) out.push(`skyline has ${tris} triangles (cap ${SKYLINE_MAX_TRIANGLES})`);

  // nothing within 1.2 km of either race road's corridor; the Riveter Bridge stands where LANDMARKS 4
  // fixes it (z -1,650, about 1.16 km off Ropewalk Street) and is held to 1.1 km
  let worst = Infinity, worstAt = '';
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const riveter = Math.abs(z - RIVETER.z) < 60 && Math.abs(x) < RIVETER.anchorX + 40;
    const need = riveter ? 1100 : SKYLINE_CLEAR;
    const c = roadClearance(x, z);
    if (c < need && c < worst) { worst = c; worstAt = `(${x.toFixed(0)}, ${z.toFixed(0)})`; }
  }
  if (worst < Infinity) out.push(`skyline vertex ${worst.toFixed(0)} m from a race corridor at ${worstAt}`);

  // the plan's own footprints, corner by corner
  const plan = skylinePlan();
  for (const t of [...plan.towers, ...plan.blocks]) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = roadClearance(t.x + (sx * t.w) / 2, t.z + (sz * t.d) / 2);
      if (c < SKYLINE_CLEAR) { out.push(`skyline footprint at (${t.x.toFixed(0)}, ${t.z.toFixed(0)}) is ${c.toFixed(0)} m from a corridor`); break; }
    }
  }
  if (plan.towers.length < 100) out.push(`only ${plan.towers.length} skyline towers`);

  // the lighthouse at (-900, 3200), as PLACES has it
  const lh = PLACES.find((p) => p.id === 'lighthouse');
  if (!lh || lh.x !== -900 || lh.z !== 3200) out.push('PLACES lighthouse is not at (-900, 3200)');
  if (LIGHTHOUSE.x !== -900 || LIGHTHOUSE.z !== 3200) out.push(`lighthouse at (${LIGHTHOUSE.x}, ${LIGHTHOUSE.z})`);
  let lhTop = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (Math.hypot(pos.getX(i) - -900, pos.getZ(i) - 3200) < 6) lhTop = Math.max(lhTop, pos.getY(i));
  }
  if (lhTop < LIGHTHOUSE.fortTop + LIGHTHOUSE.tower) out.push(`no lighthouse tower at (-900, 3200) (top ${lhTop.toFixed(1)})`);
  geo.dispose();
  return out;
}
