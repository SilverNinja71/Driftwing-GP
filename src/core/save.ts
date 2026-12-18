// Local save. Rules from the last prototype: always load before the first write,
// and merge with what is stored (faster times and better medals win, newer settings win),
// so opening the game fresh can never overwrite real progress.

import { DEFAULT_KEYS, type Action } from './input';
import { EVENT_BY_ID, CHAMPIONSHIPS } from '../cities';
import { cleanAdapt } from '../game/aiAdapt';

export type QualityName = 'low' | 'medium' | 'high' | 'ultra';

export interface Settings {
  quality: 'auto' | QualityName;
  autoPreset: QualityName | null;
  dynamicResolution: boolean;
  master: number;
  music: number;
  sfx: number;
  voice: number;
  steerSensitivity: number;
  /** the gamepad stick's steering sensitivity (steerSensitivity is the keyboard's) */
  padSteerSensitivity: number;
  tcs: boolean;
  stability: boolean;
  difficulty: 'easy' | 'normal' | 'hard';
  camera: number;
  units: 'kmh' | 'mph';
  keys: Record<Action, string[]>;
  subtitles: boolean;
  motionBlur: boolean;
  cameraShake: number;
  /** a frame rate readout at the top of the window */
  showFps: boolean;
  /** every championship open from the start (for a quick look at the whole season) */
  unlockAll: boolean;
  updatedAt: number;
}

export interface CarSetup {
  upgrades: { engine: number; tyres: number; suspension: number; weight: number };
  tune: { pressure: number; bias: number; diff: number };
  paint: string;
  accent: string;
  finish: 'gloss' | 'metallic' | 'matte' | 'pearl';
  wheels: number;
  decal: number;
}

export interface EventRecord {
  medal: number; // 0 none, 1 bronze, 2 silver, 3 gold, 4 zenith
  bestMs: number; // Infinity if none
  bestScore: number;
  position: number; // best finishing position (0 = none)
  plays: number;
  /** career events: finishes (and late restarts or quits) that weren't a win, counted until it is won */
  losses?: number;
  /** career events: the player opened the next event without winning this one (offered after losses) */
  passed?: boolean;
}

/** Bumped whenever a route changes shape: best times and ghosts set on an older layout no longer
 *  count (medals and cars are kept). 3: the world tour; the old coast routes retired. */
export const LAYOUT = 3;

export interface Progress {
  playerName: string;
  ownedCars: string[];
  currentCar: string;
  cars: Record<string, CarSetup>;
  events: Record<string, EventRecord>;
  /** race events: driver ids in finishing order, from the player's best finish there */
  classification: Record<string, string[]>;
  /** championships won */
  champions: string[];
  firstRaceDone: boolean;
  tips: Record<string, boolean>;
  rev: number;
  /** the route layout its best times belong to (see LAYOUT) */
  layout: number;
  /** the rivals' pace factor, learned from how the player's races go (game/aiAdapt.ts) */
  aiAdapt: number;
}

export interface SaveData {
  version: 1;
  settings: Settings;
  progress: Progress;
}

const KEY = 'driftwing-gp:save:v1';
const GHOST_PREFIX = 'driftwing-gp:ghost:';

export function defaultSettings(): Settings {
  return {
    quality: 'auto', autoPreset: null, dynamicResolution: true,
    master: 0.8, music: 0.55, sfx: 0.8, voice: 0.9,
    steerSensitivity: 1, padSteerSensitivity: 1, tcs: true, stability: true,
    difficulty: 'normal', camera: 0, units: 'kmh', keys: structuredClone(DEFAULT_KEYS),
    subtitles: true, motionBlur: true, cameraShake: 1, showFps: false, unlockAll: false, updatedAt: 0,
  };
}

/** The Driftwing look, the flagship's own colours: deep metallic navy with cyan. */
export const DRIFTWING_NAVY = '#13265e';
export const DRIFTWING_CYAN = '#2cc4f6';

/** Every car wears the same livery (the body carries the white lettering and the wing mark): a deep
 *  metallic base with a bright accent of the same colour family, both from one identifying colour.
 *  Greys become graphite with silver. The flagship's navy gives exactly navy and cyan. */
export function liveryColours(colour: string): { paint: string; accent: string } {
  if (colour.toLowerCase() === DRIFTWING_NAVY) return { paint: DRIFTWING_NAVY, accent: DRIFTWING_CYAN };
  const n = parseInt(colour.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d > 0) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (sat < 0.12 || l < 0.12 || l > 0.88) return { paint: '#1e2229', accent: '#c9d3de' };
  return { paint: hsl(h, Math.min(0.75, Math.max(0.45, sat)), 0.2), accent: hsl(h, 0.88, 0.57) };
}

function hsl(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
}

/** A fresh setup in the Driftwing livery, from the car's or rival's identifying colour. */
export function defaultCarSetup(colour = DRIFTWING_NAVY): CarSetup {
  const { paint, accent } = liveryColours(colour);
  return {
    upgrades: { engine: 0, tyres: 0, suspension: 0, weight: 0 },
    tune: { pressure: 0, bias: 0.6, diff: 0.5 },
    paint, accent, finish: 'metallic', wheels: 0, decal: 0,
  };
}

