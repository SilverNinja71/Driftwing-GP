// The career's shape: one event after another, and only a win moves you on. Cars unlock as you
// win, and three losses on one event offer a perfect run to watch (or, for a drift, which the AI
// can't show, the next event anyway). Pure, so it is unit-tested. (career.ts keeps the older
// medal-count rules for its own tests; the game uses these.)

import { CHAMPIONSHIPS, EVENTS, EVENT_BY_ID, isRace } from './events';
import type { EventDef, EventType } from './race';
import type { EventRecord, Progress } from '../core/save';
import { STARTER_CAR } from './gameplay';
import { CAR_BY_ID } from '../car/carDefs';
import { fmtDelta, fmtPoints, fmtTime } from '../ui/dom';

/** The cars career wins give, up through the classes (the starter is owned from the start).
 *  unlockPlan() decides which win gives which. */
export const UNLOCK_ORDER = ['puffin', 'kittiwake', 'cormorant', 'shearwater', 'gannet', 'skua', 'frigate', 'petrel'];

/** Losses on one unwon event before the perfect run is offered. */
export const DEMO_AFTER = 3;

/** A restart or a quit after this much racing in an unwon career event counts as a loss (s). */
export const QUIT_LOSS_S = 30;

/** The boost bar the first career race starts with, so the green light's hint can show a boost. */
export const FIRST_RACE_BAR = 0.6;

/** The bar a race starts with (the whole field: Race hands the player's to every rival at the
 *  green): the first career race's, else empty. */
export function startingBar(careerIndex: number): number {
  return careerIndex === 0 ? FIRST_RACE_BAR : 0;
}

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

/** Passed: opened the next event without winning this one (it can still be won later). */
export function passedEvent(id: string, p: Progress): boolean {
  return !!p.events[id]?.passed && !wonEvent(id, p);
}

/** Open: the first career event, or the one before it won or passed (everything, with unlockAll). */
export function careerOpen(id: string, p: Progress, all = false): boolean {
  const evs = careerEvents();
  const i = evs.findIndex((e) => e.id === id);
  if (i < 0) return false;
  return all || i === 0 || wonEvent(evs[i - 1].id, p) || !!p.events[evs[i - 1].id]?.passed;
}

/** The Drive button's event: the first open career event not yet won or passed (else the first
 *  passed one still to win). */
