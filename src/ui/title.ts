// The title screen: logo, one big Drive button (focused, so Enter works too) that continues
// the career, and the rest of the menu beside it.

import { CITIES } from '../cities';
import { el, button, LOGO_SVG } from './dom';

export interface TitleActions {
  drive: () => void;
  career?: () => void;
  timeTrial?: () => void;
  garage?: () => void;
  settings?: () => void;
  credits?: () => void;
}

export class TitleScreen {
  root: HTMLDivElement;
  private driveBtn: HTMLButtonElement;
  private eventLine: HTMLDivElement;
  private stats: HTMLDivElement;
  private menu: HTMLDivElement;
  private keys: HTMLDivElement;
  private padKeys: HTMLDivElement;
  private pad = false;
  /** the tagline: the city of the event on show (it read the first city's on every title) */
  private tag!: HTMLDivElement;

  constructor(parent: HTMLElement, actions: TitleActions) {
    const root = el('div', 'title-screen hidden');
    const top = el('div');
    const logo = el('div', 'title-logo', LOGO_SVG);
    const tag = el('div', 'title-tag');
    tag.textContent = CITIES[0].tagline;
    this.tag = tag;
    top.append(logo, tag);
    const main = el('div', 'title-main');
    this.eventLine = el('div', 'title-event');
    this.stats = el('div', 'title-stats');
    this.driveBtn = button('Drive', 'btn primary btn-drive', actions.drive);
    this.menu = el('div', 'title-menu');
    const add = (label: string, fn?: () => void) => { if (fn) this.menu.append(button(label, 'btn', fn)); };
    add('Career', actions.career);
    add('Time Trial', actions.timeTrial);
    add('Garage', actions.garage);
    add('Settings', actions.settings);
    add('Credits', actions.credits);
    main.append(this.eventLine, this.driveBtn, this.menu, this.stats);
    const foot = el('div', 'title-foot');
    const keys = this.keys = el('div', 'keys', [
      '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: drive</span>',
      '<span><kbd>Space</kbd> drift</span>',
      '<span><kbd>N</kbd><kbd>Shift</kbd> nitro</span>',
      '<span><kbd>R</kbd> respawn</span>',
      '<span><kbd>Enter</kbd> restart</span>',
      '<span><kbd>C</kbd> camera</span>',
    ].join(''));
    // the same help for a controller, shown once one is in use
    this.padKeys = el('div', 'keys hidden', [
      '<span><kbd>RT</kbd><kbd>LT</kbd> and left stick: drive</span>',
      '<span><kbd>A</kbd> drift</span>',
      '<span><kbd>LB</kbd><kbd>RB</kbd> nitro</span>',
      '<span><kbd>D-pad ↑</kbd> respawn</span>',
      '<span><kbd>Back</kbd> restart</span>',
      '<span><kbd>Y</kbd> camera</span>',
    ].join(''));
    const ver = el('div');
    ver.textContent = 'OpenGame Jam #1 · made for the browser';
    foot.append(keys, this.padKeys, ver);
    root.append(top, main, foot);
    parent.append(root);
    this.root = root;
  }

  /** stats: label and value pairs under the menu (credits, medals), empty on a first visit */
  show(eventName: string, stats: [string, string][], tagline?: string) {
    if (tagline) this.tag.textContent = tagline;
    this.eventLine.textContent = 'Next: ';
    const b = el('b');
    b.textContent = eventName;
    this.eventLine.append(b);
    this.stats.innerHTML = '';
    for (const [label, value] of stats) {
      const s = el('span');
      s.append(document.createTextNode(label));
      const v = el('b');
      v.textContent = value;
      s.append(v);
      this.stats.append(s);
    }
    this.root.classList.remove('hidden');
    this.driveBtn.focus({ preventScroll: true });
  }

  hide() {
    this.root.classList.add('hidden');
  }

  /** Show the controller's buttons in the help line instead of the keys. */
  setPad(on: boolean) {
    if (on === this.pad) return;
    this.pad = on;
    this.keys.classList.toggle('hidden', on);
    this.padKeys.classList.toggle('hidden', !on);
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }
}
