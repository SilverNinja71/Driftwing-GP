// Time trial: every route with its area, your best time and medal. Pick one to drive it in the
// starter car, against your own best run as a ghost.

import { el, fmtTime } from './dom';
import { Page } from './menu';
import { MEDAL_NAMES } from './results';
import type { EventDef } from '../game/race';
import type { Progress } from '../core/save';
import './modes.css';

const MEDAL_CLASS = ['', 'b', 's', 'g', 'z'];

export interface TimeTrialContext {
  trials: () => EventDef[];
  progress: () => Progress;
  route: (id: string) => { name: string; area: string };
  /** the car every time trial uses */
  carName: string;
  start: (eventId: string) => void;
  back: () => void;
}

export class TimeTrialPage {
  readonly page: Page;
  private grid: HTMLDivElement;

  constructor(parent: HTMLElement, private ctx: TimeTrialContext) {
    this.page = new Page(parent, 'timetrial', 'Time Trial', ctx.back);
    const note = el('p', 'tt-note');
    note.textContent = `Just you, the ${ctx.carName} and the clock: the most balanced car, with its default setup, whatever you drive in the career. Your best run drives with you as a ghost.`;
    this.grid = el('div', 'tt-grid');
    this.page.body.append(note, this.grid);
  }

  show() {
    this.render();
    this.page.show();
    (this.grid.querySelector('.tt-card') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  hide() {
    this.page.hide();
  }

  get visible() {
    return this.page.visible;
  }

  private render() {
    const p = this.ctx.progress();
    const trials = this.ctx.trials();
    this.page.info.innerHTML = '';
    const medals = trials.filter((d) => (p.events[d.id]?.medal ?? 0) >= 1).length;
    const info = el('span');
    info.append(document.createTextNode('Medals '));
    const b = el('b');
    b.textContent = `${medals} / ${trials.length}`;
    info.append(b);
    this.page.info.append(info);
    this.grid.innerHTML = '';
    for (const def of trials) {
      const rec = p.events[def.id];
      const route = this.ctx.route(def.route);
      const card = el('button', 'tt-card');
      card.type = 'button';
      const name = el('span', 'tt-name');
      name.textContent = route.name;
      const meta = el('span', 'tt-meta');
      meta.textContent = `${route.area} · ${def.laps > 1 ? `${def.laps} laps` : 'one run'} · Gold ${fmtTime(def.targets[2])}`;
      const best = el('span', 'tt-best');
      const medal = rec?.medal ?? 0;
      if (rec && isFinite(rec.bestMs)) {
        best.textContent = fmtTime(rec.bestMs);
        const m = el('small', medal ? `medal-text ${MEDAL_CLASS[medal]}` : '');
        m.textContent = MEDAL_NAMES[medal];
        best.append(m);
      } else {
        best.textContent = '--:--';
        const m = el('small');
        m.textContent = 'No time yet';
        best.append(m);
      }
      card.append(name, best, meta);
      card.addEventListener('click', () => this.ctx.start(def.id));
      this.grid.append(card);
    }
  }
}
