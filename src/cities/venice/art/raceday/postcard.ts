// The career card's land for Venice's routes (CITY.md §13.7), drawn in code under the event's sky:
// the Bacino seen from San Giorgio (canals: the circuit), and the city across the lagoon from the
// causeway (causeway: the sprint). Silhouettes in the scene's land colours shaded toward its haze;
// a gold glint on the globe and the spire at the golden hours; lit windows and lamps after dark.
// No lettering. Any other theme draws nothing.

import type { PostcardScene } from '../../../artTypes';

/** Warm lamp and window light after dark. */
export const POSTCARD_LIT = 'rgba(255,196,120,0.85)';
/** The gilding's glint at the golden hours. */
export const POSTCARD_GLINT = 'rgba(255,214,120,0.95)';

/** A golden hour: a low sun warms the haze well above its blue. */
const golden = (s: PostcardScene) => !s.night && s.haze[0] - s.haze[2] > 30;

/** A bell tower: shaft, belfry, a pyramid spire; returns the spire's tip. */
function campanile(s: PostcardScene, x: number, base: number, w: number, h: number): [number, number] {
  const { g } = s;
  const shaft = h * 0.62, bel = h * 0.14;
  g.fillRect(x - w / 2, base - shaft, w, shaft);
  g.fillRect(x - w * 0.6, base - shaft - bel, w * 1.2, bel); // the belfry, a little proud
  g.fillRect(x - w * 0.5, base - shaft - bel * 1.25, w, bel * 0.25); // the attic
  const top = base - h;
  g.beginPath();
  g.moveTo(x - w * 0.5, base - shaft - bel * 1.25); g.lineTo(x, top); g.lineTo(x + w * 0.5, base - shaft - bel * 1.25);
  g.fill();
  return [x, top];
}

/** A dome on a drum, with a lantern. */
function dome(s: PostcardScene, x: number, base: number, r: number, drum: number) {
  const { g } = s;
  g.fillRect(x - r * 0.82, base - drum, r * 1.64, drum);
  g.beginPath(); g.ellipse(x, base - drum, r * 0.82, r * 0.95, 0, Math.PI, 0); g.fill();
  g.fillRect(x - r * 0.08, base - drum - r * 1.25, r * 0.16, r * 0.35);
}

/** Small warm windows in rows over a block. */
function windows(s: PostcardScene, x0: number, x1: number, y0: number, y1: number, rows: number, step: number, seed: number) {
  const { g } = s;
  g.fillStyle = POSTCARD_LIT;
  for (let r = 0; r < rows; r++) {
    const y = y0 + ((y1 - y0) * (r + 0.5)) / rows;
    for (let x = x0 + step / 2, i = 0; x < x1; x += step, i++) {
      if (Math.sin(i * 12.9 + r * 78.2 + seed) > 0.15) g.fillRect(x - 0.7, y - 1, 1.4, 2);
    }
  }
}

/** Lamps along a quay line, each with its streak on the water. */
function lamps(s: PostcardScene, x0: number, x1: number, y: number, n: number) {
  const { g, H } = s;
  g.fillStyle = POSTCARD_LIT;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    g.beginPath(); g.arc(x, y, 1.4, 0, Math.PI * 2); g.fill();
    g.fillRect(x - 0.5, y + 3, 1, H * 0.06);
  }
}

