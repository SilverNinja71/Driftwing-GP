import { describe, it, expect } from 'vitest';
import { AXIS_X, CAUSEWAY, CHANNEL, LAKE, PRECINCT, naturalHeight } from '../../src/cities/japan/land';
import golden from './japanGround.json';

/** Where the ground is checked: all over it, and packed along each line where naturalHeight starts
 *  or stops skipping a part (the far ridges, the lake shore's noise, the shrine hill's foot at its
 *  widest, 520 m from the precinct), and along the causeway with its boat channel. */
function places(): [number, number][] {
  let s = 1208;
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const at = (a: number, b: number) => a + (b - a) * rnd();
  const out: [number, number][] = [];
  for (let k = 0; k < 1500; k++) out.push([at(-2600, 2600), at(-3400, 2200)]);
  for (let k = 0; k < 150; k++) {
    out.push([at(-2600, 2600), at(-1306, -1294)]);
    out.push([at(-2600, 2600), at(694, 706)]);
    out.push([AXIS_X + (k % 2 ? 1 : -1) * at(794, 806), at(-1300, 700)]);
    const a = at(0, 2 * Math.PI), r = at(0.98, 1.02);
    out.push([LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.z + Math.sin(a) * LAKE.rz * r]);
    out.push([at(CAUSEWAY.x - 25, CAUSEWAY.x + 25), at(CAUSEWAY.z1, CAUSEWAY.z0)]);
  }
  for (let n = 0; n < 150; ) {
    const x = at(PRECINCT.x0 - 530, PRECINCT.x1 + 530), z = at(PRECINCT.z0 - 530, PRECINCT.z1 + 530);
    const dp = Math.hypot(Math.max(PRECINCT.x0 - x, 0, x - PRECINCT.x1), Math.max(PRECINCT.z0 - z, 0, z - PRECINCT.z1));
    if (Math.abs(dp - 520) < 6) {
      out.push([x, z]);
      n++;
    }
  }
  return out;
}

describe("Lake Kagami's ground", () => {
  // japanGround.json holds the heights (mm) the version of naturalHeight before it learned to skip
  // parts gave at these places (as of the parent of d51f26c3, with the boat channel cut to the lake
  // bed as it is now). If the ground is changed on purpose, write the new heights with
  // JAPAN_GROUND=write npx vitest run tests/cities/japanGround.test.ts
  it('stays the same while naturalHeight skips the parts that add nothing', async () => {
    const p = places();
    const now = p.map(([x, z]) => naturalHeight(x, z));
    if (process.env.JAPAN_GROUND === 'write') {
      const { writeFileSync } = await import('node:fs');
      const mm = now.map((h) => Math.round(h * 1000));
      writeFileSync(new URL('./japanGround.json', import.meta.url), JSON.stringify({ mm }) + '\n');
      return;
    }
    expect(golden.mm.length).toBe(p.length);
    let worst = 0, where = '';
    now.forEach((h, k) => {
      const d = Math.abs(h - golden.mm[k] / 1000);
      if (d > worst) {
        worst = d;
        where = `(${p[k][0].toFixed(1)}, ${p[k][1].toFixed(1)}): ${h.toFixed(3)} m, was ${(golden.mm[k] / 1000).toFixed(3)} m`;
      }
    });
    expect(worst, `worst at ${where}`).toBeLessThan(0.002);
  });

  it('cuts the boat channel under the hump bridge down to the lake bed: no shelf shows through', () => {
    for (let z = CHANNEL.z0 + 6; z <= CHANNEL.z1 - 6; z += 2) {
      const bed = naturalHeight(AXIS_X - 90, z);
      for (let x = AXIS_X - 20; x <= AXIS_X + 20; x += 2) {
        expect(naturalHeight(x, z), `(${x}, ${z})`).toBeLessThanOrEqual(Math.min(CHANNEL.floor, bed) + 0.01);
      }
    }
  });
});
