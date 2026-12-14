// Helionisos' postcards, drawn in code under the event's sky (no lettering): the caldera's dark
// cliffs with the white village along the rim, a blue dome, the windmills and the cape's temple
// over the sea (the Helios Run, theme 'cliff'), and the Rock crowned by its temple over the town's
// white cubes, the theatre's arc at its foot (the Akropolis Ring, theme 'city'). Lit windows,
// lamps and a floodlit temple after dark.

import type { PostcardScene } from '../../artTypes';

export function postcard(theme: string, s: PostcardScene): void {
  const { g, W, H, horizon, night, haze, water, land, near, rgb, shade } = s;
  const WHITE = night ? [150, 156, 176] : [246, 243, 236];
  const BLUE = night ? [30, 52, 96] : [38, 92, 170];
  const LIT = [255, 196, 122];
  let seed = theme === 'city' ? 11 : 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // a far island on the horizon, and the sun's path on the sea
  g.fillStyle = rgb(shade(haze, land, 0.35));
  g.beginPath();
  g.moveTo(W * 0.02, horizon);
  g.quadraticCurveTo(W * 0.12, horizon - H * 0.035, W * 0.24, horizon);
  g.fill();
  g.fillStyle = rgb(shade(water, [255, 236, 200], night ? 0.05 : 0.18), 0.6);
  for (let k = 0; k < 9; k++) {
    const y = horizon + 3 + k * k * H * 0.004, w = W * (0.02 + k * 0.006);
    g.fillRect(W * 0.6 - w / 2 + (rnd() - 0.5) * W * 0.01, y, w, 1.5);
  }

  /** A white cube house with a dark door/window, lit after dark. */
  const house = (x: number, base: number, w: number, h: number, t: number) => {
    g.fillStyle = rgb(shade(WHITE, haze, t));
    g.fillRect(x, base - h, w, h);
    g.fillStyle = night && rnd() < 0.55 ? rgb(LIT) : rgb(shade(night ? [40, 44, 60] : [70, 90, 120], haze, t));
    g.fillRect(x + w * 0.35, base - h * 0.6, w * 0.28, h * 0.32);
  };
  /** A small dome on a drum. */
  const dome = (x: number, base: number, r: number, t: number) => {
    g.fillStyle = rgb(shade(WHITE, haze, t));
    g.fillRect(x - r, base - r * 1.2, r * 2, r * 1.2);
    g.fillStyle = rgb(shade(BLUE, haze, t));
    g.beginPath(); g.arc(x, base - r * 1.2, r, Math.PI, 0); g.fill();
    g.fillRect(x - r * 0.06, base - r * 2.5, r * 0.12, r * 0.4);
  };
  /** A temple front: steps, columns, a pediment. */
  const temple = (x: number, base: number, w: number, h: number, cols: number, col: number[]) => {
    g.fillStyle = rgb(col);
    g.fillRect(x - w / 2, base - h * 0.08, w, h * 0.08); // the steps
    const cw = w / (cols * 2 - 1);
    for (let k = 0; k < cols; k++) g.fillRect(x - w / 2 + k * 2 * cw, base - h * 0.78, cw * 0.82, h * 0.72);
    g.fillRect(x - w / 2, base - h * 0.88, w, h * 0.11); // the entablature
    g.beginPath(); g.moveTo(x - w / 2, base - h * 0.88); g.lineTo(x, base - h); g.lineTo(x + w / 2, base - h * 0.88); g.fill();
  };

  if (theme === 'city') {
    // the Rock: a flat-topped limestone mesa over the town, its temple on top
    const rock = night ? [86, 80, 84] : [196, 180, 150];
    g.fillStyle = rgb(shade(rock, haze, 0.25));
    g.beginPath();
    g.moveTo(W * 0.18, horizon + H * 0.05);
    g.quadraticCurveTo(W * 0.24, horizon - H * 0.2, W * 0.34, horizon - H * 0.24);
    g.lineTo(W * 0.66, horizon - H * 0.255);
    g.quadraticCurveTo(W * 0.78, horizon - H * 0.2, W * 0.86, horizon + H * 0.05);
    g.fill();
    const top = horizon - H * 0.25;
    if (night) {
      // the floodlit temple: a warm wash rising from its foot
      const wash = g.createRadialGradient(W * 0.5, top, 2, W * 0.5, top, W * 0.14);
      wash.addColorStop(0, 'rgba(255,214,150,0.55)');
      wash.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = wash;
      g.fillRect(W * 0.3, top - H * 0.25, W * 0.4, H * 0.3);
    }
    temple(W * 0.5, top, W * 0.2, H * 0.17, 8, night ? [255, 222, 170] : shade([238, 228, 210], haze, 0.15));
    temple(W * 0.37, top + H * 0.01, W * 0.06, H * 0.09, 4, night ? [230, 196, 150] : shade([232, 222, 204], haze, 0.2));
    // the town: tiers of white cubes on the slopes below, with the odd dome
    for (let row = 0; row < 3; row++) {
      const base = horizon + H * (0.07 + row * 0.07), t = 0.25 - row * 0.1;
      for (let x = -W * 0.02; x < W * 1.02;) {
        const w = W * (0.025 + rnd() * 0.03), h = H * (0.05 + rnd() * 0.05);
        house(x, base, w, h, t);
        x += w + W * (0.002 + rnd() * 0.012);
      }
      dome(W * (0.15 + row * 0.33), base - H * 0.045, H * 0.03, t);
    }
    // the theatre's stone arc at the Rock's foot
    g.strokeStyle = rgb(shade(night ? [120, 110, 100] : [214, 200, 172], near, 0.15));
    g.lineWidth = Math.max(1, H * 0.006);
    for (let k = 0; k < 6; k++) {
      g.beginPath(); g.ellipse(W * 0.5, H * 0.99, W * (0.1 + k * 0.025), H * (0.06 + k * 0.018), 0, Math.PI, Math.PI * 2); g.stroke();
    }
    g.fillStyle = rgb(near);
    g.fillRect(0, H * 0.985, W, H * 0.02);
  } else {
    // the caldera: banded dark cliffs on the left rising to the rim, the village white along it
    const cliff = night ? [44, 34, 34] : [122, 62, 44];
    const bands = [[216, 204, 178], [123, 116, 108], [176, 138, 82], cliff];
    const rim = (x: number) => horizon - H * (0.26 - 0.18 * (x / W) ** 1.6);
    bands.forEach((c, b) => {
      g.fillStyle = rgb(shade(night ? shade(c, [20, 22, 40], 0.7) : c, haze, 0.2));
      g.beginPath();
      g.moveTo(0, H);
      for (let k = 0; k <= 20; k++) {
        const x = (W * 0.72 * k) / 20;
        g.lineTo(x, rim(x) + b * H * 0.035 + (b ? H * 0.006 * Math.sin(k * 1.7 + b) : 0));
      }
      g.lineTo(W * 0.72, horizon + H * 0.02);
      g.lineTo(W * 0.72, H);
      g.fill();
    });
    // the village along the rim, a blue dome and a bell tower among it
    for (let x = W * 0.02; x < W * 0.62;) {
      const w = W * (0.018 + rnd() * 0.022), h = H * (0.035 + rnd() * 0.04);
      house(x, rim(x + w / 2) + H * 0.012, w, h, 0.1);
      x += w + W * (0.001 + rnd() * 0.008);
    }
    dome(W * 0.28, rim(W * 0.28) - H * 0.02, H * 0.035, 0.08);
    g.fillStyle = rgb(shade(WHITE, haze, 0.08));
    g.fillRect(W * 0.4, rim(W * 0.4) - H * 0.12, W * 0.016, H * 0.13);
    g.beginPath(); g.arc(W * 0.408, rim(W * 0.4) - H * 0.12, W * 0.009, Math.PI, 0); g.fill();
    // windmills on the high ground to the far left: round towers, conical caps, four sails
    for (const [x, sc] of [[0.06, 1], [0.12, 0.85]] as const) {
      const bx = W * x, by = rim(bx) + H * 0.01, h = H * 0.11 * sc;
      g.fillStyle = rgb(shade(WHITE, haze, 0.1));
      g.fillRect(bx - h * 0.18, by - h, h * 0.36, h);
      g.fillStyle = rgb(shade([90, 70, 52], haze, 0.1));
      g.beginPath(); g.moveTo(bx - h * 0.22, by - h); g.lineTo(bx, by - h * 1.25); g.lineTo(bx + h * 0.22, by - h); g.fill();
      g.strokeStyle = rgb(shade([70, 60, 52], haze, 0.1));
      g.lineWidth = Math.max(1, h * 0.03);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.4;
        g.beginPath(); g.moveTo(bx, by - h * 0.95); g.lineTo(bx + Math.cos(a) * h * 0.55, by - h * 0.95 + Math.sin(a) * h * 0.55); g.stroke();
      }
    }
    // the cape on the right: a low headland, the temple on it, the lighthouse at its tip
    g.fillStyle = rgb(shade(land, haze, 0.2));
    g.beginPath();
    g.moveTo(W * 0.7, horizon + H * 0.02);
    g.quadraticCurveTo(W * 0.78, horizon - H * 0.07, W * 0.9, horizon - H * 0.065);
    g.lineTo(W * 0.97, horizon - H * 0.03); g.lineTo(W, horizon + H * 0.01); g.lineTo(W, horizon + H * 0.02);
    g.fill();
    temple(W * 0.84, horizon - H * 0.065, W * 0.07, H * 0.075, 6, night ? [255, 214, 160] : shade([236, 226, 206], haze, 0.3));
    g.fillStyle = rgb(shade(WHITE, haze, 0.3));
    g.fillRect(W * 0.955, horizon - H * 0.09, W * 0.008, H * 0.06);
    if (night) {
      const lh = g.createRadialGradient(W * 0.959, horizon - H * 0.09, 1, W * 0.959, horizon - H * 0.09, H * 0.06);
      lh.addColorStop(0, 'rgba(255,244,224,0.9)');
      lh.addColorStop(1, 'rgba(255,244,224,0)');
      g.fillStyle = lh;
      g.fillRect(W * 0.9, horizon - H * 0.16, W * 0.1, H * 0.14);
    }
    // the near shore: black sand and a harbour wall with a moored boat
    g.fillStyle = rgb(near);
    g.beginPath();
    g.moveTo(W * 0.5, H); g.quadraticCurveTo(W * 0.72, H * 0.9, W, H * 0.88); g.lineTo(W, H); g.fill();
    g.fillStyle = rgb(shade([214, 72, 44], near, night ? 0.6 : 0.2));
    g.beginPath(); g.moveTo(W * 0.74, H * 0.9); g.lineTo(W * 0.84, H * 0.9); g.lineTo(W * 0.82, H * 0.93); g.lineTo(W * 0.755, H * 0.93); g.fill();
  }
  // the lamps along the shore after dark
  if (night) {
    for (let k = 0; k < 12; k++) {
      const x = W * (0.05 + k * 0.08), y = theme === 'city' ? horizon + H * 0.24 : horizon + H * 0.005 * k;
      if (theme !== 'city' && x > W * 0.68) break;
      const r = H * 0.018;
      const gl = g.createRadialGradient(x, y, 0, x, y, r);
      gl.addColorStop(0, 'rgba(255,179,92,0.95)');
      gl.addColorStop(1, 'rgba(255,179,92,0)');
      g.fillStyle = gl;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}
