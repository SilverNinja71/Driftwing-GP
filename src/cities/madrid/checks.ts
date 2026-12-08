// The landmarks' check-only props (CITY.md 6.5 and 7.9): exact footprints that scripts/check-world.ts
// holds to the rules (arches, underGlide, water), that keep searched props off the landmarks and give
// the TV planner its bands. The district meshes draw the landmarks, so Madrid's buildProps draws
// nothing for a kind in CHECK_KINDS. Generated from places.ts. Pure TS.

import type { FixedProp } from '../types';
import { CALDERA, CALDERA_LINE, CALDERA_LINE_CIRCUIT, GEMELAS, LM, PUENTE, PROMENADE, TELEFERICO, UNDERPASS, calderaRim, lineAt, type Place } from './places';
import { madridHeight } from './land';

/** Footprint radius and height (m) of each check kind at scale 1 (entries give their own when they differ). */
export const CHECK_SIZES: Record<string, { radius: number; height: number }> = {
  'caldera-arch': { radius: 24.6, height: 18 },
  'caldera-wall': { radius: 5, height: 48 },
  'caldera-slot': { radius: 9, height: 0.2 },
  tower: { radius: 31, height: 240 },
  gemelas: { radius: 26, height: 150 },
  'gemelas-bridge': { radius: 78, height: 49 },
  globo: { radius: 8, height: 24 },
  'columna-lid': { radius: 18.5, height: 48.2 },
  diosa: { radius: 18, height: 9 },
  telegrafo: { radius: 64, height: 70 },
  puerta: { radius: 21, height: 20 },
  ave: { radius: 34, height: 45 },
  'jinetes-monument': { radius: 12, height: 22 },
  'torre-plaza': { radius: 25, height: 140 },
  arcos: { radius: 36, height: 115 },
  templo: { radius: 25, height: 10 },
  ocaso: { radius: 99, height: 48 },
  basilica: { radius: 65, height: 72 },
  'puente-pier': { radius: 6, height: 17 },
  'puente-arch': { radius: 18.5, height: 10 },
  'pasarela-end': { radius: 3, height: 10 },
  'teleferico-station': { radius: 10, height: 15 },
  'teleferico-pylon': { radius: 3, height: 50 },
  'alameda-pavilion': { radius: 22, height: 14 },
};

/** Every check-only kind: buildProps draws nothing for these. */
export const CHECK_KINDS: ReadonlySet<string> = new Set(Object.keys(CHECK_SIZES));

/** Plan distance from (x, z) to a flight line's segment. */
function lineGap(x: number, z: number, l: { start: [number, number, number]; target: [number, number, number] }) {
  const ax = l.start[0], az = l.start[2], dx = l.target[0] - ax, dz = l.target[2] - az;
  const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * f, z - az - dz * f);
}

/** La Caldera's entries (CITY.md 6.5). */
export function calderaChecks(): FixedProp[] {
  const out: FixedProp[] = [];
  const C = CALDERA;
  // the two portals as arches over the flight line, at the soffits' centres
  out.push({ kind: 'caldera-arch', x: C.north.x, z: C.north.z + C.north.soffit / 2, y: C.plazaN, rot: 0, arch: { half: 22.6, clear: C.north.clear, post: 2 } });
  out.push({ kind: 'caldera-arch', x: C.south.x, z: C.south.z - C.south.soffit / 2, y: C.plazaS, rot: 0, arch: { half: 22.6, clear: C.south.clear, post: 2 } });
  // the walls: r 5 circles on the ellipse 5 m inside the façade, every 12 deg, clear of both lines
  for (let k = 0; k < 30; k++) {
    const a = (k * 12 * Math.PI) / 180;
    const x = C.x + (C.ax - 5) * Math.cos(a), z = C.z + (C.az - 5) * Math.sin(a);
    if (Math.min(lineGap(x, z, CALDERA_LINE), lineGap(x, z, CALDERA_LINE_CIRCUIT)) - 5 < 28.6) continue;
    const plaza = z < C.z ? C.plazaN : C.plazaS;
    out.push({ kind: 'caldera-wall', x, z, y: plaza, rot: 0, radius: 5, height: calderaRim(x) });
  }
  // the vomitorio slots under the line in each end tier, their tops at the slot floor
  for (const z of [-963, -837]) {
    const p = lineAt(z);
    out.push({ kind: 'caldera-slot', x: p.x, z, y: p.y - C.slot.under - 0.2, rot: 0, radius: 9, height: 0.2, underGlide: true });
  }
  return out;
}

