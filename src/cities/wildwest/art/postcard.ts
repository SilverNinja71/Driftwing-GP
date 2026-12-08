// Sundown Mesas' postcards (CITY.md §4, P6): a route's land drawn in code under the event's sky.
// Package P6 owns this file; this is P1's stub: a low line of mesas on the horizon, flat-topped
// against the sky, and the desert floor in front.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext, PostcardScene } from '../../artTypes';

export function postcard(_theme: string, s: PostcardScene): void {
  const { g, W, H, horizon, haze, land, near, rgb, shade } = s;
  g.fillStyle = rgb(shade(haze, land, 0.6));
  g.beginPath();
  g.moveTo(0, horizon);
  for (const [x0, x1, h] of [[0.08, 0.3, 0.09], [0.55, 0.68, 0.13], [0.78, 0.95, 0.07]] as [number, number, number][]) {
    g.lineTo(W * x0, horizon);
    g.lineTo(W * (x0 + 0.02), horizon - H * h);
    g.lineTo(W * (x1 - 0.02), horizon - H * h);
    g.lineTo(W * x1, horizon);
  }
  g.lineTo(W, horizon);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  g.fillStyle = rgb(near);
  g.fillRect(0, horizon + (H - horizon) * 0.35, W, H);
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
