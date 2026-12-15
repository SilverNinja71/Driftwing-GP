// What a city is made of: its land, routes, events, sky tints, water, far backdrop and the kit
// that dresses it. Pure data and functions (no three.js), so Node scripts and tests can load every
// city. Meshes, canvas textures and the postcard silhouette live in each city's art module
// (src/cities/art.ts picks it).

import type { BarrierKind, RouteDef, Track } from '../world/track';
import type { EventDef } from '../game/race';
import type { WeatherKey } from '../render/tod';

/** One line Tess or a rival can say on the radio. */
export interface RadioLine { id: string; who: string; text: string }

export interface Championship {
  id: string;
  name: string;
  blurb: string;
  /** car classes allowed in its events */
  classes: string[];
  /** medals needed across all events to enter */
  unlock: number;
  events: string[];
  /** money for winning it */
  bonus: number;
}

/** What the ground is made of at a terrain vertex: its colour (linear RGB), vegetation and rock
 *  0..1, and the rock's tone (0 pale, 1 grey granite, more for wet dark stone). */
export interface GroundSample { r: number; g: number; b: number; veg: number; rock: number; tone: number }

/** Standing water above the land: a pond of one or more elliptical lobes, a tarn or a river. */
export interface WaterBody {
  id: string;
  kind: 'pond' | 'tarn' | 'river';
  level: number;
  ellipses?: { x: number; z: number; rx: number; rz: number }[];
  /** the water's outline: where the smallest normalized ellipse distance reaches this (default 1) */
  edge?: number;
  /** colour (sRGB hex) and the strength of its ripples (water normal scale: 0 is a mirror) */
  colour: string;
  calm: number;
}

export interface Land {
  /** ground height before the roads carve it */
  height(x: number, z: number): number;
  /** a city-defined name for the kind of ground ('village', 'garden', ...) */
  biome(x: number, z: number): string;
  /** tree cover 0..1 */
  trees(x: number, z: number): number;
  /** shared smooth noise, -1..1 */
  noise(x: number, z: number, f?: number): number;
  /** the big water plane's height (null: a dry city) */
  seaLevel: number | null;
  /** standing water above the plane */
  waters: WaterBody[];
  /** the surface of standing water over (x, z), or null */
  waterAt(x: number, z: number): number | null;
  /** chunks that need the fine terrain mesh wherever they are (sheer walls) */
  fine(x0: number, z0: number, x1: number, z1: number): boolean;
  /** the ground at a terrain vertex. `roadDist` is metres past the road's shoulder (99 far off),
   *  `ny` the normal's up component, `theme` the route's. */
  ground(x: number, z: number, h: number, ny: number, roadDist: number, theme: string, out: GroundSample): void;
}

/** A tint of the shared time-of-day keys at one hour: any colour (hex) or number field of a key. */
export interface KeyTint { h: number; [field: string]: number | string }

export interface CitySky {
  keys: KeyTint[];
  /** scales the fog density (humid cities > 1) */
  fogScale?: number;
  /** road lamps' default colour (sRGB hex; default today's amber, about '#ffce95', the road
   *  shader's linear lamp-pool colour vec3(1.0, 0.62, 0.3)). Read from Stage 2 (W23). */
  lamp?: string;
}

/** The big water plane's look: its colour (sRGB hex) and the strength of its ripples (water normal
 *  scale) in a breeze and on still mornings and nights; `near`: how opaque it is right by the
 *  camera (default 0.72; deep, mirror-like water is nearer 0.9). */
export interface CityWater { colour: string; wind: number; calm: number; near?: number }

/** A far landmark drawn behind everything at its true bearing. */
export interface BackdropDef {
  kind: 'volcano';
  x: number; z: number; height: number; radius: number;
  /** profile exponent: y = H (1 - r/R)^profile */
  profile: number;
  crater: number;
  /** snow above this share of the height */
  snowline: number;
  /** segments around and up, per quality: Low, the rest, Ultra */
  segments: [around: number, up: number][];
}

