// The replay screen: a "REPLAY" tag with the camera's shot, a TV-style name strip for the car
// being followed, and a player bar (play, skip, a timeline with the glides and the finish marked,
// speed, camera, car, photo, exit). The bar fades away while the replay plays untouched.

import { el, button, fmtTime, setText } from './dom';

export interface ReplayActions {
  togglePlay: () => void;
  seek: (t: number) => void;
  skip: (seconds: number) => void;
  speed: (dir: 1 | -1) => void;
  camera: () => void;
  car: (dir: 1 | -1) => void;
  photo: () => void;
  exit: () => void;
}

export interface ReplayInfo {
  event: string;
  /** the tag's word instead of "Replay" (the perfect run's) */
  label?: string;
  start: number;
  end: number;
  /** race seconds of the green light (time 0 on the clock) */
  markers: { t: number; kind: 'glide' | 'finish' | 'lap' }[];
}

export interface ReplayState {
  t: number;
  playing: boolean;
  speed: number;
  camera: string;
  shot: string;
  driver: string;
  car: string;
  colour: string;
  position: number;
  total: number;
  speedText: string;
}

const IDLE_HIDE = 3;

export class ReplayBar {
  readonly root: HTMLDivElement;
  private liveEl: HTMLSpanElement;
  private shotEl: HTMLSpanElement;
  private eventEl: HTMLSpanElement;
  private third: HTMLDivElement;
  private posEl: HTMLDivElement;
  private nameEl: HTMLDivElement;
  private nameText: HTMLSpanElement;
  private carEl: HTMLDivElement;
  private swatch: HTMLSpanElement;
  private bar: HTMLDivElement;
  private playBtn: HTMLButtonElement;
  private timeEl: HTMLDivElement;
  private track: HTMLDivElement;
  private fill: HTMLDivElement;
  private thumb: HTMLDivElement;
  private marks: HTMLDivElement;
  private speedBtn: HTMLButtonElement;
  private camBtn: HTMLButtonElement;
  private info: ReplayInfo = { event: '', start: 0, end: 1, markers: [] };
  private idle = 0;
  private dragging = false;
  private clean = false;

