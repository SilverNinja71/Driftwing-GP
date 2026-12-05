// Route layouts on the Solmara Coast. Each route is a stretch of the same region.

import { COVES, BASINS, GORGES, WATERFRONT_Z, shoreZ, naturalHeight, type Cove, type Gorge } from './region';
import type { RouteDef, RoutePoint, WingGateDef } from './track';

const coast = (x: number, d: number, y?: number): RoutePoint => ({ x, z: shoreZ(x) - d, y });

/** Road around the inland side of a water inlet (a cove or the harbour), leaving and rejoining
 *  the straight line z = zRoad, with the inlet's own radii plus a margin (radX, radZ). Also the
 *  wing gate that glides straight across the inlet's mouth, and points on that line before the
 *  detour and after it (so the run-up to the kicker and the landing are straight). */
function inletDetour(c: Cove, zRoad: number, radX: number, radZ: number, steps: number) {
  const a0 = Math.asin(Math.max(-0.9, Math.min(0.9, (c.z - zRoad) / radZ)));
  const at = (a: number): RoutePoint => ({ x: c.x + radX * Math.cos(a), z: c.z + radZ * Math.sin(a) });
  const pts: RoutePoint[] = [];
  const start = Math.PI + a0, end = 2 * Math.PI - a0;
  for (let i = 0; i <= steps; i++) pts.push(at(start + ((end - start) * i) / steps));
  const s = pts[0], e = pts[pts.length - 1];
  const dx = e.x - s.x, dz = e.z - s.z;
  const l = Math.hypot(dx, dz);
  const ux = dx / l, uz = dz / l;
  const gate: WingGateDef = { launch: [s.x - ux * 14, s.z - uz * 14], land: [e.x + ux * 24, e.z + uz * 24] };
  const before = (dist: number): RoutePoint => ({ x: s.x - ux * dist, z: s.z - uz * dist });
  const after = (dist: number): RoutePoint => ({ x: e.x + ux * dist, z: e.z + uz * dist });
  return { pts, gate, before, after };
}

/** Points around the inland side of a cove at road offset `d` from the shore, with a long
 *  straight run-up and run-out, plus the wing gate that glides across the cove's mouth. */
function coveDetour(c: Cove, d: number, steps = 7) {
  const k = 1.18 + 44 / c.rz;
  const r = inletDetour(c, shoreZ(c.x) - d, c.rx * (k + 0.25), c.rz * k, steps);
  return { pts: [r.before(130), r.before(55), ...r.pts, r.after(55), r.after(130)], gate: r.gate };
}

function corniche(): RouteDef {
  const c1 = coveDetour(COVES[0], 55);
  const c2 = coveDetour(COVES[1], 55);
  const points: RoutePoint[] = [
    coast(-3720, 80),
    coast(-3600, 62),
    coast(-3480, 88),
    coast(-3360, 66),
    coast(-3250, 70),
    ...c1.pts,
    coast(-2700, 70),
    coast(-2600, 108),
    coast(-2490, 84),
    coast(-2390, 140),
    coast(-2290, 225),
    coast(-2170, 255),
    coast(-2070, 205),
    coast(-2010, 120),
    ...c2.pts,
    coast(-1480, 92),
    coast(-1370, 68),
    coast(-1250, 105),
    coast(-1130, 78),
    coast(-1010, 118),
    coast(-890, 158),
    coast(-770, 178),
  ];
  return {
    id: 'corniche', name: 'Corniche Alta', area: 'Cliffs of Solmara', theme: 'cliff', closed: false,
    points, width: 13.5, barrier: 'guardrail', wingGates: [c1.gate, c2.gate], checkpointSpacing: 330, minY: 6,
    // past the finish line the coast road runs on: a long straight descent to the shore flat, then
    // a gentle right along the water (630 m; the first finisher stops 500 m past the line)
    runoff: { stopAt: 500, legs: [
      { len: 30, curv: 0.3, grade: -0.06 }, { len: 170, curv: 0.3, grade: -0.08 }, { len: 120, curv: 0.9, grade: -0.10 },
      { len: 80, curv: 1.8, grade: -0.04 }, { len: 100, curv: 1.8, grade: 0 }, { len: 130, curv: 1.0, grade: 0 },
    ] },
  };
}

