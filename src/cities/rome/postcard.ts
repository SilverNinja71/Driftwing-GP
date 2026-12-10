// Rome's career postcards (P7, CITY.md 15), drawn in code under the event's sky with no lettering:
// the Fori avenue running up to the arena's arcaded ellipse, broken on one side, umbrella pines and
// the white monument's colonnade beyond (fora); and the long grass hollow of the Circus under the
// Palatine's arches, the great dome on the horizon (circus).

import type { PostcardScene } from '../artTypes';

const TRAVERTINE = [232, 220, 196], OCHRE = [196, 150, 96], BRICK = [168, 104, 72], MARBLE = [244, 239, 230];
const GRASS = [143, 150, 84], STRAW = [179, 168, 101], PINE = [52, 70, 44], LIT = 'rgba(255,190,110,0.85)';

export function postcard(theme: string, s: PostcardScene): void {
  const { g, W, H, horizon, night, haze: hz, land, near, rgb, shade } = s;
  /** a colour in the event's light: toward the haze with distance t, darkened at night */
  const tone = (c: number[], t: number) => shade(shade(c, near, night ? 0.72 : 0.12), hz, t);
  // the city along the horizon: a low broken line of roofs, a step paler than the land
  const roofs = (seed: number) => {
    g.fillStyle = rgb(shade(hz, land, 0.45));
    g.beginPath(); g.moveTo(0, horizon + 2);
    for (let i = 0; i <= 32; i++) g.lineTo((W * i) / 32, horizon - H * (0.02 + 0.025 * Math.abs(Math.sin(i * seed))));
    g.lineTo(W, horizon + 2); g.fill();
  };
  // an umbrella pine: a bare leaning trunk and a flat wide crown
  const pine = (x: number, base: number, h: number, lean: number) => {
    g.fillStyle = rgb(tone(PINE, 0));
    g.fillRect(x + lean * h * 0.5 - 1, base - h * 0.78, 2, h * 0.78);
    g.beginPath(); g.moveTo(x, base); g.lineTo(x + lean * h, base - h * 0.8); g.lineTo(x + lean * h + 2, base - h * 0.8); g.lineTo(x + 2, base); g.fill();
    g.beginPath(); g.ellipse(x + lean * h, base - h * 0.86, h * 0.46, h * 0.13, 0, Math.PI, 0); g.lineTo(x + lean * h + h * 0.4, base - h * 0.8); g.lineTo(x + lean * h - h * 0.4, base - h * 0.8); g.fill();
  };
  /** a row of round-headed openings between x0 and x1 on a band from y (top of the opening) of height h */
  const arcade = (x0: number, x1: number, y: number, h: number, n: number, fill: string, squeeze = 0) => {
    g.fillStyle = fill;
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n, f = squeeze ? Math.sin(u * Math.PI) ** squeeze : 1; // narrower toward the curved ends
      const cx = x0 + (x1 - x0) * (squeeze ? (1 - Math.cos(u * Math.PI)) / 2 : u), w = ((x1 - x0) / n) * 0.56 * f;
      g.beginPath(); g.moveTo(cx - w / 2, y + h); g.lineTo(cx - w / 2, y + w / 2); g.arc(cx, y + w / 2, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, y + h); g.fill();
    }
  };
  if (theme === 'fora') {
    roofs(1.7);
    // the white monument's long colonnade on the left horizon, its bronze groups at either end
    const mx0 = W * 0.04, mx1 = W * 0.3, mtop = horizon - H * 0.14;
    g.fillStyle = rgb(tone(MARBLE, night ? 0.1 : 0.32));
    g.fillRect(mx0, mtop, mx1 - mx0, horizon - mtop);
    g.fillRect(mx0 + W * 0.04, mtop - H * 0.03, mx1 - mx0 - W * 0.08, H * 0.03);
    g.fillStyle = rgb(shade(hz, land, night ? 0.8 : 0.35));
    for (let k = 0; k < 16; k++) g.fillRect(mx0 + W * 0.012 + (k * (mx1 - mx0 - W * 0.024)) / 15.5, mtop + H * 0.012, W * 0.004, H * 0.07);
    g.fillStyle = rgb(tone([96, 84, 64], 0.3));
    for (const x of [mx0 + W * 0.01, mx1 - W * 0.03]) { g.fillRect(x, mtop - H * 0.05, W * 0.02, H * 0.05); }
    // the ground, and the avenue running up to the arena
    g.fillStyle = rgb(near);
    g.fillRect(0, horizon, W, H - horizon);
    g.fillStyle = rgb(tone([84, 82, 80], 0.15));
    g.beginPath(); g.moveTo(W * 0.5, horizon + H * 0.04); g.lineTo(W * 0.56, horizon + H * 0.04); g.lineTo(W * 0.78, H); g.lineTo(W * 0.2, H); g.fill();
    // the arena: a broad ellipse of wall, whole on the left, its outer ring broken away on the right
    const ax0 = W * 0.42, ax1 = W * 0.84, ab = horizon + H * 0.05, at = horizon - H * 0.32, cx = (ax0 + ax1) / 2;
    g.fillStyle = rgb(tone(TRAVERTINE, 0.12));
    g.beginPath(); g.moveTo(ax0, ab);
    g.quadraticCurveTo(ax0, at + H * 0.02, cx - W * 0.04, at);
    g.lineTo(cx + W * 0.06, at); g.lineTo(cx + W * 0.07, at + H * 0.05); // the break: the top storey gone
    g.lineTo(cx + W * 0.11, at + H * 0.06); g.lineTo(cx + W * 0.12, at + H * 0.11);
    g.quadraticCurveTo(ax1 - W * 0.02, at + H * 0.13, ax1, ab);
    g.closePath(); g.fill();
    // the inner ring showing through the break, in shadow
    g.fillStyle = rgb(tone(OCHRE, 0.2));
    g.beginPath(); g.moveTo(cx + W * 0.07, at + H * 0.05); g.lineTo(cx + W * 0.1, at + H * 0.03); g.lineTo(cx + W * 0.13, at + H * 0.08); g.lineTo(cx + W * 0.12, at + H * 0.11); g.lineTo(cx + W * 0.11, at + H * 0.06); g.fill();
    // three storeys of arches, narrowing toward the curved ends; floodlit gold after dark
    const voids = night ? LIT : rgb(tone([70, 58, 46], 0.18));
    const tier = (H * 0.32) / 4;
    arcade(ax0 + W * 0.01, ax1 - W * 0.01, ab - tier * 1.05, tier * 0.95, 13, voids, 0.5);
    arcade(ax0 + W * 0.015, ax1 - W * 0.03, ab - tier * 2.05, tier * 0.85, 13, voids, 0.5);
    arcade(ax0 + W * 0.03, cx + W * 0.06, ab - tier * 3.0, tier * 0.75, 7, voids, 0.5);
    // umbrella pines either side of the avenue
    for (const [x, y, h, l] of [[0.06, 0.98, 0.42, 0.1], [0.16, 0.9, 0.34, -0.08], [0.34, 0.8, 0.26, 0.05], [0.9, 0.95, 0.4, -0.1], [0.97, 0.86, 0.3, 0.06]]) pine(W * x, H * y, H * h, l);
  } else if (theme === 'circus') {
    roofs(2.3);
    // the great dome on the horizon: drum, ribbed dome and lantern, in the haze
    const dx = W * 0.22, dr = W * 0.045, dy = horizon - H * 0.05;
    g.fillStyle = rgb(shade(hz, land, night ? 0.75 : 0.5));
    g.fillRect(dx - dr * 1.05, dy, dr * 2.1, horizon - dy);
    g.beginPath(); g.ellipse(dx, dy, dr, dr * 1.15, 0, Math.PI, 0); g.fill();
    g.fillRect(dx - dr * 0.12, dy - dr * 1.4, dr * 0.24, dr * 0.3);
    g.beginPath(); g.moveTo(dx - dr * 0.05, dy - dr * 1.4); g.lineTo(dx, dy - dr * 1.6); g.lineTo(dx + dr * 0.05, dy - dr * 1.4); g.fill();
    if (night) { g.fillStyle = LIT; g.fillRect(dx - dr * 0.06, dy - dr * 1.33, dr * 0.12, dr * 0.15); }
    // the Palatine on the right: a steep green hill crowned by tall brick arches
    g.fillStyle = rgb(tone([92, 104, 62], 0.1));
    g.beginPath(); g.moveTo(W * 0.5, H); g.lineTo(W * 0.56, horizon - H * 0.06); g.quadraticCurveTo(W * 0.62, horizon - H * 0.16, W * 0.7, horizon - H * 0.18); g.lineTo(W, horizon - H * 0.2); g.lineTo(W, H); g.fill();
    const px0 = W * 0.62, px1 = W * 0.98, ptop = horizon - H * 0.44, pbase = horizon - H * 0.17;
    g.fillStyle = rgb(tone(BRICK, 0.15));
    g.beginPath(); g.moveTo(px0, pbase); g.lineTo(px0, ptop + H * 0.1); g.lineTo(px0 + W * 0.08, ptop + H * 0.04); g.lineTo(px0 + W * 0.2, ptop); g.lineTo(px1 - W * 0.04, ptop + H * 0.06); g.lineTo(px1, ptop + H * 0.03); g.lineTo(px1, pbase); g.fill();
    arcade(px0 + W * 0.01, px1 - W * 0.01, ptop + H * 0.12, pbase - ptop - H * 0.12, 7, night ? LIT : rgb(tone([60, 40, 32], 0.2)));
    // the long grass hollow: the far bank, the sandy floor where the chariots ran, the near bank
    g.fillStyle = rgb(tone(GRASS, 0.25));
    g.beginPath(); g.moveTo(0, horizon - H * 0.01); g.quadraticCurveTo(W * 0.3, horizon - H * 0.03, W * 0.56, horizon + H * 0.02); g.lineTo(W * 0.6, H); g.lineTo(0, H); g.fill();
    g.fillStyle = rgb(tone(STRAW, 0.15));
    g.beginPath(); g.moveTo(0, horizon + H * 0.08); g.quadraticCurveTo(W * 0.35, horizon + H * 0.06, W * 0.58, horizon + H * 0.1); g.lineTo(W * 0.66, H); g.lineTo(0, H); g.fill();
    // the low spine down the middle of the floor
    g.fillStyle = rgb(tone(GRASS, 0.1));
    g.beginPath(); g.moveTo(W * 0.02, horizon + H * 0.15); g.lineTo(W * 0.52, horizon + H * 0.14); g.lineTo(W * 0.55, horizon + H * 0.16); g.lineTo(0, horizon + H * 0.19); g.fill();
    g.fillStyle = rgb(shade(near, [0, 0, 0], 0.1));
    g.beginPath(); g.moveTo(0, H * 0.9); g.quadraticCurveTo(W * 0.4, H * 0.84, W * 0.7, H); g.lineTo(0, H); g.fill();
    for (const [x, y, h, l] of [[0.04, 0.92, 0.36, 0.06], [0.5, 0.66, 0.2, -0.05], [0.58, 0.6, 0.24, 0.04]]) pine(W * x, H * y, H * h, l);
  }
}
