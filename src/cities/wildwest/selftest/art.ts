// P2's checks (CITY.md §15.3): the atlas layout, Model.bake's attributes, zone()'s LOD distances, and no
// canvas or texture work at import. Plain functions that throw; runs in Node with no WebGL or canvas.
import * as THREE from 'three';
import { expect } from 'vitest';
import type { ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { PRESETS, PRESET_ORDER } from '../../../render/quality';
import { ATLAS_H, ATLAS_W, CELL_IDS, CELLS, atlasBuilds, atlasTexture, cellPixels, cellRect, patchShader, wwMaterialUsers, wwMaterials } from '../art/atlas';
import { Model } from '../art/model';
import { box } from '../art/geo';
import { HYSTERESIS, NEAR, SHADOW_LAYER, zone, type ZoneSpec } from '../art/zone';
import { deferBuild, deferZones, flushDeferred, pendingSteps } from '../art/defer';
import { SCENERY_SHADOW_LAYER } from '../../../world/scenery';

/** Taken when this module is first evaluated, after every art module above has been imported. */
const BUILDS_AT_IMPORT = atlasBuilds();

function check(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(`wildwest art: ${what}`);
}

/** cellRect covers 79 cells with no overlap, inside the atlas, on the 128 px grid. */
export function checkCells() {
  check(CELL_IDS.length === 79 && new Set(CELL_IDS).size === 79, `79 distinct cells (got ${CELL_IDS.length})`);
  const rects = CELL_IDS.map((id) => ({ id, r: cellRect(id), p: cellPixels(id) }));
  for (const { id, r, p } of rects) {
    const [u0, v0, du, dv] = r;
    check(u0 >= 0 && v0 >= 0 && du > 0 && dv > 0 && u0 + du <= 1 && v0 + dv <= 1, `${id} inside the atlas`);
    check(p.x % 128 === 0 && p.y % 128 === 0 && p.x + p.size <= ATLAS_W && p.y + p.size <= ATLAS_H, `${id} on the grid`);
    check(Math.abs(du * ATLAS_W - p.content) < 1e-9 && Math.abs(dv * ATLAS_H - p.content) < 1e-9, `${id} content size`);
    check(p.content === p.size - 16 && (p.size === 256) === ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F9', 'F10', 'F11', 'F12', 'R1', 'R2', 'R3'].includes(id), `${id} size`);
    // the flip: the content's top canvas row is the top of the uv rect
    check(Math.abs((1 - (v0 + dv)) * ATLAS_H - (p.y + p.gutter)) < 1e-9, `${id} v flip`);
  }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i].p, b = rects[j].p;
    const apart = a.x + a.size <= b.x || b.x + b.size <= a.x || a.y + a.size <= b.y || b.y + b.size <= a.y;
    check(apart, `${rects[i].id} and ${rects[j].id} overlap`);
  }
  check(CELLS.F14.glass === true && CELLS.F24.cutout === true && CELLS.R15.base === '#9c482a', 'cell table flags');
}

/** A box house with a glowing window: walls F1, roof F19, a glass window F14 that glows, pickets cut out. */
export function sampleHouse(x = 0, z = 0, lod = 0) {
  const m = new Model(`house${lod}`);
  m.add(box(8, 4, 6, x, 2, z), 'F1', { tile: [2, 2] });
  m.add(box(8.6, 0.3, 6.6, x, 4.15, z), 'F19', { tile: [2, 2] });
  if (lod === 0) {
    m.add(box(1.2, 1.4, 0.06, x, 2, z + 3.03), 'F14', { glow: '#ffb060' });
    m.add(box(8, 1, 0.05, x, 0.5, z + 5), 'F25', { tile: [2, 1], cutout: true });
  }
  return m;
}