function gullPoint(): RouteDef {
  // A loop around the lighthouse headland: coast road out, swinging inland round a cove (the
  // wing gate glides across its mouth, the lighthouse dead ahead), then the inland road back.
  const cove = coveDetour(COVES[2], 50);
  const pts: RoutePoint[] = [
    coast(880, 55), coast(1010, 45), ...cove.pts, coast(1580, 52), coast(1660, 60),
    coast(1760, 120), coast(1730, 230), coast(1620, 300), coast(1480, 330), coast(1330, 290),
    coast(1200, 330), coast(1060, 300), coast(940, 250), coast(850, 170),
  ];
  return {
    id: 'gull', name: 'Gull Point', area: 'Lighthouse headland', theme: 'headland', closed: true,
    points: pts, width: 14, barrier: 'stone', wingGates: [cove.gate], checkpointSpacing: 300, minY: 5,
  };
}

function portoLume(): RouteDef {
  // Harbour loop. The start is on the town road; the waterfront runs out over the bay on a
  // causeway, then swings round the harbour's quays while the wing gate jumps the harbour mouth.
  const b = BASINS[0];
  const quay = inletDetour(b, WATERFRONT_Z, b.rx + 18, b.rz + 18, 8);
  const pts: RoutePoint[] = [
    { x: 420, z: -182 }, { x: 300, z: -192 }, { x: 200, z: -178 }, { x: 128, z: -138 },
    { x: 82, z: -55 }, { x: 104, z: 10 }, quay.before(75), quay.before(30),
    ...quay.pts,
    quay.after(30), quay.after(70), { x: 505, z: 8 }, { x: 522, z: -70 }, { x: 486, z: -148 },
  ];
  return {
    id: 'porto', name: 'Porto Lume', area: 'Harbour town', theme: 'harbour', closed: true,
    points: pts, width: 13, barrier: 'stone', wingGates: [quay.gate], checkpointSpacing: 260, minY: 3.2,
  };
}

/** Road round the head of a gorge: off the line z = zRoad with a quarter turn of radius `turn`,
 *  up the near rim, round the head at radius r, down the far rim and back onto the line. Also
 *  the wing gate that glides straight across the gorge, and points on the line before the
 *  detour and after it. */
function gorgeDetour(g: Gorge, zRoad: number, r: number, turn: number) {
  const [hx, hz] = g.pts[0];
  const west = hx - r, east = hx + r;
  const pts: RoutePoint[] = [];
  for (let k = 0; k <= 3; k++) {
    const a = (Math.PI / 2) * (1 - k / 3);
    pts.push({ x: west - turn + turn * Math.cos(a), z: zRoad - turn + turn * Math.sin(a) });
  }
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * (1 + k / 6);
    pts.push({ x: hx + r * Math.cos(a), z: hz + r * Math.sin(a) });
  }
  for (let k = 0; k <= 3; k++) {
    const a = Math.PI * (1 - k / 6);
    pts.push({ x: east + turn + turn * Math.cos(a), z: zRoad - turn + turn * Math.sin(a) });
  }
  const gate: WingGateDef = { launch: [west - turn - 14, zRoad], land: [east + turn + 24, zRoad] };
  const before = (d: number): RoutePoint => ({ x: west - turn - d, z: zRoad });
  const after = (d: number): RoutePoint => ({ x: east + turn + d, z: zRoad });
  return { pts, gate, before, after };
}

/**
 * Heights for a route's control points from the ground smoothed along the road (a window of
 * plus or minus `window` metres), with the grade held under maxGrade: the road rides over the
 * forest's small bumps instead of following every one, and low cuttings and banks take up the
 * difference.
 */
function profiled(points: RoutePoint[], window = 70, maxGrade = 0.085): RoutePoint[] {
  const step = 4;
  const hs: number[] = [];
  const at: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) hs.push(naturalHeight(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n));
    at.push(hs.length);
  }
  const last = points[points.length - 1];
  hs.push(naturalHeight(last.x, last.z));
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j < 0 || j >= hs.length) continue;
      const wt = 1 - Math.abs(k) / (w + 1);
      sum += hs[j] * wt;
      cnt += wt;
    }
    return sum / cnt;
  });
  const lim = maxGrade * step;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < sm.length; i++) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = sm.length - 2; i >= 0; i--) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return points.map((p, i) => ({ ...p, y: p.y ?? sm[at[i]] }));
}

