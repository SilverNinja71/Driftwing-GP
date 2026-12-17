// Everest's career postcard (CITY.md 7.7): over the event's sky, the summit pyramid with its pale band
// and the South Summit step, the Wall to its right and the West Spire to its left, the plume streaming
// right; the cloud sea as the band under the horizon; a dark rock foreground with one string of prayer
// flags in the five colours sagging across it. At night the massif is dark against the stars. Both
// routes have the theme 'mountain', so one picture serves both. Paths and fills only: no lettering.

import type { PostcardScene } from '../../artTypes';

/** the five flag colours, always in this order: blue, white, red, green, yellow (rgb) */
const FLAGS = [[47, 111, 192], [243, 241, 234], [200, 57, 43], [63, 143, 79], [239, 194, 58]];
const SNOW = [236, 240, 245];
const ROCK = [66, 62, 60];

export function postcard(theme: string, s: PostcardScene): void {
  void theme;
  const { g, W, H, horizon: hy, night, haze, water, land, near, rgb, shade } = s;
  const X = (f: number) => W * f;
  const Y = (f: number) => hy - H * f; // f above the horizon, as a fraction of the card's height

  // the cloud sea: billowing white under the horizon, in the scene's water colour lower down
  const top = shade(haze, night ? [60, 70, 110] : SNOW, night ? 0.25 : 0.55);
  const low = shade(water, night ? [30, 36, 64] : [214, 222, 232], night ? 0.3 : 0.6);
  const sea = g.createLinearGradient(0, hy, 0, H);
  sea.addColorStop(0, rgb(top));
  sea.addColorStop(1, rgb(low));
  g.fillStyle = sea;
  g.fillRect(0, hy, W, H - hy);
  g.fillStyle = rgb(shade(top, [255, 255, 255], night ? 0.05 : 0.35), 0.5);
  for (const [cx, cy, rx] of [[0.12, 0.05, 0.16], [0.4, 0.03, 0.2], [0.7, 0.06, 0.18], [0.92, 0.04, 0.14], [0.28, 0.12, 0.22], [0.8, 0.14, 0.2]]) {
    g.beginPath(); g.ellipse(X(cx), hy + H * cy, X(rx), H * 0.025, 0, 0, Math.PI * 2); g.fill();
  }

  // colours: snow tinted by the haze, rock faces lit (left) and in shade (right); all dark at night
  const darkAt = (c: number[], t: number) => (night ? shade(c, [12, 14, 26], 0.82) : shade(c, haze, t));
  const snowLit = darkAt(SNOW, 0.12), snowShade = darkAt(shade(SNOW, [120, 140, 180], 0.3), 0.18);
  const rockLit = darkAt(shade(ROCK, land, 0.2), 0.25), rockShade = darkAt(shade(ROCK, [20, 22, 34], 0.35), 0.25);

  const poly = (pts: number[][], fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.fill();
  };

  // the West Spire, left: a steep snow pyramid, its right face in shade
  const sp = [X(0.17), Y(0.3)];
  poly([[X(0.02), hy + 2], sp, [X(0.21), hy + 2]], rgb(darkAt(SNOW, 0.3)));
  poly([sp, [X(0.33), hy + 2], [X(0.21), hy + 2]], rgb(darkAt(shade(SNOW, [120, 140, 180], 0.35), 0.35)));

  // the Wall, right: from the South Col up to its high point, then serrated toward the edge
  const col = [X(0.64), Y(0.22)];
  const wall: number[][] = [col, [X(0.71), Y(0.3)], [X(0.735), Y(0.27)], [X(0.76), Y(0.29)], [X(0.8), Y(0.25)],
    [X(0.83), Y(0.27)], [X(0.87), Y(0.22)], [X(0.91), Y(0.24)], [X(0.96), Y(0.18)], [X(1.0), Y(0.17)], [X(1.0), hy + 2], [X(0.55), hy + 2]];
  poly(wall, rgb(snowShade));
  // its fluted face: a few darker rock ribs falling from the crest
  g.fillStyle = rgb(rockShade, 0.55);
  for (const [x, w] of [[0.72, 0.012], [0.78, 0.01], [0.84, 0.012], [0.9, 0.01]]) {
    g.beginPath(); g.moveTo(X(x), Y(0.27)); g.lineTo(X(x + w), Y(0.26)); g.lineTo(X(x + w * 2.5), Y(0.06)); g.lineTo(X(x + w * 0.5), Y(0.05)); g.fill();
  }

  // the summit: two steep front faces meeting in a buttress; the right skyline steps down through a
  // notch, the South Summit and the step to the col; the West Shoulder holds the left skyline level
  const apex = [X(0.5), Y(0.44)];
  const notch = [X(0.535), Y(0.405)], south = [X(0.55), Y(0.41)], step = [X(0.565), Y(0.375)];
  const shoulder = [[X(0.37), Y(0.27)], [X(0.31), Y(0.26)], [X(0.25), Y(0.2)], [X(0.2), Y(0.12)]];
  const foot = [X(0.49), hy + 2];
  poly([apex, ...shoulder, [X(0.16), hy + 2], foot], rgb(rockLit)); // the SW face
  poly([apex, notch, south, step, col, [X(0.66), hy + 2], foot], rgb(rockShade)); // the SE face
  // snow on the shoulder and the plinth, the summit's cap and the ridge's crest
  poly([[X(0.37), Y(0.27)], [X(0.31), Y(0.26)], [X(0.25), Y(0.2)], [X(0.2), Y(0.12)], [X(0.16), hy + 2], [X(0.3), hy + 2], [X(0.34), Y(0.12)], [X(0.38), Y(0.2)]], rgb(snowLit));
  poly([[X(0.38), hy + 2], [X(0.44), Y(0.09)], [X(0.49), Y(0.12)], [X(0.55), Y(0.08)], [X(0.62), Y(0.12)], [X(0.68), hy + 2]], rgb(snowShade));
  poly([apex, [X(0.488), Y(0.41)], [X(0.497), Y(0.415)], [X(0.512), Y(0.405)], notch], rgb(snowLit));
  // the pale band over a grey band across the pyramid's upper third
  g.save();
  g.beginPath();
  g.moveTo(apex[0], apex[1]);
  for (const p of [notch, south, step, col, [X(0.66), hy], [X(0.16), hy], ...shoulder.slice().reverse()]) g.lineTo(p[0], p[1]);
  g.closePath();
  g.clip();
  const band = (y0: number, y1: number, c: number[], a: number) => {
    g.fillStyle = rgb(c, a);
    g.beginPath(); g.moveTo(X(0.3), Y(y0)); g.lineTo(X(0.7), Y(y0 + 0.02)); g.lineTo(X(0.7), Y(y1 + 0.02)); g.lineTo(X(0.3), Y(y1)); g.fill();
  };
  band(0.335, 0.31, darkAt([111, 107, 103], 0.25), 0.9);
  band(0.36, 0.335, darkAt([184, 167, 124], 0.2), 0.95);
  g.restore();

  // the plume streaming right off the top, widening and fading
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    g.fillStyle = rgb(night ? shade(haze, [90, 100, 140], 0.4) : shade(SNOW, haze, 0.15), 0.32 * (1 - t) + 0.04);
    g.beginPath();
    g.ellipse(X(0.52 + 0.34 * t), Y(0.43 - 0.06 * t * t), X(0.03 + 0.07 * t), H * (0.008 + 0.03 * t), -0.06, 0, Math.PI * 2);
    g.fill();
  }

  // the dark rock foreground, framing the view from both sides
  const fg = night ? shade(near, [4, 5, 10], 0.5) : shade(near, [24, 22, 26], 0.4);
  poly([[0, H * 0.7], [X(0.1), H * 0.74], [X(0.22), H * 0.84], [X(0.34), H * 0.9], [X(0.5), H * 0.95], [X(0.5), H], [0, H]], rgb(fg));
  poly([[W, H * 0.66], [X(0.9), H * 0.7], [X(0.78), H * 0.82], [X(0.62), H * 0.92], [X(0.5), H * 0.95], [X(0.5), H], [W, H]], rgb(fg));
  // snow lying on the rock
  g.fillStyle = rgb(darkAt(SNOW, 0.25), 0.8);
  g.beginPath(); g.moveTo(0, H * 0.7); g.lineTo(X(0.1), H * 0.74); g.lineTo(X(0.16), H * 0.79); g.lineTo(X(0.07), H * 0.76); g.lineTo(0, H * 0.74); g.fill();
  g.beginPath(); g.moveTo(W, H * 0.66); g.lineTo(X(0.9), H * 0.7); g.lineTo(X(0.84), H * 0.75); g.lineTo(X(0.93), H * 0.72); g.lineTo(W, H * 0.7); g.fill();

  // one string of prayer flags sagging across, from rock to rock
  const ax = 0, ay = H * 0.66, bx = W, by = H * 0.6, sag = H * 0.12;
  const at = (t: number) => [ax + (bx - ax) * t, ay + (by - ay) * t + sag * 4 * t * (1 - t)];
  g.strokeStyle = rgb(night ? [70, 66, 60] : [120, 110, 96]);
  g.lineWidth = Math.max(1, H / 300);
  g.beginPath();
  for (let i = 0; i <= 24; i++) { const [x, y] = at(i / 24); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
  const n = 25, fw = W / 34, fh = H * 0.045;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const [x, y] = at(t);
    const [x2, y2] = at(t + 0.6 / n);
    const c = FLAGS[i % 5];
    g.fillStyle = rgb(night ? shade(c, [10, 12, 24], 0.6) : shade(c, haze, 0.08));
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x2, y2);
    g.lineTo(x2 + fw * 0.12, y2 + fh); g.lineTo(x + fw * 0.12, y + fh * 1.05);
    g.closePath();
    g.fill();
  }
}
