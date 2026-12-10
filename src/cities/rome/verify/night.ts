// P7's checks (CITY.md 15, P7): the lamp-pool uniform, the glows, the mist, the postcards, no
// allocation in update(), and the sunset event's sun on the great dome. Each returns its failures.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { roadUniforms } from '../../../world/roadMesh';
import { PRESETS } from '../../../render/quality';
import { cityKeys, createAtmosphere, evaluate, sunDirection, sweepWeather, type Atmosphere } from '../../../render/tod';
import { drawPostcard } from '../../../ui/postcard';
import type { CityExtra, ExtrasContext, PostcardScene } from '../../artTypes';
import { ROUTES } from '../routes';
import { EVENTS } from '../events';
import { FAR_AT } from '../places';
import { naturalHeight } from '../terrain';
import { lampHeads } from '../checkProps';
import { ROME_TINTS } from '../sky';
import { rome } from '../index';
import { extras as night, lampPoolHolders, LAMP_SPACING } from '../art/night';
import { extras as mist, FOG_SCALE, weatherFog } from '../art/mist';
import { postcard } from '../postcard';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const ctx = (name: 'low' | 'medium' | 'high'): ExtrasContext => ({ shadows: false, preset: PRESETS[name], renderer: null });
const KEYS = cityKeys(ROME_TINTS);

/** the atmosphere of an event at a progress, as world.ts sets it */
function atmAt(id: string, p: number, out: Atmosphere = createAtmosphere()) {
  const e = EVENTS.find((x) => x.id === id)!;
  evaluate(out, e.sweep.from + (e.sweep.to - e.sweep.from) * p, sweepWeather(e.sweep, p), e.sweep.sunYaw ?? 0, e.sweep.baseCloud ?? 0.3, KEYS);
  out.fogDensity *= rome.sky.fogScale ?? 1;
  return out;
}

/** every canvas call drawPostcard makes, as tests/postcard.test.ts records them */
function record(theme: string | null, hour: number) {
  const log: unknown[][] = [];
  const gradient = (kind: string, args: unknown[]) => { log.push([kind, ...args]); return { addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) }; };
  const g = new Proxy({}, {
    get: (_o, key) => key === 'createLinearGradient' ? (...a: unknown[]) => gradient('linear', a)
      : key === 'createRadialGradient' ? (...a: unknown[]) => gradient('radial', a)
      : (...a: unknown[]) => log.push([String(key), ...a]),
    set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
  });
  const land = theme ? (sc: PostcardScene) => postcard(theme, sc) : null;
  drawPostcard({ width: 512, height: 140, getContext: () => g } as unknown as HTMLCanvasElement, land, hour, 'Clear');
  return log;
}

