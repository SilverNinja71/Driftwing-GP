// The Wild West's art core (package P2): its selftest, plus the deferred builder and the shadow layer.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { selftest, sampleHouse } from '../../src/cities/wildwest/selftest/art';
import { deferBuild, deferZones, flushDeferred, pendingSteps } from '../../src/cities/wildwest/art/defer';
import { NEAR, SHADOW_LAYER } from '../../src/cities/wildwest/art/zone';
import { SCENERY_SHADOW_LAYER } from '../../src/world/scenery';
import { PRESETS } from '../../src/render/quality';

describe('wildwest art core', () => {
  it('passes its selftest', () => {
    selftest();
  });

  it('casts shadow copies on the scenery shadow layer', () => {
    expect(SHADOW_LAYER).toBe(SCENERY_SHADOW_LAYER);
  });

  it('defers builds until after the first frame, and can be flushed or cancelled', async () => {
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
  });

  it('builds deferred zones into one extra', () => {
    const ctx = { shadows: true, preset: PRESETS.medium, renderer: null };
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
  });
});
