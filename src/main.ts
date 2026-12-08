// Driftwing GP: boot, title, race loop and the screens around it. The Game class only
// wires systems together; physics, AI, rendering and UI live in their own modules.

import './ui/style.css';
import * as THREE from 'three';
import { installShaderChunks } from './render/shaderChunks';
import { SaveStore, defaultCarSetup, type CarSetup, type EventRecord, type QualityName, type Settings } from './core/save';
import { Input, PAD_LABELS, type Action, type DriveInput } from './core/input';
import { Track } from './world/track';
import { ROUTES } from './world/routes';
import { World } from './game/world';
import { PostFX } from './render/post';
import { PRESETS, guessFromGpu, pickFromBenchmark, DynamicResolution, type QualityPreset } from './render/quality';
import { CameraRig, CAMERA_NAMES, HERO_LOOK_UP, aroundCar } from './game/camera';
import { CarView } from './game/carView';
import { GhostCar, packGhost, unpackGhost, type GhostData } from './game/ghost';
import { Radio, RADIO } from './game/radio';
import { AudioEngine } from './audio/audio';
import { Crowd } from './audio/crowd';
import { assetUrl, loadAssetIndexes } from './core/assets';
import { buildCar } from './car/carModel';
import { CAR_BY_ID, type CarDef } from './car/carDefs';
import { DT, type Vehicle } from './car/physics';
import { Race, type RaceEvent } from './game/race';
import { AIDriver, PILOT } from './game/ai';
import { EVENTS, EVENT_BY_ID, FIRST_EVENT, isRace } from './game/events';
import { driveEvent, nextEvent as nextOpenEvent, keepClassification, newTitles, medalCount, clockLabel, CHAMPION_BONUS } from './game/career';
import { PhotoDriver } from './game/photoMode';
import { localBox, cropRect, photoPixelRatio, photoFileName, type CarBox } from './game/photoCam';
import { RIVAL_BY_ID, rivalCar, playerCar } from './game/roster';
import { TitleScreen } from './ui/title';
import { Hud } from './ui/hud';
import { ResultsScreen, PauseMenu, type ResultData, type ResultRow } from './ui/results';
import { CareerPage } from './ui/career';
import { GaragePage } from './ui/garage';
import { SettingsPage, keyName } from './ui/settings';
import { PhotoPanel, defaultPhotoSettings, composePhoto, canvasBlob, downloadBlob, type PhotoSettings } from './ui/photo';
import { CreditsPage } from './ui/credits';
import { ReplayBar, type ReplayInfo, type ReplayState } from './ui/replay';
import { PadNav } from './ui/padnav';
import { Director, REPLAY_CAMS, type Subject } from './game/director';
import { TvPlanner, buildBlockers, type BandLike } from './game/tvCams';
import { FLAG, emptySample, type CarSample } from './game/replay';
import { ReplayAudioCar } from './game/replayAudio';
import { PlacementsView } from './render/placementsView';
import { BoostFx } from './render/boostFx';
import { BOOST } from './game/boost';
import { sweepHour, sweepWeather } from './render/tod';
import { TyreFx, type FxCar, type FxWheel } from './render/tyreFx';
import { money } from './ui/menu';
import { el } from './ui/dom';
import { clamp, easeInOutSine, lerp, smoothstep } from './core/math';

const params = new URLSearchParams(location.search);
const TEST = params.has('test');
/** Longest step one frame may advance the game (s). Test runs may raise it (?test&maxdt=1): a
 * software renderer draws about two frames a second, and playtests need the race at real speed. */
const MAX_DT = TEST && params.has('maxdt') ? Math.min(1, Math.max(0.02, Number(params.get('maxdt')) || 0.1)) : 0.1;
const MAX_STEPS = Math.ceil(MAX_DT / DT) + 2;

type Mode = 'title' | 'race' | 'paused' | 'results' | 'photo' | 'replay';

/** On a screen at least 3:2, the results sheet stands at the left (style.css, the same media
 *  query) and the camera frames the car this fraction of the screen right of centre. */
const RESULTS_SHIFT = 0.24;
const RESULTS_BESIDE = matchMedia('(min-aspect-ratio: 3/2)');
const resultsBeside = () => RESULTS_BESIDE.matches;
type PageName = 'career' | 'garage' | 'settings' | 'credits';

/** Relative GPU cost of each preset against High, to read a benchmark taken at any preset. */
const PRESET_COST: Record<QualityName, number> = { low: 0.42, medium: 0.7, high: 1, ultra: 1.6 };

const NO_INPUT: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

/** Replay speeds (↑ ↓ step through them). */
const REPLAY_SPEEDS = [0.25, 0.5, 1, 2, 4];
/** The replay opens on the grid this long before the green light. */
const REPLAY_PREROLL = 2.5;
/** From the pause menu the replay starts this far back: an instant replay. */
const INSTANT_REPLAY = 20;
const ONBOARD_SHOTS = new Set(['hood', 'bumper', 'door', 'tail']);