function greywater(): RouteDef {
  // An inland sprint through the pine forest above the Corniche: up out of the valley, across
  // the plateau and round the head of the Greywater gorge (the wing gate glides straight over
  // it), then down through the trees towards the coast.
  const gorge = gorgeDetour(GORGES[0], -880, 61, 32);
  // a hairpin: half a circle of radius r round (cx, cz), from angle a0 through a0 + span
  const hairpin = (cx: number, cz: number, r: number, a0: number, span: number): RoutePoint[] =>
    [0, 1, 2, 3, 4].map((k) => ({ x: cx + r * Math.cos(a0 + (span * k) / 4), z: cz + r * Math.sin(a0 + (span * k) / 4) }));
  const points: RoutePoint[] = profiled([
    { x: -3860, z: -745 }, { x: -3790, z: -748 }, { x: -3720, z: -752 }, { x: -3650, z: -758 },
    { x: -3585, z: -772 }, { x: -3525, z: -800 }, { x: -3475, z: -840 }, { x: -3420, z: -870 },
    { x: -3355, z: -878 }, { x: -3290, z: -862 }, { x: -3230, z: -835 }, { x: -3185, z: -795 },
    { x: -3135, z: -765 }, { x: -3070, z: -758 }, { x: -3010, z: -775 }, { x: -2960, z: -810 },
    { x: -2915, z: -855 }, { x: -2865, z: -890 }, { x: -2800, z: -905 }, { x: -2735, z: -893 },
    { x: -2675, z: -882 }, gorge.before(150), gorge.before(75), gorge.before(20),
    ...gorge.pts,
    gorge.after(55), gorge.after(130),
    { x: -2060, z: -893 }, { x: -2005, z: -920 }, { x: -1950, z: -945 }, { x: -1885, z: -955 },
    { x: -1820, z: -948 }, { x: -1760, z: -935 }, { x: -1700, z: -918 }, { x: -1640, z: -900 },
    ...hairpin(-1590, -862, 24, -Math.PI / 2, Math.PI),
    { x: -1650, z: -834 }, { x: -1720, z: -826 }, { x: -1790, z: -815 },
    ...hairpin(-1840, -782, 24, -Math.PI / 2, -Math.PI),
    { x: -1780, z: -754 }, { x: -1715, z: -746 }, { x: -1650, z: -735 }, { x: -1585, z: -722 },
    { x: -1515, z: -713 }, { x: -1445, z: -716 }, { x: -1375, z: -726 }, { x: -1305, z: -726 },
    { x: -1235, z: -716 }, { x: -1165, z: -704 },
  ], 50, 0.1);
  return {
    id: 'greywater', name: 'Greywater Pines', area: 'Forest above the coast', theme: 'forest', closed: false,
    points, width: 12.5, barrier: 'wood', wingGates: [gorge.gate], checkpointSpacing: 330, minY: 6, bridgeAbove: 12,
    // the gorge comes 40 s in and only once: start half charged, so a couple of drifts on the
    // climb are enough to fly it
    startWing: 0.5,
    // past the finish line the forest road runs on down through the pines, bending gently left
    // (650 m; the first finisher stops 530 m past the line)
    runoff: { stopAt: 530, legs: [
      { len: 80, curv: -0.4, grade: -0.025 }, { len: 150, curv: -0.5, grade: -0.04 }, { len: 100, curv: -0.8, grade: -0.10 },
      { len: 150, curv: -1.5, grade: -0.10 }, { len: 170, curv: -1.5, grade: -0.05 },
    ] },
  };
}

