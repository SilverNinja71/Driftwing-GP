// The race HUD: position, lap, time, checkpoint splits, mini-map, clock, speed, rev arc,
// gear, the boost bar, the flight controls, skill chains, banners, toasts, radio subtitles and tips.

import { el, setText, fmtTime, fmtDelta, fmtPoints } from './dom';
import { DRIFT_ZONE_MULT, type Race, type RaceEvent } from '../game/race';
import { hourLabel } from '../render/tod';
import { BOOST } from '../game/boost';
import { kickersOf } from '../world/placements';
import { ringsOf } from '../game/flight';
import './flight.css';

const ARC_R = 92;
const ARC_SWEEP = 230; // degrees of the rev arc, centred on 12 o'clock

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

export class Hud {
  root: HTMLDivElement;
  private pos: HTMLDivElement;
  private lapLabel: HTMLDivElement;
  private lap: HTMLDivElement;
  private time: HTMLDivElement;
  private best: HTMLDivElement;
  private split: HTMLDivElement;
  private splitTimer = 0;
  private map: HTMLCanvasElement;
  private mapCtx: CanvasRenderingContext2D;
  private clock: HTMLDivElement;
  private speed: HTMLDivElement;
  private unit: HTMLDivElement;
  private gear: HTMLDivElement;
  private revArc: SVGPathElement;
  private revLen = 1;
  private wing: HTMLDivElement;
  private wingFill: HTMLElement;
  private wingState: HTMLDivElement;
  private boostKey: HTMLElement;
  private flightStrip: HTMLDivElement;
  /** the bound keys' labels, or the controller's buttons (set by the game: refreshKeys in main.ts) */
  keys = { boost: 'Shift', left: '←', right: '→', dive: 'S' };
  private chain: HTMLDivElement;
  private chainPts: HTMLSpanElement;
  private chainMult: HTMLSpanElement;
  private chainLabel: HTMLDivElement;
  private chainTimer: HTMLElement;
  private banner: HTMLDivElement;
  private bannerTimer = 0;
  private countdown: HTMLDivElement;
  private toasts: HTMLDivElement;
  private radio: HTMLDivElement;
  private radioTimer = 0;
  private tip: HTMLDivElement;
  private tipTimer = 0;
  private lastChainKind = '';
  units: 'kmh' | 'mph' = 'kmh';
  /** best time to show: the event record for sprints, the best lap for circuits */
  bestMs = Infinity;
  private hidden = false;