export interface SceneryKit {
  /** at most 6: each kind costs draw calls per cell */
  kinds: string[];
  /** footprint radius at scale 1 (canopy, not trunk) */
  radius: Record<string, number>;
  /** kinds that cast no shadow */
  shadowless: string[];
  /** TV-camera blockers: rings [radius, y0, y1] at scale 1 */
  bands: Record<string, [number, number, number][]>;
  /** what grows here: `r` is a 0..1 pick; `roadDist` is the scatter's banding distance to the
   *  route's centre line (m; the far band starts at 150), which a kit may ignore */
  pick(biome: string, x: number, z: number, h: number, slope: number, r: number, roadDist?: number): string | null;
  /** an item's scale from a 0..1 variation (`far`: the far band) */
  scale(kind: string, v: number, far: boolean): number;
  /** how far the base sits below the ground (m) */
  drop(kind: string, scale: number, slope: number, biome: string): number;
  /** per-kind distance (m, on Medium; scaled by the preset's scenery distance / 650) at which a
   *  near cell's trees of that kind turn simple, when nearer than the base's switch (default: the
   *  base's switch for every kind) */
  lodAt?: Record<string, number>;
  /** shadow casters further than this (m) from the shadow's focus cast with their simple mesh
   *  (default: every caster casts its detailed mesh) */
  shadowLodBeyond?: number;
  /** the kinds that cast shadows, a subset of `kinds` (default: every kind not in `shadowless`) */
  casters?: string[];
  /** draw the scenery tree by tree (src/world/sceneryTrees.ts): one detailed and one simple mesh per
   *  kind, refilled each frame with the trees in view, each at its own LOD (default: cells) */
  perTree?: boolean;
  /** the fewest items a route of this city places at full density (default 1000; a town of stone
   *  squares and canals plants fewer); tests/scenery.test.ts holds every route to it */
  minItems?: number;
}

export type PropGround = 'land' | 'water' | 'shore';
export type PropFacing = 'road' | 'sea' | 'random' | number;

/** A prop a route asks for: the placer searches outward from `at` for legal ground. */
export interface PropWant {
  kind: string;
  at: [number, number];
  /** how far from `at` the search may look (m) */
  reach: number;
  ground: PropGround;
  /** keep it in view: no further than this from the corridor edge (m) */
  maxRoad?: number;
  facing?: PropFacing;
  /** how many to place, at least `spacing` apart */
  count?: number;
  spacing?: number;
  /** largest height difference across the footprint (m) */
  level?: number;
}

export interface Brand { picture: string; name: string; line: string; ink: string; panel: string }

/** A prop the city places itself at an exact spot (a pagoda, a row of townhouses, a gate over the
 *  road): no search, but scripts/check-world.ts holds it to the same rules. */
export interface FixedProp {
  kind: string;
  x: number; z: number;
  /** base height (default: the lowest ground under its footprint) */
  y?: number;
  /** yaw (rad), as PropItem.rot */
  rot: number;
  /** 0..1 variation (default: from the position) */
  variant?: number;
  /** uniform scale of the kind's shape and size (default 1) */
  scale?: number;
  /** footprint radius and height (m), when not the kind's size times the scale */
  radius?: number;
  height?: number;
  /** stands in the water (the posts of a gate in a lake): exempt from the dry-ground rule */
  water?: boolean;
  /** spans the road (a torii, a lantern string): two posts `half` metres either side of its centre
   *  along its local x, and its lowest beam `clear` metres above its base. Held to the arch rule
   *  (posts behind the barrier, beams high over the road) instead of the corridor rule. With
   *  `wall`, the posts are the road's wall (a torii tunnel): they may stand from 0.5 m beyond the
   *  wall line, with no barrier in front (the invisible wall still stops cars). A curved arch whose
   *  posts stand well beyond the asphalt may add `overRoad`: its underside's lowest point over the
   *  asphalt, metres above its base (default `clear`), where a ramp's flight zone needs 16 m
   *  (GAMEPLAY.md 11.4). */
  arch?: { half: number; clear: number; post: number; wall?: boolean; overRoad?: number };
  /** lines the road (a street front, a row of bamboo): its footprint keeps this many metres beyond
   *  the wall line (at least 0.5) instead of the corridor rule's 4 m, and 4 m from glide lines */
  lining?: number;
  /** stands under a glide line (a garden bridge): only its top must keep well below the flight */
  underGlide?: boolean;
}

