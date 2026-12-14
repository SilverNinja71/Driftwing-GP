// Small life (CITY.md 9.4, ATMOSPHERE 8.1): swifts, gulls, falcons, doves and bats by the hour, one
// InstancedMesh in the one Greek material (1 call). Each bird is 8 triangles: a body and two
// wings, faced both ways, so a wing beat is just the instance's height scale running from +1
// (wings up) to -0.8 (wings down). Paths are loops round fixed haunts, worked out from the clock
// each frame into the instance matrices (no per-frame allocation).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { QualityName } from '../../../core/save';
import { naturalHeight } from '../region';
import { THEATRE, CHURCHES } from '../places';
import { Baker } from './geo';
import { greekMaterial, GR_U } from './material';

export type Species = 'swift' | 'gull' | 'falcon' | 'dove' | 'bat';

/** Birds drawn at once on each preset (bats take the doves' places after dark). */
export const BIRD_COUNT: Record<QualityName, number> = { low: 20, medium: 51, high: 74, ultra: 100 };
/** [Low, Medium, High, Ultra] per species (ATMOSPHERE 8.1); bats share the doves' slots. */
const SHARE: Record<Exclude<Species, 'bat'>, [number, number, number, number]> = {
  swift: [12, 30, 44, 60], gull: [6, 12, 18, 24], falcon: [2, 3, 4, 6], dove: [0, 6, 8, 10],
};
const PRESET_INDEX: Record<QualityName, number> = { low: 0, medium: 1, high: 2, ultra: 3 };

/** Hours each flies, its span (m; about 2.5x life, dark against the sky, so they read from the car),
 *  colour, speed (m/s), wing beats per second and gliding share. */
export const SPECIES: Record<Species, { from: number; to: number; span: number; colour: string; speed: number; beat: number; glide: number }> = {
  swift: { from: 17.5, to: 20.5, span: 1.0, colour: '#17130f', speed: 27, beat: 9, glide: 0.25 },
  gull: { from: 6, to: 20, span: 1.9, colour: '#5c646b', speed: 8, beat: 2.2, glide: 0.7 },
  falcon: { from: 16, to: 20.5, span: 2.3, colour: '#2e2420', speed: 19, beat: 4.5, glide: 0.5 },
  dove: { from: 6, to: 19, span: 1.25, colour: '#5a5d68', speed: 7, beat: 6, glide: 0.2 },
  bat: { from: 20.3, to: 23, span: 0.75, colour: '#1e1a18', speed: 6, beat: 12, glide: 0 },
};

/** A haunt: a loop centre, its radius (m), height above the ground there, and how much it climbs. */
interface Haunt { x: number; z: number; r: number; up: number; rise: number }
const bell = CHURCHES.find((c) => c.id === 'bell_tower')!;
const domes = CHURCHES.filter((c) => c.id === 'aspro_blue' || c.id === 'aspro_terracotta' || c.id === 'kato_poli');
export const HAUNTS: Record<Species, Haunt[]> = {
  // round the Rock's south face, the theatre and Asprochori's bell tower, about 15-45 m up
  swift: [{ x: 40, z: 118, r: 34, up: 22, rise: 20 }, { x: THEATRE.x, z: THEATRE.z, r: 30, up: 20, rise: 16 }, { x: bell.x, z: bell.z, r: 22, up: 18, rise: 14 }],
  // over the fishing quay and the road beside it, the old port and the cove, low enough to be
  // seen from the car (never under 8 m)
  gull: [{ x: -350, z: 80, r: 50, up: 13, rise: 10 }, { x: -300, z: 112, r: 30, up: 12, rise: 8 }, { x: -470, z: -175, r: 45, up: 13, rise: 10 }, { x: -1650, z: -400, r: 30, up: 14, rise: 10 }],
  // along the north cliffs from the Skala to the cape (a long, thin loop)
  falcon: [{ x: -1350, z: -275, r: 520, up: 45, rise: 30 }],
  // between Asprochori's and Kato Poli's domes and over the theatre
  dove: [...domes.map((d) => ({ x: d.x, z: d.z, r: 9, up: 9, rise: 3 })), { x: THEATRE.x, z: THEATRE.z + 40, r: 14, up: 9, rise: 3 }],
  // round the lamps in both towns, kept above 6 m so they never meet a car
  bat: [{ x: -260, z: 150, r: 7, up: 7.5, rise: 2 }, { x: -1150, z: -335, r: 6, up: 7.5, rise: 2 }, { x: -300, z: 40, r: 6, up: 7.5, rise: 2 }],
};

/** A bird's flight: loop centre and height, radius and squash, rate (rad/s), phase, how much it
 *  climbs, its own hour shift (a flock thins out rather than vanishing at once) and the loop's turn. */
interface Flight { x: number; z: number; y: number; r: number; sq: number; w: number; ph: number; rise: number; shift: number; spin: number }
interface Slot { day: Species; night: Species | null; f: Flight; fn: Flight | null }

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function flight(sp: Species, k: number): Flight {
  const hs = HAUNTS[sp], h = hs[k % hs.length], a = hash(k * 3 + 1), b = hash(k * 7 + 2), c = hash(k * 11 + 3);
  const r = h.r * (0.6 + 0.6 * a);
  const ground = Math.max(0, naturalHeight(h.x, h.z));
  const falcon = sp === 'falcon';
  return {
    x: h.x + (b - 0.5) * h.r * (falcon ? 0.05 : 0.3), z: h.z + (c - 0.5) * (falcon ? 20 : h.r * 0.3),
    y: ground + h.up + c * h.rise * 0.5, r, sq: falcon ? 0.06 : 0.55 + 0.45 * b,
    w: ((SPECIES[sp].speed * (0.85 + 0.3 * c)) / r) * (a < 0.5 ? 1 : -1), ph: a * 6.283, rise: h.rise * 0.5,
    shift: (b - 0.5) * 0.5, spin: falcon ? 0 : c * 3.1,
  };
}