  constructor(parent: HTMLElement) {
    const root = el('div', 'hud hidden');
    const tl = el('div', 'panel hud-tl');
    this.pos = el('div', 'hud-pos');
    const lapStack = el('div', 'hud-stack');
    this.lapLabel = el('div', 'hud-label', 'Lap');
    this.lap = el('div', 'hud-value');
    lapStack.append(this.lapLabel, this.lap);
    const timeStack = el('div', 'hud-stack');
    const tLabel = el('div', 'hud-label', 'Time');
    this.time = el('div', 'hud-value');
    timeStack.append(tLabel, this.time);
    const bestStack = el('div', 'hud-stack');
    const bLabel = el('div', 'hud-label', 'Best');
    this.best = el('div', 'hud-value');
    bestStack.append(bLabel, this.best);
    tl.append(this.pos, lapStack, timeStack, bestStack);
    this.split = el('div', 'hud-split');
    const mapPanel = el('div', 'panel hud-map');
    this.map = el('canvas');
    mapPanel.append(this.map);
    this.mapCtx = this.map.getContext('2d')!;
    this.clock = el('div', 'hud-clock');
    // speedometer
    const speedo = el('div', 'panel hud-speedo');
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 260 200');
    const cx = 150, cy = 112;
    const bg = document.createElementNS(svgNS, 'path');
    bg.setAttribute('d', arcPath(cx, cy, ARC_R, -ARC_SWEEP / 2 + 0, ARC_SWEEP / 2));
    bg.setAttribute('fill', 'none');
    bg.setAttribute('stroke', 'rgba(244,241,234,0.14)');
    bg.setAttribute('stroke-width', '9');
    const red = document.createElementNS(svgNS, 'path');
    red.setAttribute('d', arcPath(cx, cy, ARC_R, ARC_SWEEP / 2 - ARC_SWEEP * 0.12, ARC_SWEEP / 2));
    red.setAttribute('fill', 'none');
    red.setAttribute('stroke', 'rgba(255,75,62,0.65)');
    red.setAttribute('stroke-width', '9');
    this.revArc = document.createElementNS(svgNS, 'path');
    this.revArc.setAttribute('d', arcPath(cx, cy, ARC_R, -ARC_SWEEP / 2, ARC_SWEEP / 2));
    this.revArc.setAttribute('fill', 'none');
    this.revArc.setAttribute('stroke', '#ffb020');
    this.revArc.setAttribute('stroke-width', '9');
    this.revArc.setAttribute('stroke-linecap', 'butt');
    svg.append(bg, red, this.revArc);
    this.speed = el('div', 'hud-speed');
    this.unit = el('div', 'hud-unit', 'KM/H');
    this.gear = el('div', 'hud-gear');
    speedo.append(svg, this.speed, this.unit, this.gear);
    // the boost bar (drifting fills it; the boost key burns it)
    this.wing = el('div', 'panel hud-wing hud-boost');
    const row = el('div', 'wing-row');
    const wt = el('div', 'wing-title', 'BOOST');
    this.boostKey = el('kbd', 'boost-key');
    wt.append(this.boostKey);
    this.wingState = el('div', 'wing-state');
    row.append(wt, this.wingState);
    const bar = el('div', 'wing-bar');
    this.wingFill = el('i');
    bar.append(this.wingFill);
    this.wing.append(row, bar);
    // the flight controls, under the speedometer while flying
    this.flightStrip = el('div', 'hud-flight');
    // chain
    this.chain = el('div', 'hud-chain');
    const cp = el('div', 'chain-points');
    this.chainPts = el('span');
    this.chainMult = el('span', 'chain-mult');
    cp.append(this.chainPts, this.chainMult);
    this.chainLabel = el('div', 'chain-label');
    const ct = el('div', 'chain-timer');
    this.chainTimer = el('i');
    ct.append(this.chainTimer);
    this.chain.append(cp, this.chainLabel, ct);
    this.banner = el('div', 'hud-banner');
    this.countdown = el('div', 'hud-countdown');
    this.toasts = el('div', 'hud-toasts');
    this.radio = el('div', 'hud-radio hidden');
    this.tip = el('div', 'hud-tip hidden');
    root.append(tl, this.split, mapPanel, this.clock, speedo, this.flightStrip, this.wing, this.chain, this.banner, this.countdown, this.toasts, this.radio, this.tip);
    parent.append(root);
    this.root = root;
    requestAnimationFrame(() => { this.revLen = this.revArc.getTotalLength() || 1; this.revArc.setAttribute('stroke-dasharray', `${this.revLen}`); });
  }