export function careerDrive(p: Progress, all = false): string {
  const evs = careerEvents();
  const open = evs.filter((x) => careerOpen(x.id, p, all) && !wonEvent(x.id, p));
  const e = open.find((x) => !passedEvent(x.id, p)) ?? open[0];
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

/** Which career wins give a car, and which car. The cars are spread evenly over the career, from
 *  the first win to the one before the last event (with fewer events than cars, some wins give
 *  two), and each win gives the first car in UNLOCK_ORDER that the events after it allow soonest,
 *  so a new car can race straight away. */
export function unlockPlan(): { event: string; car: string }[] {
  const evs = careerEvents(), cars = UNLOCK_ORDER.filter((id) => CAR_BY_ID[id] && id !== STARTER_CAR);
  const n = evs.length, m = cars.length;
  if (!n || !m) return [];
  const slot = (j: number) => (n > m ? Math.round((j * (n - 2)) / Math.max(1, m - 1)) : Math.floor((j * n) / m));
  const left = [...cars];
  return cars.map((_, j) => {
    const k = slot(j);
    const soonest = (id: string) => {
      const i = evs.findIndex((e, x) => x > k && e.classes.includes(CAR_BY_ID[id].cls));
      return i < 0 ? Infinity : i;
    };
    const car = left.reduce((best, id) => (soonest(id) < soonest(best) ? id : best), left[0]);
    left.splice(left.indexOf(car), 1);
    return { event: evs[k].id, car };
  });
}

/** Cars won so far, in the order they were given. */
export function carsEarned(p: Progress): string[] {
  return unlockPlan().filter((u) => wonEvent(u.event, p)).map((u) => u.car);
}

/** The career event whose win unlocks a car, or null for the starter (and cars no event gives). */
export function unlockEventFor(carId: string): EventDef | null {
  const u = unlockPlan().find((x) => x.car === carId);
  return u ? EVENT_BY_ID[u.event] ?? null : null;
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

/** A drift has no perfect run to watch, so after three losses the next event can be opened anyway
 *  (only while there is a next event and it isn't open yet). */
export function skipOffered(id: string, p: Progress, all = false): boolean {
  const def = EVENT_BY_ID[id];
  if (!def || demoType(def.type) || !isCareerEvent(id) || wonEvent(id, p) || p.events[id]?.passed) return false;
  if ((p.events[id]?.losses ?? 0) < DEMO_AFTER) return false;
  const evs = careerEvents();
  const i = evs.findIndex((e) => e.id === id);
  return i + 1 < evs.length && !careerOpen(evs[i + 1].id, p, all);
}

/** Open the next event without winning this one. The event stays unwon: no win, no car, and it
 *  can be raced and won later. False when it isn't offered. */
export function passEvent(id: string, p: Progress, all = false): boolean {
  if (!skipOffered(id, p, all)) return false;
  p.events[id] = { ...p.events[id], passed: true };
  return true;
}

/** What the player did, for the results' verdict. */
export interface Outcome {
  type: EventType;
  /** the event's medal targets, bronze to zenith: times (ms), or points for a drift */
  targets: number[];
  position: number;
  medal: number;
  finishMs: number;
  score: number;
  /** a sunset run that the sun beat */
  sunsetHit: boolean;
  /** metres to the line when the run ended */
  toGo: number;
  /** a career event not won before this run: only a win moves on */
  career: boolean;
  /** lost DEMO_AFTER times or more with the rivals not on Relaxed: the results say where that is */
  stuck?: boolean;
}

/** Where to ease the rivals off, for a player stuck on a race. */
export const RELAX_HINT = 'Too quick? Settings → Driving → Rivals: Relaxed';

export interface Verdict {
  won: boolean;
  /** the results' headline */
  title: string;
  /** after a loss: what a win needs and how far off it was ('' after a win) */
  need: string;
}

/** The results' headline and what a win needs: "Gold needed" with "Gold 1:44.00 · you +10.45 s". */
export function verdict(o: Outcome): Verdict {
  const won = isWin(o.type, { medal: o.medal, position: o.position, bestMs: o.finishMs, bestScore: o.score, plays: 1 });
  if (won) return { won, title: 'Victory', need: '' };
  const gold = o.targets[2];
  // a solo run short of Gold: "Gold needed" while it holds the career up, else the medal it earned
  const short = o.career ? 'Gold needed' : ['No medal', 'Bronze', 'Silver'][o.medal] ?? 'Finished';
  switch (o.type) {
    case 'sprint':
    case 'circuit':
      return { won, title: `P${o.position}`, need: o.career ? `Only a win opens the next event${o.stuck ? `\n${RELAX_HINT}` : ''}` : '' };
    case 'sunset':
      return o.sunsetHit
        ? { won, title: 'The sun has set', need: `${fmtPoints(o.toGo)} m short of the line at sunset` }
        : { won, title: 'Beat the sun', need: `Sunset ${fmtTime(o.targets[0])} · you ${fmtDelta(o.finishMs - o.targets[0])} s` };
    case 'drift':
      return { won, title: short, need: `Gold ${fmtPoints(gold)} · you ${fmtPoints(o.score)}` };
    default:
      return { won, title: short, need: `Gold ${fmtTime(gold)} · you ${fmtDelta(o.finishMs - gold)} s` };
  }
}

/** The crew chief's line at the finish (not a time trial's): a win, a podium, or "only the win
 *  moves us on" while the event holds the career up. opened: this win opened the next event. */
export function finishRadio(o: Outcome, opened: boolean): string {
  if (verdict(o).won) return o.career && opened ? 'careerWin' : 'win';
  if (isRace(o.type) && o.position <= 3) return 'podium';
  return o.career ? 'careerRetry' : 'finish';
}

/** The hour the sun sets: render/tod.ts's sun rises at 6.2 h and is up for 12.9 h. */
export const SUNSET_HOUR = 19.1;

/** Whether the finish line may say "P1 at sunset" (the radio's 'sunset' scope): a race that ends
 *  within a quarter hour of sunset, with the sun within about 3 degrees of the horizon. Never a
 *  solo run: there's no P1 in one. */
export function sunsetFinish(type: EventType, hour: number): boolean {
  return isRace(type) && Math.abs(hour - SUNSET_HOUR) <= 0.25;
}