function halvard(): RouteDef {
  // A one-way hillclimb from the top of the pines to the col: four linked bends on the Flats
  // (the drift zone), the long left above Tarnside, the Wall, the Gap (the wing gate flies up
  // across the mouth of the tarn loop), then Col Hairpin and Chapel Hairpin round the chapel to the line.
  const points: RoutePoint[] = profiled([
    { x: -2250, z: -1384, y: 241.7 }, { x: -2250, z: -1420, y: 242.3 }, { x: -2250, z: -1456, y: 243.6 }, { x: -2252, z: -1494, y: 248 },
    { x: -2264, z: -1532 }, { x: -2290, z: -1563 }, { x: -2326, z: -1588 }, { x: -2356, z: -1622 },
    { x: -2362.6, z: -1629.5 }, { x: -2371.1, z: -1642.3 }, { x: -2376, z: -1656.8 }, { x: -2377.2, z: -1672.1 },
    { x: -2374.4, z: -1687.1 }, { x: -2368, z: -1701 }, { x: -2358.2, z: -1712.8 }, { x: -2343.6, z: -1726.4 },
    { x: -2333.6, z: -1738.5 }, { x: -2327.1, z: -1752.8 }, { x: -2324.5, z: -1768.2 }, { x: -2326, z: -1783.8 },
    { x: -2330.5, z: -1803.3 }, { x: -2332.1, z: -1817.6 }, { x: -2330.2, z: -1831.8 }, { x: -2324.9, z: -1845.2 },
    { x: -2316.7, z: -1856.9 }, { x: -2303.3, z: -1871.8 }, { x: -2295.1, z: -1882.8 }, { x: -2289, z: -1895.1 },
    { x: -2285.3, z: -1908.3 }, { x: -2284, z: -1922 }, { x: -2284, z: -1942 }, { x: -2286.1, z: -1960.7 },
    { x: -2292.4, z: -1978.4 }, { x: -2302.5, z: -1994.2 }, { x: -2315.9, z: -2007.4 }, { x: -2331.9, z: -2017.2 },
    { x: -2349.8, z: -2023.2 }, { x: -2368.5, z: -2025 }, { x: -2387.1, z: -2022.5 }, { x: -2404.7, z: -2015.9 },
    { x: -2420.4, z: -2005.6 }, { x: -2445, z: -1990 }, { x: -2470, z: -1977 }, { x: -2495, z: -1978 },
    { x: -2520, z: -1973 }, { x: -2545, z: -1965 }, { x: -2570, z: -1959 }, { x: -2595, z: -1957 },
    { x: -2615, z: -1962 }, { x: -2638, z: -1975 }, { x: -2662, z: -2002 }, { x: -2682, z: -2035 },
    { x: -2700, z: -2070 }, { x: -2714, z: -2105 }, { x: -2724, z: -2145 }, { x: -2729, z: -2188 },
    { x: -2716, z: -2230 }, { x: -2697, z: -2268 }, { x: -2703, z: -2310 }, { x: -2704, z: -2350 },
    { x: -2690, z: -2384 }, { x: -2670, z: -2405 }, { x: -2645, z: -2420 }, { x: -2615, z: -2426 },
    { x: -2580, z: -2446 }, { x: -2570, z: -2450.9 }, { x: -2559.9, z: -2455.8 }, { x: -2549.9, z: -2460.6 },
    { x: -2538.4, z: -2464.7 }, { x: -2526.2, z: -2466.2 }, { x: -2514.1, z: -2464.9 }, { x: -2502.5, z: -2461 },
    { x: -2492.1, z: -2454.6 }, { x: -2482.5, z: -2447.2 }, { x: -2472.9, z: -2439.7 }, { x: -2463.4, z: -2432.3 },
    { x: -2453.8, z: -2424.9 }, { x: -2444.2, z: -2417.4 }, { x: -2432.1, z: -2410.4 }, { x: -2418.6, z: -2407.1 },
    { x: -2404.7, z: -2407.6 }, { x: -2391.5, z: -2411.9 }, { x: -2379.9, z: -2419.6 }, { x: -2371, z: -2430.3 },
    { x: -2365.3, z: -2443 }, { x: -2363.4, z: -2456.8 }, { x: -2363, z: -2480 }, { x: -2363, z: -2500 },
    { x: -2363, z: -2522 }, { x: -2363, z: -2532.7 }, { x: -2363, z: -2543.3 }, { x: -2363, z: -2554 },
    { x: -2366.5, z: -2567 }, { x: -2376, z: -2576.5 }, { x: -2389, z: -2580 }, { x: -2399, z: -2580 },
    { x: -2409, z: -2580 }, { x: -2420.5, z: -2582.3 }, { x: -2430.2, z: -2588.8 }, { x: -2436.7, z: -2598.5 },
    { x: -2439, z: -2610 }, { x: -2436.7, z: -2621.5 }, { x: -2430.2, z: -2631.2 }, { x: -2420.5, z: -2637.7 },
    { x: -2409, z: -2640 }, { x: -2399, z: -2640 }, { x: -2389, z: -2640 }, { x: -2376, z: -2643.5 },
    { x: -2366.5, z: -2653 }, { x: -2363, z: -2666 }, { x: -2363, z: -2677.2 }, { x: -2363, z: -2688.5 },
    { x: -2363, z: -2699.7 }, { x: -2363, z: -2711 }, { x: -2361, z: -2723.4 }, { x: -2355.4, z: -2734.5 },
    { x: -2346.5, z: -2743.4 }, { x: -2335.4, z: -2749 }, { x: -2323, z: -2751 }, { x: -2313, z: -2751 },
    { x: -2301, z: -2754.2 }, { x: -2292.2, z: -2763 }, { x: -2289, z: -2775 }, { x: -2292.2, z: -2787 },
    { x: -2301, z: -2795.8 }, { x: -2313, z: -2799 }, { x: -2325, z: -2799 }, { x: -2336.5, z: -2801.3 },
    { x: -2346.2, z: -2807.8 }, { x: -2352.7, z: -2817.5 }, { x: -2355, z: -2829 }, { x: -2352.7, z: -2840.5 },
    { x: -2346.2, z: -2850.2 }, { x: -2336.5, z: -2856.7 }, { x: -2325, z: -2859 }, { x: -2313.1, z: -2859 },
    { x: -2301.2, z: -2859 }, { x: -2289.4, z: -2859 }, { x: -2277.5, z: -2859 }, { x: -2265.6, z: -2859 },
    { x: -2253.7, z: -2859 }, { x: -2241.9, z: -2859 }, { x: -2230, z: -2859 },
  ], 50, 0.11);
  return {
    id: 'halvard', name: 'Halvard Pass', area: 'Mountain pass above the forest', theme: 'mountain', closed: false,
    points, width: 13, barrier: 'wood',
    // timber rails in the pines, granite walls from where the forest ends
    barrierZones: [{ from: 300, to: 2610, kind: 'stone' }],
    // launch at the top of the Gap, fly up across the mouth of the tarn loop, land on the straight
    // before the Kink; the Gap climbs out of a slow corner, so this gate stays open down to 20 m/s
    wingGates: [{ launch: [-2363, -2540], land: [-2363, -2690], minSpeed: 20 }],
    checkpointSpacing: 330, minY: 6, bridgeAbove: 12,
    // the gate comes about 70 s in, after the Flats: start 40 % charged
    startWing: 0.4,
    // the Flats and the Rim: drift points count double
    driftZones: [{ from: 272, to: 870, name: 'The Flats and the Rim' }],
    // past the line the col road runs on, along an embankment across the gully between stone
    // walls, then left along the north flank, easing down (260 m; the first finisher stops 180 m
    // past the line). Before, the road ended 30 m after the line and cars dropped off the col.
    runoff: { stopAt: 180, bridgeAbove: 18, legs: [
      { len: 30, curv: 0, grade: -0.085 }, { len: 50, curv: -2.5, grade: -0.085 }, { len: 50, curv: -4.5, grade: -0.03 },
      { len: 50, curv: -4.5, grade: -0.03 }, { len: 80, curv: -1.5, grade: -0.05 },
    ] },
  };
}

export const ROUTES: Record<string, () => RouteDef> = {
  corniche,
  gull: gullPoint,
  porto: portoLume,
  greywater,
  halvard,
};

export const ROUTE_ORDER = ['corniche', 'porto', 'gull', 'greywater', 'halvard'];
