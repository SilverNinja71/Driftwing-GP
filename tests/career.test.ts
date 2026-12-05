import { describe, it, expect } from 'vitest';
import {
  medalCount, championshipOpen, driveEvent, nextEvent, standings, keepClassification, newTitles, raceEvents,
  championshipDecided, upgradePrice, carStats, clockLabel, weatherLabel, CHAMPION_BONUS,
  unlockMedals, lockNote, isChampion, showsChampion, RETIRED_EVENTS,
} from '../src/game/career';
import { CHAMPIONSHIPS, EVENTS, EVENT_BY_ID, isRace } from '../src/game/events';
import { POINTS } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultProgress, defaultSave, defaultCarSetup, mergeSaves, SaveStore, LAYOUT, type Progress, type SaveData } from '../src/core/save';

const champ = (id: string) => CHAMPIONSHIPS.find((c) => c.id === id)!;

function withMedals(ids: string[], medal = 1): Progress {
  const p = defaultProgress();
  for (const id of ids) p.events[id] = { medal, bestMs: 60000, bestScore: 0, position: 1, plays: 1 };
  return p;
}

describe('season', () => {
  it('has 18 events in 4 championships, each event in exactly one', () => {
    expect(EVENTS.length).toBe(18);
    const all = CHAMPIONSHIPS.flatMap((c) => c.events);
    expect(new Set(all).size).toBe(all.length);
    expect(all.sort()).toEqual(EVENTS.map((e) => e.id).sort());
  });

  it('every championship after the prologue has at least two races to score', () => {
    for (const c of CHAMPIONSHIPS.slice(1)) expect(raceEvents(c).length).toBeGreaterThanOrEqual(2);
  });

  it('scores 25-18-15-12-10-8-6-4-2-1', () => {
    expect(POINTS).toEqual([25, 18, 15, 12, 10, 8, 6, 4, 2, 1]);
  });

  it('runs each championship through the day: no event ends before the one before it', () => {
    for (const c of CHAMPIONSHIPS) {
      const ends = c.events.map((id) => EVENT_BY_ID[id].sweep.to);
      expect(ends, c.id).toEqual([...ends].sort((a, b) => a - b));
    }
  });

  it('keeps EVENTS in championship order, the order Drive and Next event walk', () => {
    expect(EVENTS.map((e) => e.id)).toEqual(CHAMPIONSHIPS.flatMap((c) => c.events));
  });
});

describe('unlocks and the next event', () => {
  it('counts events with at least bronze', () => {
    const p = withMedals(['golden-corniche', 'dawn-patrol']);
    p.events['harbour-wall'] = { medal: 0, bestMs: Infinity, bestScore: 0, position: 5, plays: 2 };
    expect(medalCount(p)).toBe(2);
  });

  it('opens championships by medal count, or all of them on request', () => {
    const p = withMedals(['golden-corniche', 'dawn-patrol', 'lemon-grove-drift']);
    expect(championshipOpen(champ('coast-cup'), p)).toBe(true);
    expect(championshipOpen(champ('solmara-series'), p)).toBe(false);
    expect(championshipOpen(champ('solmara-series'), p, true)).toBe(true);
    p.events['halvard-hillclimb'] = { medal: 2, bestMs: 120000, bestScore: 0, position: 0, plays: 1 };
    expect(championshipOpen(champ('solmara-series'), p)).toBe(true);
    expect(championshipOpen(champ('grand-prix'), p)).toBe(false);
  });

  it('counts a medal on a retired event until its replacement has one, and the lock text says so', () => {
    for (const [old, now] of Object.entries(RETIRED_EVENTS)) {
      expect(EVENT_BY_ID[old], old).toBeUndefined();
      expect(EVENT_BY_ID[now], now).toBeDefined();
    }
    const p = withMedals(['golden-corniche', 'dawn-patrol', 'lemon-grove-drift', 'lighthouse-trial']);
    expect(medalCount(p)).toBe(3);
    expect(unlockMedals(p)).toBe(4);
    expect(championshipOpen(champ('solmara-series'), p)).toBe(true);
    expect(nextEvent('coast-cup-final', p)).toBe('quayside-hot-lap');
    expect(lockNote(champ('grand-prix'), p)).toBe('9 medals to enter (you have 4, 1 from retired events)');
    // a medal on the replacement takes its place: never counted twice
    p.events['halvard-hillclimb'] = { medal: 1, bestMs: 124000, bestScore: 0, position: 0, plays: 1 };
    expect(medalCount(p)).toBe(4);
    expect(unlockMedals(p)).toBe(4);
    expect(lockNote(champ('grand-prix'), p)).toBe('9 medals to enter (you have 4)');
  });

  it('Drive starts the first open event without a medal', () => {
    expect(driveEvent(defaultProgress())).toBe('golden-corniche');
    expect(driveEvent(withMedals(['golden-corniche']))).toBe('dawn-patrol');
    expect(driveEvent(withMedals(['golden-corniche', 'dawn-patrol', 'lemon-grove-drift']))).toBe('halvard-hillclimb');
  });

  it('Next event skips locked championships and ends at the last open event', () => {
    const p = withMedals(['golden-corniche']);
    expect(nextEvent('golden-corniche', p)).toBe('dawn-patrol');
    expect(nextEvent('coast-cup-final', p)).toBeNull(); // series still locked
    expect(nextEvent('coast-cup-final', p, true)).toBe('quayside-hot-lap');
    expect(nextEvent('driftwing-gp', p, true)).toBeNull();
  });
});

