// t1b-life's checks (CITY.md 9.6, ATMOSPHERE 8.1): the birds are Medium and up, at most two draws
// and a few thousand triangles, update() allocates nothing, they show only in the table's hours,
// they never fly within 4 m over the road corridor, nothing is lettered, and dispose frees it all.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { cityKeys, createAtmosphere, evaluate, sweepWeather, type Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { ROUTES } from '../routes';
import { EVENTS } from '../events';
import { ROME_TINTS } from '../sky';
import { extras as life, lifeLayout, murmurAt, dayBirdAt } from '../art/life';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const ctx = (name: 'low' | 'medium' | 'high' | 'ultra'): ExtrasContext => ({ shadows: false, preset: PRESETS[name], renderer: null });
const KEYS = cityKeys(ROME_TINTS);
const cam = new THREE.PerspectiveCamera();

function atmAtHour(hour: number, out: Atmosphere = createAtmosphere()) {
  evaluate(out, hour, sweepWeather(EVENTS[0].sweep, 0), 0, 0.2, KEYS);
  return out;
}
function atmAt(id: string, p: number, out: Atmosphere = createAtmosphere()) {
  const e = EVENTS.find((x) => x.id === id)!;
  evaluate(out, e.sweep.from + (e.sweep.to - e.sweep.from) * p, sweepWeather(e.sweep, p), e.sweep.sunYaw ?? 0, e.sweep.baseCloud ?? 0.3, KEYS);
  return out;
}

const meshes = (xs: CityExtra[]) => {
  const out: THREE.Mesh[] = [];
  for (const x of xs) x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) out.push(o as THREE.Mesh); });
  return out;
};
const triangles = (m: THREE.Mesh) => {
  const g = m.geometry as THREE.InstancedBufferGeometry;
  const per = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  return per * (g.instanceCount ?? 1);
};

