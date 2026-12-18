// Each race dresses its own route. In every cup two of the three races share a road (the same
// city, a different hour), so each race brings trackside dressing of its own on top of the city:
// festival bunting strung over the road, lit arches, feather flags or lantern posts, in that race's
// colours. Put up when the race is set up and taken down when the next one is, so a route kept
// between two races of a cup changes its dress with them.
//
// One merged mesh for the lit parts and one for the rest (two draw calls); the lights glow by the
// world's lights level, faint by day and bright after dark.

import * as THREE from 'three';
import type { Track } from './track';
import type { Atmosphere } from '../render/tod';
import { mulberry32 } from '../core/rng';

export type DressStyle = 'bunting' | 'arches' | 'flags' | 'lanterns';
export interface Dress { style: DressStyle; colours: string[] }

/** Every race's dress. Races that share a route in a cup always differ in style. */
export const EVENT_DRESS: Record<string, Dress> = {
  'japan-golden-gates': { style: 'lanterns', colours: ['#ff3d7f', '#2ee6ff', '#ffd23f'] },
  'japan-mirror-dawn': { style: 'flags', colours: ['#f4f1ea', '#d93a3a', '#f4f1ea'] },
  'japan-lanterns': { style: 'arches', colours: ['#ff9a3c', '#ff5a3c', '#ffd27a'] },
  'amazon-golden-canopy': { style: 'bunting', colours: ['#ffcc33', '#2fb36b', '#ff7a2f'] },
  'amazon-cloudburst': { style: 'lanterns', colours: ['#39e6c4', '#9cff57', '#39b6ff'] },
  'amazon-firefly-night': { style: 'arches', colours: ['#d4ff5a', '#7dffb2', '#ffe55a'] },
  'rome-oro': { style: 'flags', colours: ['#f2c14e', '#8c1c13', '#f2c14e'] },
  'rome-trionfo': { style: 'bunting', colours: ['#009246', '#f4f5f0', '#ce2b37'] },
  'rome-cupolone': { style: 'arches', colours: ['#ffb347', '#ff7b54', '#ffd8a8'] },
  'everest-basecamp-dawn': { style: 'bunting', colours: ['#2f6fdb', '#f4f5f0', '#d9312b', '#2fa44f', '#f2c230'] },
  'everest-ascent': { style: 'flags', colours: ['#f2c230', '#d9312b', '#2f6fdb'] },
  'everest-starlight': { style: 'lanterns', colours: ['#9ad8ff', '#d6c2ff', '#ffffff'] },
  'newyork-rainlight-run': { style: 'flags', colours: ['#ffcc00', '#1a1a1a', '#ffcc00'] },
  'newyork-steam-sunrise': { style: 'bunting', colours: ['#ff7a45', '#ffd29c', '#4a6fa5'] },
  'newyork-lumen-nights': { style: 'arches', colours: ['#ff2fd2', '#2fe8ff', '#b46bff'] },
  'baycity-above-the-fog': { style: 'flags', colours: ['#c0362c', '#f4efe6', '#c0362c'] },
  'baycity-squall': { style: 'lanterns', colours: ['#ffb000', '#ff5a1f', '#ffe08a'] },
  'baycity-lamplighter': { style: 'arches', colours: ['#ffd27a', '#ff9f4a', '#fff1c9'] },
  'wildwest-sundown-run': { style: 'bunting', colours: ['#c1442e', '#f2e3c6', '#2b5d8a'] },
  'wildwest-first-light': { style: 'flags', colours: ['#e8a33d', '#7a3b1f', '#e8a33d'] },
  'wildwest-lantern-night': { style: 'lanterns', colours: ['#ffb347', '#ff8a2a', '#ffd9a0'] },
  'madrid-hora-dorada': { style: 'flags', colours: ['#c60b1e', '#ffc400', '#c60b1e'] },
  'madrid-tormenta': { style: 'arches', colours: ['#7fd3ff', '#ffffff', '#a8b8ff'] },
  'madrid-noche-caldera': { style: 'bunting', colours: ['#ff3b30', '#ffcc00', '#ff8a00'] },
  'greece-skala-dawn': { style: 'bunting', colours: ['#0d5eaf', '#f4f5f0', '#0d5eaf'] },
  'greece-akropolis-ring': { style: 'flags', colours: ['#f4f5f0', '#0d5eaf', '#f2c230'] },
  'greece-helios-run': { style: 'arches', colours: ['#ffd36b', '#ff9b3d', '#fff2c4'] },
  'venice-arrivo': { style: 'flags', colours: ['#8a1538', '#f2c14e', '#8a1538'] },
  'venice-temporale': { style: 'lanterns', colours: ['#5ad1ff', '#d6f3ff', '#7a9cff'] },
  'venice-notte-dei-fuochi': { style: 'arches', colours: ['#ff4f6d', '#ffd23f', '#5affc8'] },
};