export function defaultProgress(): Progress {
  return {
    playerName: 'You', ownedCars: ['albatross'], currentCar: 'albatross',
    cars: {}, events: {}, classification: {}, champions: [], firstRaceDone: false, tips: {}, rev: 0,
    layout: LAYOUT, aiAdapt: 1,
  };
}

export function defaultSave(): SaveData {
  return { version: 1, settings: defaultSettings(), progress: defaultProgress() };
}

function betterRecord(a: EventRecord | undefined, b: EventRecord | undefined): EventRecord | undefined {
  if (!a) return b;
  if (!b) return a;
  const pos = (p: number) => (p > 0 ? p : 99);
  return {
    medal: Math.max(a.medal, b.medal),
    bestMs: Math.min(a.bestMs ?? Infinity, b.bestMs ?? Infinity),
    bestScore: Math.max(a.bestScore ?? 0, b.bestScore ?? 0),
    position: Math.min(pos(a.position), pos(b.position)) === 99 ? 0 : Math.min(pos(a.position), pos(b.position)),
    plays: Math.max(a.plays ?? 0, b.plays ?? 0),
    ...(a.losses !== undefined || b.losses !== undefined ? { losses: Math.max(a.losses ?? 0, b.losses ?? 0) } : {}),
    ...(a.passed || b.passed ? { passed: true } : {}),
  };
}

/** Merge two saves. Pure, so it is unit-tested. */
export function mergeSaves(stored: SaveData, current: SaveData): SaveData {
  const settings = (current.settings.updatedAt ?? 0) >= (stored.settings.updatedAt ?? 0) ? current.settings : stored.settings;
  const newer = (current.progress.rev ?? 0) >= (stored.progress.rev ?? 0) ? current.progress : stored.progress;
  const older = newer === current.progress ? stored.progress : current.progress;
  const events: Record<string, EventRecord> = {};
  for (const id of new Set([...Object.keys(stored.progress.events), ...Object.keys(current.progress.events)])) {
    events[id] = betterRecord(stored.progress.events[id], current.progress.events[id])!;
  }
  const progress: Progress = {
    ...older,
    ...newer,
    ownedCars: [...new Set([...older.ownedCars, ...newer.ownedCars])],
    cars: { ...older.cars, ...newer.cars },
    tips: { ...older.tips, ...newer.tips },
    classification: { ...older.classification, ...newer.classification },
    champions: [...new Set([...(older.champions ?? []), ...(newer.champions ?? [])])],
    firstRaceDone: older.firstRaceDone || newer.firstRaceDone,
    events,
    rev: Math.max(older.rev ?? 0, newer.rev ?? 0),
  };
  return { version: 1, settings: { ...defaultSettings(), ...settings, keys: { ...DEFAULT_KEYS, ...settings.keys } }, progress };
}

const KNOWN_CHAMPIONSHIPS = new Set(CHAMPIONSHIPS.map((c) => c.id));

function normalize(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SaveData>;
  if (r.version !== 1) return null;
  const base = defaultSave();
  const events: Record<string, EventRecord> = {};
  // best times from an older track layout were set on a different road
  const sameLayout = (r.progress?.layout ?? 1) >= LAYOUT;
  // events and championships that have left the season are forgotten (they count for nothing):
  // cars and everything else is kept
  for (const [k, v] of Object.entries(r.progress?.events ?? {})) {
    if (!EVENT_BY_ID[k]) continue;
    const e = v as Partial<EventRecord>;
    events[k] = { medal: 0, bestScore: 0, position: 0, plays: 0, ...e, bestMs: sameLayout && typeof e.bestMs === 'number' ? e.bestMs : Infinity };
  }
  const classification = Object.fromEntries(Object.entries(r.progress?.classification ?? {}).filter(([k]) => EVENT_BY_ID[k]));
  const champions = Array.isArray(r.progress?.champions) ? r.progress.champions.filter((c) => KNOWN_CHAMPIONSHIPS.has(c)) : [];
  // the game has no money any more: an older save's credits are dropped
  const { credits: _credits, ...kept } = (r.progress ?? {}) as Partial<Progress> & { credits?: unknown };
  void _credits;
  return {
    version: 1,
    settings: { ...base.settings, ...r.settings, keys: foldWingKeys({ ...base.settings.keys, ...(r.settings?.keys ?? {}) }) },
    progress: { ...base.progress, ...kept, events, classification, champions, layout: LAYOUT, aiAdapt: cleanAdapt(kept.aiAdapt) },
  };
}

/** Older saves have a 'wing' action (the boost key, Shift and E by default) beside 'nitro': it is
 *  the same key now, so its codes join nitro's (except any that another action uses) and it goes. */
