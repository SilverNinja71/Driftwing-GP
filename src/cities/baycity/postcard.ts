// The bay city's postcards, drawn in code under the event's sky (no text): the strait, with the
// golden headland in front and the red bridge's two towers (a round oculus in each crown) and
// its cables over a white sea of fog; and the hills, pastel rows stepping up a steep street with
// cable-car rails to the lantern on top, the bay and the island's lighthouse beyond.

import type { PostcardScene } from '../artTypes';

type C = number[];

/** A pastel Victorian row's bodies and trim (CITY.md 3.1). */
const PASTELS: C[] = [[185, 169, 214], [168, 216, 192], [240, 220, 140], [232, 169, 169], [169, 200, 232], [242, 230, 200], [224, 138, 106], [94, 156, 154]];
const TRIM: C = [247, 244, 238];

export function postcard(theme: string, s: PostcardScene): void {
  if (theme === 'hills') hills(s);
  else strait(s);
}

// ------------------------------------------------------------------------------------ the strait

function strait(s: PostcardScene) {
  const { g, W, H, horizon, night, haze: hz, land, near, rgb, shade } = s;
  // the far shore: the city's low hills across the strait, hazed
  g.fillStyle = rgb(shade(land, hz, 0.45));
  g.beginPath(); g.moveTo(W * 0.42, horizon + 2);
  g.quadraticCurveTo(W * 0.6, horizon - H * 0.07, W * 0.76, horizon - H * 0.03);
  g.quadraticCurveTo(W * 0.9, horizon - H * 0.08, W, horizon - H * 0.04);
  g.lineTo(W, horizon + 2); g.fill();

  // the sea of fog: a white deck with a billowing top, just under the bridge's deck
  const fogTop = horizon - H * 0.035;
  const fogC = night ? shade([150, 150, 170], [255, 170, 90], 0.25) : shade([250, 250, 252], hz, 0.22);
  const fog = g.createLinearGradient(0, fogTop - H * 0.02, 0, H);
  fog.addColorStop(0, rgb(fogC));
  fog.addColorStop(1, rgb(shade(fogC, hz, 0.35)));
  g.fillStyle = fog;
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, fogTop + 4);
  for (let i = 0; i <= 20; i++) {
    const x = (W * i) / 20, x1 = (W * (i + 0.5)) / 20;
    g.quadraticCurveTo(x1 - W / 40, fogTop - 4 - 3 * Math.abs(Math.sin(i * 1.7)), x1, fogTop + Math.sin(i * 2.3) * 2);
  }
  g.lineTo(W, H); g.closePath(); g.fill();

  // the bridge: the near tower left of centre, the far one smaller to the right
  const red = night ? [176, 74, 54] : [190, 66, 46];
  const deckY = (x: number) => fogTop - H * (0.065 - 0.03 * (x / W));
  const tower = (cx: number, top: number, scale: number, tint: number) => {
    const col = shade(red, hz, tint);
    const base = deckY(cx) + H * 0.1 * scale;
    const legW = 4.2 * scale, gap = 15 * scale, l = cx - gap / 2 - legW, r = cx + gap / 2;
    g.fillStyle = rgb(col);
    // the two legs, tapering a little to the top
    for (const x0 of [l, r]) {
      g.beginPath(); g.moveTo(x0 - 0.8 * scale, base); g.lineTo(x0 + legW + 0.8 * scale, base);
      g.lineTo(x0 + legW, top); g.lineTo(x0, top); g.fill();
    }
    // portal struts with arched undersides, diminishing upward
    const span = base - top;
    for (const [f, d] of [[0.62, 0.07], [0.38, 0.06], [0.2, 0.05]]) {
      const y0 = top + span * f, y1 = y0 + span * d;
      g.beginPath(); g.moveTo(l, y0); g.lineTo(r + legW, y0); g.lineTo(r + legW, y1);
      g.quadraticCurveTo(cx, y0 - span * 0.01, l, y1); g.fill();
    }
    // the crown: a solid band with a round oculus
    const cy = top + span * 0.06;
    g.fillRect(l, top - 1.5 * scale, r + legW - l, span * 0.12);
    g.fillStyle = rgb(night ? shade(hz, [255, 190, 120], 0.5) : shade(hz, [255, 255, 255], 0.15));
    g.beginPath(); g.arc(cx, cy, 3.4 * scale, 0, Math.PI * 2); g.fill();
    return { l, r: r + legW, top, cx };
  };
  const nearT = { cx: W * 0.33, top: H * 0.1 }, farT = { cx: W * 0.74, top: H * 0.33 };
  // the main cables (behind the towers): in from the headland, the sag, out to the city
  const cable = (dx: number, alpha: number) => {
    g.strokeStyle = rgb(shade(red, hz, 0.15), alpha);
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(W * 0.02, deckY(W * 0.02) - 2);
    g.quadraticCurveTo(W * 0.2, deckY(W * 0.2) - H * 0.07, nearT.cx + dx, nearT.top + 2);
    g.quadraticCurveTo((nearT.cx + farT.cx) / 2, deckY(W * 0.54) + H * 0.06, farT.cx + dx * 0.6, farT.top + 1.5);
    g.quadraticCurveTo(W * 0.9, deckY(W * 0.9) - H * 0.03, W, deckY(W) - 2);
    g.stroke();
  };
  cable(-5, 0.9);
  // the hangers: thin verticals from the cable to the deck between the towers
  g.strokeStyle = rgb(shade(red, hz, 0.3), 0.45);
  g.lineWidth = 0.7;
  for (let x = nearT.cx + 6; x < farT.cx - 3; x += 6) {
    const t = (x - nearT.cx) / (farT.cx - nearT.cx);
    // the cable's height along the sag (the quadratic through the two tower tops and the mid control)
    const my = deckY(W * 0.54) + H * 0.06;
    const cy = (1 - t) * (1 - t) * (nearT.top + 2) + 2 * (1 - t) * t * my + t * t * (farT.top + 1.5);
    g.beginPath(); g.moveTo(x, cy); g.lineTo(x, deckY(x)); g.stroke();
  }
  tower(farT.cx, farT.top, 0.62, 0.3);
  // the deck: a red band with a dark truss line under it, thinning toward the far shore
  g.fillStyle = rgb(shade(red, [40, 20, 18], 0.25));
  g.beginPath(); g.moveTo(0, deckY(0) - 3.2); g.lineTo(W, deckY(W) - 1.6); g.lineTo(W, deckY(W) + 0.8); g.lineTo(0, deckY(0) + 2); g.fill();
  tower(nearT.cx, nearT.top, 1, 0);
  cable(5, 1);
  if (night) {
    // sodium lamps along the deck and a warm glow on the fog beneath
    const glow = g.createLinearGradient(0, fogTop - 6, 0, fogTop + H * 0.12);
    glow.addColorStop(0, 'rgba(255,170,80,0.35)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = glow;
    g.fillRect(0, fogTop - 6, W, H * 0.14);
    g.fillStyle = 'rgba(255,200,120,0.95)';
    for (let x = 6; x < W; x += 14) { g.beginPath(); g.arc(x, deckY(x) - 3, 1.1, 0, Math.PI * 2); g.fill(); }
    // the aircraft lamps on the tower tops
    g.fillStyle = 'rgba(255,60,40,0.95)';
    for (const t of [nearT, farT]) { g.beginPath(); g.arc(t.cx, t.top - 3, 1.5, 0, Math.PI * 2); g.fill(); }
  }

  // the golden headland in front, with darker brush in its folds and a path along its crest
  const gold = shade([214, 172, 92], near, night ? 0.75 : 0.12);
  const hg = g.createLinearGradient(0, H * 0.5, 0, H);
  hg.addColorStop(0, rgb(shade(gold, [255, 226, 150], night ? 0 : 0.25)));
  hg.addColorStop(1, rgb(shade(gold, near, 0.45)));
  g.fillStyle = hg;
  g.beginPath(); g.moveTo(0, H * 0.56);
  g.bezierCurveTo(W * 0.1, H * 0.54, W * 0.2, H * 0.68, W * 0.3, H * 0.8);
  g.bezierCurveTo(W * 0.38, H * 0.9, W * 0.5, H * 0.92, W * 0.58, H);
  g.lineTo(0, H); g.fill();
  g.fillStyle = rgb(shade([86, 100, 58], near, night ? 0.75 : 0.2));
  for (const [x, y, r] of [[0.05, 0.72, 0.05], [0.16, 0.8, 0.04], [0.26, 0.92, 0.06], [0.1, 0.92, 0.03], [0.4, 0.97, 0.05]]) {
    g.beginPath(); g.ellipse(W * x, H * y, W * r, H * r * 0.9, 0, Math.PI, 0); g.fill();
  }
  g.strokeStyle = rgb(shade(gold, [255, 240, 200], 0.4), 0.7);
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(W * 0.02, H * 0.62); g.bezierCurveTo(W * 0.12, H * 0.62, W * 0.2, H * 0.74, W * 0.3, H * 0.86); g.stroke();
}

