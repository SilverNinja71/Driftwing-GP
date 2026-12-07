import { describe, it, expect } from 'vitest';
import {
  careerEvents, careerRaces, careerRaceIndex, wonEvent, careerOpen, careerDrive, careerNext, careerLockNote,
  carsEarned, grantEarnedCars, demoOffered, addLoss, isWin, careerWins, UNLOCK_ORDER, unlockEventFor, DEMO_AFTER,
} from '../src/game/careerRules';
import { CHAMPIONSHIPS, EVENT_BY_ID, isRace } from '../src/game/events';
import { rivalsFor, RIVAL_BY_ID } from '../src/game/roster';
import { defaultProgress, defaultSave, mergeSaves, type EventRecord, type Progress } from '../src/core/save';
import { STARTER_CAR } from '../src/game/gameplay';

const rec = (r: Partial<EventRecord>): EventRecord => ({ medal: 0, bestMs: 90000, bestScore: 0, position: 0, plays: 1, ...r });

/** A save that has won the first n career events. */
function winFirst(n: number): Progress {
  const p = defaultProgress();
  for (const e of careerEvents().slice(0, n)) {
    p.events[e.id] = isRace(e.type) ? rec({ position: 1, medal: 3 }) : rec({ medal: 3 });
  }
  return p;
}

describe('career order', () => {
  it('follows the championships in order, each event once, only events that exist', () => {
    const want = [...new Set(CHAMPIONSHIPS.flatMap((c) => c.events))].filter((id) => EVENT_BY_ID[id]);
    expect(careerEvents().map((e) => e.id)).toEqual(want);
    expect(careerEvents().length).toBeGreaterThanOrEqual(4);
  });

  it('numbers the races only', () => {
    const races = careerRaces();
    expect(races.every((e) => isRace(e.type))).toBe(true);
    races.forEach((e, k) => expect(careerRaceIndex(e.id)).toBe(k));
    const solo = careerEvents().find((e) => !isRace(e.type));
    if (solo) expect(careerRaceIndex(solo.id)).toBe(-1);
    expect(careerRaceIndex('no-such-event')).toBe(-1);
  });
});

describe('what counts as a win', () => {
  it('a race needs first place, a sunset run any medal, drift and time attack Gold', () => {
    expect(isWin('sprint', rec({ position: 1 }))).toBe(true);
    expect(isWin('circuit', rec({ position: 2, medal: 2 }))).toBe(false);
    expect(isWin('sunset', rec({ medal: 1 }))).toBe(true);
    expect(isWin('sunset', rec({ medal: 0 }))).toBe(false);
    expect(isWin('drift', rec({ medal: 2 }))).toBe(false);
    expect(isWin('drift', rec({ medal: 3 }))).toBe(true);
    expect(isWin('timeattack', rec({ medal: 2 }))).toBe(false);
    expect(isWin('timeattack', rec({ medal: 4 }))).toBe(true);
    expect(isWin('sprint', undefined)).toBe(false);
  });

  it('only first place opens the next event after a race', () => {
    const evs = careerEvents();
    const i = evs.findIndex((e, k) => isRace(e.type) && k + 1 < evs.length);
    const race = evs[i], next = evs[i + 1];
    const p = winFirst(i);
    expect(careerOpen(race.id, p)).toBe(true);
    for (const position of [2, 3, 6]) {
      p.events[race.id] = rec({ position, medal: 1 });
      expect(wonEvent(race.id, p)).toBe(false);
      expect(careerOpen(next.id, p)).toBe(false);
      expect(careerNext(race.id, p)).toBe(null);
      expect(careerLockNote(next.id, p)).toBe(`Win ${race.name} to unlock`);
    }
    p.events[race.id] = rec({ position: 1, medal: 3 });
    expect(careerOpen(next.id, p)).toBe(true);
    expect(careerNext(race.id, p)).toBe(next.id);
    expect(careerLockNote(next.id, p)).toBe('');
  });

  it('opens only the first event on a new save, and everything with unlockAll', () => {
    const p = defaultProgress();
    const evs = careerEvents();
    expect(careerOpen(evs[0].id, p)).toBe(true);
    for (const e of evs.slice(1)) expect(careerOpen(e.id, p)).toBe(false);
    for (const e of evs) expect(careerOpen(e.id, p, true)).toBe(true);
    expect(careerOpen('no-such-event', p, true)).toBe(false);
  });
});

