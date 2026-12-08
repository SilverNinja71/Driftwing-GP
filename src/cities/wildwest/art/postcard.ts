// Sundown Mesas' postcards (CITY.md §4, P6), drawn in code under the event's sky:
// - 'mesas' (Sundown Run): red-rock mesas and a butte on the horizon, each with a cream band under its
//   caprock, the desert floor running to them, and two saguaros in silhouette in front;
// - 'goldspur' (Goldspur Loop): the town's false fronts on their boardwalk, the water tower on its
//   trestle legs beside them, a mesa behind, and lamplit windows after dark.
// No lettering anywhere (BUILD-BRIEF §4).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext, PostcardScene } from '../../artTypes';

const RED = [176, 74, 44], CREAM = [233, 200, 154], CACTUS = [70, 88, 52], TIMBER = [122, 84, 54];

/** A flat-topped mesa from x0 to x1 (fractions of W), h tall (fraction of H), with sloping talus. */
function mesa(s: PostcardScene, x0: number, x1: number, h: number, fade: number) {
  const { g, W, H, horizon, haze, night, rgb, shade } = s;
  const base = shade(night ? shade(RED, [20, 24, 48], 0.7) : RED, haze, fade);
  const top = horizon - H * h, foot = horizon - H * h * 0.45;
  const talus = (x1 - x0) * 0.16;
  // the talus apron and the cliff, as one shape
  g.fillStyle = rgb(shade(base, [0, 0, 0], 0.12));
  g.beginPath();
  g.moveTo(W * (x0 - talus), horizon);
  g.quadraticCurveTo(W * (x0 - talus * 0.1), foot + H * h * 0.1, W * x0, foot);
  g.lineTo(W * (x0 + 0.004), top);
  g.lineTo(W * (x1 - 0.004), top);
  g.lineTo(W * x1, foot);
  g.quadraticCurveTo(W * (x1 + talus * 0.1), foot + H * h * 0.1, W * (x1 + talus), horizon);
  g.fill();
  // the lit cliff, its cream band under the caprock
  g.fillStyle = rgb(base);
  g.fillRect(W * (x0 + 0.004), top, W * (x1 - x0 - 0.008), foot - top);
  g.fillStyle = rgb(shade(night ? shade(CREAM, [20, 24, 48], 0.75) : CREAM, haze, fade));
  g.fillRect(W * (x0 + 0.004), top + (foot - top) * 0.22, W * (x1 - x0 - 0.008), (foot - top) * 0.14);
}

/** A saguaro in silhouette: trunk at x (fraction of W) standing on y (px), h px tall, two arms. */
function saguaro(s: PostcardScene, x: number, y: number, h: number) {
  const { g, W, night, near, rgb, shade } = s;
  const w = Math.max(2, h * 0.1), cx = W * x;
  g.fillStyle = rgb(shade(CACTUS, near, night ? 0.75 : 0.25));
  g.fillRect(cx - w / 2, y - h, w, h);
  for (const [side, at, reach, rise] of [[-1, 0.42, 0.22, 0.3], [1, 0.55, 0.18, 0.26]]) {
    const ay = y - h * at, ax = cx + side * h * reach;
    g.fillRect(Math.min(cx, ax), ay - w * 0.4, Math.abs(ax - cx) + w * 0.4, w * 0.8);
    g.fillRect(ax - w * 0.4, ay - h * rise, w * 0.8, h * rise);
  }
}

