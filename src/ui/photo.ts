// Photo mode's screen: the panel of camera, lens and look settings on the right, the frame and
// thirds guides over the scene, the key help, and the picture a saved photo is drawn into.

import { el, button } from './dom';
import { tabs, slider, toggle, segmented, type Tabs } from './menu';
import { FRAMES, cropRect, type FrameId } from '../game/photoCam';
import { clockLabel } from '../game/career';

export interface PhotoSettings {
  fov: number;
  /** degrees */
  roll: number;
  hour: number;
  /** exposure in stops */
  ev: number;
  dof: boolean;
  focusCar: boolean;
  /** manual focus distance, m */
  focus: number;
  /** 0..1 */
  blur: number;
  /** grade filter id (see post.ts) */
  filter: number;
  vignette: number;
  frame: FrameId;
  grid: boolean;
  stamp: boolean;
}

export function defaultPhotoSettings(): PhotoSettings {
  return { fov: 45, roll: 0, hour: 12, ev: 0, dof: false, focusCar: true, focus: 8, blur: 0.5, filter: 0, vignette: 0.5, frame: 'full', grid: true, stamp: true };
}

/** The filters, in the grade shader's numbering. */
export const PHOTO_FILTERS: [number, string][] = [[0, 'None'], [4, 'Vivid'], [2, 'Warm film'], [3, 'Chrome'], [5, 'Matte'], [1, 'Mono']];

/** Focus slider: 0..1 maps to 0.5 m … 120 m on a log scale. */
const FOCUS_MIN = 0.5, FOCUS_MAX = 120;
const toFocus = (u: number) => FOCUS_MIN * (FOCUS_MAX / FOCUS_MIN) ** u;
const fromFocus = (d: number) => Math.log(Math.min(FOCUS_MAX, Math.max(FOCUS_MIN, d)) / FOCUS_MIN) / Math.log(FOCUS_MAX / FOCUS_MIN);
const metres = (d: number) => `${d < 10 ? d.toFixed(1) : Math.round(d)} m`;

export interface PhotoContext {
  settings: PhotoSettings;
  changed: (key: keyof PhotoSettings) => void;
  resetCamera: () => void;
  save: () => void;
  back: () => void;
  /** the name of the key bound to an action, for the help line */
  keyFor: (action: 'hud' | 'pause' | 'photo') => string;
}

export class PhotoPanel {
  readonly root: HTMLDivElement;
  private panel: HTMLDivElement;
  private keys: HTMLDivElement;
  private frameBox: HTMLDivElement;
  private flash: HTMLDivElement;
  private tabs: Tabs;
  private tab = 0;
  private body: HTMLDivElement;
  private saveBtn: HTMLButtonElement;
  private savedLine: HTMLDivElement;
  private focusSlider: ReturnType<typeof slider> | null = null;
  private focusToggle: ReturnType<typeof toggle> | null = null;
  private shownFocus = -1;
  private savedTimer = 0;
  clean = false;

  constructor(parent: HTMLElement, private ctx: PhotoContext) {
    this.root = el('div', 'photo hidden');
    const mask = el('div', 'photo-mask');
    this.frameBox = el('div', 'photo-frame');
    mask.append(this.frameBox);
    this.flash = el('div', 'photo-flash');
    this.panel = el('div', 'photo-panel');
    const head = el('div', 'photo-head');
    const h1 = el('h1');
    h1.textContent = 'Photo mode';
    head.append(button('Back', 'btn btn-back', () => ctx.back()), h1);
    this.tabs = tabs(['Camera', 'Lens', 'Look'], (i) => { this.tab = i; this.render(); });
    this.body = el('div', 'photo-body');
    this.saveBtn = button('Save photo', 'btn primary btn-save', () => ctx.save());
    this.savedLine = el('div', 'photo-saved');
    this.savedLine.setAttribute('role', 'status');
    const foot = el('div', 'photo-foot');
    foot.append(this.saveBtn, this.savedLine);
    this.panel.append(head, this.tabs.root, this.body, foot);
    this.keys = el('div', 'photo-keys');
    this.root.append(mask, this.flash, this.panel, this.keys);
    parent.append(this.root);
    addEventListener('resize', () => this.layoutFrame());
  }

