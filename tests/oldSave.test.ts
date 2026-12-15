import { describe, it, expect } from 'vitest';
import { defaultSave, defaultCarSetup, SaveStore, LAYOUT, type SaveData } from '../src/core/save';
import { registerTimeTrials, ttId, isTimeTrial, ttEvent } from '../src/game/timeTrial';
import {
  careerDrive, careerEvents, careerOpen, careerRaces, carsEarned, demoOffered, grantEarnedCars, unlockPlan,
} from '../src/game/careerRules';
import { EVENT_BY_ID, FIRST_EVENT } from '../src/cities';
import { ROUTES } from '../src/world/routes';
import { DEFAULT_KEYS, KEY_SLOTS } from '../src/core/input';

// A save from before the world tour (route layout 2), written by the game as it was with the
// gameplay packages on the old season: its events and time trials are gone, and it bought cars
// and upgrades. It must load without a crash into the world tour's career, keeping its cars and
// paint, and a time trial's record on a live route must survive a reload (the time trials are
// registered before the save loads, as main.ts does).

const memory = () => {
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  return { mem, store };
};
const KEY = 'driftwing-gp:save:v1';
const write = (s: unknown) => JSON.stringify(s, (_k, v) => (v === Infinity ? 'Infinity' : v));

/** The old season's save: retired events with the career's new fields, retired time trials, money,
 *  bought cars with upgrades, and settings from before steering sensitivity. */
function oldSave() {
  const old = defaultSave() as unknown as { settings: Record<string, unknown>; progress: SaveData['progress'] };
  old.progress.layout = 2;
  old.progress.credits = 48250;
  old.progress.ownedCars = ['albatross', 'puffin', 'skua'];
  old.progress.currentCar = 'skua';
  old.progress.cars = { skua: { ...defaultCarSetup('#2a6fdb'), upgrades: { engine: 3, tyres: 2, suspension: 1, weight: 3 } } };
  old.progress.events = {
    'retired-sprint': { medal: 3, bestMs: 99000, bestScore: 0, position: 1, plays: 6, losses: 2 },
    'retired-race': { medal: 0, bestMs: Infinity, bestScore: 0, position: 4, plays: 3, losses: 3 },
    'retired-drift': { medal: 1, bestMs: Infinity, bestScore: 12000, position: 0, plays: 4, losses: 3, passed: true },
    'retired-route-tt': { medal: 2, bestMs: 107500, bestScore: 0, position: 0, plays: 2 },
  };
  old.progress.classification = { 'retired-race': ['mags', 'nyx', 'dario', 'player'] };
  old.progress.champions = ['retired-cup'];
  old.progress.tips = { boost1: true, ramp1: true };
  old.progress.firstRaceDone = true;
  delete old.settings.steerSensitivity;
  delete old.settings.padSteerSensitivity;
  return old;
}