export function postcard(theme: string, s: PostcardScene): void {
  const { g, W, H, horizon, night, haze, land, near, rgb, shade } = s;
  if (theme === 'goldspur') {
    mesa(s, 0.62, 0.95, 0.2, 0.5);
    // the street's ground
    g.fillStyle = rgb(shade(land, near, 0.5));
    g.fillRect(0, horizon, W, H - horizon);
    // false fronts on the boardwalk: tall square fronts over lower bodies, in faded paint
    const fronts: [number, number, number, number[]][] = [
      [0.04, 0.11, 0.34, [150, 66, 48]], [0.16, 0.1, 0.28, [196, 170, 128]], [0.27, 0.12, 0.38, [96, 112, 104]],
      [0.4, 0.09, 0.3, [176, 132, 82]], [0.5, 0.1, 0.33, [128, 78, 58]],
    ];
    const street = H * 0.86;
    for (const [x, w, h, paint] of fronts) {
      const col = night ? shade(paint, [18, 20, 40], 0.65) : paint;
      g.fillStyle = rgb(col);
      g.fillRect(W * x, street - H * h, W * w, H * h);
      // the cornice and a stepped top on every other front
      g.fillStyle = rgb(shade(col, [0, 0, 0], 0.3));
      g.fillRect(W * (x - 0.004), street - H * h, W * (w + 0.008), H * 0.025);
      // windows: lamplit after dark
      g.fillStyle = night ? 'rgba(255,170,90,0.9)' : rgb(shade(col, [30, 30, 40], 0.55));
      for (const u of [0.2, 0.6]) g.fillRect(W * (x + w * u), street - H * h * 0.62, W * w * 0.2, H * h * 0.2);
    }
    // the boardwalk and its porch roof
    g.fillStyle = rgb(shade(TIMBER, near, 0.2));
    g.fillRect(0, street, W * 0.61, H * 0.04);
    g.fillRect(0, street - H * 0.15, W * 0.61, H * 0.02);
    for (let k = 0; k <= 10; k++) g.fillRect(W * (0.005 + k * 0.06), street - H * 0.15, Math.max(1, W * 0.004), H * 0.15);
    // the water tower: a tank on four splayed legs, its band in oxblood with the gold emblem
    const tx = W * 0.78, ty = H * 0.86, th = H * 0.62, tw = W * 0.09;
    g.fillStyle = rgb(shade(TIMBER, haze, night ? 0.5 : 0.15));
    for (const k of [-1, -0.35, 0.35, 1]) {
      g.beginPath();
      g.moveTo(tx + k * tw * 0.55, ty); g.lineTo(tx + k * tw * 0.42, ty - th * 0.55);
      g.lineTo(tx + k * tw * 0.42 + 2, ty - th * 0.55); g.lineTo(tx + k * tw * 0.55 + 2, ty);
      g.fill();
    }
    g.fillRect(tx - tw * 0.5, ty - th * 0.32, tw, 2);
    g.fillRect(tx - tw * 0.48, ty - th * 0.58, tw * 0.96, th * 0.28);
    g.fillStyle = rgb(night ? [70, 30, 30] : [122, 40, 36]);
    g.fillRect(tx - tw * 0.48, ty - th * 0.5, tw * 0.96, th * 0.08);
    g.fillStyle = rgb(night ? [140, 110, 50] : [214, 168, 60]);
    g.beginPath(); g.arc(tx, ty - th * 0.46, th * 0.03, 0, Math.PI * 2); g.fill();
    // the conical roof
    g.fillStyle = rgb(shade(TIMBER, [0, 0, 0], 0.35));
    g.beginPath(); g.moveTo(tx - tw * 0.56, ty - th * 0.58); g.lineTo(tx, ty - th * 0.76); g.lineTo(tx + tw * 0.56, ty - th * 0.58); g.fill();
    // the street in front
    g.fillStyle = rgb(near);
    g.fillRect(0, H * 0.9, W, H * 0.1);
    return;
  }
  // 'mesas' (and any other theme): mesas and a butte on the horizon, desert running to them
  mesa(s, 0.05, 0.31, 0.16, 0.55);
  mesa(s, 0.46, 0.53, 0.24, 0.45);
  mesa(s, 0.7, 0.97, 0.12, 0.6);
  const ground = g.createLinearGradient(0, horizon, 0, H);
  ground.addColorStop(0, rgb(shade(land, haze, 0.3)));
  ground.addColorStop(1, rgb(near));
  g.fillStyle = ground;
  g.fillRect(0, horizon, W, H - horizon);
  saguaro(s, 0.16, H * 0.97, H * 0.5);
  saguaro(s, 0.86, H * 0.93, H * 0.32);
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
