import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SaveStore } from '../src/core/save';
import { FRAMES, cropRect } from '../src/game/photoCam';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.get(k) ?? null; },
    key(i: number) { return Array.from(map.keys())[i] ?? null; },
    removeItem(k: string) { map.delete(k); },
    setItem(k: string, v: string) { map.set(k, String(v)); },
  };
}

/** The GLB with its textures left out: node has no image decoder, and these checks are about
 *  geometry and material slots (the decal atlases are checked by eye in scripts/models/f1-shell). */
function withoutImages(buf: Buffer): Buffer {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  if (!json.images) return buf;
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials ?? []) {
    if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; }
    delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture;
  }
  let text = Buffer.from(JSON.stringify(json), 'utf8');
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const rest = buf.subarray(20 + jsonLen);
  const head = Buffer.alloc(20);
  head.write('glTF', 0, 'ascii'); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + rest.length, 8);
  head.writeUInt32LE(text.length, 12); head.write('JSON', 16, 'ascii');
  return Buffer.concat([head, text, rest]);
}

async function parseGlb(filePath: string) {
  const buf = withoutImages(readFileSync(filePath));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  const loader = new GLTFLoader();
  return await loader.parseAsync(ab, '');
}

describe('Blender GLB hero models', () => {
  const modelsDir = resolve(__dirname, '..', 'public', 'models');
  const index = JSON.parse(readFileSync(resolve(modelsDir, 'index.json'), 'utf-8')) as Record<string, string>;

  it.each(['f1_chassis', 'trophy', 'turntable'])('ships valid glTF 2.0 binary for %s', (id) => {
    expect(index[id]).toBe(`models/${id}.glb`);
    const buf = readFileSync(resolve(__dirname, '..', 'public', index[id]));
    // Binary glTF 2.0 header: 'glTF' magic + uint32 version 2
    expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(buf.readUInt32LE(4)).toBe(2);
    expect(buf.byteLength).toBeGreaterThan(10_000);
    // the formula body carries its livery decals' two atlases
    expect(buf.byteLength).toBeLessThan(id === 'f1_chassis' ? 2_000_000 : 1_000_000);
  });

  it('f1_chassis.glb parses cleanly with expected PBR material slots, bounds and low draw calls', async () => {
    const gltf = await parseGlb(resolve(modelsDir, 'f1_chassis.glb'));
    const meshes: THREE.Mesh[] = [];
    const mats = new Set<string>();
    let proxyTris = 0, lodParts = 0;
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.name === 'F1_ShadowProxy') {
        // the shadow-only stand-in: positions alone, and far lighter than the body it shadows for
        proxyTris = m.geometry.index!.count / 3;
        return;
      }
      if (m.name.endsWith('_LOD')) {
        // the distant-car copies (blenderShell.ts SHELL_LOD_DISTANCE): a quarter of their part or less
        const full = gltf.scene.getObjectByName(m.name.slice(0, -4)) as THREE.Mesh;
        expect(m.geometry.index!.count).toBeLessThan(full.geometry.index!.count * 0.5);
        lodParts++;
        return;
      }
      meshes.push(m);
      const pos = m.geometry.getAttribute('position');
      const nor = m.geometry.getAttribute('normal');
      expect(pos.count).toBeGreaterThan(0);
      expect(nor.count).toBe(pos.count);
      for (let i = 0; i < pos.count; i++) {
        expect(Number.isFinite(pos.getX(i))).toBe(true);
        expect(Number.isFinite(pos.getY(i))).toBe(true);
        expect(Number.isFinite(pos.getZ(i))).toBe(true);
      }
      const list = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of list) mats.add(mat.name);
    });
    expect(meshes.length).toBeLessThanOrEqual(8);
    expect(lodParts).toBe(3);
    expect(proxyTris).toBeGreaterThan(500);
    expect(proxyTris).toBeLessThan(3000);
    // the 2026 body (scripts/models/f1-shell): the slots the game recolours, and the livery decals
    for (const req of ['F1_Paint', 'F1_Carbon', 'F1_Visor', 'F1_Chrome', 'F1_BrakeLight', 'F1_DecalWhite', 'F1_DecalAccent']) {
      expect(mats.has(req), `missing material ${req}`).toBe(true);
    }
    // where its suspension meets the wheels, for the game's own wheels to move in to
    const fit = gltf.scene.children[0]?.userData?.wheel;
    expect(fit.trackF).toBeGreaterThan(0.6);
    expect(fit.trackF).toBeLessThan(0.9);
    expect(fit.radius).toBeGreaterThan(0.25);
    expect(fit.radius).toBeLessThan(0.4);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(1.8);
    expect(size.x).toBeLessThan(2.3);
    expect(size.z).toBeGreaterThan(4.5);
    expect(size.z).toBeLessThan(5.3);
    expect(box.min.y).toBeGreaterThanOrEqual(0);
  });

  it('trophy.glb and turntable.glb parse cleanly with expected proportions and draw budgets', async () => {
    const trophy = await parseGlb(resolve(modelsDir, 'trophy.glb'));
    let tMeshes = 0;
    trophy.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) tMeshes++; });
    expect(tMeshes).toBeGreaterThan(0);
    expect(tMeshes).toBeLessThanOrEqual(4);
    const tBox = new THREE.Box3().setFromObject(trophy.scene);
    expect(tBox.min.y).toBeGreaterThanOrEqual(-0.02);
    expect(tBox.max.y).toBeGreaterThan(0.9);

    const tt = await parseGlb(resolve(modelsDir, 'turntable.glb'));
    let ttMeshes = 0;
    tt.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) ttMeshes++; });
    expect(ttMeshes).toBeGreaterThan(0);
    expect(ttMeshes).toBeLessThanOrEqual(3);
    const ttBox = new THREE.Box3().setFromObject(tt.scene);
    expect(ttBox.max.x - ttBox.min.x).toBeGreaterThan(6.0);
  });
});