function glint(s: PostcardScene, x: number, y: number, r: number) {
  const { g } = s;
  g.fillStyle = POSTCARD_GLINT;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

/** The Bacino from San Giorgio: the Molo low across the card, the columns, the Palazzo dei Rombi,
 *  the Campanile d'Oro with the Basilica's domes behind, Bonaccia's dome and the Torre del Globo. */
function canals(s: PostcardScene) {
  const { g, W, H, horizon, night, haze, land, near, rgb, shade } = s;
  const quay = horizon + H * 0.02;
  const far = shade(land, haze, 0.45), mid = shade(land, haze, 0.25), front = shade(near, haze, 0.15);
  // the far roofline of the city behind
  g.fillStyle = rgb(far);
  g.beginPath(); g.moveTo(0, quay);
  for (let i = 0; i <= 20; i++) g.lineTo((W * i) / 20, quay - H * (0.06 + 0.025 * Math.abs(Math.sin(i * 2.3))));
  g.lineTo(W, quay); g.fill();
  // the Basilica's domes behind the Campanile
  for (const [x, r] of [[0.47, 0.03], [0.51, 0.036], [0.55, 0.03]]) dome(s, W * x, quay - H * 0.12, W * r, H * 0.03);
  // Bonaccia's dome and the Torre del Globo at the Punta, to the left
  g.fillStyle = rgb(mid);
  dome(s, W * 0.12, quay - H * 0.06, W * 0.055, H * 0.08);
  g.fillRect(W * 0.04, quay - H * 0.1, W * 0.14, H * 0.1);
  g.fillRect(W * 0.205, quay - H * 0.17, W * 0.014, H * 0.17); // the tower
  const globe: [number, number] = [W * 0.212, quay - H * 0.19];
  g.beginPath(); g.arc(globe[0], globe[1], W * 0.009, 0, Math.PI * 2); g.fill();
  g.fillRect(W * 0.18, quay - H * 0.045, W * 0.06, H * 0.045); // the customs house's low block
  // the Campanile d'Oro, left of centre, over the Libreria
  g.fillStyle = rgb(front);
  const spire = campanile(s, W * 0.4, quay, W * 0.03, H * 0.56);
  g.fillRect(W * 0.3, quay - H * 0.12, W * 0.2, H * 0.12); // the Libreria
  // the two columns, each with its small figure
  for (const x of [0.53, 0.585]) {
    g.fillRect(W * x - 1.2, quay - H * 0.22, 2.4, H * 0.22);
    g.fillRect(W * x - 2.5, quay - H * 0.235, 5, H * 0.015);
    g.beginPath(); g.ellipse(W * x, quay - H * 0.25, 2.2, H * 0.016, 0, 0, Math.PI * 2); g.fill();
  }
  // the Palazzo dei Rombi's long block, its arcade dark at the foot
  g.fillRect(W * 0.61, quay - H * 0.15, W * 0.27, H * 0.15);
  g.fillStyle = rgb(shade(front, [0, 0, 0], 0.35));
  for (let i = 0; i < 14; i++) g.fillRect(W * (0.615 + i * 0.019), quay - H * 0.045, W * 0.011, H * 0.04);
  // the prisons and the Riva beyond
  g.fillStyle = rgb(mid);
  g.fillRect(W * 0.89, quay - H * 0.1, W * 0.11, H * 0.1);
  // the Molo's quay line low across the card
  g.fillStyle = rgb(shade(near, [236, 230, 216], 0.25));
  g.fillRect(W * 0.02, quay, W * 0.98, Math.max(2, H * 0.02));
  if (golden(s)) {
    glint(s, globe[0], globe[1], W * 0.006);
    glint(s, spire[0], spire[1] + H * 0.02, W * 0.004);
  }
  if (night) {
    windows(s, W * 0.61, W * 0.88, quay - H * 0.14, quay - H * 0.06, 2, W * 0.019, 1);
    windows(s, W * 0.3, W * 0.5, quay - H * 0.11, quay - H * 0.04, 2, W * 0.014, 2);
    lamps(s, W * 0.25, W * 0.98, quay - 2, 12);
  }
}

/** The city across the lagoon from the causeway: the arcade's low arches running in from the left,
 *  the long roofline with the Campanile d'Oro and five campanili, the Isola del Faro's lighthouse. */
function causeway(s: PostcardScene) {
  const { g, W, H, horizon, night, haze, land, near, water, rgb, shade } = s;
  const far = shade(land, haze, 0.5), mid = shade(land, haze, 0.3), front = shade(near, haze, 0.1);
  // the long low roofline of the city
  g.fillStyle = rgb(far);
  g.beginPath(); g.moveTo(W * 0.28, horizon + 1);
  for (let i = 0; i <= 24; i++) g.lineTo(W * (0.28 + (0.62 * i) / 24), horizon - H * (0.03 + 0.015 * Math.abs(Math.sin(i * 1.7))));
  g.lineTo(W * 0.9, horizon + 1); g.fill();
  // five campanili and the Campanile d'Oro
  for (const [x, h] of [[0.34, 0.14], [0.43, 0.17], [0.7, 0.15], [0.77, 0.12], [0.84, 0.16]]) campanile(s, W * x, horizon, W * 0.009, H * h);
  g.fillStyle = rgb(mid);
  const spire = campanile(s, W * 0.6, horizon, W * 0.014, H * 0.3);
  dome(s, W * 0.65, horizon - H * 0.03, W * 0.02, H * 0.02);
  // the Isola del Faro's lighthouse on the right
  g.fillStyle = rgb(front);
  g.beginPath(); g.ellipse(W * 0.93, horizon + H * 0.02, W * 0.06, H * 0.025, 0, Math.PI, 0); g.fill();
  const lx = W * 0.93, lb = horizon + H * 0.005, lh = H * 0.24;
  g.beginPath(); g.moveTo(lx - W * 0.011, lb); g.lineTo(lx - W * 0.007, lb - lh); g.lineTo(lx + W * 0.007, lb - lh); g.lineTo(lx + W * 0.011, lb); g.fill();
  g.fillRect(lx - W * 0.01, lb - lh - H * 0.05, W * 0.02, H * 0.05);
  g.beginPath(); g.moveTo(lx - W * 0.012, lb - lh - H * 0.05); g.lineTo(lx, lb - lh - H * 0.08); g.lineTo(lx + W * 0.012, lb - lh - H * 0.05); g.fill();
  // the causeway's arcade, from the left edge into the card, its arches getting smaller
  const vx = W * 0.5, vy = horizon + 2, x0 = 0, deck0 = horizon + H * 0.26, foot0 = H;
  g.fillStyle = rgb(front);
  g.beginPath();
  g.moveTo(x0, deck0 - H * 0.05); g.lineTo(vx, vy - 1); g.lineTo(vx, vy + 1); g.lineTo(x0, foot0); g.fill();
  g.fillStyle = rgb(shade(water, haze, 0.1));
  for (let k = 0; k < 12; k++) {
    // arches spaced evenly in depth, so they shrink towards the vanishing point
    const t0 = 1 - 1 / (1 + k * 0.45), t1 = 1 - 1 / (1 + (k + 0.7) * 0.45);
    const xa = x0 + (vx - x0) * t0, xb = x0 + (vx - x0) * t1;
    const deckA = deck0 + (vy - deck0) * t0, deckB = deck0 + (vy - deck0) * t1;
    const footA = foot0 + (vy - foot0) * t0, footB = foot0 + (vy - foot0) * t1;
    const springA = deckA + (footA - deckA) * 0.35, springB = deckB + (footB - deckB) * 0.35;
    g.beginPath();
    g.moveTo(xa, footA); g.lineTo(xa, springA);
    g.quadraticCurveTo((xa + xb) / 2, Math.min(springA, springB) - (footA - deckA) * 0.18, xb, springB);
    g.lineTo(xb, footB); g.fill();
  }
  if (golden(s)) glint(s, spire[0], spire[1] + H * 0.015, W * 0.004);
  if (night) {
    windows(s, W * 0.3, W * 0.88, horizon - H * 0.03, horizon - H * 0.005, 1, W * 0.012, 3);
    g.fillStyle = POSTCARD_LIT;
    g.beginPath(); g.arc(lx, lb - lh - H * 0.025, 2.2, 0, Math.PI * 2); g.fill(); // the lighthouse's lamp
    for (let k = 1; k < 8; k++) {
      const t = 1 - 1 / (1 + k * 0.6);
      g.beginPath(); g.arc(x0 + (vx - x0) * t, deck0 - H * 0.05 + (vy - deck0 + H * 0.05) * t - 3, 1.4 * (1 - t) + 0.6, 0, Math.PI * 2); g.fill();
    }
  }
}

/** A route's land on its postcard, over the sky and the water (by the route's theme). */
export function postcard(theme: string, scene: PostcardScene): void {
  if (theme === 'canals') canals(scene);
  else if (theme === 'causeway') causeway(scene);
}
