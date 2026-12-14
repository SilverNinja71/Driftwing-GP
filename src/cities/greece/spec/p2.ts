// Package P2's acceptance checks (CITY.md 15, P2): the look core and the Akropolis. Each entry throws
// on a miss.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { check, near, within, all, type Spec } from './assert';
import { Baker, CELL } from '../art/geo';
import { atlasTexture, paintAtlas, ATLAS } from '../art/atlas';
import { greekMaterial, GR_U } from '../art/material';
import * as K from '../art/orders';
import { siteExtra, lodNear, lodReach } from '../art/site';
import { buildProps, PROP_CELL } from '../art/props';
import { AKROPOLIS_SITE, propylaiaFrame, corridorGaps, MAIDEN } from '../art/akropolis';
import { art } from '../art';
import { kit } from '../kit';
import { CHECK_KINDS } from '../sites';
import { SITES, PROPYLAIA } from '../places';
import { GREECE_LAND } from '../land';
import { roadTrack, distAny } from '../roadGrid';
import { PRESETS } from '../../../render/quality';
import type { PropItem } from '../../../world/propsLayout';
import type { Atmosphere } from '../../../render/tod';

const I = () => K.T(0, 0, 0);
const count = (f: (b: Baker, l: 0 | 1) => void): [number, number] => {
  const a = new Baker(), b = new Baker();
  f(a, 0); f(b, 1);
  return [a.tris, b.tris];
};
const THEATRE_T: K.TheatreSpec = { orchR: 12, outerR: 62, y: 19, rake: 0.43, spread: 2.2, row: 2.2, diazoma: 36, wedges: 8 };

/** lm/count.ts's numbers (CITY.md 15 P2): [name, LOD0, LOD1 or -1, builder]. */
const COUNTS: [string, number, number, (b: Baker, l: 0 | 1) => void][] = [
  ['Parthenon', 14034, 3594, (b, l) => K.doricTemple(b, I(), K.parthenonSpec(), l)],
  ['Temple of Helios', 4732, 1434, (b, l) => K.doricTemple(b, I(), K.heliosSpec(), l)],
  ['Propylaia', 3812, 1164, (b, l) => K.propylaia(b, I(), 27, 1.8, l)],
  ['picture hall', 620, 230, (b, l) => K.pictureHall(b, I(), -1, 27, l)],
  ['Nike bastion', 2854, 678, (b, l) => K.nikeBastion(b, I(), l)],
  ['maiden temple', 7746, 2210, (b, l) => K.maidenTemple(b, I(), l)],
  ['theatre', 3344, 720, (b, l) => K.theatre(b, I(), THEATRE_T, l)],
  ['stage ruin', 1802, 714, (b, l) => K.stageRuin(b, I(), 19, l)],
  ['stoa', 5526, 1386, (b, l) => K.stoa(b, I(), [20, 16, 12.5], l)],
];

const ctx = (name: 'low' | 'medium' | 'high' | 'ultra', shadows = true) => ({ shadows, preset: PRESETS[name], renderer: null });
const atm = (lights: number) => ({ lights } as unknown as Atmosphere);

function meshes(o: THREE.Object3D) {
  const out: THREE.Mesh[] = [];
  o.traverse((c) => { if ((c as THREE.Mesh).isMesh) out.push(c as THREE.Mesh); });
  return out;
}

function siteTris(lod: 0 | 1, preset: 'low' | 'medium') {
  const b = new Baker();
  AKROPOLIS_SITE.build(lod, b, roadTrack('greece-akropolis'), PRESETS[preset]);
  return b;
}