describe('standings', () => {
  const coast = champ('coast-cup');
  const races = raceEvents(coast);

  it('lists the player and every rival of its races, all on zero before any race', () => {
    const table = standings(coast, defaultProgress());
    const rivals = new Set(races.flatMap((id) => EVENT_BY_ID[id].rivals));
    expect(table.map((s) => s.id).sort()).toEqual(['player', ...rivals].sort());
    expect(table.every((s) => s.points === 0)).toBe(true);
    expect(table[0].id).toBe('player'); // ties go to the player
  });

  it('adds points by finishing position across races', () => {
    const p = defaultProgress();
    p.classification[races[0]] = ['player', 'dario', 'pia', 'rook', 'celeste'];
    p.classification[races[1]] = ['dario', 'player', 'pia', 'rook', 'celeste'];
    const table = standings(coast, p);
    const me = table.find((s) => s.id === 'player')!;
    const dario = table.find((s) => s.id === 'dario')!;
    expect(me.points).toBe(25 + 18);
    expect(dario.points).toBe(18 + 25);
    expect(me.wins).toBe(1);
    // equal points and wins: the player is listed first
    expect(table[0].id).toBe('player');
    expect(championshipDecided(coast, p)).toBe(false);
  });

  it('ignores the results of solo events', () => {
    const p = defaultProgress();
    p.classification['lemon-grove-drift'] = ['player'];
    expect(standings(coast, p).find((s) => s.id === 'player')!.points).toBe(0);
  });

  it('keeps the classification of the best finish', () => {
    expect(keepClassification(undefined, ['dario', 'player'])).toBe(true);
    expect(keepClassification(['dario', 'player'], ['player', 'dario'])).toBe(true);
    expect(keepClassification(['player', 'dario'], ['dario', 'player'])).toBe(false);
    expect(keepClassification(['dario', 'player'], ['pia', 'player'])).toBe(true); // same place, newer run
  });

  it('crowns the champion once every race is run, and only once', () => {
    const p = defaultProgress();
    for (const id of races) p.classification[id] = ['player', ...EVENT_BY_ID[id].rivals];
    expect(championshipDecided(coast, p)).toBe(true);
    expect(newTitles(p).map((c) => c.id)).toEqual(['coast-cup']);
    expect(CHAMPION_BONUS['coast-cup']).toBeGreaterThan(0);
    p.champions.push('coast-cup');
    expect(newTitles(p)).toEqual([]);
  });

  it('a champion keeps the banner when a new race joins the championship', () => {
    const gp = champ('grand-prix');
    const p = defaultProgress();
    for (const id of raceEvents(gp)) if (id !== 'halvard-first-light') p.classification[id] = ['player', ...EVENT_BY_ID[id].rivals];
    p.classification['first-light'] = ['player', 'mags'];
    expect(isChampion(gp, p)).toBe(false); // the Halvard race has no result yet
    expect(showsChampion(gp, p)).toBe(false); // and this player never took the title
    p.champions.push('grand-prix');
    expect(showsChampion(gp, p)).toBe(true);
  });

  it('no title when a rival leads after the last race', () => {
    const p = defaultProgress();
    for (const id of races) p.classification[id] = [...EVENT_BY_ID[id].rivals.slice(0, 1), 'player', ...EVENT_BY_ID[id].rivals.slice(1)];
    expect(newTitles(p)).toEqual([]);
  });
});

