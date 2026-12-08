// P2's checks (CITY.md 15, P2): the stone atlas, the one program key, the group LOD switch and the
// kit's attributes. Each returns the failures ([] passes). Runs in vitest's node environment.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { CELL_NAMES, paintAtlas, romeStone } from '../art/stone';
import { Kit, sbox, kitGeometry } from '../art/geo';
import { SHADOWLESS_ON, buildGroups, lodDistances, GROUPS, GROUP_IDS, type GroupBuild, type GroupPart } from '../art/groups';

/** a 2D context that records every call by name */
function recorder() {
  const calls: { name: string; args: unknown[] }[] = [];
  const g = new Proxy({}, {
    get: (_o, key) => (...args: unknown[]) => {
      calls.push({ name: String(key), args });
      return key === 'measureText' ? { width: 0 } : String(key).startsWith('create') ? { addColorStop() {} } : undefined;
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { g, calls };
}

/** one box per group per LOD at the group's centre, plus a fine detail at LOD0 */
function testParts(): GroupPart[] {
  return GROUP_IDS.map((id) => ({
    group: id,
    name: `p2-test-${id}`,
    build(lod: 0 | 1 | 2) {
      const G = GROUPS[id];
      const k = new Kit().add(sbox(10 - lod * 3, 20, 10, G.x, 0, G.z), lod ? 'brick' : 'trav', '#ffffff', 0.5);
      k.add(sbox(1, 1, 1, G.x, 20, G.z), 'bronze', '#ffffff', 0, true);
      return kitGeometry(k, { fine: lod === 0 });
    },
  }));
}

const fakeTrack = { def: { land: null } } as unknown as Track;

function groups(preset = PRESETS.medium) {
  return buildGroups(testParts(), { shadows: true, preset, renderer: null }, fakeTrack) as GroupBuild[];
}

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  'the atlas paints 16 cells, each in its own 256 px square'() {
    const { g, calls } = recorder();
    const out: string[] = [];
    const names = paintAtlas(g);
    if (names.length !== 16 || names.join() !== CELL_NAMES.join()) out.push(`painted ${names.length} cells`);
    const origins = new Set(calls.filter((c) => c.name === 'translate').map((c) => c.args.join(',')));
    for (let i = 0; i < 16; i++) if (!origins.has(`${(i % 4) * 256},${Math.floor(i / 4) * 256}`)) out.push(`cell ${i} not at its origin`);
    if (calls.filter((c) => c.name === 'fillRect').length < 64) out.push('too few fills for 16 painted cells');
    return out;
  },
  'no lettering: the atlas never calls fillText or strokeText'() {
    const { g, calls } = recorder();
    paintAtlas(g);
    return calls.filter((c) => c.name === 'fillText' || c.name === 'strokeText').map((c) => `${c.name} called`);
  },
  'romeStone patches the standard shader and keys its program romeStone'() {
    const m = romeStone(), out: string[] = [];
    if (m.customProgramCacheKey() !== 'romeStone') out.push(`program key ${m.customProgramCacheKey()}`);
    if (!m.vertexColors) out.push('vertexColors off');
    const lib = THREE.ShaderLib.standard;
    const sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(sh, null as unknown as THREE.WebGLRenderer);
    for (const s of ['attribute float aCell', 'attribute vec2 aRM', 'attribute float aGlow', 'vRsCell = aCell']) if (!sh.vertexShader.includes(s)) out.push(`vertex lacks ${s}`);
    for (const s of ['textureGrad(map', 'roughnessFactor = vRsRM.x', 'metalnessFactor = vRsRM.y', 'vRsGlow *', 'uniform float uLights']) if (!sh.fragmentShader.includes(s)) out.push(`fragment lacks ${s}`);
    if (!('uLights' in sh.uniforms)) out.push('no uLights uniform');
    return out;
  },
  'every group mesh shares the one romeStone material'() {
    const out: string[] = [], m = romeStone();
    const gs = groups();
    for (const g of gs) g.object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.material !== m) out.push(`${mesh.name}: another material`);
      else if ((mesh.material as THREE.Material).customProgramCacheKey() !== 'romeStone') out.push(`${mesh.name}: program key`);
    });
    gs.forEach((g) => g.dispose());
    return out;
  },
  'buildGroups: one switch per group, 3 levels (far: 1), switched at section 3.2 distances'() {
    const out: string[] = [];
    for (const preset of [PRESETS.low, PRESETS.medium, PRESETS.ultra]) {
      const gs = groups(preset);
      if (gs.length !== GROUP_IDS.length) out.push(`${preset.name}: ${gs.length} groups`);
      const cam = new THREE.PerspectiveCamera();
      for (const g of gs) {
        const want = g.group === 'far' ? 1 : 3;
        if (g.levels.length !== want || g.levels.some((l) => l.length !== 1)) out.push(`${g.group}: levels ${g.levels.map((l) => l.length)}`);
        if (g.group === 'far') {
          if (g.levels[0][0]?.castShadow) out.push('far casts a shadow');
          continue;
        }
        const [d1, d2] = lodDistances(preset, g.group);
        if (g.dist[0] !== d1 || g.dist[1] !== d2) out.push(`${preset.name} ${g.group}: distances ${g.dist}`);
        const G = GROUPS[g.group], y = g.levels[0][0].geometry.boundingSphere!.center.y;
        for (const [d, lv] of [[d1 * 0.9, 0], [(d1 + d2) / 2, 1], [d2 * 1.1, 2], [d1 * 0.5, 0]] as const) {
          cam.position.set(G.x + d, y, G.z);
          cam.updateMatrixWorld();
          g.update!(0, null as never, cam);
          const shown = g.levels.map((l) => l[0].visible);
          if (g.level !== lv || shown.filter(Boolean).length !== 1 || !shown[lv]) out.push(`${preset.name} ${g.group} at ${d} m: level ${g.level}, shown ${shown}`);
        }
        const quiet = SHADOWLESS_ON[preset.name]?.includes(g.group) ?? false;
        if (g.levels[0][0].castShadow === quiet || g.levels[1][0].castShadow) out.push(`${preset.name} ${g.group}: only LOD0 should cast (none on this preset: ${quiet})`);
        g.setShadows!(false);
        if (g.levels[0][0].castShadow) out.push(`${g.group}: setShadows(false) ignored`);
      }
      gs.forEach((g) => g.dispose());
    }
    return out;
  },
  'kitGeometry carries all 7 attributes and drops fine parts on request'() {
    const out: string[] = [];
    const k = new Kit().add(sbox(4, 4, 4), 'trav', '#ff8800', 0.6).add(sbox(1, 1, 1, 0, 4), 'bronze', '#ffffff', 0, true);
    const all = kitGeometry(k)!, coarse = kitGeometry(k, { fine: false })!;
    const size: Record<string, number> = { position: 3, normal: 3, uv: 2, color: 3, aCell: 1, aRM: 2, aGlow: 1 };
    const n = all.getAttribute('position').count;
    for (const [name, s] of Object.entries(size)) {
      const a = all.getAttribute(name);
      if (!a) out.push(`no ${name}`);
      else if (a.itemSize !== s || a.count !== n) out.push(`${name}: itemSize ${a.itemSize}, count ${a.count}`);
    }
    if (coarse.getAttribute('position').count !== 36) out.push(`fine part kept: ${coarse.getAttribute('position').count} vertices`);
    if (all.getAttribute('aCell').getX(0) !== 0 || Math.abs(all.getAttribute('aGlow').getX(0) - 0.6) > 1e-6) out.push('cell or glow wrong');
    if (Math.abs(all.getAttribute('aRM').getY(n - 1) - 0.7) > 1e-6) out.push('bronze is not metallic');
    if (kitGeometry(new Kit()) !== null) out.push('an empty kit should give null');
    all.dispose(); coarse.dispose();
    return out;
  },
};
