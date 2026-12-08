// Rome's landmarks and their footprints (m), for clearance checks and the map. h is the height
// above the ground they stand on. Overhead ones (bridges, aqueducts) span the road: the check
// measures the headroom under them instead of their distance from the corridor.
import { colosseumCentre, COLOSSEUM, U, L } from './romeRoutes';

export interface Landmark {
  name: string;
  kind: 'ellipse' | 'rect' | 'circle';
  x: number; z: number;
  rx?: number; rz?: number; r?: number; rot?: number;
  h: number;
  overhead?: { underside: number };
  spot?: boolean;
}

const uRot = Math.atan2(U[1], U[0]);
const at = (s: number, o: number) => { const p = L(s, o); return { x: p.x, z: p.z }; };
const c = colosseumCentre();

export const LANDMARKS: Landmark[] = [
  // ---- Piazza Venezia
  { name: 'Vittoriano', kind: 'rect', x: 0, z: 162, rx: 68, rz: 66, h: 70 },
  { name: 'PV fountain', kind: 'circle', x: 0, z: 0, r: 13, h: 5, spot: true },
  { name: 'Palazzo Venezia', kind: 'rect', x: -150, z: -16, rx: 32, rz: 72, h: 26 },
  { name: 'Twin palazzo (east side)', kind: 'rect', x: 132, z: -42, rx: 28, rz: 40, h: 24 },
  { name: "Trajan's Column", kind: 'circle', x: 150, z: 30, r: 3, h: 38 },
  { name: "Trajan's Markets", kind: 'rect', x: 222, z: -8, rx: 55, rz: 20, rot: -0.35, h: 28 },
  // ---- Via dei Fori Imperiali and the Colosseum
  { name: 'Basilica of Maxentius', kind: 'rect', ...at(335, 78), rx: 50, rz: 32, rot: uRot, h: 35 },
  { name: 'Temple of Venus and Rome', kind: 'rect', ...at(432, 96), rx: 66, rz: 30, rot: uRot, h: 18 },
  { name: 'Colosseum', kind: 'ellipse', x: c.x, z: c.z, rx: COLOSSEUM.a, rz: COLOSSEUM.b, rot: uRot, h: COLOSSEUM.h },
  { name: 'Arch of Constantine', kind: 'rect', x: 438, z: 494, rx: 13, rz: 4, rot: 0.57, h: 21, spot: true },
  { name: 'Meta Sudans', kind: 'circle', x: 462, z: 468, r: 9, h: 4 },
  { name: 'Ludus Magnus (gladiator school)', kind: 'ellipse', ...at(745, 105), rx: 40, rz: 27, rot: uRot, h: 3 },
  { name: 'Baths of Trajan exedra', kind: 'rect', ...at(600, -150), rx: 30, rz: 12, rot: uRot, h: 20 },
  // ---- Via di San Gregorio, Porta Capena, the Circus Maximus
  // the Arcus Neroniani: Nero's branch of the Aqua Claudia, marching from the Celian to the Palatine;
  // one wide arch (26 m, 17.5 m clear) carries it over Via di San Gregorio, and R1's glide threads it
  { name: 'Arcus Neroniani (aqueduct)', kind: 'rect', x: 440, z: 660, rx: 150, rz: 3.5, rot: -0.18, h: 30, overhead: { underside: 32 }, spot: true },
  { name: 'Palatine palace (substructures)', kind: 'rect', x: 255, z: 694, rx: 105, rz: 22, rot: 0.53, h: 32 },
  { name: 'Circus obelisk', kind: 'circle', x: 186 - 0.471 * 16, z: 760 + 0.882 * 16, r: 3, h: 32, spot: true },
  { name: 'Circus spina', kind: 'rect', x: 186 - 0.471 * 16, z: 760 + 0.882 * 16, rx: 170, rz: 5, rot: 0.49, h: 2 },
  { name: 'Baths of Caracalla', kind: 'rect', x: 640, z: 1230, rx: 110, rz: 80, rot: 0.5, h: 38 },
  // ---- Forum Boarium and the Tiber
  { name: 'Temple of Hercules Victor', kind: 'circle', x: -92, z: 592, r: 8, h: 18, spot: true },
  { name: 'Temple of Portunus', kind: 'rect', x: -110, z: 560, rx: 6, rz: 12, rot: 0.1, h: 15 },
  { name: 'Santa Maria in Cosmedin', kind: 'rect', x: -40, z: 676, rx: 12, rz: 22, rot: 0.3, h: 34 },
  // the river, upstream to downstream: Ponte Fabricio (62 BC) from the island over the east quay,
  // Ponte Cestio from the island to Trastevere, the broken Ponte Rotto, then Ponte Palatino, whose
  // east end meets the road at the top of the ramp down to the quay
  // Ponte Fabricio, at the island's north end: two river arches from the island (x -253) to its east
  // abutment on the quay's edge (x -197); the abutment carries on east over the quay to the embankment,
  // and the quay road ducks through it in a flat-soffit underpass 25 m wide (walls 12.5 m either side
  // of the road's centre line), soffit at y 13.3
  { name: 'Ponte Fabricio', kind: 'rect', x: -203, z: 380, rx: 50, rz: 6, h: 15, overhead: { underside: 13.3 }, spot: true },
  { name: 'Ponte Cestio', kind: 'rect', x: -317, z: 448, rx: 22, rz: 5, h: 12 },
  { name: 'Ponte Rotto (lone arch)', kind: 'rect', x: -222, z: 560, rx: 14, rz: 7, rot: 0.25, h: 15 },
  { name: 'Ponte Palatino', kind: 'rect', x: -230, z: 624, rx: 46, rz: 8, h: 16, spot: true },
  { name: 'Theatre of Marcellus', kind: 'ellipse', x: -95, z: 345, rx: 58, rz: 42, rot: 0.3, h: 32, spot: true },
  { name: 'Portico of Octavia', kind: 'rect', x: -175, z: 240, rx: 14, rz: 6, h: 14 },
  // ---- the Capitoline
  { name: 'Santa Maria in Aracoeli', kind: 'rect', x: -52, z: 178, rx: 22, rz: 40, h: 25 },
  { name: 'Campidoglio (Palazzo Senatorio)', kind: 'rect', x: -10, z: 240, rx: 40, rz: 14, h: 30 },
  // ---- the horizon
  { name: "St Peter's dome", kind: 'circle', x: -1760, z: -560, r: 22, h: 136 },
  { name: "Castel Sant'Angelo", kind: 'circle', x: -930, z: -470, r: 32, h: 48 },
  { name: 'Pyramid of Cestius', kind: 'rect', x: -150, z: 1480, rx: 15, rz: 15, h: 36 },
  { name: 'San Giovanni in Laterano', kind: 'rect', x: 1260, z: 860, rx: 70, rz: 40, h: 45 },
];

/** Signed distance from (x, z) to a landmark's footprint (negative inside). */
export function footprintDist(lm: Landmark, x: number, z: number): number {
  const dx = x - lm.x, dz = z - lm.z;
  const rot = lm.rot ?? 0, cs = Math.cos(rot), sn = Math.sin(rot);
  const u = dx * cs + dz * sn, v = -dx * sn + dz * cs;
  if (lm.kind === 'circle') return Math.hypot(dx, dz) - (lm.r ?? 1);
  if (lm.kind === 'rect') {
    const qx = Math.abs(u) - (lm.rx ?? 1), qz = Math.abs(v) - (lm.rz ?? 1);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
  }
  // ellipse: distance along the ray from the centre (exact enough for clearance)
  const rx = lm.rx ?? 1, rz = lm.rz ?? 1;
  const r = Math.hypot(u / rx, v / rz);
  const d = Math.hypot(u, v);
  if (r < 1e-9) return -Math.min(rx, rz);
  return d - d / r;
}
