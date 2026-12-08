import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Kit, at } from '../../src/cities/baycity/art/kit';
import { ATLAS_CELL } from '../../src/cities/baycity/art/atlas';
import { LOOK, litFrac, vertexDropped, setBlockLevel, solid, cut } from '../../src/cities/baycity/art/materials';
import { lodLevel, D0 } from '../../src/cities/baycity/art/district';
import { Glow, GLOW_CAPACITY, poolCorner } from '../../src/cities/baycity/art/glow';

/** every triangle's normal points away from c */
function outward(g: THREE.BufferGeometry, c: THREE.Vector3) {
  const p = g.getAttribute('position'), ix = g.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  let bad = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); d.fromBufferAttribute(p, ix.getX(i + 2));
    n.crossVectors(b.clone().sub(a), d.clone().sub(a));
    if (n.lengthSq() < 1e-12) continue;
    m.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(c);
    if (n.dot(m) <= 0) bad++;
  }
  return bad;
}

describe('P2 look core and the bridge', () => {
  it('Kit writes every attribute, indexed, with aBlock = block * 4 + level', () => {
    const k = new Kit();
    k.paint(ATLAS_CELL.brick, '#9a5040', [1, 0.5], 1);
    k.block = 37; k.level = 2;
    k.box(0, 1, 0, 2, 2, 2);
    k.cylinder(5, 0, 0, 1, 0.5, 3, 6);
    k.prism([{ y: 0, cx: 10, cz: 0, w: 5, d: 6 }, { y: 20, cx: 10, cz: 0, w: 3.5, d: 4 }], 0.7);
    k.extrude([[0, 0], [4, 0], [4, 3], [0, 3]], 0, 5);
    k.transform(at(20, 0, 0, 0.3)).plate([[-3, 0], [3, 0], [3, 4], [-3, 4]], 1, [[[-1, 1], [1, 1], [1, 3], [-1, 3]]]).transform(null);
    k.beam([0, 0, 0], [3, 4, 5], 0.5, 0.6);
    k.card([0, 0, 0], [0, 10, 0], 0.34);
    k.wide = true; k.tube([[0, 0, 0], [0, 1, 5], [0, 0, 10]], 0.45, 8);
    k.sweep([{ x: 0, y: 0, z: 0, rx: 1, rz: 0 }, { x: 0, y: 0, z: 15, rx: 1, rz: 0 }], [[1, 0], [1, 1]], false, true);
    const g = k.build();
    expect(g.index).toBeTruthy();
    const n = g.getAttribute('position').count;
    for (const [name, size, type] of [['position', 3, Float32Array], ['uv', 2, Float32Array], ['color', 4, Uint8Array], ['aLight', 2, Uint8Array], ['aSurf', 1, Uint8Array], ['aBlock', 1, Uint16Array], ['aWide', 3, Int8Array]] as const) {
      const a = g.getAttribute(name) as THREE.BufferAttribute;
      expect(a, name).toBeTruthy();
      expect(a.itemSize, name).toBe(size);
      expect(a.array, name).toBeInstanceOf(type);
      expect(a.count, name).toBe(n);
    }
    expect(g.getAttribute('normal')).toBeUndefined();
    const blk = g.getAttribute('aBlock').array as Uint16Array;
    expect(blk.every((v) => v === 37 * 4 + 2)).toBe(true);
    const col = g.getAttribute('color').array as Uint8Array;
    expect([col[0], col[1], col[2], col[3]]).toEqual([0x9a, 0x50, 0x40, ATLAS_CELL.brick]);
    const lit = g.getAttribute('aLight').array as Uint8Array;
    expect([lit[0], lit[1]]).toEqual([255, 128]);
    expect((g.getAttribute('aSurf').array as Uint8Array)[0]).toBe(1);
    // cards and wide tubes carry a widening direction; boxes don't
    const wide = g.getAttribute('aWide').array as Int8Array;
    expect(wide[0]).toBe(0);
    expect(wide[(n - 1) * 3] !== 0 || wide[(n - 1) * 3 + 1] !== 0 || wide[(n - 1) * 3 + 2] !== 0).toBe(true);
    // about two vertices a triangle (indexed quads)
    expect(n / (g.index!.count / 3)).toBeLessThan(2.2);
  });

  it('Kit faces wind outward', () => {
    const k = new Kit();
    k.box(1, 2, 3, 2, 4, 6, 0.4);
    expect(outward(k.build(), new THREE.Vector3(1, 2, 3))).toBe(0);
    const c = new Kit().cylinder(0, 0, 0, 2, 1, 4, 8);
    expect(outward(c.build(), new THREE.Vector3(0, 2, 0))).toBe(0);
    const p = new Kit().prism([{ y: 0, cx: 0, cz: 0, w: 5, d: 6 }, { y: 10, cx: 0, cz: 0, w: 4, d: 5 }], 0.7, true, true);
    expect(outward(p.build(), new THREE.Vector3(0, 5, 0))).toBe(0);
    const e = new Kit().extrude([[-2, -2], [2, -2], [2, 2], [-2, 2]], 0, 3, true);
    expect(outward(e.build(), new THREE.Vector3(0, 1.5, 0))).toBe(0);
    const pl = new Kit().plate([[-5, -5], [5, -5], [5, 5], [-5, 5]], 2);
    expect(outward(pl.build(), new THREE.Vector3(0, 0, 0))).toBe(0);
    const b = new Kit().beam([0, 0, 0], [0, 0, 10], 1, 1);
    expect(outward(b.build(), new THREE.Vector3(0, 0, 5))).toBe(0);
    const s = new Kit().sweep([{ x: 0, y: 0, z: 0, rx: 1, rz: 0 }, { x: 0, y: 0, z: 10, rx: 1, rz: 0 }], [[-1, -1], [1, -1], [1, 1], [-1, 1]], true);
    expect(outward(s.build(), new THREE.Vector3(0, 0, 5))).toBe(0);
  });

  it('the vertex drop: a CPU replica drops exactly the vertices whose level differs from uBlockLod', () => {
    const table = LOOK.uBlockLod.value.image.data as Uint8Array;
    expect(table.length).toBe(512);
    expect(table[0]).toBe(0);
    setBlockLevel(5, 1); setBlockLevel(6, 2);
    const k = new Kit();
    for (const [b, l] of [[0, 0], [5, 0], [5, 1], [5, 2], [6, 2], [6, 0]]) { k.block = b; k.level = l; k.box(b * 10, 0, l * 10, 1, 1, 1); }
    const g = k.build();
    const blk = g.getAttribute('aBlock').array as Uint16Array;
    const dropped = Array.from(blk).filter((v) => vertexDropped(v, table)).map((v) => [v >> 2, v & 3]);
    const shown = Array.from(blk).filter((v) => !vertexDropped(v, table)).map((v) => [v >> 2, v & 3]);
    expect(new Set(dropped.map(String))).toEqual(new Set(['5,0', '5,2', '6,0']));
    expect(new Set(shown.map(String))).toEqual(new Set(['0,0', '5,1', '6,2']));
    setBlockLevel(5, 0); setBlockLevel(6, 0);
  });

  it('one program each; litFrac keys', () => {
    expect(solid()).toBe(solid());
    expect(cut()).toBe(cut());
    expect(solid().customProgramCacheKey()).not.toBe(cut().customProgramCacheKey());
    expect(cut().alphaTest).toBe(0.5);
    expect(cut().side).toBe(THREE.DoubleSide);
    expect(solid().flatShading).toBe(true);
    for (const h of [19, 20, 21.5, 23]) expect(litFrac(h)).toBeCloseTo(0.55, 5);
    for (const h of [1, 3, 5]) expect(litFrac(h)).toBeCloseTo(0.3, 5);
    expect(litFrac(6)).toBeCloseTo(0.45, 5);
    for (const h of [8, 10, 12, 15.9]) expect(litFrac(h)).toBe(0);
    expect(litFrac(0)).toBeGreaterThan(0.3);
    expect(litFrac(0)).toBeLessThan(0.55);
  });

  it('lodLevel switches at near +- 8 m and holds in between', () => {
    const near = [585, 3600];
    expect(lodLevel(500, near, -1)).toBe(0);
    expect(lodLevel(590, near, 0)).toBe(0);
    expect(lodLevel(592.9, near, 0)).toBe(0);
    expect(lodLevel(593.1, near, 0)).toBe(1);
    expect(lodLevel(580, near, 1)).toBe(1);
    expect(lodLevel(577.1, near, 1)).toBe(1);
    expect(lodLevel(576.9, near, 1)).toBe(0);
    expect(lodLevel(3607, near, 1)).toBe(1);
    expect(lodLevel(3609, near, 1)).toBe(-1);
    expect(lodLevel(3595, near, -1)).toBe(-1);
    expect(lodLevel(3591, near, -1)).toBe(1);
    expect(lodLevel(10, near, -1)).toBe(0);
    expect(D0).toEqual({ low: 90, medium: 160, high: 240, ultra: 320 });
  });

  it('the glow batch: capacity 4,096; a pool on a 20 % grade with 5 degrees of bank lies on the road plane', () => {
    const g = new Glow();
    for (let i = 0; i < GLOW_CAPACITY + 10; i++) g.halo(i, 0, 0, 1, '#ffc48a');
    expect(g.count).toBe(GLOW_CAPACITY);
    expect(g.dropped).toBe(10);
    // the road: heading yaw, rising 20 % along it, banked 5 degrees (track: y = y0 + g*s - tan(bank)*lat)
    const yaw = 0.7, grade = 0.2, bank = (5 * Math.PI) / 180;
    const x0 = 100, y0 = 50, z0 = -300;
    const tx = Math.sin(yaw), tz = Math.cos(yaw), rx = -tz, rz = tx;
    const out = new THREE.Vector3();
    let worst = 0;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [1, 0]]) {
      poolCorner(x0, y0, z0, 7, yaw, 1.4, Math.atan(grade), -bank, u, v, out);
      const dx = out.x - x0, dz = out.z - z0;
      const s = dx * tx + dz * tz, lat = dx * rx + dz * rz;
      const road = y0 + grade * s - Math.tan(bank) * lat;
      // distance to the plane, less the 3 cm lift
      const nlen = Math.hypot(1, grade, Math.tan(bank));
      worst = Math.max(worst, Math.abs((out.y - road) / nlen - 0.03));
    }
    expect(worst).toBeLessThan(0.01);
  });
});
