import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeAt, partBand, twoSided, snowPoles, SNOW_POLE } from '../src/world/roadMesh';
import { cityOf } from '../src/cities';

/** Reference: a part as a mesh of its own in a checkpoint's holder, and the band makePlanner measured
 *  from it (its world box, 0.2 m bigger all round). */
function ownMesh(geo: THREE.BufferGeometry, x: number, y: number, z: number, rotY: number) {
  const mesh = new THREE.Mesh(geo);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  const holder = new THREE.Group();
  holder.add(mesh);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.2;
  return { mesh, band: { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r, y0: box.min.y - 0.2, y1: box.max.y + 0.2 } };
}

describe('checkpoint flags merged into one mesh per route', () => {
  const pole = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), flag = new THREE.PlaneGeometry(1.4, 1.8);

  it.each(Object.keys(ROUTES))('%s: every pole and flag stands and blocks replay cameras exactly as its own mesh did', (id) => {
    const t = new Track(ROUTES[id]());
    let parts = 0;
    for (const ci of t.checkpoints) {
      for (const s of [-1, 1]) {
        const p = t.pointAt(ci, (t.wallOffset(ci) + 4.6) * s);
        for (const [geo, x, y, z, rotY] of [
          [pole, p.x, p.y + 2.1, p.z, 0],
          [flag, p.x - t.rx[ci] * s * 0.8, p.y + 3.2, p.z - t.rz[ci] * s * 0.8, p.heading],
        ] as const) {
          const m = placeAt(x, y, z, rotY);
          const own = ownMesh(geo, x, y, z, rotY);
          expect(m.elements).toEqual(own.mesh.matrix.elements);
          expect(partBand(geo, m)).toEqual(own.band);
          parts++;
        }
      }
    }
    expect(parts).toBe(t.checkpoints.length * 4);
  });
});

describe('two-sided sheets (the checkpoint flags)', () => {
  /** Each triangle's facing from its winding, and the normal its vertices carry. */
  const faces = (g: THREE.BufferGeometry) => {
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), idx = g.getIndex()!;
    const out: { facing: THREE.Vector3; normal: THREE.Vector3 }[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i)); b.fromBufferAttribute(pos, idx.getX(i + 1)); c.fromBufferAttribute(pos, idx.getX(i + 2));
      const facing = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      out.push({ facing, normal: new THREE.Vector3().fromBufferAttribute(nor, idx.getX(i)) });
    }
    return out;
  };

  it('keeps the front faces and adds the same faces turned the other way, lit from their own side', () => {
    const front = faces(new THREE.PlaneGeometry(1.4, 1.8));
    const both = faces(twoSided(new THREE.PlaneGeometry(1.4, 1.8)));
    expect(both).toHaveLength(front.length * 2);
    front.forEach((f, i) => {
      expect(both[i].facing.distanceTo(f.facing)).toBeLessThan(1e-6);
      expect(both[i + front.length].facing.distanceTo(f.facing.clone().negate())).toBeLessThan(1e-6);
    });
    // a one-sided material lights each face by the normal it carries: it must point the way the face does
    for (const f of both) expect(f.normal.distanceTo(f.facing)).toBeLessThan(1e-6);
  });

  it('takes up the same space, so replay cameras see round it as before', () => {
    const m = placeAt(12, 3.2, -40, 0.7);
    expect(partBand(twoSided(new THREE.PlaneGeometry(1.4, 1.8)), m)).toEqual(partBand(new THREE.PlaneGeometry(1.4, 1.8), m));
  });
});

describe('snow poles on the stone walls, where a city asks for them', () => {
  // lend Lake Kagami's kit the shrine road's stone walls for the test
  const kit = cityOf('japan').kit;
  const t = new Track(ROUTES['japan-gates']());
  let poles: { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }[] = [];
  beforeAll(() => {
    kit.snowPoles = ['shrine'];
    poles = snowPoles(t).map((m) => {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      m.decompose(p, q, s);
      return { p, q, s };
    });
  });
  afterAll(() => { delete kit.snowPoles; });
  // the stone wall's top (buildRoad's stone profile): 0.98 m above the road at the wall's foot,
  // from the wall line to 0.55 m beyond it
  const TOP = 0.98, WIDTH = 0.55;

  it('stand upright on the middle of the wall top at every 16 m mark with a stone wall, on both sides', () => {
    let marks = 0;
    for (let i = 0; i < t.n; i += 16 / t.ds) {
      if (t.barrierAt(i) !== 'stone') continue;
      for (const side of [1, -1] as const) {
        const foot = t.pointAt(i, t.wallOffset(i) * side); // where the wall meets the shoulder
        const here = poles.filter(({ p }) => Math.hypot(p.x - foot.x, p.z - foot.z) < WIDTH + 0.5);
        if (t.inGap(i, side)) { expect(here, `gap at ${t.sAt(i)} m`).toEqual([]); continue; }
        marks++;
        expect(here.length, `${t.sAt(i)} m, side ${side}`).toBe(1);
        const { p, q, s } = here[0];
        const { lat } = t.project(p.x, p.z, i);
        // on the wall top, clear of its edges: never over the road
        expect(Math.abs(lat) - SNOW_POLE.radius).toBeGreaterThan(t.wallOffset(i));
        expect(Math.abs(lat) + SNOW_POLE.radius).toBeLessThan(t.wallOffset(i) + WIDTH);
        expect(Math.sign(lat)).toBe(side);
        expect(p.y - SNOW_POLE.height / 2).toBeCloseTo(foot.y + TOP, 6);
        expect(q.angleTo(new THREE.Quaternion())).toBeLessThan(1e-6);
        expect(s.toArray()).toEqual([1, 1, 1]);
      }
    }
    expect(poles.length).toBe(marks);
    // the great gate's walls and the causeway's: about 860 m of stone, both sides
    expect(marks).toBeGreaterThan(80);
    expect(SNOW_POLE.height).toBe(1.6);
  });

  it('stand on no route of a city that asks for none', () => {
    delete kit.snowPoles;
    try {
      for (const id of Object.keys(ROUTES)) {
        const def = ROUTES[id]();
        if (cityOf(def.city).kit.snowPoles?.length) continue; // that city asks for them (Everest)
        expect(snowPoles(new Track(def)), id).toEqual([]);
      }
    } finally { kit.snowPoles = ['shrine']; }
  });
});