export interface PropKit {
  /** footprint radius and height (m) of each kind: models and stand-ins are scaled to fit */
  sizes: Record<string, { radius: number; height: number }>;
  wants(track: Track): PropWant[];
  /** props placed at exact spots */
  fixed?(track: Track): FixedProp[];
  /** trackside billboards (none in most cities) */
  brands?: readonly Brand[];
}

export interface CityKit {
  scenery: SceneryKit;
  props: PropKit;
  /** barrier colours by kind (sRGB hex): the rail or wall, and its posts or cap */
  barriers?: Partial<Record<BarrierKind, { colour: string; cap?: string }>>;
  /** red and white snow poles beside the road on these themes */
  snowPoles?: string[];
  /** the start and finish gantries: `clear` is the beam's underside over the road (m, default 5.8) */
  gantry?: { clear?: number };
  /** the road surface (sRGB hex): its base colour, edge and centre paint and corner kerbs (default
   *  on), and darker wheel ruts and a shoulder colour; absent, asphalt with lines and kerbs */
  road?: { colour: string; lines?: boolean; kerbs?: boolean; ruts?: string; verge?: string };
  /** the wing gates' frame: the steel cantilever with its lettered sign (default), or none (the
   *  city builds its own; the kicker and the holographic barrier stay) */
  gateFrame?: 'cantilever' | 'none';
}

/** The race's ambience on a route. */
export interface CityAudio {
  /** every place this city's routes name: each has a baked bed, public/audio/amb_<place> */
  places: string[];
  /** which of them plays on a route */
  place(route: RouteDef): string;
  /** the synthesised beds' levels: water at the shore and wind in the trees */
  beds(route: RouteDef): { water: number; trees: number };
}

/** How the title screen frames the car when this city has the Drive event (CityDef.title).
 *  Read from Stage 2 (W25). */
export interface TitleShot {
  /** the camera's side: +1 the road's right, -1 its left (default: the car's open side, as
   *  main.ts's heroSide picks it) */
  side?: 1 | -1;
  /** how far above the car's root the camera aims (m, default 0.7: camera.ts's HERO_LOOK_UP) */
  lookUp?: number;
  /** use this shot only when the Drive event is on this route (default: on every route of
   *  the city) */
  route?: string;
}

export interface CityDef {
  id: string;
  /** 'Japan' (tour screens) */
  name: string;
  /** 'Lake Kagami' (photo names, career headers) */
  place: string;
  /** the line under the logo on the title */
  tagline: string;
  /** the title shot when the Drive event is in this city (default: the car's open side, 0.7 m).
   *  Read from Stage 2 (W25). */
  title?: TitleShot;
  land: Land;
  routes: Record<string, () => RouteDef>;
  routeOrder: string[];
  events: EventDef[];
  championships: Championship[];
  firstEvent: string;
  radio: Record<string, RadioLine[]>;
  sky: CitySky;
  water: CityWater;
  backdrop?: BackdropDef;
  /** the terrain shader's look: how much of its own colour steep rock keeps (default 0.45) and the
   *  bare patches' colour (sRGB hex; default today's grey-brown) */
  terrain?: { rockMix?: number; bare?: string };
  kit: CityKit;
  audio: CityAudio;
  /** the credits screen's line for this place */
  credits: [string, string][];
}

export type { WeatherKey };
