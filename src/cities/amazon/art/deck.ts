// The deck overlay (CITY.md 8.2; E3's fallback): a skin that follows the road samples over every
// dressed span, 0.03 m above the road surface across ±(halfW + shoulder), so the plank and stone spans
// show boards and pavers instead of asphalt, lines and curbs. On bridge samples it also skins the
// engine's 1.3 m skirt (a fascia down each edge) and the deck's underside, 3 cm outside the engine's
// surfaces. Visual only: the road mesh stays the collision surface. Part of its district's solid mesh.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Part, Kit, Lod, DistrictId } from './core';
import { CELL } from './core';
import { spanDefs, spanDistrict, sampleAt, COL, type SpanDef } from './spans';
import { PLANNED } from '../places';

/** A road distance inside any of the gaps. */
export const inGap = (gaps: [number, number][], s: number) => gaps.some(([a, b]) => s >= a && s <= b);

/** The Onça viaduct's road metres (8.1). */
export const VIADUCT: [number, number] = (() => {
  const v = spanDefs().find((d) => d.dress === 'stone-viaduct');
  return v ? [v.from, v.to] : [2732, 2944];
})();

export interface DeckDef { route: string; from: number; to: number; surface: 'planks' | 'stone' }

/** The causeway's stone deck: PLANNED's stone entry, else CITY.md 5.3's 2,600-3,058. */
function stoneDeck(): [number, number] {
  const planned = PLANNED as unknown as Record<string, { dressedSpans?: { from: number; to: number; dress?: string; surface?: string; kind?: string }[] }>;
  for (const k of Object.keys(planned)) for (const d of planned[k].dressedSpans ?? []) {
    const tag = d.dress ?? d.surface ?? d.kind ?? '';
    if (/stone/.test(tag) && !/viaduct/.test(tag)) return [d.from, d.to];
  }
  return [2600, 3058];
}

/** Every stretch the overlay covers: planks on the timber spans, pavers over the whole causeway. */
export function deckDefs(): DeckDef[] {
  const out: DeckDef[] = spanDefs()
    .filter((d) => d.dress !== 'stone-viaduct')
    .map((d) => ({ route: d.route, from: d.from, to: d.to, surface: 'planks' as const }));
  const [a, b] = stoneDeck();
  out.push({ route: 'amazon-canopy', from: a, to: b, surface: 'stone' });
  return out;
}

const deckDistrict = (d: DeckDef): DistrictId =>
  d.surface === 'stone' ? 'causeway' : spanDistrict({ route: d.route, from: d.from, to: d.to, dress: 'trestle' } as SpanDef);

/** The samples the overlay leaves to the kickers: a ramp's plate and a wing gate's kicker. */
export function deckSkips(track: Track): [number, number][] {
  const out: [number, number][] = [];
  for (const r of track.def.ramps ?? []) {
    const len = (r as { len?: number }).len ?? 14;
    out.push([r.s - len - 2, r.s + 3]);
  }
  for (const g of track.gates) out.push([(g.kickFrom - 1) * track.ds, (g.launch + 1) * track.ds]);
  return out;
}

/** How high the overlay stands over the road surface at each LOD (m). */
export const DECK_LIFT = [0.03, 0.08, 0.13];

/** The engine's road surface height at a sample and lateral (roadMesh.ts: the asphalt is laid 0.02
 *  over the sample, the shoulder's outer edge 0.02 under it). */
export function roadSurfaceY(track: Track, i: number, lat: number) {
  const hw = track.halfW[i], e = hw + track.shoulder;
  const y = track.pointAt(i, lat).y;
  const a = Math.abs(lat);
  if (a <= hw) return y + 0.02;
  return y + 0.02 - 0.04 * Math.min(1, (a - hw) / (e - hw));
}