/** Pieces kept this far (m) from the start, the finish, tunnels and low bridges. */
const CLEAR = 60;

export interface EventDressing {
  group: THREE.Group;
  dispose(): void;
}

/** A small mesh builder: boxes, quads and triangles into one position/normal/colour buffer. */
class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  private c = new THREE.Color();

  tri(a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, colour: string, shade = 1) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    this.c.set(colour).multiplyScalar(shade);
    for (const p of [a, b, d]) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }

  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, colour: string, shade = 1) {
    this.tri(a, b, c, colour, shade);
    this.tri(a, c, d, colour, shade);
  }

  /** an axis-aligned-in-yaw box: centre, size, yaw */
  box(cx: number, cy: number, cz: number, w: number, h: number, d: number, yaw: number, colour: string) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const v = (x: number, y: number, z: number) => new THREE.Vector3(cx + x * c + z * s, cy + y, cz - x * s + z * c);
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const p = [v(-hw, -hh, -hd), v(hw, -hh, -hd), v(hw, hh, -hd), v(-hw, hh, -hd), v(-hw, -hh, hd), v(hw, -hh, hd), v(hw, hh, hd), v(-hw, hh, hd)];
    this.quad(p[0], p[3], p[2], p[1], colour, 0.8);
    this.quad(p[4], p[5], p[6], p[7], colour, 0.8);
    this.quad(p[0], p[4], p[7], p[3], colour, 0.9);
    this.quad(p[1], p[2], p[6], p[5], colour, 0.9);
    this.quad(p[3], p[7], p[6], p[2], colour, 1);
  }

  mesh(material: THREE.Material, name: string): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}

/** Sample indices along the race's part of the road, every `step` m, clear of the start, finish,
 *  tunnels, low bridges, bridges and glide gates. */
export function dressSpots(track: Track, step: number, offset = 0): number[] {
  const out: number[] = [];
  const near = (i: number, j: number) => Math.abs(track.delta(j, i)) * track.ds < CLEAR;
  const pieces = (track.def.setPieces ?? []).filter((p) => p.kind === 'tunnel' || p.kind === 'low').map((p) => Math.round(p.s / track.ds));
  const last = track.closed ? track.n : track.raceEnd;
  for (let s = offset; s < last * track.ds; s += step) {
    const i = track.idx(Math.round(s / track.ds));
    if (near(i, track.startIndex) || near(i, track.finishIndex)) continue;
    if (pieces.some((p) => near(i, p))) continue;
    if (track.bridge[i]) continue;
    const m = Math.round(25 / track.ds);
    if (track.gates.some((g) => {
      const a = track.idx(g.kickFrom - m), d = track.forward(a, i);
      return d >= 0 && d <= track.forward(a, track.idx(g.land + m));
    })) continue;
    out.push(i);
  }
  return out;
}