describe('garage numbers', () => {
  it('upgrades cost more for faster classes and higher levels', () => {
    expect(upgradePrice('D', 1)).toBeLessThan(upgradePrice('A', 1));
    expect(upgradePrice('B', 3)).toBe(upgradePrice('B', 1) * 3);
  });

  it('upgrades raise the stats; nothing leaves 0..1', () => {
    const def = CAR_BY_ID.gannet;
    const base = carStats(def);
    const s = defaultCarSetup();
    s.upgrades = { engine: 3, tyres: 3, suspension: 3, weight: 3 };
    const up = carStats(def, s);
    expect(up.speed).toBeGreaterThan(base.speed);
    expect(up.grip).toBeGreaterThan(base.grip);
    expect(up.massKg).toBeLessThan(base.massKg);
    for (const v of [base.speed, base.grip, base.braking, base.drift, up.speed, up.grip]) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('ranks top speeds by class', () => {
    expect(carStats(CAR_BY_ID.albatross).topKmh).toBeGreaterThan(carStats(CAR_BY_ID.gannet).topKmh);
    expect(carStats(CAR_BY_ID.gannet).topKmh).toBeGreaterThan(carStats(CAR_BY_ID.puffin).topKmh);
  });
});

describe('labels', () => {
  it('formats the hour as a clock', () => {
    expect(clockLabel(17.6)).toBe('17:36');
    expect(clockLabel(5.3)).toBe('05:18');
    expect(clockLabel(23.999)).toBe('00:00');
    expect(clockLabel(24.5)).toBe('00:30');
  });

  it('names the weather of each event', () => {
    expect(weatherLabel(EVENT_BY_ID['golden-corniche'])).toBe('Clear');
    expect(weatherLabel(EVENT_BY_ID['dawn-patrol'])).toBe('Mist');
    expect(weatherLabel(EVENT_BY_ID['storm-cape'])).toBe('Storm');
    expect(weatherLabel(EVENT_BY_ID['harbour-squall'])).toBe('Showers');
  });

  it('says "Low cloud" for the Hillclimb, and every other label stays as it was', () => {
    expect(Object.fromEntries(EVENTS.map((e) => [e.id, weatherLabel(e)]))).toEqual({
      'golden-corniche': 'Clear', 'dawn-patrol': 'Mist', 'lemon-grove-drift': 'Clear', 'halvard-hillclimb': 'Low cloud',
      'harbour-wall': 'Clear', 'greywater-storm': 'Storm', 'coast-cup-final': 'Clear', 'quayside-hot-lap': 'Clear',
      'harbour-squall': 'Showers', 'tarnside-drift': 'Clear', 'race-the-sunset': 'Clear', 'moonlit-corniche': 'Clear',
      'halvard-first-light': 'Mist', 'storm-cape': 'Storm', 'golden-pines': 'Clear', 'last-light': 'Clear',
      lanterns: 'Clear', 'driftwing-gp': 'Showers',
    });
  });

  it('every race event has rivals and every solo event none', () => {
    for (const e of EVENTS) expect(e.rivals.length > 0).toBe(isRace(e.type));
  });
});

describe('save merge', () => {
  it('keeps championship results and titles from both copies', () => {
    const a = defaultSave(), b = defaultSave();
    a.progress.classification['dawn-patrol'] = ['player', 'dario'];
    a.progress.champions = ['coast-cup'];
    a.progress.rev = 5;
    b.progress.classification['harbour-wall'] = ['dario', 'player'];
    b.progress.champions = ['solmara-series'];
    b.progress.rev = 7;
    const m = mergeSaves(a, b).progress;
    expect(Object.keys(m.classification).sort()).toEqual(['dawn-patrol', 'harbour-wall']);
    expect(m.champions.sort()).toEqual(['coast-cup', 'solmara-series']);
  });

  it('reads an older save without the new fields', () => {
    const old = defaultSave() as unknown as { progress: Record<string, unknown> };
    delete old.progress.classification;
    delete old.progress.champions;
    const m = mergeSaves(old as never, defaultSave()).progress;
    expect(m.classification).toEqual({});
    expect(m.champions).toEqual([]);
  });

  it('keeps the results of events that have left the season', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const old = defaultSave();
    old.progress.events['lighthouse-trial'] = { medal: 2, bestMs: 140000, bestScore: 0, position: 0, plays: 3 };
    old.progress.classification['first-light'] = ['player', 'mags'];
    mem.set('driftwing-gp:save:v1', JSON.stringify(old));
    const s = new SaveStore(store);
    s.load();
    s.saveNow();
    expect(EVENT_BY_ID['lighthouse-trial']).toBeUndefined();
    const saved = JSON.parse(mem.get('driftwing-gp:save:v1')!) as SaveData;
    expect(saved.progress.events['lighthouse-trial']).toEqual({ medal: 2, bestMs: 140000, bestScore: 0, position: 0, plays: 3 });
    expect(saved.progress.classification['first-light']).toEqual(['player', 'mags']);
  });

  it('drops best times and ghosts from an older track layout, keeping medals and the rest', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const old = defaultSave() as unknown as { progress: Record<string, unknown> };
    delete old.progress.layout;
    old.progress.credits = 4200;
    old.progress.events = { 'dawn-patrol': { medal: 3, bestMs: 99000, bestScore: 0, position: 1, plays: 4 } };
    mem.set('driftwing-gp:save:v1', JSON.stringify(old));
    mem.set('driftwing-gp:ghost:dawn-patrol', 'old ghost');
    const s = new SaveStore(store);
    s.load();
    expect(s.data.progress.events['dawn-patrol']).toEqual({ medal: 3, bestMs: Infinity, bestScore: 0, position: 1, plays: 4 });
    expect(s.data.progress.credits).toBe(4200);
    expect(s.data.progress.layout).toBe(LAYOUT);
    expect(s.loadGhost('dawn-patrol')).toBe(null);
    s.saveGhost('dawn-patrol', 'new ghost');
    expect(s.loadGhost('dawn-patrol')).toBe('new ghost');
    // a save from this layout keeps its best time
    const now = defaultSave();
    now.progress.events = { 'dawn-patrol': { medal: 3, bestMs: 121000, bestScore: 0, position: 1, plays: 5 } };
    mem.set('driftwing-gp:save:v1', JSON.stringify(now));
    const t = new SaveStore(store);
    t.load();
    expect(t.data.progress.events['dawn-patrol'].bestMs).toBe(121000);
  });
});
