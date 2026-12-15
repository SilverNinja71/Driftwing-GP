// Career: the championships, their events and standings. Pick an event to see its sky, weather,
// medal targets and your best, then start it. One event opens at a time: win it to open the next.

import { el, button, fmtTime, fmtPoints } from './dom';
import { Page, tabs, type Tabs } from './menu';
import { MEDAL_NAMES } from './results';
import { CHAMPIONSHIPS, EVENT_BY_ID, TYPE_LABEL, isRace, type Championship } from '../game/events';
import { RIVAL_BY_ID, rivalsFor } from '../game/roster';
import {
  clockLabel, medalCount, raceEvents, standings, weatherLabel, championshipDecided, showsChampion,
} from '../game/career';
import { careerEvents, careerLockNote, careerOpen, careerWins, passedEvent, wonEvent } from '../game/careerRules';
import type { EventDef } from '../game/race';
import { drawPostcard } from './postcard';
import { cityOf } from '../cities';
import { cityArt } from '../cities/art';
import type { Progress } from '../core/save';

export interface CareerContext {
  progress: () => Progress;
  unlockAll: () => boolean;
  start: (eventId: string) => void;
  back: () => void;
  /** the car the player would drive in this event */
  carFor: (eventId: string) => { name: string; loan: boolean };
  route: (id: string) => { name: string; area: string; theme: string };
  postcard: (route: string) => string | null;
}

const MEDAL_CLASS = ['', 'b', 's', 'g', 'z'];

/** Sky colours through the day, for the strip that shows each event's slice of it. */
const SKY: [number, number[]][] = [
  [0, [11, 20, 48]], [4.6, [24, 32, 74]], [5.5, [214, 122, 108]], [6.5, [242, 196, 140]], [8, [126, 192, 232]],
  [16.6, [112, 180, 228]], [18.3, [244, 168, 78]], [19.5, [214, 92, 104]], [20.5, [74, 58, 120]], [21.6, [20, 26, 60]], [24, [11, 20, 48]],
];

function skyAt(h: number) {
  h = ((h % 24) + 24) % 24;
  let k = 0;
  while (k < SKY.length - 2 && SKY[k + 1][0] < h) k++;
  const [h0, c0] = SKY[k], [h1, c1] = SKY[k + 1];
  const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  return `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * t)).join(',')})`;
}

export function skyGradient(def: EventDef, dir = '90deg') {
  const { from, to } = def.sweep;
  const span = to - from;
  const stops = Array.from({ length: 7 }, (_, i) => `${skyAt(from + (span * i) / 6)} ${Math.round((i / 6) * 100)}%`);
  return `linear-gradient(${dir}, ${stops.join(', ')})`;
}

function targetLines(def: EventDef): string[] {
  const tg = def.targets;
  if (isRace(def.type)) return ['3rd place', '2nd place', 'Win', `Win in under ${fmtTime(tg[3])}`];
  if (def.type === 'drift') return tg.map((t) => `${fmtPoints(t)} points`);
  if (def.type === 'sunset') return [`Finish before sunset`, ...tg.slice(1).map((t) => `Under ${fmtTime(t)}`)];
  return tg.map((t) => `Under ${fmtTime(t)}`);
}

function bestLine(def: EventDef, p: Progress): string {
  const r = p.events[def.id];
  if (!r || r.plays === 0) return 'Not raced yet';
  const bits: string[] = [];
  if (isRace(def.type) && r.position > 0) bits.push(`P${r.position}`);
  if (def.type === 'drift') bits.push(`${fmtPoints(r.bestScore)} points`);
  else if (isFinite(r.bestMs)) bits.push(fmtTime(r.bestMs));
  bits.push(MEDAL_NAMES[r.medal]);
  return bits.join(' · ');
}

function pips(medal: number) {
  const box = el('span', 'pips');
  box.setAttribute('aria-label', MEDAL_NAMES[medal]);
  for (let m = 1; m <= 4; m++) box.append(el('i', medal >= m ? `on ${MEDAL_CLASS[m]}` : ''));
  return box;
}

export class CareerPage {
  readonly page: Page;
  private tabs: Tabs;
  private blurb: HTMLDivElement;
  private list: HTMLDivElement;
  private detail: HTMLDivElement;
  private table: HTMLDivElement;
  private champ = 1;
  private selected = '';

  constructor(parent: HTMLElement, private ctx: CareerContext) {
    this.page = new Page(parent, 'career', 'Career', ctx.back);
    this.tabs = tabs(CHAMPIONSHIPS.map((c) => c.name), (i) => { this.champ = i; this.selected = ''; this.render(); });
    const grid = el('div', 'career-grid');
    const left = el('div', 'career-left');
    this.blurb = el('div', 'champ-blurb');
    this.list = el('div', 'event-list');
    this.table = el('div', 'standings');
    left.append(this.blurb, this.list, this.table);
    const right = el('div', 'career-right');
    this.detail = el('div', 'event-detail');
    right.append(this.detail);
    grid.append(left, right);
    this.page.body.append(this.tabs.root, grid);
  }