function foldWingKeys(keys: Record<string, string[]>): Record<Action, string[]> {
  const wing = keys.wing;
  delete keys.wing;
  if (Array.isArray(wing)) {
    const nitro = [...(keys.nitro ?? [])];
    for (const code of wing) {
      if (typeof code !== 'string' || nitro.includes(code)) continue;
      if (Object.entries(keys).some(([a, codes]) => a !== 'nitro' && Array.isArray(codes) && codes.includes(code))) continue;
      nitro.push(code);
    }
    keys.nitro = nitro;
  }
  return keys as Record<Action, string[]>;
}

/** The ghost keys an older save's events may have left: before layouts (no suffix) and per layout. */
function oldGhostKeys(raw: unknown): string[] {
  const p = (raw as Partial<SaveData> | null)?.progress;
  const layout = p?.layout ?? 1;
  if (!p || layout >= LAYOUT) return [];
  const keys: string[] = [];
  for (const id of new Set([...Object.keys(p.events ?? {}), ...Object.keys(p.classification ?? {})])) {
    keys.push(`${GHOST_PREFIX}${id}`);
    for (let l = 2; l < LAYOUT; l++) keys.push(`${GHOST_PREFIX}${id}@${l}`);
  }
  return keys;
}

export interface Storage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

function storage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    const probe = '__dw_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

const replacer = (_k: string, v: unknown) => (v === Infinity ? 'Infinity' : v);
const reviver = (_k: string, v: unknown) => (v === 'Infinity' ? Infinity : v);

export class SaveStore {
  data: SaveData = defaultSave();
  private loaded = false;
  private store: Storage | null;
  private pending = 0;
  private ghostKeys = new Set<string>();

  constructor(store: Storage | null = storage()) {
    this.store = store;
  }

  load(): SaveData {
    this.loaded = true;
    if (!this.store) return this.data;
    try {
      const raw = this.store.getItem(KEY);
      if (raw) {
        const json = JSON.parse(raw, reviver);
        const parsed = normalize(json);
        if (parsed) {
          this.data = parsed;
          // ghosts of an older layout are never raced again: free their space
          for (const k of oldGhostKeys(json)) this.store.removeItem(k);
        } else this.store.setItem(KEY + ':backup', raw);
      }
    } catch {
      try {
        const raw = this.store.getItem(KEY);
        if (raw) this.store.setItem(KEY + ':backup', raw);
      } catch { /* storage unavailable */ }
    }
    return this.data;
  }

  /** Writes now (merging with whatever another tab may have stored). */
  saveNow() {
    if (!this.loaded || !this.store) return;
    try {
      let merged = this.data;
      const raw = this.store.getItem(KEY);
      if (raw) {
        const stored = normalize(JSON.parse(raw, reviver));
        if (stored) merged = mergeSaves(stored, this.data);
      }
      this.data = merged;
      this.store.setItem(KEY, JSON.stringify(merged, replacer));
    } catch { /* quota or privacy mode: the game keeps running */ }
  }

  /** Debounced save. */
  save(touchProgress = true) {
    if (touchProgress) this.data.progress.rev++;
    clearTimeout(this.pending);
    this.pending = window.setTimeout(() => this.saveNow(), 250);
  }

  touchSettings() {
    this.data.settings.updatedAt = Date.now();
    this.save(false);
  }

  /** Ghosts are filed under the layout they were driven on, so an older one is never raced. */
  loadGhost(eventId: string): string | null {
    try { return this.store?.getItem(`${GHOST_PREFIX}${eventId}@${LAYOUT}`) ?? null; } catch { return null; }
  }
  saveGhost(eventId: string, data: string) {
    const k = `${GHOST_PREFIX}${eventId}@${LAYOUT}`;
    this.ghostKeys.add(k);
    try { this.store?.setItem(k, data); } catch { /* ignore */ }
  }
  /** Serialize the current save as a formatted JSON backup string. */
  exportJson(): string {
    return JSON.stringify(this.data, replacer, 2);
  }
  /** Validate and merge an imported JSON backup into the save; returns false if invalid. */
  importJson(raw: string): boolean {
    try {
      const parsed = normalize(JSON.parse(raw, reviver));
      if (!parsed) return false;
      this.loaded = true;
      this.data = mergeSaves(this.data, parsed);
      this.data.progress.rev++;
      this.data.settings.updatedAt = Math.max(this.data.settings.updatedAt, Date.now());
      this.saveNow();
      return true;
    } catch {
      return false;
    }
  }
  resetAll() {
    try {
      const s = this.store;
      if (s) {
        s.removeItem(KEY);
        // Clear ghost keys through the injected store (never bypassing to global localStorage)
        const toRemove = new Set<string>(this.ghostKeys);
        const len = typeof s.length === 'number' ? s.length : 0;
        for (let i = 0; i < len; i++) {
          const k = typeof s.key === 'function' ? s.key(i) : null;
          if (k?.startsWith(GHOST_PREFIX)) toRemove.add(k);
        }
        for (const k of toRemove) s.removeItem(k);
      }
      this.ghostKeys.clear();
    } catch { /* ignore */ }
    this.data = defaultSave();
  }
}
