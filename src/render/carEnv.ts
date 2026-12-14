// Reflections on the cars. three.js gives a standard material with no map of its own the
// scene's reflection strength (scene.environmentIntensity), whatever the material asks for.
// That strength falls to 0.35 at night, and car paint lives on its reflections, so the cars
// went almost black. Here each car material gets the scene's own reflection texture as its map
// (the same texture, so no shader changes) and a strength of its own, scaled by the time of day.

import * as THREE from 'three';

/** The paint's own strength: in the day the paint shows the scene's strength, as before. */
export const PAINT_OWN = 1.35;
/** At and above this scene strength (from mid-morning to late afternoon) nothing changes. */
export const DAY_ENV = 0.8;
/** At and below this scene strength (night) the paint holds NIGHT_FLOOR. */
export const NIGHT_ENV = 0.35;
/** The paint's reflection strength at night, enough for the body to read against the road. */
export const NIGHT_FLOOR = 1.2;

/** The garage's paint strength at night: the car on the turntable stands in the dark with no
 *  road lights near it, so it needs more than the race to read. */
export const GARAGE_FLOOR = 1.6;

type SkyColours = {
  zenith: THREE.Color; horizon: THREE.Color; away: THREE.Color;
  cloudLit: THREE.Color; cloudShade: THREE.Color; cloudCover: number; exposure: number;
};
const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/** About how bright the sky overhead is in the reflections, from the sky's own colours (the
 *  same blend as the sky shader in sky.ts, averaged over the upper half): the zenith fading to
 *  the horizon, then the clouds over it by their cover. A car's roof and deck mirror this part,
 *  and at night it is almost all the light a car gets. Cheap, and no GPU readback. */
export function skyLight(a: SkyColours) {
  const sky = 0.75 * lum(a.zenith) + 0.125 * (lum(a.horizon) + lum(a.away));
  const clouds = 0.6 * lum(a.cloudLit) + 0.4 * lum(a.cloudShade);
  const cover = 0.96 * THREE.MathUtils.smoothstep(a.cloudCover, 0.05, 0.85);
  return a.exposure * (sky + (clouds - sky) * cover);
}

/** skyLight of Japan's lantern night (about 0.030 at 22:00, under lit clouds), where
 *  NIGHT_FLOOR was tuned by eye, less a little so that night keeps its look. */
export const SKY_REF = 0.027;
/** The most a dark sky may lift the night floor. Everest's clear starlit night (skyLight
 *  about 0.005) needs about this much for the body to read; more and the stars' glints glare. */
export const MAX_LIFT = 5;

/** How much to lift the night floor so a car under a darker night sky (Everest's starlit
 *  black, say) shows about as much light as under Japan's: 1 for skies as bright or brighter. */
export function nightLift(light: number | undefined) {
  if (!(light! > 0)) return 1;
  return THREE.MathUtils.clamp(SKY_REF / light!, 1, MAX_LIFT);
}

/** How far into the night the scene is: 0 in the day (env at or above DAY_ENV), 1 at night. */
function nightness(env: number) {
  return 1 - THREE.MathUtils.smoothstep(env, NIGHT_ENV, DAY_ENV);
}

/** The paint's strength for a scene strength: the scene's own in the day; below DAY_ENV it
 *  rises smoothly as the sky darkens, to the floor at night. The night sky in the reflections
 *  is dark blue, so even 1.2 shows the body's shape without making it glow. */
export function paintEnv(env: number, floor = NIGHT_FLOOR) {
  if (env >= DAY_ENV) return env;
  return DAY_ENV + (floor - DAY_ENV) * nightness(env);
}

/** A material's strength. In the day every material shows the scene's strength, as it always
 *  did; towards night each one blends to its own strength next to the paint's (own / 1.35). */
export function carEnvIntensity(own: number, env: number, floor = NIGHT_FLOOR, lift = 1) {
  const ratio = 1 + (own / PAINT_OWN - 1) * nightness(env);
  return ratio * paintEnv(env, floor * lift);
}

/** The night fill's strength at its fullest: light added along the camera's view onto the
 *  car's own surfaces (its diffuse colour, brightest where a surface faces the camera), so
 *  its shape and colour read at chase distance under any night sky. */
export const FILL_MAX = 0.05;
/** At and above this scene strength (dusk and brighter) the fill is off. */
export const FILL_ENV = 0.6;

/** The most the lift may raise the fill: past about 0.08 white and silver paint turn into flat,
 *  pale panels brighter than lit snow, so Everest's starlit night (lift 5) gets 0.067. */
export const FILL_LIFT_CAP = 1.6;

/** The fill for a scene strength: 0 from dusk up, rising smoothly to FILL_MAX at night, more
 *  under a night sky darker than Japan's (the lift, see nightLift), as its square root, capped. */
