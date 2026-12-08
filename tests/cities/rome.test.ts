// Rome's own checks: each package's CHECKS record (src/cities/rome/verify/pN.ts) runs here as one
// `it` per check. Canvases are stubbed so the art modules paint without a browser.
import { describe, it, expect, vi } from 'vitest';

const paint = new Proxy({}, {
  get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
  set: () => true,
});
vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });

// every package's checks: src/cities/rome/verify/<package>.ts
const PACKAGES: Record<string, () => Promise<unknown>> = Object.fromEntries(
  Object.entries(import.meta.glob('../../src/cities/rome/verify/*.ts')).map(([p, load]) => [p.replace(/.*\/([\w-]+)\.ts$/, '$1'), load]),
);

for (const [name, load] of Object.entries(PACKAGES)) {
  describe(`Rome ${name}`, async () => {
    const { CHECKS } = (await load()) as { CHECKS: Record<string, () => string[] | Promise<string[]>> };
    const entries = Object.entries(CHECKS);
    if (!entries.length) it.todo(`${name} has no checks yet`);
    for (const [check, run] of entries) {
      it(check, async () => {
        expect(await run()).toEqual([]);
      }, 60000);
    }
  });
}
