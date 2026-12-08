// What a city's art module gives the browser world: its scenery shapes, its props, and extra
// pieces for a route (landmarks, arches, water, quays...). Loads three.js, so only the world and
// mesh tests import it (src/cities/art.ts picks a city's module).

import type * as THREE from 'three';
import type { Track } from '../world/track';
import type { PropItem } from '../world/propsLayout';
import type { PropsBuild } from '../world/meshKit';
import type { Atmosphere } from '../render/tod';
import type { QualityPreset } from '../render/quality';
import type { BandLike } from '../game/tvCams';

/** One extra piece of a city's world for a route. */
export interface CityExtra {
  object: THREE.Object3D;
  /** per frame, after the atmosphere is set; `focus` is the focus car's position */
  update?(time: number, atm: Atmosphere, camera: THREE.Camera, focus?: THREE.Vector3): void;
  setShadows?(on: boolean): void;
  dispose(): void;
  /** shapes replay cameras can't see through */
  bands?: BandLike[];
}

export interface ExtrasContext {
  shadows: boolean;
  preset: QualityPreset;
  renderer: THREE.WebGLRenderer | null;
}

/** What a city draws a route's postcard land with: the canvas and its size, the horizon line,
 *  whether it's night, and the colours at the event's hour (rgb, 0-255). */
export interface PostcardScene {
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  horizon: number;
  night: boolean;
  /** the haze at the horizon, the water just under it, the far land and the near land */
  haze: number[];
  water: number[];
  land: number[];
  near: number[];
  rgb(c: number[], alpha?: number): string;
  /** c moved toward `into` by t */
  shade(c: number[], into: number[], t: number): number[];
}

export interface CityArt {
  /** a scenery kind's shape at scale 1, at a level of detail (0 is the nearest) */
  sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry;
  /** per-instance colour from a 0..1 tint (default: a little lighter, darker, greener or drier) */
  sceneryColour?(kind: string, t: number, out: THREE.Color): void;
  buildProps(items: PropItem[], shadows: boolean): PropsBuild;
  /** extra pieces for a route */
  extras(track: Track, ctx: ExtrasContext): CityExtra[];
  /** a route's land on its postcard, over the sky and the water (by the route's theme) */
  postcard?(theme: string, scene: PostcardScene): void;
  /** changes the atmosphere for where the camera is (a cave's own light), before the sky, the
   *  backdrop and the extras read it. Called only on frames where the world's setTime evaluated the
   *  atmosphere afresh, so it never applies twice; it changes `atm` in place. Absent: never called. */
  light?(atm: Atmosphere, camera: THREE.Camera, track: Track): void;
}