/** The vertex sweep (CITY.md 7.6) of one LOD0 geometry against both routes. */
function sweep(g: THREE.BufferGeometry): string[] {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const gap = corridorGaps();
  const tracks = ['greece-helios', 'greece-akropolis'].map(roadTrack);
  const inv = propylaiaFrame().invert(), v = new THREE.Vector3();
  const seen = new Set<string>(), misses: string[] = [];
  const glide = (x: number, z: number) => {
    let best = Infinity;
    for (const t of tracks) for (const gt of t.gates) {
      const ax = gt.start[0], az = gt.start[2], dx = gt.target[0] - ax, dz = gt.target[2] - az, l2 = dx * dx + dz * dz;
      const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - 8.6);
    }
    return best;
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const key = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const above = y - GREECE_LAND.height(x, z);
    if (above <= 0.3) continue;
    if (above > 10 && glide(x, z) < 20) misses.push(`(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) is ${above.toFixed(1)} m up within 20 m of a glide band`);
    if (distAny(x, z) > 30) continue;
    v.set(x, y, z).applyMatrix4(inv);
    const wing = Math.abs(v.x) < 40 && Math.abs(v.z) < 45;
    const need = wing ? 2.5 : 4.0, d = gap(x, z);
    if (d < need) misses.push(`(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) is ${d.toFixed(2)} m beyond a corridor (needs ${need}${wing ? ', Propylaia wing' : ''})`);
  }
  return misses.slice(0, 20);
}

/** The 2D context's text calls, spelt in pieces so this file does not trip P1's own scan. */
const TEXT = new RegExp(['fill', 'stroke'].map((w) => w + 'Te' + 'xt').join('|'));