/** Model.bake carries aTile (half floats = the cell's rect) and aGlow (bytes, on the window only). */
export function checkBake() {
  const m = sampleHouse();
  const tris = m.triangles();
  check(tris === 12 * 4, `house triangles ${tris}`);
  const b = m.bake();
  check(!!b.cutout, 'the pickets bake into a cut-out geometry');
  const g = b.opaque;
  const tile = g.getAttribute('aTile'), glow = g.getAttribute('aGlow');
  check(!!tile && tile.itemSize === 4 && (tile as THREE.BufferAttribute).array instanceof Uint16Array, 'aTile: 4 half floats');
  check(!!glow && glow.itemSize === 3 && glow.normalized && (glow as THREE.BufferAttribute).array instanceof Uint8Array, 'aGlow: 3 bytes');
  check(!!g.getAttribute('uv') && !!g.getAttribute('normal') && (g.index?.count ?? 0) / 3 === 36, 'opaque: uv, normal, 36 triangles');
  // the first vertex is a wall's: F1's rect and no glow; the window's vertices glow
  const r = cellRect('F1');
  const got = [tile.getX(0), tile.getY(0), tile.getZ(0), tile.getW(0)];
  for (let k = 0; k < 4; k++) check(Math.abs(got[k] - r[k]) < 1e-6, `aTile is F1's rect (${k}: ${got[k]} vs ${r[k]})`);
  check(glow.getX(0) === 0, 'walls do not glow');
  const lit = Array.from({ length: glow.count }, (_, i) => glow.getX(i)).filter((v) => v > 0).length;
  check(lit === 24, `the window's 24 vertices glow (got ${lit})`);
  // the projected uv runs in repeats of 2 m: an 8 m wall spans 4
  const uv = g.getAttribute('uv');
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 6; i++) { lo = Math.min(lo, uv.getX(i)); hi = Math.max(hi, uv.getX(i)); }
  check(Math.abs(hi - lo - 3) < 1e-5 || Math.abs(hi - lo - 4) < 1e-5, `wall uv spans its length in repeats (${hi - lo})`);
  // a strata part carries its cell's rect with the width negated (the arch shader's flag)
  const st = new Model('strata').add(box(2, 2, 2), 'R12', { tile: [6.8, 6.8], strata: true }).bake().opaque.getAttribute('aTile');
  const r12 = cellRect('R12');
  check(Math.abs(st.getZ(0) + r12[2]) < 1e-3 && Math.abs(st.getX(0) - r12[0]) < 1e-3, 'strata: negative cell width');
  // Low: one geometry
  const low = m.bake({ cutoutAsOpaque: true });
  check(!low.cutout && (low.opaque.index!.count / 3) === tris, 'cutoutAsOpaque merges everything');
}

const ctxOf = (name: keyof typeof PRESETS, shadows = true): ExtrasContext => ({ shadows, preset: PRESETS[name], renderer: null });

function atmWith(lights: number) {
  return { lights } as Atmosphere;
}