/** Builds the overlay for one stretch: rows every 1, 2 or 4 samples by LOD. */
export function buildDeck(kit: Kit, track: Track, d: DeckDef, lod: Lod) {
  const step = lod === 0 ? 1 : lod === 1 ? 2 : 4;
  const lift = DECK_LIFT[lod];
  const skips = deckSkips(track);
  const i0 = sampleAt(track, d.from), i1 = sampleAt(track, d.to);
  const rows: number[] = [];
  for (let i = i0; i <= i1; i += step) rows.push(i);
  if (rows[rows.length - 1] !== i1) rows.push(i1);
  // how many columns each of the four bands (shoulder, half asphalt, half asphalt, shoulder) splits into:
  // fixed along the stretch, so rows always match
  let hwMax = 0;
  for (const i of rows) hwMax = Math.max(hwMax, track.halfW[i]);
  const band = lod === 0 ? 2.1 : 4.2;
  const ks = [track.shoulder, hwMax, hwMax, track.shoulder].map((w) => Math.max(1, Math.round(w / band)));
  const top = new Geo(), skirt = new Geo(), under = new Geo();
  let prev = -1;
  for (const i of rows) {
    const s = i * track.ds;
    if (inGap(skips, s)) { prev = -1; continue; }
    const hw = track.halfW[i], e = hw + track.shoulder;
    // columns at the asphalt's and shoulders' edges, split to about 2 m so a quad is about one tile
    const lats: number[] = [];
    const edges = [-e, -hw, 0, hw, e];
    for (let c = 0; c < edges.length - 1; c++) {
      const k = ks[c];
      for (let j = 0; j < k; j++) lats.push(edges[c] + ((edges[c + 1] - edges[c]) * j) / k);
    }
    lats.push(e);
    const row = lats.map((lat) => {
      const p = track.pointAt(i, lat);
      return [p.x, roadSurfaceY(track, i, lat) + lift, p.z, lat, s] as const;
    });
    if (prev >= 0) {
      const pr = top.rows[top.rows.length - 1];
      // a row's quads run from the previous row (v 0) to this one (v 1)
      for (let c = 0; c < lats.length - 1; c++) top.quad(pr[c], pr[c + 1], row[c + 1], row[c], 0, 1, 0, true);
      if (track.bridge[i] && track.bridge[prev]) {
        // the fascia down each edge, and the underside, 3 cm outside the engine's skirt
        const ePrev = track.halfW[prev] + track.shoulder;
        for (const side of [-1, 1]) {
          const a = track.pointAt(prev, side * (ePrev + 0.03)), b = track.pointAt(i, side * (e + 0.03));
          const aT = roadSurfaceY(track, prev, side * ePrev) + lift, bT = roadSurfaceY(track, i, side * e) + lift;
          const aB = track.pointAt(prev, side * ePrev).y - 1.3 + 0.02 - 0.03, bB = track.pointAt(i, side * e).y - 1.3 + 0.02 - 0.03;
          skirt.quad([a.x, aT, a.z, s - track.ds * step, 0], [b.x, bT, b.z, s, 0], [b.x, bB, b.z, s, -1.33], [a.x, aB, a.z, s - track.ds * step, -1.33],
            side * track.rx[i], 0, side * track.rz[i]);
        }
        const l0 = track.pointAt(prev, -(ePrev + 0.03)), r0 = track.pointAt(prev, ePrev + 0.03);
        const l1 = track.pointAt(i, -(e + 0.03)), r1 = track.pointAt(i, e + 0.03);
        const y0 = track.y[prev] - 1.3 + 0.02 - 0.03, y1 = track.y[i] - 1.3 + 0.02 - 0.03;
        under.quad([l0.x, y0 + 0.03 * 0, l0.z, -ePrev, s - track.ds * step], [r0.x, y0, r0.z, ePrev, s - track.ds * step], [r1.x, y1, r1.z, e, s], [l1.x, y1, l1.z, -e, s], 0, -1, 0, true);
      }
    }
    top.rows.push(row);
    prev = i;
  }
  const stone = d.surface === 'stone';
  const g = top.build();
  if (g) kit.add('solid', g, { tint: stone ? '#b8a88c' : COL.plank, cell: stone ? CELL.pavers : CELL.plank, uv: 'keep' });
  const sk = skirt.build();
  if (sk) kit.add('solid', sk, { tint: stone ? '#a8906c' : COL.log, cell: stone ? CELL.sandstone : CELL.log, uv: 'keep' });
  const un = under.build();
  if (un) kit.add('solid', un, { tint: stone ? '#8f8577' : COL.plankOld, cell: stone ? CELL.sandstone : CELL.oldPlank, uv: 'keep' });
}

/** A small quad builder: each quad has its own four vertices with uv 0..1 over the cell (the Kit's
 *  'keep' mode clamps uv to the cell, so a quad spans one tile: u across, v along the road). */
class Geo {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  rows: (readonly number[])[][] = [];
  private v(p: readonly number[], u: number, w: number) {
    this.pos.push(p[0], p[1], p[2]);
    this.uv.push(u, w);
    return this.pos.length / 3 - 1;
  }
  /** a quad a b c d (u from a to b and v from a to d, or swapped), wound so its face points along (nx, ny, nz) */
  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[], nx: number, ny: number, nz: number, swap = false) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    // swap: u runs a to d instead (the cell's boards run along u, so the deck's run across the road)
    const ia = this.v(a, 0, 0), ib = swap ? this.v(b, 0, 1) : this.v(b, 1, 0), ic = this.v(c, 1, 1), id = swap ? this.v(d, 1, 0) : this.v(d, 0, 1);
    if (cx * nx + cy * ny + cz * nz >= 0) this.idx.push(ia, ib, ic, ia, ic, id);
    else this.idx.push(ia, ic, ib, ia, id, ic);
  }
  build() {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/** The overlay as district parts: one per stretch. */
export function deck(): Part[] {
  return deckDefs().map((d) => ({
    id: `deck-${d.route}-${d.from}`,
    district: deckDistrict(d),
    cls: 'large' as const,
    routes: [d.route],
    keepLod1: false,
    build(lod: Lod, kit: Kit, track: Track) {
      if (track.def.id !== d.route) return;
      buildDeck(kit, track, d, lod);
    },
  }));
}
