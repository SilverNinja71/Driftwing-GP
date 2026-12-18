// The garage: the cars you've won, their strengths and weaknesses, tuning and paint. Cars unlock
// by winning career events. The car itself turns on the left of the screen, in the scene behind
// the panel, so every change shows at once. Paint and decals are for looks only.

import { el, button } from './dom';
import { Page, tabs, slider, segmented, statBar, type Tabs } from './menu';
import { CARS, CAR_BY_ID, CLASS_LABEL, PAINTS, type CarDef } from '../car/carDefs';
import { carStats } from '../game/career';
import { traitsFor } from '../game/gameplay';
import { unlockEventFor } from '../game/careerRules';
import { defaultCarSetup, type CarSetup, type Progress } from '../core/save';
import './modes.css';

export interface GarageContext {
  progress: () => Progress;
  /** the saved setup of a car, or its showroom default */
  setupFor: (carId: string) => CarSetup;
  /** show this car in the scene with its current setup */
  preview: (carId: string) => void;
  /** progress changed: save it */
  save: () => void;
  back: () => void;
}

const ACCENTS = ['#f4f1ea', '#15171b', '#ffb020', '#33e1ff', '#d9342b', '#1d5fd1', '#3ddc84', '#7a3cc2', '#9aa3ad', '#ff6f3c'];
const FINISHES: [CarSetup['finish'], string][] = [['gloss', 'Gloss'], ['metallic', 'Metallic'], ['matte', 'Matte'], ['pearl', 'Pearl']];
const WHEELS: [number, string][] = [[0, 'Split five'], [1, 'Ten spoke'], [2, 'Turbine'], [3, 'Dish']];
const DECALS: [number, string][] = [[0, 'Plain'], [1, 'Stripes'], [2, 'Swoosh'], [4, 'Number'], [3, 'Full race']];

const unit = (v: number, lo: number, hi: number) => Math.min(1, Math.max(0.04, (v - lo) / (hi - lo)));

/** The garage's Nitro and Wing bars (0..1) from a car's traits. */
export function traitBars(carId: string) {
  const t = traitsFor(carId);
  return {
    boost: unit((t.boostFill * t.boostThrust) / 0.45, 0.6, 1.5),
    wing: unit((t.wingLift + t.wingSteer) / 2, 0.75, 1.3),
  };
}

/** How a locked car is won: "Win Golden Gates to unlock". */
function unlockNote(carId: string) {
  const ev = unlockEventFor(carId);
  return ev ? `Win ${ev.name} to unlock` : 'Not in this season';
}

export class GaragePage {
  readonly page: Page;
  private tabs: Tabs;
  private tab = 0;
  private panel: HTMLDivElement;
  private plate: HTMLDivElement;
  carId = '';

  constructor(parent: HTMLElement, private ctx: GarageContext) {
    this.page = new Page(parent, 'garage', 'Garage', ctx.back);
    this.plate = el('div', 'car-plate');
    const side = el('div', 'garage-side');
    this.tabs = tabs(['Cars', 'Tuning', 'Livery'], (i) => { this.tab = i; this.render(); });
    this.panel = el('div', 'garage-panel');
    side.append(this.tabs.root, this.panel);
    this.page.body.append(this.plate, side);
  }

  show() {
    const p = this.ctx.progress();
    this.carId = p.ownedCars.includes(p.currentCar) ? p.currentCar : p.ownedCars[0];
    this.tab = 0;
    this.render();
    this.page.show();
    this.ctx.preview(this.carId);
    this.tabs.buttons[0].focus({ preventScroll: true });
  }

  hide() {
    this.page.hide();
  }

  get visible() {
    return this.page.visible;
  }

  private get def(): CarDef {
    return CAR_BY_ID[this.carId];
  }

  private get owned() {
    return this.ctx.progress().ownedCars.includes(this.carId);
  }

  /** The setup being edited, stored in the save the moment it changes. */
  private setup(): CarSetup {
    const p = this.ctx.progress();
    if (!p.cars[this.carId]) p.cars[this.carId] = this.ctx.setupFor(this.carId);
    return p.cars[this.carId];
  }