/** Puts up the race's dressing (or nothing, for an event without one). */
export function buildEventDressing(track: Track, eventId: string, atm: Atmosphere): EventDressing | null {
  const dress = EVENT_DRESS[eventId];
  if (!dress) return null;
  const solid = new Builder(), lit = new Builder();
  const rand = mulberry32([...eventId].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));
  const pick = (k: number) => dress.colours[k % dress.colours.length];
  const pole = '#2a2d33';

  /** a spot at the wall's back on one side, or null where the land falls away */
  const edge = (i: number, side: 1 | -1, out = 0.7) => {
    const lat = side * (track.wallOffset(i) + out);
    const p = track.pointAt(i, lat);
    const ground = track.terrainHeight(p.x, p.z, i);
    if (Math.abs(ground - p.y) > 1.6) return null;
    return { x: p.x, y: Math.max(p.y, ground), z: p.z, heading: p.heading };
  };

  if (dress.style === 'bunting' || dress.style === 'arches') {
    const step = dress.style === 'bunting' ? 90 : 120;
    const spots = dressSpots(track, step, step * 0.5);
    spots.forEach((i, n) => {
      const L = edge(i, -1), R = edge(i, 1);
      if (!L || !R) return;
      const h = dress.style === 'bunting' ? 6.2 : 6.8;
      const yaw = L.heading;
      solid.box(L.x, L.y + h / 2, L.z, 0.22, h, 0.22, yaw, pole);
      solid.box(R.x, R.y + h / 2, R.z, 0.22, h, 0.22, yaw, pole);
      const a = new THREE.Vector3(L.x, L.y + h, L.z), b = new THREE.Vector3(R.x, R.y + h, R.z);
      const span = a.distanceTo(b);
      if (dress.style === 'bunting') {
        // two strings of pennants, each sagging in a curve, in the race's colours
        for (const drop of [0, 0.9]) {
          const count = Math.max(6, Math.round(span / 0.9));
          for (let k = 0; k < count; k++) {
            const t0 = k / count, t1 = (k + 0.7) / count;
            const sag = (t: number) => 1.3 * 4 * t * (1 - t) + drop;
            const p0 = a.clone().lerp(b, t0); p0.y -= sag(t0);
            const p1 = a.clone().lerp(b, t1); p1.y -= sag(t1);
            const tip = p0.clone().lerp(p1, 0.5); tip.y -= 0.55;
            const c = pick(k + n);
            solid.tri(p0, p1, tip, c);
            solid.tri(p1, p0, tip, c, 0.85);
          }
        }
      } else {
        // a lit arch: a beam across with a row of lamps under it, and lamps up each post
        const dir = new THREE.Vector3().subVectors(b, a).normalize();
        const beamYaw = Math.atan2(dir.x, dir.z) + Math.PI / 2;
        const mid = a.clone().lerp(b, 0.5);
        solid.box(mid.x, mid.y + 0.15, mid.z, span + 0.3, 0.3, 0.3, beamYaw, pole);
        const lamps = Math.max(8, Math.round(span / 1.1));
        for (let k = 0; k <= lamps; k++) {
          const p = a.clone().lerp(b, k / lamps);
          lit.box(p.x, p.y - 0.12, p.z, 0.28, 0.28, 0.28, beamYaw, pick(k + n));
        }
        for (const P of [L, R]) for (let k = 1; k <= 5; k++) lit.box(P.x, P.y + (h * k) / 6, P.z, 0.3, 0.3, 0.3, yaw, pick(k + n));
      }
    });
  } else {
    const step = dress.style === 'flags' ? 18 : 20;
    for (const side of [1, -1] as const) {
      dressSpots(track, step, side > 0 ? 0 : step / 2).forEach((i, n) => {
        const P = edge(i, side, 0.9);
        if (!P) return;
        if (dress.style === 'flags') {
          // a feather flag: a pole and a tall curved sail facing the road
          const h = 4.4 + rand() * 0.4;
          solid.box(P.x, P.y + h / 2, P.z, 0.08, h, 0.08, P.heading, pole);
          const c = pick(n);
          const fwd = new THREE.Vector3(Math.sin(P.heading), 0, Math.cos(P.heading));
          const base = new THREE.Vector3(P.x, P.y + 1.2, P.z);
          for (let k = 0; k < 4; k++) {
            const y0 = 1.2 + (k * (h - 1.4)) / 4, y1 = 1.2 + ((k + 1) * (h - 1.4)) / 4;
            const w0 = 0.75 + 0.15 * Math.sin((k / 4) * Math.PI), w1 = 0.75 + 0.15 * Math.sin(((k + 1) / 4) * Math.PI);
            const q = (y: number, w: number) => base.clone().add(new THREE.Vector3(0, y - 1.2, 0)).addScaledVector(fwd, w);
            const p0 = q(y0, 0), p1 = q(y0, w0), p2 = q(y1, w1), p3 = q(y1, 0);
            solid.quad(p0, p1, p2, p3, c, k % 2 ? 0.92 : 1);
            solid.quad(p0, p3, p2, p1, c, 0.8);
          }
        } else {
          // a lantern post: a dark post with a glowing lamp box near the top
          const h = 3.4;
          solid.box(P.x, P.y + h / 2, P.z, 0.12, h, 0.12, P.heading, pole);
          solid.box(P.x, P.y + h + 0.05, P.z, 0.5, 0.08, 0.5, P.heading, pole);
          lit.box(P.x, P.y + h - 0.35, P.z, 0.42, 0.6, 0.42, P.heading, pick(n));
        }
      });
    }
  }

  const group = new THREE.Group();
  group.name = 'event-dressing';
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide });
  // the fabric keeps a little of its own colour in any light, so a race's colours read at dusk too
  // (the dark poles stay dark)
  solidMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.28;',
    );
  };
  const litMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const sm = solid.mesh(solidMat, 'event-dressing-solid');
  if (sm) { sm.castShadow = true; sm.receiveShadow = true; group.add(sm); }
  const lm = lit.mesh(litMat, 'event-dressing-lit');
  if (lm) {
    // faint by day, bright enough to bloom after dark
    lm.onBeforeRender = () => litMat.color.setScalar(0.55 + 1.75 * atm.lights);
    group.add(lm);
  }
  return {
    group,
    dispose() {
      group.removeFromParent();
      for (const m of [sm, lm]) m?.geometry.dispose();
      solidMat.dispose();
      litMat.dispose();
    },
  };
}
