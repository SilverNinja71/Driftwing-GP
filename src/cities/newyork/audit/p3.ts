// P3's checks (CITY.md 7.1 and 15): empty = fine. Never imported by game code. Builds the Granite
// Bridge, the approaches and the bascule for each route exactly as the game does, with the trace on,
// and measures every part's bounding box against both routes' roads:
//  - nothing over either route's asphalt is lower than road + 4.8 m (+ 16 m inside a ramp's flight
//    zone), and nothing stands in either race corridor (road half-width + shoulder) above the road;
//  - every under-deck support stands under a deck (no higher than the road over it, within the
//    deck's footprint); nothing but the towers stands in the river under the bridge;
//  - the bridge's numbers: about 220 hangers, 44 lamps, 4 steady aviation lights at the saddles,
//    the bascule's 1 Hz amber warning lights; the triangle and draw budget (CITY.md 12).

import { Track } from '../../../world/track';
import { rampFlightZones } from '../../../world/placements';
import { PRESETS } from '../../../render/quality';
import { ROUTES } from '../routes';
import { nyNaturalHeight } from '../land';
import { Kit, TileSink, HeroSink, makeMaterials, type NyCtx } from '../art/core';
import { granite } from '../art/granite';
import { approaches, P3_TRACE, roadTop, type P3Part } from '../art/approaches';
import { bascule } from '../art/bascule';

export interface P3Build {
  route: string;
  parts: P3Part[];
  ctx: NyCtx;
  tris: { heroNear: number; heroFar: number; lattice: number; tiles: number; sectors: number; tileCount: number };
}

let TRACKS: Record<string, Track> | null = null;
export function p3Tracks(): Record<string, Track> {
  if (!TRACKS) TRACKS = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, new Track(r())]));
  return TRACKS;
}

/** Build P3's three modules for one route, as the game does, with the trace on. */
export function buildP3(route: string, preset = PRESETS.medium): P3Build {
  const tracks = p3Tracks();
  const c: NyCtx = {
    track: tracks[route], route, preset, shadows: false, mats: makeMaterials(),
    tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
    glows: [], lights: [], neon: [], bands: [], tracks,
  };
  P3_TRACE.on = true;
  P3_TRACE.parts = [];
  try {
    granite(c); approaches(c); bascule(c);
  } finally {
    P3_TRACE.on = false;
  }
  const parts = P3_TRACE.parts;
  P3_TRACE.parts = [];
  c.mats.city.dispose(); c.mats.lattice.dispose();
  let tiles = 0, sectors = 0;
  for (const t of c.tiles.near.values()) tiles += t.kit.triangles;
  for (const k of c.tiles.far.values()) sectors += k.triangles;
  return {
    route, parts, ctx: c,
    tris: { heroNear: c.heroes.nearKit.triangles, heroFar: c.heroes.farKit.triangles, lattice: c.lattice.triangles, tiles, sectors, tileCount: c.tiles.near.size },
  };
}

interface Hit { i: number; lat: number }
/** Every sample of t whose cross-section passes (x, z) (within half a sample along the road). */
function roadsAt(t: Track, x: number, z: number, out: Hit[]) {
  out.length = 0;
  t.forEachSampleNear(x, z, 20, (i) => {
    const dx = x - t.x[i], dz = z - t.z[i];
    if (Math.abs(dx * t.tx[i] + dz * t.tz[i]) > t.ds * 0.5 + 1e-3) return;
    out.push({ i, lat: dx * t.rx[i] + dz * t.rz[i] });
  });
  return out;
}

function inFlight(t: Track, i: number, zones: { from: number; to: number }[]) {
  const s = i * t.ds, L = t.n * t.ds;
  return zones.some((z) => (s >= z.from && s <= z.to) || (t.closed && s + L >= z.from && s + L <= z.to));
}

