import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { CITIES } from '../src/cities';
import { ROUTES } from '../src/world/routes';
import { TRAILER_SECONDS, trailerSeen } from '../src/ui/trailer';

const css = fs.readFileSync(path.resolve('src/ui/style.css'), 'utf8');
const trailerCss = css.slice(css.indexOf('/* ---------- the trailer'));

describe('the trailer', () => {
  it('runs 15 s, and every timed animation in it starts and ends inside that', () => {
    expect(TRAILER_SECONDS).toBe(15);
    // "name duration delay": no delay plus duration past 15 s (the 15 s whole-timeline tracks end at 15)
    for (const m of trailerCss.matchAll(/animation:\s*([^;]+);/g)) {
      for (const part of m[1].split(',')) {
        const times = [...part.matchAll(/(?<![\w-])(\d*\.?\d+)s\b/g)].map((x) => Number(x[1]));
        if (part.includes('infinite') || part.includes('var(--i)')) continue;
        if (times.length >= 2) expect(times[0] + times[1], part.trim()).toBeLessThanOrEqual(15);
        else if (times.length === 1) expect(times[0], part.trim()).toBeLessThanOrEqual(15);
      }
    }
  });

  it('has a card photo for every route, small enough for the first load', () => {
    const routes = CITIES.flatMap((c) => Object.keys(c.routes));
    expect(routes.length).toBe(Object.keys(ROUTES).length);
    let total = 0;
    for (const r of routes) {
      const f = path.resolve('public/trailer', `${r}.webp`);
      expect(fs.existsSync(f), r).toBe(true);
      const kb = fs.statSync(f).size / 1024;
      total += kb;
      expect(kb, r).toBeLessThan(60);
    }
    expect(total).toBeLessThan(800);
  });

  it('counts as unseen where storage is missing (a test runner, a locked-down browser)', () => {
    expect(trailerSeen()).toBe(false);
  });
});
