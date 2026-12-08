// The crowds package's checks (CITY.md 7.4, 7.6, 13 and 15's P5): the figures per preset, the gate
// group's clearance from the glide line, the cloth and card colours, no lettering, the banners'
// clearance and poles, one draw each and no allocation in update(). Each returns its failures.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { ROUTES } from '../routes';
import { CROWD_GROUPS, FLIGHTS, VEXILLA_S, VEXILLUM } from '../places';
import { buildCrowds, CARD_COLOURS, CLOTH_COLOURS, FIGURE_TRIS, ITEM, extras as crowdExtras } from '../art/crowds';
import { buildVexilla, extras as vexExtras, roadUnder, VEX } from '../art/vexilla';
import { PRESETS } from '../../../render/quality';
import type { CityExtra } from '../../artTypes';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const anello = () => tracks()['rome-anello'];

/** hue (degrees), saturation and value of an sRGB hex colour */
function hsv(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx > 0 ? d / mx : 0, mx];
}
/** a dark red (the club's): red hue, saturated, not bright */
export const isDarkRed = (hex: string) => { const [h, s, v] = hsv(hex); return (h <= 15 || h >= 340) && s >= 0.4 && v <= 0.7; };
/** a gold or ochre yellow */
export const isGold = (hex: string) => { const [h, s, v] = hsv(hex); return h >= 33 && h <= 58 && s >= 0.35 && v >= 0.5 && v <= 0.97; };

const lineDist = (x: number, z: number, a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  return Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.hypot(dx, dz);
};

const meshesOf = (e: CityExtra) => {
  const out: THREE.Mesh[] = [];
  e.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};

const toHex = (c: THREE.Color) => `#${c.getHexString()}`;

