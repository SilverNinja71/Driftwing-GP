// Settings: graphics, audio, driving aids, key bindings and the save. Every change applies at
// once and is saved.

import { el, button } from './dom';
import { Page, tabs, slider, toggle, segmented, type Tabs } from './menu';
import { ACTION_LABELS, DEFAULT_KEYS, type Action, type Input } from '../core/input';
import { CAMERA_NAMES } from '../game/camera';
import type { Settings } from '../core/save';
import { downloadBlob } from './photo';

export interface SettingsContext {
  settings: () => Settings;
  /** a setting changed: apply it and save */
  changed: (key: keyof Settings) => void;
  /** the preset Auto chose, for the label */
  autoName: () => string;
  input: Input;
  exportSave: () => string;
  importSave: (raw: string) => boolean;
  resetProgress: () => void;
  back: () => void;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

const KEY_NAMES: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', Escape: 'Esc',
  Backspace: 'Backspace', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl',
  AltLeft: 'Left Alt', AltRight: 'Right Alt', Tab: 'Tab', CapsLock: 'Caps Lock', Slash: '/', Backslash: '\\', Comma: ',', Period: '.',
  Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Delete: 'Delete',
};

export function keyName(code: string) {
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code.replace(/([a-z])([A-Z])/g, '$1 $2');
}

const ORDER: Action[] = ['throttle', 'brake', 'left', 'right', 'handbrake', 'nitro', 'rewind', 'respawn', 'restart', 'camera', 'pause', 'photo', 'hud'];

export class SettingsPage {
  readonly page: Page;
  private tabs: Tabs;
  private tab = 0;
  private panel: HTMLDivElement;
  private capturing: HTMLButtonElement | null = null;

  constructor(parent: HTMLElement, private ctx: SettingsContext) {
    this.page = new Page(parent, 'settings', 'Settings', () => { this.cancelCapture(); ctx.back(); });
    this.tabs = tabs(['Graphics', 'Audio', 'Driving', 'Controls', 'Save', 'About'], (i) => { this.tab = i; this.render(); });
    this.panel = el('div', 'settings-panel');
    this.page.body.append(this.tabs.root, this.panel);
  }

  show() {
    this.render();
    this.page.show();
    this.tabs.buttons[this.tab].focus({ preventScroll: true });
  }

  hide() {
    this.cancelCapture();
    this.page.hide();
  }

  get visible() {
    return this.page.visible;
  }

  /** True while waiting for a key to bind (Esc then cancels instead of closing the page). */
  get capturingKey() {
    return this.capturing !== null;
  }

  private render() {
    this.cancelCapture();
    this.tabs.set(this.tab);
    this.panel.innerHTML = '';
    [this.graphics, this.audio, this.driving, this.controls, this.data, this.about][this.tab].call(this);
  }

