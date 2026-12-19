// Lake Kagami's art: its trees, the shrine, the gates, the town, the koi pond's water and its koi,
// the bamboo grove's haze, the floating gate's reflection, the hump bridge's arches, the rain and
// the postcards.

import * as THREE from 'three';
import type { CityArt, CityExtra } from '../artTypes';
import { japanTree, japanColour } from './trees';
import { buildProps } from './props';
import { Water } from '../../render/water';
import { WATERS } from './land';
import { postcard } from './postcard';
import { koi, groveHaze, lakeMirror, humpArches } from './lakeArt';
import { Rain } from '../../render/rain';
import { neonReflections } from './neonReflections';
import { petals } from './petals';
import { ukiyoLandmarks } from './ukiyo';
import { JumpingFishSystem } from './jumpingFish';
import { japanAmbientSfx } from './ambientSfx';

/** The koi pond: the lake's water on an ellipse round its lobes, wide enough for their coves (the
 *  banks hide the rest). */
function pond() {
  const p = WATERS[0];
  const e = p.ellipses!;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const l of e) {
    x0 = Math.min(x0, l.x - l.rx); x1 = Math.max(x1, l.x + l.rx);
    z0 = Math.min(z0, l.z - l.rz); z1 = Math.max(z1, l.z + l.rz);
  }
  const shape = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale((x1 - x0) * 0.66, 1, (z1 - z0) * 0.72);
  // shallow and clear: near by, its floor and the koi show through (the lake's water is deeper)
  const water = new Water({ colour: p.colour, ripple: p.calm, near: 0.42, far: 0.9 }, shape);
  water.mesh.position.set((x0 + x1) / 2, p.level, (z0 + z1) / 2);
  water.mesh.name = 'koi-pond';
  return water;
}

export const art: CityArt = {
  sceneryGeometry: japanTree,
  sceneryColour: japanColour,
  buildProps,
  postcard,
  extras(track, ctx) {
    const water = pond();
    const out: CityExtra[] = [{ object: water.mesh, dispose: () => water.dispose() }, koi(), groveHaze(), lakeMirror()];
    const arches = humpArches(track);
    if (arches) out.push(arches);
    // Lantern Street's neon, mirrored in the wet road
    const neon = neonReflections(track);
    if (neon) out.push(neon);
    // cherry petals falling round the camera, lying on the road and floating on the water
    out.push(...petals(track, ctx.preset));
    // 3 proximity-triggered leaping koi fish in Lake Kagami, synced to fish splash SFX
    const jumpingFish = new JumpingFishSystem({
      waterY: 0,
      onSplash: (dist) => japanAmbientSfx.playFishSplash(dist),
    });
    let lastFishT = 0;
    out.push({
      object: jumpingFish.group,
      update: (t, _a, c, focus) => {
        const dt = lastFishT > 0 ? Math.min(0.1, Math.max(0, t - lastFishT)) : 1 / 60;
        lastFishT = t;
        jumpingFish.update(focus ?? c.position, dt);
      },
      dispose: () => jumpingFish.dispose(),
    });
    // the Ukiyo Sakura diorama, twice beside the road
    const ukiyo = ukiyoLandmarks(track, ctx.shadows);
    if (ukiyo) out.push(ukiyo);
    // the plum rain and the lanterns' shower, seen falling (not on Low)
    if (ctx.preset.name !== 'low') {
      const rain = new Rain();
      out.push({ object: rain.mesh, update: (t, a, c) => rain.update(t, a, c), dispose: () => rain.dispose() });
    }
    return out;
  },
};