export const CHECKS: Record<string, () => string[]> = {
  'crowds: figures per preset (Low a quarter, Medium half with all 60 at the gate, High and Ultra 1,310)'() {
    const out: string[] = [];
    const total = CROWD_GROUPS.reduce((n, g) => n + g.people, 0);
    if (CROWD_GROUPS.length !== 14) out.push(`${CROWD_GROUPS.length} groups, not 14`);
    if (total !== 1310) out.push(`${total} people in the groups, not 1,310`);
    for (const name of ['low', 'medium', 'high', 'ultra'] as const) {
      const b = buildCrowds(anello(), name);
      const per = new Map<string, number>();
      for (const f of b.figures) per.set(f.group, (per.get(f.group) ?? 0) + 1);
      for (const g of CROWD_GROUPS) {
        const want = name === 'low' ? g.people / 4 : name === 'medium' ? (g.id === 'gate' ? g.people : g.people / 2) : g.people;
        const got = per.get(g.id) ?? 0;
        if (Math.abs(got - want) > 0.5) out.push(`${name}: ${g.id} has ${got} figures, wants ${want}`);
      }
      if (b.mesh.count !== b.figures.length) out.push(`${name}: the mesh draws ${b.mesh.count} of ${b.figures.length}`);
      if ((name === 'high' || name === 'ultra') && b.mesh.count !== 1310) out.push(`${name}: ${b.mesh.count} figures, not 1,310`);
      if (name === 'medium' && (per.get('gate') ?? 0) !== 60) out.push('medium: the gate group is not all 60');
      b.dispose();
    }
    return out;
  },
  'crowds: the gate group stands at least 17 m from the glide line; every figure on the ground'() {
    const out: string[] = [];
    const gate = FLIGHTS.find((f) => f.id === 'gate')!;
    const a: [number, number] = [gate.from[0], gate.from[2]], b: [number, number] = [gate.to[0], gate.to[2]];
    if (Math.hypot(a[0] - 522.5, a[1] - 290.1) > 0.5 || Math.hypot(b[0] - 714.9, b[1] - 374.1) > 0.5) out.push('the gate flight moved');
    for (const name of ['low', 'medium', 'high'] as const) {
      const c = buildCrowds(anello(), name);
      let min = Infinity;
      for (const f of c.figures) if (f.group === 'gate') min = Math.min(min, lineDist(f.x, f.z, [522.5, 290.1], [714.9, 374.1]));
      if (min < 17) out.push(`${name}: a gate figure ${min.toFixed(2)} m from the glide line`);
      const t = anello();
      for (const f of c.figures) {
        if (!Number.isFinite(f.y) || Math.abs(f.y - t.terrainHeight(f.x, f.z)) > 1e-3) { out.push(`${f.group}: a figure off the ground at (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`); break; }
      }
      c.dispose();
    }
    return out;
  },
  'colours: no cloth or card is dark red and gold; many festival colours; the banner is crimson and ivory with a thin gold fringe'() {
    const out: string[] = [];
    for (const [name, list] of [['cloths', CLOTH_COLOURS], ['cards', CARD_COLOURS]] as const) {
      if (new Set(list).size < 6) out.push(`${name}: only ${new Set(list).size} colours`);
      for (const c of list) if (isDarkRed(c) || isGold(c)) out.push(`${name}: ${c} is dark red or gold`);
    }
    const c = buildCrowds(anello(), 'high');
    const used = (item: number) => new Set(c.figures.filter((f) => f.item === item).map((f) => f.colour));
    if (used(ITEM.cloth).size < 6) out.push(`the gate waves only ${used(ITEM.cloth).size} colours`);
    if (used(ITEM.card).size < 6) out.push(`the cards show only ${used(ITEM.card).size} colours`);
    if (!c.figures.some((f) => f.group === 'gate' && f.item === ITEM.cloth)) out.push('the gate group waves no cloths');
    if (!c.figures.some((f) => f.group === 'r2-aventine' && f.item === ITEM.card)) out.push('the Aventine group holds no cards');
    // the instance colours on the GPU are those colours
    const item = c.mesh.geometry.getAttribute('aItem') as THREE.InstancedBufferAttribute;
    const col = new THREE.Color();
    for (let i = 0; i < c.figures.length; i++) {
      if (item.getW(i) === ITEM.none) continue;
      col.setRGB(item.getX(i), item.getY(i), item.getZ(i));
      const hex = toHex(col);
      if (isDarkRed(hex) || isGold(hex)) { out.push(`figure ${i} holds ${hex}`); break; }
    }
    c.dispose();
    // the banner's cloth by area
    if (!isDarkRed(VEX.crimson) || !isGold(VEX.gold)) out.push('the classifier misses the banner colours');
    const v = buildVexilla(anello());
    const g = v.mesh.geometry;
    const pos = g.getAttribute('position'), cc = g.getAttribute('color'), sway = g.getAttribute('aSway');
    const area = new Map<string, number>();
    const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3();
    const bronze = toHex(new THREE.Color(VEX.bronze));
    let cloth = 0;
    for (let t = 0; t < pos.count; t += 3) {
      col.setRGB(cc.getX(t), cc.getY(t), cc.getZ(t));
      const hex = toHex(col);
      if (hex === bronze) continue;
      pa.fromBufferAttribute(pos, t); pb.fromBufferAttribute(pos, t + 1); pc.fromBufferAttribute(pos, t + 2);
      const a = pb.sub(pa).cross(pc.sub(pa)).length() / 2;
      area.set(hex, (area.get(hex) ?? 0) + a);
      cloth += a;
      if (sway.getX(t) < 0) out.push('a cloth vertex with negative sway');
    }
    const frac = (h: string) => (area.get(toHex(new THREE.Color(h))) ?? 0) / cloth;
    if (frac(VEX.gold) > 0.1) out.push(`gold is ${(frac(VEX.gold) * 100).toFixed(1)} % of the cloth`);
    if (frac(VEX.ivory) < 0.1) out.push(`ivory is only ${(frac(VEX.ivory) * 100).toFixed(1)} % of the cloth`);
    if (frac(VEX.crimson) < 0.5) out.push(`crimson is only ${(frac(VEX.crimson) * 100).toFixed(1)} % of the cloth`);
    const top2 = [...area.entries()].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([h]) => h);
    if (top2.some(isDarkRed) && top2.some(isGold)) out.push(`the banner's two main colours are ${top2.join(' and ')}`);
    if (area.size !== 3) out.push(`the banner has ${area.size} cloth colours, not 3`);
    v.dispose();
    return out;
  },
  'lettering: building the crowds and banners never calls fillText or strokeText'() {
    const out: string[] = [];
    const calls: string[] = [];
    const g = globalThis as unknown as { document?: { createElement: (t: string) => unknown } };
    const had = 'document' in g, old = g.document;
    const ctx = new Proxy({}, {
      get: (_t, k) => {
        if (k === 'fillText' || k === 'strokeText') return () => calls.push(String(k));
        if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
        if (k === 'measureText') return () => ({ width: 0 });
        return () => ({ addColorStop() {} });
      },
      set: () => true,
    });
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
    try {
      for (const p of [PRESETS.low, PRESETS.high]) {
        const ctxx = { shadows: true, preset: p, renderer: null };
        for (const e of [...crowdExtras(anello(), ctxx), ...vexExtras(anello(), ctxx)]) e.dispose();
      }
    } finally {
      if (had) g.document = old; else delete g.document;
    }
    if (calls.length) out.push(`painted text: ${calls.join(', ')}`);
    return out;
  },
  'banners: six arches, poles 17 m out, the cloth at least 9.5 m over the road, about 1.0 k triangles'() {
    const out: string[] = [];
    for (const [id, t] of Object.entries(tracks())) {
      const v = buildVexilla(t);
      if (id === 'rome-anello' && v.spots.length !== VEXILLA_S.length) out.push(`${id}: ${v.spots.length} arches, not ${VEXILLA_S.length}`);
      for (const s of v.spots) {
        for (const [px, pz] of s.poles) {
          const d = Math.hypot(px - s.x, pz - s.z);
          if (Math.abs(d - 17) > 0.01) out.push(`${id} arch ${s.k}: a pole ${d.toFixed(2)} m out`);
          // across the road: the pole's offset is along the prop's local x
          const across = Math.abs((px - s.x) * Math.cos(VEXILLUM.rot) - (pz - s.z) * Math.sin(VEXILLUM.rot));
          if (Math.abs(across - 17) > 0.01) out.push(`${id} arch ${s.k}: a pole not across the road`);
          const i = t.nearestGlobal(px, pz);
          const lat = Math.abs((px - t.x[i]) * t.rx[i] + (pz - t.z[i]) * t.rz[i]);
          if (lat - VEX.postR < 12) out.push(`${id} arch ${s.k}: a pole's inner edge ${(lat - VEX.postR).toFixed(1)} m from the centre line`);
        }
      }
      const g = v.mesh.geometry;
      const pos = g.getAttribute('position'), sway = g.getAttribute('aSway'), cc = g.getAttribute('color');
      const bronze = new THREE.Color(VEX.bronze);
      let min = Infinity;
      for (let i = 0; i < pos.count; i++) {
        const isPole = Math.abs(cc.getX(i) - bronze.r) < 1e-6 && Math.abs(cc.getY(i) - bronze.g) < 1e-6 && Math.abs(cc.getZ(i) - bronze.b) < 1e-6;
        if (isPole) { if (sway.getX(i) !== 0) out.push(`${id}: a pole sways`); continue; }
        min = Math.min(min, pos.getY(i) - roadUnder(t, pos.getX(i), pos.getZ(i)));
      }
      if (v.spots.length && min < 9.5) out.push(`${id}: the cloth's lowest point ${min.toFixed(2)} m over the road`);
      const tris = pos.count / 3;
      if (v.spots.length === 6 && (tris < 600 || tris > 1100)) out.push(`${id}: ${tris} banner triangles (budget 1.0 k + 10 %)`);
      v.dispose();
    }
    return out;
  },
  'draws: one mesh each, no shadow draws; 26 triangles a figure'() {
    const out: string[] = [];
    const ctx = { shadows: true, preset: PRESETS.medium, renderer: null };
    for (const [name, list] of [['crowds', crowdExtras(anello(), ctx)], ['banners', vexExtras(anello(), ctx)]] as const) {
      if (list.length !== 1) out.push(`${name}: ${list.length} extras`);
      for (const e of list) {
        const ms = meshesOf(e);
        if (ms.length !== 1) out.push(`${name}: ${ms.length} meshes`);
        for (const m of ms) {
          if (m.castShadow) out.push(`${name}: casts a shadow (an extra draw)`);
          if (Array.isArray(m.material)) out.push(`${name}: several materials`);
        }
        e.dispose();
      }
    }
    const c = buildCrowds(anello(), 'medium');
    const tris = c.mesh.geometry.getAttribute('position').count / 3;
    if (tris !== FIGURE_TRIS || tris > 28) out.push(`a figure has ${tris} triangles`);
    if (!(c.mesh instanceof THREE.InstancedMesh)) out.push('the crowds are not one InstancedMesh');
    c.dispose();
    return out;
  },
  'update(): only the time uniform moves; nothing is allocated (the same arrays after 100 calls)'() {
    const out: string[] = [];
    const cam = new THREE.PerspectiveCamera();
    const atm = {} as never;
    const c = buildCrowds(anello(), 'high');
    const v = buildVexilla(anello());
    for (const [name, e] of [['crowds', c], ['banners', v]] as const) {
      const g = e.mesh.geometry;
      const arrays = Object.values(g.attributes).map((a) => (a as THREE.BufferAttribute).array);
      const uni = e.uniforms, ut = e.uniforms.uTime;
      const inst = c.mesh.instanceMatrix.array;
      for (let i = 0; i < 100; i++) e.update!(i * 0.016, atm, cam);
      if (Math.abs(ut.value - 99 * 0.016) > 1e-9) out.push(`${name}: the time uniform did not move`);
      if (e.uniforms !== uni || e.uniforms.uTime !== ut) out.push(`${name}: the uniforms were replaced`);
      const after = Object.values(g.attributes).map((a) => (a as THREE.BufferAttribute).array);
      if (after.length !== arrays.length || after.some((a, i) => a !== arrays[i])) out.push(`${name}: an attribute array changed`);
      if (c.mesh.instanceMatrix.array !== inst) out.push('crowds: the instance matrices were replaced');
      if (/\bnew\b|\[\s*\]|\{\s*\}|\.slice\(|\.map\(|\.concat\(/.test(String(e.update))) out.push(`${name}: update() looks like it allocates`);
    }
    c.dispose();
    v.dispose();
    return out;
  },
};
