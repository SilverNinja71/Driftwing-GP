// The bay city's draw-call cuts (CITY.md 12.5): the landmark pack, whose members keep their own
// levels through the block table, and its one shadow-only caster.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import { Kit } from '../../../src/cities/baycity/art/kit';
import { ATLAS_CELL } from '../../../src/cities/baycity/art/atlas';
import { packDistricts, PACK_BLOCK0, SHADOW_ONLY_LAYER, dropDepth, type DistrictDef } from '../../../src/cities/baycity/art/district';
import { landmarkExtras } from '../../../src/cities/baycity/art/landmarks';
import { LOOK, vertexDropped } from '../../../src/cities/baycity/art/materials';

const box = (x: number, s: number) => { const k = new Kit(); k.paint(ATLAS_CELL.plain, '#808080'); k.box(x, s / 2, 0, s, s, s); return k.build(); };
const ctx = { shadows: true, preset: PRESETS.medium, renderer: null };
const cam = (x: number) => { const c = new THREE.PerspectiveCamera(); c.position.set(x, 2, 0); c.updateMatrixWorld(); return c; };

describe('cutA: the landmark pack', () => {
  it('draws its members in one mesh, each at its own level, and casts from the near members\' L0 only', () => {
    const defs: DistrictDef[] = [
      { name: 'a', centre: [0, 0, 0], radius: 5, lods: [{ solid: box(0, 4) }, { solid: box(0, 3) }], near: () => [100, 1000], shadows: 'near' },
      { name: 'b', centre: [2000, 0, 0], radius: 5, lods: [{ solid: box(2000, 4), cut: box(2000, 1) }, { solid: box(2000, 3) }], near: () => [100, 1000], shadows: 'never' },
    ];
    const ex = packDistricts('test', defs, ctx);
    // the pack, then b's cut parts as a district of their own
    expect(ex.map((e) => e.object.name)).toEqual(['bay-pack-test', 'bay-district-b']);
    const [main, caster] = ex[0].object.children as THREE.Mesh[];
    expect(caster.layers.mask).toBe(1 << SHADOW_ONLY_LAYER);
    expect(caster.customDepthMaterial).toBe(dropDepth());
    expect(main.castShadow).toBe(false);
    // the caster holds a's L0 only (12 triangles), first in the pack
    expect(caster.geometry.drawRange.count / 3).toBe(12);
    const table = LOOK.uBlockLod.value.image.data as Uint8Array;
    const shown = () => {
      const a = main.geometry.getAttribute('aBlock');
      const out = new Set<number>();
      for (let i = 0; i < a.count; i++) if (!vertexDropped(a.getX(i), table)) out.add(a.getX(i));
      return [...out].sort((p, q) => p - q);
    };
    ex[0].update!(1, {} as never, cam(0));
    // a at L0, b (2 km away) hidden
    expect(shown()).toEqual([PACK_BLOCK0 * 4]);
    expect(main.visible).toBe(true);
    expect(caster.visible).toBe(true);
    ex[0].update!(2, {} as never, cam(1500));
    // a (1,495 m away, past its 1,000 m) hidden; b at L1
    expect(shown()).toEqual([(PACK_BLOCK0 + 1) * 4 + 1]);
    expect(caster.visible).toBe(false);
    ex[0].update!(3, {} as never, cam(1950));
    expect(shown()).toEqual([(PACK_BLOCK0 + 1) * 4]);
    for (const e of ex) e.dispose!();
  });

  it('packs the landmarks of both routes in one solid draw', () => {
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = new Track(CITY_BY_ID.baycity.routes[id]());
      const ex = landmarkExtras(t, ctx);
      const pack = ex[0].object.children as THREE.Mesh[];
      expect(pack.filter((m) => m.layers.mask === 1)).toHaveLength(1);
      expect(pack.filter((m) => m.layers.mask !== 1)).toHaveLength(1);
      // the block ids stay clear of the fabric's lots and street blocks, and within the table
      const a = pack[0].geometry.getAttribute('aBlock');
      for (let i = 0; i < a.count; i += 7) { expect(a.getX(i) >> 2).toBeGreaterThanOrEqual(PACK_BLOCK0); expect(a.getX(i) >> 2).toBeLessThan(512); }
      for (const e of ex) e.dispose!();
    }
  });
});
