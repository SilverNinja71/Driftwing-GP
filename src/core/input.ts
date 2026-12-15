// Keyboard, mouse and gamepad. Driving values are zeroed whenever a menu is open
// (lesson from the last prototype: keys must never drive the car while paused).

import type { Settings } from './save';
import type { VehicleAssists } from '../car/physics';
import { clamp, lerp } from './math';

export type Action =
  | 'throttle' | 'brake' | 'left' | 'right' | 'handbrake' | 'nitro'
  | 'camera' | 'respawn' | 'restart' | 'rewind' | 'pause' | 'photo' | 'hud';

export const ACTION_LABELS: Record<Action, string> = {
  throttle: 'Accelerate', brake: 'Brake / reverse', left: 'Steer left', right: 'Steer right',
  handbrake: 'Handbrake (drift)', nitro: 'Nitro', camera: 'Change camera', respawn: 'Respawn at checkpoint',
  restart: 'Restart event', rewind: 'Rewind (hold)', pause: 'Pause', photo: 'Photo mode', hud: 'Hide HUD',
};

/** The controller's buttons for the same actions (standard mapping), for tips and help. */
export const PAD_LABELS: Record<Action, string> = {
  throttle: 'RT', brake: 'LT', left: 'Left stick', right: 'Left stick', handbrake: 'A', nitro: 'LB',
  camera: 'Y', respawn: 'D-pad ↑', restart: 'Back', rewind: 'X', pause: 'Start', photo: 'D-pad ↓', hud: '—',
};

export const DEFAULT_KEYS: Record<Action, string[]> = {
  throttle: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  handbrake: ['Space'],
  // (not Space: that's the handbrake, so every drift would burn the bar the drift fills)
  nitro: ['KeyN', 'ShiftLeft'],
  camera: ['KeyC'],
  respawn: ['KeyR'],
  restart: ['Enter'],
  rewind: ['KeyQ', 'Backspace'],
  pause: ['Escape', 'KeyP'],
  photo: ['KeyF'],
  hud: ['KeyH'],
};

/** How many keys each action can have: Settings → Controls shows this many for every action. */
export const KEY_SLOTS = 2;

export interface DriveInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1 (raw, left negative)
  handbrake: boolean;
  /** nitro held (the action is 'nitro'; the race, the AI, replays and tests know it as wing) */
  wing: boolean;
  analogSteer: boolean; // true when steer came from a stick
}

const PAD_DEADZONE = 0.12;

/** The stick's steering for an axis value: past the dead zone, a blend of s² (fine control near
 *  the centre) and s. Sensitivity 1 is the curve the game always had (60 % s²); more sensitivity
 *  makes it straighter, so the car turns sooner. Full lock stays full lock. */
export function padSteer(ax: number, sens = 1): number {
  if (Math.abs(ax) <= PAD_DEADZONE) return 0;
  const s = (Math.abs(ax) - PAD_DEADZONE) / (1 - PAD_DEADZONE);
  const w = clamp(0.6 - 0.5 * (sens - 1), 0.35, 0.85);
  return Math.sign(ax) * s * s * w + Math.sign(ax) * s * (1 - w);
}

/** The player's driving aids from the settings. Keyboard sensitivity turns the wheels further and
 *  winds them on faster (1 is the game's old feel); the stick has its own sensitivity. */
export function playerAssists(s: Pick<Settings, 'tcs' | 'stability' | 'steerSensitivity' | 'padSteerSensitivity'>): VehicleAssists {
  return {
    tcs: s.tcs,
    stability: s.stability,
    steerSensitivity: s.steerSensitivity,
    steerRate: lerp(0.7, 1.3, s.steerSensitivity - 0.5),
    padSteerSensitivity: s.padSteerSensitivity,
  };
}

