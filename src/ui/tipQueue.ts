// The race's one-line tips (A8), one on screen at a time. Urgent tips (a ramp, a wing gate, the
// flight) jump the queue and take the screen; a tip whose moment has passed is dropped from the
// queue and taken off the screen; and a long tip waits while a ramp or a gate is just ahead, so it
// neither hides that tip nor gets cut off by it. Pure TypeScript (no DOM): main.ts gives it the
// HUD's tip line and the save.

export interface Tip {
  key: string;
  html: string;
  /** seconds on screen */
  seconds: number;
  /** urgent: jumps the queue, and replaces the tip on screen */
  first: boolean;
  /** its moment has passed */
  expired: () => boolean;
}

/** Where a tip shows: the HUD's tip line. */
export interface TipLine {
  /** seconds the tip on screen has left (0: none showing) */
  readonly tipLeft: number;
  showTip(html: string, seconds: number): void;
  hideTip(): void;
}

/** A tip an urgent one replaces goes to the back of the queue, unless it was up this long (s). */
export const TIP_READ = 1.5;
/** A tip this long (s) or longer, unless urgent, waits while a ramp or a gate is closer than
 *  TIP_CLEAR seconds of travel. */
export const TIP_LONG = 3;
export const TIP_CLEAR = 4;

export class TipQueue {
  readonly queue: Tip[] = [];
  /** the tip on screen, if any */
  now: Tip | null = null;
  private shownAt = 0;

  /** `seen`: shown before (in this save); `markSeen`: record that it shows. */
  constructor(private line: TipLine, private seen: (key: string) => boolean, private markSeen: (key: string) => void) {}

  /** Forget every tip and clear the screen (a new race). */
  clear() {
    this.queue.length = 0;
    this.now = null;
    this.line.hideTip();
  }

  /** Queue a tip: nothing if it has shown before, or is showing or queued. */
  add(tip: Tip, clock: number) {
    if (this.seen(tip.key) || this.now?.key === tip.key || this.queue.some((q) => q.key === tip.key)) return;
    if (!tip.first) {
      this.queue.push(tip);
      return;
    }
    const now = this.showing();
    if (now) {
      // the tip it replaces comes back after the rest, unless it was up long enough to read
      if (clock - this.shownAt < TIP_READ && !now.expired()) this.queue.push(now);
      this.line.hideTip();
      this.now = null;
    }
    this.queue.unshift(tip);
  }

  /** Every frame while racing: drop lapsed tips, take the one on screen off when its moment has
   *  passed, and show the next once the line is free. `clearFor`: seconds of travel to the next
   *  ramp or wing gate (Infinity: none ahead). */
  pump(clock: number, clearFor = Infinity) {
    for (let k = this.queue.length - 1; k >= 0; k--) if (this.queue[k].expired()) this.queue.splice(k, 1);
    const now = this.showing();
    if (now) {
      if (!now.expired()) return;
      this.line.hideTip();
    }
    this.now = null;
    const k = this.queue.findIndex((q) => q.first || q.seconds < TIP_LONG || clearFor >= TIP_CLEAR);
    if (k < 0) return;
    const [q] = this.queue.splice(k, 1);
    this.markSeen(q.key);
    this.now = q;
    this.shownAt = clock;
    this.line.showTip(q.html, q.seconds);
  }

  private showing() {
    return this.now && this.line.tipLeft > 0 ? this.now : null;
  }
}