export function nightFill(env: number, lift = 1) {
  return FILL_MAX * Math.min(Math.sqrt(lift), FILL_LIFT_CAP) * (1 - THREE.MathUtils.smoothstep(env, NIGHT_ENV, FILL_ENV));
}

/** One uniform for every car material: all cars share the scene, so they share the fill. */
const fill = { value: 0 };
const FILL_GLSL = `
  float dwFillNV = saturate( dot( normal, geometryViewDir ) );
  reflectedLight.indirectDiffuse += material.diffuseColor * dwFill * ( 0.1 + 0.9 * dwFillNV * dwFillNV );`;

const LIGHTS_END = '#include <lights_fragment_end>';
let warned = false;

/** The fill's lines, added to a standard or physical fragment shader after its lights. If a
 *  three.js update renames the include, the shader is left as it is (in dev, with a warning). */
export function injectFill(fragmentShader: string) {
  if (!fragmentShader.includes(LIGHTS_END)) {
    if (import.meta.env.DEV && !warned) {
      warned = true;
      console.warn('carEnv: no ' + LIGHTS_END + ' in a car shader, so the cars get no night fill');
    }
    return fragmentShader;
  }
  return 'uniform float dwFill;\n' + fragmentShader.replace(LIGHTS_END, LIGHTS_END + FILL_GLSL);
}

/** Add the night fill to a material's own shader (its key gains '|dw-fill'). Only the car's
 *  physical materials (its paint, glass and carbon: the body) take it. Their programs are the
 *  cars' own, so few new ones are made; the plain standard ones share theirs with the world. */
function addFill(m: THREE.MeshStandardMaterial) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.uniforms.dwFill = fill;
    shader.fragmentShader = injectFill(shader.fragmentShader);
  };
  // `key` is the material's own key, read when it is called: for a material that kept three's
  // default (this.onBeforeCompile.toString()) that is now the wrapper's source, the same for
  // every wrapped material, so it no longer tells the chained hooks apart. Every car material
  // with a hook of its own sets its own key (the paint does), so none rely on that today.
  m.customProgramCacheKey = function () { return key.call(this) + '|dw-fill'; };
  m.needsUpdate = true;
}

type EnvMaterial = THREE.MeshStandardMaterial & { userData: { ownEnv?: number; fill?: boolean } };
interface CarEnvState { materials: EnvMaterial[]; env: number; floor: number; lift: number; map: THREE.Texture | null }
const states = new WeakMap<THREE.Object3D, CarEnvState>();

function collect(root: THREE.Object3D): CarEnvState {
  const materials: EnvMaterial[] = [];
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      const s = mat as EnvMaterial;
      if (!s.isMeshStandardMaterial || materials.includes(s)) continue;
      // a map of its own (none on the cars today) is left as it is
      if (s.envMap && s.userData.ownEnv === undefined) continue;
      if (s.userData.ownEnv === undefined) s.userData.ownEnv = s.envMapIntensity;
      // Material.copy (and clone) keeps userData.fill but not the hook, so a copy of a filled
      // material would be skipped here. Nothing copies car materials after this today.
      if (!s.userData.fill && (s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) { addFill(s); s.userData.fill = true; }
      materials.push(s);
    }
  });
  return { materials, env: NaN, floor: NaN, lift: NaN, map: null };
}

/** A car whose parts change after its first update calls this, and the next update collects its
 *  materials again. The Blender F1 shell mounts once its model has loaded, after the car's first
 *  frame: without this its paint would never get the night floor or the fill. */
export function refreshCarEnv(root: THREE.Object3D) {
  states.delete(root);
}

/** Call each frame for each car in the race scene, after the sky has set the scene's
 *  reflections (and scene.userData.skyLight, see Sky.update). The garage (garage = true) gets
 *  the higher GARAGE_FLOOR at night. A night sky darker than Japan's lifts either floor.
 *  Allocates nothing after the first call for a car. */
export function updateCarEnv(root: THREE.Object3D, scene: THREE.Scene, garage = false) {
  // the fill joins each material's shader before its first draw, so no program is made twice
  let st = states.get(root);
  if (!st) states.set(root, (st = collect(root)));
  const map = scene.environment;
  if (!map) return;
  const env = scene.environmentIntensity, floor = garage ? GARAGE_FLOOR : NIGHT_FLOOR;
  const lift = nightLift(scene.userData.skyLight as number | undefined);
  fill.value = nightFill(env, lift);
  if (st.env === env && st.floor === floor && st.lift === lift && st.map === map) return;
  st.env = env;
  st.floor = floor;
  st.lift = lift;
  st.map = map;
  for (const m of st.materials) {
    m.envMap = map;
    m.envMapIntensity = carEnvIntensity(m.userData.ownEnv!, env, floor, lift);
  }
}
