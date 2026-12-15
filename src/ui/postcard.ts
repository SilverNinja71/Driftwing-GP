// A travel-poster postcard drawn in code: the event's sky at its start hour, the sun or moon,
// the water and the city's silhouette of the route (each city's art module draws its own). Shown
// on its own until a build has a baked postcard (public/art, postcard_<route>), and behind it
// while it loads.

import type { PostcardScene } from '../cities/artTypes';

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

/** The postcard of an event: its sky at `hour`, its weather, and the land a city draws for the
 *  route (`drawLand`, from its art module; hills when it has none). `sun` puts the sun at a spot on
 *  the card (fractions of its width and height) instead of across the sky by the hour. */
export function drawPostcard(canvas: HTMLCanvasElement, drawLand: ((s: PostcardScene) => void) | null, hour: number, weather: string, sun?: { x: number; y: number }) {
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
    // a crescent: the disc less a bite, so the glow shows where the bite is (not a dark disc)
    g.save();
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#eef1ff';
    g.beginPath(); g.arc(mx, my, mr + 2, 0, Math.PI * 2); // past the clip, so its edge leaves no ring
    g.moveTo(mx + mr * 1.35, my - mr * 0.2); g.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, Math.PI * 2);
    g.fill('evenodd');
    g.restore();
  } else {
    const sx = sun ? W * sun.x : W * (0.12 + 0.76 * Math.min(1, Math.max(0, across)));
    const sy = sun ? H * sun.y : horizon - Math.max(-0.05, elev) * horizon * 0.9;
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
  const gx = night ? W * 0.74 : sun ? W * sun.x : W * (0.12 + 0.76 * Math.min(1, Math.max(0, across)));
  g.fillStyle = night ? 'rgba(220,228,255,0.35)' : 'rgba(255,226,170,0.55)';
  for (let i = 0; i < 14; i++) {
    const y = horizon + 3 + i * (H - horizon) / 14;
    const w = (6 + i * 5) * (W / 640) * (0.6 + 0.4 * Math.sin(i * 2.3));
    g.fillRect(gx - w / 2 + Math.sin(i * 1.7) * 8, y, w, 1.2 + i * 0.12);
  }
  // land, a step darker than the horizon haze
  const land = shade(hz, [10, 14, 22], night ? 0.82 : 0.66);
  const near = shade(hz, [8, 10, 16], night ? 0.9 : 0.8);
  // the land: the city's own silhouette of the route, or hills to the horizon
  const scene: PostcardScene = { g, W, H, horizon, night, haze: hz, water: seaTop, land, near, rgb, shade };
  if (drawLand) drawLand(scene);
  else {
    g.fillStyle = rgb(land);
    g.beginPath(); g.moveTo(0, horizon + 2);
    g.quadraticCurveTo(W * 0.25, horizon - H * 0.12, W * 0.5, horizon - H * 0.04);
    g.quadraticCurveTo(W * 0.75, horizon - H * 0.1, W, horizon - H * 0.02);
    g.lineTo(W, horizon + 2); g.fill();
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
