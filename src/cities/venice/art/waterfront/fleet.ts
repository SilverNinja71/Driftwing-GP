// The static boats (CITY.md §9.3) into the ArchBatch, one piece per boat recipe with an instance
// per boat: BG's gondolas, the pontoons (VP, ZP) and their vaporetti and café sets, the spectator
// boats (SB), the flotilla (BF, a third of it on Low, its gondolieri dropped there) and the
// training ship (TS; LOD1 on Low, its rigging only on High and Ultra).

import * as THREE from 'three';
import type { BuildCtx } from '../contract';
import { toGeometry, type Kit } from '../core/kit';
import type { Boat } from '../../waterfrontLayout';
import { cafeSets, gondola, gondolier, launch, pontoon, trainingShip, vaporetto, workBoat } from './boats';

export function buildFleet(ctx: BuildCtx, boats: Boat[]): { tris: [number, number] } {
  const low = ctx.preset === 'low';
  const rigging = ctx.preset === 'high' || ctx.preset === 'ultra';
  const groups = new Map<string, { lods: () => (Kit | null)[]; list: Boat[] }>();
  const put = (key: string, lods: () => (Kit | null)[], b: Boat) => {
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { lods, list: [] }));
    g.list.push(b);
  };
  let bf = 0;
  for (const b of boats) {
    if (low && b.group === 'BF' && bf++ % 3 !== 0) continue;
    switch (b.type) {
      case 'gondola':
        put('gondola', () => [gondola(0), gondola(1)], b);
        if (b.gondolier && !low) put('gondolier', () => [gondolier(), null], b);
        break;
      case 'sandolo': case 'topo':
        put(`${b.type}${b.paint}`, () => [workBoat(b.type as 'sandolo' | 'topo', b.paint), null], b);
        break;
      case 'launch': put('launch', () => [launch(0), launch(1)], b); break;
      case 'vaporetto': put('vaporetto', () => [vaporetto(0), vaporetto(1)], b); break;
      case 'pontoon':
        put(b.cafe ? 'pontoon-cafe' : 'pontoon', () => [pontoon(!!b.cafe), null], b);
        if (b.cafe && !low) put('cafe', () => [cafeSets(), null], b);
        break;
      case 'ship':
        put('ship', () => (low ? [trainingShip(1, false), trainingShip(2, false)] : [trainingShip(0, rigging), trainingShip(1, false)]), b);
        break;
    }
  }
  let t0 = 0, t1 = 0;
  for (const [key, g] of groups) {
    const [k0, k1] = g.lods();
    if (!k0) continue;
    t0 += k0.tris() * g.list.length; t1 += (k1?.tris() ?? 0) * g.list.length;
    ctx.addPiece({
      name: `boat:${key}`, kind: 'boat',
      lods: [toGeometry(k0), k1 ? toGeometry(k1) : undefined],
      instances: g.list.map((b) => ({ matrix: new THREE.Matrix4().makeRotationY(b.yaw).setPosition(b.x, 0, b.z) })),
      // the training ship reads from across the Bacino
      ...(key === 'ship' ? { lodAt: [400, 2000] as [number, number] } : {}),
    });
  }
  return { tris: [t0, t1] };
}
