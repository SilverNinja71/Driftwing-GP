import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildTerrain, pickLevel, LOD_MAX_PX } from '../src/world/terrainMesh';
import { PRESETS } from '../src/render/quality';

type Build = ReturnType<typeof buildTerrain>;
const meshes = (t: Build) => t.group.children as THREE.Mesh[];
/** the indices a mesh draws now */
const drawn = (m: THREE.Mesh) => {
  const g = m.geometry;
  return Array.from(g.index!.array.subarray(g.drawRange.start, Math.min(g.index!.count, g.drawRange.start + g.drawRange.count)));
};
describe('pickLevel', () => {
  const err = [0, 0.2, 1, 5];
  it('takes the coarsest level under the pixel limit', () => {
    expect(pickLevel(err, 10, 0)).toBe(0); // 0.2 m at 10 px/m is 2 px
    expect(pickLevel(err, 1, 0)).toBe(1); // 0.2 px
    expect(pickLevel(err, 0.3, 0)).toBe(2); // 0.3 px
    expect(pickLevel(err, 0.01, 0)).toBe(3);
    expect(pickLevel([0], 0, 0)).toBe(0);
  });
  it('needs a margin to go coarser, none to stay', () => {
    const atLimit = LOD_MAX_PX * 0.9; // between the margin and the limit
    expect(pickLevel(err, atLimit / 1, 0)).toBe(1); // level 2 would show 0.45 px: not from finer
    expect(pickLevel(err, atLimit / 1, 2)).toBe(2); // but kept once drawn
    expect(pickLevel(err, (LOD_MAX_PX * 1.1) / 1, 2)).toBe(1); // over the limit: finer again
  });
  it('never goes coarse for an orthographic or infinitely close view', () => {
    expect(pickLevel(err, Infinity, 3)).toBe(0);
  });
  it('takes a level with no error at all at any finite size (a flat lake bed), never at an infinite one', () => {
    expect(pickLevel([0, 0], 1e9, 0)).toBe(1);
    expect(pickLevel([0, 0, 0.5], 1e9, 0)).toBe(1);
    expect(pickLevel([0, 0], Infinity, 0)).toBe(0);
  });
});

describe('terrain index uploads', () => {
  /** What the GPU holds of a mesh's index: three.js uploads the queued ranges (or the whole buffer if
   *  none) when a drawn frame finds a new version, then clears the list. */
  class Mirror {
    gpu: Uint32Array; version: number;
    constructor(private attr: THREE.BufferAttribute) { this.gpu = Uint32Array.from(attr.array); this.version = attr.version; }
    draw() {
      const a = this.attr;
      if (a.version === this.version) return;
      if (!a.updateRanges.length) this.gpu.set(a.array);
      for (const r of a.updateRanges) this.gpu.set(a.array.subarray(r.start, r.start + r.count), r.start);
      a.clearUpdateRanges();
      this.version = a.version;
    }
  }

  it('keeps what the GPU draws equal to the chosen chunks, with frames left undrawn between changes', () => {
    const track = new Track(ROUTES['japan-gates']());
    const terrain = buildTerrain(track, new THREE.MeshStandardMaterial(), PRESETS.medium.terrainDetail);
    const ms = meshes(terrain);
    const mirrors = ms.map((m) => new Mirror(m.geometry.index!));
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
    let undrawn = 0, shrinksWithoutUpload = 0, frames = 0;
    for (let i = 0; i < track.n; i += 7) {
      for (const turn of [0, 0.35, -0.35]) {
        const j = track.idx(i + 6);
        cam.position.set(track.x[i], track.y[i] + 3, track.z[i]);
        cam.lookAt(track.x[j] + Math.sin(turn) * 40, track.y[j] + 1, track.z[j] + Math.cos(turn) * 40);
        cam.updateMatrixWorld();
        const before = ms.map((m) => [m.geometry.index!.version, m.geometry.drawRange.count]);
        terrain.update!(cam, 1080);
        ms.forEach((m, k) => {
          const [v, c] = before[k];
          if (m.geometry.index!.version === v && m.geometry.drawRange.count < c) shrinksWithoutUpload++;
        });
        frames++;
        // every third frame isn't drawn: its queued ranges must wait for the next drawn one
        if (frames % 3 === 0) { undrawn++; continue; }
        ms.forEach((m, k) => {
          mirrors[k].draw();
          const n = Math.min(m.geometry.drawRange.count, m.geometry.index!.count);
          // a plain loop: Array.from + toEqual over every index took about 90 s of CPU
          const gpu = mirrors[k].gpu, cpu = m.geometry.index!.array;
          let bad = -1;
          for (let q = 0; q < n; q++) if (gpu[q] !== cpu[q]) { bad = q; break; }
          expect(bad, `mesh ${k}, frame ${frames}: first index the GPU has wrong`).toBe(-1);
        });
      }
    }
    expect(undrawn).toBeGreaterThan(10);
    // a list that only got shorter is drawn from what the GPU already has
    expect(shrinksWithoutUpload).toBeGreaterThan(0);
  }, 120000);
});
