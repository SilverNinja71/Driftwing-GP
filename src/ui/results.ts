// The results sheet after an event and the pause menu. "Next event" takes the focus,
// so Enter goes straight on.

import { el, button, fmtTime, fmtPoints } from './dom';
import { trophyPicture } from './trophy';
import './modes.css';

export const MEDAL_NAMES = ['No medal', 'Bronze', 'Silver', 'Gold', 'Zenith'];
const MEDAL_CLASS = ['', 'b', 's', 'g', 'z'];

export interface ResultRow {
  position: number;
  name: string;
  colour: string;
  ms: number | null; // null: still racing (shown as a gap)
  gap: string;
  me: boolean;
}

export interface ResultData {
  title: string;
  event: string;
  /** a line under the event, e.g. a championship won */
  note?: string;
  /** after a loss: what a win needs and how far off it was ("Gold 1:44.00 · you +10.45 s") */
  need?: string;
  /** how far the rivals have moved to meet the player (game/aiAdapt.ts), or '' */
  rivals?: string;
  medal: number;
  newRecord: boolean;
  timeMs: number;
  bestMs: number;
  score: number;
  rows: ResultRow[];
  nextLabel: string;
  /** the main button runs this event again, so there is no separate Restart */
  again?: boolean;
  /** three losses on this event: offer to show a perfect run of it */
  demo?: boolean;
  /** three losses on a drift (no perfect run to show): offer to open the next event anyway */
  skip?: boolean;
  /** a race (the offers say "race", else "event") */
  race?: boolean;
}

export interface ResultActions {
  next: () => void;
  restart: () => void;
  menu: () => void;
  photo: () => void;
  replay: () => void;
  /** watch a perfect run of this event */
  demo?: () => void;
  /** open the next event without winning this one, and start it */
  skip?: () => void;
}

export class ResultsScreen {
  root: HTMLDivElement;
  private sheet: HTMLDivElement;
  private table: HTMLTableElement | null = null;
  private primary: HTMLButtonElement | null = null;
  private actions: ResultActions;
  /** counts sheets shown, so a trophy drawn late never lands on a newer one */
  private shown = 0;

  constructor(parent: HTMLElement, actions: ResultActions) {
    this.actions = actions;
    this.root = el('div', 'overlay results hidden');
    this.sheet = el('div', 'sheet');
    this.root.append(this.sheet);
    parent.append(this.root);
  }

  show(d: ResultData) {
    const s = this.sheet;
    s.innerHTML = '';
    const h1 = el('h1');
    h1.textContent = d.title;
    const h2 = el('h2');
    h2.textContent = d.event;
    const note = el('div', 'champion');
    note.textContent = d.note ?? '';
    note.classList.toggle('hidden', !d.note);
    const need = el('div', 'need');
    need.textContent = d.need ?? '';
    need.classList.toggle('hidden', !d.need);
    const rivals = el('div', 'need rivals-adapt');
    rivals.textContent = d.rivals ?? '';
    rivals.classList.toggle('hidden', !d.rivals);
    const medals = el('div', 'medals');
    for (let m = 1; m <= 4; m++) {
      const md = el('div', `medal ${MEDAL_CLASS[m]}${d.medal >= m ? ' on' : ''}`);
      md.title = MEDAL_NAMES[m];
      const sp = el('span');
      sp.textContent = MEDAL_NAMES[m][0];
      md.append(sp);
      medals.append(md);
    }
    const stats = el('div', 'stats');
    const stat = (label: string, value: string, cls = '') => {
      const b = el('div', 'hud-stack');
      const l = el('div', 'hud-label');
      l.textContent = label;
      const v = el('div', `hud-value ${cls}`);
      v.textContent = value;
      b.append(l, v);
      stats.append(b);
    };
    stat('Time', fmtTime(d.timeMs), d.newRecord ? 'record' : '');
    stat(d.newRecord ? 'New record' : 'Best', fmtTime(Math.min(d.bestMs, d.timeMs)));
    stat('Skill', fmtPoints(d.score));
    stat('Medal', MEDAL_NAMES[d.medal]);
    const table = el('table', 'table');
    this.table = table;
    this.updateRows(d.rows);
    const acts = el('div', 'actions');
    const next = button(d.nextLabel, 'btn primary', this.actions.next);
    this.primary = next;
    acts.append(next);
    if (!d.again) acts.append(button('Restart', 'btn', this.actions.restart));
    acts.append(
      button('Replay', 'btn', this.actions.replay),
      button('Photo', 'btn', this.actions.photo),
      button('Title', 'btn', this.actions.menu),
    );
    // stuck: a perfect run of this event to watch (skippable, and nothing is scored), or for a
    // drift, which has no perfect run, the next event anyway
    const offer = el('div', 'demo-offer hidden');
    const kind = d.race ? 'race' : 'event';
    if (d.demo && this.actions.demo) {
      const line = el('span');
      line.textContent = `Stuck? Watch a perfect run of this ${kind}.`;
      offer.append(line, button('Watch a perfect run', 'btn btn-small btn-demo', this.actions.demo));
      offer.classList.remove('hidden');
    } else if (d.skip && this.actions.skip) {
      const line = el('span');
      line.textContent = 'Stuck? Open the next event now and come back for Gold later.';
      offer.append(line, button('Open the next event', 'btn btn-small btn-demo', this.actions.skip));
      offer.classList.remove('hidden');
    }
    s.append(h1, h2, note, need, rivals, medals, stats, table, offer, acts);
    this.root.classList.remove('hidden');
    next.focus({ preventScroll: true });
    // gold or better: the winner's trophy stands in the top corner of the sheet
    if (d.medal >= 3) {
      const shown = ++this.shown;
      void trophyPicture().then((pic) => {
        if (!pic || shown !== this.shown || !this.visible) return;
        const img = el('img', 'trophy');
        img.src = pic.toDataURL('image/png');
        img.alt = 'Trophy';
        s.append(img);
      });
    }
  }

