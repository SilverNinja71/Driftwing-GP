import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { closurePlan, buildRoadEnd, ROAD_END, SIGN_UV, STRIPES_U1, LAMP_CELL_UV, type RoadEndBuild } from '../src/world/roadEnd';
import { STOP } from '../src/game/finishStop';

// The end of each open route's run-off is closed like a real road: a barrier across it facing the
// arriving cars, cones in front, and the ground carried on past the asphalt instead of a raw edge.

// the atlas is painted on a canvas; one that takes every call and draws nothing will do
const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

const OPEN = ['japan-gates', 'baycity-fogline'];
const built: Record<string, { t: Track; end: RoadEndBuild }> = {};
beforeAll(() => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
  for (const id of OPEN) {
    const t = new Track(ROUTES[id]());
    built[id] = { t, end: buildRoadEnd(t)! };
  }
});
afterAll(() => {
  for (const { end } of Object.values(built)) { end.mesh.geometry.dispose(); end.material.dispose(); end.textures.forEach((x) => x.dispose()); }
  vi.unstubAllGlobals();
});

/** where a world point lies along the run-off (track.sAt scale) and across it */
function locate(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const along = (x - t.x[i]) * t.tx[i] + (z - t.z[i]) * t.tz[i];
  return { i, s: t.sAt(i) + along, lat: (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i] };
}

for (const id of OPEN) {
  describe(`${id}: the closed road at the run-off's end`, () => {
    it('stands on the run-off, short of the road end, well clear of the furthest parking spot', () => {
      const t = new Track(ROUTES[id]());
      const plan = closurePlan(t)!;
      expect(plan).not.toBeNull();
      expect(plan.index).toBeGreaterThan(t.raceEnd);
      expect(plan.index).toBe(t.n - 1 - Math.round(ROAD_END.beyond / t.ds));
      expect(plan.lastSpot).toBe(t.sAt(t.finishIndex) + t.def.runoff!.stopAt);
      // nothing of the closure is nearer the parked cars than a stopping car's look-ahead plus a margin
      const first = Math.min(plan.s, ...plan.cones.map((c) => c.s));
      expect(first - plan.lastSpot).toBeGreaterThanOrEqual(ROAD_END.clearOfSpot);
      expect(ROAD_END.clearOfSpot).toBeGreaterThan(42 + STOP.standstill);
    });

    it('every part of it is past that margin, on the road or the level ground beyond, between the walls', () => {
      const { t, end } = built[id];
      const plan = closurePlan(t)!;
      const pos = end.mesh.geometry.getAttribute('position');
      let nearest = Infinity;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), z = pos.getZ(v);
        const p = locate(t, x, z);
        nearest = Math.min(nearest, p.s);
        if (p.i < t.n - 1) expect(Math.abs(p.lat), `vertex ${v} across the road`).toBeLessThanOrEqual(t.wallOffset(p.i) + 0.05);
        // nothing floats or sinks: within its height above the road (the sign tops out under 3 m)
        const ry = p.i < t.n - 1 ? t.y[p.i] : t.y[t.n - 1] - 0.25;
        expect(pos.getY(v) - ry).toBeGreaterThan(-0.8);
        expect(pos.getY(v) - ry).toBeLessThan(3);
      }
      expect(nearest - plan.lastSpot).toBeGreaterThanOrEqual(ROAD_END.clearOfSpot - 0.5);
    });

    it('spans the road from wall to wall, so no car could pass it', () => {
      const t = new Track(ROUTES[id]());
      const plan = closurePlan(t)!;
      expect(plan.reach).toBeGreaterThan(t.halfW[plan.index] + t.shoulder);
      expect(plan.reach).toBeLessThan(t.wallOffset(plan.index));
      for (const c of plan.cones) expect(Math.abs(c.lat)).toBeLessThan(t.wallOffset(plan.index));
    });

    it('its sign faces the arriving cars', () => {
      const { t, end } = built[id];
      const plan = closurePlan(t)!;
      const geo = end.mesh.geometry;
      const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv'), idx = geo.getIndex()!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      const inSign = (k: number) => uv.getX(k) >= SIGN_UV[0] - 1e-4 && uv.getX(k) <= SIGN_UV[2] + 1e-4 && uv.getY(k) >= SIGN_UV[1] - 1e-4 && uv.getY(k) <= SIGN_UV[3] + 1e-4;
      let faces = 0;
      for (let f = 0; f < idx.count; f += 3) {
        const [i0, i1, i2] = [idx.getX(f), idx.getX(f + 1), idx.getX(f + 2)];
        if (!inSign(i0) || !inSign(i1) || !inSign(i2)) continue;
        a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
        const n = b.sub(a).cross(c.sub(a)).normalize();
        // the face looks back down the road, towards the cars coming up it
        expect(n.x * t.tx[plan.index] + n.z * t.tz[plan.index]).toBeLessThan(-0.99);
        faces++;
      }
      expect(faces).toBe(2);
    });

    it('every face stays inside the atlas: the stripes run the whole length of each board and boom', () => {
      const uv = built[id].end.mesh.geometry.getAttribute('uv');
      for (let v = 0; v < uv.count; v++) {
        // a u past the stripe band's edge would clamp, leaving a smeared plain bar
        expect(uv.getX(v), `vertex ${v}`).toBeLessThanOrEqual(STRIPES_U1 + 1e-6);
        expect(uv.getX(v)).toBeGreaterThanOrEqual(-1e-6);
        expect(uv.getY(v)).toBeGreaterThanOrEqual(-1e-6);
        expect(uv.getY(v)).toBeLessThanOrEqual(1 + 1e-6);
      }
    });

    it('glows after dark: its shader follows the world\'s lights, and only the lamps blink and bloom', () => {
      const shader = { uniforms: {} as Record<string, unknown>, fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: THREE.ShaderLib.standard.vertexShader };
      built[id].end.material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, undefined as unknown as THREE.WebGLRenderer);
      expect(shader.uniforms.uLights).toBeDefined();
      expect(shader.uniforms.uTime).toBeDefined();
      expect(shader.fragmentShader).toContain('uniform float uLights');
      expect(shader.fragmentShader).toMatch(/emissivemap_fragment>\s+float dwLamp/);
      expect(shader.fragmentShader).toContain(`step(vMapUv.x, ${LAMP_CELL_UV[2].toFixed(5)})`);
    });

    it('is a single draw call', () => {
      const { end } = built[id];
      expect(end.mesh.geometry.groups.length).toBeLessThanOrEqual(1);
      expect(Array.isArray(end.mesh.material)).toBe(false);
    });
  });
}

describe('the closed road: open routes only', () => {
  it('closed circuits have none', () => {
    for (const id of ['japan-lake']) expect(closurePlan(new Track(ROUTES[id]()))).toBeNull();
  });
});