  /** Opens on the championship of the given event (the next one to race). */
  show(eventId: string) {
    const i = CHAMPIONSHIPS.findIndex((c) => c.events.includes(eventId));
    this.champ = i >= 0 ? i : 0;
    this.selected = eventId;
    this.render();
    this.page.show();
    (this.list.querySelector('.event-row.on') as HTMLElement | null ?? this.tabs.buttons[this.champ]).focus({ preventScroll: true });
  }

  hide() {
    this.page.hide();
  }

  get visible() {
    return this.page.visible;
  }

  private render() {
    const p = this.ctx.progress(), all = this.ctx.unlockAll();
    const medals = medalCount(p);
    const isOpen = (id: string) => careerOpen(id, p, all);
    this.page.info.innerHTML = '';
    const info = (label: string, value: string) => {
      const s = el('span');
      s.append(document.createTextNode(`${label} `));
      const b = el('b');
      b.textContent = value;
      s.append(b);
      this.page.info.append(s);
    };
    info('Wins', `${careerWins(p)} / ${careerEvents().length}`);
    info('Medals', `${medals} / ${careerEvents().length}`);
    this.tabs.set(this.champ);
    // a championship is open once one of its events is
    CHAMPIONSHIPS.forEach((c, i) => {
      const open = c.events.some(isOpen);
      this.tabs.buttons[i].classList.toggle('locked', !open);
      this.tabs.buttons[i].title = open ? '' : careerLockNote(c.events[0], p);
    });
    const c = CHAMPIONSHIPS[this.champ];
    const open = c.events.some(isOpen);
    // the event to show first: the one to win next, else the first
    if (!this.selected || !c.events.includes(this.selected)) this.selected = c.events.find((id) => isOpen(id) && !wonEvent(id, p)) ?? c.events[0];
    // blurb
    this.blurb.innerHTML = '';
    const bl = el('p');
    bl.textContent = c.blurb;
    const rules = el('div', 'champ-rules');
    rules.textContent = `${classText(c.classes)} · ${c.events.length} ${c.events.length === 1 ? 'event' : 'events'}` +
      (raceEvents(c).length > 1 ? ` · races score ${'25-18-15-12-10-8-6-4-2-1'} points` : '');
    this.blurb.append(bl, rules);
    if (!open) {
      const lock = el('div', 'champ-lock');
      lock.textContent = `Locked: ${careerLockNote(c.events[0], p).replace(/^W/, 'w')}, or switch on “Open all events” in Settings.`;
      this.blurb.append(lock);
    }
    // events
    this.list.innerHTML = '';
    for (const id of c.events) {
      const def = EVENT_BY_ID[id];
      const rec = p.events[id];
      const here = isOpen(id);
      const row = el('button', `event-row${id === this.selected ? ' on' : ''}${here ? '' : ' locked'}`);
      row.type = 'button';
      const sky = el('span', 'sky');
      sky.style.background = skyGradient(def, '180deg');
      const text = el('span', 'event-text');
      const name = el('span', 'event-name');
      name.textContent = def.name;
      const meta = el('span', 'event-meta');
      const route = this.ctx.route(def.route).name;
      meta.textContent = here
        ? `${wonEvent(id, p) ? 'Won · ' : passedEvent(id, p) ? 'Passed, Gold still to win · ' : ''}${TYPE_LABEL[def.type]} · ${route}${def.laps > 1 ? ` · ${def.laps} laps` : ''} · ${clockLabel(def.sweep.from)}–${clockLabel(def.sweep.to)}`
        : careerLockNote(id, p);
      text.append(name, meta);
      row.append(sky, text, pips(rec?.medal ?? 0));
      row.addEventListener('click', () => { this.selected = id; this.render(); this.focusSelected(); });
      row.addEventListener('dblclick', () => { if (here) this.ctx.start(id); });
      this.list.append(row);
    }
    this.renderDetail(EVENT_BY_ID[this.selected], isOpen(this.selected), p);
    this.renderStandings(c, p);
  }

