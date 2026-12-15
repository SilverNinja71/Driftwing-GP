import { describe, it, expect } from 'vitest';
import {
  RELAX_HINT,
  careerEvents, careerRaces, careerRaceIndex, wonEvent, careerOpen, careerDrive, careerNext, careerLockNote,
  carsEarned, grantEarnedCars, demoOffered, addLoss, isWin, careerWins, UNLOCK_ORDER, unlockEventFor, DEMO_AFTER,
  skipOffered, passEvent, passedEvent, verdict, finishRadio, unlockPlan, sunsetFinish, SUNSET_HOUR, type Outcome,
} from '../src/game/careerRules';
import { CAR_BY_ID } from '../src/car/carDefs';
import { CHAMPIONSHIPS, EVENTS, EVENT_BY_ID, isRace } from '../src/game/events';
import { sunDirection } from '../src/render/tod';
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

  it('gives every car once, spread over the career, each one ready for the event after its win', () => {
    const evs = careerEvents(), plan = unlockPlan();
    const at = plan.map((u) => evs.findIndex((e) => e.id === u.event));
    expect(plan.map((u) => u.car).sort()).toEqual([...UNLOCK_ORDER].sort());
    // the first win gives one, they come in career order, and (with more events than cars) the
    // last event gives none and no stretch goes much longer than the average without one
    expect(at[0]).toBe(0);
    for (let j = 1; j < at.length; j++) expect(at[j]).toBeGreaterThanOrEqual(at[j - 1]);
    if (evs.length > plan.length) {
      expect(new Set(at).size).toBe(plan.length);
      expect(Math.max(...at)).toBeLessThan(evs.length - 1);
      const gaps = at.slice(1).map((k, j) => k - at[j]);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
    }
    // a car won is a car you can race next (when any event after it allows its class at all)
    plan.forEach((u, j) => {
      const later = evs.slice(at[j] + 1);
      const next = later[0];
      const fits = (e: (typeof evs)[number]) => e.classes.includes(CAR_BY_ID[u.car].cls);
      if (next && plan.slice(j).some((v) => next.classes.includes(CAR_BY_ID[v.car].cls))) expect(fits(next), `${u.car} after ${u.event}`).toBe(true);
    });
  });

  it('each win on the plan earns its car, and the save keeps what it owns', () => {
    const evs = careerEvents(), plan = unlockPlan();
    expect(carsEarned(defaultProgress())).toEqual([]);
    const upTo = (n: number) => plan.filter((u) => evs.findIndex((e) => e.id === u.event) < n).map((u) => u.car);
    for (const n of [1, 4, evs.length]) expect(carsEarned(winFirst(n))).toEqual(upTo(n));
    const p = winFirst(1);
    p.ownedCars = [STARTER_CAR, 'skua'];
    expect(grantEarnedCars(p)).toEqual(upTo(1));
    expect(p.ownedCars).toEqual([STARTER_CAR, 'skua', ...upTo(1)]);
    expect(grantEarnedCars(p)).toEqual([]);
    expect(careerWins(p)).toBe(1);
  });

  it('names the event that unlocks each car', () => {
    expect(unlockEventFor(STARTER_CAR)).toBe(null);
    expect(unlockEventFor('no-such-car')).toBe(null);
    for (const u of unlockPlan()) expect(unlockEventFor(u.car)?.id).toBe(u.event);
    expect(unlockPlan()[0].event).toBe(careerEvents()[0].id);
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

describe('the verdict after a run', () => {
  const run = (o: Partial<Outcome>): Outcome => ({
    type: 'timeattack', targets: [120_000, 110_000, 104_000, 98_000], position: 1, medal: 0, finishMs: 114_450,
    score: 0, sunsetHit: false, toGo: 0, career: true, ...o,
  });

  it('a time attack without Gold is a loss: the Gold time and the gap, and the retry line', () => {
    const o = run({ medal: 1 });
    expect(verdict(o)).toEqual({ won: false, title: 'Gold needed', need: 'Gold 1:44.00 · you +10.45 s' });
    expect(finishRadio(o, false)).toBe('careerRetry');
  });

  it('a drift without Gold is a loss: the Gold score and yours', () => {
    const o = run({ type: 'drift', targets: [4000, 9000, 14000, 20000], medal: 1, score: 5227 });
    expect(verdict(o)).toEqual({ won: false, title: 'Gold needed', need: 'Gold 14,000 · you 5,227' });
    expect(finishRadio(o, false)).toBe('careerRetry');
    // outside the career (or once it is won) it is just a finish, headed by the medal earned
    expect(finishRadio({ ...o, career: false }, false)).toBe('finish');
    expect(verdict({ ...o, career: false }).title).toBe('Bronze');
  });

  it('Gold or better is a win, and the career line only when it opened the next event', () => {
    const o = run({ medal: 3, finishMs: 103_000 });
    expect(verdict(o)).toEqual({ won: true, title: 'Victory', need: '' });
    expect(finishRadio(o, true)).toBe('careerWin');
    expect(finishRadio(o, false)).toBe('win');
  });

  it('a sunset run is won by beating the sun; when the sun wins, how far was left', () => {
    const sun = run({ type: 'sunset', targets: [130_000, 125_000, 118_000, 112_000] });
    expect(verdict({ ...sun, medal: 1, finishMs: 128_000 }).won).toBe(true);
    const hit = verdict({ ...sun, sunsetHit: true, finishMs: 130_000, toGo: 1240 });
    expect(hit).toEqual({ won: false, title: 'The sun has set', need: '1,240 m short of the line at sunset' });
  });

  it('a race is won only in first place; second is a podium that still needs the win', () => {
    const o = run({ type: 'circuit', position: 2, medal: 2 });
    expect(verdict(o)).toEqual({ won: false, title: 'P2', need: 'Only a win opens the next event' });
    expect(finishRadio(o, false)).toBe('podium');
    expect(finishRadio({ ...o, position: 5, medal: 0 }, false)).toBe('careerRetry');
    expect(verdict({ ...o, career: false }).need).toBe('');
    expect(verdict({ ...o, position: 1, medal: 3 }).title).toBe('Victory');
    // stuck on it (main.ts: three losses, the rivals not already on Relaxed): where to ease them off
    expect(verdict({ ...o, stuck: true }).need).toBe(`Only a win opens the next event\n${RELAX_HINT}`);
    expect(RELAX_HINT).toContain('Settings → Driving → Rivals: Relaxed');
  });

  it('says "P1 at sunset" only for a race that ends with the sun on the horizon', () => {
    // the sky's own sun: on the horizon at SUNSET_HOUR, up a quarter hour before, down a quarter after
    expect(sunDirection(SUNSET_HOUR).y).toBeCloseTo(0, 9);
    expect(sunDirection(SUNSET_HOUR - 0.25).y).toBeGreaterThan(0);
    expect(sunDirection(SUNSET_HOUR + 0.25).y).toBeLessThan(0);
    // (a race's hour at the finish is the end of its sweep)
    expect(EVENTS.filter((e) => sunsetFinish(e.type, e.sweep.to)).map((e) => e.id).sort()).toEqual([
      'baycity-above-the-fog', 'greece-helios-run', 'japan-golden-gates', 'rome-oro', 'wildwest-sundown-run',
    ]);
    // a sunset run or a time attack has no P1, whatever the hour
    expect(sunsetFinish('sunset', SUNSET_HOUR)).toBe(false);
    expect(sunsetFinish('timeattack', SUNSET_HOUR)).toBe(false);
    // golden hour isn't sunset
    expect(sunsetFinish('sprint', 18.7)).toBe(false);
  });
});

describe('a way past every event', () => {
  it('after three losses every career event with a next event offers a perfect run or the next event anyway', () => {
    const evs = careerEvents();
    evs.forEach((e, i) => {
      const p = winFirst(i);
      for (let k = 0; k < DEMO_AFTER - 1; k++) addLoss(e.id, p);
      expect(demoOffered(e.id, p) || skipOffered(e.id, p)).toBe(false);
      addLoss(e.id, p);
      const last = i + 1 >= evs.length;
      expect(demoOffered(e.id, p) || skipOffered(e.id, p) || last, `${e.id} (${e.type})`).toBe(true);
      // never both: the drift is the one the AI can't show
      expect(demoOffered(e.id, p) && skipOffered(e.id, p)).toBe(false);
    });
  });

  it('a drift passed after three losses opens the next event but stays unwon, with no car', () => {
    const evs = careerEvents();
    const i = evs.findIndex((e, k) => e.type === 'drift' && k + 1 < evs.length);
    if (i < 0) return;
    const drift = evs[i], next = evs[i + 1];
    const p = winFirst(i);
    p.events[drift.id] = rec({ medal: 2, bestScore: 9000 });
    expect(passEvent(drift.id, p)).toBe(false);
    for (let k = 0; k < DEMO_AFTER; k++) addLoss(drift.id, p);
    const carsBefore = carsEarned(p);
    expect(passEvent(drift.id, p)).toBe(true);
    expect(passedEvent(drift.id, p)).toBe(true);
    expect(wonEvent(drift.id, p)).toBe(false);
    expect(careerOpen(next.id, p)).toBe(true);
    expect(careerNext(drift.id, p)).toBe(next.id);
    expect(careerDrive(p)).toBe(next.id);
    expect(carsEarned(p)).toEqual(carsBefore);
    expect(skipOffered(drift.id, p)).toBe(false);
    // once everything after it is won, Drive comes back for the Gold
    for (const e of evs.slice(i + 1)) p.events[e.id] = isRace(e.type) ? rec({ position: 1, medal: 3 }) : rec({ medal: 3 });
    expect(careerDrive(p)).toBe(drift.id);
    // winning it later counts as a win
    p.events[drift.id] = { ...p.events[drift.id], medal: 3 };
    expect(wonEvent(drift.id, p)).toBe(true);
    expect(passedEvent(drift.id, p)).toBe(false);
  });

  it('never offers the next event anyway once it is open (Open all events, or already reached)', () => {
    const evs = careerEvents();
    const i = evs.findIndex((e, k) => e.type === 'drift' && k + 1 < evs.length);
    if (i < 0) return;
    const p = winFirst(i);
    for (let k = 0; k < DEMO_AFTER; k++) addLoss(evs[i].id, p);
    expect(skipOffered(evs[i].id, p, true)).toBe(false);
    expect(passEvent(evs[i].id, p, true)).toBe(false);
  });

  it('merges a passed event', () => {
    const a = defaultSave(), b = defaultSave();
    const id = careerEvents()[0].id;
    a.progress.events[id] = rec({ losses: 3, passed: true });
    b.progress.events[id] = rec({ losses: 4 });
    expect(mergeSaves(a, b).progress.events[id].passed).toBe(true);
    expect('passed' in mergeSaves(b, b).progress.events[id]).toBe(false);
  });
});