  private render() {
    const p = this.ctx.progress();
    this.page.info.innerHTML = '';
    const c = el('span');
    c.append(document.createTextNode('Cars '));
    const b = el('b');
    b.textContent = `${CARS.filter((d) => p.ownedCars.includes(d.id)).length} / ${CARS.length}`;
    c.append(b);
    this.page.info.append(c);
    this.tabs.set(this.tab);
    this.renderPlate();
    this.panel.innerHTML = '';
    [this.carsTab, this.tuningTab, this.liveryTab][this.tab].call(this);
  }

  private renderPlate() {
    const d = this.def, p = this.ctx.progress();
    const st = carStats(d);
    this.plate.innerHTML = '';
    const cls = el('div', 'plate-class');
    // the class is a series with its own grid of rivals, so a lower class reads as another race, not a step down
    cls.textContent = `${CLASS_LABEL[d.cls]} · rivals race in this class too`;
    const name = el('div', 'plate-name');
    name.textContent = d.name;
    const blurb = el('div', 'plate-blurb');
    blurb.textContent = d.blurb;
    const spec = el('div', 'plate-spec');
    spec.textContent = `${Math.round(st.powerKW)} kW${d.electric ? ' electric' : ''} · ${Math.round(st.massKg).toLocaleString('en-US')} kg · ${d.physics.drive} · ${Math.round(st.topKmh / 5) * 5} km/h top`;
    const tag = el('div', 'plate-tag');
    tag.textContent = this.carId === p.currentCar && this.owned ? 'Your current car' : this.owned ? 'In your garage' : unlockNote(this.carId);
    // strengths and weaknesses under the name, so every tab shows them without scrolling
    this.plate.append(cls, name, blurb, spec, this.traits(), tag);
  }

  /** "+ Born to fly: long, agile flights  − Weak nitro" (the starter: balanced, no weak spot). */
  private traits() {
    const t = traitsFor(this.carId);
    const line = el('div', 'car-traits');
    for (const text of t.pros) { const sp = el('span', 'pro'); sp.textContent = text; line.append(sp); }
    for (const text of t.cons) { const sp = el('span', 'con'); sp.textContent = text; line.append(sp); }
    return line;
  }

  private pick(id: string) {
    this.carId = id;
    this.ctx.preview(id);
    this.render();
  }

  private needOwned(what: string) {
    const m = el('p', 'garage-note');
    m.textContent = `${unlockNote(this.carId)} the ${this.def.name}, then ${what} it.`;
    const go = button('See it in Cars', 'btn', () => { this.tab = 0; this.render(); });
    this.panel.append(m, go);
  }

  /** The car's bars: handling, then nitro and wing (its strengths and weaknesses are on the plate). */
  private stats() {
    const d = this.def;
    const st = carStats(d);
    const bars = traitBars(d.id);
    const box = el('div', 'stats-box');
    box.append(
      statBar('Speed', st.speed), statBar('Grip', st.grip),
      statBar('Braking', st.braking), statBar('Drift', st.drift),
      statBar('Nitro', bars.boost), statBar('Wing', bars.wing),
    );
    return box;
  }