describe('a save from before the world tour', () => {
  registerTimeTrials();

  it('loads into the world tour\'s career without a crash, keeping cars and paint', () => {
    const { mem, store } = memory();
    mem.set(KEY, write(oldSave()));
    mem.set('driftwing-gp:ghost:retired-route-tt@2', 'an old time trial ghost');
    const s = new SaveStore(store);
    expect(() => s.load()).not.toThrow();
    const p = s.data.progress;
    // nothing from the old season counts
    expect(p.events).toEqual({});
    expect(p.classification).toEqual({});
    expect(p.champions).toEqual([]);
    expect(mem.has('driftwing-gp:ghost:retired-route-tt@2')).toBe(false);
    // cars, paint and the rest are kept, with the settings added since
    expect(p.ownedCars).toEqual(['albatross', 'puffin', 'skua']);
    expect(p.currentCar).toBe('skua');
    expect(p.cars.skua.paint).toBe('#2a6fdb');
    expect(p.tips.boost1).toBe(true);
    expect(p.layout).toBe(LAYOUT);
    expect(s.data.settings.steerSensitivity).toBe(1);
    expect(s.data.settings.padSteerSensitivity).toBe(1);
    // the career starts again at the tour's first event: only it is open, no car is earned yet,
    // and no perfect run is offered
    expect(careerEvents()[0].id).toBe(FIRST_EVENT);
    expect(careerRaces()[0].id).toBe(FIRST_EVENT);
    expect(careerDrive(p)).toBe(FIRST_EVENT);
    expect(careerEvents().filter((e) => careerOpen(e.id, p)).map((e) => e.id)).toEqual([FIRST_EVENT]);
    expect(carsEarned(p)).toEqual([]);
    expect(grantEarnedCars(p)).toEqual([]);
    for (const e of careerEvents()) expect(demoOffered(e.id, p), e.id).toBe(false);
    // every car a win gives is a real car, given by a live career event
    for (const u of unlockPlan()) expect(EVENT_BY_ID[u.event], u.event).toBeDefined();
    // saving writes none of it back
    s.saveNow();
    const saved = JSON.parse(mem.get(KEY)!) as SaveData;
    expect(Object.keys(saved.progress.events)).toEqual([]);
    expect(saved.progress.ownedCars).toEqual(['albatross', 'puffin', 'skua']);
  });

  it('a live route\'s time trial keeps its record and ghost across a reload', () => {
    const route = EVENT_BY_ID[FIRST_EVENT].route;
    expect(ROUTES[route]).toBeDefined();
    const id = ttId(route);
    expect(isTimeTrial(id)).toBe(true);
    expect(ttEvent(route)?.route).toBe(route);
    const { mem, store } = memory();
    const now = defaultSave();
    now.progress.events[id] = { medal: 3, bestMs: 61250, bestScore: 0, position: 0, plays: 3 };
    now.progress.events[FIRST_EVENT] = { medal: 0, bestMs: Infinity, bestScore: 0, position: 2, plays: 2, losses: 2 };
    mem.set(KEY, write(now));
    const s = new SaveStore(store);
    s.load();
    s.saveGhost(id, 'my best run');
    expect(s.data.progress.events[id]).toEqual({ medal: 3, bestMs: 61250, bestScore: 0, position: 0, plays: 3 });
    expect(s.data.progress.events[FIRST_EVENT].losses).toBe(2);
    const t = new SaveStore(store);
    t.load();
    expect(t.data.progress.events[id].bestMs).toBe(61250);
    expect(t.loadGhost(id)).toBe('my best run');
  });
});

// Saves from before the merge had a 'wing' action beside nitro (the owner's version: nitro N,
// wing Left Shift and E) or instead of it (the gameplay branch: wing Left Shift and E). Both fold
// into the one nitro action, keeping only the two keys Settings → Controls can show and clear.
describe('a save with the old wing key', () => {
  const ownerKeys = () => {
    const keys: Record<string, string[]> = structuredClone(DEFAULT_KEYS);
    keys.nitro = ['KeyN'];
    keys.wing = ['ShiftLeft', 'KeyE'];
    return keys;
  };
  const gameplayKeys = () => {
    const keys: Record<string, string[]> = structuredClone(DEFAULT_KEYS);
    delete keys.nitro;
    keys.wing = ['ShiftLeft', 'KeyE'];
    return keys;
  };
  const saveWith = (keys: Record<string, string[]>) => {
    const old = defaultSave() as unknown as { settings: Record<string, unknown> };
    old.settings.keys = keys;
    return old;
  };

  it.each([['the owner\'s version', ownerKeys], ['the gameplay branch', gameplayKeys]])('from %s loads as nitro N and Left Shift, with no wing', (_name, keys) => {
    const { mem, store } = memory();
    mem.set(KEY, write(saveWith(keys())));
    const s = new SaveStore(store);
    s.load();
    const k = s.data.settings.keys as Record<string, string[]>;
    expect(k.nitro).toEqual(['KeyN', 'ShiftLeft']);
    expect('wing' in k).toBe(false);
    // every action fits the slots Settings shows, so no key fires that can't be seen there
    for (const [a, codes] of Object.entries(k)) expect(codes.length, a).toBeLessThanOrEqual(KEY_SLOTS);
    // a backup from such a version imports the same way
    const t = new SaveStore(memory().store);
    t.load();
    expect(t.importJson(write(saveWith(keys())))).toBe(true);
    expect(t.data.settings.keys.nitro).toEqual(['KeyN', 'ShiftLeft']);
    expect('wing' in t.data.settings.keys).toBe(false);
  });

  it('keeps a rebound nitro key first, and a wing key another action uses stays with it', () => {
    const keys = ownerKeys();
    keys.nitro = ['KeyM'];
    keys.wing = ['KeyC', 'KeyE'];
    const { mem, store } = memory();
    mem.set(KEY, write(saveWith(keys)));
    const s = new SaveStore(store);
    s.load();
    expect(s.data.settings.keys.nitro).toEqual(['KeyM', 'KeyE']);
    expect(s.data.settings.keys.camera).toEqual(['KeyC']);
  });
});