/** zone() gives a THREE.LOD with the preset distances and 10 % hysteresis, and drives the glow. */
export function checkZone() {
  const spec = (over: Partial<ZoneSpec> = {}): ZoneSpec => ({
    id: 'wildwest-zone-test', lods: [sampleHouse(500, 0, 0), sampleHouse(500, 0, 1)], near: NEAR.town, shadows: 'lod0', ...over,
  });
  PRESET_ORDER.forEach((name, pi) => {
    const z = zone(spec(), ctxOf(name));
    check(z.lod instanceof THREE.LOD, 'a THREE.LOD');
    check(z.lod.levels.length === 2, `${name}: two levels`);
    check(z.lod.levels[0].distance === 0 && z.lod.levels[1].distance === NEAR.town[pi], `${name}: LOD1 at ${NEAR.town[pi]}`);
    check(z.lod.levels.every((l) => l.hysteresis === HYSTERESIS), `${name}: hysteresis 0.1`);
    check(Math.abs(z.lod.position.x - 500) < 1e-6, 'the LOD stands at the zone');
    // the cut-out mesh at LOD0 only, and never on Low
    check(!!z.levels[0].cutout === (pi > 0) && !z.levels[1].cutout, `${name}: cut-out mesh`);
    // shadows by preset
    if (pi <= 1) check(!!z.shadowCopy && z.shadowCopy.layers.mask === 1 << SHADOW_LAYER && !z.levels[0].opaque.castShadow, `${name}: LOD1 shadow copy`);
    else check(!z.shadowCopy && z.levels[0].opaque.castShadow && !!z.levels[0].cutout?.castShadow, `${name}: LOD0 casts`);
    z.dispose();
  });
  // Gorge-style: Low shows LOD1 always; Infinity: one level
  const g = zone(spec({ near: NEAR.gorge, lowUsesLod1: true, lods: [sampleHouse(0, 0, 0), sampleHouse(0, 0, 1), sampleHouse(0, 0, 1)], far: NEAR.archFar }), ctxOf('low'));
  check(g.levels.length === 2 && g.levels[0].lod === 1 && g.lod.levels[1].distance === 600, 'Low with lowUsesLod1: LOD1 then LOD2 at 600');
  g.dispose();
  const one = zone(spec({ near: NEAR.always, shadows: 'none' }), ctxOf('medium'));
  check(one.levels.length === 1 && !one.shadowCopy, 'Infinity: one level, no shadow');
  one.dispose();

  // switching with hysteresis (Medium: out at 200 m, back in under 180 m)
  const z = zone(spec(), ctxOf('medium'));
  const cam = new THREE.PerspectiveCamera();
  const at = (d: number) => {
    cam.position.set(500 + d, 2, 0);
    cam.updateMatrixWorld();
    z.object.updateMatrixWorld(true);
    z.lod.update(cam);
    return z.lod.getCurrentLevel();
  };
  check(at(10) === 0 && at(195) === 0 && at(201) === 1, 'switches to LOD1 at 200 m');
  check(at(185) === 1 && at(181) === 1 && at(179) === 0, 'back to LOD0 only under 180 m (10 %)');
  // the Medium shadow copy shows within 60 m of the zone only
  const lit = (lights: number, d: number) => { at(d); z.update!(0, atmWith(lights), cam); };
  lit(0, 30);
  check(z.shadowCopy!.visible, 'Medium shadow copy near');
  lit(0, 120);
  check(!z.shadowCopy!.visible, 'no Medium shadow copy far');
  // the glow follows atm.lights
  const mats = wwMaterials(PRESETS.medium);
  lit(1, 10);
  const night = mats.uLights.value;
  check(night === 1, 'night: uLights 1');
  lit(0, 10);
  const day: number = mats.uLights.value;
  check(day === 0, 'day: uLights 0');
  mats.release();
  z.dispose();
}

/** The shader patches find their anchors in three.js's own programs. */
export function checkShaders() {
  const u = { value: 0 };
  for (const kind of ['arch', 'cutout'] as const) {
    const sh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
    patchShader(sh, kind, u);
    check(sh.uniforms.uLights === u && sh.fragmentShader.includes('textureGrad') && sh.vertexShader.includes('aTile'), `${kind} shader`);
    check(sh.fragmentShader.includes('uLights *') === (kind === 'arch'), `${kind}: glow only on arch`);
    check(sh.fragmentShader.includes('if (vWwTile.z < 0.0)') === (kind === 'arch') && sh.vertexShader.includes('vWwY = ') === (kind === 'arch'), `${kind}: strata by world height only on arch`);
  }
  const d = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  patchShader(d, 'depth', u);
  check(d.fragmentShader.includes('diffuseColor.a *= wwTex.a'), 'depth shader');
}

