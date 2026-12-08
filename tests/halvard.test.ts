import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track, GLIDE } from '../src/world/track';
import { biomeAt } from '../src/world/region';
import { Vehicle, DT } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type EventDef } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';
import { STOP, alongS } from '../src/game/finishStop';
import { defaultCarSetup } from '../src/core/save';
import { RIVALS } from '../src/game/roster';
import { placeProps, PROP_SIZE } from '../src/world/propsLayout';
import { buildProps } from '../src/world/props';
import { placeScenery, corridorDistance, type SceneryKind } from '../src/world/sceneryLayout';

// Pins for Halvard Pass, the mountain hillclimb: the numbers its design was measured with.
const t = new Track(ROUTES.halvard());
const metres = (i: number) => i * t.ds;
const gate = t.gates[0];

describe('Halvard Pass: the road', () => {
  it('climbs 2.6 km from the pines at 242 m to the col at 411 m', () => {
    expect(t.length).toBeGreaterThan(2600);
    expect(t.length).toBeLessThan(2608);
    expect(Math.abs(t.y[t.startIndex] - 242.3)).toBeLessThan(0.5);
    expect(Math.abs(t.y[t.finishIndex] - 411.4)).toBeLessThan(0.5);
  });

  it('tops out at 417 m beside the chapel', () => {
    let top = 0;
    for (let i = 0; i < t.n; i++) if (t.y[i] > t.y[top]) top = i;
    expect(Math.abs(t.y[top] - 417.4)).toBeLessThan(0.5);
    expect(Math.abs(metres(top) - 2450)).toBeLessThanOrEqual(10);
  });

  it('climbs no steeper than 12.5 % between the lines, on the ground all the way', () => {
    for (let i = t.startIndex; i <= t.finishIndex; i++) {
      expect(t.grade[i], `grade at ${metres(i)} m`).toBeLessThanOrEqual(0.125);
      expect(t.grade[i], `drop at ${metres(i)} m`).toBeGreaterThan(-0.13);
    }
    for (let i = 0; i < t.n; i++) expect(t.bridge[i], `bridge at ${metres(i)} m`).toBe(0);
  });

  it('is a mountain route: the forest ends a few seconds after the start', () => {
    let mountain = 0;
    for (let i = t.startIndex; i <= t.finishIndex; i++) if (biomeAt(t.x[i], t.z[i]) === 'mountain') mountain++;
    expect(mountain / (t.finishIndex - t.startIndex + 1)).toBeGreaterThanOrEqual(0.85);
  });

  it('puts its checkpoints on the road, none in the Gap\'s shortcut', () => {
    const want = [366, 696, 1026, 1356, 1686, 2248, 2346];
    expect(t.checkpoints.length).toBe(want.length + 1);
    want.forEach((m, k) => expect(Math.abs(metres(t.checkpoints[k]) - m), `checkpoint ${k + 1}`).toBeLessThanOrEqual(4));
    expect(t.checkpoints[want.length]).toBe(t.finishIndex);
  });
});

describe('Halvard Pass: the Gap', () => {
  it('is one wing gate, flown up across the mouth of the tarn loop', () => {
    expect(t.gates.length).toBe(1);
    expect(Math.abs(gate.kickFrom - 982)).toBeLessThanOrEqual(2);
    expect(Math.abs(gate.launch - 991)).toBeLessThanOrEqual(2);
    expect(Math.abs(gate.land - 1117)).toBeLessThanOrEqual(2);
    expect(Math.abs(gate.span - 148.6)).toBeLessThanOrEqual(2);
    expect(Math.abs(gate.apex - 9)).toBeLessThanOrEqual(0.5);
  });

  it('asks 20 m/s, where every other route\'s gates keep the usual 24', () => {
    expect(gate.minSpeed).toBe(20);
    for (const id of Object.keys(ROUTES).filter((r) => r !== 'halvard')) {
      for (const g of new Track(ROUTES[id]()).gates) expect(g.minSpeed, id).toBe(GLIDE.minSpeed);
    }
    expect(GLIDE.minSpeed).toBe(24);
  });

  it('has no crest that throws a car into the air before the kicker', () => {
    for (const v of [26, 33, 40]) {
      const car = new Vehicle(CAR_BY_ID.albatross, t);
      car.placeOnRoad(gate.kickFrom - Math.round(74 / t.ds), 0, v);
      const ai = new AIDriver(car, t, { ...PILOT, drift: 0 });
      ai.useGates = true;
      ai.wingReady = true;
      for (let k = 0; k < 600 && car.index < gate.kickFrom; k++) {
        car.step(ai.update(DT, [car], 1));
        expect(car.airborne, `${v} m/s, airborne at ${metres(car.index)} m`).toBe(false);
      }
      expect(car.index, `${v} m/s reached the kicker`).toBeGreaterThanOrEqual(gate.kickFrom);
    }
  });
});

