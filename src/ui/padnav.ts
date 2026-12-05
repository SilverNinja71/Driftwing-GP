// Menus with a controller. The d-pad or left stick moves the focus to the nearest control that
// way, A presses it, B goes back, LB and RB change tab and the right stick scrolls. A focused
// slider takes left and right. A button already held when a menu opens (the A that was holding a
// drift as the race finished) counts only once it has been let go.

export type Dir = 'up' | 'down' | 'left' | 'right';
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

const FOCUSABLE = 'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';
/** stick travel that counts as a push, and (lower) that keeps one going */
const STICK_ON = 0.55, STICK_HOLD = 0.35;
/** auto-repeat while a direction is held (s) */
const FIRST_REPEAT = 0.38, REPEAT = 0.11;
/** a slider crosses its whole range in at most this many presses */
const SLIDER_PRESSES = 40;

export interface Box { left: number; right: number; top: number; bottom: number }

/** How far b is from a when moving dir: Infinity when it isn't that way. It must lie past a's
 *  edge that way, or share a's row (column) and sit further on. Then: the distance along the
 *  move, plus three times any sideways gap; ties go to the better-aligned one. */
export function navScore(a: Box, b: Box, dir: Dir) {
  const vertical = dir === 'up' || dir === 'down';
  const s = dir === 'down' || dir === 'right' ? 1 : -1;
  const ac = vertical ? (a.top + a.bottom) / 2 : (a.left + a.right) / 2;
  const bc = vertical ? (b.top + b.bottom) / 2 : (b.left + b.right) / 2;
  const past = vertical
    ? (s > 0 ? b.top >= a.bottom - 4 : b.bottom <= a.top + 4)
    : (s > 0 ? b.left >= a.right - 4 : b.right <= a.left + 4);
  const shared = vertical
    ? Math.min(a.right, b.right) > Math.max(a.left, b.left)
    : Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
  if (!past && !(shared && (bc - ac) * s > 1)) return Infinity;
  const along = vertical
    ? Math.max(0, s > 0 ? b.top - a.bottom : a.top - b.bottom)
    : Math.max(0, s > 0 ? b.left - a.right : a.left - b.right);
  const gap = vertical
    ? Math.max(0, b.left - a.right, a.left - b.right)
    : Math.max(0, b.top - a.bottom, a.top - b.bottom);
  // columns line up on their left edges; rows on their middles
  const align = vertical ? Math.abs(b.left - a.left) : Math.abs((b.top + b.bottom) / 2 - (a.top + a.bottom) / 2);
  return along + gap * 3 + align * 0.05;
}

export class PadNav {
  private prev: boolean[] = [];
  private dir: Dir | null = null;
  private repeatIn = 0;
  private active = false;
  /** the last move, so pushing straight back returns to where it came from */
  private lastMove: { from: HTMLElement; to: HTMLElement; dir: Dir } | null = null;

  constructor() {
    // the controller's focus ring goes as soon as the mouse or keyboard takes over
    const off = () => document.body.classList.remove('pad-nav');
    addEventListener('pointerdown', off, true);
    addEventListener('keydown', off, true);
  }

  /** Call every frame with the menu on screen (null while racing, in photo mode or a replay).
   *  back: what B does there. Returns true when the controller did something. */
  update(dt: number, pad: Gamepad | null, scope: HTMLElement | null, back: () => void): boolean {
    if (!pad || !scope) {
      this.active = false;
      return false;
    }
    const now = Array.from(pad.buttons, (b) => b.pressed || b.value > 0.5);
    const dir = this.readDir(pad, now);
    if (!this.active) {
      // whatever is held as the menu opens waits to be let go
      this.active = true;
      this.prev = now;
      this.dir = dir;
      this.repeatIn = Infinity;
      return false;
    }
    const prev = this.prev;
    this.prev = now;
    const pressed = (i: number) => !!now[i] && !prev[i];
    let used = false;
    if (dir !== this.dir) {
      this.dir = dir;
      this.repeatIn = FIRST_REPEAT;
      if (dir) { this.move(dir, scope); used = true; }
    } else if (dir && (this.repeatIn -= dt) <= 0) {
      this.repeatIn = REPEAT;
      this.move(dir, scope);
      used = true;
    }
    if (pressed(0)) { this.press(scope); used = true; }
    if (pressed(1)) { back(); used = true; }
    if (pressed(4)) { this.tab(scope, -1); used = true; }
    if (pressed(5)) { this.tab(scope, 1); used = true; }
    const ry = pad.axes[3] ?? 0;
    if (Math.abs(ry) > 0.2) {
      const box = this.scroller(scope);
      if (box) box.scrollTop += Math.sign(ry) * (Math.abs(ry) - 0.2) * 1100 * dt;
      used = true;
    }
    return used;
  }