/** Which species fly each slot on a preset: the day birds, with bats in the doves' places by night. */
export function birdSlots(preset: QualityName): Slot[] {
  const pi = PRESET_INDEX[preset], out: Slot[] = [];
  let k = 0;
  for (const sp of ['swift', 'gull', 'falcon', 'dove'] as const) {
    for (let i = 0; i < SHARE[sp][pi]; i++, k++) {
      out.push({ day: sp, night: sp === 'dove' ? 'bat' : null, f: flight(sp, k), fn: sp === 'dove' ? flight('bat', k) : null });
    }
  }
  return out;
}

const flies = (sp: Species, hour: number, shift: number) => {
  const s = SPECIES[sp], h = hour - shift;
  return h >= s.from && h < s.to;
};

/** One bird at unit span, wing tips raised: body and two wings, faced both ways (8 triangles). */
export function birdGeometry(): THREE.BufferGeometry {
  const b = new Baker();
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const nose = V(0, 0, 0.32), tail = V(0, 0, -0.34), l = V(-0.07, 0, 0.02), r = V(0.07, 0, 0.02);
  const fl = V(-0.06, 0, 0.12), bl = V(-0.06, 0, -0.08), tipL = V(-0.5, 0.3, -0.16);
  const fr = V(0.06, 0, 0.12), br = V(0.06, 0, -0.08), tipR = V(0.5, 0.3, -0.16);
  const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [[nose, r, l], [l, r, tail], [fl, bl, tipL], [fr, tipR, br]];
  for (const [p, q, s] of faces) { b.tri(p, q, s, '#ffffff'); b.tri(p, s, q, '#ffffff'); }
  return b.geometry();
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color();
const HIDDEN = new THREE.Matrix4().makeScale(1e-3, 1e-3, 1e-3).setPosition(0, -500, 0);

export function birds(_track: Track, ctx: ExtrasContext): CityExtra {
  const slots = birdSlots(ctx.preset.name);
  const geo = birdGeometry();
  const mesh = new THREE.InstancedMesh(geo, greekMaterial(), Math.max(1, slots.length));
  mesh.name = 'greece-birds';
  mesh.frustumCulled = false; // they range over the whole island
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.count = slots.length;
  const night = slots.map(() => false);
  slots.forEach((s, i) => { mesh.setColorAt(i, _c.set(SPECIES[s.day].colour)); mesh.setMatrixAt(i, HIDDEN); });
  mesh.visible = false;

  return {
    object: mesh,
    update(time, atm) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      let any = false, recolour = false;
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        const useNight = s.night !== null && flies(s.night, atm.hour, s.f.shift);
        const sp: Species = useNight ? s.night! : s.day;
        const f = useNight ? s.fn! : s.f;
        if (useNight !== night[i]) { night[i] = useNight; mesh.setColorAt(i, _c.set(SPECIES[sp].colour)); recolour = true; }
        if (!flies(sp, atm.hour, f.shift)) { mesh.setMatrixAt(i, HIDDEN); continue; }
        any = true;
        const S = SPECIES[sp], dir = Math.sign(f.w);
        const a = f.ph + f.w * time;
        const ca = Math.cos(a), sa = Math.sin(a), cs = Math.cos(f.spin), sn = Math.sin(f.spin);
        // a loop squashed across its haunt and turned by its own spin; bats jitter round the lamps
        const jx = sp === 'bat' ? Math.sin(time * 7.3 + f.ph) * 1.2 : 0, jz = sp === 'bat' ? Math.cos(time * 5.9 + f.ph) * 1.2 : 0;
        const lx = ca * f.r, lz = sa * f.r * f.sq;
        _p.set(f.x + lx * cs - lz * sn + jx, f.y + Math.sin(a * 2 + f.ph) * f.rise, f.z + lx * sn + lz * cs + jz);
        // heading along the loop's tangent (+z is the bird's nose), banked into the turn
        const tx = -sa * f.r * dir, tz = ca * f.r * f.sq * dir;
        _e.set(0, Math.atan2(tx * cs - tz * sn, tx * sn + tz * cs), -dir * (sp === 'falcon' || sp === 'gull' ? 0.25 : 0.5));
        _q.setFromEuler(_e);
        // the beat: gulls and falcons glide between bursts of beats
        const burst = S.glide > 0 && Math.sin(time * 0.9 + f.ph * 3) < S.glide * 2 - 1 ? 0.25 : 1;
        let flap = Math.cos(time * S.beat * 6.283 + f.ph * 5) * burst;
        if (Math.abs(flap) < 0.15) flap = flap < 0 ? -0.15 : 0.15;
        _s.set(S.span, S.span * (flap > 0 ? flap : flap * 0.8), S.span);
        mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
      }
      mesh.visible = any;
      mesh.instanceMatrix.needsUpdate = true;
      if (recolour && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mesh.dispose();
    },
  };
}
