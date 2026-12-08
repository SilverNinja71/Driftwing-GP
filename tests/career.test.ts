import { describe, it, expect } from 'vitest';
import {
  medalCount, championshipOpen, driveEvent, nextEvent, standings, keepClassification, newTitles, raceEvents,
  championshipDecided, upgradePrice, carStats, clockLabel, weatherLabel, CHAMPION_BONUS,
  lockNote, isChampion, showsChampion,
} from '../src/game/career';
import { CHAMPIONSHIPS, EVENTS, EVENT_BY_ID, isRace } from '../src/game/events';
import { POINTS } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { CITY_BY_ID } from '../src/cities';
import { defaultProgress, defaultSave, defaultCarSetup, mergeSaves, SaveStore, LAYOUT, type Progress, type SaveData } from '../src/core/save';

const champ = (id: string) => CHAMPIONSHIPS.find((c) => c.id === id)!;

// The lead's city. Every later city pins its own events, cup and labels in tests/cities/<key>.test.ts,
// so registering one (at the end of CITIES) changes nothing here.
const LEAD = [CITY_BY_ID.japan];
const LEAD_EVENTS = LEAD.flatMap((c) => c.events);
const LEAD_CHAMPS = LEAD.flatMap((c) => c.championships);
/** The event after `id` in tour order, or null at the end of the tour. */
const after = (id: string) => EVENTS[EVENTS.findIndex((e) => e.id === id) + 1]?.id ?? null;

function withMedals(ids: string[], medal = 1): Progress {
  const p = defaultProgress();
  for (const id of ids) p.events[id] = { medal, bestMs: 60000, bestScore: 0, position: 1, plays: 1 };
  return p;
}

describe('season', () => {
  it('has 5 events in the Kagami Cup, each event in exactly one championship', () => {
    expect(LEAD_EVENTS.length).toBe(5);
    expect(LEAD_CHAMPS.map((c) => c.id)).toEqual(['japan-cup']);
    const all = CHAMPIONSHIPS.flatMap((c) => c.events);
    expect(new Set(all).size).toBe(all.length);
    expect(all.sort()).toEqual(EVENTS.map((e) => e.id).sort());
  });

  it('every championship has at least two races to score', () => {
    for (const c of CHAMPIONSHIPS) expect(raceEvents(c).length).toBeGreaterThanOrEqual(2);
  });

  it('scores 25-18-15-12-10-8-6-4-2-1', () => {
    expect(POINTS).toEqual([25, 18, 15, 12, 10, 8, 6, 4, 2, 1]);
  });

  it('runs each championship through the day after its opener: no event ends before the one before it', () => {
    for (const c of LEAD_CHAMPS) {
      // the Kagami Cup opens with its golden-hour showcase, then starts the day again at dawn
      const ends = c.events.slice(c.id === 'japan-cup' ? 1 : 0).map((id) => EVENT_BY_ID[id].sweep.to);
      expect(ends, c.id).toEqual([...ends].sort((a, b) => a - b));
    }
  });

  it('keeps EVENTS in championship order, the order Drive and Next event walk', () => {
    expect(EVENTS.map((e) => e.id)).toEqual(CHAMPIONSHIPS.flatMap((c) => c.events));
  });
});

describe('unlocks and the next event', () => {
  it('counts events with at least bronze', () => {
    const p = withMedals(['japan-golden-gates', 'japan-mirror-dawn']);
    p.events['japan-plum-rain'] = { medal: 0, bestMs: Infinity, bestScore: 0, position: 5, plays: 2 };
    expect(medalCount(p)).toBe(2);
  });

  it('opens championships by medal count, or all of them on request, and the lock text says how many', () => {
    const locked = { ...champ('japan-cup'), unlock: 3 };
    const p = withMedals(['japan-golden-gates', 'japan-mirror-dawn']);
    expect(championshipOpen(champ('japan-cup'), defaultProgress())).toBe(true); // the first city is open from the start
    expect(championshipOpen(locked, p)).toBe(false);
    expect(championshipOpen(locked, p, true)).toBe(true);
    expect(lockNote(locked, p)).toBe('3 medals to enter (you have 2)');
    p.events['japan-diamond'] = { medal: 2, bestMs: 150000, bestScore: 0, position: 0, plays: 1 };
    expect(championshipOpen(locked, p)).toBe(true);
  });

  it('Drive starts the first open event without a medal', () => {
    expect(driveEvent(defaultProgress())).toBe('japan-golden-gates');
    expect(driveEvent(withMedals(['japan-golden-gates']))).toBe('japan-mirror-dawn');
    expect(driveEvent(withMedals(['japan-golden-gates', 'japan-mirror-dawn', 'japan-plum-rain']))).toBe('japan-diamond');
    expect(driveEvent(withMedals(EVENTS.map((e) => e.id)))).toBe('japan-golden-gates'); // all done: back to the first
  });

  it('Next event walks the season and ends at the last event', () => {
    const p = withMedals(['japan-golden-gates']);
    expect(nextEvent('japan-golden-gates', p)).toBe('japan-mirror-dawn');
    expect(nextEvent('japan-diamond', p)).toBe('japan-lanterns');
    expect(nextEvent('japan-lanterns', p, true)).toBe(after('japan-lanterns')); // the next city's first event, if any
    const last = EVENTS[EVENTS.length - 1].id;
    expect(nextEvent(last, p)).toBeNull();
    expect(nextEvent(last, p, true)).toBeNull();
  });
});

