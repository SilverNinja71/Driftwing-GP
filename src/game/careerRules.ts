// The career's shape: one event after another, and only a win moves you on. Cars unlock as you
// win, and three losses in a row on one event offer a perfect run to watch. Pure, so it is
// unit-tested. (career.ts keeps the older medal-count rules for its own tests; the game uses these.)

import { CHAMPIONSHIPS, EVENTS, EVENT_BY_ID, isRace } from './events';
import type { EventDef, EventType } from './race';
import type { EventRecord, Progress } from '../core/save';
import { STARTER_CAR } from './gameplay';

/** Cars earned by winning career events, in career order (the starter is owned from the start). */
export const UNLOCK_ORDER = ['kittiwake', 'petrel', 'cormorant', 'shearwater', 'gannet', 'skua', 'puffin'];

/** Losses on one unwon event before the perfect run is offered. */
export const DEMO_AFTER = 3;

/** A restart or a quit after this much racing in an unwon career event counts as a loss (s). */
export const QUIT_LOSS_S = 30;

/** Every career event in order: the championships' events, each once, that exist. */
export function careerEvents(): EventDef[] {
  const seen = new Set<string>();
  const out: EventDef[] = [];
  for (const c of CHAMPIONSHIPS) {
    for (const id of c.events) {
      const def = EVENT_BY_ID[id];
      if (!def || seen.has(id)) continue;
      seen.add(id);
      out.push(def);
    }
  }
  return out;
}

/** The career's races (sprints and circuits), in order. */
export function careerRaces(): EventDef[] {
  return careerEvents().filter((e) => isRace(e.type));
}

/** Which career race this is (0 = the first), or -1. */
export function careerRaceIndex(id: string): number {
  return careerRaces().findIndex((e) => e.id === id);
}

export function isCareerEvent(id: string): boolean {
  return careerEvents().some((e) => e.id === id);
}

/** A win: first place in a race, the sun beaten in a sunset run, Gold in a drift or time attack. */
export function isWin(type: EventType, rec: EventRecord | undefined): boolean {
  if (!rec) return false;
  if (type === 'sprint' || type === 'circuit') return rec.position === 1;
  if (type === 'sunset') return rec.medal >= 1;
  return rec.medal >= 3;
}

export function wonEvent(id: string, p: Progress): boolean {
  const def = EVENT_BY_ID[id];
  return !!def && isWin(def.type, p.events[id]);
}

/** Open: the first career event, or the one before it won (everything, with unlockAll). */
export function careerOpen(id: string, p: Progress, all = false): boolean {
  const evs = careerEvents();
  const i = evs.findIndex((e) => e.id === id);
  if (i < 0) return false;
  return all || i === 0 || wonEvent(evs[i - 1].id, p);
}

/** The Drive button's event: the first open career event not yet won. */
export function careerDrive(p: Progress, all = false): string {
  const evs = careerEvents();
  const e = evs.find((x) => careerOpen(x.id, p, all) && !wonEvent(x.id, p));
  return e?.id ?? evs[0]?.id ?? EVENTS[0].id;
}

/** The career event after this one if it's open (so after a win), else null. */
export function careerNext(id: string, p: Progress, all = false): string | null {
  const evs = careerEvents();
  const i = evs.findIndex((e) => e.id === id);
  if (i < 0 || i + 1 >= evs.length) return null;
  const next = evs[i + 1].id;
  return careerOpen(next, p, all) ? next : null;
}

/** What a locked career event asks for: "Win Golden Gates to unlock". */
export function careerLockNote(id: string, p: Progress): string {
  const evs = careerEvents();
  const i = evs.findIndex((e) => e.id === id);
  if (i <= 0 || careerOpen(id, p)) return '';
  return `Win ${evs[i - 1].name} to unlock`;
}

/** Career events won. */
export function careerWins(p: Progress): number {
  return careerEvents().filter((e) => wonEvent(e.id, p)).length;
}

/** Cars won so far: UNLOCK_ORDER[k] for each won career event k. */
export function carsEarned(p: Progress): string[] {
  const out: string[] = [];
  careerEvents().forEach((e, k) => {
    if (k < UNLOCK_ORDER.length && wonEvent(e.id, p)) out.push(UNLOCK_ORDER[k]);
  });
  return out;
}

/** The career event whose win unlocks a car, or null for the starter (and cars no event gives). */
export function unlockEventFor(carId: string): EventDef | null {
  const k = UNLOCK_ORDER.indexOf(carId);
  if (carId === STARTER_CAR || k < 0) return null;
  return careerEvents()[k] ?? null;
}

/** The save's cars plus every car earned. Returns the cars that are new. */
export function grantEarnedCars(p: Progress): string[] {
  const fresh = carsEarned(p).filter((id) => !p.ownedCars.includes(id));
  if (fresh.length) p.ownedCars = [...p.ownedCars, ...fresh];
  return fresh;
}

/** Count a loss on an unwon career event (a finish that wasn't a win, or a late restart). */
export function addLoss(id: string, p: Progress) {
  if (!isCareerEvent(id) || wonEvent(id, p)) return;
  const rec = p.events[id] ?? { medal: 0, bestMs: Infinity, bestScore: 0, position: 0, plays: 0 };
  rec.losses = (rec.losses ?? 0) + 1;
  p.events[id] = rec;
}

/** Whether the AI can show a perfect run of this event type (not drift: the AI can't score one). */
export function demoType(type: EventType): boolean {
  return type !== 'drift';
}

/** After three losses on an unwon career event, offer the perfect run. */
export function demoOffered(id: string, p: Progress): boolean {
  const def = EVENT_BY_ID[id];
  if (!def || !demoType(def.type) || !isCareerEvent(id) || wonEvent(id, p)) return false;
  return (p.events[id]?.losses ?? 0) >= DEMO_AFTER;
}