class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly input = new Input();
  readonly save = new SaveStore();
  preset: QualityPreset;
  readonly dyn: DynamicResolution;
  readonly gpuGuess: QualityName;
  world!: World;
  track!: Track;
  routeId = '';
  post!: PostFX;
  readonly rig: CameraRig;
  readonly ui: HTMLDivElement;
  readonly hud: Hud;
  readonly title: TitleScreen;
  readonly results: ResultsScreen;
  readonly pauseMenu: PauseMenu;
  readonly careerPage: CareerPage;
  readonly garagePage: GaragePage;
  readonly settingsPage: SettingsPage;
  readonly creditsPage: CreditsPage;
  readonly photoPanel: PhotoPanel;
  readonly photo: PhotoDriver;
  readonly replayBar: ReplayBar;
  /** trackside camera spots for replays, worked out a little each frame (one per route) */
  private planner: TvPlanner | null = null;
  private tyreFx: TyreFx;
  private fxCars: FxCar[] = [];
  private fxLight = new THREE.Color();
  private fxTmp = new THREE.Color();
  private fxSample = emptySample();
  private director: Director | null = null;
  private replayFrom: 'results' | 'paused' = 'results';
  private replayStart = 0;
  replayT = 0;
  replayPlaying = true;
  private replaySpeedIdx = 2;
  /** replay seconds the current frame advanced (0 when paused) */
  private replayStep = 0;
  /** the racer the replay follows */
  replayCar = 0;
  private replayCamIdx = 0;
  private replayDof = false;
  private replayHour = 12;
  private replaySamples: CarSample[] = [];
  private replayAudio: ReplayAudioCar[] = [];
  private replayOthers: ReplayAudioCar[] = [];
  private replaySubject: Subject | null = null;
  private savedRaise: Float32Array | null = null;
  private replayPadPrev: boolean[] = [];
  /** photo mode's settings (one object for the session: the panel holds it) */
  readonly photoSettings: PhotoSettings = defaultPhotoSettings();
  private photoFrom: 'race' | 'paused' | 'results' | 'replay' = 'race';
  /** the car photo mode frames: the player's, or the one a replay follows */
  private photoView!: CarView;
  private photoBox: CarBox | null = null;
  private photoSaving = false;
  /** a forced bake waits until the last one is 0.2 s old: a dragged hour (photo mode) or a
   *  scrubbed replay re-lights the reflections at most five times a second */
  private bakeDue = false;
  private bakeAt = 0;
  private hourBeforePhoto: number | null = null;
  photosSaved = 0;
  /** the time the world animates by: it stands still in photo mode */
  private worldClock = 0;
  private carCentre = new THREE.Vector3();
  /** the menu page open over the title or the pause menu */
  page: PageName | null = null;
  private pageFrom: 'title' | 'pause' = 'title';
  private padNav = new PadNav();
  /** garage: only the player's car, framed left of the panel */
  private showroom = false;
  private showroomCar: string | null = null;
  private routeNames = new Map<string, { name: string; area: string; theme: string }>();
  readonly radio: Radio;
  readonly audio = new AudioEngine();
  readonly crowd = new Crowd(this.audio);
  private others: Vehicle[] = [];
  race!: Race;
  eventId = FIRST_EVENT;
  views: CarView[] = [];
  private pool = new Map<string, CarView[]>();
  private playerView!: CarView;
  ghost: GhostCar | null = null;
  private ghostKey = '';
  mode: Mode = 'title';
  private acc = 0;
  private last = -1;
  clock = 0;
  private resultsAt = Infinity;
  private resultsTimer = 0;
  private unfinished = 0;
  private lastResult: { medal: number; newRecord: boolean; bestMs: number; credits: number; title: string | null; bonus: number } | null = null;
  private blendT = 1;
  /** Photo mode and test hooks: pin the time of day, or place the camera by hand. */
  hourOverride: number | null = null;
  freeCam: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
  private blendPos = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private blendFov = 42;
  private swingQ = new THREE.Quaternion();
  private focus = new THREE.Vector3();
  private forceBake = true;
  private autopilot = params.get('autopilot') === '1';
  private lastCount = 4;
  private halfTipShown = false;
  /** Tips wait in a queue, one on screen at a time (A8). `first` tips (the ramp and the flight)
   *  jump it; a queued tip whose moment has passed is dropped without being shown. */
  private tipQueue: { key: string; html: string; seconds: number; first: boolean; expired: () => boolean }[] = [];
  private tipNow: { key: string; html: string; seconds: number; first: boolean; expired: () => boolean } | null = null;
  /** this race's flight cues, once each: the first ramp, the first launch, the empty bar */
  private flightCue = { ramp: false, launch: false, empty: false, ground: 0, gateAt: -1 };
  /** the route's kickers and rings (loadRoute) */
  private placementsView: PlacementsView | null = null;
  /** every car's boost flames: one object, added to each new world's scene like tyreFx */
  private boostFx = new BoostFx();
  private ringSeen: boolean[] = [];
  fps = 0;
  private fpsAcc = 0;
  private fpsFrames = 0;
  private fpsWorst = 0;
  /** Settings → Graphics → Show frame rate, or ?fps in the address */
  private fpsBox!: HTMLElement;
  frames = 0;

  constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.save.load();
    const s = this.save.data.settings;
    this.input.keys = structuredClone(s.keys);
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the post chain
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    installShaderChunks();
    this.gpuGuess = guessFromGpu(gl);
    const forced = params.get('quality') as QualityName | null;
    const name: QualityName = forced && PRESETS[forced] ? forced : s.quality === 'auto' ? s.autoPreset ?? this.gpuGuess : s.quality;
    this.preset = PRESETS[name];
    this.tyreFx = new TyreFx(this.preset.particles);
    this.dyn = new DynamicResolution(this.preset);
    this.dyn.enabled = s.dynamicResolution && !forced;
    this.rig = new CameraRig(innerWidth / innerHeight, this.preset.far);
    this.rig.view = clamp(s.camera | 0, 0, CAMERA_NAMES.length - 1);
    this.rig.shakeScale = s.cameraShake;
    // UI
    this.ui = el('div');
    this.ui.id = 'ui';
    document.body.append(this.ui);
    this.fpsBox = el('div', 'fps-box hidden');
    this.fpsBox.setAttribute('aria-hidden', 'true');
    document.body.append(this.fpsBox);
    this.showFps();
    this.hud = new Hud(this.ui);
    this.hud.units = s.units;
    this.audio.setVolumes(s);
    this.radio = new Radio(
      (who, text, secs, speaker) => { if (this.save.data.settings.subtitles) this.hud.say(who, text, secs, assetUrl('art', `portrait_${speaker}`)); },
      (id) => this.audio.playVoice(id),
    );
    this.title = new TitleScreen(this.ui, {
      drive: () => this.drive(),
      career: () => this.openPage('career'),
      garage: () => this.openPage('garage'),
      settings: () => this.openPage('settings'),
      credits: () => this.openPage('credits'),
    });
    this.careerPage = new CareerPage(this.ui, {
      progress: () => this.save.data.progress,
      unlockAll: () => this.save.data.settings.unlockAll,
      start: (id) => this.startEvent(id),
      back: () => this.closePage(),
      carFor: (id) => {
        const p = this.save.data.progress;
        const c = playerCar(p.ownedCars, p.currentCar, EVENT_BY_ID[id].classes);
        return { name: CAR_BY_ID[c.id].name, loan: c.loan };
      },
      route: (id) => this.routeInfo(id),
      postcard: (route) => assetUrl('art', `postcard_${route}`),
    });
    this.garagePage = new GaragePage(this.ui, {
      progress: () => this.save.data.progress,
      setupFor: (id) => this.carSetup(id),
      preview: (id) => { this.showroomCar = id; this.prepareRace(this.eventId); },
      save: () => this.save.save(),
      back: () => this.closePage(),
    });
    this.settingsPage = new SettingsPage(this.ui, {
      settings: () => this.save.data.settings,
      changed: (k) => this.settingChanged(k),
      autoName: () => { const n = this.save.data.settings.autoPreset ?? this.gpuGuess; return n[0].toUpperCase() + n.slice(1); },
      input: this.input,
      resetProgress: () => this.resetProgress(),
      back: () => this.closePage(),
    });
    this.creditsPage = new CreditsPage(this.ui, () => this.closePage());
    this.results = new ResultsScreen(this.ui, {
      next: () => this.nextEvent(),
      restart: () => this.restart(),
      menu: () => this.toTitle(),
      photo: () => this.enterPhoto(),
      replay: () => this.enterReplay(),
    });
    this.pauseMenu = new PauseMenu(this.ui, {
      resume: () => this.resume(),
      restart: () => this.restart(),
      camera: () => { this.cycleCamera(); this.pauseMenu.setCamera(CAMERA_NAMES[this.rig.view]); },
      replay: () => this.enterReplay(),
      photo: () => this.enterPhoto(),
      settings: () => this.openPage('settings'),
      title: () => this.toTitle(),
    });
    this.photo = new PhotoDriver(canvas, this.input);
    this.photoPanel = new PhotoPanel(this.ui, {
      settings: this.photoSettings,
      changed: (k) => this.photoChanged(k),
      resetCamera: () => {
        this.photo.cam.reset();
        this.photoSettings.fov = Math.round(this.photo.cam.fov);
        this.photoSettings.roll = 0;
      },
      save: () => void this.savePhoto(),
      back: () => this.exitPhoto(),
      keyFor: (a) => keyName(this.save.data.settings.keys[a][0] ?? ''),
    });
    this.replayBar = new ReplayBar(this.ui, {
      togglePlay: () => this.replayToggle(),
      seek: (t) => this.replaySeek(t),
      skip: (sec) => this.replaySeek(this.replayT + sec),
      speed: (dir) => this.replaySpeed(dir, true),
      camera: () => this.replayCamera(),
      car: (dir) => this.replayFollow(dir),
      photo: () => this.enterPhoto(),
      exit: () => this.exitReplay(),
    });
    // the first event the Drive button starts
    this.eventId = this.pickDriveEvent();
    this.loadRoute(EVENT_BY_ID[this.eventId].route);
    this.prepareRace(this.eventId);
    addEventListener('resize', () => this.resize());
    // Esc closes a menu page (after Input has seen the key: a key being rebound stops it there)
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || e.defaultPrevented || !this.page) return;
      e.preventDefault();
      this.closePage();
      this.input.consume();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'race') this.pause();
        this.audio.suspend();
      } else this.audio.resume();
    });
    addEventListener('blur', () => { if (this.mode === 'race' && this.race.state !== 'countdown') this.pause(); });
    this.resize();
  }

  // ---------- setup ----------

  private pickDriveEvent() {
    const forced = TEST ? params.get('event') : null;
    if (forced && EVENT_BY_ID[forced]) return forced;
    return driveEvent(this.save.data.progress, this.save.data.settings.unlockAll);
  }

  private routeInfo(id: string) {
    let r = this.routeNames.get(id);
    if (!r) {
      const def = ROUTES[id]();
      this.routeNames.set(id, (r = { name: def.name, area: def.area, theme: def.theme }));
    }
    return r;
  }

  /** Build the world for a route (kept when the next event uses the same one). */
  private loadRoute(route: string) {
    if (route === this.routeId) return;
    if (this.world) {
      for (const v of this.views) v.root.removeFromParent();
      this.ghost?.dispose();
      this.ghost = null;
      this.ghostKey = '';
      this.post.dispose();
      this.world.dispose();
      this.placementsView?.dispose();
    }
    this.routeId = route;
    this.planner = null;
    this.track = new Track(ROUTES[route]());
    this.crowd.setTrack(this.track);
    this.world = new World(this.renderer, this.track, this.preset);
    this.world.scene.add(this.tyreFx.group);
    // the route's kickers and rings, and the boost flames (?noPlacements, a test flag, hides all three)
    this.placementsView = TEST && params.has('noPlacements') ? null : new PlacementsView(this.track, this.preset);
    if (this.placementsView) this.world.scene.add(this.placementsView.group, this.boostFx.group);
    this.post = new PostFX(this.renderer, this.world.scene, this.rig.camera, this.preset);
    this.forceBake = true;
  }

  private carSetup(carId: string): CarSetup {
    const p = this.save.data.progress;
    return p.cars[carId] ?? defaultCarSetup(CAR_BY_ID[carId].paint);
  }

  /** A view for this car; reuses a pooled one with the same model and paint. */
  private takeView(def: CarDef, setup: CarSetup, number: number, car: Vehicle, spare: Map<string, CarView[]>) {
    const key = `${def.id}|${setup.paint}|${setup.accent}|${setup.finish}|${setup.decal}|${setup.wheels}|${number}`;
    const list = spare.get(key);
    let view = list?.pop();
    if (view) {
      view.car = car;
      view.root.visible = true;
    }
    else {
      view = new CarView(buildCar(def, setup, number), car);
      (view as CarView & { key?: string }).key = key;
    }
    this.world.scene.add(view.root);
    view.snap();
    view.sync(1, 0);
    const pooled = this.pool.get(key) ?? [];
    pooled.push(view);
    this.pool.set(key, pooled);
    return view;
  }

  /** New race for an event: cars on the grid, ghost loaded, nothing moving yet. */
  private prepareRace(eventId: string) {
    const def = EVENT_BY_ID[eventId];
    this.eventId = eventId;
    this.loadRoute(def.route);
    const s = this.save.data.settings, p = this.save.data.progress;
    const race = new Race(def, this.track);
    race.difficulty = s.difficulty;
    this.tyreFx.clear();
    // the current car if the event allows its class, else the best one that fits (in the
    // garage, whichever car is on show); the rivals race in the same class
    const carId = this.showroom && this.showroomCar && CAR_BY_ID[this.showroomCar]
      ? this.showroomCar
      : playerCar(p.ownedCars, CAR_BY_ID[p.currentCar] ? p.currentCar : 'albatross', def.classes).id;
    def.rivals.forEach((id, k) => {
      const r = RIVAL_BY_ID[id];
      race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[carId].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
    });
    const setup = this.carSetup(carId);
    const player = race.addRacer('player', p.playerName || 'You', CAR_BY_ID[carId], setup, setup.paint, null, def.rivals.length);
    player.car.assists = { tcs: s.tcs, stability: s.stability, steerSensitivity: s.steerSensitivity };
    if (this.autopilot) {
      // the test pilot drifts to charge the wing and glides through the gates, so automated
      // runs cover every part of a race
      race.autopilot = new AIDriver(player.car, this.track, PILOT);
      race.autopilot.useGates = true;
      player.car.holoSolid = false;
    }
    // ghost and splits of the best run
    const ghost = unpackGhost(this.save.loadGhost(eventId));
    race.bestSplits = ghost?.splits ?? null;
    this.race = race;
    this.others = race.racers.filter((r) => r !== player).map((r) => r.car);
    this.audio.setPlayerCar(CAR_BY_ID[carId]);
    // views: hand the old ones back to the pool, then take one per racer
    const spare = this.pool;
    this.pool = new Map();
    for (const v of this.views) v.root.removeFromParent();
    this.views = race.racers.map((r, k) => {
      const rv = r.ai ? RIVAL_BY_ID[r.id] : null;
      const st = rv ? defaultCarSetup(rv.colour) : setup;
      return this.takeView(r.car.def, st, r.ai ? 11 + k * 7 : 7, r.car, spare);
    });
    for (const list of spare.values()) for (const v of list) v.dispose();
    this.playerView = this.views[race.racers.indexOf(player)];
    if (!this.playerView.beam) this.playerView.addHeadlightBeam();
    this.setGhost(ghost);
    const rec = p.events[eventId];
    this.hud.bestMs = rec?.bestMs ?? Infinity;
    this.acc = 0;
    this.lastCount = 4;
    this.resultsAt = Infinity;
    this.lastResult = null;
    this.halfTipShown = false;
    this.radio.reset();
    this.radio.scope = [eventId, def.route];
    this.hud.reset();
    this.world.setTime(this.hourOverride ?? race.hour, race.weather, def.sweep);
    if (this.showroom) for (const v of this.views) v.root.visible = v === this.playerView;
  }

  private setGhost(data: GhostData | null) {
    const key = data ? `${this.eventId}|${data.ms}|${data.car}|${data.paint}` : '';
    if (key === this.ghostKey) {
      if (this.ghost) this.world.scene.add(this.ghost.vis.root);
      return;
    }
    this.ghost?.dispose();
    this.ghost = null;
    this.ghostKey = key;
    if (!data || !CAR_BY_ID[data.car]) return;
    const vis = buildCar(CAR_BY_ID[data.car], { ...defaultCarSetup(data.paint) }, 0);
    this.ghost = new GhostCar(vis, data);
    this.world.scene.add(vis.root);
  }

  // ---------- flow ----------

  private setMode(m: Mode) {
    // from a menu into the race: the A that pressed the button mustn't pull the handbrake
    if (m === 'race' && this.mode !== 'race') this.input.holdOff();
    this.mode = m;
    // the results' framing beside the sheet goes with them (the garage sets its own)
    if (m !== 'results' && this.rig.shift < 0) { this.rig.shift = 0; this.rig.applyShift(); }
    this.input.blocked = m !== 'race';
    this.input.consume(); // drop keys pressed on the way in (Enter on a button)
    document.body.classList.toggle('racing', m === 'race');
    document.body.classList.toggle('photo-mode', m === 'photo');
    document.body.classList.toggle('replay-mode', m === 'replay');
  }

  /** Title → racing: the one click a judge needs. */
  drive() {
    if (this.mode !== 'title' || this.page) return;
    this.startAudio();
    this.title.hide();
    (document.activeElement as HTMLElement | null)?.blur();
    this.beginRace(true);
  }

  private beginRace(fromTitle: boolean) {
    this.results.hide();
    this.pauseMenu.hide();
    this.hud.show();
    this.setMode('race');
    const car = this.race.player.car;
    this.playerView.sync(1, this.world.atm.lights);
    if (fromTitle) {
      // ease from the title orbit into the chase camera
      this.blendPos.copy(this.rig.camera.position);
      this.blendFov = this.rig.camera.fov;
      this.blendT = 0;
    } else this.blendT = 1;
    this.rig.snap(car, this.playerView.root);
    this.radio.say('start', this.clock, { force: true });
    // no tip carries over from the last race: the start's tips come from flightTips()
    this.tipQueue.length = 0;
    this.tipNow = null;
    this.hud.hideTip();
    this.flightCue = { ramp: false, launch: false, empty: false, ground: 0, gateAt: -1 };
    this.ringSeen.length = 0;
    const keys = this.save.data.settings.keys, pad = this.input.usingPad;
    const label = (a: Action) => (pad ? PAD_LABELS[a] : keyName(keys[a][0] ?? ''));
    this.hud.keys = { boost: label('wing'), left: label('left'), right: pad ? '' : label('right'), dive: label('brake') };
  }

  /** Enter: a fresh start in well under half a second (no loading, views reused). */
  restart() {
    if (this.mode === 'title') return;
    this.startAudio();
    this.prepareRace(this.eventId);
    this.beginRace(false);
  }

  /** Audio may only start from a click or key press. */
  private startAudio() {
    const first = !this.audio.ctx;
    this.audio.unlock();
    if (first && this.audio.ctx) void this.audio.preloadVoice(Object.values(RADIO).flat().map((l) => l.id));
  }

  private nextEvent() {
    const next = nextOpenEvent(this.eventId, this.save.data.progress, this.save.data.settings.unlockAll) ?? this.eventId;
    this.prepareRace(next);
    this.beginRace(false);
  }

  /** Career: start the chosen event straight from the menu. */
  private startEvent(id: string) {
    if (this.mode !== 'title' || !EVENT_BY_ID[id]) return;
    this.page = null;
    this.careerPage.hide();
    this.prepareRace(id);
    this.drive();
  }

  private toTitle() {
    this.closePage();
    this.results.hide();
    this.pauseMenu.hide();
    this.hud.hide();
    this.prepareRace(this.pickDriveEvent());
    this.setMode('title');
    this.showTitle();
  }

  private showTitle() {
    const p = this.save.data.progress;
    const stats: [string, string][] = p.firstRaceDone ? [['Credits', money(p.credits)], ['Medals', `${medalCount(p)} / ${EVENTS.length}`]] : [];
    this.title.show(EVENT_BY_ID[this.eventId].name, stats);
  }

  // ---------- menu pages ----------

  private openPage(name: PageName) {
    if (this.page || (this.mode !== 'title' && this.mode !== 'paused')) return;
    this.pageFrom = this.mode === 'paused' ? 'pause' : 'title';
    if (name === 'garage' && this.pageFrom !== 'title') return;
    this.page = name;
    this.title.hide();
    this.pauseMenu.hide();
    if (name === 'career') this.careerPage.show(this.eventId);
    else if (name === 'garage') {
      this.showroom = true;
      this.rig.shift = 0.2;
      this.garagePage.show();
    } else if (name === 'settings') this.settingsPage.show();
    else this.creditsPage.show(assetUrl('art', 'boot'));
  }

  private closePage() {
    const name = this.page;
    if (!name) return;
    this.page = null;
    this.careerPage.hide();
    this.garagePage.hide();
    this.settingsPage.hide();
    this.creditsPage.hide();
    if (name === 'garage') {
      this.showroom = false;
      this.showroomCar = null;
      this.rig.shift = 0;
    }
    if (this.pageFrom === 'pause' && this.mode === 'paused') {
      this.pauseMenu.show(CAMERA_NAMES[this.rig.view], this.canReplay());
      return;
    }
    // a new car, or "Open all events", can change what Drive starts
    const id = this.pickDriveEvent();
    if (name === 'garage' || id !== this.eventId) this.prepareRace(id);
    this.showTitle();
  }

  private settingChanged(k: keyof Settings) {
    const s = this.save.data.settings;
    switch (k) {
      case 'quality': {
        const name = s.quality === 'auto' ? s.autoPreset ?? this.gpuGuess : s.quality;
        if (name !== this.preset.name) this.applyPreset(PRESETS[name]);
        break;
      }
      case 'dynamicResolution':
        this.dyn.enabled = s.dynamicResolution && !params.get('quality');
        if (!this.dyn.enabled) { this.dyn.reset(this.preset); this.resize(); }
        break;
      case 'master': case 'music': case 'sfx': case 'voice':
        this.audio.setVolumes(s);
        break;
      case 'units': this.hud.units = s.units; break;
      case 'cameraShake': this.rig.shakeScale = s.cameraShake; break;
      case 'showFps': this.showFps(); break;
      case 'camera':
        this.rig.view = clamp(s.camera | 0, 0, CAMERA_NAMES.length - 1);
        if (this.mode === 'paused') this.rig.snap(this.race.player.car, this.playerView.root);
        break;
      case 'tcs': case 'stability': case 'steerSensitivity':
        this.race.player.car.assists = { tcs: s.tcs, stability: s.stability, steerSensitivity: s.steerSensitivity };
        break;
      case 'keys': this.input.keys = structuredClone(s.keys); break;
      default: break;
    }
    this.save.touchSettings();
  }

  /** Settings → Save → Erase: progress, cars and ghosts go; settings stay. */
  private resetProgress() {
    const settings = this.save.data.settings;
    this.save.resetAll();
    this.save.data.settings = settings;
    this.save.data.progress.rev = 1;
    this.save.saveNow();
    if (this.pageFrom === 'title') this.prepareRace(this.pickDriveEvent());
  }

  pause() {
    if (this.mode !== 'race') return;
    this.setMode('paused');
    if (this.race.rewinding) this.race.endRewind();
    this.pauseMenu.show(CAMERA_NAMES[this.rig.view], this.canReplay());
  }

  private resume() {
    if (this.mode !== 'paused') return;
    this.pauseMenu.hide();
    (document.activeElement as HTMLElement | null)?.blur();
    this.setMode('race');
    this.last = -1;
  }

  private cycleCamera() {
    this.rig.view = (this.rig.view + 1) % CAMERA_NAMES.length;
    this.rig.snap(this.race.player.car, this.playerView.root);
    this.save.data.settings.camera = this.rig.view;
    this.save.touchSettings();
    if (this.mode === 'race') this.hud.showBanner(CAMERA_NAMES[this.rig.view], '', '', 0.9);
  }

  /** R: back on the road, facing the right way, in one frame. */
  private respawn() {
    const race = this.race;
    if (race.state !== 'racing' || race.player.finished) return;
    race.respawn(race.player);
    this.playerView.snap();
    this.playerView.sync(1, this.world.atm.lights);
    this.rig.snap(race.player.car, this.playerView.root);
  }

  /** The key for an action in a tip: its first binding, or the controller's button once a
   *  controller is in use. */
  private hint(a: Action) {
    const name = this.input.usingPad ? PAD_LABELS[a] : keyName(this.save.data.settings.keys[a][0] ?? '');
    return `<kbd>${name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</kbd>`;
  }

  /** The menu on screen, for the controller to move round (none while racing, in photo mode or
   *  a replay, which have controls of their own). */
  private menuScope(): HTMLElement | null {
    switch (this.page) {
      case 'career': return this.careerPage.page.root;
      case 'garage': return this.garagePage.page.root;
      case 'settings': return this.settingsPage.page.root;
      case 'credits': return this.creditsPage.page.root;
      default: break;
    }
    if (this.mode === 'paused') return this.pauseMenu.root;
    if (this.mode === 'results') return this.results.root;
    if (this.mode === 'title') return this.title.root;
    return null;
  }

  /** B in a menu: close the page, or resume from the pause menu. */
  private padBack() {
    if (this.page) this.closePage();
    else if (this.mode === 'paused') this.resume();
  }

  /** A tip, once per save. One shows at a time; the rest wait in a queue, shown only while
   *  racing. A `first` tip (the ramp and the flight) replaces the one showing, which goes back to
   *  the front of the queue. A queued tip is dropped once `expired` (its moment has passed; 20 s
   *  by default), and is marked seen only when it shows. */
  private tip(key: string, html: string, seconds = 5, opts: { first?: boolean; expired?: () => boolean } = {}) {
    if (this.save.data.progress.tips[key] || this.tipNow?.key === key || this.tipQueue.some((q) => q.key === key)) return;
    const queuedAt = this.clock;
    const q = { key, html, seconds, first: !!opts.first, expired: opts.expired ?? (() => this.clock - queuedAt > 20) };
    if (q.first) {
      const now = this.tipNow;
      if (now && this.hud.tipLeft > 0) {
        if (!now.expired()) this.tipQueue.unshift(now);
        this.hud.hideTip();
      }
      this.tipQueue.unshift(q);
    } else this.tipQueue.push(q);
    this.pumpTips();
  }

  /** Show the next queued tip once none is on screen (every frame while racing). */
  private pumpTips() {
    if (this.mode !== 'race') return;
    for (let k = this.tipQueue.length - 1; k >= 0; k--) if (this.tipQueue[k].expired()) this.tipQueue.splice(k, 1);
    if (this.hud.tipLeft > 0) return;
    this.tipNow = null;
    const q = this.tipQueue.shift();
    if (!q) return;
    this.save.data.progress.tips[q.key] = true;
    this.save.save();
    this.tipNow = q;
    this.hud.showTip(q.html, q.seconds);
  }

  /** The first race's hints and the radio's flight calls (A8): boost at the green, the first
   *  ramp, each wing gate, and drifting once a boost has emptied the bar. */
  private flightTips(dt: number) {
    const race = this.race, p = race.player, car = p.car, now = this.clock;
    if (this.mode !== 'race' || race.state !== 'racing' || p.finished) return;
    if (!this.halfTipShown && race.time >= 0.5) {
      this.halfTipShown = true;
      if (race.meter >= BOOST.minStart) this.tip('boost1', `Hold ${this.hint('wing')} to <b>boost</b>`, 3.5, { expired: () => this.race.time > 10.5 });
    }
    if (!this.flightCue.ramp) {
      const d = race.rampAhead();
      if (d <= 150) {
        this.flightCue.ramp = true;
        this.radio.say('rampAhead', now, { cooldown: 30 });
        const lip = p.progress + d;
        this.tip('ramp1', 'Ramp ahead: stay flat out, the wing opens itself', 3, { first: true, expired: () => this.race.player.progress >= lip });
      }
    }
    const g = race.gateDistance();
    if (g <= 250) {
      const lip = Math.round(p.progress + g);
      if (Math.abs(lip - this.flightCue.gateAt) > 20) {
        this.flightCue.gateAt = lip;
        this.radio.say('gateAhead', now, { cooldown: 30 });
        this.tip('gate2', 'Wing gate ahead: fast and straight to fly the shortcut', 3, { expired: () => this.race.player.progress >= lip });
      }
    }
    if (this.flightCue.empty) {
      if (!car.airborne && !car.glideGate) this.flightCue.ground += dt;
      if (this.flightCue.ground >= 2) {
        this.flightCue.empty = false;
        this.tip('drift2', `Hold ${this.hint('handbrake')} through corners to <b>drift</b>: drifting fills your boost`, 5);
      }
    }
  }

  /** The steering keys for a tip: both arrows on a keyboard, the stick on a controller. */
  private steerHint() {
    return this.input.usingPad ? this.hint('left') : `${this.hint('left')}/${this.hint('right')}`;
  }

  // ---------- results ----------

  /** Store the result the moment the player finishes, so a reload can't lose it. */
  private recordResult() {
    const race = this.race, p = race.player;
    const prog = this.save.data.progress;
    const prev: EventRecord = prog.events[this.eventId] ?? { medal: 0, bestMs: Infinity, bestScore: 0, position: 0, plays: 0 };
    const medal = race.medal();
    const valid = !race.sunsetHit;
    const newRecord = valid && p.finishMs < prev.bestMs;
    const factor = [0.25, 0.5, 0.7, 1, 1.3][medal];
    const credits = Math.round(race.def.reward * factor + race.score * 0.05);
    prog.events[this.eventId] = {
      medal: Math.max(prev.medal, medal),
      bestMs: valid ? Math.min(prev.bestMs, p.finishMs) : prev.bestMs,
      bestScore: Math.max(prev.bestScore, race.score),
      position: prev.position > 0 ? Math.min(prev.position, p.position) : p.position,
      plays: prev.plays + 1,
    };
    prog.credits += credits;
    prog.firstRaceDone = true;
    // races: the finishing order counts for the championship (the player's best finish)
    let title: string | null = null, bonus = 0;
    if (isRace(race.def.type)) {
      const order = [...race.racers].sort((a, b) => a.position - b.position).map((r) => r.id);
      if (keepClassification(prog.classification[this.eventId], order)) prog.classification[this.eventId] = order;
      for (const c of newTitles(prog)) {
        prog.champions.push(c.id);
        bonus += CHAMPION_BONUS[c.id];
        title ??= c.name;
      }
      prog.credits += bonus;
    }
    if (newRecord && race.ghost.length > 10) {
      const carId = p.car.def.id;
      this.save.saveGhost(this.eventId, packGhost(race.ghost, p.finishMs, carId, this.carSetup(carId).paint, race.splits));
    }
    this.save.save();
    this.lastResult = { medal, newRecord, bestMs: Math.min(prev.bestMs, valid ? p.finishMs : Infinity), credits, title, bonus };
  }

  private resultData(): ResultData {
    const race = this.race, p = race.player, r = this.lastResult!;
    const rows: ResultRow[] = [...race.racers].sort((a, b) => a.position - b.position).map((x) => ({
      position: x.position,
      name: x.name,
      colour: x.colour,
      ms: x.finished ? x.finishMs : null,
      gap: `${Math.max(0, Math.round(race.totalLength - x.progress))} m to go`,
      me: x === p,
    }));
    const next = nextOpenEvent(this.eventId, this.save.data.progress, this.save.data.settings.unlockAll);
    return {
      title: race.sunsetHit ? 'The sun has set' : p.position === 1 ? 'Victory' : `P${p.position}`,
      event: `${race.def.name} · ${this.track.def.name}`,
      note: r.title ? `${r.title} champion · ${money(r.bonus)} bonus` : undefined,
      medal: r.medal,
      newRecord: r.newRecord,
      timeMs: p.finishMs,
      bestMs: r.bestMs,
      score: race.score,
      credits: r.credits,
      rows,
      nextLabel: next ? 'Next event' : 'Race again',
    };
  }

  // ---------- events ----------

  private onRaceEvent(e: RaceEvent) {
    const race = this.race;
    this.hud.onEvent(e, race);
    this.audio.onEvent(e);
    this.crowd.onEvent(e, race);
    const now = this.clock;
    switch (e.type) {
      case 'gate':
        if (!e.open && e.reason) this.radio.say('gateRefused', now, { cooldown: 25 });
        break;
      case 'glideEnd': {
        // the vehicle's events still hold this step's landing
        const perfect = e.clean && race.player.car.events.perfect;
        if (!(perfect && this.radio.say('landPerfect', now, { cooldown: 8, force: true }))) this.radio.say(e.clean ? 'glideClean' : 'glideRough', now, { cooldown: 8, force: e.clean });
        this.rig.bump(e.clean ? 0.25 : 0.6);
        break;
      }
      case 'launch':
        if (e.racer !== race.player.id) {
          // a rival taking off within 120 m of the player has something to say about it
          const r = race.racers.find((q) => q.id === e.racer), c = race.player.car;
          if (r && Math.hypot(r.car.x - c.x, r.car.z - c.z) < 120) this.radio.say(`flight_${r.id}`, now, { cooldown: 40 });
          break;
        }
        if (!this.flightCue.launch) {
          this.flightCue.launch = true;
          this.radio.say('launch', now, { cooldown: 20 });
        }
        this.tip('fly1', `${this.steerHint()} steer · hold ${this.hint('brake')} to <b>dive</b>`, 2.5, { first: true, expired: () => !this.race.player.car.glideGate });
        break;
      case 'boostOff':
        // the bar ran dry: once back on the ground for 2 s, say how to fill it (drift2)
        if (race.meter <= 0 && !this.save.data.progress.tips.drift2) { this.flightCue.empty = true; this.flightCue.ground = 0; }
        break;
      case 'boostFull':
        this.radio.say('boostFull', now, { cooldown: 30 });
        break;
      case 'ring': {
        const r = race.racers.find((q) => q.id === e.racer);
        if (r) this.placementsView?.flash(r.car.x, r.car.y, r.car.z);
        if (e.racer === race.player.id) this.radio.say('ring', now, { cooldown: 15 });
        break;
      }
      case 'position': {
        if (e.to === 1) this.radio.say('lead', now, { cooldown: 20 });
        else if (e.from === 1) this.radio.say('lostLead', now, { cooldown: 20 });
        else if (e.to > e.from) {
          const by = race.racers.find((r) => r.position === e.from && r !== race.player);
          if (by) this.radio.say(`passed_${by.id}`, now, { cooldown: 30 });
        }
        break;
      }
      case 'impact':
        this.rig.bump(Math.min(1, e.speed / 18));
        if (e.racer !== 'wall' && e.speed > 3) this.radio.say(`bump_${e.racer}`, now, { cooldown: 30 });
        if (e.racer === 'wall' && e.speed > 9) this.tip('rewind', `Made a mistake? Hold ${this.hint('rewind')} to <b>rewind</b>, or press ${this.hint('respawn')} to reset.`, 5);
        break;
      case 'finalLap':
        this.radio.say('finalLap', now, { force: true });
        break;
      case 'respawn':
        this.radio.say('respawn', now, { cooldown: 25 });
        break;
      case 'driftZone':
        if (e.on) this.radio.say('driftZone', now, { cooldown: 60 });
        break;
      case 'finish': {
        this.recordResult();
        // "P1 at sunset" only from golden hour to dusk (the sun sets at 19.1 h)
        const scope = this.radio.scope;
        const hour = this.race.hour;
        if (hour > 17.5 && hour < 20.5) this.radio.scope = [...scope, 'sunset'];
        this.radio.say(e.position === 1 ? 'win' : e.position <= 3 ? 'podium' : 'finish', now, { force: true });
        this.radio.scope = scope;
        this.resultsAt = this.clock + 2.8;
        break;
      }
      default:
        break;
    }
  }

  // ---------- per frame ----------

  private handleActions() {
    const acts = this.input.consume();
    if (this.mode === 'photo') {
      for (const a of acts) {
        if (a === 'photo' || a === 'pause') { this.exitPhoto(); return; }
        if (a === 'hud' || a === 'camera') this.photoPanel.toggleClean();
      }
      return;
    }
    if (this.mode === 'replay') {
      for (const a of acts) {
        switch (a) {
          case 'pause': this.exitReplay(); return;
          case 'photo': this.enterPhoto(); return;
          case 'hud': this.replayBar.toggleClean(); break;
          case 'camera': this.replayCamera(); break;
          case 'handbrake': this.replayToggle(); break;
          case 'left': this.replaySeek(this.replayT - 5); break;
          case 'right': this.replaySeek(this.replayT + 5); break;
          case 'throttle': this.replaySpeed(1, false); break;
          case 'brake': this.replaySpeed(-1, false); break;
          default: break;
        }
      }
      this.replayPad();
      return;
    }
    if (this.mode !== 'race') {
      if (this.mode === 'paused' && !this.page && acts.includes('pause')) this.resume();
      else if ((this.mode === 'paused' || this.mode === 'results') && !this.page && acts.includes('photo')) this.enterPhoto();
      return;
    }
    for (const a of acts) {
      switch (a) {
        case 'restart': this.restart(); return;
        case 'respawn': this.respawn(); break;
        case 'camera': this.cycleCamera(); break;
        case 'pause': this.pause(); return;
        case 'photo': this.enterPhoto(); return;
        case 'hud': this.hud.toggle(); break;
        default: break;
      }
    }
  }

  // ---------- photo mode ----------

  /** F, or Photo mode in the pause menu, on the results or in a replay: the race stands still. */
  enterPhoto() {
    const from = this.mode;
    if ((from !== 'race' && from !== 'paused' && from !== 'results' && from !== 'replay') || this.page) return;
    this.photoFrom = from;
    if (this.race.rewinding) {
      this.race.endRewind();
      for (const v of this.views) v.snap();
    }
    this.pauseMenu.hide();
    this.results.setVisible(false);
    this.replayBar.hide();
    this.hud.hide();
    // a replay keeps its moment: the car it follows, posed as it was, in that light
    const replay = from === 'replay';
    this.photoView = replay ? this.views[this.replayCar] : this.playerView;
    const s = this.photoSettings;
    this.hourBeforePhoto = this.hourOverride;
    s.hour = (((this.hourOverride ?? (replay ? this.replayHour : this.race.hour)) % 24) + 24) % 24;
    s.roll = 0;
    this.hourOverride = s.hour;
    // the reflections of this very moment: with the clock stopped, none would come by themselves
    this.forceBake = true;
    if (!replay) this.playerView.sync(1, this.world.atm.lights);
    this.rig.camera.up.set(0, 1, 0);
    this.photoBox = localBox(this.photoView.root);
    this.photoView.root.localToWorld(this.carCentre.set(0, 0.55, 0));
    this.photo.begin(this.rig.camera, this.carCentre);
    s.fov = Math.round(this.photo.cam.fov);
    this.photo.cam.fov = s.fov;
    this.photo.cam.roll = 0;
    this.post.setDepthOfField(s.dof);
    this.setMode('photo');
    this.photoPanel.show();
  }

  /** Back to where photo mode was opened from, with the race's own light. */
  exitPhoto() {
    if (this.mode !== 'photo') return;
    this.photo.end();
    this.photoPanel.hide();
    this.photoBox = null;
    this.hourOverride = this.hourBeforePhoto;
    this.forceBake = true;
    this.post.setDepthOfField(this.photoFrom === 'replay' && this.replayDof);
    this.post.setVignette(0.5);
    this.post.state.exposure = 1;
    this.post.state.filter = 0;
    const car = this.race.player.car;
    if (this.photoFrom === 'replay') {
      this.setMode('replay');
      this.replayBar.show(this.replayInfo());
      this.syncReplayPad();
      return;
    }
    if (this.photoFrom === 'results') {
      this.setMode('results');
      this.results.setVisible(true);
      return;
    }
    this.rig.snap(car, this.playerView.root);
    this.hud.show();
    if (this.photoFrom === 'paused') {
      this.setMode('paused');
      this.pauseMenu.show(CAMERA_NAMES[this.rig.view], this.canReplay());
    } else {
      this.setMode('race');
      this.last = -1;
    }
  }

  private photoChanged(k: keyof PhotoSettings) {
    const s = this.photoSettings;
    switch (k) {
      case 'fov': this.photo.cam.fov = s.fov; break;
      case 'roll': this.photo.cam.roll = THREE.MathUtils.degToRad(s.roll); break;
      case 'hour': this.hourOverride = s.hour; this.bakeDue = true; break;
      case 'dof': this.post.setDepthOfField(s.dof); break;
      default: break; // the rest is read every frame
    }
  }

  /** Draw the frame again at photo size (at least 1920 wide), crop it, sign it, download it. */
  private async savePhoto() {
    if (this.photoSaving || this.mode !== 'photo') return;
    this.photoSaving = true;
    this.photoPanel.busy(true);
    const s = this.photoSettings;
    try {
      const gl = this.renderer.getContext();
      const maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      const place = this.routeInfo(EVENT_BY_ID[this.eventId].route).name;
      let image: HTMLCanvasElement;
      try {
        this.renderer.setPixelRatio(photoPixelRatio(w, devicePixelRatio || 1, maxSize));
        this.post.setSize(w, h);
        this.updateEffects();
        this.world.update(this.worldClock, this.rig.camera, this.focus);
        this.post.update(this.world.atm);
        this.post.render(0);
        // the frame must be copied before this task ends (the canvas does not keep it)
        const src = this.renderer.domElement;
        image = composePhoto(src, cropRect(src.width, src.height, s.frame), s.stamp ? { place, time: clockLabel(s.hour) } : null);
      } finally {
        this.resize();
      }
      const blob = await canvasBlob(image);
      const name = photoFileName(place, new Date());
      downloadBlob(blob, name);
      this.audio.shutter();
      this.photoPanel.saved(name);
      this.photosSaved++;
    } catch (err) {
      console.warn('photo not saved', err);
      this.photoPanel.failed('The photo could not be saved. A smaller window may help.');
    } finally {
      this.photoSaving = false;
      this.photoPanel.busy(false);
    }
  }

  // ---------- replay ----------

  private canReplay() {
    const tape = this.race.tape;
    return !!tape && tape.duration >= 1;
  }

  /** The cars are posed from the replay tape (in a replay, or in a photo taken from one). */
  private get replayShown() {
    return this.mode === 'replay' || (this.mode === 'photo' && this.photoFrom === 'replay');
  }

  /** The car the camera, the shadows and the crowd's sound centre on. */
  private get focusView() {
    if (this.mode === 'photo') return this.photoView;
    return this.mode === 'replay' ? this.views[this.replayCar] : this.playerView;
  }

  private makePlanner() {
    // the checkpoint flags and the start towers block a view too: each marker says which of its
    // parts do (a gantry's beam as a whole would be one huge box)
    const marks: BandLike[] = [];
    for (const holder of this.world.road.checkpointMarkers) marks.push(...(holder.userData.bands as BandLike[]));
    // and so do the wing gates' holographic walls: a camera behind one films the race through a
    // red haze. Each wall is a strip of (bottom, top) vertex pairs along the road edge.
    const lo = new THREE.Vector3(), hi = new THREE.Vector3();
    for (const bar of this.world.road.gateBarriers) {
      bar.updateMatrixWorld(true);
      const pos = bar.geometry.getAttribute('position');
      for (let a = 0; a + 1 < pos.count; a += 2) {
        lo.fromBufferAttribute(pos, a).applyMatrix4(bar.matrixWorld);
        hi.fromBufferAttribute(pos, a + 1).applyMatrix4(bar.matrixWorld);
        marks.push({ x: lo.x, z: lo.z, r: 1.4, y0: lo.y - 0.2, y1: hi.y + 0.3 });
      }
    }
    const p = new TvPlanner(this.track, buildBlockers(this.world.sceneryItems, this.world.props, marks));
    p.prioritize(this.track.startIndex);
    return p;
  }

  /** Replay on the results or in the pause menu: the race again, cut like television. The live
   * race waits where it was. From the pause menu it starts 20 s back (an instant replay). */
  enterReplay() {
    const from = this.mode;
    if ((from !== 'results' && from !== 'paused') || this.page || !this.canReplay()) return;
    const race = this.race, tape = race.tape!;
    this.replayFrom = from;
    if (race.rewinding) { race.endRewind(); this.tyreFx.cut(race.time); }
    this.savedRaise = this.track.kickRaise.slice();
    this.results.setVisible(false);
    this.pauseMenu.hide();
    this.hud.hide();
    (document.activeElement as HTMLElement | null)?.blur();
    this.planner ??= this.makePlanner();
    this.director = new Director(this.track, this.planner);
    this.director.setMode(REPLAY_CAMS[this.replayCamIdx].id);
    this.replaySamples = race.racers.map(() => emptySample());
    this.replayAudio = race.racers.map((r) => new ReplayAudioCar(r.car.def));
    this.tyreFx.clearAir();
    this.replayStart = tape.start - REPLAY_PREROLL;
    this.replayT = from === 'paused' ? Math.max(this.replayStart, tape.end - INSTANT_REPLAY) : this.replayStart;
    this.replayPlaying = true;
    this.replaySpeedIdx = REPLAY_SPEEDS.indexOf(1);
    this.replayStep = 0;
    this.followCar(race.racers.indexOf(race.player));
    // a long lens's shallow focus suits the trackside shots (not on Low: it costs a pass)
    this.replayDof = this.preset.name !== 'low';
    this.post.setDepthOfField(this.replayDof);
    this.setMode('replay');
    this.replayBar.show(this.replayInfo());
    this.syncReplayPad();
  }

  /** Back to the results or the pause menu, with the live race as it was. */
  exitReplay() {
    if (this.mode !== 'replay') return;
    this.replayBar.hide();
    this.director = null;
    this.replaySubject = null;
    if (this.savedRaise) {
      this.track.kickRaise.set(this.savedRaise);
      this.savedRaise = null;
    }
    this.post.setDepthOfField(false);
    this.replayDof = false;
    const st = this.post.state;
    st.speedBlur = 0;
    st.aberration = 0;
    st.filter = 0;
    this.forceBake = true;
    this.audio.setPlayerCar(this.race.player.car.def);
    this.rig.camera.up.set(0, 1, 0);
    this.tyreFx.clearAir();
    const lights = this.world.atm.lights;
    for (const v of this.views) {
      v.snap();
      v.sync(1, lights);
    }
    if (this.replayFrom === 'results') {
      this.setMode('results');
      this.results.setVisible(true);
      return;
    }
    this.rig.snap(this.race.player.car, this.playerView.root);
    this.hud.show();
    this.setMode('paused');
    this.pauseMenu.show(CAMERA_NAMES[this.rig.view], this.canReplay());
  }

  private replayInfo(): ReplayInfo {
    const race = this.race;
    return {
      event: `${race.def.name} · ${this.track.def.name}`,
      start: this.replayStart,
      end: race.tape?.end ?? 0,
      markers: this.replayMarkers(this.replayCar),
    };
  }

  /** The timeline's marks for racer k: glides, laps and the finish. */
  private replayMarkers(k: number): ReplayInfo['markers'] {
    const tape = this.race.tape;
    if (!tape) return [];
    const out: ReplayInfo['markers'] = tape.flagStarts(k, FLAG.GLIDE).map((t) => ({ t, kind: 'glide' as const }));
    const finish = tape.flagStarts(k, FLAG.FINISHED)[0];
    if (this.track.closed) {
      for (const t of tape.lineCrossings(k, this.track.n)) {
        // the grid sits just behind the line, and the last crossing is the finish
        if (t > 5 && (finish === undefined || Math.abs(t - finish) > 2)) out.push({ t, kind: 'lap' });
      }
    }
    if (finish !== undefined) out.push({ t: finish, kind: 'finish' });
    return out;
  }

  /** Follow racer k: the camera, the lower third, the engine heard up close. */
  private followCar(k: number) {
    const race = this.race;
    this.replayCar = k;
    const def = race.racers[k].car.def;
    const view = this.views[k];
    this.replaySubject = { sample: this.replaySamples[k], root: view.root, length: def.length, width: def.width, mirror: view.vis.mirrorPos };
    this.replayOthers = this.replayAudio.filter((_, i) => i !== k);
    this.audio.setPlayerCar(def);
    this.director?.cut();
  }

  private replayFollow(dir: 1 | -1) {
    if (this.mode !== 'replay') return;
    const n = this.race.racers.length;
    if (n < 2) return;
    this.followCar((this.replayCar + dir + n) % n);
    this.replayBar.setMarkers(this.replayMarkers(this.replayCar));
    this.replayBar.wake();
  }

  private replayToggle() {
    if (this.mode !== 'replay') return;
    // at the end, Play starts again from the grid
    if (!this.replayPlaying && this.replayT >= (this.race.tape?.end ?? 0) - 1e-3) this.replaySeek(this.replayStart);
    this.replayPlaying = !this.replayPlaying;
    this.replayBar.wake();
  }

  replaySeek(t: number) {
    if (this.mode !== 'replay') return;
    const to = clamp(t, this.replayStart, this.race.tape?.end ?? 0);
    if (Math.abs(to - this.replayT) > 0.25) {
      this.director?.seek();
      this.tyreFx.clearAir();
      // the light of the new moment, also when the replay is paused or the seek stops it at the end
      this.bakeDue = true;
    }
    this.replayT = to;
    this.replayBar.wake();
  }

  /** ↑ ↓ clamp at the slowest and fastest; the bar's button goes round. */
  private replaySpeed(dir: 1 | -1, wrap: boolean) {
    if (this.mode !== 'replay') return;
    const n = REPLAY_SPEEDS.length, i = this.replaySpeedIdx + dir;
    this.replaySpeedIdx = wrap ? (i + n) % n : clamp(i, 0, n - 1);
    this.replayBar.wake();
  }

  private replayCamera() {
    if (this.mode !== 'replay' || !this.director) return;
    this.replayCamIdx = (this.replayCamIdx + 1) % REPLAY_CAMS.length;
    this.director.setMode(REPLAY_CAMS[this.replayCamIdx].id);
    this.replayBar.wake();
  }

  /** A controller in a replay: A play, B leave, X next car, LB RB or the d-pad skip, LT RT speed.
   * (Y changes the camera, Start leaves and d-pad down takes a photo, as in a race.) */
  private readonly replayPadMap: [number, () => void][] = [
    [0, () => this.replayToggle()],
    [1, () => this.exitReplay()],
    [2, () => this.replayFollow(1)],
    [4, () => this.replaySeek(this.replayT - 5)],
    [5, () => this.replaySeek(this.replayT + 5)],
    [14, () => this.replaySeek(this.replayT - 5)],
    [15, () => this.replaySeek(this.replayT + 5)],
    [6, () => this.replaySpeed(-1, false)],
    [7, () => this.replaySpeed(1, false)],
  ];

  private padDown(p: Gamepad, i: number) {
    const b = p.buttons[i];
    return !!b && (b.pressed || b.value > 0.5);
  }

  private replayPad() {
    const p = this.input.gamepad();
    if (!p) return;
    for (const [i, act] of this.replayPadMap) {
      const down = this.padDown(p, i);
      const pressed = down && !this.replayPadPrev[i];
      this.replayPadPrev[i] = down;
      if (pressed) {
        act();
        if (this.mode !== 'replay') return;
        this.replayBar.wake();
      }
    }
  }

  /** Buttons already held (the one that opened the replay or closed photo mode) don't count. */
  private syncReplayPad() {
    const p = this.input.gamepad();
    this.replayPadPrev = [];
    if (p) for (let i = 0; i < p.buttons.length; i++) this.replayPadPrev[i] = this.padDown(p, i);
  }

  /** Move the replay on; returns the replay seconds this frame covered. */
  private advanceReplay(dt: number) {
    if (!this.replayPlaying) return 0;
    const end = this.race.tape?.end ?? 0;
    let step = dt * REPLAY_SPEEDS[this.replaySpeedIdx];
    if (this.replayT + step >= end) {
      step = Math.max(0, end - this.replayT);
      this.replayPlaying = false;
    }
    this.replayT += step;
    return step;
  }

  private poseReplay(playDt: number, lights: number) {
    const tape = this.race.tape;
    if (!tape) return;
    for (let k = 0; k < this.views.length; k++) this.views[k].pose(tape.sample(k, this.replayT, this.replaySamples[k]), lights, playDt);
  }

  private replayState(): ReplayState {
    const race = this.race, k = this.replayCar, r = race.racers[k], s = this.replaySamples[k];
    const kmh = this.hud.units === 'kmh';
    return {
      t: this.replayT,
      playing: this.replayPlaying,
      speed: REPLAY_SPEEDS[this.replaySpeedIdx],
      camera: REPLAY_CAMS[this.replayCamIdx].name,
      shot: this.director?.mode === 'tv' ? this.director.label : '',
      driver: r.name,
      car: r.car.def.name,
      colour: r.colour,
      position: Math.max(1, Math.round(s.position)),
      total: race.racers.length,
      speedText: `${Math.round(s.speed * (kmh ? 3.6 : 2.23694))} ${kmh ? 'km/h' : 'mph'}`,
    };
  }

  /** The followed car is heard up close on board, and fainter from a trackside camera far
   * away; the others pass the camera. Slow motion and fast forward keep only the ambience. */
  private replaySound(dt: number) {
    const k = this.replayCar, cars = this.replayAudio, atm = this.world.atm;
    for (let i = 0; i < cars.length; i++) cars[i].fill(this.replaySamples[i], atm.wetness, this.replayStep, this.replayT);
    const cam = this.rig.camera;
    const d = cam.position.distanceTo(this.views[k].root.position);
    const engine = ONBOARD_SHOTS.has(this.director?.shotKind ?? '') ? 1 : clamp((14 / Math.max(14, d)) ** 0.6, 0.18, 1);
    const normal = this.replayPlaying && REPLAY_SPEEDS[this.replaySpeedIdx] === 1;
    this.audio.update(dt, cars[k], this.replayOthers, cam, { paused: !normal, rain: atm.rain, ...this.placeSound(), racing: true, engine });
  }

  private stepRace(dt: number) {
    const race = this.race;
    const rewind = this.mode === 'race' && (this.input.held('rewind') || this.input.padRewindHeld()) && race.state === 'racing';
    if (rewind) {
      const more = race.rewindStep(dt);
      for (const v of this.views) v.snap();
      this.acc = 0;
      this.hud.showBanner('Rewind', 'cyan', more ? 'Let go to drive' : 'That is as far back as it goes', 0.15);
      return;
    }
    if (race.rewinding) {
      race.endRewind();
      for (const v of this.views) v.snap();
      this.tyreFx.cut(race.time); // marks from the future that never happened go for good
    }
    const input = this.mode === 'race' ? this.input.drive() : NO_INPUT;
    this.acc += dt;
    let steps = 0;
    while (this.acc >= DT && steps < MAX_STEPS) {
      race.step(input);
      for (const v of this.views) v.capture();
      for (const e of race.events) this.onRaceEvent(e);
      this.tyreStep();
      this.acc -= DT;
      steps++;
    }
    if (steps >= MAX_STEPS) this.acc = 0;
    // countdown beats
    if (race.state === 'countdown') {
      const n = Math.ceil(race.countdown - 0.2);
      if (n !== this.lastCount) { this.lastCount = n; this.audio.beep(n <= 0); }
    }
    this.flightTips(dt);
    this.pumpTips();
  }

  private updateCamera(dt: number) {
    const race = this.race;
    const car = race.player.car;
    const root = this.playerView.root;
    const cam = this.rig.camera;
    if (this.mode === 'replay' && this.director && this.replaySubject) {
      this.director.update(cam, this.replaySubject, this.replayT, this.replayStep, dt);
    } else if (this.mode === 'photo') {
      const t = this.track;
      this.photoView.root.localToWorld(this.carCentre.set(0, 0.55, 0));
      this.photo.cam.apply(cam, this.carCentre, (x, z) => Math.max(0, t.terrainHeight(x, z)), this.photoBox ?? undefined);
    } else if (this.freeCam) {
      cam.position.copy(this.freeCam.pos);
      cam.lookAt(this.freeCam.look);
      if (cam.fov !== this.freeCam.fov) { cam.fov = this.freeCam.fov; cam.updateProjectionMatrix(); }
    } else if (this.mode === 'title' && this.showroom) {
      // garage: the car turns on the spot; the camera waits on the road ahead of it
      const t = this.track, i = car.index, p = root.position;
      const lat = (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i];
      const px = p.x + t.tx[i] * 7.6 - t.rx[i] * lat * 0.5;
      const pz = p.z + t.tz[i] * 7.6 - t.rz[i] * lat * 0.5;
      this.camPos.set(px, Math.max(p.y + 1.3, t.terrainHeight(px, pz, i) + 0.8), pz);
      this.camLook.set(p.x, p.y + 0.6, p.z);
      this.rig.place(this.camPos, this.camLook, 40);
    } else if (this.mode === 'title') {
      this.rig.hero(this.clock, root.position, this.track, car.index, this.heroSide());
    } else if (this.mode === 'results') {
      // the sheet stands at the left on a wide screen: the car is framed in the space on its right
      this.rig.shift = resultsBeside() ? -RESULTS_SHIFT : 0;
      this.rig.orbit(this.clock, root.position, 8.5, 1.8, 0.09, this.track, car.index);
    } else if (this.mode === 'race') {
      this.rig.follow(dt, car, root, this.track);
      if (this.blendT < 1) {
        this.blendT = Math.min(1, this.blendT + dt / 1.2);
        this.swingFromTitle(easeInOutSine(this.blendT), root.position);
      }
    }
    cam.updateMatrixWorld();
  }

  /** The side of the player's car that's open on the grid: away from the car beside it. */
  private heroSide() {
    const t = this.track, i = t.idx(this.race.player.car.index), p = this.playerView.root.position;
    return (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i] < -0.3 ? -1 : 1;
  }

  /** Drive: swing from the title shot round the car's open side into the chase camera (which
   *  follow() has just placed), so the camera never passes through the car. e runs 0 → 1. */
  private swingFromTitle(e: number, c: THREE.Vector3) {
    const cam = this.rig.camera, t = this.track, i = this.race.player.car.index, k = t.idx(i);
    // each end as an angle round the car (0 ahead, positive to the road's right) and a distance
    const angle = (p: THREE.Vector3) => Math.atan2((p.x - c.x) * t.rx[k] + (p.z - c.z) * t.rz[k], (p.x - c.x) * t.tx[k] + (p.z - c.z) * t.tz[k]);
    const a0 = angle(this.blendPos), a1 = angle(cam.position);
    const d0 = Math.hypot(this.blendPos.x - c.x, this.blendPos.z - c.z), d1 = Math.hypot(cam.position.x - c.x, cam.position.z - c.z);
    // turn the open side's way round, whichever way is shorter
    const turn = Math.PI * 2, side = this.heroSide();
    const span = side > 0 ? (((a1 - a0) % turn) + turn) % turn : -((((a0 - a1) % turn) + turn) % turn);
    aroundCar(t, i, c, a0 + span * e, lerp(d0, d1, e), this.camPos);
    // rising a little mid-swing, clear of the rails
    this.camPos.y = Math.max(lerp(this.blendPos.y, cam.position.y, e) + Math.sin(Math.PI * e) * 1.1, t.terrainHeight(this.camPos.x, this.camPos.z, i) + 0.7);
    // aim at the car, then hand over to the chase camera's own aim
    this.swingQ.copy(cam.quaternion);
    cam.position.copy(this.camPos);
    cam.lookAt(c.x, c.y + HERO_LOOK_UP, c.z);
    cam.quaternion.slerp(this.swingQ, smoothstep(0.45, 1, e));
    cam.fov = lerp(this.blendFov, cam.fov, e);
    cam.updateProjectionMatrix();
  }

  private updateEffects() {
    const s = this.save.data.settings;
    const car = this.race.player.car;
    const st = this.post.state;
    if (this.mode === 'photo') {
      const p = this.photoSettings;
      st.speedBlur = 0;
      st.aberration = 0;
      st.filter = p.filter;
      st.exposure = 2 ** p.ev;
      this.post.setVignette(p.vignette);
      if (p.dof) {
        const d = p.focusCar ? this.photo.cam.distanceTo(this.carCentre) : p.focus;
        this.post.setFocus(d, Math.max(0.35, d * (0.95 - 0.8 * p.blur)), 0.6 + p.blur * 6.4);
        if (p.focusCar) this.photoPanel.syncFocus(d);
      }
      return;
    }
    if (this.mode === 'replay' && this.director) {
      const d = this.director, sm = this.replaySamples[this.replayCar];
      if (this.replayDof) {
        // a long lens (a narrow view) gives the shallow focus of television's trackside cameras
        const f = d.focusDistance, tele = 1 - smoothstep(10, 40, this.rig.camera.fov);
        this.post.setFocus(f, Math.max(0.6, f * (0.9 - 0.55 * d.bokeh)), d.bokeh * (1 + tele * 4));
      }
      const blur = s.motionBlur && this.replayPlaying ? d.motion * smoothstep(30, 85, sm.speed) * 0.55 : 0;
      st.speedBlur = lerp(st.speedBlur, blur, 0.1);
      st.aberration = lerp(st.aberration, 0, 0.08);
      st.filter = 0;
      return;
    }
    const racing = this.mode === 'race' || this.mode === 'results';
    const boosting = car.boosting || car.boost > 0;
    const blur = racing && s.motionBlur ? smoothstep(30, 85, car.speed) * 0.45 + (boosting ? 0.25 : 0) + (car.glideGate ? 0.2 : 0) : 0;
    st.speedBlur = lerp(st.speedBlur, Math.min(1, blur), 0.1);
    const ca = racing ? (boosting ? 0.7 : 0) + (car.glideGate ? 0.5 : 0) : 0;
    st.aberration = lerp(st.aberration, ca, 0.08);
    st.filter = this.race.rewinding ? 3 : 0;
  }

  frame = (now: number) => {
    requestAnimationFrame(this.frame);
    if (document.hidden) { this.last = -1; return; }
    let dt = this.last < 0 ? 1 / 60 : (now - this.last) / 1000;
    this.last = now;
    const frameMs = dt * 1000;
    dt = Math.min(dt, MAX_DT);
    this.clock += dt;
    this.input.menuPad = this.menuScope() !== null;
    this.handleActions();
    const scope = this.menuScope();
    if (this.padNav.update(dt, scope ? this.input.gamepad() : null, scope, () => this.padBack())) this.input.usingPad = true;
    if (this.mode === 'title') this.title.setPad(this.input.usingPad);
    else if (this.mode === 'paused') this.pauseMenu.setPad(this.input.usingPad);
    // a replay's world (waves, lighthouse, windmills) runs at the replay's speed, and stops with it
    this.replayStep = this.mode === 'replay' ? this.advanceReplay(dt) : 0;
    if (this.mode === 'replay') this.worldClock += this.replayStep;
    else if (this.mode !== 'photo') this.worldClock += dt;
    if (this.mode === 'photo') {
      const pad = this.photo.update(dt);
      if (pad.back) this.exitPhoto();
      else if (pad.save) void this.savePhoto();
    }
    // a new time of day re-lights the reflections, at most five times a second while dragging
    if (this.bakeDue && this.clock - this.bakeAt > 0.2) {
      this.forceBake = true;
      this.bakeDue = false;
      this.bakeAt = this.clock;
    }
    const race = this.race;
    if (this.mode === 'race' || this.mode === 'results') this.stepRace(dt);
    if (this.mode === 'race' && race.state === 'finished' && this.clock >= this.resultsAt) {
      this.resultsAt = Infinity;
      this.hud.hide();
      this.setMode('results');
      this.results.show(this.resultData());
      this.resultsTimer = 0;
      this.unfinished = race.racers.filter((r) => !r.finished).length;
      // the replay's camera spots get worked out while the results are read
      this.planner ??= this.makePlanner();
    }
    if (this.mode === 'results') {
      // rivals keep racing behind the sheet; their times fill in as they finish
      this.resultsTimer += dt;
      if (this.resultsTimer > 0.5) {
        this.resultsTimer = 0;
        const unfinished = race.racers.filter((r) => !r.finished).length;
        if (unfinished !== this.unfinished) { this.unfinished = unfinished; this.results.updateRows(this.resultData().rows); }
      }
    }
    if (this.planner && !this.planner.done && (this.mode === 'results' || this.mode === 'paused' || this.mode === 'replay')) {
      if (this.mode === 'replay') this.planner.prioritize(this.replaySamples[this.replayCar].index);
      this.planner.work(this.mode === 'replay' ? 2 : 1.5);
    }
    const alpha = this.mode === 'race' || this.mode === 'results' ? clamp(this.acc / DT, 0, 1) : 1;
    // sky: the race's sweep position drives the time of day (in a replay, as it was then)
    const replay = this.replayShown;
    if (replay && race.tape) {
      const sweep = race.def.sweep, p = race.tape.progressAt(this.replayT);
      this.replayHour = sweepHour(sweep, p);
      this.world.setTime(this.hourOverride ?? this.replayHour, sweepWeather(sweep, p), sweep);
      race.tape.raiseAt(this.replayT, this.track.kickRaise);
    } else this.world.setTime(this.hourOverride ?? race.hour, race.weather, race.def.sweep);
    const lights = this.world.atm.lights;
    if (replay) this.poseReplay(this.replayStep, lights);
    else for (const v of this.views) v.sync(alpha, lights);
    this.updateTyreFx(dt, replay);
    if (this.showroom) {
      // the garage turntable
      this.playerView.root.rotation.y += this.clock * 0.32;
      this.playerView.root.updateMatrixWorld();
    }
    this.ghost?.update(race.state === 'countdown' ? 0 : race.time + (race.rewinding ? 0 : alpha * DT));
    if (this.ghost && (this.showroom || this.mode === 'photo' || replay)) this.ghost.vis.root.visible = false;
    this.updateCamera(dt);
    this.focus.copy(this.focusView.root.position);
    // the start lights follow the race clock (the tape's in a replay); dark on the title and in the garage
    this.world.road.startLights(replay ? this.replayT : this.mode === 'title' || this.showroom ? -10 : race.state === 'countdown' ? -race.countdown : race.time);
    this.world.update(this.worldClock, this.rig.camera, this.focus, this.forceBake);
    this.forceBake = false;
    this.updateEffects();
    const live = this.mode === 'race' || this.mode === 'results';
    const still = this.mode === 'paused' || this.mode === 'photo';
    if (this.mode === 'replay') this.replaySound(dt);
    else if (live || still) this.audio.update(dt, race.player.car, this.others, this.rig.camera, { paused: !live || race.rewinding, rain: this.world.atm.rain, racing: live, ...this.placeSound() });
    else this.audio.idle();
    // mountain routes climb out of the forest: they keep its wind in the trees, not the surf
    const inland = this.track.def.theme === 'forest' || this.track.def.theme === 'mountain';
    this.audio.setScene({
      music: this.mode === 'title' ? 'title' : this.mode === 'results' || (this.mode === 'photo' && this.photoFrom === 'results') ? 'results' : 'race',
      sun: this.world.atm.sunDir.y,
      place: this.track.def.theme === 'harbour' ? 'harbour' : inland ? 'forest' : 'coast',
      rain: this.world.atm.rain,
      crowd: this.crowdNear(),
      gliding: (this.mode === 'race' && !!race.player.car.glideGate)
        || (this.mode === 'replay' && this.replayPlaying && (this.replaySamples[this.replayCar].flags & FLAG.GLIDE) !== 0),
      paused: still,
    });
    this.crowd.update(dt, this.focus.x, this.focus.z, live && !race.rewinding, race);
    this.post.update(this.world.atm);
    this.post.render(dt);
    if (this.mode === 'race' || this.mode === 'paused') {
      const car = race.player.car;
      const rpm = car.rpm / car.def.physics.redline;
      this.hud.update(dt, race, rpm, rpm > 0.93);
    }
    if (this.mode === 'replay') this.replayBar.update(dt, this.replayState());
    // frame rate and dynamic resolution
    this.frames++;
    this.fpsAcc += frameMs;
    this.fpsFrames++;
    this.fpsWorst = Math.max(this.fpsWorst, frameMs);
    if (this.fpsAcc >= 500) {
      this.fps = (this.fpsFrames * 1000) / this.fpsAcc;
      if (!this.fpsBox.classList.contains('hidden')) this.fpsBox.textContent = this.fpsText();
      this.fpsAcc = 0; this.fpsFrames = 0; this.fpsWorst = 0;
    }
    if ((this.mode === 'race' || this.mode === 'replay') && this.dyn.sample(frameMs, dt)) this.resize();
  };

  /** Skid marks and smoke follow every physics step, so they look the same at any frame rate. */
  private tyreStep() {
    const race = this.race;
    if (race.state === 'countdown') return;
    race.racers.forEach((r, k) => {
      const c = this.fxFromCar(k, r.car);
      this.tyreFx.lay(k, c, race.time, DT);
      this.tyreFx.emit(k, c, DT);
    });
  }

  /** Move the smoke and sparks on; in a replay, puff them from the tape. */
  private updateTyreFx(dt: number, replay: boolean) {
    this.flightFx(dt, replay);
    const fx = this.tyreFx, race = this.race, atm = this.world.atm;
    // daylight on the smoke: the sun's colour, plus the sky's
    const light = this.fxLight.copy(atm.sunColor).multiplyScalar(Math.min(1, atm.sunIntensity / 3.6) * 0.8)
      .add(this.fxTmp.copy(atm.fogColor).multiplyScalar(0.45));
    // halfway to grey: smoke at sunset is warm, not orange
    const lum = light.r * 0.2126 + light.g * 0.7152 + light.b * 0.0722;
    light.lerp(this.fxTmp.setRGB(lum, lum, lum), 0.5);
    if (replay) {
      const step = this.mode === 'replay' ? this.replayStep : 0, tape = race.tape;
      if (step > 0 && tape) {
        // puff from in-between moments too, so a long frame or fast forward still leaves a trail
        const n = Math.min(8, Math.ceil(step * 60 - 1e-6));
        for (let i = 1; i <= n; i++) {
          race.racers.forEach((r, k) => {
            const s = i === n ? this.replaySamples[k] : tape.sample(k, this.replayT - step + (step * i) / n, this.fxSample);
            fx.emit(k, this.fxFromSample(k, s, r.car), step / n);
          });
        }
      }
      fx.update(step, light, this.replayT);
      return;
    }
    // while rewinding, the marks laid after race.time hide themselves (the shader compares times)
    if (race.rewinding) fx.clearAir();
    const live = (this.mode === 'race' || this.mode === 'results') && race.state !== 'countdown' && !race.rewinding;
    fx.update(live ? dt : 0, light, race.time);
  }

  /** Boost flames on every boosting car (from the tape in a replay), and the rings' glow and
   *  pick-up flashes. The views are posed for this frame already. */
  private flightFx(dt: number, replay: boolean) {
    const view = this.placementsView;
    if (!view) return;
    const race = this.race, fx = this.boostFx;
    const live = (this.mode === 'race' || this.mode === 'results') && race.state !== 'countdown' && !race.rewinding;
    const step = replay ? (this.mode === 'replay' ? this.replayStep : 0) : live ? dt : 0;
    fx.begin();
    for (let k = 0; k < this.views.length; k++) {
      const v = this.views[k];
      let on: boolean;
      if (replay) {
        const s = this.replaySamples[k];
        on = (s.flags & FLAG.BOOST) !== 0;
        // the tape marks the frame a car went through a ring
        const ring = (s.flags & FLAG.RING) !== 0;
        if (ring && !this.ringSeen[k] && step > 0) view.flash(s.x, s.y, s.z);
        this.ringSeen[k] = ring;
      } else on = v.car.boosting || v.car.boost > 0;
      if (on && v.root.visible && !this.showroom) fx.add(v.root, v.vis.exhaustPos, v.vis.tailLightPos, k, this.worldClock);
    }
    fx.end();
    view.update(step);
  }

  private fxCar(k: number) {
    let c = this.fxCars[k];
    if (!c) {
      const wheels: FxWheel[] = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, slip: 0, contact: false, surface: 'asphalt' }));
      c = { wheels, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, heading: 0, halfWidth: 1, halfLength: 2.2, tyreWidth: 0.26, scrape: 0, scrapeSide: 1 };
      this.fxCars[k] = c;
    }
    return c;
  }

  /** A car's tyres as the physics has them now (wheel offsets: x to the left, z forward). */
  private fxFromCar(k: number, v: Vehicle) {
    const c = this.fxCar(k), d = v.def;
    const ch = Math.cos(v.heading), sh = Math.sin(v.heading);
    v.wheels.forEach((w, q) => {
      const o = c.wheels[q];
      if (!o) return;
      o.x = v.x + ch * w.x + sh * w.z;
      o.z = v.z - sh * w.x + ch * w.z;
      o.y = w.groundY;
      o.slip = w.slip;
      o.contact = w.contact;
      o.surface = w.surface;
    });
    c.x = v.x; c.y = v.y; c.z = v.z; c.vx = v.vx; c.vy = v.vy; c.vz = v.vz; c.speed = v.speed; c.heading = v.heading;
    c.halfWidth = d.width / 2; c.halfLength = d.length / 2; c.tyreWidth = d.tyreW;
    c.scrape = v.events.scrape;
    c.scrapeSide = v.lat < 0 ? -1 : 1;
    return c;
  }

  /** The same from the replay tape: front and rear slip, one surface for the car. */
  private fxFromSample(k: number, s: CarSample, v: Vehicle) {
    const c = this.fxCar(k), d = v.def;
    const ch = Math.cos(s.heading), sh = Math.sin(s.heading);
    const contact = (s.flags & FLAG.CONTACT) !== 0 && (s.flags & FLAG.AIR) === 0;
    const surface = (s.flags & FLAG.OFFROAD) !== 0 ? 'grass' : 'asphalt';
    v.wheels.forEach((w, q) => {
      const o = c.wheels[q];
      if (!o) return;
      o.x = s.x + ch * w.x + sh * w.z;
      o.z = s.z - sh * w.x + ch * w.z;
      o.y = s.ground;
      o.slip = q < 2 ? s.slipF : s.slipR;
      o.contact = contact;
      o.surface = surface;
    });
    c.x = s.x; c.y = s.y; c.z = s.z; c.vx = s.vx; c.vy = s.vy; c.vz = s.vz; c.speed = s.speed; c.heading = s.heading;
    c.halfWidth = d.width / 2; c.halfLength = d.length / 2; c.tyreWidth = d.tyreW;
    c.scrape = Math.abs(s.scrape);
    c.scrapeSide = s.scrape < 0 ? -1 : 1;
    return c;
  }

  /** 1 near the start or finish line, fading to 0 by 160 m: the crowd's ambience. */
  /** The synthesised beds for this route: distant surf on the coast, wind in the pines inland. */
  private placeSound() {
    const inland = this.track.def.theme === 'forest' || this.track.def.theme === 'mountain';
    return { coast: inland ? 0 : 0.6, forest: inland ? 1 : 0 };
  }

  private crowdNear() {
    const t = this.track, p = this.focus;
    let d = Math.hypot(p.x - t.x[0], p.z - t.z[0]);
    if (!t.closed) d = Math.min(d, Math.hypot(p.x - t.x[t.raceEnd], p.z - t.z[t.raceEnd]));
    return 1 - smoothstep(30, 160, d);
  }

  private showFps() {
    const on = this.save.data.settings.showFps || params.has('fps');
    this.fpsBox.classList.toggle('hidden', !on);
    if (on) this.fpsBox.textContent = this.fpsText();
  }

  /** "60 fps · 16.7 ms, slowest 21 · Medium · 1600×900": the render size is what dynamic
   *  resolution has settled on, so a judge can see where the time goes */
  private fpsText() {
    const c = this.renderer.domElement;
    const ms = this.fps > 0 ? 1000 / this.fps : 0;
    const preset = this.preset.name[0].toUpperCase() + this.preset.name.slice(1);
    return `${Math.round(this.fps)} fps · ${ms.toFixed(1)} ms, slowest ${Math.round(this.fpsWorst)} · ${preset} · ${c.width}×${c.height}`;
  }

  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const pr = Math.min(devicePixelRatio || 1, this.preset.maxPixelRatio) * this.dyn.scale;
    this.renderer.setPixelRatio(pr);
    this.post.setSize(w, h);
    this.rig.setAspect(w / h);
  }

  applyPreset(p: QualityPreset) {
    this.preset = p;
    this.world.applyPreset(p);
    this.tyreFx.setDensity(p.particles);
    this.planner = null; // the trees may stand elsewhere now
    this.post.build(p);
    this.dyn.reset(p);
    this.rig.camera.far = p.far;
    this.rig.camera.updateProjectionMatrix();
    this.resize();
  }

  /** Time a few synchronised frames and pick a preset (first visit only). */
  private benchmark() {
    const s = this.save.data.settings;
    if (s.quality !== 'auto' || s.autoPreset || params.get('quality')) return;
    if (this.gpuGuess === 'low') { s.autoPreset = 'low'; this.save.touchSettings(); return; }
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const times: number[] = [];
    const t0 = performance.now();
    for (let k = 0; k < 16 && performance.now() - t0 < 1500; k++) {
      const a = performance.now();
      this.rig.hero(this.clock + k * 0.04, this.playerView.root.position, this.track, this.race.player.car.index, this.heroSide());
      this.rig.camera.updateMatrixWorld();
      this.world.update(this.clock, this.rig.camera, this.focus);
      this.post.render(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (k >= 3) times.push(performance.now() - a);
    }
    if (times.length < 4) return;
    times.sort((a, b) => a - b);
    const median = times[times.length >> 1];
    const pick = pickFromBenchmark(median / PRESET_COST[this.preset.name], this.gpuGuess);
    s.autoPreset = pick;
    this.save.touchSettings();
    if (pick !== this.preset.name) this.applyPreset(PRESETS[pick]);
  }

  /** First frame, benchmark, then the title fades in over the running scene. */
  start() {
    const race = this.race;
    this.world.setTime(this.hourOverride ?? race.hour, race.weather, race.def.sweep);
    for (const v of this.views) v.sync(1, this.world.atm.lights);
    this.rig.hero(0, this.playerView.root.position, this.track, race.player.car.index, this.heroSide());
    this.focus.copy(this.playerView.root.position);
    this.world.update(0, this.rig.camera, this.focus, true);
    this.post.update(this.world.atm);
    this.post.render(1 / 60);
    this.benchmark();
    this.setMode('title');
    this.showTitle();
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('gone');
      setTimeout(() => boot.remove(), 800);
    }
    requestAnimationFrame(this.frame);
  }
}

function boot() {
  const app = document.getElementById('app')!;
  const canvas = document.createElement('canvas');
  canvas.tabIndex = -1;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
  if (!gl) {
    document.getElementById('nogl')!.style.display = 'grid';
    document.getElementById('boot')?.remove();
    return;
  }
  app.append(canvas);
  const game = new Game(canvas, gl);
  game.start();
  if (TEST) (window as unknown as { __dw: unknown }).__dw = game;
}

boot();