export const SPECS: Spec[] = [
  {
    name: 'the atlas: 1 x 1 at 0.5 in Node; painted cells have mean 0.5; no text drawing anywhere in art/',
    run: () => {
      const t = atlasTexture() as THREE.DataTexture;
      check(t.image.width === 1 && t.image.height === 1, 'Node atlas is 1 x 1');
      check((t.image.data as Uint8Array)[0] === 128, 'Node atlas is 0.5');
      const { data, means } = paintAtlas();
      check(data.length === ATLAS.size * ATLAS.size * 4, 'atlas size');
      all(Object.entries(CELL), ([n, c]) => near(means[c], 0.5, 0.01, `cell ${n} mean`), 'cell means');
      // FLAT: albedo = vertex colour x 2 x luminance (the shader's formula) leaves the colour unchanged
      const lumFlat = data[(ATLAS.gutter * ATLAS.size + ATLAS.gutter) * 4] / 255;
      for (const c of [0.1, 0.5, 0.9]) near(c * 2 * lumFlat, c, 0.005, 'FLAT albedo');
      const dir = fileURLToPath(new URL('../art/', import.meta.url));
      for (const f of ['atlas.ts', 'material.ts', 'orders.ts', 'akropolis.ts', 'site.ts', 'props.ts', 'geo.ts']) {
        const src = readFileSync(dir + f, 'utf8');
        check(!TEXT.test(src.replace(/\/\/.*$/gm, '')), `${f} draws no text`);
      }
    },
  },
  {
    name: 'the material: one shared instance with the atlas, night hook and GR_U',
    run: () => {
      const m = greekMaterial();
      check(m === greekMaterial(), 'one instance');
      check(m.map === atlasTexture() && m.vertexColors && m.roughness === 0.85 && m.metalness === 0, 'material settings');
      const sh = { uniforms: {} as Record<string, unknown>, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <emissivemap_fragment>' };
      m.onBeforeCompile(sh as never, null as never);
      check(sh.uniforms.uLights === GR_U.uLights, 'uLights shared');
      check(sh.fragmentShader.includes('textureGrad') && sh.vertexShader.includes('aCell'), 'atlas sampled in the vertex cell');
    },
  },
  {
    name: 'every ported builder within 2 % of lm/count.ts',
    run: () => all(COUNTS, ([n, t0, t1, f]) => {
      const [a, b] = count(f);
      within(a, t0 * 0.98, t0 * 1.02, `${n} LOD0`);
      within(b, t1 * 0.98, t1 * 1.02, `${n} LOD1`);
    }, 'builders'),
  },
  {
    name: 'the Propylaia: inner column faces 13.5 m either side, nothing over the corridor',
    run: () => {
      const b = new Baker();
      K.propylaia(b, I(), PROPYLAIA.clear, PROPYLAIA.step, 0);
      const g = b.geometry(), p = g.getAttribute('position'), cell = g.getAttribute('aCell');
      let col = Infinity, any = Infinity;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), z = Math.abs(p.getZ(i));
        any = Math.min(any, z);
        // the Doric shafts' feet (fluted facets at the stylobates' levels 1.0 and 2.8)
        if (cell.getX(i) === CELL.FLUTE && (Math.abs(y - 1) < 0.01 || Math.abs(y - 2.8) < 0.01)) col = Math.min(col, z);
      }
      near(col, 13.5, 0.05, 'inner column face');
      const t = roadTrack('greece-akropolis'), i = Math.round(PROPYLAIA.s / t.ds) % t.n;
      within(any - (t.halfW[i] + t.shoulder), 2.5, 99, 'nearest piece beyond the corridor');
    },
  },
  {
    name: 'the Akropolis site: 30.3k / 9.1k tris (5 %); Low drops the maiden temple; one material',
    run: () => {
      const a0 = siteTris(0, 'medium').tris, a1 = siteTris(1, 'medium').tris;
      within(a0, 30300 * 0.95, 30300 * 1.05, 'LOD0 tris');
      within(a1, 9100 * 0.95, 9100 * 1.05, 'LOD1 tris');
      const [, m1] = count((b, l) => K.maidenTemple(b, I(), l));
      near(a1 - siteTris(1, 'low').tris, m1, 1, 'Low leaves out the maiden temple');
      const g = siteTris(0, 'medium').geometry();
      const cells = g.getAttribute('aCell'), max = Math.max(...Object.values(CELL));
      for (let i = 0; i < cells.count; i += 3) check(Number.isInteger(cells.getX(i)) && cells.getX(i) >= 0 && cells.getX(i) <= max, 'aCell within CELL');
      const lit = g.getAttribute('aLit');
      let flood = 0;
      for (let i = 0; i < lit.count; i++) flood = Math.max(flood, lit.getY(i));
      within(flood, 0.5, 1, 'the floodlight is baked');
    },
    timeout: 30000,
  },
  {
    name: 'site LOD: 10 % hysteresis at section 3.3\'s reaches; LOD1 on Low; shadow copy on layer 7',
    run: () => {
      near(lodReach('akropolis', 'medium'), 180, 0, 'Medium reach');
      near(lodReach('akropolis', 'high'), 270, 0, 'High reach');
      near(lodReach('akropolis', 'ultra'), 360, 0, 'Ultra reach');
      check(lodNear(false, 179, 180, false) && !lodNear(false, 181, 180, false), 'enters at the reach');
      check(lodNear(true, 197, 180, false) && !lodNear(true, 199, 180, false), 'leaves past 1.1 x the reach');
      check(!lodNear(false, 0, 180, true), 'never near on Low');
      const t = roadTrack('greece-akropolis');
      const ex = siteExtra([AKROPOLIS_SITE], t, ctx('medium'));
      check(ex.object.name === 'greece-sites', 'named greece-sites');
      const ms = meshes(ex.object);
      check(ms.every((m) => m.material === greekMaterial()), 'every site mesh uses the one material');
      const l0 = ms.find((m) => m.name.endsWith('lod0'))!, l1 = ms.find((m) => m.name.endsWith('lod1'))!;
      const sh = ms.find((m) => m.name.endsWith('shadow'))!;
      check(!!sh && sh.layers.mask === 1 << 7 && sh.castShadow && !l0.castShadow && !l1.castShadow, 'one shadow copy on layer 7');
      check((ex.bands ?? []).length >= 4, 'TV camera bands for the Parthenon and the Propylaia');
      const cam = new THREE.PerspectiveCamera();
      const S = SITES.akropolis;
      const at = (d: number) => { cam.position.set(S.x + S.r + d, 50, S.z); ex.update!(1, atm(0.3), cam); };
      at(300); check(!l0.visible && l1.visible, 'far: LOD1');
      at(170); check(l0.visible && !l1.visible, 'near: LOD0');
      at(190); check(l0.visible, 'still LOD0 inside the hysteresis');
      at(200); check(!l0.visible && l1.visible, 'LOD1 past 1.1 x');
      near(GR_U.uLights.value, 0.3, 1e-9, 'update sets uLights');
      ex.setShadows!(false); check(!sh.visible, 'setShadows off');
      ex.dispose();
      const lowEx = siteExtra([AKROPOLIS_SITE], t, ctx('low'));
      const lm = meshes(lowEx.object);
      check(!lm.some((m) => m.name.endsWith('shadow')), 'no shadow copy on Low');
      cam.position.set(S.x, 50, S.z); lowEx.update!(1, atm(0), cam);
      check(lm.filter((m) => m.visible).every((m) => m.name.endsWith('lod1')), 'Low draws LOD1 even at the site');
      lowEx.dispose();
    },
    timeout: 60000,
  },
  {
    name: 'vertex sweep of the Akropolis site on both routes (Propylaia wings by the arch rule)',
    run: () => {
      const misses = sweep(siteTris(0, 'medium').geometry());
      check(misses.length === 0, `sweep:\n  ${misses.join('\n  ')}`);
      // the maiden temple's porches 7.1 m beyond the corridor (CITY.md 7.1): at least 5
      const gap = corridorGaps();
      within(gap(MAIDEN.x, MAIDEN.z - 13.5), 5, 99, 'maiden temple porch front');
    },
    timeout: 120000,
  },
  {
    name: 'every kind in kit.props.sizes has a shape, except the check kinds and kaiki',
    run: () => {
      const items: PropItem[] = [];
      const skip = new Set<string>([...CHECK_KINDS, 'kaiki']);
      const kinds = Object.keys(kit.props.sizes).filter((k) => !skip.has(k));
      const warn = console.warn;
      const missing: string[] = [];
      console.warn = (m: string) => { missing.push(String(m)); };
      try {
        kinds.forEach((k, i) => items.push({ kind: k as PropItem['kind'], x: i * 10, y: 0, z: 0, rot: 0, radius: 2, height: 4, variant: 0.5, water: false }));
        const pb = art.buildProps(items, false);
        pb.dispose();
      } finally { console.warn = warn; }
      check(missing.length === 0, missing.join('; '));
    },
    timeout: 30000,
  },
  {
    name: 'buildProps: one mesh per occupied 500 m cell; update sets uLights; dispose frees every geometry',
    run: () => {
      const shape = (b: Baker) => K.box(b, 2, 3, 2, I(), '#ffffff');
      const it = (x: number, z: number): PropItem => ({ kind: 'house_cube' as PropItem['kind'], x, y: 0, z, rot: 0.3, radius: 2, height: 3, variant: 0.2, water: false });
      const items = [it(10, 10), it(20, 30), it(PROP_CELL + 5, 10), it(-5, -5), { ...it(0, 0), kind: 'chk_parthenon' as PropItem['kind'] }];
      const pb = buildProps(items, true, { house_cube: shape });
      const ms = meshes(pb.group);
      check(pb.group.name === 'props', 'group named props');
      check(ms.length === 3, `3 occupied cells, got ${ms.length}`);
      check(ms.every((m) => m.material === greekMaterial() && m.castShadow), 'one material, casting');
      pb.update(2, 0.7);
      near(GR_U.uLights.value, 0.7, 1e-9, 'uLights');
      pb.setShadows(false);
      check(ms.every((m) => !m.castShadow), 'setShadows');
      let freed = 0;
      for (const m of ms) m.geometry.addEventListener('dispose', () => freed++);
      pb.dispose();
      check(freed === ms.length, 'dispose frees every geometry');
    },
  },
];