describe('Halvard Pass: the gate opens at its own speed', () => {
  const tracks: Record<string, Track> = { halvard: t, greywater: new Track(ROUTES.greywater()) };

  /** The player driven up to the lip of the route's gate from `from` m out, held at `speed`,
   *  with the wing full from `fillAt` m out: the gate's events, and whether it is open at the lip. */
  function runUp(route: string, from: number, speed: number, fillAt: number) {
    const tr = tracks[route], g = tr.gates[0];
    const def: EventDef = {
      id: 'gate-test', name: 'Gate test', type: 'timeattack', route, laps: 1, sweep: { from: 12, to: 12.5 },
      classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [1e9, 1e9, 1e9, 1e9], reward: 0, blurb: '',
    };
    const race = new Race(def, tr);
    const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
    const car = player.car;
    car.placeOnRoad(tr.idx(g.launch - Math.round(from / tr.ds)), g.side * (g.latIn + g.latOut) * 0.5, speed);
    car.holoSolid = false;
    player.lastIndex = car.index;
    player.progress = tr.sAt(car.index) - tr.sAt(tr.startIndex);
    race.state = 'racing';
    race.countdown = 0;
    race.meter = 0.99;
    const ai = new AIDriver(car, tr, { ...PILOT, drift: 0 });
    ai.useGates = true;
    const events: string[] = [];
    for (let n = 0; n < 20 / DT; n++) {
      const toLip = tr.forward(car.index, g.launch) * tr.ds;
      if (toLip <= 2) break;
      if (toLip <= fillAt) race.meter = 1;
      ai.wingReady = race.meter >= 1;
      // the pilot steers up the kicker lane; the speed is held by hand
      const err = speed - car.speed;
      race.step({ ...ai.update(DT, [car], 1), throttle: Math.min(1, Math.max(0, 0.5 + err)), brake: err < -0.3 ? 0.3 : 0, handbrake: false, wing: false });
      const k = speed / Math.max(1, car.speed);
      car.vx *= k;
      car.vz *= k;
      for (const e of race.events) if (e.type === 'gate') events.push(e.open ? 'open' : `shut: ${e.reason}`);
    }
    // the latch is private to the race
    return { events, open: (race as unknown as { gateLatched: boolean[] }).gateLatched[0], kicker: tr.kickRaise[0] };
  }

  it('a gate the player opened 120 m out stays open to the lip at 21 m/s', () => {
    const r = runUp('halvard', 120, 21, 120);
    expect(r.events).toEqual(['open']);
    expect(r.open).toBe(true);
    expect(r.kicker).toBeGreaterThan(0.85);
  });

  it('a gate first reached only 50 m out needs 22 m/s: 21 is too slow, 23 opens it', () => {
    // (gates launch for free now, so a gate decides as soon as the car is on its run-up)
    const slow = runUp('halvard', 50, 21, 50);
    expect(slow.events).toEqual(['shut: Too slow']);
    expect(slow.open).toBe(false);
    const quick = runUp('halvard', 50, 23, 50);
    expect(quick.events).toEqual(['open']);
    expect(quick.open).toBe(true);
  });

  it('Greywater\'s gate still asks 24: open 120 m out, it shuts at 23 m/s', () => {
    const r = runUp('greywater', 120, 23, 120);
    expect(r.events).toEqual(['open', 'shut: Too slow']);
    expect(r.open).toBe(false);
  });

  it('a rival raises the gate from the route\'s own speed too: 22 m/s up the cleft, 26 at Greywater', () => {
    /** Does Mags, lined up 60 m before the route's lip at `speed`, want her gate raised? */
    const wants = (route: string, speed: number) => {
      const tr = tracks[route], g = tr.gates[0];
      const def: EventDef = {
        id: 'gate-test', name: 'Gate test', type: 'sprint', route, laps: 1, sweep: { from: 12, to: 12.5 },
        classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '',
      };
      const race = new Race(def, tr);
      race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
      const mags = RIVALS.find((r) => r.id === 'mags')!;
      const rival = race.addRacer(mags.id, mags.short, CAR_BY_ID[mags.car], defaultCarSetup(), mags.colour, mags.style, 1);
      rival.car.placeOnRoad(tr.idx(g.launch - Math.round(60 / tr.ds)), g.side * (g.latIn + g.latOut) * 0.5, speed);
      rival.gate = 0;
      // the rivals' rule is private to the race
      return (race as unknown as { rivalWants(gi: number): boolean }).rivalWants(0);
    };
    expect(wants('halvard', 21)).toBe(false);
    expect(wants('halvard', 23)).toBe(true);
    expect(wants('greywater', 23)).toBe(false);
    expect(wants('greywater', 27)).toBe(true);
  });
});