export class Input {
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  private down = new Set<string>();
  private pressedQueue: Action[] = [];
  private padPrev: boolean[] = [];
  blocked = false;
  usingPad = false;
  /** Settings → Driving → the gamepad's steering sensitivity (shapes the stick's curve) */
  padSensitivity = 1;
  /** a menu is up and the controller is moving round it: only Start keeps its race meaning */
  menuPad = false;
  /** the on-screen Nitro button is held (touch screens) */
  touchNitro = false;
  /** pad buttons held when the race took over (the A that pressed Drive): ignored until let go */
  private padIgnore = new Set<number>();
  /** Called with the raw code of the next key, for remapping. */
  captureNext: ((code: string) => void) | null = null;

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => this.onKey(e, true));
    target.addEventListener('keyup', (e) => this.onKey(e, false));
    target.addEventListener('blur', () => this.down.clear());
  }

  private onKey(e: KeyboardEvent, isDown: boolean) {
    if (isDown && this.captureNext) {
      e.preventDefault();
      const cb = this.captureNext;
      this.captureNext = null;
      cb(e.code);
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const code = e.code;
    const action = this.actionFor(code);
    // Keep the page from scrolling or the browser from navigating back.
    if (action && ['handbrake', 'rewind', 'throttle', 'brake', 'left', 'right'].includes(action)) e.preventDefault();
    if (isDown) {
      if (!this.down.has(code) && action) this.pressedQueue.push(action);
      this.down.add(code);
      this.usingPad = false;
    } else {
      this.down.delete(code);
    }
  }

  actionFor(code: string): Action | null {
    for (const a in this.keys) if (this.keys[a as Action].includes(code)) return a as Action;
    return null;
  }

  /** A raw key, whatever it is bound to (photo mode's camera keys). */
  isDown(code: string) {
    return this.down.has(code);
  }

  held(a: Action) {
    for (const c of this.keys[a]) if (this.down.has(c)) return true;
    return false;
  }

  /** Edge-triggered actions since the last call. */
  consume(): Action[] {
    this.pollPadEdges();
    const q = this.pressedQueue;
    this.pressedQueue = [];
    return q;
  }

  clearHeld() {
    this.down.clear();
  }

  gamepad(): Gamepad | null {
    return this.pad();
  }

  private pad(): Gamepad | null {
    if (!navigator.getGamepads) return null;
    for (const p of navigator.getGamepads()) if (p && p.connected) return p;
    return null;
  }

  private pollPadEdges() {
    const p = this.pad();
    if (!p) return;
    const map: [number, Action][] = [
      [3, 'camera'], [2, 'rewind'], [9, 'pause'], [8, 'restart'], [12, 'respawn'], [13, 'photo'],
    ];
    for (const [i, a] of map) {
      const b = !!p.buttons[i]?.pressed;
      if (b && !this.padPrev[i] && (!this.menuPad || a === 'pause')) { this.pressedQueue.push(a); this.usingPad = true; }
      this.padPrev[i] = b;
    }
  }

  /** A and B (the menu's press and back) held right now do nothing in the race until they're
   *  let go, so the A that pressed Drive doesn't pull the handbrake. Triggers stay live. */
  holdOff() {
    this.padIgnore.clear();
    const p = this.pad();
    if (p) for (const i of [0, 1]) if (p.buttons[i]?.pressed) this.padIgnore.add(i);
  }

  /** a pad button's value, 0 while it's being ignored */
  private padValue(p: Gamepad, i: number) {
    const b = p.buttons[i];
    const v = b ? Math.max(b.value, b.pressed ? 1 : 0) : 0;
    if (v <= 0.05) { this.padIgnore.delete(i); return 0; }
    return this.padIgnore.has(i) ? 0 : v;
  }

  padRewindHeld() {
    const p = this.pad();
    return !!p && this.padValue(p, 2) > 0.5;
  }

  drive(): DriveInput {
    const out: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    if (this.blocked) return out;
    out.throttle = this.held('throttle') ? 1 : 0;
    out.brake = this.held('brake') ? 1 : 0;
    out.steer = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    out.handbrake = this.held('handbrake');
    out.wing = this.held('nitro') || this.touchNitro;
    const p = this.pad();
    if (p) {
      const ax = p.axes[0] ?? 0;
      const rt = this.padValue(p, 7);
      const lt = this.padValue(p, 6);
      const a = this.padValue(p, 0) > 0.5, b = this.padValue(p, 1) > 0.5, lb = this.padValue(p, 4) > 0.5, rb = this.padValue(p, 5) > 0.5;
      if (Math.abs(ax) > PAD_DEADZONE || rt > 0.05 || lt > 0.05 || a || lb || rb || b) this.usingPad = true;
      if (Math.abs(ax) > PAD_DEADZONE) {
        out.steer = padSteer(ax, this.padSensitivity);
        out.analogSteer = true;
      }
      out.throttle = Math.max(out.throttle, rt);
      out.brake = Math.max(out.brake, lt);
      out.handbrake ||= a;
      out.wing ||= lb || rb || b;
    }
    return out;
  }
}
