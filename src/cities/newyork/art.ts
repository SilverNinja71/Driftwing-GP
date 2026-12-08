// New York's art: assembles every art module (CITY.md 3.4) in a fixed order, then finishes the
// shared sinks (L0 tiles, L1 sectors, the hero meshes, the lattice) into meshes. The core extra
// sets the shared uniforms each frame and switches the L0 tiles by distance.

import * as THREE from 'three';
import type { CityArt, CityExtra, ExtrasContext } from '../artTypes';
import type { Track } from '../../world/track';
import { Track as TrackClass } from '../../world/track';
import { ROUTES } from './routes';
import { Kit, TileSink, HeroSink, makeMaterials, nyUniforms, radii, setUniforms, type ArtModule, type NyCtx } from './art/core';
import { street } from './art/street';
import { tiles } from './art/tiles';
import { granite } from './art/granite';
import { approaches } from './art/approaches';
import { bascule } from './art/bascule';
import { el } from './art/el';
import { quays } from './art/quays';
import { heroes } from './art/heroes';
import { lumen } from './art/lumen';
import { screens } from './art/screens';
import { neon } from './art/neon';
import { boats } from './art/boats';
import { skyline } from './art/skyline';
import { trees, newyorkTree, newyorkTreeColour } from './art/trees';
import { crowds } from './art/crowds';
import { rain } from './art/rain';
import { steam } from './art/steam';
import { lights } from './art/lights';
import { train } from './art/train';
import { life } from './art/life';
import { postcard } from './postcard';
import { emptyProps } from './art/props';

/** Every module, in the order they run. */
const MODULES: [string, ArtModule][] = [
  ['street', street], ['tiles', tiles],
  ['granite', granite], ['approaches', approaches], ['bascule', bascule], ['el', el], ['quays', quays],
  ['heroes', heroes], ['lumen', lumen], ['screens', screens], ['neon', neon],
  ['boats', boats], ['skyline', skyline], ['trees', trees],
  ['crowds', crowds],
  ['rain', rain], ['steam', steam], ['lights', lights], ['train', train], ['life', life],
];

let TRACKS: Record<string, Track> | null = null;
/** Both routes' tracks, built once per page load. */
export function nyTracks(): Record<string, Track> {
  if (!TRACKS) TRACKS = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, new TrackClass(r())]));
  return TRACKS;
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, name: string, shadows: boolean, cast = true) {
  const o = new THREE.Mesh(g, m);
  o.name = name;
  o.castShadow = shadows && cast;
  o.receiveShadow = shadows;
  o.matrixAutoUpdate = false;
  o.updateMatrix();
  return o;
}

export function buildExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  // measuring New York's own share: a build with VITE_NY_OFF=1 draws none of its extras
  if ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_NY_OFF === '1') return [];
  const mats = makeMaterials();
  const r = radii(ctx.preset);
  const c: NyCtx = {
    track, route: track.def.id, preset: ctx.preset, shadows: ctx.shadows, mats,
    tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
    glows: [], lights: [], neon: [], bands: [], tracks: nyTracks(),
  };
  const out: CityExtra[] = [];
  for (const [, mod] of MODULES) out.push(...mod(c));

  // finish the sinks: the core extra holds them
  const group = new THREE.Group();
  group.name = 'newyork-core';
  const nearTiles: { mesh: THREE.Mesh; cx: number; cz: number }[] = [];
  for (const [key, t] of c.tiles.near) {
    const g = t.kit.finish();
    if (!g) continue;
    const m = mesh(g, mats.city, `ny-tile-${key}`, ctx.shadows);
    group.add(m);
    nearTiles.push({ mesh: m, cx: t.cx, cz: t.cz });
  }
  for (const [key, k] of c.tiles.far) {
    const g = k.finish();
    if (g) group.add(mesh(g, mats.city, `ny-sector-${key}`, ctx.shadows, false));
  }
  const hn = c.heroes.nearKit.finish(), hf = c.heroes.farKit.finish();
  if (hn) group.add(mesh(hn, mats.city, 'ny-heroes-near', ctx.shadows, false));
  if (hf) group.add(mesh(hf, mats.city, 'ny-heroes-far', ctx.shadows, false));
  const lg = c.lattice.finish();
  if (lg) group.add(mesh(lg, mats.lattice, 'ny-lattice', ctx.shadows));

  let since = 1;
  const cam = nyUniforms.uNyCam.value;
  const core: CityExtra = {
    object: group,
    bands: c.bands,
    update(time, atm, camera) {
      nyUniforms.uNyNear.value = r.near;
      nyUniforms.uNyHero.value = r.hero;
      setUniforms(time, atm, camera);
      since += 1 / 60;
      if (since < 0.25) return;
      since = 0;
      for (const t of nearTiles) t.mesh.visible = Math.hypot(t.cx - cam.x, t.cz - cam.z) < r.near;
    },
    setShadows(on) {
      group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.receiveShadow = on; if (!m.name.startsWith('ny-sector') && !m.name.startsWith('ny-heroes')) m.castShadow = on; } });
    },
    dispose() {
      group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      mats.city.dispose();
      mats.lattice.dispose();
    },
  };
  return [core, ...out];
}

export const newyorkArt: CityArt = {
  sceneryGeometry: newyorkTree,
  sceneryColour: newyorkTreeColour,
  buildProps: emptyProps,
  postcard,
  extras: buildExtras,
};
