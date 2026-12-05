// Building blocks for the menu pages: a page with a header, tabs, sliders, switches and
// segmented choices. Every control is a real button or input, so Tab, Enter and Space work.

import { el, button } from './dom';

/** A full-screen page over the running scene: Back, a title, an info slot and a body. */
export class Page {
  root: HTMLDivElement;
  body: HTMLDivElement;
  info: HTMLDivElement;
  private backBtn: HTMLButtonElement;

  constructor(parent: HTMLElement, cls: string, title: string, back: () => void) {
    this.root = el('div', `page ${cls} hidden`);
    const head = el('div', 'page-head');
    this.backBtn = button('Back', 'btn btn-back', back);
    const h = el('h1');
    h.textContent = title;
    this.info = el('div', 'page-info');
    head.append(this.backBtn, h, this.info);
    this.body = el('div', 'page-body');
    this.root.append(head, this.body);
    parent.append(this.root);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }

  focusBack() {
    this.backBtn.focus({ preventScroll: true });
  }
}

export interface Tabs {
  root: HTMLDivElement;
  buttons: HTMLButtonElement[];
  set(i: number): void;
}

export function tabs(labels: string[], pick: (i: number) => void): Tabs {
  const root = el('div', 'tabs');
  root.setAttribute('role', 'tablist');
  const buttons = labels.map((label, i) => {
    const b = button(label, 'tab', () => { set(i); pick(i); });
    b.setAttribute('role', 'tab');
    root.append(b);
    return b;
  });
  const set = (i: number) => buttons.forEach((b, k) => {
    b.classList.toggle('on', k === i);
    b.setAttribute('aria-selected', String(k === i));
  });
  return { root, buttons, set };
}

function field(label: string, hint: string) {
  const f = el('div', 'field');
  const head = el('div', 'field-head');
  const l = el('span', 'field-label');
  l.textContent = label;
  head.append(l);
  f.append(head);
  if (hint) {
    const h = el('div', 'field-hint');
    h.textContent = hint;
    f.append(h);
  }
  return { f, head };
}

export function slider(o: {
  label: string; min: number; max: number; step: number; value: number;
  format: (v: number) => string; onInput: (v: number) => void; hint?: string;
}) {
  const { f, head } = field(o.label, o.hint ?? '');
  const out = el('output', 'field-value');
  out.textContent = o.format(o.value);
  head.append(out);
  const input = el('input', 'range');
  input.type = 'range';
  input.min = String(o.min);
  input.max = String(o.max);
  input.step = String(o.step);
  input.value = String(o.value);
  input.setAttribute('aria-label', o.label);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = o.format(v);
    o.onInput(v);
  });
  f.insertBefore(input, head.nextSibling);
  return Object.assign(f, {
    input,
    /** show a value set from code (no onInput) */
    setValue(v: number) {
      input.value = String(v);
      out.textContent = o.format(v);
    },
  });
}

export function toggle(label: string, value: boolean, onChange: (v: boolean) => void, hint = '') {
  const { f, head } = field(label, hint);
  const b = button(value ? 'On' : 'Off', `switch${value ? ' on' : ''}`, () => {
    value = !value;
    b.classList.toggle('on', value);
    b.setAttribute('aria-pressed', String(value));
    b.firstElementChild!.textContent = value ? 'On' : 'Off';
    onChange(value);
  });
  b.setAttribute('aria-pressed', String(value));
  b.setAttribute('aria-label', label);
  head.append(b);
  return Object.assign(f, {
    /** show a value set from code (no onChange) */
    setOn(v: boolean) {
      value = v;
      b.classList.toggle('on', v);
      b.setAttribute('aria-pressed', String(v));
      b.firstElementChild!.textContent = v ? 'On' : 'Off';
    },
  });
}

export function segmented<T>(label: string, options: [T, string][], value: T, onChange: (v: T) => void, hint = '') {
  const { f } = field(label, hint);
  const row = el('div', 'seg');
  row.setAttribute('role', 'radiogroup');
  row.setAttribute('aria-label', label);
  const btns = options.map(([v, text]) => {
    const b = button(text, `seg-btn${v === value ? ' on' : ''}`, () => {
      btns.forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      b.classList.add('on');
      b.setAttribute('aria-checked', 'true');
      onChange(v);
    });
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(v === value));
    row.append(b);
    return b;
  });
  f.insertBefore(row, f.children[1] ?? null);
  return f;
}

/** A 0..1 bar with a label (the garage's car stats); what upgrades add over `base` shows amber. */
export function statBar(label: string, value: number, base = value) {
  const r = el('div', 'stat-bar');
  const l = el('span');
  l.textContent = label;
  const bar = el('div', 'bar');
  const gain = el('i', 'gain');
  gain.style.width = `${Math.round(value * 100)}%`;
  const v = el('i');
  v.style.width = `${Math.round(Math.min(base, value) * 100)}%`;
  bar.append(gain, v);
  r.append(l, bar);
  return r;
}

/** Credits with the cent-sign the game uses for its currency. */
export function money(n: number) {
  return `¢${Math.round(n).toLocaleString('en-US')}`;
}