describe('SaveStore reliability and JSON backup', () => {
  it('resetAll clears ghost keys through the injected Storage instance', () => {
    const store = memoryStorage();
    const save = new SaveStore(store);
    save.load();
    save.data.progress.firstRaceDone = true;
    save.saveNow();
    save.saveGhost('japan-golden-gates', 'GHOST_PAYLOAD_1');
    store.setItem('driftwing-gp:ghost:legacy-event@2', 'GHOST_OLD');

    expect(save.loadGhost('japan-golden-gates')).toBe('GHOST_PAYLOAD_1');
    expect(store.length).toBeGreaterThanOrEqual(3);

    save.resetAll();

    expect(save.loadGhost('japan-golden-gates')).toBeNull();
    expect(store.getItem('driftwing-gp:ghost:legacy-event@2')).toBeNull();
    expect(store.length).toBe(0);
    expect(save.data.progress.firstRaceDone).toBe(false);
  });

  it('exports and imports JSON save backups cleanly and rejects invalid data', () => {
    const srcStore = memoryStorage();
    const src = new SaveStore(srcStore);
    src.load();
    src.data.progress.firstRaceDone = true;
    src.data.progress.ownedCars.push('albatross');
    src.data.progress.events['japan-golden-gates'] = { medal: 3, bestMs: 84250, bestScore: 12000, position: 1, plays: 4 };
    src.data.settings.units = 'mph';
    src.saveNow();

    const backup = src.exportJson();

    const dstStore = memoryStorage();
    const dst = new SaveStore(dstStore);
    dst.load();
    expect(dst.importJson('{not valid json')).toBe(false);
    expect(dst.importJson('{"wrong":true}')).toBe(false);
    expect(dst.data.progress.firstRaceDone).toBe(false);

    expect(dst.importJson(backup)).toBe(true);
    expect(dst.data.progress.firstRaceDone).toBe(true);
    expect(dst.data.progress.ownedCars).toContain('albatross');
    expect(dst.data.progress.events['japan-golden-gates']?.bestMs).toBe(84250);
    expect(dst.data.settings.units).toBe('mph');
  });
});

describe('Photo mode 9:16 vertical framing', () => {
  it('exposes a 9:16 vertical frame and computes a centred portrait crop', () => {
    expect(FRAMES.some(([id, label]) => id === 'vertical' && label === '9:16')).toBe(true);
    const r = cropRect(1920, 1080, 'vertical');
    expect(r.h).toBe(1080);
    expect(r.w).toBe(Math.round(1080 * 9 / 16));
    expect(r.x).toBe(Math.round((1920 - r.w) / 2));
    expect(r.y).toBe(0);
  });
});
