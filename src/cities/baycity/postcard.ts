// The bay city's postcards (P6 paints them): the strait over the fog, and the hills.

import type { PostcardScene } from '../artTypes';

export function postcard(_theme: string, s: PostcardScene): void {
  const { g, W, H, horizon } = s;
  g.fillStyle = s.rgb(s.land);
  g.beginPath(); g.moveTo(0, horizon);
  for (let x = 0; x <= W; x += W / 16) g.lineTo(x, horizon - (Math.sin(x * 0.013) * 0.5 + 0.6) * H * 0.06);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
}
