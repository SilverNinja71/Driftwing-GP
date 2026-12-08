// The look core's entry (CITY.md §6): the BuildCtx every module gets (the atlas material, the shared
// uniforms, addPiece / addSkyline / addBands) and, once every module has built, the batch extra: the
// ArchBatch's merged cells, the shadow proxies and the skyline sectors, with the per-frame LOD switch
// and the night hooks' update.

import * as THREE from 'three';
import type { Track } from '../../../../world/track';
import type { CityExtra, ExtrasContext } from '../../../artTypes';
import type { BandLike } from '../../../../game/tvCams';
import type { ArchPiece, BuildCtx, Preset } from '../contract';
import { Kit } from './kit';
import { getAtlas, type Atlas } from './atlas';
import { makeAtlasMaterial, makeFloodTexture } from './material';
import { buildBatch, type ArchBatch, type BatchReport } from './batch';
import { updateUniforms, veniceUniforms } from './uniforms';

export interface Core {
  ctx: BuildCtx;
  atlas: Atlas;
  /** finalize the batches; call once, after every module has built */
  finish(): CityExtra;
  /** the built batch (after finish) */
  batch(): ArchBatch | null;
}

/** The colour atlas's size by preset (the mask atlas is half). */
export const atlasSize = (preset: Preset) => (preset === 'low' ? 1024 : 2048);

let lastReport: BatchReport | null = null;
/** The merged buffers of the last batch built (for the tests and the measuring script). */
export const lastBatchReport = () => lastReport;

export function createCore(track: Track, x: ExtrasContext): Core {
  const preset = x.preset.name as Preset;
  const atlas = getAtlas(atlasSize(preset));
  if (x.renderer) {
    const an = Math.min(4, x.renderer.capabilities.getMaxAnisotropy());
    atlas.colour.anisotropy = an;
    atlas.mask.anisotropy = an;
  }
  const uniforms = veniceUniforms;
  const flood = makeFloodTexture();
  const skyNear = { value: 0 };
  const material = makeAtlasMaterial({ atlas, flood, uniforms, variant: 'packed' });
  const moverMaterial = makeAtlasMaterial({ atlas, flood, uniforms, variant: 'float' });
  const skylineMaterial = makeAtlasMaterial({ atlas, flood, uniforms, variant: 'skyline', skyNear });
  const proxyMaterial = new THREE.MeshBasicMaterial({ colorWrite: false });
  proxyMaterial.name = 'venice-proxy';
  const pieces: ArchPiece[] = [];
  const skyline: ArchPiece[] = [];
  const bands: BandLike[] = [];
  let batch: ArchBatch | null = null;
  const ctx: BuildCtx = {
    track, preset, shadows: x.shadows,
    // null in tests (ExtrasContext allows it): the cells are still merged, nothing draws there
    renderer: x.renderer as THREE.WebGLRenderer,
    kit: () => new Kit(),
    addPiece: (p) => { pieces.push(p); },
    addSkyline: (p) => { skyline.push(p); },
    addBands: (b) => { bands.push(...b); },
    material: moverMaterial,
    uniforms,
  };
  return {
    ctx,
    atlas,
    batch: () => batch,
    finish() {
      const b = buildBatch(pieces, skyline, {
        preset, shadows: x.shadows, shadowExtent: x.preset.shadowExtent,
        material, skylineMaterial, proxyMaterial, floodData: flood.image.data as Float32Array, skyNear,
      });
      batch = b;
      flood.needsUpdate = true;
      // the pieces' own geometries were only sources (never uploaded): let them go. Not disposed, in
      // case a module also draws one in a mover of its own.
      pieces.length = 0;
      skyline.length = 0;
      lastReport = b.report;
      if (x.renderer) {
        const r = b.report;
        console.info(`[venice] ArchBatch: ${r.cells} cells, ${r.proxies} proxies, ${r.sectors} skyline sectors, ` +
          `${(r.bytes.total / 1048576).toFixed(1)} MB merged buffers, atlas painted in ${atlas.ms.toFixed(0)} ms`);
      }
      return {
        object: b.group,
        bands,
        update(time, atm, camera) {
          updateUniforms(uniforms, time, atm);
          b.update(camera);
        },
        setShadows: (on) => b.setShadows(on),
        dispose() {
          b.dispose();
          for (const m of [material, moverMaterial, skylineMaterial, proxyMaterial]) m.dispose();
          flood.dispose();
          // the atlas textures are cached across builds (atlas.ts): kept, so the next route in the city
          // doesn't upload the 2048² atlas and its mipmaps again
        },
      };
    },
  };
}
