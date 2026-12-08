// The overlay while the perfect run is worked out (a few seconds, a few milliseconds a frame):
// a title, a bar with the share done, and how to cancel.

import './modes.css';
import { el, button, setText } from './dom';

export class DemoPrepOverlay {
  readonly root: HTMLDivElement;
  private fill: HTMLElement;
  private pct: HTMLElement;

  constructor(parent: HTMLElement, cancelKey: string, cancel: () => void) {
    const root = (this.root = el('div', 'demo-prep'));
    root.setAttribute('role', 'status');
    const box = el('div', 'demo-prep-box');
    const title = el('div', 'demo-prep-title');
    title.append('Preparing the perfect run… ');
    this.pct = el('span');
    title.append(this.pct);
    const bar = el('div', 'demo-prep-bar');
    this.fill = el('i');
    bar.append(this.fill);
    const foot = el('div', 'demo-prep-foot');
    const hint = el('div', 'demo-prep-hint');
    hint.textContent = `${cancelKey} to cancel`;
    const stop = button('Cancel', 'btn btn-small', cancel);
    foot.append(hint, stop);
    box.append(title, bar, foot);
    root.append(box);
    parent.append(root);
    this.set(0);
    // Enter or Space cancels too; the results' own buttons are out of reach behind it
    stop.focus({ preventScroll: true });
  }

  /** progress 0..1 */
  set(progress: number) {
    const p = Math.round(Math.min(1, Math.max(0, progress)) * 100);
    setText(this.pct, `${p} %`);
    this.fill.style.width = `${p}%`;
  }

  remove() {
    this.root.remove();
  }
}