export const CHECKS: Record<string, () => string[]> = {
  'life: none on Low or Medium; at most 2 draws and a few thousand triangles on High and up'() {
    const out: string[] = [];
    for (const [id, t] of Object.entries(tracks())) {
      for (const q of ['low', 'medium'] as const) {
        const none = life(t, ctx(q));
        if (none.length || meshes(none).length) out.push(`${id}: ${none.length} extras on ${q}`);
      }
      for (const p of ['high', 'ultra'] as const) {
        const xs = life(t, ctx(p));
        const ms = meshes(xs);
        if (ms.length < 1 || ms.length > 2) out.push(`${id} ${p}: ${ms.length} draws`);
        const tri = ms.reduce((a, m) => a + triangles(m), 0);
        const cap = p === 'high' ? 3000 : 6000;
        if (tri > cap) out.push(`${id} ${p}: ${tri} triangles (cap ${cap})`);
        if (p === 'high' && tri < 1000) out.push(`${id} high: only ${tri} triangles, the flocks are missing`);
        for (const x of xs) x.dispose();
      }
    }
    // scaled by QualityPreset.particles
    const t = tracks()['rome-anello'];
    const n = (p: 'medium' | 'high' | 'ultra') => { const l = lifeLayout(t, PRESETS[p].particles); return l.murmurCount + l.dayCount; };
    if (!(n('medium') < n('high') && n('high') < n('ultra'))) out.push(`counts do not grow with the preset: ${n('medium')} ${n('high')} ${n('ultra')}`);
    const m = lifeLayout(t, PRESETS.medium.particles);
    if (Math.abs(m.murmurCount - 600) > 20) out.push(`${m.murmurCount} starlings on Medium (600)`);
    if (Math.abs(m.dayCount - 40) > 4) out.push(`${m.dayCount} day birds on Medium (40)`);
    return out;
  },
  'life: update() allocates nothing (same arrays and uniform objects after 100 calls)'() {
    const out: string[] = [];
    const xs = life(tracks()['rome-anello'], ctx('high'));
    const snap = () => meshes(xs).map((m) => {
      const mat = m.material as THREE.ShaderMaterial;
      const g = m.geometry;
      return [mat, mat.uniforms, ...Object.entries(mat.uniforms).flatMap(([, u]) => [u, typeof u.value === 'object' ? u.value : null]),
        g, ...Object.values(g.attributes).flatMap((a) => [a, (a as THREE.BufferAttribute).array])];
    });
    const before = snap();
    const a = createAtmosphere();
    for (let i = 0; i < 100; i++) {
      atmAtHour(6 + (i % 15), a);
      for (const x of xs) x.update!(i * 0.1, a, cam);
    }
    const after = snap();
    before.forEach((list, i) => list.forEach((o, j) => { if (after[i][j] !== o) out.push(`mesh ${i}: item ${j} replaced by update()`); }));
    const src = xs.map((x) => x.update!.toString()).join('\n');
    if (/\bnew\s|\[\s*\]|\{\s*\}|\.clone\(|\.map\(|\.filter\(/.test(src)) out.push('update() source allocates');
    for (const x of xs) x.dispose();
    return out;
  },
  'life: starlings only 18.2-19.7 h, day birds only by day, nothing at night'() {
    const out: string[] = [];
    const xs = life(tracks()['rome-anello'], ctx('high'));
    const [murmur, day] = xs.map((x) => x.object);
    const at = (hour: number) => { const a = atmAtHour(hour); for (const x of xs) x.update!(10, a, cam); return [murmur.visible, day.visible]; };
    for (const h of [18.6, 19.0, 19.3]) if (!at(h)[0]) out.push(`no murmuration at ${h} h`);
    for (const h of [0, 3, 6, 9, 12, 16, 17.9, 20, 22]) if (at(h)[0]) out.push(`murmuration at ${h} h`);
    for (const h of [8, 12, 16, 18.5]) if (!at(h)[1]) out.push(`no day birds at ${h} h`);
    for (const h of [0, 3, 5, 20.5, 22, 23.5]) if (at(h)[1]) out.push(`day birds at ${h} h`);
    // the events: the starlings over both golden races, none on the night drift or the mornings
    const ev = (id: string, p: number) => { const a = atmAt(id, p); for (const x of xs) x.update!(10, a, cam); return [murmur.visible, day.visible]; };
    if (!ev('rome-oro', 0.5)[0]) out.push('no murmuration in rome-oro');
    if (ev('rome-carosello', 0.5)[0] || ev('rome-carosello', 0.5)[1]) out.push('birds in the night drift');
    if (ev('rome-trionfo', 0.5)[0]) out.push('murmuration in the morning sprint');
    if (!ev('rome-trionfo', 0.5)[1]) out.push('no day birds in the morning sprint');
    for (const x of xs) x.dispose();
    return out;
  },
  'life: no bird flies within 4 m over the road corridor (sampled for 2 minutes)'() {
    const out: string[] = [];
    for (const [id, t] of Object.entries(tracks())) {
      // a 20 m grid of the road samples
      const cell = 20, grid = new Map<string, number[]>();
      for (let i = 0; i < t.n; i++) {
        const k = `${Math.floor(t.x[i] / cell)},${Math.floor(t.z[i] / cell)}`;
        (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
      }
      const reach = Math.ceil((Math.max(...t.halfW) + t.shoulder) / cell);
      const lay = lifeLayout(t, PRESETS.ultra.particles);
      const p = [0, 0, 0];
      let worst = Infinity, where = '';
      const test = (label: string) => {
        const cx = Math.floor(p[0] / cell), cz = Math.floor(p[2] / cell);
        for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
          for (const i of grid.get(`${cx + a},${cz + b}`) ?? []) {
            if (Math.hypot(t.x[i] - p[0], t.z[i] - p[2]) > t.halfW[i] + t.shoulder) continue;
            const gap = p[1] - t.y[i];
            if (gap < worst) { worst = gap; where = `${label} at (${p[0].toFixed(0)}, ${p[1].toFixed(0)}, ${p[2].toFixed(0)})`; }
          }
        }
      };
      for (let T = 0; T < 120; T += 0.75) {
        for (let b = 0; b < lay.murmurCount; b += 3) { murmurAt(lay.flock.subarray(b * 4, b * 4 + 4), lay.seed.subarray(b * 4, b * 4 + 4), T, p); test(`starling ${b}`); }
        for (let b = 0; b < lay.dayCount; b++) { dayBirdAt(lay.orbit.subarray(b * 4, b * 4 + 4), lay.move.subarray(b * 4, b * 4 + 4), T, p); test(`bird ${b}`); }
      }
      if (worst < 4) out.push(`${id}: ${where} is ${worst.toFixed(1)} m over the road`);
    }
    return out;
  },
  'life: no lettering, and dispose frees every geometry and material'() {
    const out: string[] = [];
    const calls: string[] = [];
    const g = globalThis as { document?: unknown };
    const saved = g.document;
    const spy = new Proxy({}, { get: (_o, k) => (...args: unknown[]) => { calls.push(String(k)); void args; return { addColorStop() {}, data: new Uint8ClampedArray(4), width: 0 }; }, set: () => true });
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => spy }) };
    let xs: CityExtra[] = [];
    try { xs = life(tracks()['rome-trionfi'], ctx('ultra')); } finally { g.document = saved; }
    if (calls.includes('fillText') || calls.includes('strokeText')) out.push('lettering drawn');
    let freed = 0;
    const ms = meshes(xs);
    for (const m of ms) {
      m.geometry.addEventListener('dispose', () => freed++);
      (m.material as THREE.Material).addEventListener('dispose', () => freed++);
    }
    for (const x of xs) x.dispose();
    for (const x of xs) x.dispose(); // twice is harmless
    if (freed !== ms.length * 2) out.push(`${freed} of ${ms.length * 2} geometries and materials disposed`);
    return out;
  },
};