  private carsTab() {
    const p = this.ctx.progress();
    const list = el('div', 'car-list');
    for (const d of CARS) {
      const own = p.ownedCars.includes(d.id);
      const row = el('button', `car-row${d.id === this.carId ? ' on' : ''}`);
      row.type = 'button';
      const badge = el('span', `class-badge c${d.cls}`);
      badge.textContent = d.cls;
      const name = el('span', 'car-name');
      name.textContent = d.name;
      const state = el('span', `car-state${own ? '' : ' locked'}`);
      // a locked car says which win brings it, not just "Locked"
      const win = own ? null : unlockEventFor(d.id);
      state.textContent = d.id === p.currentCar && own ? 'Current' : own ? 'Owned' : win ? `Win ${win.name}` : 'Locked';
      row.append(badge, name, state);
      row.addEventListener('click', () => this.pick(d.id));
      list.append(row);
    }
    const rivals = el('p', 'garage-note');
    rivals.textContent = "Rivals race in your car's class. Time trials always use the Albatross, the most balanced car.";
    this.panel.append(list, this.stats(), rivals);
    const d = this.def;
    if (!this.owned) {
      const lock = el('p', 'garage-unlock');
      lock.textContent = unlockNote(d.id);
      this.panel.append(lock);
    } else if (p.currentCar !== d.id) {
      this.panel.append(button('Drive this car', 'btn primary', () => {
        p.currentCar = d.id;
        this.ctx.save();
        this.render();
      }));
    } else {
      const note = el('p', 'garage-note');
      note.textContent = 'Your current car. Events that need another class lend you one.';
      this.panel.append(note);
    }
  }

  private tuningTab() {
    if (!this.owned) return this.needOwned('tune');
    const s = this.setup();
    const set = (k: keyof CarSetup['tune'], v: number) => { s.tune[k] = v; this.ctx.save(); };
    this.panel.append(
      slider({
        label: 'Tyre pressure', min: -1, max: 1, step: 0.1, value: s.tune.pressure,
        format: (v) => (Math.abs(v) < 0.05 ? 'Standard' : v < 0 ? `Softer ${Math.round(-v * 10)}` : `Harder ${Math.round(v * 10)}`),
        hint: 'Softer tyres grip more but steer lazily. Harder ones turn in sharply with less grip.',
        onInput: (v) => set('pressure', v),
      }),
      slider({
        label: 'Brake balance', min: 0, max: 1, step: 0.05, value: s.tune.bias,
        format: (v) => `${Math.round((0.6 + 0.08 * v) * 100)}% front`,
        hint: 'More front keeps the car straight under braking. Less lets the tail rotate into corners.',
        onInput: (v) => set('bias', v),
      }),
      slider({
        label: 'Differential', min: 0, max: 1, step: 0.05, value: s.tune.diff,
        format: (v) => `${Math.round((0.45 + 0.3 * v) * 100)}% lock`,
        hint: 'More lock holds long drifts and pulls out of slow corners. Less turns in more tidily.',
        onInput: (v) => set('diff', v),
      }),
      button('Reset tuning', 'btn btn-small', () => {
        s.tune = { ...defaultCarSetup().tune };
        this.ctx.save();
        this.render();
      }),
    );
  }

  private liveryTab() {
    if (!this.owned) return this.needOwned('paint');
    const s = this.setup();
    const repaint = () => { this.ctx.save(); this.ctx.preview(this.carId); };
    const swatches = (label: string, colours: string[], value: string, set: (c: string) => void) => {
      const f = el('div', 'field');
      const l = el('div', 'field-head');
      const t = el('span', 'field-label');
      t.textContent = label;
      l.append(t);
      const row = el('div', 'swatches');
      row.setAttribute('role', 'radiogroup');
      row.setAttribute('aria-label', label);
      for (const c of colours) {
        const b = el('button', `swatch${c === value ? ' on' : ''}`);
        b.type = 'button';
        b.style.background = c;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(c === value));
        b.setAttribute('aria-label', c);
        b.addEventListener('click', () => {
          row.querySelectorAll('.swatch').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
          b.classList.add('on');
          b.setAttribute('aria-checked', 'true');
          set(c);
          repaint();
        });
        row.append(b);
      }
      f.append(l, row);
      return f;
    };
    this.panel.append(
      swatches('Paint', PAINTS, s.paint, (c) => { s.paint = c; }),
      swatches('Accent', ACCENTS, s.accent, (c) => { s.accent = c; }),
      segmented('Finish', FINISHES, s.finish, (v) => { s.finish = v; repaint(); }),
      segmented('Wheels', WHEELS, s.wheels, (v) => { s.wheels = v; repaint(); }),
      segmented('Decals', DECALS, s.decal, (v) => { s.decal = v; repaint(); }),
    );
  }
}