describe('standings', () => {
  const cup = champ('japan-cup');
  const races = raceEvents(cup);

  it('lists the player and every rival of its races, all on zero before any race', () => {
    const table = standings(cup, defaultProgress());
    const rivals = new Set(races.flatMap((id) => EVENT_BY_ID[id].rivals));
    expect(table.map((s) => s.id).sort()).toEqual(['player', ...rivals].sort());
    expect(table.every((s) => s.points === 0)).toBe(true);
    expect(table[0].id).toBe('player'); // ties go to the player
  });

  it('adds points by finishing position across races', () => {
    const p = defaultProgress();
    p.classification[races[0]] = ['player', 'dario', 'pia', 'rook', 'celeste'];
    p.classification[races[1]] = ['dario', 'player', 'pia', 'rook', 'celeste'];
    const table = standings(cup, p);
    const me = table.find((s) => s.id === 'player')!;
    const dario = table.find((s) => s.id === 'dario')!;
    expect(me.points).toBe(25 + 18);
    expect(dario.points).toBe(18 + 25);
    expect(me.wins).toBe(1);
    // equal points and wins: the player is listed first
    expect(table[0].id).toBe('player');
    expect(championshipDecided(cup, p)).toBe(false);
  });

  it('ignores the results of solo events', () => {
    const p = defaultProgress();
    p.classification['japan-diamond'] = ['player'];
    expect(standings(cup, p).find((s) => s.id === 'player')!.points).toBe(0);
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
    expect(championshipDecided(cup, p)).toBe(true);
    expect(newTitles(p).map((c) => c.id)).toEqual(['japan-cup']);
    expect(CHAMPION_BONUS['japan-cup']).toBe(champ('japan-cup').bonus);
    expect(CHAMPION_BONUS['japan-cup']).toBeGreaterThan(0);
    p.champions.push('japan-cup');
    expect(newTitles(p)).toEqual([]);
  });

  it('a champion keeps the banner when a new race joins the championship', () => {
    const p = defaultProgress();
    // the night race joins after the title was won: it has no result yet
    for (const id of races) if (id !== 'japan-lanterns') p.classification[id] = ['player', ...EVENT_BY_ID[id].rivals];
    expect(isChampion(cup, p)).toBe(false);
    expect(showsChampion(cup, p)).toBe(false); // and this player never took the title
    p.champions.push('japan-cup');
    expect(showsChampion(cup, p)).toBe(true);
  });

  it('no title when a rival leads after the last race', () => {
    const p = defaultProgress();
    // Celeste races every round of the Kagami Cup and wins each one, the player second
    for (const id of races) p.classification[id] = ['celeste', 'player', ...EVENT_BY_ID[id].rivals.filter((r) => r !== 'celeste')];
    expect(championshipDecided(cup, p)).toBe(true);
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
    expect(Object.fromEntries(LEAD_EVENTS.map((e) => [e.id, weatherLabel(e)]))).toEqual({
      'japan-golden-gates': 'Clear', 'japan-mirror-dawn': 'Mist', 'japan-plum-rain': 'Showers', 'japan-diamond': 'Clear',
      'japan-lanterns': 'Showers',
    });
  });

  it('says "Storm" for heavy rain and "Low cloud" for a thin fog', () => {
    const e = EVENT_BY_ID['japan-golden-gates'];
    const sky = (rain: number, fog: number) => ({ ...e, sweep: { ...e.sweep, weather: [{ t: 0, wet: rain, rain, cloud: 0.8, fog }] } });
    expect(weatherLabel(sky(1, 0.1))).toBe('Storm');
    expect(weatherLabel(sky(0.5, 0))).toBe('Showers');
    expect(weatherLabel(sky(0, 0.6))).toBe('Mist');
    expect(weatherLabel(sky(0, 0.3))).toBe('Low cloud');
    expect(weatherLabel(sky(0, 0.1))).toBe('Clear');
  });

  it('every race event has rivals and every solo event none', () => {
    for (const e of EVENTS) expect(e.rivals.length > 0).toBe(isRace(e.type));
  });
});