const at = (kind: string, p: Place, extra: Partial<FixedProp> = {}): FixedProp => ({ kind, x: p.x, z: p.z, rot: p.rot, radius: p.r, height: p.h, ...extra });

/** The other landmarks' entries (CITY.md 7.9). */
export function landmarkChecks(): FixedProp[] {
  const out: FixedProp[] = [];
  for (const t of [LM.lumbre, LM.abanico, LM.celosia, LM.gnomon]) out.push(at('tower', t));
  out.push(at('gemelas', LM.gemelasW), at('gemelas', LM.gemelasE));
  out.push({ kind: 'gemelas-bridge', x: 0, z: GEMELAS.z, y: GEMELAS.road, rot: 0, radius: GEMELAS.x + 26, height: GEMELAS.bridge.under - GEMELAS.road + GEMELAS.bridge.height, arch: { half: 52, clear: 42, post: 26 } });
  out.push(at('globo', LM.globo));
  for (const z of [-590, -550, -510]) {
    out.push({ kind: 'columna-lid', x: UNDERPASS.x, z, y: UNDERPASS.floorY, rot: 0, radius: 18.5, height: 48.2, arch: { half: 17, clear: UNDERPASS.lid.clear, post: 1.5 } });
  }
  out.push(at('diosa', LM.diosa, { water: true }));
  out.push(at('telegrafo', LM.telegrafo), at('puerta', LM.puerta), at('ave', LM.ave));
  out.push(at('jinetes-monument', LM.jinetes), at('torre-plaza', LM.torrePlaza), at('arcos', LM.arcos), at('templo', LM.templo));
  out.push(at('ocaso', LM.ocaso), at('basilica', LM.basilica));
  for (const x of PUENTE.piers) {
    const g = Math.min(madridHeight(x - 6, PUENTE.z), madridHeight(x + 6, PUENTE.z), madridHeight(x, PUENTE.z));
    out.push({ kind: 'puente-pier', x, z: PUENTE.z, rot: 0, radius: 6, height: PUENTE.deckY - g, ...(g < 0.5 ? { water: true } : {}) });
  }
  const A = PROMENADE.landArch;
  out.push({ kind: 'puente-arch', x: A.x, z: A.z, y: 7.0, rot: 0, radius: 18.5, height: 10, arch: { half: 16.75, clear: 6.59, post: 1.75 } });
  out.push({ kind: 'pasarela-end', x: -1443, z: 200, rot: 0, radius: 3, height: 10 });
  out.push({ kind: 'pasarela-end', x: -1507, z: 200, rot: 0, radius: 3, height: 10 });
  for (const [x, z] of [TELEFERICO.from, TELEFERICO.to]) out.push({ kind: 'teleferico-station', x, z, rot: 0, radius: 10, height: 15 });
  for (const [x, z] of TELEFERICO.pylons) out.push({ kind: 'teleferico-pylon', x, z, rot: 0, radius: 3, height: 50 });
  out.push(at('alameda-pavilion', LM.alamedaPavilion));
  return out;
}

/** Every check-only prop (the same whatever route is loaded: the landmarks exist on both). */
export function checkProps(): FixedProp[] {
  return [...calderaChecks(), ...landmarkChecks()];
}