  private readDir(p: Gamepad, b: boolean[]): Dir | null {
    if (b[12]) return 'up';
    if (b[13]) return 'down';
    if (b[14]) return 'left';
    if (b[15]) return 'right';
    const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0;
    const d: Dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
    const m = Math.max(Math.abs(x), Math.abs(y));
    return m >= STICK_ON || (m >= STICK_HOLD && d === this.dir) ? d : null;
  }

  private candidates(scope: HTMLElement) {
    return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((e) =>
      !(e as HTMLButtonElement).disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
  }

  /** where the focus starts when nothing in the menu has it: the main button, else the first */
  private home(scope: HTMLElement, list: HTMLElement[]) {
    return list.find((e) => e.classList.contains('primary')) ?? list[0] ?? null;
  }

  private current(scope: HTMLElement, list: HTMLElement[]) {
    const a = document.activeElement as HTMLElement | null;
    return a && scope.contains(a) && list.includes(a) ? a : null;
  }

  private move(dir: Dir, scope: HTMLElement) {
    const list = this.candidates(scope);
    const cur = this.current(scope, list);
    if (!cur) { this.focus(this.home(scope, list)); return; }
    if (cur instanceof HTMLInputElement && cur.type === 'range' && (dir === 'left' || dir === 'right')) {
      this.nudge(cur, dir === 'right' ? 1 : -1);
      return;
    }
    const last = this.lastMove;
    if (last && last.to === cur && last.dir === OPPOSITE[dir] && list.includes(last.from)) {
      this.lastMove = { from: cur, to: last.from, dir };
      this.focus(last.from);
      return;
    }
    const a = cur.getBoundingClientRect();
    let best: HTMLElement | null = null, bestScore = Infinity;
    for (const c of list) {
      if (c === cur) continue;
      const s = navScore(a, c.getBoundingClientRect(), dir);
      if (s < bestScore) { bestScore = s; best = c; }
    }
    if (best) {
      this.lastMove = { from: cur, to: best, dir };
      this.focus(best);
    } else if (dir === 'up' || dir === 'down') {
      // nothing further that way: show the rest of a long page (the credits)
      const box = this.scroller(scope);
      if (box) box.scrollTop += dir === 'down' ? 160 : -160;
    }
  }

  private press(scope: HTMLElement) {
    const list = this.candidates(scope);
    const cur = this.current(scope, list);
    if (!cur) { this.focus(this.home(scope, list)); return; }
    if (cur instanceof HTMLInputElement && cur.type === 'range') return;
    document.body.classList.add('pad-nav');
    cur.click();
  }

  private tab(scope: HTMLElement, step: number) {
    const tabs = Array.from(scope.querySelectorAll<HTMLElement>('[role="tab"]')).filter((t) => t.getClientRects().length > 0);
    if (!tabs.length) return;
    const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    const j = Math.min(tabs.length - 1, Math.max(0, i + step));
    if (j === i) return;
    tabs[j].click();
    this.focus(tabs[j]);
  }

  private nudge(r: HTMLInputElement, sign: number) {
    const min = Number(r.min || 0), max = Number(r.max || 100), step = Number(r.step) || 1;
    const steps = Math.max(1, Math.round((max - min) / step / SLIDER_PRESSES));
    const was = Number(r.value);
    const v = Math.min(max, Math.max(min, was + sign * steps * step));
    if (v === was) return;
    r.value = String(v);
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** the box that scrolls: around the focus, else the page's body or the sheet */
  private scroller(scope: HTMLElement) {
    const ok = (e: HTMLElement) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY);
    for (let e = document.activeElement as HTMLElement | null; e && scope.contains(e); e = e.parentElement) if (ok(e)) return e;
    for (const e of scope.querySelectorAll<HTMLElement>('.page-body, .sheet')) if (ok(e)) return e;
    return ok(scope) ? scope : null;
  }

  private focus(e: HTMLElement | null) {
    if (!e) return;
    document.body.classList.add('pad-nav');
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
