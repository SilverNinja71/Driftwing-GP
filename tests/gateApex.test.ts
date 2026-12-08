// WingGateDef.minApex: a city can ask for a higher glide past a landmark. Without it nothing changes;
// with it the apex is at least that high, and never above GLIDE.maxApex.
import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, GLIDE } from '../src/world/track';

const def = ROUTES['japan-gates']();
const base = new Track(def);
const withMin = (minApex: number) =>
  new Track({ ...def, wingGates: def.wingGates!.map((g) => ({ ...g, minApex })) });

describe('a wing gate\'s lowest apex', () => {
  it('changes nothing when unset', () => {
    expect(base.gates.length).toBeGreaterThan(0);
    for (const g of base.gates) expect(g.apex).toBeGreaterThanOrEqual(5);
    expect(new Track({ ...def }).gates.map((g) => g.apex)).toEqual(base.gates.map((g) => g.apex));
  });

  it('raises the apex to at least minApex, keeping the rest of the gate', () => {
    const want = Math.max(...base.gates.map((g) => g.apex)) + 2;
    const t = withMin(want);
    t.gates.forEach((g, i) => {
      expect(g.apex).toBeCloseTo(Math.min(want, GLIDE.maxApex), 6);
      expect(g.launch).toBe(base.gates[i].launch);
      expect(g.land).toBe(base.gates[i].land);
      expect(g.span).toBe(base.gates[i].span);
    });
  });

  it('never goes over GLIDE.maxApex, and a low minApex keeps what the ground needs', () => {
    for (const g of withMin(99).gates) expect(g.apex).toBe(GLIDE.maxApex);
    expect(withMin(1).gates.map((g) => g.apex)).toEqual(base.gates.map((g) => g.apex));
  });
});