describe('Drive and losses', () => {
  it('Drive picks the first open event not yet won', () => {
    const evs = careerEvents();
    expect(careerDrive(defaultProgress())).toBe(evs[0].id);
    expect(careerDrive(winFirst(2))).toBe(evs[2].id);
    // a won event further on doesn't move Drive past an unwon one
    const p = winFirst(1);
    p.events[evs[3].id] = rec({ position: 1, medal: 3 });
    expect(careerDrive(p)).toBe(evs[1].id);
    expect(careerDrive(winFirst(evs.length))).toBe(evs[0].id);
  });

  it('counts losses while the event is unwon, and stops once it is won', () => {
    const p = defaultProgress();
    const id = careerEvents()[0].id;
    for (let k = 0; k < DEMO_AFTER - 1; k++) addLoss(id, p);
    expect(p.events[id].losses).toBe(DEMO_AFTER - 1);
    expect(demoOffered(id, p)).toBe(false);
    addLoss(id, p);
    expect(demoOffered(id, p)).toBe(true);
    p.events[id] = { ...p.events[id], position: 1, medal: 3 };
    addLoss(id, p);
    expect(p.events[id].losses).toBe(DEMO_AFTER);
    expect(demoOffered(id, p)).toBe(false);
    // not a career event: nothing counted
    addLoss('no-such-event', p);
    expect(p.events['no-such-event']).toBeUndefined();
  });

  it('never offers a perfect run of a drift event', () => {
    const drift = careerEvents().find((e) => e.type === 'drift');
    if (!drift) return;
    const p = defaultProgress();
    for (let k = 0; k < 5; k++) addLoss(drift.id, p);
    expect(demoOffered(drift.id, p)).toBe(false);
  });

  it('merges losses by the larger count, and keeps records without them as they were', () => {
    const a = defaultSave(), b = defaultSave();
    const id = careerEvents()[0].id;
    a.progress.events[id] = rec({ losses: 4 });
    b.progress.events[id] = rec({ losses: 2, plays: 6 });
    a.progress.events.other = rec({ plays: 2 });
    b.progress.events.other = rec({ plays: 3 });
    const m = mergeSaves(a, b).progress.events;
    expect(m[id].losses).toBe(4);
    expect(m[id].plays).toBe(6);
    expect('losses' in m.other).toBe(false);
  });
});

describe('cars', () => {
  it('a new save owns only the starter', () => {
    expect(defaultProgress().ownedCars).toEqual([STARTER_CAR]);
    expect(UNLOCK_ORDER).not.toContain(STARTER_CAR);
  });

  it('each win earns the next car in the unlock order, and the save keeps what it owns', () => {
    const evs = careerEvents();
    expect(carsEarned(defaultProgress())).toEqual([]);
    const n = Math.min(3, evs.length);
    expect(carsEarned(winFirst(n))).toEqual(UNLOCK_ORDER.slice(0, n));
    const p = winFirst(2);
    p.ownedCars = [STARTER_CAR, 'skua'];
    expect(grantEarnedCars(p)).toEqual(UNLOCK_ORDER.slice(0, 2));
    expect(p.ownedCars).toEqual([STARTER_CAR, 'skua', ...UNLOCK_ORDER.slice(0, 2)]);
    expect(grantEarnedCars(p)).toEqual([]);
    expect(careerWins(p)).toBe(2);
  });

  it('names the event that unlocks each car', () => {
    expect(unlockEventFor(STARTER_CAR)).toBe(null);
    expect(unlockEventFor(UNLOCK_ORDER[0])?.id).toBe(careerEvents()[0].id);
  });
});

describe('rivals', () => {
  it('races get five rivals, the event\'s own first; solo events none', () => {
    for (const e of careerEvents()) {
      const r = rivalsFor(e);
      if (!isRace(e.type)) { expect(r).toEqual([]); continue; }
      expect(r).toHaveLength(5);
      expect(new Set(r).size).toBe(5);
      for (const id of r) expect(RIVAL_BY_ID[id]).toBeDefined();
      expect(r.slice(0, Math.min(5, e.rivals.length))).toEqual(e.rivals.slice(0, 5));
    }
    expect(rivalsFor({ type: 'sprint', rivals: [] })).toHaveLength(5);
    expect(rivalsFor({ type: 'circuit', rivals: ['pia', 'pia', 'nobody'] })[0]).toBe('pia');
  });
});
