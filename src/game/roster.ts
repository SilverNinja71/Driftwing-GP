// The people of Driftwing GP: your crew chief and the rivals of the world tour.
// All original characters.

import type { AIStyle } from './ai';
import { CARS, CAR_BY_ID } from '../car/carDefs';

export interface Rival {
  id: string;
  name: string;
  short: string;
  colour: string;
  car: string;
  style: AIStyle;
  bio: string;
  /** has recorded radio lines */
  voiced: boolean;
}

export const CREW_CHIEF = { id: 'tess', name: 'Tess Marlow', role: 'Crew chief' };

export const RIVALS: Rival[] = [
  {
    id: 'mags', name: 'Marisol "Mags" Ferro', short: 'Mags', colour: '#1d5fd1', car: 'albatross', voiced: true,
    bio: 'Three-time world tour champion. Clean lines, no mercy, never misses a braking point.',
    style: { id: 'mags', name: 'Mags', skill: 0.9, aggression: 0.45, line: 0.97, consistency: 0.95, drift: 0.25 },
  },
  {
    id: 'nyx', name: 'Nyx Calder', short: 'Nyx', colour: '#7a3cc2', car: 'gannet', voiced: true,
    bio: 'Only races after sundown if she can help it. Late on the brakes, later on apologies.',
    style: { id: 'nyx', name: 'Nyx', skill: 0.86, aggression: 0.85, line: 0.82, consistency: 0.82, drift: 0.5 },
  },
  {
    id: 'dario', name: 'Dario Venn', short: 'Dario', colour: '#e8a020', car: 'cormorant', voiced: true,
    bio: 'A showman from a Mediterranean harbour town who would rather slide past you than overtake you.',
    style: { id: 'dario', name: 'Dario', skill: 0.8, aggression: 0.6, line: 0.76, consistency: 0.78, drift: 0.95 },
  },
  {
    id: 'celeste', name: 'Celeste Arden', short: 'Celeste', colour: '#33a6d6', car: 'shearwater', voiced: true,
    bio: 'A rookie test pilot who learned to drive on airfields. Calm voice, fast hands.',
    style: { id: 'celeste', name: 'Celeste', skill: 0.88, aggression: 0.5, line: 0.92, consistency: 0.9, drift: 0.35 },
  },
  {
    id: 'rook', name: 'Hollis Rook', short: 'Rook', colour: '#9aa3ad', car: 'cormorant', voiced: false,
    bio: 'Drives like the road owes him something.',
    style: { id: 'rook', name: 'Rook', skill: 0.78, aggression: 0.9, line: 0.72, consistency: 0.8, drift: 0.6 },
  },
  {
    id: 'pia', name: 'Pia Okafor', short: 'Pia', colour: '#1f6b52', car: 'puffin', voiced: false,
    bio: 'Rally kid with a hatchback older than she is.',
    style: { id: 'pia', name: 'Pia', skill: 0.76, aggression: 0.55, line: 0.8, consistency: 0.78, drift: 0.85 },
  },
];

export const RIVAL_BY_ID: Record<string, Rival> = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

/** Cars each rival would rather drive, best first, when an event rules out their own
 *  or the grid runs in another class. */
const GARAGE: Record<string, string[]> = {
  mags: ['albatross', 'petrel', 'gannet', 'skua', 'shearwater', 'puffin'],
  nyx: ['gannet', 'petrel', 'albatross', 'skua', 'cormorant', 'kittiwake'],
  dario: ['cormorant', 'skua', 'albatross', 'gannet', 'kittiwake', 'puffin'],
  celeste: ['shearwater', 'petrel', 'gannet', 'albatross', 'kittiwake', 'puffin'],
  rook: ['cormorant', 'skua', 'albatross', 'gannet', 'puffin'],
  pia: ['puffin', 'kittiwake', 'shearwater', 'skua', 'gannet', 'albatross'],
};

const CLASS_ORDER = ['A', 'B', 'C', 'D'];

/**
 * A rival's car for an event. The grid races in one class: the player's (`cls`) when the
 * event allows it, so nobody brings a hypercar to a hatchback fight. Each rival takes their
 * own car if it is in that class, else their favourite that is, else any car that is.
 * Without a class to match, their own car if the event allows it, else their next choice.
 */
export function rivalCar(r: Rival, classes: string[], cls?: string): string {
  const allowed = (id: string) => !!CAR_BY_ID[id] && classes.includes(CAR_BY_ID[id].cls);
  const prefs = [r.car, ...(GARAGE[r.id] ?? [])];
  if (cls && classes.includes(cls)) {
    const inClass = (id: string) => !!CAR_BY_ID[id] && CAR_BY_ID[id].cls === cls;
    const pick = prefs.find(inClass) ?? CARS.find((c) => c.cls === cls)?.id;
    if (pick) return pick;
  }
  return prefs.find(allowed) ?? CARS.filter((c) => classes.includes(c.cls)).sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls))[0]?.id ?? r.car;
}

/**
 * The player's car for an event: the current car if the event allows it, else the fastest
 * owned car that's allowed, else a loan of the quickest allowed car (so every event can run).
 */
export function playerCar(owned: string[], current: string, classes: string[]): { id: string; loan: boolean } {
  const ok = (id: string) => !!CAR_BY_ID[id] && classes.includes(CAR_BY_ID[id].cls);
  if (owned.includes(current) && ok(current)) return { id: current, loan: false };
  const rank = (id: string) => CLASS_ORDER.indexOf(CAR_BY_ID[id].cls);
  const mine = owned.filter(ok).sort((a, b) => rank(a) - rank(b));
  if (mine.length) return { id: mine[0], loan: false };
  const any = CARS.filter((c) => classes.includes(c.cls)).sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls));
  return { id: any[0]?.id ?? current, loan: true };
}

/** Championship points by finishing position. */
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

/** The field a race fills to five: the event's own rivals, then the rest of the grid in this order. */
const FIELD = ['mags', 'nyx', 'dario', 'celeste', 'rook', 'pia'];

/** The five rivals of a race (solo events have none). */
export function rivalsFor(def: { type: string; rivals: string[] }): string[] {
  if (def.type !== 'sprint' && def.type !== 'circuit') return [];
  const out = def.rivals.filter((id, i) => RIVAL_BY_ID[id] && def.rivals.indexOf(id) === i);
  for (const id of FIELD) if (out.length < 5 && !out.includes(id)) out.push(id);
  return out.slice(0, 5);
}