  show() {
    this.clean = false;
    this.root.classList.remove('hidden', 'clean');
    this.render();
    this.saveBtn.focus({ preventScroll: true });
  }

  hide() {
    this.root.classList.add('hidden');
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }

  /** H: hide the panel to see the whole frame, and back. */
  toggleClean() {
    this.clean = !this.clean;
    if (this.clean) (document.activeElement as HTMLElement | null)?.blur();
    this.root.classList.toggle('clean', this.clean);
    this.renderKeys();
    this.layoutFrame();
  }

  busy(on: boolean) {
    this.saveBtn.disabled = on;
    this.saveBtn.firstElementChild!.textContent = on ? 'Saving…' : 'Save photo';
  }

  /** The shutter flash and the file name. */
  saved(name: string) {
    this.flash.classList.remove('go');
    void this.flash.offsetWidth;
    this.flash.classList.add('go');
    this.savedLine.textContent = `Saved ${name}`;
    clearTimeout(this.savedTimer);
    this.savedTimer = window.setTimeout(() => { this.savedLine.textContent = ''; }, 6000);
  }

  failed(message: string) {
    this.savedLine.textContent = message;
  }

  /** While focus follows the car, the focus slider shows where it is. */
  syncFocus(d: number) {
    if (!this.focusSlider || Math.abs(d - this.shownFocus) < 0.05) return;
    this.shownFocus = d;
    this.focusSlider.setValue(fromFocus(d));
  }

  /** Values changed from outside the panel (a reset): draw it again. */
  refresh() {
    this.render();
  }

  private render() {
    this.tabs.set(this.tab);
    this.body.innerHTML = '';
    this.focusSlider = null;
    this.focusToggle = null;
    this.shownFocus = -1;
    [this.camera, this.lens, this.look][this.tab].call(this);
    // a slider let go of with the mouse hands the keys back to the camera
    for (const input of this.body.querySelectorAll('input')) input.addEventListener('pointerup', () => input.blur());
    this.renderKeys();
    this.layoutFrame();
  }

  private set<K extends keyof PhotoSettings>(key: K, value: PhotoSettings[K]) {
    this.ctx.settings[key] = value;
    this.ctx.changed(key);
  }

