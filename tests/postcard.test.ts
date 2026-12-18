import { describe, it, expect } from 'vitest';
import { drawPostcard } from '../src/ui/postcard';
import { EVENTS, EVENT_BY_ID } from '../src/game/events';
import { weatherLabel } from '../src/game/career';
import { ROUTES } from '../src/world/routes';
import { postcard as japan } from '../src/cities/japan/postcard';
import type { PostcardScene } from '../src/cities/artTypes';

const W = 512, H = 140;

/** Every call drawPostcard makes on a canvas, in order, with Lake Kagami's land for a theme
 *  (none: the default hills). */
function record(theme: string | null, hour: number, weather: string, sun?: { x: number; y: number }) {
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
  const land = theme ? (sc: PostcardScene) => japan(theme, sc) : null;
  drawPostcard({ width: W, height: H, getContext: () => ctx } as unknown as HTMLCanvasElement, land, hour, weather, sun);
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
    expect(band(record('shrine', 11.4, 'Low cloud'))).toBe(true);
    for (const weather of ['Clear', 'Mist', 'Showers', 'Storm']) expect(band(record('shrine', 11.4, weather)), weather).toBe(false);
  });

  it("put Diamond Takane's sun on the volcano's crater, and other suns across the sky by the hour", () => {
    const disc = (log: unknown[][]) => log.find((c) => c[0] === 'arc' && c[3] === H * 0.075) as number[] | undefined;
    const diamond = EVENT_BY_ID['japan-diamond']; // hidden from the tour, kept in the code
    expect(diamond.cardSun).toBeDefined();
    const sun = disc(record('lake', diamond.sweep.from, weatherLabel(diamond), diamond.cardSun))!;
    // the lake card's summit: 0.62 of the width, 0.42 of the height above the horizon at 0.62
    expect(sun[1]).toBeCloseTo(W * 0.62, 6);
    expect(Math.abs(sun[2] - H * 0.2)).toBeLessThan(H * 0.075); // the disc touches the summit
    const plain = disc(record('lake', diamond.sweep.from, weatherLabel(diamond)))!;
    expect(plain[1]).not.toBeCloseTo(W * 0.62, 1);
    for (const e of EVENTS) if (e.id !== 'japan-diamond') expect(e.cardSun, e.id).toBeUndefined();
  });

  it('draw each route of Lake Kagami its own land, and hills where a city draws none', () => {
    const shrine = record('shrine', 17.6, 'Clear'), lake = record('lake', 17.6, 'Clear'), hills = record(null, 17.6, 'Clear');
    expect(shrine).not.toEqual(lake);
    expect(shrine).not.toEqual(hills);
    expect(lake).not.toEqual(hills);
    // after dark the lake gets its lanterns
    const lit = (log: unknown[][]) => log.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === 'rgba(255,190,110,0.85)');
    expect(lit(record('lake', 22, 'Clear'))).toBe(true);
    expect(lit(record('lake', 12, 'Clear'))).toBe(false);
  });
});