/** No canvas or texture work at import; in Node the atlas builds flat, without a canvas. */
export function checkNoCanvasAtImport() {
  check(BUILDS_AT_IMPORT === 0, 'the atlas was built at import');
  if (typeof document !== 'undefined') return;
  const t = atlasTexture();
  const data = t.image.data as Uint8Array;
  check(t.image.width === ATLAS_W && t.image.height === ATLAS_H && data.length === ATLAS_W * ATLAS_H * 4, 'atlas size');
  // F14 (glass) is alpha 0 at its content centre; F1 alpha 255 and its base colour (texture order: flipped)
  const px = (id: 'F14' | 'F1') => {
    const p = cellPixels(id), cx = p.x + p.size / 2, cy = ATLAS_H - 1 - (p.y + p.size / 2);
    return data.subarray((cy * ATLAS_W + cx) * 4, (cy * ATLAS_W + cx) * 4 + 4);
  };
  check(px('F14')[3] === 0 && px('F1')[3] === 255 && px('F1')[0] === 0xe6, 'flat atlas colours and glass alpha');
}

export function selftest(): void {
  checkNoCanvasAtImport();
  checkCells();
  checkBake();
  checkShaders();
  checkZone();
}

/** Shadow copies go on the scenery shadow layer. */
export function checkShadowLayer() {
  expect(SHADOW_LAYER).toBe(SCENERY_SHADOW_LAYER);
}

/** deferBuild runs its steps after the first frame, and can be cancelled (async: vitest awaits it). */
export async function checkDefer() {
  const g = new THREE.Group();
  const ran: number[] = [];
  deferBuild(g, [() => ran.push(1), () => ran.push(2)]);
  expect(ran).toEqual([]);
  expect(pendingSteps()).toBe(2);
  await new Promise((r) => setTimeout(r, 100));
  expect(ran).toEqual([1, 2]);
  const cancel = deferBuild(g, [() => ran.push(3)]);
  cancel();
  await new Promise((r) => setTimeout(r, 60));
  expect(ran).toEqual([1, 2]);
  expect(pendingSteps()).toBe(0);
}

/** deferZones builds its zones into one extra, on a flush, and disposes them. */
export function checkDeferZones() {
  const ctx = ctxOf('medium');
  const x = deferZones('wildwest-test', ctx, [
    () => ({ id: 'a', lods: [sampleHouse(0, 0, 0), sampleHouse(0, 0, 1)], near: NEAR.works, shadows: 'lod0' }),
    () => null,
  ]);
  expect(x.object.children.length).toBe(0);
  flushDeferred();
  expect(x.zones.length).toBe(1);
  expect(x.object.children.length).toBe(1);
  expect(x.zones[0].lod.levels[1].distance).toBe(250);
  x.dispose();
  expect(x.object.children.length).toBe(0);
}

/** The last release() keeps the materials for a tick (the next world takes them again, no repaint),
 *  then drops them and the atlas. */
export async function checkRelease() {
  // (plain identity checks: vitest's toBe on these objects deep-compares 8 MB of atlas for its message)
  const a = wwMaterials(PRESETS.medium);
  const others = wwMaterialUsers() - 1;
  a.release();
  const b = wwMaterials(PRESETS.medium);
  check(b.arch === a.arch, 'taken again within the tick: the same materials');
  b.release();
  await new Promise((r) => setTimeout(r, 10));
  const c = wwMaterials(PRESETS.medium);
  // only when nothing else held them (another area's zone left built) are they rebuilt
  if (others === 0) check(c.arch !== a.arch && c.arch.map !== a.arch.map, 'a tick after the last release: new materials and atlas');
  else check(c.arch === a.arch, 'still held elsewhere: the same materials');
  c.release();
}

/** The shape tests/cities/wildwest.test.ts runs (CITY.md §15.1). */
export const TESTS: [string, () => void | Promise<void>][] = [
  ['atlas cells', checkCells],
  ['bake attributes', checkBake],
  ['zone LOD and shadows', checkZone],
  ['shader anchors', checkShaders],
  ['no atlas work at import', checkNoCanvasAtImport],
  ['shadow copies on the scenery shadow layer', checkShadowLayer],
  ['deferred builds run after the first frame, and cancel', checkDefer],
  ['deferred zones build into one extra', checkDeferZones],
  ['the last release frees the materials and atlas a tick later', checkRelease],
];
