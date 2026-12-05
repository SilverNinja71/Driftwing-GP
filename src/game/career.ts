// Career rules: which championships are open, which event comes next, the championship
// tables, upgrade prices and the numbers the garage shows. Pure, so it is unit-tested.

import { EVENTS, EVENT_BY_ID, CHAMPIONSHIPS, CHAMPIONSHIP_OF, isRace, type Championship } from './events';
import { POINTS } from './roster';
import type { EventDef } from './race';
import type { CarSetup, Progress } from '../core/save';
import type { CarClass, CarDef } from '../car/carDefs';

/** Events with at least a bronze medal. */
export function medalCount(p: Progress): number {
  let n = 0;
  for (const e of EVENTS) if ((p.events[e.id]?.medal ?? 0) >= 1) n++;
  return n;
}

/** Events retired in the Halvard Pass update and the events that took their slots. A medal on the
 *  old event still opens championships until its replacement has one (never counted twice). */
export const RETIRED_EVENTS: Record<string, string> = {
  'lighthouse-trial': 'halvard-hillclimb',
  'cape-wind-drift': 'tarnside-drift',
  'first-light': 'halvard-first-light',
};

/** Medals that open championships: today's, plus each retired event's whose replacement has none. */
export function unlockMedals(p: Progress): number {
  let n = medalCount(p);
  for (const [old, now] of Object.entries(RETIRED_EVENTS)) {
    if ((p.events[old]?.medal ?? 0) >= 1 && (p.events[now]?.medal ?? 0) < 1) n++;
  }
  return n;
}

export function championshipOpen(c: Championship, p: Progress, all = false) {
  return all || unlockMedals(p) >= c.unlock;
}

/** What a locked championship asks for, counted the way championshipOpen counts. */
export function lockNote(c: Championship, p: Progress): string {
  const n = unlockMedals(p), old = n - medalCount(p);
  return `${c.unlock} medals to enter (you have ${n}${old ? `, ${old} from retired events` : ''})`;
}

export function eventOpen(id: string, p: Progress, all = false) {
  const c = CHAMPIONSHIP_OF[id];
  return !!c && championshipOpen(c, p, all);
}

/** The event the Drive button starts: the first open event without a medal, else the first. */
export function driveEvent(p: Progress, all = false): string {
  const e = EVENTS.find((x) => eventOpen(x.id, p, all) && (p.events[x.id]?.medal ?? 0) < 1);
  return e?.id ?? EVENTS[0].id;
}

/** The next open event after this one in season order, or null at the end of what's open. */
export function nextEvent(id: string, p: Progress, all = false): string | null {
  const i = EVENTS.findIndex((e) => e.id === id);
  for (let k = i + 1; k < EVENTS.length; k++) if (eventOpen(EVENTS[k].id, p, all)) return EVENTS[k].id;
  return null;
}

/** The races of a championship (the events that score points). */
export function raceEvents(c: Championship): string[] {
  return c.events.filter((id) => EVENT_BY_ID[id] && isRace(EVENT_BY_ID[id].type));
}

export interface Standing { id: string; points: number; wins: number; races: number }

/** A championship table from the stored results of its races. The player's id is 'player'. */
export function standings(c: Championship, p: Progress): Standing[] {
  const table = new Map<string, Standing>();
  const row = (id: string) => {
    let s = table.get(id);
    if (!s) table.set(id, (s = { id, points: 0, wins: 0, races: 0 }));
    return s;
  };
  row('player');
  for (const id of raceEvents(c)) {
    for (const r of EVENT_BY_ID[id].rivals) row(r);
    (p.classification[id] ?? []).forEach((who, k) => {
      const s = row(who);
      s.points += POINTS[k] ?? 0;
      s.races++;
      if (k === 0) s.wins++;
    });
  }
  // ties go to more wins, then to the player
  return [...table.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || Number(b.id === 'player') - Number(a.id === 'player'));
}

/** Every race of the championship has a result. */
export function championshipDecided(c: Championship, p: Progress) {
  const races = raceEvents(c);
  return races.length > 1 && races.every((id) => !!p.classification[id]);
}

