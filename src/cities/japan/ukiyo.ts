// Ukiyo Sakura ("Blender IDK STH", CC-BY 4.0; see CREDITS.md): a diorama of a stone lantern
// shrine under red and crimson maples, a dragon coiled round a pink trunk and a figure with a
// paper umbrella. Set as a landmark, four times life size, at two places on every Japan route where
// the ground beside the road is level, dry and clear. Loaded after the race starts (3.4 MB).

import * as THREE from 'three';
import type { Track } from '../../world/track';
import type { CityExtra } from '../artTypes';
import { assetUrl, loadAssetIndexes, loadModelScene } from '../../core/assets';
import { naturalHeight, waterAt, PRECINCT } from './land';
import { kit, PROP_SIZE } from './kit';

/** How large the diorama stands (it is 5 m across as modelled), and how far beyond the wall. */
const SCALE = 4, BACK = 16, CLEAR = 13;

let template: Promise<THREE.Group | null> | null = null;
function load(): Promise<THREE.Group | null> {
  template ??= (async () => {
    if (typeof fetch !== 'function') return null;
    await loadAssetIndexes();
    const url = assetUrl('models', 'ukiyo_sakura');
    if (!url) return null;
    try {
      return await loadModelScene(url);
    } catch (err) {
      console.warn('Driftwing GP: the Ukiyo Sakura landmark could not load.', err);
      return null;
    }
  })();
  return template;
}

/** Two spots beside the race's road: one early, one past halfway, each where a 13 m circle beyond
 *  the wall is level with the road, dry, and at least that far from every part of the road. */
export function ukiyoSpots(track: Track): { x: number; y: number; z: number; rot: number }[] {
  const last = track.closed ? track.n : track.raceEnd;
  const sea = track.def.land.seaLevel ?? -Infinity;
  const near = (x: number, z: number) => {
    let best = Infinity;
    for (let k = 0; k < track.n; k += 2) best = Math.min(best, (track.x[k] - x) ** 2 + (track.z[k] - z) ** 2);
    return Math.sqrt(best);
  };
  const props = kit.props.fixed?.(track) ?? [];
  const fits = (i: number, side: number) => {
    const off = side * (track.wallOffset(i) + BACK);
    const x = track.x[i] + track.rx[i] * off, z = track.z[i] + track.rz[i] * off;
    if (track.bridge[i]) return null;
    if (near(x, z) < CLEAR + track.wallOffset(i)) return null;
    if (x > PRECINCT.x0 - 30 && x < PRECINCT.x1 + 30 && z > PRECINCT.z0 - 30 && z < PRECINCT.z1 + 30) return null;
    if (props.some((p) => Math.hypot(p.x - x, p.z - z) < CLEAR + (p.radius ?? PROP_SIZE[p.kind]?.radius ?? 3))) return null;
    for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a * 0.785) * CLEAR * 0.8, pz = z + Math.sin(a * 0.785) * CLEAR * 0.8;
      const h = naturalHeight(px, pz);
      if (Math.abs(h - track.y[i]) > 2.5 || h < sea + 0.5 || waterAt(px, pz) !== null) return null;
    }
    // facing the road
    return { x, y: naturalHeight(x, z), z, rot: Math.atan2(track.x[i] - x, track.z[i] - z) };
  };
  const out: { x: number; y: number; z: number; rot: number }[] = [];
  for (const from of [0.12, 0.58]) {
    for (let i = Math.round(last * from); i < last; i += 3) {
      const s = fits(i, (out.length % 2) ? 1 : -1) ?? fits(i, (out.length % 2) ? -1 : 1);
      if (s) { out.push(s); break; }
    }
  }
  return out;
}

export function ukiyoLandmarks(track: Track, shadows: boolean): CityExtra | null {
  const spots = ukiyoSpots(track);
  if (!spots.length) return null;
  const group = new THREE.Group();
  group.name = 'ukiyo-sakura';
  let alive = true;
  load().then((tpl) => {
    if (!tpl || !alive) return;
    for (const s of spots) {
      const m = tpl.clone();
      m.scale.setScalar(SCALE);
      m.position.set(s.x, s.y - 0.3, s.z);
      m.rotation.y = s.rot;
      m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = shadows; o.receiveShadow = true; } });
      group.add(m);
    }
  });
  return { object: group, dispose() { alive = false; group.removeFromParent(); } };
}
