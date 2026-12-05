// A travel-poster postcard drawn in code: the event's sky at its start hour, the sun or moon,
// the sea and a silhouette of the route (cliffs, the lighthouse cape or the harbour). Shown
// until fal.ai's postcards are baked, and behind them while they load.

const SKY: [number, number[], number[]][] = [
  // hour, zenith, horizon
  [0, [8, 12, 30], [26, 34, 70]],
  [4.8, [14, 20, 48], [52, 50, 96]],
  [5.6, [70, 82, 140], [236, 140, 110]],
  [6.6, [96, 150, 214], [250, 206, 150]],
  [8.5, [70, 146, 222], [178, 214, 236]],
  [16.4, [64, 138, 214], [190, 216, 232]],
  [18, [86, 120, 186], [250, 190, 112]],
  [19.3, [60, 64, 128], [242, 118, 96]],
  [20.3, [30, 30, 74], [128, 74, 120]],
  [21.4, [10, 14, 36], [34, 36, 78]],
  [24, [8, 12, 30], [26, 34, 70]],
];

function skyColours(h: number): [number[], number[]] {
  h = ((h % 24) + 24) % 24;
  let k = 0;
  while (k < SKY.length - 2 && SKY[k + 1][0] < h) k++;
  const a = SKY[k], b = SKY[k + 1];
  const t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  const mix = (p: number[], q: number[]) => p.map((v, i) => v + (q[i] - v) * t);
  return [mix(a[1], b[1]), mix(a[2], b[2])];
}