  private focusSelected() {
    (this.list.querySelector('.event-row.on') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private renderDetail(def: EventDef, open: boolean, p: Progress) {
    const d = this.detail;
    d.innerHTML = '';
    // the route at the event's hour, drawn in code; a baked postcard (public/art) goes on top
    // when the build has one
    const card = el('div', 'postcard');
    const route = this.ctx.route(def.route);
    const cv = el('canvas');
    cv.width = 640;
    cv.height = 208;
    const art = cityArt(cityOf(def.route).id);
    drawPostcard(cv, art.postcard ? (s) => art.postcard!(route.theme, s) : null, def.sweep.from, weatherLabel(def), def.cardSun);
    card.append(cv);
    const url = this.ctx.postcard(def.route);
    if (url) {
      const img = el('img');
      img.src = url;
      img.alt = '';
      card.append(img);
    }
    const strip = el('div', 'postcard-sky');
    strip.style.background = skyGradient(def);
    strip.title = 'The sky from start to finish';
    card.append(strip);
    const caption = el('div', 'postcard-caption');
    const t = el('div', 'postcard-route');
    t.textContent = route.name;
    const s = el('div', 'postcard-sub');
    s.textContent = `${route.area} · ${clockLabel(def.sweep.from)} → ${clockLabel(def.sweep.to)} · ${weatherLabel(def)}`;
    caption.append(t, s);
    card.append(caption);
    const h = el('h2', 'event-title');
    h.textContent = def.name;
    const blurb = el('p', 'event-blurb');
    blurb.textContent = def.blurb;
    const facts = el('div', 'event-facts');
    const fact = (label: string, value: string) => {
      const f = el('div');
      const l = el('span');
      l.textContent = label;
      const v = el('b');
      v.textContent = value;
      f.append(l, v);
      facts.append(f);
    };
    fact('Type', TYPE_LABEL[def.type]);
    fact('Laps', String(def.laps));
    const field = rivalsFor(def).length;
    fact('Field', field ? `You + ${field} rivals` : 'Solo');
    fact('Cars', classText(def.classes));
    const targets = el('div', 'targets');
    // what moves the career on
    const goal = el('div', 'event-goal');
    goal.textContent = isRace(def.type) ? 'Win to open the next event.' : def.type === 'sunset' ? 'Beat the sun to open the next event.' : 'Gold opens the next event.';
    targets.append(goal);
    targetLines(def).forEach((line, i) => {
      const r = el('div', 'target');
      const m = el('i', `medal-dot ${MEDAL_CLASS[i + 1]}`);
      const n = el('span');
      n.textContent = MEDAL_NAMES[i + 1];
      const v = el('b');
      v.textContent = line;
      r.append(m, n, v);
      targets.append(r);
    });
    const best = el('div', 'event-best');
    best.textContent = `Your best: ${bestLine(def, p)}`;
    const car = this.ctx.carFor(def.id);
    const carLine = el('div', 'event-car');
    carLine.textContent = car.loan
      ? `You'll drive a loaned ${car.name}. ${classList(def.classes, ' and ')} class cars of your own unlock as you win.`
      : `You'll drive your ${car.name}.`;
    const go = button(open ? (wonEvent(def.id, p) ? 'Race again' : 'Start event') : 'Locked', 'btn primary btn-start', () => { if (open) this.ctx.start(def.id); });
    go.disabled = !open;
    d.append(card, h, blurb, facts, targets, best, carLine);
    if (!open) {
      const lock = el('div', 'garage-unlock');
      lock.textContent = careerLockNote(def.id, p);
      d.append(lock);
    }
    d.append(go);
  }

  private renderStandings(c: Championship, p: Progress) {
    const t = this.table;
    t.innerHTML = '';
    const races = raceEvents(c);
    if (races.length < 2) return;
    const run = races.filter((id) => p.classification[id]).length;
    const h = el('div', 'standings-head');
    const title = el('span');
    title.textContent = 'Standings';
    const sub = el('span');
    sub.textContent = `${run} of ${races.length} races run`;
    h.append(title, sub);
    t.append(h);
    if (showsChampion(c, p)) {
      const ch = el('div', 'champion');
      ch.textContent = `${c.name} champion`;
      t.append(ch);
    } else if (championshipDecided(c, p)) {
      const ch = el('div', 'champion lost');
      ch.textContent = 'Race again to take the title: your best finish in each race counts';
      t.append(ch);
    }
    const table = el('table', 'table');
    standings(c, p).forEach((s, k) => {
      const tr = el('tr', s.id === 'player' ? 'me' : '');
      const pos = el('td');
      pos.textContent = `${k + 1}`;
      const name = el('td');
      const dot = el('span', 'dot');
      const rv = RIVAL_BY_ID[s.id];
      dot.style.background = rv ? rv.colour : 'var(--amber)';
      name.append(dot, document.createTextNode(rv ? rv.name : p.playerName || 'You'));
      const wins = el('td', 'num dim');
      wins.textContent = s.wins ? `${s.wins} ${s.wins === 1 ? 'win' : 'wins'}` : '';
      const pts = el('td', 'num');
      pts.textContent = `${s.points}`;
      tr.append(pos, name, wins, pts);
      table.append(tr);
    });
    t.append(table);
  }
}

/** ['B', 'C', 'D'] → "B, C and D" (or "B, C or D"). */
function classList(classes: string[], last = ' and ') {
  const order = ['A', 'B', 'C', 'D'].filter((c) => classes.includes(c));
  return order.length > 1 ? `${order.slice(0, -1).join(', ')}${last}${order[order.length - 1]}` : order.join('');
}

function classText(classes: string[]) {
  return classes.filter((c) => c !== 'X').length >= 4 ? 'All cars' : `${classList(classes)} class cars`;
}
