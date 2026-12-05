import { describe, it, expect } from 'vitest';
import { navScore, type Box, type Dir } from '../src/ui/padnav';

const box = (left: number, top: number, w: number, h: number): Box => ({ left, top, right: left + w, bottom: top + h });
const best = (from: Box, dir: Dir, others: Box[]) => {
  const scores = others.map((b) => navScore(from, b, dir));
  const m = Math.min(...scores);
  return m === Infinity ? -1 : scores.indexOf(m);
};

describe('controller menu moves', () => {
  it('goes down a list to the next row, not a button off to the side', () => {
    const rows = [box(50, 200, 600, 60), box(50, 270, 600, 60), box(50, 340, 600, 60)];
    const start = box(700, 580, 220, 50);
    expect(best(rows[0], 'down', [rows[1], rows[2], start])).toBe(0);
  });

  it('moves right only to things that are really to the right', () => {
    // the garage: car rows are the rightmost column, its tabs sit above them
    const row = box(780, 240, 440, 44);
    const tabs = [box(780, 90, 70, 36), box(1040, 90, 80, 36)];
    expect(best(row, 'right', tabs)).toBe(-1);
    // the career: the start button is right of the list, lower down
    const start = box(700, 590, 220, 52);
    expect(best(box(55, 540, 600, 58), 'right', [start])).toBe(0);
  });

  it('down from a wide button picks the left-most of the row below', () => {
    const drive = box(100, 300, 400, 80);
    const menu = [box(100, 400, 90, 40), box(200, 400, 90, 40), box(300, 400, 90, 40), box(400, 400, 90, 40)];
    expect(best(drive, 'down', menu)).toBe(0);
  });

  it('prefers the neighbour in the same row over one further off', () => {
    const a = box(100, 100, 80, 40);
    expect(best(a, 'right', [box(400, 100, 80, 40), box(200, 100, 80, 40), box(200, 300, 80, 40)])).toBe(1);
  });

  it('never goes back the way it came', () => {
    const a = box(200, 200, 80, 40);
    expect(navScore(a, box(100, 200, 80, 40), 'right')).toBe(Infinity);
    expect(navScore(a, box(200, 100, 80, 40), 'down')).toBe(Infinity);
  });
});
