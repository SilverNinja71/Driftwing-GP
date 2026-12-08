// New York's postcards (P5; CITY.md 8.6): the career cards' land, drawn over the event's sky and
// water in the scene's colours. Canvas shapes only, no lettering.
// - 'wharf' (Rainlight Run, Arch Sunset): the river across the lower third; the Granite Bridge's two
//   towers, each with its pointed arch cut out, and the cable's curve; behind it the Manhattan
//   skyline with the Aurelian's four tiers and amber lantern rings and Vela's sail crown; Brooklyn's
//   warehouse roofs and two water towers along the bottom. After dark: warm window dots, the
//   bridge's necklace lights and their streaks on the water.
// - 'avenue' (Steam at Sunrise, Iron & Steam, Lumen Nights): Lumen Square from the street: the two
//   gate towers framing the card with the lit lintel truss, the El's green girders across the lower
//   third, neon colour blocks mirrored in the wet street, two steam columns.

import type { PostcardScene } from '../artTypes';

const WARM = 'rgba(255,190,110,0.85)';
const AMBER: number[] = [255, 176, 72];
const NEON: number[][] = [[255, 70, 160], [60, 220, 255], [255, 200, 60], [120, 255, 140], [255, 110, 60], [170, 110, 255]];

/** A small seeded generator, so a card draws the same every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function postcard(theme: string, s: PostcardScene) {
  if (theme === 'wharf') wharf(s);
  else avenue(s);
}

function wharf(s: PostcardScene) {
  const { g, W, H, horizon, night, haze: hz, water, land, near, rgb, shade } = s;
  const r = rng(71);
  const far = shade(hz, land, 0.5), mid = shade(hz, land, 0.8);
  // Manhattan: plain blocks along the horizon
  g.fillStyle = rgb(far);
  const blocks: [number, number, number][] = [];
  for (let x = 0; x < W;) {
    const w = W * (0.025 + r() * 0.035), h = H * (0.08 + r() * r() * 0.26);
    g.fillRect(x, horizon - h, w - 1, h + 1);
    blocks.push([x, w - 1, h]);
    x += w;
  }
  // the Aurelian: four stepped tiers, a spire and four amber lantern rings
  const ax = W * 0.34, ab = horizon, ah = H * 0.5;
  const tiers = [[0.06, 0.55], [0.045, 0.72], [0.032, 0.84], [0.02, 0.93]];
  g.fillStyle = rgb(mid);
  let y0 = ab;
  for (const [hw, top] of tiers) {
    const y1 = ab - ah * top;
    g.fillRect(ax - W * hw / 2, y1, W * hw, y0 - y1 + 1);
    y0 = y1;
  }
  g.beginPath(); g.moveTo(ax - W * 0.004, y0); g.lineTo(ax, ab - ah * 1.08); g.lineTo(ax + W * 0.004, y0); g.fill();
  g.fillStyle = rgb(night ? AMBER : shade(AMBER, mid, 0.45), night ? 0.95 : 0.8);
  for (const [hw, top] of tiers) g.fillRect(ax - W * hw / 2, ab - ah * top, W * hw, Math.max(1, H * 0.012));
  // Vela: a glass shaft and its sail crown
  const vx = W * 0.62, vh = H * 0.56, vw = W * 0.05;
  g.fillStyle = rgb(shade(mid, hz, 0.15));
  g.fillRect(vx - vw / 2, horizon - vh * 0.86, vw, vh * 0.86 + 1);
  g.beginPath();
  g.moveTo(vx - vw / 2, horizon - vh * 0.86);
  g.quadraticCurveTo(vx - vw * 0.1, horizon - vh * 0.96, vx + vw * 0.5, horizon - vh);
  g.lineTo(vx + vw / 2, horizon - vh * 0.86);
  g.fill();
  // the window dots after dark
  if (night) {
    g.fillStyle = WARM;
    for (const [x, w, h] of blocks) {
      for (let k = 0; k < Math.floor(h / 6); k++) if (r() < 0.45) g.fillRect(x + 1 + r() * (w - 3), horizon - h + 3 + r() * (h - 5), 1, 1);
    }
    for (let k = 0; k < 30; k++) g.fillRect(vx - vw / 2 + 1 + r() * (vw - 2), horizon - vh * 0.84 + r() * vh * 0.8, 1, 1);
  }
  // the river's far edge: a dark quay line
  g.fillStyle = rgb(shade(water, land, 0.6));
  g.fillRect(0, horizon, W, 2);

  // the Granite Bridge: two towers with their pointed arches cut out, the deck and the cables
  const deck = horizon + H * 0.04, top = horizon - H * 0.44;
  const towers = [W * 0.2, W * 0.8];
  const tw = W * 0.07;
  const stone = shade(near, hz, 0.25);
  g.fillStyle = rgb(stone);
  g.fillRect(0, deck, W, H * 0.025);
  for (const tx of towers) {
    g.beginPath();
    g.rect(tx - tw / 2, top, tw, deck + H * 0.12 - top);
    // the pointed arch, from its springing to the apex (wound the other way: a hole)
    const aw = tw * 0.42, spring = deck - H * 0.12, apex = top + H * 0.1;
    g.moveTo(tx - aw / 2, deck + H * 0.12);
    g.lineTo(tx + aw / 2, deck + H * 0.12);
    g.lineTo(tx + aw / 2, spring);
    g.quadraticCurveTo(tx + aw / 2, apex + (spring - apex) * 0.35, tx, apex);
    g.quadraticCurveTo(tx - aw / 2, apex + (spring - apex) * 0.35, tx - aw / 2, spring);
    g.closePath();
    g.fill('evenodd');
    // the cornice
    g.fillRect(tx - tw * 0.6, top - H * 0.012, tw * 1.2, H * 0.016);
  }
  // the cables: the main span's curve and the side spans
  g.strokeStyle = rgb(stone);
  g.lineWidth = 1.4;
  const cy = top + H * 0.02;
  g.beginPath();
  g.moveTo(0, deck - H * 0.02);
  g.quadraticCurveTo(towers[0] * 0.6, cy + H * 0.12, towers[0], cy);
  g.quadraticCurveTo(W / 2, deck + H * 0.12, towers[1], cy);
  g.quadraticCurveTo(W - (W - towers[1]) * 0.6, cy + H * 0.12, W, deck - H * 0.02);
  g.stroke();
  // the hangers: a harp of thin lines
  g.lineWidth = 0.5;
  g.strokeStyle = rgb(stone, 0.6);
  g.beginPath();
  for (let k = 1; k < 24; k++) {
    const t = k / 24, x = towers[0] + (towers[1] - towers[0]) * t;
    const y = (1 - t) * (1 - t) * cy + 2 * t * (1 - t) * (deck + H * 0.12) + t * t * cy;
    g.moveTo(x, y); g.lineTo(x, deck);
  }
  g.stroke();
  if (night) {
    // the necklace lights along the main cable and their streaks on the river
    g.fillStyle = WARM;
    for (let k = 0; k <= 30; k++) {
      const t = k / 30, x = towers[0] + (towers[1] - towers[0]) * t;
      const y = (1 - t) * (1 - t) * cy + 2 * t * (1 - t) * (deck + H * 0.12) + t * t * cy;
      g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
    g.fillStyle = 'rgba(255,190,110,0.28)';
    for (let k = 0; k < 14; k++) {
      const x = W * (0.05 + 0.9 * r());
      g.fillRect(x, deck + H * 0.03, 1.5, H * (0.08 + r() * 0.12));
    }
  }

  // Brooklyn along the bottom: warehouse roofs (gables and sawtooth) and two water towers
  g.fillStyle = rgb(near);
  g.beginPath();
  g.moveTo(0, H);
  let x = 0, k = 0;
  while (x < W) {
    const w = W * (0.06 + r() * 0.06), y = H * (0.86 - r() * 0.05);
    if (k % 3 === 1) { // sawtooth
      const n = 3;
      for (let i = 0; i < n; i++) { g.lineTo(x + (w * i) / n, y); g.lineTo(x + (w * i) / n, y - H * 0.025); g.lineTo(x + (w * (i + 1)) / n, y); }
    } else if (k % 3 === 2) { // a gable
      g.lineTo(x, y); g.lineTo(x + w / 2, y - H * 0.04); g.lineTo(x + w, y);
    } else { g.lineTo(x, y); g.lineTo(x + w, y); }
    x += w; k++;
  }
  g.lineTo(W, H);
  g.closePath();
  g.fill();
  for (const [wx, wy] of [[W * 0.1, H * 0.83], [W * 0.57, H * 0.82]]) {
    const bw = W * 0.022, bh = H * 0.07;
    g.fillRect(wx - bw * 0.45, wy - H * 0.03, 1, H * 0.04); // legs
    g.fillRect(wx + bw * 0.45 - 1, wy - H * 0.03, 1, H * 0.04);
    g.fillRect(wx - bw / 2, wy - H * 0.03 - bh, bw, bh); // the barrel
    g.beginPath(); g.moveTo(wx - bw * 0.6, wy - H * 0.03 - bh); g.lineTo(wx, wy - H * 0.03 - bh - H * 0.04); g.lineTo(wx + bw * 0.6, wy - H * 0.03 - bh); g.fill();
  }
  if (night) {
    g.fillStyle = WARM;
    for (let i = 0; i < 18; i++) g.fillRect(W * r(), H * (0.88 + r() * 0.1), 1.5, 1);
  }
}

function avenue(s: PostcardScene) {
  const { g, W, H, horizon, night, haze: hz, land, near, rgb, shade } = s;
  const r = rng(29);
  const mid = shade(hz, land, 0.7);
  // the square's far side: blocks between the towers, carrying neon colour blocks
  g.fillStyle = rgb(mid);
  const signs: [number, number, number, number, number][] = [];
  for (let x = W * 0.14; x < W * 0.86;) {
    const w = W * (0.05 + r() * 0.05), h = H * (0.2 + r() * 0.3);
    g.fillRect(x, horizon - h, w - 1, h + H * 0.2);
    // one or two pictogram-free colour blocks on each front
    for (let i = 0; i < 1 + Math.floor(r() * 2); i++) {
      const sw = w * (0.3 + r() * 0.4), sh = H * (0.04 + r() * 0.06);
      signs.push([x + r() * (w - sw), horizon - h * (0.2 + r() * 0.6), sw, sh, Math.floor(r() * NEON.length)]);
    }
    x += w;
  }
  if (night) {
    g.fillStyle = WARM;
    for (let i = 0; i < 70; i++) g.fillRect(W * (0.15 + r() * 0.7), horizon - H * r() * 0.45, 1, 1);
  }
  // the neon blocks (brighter after dark) and a chase-bulb dot border on some
  for (const [x, y, w, h, c] of signs) {
    const col = night ? NEON[c] : shade(NEON[c], mid, 0.45);
    g.fillStyle = rgb(col, night ? 0.95 : 0.85);
    g.fillRect(x, y, w, h);
    if (c % 2 === 0) {
      g.fillStyle = rgb(night ? [255, 240, 200] : shade([255, 240, 200], mid, 0.4));
      for (let i = 0; i < w; i += 3) { g.fillRect(x + i, y - 1.5, 1, 1); g.fillRect(x + i, y + h + 0.5, 1, 1); }
    }
  }
  // the wet street: dark, with the neon mirrored in long soft smears
  const streetTop = H * 0.76;
  g.fillStyle = rgb(shade(near, hz, 0.1));
  g.fillRect(0, streetTop, W, H - streetTop);
  for (const [x, , w, , c] of signs) {
    g.fillStyle = rgb(NEON[c], night ? 0.35 : 0.16);
    g.fillRect(x + w * 0.2, streetTop + 2, w * 0.6, (H - streetTop) * (0.5 + (c % 3) * 0.15));
  }
  // the El's green girders across the lower third, on columns
  const green = shade([63, 106, 74], hz, night ? 0.45 : 0.25);
  const gy = H * 0.6, gh = H * 0.08;
  g.fillStyle = rgb(green);
  g.fillRect(0, gy, W, gh);
  for (let x = W * 0.06; x < W; x += W * 0.16) g.fillRect(x, gy + gh, W * 0.012, streetTop - gy - gh + 2);
  // the rivets and the web stiffeners
  g.fillStyle = rgb(shade(green, [0, 0, 0], 0.4));
  for (let x = 2; x < W; x += 7) g.fillRect(x, gy + 1, 1, gh - 2);
  g.fillRect(0, gy + gh - 1.5, W, 1.5);
  g.fillStyle = rgb(shade(green, [255, 255, 255], 0.15));
  g.fillRect(0, gy, W, 1);
  // two steam columns rising from the street, soft and pale
  for (const [sx, sw] of [[W * 0.36, W * 0.05], [W * 0.63, W * 0.04]]) {
    const top = H * 0.18;
    const grad = g.createLinearGradient(0, streetTop, 0, top);
    const st = night ? [190, 180, 175] : shade([236, 236, 232], hz, 0.3);
    grad.addColorStop(0, rgb(st, 0.75));
    grad.addColorStop(1, rgb(st, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(sx - sw * 0.3, streetTop + 4);
    g.quadraticCurveTo(sx - sw * 1.2, (streetTop + top) / 2, sx - sw * 0.7, top);
    g.lineTo(sx + sw * 0.9, top);
    g.quadraticCurveTo(sx + sw * 1.1, (streetTop + top) / 2, sx + sw * 0.3, streetTop + 4);
    g.closePath();
    g.fill();
  }
  // the two gate towers framing the card, and the lit lintel truss between them
  const tower = shade(near, hz, 0.12);
  g.fillStyle = rgb(tower);
  g.fillRect(0, 0, W * 0.14, H);
  g.fillRect(W * 0.86, 0, W * 0.14, H);
  // the towers' fins
  g.fillStyle = rgb(shade(tower, hz, 0.25));
  for (const x0 of [0, W * 0.86]) for (let i = 1; i < 5; i++) g.fillRect(x0 + (W * 0.14 * i) / 5, 0, 1, H);
  if (night) {
    g.fillStyle = WARM;
    for (let i = 0; i < 40; i++) {
      const x0 = r() < 0.5 ? 0 : W * 0.86;
      g.fillRect(x0 + 2 + r() * (W * 0.14 - 4), H * r() * 0.95, 1.5, 1);
    }
  }
  const ly = H * 0.06, lh = H * 0.08;
  const lit = night ? [255, 214, 140] : shade([255, 226, 170], hz, 0.35);
  g.fillStyle = rgb(lit, night ? 0.95 : 0.8);
  g.fillRect(W * 0.14, ly, W * 0.72, 1.5);
  g.fillRect(W * 0.14, ly + lh - 1.5, W * 0.72, 1.5);
  g.strokeStyle = rgb(lit, night ? 0.9 : 0.7);
  g.lineWidth = 1;
  g.beginPath();
  const n = 18;
  for (let i = 0; i < n; i++) {
    const x0 = W * 0.14 + (W * 0.72 * i) / n, x1 = W * 0.14 + (W * 0.72 * (i + 1)) / n;
    g.moveTo(x0, ly); g.lineTo(x1, ly + lh); g.moveTo(x0, ly + lh); g.lineTo(x1, ly);
  }
  g.stroke();
}