export function isChampion(c: Championship, p: Progress) {
  return championshipDecided(c, p) && standings(c, p)[0]?.id === 'player';
}

/** A championship won stays won: its banner survives a race added to it later. */
export function showsChampion(c: Championship, p: Progress): boolean {
  return isChampion(c, p) || p.champions.includes(c.id);
}

/** Paid once, the first time the player tops a decided championship. */
export const CHAMPION_BONUS: Record<string, number> = { 'coast-cup': 8000, 'solmara-series': 15000, 'grand-prix': 30000 };

/** A race's result replaces the stored one only when the player finished as high or higher. */
export function keepClassification(stored: string[] | undefined, order: string[]) {
  if (!stored || !stored.includes('player')) return true;
  return order.indexOf('player') <= stored.indexOf('player');
}

/** Championships this result has just won (not paid before). */
export function newTitles(p: Progress): Championship[] {
  return CHAMPIONSHIPS.filter((c) => CHAMPION_BONUS[c.id] && !p.champions.includes(c.id) && isChampion(c, p));
}

// ---------- garage ----------

export type UpgradeKind = 'engine' | 'tyres' | 'suspension' | 'weight';

export const UPGRADES: { id: UpgradeKind; name: string; effect: string }[] = [
  { id: 'engine', name: 'Engine', effect: '+7.5% power a level' },
  { id: 'tyres', name: 'Tyres', effect: '+3% grip a level' },
  { id: 'suspension', name: 'Suspension', effect: 'Sharper turn-in a level' },
  { id: 'weight', name: 'Weight', effect: '−3.5% weight a level' },
];

export const MAX_UPGRADE = 3;

const UPGRADE_BASE: Record<CarClass, number> = { D: 1500, C: 2500, B: 4000, A: 6000, X: 2000 };

/** Price of buying `level` (1 to 3) of an upgrade for a car of this class. */
export function upgradePrice(cls: CarClass, level: number) {
  return UPGRADE_BASE[cls] * level;
}

export interface CarStats {
  /** 0..1 bars */
  speed: number; grip: number; braking: number; drift: number;
  powerKW: number; massKg: number; topKmh: number;
}

/** What the garage shows for a car with its upgrades, mirroring Vehicle.applySetup. */
export function carStats(def: CarDef, setup?: CarSetup): CarStats {
  const p = def.physics;
  const up = setup?.upgrades ?? { engine: 0, tyres: 0, suspension: 0, weight: 0 };
  const massKg = p.mass * (1 - 0.035 * up.weight);
  const powerKW = p.powerKW * (1 + 0.075 * up.engine);
  const grip = p.grip * (1 + 0.03 * up.tyres);
  const unit = (v: number, lo: number, hi: number) => Math.min(1, Math.max(0.04, (v - lo) / (hi - lo)));
  return {
    speed: unit(powerKW / massKg, 0.1, 0.55),
    grip: unit(grip + 0.02 * up.suspension, 0.9, 1.3),
    braking: unit(p.brake, 9, 14),
    drift: unit(p.driftiness, 0.3, 1),
    powerKW,
    massKg,
    // drag is set so that power = drag * v^3 at top speed
    topKmh: Math.cbrt((powerKW * 1000) / p.drag) * 3.6,
  };
}

// ---------- event facts for the menus ----------

/** 17.6 → "17:36". */
export function clockLabel(hour: number) {
  const mins = Math.round((((hour % 24) + 24) % 24) * 60) % (24 * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

export function weatherLabel(def: EventDef): string {
  const keys = def.sweep.weather ?? [];
  const rain = Math.max(0, ...keys.map((k) => k.rain));
  const fog = Math.max(0, ...keys.map((k) => k.fog));
  if (rain >= 0.95) return 'Storm';
  if (rain >= 0.4) return 'Showers';
  if (fog >= 0.5) return 'Mist';
  if (fog >= 0.2) return 'Low cloud';
  return 'Clear';
}