/** Plan points over a part's box: corners, edge midpoints, centre, and every 2 m on long boxes. */
function planPoints(p: P3Part): [number, number][] {
  const nx = Math.max(2, Math.min(40, Math.ceil((p.x1 - p.x0) / 2))), nz = Math.max(2, Math.min(40, Math.ceil((p.z1 - p.z0) / 2)));
  const pts: [number, number][] = [];
  for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) {
    if (a > 0 && a < nx && b > 0 && b < nz && (nx * nz > 64)) continue; // the box's rim only, on big boxes
    pts.push([p.x0 + ((p.x1 - p.x0) * a) / nx, p.z0 + ((p.z1 - p.z0) * b) / nz]);
  }
  pts.push([(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2]);
  return pts;
}

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  const tracks = p3Tracks();
  const zones = Object.fromEntries(Object.entries(tracks).map(([id, t]) => [id, rampFlightZones(t.def)]));
  const hits: Hit[] = [];
  for (const route of Object.keys(tracks)) {
    const b = buildP3(route);
    const tag = route.replace('newyork-', '');
    let reported = 0;
    const report = (m: string) => { if (reported++ < 12) out.push(`${tag}: ${m}`); };
    for (const p of b.parts) {
      const pts = planPoints(p);
      // 1. clearance over the asphalt and the corridors of both routes: quads point by point, other
      //    parts by their box
      for (const t of Object.values(tracks)) {
        const z = zones[t.def.id];
        const msg = (x: number, y: number, zz: number, h: Hit, ry: number, clear: number) => report(`${p.kind} (${x.toFixed(1)}, ${y.toFixed(1)}, ${zz.toFixed(1)}) [${p.y0.toFixed(1)}..${p.y1.toFixed(1)}] over ${t.def.id.replace('newyork-', '')} s ${(h.i * t.ds).toFixed(0)} lat ${h.lat.toFixed(1)} (road ${ry.toFixed(1)}, needs +${clear})`);
        if (p.q) {
          // a quad (4 corners) or an oriented box (4 bottom corners, then 4 top ones)
          const q = p.q, box = q.length === 24;
          const n = Math.max(2, Math.min(16, Math.ceil(Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) / 0.8)));
          const m = Math.max(2, Math.min(16, Math.ceil(Math.hypot(q[9] - q[0], q[10] - q[1], q[11] - q[2]) / 0.8)));
          let done = false;
          for (let a = 0; a <= n && !done; a++) for (let b2 = 0; b2 <= m && !done; b2++) {
            const u = a / n, v = b2 / m;
            const P = (k: number) => (1 - u) * (1 - v) * q[k] + u * (1 - v) * q[3 + k] + u * v * q[6 + k] + (1 - u) * v * q[9 + k];
            const x = P(0), zz = P(2);
            const ya = P(1), yb = box ? P(13) : ya;
            for (const h of roadsAt(t, x, zz, hits)) {
              const hw = t.halfW[h.i];
              if (Math.abs(h.lat) >= hw + t.shoulder - 0.15) continue;
              const ry = roadTop(t, h.i, h.lat);
              const clear = Math.abs(h.lat) < hw && inFlight(t, h.i, z) ? 16 : 4.8;
              if (Math.max(ya, yb) > ry + 0.3 && Math.min(ya, yb) < ry + clear) { msg(x, Math.max(ya, yb), zz, h, ry, clear); done = true; break; }
            }
          }
          continue;
        }
        let done = false;
        for (const [x, zz] of pts) {
          if (done) break;
          for (const h of roadsAt(t, x, zz, hits)) {
            const hw = t.halfW[h.i];
            if (Math.abs(h.lat) >= hw + t.shoulder - 0.15) continue;
            const ry = roadTop(t, h.i, h.lat);
            // under the road, or flush with it, allowing for the road's grade and bank over the part
            const ext = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
            const tol = 0.25 + (Math.abs(t.grade[h.i]) + Math.abs(Math.tan(t.bank[h.i]))) * ext;
            if (p.y1 <= ry + tol) continue;
            if (p.y0 > ry + 30) continue;
            const clear = Math.abs(h.lat) < hw && inFlight(t, h.i, z) ? 16 : 4.8;
            if (p.y0 < ry + clear) { msg(x, p.y0, zz, h, ry, clear); done = true; break; }
          }
        }
      }
      // 2. supports stand under a deck
      if (p.kind === 'support') {
        const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
        let under = false;
        for (const t of Object.values(tracks)) {
          for (const h of roadsAt(t, cx, cz, hits)) {
            if (Math.abs(h.lat) <= t.halfW[h.i] + t.shoulder + 4 && p.y1 <= roadTop(t, h.i, h.lat) + 0.3) under = true;
          }
          // a long part (a girder between two bents): its ends
          if (!under) for (const [x, z] of [[p.x0, p.z0], [p.x1, p.z1], [p.x0, p.z1], [p.x1, p.z0]]) {
            for (const h of roadsAt(t, x, z, hits)) if (Math.abs(h.lat) <= t.halfW[h.i] + t.shoulder + 4 && p.y1 <= roadTop(t, h.i, h.lat) + 0.3) under = true;
          }
        }
        if (!under) report(`support (${cx.toFixed(1)}, ${p.y0.toFixed(1)}..${p.y1.toFixed(1)}, ${cz.toFixed(1)}) is not under a deck`);
        // nothing but the towers in the river under the bridge
        if (Math.abs(cx) < 236 && Math.abs(cz) < 40 && nyNaturalHeight(cx, cz) < 0) report(`support in the river under the bridge at (${cx.toFixed(0)}, ${cz.toFixed(0)})`);
      }
    }
    // 3. the bridge's numbers
    const hangerQuads = b.parts.filter((p) => p.kind === 'hanger').length;
    bad(hangerQuads / 4 >= 200 && hangerQuads / 4 <= 240, `${tag}: ${hangerQuads / 4} hangers (want about 220)`);
    const g = b.ctx.glows;
    const bridgeLamps = g.filter((q) => q.kind === 'lamp' && q.x > -300 && q.x < 400 && Math.abs(Math.abs(q.z) - 10.6) < 0.2).length / 2;
    bad(bridgeLamps === 44, `${tag}: ${bridgeLamps} lamps on the bridge (want 44)`);
    const avi = g.filter((q) => q.kind === 'aviation');
    bad(avi.length === 4 && avi.every((q) => q.y > 89 && !q.blink && q.colour === '#ff2a1a'), `${tag}: aviation lights ${avi.length}`);
    const warn = g.filter((q) => q.kind === 'warning');
    bad(warn.length >= 2 && warn.every((q) => q.blink === 1 && q.colour === '#ffb020' && Math.abs(q.x - 536) < 1 && Math.abs(q.z - 200) < 12), `${tag}: bascule warning lights`);
    bad(g.filter((q) => q.kind === 'lamp' || q.kind === 'warning').length <= b.ctx.lights.length * 2 + 4, `${tag}: lamps without a light source`);
    // 4. the budget: the bridge in the hero meshes (no draws of its own), the tiles' share
    bad(b.tris.heroNear <= 25000, `${tag}: bridge near ${b.tris.heroNear} triangles (want <= 25k)`);
    bad(b.tris.heroFar <= 9000, `${tag}: bridge far ${b.tris.heroFar} triangles (want <= 9k)`);
    bad(b.tris.lattice <= 3000, `${tag}: P3 lattice ${b.tris.lattice} triangles`);
    bad(b.tris.tiles <= 30000, `${tag}: P3 L0 tiles ${b.tris.tiles} triangles`);
    bad(b.tris.sectors <= 6000, `${tag}: P3 L1 ${b.tris.sectors} triangles`);
  }
  return out;
}
