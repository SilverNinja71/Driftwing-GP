// P6's checks (CITY.md 15): empty = fine. Never imported by game code. Builds the rain, steam and
// lights extras in Node (three.js needs no WebGL to build) with a small fake NyCtx.

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { PRESETS, PRESET_ORDER } from '../../../render/quality';
import type { Atmosphere } from '../../../render/tod';
import { roadUniforms } from '../../../world/roadMesh';
import { ROUTES } from '../routes';
import { STEAM_VENTS } from '../places';
import { HeroSink, Kit, TileSink, type Glow, type LightSource, type NyCtx, type NyMaterials } from '../art/core';
import { rain, sheltered, dropsAt, RAIN_COUNTS } from '../art/rain';
import { steam, steamPlan, puffAlpha, steamDoubled, STEAM_RING } from '../art/steam';
import { lights, glowMode, signalAt, STREAK_COUNTS, LAMP_SPACING } from '../art/lights';

let TRACKS: Record<string, Track> | null = null;
function tracks() {
  if (!TRACKS) TRACKS = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, new Track(r())]));
  return TRACKS;
}

/** A NyCtx for one preset, with a few glows and the lamps of a route as light sources. */
export function fakeCtx(preset: string, route = 'newyork-lumen'): NyCtx {
  const t = tracks()[route];
  const glows: Glow[] = [
    { x: -850, y: 5.5, z: 290, colour: '#ff3326', size: 0.6, intensity: 3, kind: 'signal-r' },
    { x: -850, y: 5.5, z: 290, colour: '#32e68c', size: 0.6, intensity: 3, kind: 'signal-g' },
    { x: 312, y: 5.5, z: -470, colour: '#32e68c', size: 0.6, intensity: 3, kind: 'signal-g' },
    { x: -1500, y: 380, z: -300, colour: '#ff2020', size: 3, intensity: 4, kind: 'aviation', noFog: true },
    { x: -690, y: 60, z: -24, colour: '#33e1ff', size: 8, intensity: 2, kind: 'neon', always: true },
  ];
  const lightsList: LightSource[] = [];
  for (let i = 0; i < t.x.length; i += Math.round(30 / t.ds)) {
    for (const side of [1, -1]) {
      const lat = side * (t.halfW[i] + 1.5);
      lightsList.push({ x: t.x[i] + t.rx[i] * lat, y: t.y[i] + 7, z: t.z[i] + t.rz[i] * lat, colour: '#ffb866', radius: 9, gain: 1 });
    }
  }
  return {
    track: t, route, preset: PRESETS[preset as keyof typeof PRESETS], shadows: false,
    mats: {} as NyMaterials, tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
    glows, lights: lightsList, neon: [], bands: [], tracks: tracks(),
  };
}

/** A night-in-the-rain atmosphere, enough for the effects' updates. */
export function fakeAtm(o: Partial<Atmosphere> = {}): Atmosphere {
  return {
    hour: 20, fogColor: new THREE.Color(0x202840), fogDensity: 0.0012, lights: 1, wetness: 0.8, rain: 0.5, visibility: 0.7,
    sunColor: new THREE.Color(0xffffff), sunIntensity: 0.1, ...o,
  } as Atmosphere;
}