// ------------------------------------------------------------------------------------ the hills

function hills(s: PostcardScene) {
  const { g, W, H, horizon, night, haze: hz, land, near, rgb, shade } = s;
  // the island in the bay, with its lighthouse
  const ix = W * 0.16;
  g.fillStyle = rgb(shade(land, hz, 0.35));
  g.beginPath(); g.moveTo(W * 0.09, horizon + 3); g.quadraticCurveTo(ix, horizon - H * 0.07, W * 0.23, horizon + 3); g.fill();
  g.fillStyle = rgb(shade([236, 232, 222], hz, night ? 0.6 : 0.25));
  g.fillRect(ix + 4, horizon - H * 0.11, 3, H * 0.06);
  const lx = ix + 5.5, ly = horizon - H * 0.115;
  if (night) {
    const beam = g.createLinearGradient(lx, ly, lx + W * 0.16, ly);
    beam.addColorStop(0, 'rgba(255,244,214,0.5)'); beam.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = beam;
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + W * 0.16, ly - 6); g.lineTo(lx + W * 0.16, ly + 4); g.fill();
    const halo = g.createRadialGradient(lx, ly, 0, lx, ly, 9);
    halo.addColorStop(0, 'rgba(255,244,214,0.9)'); halo.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = halo; g.fillRect(lx - 9, ly - 9, 18, 18);
  }
  g.fillStyle = night ? 'rgba(255,246,220,1)' : 'rgba(255,240,200,0.95)';
  g.beginPath(); g.arc(lx, ly, 1.8, 0, Math.PI * 2); g.fill();

  // the hill: from the bottom left up to the crest, and down a little beyond
  const x0 = W * 0.3, cx = W * 0.76, cyTop = H * 0.24;
  const k = (H - cyTop) / (cx - x0);
  const slope = (x: number) => H - (x - x0) * k;
  g.fillStyle = rgb(shade(land, hz, night ? 0.1 : 0.25));
  g.beginPath(); g.moveTo(x0 - W * 0.06, H); g.lineTo(cx, cyTop);
  g.quadraticCurveTo(W * 0.88, cyTop - 2, W, H * 0.34); g.lineTo(W, H); g.fill();

  // two rows of pastel Victorians stepping up the hill: the far row higher and hazier
  const house = (x: number, base: number, w: number, h: number, body: C, fade: number, gable: boolean, lit: number) => {
    const b = shade(body, hz, fade), t = shade(TRIM, hz, fade);
    g.fillStyle = rgb(b);
    g.fillRect(x, base - h, w, h + 6);
    // the roof: a gable or a flat cornice on brackets
    g.fillStyle = rgb(gable ? shade([85, 81, 79], hz, fade) : t);
    if (gable) { g.beginPath(); g.moveTo(x - 1, base - h); g.lineTo(x + w / 2, base - h - w * 0.42); g.lineTo(x + w + 1, base - h); g.fill(); }
    else g.fillRect(x - 1, base - h - 2.5, w + 2, 2.5);
    g.fillStyle = rgb(t);
    g.fillRect(x, base - h, w, 1);
    // a bay window and windows on two floors; at night some glow
    const glass = shade([59, 67, 82], hz, fade);
    g.fillStyle = rgb(shade(b, [255, 255, 255], 0.18));
    g.fillRect(x + w * 0.1, base - h * 0.82, w * 0.42, h * 0.7);
    for (let f = 0; f < 2; f++) for (let c = 0; c < 2; c++) {
      const on = night && ((f * 2 + c + lit) % 3 !== 0);
      g.fillStyle = on ? 'rgba(255,207,138,1)' : rgb(glass);
      const wx = c === 0 ? x + w * 0.17 : x + w * 0.64, wy = base - h * (0.74 - f * 0.4);
      g.fillRect(wx, wy, w * 0.2, h * 0.24);
    }
    // the door and its stoop
    g.fillStyle = rgb(shade([107, 59, 46], hz, fade));
    g.fillRect(x + w * 0.66, base - h * 0.28, w * 0.18, h * 0.28);
  };
  const row = (dy: number, hw: number, hh: number, fade: number, seed: number) => {
    let i = 0;
    for (let x = x0 + W * 0.01 + dy * 0.4; x < cx - hw * 0.7; x += hw + 1, i++) {
      const base = slope(x) + dy;
      house(x, base, hw, hh * (0.92 + 0.12 * ((i * 7 + seed) % 3) / 2), PASTELS[(i * 3 + seed) % PASTELS.length], fade, (i + seed) % 3 !== 1, i + seed);
    }
  };
  row(-H * 0.2, 16, 22, 0.35, 5);
  row(-H * 0.04, 22, 32, 0, 0);

  // the street up the hill: the road, its kerb and the cable-car rails converging to the crest
  const roadW = H * 0.07;
  g.fillStyle = rgb(shade([120, 118, 116], near, night ? 0.6 : 0.2));
  g.beginPath(); g.moveTo(x0 - W * 0.06, H); g.lineTo(cx, cyTop + 1); g.lineTo(cx + 2, cyTop + 4); g.lineTo(x0 + W * 0.02, H + roadW * 3); g.fill();
  g.strokeStyle = rgb(shade([200, 196, 190], near, night ? 0.5 : 0.1), 0.95);
  g.lineWidth = 1;
  for (const off of [0.35, 0.6]) {
    g.beginPath(); g.moveTo(x0 - W * 0.06 + off * W * 0.08, H); g.lineTo(cx + off * 2, cyTop + 1 + off * 3); g.stroke();
  }
  // the near row below the street: flat-topped fronts whose cornices sit just under the kerb
  const lower = (x: number) => H + roadW * 3 + ((x - (x0 + W * 0.02)) * (cyTop + 4 - H - roadW * 3)) / (cx + 2 - x0 - W * 0.02);
  let n = 0;
  for (let x = x0 + W * 0.04; x < cx - 10; x += 29, n++) {
    const hh = 40;
    house(x, lower(x + 28) + hh + 3, 28, hh, PASTELS[(n * 5 + 3) % PASTELS.length], 0, false, n + 2);
  }
  g.fillStyle = rgb(shade(near, land, 0.3));
  g.beginPath(); g.moveTo(x0 + W * 0.02, H);
  for (let x = x0 + W * 0.04; x < cx - 10; x += 29) g.lineTo(x, lower(x + 28) + 46), g.lineTo(x + 29, lower(x + 28) + 46);
  g.lineTo(W, H * 0.5); g.lineTo(W, H); g.fill();
  // the cable car partway up: cream body, bottle-green ends and roof, level to the slope
  const tx = x0 + (cx - x0) * 0.42, ty = slope(tx) + 1;
  g.save();
  g.translate(tx, ty);
  g.rotate(-Math.atan(k));
  g.fillStyle = rgb(shade([47, 93, 70], hz, night ? 0.3 : 0));
  g.fillRect(-15, -12, 30, 3);
  g.fillRect(-14, -9, 5, 8); g.fillRect(9, -9, 5, 8);
  g.fillStyle = rgb(shade([239, 227, 194], hz, night ? 0.3 : 0));
  g.fillRect(-9, -9, 18, 8);
  g.fillStyle = night ? 'rgba(255,226,176,1)' : rgb([59, 67, 82]);
  for (const wx of [-7, -2, 3]) g.fillRect(wx, -8, 3.5, 3);
  g.fillStyle = rgb([60, 40, 34]);
  g.fillRect(-14, -1.5, 28, 1.5);
  g.restore();
  // street lamps along the kerb
  for (const t of [0.12, 0.3, 0.62, 0.8]) {
    const x = x0 + (cx - x0) * t + 6, y = slope(x) + 6;
    g.fillStyle = rgb([47, 52, 56]);
    g.fillRect(x, y - 14, 1.2, 14);
    if (night) {
      const halo = g.createRadialGradient(x + 0.6, y - 15, 0, x + 0.6, y - 15, 7);
      halo.addColorStop(0, 'rgba(255,196,138,0.9)'); halo.addColorStop(1, 'rgba(255,196,138,0)');
      g.fillStyle = halo; g.fillRect(x - 7, y - 22, 15, 15);
    }
    g.fillStyle = night ? 'rgba(255,214,160,1)' : 'rgba(250,240,220,1)';
    g.beginPath(); g.arc(x + 0.6, y - 15, 1.6, 0, Math.PI * 2); g.fill();
  }

  // the lantern on top: a slim tower with a glazed lamp room and a little dome
  const lt = cx + 4, lb = cyTop + 2;
  g.fillStyle = rgb(shade([205, 191, 166], hz, night ? 0.4 : 0.05));
  g.beginPath(); g.moveTo(lt - 4, lb); g.lineTo(lt + 4, lb); g.lineTo(lt + 3, lb - 18); g.lineTo(lt - 3, lb - 18); g.fill();
  g.fillRect(lt - 4.5, lb - 19.5, 9, 1.5);
  if (night) {
    const halo = g.createRadialGradient(lt, lb - 23, 0, lt, lb - 23, 16);
    halo.addColorStop(0, 'rgba(255,208,138,0.95)'); halo.addColorStop(1, 'rgba(255,208,138,0)');
    g.fillStyle = halo; g.fillRect(lt - 16, lb - 39, 32, 32);
  }
  g.fillStyle = night ? 'rgba(255,220,160,1)' : rgb([159, 184, 196]);
  g.fillRect(lt - 2.6, lb - 26, 5.2, 6.5);
  g.fillStyle = rgb(shade([111, 156, 138], hz, night ? 0.4 : 0));
  g.beginPath(); g.arc(lt, lb - 26, 3.2, Math.PI, 0); g.fill();
  g.fillRect(lt - 0.4, lb - 32, 0.8, 3);

  // the near corner: a dark kerb and a garden bank in the foreground's bottom left
  g.fillStyle = rgb(near);
  g.beginPath(); g.moveTo(0, H * 0.9); g.quadraticCurveTo(W * 0.12, H * 0.84, W * 0.26, H * 0.95); g.lineTo(W * 0.27, H); g.lineTo(0, H); g.fill();
  g.fillStyle = rgb(shade([200, 64, 126], near, night ? 0.75 : 0.25));
  for (const [x, y] of [[0.04, 0.9], [0.09, 0.88], [0.15, 0.9], [0.2, 0.93]]) { g.beginPath(); g.arc(W * x, H * y, 2.2, 0, Math.PI * 2); g.fill(); }
}
