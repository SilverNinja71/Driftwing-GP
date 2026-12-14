import { describe, it, expect } from 'vitest';
import { propBlocker, propBlocks, type PropItem } from '../src/world/propsLayout';

describe('propBlocker', () => {
  it('gives the same answers as asking every prop (propBlocks), wherever the questions fall', () => {
    let s = 7;
    const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    // small props and a few big ones (a shrine hall), on both sides of the 50 m cells' origin
    const props: PropItem[] = [];
    for (let k = 0; k < 600; k++) {
      const radius = rnd() < 0.04 ? 15 + rnd() * 30 : 0.3 + rnd() * 6;
      props.push({ kind: 'lantern', x: (rnd() - 0.5) * 1600, y: 0, z: (rnd() - 0.5) * 1600, rot: 0, radius, height: 3, variant: 0, water: false });
    }
    const blocked = propBlocker(props);
    let hits = 0, wrong = 0;
    for (let k = 0; k < 40000; k++) {
      const x = (rnd() - 0.5) * 1800, z = (rnd() - 0.5) * 1800, r = rnd() * 9;
      const want = propBlocks(props, x, z, r);
      if (blocked(x, z, r) !== want) wrong++;
      if (want) hits++;
    }
    expect(wrong).toBe(0);
    // enough of the questions land on a prop for the answers to mean something
    expect(hits).toBeGreaterThan(1000);
    expect(propBlocker([])(0, 0, 5)).toBe(false);
  });
});