  show() { this.root.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); }
  toggle() {
    this.hidden = !this.hidden;
    this.root.classList.toggle('off', this.hidden);
  }

  reset() {
    this.banner.innerHTML = '';
    this.toasts.innerHTML = '';
    this.split.className = 'hud-split';
    this.radio.classList.add('hidden');
    this.tip.classList.add('hidden');
    this.bannerTimer = this.splitTimer = this.radioTimer = this.tipTimer = 0;
  }

  showBanner(msg: string, cls = '', sub = '', seconds = 2) {
    this.banner.innerHTML = '';
    const m = el('div', `banner-msg ${cls}`);
    m.textContent = msg;
    this.banner.append(m);
    if (sub) { const s = el('div', 'banner-sub'); s.textContent = sub; this.banner.append(s); }
    this.bannerTimer = seconds;
  }

  toast(label: string, points?: number, cls = '') {
    const t = el('div', `toast ${cls}`);
    t.textContent = label;
    if (points !== undefined) { const e = el('em'); e.textContent = `+${fmtPoints(points)}`; t.append(e); }
    this.toasts.prepend(t);
    while (this.toasts.children.length > 4) this.toasts.lastElementChild!.remove();
    setTimeout(() => t.remove(), 2600);
  }

  say(who: string, line: string, seconds = 4, face: string | null = null) {
    this.radio.innerHTML = '';
    this.radio.classList.toggle('with-face', !!face);
    if (face) {
      const img = el('img', 'radio-face');
      img.src = face;
      img.alt = '';
      this.radio.append(img);
    }
    const b = el('b');
    b.textContent = who;
    this.radio.append(b, document.createTextNode(line));
    this.radio.classList.remove('hidden');
    this.radioTimer = seconds;
  }

  showTip(html: string, seconds = 5) {
    this.tip.innerHTML = html;
    this.tip.classList.remove('hidden');
    this.tipTimer = seconds;
  }

  /** Seconds the tip on screen has left (0: none showing). */
  get tipLeft() {
    return Math.max(0, this.tipTimer);
  }

  hideTip() {
    this.tip.classList.add('hidden');
    this.tipTimer = 0;
  }

  /** React to a race event (called for every event of every physics step). */
  onEvent(e: RaceEvent, race: Race) {
    switch (e.type) {
      case 'checkpoint':
        if (e.delta !== null) {
          this.split.textContent = fmtDelta(e.delta);
          this.split.className = `hud-split show ${e.delta < -5 ? 'ahead' : e.delta > 5 ? 'behind' : 'neutral'}`;
          this.splitTimer = 3;
        }
        break;
      case 'lap':
        this.showBanner(e.best ? 'Best lap' : `Lap ${e.lap}`, e.best ? 'amber' : '', fmtTime(e.ms));
        break;
      case 'finalLap':
        this.showBanner('Final lap', 'amber');
        break;
      case 'gate':
        if (e.open) this.showBanner('Wing gate open', 'cyan', 'Line up with the ramp', 2.2);
        else if (e.reason) this.showBanner(`Gate closed: ${e.reason}`, 'red', '', 1.8);
        break;
      case 'launch':
        if (e.racer === race.player.id) this.showBanner('Wing out!', 'cyan', '', 1);
        break;
      case 'land':
        if (e.racer !== race.player.id) break;
        if (e.clean) this.showBanner(e.perfect ? 'Perfect landing +BOOST' : 'Clean landing +BOOST', e.perfect ? 'amber' : 'cyan', '', 1.6);
        else if (e.rescued) this.toast('Wing rescue', undefined, 'cyan');
        break;
      case 'ring':
        if (e.racer === race.player.id) this.showBanner('Ring +300', 'cyan', '', 1);
        break;
      case 'boostFull':
        this.showBanner('Boost full', 'cyan', `Hold ${this.keys.boost} to boost`, 1.6);
        break;
      case 'skill':
        // landings and rings have their own banners
        if (e.kind !== 'drift' && e.kind !== 'ring' && e.kind !== 'landing') this.toast(e.label, e.points);
        break;
      case 'chainBanked':
        if (e.points >= 200) this.toast('Chain banked', e.points);
        break;
      case 'chainLost':
        if (e.points >= 200) this.toast('Chain lost', undefined, '');
        break;
      case 'wrongWay':
        this.showBanner('Wrong way', 'red', 'Press R to respawn', 1.5);
        break;
      case 'sunset':
        this.showBanner('The sun has set', 'red');
        break;
      case 'driftZone':
        if (e.on) this.showBanner('Drift zone', 'amber', `${e.name}: drift points ×${DRIFT_ZONE_MULT}`, 1.8);
        break;
      case 'finish':
        this.showBanner(e.position === 1 ? 'Victory' : `Finished P${e.position}`, e.position === 1 ? 'amber' : '', fmtTime(e.ms), 4);
        break;
      default:
        break;
    }
    void race;
  }

  update(dt: number, race: Race, rpmFrac: number, redline: boolean) {
    const p = race.player, car = p.car;
    // timers
    if (this.bannerTimer > 0 && (this.bannerTimer -= dt) <= 0) this.banner.innerHTML = '';
    if (this.splitTimer > 0 && (this.splitTimer -= dt) <= 0) this.split.classList.remove('show');
    if (this.radioTimer > 0 && (this.radioTimer -= dt) <= 0) this.radio.classList.add('hidden');
    if (this.tipTimer > 0 && (this.tipTimer -= dt) <= 0) this.tip.classList.add('hidden');
    // countdown
    if (race.state === 'countdown') {
      const n = Math.ceil(race.countdown - 0.2);
      setText(this.countdown, n > 0 ? String(n) : 'GO');
      this.countdown.classList.toggle('go', n <= 0);
    } else if (race.time < 0.8) {
      setText(this.countdown, 'GO');
      this.countdown.classList.add('go');
    } else setText(this.countdown, '');
    // position, lap, time
    const solo = race.racers.length === 1;
    this.pos.innerHTML = solo ? '' : `P${p.position}<small>/${race.racers.length}</small>`;
    if (race.track.closed) {
      setText(this.lapLabel, 'Lap');
      setText(this.lap, `${Math.min(race.laps, Math.max(1, p.lap + 1))}/${race.laps}`);
    } else {
      setText(this.lapLabel, 'Route');
      setText(this.lap, `${Math.round(race.routeShare * 100)}%`);
    }
    setText(this.time, fmtTime(p.finished ? p.finishMs : race.time * 1000));
    setText(this.best, fmtTime(race.track.closed ? Math.min(race.bestLap, this.bestMs) : this.bestMs));
    // clock
    this.clock.innerHTML = `<span class="sun"></span>${hourLabel(race.hour)}`;
    // speed
    const v = car.speed * (this.units === 'kmh' ? 3.6 : 2.23694);
    setText(this.speed, String(Math.round(v)));
    setText(this.unit, this.units === 'kmh' ? 'KM/H' : 'MPH');
    setText(this.gear, car.gear < 0 ? 'R' : car.speed < 0.5 && car.throttle < 0.05 ? 'N' : car.def.electric ? 'D' : String(car.gear));
    this.revArc.setAttribute('stroke-dashoffset', String(this.revLen * (1 - Math.min(1, Math.max(0, rpmFrac)))));
    this.revArc.setAttribute('stroke', redline ? '#ff4b3e' : '#ffb020');
    // the boost bar: lit once it can boost, pulsing when full, a bright streak while it burns
    const m = Math.min(1, race.meter);
    this.wingFill.style.width = `${(m * 100).toFixed(1)}%`;
    this.wing.classList.toggle('full', m >= 1);
    this.wing.classList.toggle('lit', m >= BOOST.minStart);
    this.wing.classList.toggle('burning', car.boosting || car.boost > 0);
    setText(this.boostKey, this.keys.boost);
    setText(this.wingState, car.glideGate ? 'Flying' : car.boosting || car.boost > 0 ? 'Boosting' : m >= BOOST.minStart ? 'Ready' : 'Drift to fill');
    // the flight controls while flying
    const flying = !!car.glideGate;
    this.flightStrip.classList.toggle('show', flying);
    if (flying) setText(this.flightStrip, `${this.keys.right ? `${this.keys.left} ${this.keys.right}` : this.keys.left} steer · ${this.keys.dive} dive`);
    // chain
    const showChain = race.chain > 0;
    this.chain.classList.toggle('show', showChain);
    if (showChain) {
      setText(this.chainPts, fmtPoints(race.chain));
      setText(this.chainMult, race.mult > 1 ? `×${race.mult.toFixed(1)}` : '');
      const kind = car.drifting ? 'Drift' : car.airborne || car.glideGate ? 'Air' : 'Chain';
      if (kind !== this.lastChainKind) { setText(this.chainLabel, kind); this.lastChainKind = kind; }
      this.chainTimer.style.width = `${Math.max(0, Math.min(1, race.chainTimer / 3.2)) * 100}%`;
    }
    this.drawMap(race);
  }

  private drawMap(race: Race) {
    const c = this.map, g = this.mapCtx;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.round(c.clientWidth * dpr);
    if (!size) return;
    if (c.width !== size) { c.width = size; c.height = size; }
    const t = race.track, car = race.player.car;
    const scale = size / 760; // metres across
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, size, size);
    g.save();
    g.translate(size / 2, size * 0.58);
    g.rotate(car.heading - Math.PI);
    g.scale(scale, scale);
    g.translate(-car.x, -car.z);
    // road
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // `keep`: the samples to draw; the line breaks where it says no
    // open routes: the road past the old end (the run-off) shows once the player has finished
    const nRoad = t.closed || race.player.finished ? t.n : t.raceEnd + 1;
    const drawRoad = (w: number, col: string, keep = (_i: number) => true) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      let started = false;
      for (let i = 0; i < nRoad; i += 3) {
        const dx = t.x[i] - car.x, dz = t.z[i] - car.z;
        if (dx * dx + dz * dz > 700 * 700 || !keep(i)) { started = false; continue; }
        if (!started) { g.moveTo(t.x[i], t.z[i]); started = true; } else g.lineTo(t.x[i], t.z[i]);
      }
      g.stroke();
    };
    drawRoad(22 / scale * 0.18, 'rgba(244,241,234,0.25)');
    // a drift zone: a magenta halo under the road (magenta is used nowhere else on the map, so the
    // amber player arrow, the cyan gates and the rivals' colours all stand out on it)
    if (t.zones.length) drawRoad(22 / scale * 0.18, 'rgba(255,80,200,0.55)', (i) => t.zoneAt[i] >= 0);
    drawRoad(10 / scale * 0.18, 'rgba(244,241,234,0.85)');
    // wing gates
    g.strokeStyle = '#33e1ff';
    g.lineWidth = 3 / scale * 0.6;
    g.setLineDash([6, 6]);
    for (const gate of t.gates) {
      g.beginPath();
      g.moveTo(gate.start[0], gate.start[2]);
      g.lineTo(gate.target[0], gate.target[2]);
      g.stroke();
    }
    g.setLineDash([]);
    // kickers: short orange bars across the road; rings: cyan dots
    g.strokeStyle = '#ff8a1f';
    g.lineWidth = 6 / scale * 0.6;
    for (const k of kickersOf(t).kickers) {
      const i = t.idx(Math.round(k.from / t.ds + k.len / t.ds));
      const half = k.half >= 0 ? k.half : t.halfW[i];
      g.beginPath();
      g.moveTo(t.x[i] + t.rx[i] * (k.lat - half), t.z[i] + t.rz[i] * (k.lat - half));
      g.lineTo(t.x[i] + t.rx[i] * (k.lat + half), t.z[i] + t.rz[i] * (k.lat + half));
      g.stroke();
    }
    g.fillStyle = '#33e1ff';
    for (const ring of ringsOf(t)) {
      g.beginPath();
      g.arc(ring.x, ring.z, 6, 0, Math.PI * 2);
      g.fill();
    }
    // while flying: where the flight comes down
    if (car.glideGate) {
      const at = car.glideGate.target;
      g.strokeStyle = '#33e1ff';
      g.lineWidth = 3 / scale * 0.6;
      g.beginPath();
      g.arc(at[0], at[2], 10, 0, Math.PI * 2);
      g.stroke();
    }
    // cars
    for (const r of race.racers) {
      if (r === race.player) continue;
      g.fillStyle = r.colour;
      g.beginPath();
      g.arc(r.car.x, r.car.z, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    // the player arrow
    g.save();
    g.translate(size / 2, size * 0.58);
    g.fillStyle = '#ffb020';
    g.beginPath();
    g.moveTo(0, -size * 0.045);
    g.lineTo(size * 0.03, size * 0.03);
    g.lineTo(0, size * 0.015);
    g.lineTo(-size * 0.03, size * 0.03);
    g.closePath();
    g.fill();
    g.restore();
  }
}
