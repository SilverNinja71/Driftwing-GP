import { describe, it, expect, vi, afterEach } from 'vitest';
import { Input } from '../src/core/input';

// LB, RB and B all fire the nitro (Settings and the title's help say so), and any of them switches
// the tips and the help to the controller's buttons, as the stick, the triggers, A and LB do.

const fakePad = (pressed: number) => ({
  connected: true,
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === pressed, value: i === pressed ? 1 : 0 })),
});
const noWindow = { addEventListener() { /* no keys in this test */ } } as unknown as Window;

afterEach(() => { vi.unstubAllGlobals(); });

describe('the controller\'s nitro buttons', () => {
  it.each([['LB', 4], ['RB', 5], ['B', 1]])('%s fires the nitro and switches the help to the controller', (_name, button) => {
    vi.stubGlobal('navigator', { getGamepads: () => [fakePad(button)] });
    const input = new Input(noWindow);
    expect(input.usingPad).toBe(false);
    const out = input.drive();
    expect(out.wing).toBe(true);
    expect(input.usingPad).toBe(true);
  });

  it('no button held: no nitro, and the help stays on the keyboard', () => {
    vi.stubGlobal('navigator', { getGamepads: () => [fakePad(-1)] });
    const input = new Input(noWindow);
    expect(input.drive().wing).toBe(false);
    expect(input.usingPad).toBe(false);
  });
});