  private set<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.ctx.settings()[key] = value;
    this.ctx.changed(key);
  }

  private graphics() {
    const s = this.ctx.settings();
    this.panel.append(
      segmented('Quality', [['auto', `Auto (${this.ctx.autoName()})`], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']] as [Settings['quality'], string][],
        s.quality, (v) => this.set('quality', v), 'Auto measures your graphics card on the first visit and picks a preset.'),
      toggle('Dynamic resolution', s.dynamicResolution, (v) => this.set('dynamicResolution', v), 'Lowers the render resolution a little when the frame rate drops.'),
      toggle('Motion blur', s.motionBlur, (v) => this.set('motionBlur', v), 'Speed blur at the edges of the screen at high speed.'),
      slider({ label: 'Camera shake', min: 0, max: 1.5, step: 0.1, value: s.cameraShake, format: pct, onInput: (v) => this.set('cameraShake', v) }),
      toggle('Show frame rate', s.showFps, (v) => this.set('showFps', v), 'Frames per second, the slowest frame, the preset and the render size, at the top of the screen.'),
    );
  }

  private audio() {
    const s = this.ctx.settings();
    this.panel.append(
      slider({ label: 'Master volume', min: 0, max: 1, step: 0.05, value: s.master, format: pct, onInput: (v) => this.set('master', v) }),
      slider({ label: 'Music', min: 0, max: 1, step: 0.05, value: s.music, format: pct, onInput: (v) => this.set('music', v) }),
      slider({ label: 'Effects', min: 0, max: 1, step: 0.05, value: s.sfx, format: pct, onInput: (v) => this.set('sfx', v) }),
      slider({ label: 'Voices', min: 0, max: 1, step: 0.05, value: s.voice, format: pct, onInput: (v) => this.set('voice', v) }),
      toggle('Radio subtitles', s.subtitles, (v) => this.set('subtitles', v), 'Shows what your crew chief and rivals say.'),
    );
  }

  private driving() {
    const s = this.ctx.settings();
    this.panel.append(
      segmented('Rivals', [['easy', 'Relaxed'], ['normal', 'Normal'], ['hard', 'Fierce']] as [Settings['difficulty'], string][],
        s.difficulty, (v) => this.set('difficulty', v), 'How hard the other drivers push. Applies from the next start.'),
      toggle('Traction control', s.tcs, (v) => this.set('tcs', v), 'Stops the wheels spinning when you accelerate hard.'),
      toggle('Stability assist', s.stability, (v) => this.set('stability', v), 'Catches slides you did not mean. Drifts still work.'),
      slider({
        label: 'Steering sensitivity (keyboard)', min: 0.5, max: 1.5, step: 0.05, value: s.steerSensitivity, format: pct,
        hint: 'Higher turns the wheels further and faster when you press a key.', onInput: (v) => this.set('steerSensitivity', v),
      }),
      slider({
        label: 'Steering sensitivity (gamepad)', min: 0.5, max: 1.5, step: 0.05, value: s.padSteerSensitivity, format: pct,
        hint: 'Higher makes the stick turn sooner and further.', onInput: (v) => this.set('padSteerSensitivity', v),
      }),
      segmented('Speed in', [['kmh', 'km/h'], ['mph', 'mph']] as [Settings['units'], string][], s.units, (v) => this.set('units', v)),
      segmented('Camera', CAMERA_NAMES.map((n, i) => [i, n] as [number, string]), s.camera, (v) => this.set('camera', v), 'C changes it while driving.'),
      toggle('Open all events', s.unlockAll, (v) => this.set('unlockAll', v), 'Every career event is open without winning the one before.'),
    );
  }

  private controls() {
    const s = this.ctx.settings();
    const help = el('p', 'field-hint');
    help.textContent = 'Click a key, then press the new one. Esc cancels, Delete clears it.';
    const table = el('div', 'keymap');
    for (const a of ORDER) {
      const row = el('div', 'keymap-row');
      const name = el('span');
      name.textContent = ACTION_LABELS[a];
      row.append(name);
      for (let slot = 0; slot < 2; slot++) {
        const code = s.keys[a][slot];
        const b = button(code ? keyName(code) : '—', `key-btn${code ? '' : ' empty'}`, () => this.capture(a, slot, b));
        b.setAttribute('aria-label', `${ACTION_LABELS[a]}, key ${slot + 1}: ${code ? keyName(code) : 'none'}`);
        row.append(b);
      }
      table.append(row);
    }
    const pad = el('div', 'pad-help');
    pad.innerHTML = '<b>Controller</b> Right trigger: accelerate · Left trigger: brake · Left stick: steer · A: drift · LB, RB or B: Nitro · X (hold): rewind · Y: camera · D-pad up: respawn · Start: pause · Back: restart<br><b>Menus</b> D-pad or left stick: move · A: choose · B: back · LB/RB: change tab · Right stick: scroll';
    const reset = button('Reset to defaults', 'btn btn-small', () => {
      s.keys = structuredClone(DEFAULT_KEYS);
      this.ctx.changed('keys');
      this.render();
    });
    this.panel.append(help, table, reset, pad);
  }

  /** Attributions the outside assets' licences ask for (CC BY 4.0), and the libraries and fonts. */
  private about() {
    const rows: [string, string][] = [
      ['Formula car body', '“2026 Formula 1 Car” by Abu Saif (Sketchfab), CC BY 4.0. Simplified, repainted and fitted with the game’s own wheels.'],
      ['Shrine landmark', '“Ukiyo Sakura” by Blender IDK STH (Sketchfab), CC BY 4.0. Simplified for real-time.'],
      ['Cherry trees', 'Made for the game with Google Gemini.'],
      ['Music', 'Original, synthesised in code for the game.'],
      ['Libraries', 'three.js (MIT) · postprocessing (Zlib)'],
      ['Fonts', 'Barlow and Barlow Condensed (SIL Open Font License 1.1)'],
      ['Licences', 'CC BY 4.0: creativecommons.org/licenses/by/4.0'],
    ];
    const help = el('p', 'pad-help');
    help.textContent = 'Driftwing GP was made for OpenGame Game Jam #1. Parts of it were made with the help of AI tools.';
    const dl = el('dl', 'about-list');
    for (const [k, v] of rows) {
      const dt = el('dt'), dd = el('dd');
      dt.textContent = k;
      dd.textContent = v;
      dl.append(dt, dd);
    }
    this.panel.append(help, dl);
  }

  private capture(action: Action, slot: number, b: HTMLButtonElement) {
    this.cancelCapture();
    this.capturing = b;
    b.classList.add('listening');
    b.firstElementChild!.textContent = 'Press a key…';
    this.ctx.input.captureNext = (code) => {
      this.capturing = null;
      const keys = this.ctx.settings().keys;
      if (code === 'Escape') { this.render(); return; }
      const list = [...keys[action]];
      if (code === 'Delete') {
        list.splice(slot, 1);
        // pause must always keep a key
        if (action !== 'pause' || list.length > 0) keys[action] = list;
      } else {
        // a key does one thing: take it off any other action first
        for (const other of ORDER) if (other !== action) keys[other] = keys[other].filter((c) => c !== code);
        const rest = list.filter((c) => c !== code);
        rest.splice(Math.min(slot, rest.length), 0, code);
        keys[action] = rest.slice(0, 2);
      }
      this.ctx.changed('keys');
      this.render();
      (this.panel.querySelectorAll('.key-btn')[ORDER.indexOf(action) * 2 + slot] as HTMLElement | undefined)?.focus({ preventScroll: true });
    };
  }

  private cancelCapture() {
    if (!this.capturing) return;
    this.capturing = null;
    this.ctx.input.captureNext = null;
  }

  private data() {
    const note = el('p', 'field-hint');
    note.textContent = 'Your progress, cars and settings are saved in this browser only. Export a JSON backup anytime to move or protect your save.';
    const status = el('p', 'field-hint');
    status.setAttribute('role', 'status');
    const row = el('div', 'row');
    row.style.display = 'flex';
    row.style.flexWrap = 'wrap';
    row.style.gap = '10px';
    row.style.marginBottom = '14px';

    const exp = button('Export save', 'btn btn-small', () => {
      const blob = new Blob([this.ctx.exportSave()], { type: 'application/json' });
      downloadBlob(blob, 'driftwing-gp-save.json');
      status.textContent = 'Save backup downloaded (driftwing-gp-save.json).';
    });

    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.style.display = 'none';
    picker.addEventListener('change', () => {
      const file = picker.files?.[0];
      picker.value = '';
      if (!file) return;
      void file.text().then((txt) => {
        if (this.ctx.importSave(txt)) {
          this.render();
          const st = this.panel.querySelector('[role="status"]');
          if (st) st.textContent = 'Save imported — progress and settings restored.';
        } else {
          status.textContent = 'That file is not a valid Driftwing GP save backup.';
        }
      });
    });
    const imp = button('Import save', 'btn btn-small', () => picker.click());
    row.append(exp, imp, picker);

    let armed = 0;
    const reset = button('Erase all progress', 'btn btn-danger', () => {
      if (Date.now() - armed > 4000) {
        armed = Date.now();
        reset.firstElementChild!.textContent = 'Click again to erase everything';
        setTimeout(() => { if (reset.isConnected) reset.firstElementChild!.textContent = 'Erase all progress'; }, 4000);
        return;
      }
      this.ctx.resetProgress();
      this.render();
    });
    this.panel.append(note, row, status, reset);
  }
}