  constructor(parent: HTMLElement, private actions: ReplayActions) {
    const root = (this.root = el('div', 'replay hidden'));
    // top left: the tag and the shot
    const tag = el('div', 'replay-tag');
    const live = (this.liveEl = el('span', 'replay-live'));
    live.textContent = 'Replay';
    this.shotEl = el('span', 'replay-shot');
    this.eventEl = el('span', 'replay-event');
    tag.append(live, this.shotEl, this.eventEl);
    // lower third: who we're watching
    this.third = el('div', 'replay-third');
    this.posEl = el('div', 'replay-pos');
    const who = el('div', 'replay-who');
    this.nameEl = el('div', 'replay-name');
    this.swatch = el('span', 'dot');
    this.nameText = el('span');
    this.nameEl.append(this.swatch, this.nameText);
    this.carEl = el('div', 'replay-car');
    who.append(this.nameEl, this.carEl);
    this.third.append(this.posEl, who);
    // the player bar
    this.bar = el('div', 'replay-bar');
    const hold = (b: HTMLButtonElement) => {
      // a click mustn't leave focus on the button: Space toggles play, not the button
      b.addEventListener('mousedown', (e) => e.preventDefault());
      return b;
    };
    const back = hold(button('−5 s', 'rbtn', () => actions.skip(-5)));
    back.title = 'Back 5 seconds (←)';
    this.playBtn = hold(button('Pause', 'rbtn rbtn-play', () => actions.togglePlay()));
    this.playBtn.title = 'Play or pause (Space)';
    const fwd = hold(button('+5 s', 'rbtn', () => actions.skip(5)));
    fwd.title = 'Forward 5 seconds (→)';
    this.timeEl = el('div', 'replay-time');
    this.track = el('div', 'replay-track');
    this.marks = el('div', 'replay-marks');
    this.fill = el('div', 'replay-fill');
    this.thumb = el('div', 'replay-thumb');
    this.track.append(this.fill, this.marks, this.thumb);
    this.speedBtn = hold(button('1×', 'rbtn', () => actions.speed(1)));
    this.speedBtn.title = 'Speed (↑ ↓)';
    this.camBtn = hold(button('Camera', 'rbtn rbtn-wide', () => actions.camera()));
    this.camBtn.title = 'Change camera';
    const prev = hold(button('‹', 'rbtn', () => actions.car(-1)));
    prev.title = 'Previous car (Shift+Tab)';
    const next = hold(button('›', 'rbtn', () => actions.car(1)));
    next.title = 'Next car (Tab)';
    const photo = hold(button('Photo', 'rbtn', () => actions.photo()));
    photo.title = 'Photo mode';
    const exit = hold(button('Exit', 'rbtn rbtn-exit', () => actions.exit()));
    exit.title = 'Leave the replay (Esc)';
    const left = el('div', 'replay-group');
    left.append(back, this.playBtn, fwd);
    const right = el('div', 'replay-group');
    right.append(this.speedBtn, this.camBtn, prev, next, photo, exit);
    const line = el('div', 'replay-line');
    line.append(left, this.timeEl, this.track, right);
    const keys = el('div', 'replay-keys', '<kbd>Space</kbd> play <kbd>←</kbd><kbd>→</kbd> skip <kbd>↑</kbd><kbd>↓</kbd> speed <kbd>Tab</kbd> car <kbd>H</kbd> hide <kbd>Esc</kbd> exit');
    this.bar.append(line, keys);
    root.append(tag, this.third, this.bar);
    parent.append(root);
    // scrubbing
    const seekAt = (x: number) => {
      const r = this.track.getBoundingClientRect();
      const f = Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width)));
      actions.seek(this.info.start + f * (this.info.end - this.info.start));
    };
    this.track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.dragging = true;
      this.track.setPointerCapture(e.pointerId);
      seekAt(e.clientX);
      e.preventDefault();
    });
    this.track.addEventListener('pointermove', (e) => { if (this.dragging) seekAt(e.clientX); });
    const end = () => { this.dragging = false; };
    this.track.addEventListener('pointerup', end);
    this.track.addEventListener('pointercancel', end);
    // any mouse movement brings the bar back
    addEventListener('pointermove', () => { if (this.visible) this.wake(); });
    addEventListener('keydown', (e) => {
      if (!this.visible) return;
      if (e.code === 'Tab') {
        e.preventDefault();
        actions.car(e.shiftKey ? -1 : 1);
      }
      this.wake();
    });
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }

  show(info: ReplayInfo) {
    this.info = info;
    setText(this.liveEl, info.label ?? 'Replay');
    this.liveEl.classList.toggle('perfect', !!info.label);
    setText(this.eventEl, info.event);
    this.setMarkers(info.markers);
    this.clean = false;
    this.root.classList.remove('hidden', 'clean');
    this.wake();
  }

  /** The followed car's glides, laps and finish on the timeline. */
  setMarkers(markers: ReplayInfo['markers']) {
    const info = this.info;
    info.markers = markers;
    this.marks.innerHTML = '';
    const span = Math.max(1e-3, info.end - info.start);
    for (const m of markers) {
      if (m.t < info.start || m.t > info.end) continue;
      const i = el('i', `mark ${m.kind}`);
      i.style.left = `${((m.t - info.start) / span) * 100}%`;
      i.title = m.kind === 'glide' ? 'Glide' : m.kind === 'finish' ? 'Finish' : 'Lap';
      this.marks.append(i);
    }
  }

  hide() {
    this.root.classList.add('hidden');
  }

  /** H: everything off but a small tag, for a clean view. */
  toggleClean() {
    this.clean = !this.clean;
    this.root.classList.toggle('clean', this.clean);
    if (!this.clean) this.wake();
  }

  wake() {
    this.idle = 0;
    this.root.classList.remove('idle');
  }

  update(dt: number, s: ReplayState) {
    const span = Math.max(1e-3, this.info.end - this.info.start);
    const f = Math.min(1, Math.max(0, (s.t - this.info.start) / span));
    this.fill.style.width = `${f * 100}%`;
    this.thumb.style.left = `${f * 100}%`;
    setText(this.timeEl, `${fmtTime(Math.max(0, s.t) * 1000)} / ${fmtTime(Math.max(0, this.info.end) * 1000)}`);
    setText(this.playBtn.firstElementChild as HTMLElement, s.playing ? 'Pause' : 'Play');
    this.playBtn.classList.toggle('paused', !s.playing);
    setText(this.speedBtn.firstElementChild as HTMLElement, `${s.speed < 1 ? s.speed.toString().replace(/^0/, '') : s.speed}×`);
    setText(this.camBtn.firstElementChild as HTMLElement, s.camera);
    setText(this.shotEl, s.shot);
    setText(this.posEl, s.total > 1 ? `P${s.position}` : '');
    this.posEl.classList.toggle('hidden', s.total <= 1);
    setText(this.nameText, s.driver);
    if (this.swatch.style.background !== s.colour) this.swatch.style.background = s.colour;
    setText(this.carEl, `${s.car} · ${s.speedText}`);
    // the bar fades while the replay plays untouched
    if (s.playing && !this.dragging) {
      this.idle += dt;
      if (this.idle > IDLE_HIDE) this.root.classList.add('idle');
    } else this.wake();
  }
}
