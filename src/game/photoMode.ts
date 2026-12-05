// Photo mode's hands on the camera: drags and the wheel on the canvas, the keys, and a controller
// (left stick moves, right stick swings around, triggers go down and up, bumpers zoom,
// A saves, B goes back, Y hides the panel).

import type * as THREE from 'three';
import { PhotoCamera } from './photoCam';
import type { Input } from '../core/input';

const MOVE = 5; // m/s at 8 m from the target
const DEADZONE = 0.15;

export interface PadPresses {
  save: boolean;
  back: boolean;
}

export class PhotoDriver {
  readonly cam = new PhotoCamera();
  active = false;
  private drag: { id: number; x: number; y: number; look: boolean } | null = null;
  private padPrev: boolean[] = [];

  constructor(private canvas: HTMLCanvasElement, private input: Input) {
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.active || this.drag) return;
      (document.activeElement as HTMLElement | null)?.blur();
      const look = e.button === 2 || (e.button === 0 && (e.shiftKey || e.ctrlKey || e.altKey));
      if (e.button !== 0 && e.button !== 2) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, look };
      canvas.setPointerCapture(e.pointerId);
      document.body.classList.add('dragging');
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!this.active || !d || e.pointerId !== d.id) return;
      // a drag the height of the window turns the camera half way round
      const k = Math.PI / Math.max(300, innerHeight);
      const dx = (e.clientX - d.x) * k, dy = (e.clientY - d.y) * k;
      d.x = e.clientX;
      d.y = e.clientY;
      if (d.look) this.cam.look(dx * 0.6, dy * 0.6);
      else this.cam.orbit(dx, dy);
    });
    const end = (e: PointerEvent) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      this.drag = null;
      document.body.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      this.cam.zoom(Math.exp(Math.max(-300, Math.min(300, px)) * 0.0011));
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
  }

  /** Start from the game camera. */
  begin(camera: THREE.PerspectiveCamera, car: THREE.Vector3) {
    this.cam.begin(camera, car);
    this.active = true;
    this.drag = null;
    // buttons held on the way in (the one that opened photo mode) don't count as presses
    const p = this.input.gamepad();
    this.padPrev = p ? p.buttons.map((b) => b.pressed) : [];
  }

  end() {
    this.active = false;
    this.drag = null;
    document.body.classList.remove('dragging');
  }

  /** Keys and the controller, once a frame. */
  update(dt: number): PadPresses {
    const out = { save: false, back: false };
    if (!this.active) return out;
    const k = (...codes: string[]) => codes.some((c) => this.input.isDown(c));
    let fwd = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0);
    let right = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0);
    let up = (k('KeyE', 'PageUp') ? 1 : 0) - (k('KeyQ', 'PageDown') ? 1 : 0);
    let speed = k('ShiftLeft', 'ShiftRight') ? 3.5 : 1;
    const p = this.input.gamepad();
    if (p) {
      const dz = (v = 0) => (Math.abs(v) < DEADZONE ? 0 : (v - Math.sign(v) * DEADZONE) / (1 - DEADZONE));
      fwd -= dz(p.axes[1]);
      right += dz(p.axes[0]);
      up += (p.buttons[7]?.value ?? 0) - (p.buttons[6]?.value ?? 0);
      const rx = dz(p.axes[2]), ry = dz(p.axes[3]);
      if (rx || ry) this.cam.orbit(rx * 2.4 * dt, ry * 1.6 * dt);
      if (p.buttons[4]?.pressed) this.cam.zoom(Math.exp(1.2 * dt));
      if (p.buttons[5]?.pressed) this.cam.zoom(Math.exp(-1.2 * dt));
      if (p.buttons[10]?.pressed) speed = 3.5;
      const edge = (i: number) => {
        const now = !!p.buttons[i]?.pressed;
        const was = !!this.padPrev[i];
        this.padPrev[i] = now;
        return now && !was;
      };
      out.save = edge(0);
      out.back = edge(1);
    }
    if (fwd || right || up) {
      const m = MOVE * speed * Math.max(0.35, this.cam.dist / 8) * dt;
      this.cam.move(fwd * m, right * m, up * m);
    }
    return out;
  }
}
