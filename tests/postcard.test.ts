import { describe, it, expect } from 'vitest';
import { drawPostcard } from '../src/ui/postcard';
import { EVENTS } from '../src/game/events';
import { weatherLabel } from '../src/game/career';
import { ROUTES } from '../src/world/routes';

const W = 512, H = 140;

/** Every call drawPostcard makes on a canvas, in order. */
function record(theme: string, hour: number, weather: string) {
  const log: unknown[][] = [];
  const gradient = (kind: string, args: unknown[]) => {
    log.push([kind, ...args]);
    return { addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) };
  };
  const ctx = new Proxy({}, {
    get: (_o, key) => key === 'createLinearGradient' ? (...a: unknown[]) => gradient('linear', a)
      : key === 'createRadialGradient' ? (...a: unknown[]) => gradient('radial', a)
      : (...a: unknown[]) => log.push([String(key), ...a]),
    set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
  });
  drawPostcard({ width: W, height: H, getContext: () => ctx } as unknown as HTMLCanvasElement, theme, hour, weather);
  return log;
}

describe('postcards', () => {
  it('draw every weather a card names differently from a clear day', () => {
    for (const e of EVENTS) {
      const weather = weatherLabel(e);
      if (weather === 'Clear') continue;
      const theme = ROUTES[e.route]().theme;
      expect(record(theme, e.sweep.from, weather), `${e.id}: ${weather}`).not.toEqual(record(theme, e.sweep.from, 'Clear'));
    }
  });

  it('give low cloud a band of cloud under the peaks', () => {
    const band = (log: unknown[][]) => log.some((c) => c[0] === 'linear' && c[2] === H * 0.3 && c[4] === H * 0.7);
    expect(band(record('mountain', 11.4, 'Low cloud'))).toBe(true);
    for (const weather of ['Clear', 'Mist', 'Showers', 'Storm']) expect(band(record('mountain', 11.4, weather)), weather).toBe(false);
  });
});
