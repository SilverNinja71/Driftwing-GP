// The 15-second trailer: plays over the live title scene the first time the game is opened, and
// again from Credits. Any key, click, tap or pad button skips it. It is DOM and CSS animation over
// the 3D view (no video file): letterbox bars and a slow push-in on the canvas, the logo built
// piece by piece, three feature beats, every route as a slanted card in a cascading grid, then
// the logo again. The cards are photos of each route (public/trailer/<route>.webp, made by
// scripts/trailer/capture-cards.mjs); a card whose photo is missing shows its city's colours.
//
// Timeline (s): 0-3 logo build | 3-7.2 DRIFT / FLY / WIN | 7.2-12.4 the route grid | 12.4-15 end card.

import { el, LOGO_SVG } from './dom';

export interface TrailerCard {
  route: string;
  name: string;
  city: string;
}

export const TRAILER_SECONDS = 15;
const SEEN_KEY = 'driftwing.trailerSeen';

/** Whether this browser has seen the trailer (storage can be missing or throw: then it hasn't). */
export function trailerSeen(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}

function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode: it plays again next time */ }
}

const BEATS: [string, string][] = [
  ['DRIFT', 'Real slides fill your nitro'],
  ['FLY', 'Hit the wing gates and take off'],
  ['WIN', 'Beat your rivals in every city'],
];

/** A colour pair per city, for a card whose photo hasn't loaded. */
const CITY_TINT: Record<string, [string, string]> = {
  japan: ['#c0392b', '#f5b041'], amazon: ['#1e8449', '#f4d03f'], rome: ['#a04000', '#f0b27a'],
  everest: ['#2e4053', '#d6eaf8'], newyork: ['#1b2631', '#f1c40f'], baycity: ['#922b21', '#f5cba7'],
  wildwest: ['#873600', '#f8c471'], madrid: ['#b03a2e', '#f9e79f'], greece: ['#1f618d', '#fdfefe'],
  venice: ['#117864', '#f5b7b1'],
};

export class Trailer {
  private root: HTMLDivElement | null = null;
  private timers: number[] = [];
  private done: (() => void) | null = null;
  private onKey = (e: Event) => { e.preventDefault(); e.stopPropagation(); this.finish(); };
  private padTimer = 0;

  constructor(private parent: HTMLElement, private canvas: HTMLCanvasElement, private cards: TrailerCard[]) {}

  get playing() { return !!this.root; }

  /** Play it; `onDone` runs once it ends or is skipped. */
  play(onDone: () => void) {
    if (this.root) return;
    this.done = onDone;
    markSeen();
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = this.root = el('div', `trailer${reduce ? ' reduced' : ''}`);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Driftwing GP trailer. Press any key to skip.');

    // cinematic frame: letterbox bars, a vignette, a light sweep
    root.append(el('div', 'tr-bar top'), el('div', 'tr-bar bottom'), el('div', 'tr-vignette'), el('div', 'tr-flash'));

    // 1. the logo, built: the wing, then the word, then the badge (each a part of LOGO_SVG)
    const logo = el('div', 'tr-logo', LOGO_SVG);
    const glint = el('div', 'tr-glint');
    logo.append(glint);
    const tag = el('div', 'tr-tagline');
    tag.textContent = 'Chase the sun around the world';
    const intro = el('div', 'tr-scene tr-intro');
    intro.append(logo, tag);

    // 2. three feature beats
    const beats = el('div', 'tr-scene tr-beats');
    BEATS.forEach(([word, line], i) => {
      const b = el('div', `tr-beat b${i}`);
      const w = el('div', 'tr-word');
      w.textContent = word;
      const l = el('div', 'tr-line');
      l.textContent = line;
      b.append(el('div', 'tr-streak'), w, l);
      beats.append(b);
    });

    // 3. the route grid: slanted cards, a photo each, cascading in
    const gridScene = el('div', 'tr-scene tr-gridscene');
    const head = el('div', 'tr-gridhead');
    head.innerHTML = '<b>20</b> routes <span>·</span> <b>10</b> cities';
    const grid = el('div', 'tr-grid');
    this.cards.forEach((c, i) => {
      const card = el('div', 'tr-card');
      card.style.setProperty('--i', String(i));
      const [a, b] = CITY_TINT[c.city] ?? ['#223', '#88a'];
      card.style.setProperty('--ta', a);
      card.style.setProperty('--tb', b);
      const img = el('div', 'tr-card-img');
      const pic = new Image();
      pic.decoding = 'async';
      pic.onload = () => { img.style.backgroundImage = `url(${pic.src})`; card.classList.add('loaded'); };
      pic.src = `./trailer/${c.route}.webp`;
      const label = el('div', 'tr-card-label');
      const n = el('b');
      n.textContent = c.name;
      const city = el('span');
      city.textContent = c.city === 'baycity' ? 'San Francisco' : c.city === 'newyork' ? 'New York' : c.city === 'wildwest' ? 'Wild West' : c.city[0].toUpperCase() + c.city.slice(1);
      label.append(n, city);
      card.append(img, label);
      grid.append(card);
    });
    gridScene.append(head, grid);

    // 4. the end card
    const end = el('div', 'tr-scene tr-end');
    const endLogo = el('div', 'tr-endlogo', LOGO_SVG);
    const cta = el('div', 'tr-cta');
    cta.textContent = 'Press any key';
    end.append(endLogo, cta);

    const skip = el('div', 'tr-skip');
    skip.textContent = 'Press any key to skip ›';
    root.append(intro, beats, gridScene, end, skip);
    this.parent.append(root);

    // the live 3D view behind: a slow push-in, with a cut to a closer framing on each beat
    this.canvas.classList.add('tr-canvas');

    // skip on any input, after a beat so the click that opened it from Credits doesn't close it
    this.timers.push(window.setTimeout(() => {
      addEventListener('keydown', this.onKey, true);
      addEventListener('pointerdown', this.onKey, true);
      this.padTimer = window.setInterval(() => {
        for (const p of navigator.getGamepads?.() ?? []) if (p?.buttons.some((b) => b.pressed)) { this.finish(); return; }
      }, 100);
    }, 250));
    this.timers.push(window.setTimeout(() => this.finish(), (reduce ? 4 : TRAILER_SECONDS) * 1000));
    // start the CSS timeline on the next frame, so every animation starts together
    requestAnimationFrame(() => root.classList.add('run'));
  }

  /** End now (skipped or played out): fade out and hand back to the title. */
  finish() {
    const root = this.root;
    if (!root) return;
    this.root = null;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    clearInterval(this.padTimer);
    removeEventListener('keydown', this.onKey, true);
    removeEventListener('pointerdown', this.onKey, true);
    root.classList.add('out');
    this.canvas.classList.add('tr-canvas-out');
    window.setTimeout(() => {
      root.remove();
      this.canvas.classList.remove('tr-canvas', 'tr-canvas-out');
    }, 450);
    const d = this.done;
    this.done = null;
    d?.();
  }
}