describe('save merge', () => {
  const memory = () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    return { mem, store };
  };

  it('keeps championship results and titles from both copies', () => {
    const a = defaultSave(), b = defaultSave();
    a.progress.classification['japan-mirror-dawn'] = ['player', 'dario'];
    a.progress.champions = ['japan-cup'];
    a.progress.rev = 5;
    b.progress.classification['japan-plum-rain'] = ['dario', 'player'];
    b.progress.rev = 7;
    const m = mergeSaves(a, b).progress;
    expect(Object.keys(m.classification).sort()).toEqual(['japan-mirror-dawn', 'japan-plum-rain']);
    expect(m.champions).toEqual(['japan-cup']);
  });

  it('reads an older save without the new fields', () => {
    const old = defaultSave() as unknown as { progress: Record<string, unknown> };
    delete old.progress.classification;
    delete old.progress.champions;
    const m = mergeSaves(old as never, defaultSave()).progress;
    expect(m.classification).toEqual({});
    expect(m.champions).toEqual([]);
  });

  it('forgets the events, results, titles and ghosts of a retired season, keeping money and cars', () => {
    const { mem, store } = memory();
    // a save from before the world tour (layout 2): every event and championship since retired
    const old = defaultSave();
    old.progress.layout = 2;
    old.progress.credits = 31500;
    old.progress.ownedCars = ['puffin', 'albatross', 'gannet'];
    old.progress.currentCar = 'gannet';
    old.progress.cars = { gannet: defaultCarSetup('#2a6fdb') };
    old.progress.firstRaceDone = true;
    old.progress.events['retired-sprint'] = { medal: 3, bestMs: 99000, bestScore: 0, position: 1, plays: 4 };
    old.progress.events['retired-drift'] = { medal: 2, bestMs: Infinity, bestScore: 18000, position: 0, plays: 2 };
    old.progress.classification['retired-sprint'] = ['player', 'mags'];
    old.progress.champions = ['retired-cup'];
    mem.set('driftwing-gp:save:v1', JSON.stringify(old, (_k, v) => (v === Infinity ? 'Infinity' : v)));
    mem.set('driftwing-gp:ghost:retired-sprint@2', 'layout 2 ghost');
    mem.set('driftwing-gp:ghost:retired-sprint', 'layout 1 ghost');
    mem.set('driftwing-gp:ghost:japan-golden-gates@3', 'a ghost of today');
    const s = new SaveStore(store);
    s.load();
    const p = s.data.progress;
    expect(p.events).toEqual({});
    expect(p.classification).toEqual({});
    expect(p.champions).toEqual([]);
    expect(p.credits).toBe(31500);
    expect(p.ownedCars).toEqual(['puffin', 'albatross', 'gannet']);
    expect(p.currentCar).toBe('gannet');
    expect(p.cars.gannet.paint).toBe('#2a6fdb');
    expect(p.firstRaceDone).toBe(true);
    expect(p.layout).toBe(LAYOUT);
    expect(mem.has('driftwing-gp:ghost:retired-sprint@2')).toBe(false);
    expect(mem.has('driftwing-gp:ghost:retired-sprint')).toBe(false);
    expect(mem.get('driftwing-gp:ghost:japan-golden-gates@3')).toBe('a ghost of today');
    s.saveNow();
    const saved = JSON.parse(mem.get('driftwing-gp:save:v1')!) as SaveData;
    expect(Object.keys(saved.progress.events)).toEqual([]);
    expect(saved.progress.credits).toBe(31500);
  });

  it('drops best times and ghosts from an older track layout, keeping medals and the rest', () => {
    const { mem, store } = memory();
    const old = defaultSave() as unknown as { progress: Record<string, unknown> };
    delete old.progress.layout;
    old.progress.credits = 4200;
    old.progress.events = { 'japan-mirror-dawn': { medal: 3, bestMs: 99000, bestScore: 0, position: 1, plays: 4 } };
    mem.set('driftwing-gp:save:v1', JSON.stringify(old));
    mem.set('driftwing-gp:ghost:japan-mirror-dawn', 'old ghost');
    const s = new SaveStore(store);
    s.load();
    expect(s.data.progress.events['japan-mirror-dawn']).toEqual({ medal: 3, bestMs: Infinity, bestScore: 0, position: 1, plays: 4 });
    expect(s.data.progress.credits).toBe(4200);
    expect(s.data.progress.layout).toBe(LAYOUT);
    expect(s.loadGhost('japan-mirror-dawn')).toBe(null);
    expect(mem.has('driftwing-gp:ghost:japan-mirror-dawn')).toBe(false);
    s.saveGhost('japan-mirror-dawn', 'new ghost');
    expect(s.loadGhost('japan-mirror-dawn')).toBe('new ghost');
    // a save from this layout keeps its best time, and its ghost
    const now = defaultSave();
    now.progress.events = { 'japan-mirror-dawn': { medal: 3, bestMs: 121000, bestScore: 0, position: 1, plays: 5 } };
    mem.set('driftwing-gp:save:v1', JSON.stringify(now));
    const t = new SaveStore(store);
    t.load();
    expect(t.data.progress.events['japan-mirror-dawn'].bestMs).toBe(121000);
    expect(t.loadGhost('japan-mirror-dawn')).toBe('new ghost');
  });
});