  private camera() {
    const s = this.ctx.settings;
    const reset = button('Reset camera', 'btn btn-small', () => { this.ctx.resetCamera(); this.render(); });
    this.body.append(
      slider({ label: 'Field of view', min: 15, max: 100, step: 1, value: Math.round(s.fov), format: (v) => `${v}°`, onInput: (v) => this.set('fov', v) }),
      slider({ label: 'Tilt', min: -45, max: 45, step: 1, value: s.roll, format: (v) => `${v}°`, onInput: (v) => this.set('roll', v) }),
      slider({ label: 'Time of day', min: 0, max: 24, step: 1 / 12, value: s.hour, format: clockLabel, onInput: (v) => this.set('hour', v),
        hint: 'Move the sun. The light, sky and shadows follow.' }),
      slider({ label: 'Exposure', min: -2, max: 2, step: 0.1, value: s.ev, format: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} EV`, onInput: (v) => this.set('ev', v) }),
      reset,
    );
  }

  private lens() {
    const s = this.ctx.settings;
    const focus = slider({
      label: 'Focus distance', min: 0, max: 1, step: 0.001, value: fromFocus(s.focus), format: (u) => metres(toFocus(u)),
      onInput: (u) => {
        s.focus = toFocus(u);
        if (s.focusCar) { s.focusCar = false; this.focusToggle?.setOn(false); this.ctx.changed('focusCar'); }
        this.ctx.changed('focus');
      },
    });
    const onCar = toggle('Focus on the car', s.focusCar, (v) => this.set('focusCar', v), 'Keeps the car sharp wherever the camera goes.');
    this.focusSlider = focus;
    this.focusToggle = onCar;
    this.body.append(
      toggle('Depth of field', s.dof, (v) => this.set('dof', v), 'Blurs what is nearer or further than the focus.'),
      onCar,
      focus,
      slider({ label: 'Blur', min: 0, max: 1, step: 0.01, value: s.blur, format: (v) => `${Math.round(v * 100)}%`, onInput: (v) => this.set('blur', v) }),
    );
  }

  private look() {
    const s = this.ctx.settings;
    this.body.append(
      segmented('Filter', PHOTO_FILTERS, s.filter, (v) => this.set('filter', v)),
      slider({ label: 'Vignette', min: 0, max: 1, step: 0.01, value: s.vignette, format: (v) => `${Math.round(v * 100)}%`, onInput: (v) => this.set('vignette', v) }),
      segmented('Frame', FRAMES.map(([id, label]) => [id, label] as [FrameId, string]), s.frame, (v) => { this.set('frame', v); this.layoutFrame(); },
        'The part of the screen the saved photo keeps.'),
      toggle('Thirds grid', s.grid, (v) => { this.set('grid', v); this.layoutFrame(); }, 'Only on screen, never in the photo.'),
      toggle('Signature', s.stamp, (v) => this.set('stamp', v), 'Driftwing GP, the place and the time, small in a corner of the photo.'),
    );
  }

  private renderKeys() {
    const k = this.ctx.keyFor;
    const items: [string, string][] = this.clean
      ? [[k('hud'), 'show controls'], [k('pause'), 'back']]
      : [['Drag', 'swing around'], ['Right-drag', 'look around'], ['Wheel', 'closer, further'], ['WASD', 'move'], ['Q E', 'down, up'], ['Shift', 'faster'], [k('hud'), 'hide controls'], [k('pause'), 'back']];
    this.keys.innerHTML = '';
    for (const [key, what] of items) {
      const span = el('span');
      const kbd = el('kbd');
      kbd.textContent = key;
      span.append(kbd, document.createTextNode(what));
      this.keys.append(span);
    }
  }

  /** The crop and the thirds lines, in screen pixels. */
  layoutFrame() {
    const s = this.ctx.settings;
    const r = cropRect(innerWidth, innerHeight, s.frame);
    const b = this.frameBox;
    b.style.left = `${r.x}px`;
    b.style.top = `${r.y}px`;
    b.style.width = `${r.w}px`;
    b.style.height = `${r.h}px`;
    b.classList.toggle('crop', s.frame !== 'full');
    b.classList.toggle('grid', s.grid && !this.clean);
  }
}

/** The saved photo: the crop of the rendered frame, and the signature if wanted. */
export function composePhoto(src: HTMLCanvasElement, crop: { x: number; y: number; w: number; h: number }, stamp: { place: string; time: string } | null) {
  const c = document.createElement('canvas');
  c.width = crop.w;
  c.height = crop.h;
  const g = c.getContext('2d')!;
  g.drawImage(src, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
  if (stamp) drawStamp(g, crop.w, crop.h, stamp);
  return c;
}

function drawStamp(g: CanvasRenderingContext2D, w: number, h: number, stamp: { place: string; time: string }) {
  const u = Math.min(w, h) / 1080;
  const m = Math.round(34 * u);
  const big = Math.round(34 * u), small = Math.round(19 * u);
  g.save();
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0, 0, 0, 0.55)';
  g.shadowBlur = 8 * u;
  g.shadowOffsetY = 1.5 * u;
  const x = w - m;
  const yLine = h - m;
  const yTitle = yLine - small - 6 * u;
  g.font = `800 italic ${big}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  g.fillStyle = '#f4f1ea';
  g.fillText('DRIFTWING GP', x, yTitle);
  const titleW = g.measureText('DRIFTWING GP').width;
  // the amber wing slash before the name
  g.shadowBlur = 0;
  g.fillStyle = '#ffb020';
  const sx = x - titleW - 12 * u, sh = big * 0.72;
  g.beginPath();
  g.moveTo(sx - 16 * u, yTitle);
  g.lineTo(sx - 4 * u, yTitle - sh);
  g.lineTo(sx + 2 * u, yTitle - sh);
  g.lineTo(sx - 10 * u, yTitle);
  g.closePath();
  g.fill();
  g.shadowBlur = 6 * u;
  g.font = `600 ${small}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  g.fillStyle = 'rgba(244, 241, 234, 0.86)';
  g.fillText(`${stamp.place.toUpperCase()}  ·  ${stamp.time}`, x, yLine);
  g.restore();
}

/** A canvas as a PNG file. */
export function canvasBlob(c: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not make the picture.'))), 'image/png'));
}

/** Save a file to the downloads folder (no new window). */
export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.style.display = 'none';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
