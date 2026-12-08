// Top-down maps of Chomolungma (north up): hillshaded land coloured by biome, the cloud deck, both
// routes, the wing gates, ramps, rings, crowds and landmarks. Writes PNGs next to LAYOUT.md.
import { Img, text } from './png';
import { naturalHeight, biomeAt, CLOUD_Y, type EverestBiome } from './everestTerrain';
import { tracks, places } from './place';
import { PLAN } from './everestShape';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest/';
const COL: Record<EverestBiome, number[]> = {
  pasture: [150, 150, 110], moraine: [140, 130, 120], rock: [96, 92, 96], snow: [236, 240, 246], glacier: [200, 222, 236],
  icefall: [180, 222, 240], icecap: [214, 234, 248], tarn: [64, 196, 200], crevasse: [30, 70, 140], rift: [20, 30, 70],
};

function render(file: string, x0: number, x1: number, z0: number, z1: number, mpp: number, detail: boolean) {
  const W = Math.round((x1 - x0) / mpp), H = Math.round((z1 - z0) / mpp);
  const img = new Img(W, H);
  const hs = new Float32Array((W + 1) * (H + 1));
  const T = tracks.windhorse;
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const x = x0 + i * mpp, z = z0 + j * mpp;
    hs[j * (W + 1) + i] = detail ? T.terrainHeight(x, z) : naturalHeight(x, z);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * mpp, z = z0 + j * mpp;
    const h = hs[j * (W + 1) + i];
    const dx = (hs[j * (W + 1) + i + 1] - h) / mpp, dz = (hs[(j + 1) * (W + 1) + i] - h) / mpp;
    // light from the north-west, high
    const nx = -dx, nz = -dz, l = Math.hypot(nx, 1, nz);
    const shade = Math.max(0.25, Math.min(1.25, (0.55 * -nx * 0.7 + 0.55 * -nz * 0.7 + 0.8) / l + 0.25));
    let c: number[];
    if (h < CLOUD_Y) c = [226, 232, 242];
    else c = COL[biomeAt(x, z, h)];
    const s = h < CLOUD_Y ? 1 : shade;
    // contour every 50 m (every 100 m on the area map)
    const step = detail ? 50 : 100;
    const k = Math.floor(h / step) !== Math.floor(hs[j * (W + 1) + i + 1] / step) || Math.floor(h / step) !== Math.floor(hs[(j + 1) * (W + 1) + i] / step);
    img.set(i, j, c.map((v) => Math.max(0, Math.min(255, v * s * (k && h > CLOUD_Y ? 0.82 : 1)))));
  }
  const px = (x: number) => (x - x0) / mpp, pz = (z: number) => (z - z0) / mpp;
  const road = (tr: any, col: number[], w: number) => {
    const n = tr.closed ? tr.n : tr.n - 1;
    for (let i = 0; i < n; i++) { const k = tr.idx(i + 1); img.line(px(tr.x[i]), pz(tr.z[i]), px(tr.x[k]), pz(tr.z[k]), col, w); }
  };
  const rw = Math.max(0, Math.round(5 / mpp));
  road(tracks.basecamp, [250, 200, 40], rw);
  road(tracks.windhorse, [220, 40, 40], rw);
  for (const tr of [tracks.windhorse, tracks.basecamp]) for (const g of tr.gates) img.line(px(g.start[0]), pz(g.start[2]), px(g.target[0]), pz(g.target[2]), [40, 230, 255], Math.max(1, rw - 1));
  if (detail) {
    for (const p of places) {
      const col = p.kind === 'crowd' ? [255, 140, 0] : p.kind === 'ramp' ? [40, 200, 60] : p.kind === 'ring' ? [0, 255, 255] : p.kind === 'zone' ? [120, 60, 160] : [230, 0, 200];
      if (p.kind === 'zone' || p.r > 25) { for (let a = 0; a < 6.283; a += 0.02) img.set(px(p.x + p.r * Math.cos(a)), pz(p.z + p.r * Math.sin(a)), col); }
      else img.dot(px(p.x), pz(p.z), col, Math.max(2, Math.round(p.r / mpp)));
    }
    const labels: [string, number, number][] = [
      ['START GOMPA', 20, 70], ['STUPA', 34, -96], ['T1', 40, -470], ['YAK BENDS', 110, -640], ['BASE CAMP', 225, -960], ['KICKER', 205, -1153],
      ['TARN', -250, -1000], ['TARN GATE', -40, -945], ['SNOUT', -120, -1430], ['SERAC', 180, -1380], ['CREVASSE GATE', 175, -1820],
      ['ICEFALL', -150, -2200], ['THE STAIRS', 250, -2200], ['PORTAL', 228, -2486], ['BLUE CATHEDRAL', 30, -2700], ['SKY GATE', 30, -2885],
      ['SKY RIFT', 0, -2945], ['ROOF COL', 150, -3300], ['MANI SWEEP', -150, -560], ['SNOUT HAIRPIN', 60, -1330],
    ];
    for (const [s, x, z] of labels) text(img, px(x), pz(z), s, [10, 10, 10], 2);
    // scale bar: 200 m
    img.line(10, H - 14, 10 + 200 / mpp, H - 14, [0, 0, 0], 1); text(img, 12, H - 32, '200 M', [0, 0, 0], 2);
  } else {
    const labels: [string, number, number][] = [['SUMMIT 1200', -60, -6000], ['THE WALL', 900, -5250], ['WEST SPIRE', -1600, -4250], ['LANTERN', 700, 3300], ['CWM', -700, -3300], ['EAST CWM', 600, -3400], ['VALLEY', -250, -1000], ['CLOUD SEA', 1500, 800], ['SPUR', 500, -2700]];
    for (const [s, x, z] of labels) text(img, px(x), pz(z), s, [10, 10, 10], 2);
    img.line(10, H - 14, 10 + 1000 / mpp, H - 14, [0, 0, 0], 1); text(img, 12, H - 32, '1 KM', [0, 0, 0], 2);
  }
  img.save(OUT + file);
  console.log(`wrote ${OUT + file} (${W}x${H})`);
}
const t0 = Date.now();
render('map-everest-routes.png', -420, 520, -3440, 140, 2, true);
render('map-everest-area.png', -3200, 3600, -7600, 3600, 12, false);
console.log(`${Date.now() - t0} ms`);
