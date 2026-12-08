// The bay city's atlas (`bay-atlas`, CITY.md section 3.3): one 2048 x 2048 canvas, an 8 x 8 grid
// of 256 px cells. RGB is greyscale detail that the vertex colour tints; A is the window mask on
// solid cells and the coverage on cut cells. Until it is painted (in idle time after the first
// frame) the materials sample a 1 x 1 white map.
//
// Painters draw shapes only: rectangles, arcs, paths, gradients and noise. Never any text.

import * as THREE from 'three';

/** Every cell by name (index 0..63). */
export const ATLAS_CELL = {
  // 0-7 Victorian
  siding: 0, shingle: 1, bayWindow: 2, trim: 3, door: 4, stoop: 5, cornice: 6, turretSlate: 7,
  // 8-15 masonry
  brick: 8, stone: 9, seawall: 10, slateRoof: 11, dome: 12, verdigris: 13, concrete: 14, timber: 15,
  // 16-23 the bridge and steel
  rivetPlate: 16, warrenWeb: 17, railing: 18, bracing: 19, cableWrap: 20, lampStandard: 21, girders: 22, rustStreaks: 23,
  // 24-31 downtown and the waterfront
  facadeA: 24, facadeB: 25, facadeC: 26, facadeD: 27, pierShed: 28, campanile: 29, boatHull: 30, deckPlanks: 31,
  // 32-39 props
  boom: 32, tram: 33, crowdCloth: 34, lampGlass: 35, hedge: 36, flowerBed: 37, bench: 38, kerb: 39,
  // 40-47 street
  brickPaving: 40, mortar: 41, rails: 42, crossing: 43, cobbles: 44, street5: 45, street6: 46, street7: 47,
  // 48-62 reserved (flat grey until Tier 1b); 63 plain white, full alpha
  plain: 63,
} as const;
export type AtlasCellName = keyof typeof ATLAS_CELL;

/** Metres one repeat of a cell covers on a face (u across, v up); cards use 0..1 across. */
export const CELL_TILE: [number, number][] = (() => {
  const t: [number, number][] = [];
  for (let i = 0; i < 64; i++) t.push([4, 4]);
  const set = (c: number, u: number, v: number) => { t[c] = [u, v]; };
  set(ATLAS_CELL.siding, 3.4, 3.5); set(ATLAS_CELL.shingle, 2, 2); set(ATLAS_CELL.bayWindow, 3.4, 3.5);
  set(ATLAS_CELL.trim, 2, 1); set(ATLAS_CELL.door, 1.6, 3.2); set(ATLAS_CELL.stoop, 2, 2);
  set(ATLAS_CELL.cornice, 3, 1); set(ATLAS_CELL.turretSlate, 2, 2);
  set(ATLAS_CELL.brick, 2.4, 2.4); set(ATLAS_CELL.stone, 3, 3); set(ATLAS_CELL.seawall, 4, 4);
  set(ATLAS_CELL.slateRoof, 3, 3); set(ATLAS_CELL.dome, 4, 4); set(ATLAS_CELL.verdigris, 4, 4);
  set(ATLAS_CELL.concrete, 6, 6); set(ATLAS_CELL.timber, 3, 3);
  set(ATLAS_CELL.rivetPlate, 3, 3); set(ATLAS_CELL.warrenWeb, 7.5, 1); set(ATLAS_CELL.railing, 2.4, 1);
  set(ATLAS_CELL.bracing, 7.5, 1); set(ATLAS_CELL.cableWrap, 2, 2); set(ATLAS_CELL.lampStandard, 1, 4);
  set(ATLAS_CELL.girders, 7.5, 5.5); set(ATLAS_CELL.rustStreaks, 6, 8);
  set(ATLAS_CELL.facadeA, 7.2, 7.2); set(ATLAS_CELL.facadeB, 6, 7); set(ATLAS_CELL.facadeC, 6, 6.8);
  set(ATLAS_CELL.facadeD, 7.2, 7.2); set(ATLAS_CELL.pierShed, 8, 8); set(ATLAS_CELL.campanile, 4, 4);
  set(ATLAS_CELL.boatHull, 6, 2); set(ATLAS_CELL.deckPlanks, 3, 3);
  set(ATLAS_CELL.boom, 2, 1); set(ATLAS_CELL.tram, 8, 3); set(ATLAS_CELL.kerb, 2, 0.4);
  set(ATLAS_CELL.brickPaving, 2, 2); set(ATLAS_CELL.cobbles, 2, 2); set(ATLAS_CELL.rails, 2, 2);
  set(ATLAS_CELL.crossing, 4, 4); set(ATLAS_CELL.mortar, 2, 2);
  return t;
})();

const SIZE = 2048, CELL = 256;

let white: THREE.DataTexture | null = null;
/** The 1 x 1 white map the materials use until the atlas is painted. */
export function whiteMap(): THREE.DataTexture {
  if (!white) {
    white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    white.colorSpace = THREE.SRGBColorSpace;
    white.needsUpdate = true;
  }
  return white;
}

/** The atlas's size in pixels and its cell size (shaders read these). */
export const ATLAS = { size: SIZE, cell: CELL, grid: SIZE / CELL };

/** Paint the atlas in idle time (browser only); a no-op until stage 2 lands. */
export function scheduleAtlas(): void { /* painted by paintAtlas() */ }