describe('Halvard Pass: past the finish', () => {
  // the col road runs on past the old end (30 m after the line) instead of stopping at the edge
  const sLine = t.sAt(t.finishIndex);

  it('the col road runs on 260 m: walls on both sides, no bridge, ground within 3 m of the road', () => {
    expect(t.sAt(t.n - 1) - t.sAt(t.raceEnd)).toBeCloseTo(260, 6);
    for (let i = t.raceEnd + 1; i < t.n; i++) {
      const m = `${(t.sAt(i) - sLine).toFixed(0)} m past the line`;
      expect(t.barrierAt(i), m).not.toBe('none');
      expect(t.bridge[i], m).toBe(0);
      for (const side of [1, -1]) {
        const p = t.pointAt(i, (t.halfW[i] + 1) * side);
        expect(Math.abs(t.terrainHeight(p.x, p.z) - t.y[i]), `${m}, side ${side}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it('a finished car stops 180 m past the line, in a lane, on the road', () => {
    const def: EventDef = { ...EVENT_BY_ID['halvard-hillclimb'], rivals: [] };
    const race = new Race(def, t);
    const p = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
    p.car.placeOnRoad(t.finishIndex - 2, 0, 35);
    p.lastIndex = p.car.index;
    p.nextCp = t.checkpoints.length - 1;
    race.state = 'racing';
    race.countdown = 0;
    const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    let up = 0, roll = 0, offRoad = 0;
    for (let k = 0; k < 20 / DT; k++) {
      race.step(idle);
      up = Math.max(up, p.car.y - t.ground(p.car.x, p.car.z, p.car.index).y);
      roll = Math.max(roll, Math.abs(p.car.roll));
      if (Math.abs(p.car.lat) > t.halfW[p.car.index]) offRoad++;
    }
    expect(p.finished).toBe(true);
    expect(p.stop!.spot.s - sLine).toBe(180);
    expect(p.stop!.atRest, 'at rest').toBe(true);
    expect(Math.abs(alongS(t, p.car) - (sLine + 180)), 'stop error (m)').toBeLessThanOrEqual(1);
    expect(Math.abs(Math.abs(p.car.lat) - STOP.lane), 'in a lane').toBeLessThanOrEqual(0.2);
    expect(t.sAt(t.n - 1) - alongS(t, p.car), 'road left ahead (m)').toBeGreaterThanOrEqual(100);
    expect(offRoad, 'steps off the asphalt').toBe(0);
    expect(up, 'height above the road (m)').toBeLessThan(1.5);
    expect(roll, 'roll (rad)').toBeLessThan(0.2);
  });
});

describe('Halvard Pass: the look', () => {
  // what grows at density 0.75 (Medium), with where along the road each item stands
  const items = placeScenery(t, 0.75, placeProps(t)).map((it) => ({
    ...it, along: metres(t.nearestGlobal(it.x, it.z)), road: corridorDistance(t, it.x, it.z),
  }));
  /** The items within 40 m of the corridor between `from` and `to` m along the road. */
  const roadside = (from: number, to: number) => items.filter((it) => it.road <= 40 && it.along >= from && it.along < to);
  const share = (list: typeof items, kind: SceneryKind) => list.filter((it) => it.kind === kind).length / list.length;

  it('is wooded below the treeline: conifers on the Flats and the Rim, and on to the Wall', () => {
    expect(share(roadside(272, 870), 'conifer'), '272-870 m').toBeGreaterThanOrEqual(0.4);
    expect(share(roadside(870, 1500), 'conifer'), '870-1500 m').toBeGreaterThanOrEqual(0.2);
  });

  it('keeps its pines in the forest: none beside the road past 300 m, none in the mountains', () => {
    expect(roadside(300, Infinity).filter((it) => it.kind === 'pine')).toEqual([]);
    expect(items.filter((it) => it.kind === 'pine' && biomeAt(it.x, it.z) === 'mountain')).toEqual([]);
  });
});

describe('Halvard Pass: the col chapel', () => {
  it('stands in Chapel Hairpin, and the col has no seaside chapel', () => {
    const props = placeProps(t);
    const chapels = props.filter((p) => p.kind === 'chapel_alpine');
    expect(chapels.length).toBe(1);
    expect(Math.hypot(chapels[0].x + 2324, chapels[0].z + 2828)).toBeLessThan(2);
    expect(props.some((p) => p.kind === 'chapel')).toBe(false);
  });

  it('is drawn inside its PROP_SIZE, standing on the ground', () => {
    const size = PROP_SIZE.chapel_alpine;
    const build = buildProps([{ kind: 'chapel_alpine', x: 0, y: 0, z: 0, rot: 0, ...size, variant: 0, water: false }], false);
    const p = (build.group.getObjectByName('chapel_alpine') as THREE.InstancedMesh).geometry.getAttribute('position');
    let radius = 0, top = 0, bottom = Infinity;
    for (let i = 0; i < p.count; i++) {
      radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)));
      top = Math.max(top, p.getY(i));
      bottom = Math.min(bottom, p.getY(i));
    }
    build.dispose();
    expect(p.count / 3, 'triangles').toBe(136);
    expect(radius, 'footprint radius (m)').toBeLessThanOrEqual(size.radius);
    expect(top, 'height (m)').toBeLessThanOrEqual(size.height);
    expect(Math.abs(bottom)).toBeLessThan(1e-6);
  });
});