const meshes = (o: THREE.Object3D) => { const m: THREE.Mesh[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) m.push(x as THREE.Mesh); }); return m; };
const instances = (m: THREE.Mesh, attr: string) => ((m.geometry as THREE.InstancedBufferGeometry).getAttribute(attr) as THREE.InstancedBufferAttribute).count;

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };

  // shelters
  const cases: [number, number, number, boolean, string][] = [
    [-640, 8, 0, true, 'under the El'], [-640, 12, 0, false, 'over the El'], [-670, 6, 0, false, 'beside the El'],
    [300, 20, 0, true, 'under the Granite deck'], [300, 25, 0, false, 'on the Granite deck'], [300, 10, 20, false, 'beside the deck'],
    [-400, 15, 5, true, 'under the Manhattan approach'], [-640, 16, -240, true, 'in the El station'],
    [-640, 19, -240, false, 'over the El station'], [0, 5, 500, false, 'open street'],
  ];
  for (const [x, y, z, want, name] of cases) bad(sheltered(x, y, z) === want, `sheltered ${name} (${x}, ${y}, ${z}) should be ${want}`);
  bad(dropsAt('medium', 0.01) === 0, 'rain under 0.02 should show no drops');
  bad(dropsAt('medium', 0.35) === 2400 && dropsAt('medium', 1) === 2400, 'Medium shows 2,400 drops at full rain');

  // steam plans
  const plan = (p: string) => steamPlan(p);
  bad(JSON.stringify(plan('low')) === JSON.stringify([{ id: 13, puffs: 16 }]), `Low steam: only #13 x 16, got ${JSON.stringify(plan('low'))}`);
  const med = plan('medium');
  bad(med.length === 12 && !med.some((v) => v.id === 3 || v.id === 10), 'Medium steam: 12 vents without #3 and #10');
  bad(med.every((v) => v.puffs === (v.id === 13 ? 24 : 12)), 'Medium steam: 12 puffs a vent, 24 on #13');
  bad(plan('high').length === STEAM_VENTS.length && plan('high').every((v) => v.puffs === (v.id === 13 ? 24 : 16)), 'High steam: 14 x 16 (#13 24)');
  bad(plan('ultra').length === STEAM_VENTS.length && plan('ultra').every((v) => v.puffs === (v.id === 13 ? 24 : 20)), 'Ultra steam: 14 x 20 (#13 24)');
  bad(puffAlpha(0, true, STEAM_RING.x, STEAM_RING.y + 1, STEAM_RING.z, 1) <= 0.18, "#13's puffs are held to 0.18 by the ring");
  bad(Math.abs(puffAlpha(0.2, true, STEAM_RING.x, STEAM_RING.y - 5, STEAM_RING.z) - 0.28) < 1e-9, "#13's puffs away from the ring keep 0.35 (1 - age)");
  bad(steamDoubled(6.5, 0.3) && !steamDoubled(6.5, 0.1) && !steamDoubled(12, 0.5), 'Steam at Sunrise: doubled only at hour 5.5-8 with fog > 0.2');

  // signals
  bad(signalAt(0) === 'green' && signalAt(21) === 'amber' && signalAt(30) === 'red' && signalAt(46) === 'green', 'signal cycle 20 / 3 / 23 s');
  bad(glowMode({ x: -850, y: 5, z: 290, colour: '#f00', size: 1, intensity: 1, kind: 'signal-g' }) === -1, "Cedar Lane's green stays dark");
  bad(glowMode({ x: -850, y: 5, z: 290, colour: '#f00', size: 1, intensity: 1, kind: 'signal-r' }) === 5, "Cedar Lane's red stays on");

  // the extras by preset
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 5000);
  camera.position.set(-640, 8, 400); camera.lookAt(-640, 8, 600); camera.updateMatrixWorld();
  for (const p of PRESET_ORDER) {
    const c = fakeCtx(p);
    const r = rain(c), s = steam(c);
    bad(r.length === 1 && meshes(r[0].object).length === 1, `${p}: rain is one draw`);
    bad(instances(meshes(r[0].object)[0], 'aDrop') === RAIN_COUNTS[p], `${p}: ${RAIN_COUNTS[p]} drops`);
    bad(s.length === 1 && meshes(s[0].object).length === 1, `${p}: steam is one draw`);
    const want = plan(p).reduce((a, v) => a + v.puffs, 0);
    const sg = meshes(s[0].object)[0].geometry as THREE.InstancedBufferGeometry;
    bad(sg.instanceCount === want && instances(meshes(s[0].object)[0], 'aVent') === want * 2, `${p}: ${want} puffs (doubled ${want * 2})`);
    const l = lights(c);
    bad(roadUniforms.uLampSpacing.value === LAMP_SPACING, `${p}: uLampSpacing ${roadUniforms.uLampSpacing.value} while built (want 30)`);
    const lm = meshes(l[0].object);
    bad(lm.length === 2, `${p}: glows and streaks are 2 draws (got ${lm.length})`);
    const streak = lm.find((m) => m.name === 'ny-streaks');
    bad(!!streak && instances(streak, 'aSrc') === STREAK_COUNTS[p], `${p}: ${STREAK_COUNTS[p]} streak slots`);
    const glow = lm.find((m) => m.name === 'ny-glows');
    bad(!!glow && instances(glow, 'aPos') === c.glows.length, `${p}: one glow sprite per glow`);
    // a frame at night in the rain, then at dawn in the mist
    for (const x of [...r, ...s, ...l]) {
      x.update?.(10, fakeAtm(), camera);
      x.update?.(10.5, fakeAtm({ hour: 6.5, visibility: 0.6, rain: 0 }), camera);
    }
    bad(!meshes(r[0].object)[0].visible, `${p}: no rain shows at rain 0`);
    bad(sg.instanceCount === want * 2, `${p}: steam doubled at dawn in the mist`);
    bad(!!streak && (streak.geometry as THREE.InstancedBufferGeometry).instanceCount > 0, `${p}: streaks chose sources near the El`);
    for (const x of [...r, ...s, ...l]) x.dispose();
    bad(roadUniforms.uLampSpacing.value === 0, `${p}: uLampSpacing back to 0 after dispose`);
  }
  return out;
}