export const CHECKS: Record<string, () => string[]> = {
  'lamp pools: the uniform is held while a Rome world lives and ends at 0 (either order)'() {
    const out: string[] = [];
    const t = tracks()['rome-anello'];
    for (const order of [[0, 1], [1, 0]]) {
      const worlds = [night(t, ctx('medium')), night(tracks()['rome-trionfi'], ctx('low'))];
      if (roadUniforms.uLampSpacing.value !== LAMP_SPACING) out.push(`spacing ${roadUniforms.uLampSpacing.value} with two worlds`);
      for (const x of worlds[order[0]]) x.dispose();
      if (roadUniforms.uLampSpacing.value !== LAMP_SPACING) out.push(`order ${order}: spacing ${roadUniforms.uLampSpacing.value} with one world left`);
      for (const x of worlds[order[0]]) x.dispose(); // a second dispose of the same world must not release twice
      if (roadUniforms.uLampSpacing.value !== LAMP_SPACING) out.push(`order ${order}: a double dispose released the other world's pools`);
      for (const x of worlds[order[1]]) x.dispose();
      if (roadUniforms.uLampSpacing.value !== 0) out.push(`order ${order}: spacing ${roadUniforms.uLampSpacing.value} after both disposed`);
    }
    if (lampPoolHolders() !== 0) out.push(`${lampPoolHolders()} holders left`);
    return out;
  },
  'glows: one instance per lamp head, in one draw, on every preset'() {
    const out: string[] = [];
    for (const [id, t] of Object.entries(tracks())) {
      const heads = lampHeads(t);
      for (const p of ['low', 'medium', 'high'] as const) {
        const xs = night(t, ctx(p));
        const meshes = xs.map((x) => x.object).filter((o): o is THREE.InstancedMesh => (o as THREE.InstancedMesh).isInstancedMesh);
        if (xs.length !== 1 || meshes.length !== 1) out.push(`${id} ${p}: ${xs.length} extras, ${meshes.length} instanced meshes`);
        else {
          const m = meshes[0], v = new THREE.Matrix4(), pos = new THREE.Vector3();
          if (m.count !== heads.length) out.push(`${id} ${p}: ${m.count} glows for ${heads.length} heads`);
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, v); pos.setFromMatrixPosition(v);
            if (pos.distanceTo(new THREE.Vector3(...heads[i])) > 1e-3) { out.push(`${id}: glow ${i} not at its head`); break; }
          }
          // dark by day, lit at night
          xs[0].update!(0, atmAt('rome-trionfo', 0.5), new THREE.PerspectiveCamera());
          if (m.visible) out.push(`${id}: glows drawn in the bright morning`);
          xs[0].update!(0, atmAt('rome-carosello', 0.5), new THREE.PerspectiveCamera());
          if (!m.visible || (m.material as THREE.ShaderMaterial).uniforms.uLights.value < 0.9) out.push(`${id}: glows not lit at night`);
        }
        for (const x of xs) x.dispose();
      }
    }
    return out;
  },
  'mist: none on Low or Medium, one draw on High, at the wet dawn and at dusk, gone by day'() {
    const out: string[] = [];
    if (FOG_SCALE !== rome.sky.fogScale) out.push(`mist's FOG_SCALE ${FOG_SCALE} is not the sky's ${rome.sky.fogScale}`);
    const t = tracks()['rome-trionfi'];
    if (mist(t, ctx('low')).length) out.push('mist on Low');
    if (mist(t, ctx('medium')).length) out.push('mist on Medium');
    const xs = mist(t, ctx('high'));
    if (xs.length !== 1 || !(xs[0].object as THREE.Mesh).isMesh) { out.push(`${xs.length} mist extras on High`); return out; }
    const m = xs[0].object as THREE.Mesh, cam = new THREE.PerspectiveCamera();
    const fog0 = weatherFog(atmAt('rome-sampietrini', 0));
    if (Math.abs(fog0 - 0.35) > 0.01) out.push(`fog channel read back as ${fog0.toFixed(3)} (0.35)`);
    const seen = (id: string, p: number) => { xs[0].update!(0, atmAt(id, p), cam); return m.visible; };
    if (!seen('rome-sampietrini', 0)) out.push('no mist at the wet dawn');
    if (!seen('rome-oro', 1)) out.push('no mist at dusk (oro at 19.3)');
    if (seen('rome-trionfo', 0.5)) out.push('mist in the bright morning');
    if (seen('rome-cupolone', 0)) out.push('mist in the golden afternoon');
    for (const x of xs) x.dispose();
    return out;
  },
  'postcards: both themes paint, with no lettering, and differ from the generic hills'() {
    const out: string[] = [];
    const hills = record(null, 18.2);
    const logs: Record<string, unknown[][]> = {};
    for (const theme of ['fora', 'circus']) for (const hour of [7.2, 9.5, 18.2, 21]) {
      const log = record(theme, hour);
      if (log.some((c) => c[0] === 'fillText' || c[0] === 'strokeText')) out.push(`${theme} ${hour}: lettering`);
      if (hour === 18.2) logs[theme] = log;
    }
    if (JSON.stringify(logs.fora) === JSON.stringify(hills)) out.push('fora is the generic hills');
    if (JSON.stringify(logs.circus) === JSON.stringify(hills)) out.push('circus is the generic hills');
    if (JSON.stringify(logs.fora) === JSON.stringify(logs.circus)) out.push('both themes paint the same');
    const lit = (log: unknown[][]) => log.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === 'rgba(255,190,110,0.85)');
    if (!lit(record('fora', 21)) || lit(record('fora', 12))) out.push('the arena is not floodlit only after dark');
    return out;
  },
  'allocation: update() reuses its buffers and makes no arrays'() {
    const out: string[] = [];
    const t = tracks()['rome-anello'];
    const xs: CityExtra[] = [...night(t, ctx('medium')), ...mist(t, ctx('high'))];
    const cam = new THREE.PerspectiveCamera();
    const atms = [atmAt('rome-sampietrini', 0), atmAt('rome-oro', 1), atmAt('rome-carosello', 0.5)];
    const snap = () => xs.map((x) => {
      const o = x.object as THREE.Mesh;
      const geo = o.geometry as THREE.BufferGeometry;
      const u = (o.material as THREE.ShaderMaterial).uniforms;
      return [geo, ...Object.values(geo.attributes).map((a) => (a as THREE.BufferAttribute).array), (o as unknown as THREE.InstancedMesh).instanceMatrix?.array,
        ...Object.values(u).map((v) => (typeof v.value === 'object' ? v.value : null)), u];
    });
    const before = snap();
    const F32 = globalThis.Float32Array;
    let made = 0;
    globalThis.Float32Array = new Proxy(F32, { construct(T, args) { made++; return Reflect.construct(T, args); } });
    try {
      for (let i = 0; i < 20; i++) for (const x of xs) x.update!(i * 0.016, atms[i % 3], cam);
    } finally { globalThis.Float32Array = F32; }
    if (made) out.push(`${made} Float32Arrays made in update()`);
    const after = snap();
    before.forEach((b, i) => b.forEach((v, k) => { if (after[i][k] !== v) out.push(`extra ${i}: buffer ${k} replaced in update()`); }));
    for (const x of xs) x.dispose();
    return out;
  },
  "cupolone: the sun sets behind the great dome at the deadline, seen from lap two's Chariot Straight"() {
    const out: string[] = [];
    const e = EVENTS.find((x) => x.id === 'rome-cupolone')!;
    const t = tracks()['rome-anello'];
    const d = FAR_AT.dome, gy = naturalHeight(d.x, d.z);
    const sun = sunDirection(e.deadline!, e.sweep.sunYaw ?? 0);
    const sunAz = Math.atan2(sun.z, sun.x), sunEl = Math.asin(sun.y);
    const deg = 180 / Math.PI;
    // the Chariot Straight: circuit s 1650-2000 (heading constant to 0.1 degree)
    for (let s = 1650; s <= 2000; s += 25) {
      const i = t.idx(Math.round(s / t.ds));
      const x = t.x[i], y = t.y[i] + 1.2, z = t.z[i];
      const dist = Math.hypot(d.x - x, d.z - z);
      const az = Math.atan2(d.z - z, d.x - x), half = Math.atan2(d.r, dist);
      const base = Math.atan2(gy - y, dist), top = Math.atan2(gy + d.h - y, dist);
      const dAz = Math.max(0, Math.abs(Math.atan2(Math.sin(sunAz - az), Math.cos(sunAz - az))) - half);
      const dEl = sunEl < base ? base - sunEl : sunEl > top ? sunEl - top : 0;
      const off = Math.hypot(dAz, dEl) * deg;
      if (off > 1) out.push(`s ${s}: the sun at ${e.deadline} is ${off.toFixed(2)} degrees off the dome (azimuth ${(dAz * deg).toFixed(2)}, elevation ${(dEl * deg).toFixed(2)})`);
    }
    return out;
  },
};