const rgb = (c: number[], a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`;
const shade = (c: number[], into: number[], t: number) => c.map((v, i) => v + (into[i] - v) * t);

/** Sun height (-1..1) and how far across the sky it is (0 dawn .. 1 dusk). */
function sunAt(h: number) {
  const day = (h - 6.2) / 12.6;
  return { elev: Math.sin(day * Math.PI), across: day };
}

export function drawPostcard(canvas: HTMLCanvasElement, theme: string, hour: number, weather: string) {
  const W = canvas.width, H = canvas.height;
  const g = canvas.getContext('2d')!;
  const [zen, hor] = skyColours(hour);
  const grey = weather === 'Storm' || weather === 'Showers' ? 0.45 : weather === 'Mist' ? 0.3 : weather === 'Low cloud' ? 0.2 : 0;
  const z = shade(zen, [120, 126, 136], grey), hz = shade(hor, [150, 154, 160], grey);
  const horizon = H * 0.62;
  // sky
  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgb(z));
  sky.addColorStop(1, rgb(hz));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, horizon + 1);
  const { elev, across } = sunAt(hour);
  const night = elev < -0.05;
  if (night) {
    // stars and a moon
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * horizon * 0.85, r = rnd() * 1.3 + 0.3;
      g.globalAlpha = (0.3 + rnd() * 0.7) * (1 - grey);
      g.fillRect(x, y, r, r);
    }
    g.globalAlpha = 1;
    const mx = W * 0.74, my = H * 0.22, mr = H * 0.07;
    const glow = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    glow.addColorStop(0, 'rgba(220,228,255,0.35)');
    glow.addColorStop(1, 'rgba(220,228,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, horizon);
    g.fillStyle = '#eef1ff';
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgb(z);
    g.beginPath(); g.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, Math.PI * 2); g.fill();
  } else {
    const sx = W * (0.12 + 0.76 * Math.min(1, Math.max(0, across)));
    const sy = horizon - Math.max(-0.05, elev) * horizon * 0.9;
    const low = 1 - Math.min(1, Math.max(0, elev * 2.2));
    const glow = g.createRadialGradient(sx, sy, 0, sx, sy, H * (0.5 + low * 0.5));
    glow.addColorStop(0, `rgba(255,${Math.round(236 - 70 * low)},${Math.round(190 - 110 * low)},${0.85 * Math.max(0.1, 1 - grey * 1.9)})`);
    glow.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, horizon);
    g.fillStyle = `rgba(255,${Math.round(246 - 60 * low)},${Math.round(220 - 120 * low)},${Math.max(0.12, 1 - grey * 1.9)})`;
    g.beginPath(); g.arc(sx, sy, H * 0.075, 0, Math.PI * 2); g.fill();
  }
  // clouds: long soft bands
  g.fillStyle = rgb(shade(hz, [255, 255, 255], 0.35), 0.18 + grey * 0.5);
  for (const [cx, cy, w] of [[0.2, 0.3, 0.32], [0.62, 0.18, 0.4], [0.86, 0.38, 0.22]]) {
    g.beginPath(); g.ellipse(W * cx, H * cy, W * w * 0.5, H * 0.025, 0, 0, Math.PI * 2); g.fill();
  }
  // sea
  const seaTop = shade(hz, [20, 70, 96], 0.55), seaBot = shade(z, [6, 22, 38], 0.6);
  const sea = g.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, rgb(seaTop));
  sea.addColorStop(1, rgb(seaBot));
  g.fillStyle = sea;
  g.fillRect(0, horizon, W, H - horizon);
  // glitter under the sun or moon
  const gx = night ? W * 0.74 : W * (0.12 + 0.76 * Math.min(1, Math.max(0, across)));
  g.fillStyle = night ? 'rgba(220,228,255,0.35)' : 'rgba(255,226,170,0.55)';
  for (let i = 0; i < 14; i++) {
    const y = horizon + 3 + i * (H - horizon) / 14;
    const w = (6 + i * 5) * (W / 640) * (0.6 + 0.4 * Math.sin(i * 2.3));
    g.fillRect(gx - w / 2 + Math.sin(i * 1.7) * 8, y, w, 1.2 + i * 0.12);
  }
  // land, a step darker than the horizon haze
  const land = shade(hz, [10, 14, 22], night ? 0.82 : 0.66);
  const near = shade(hz, [8, 10, 16], night ? 0.9 : 0.8);
  g.fillStyle = rgb(land);
  if (theme === 'cliff') {
    // headlands fading into the distance, then the cliff and its road on the left
    g.fillStyle = rgb(shade(hz, land, 0.45));
    g.beginPath(); g.moveTo(W * 0.55, horizon); g.quadraticCurveTo(W * 0.72, horizon - H * 0.1, W * 0.9, horizon - H * 0.03); g.lineTo(W, horizon); g.fill();
    g.fillStyle = rgb(near);
    g.beginPath();
    g.moveTo(0, H); g.lineTo(0, H * 0.08); g.quadraticCurveTo(W * 0.18, H * 0.12, W * 0.26, H * 0.4);
    g.quadraticCurveTo(W * 0.32, H * 0.62, W * 0.44, H * 0.78); g.lineTo(W * 0.5, H); g.fill();
    g.strokeStyle = 'rgba(255,214,150,0.55)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, H * 0.5); g.quadraticCurveTo(W * 0.2, H * 0.48, W * 0.36, H * 0.66); g.stroke();
    for (const [x, y, s] of [[0.06, 0.12, 1], [0.13, 0.1, 0.8], [0.19, 0.2, 0.9]]) {
      g.beginPath(); g.ellipse(W * x, H * y, W * 0.03 * s, H * 0.05 * s, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(W * x - 1, H * y, 2, H * 0.07);
    }
  } else if (theme === 'headland') {
    g.beginPath();
    g.moveTo(W * 0.42, H); g.quadraticCurveTo(W * 0.56, horizon - H * 0.12, W * 0.78, horizon - H * 0.16);
    g.quadraticCurveTo(W * 0.92, horizon - H * 0.17, W, horizon - H * 0.08); g.lineTo(W, H); g.fill();
    // the lighthouse
    const lx = W * 0.8, base = horizon - H * 0.16, th = H * 0.36;
    g.fillStyle = rgb(shade(near, [240, 240, 240], night ? 0.15 : 0.75));
    g.beginPath(); g.moveTo(lx - W * 0.012, base); g.lineTo(lx - W * 0.008, base - th); g.lineTo(lx + W * 0.008, base - th); g.lineTo(lx + W * 0.012, base); g.fill();
    g.fillStyle = night ? '#ffe7a8' : '#c8402f';
    g.fillRect(lx - W * 0.011, base - th - H * 0.05, W * 0.022, H * 0.05);
    if (night) {
      const beam = g.createLinearGradient(lx, 0, lx - W * 0.4, 0);
      beam.addColorStop(0, 'rgba(255,236,180,0.45)');
      beam.addColorStop(1, 'rgba(255,236,180,0)');
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(lx, base - th - H * 0.025); g.lineTo(lx - W * 0.45, base - th - H * 0.12); g.lineTo(lx - W * 0.45, base - th + H * 0.06); g.fill();
    }
  } else if (theme === 'forest') {
    // ridges of pines one behind another (they hide the sea), a road climbing in switchbacks
    // and the dark slot of a gorge
    const ridge = (base: number, amp: number, col: number[], seed: number, trees: number, size: number) => {
      g.fillStyle = rgb(col);
      const pts: [number, number][] = [];
      g.beginPath(); g.moveTo(0, H);
      for (let i = 0; i <= 24; i++) {
        const x = (W * i) / 24, y = base - amp * (0.5 + 0.5 * Math.sin(i * 0.55 + seed) * Math.sin(i * 0.23 + seed * 2));
        pts.push([x, y]); g.lineTo(x, y);
      }
      g.lineTo(W, H); g.fill();
      for (let k = 0; k < trees; k++) {
        const t = (k * 0.618 + seed) % 1, i = Math.min(23, Math.floor(t * 24)), f = t * 24 - i;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
        const h = H * size * (0.7 + ((k * 7) % 5) * 0.1);
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.26, y + 2); g.lineTo(x + h * 0.26, y + 2); g.fill();
      }
    };
    ridge(horizon - H * 0.04, H * 0.14, shade(hz, land, 0.45), 0.3, 0, 0);
    ridge(horizon + H * 0.03, H * 0.1, land, 1.7, 60, 0.035);
    ridge(horizon + H * 0.16, H * 0.08, near, 3.1, 34, 0.06);
    g.strokeStyle = night ? 'rgba(255,214,150,0.45)' : 'rgba(236,222,196,0.6)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(W * 0.08, H); g.quadraticCurveTo(W * 0.34, H * 0.86, W * 0.24, H * 0.8);
    g.quadraticCurveTo(W * 0.12, H * 0.74, W * 0.36, H * 0.71); g.stroke();
    g.fillStyle = rgb(shade(near, [0, 0, 0], 0.5));
    g.beginPath(); g.moveTo(W * 0.5, H * 0.77); g.lineTo(W * 0.58, H * 0.77); g.lineTo(W * 0.72, H); g.lineTo(W * 0.44, H); g.fill();
    g.fillStyle = rgb(shade(hz, [30, 70, 66], 0.6));
    g.beginPath(); g.moveTo(W * 0.535, H * 0.8); g.lineTo(W * 0.55, H * 0.8); g.lineTo(W * 0.62, H); g.lineTo(W * 0.54, H); g.fill();
    g.fillStyle = rgb(shade(near, [0, 0, 0], 0.35));
    for (const [x, s] of [[0.03, 1.3], [0.1, 0.95], [0.9, 1.1], [0.975, 1.4]]) {
      const h = H * 0.42 * s;
      g.beginPath(); g.moveTo(W * x, H - h); g.lineTo(W * x - h * 0.24, H); g.lineTo(W * x + h * 0.24, H); g.fill();
    }
  } else if (theme === 'mountain') {
    // snow-capped peaks over the haze, a dark tarn, and the road climbing in hairpins to a chapel
    // on the col; the ranges cover the sea and its glitter, drawn below the horizon for every theme
    const range = (pts: [number, number][], col: number[]) => {
      g.fillStyle = rgb(col);
      g.beginPath(); g.moveTo(0, H);
      for (const [x, y] of pts) g.lineTo(W * x, H * y);
      g.lineTo(W, H); g.fill();
    };
    range([[0, 0.5], [0.18, 0.36], [0.3, 0.44], [0.52, 0.2], [0.62, 0.3], [0.8, 0.26], [1, 0.42]], shade(hz, land, 0.5));
    g.fillStyle = rgb(shade([246, 248, 252], hz, night ? 0.75 : 0.2)); // the Horn's snowfield
    g.beginPath(); g.moveTo(W * 0.47, H * 0.26); g.lineTo(W * 0.52, H * 0.2); g.lineTo(W * 0.575, H * 0.27);
    g.lineTo(W * 0.54, H * 0.25); g.lineTo(W * 0.5, H * 0.28); g.fill();
    range([[0, 0.62], [0.25, 0.55], [0.5, 0.66], [0.75, 0.58], [1, 0.64]], land);
    range([[0, 0.8], [0.3, 0.74], [0.6, 0.84], [1, 0.78]], near);
    g.fillStyle = rgb(shade(hz, [20, 40, 46], 0.7)); // the tarn
    g.beginPath(); g.ellipse(W * 0.3, H * 0.86, W * 0.1, H * 0.03, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = night ? 'rgba(255,214,150,0.45)' : 'rgba(236,222,196,0.65)'; // the road's hairpins
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(W * 0.62, H); g.lineTo(W * 0.5, H * 0.9); g.lineTo(W * 0.66, H * 0.82);
    g.lineTo(W * 0.52, H * 0.74); g.lineTo(W * 0.64, H * 0.66); g.stroke();
    g.fillStyle = rgb(shade(near, [154, 149, 140], night ? 0.15 : 0.7)); // the granite chapel, on the ridge line
    g.fillRect(W * 0.655, H * 0.62, W * 0.02, H * 0.035);
    g.fillStyle = rgb(shade(near, [62, 66, 72], night ? 0.15 : 0.7)); // its slate roof
    g.beginPath(); g.moveTo(W * 0.652, H * 0.62); g.lineTo(W * 0.665, H * 0.6); g.lineTo(W * 0.678, H * 0.62); g.fill();
  } else {
    // harbour: a quay of pastel houses with lit windows after dark, boats in front
    g.fillStyle = rgb(near);
    g.fillRect(0, horizon + H * 0.12, W * 0.62, H);
    const pastel = [[236, 178, 140], [240, 214, 150], [170, 200, 214], [232, 160, 160], [200, 216, 170]];
    let x = 0, i = 0;
    while (x < W * 0.6) {
      const w = W * (0.05 + ((i * 37) % 5) * 0.008), h = H * (0.16 + ((i * 53) % 4) * 0.045);
      const c = shade(pastel[i % pastel.length], hz, 0.25);
      g.fillStyle = rgb(shade(c, [10, 12, 20], night ? 0.75 : 0.28));
      g.fillRect(x, horizon + H * 0.12 - h, w - 2, h);
      g.fillStyle = rgb(shade(c, [60, 30, 20], night ? 0.8 : 0.45));
      g.beginPath(); g.moveTo(x - 2, horizon + H * 0.12 - h); g.lineTo(x + w / 2 - 1, horizon + H * 0.12 - h - H * 0.04); g.lineTo(x + w, horizon + H * 0.12 - h); g.fill();
      if (night || hour > 19 || hour < 6.5) {
        g.fillStyle = 'rgba(255,214,140,0.85)';
        for (let k = 0; k < 2; k++) g.fillRect(x + w * (0.25 + k * 0.35), horizon + H * 0.12 - h * 0.6, w * 0.14, h * 0.16);
      }
      x += w;
      i++;
    }
    g.fillStyle = rgb(shade(near, [0, 0, 0], 0.3));
    for (const bx of [0.68, 0.8]) {
      g.beginPath(); g.moveTo(W * bx, H * 0.88); g.lineTo(W * (bx + 0.08), H * 0.88); g.lineTo(W * (bx + 0.065), H * 0.94); g.lineTo(W * (bx + 0.012), H * 0.94); g.fill();
      g.fillRect(W * (bx + 0.035), H * 0.8, 2, H * 0.08);
    }
  }
  // low cloud: one soft band across the ranges' middle, under the peaks
  if (weather === 'Low cloud') {
    const c = g.createLinearGradient(0, H * 0.3, 0, H * 0.7);
    c.addColorStop(0, 'rgba(232,235,240,0)');
    c.addColorStop(0.5, 'rgba(232,235,240,0.55)');
    c.addColorStop(1, 'rgba(232,235,240,0)');
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
  }
  // mist
  if (weather === 'Mist') {
    const m = g.createLinearGradient(0, horizon - H * 0.2, 0, H);
    m.addColorStop(0, 'rgba(230,232,236,0)');
    m.addColorStop(0.4, 'rgba(230,232,236,0.5)');
    m.addColorStop(1, 'rgba(230,232,236,0.15)');
    g.fillStyle = m;
    g.fillRect(0, 0, W, H);
  }
  if (weather === 'Storm' || weather === 'Showers') {
    g.strokeStyle = 'rgba(210,220,235,0.18)';
    g.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 97) % W), y = ((i * 53) % H);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke();
    }
  }
}