  /** Refill the standings (rivals finish while the sheet is up). */
  updateRows(rows: ResultRow[]) {
    const table = this.table;
    if (!table) return;
    table.innerHTML = '';
    for (const r of rows) {
      const tr = el('tr', r.me ? 'me' : '');
      const pos = el('td');
      pos.textContent = `P${r.position}`;
      const name = el('td');
      const dot = el('span', 'dot');
      dot.style.background = r.colour;
      name.append(dot, document.createTextNode(r.name));
      const t = el('td', 'num');
      t.textContent = r.ms !== null ? fmtTime(r.ms) : r.gap;
      tr.append(pos, name, t);
      table.append(tr);
    }
  }

  hide() {
    this.root.classList.add('hidden');
  }

  /** Photo mode and the replay lift the sheet without clearing it. */
  setVisible(v: boolean) {
    this.root.classList.toggle('hidden', !v);
    if (v) this.primary?.focus({ preventScroll: true });
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }
}

export interface PauseActions {
  resume: () => void;
  restart: () => void;
  camera: () => void;
  replay: () => void;
  photo: () => void;
  settings: () => void;
  title: () => void;
}

export class PauseMenu {
  root: HTMLDivElement;
  private first: HTMLButtonElement;
  private cameraBtn: HTMLButtonElement;
  private replayBtn: HTMLButtonElement;
  private hint: HTMLHeadingElement;
  private pad = false;

  constructor(parent: HTMLElement, actions: PauseActions) {
    this.root = el('div', 'overlay hidden');
    const sheet = el('div', 'sheet pause');
    const h1 = el('h1');
    h1.textContent = 'Paused';
    const h2 = this.hint = el('h2');
    h2.textContent = 'Esc to resume';
    const list = el('div', 'menu-list');
    this.first = button('Resume', 'btn primary', actions.resume);
    this.cameraBtn = button('Camera: Chase', 'btn', actions.camera);
    this.replayBtn = button('Watch replay', 'btn', actions.replay);
    list.append(
      this.first,
      button('Restart event', 'btn', actions.restart),
      this.cameraBtn,
      this.replayBtn,
      button('Photo mode', 'btn', actions.photo),
      button('Settings', 'btn', actions.settings),
      button('Quit to title', 'btn', actions.title),
    );
    sheet.append(h1, h2, list);
    this.root.append(sheet);
    parent.append(this.root);
  }

  /** canReplay: there is enough race on the tape to watch. */
  show(cameraName: string, canReplay = true) {
    this.setCamera(cameraName);
    this.replayBtn.disabled = !canReplay;
    this.root.classList.remove('hidden');
    this.first.focus({ preventScroll: true });
  }

  /** Name the controller's buttons once one is in use. */
  setPad(on: boolean) {
    if (on === this.pad) return;
    this.pad = on;
    this.hint.textContent = on ? 'Start or B to resume' : 'Esc to resume';
  }

  setCamera(name: string) {
    this.cameraBtn.firstElementChild!.textContent = `Camera: ${name}`;
  }

  hide() {
    this.root.classList.add('hidden');
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }
}
