// Why the class-A grid hits the walls on Hydrangea Bends: the pilot's speed against the profile through
// each hairpin, and where each hit lands relative to the apex, with E3 on and off.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx hairpins.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { engineFields, lantern } from './bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

engineFields(true);
const f1 = (v: number) => v.toFixed(1);
for (const gb of [true, false]) {
  seed = 1;
  const def: RouteDef = lantern({ gradeBrake: gb });
  const t = new Track(def);
  // the hairpins: local curvature peaks between 2,200 and 2,600
  const apexes: number[] = [];
  for (let i = 1; i < t.n - 1; i++) {
    const s = t.sAt(i);
    if (s < 2200 || s > 2620) continue;
    const k = Math.abs(t.curv[i]);
    if (k > 1 / 30 && k >= Math.abs(t.curv[i - 1]) && k >= Math.abs(t.curv[i + 1])) apexes.push(i);
  }
  console.log(`\n== gradeBrake ${gb}: hairpin apexes ${apexes.map((i) => `s ${t.sAt(i)} R ${f1(1 / Math.abs(t.curv[i]))} grade ${(t.grade[i] * 100).toFixed(1)} %`).join('; ')}`);
  console.log('  planned speed (m/s) 80, 60, 40, 20 m before each apex and at it: ' + apexes.map((i) => [80, 60, 40, 20, 0].map((d) => f1(t.speed[t.idx(i - Math.round(d / t.ds))])).join('/')).join('  '));
  console.log('  road grade 80..0 m before: ' + apexes.map((i) => [80, 60, 40, 20, 0].map((d) => (t.grade[t.idx(i - Math.round(d / t.ds))] * 100).toFixed(1)).join('/')).join('  '));
  const ev: EventDef = { id: 'c', name: 'c', type: 'circuit', route: def.id, laps: 2, sweep: { from: 17, to: 18 } as any, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
  const race = new Race(ev, t);
  race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 0);
  const pilot = new AIDriver(race.player.car, t, PILOT); pilot.useGates = true; race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const seen = new Map<string, number>();
  let last = -9;
  while (race.state !== 'finished' && race.time < 400) {
    race.meter = 1;
    race.step(noInput as any);
    const c: any = race.player.car;
    const i = c.index;
    for (const a of apexes) for (const d of [60, 20, 0]) {
      const key = `${race.player.lap}:${a}:${d}`;
      if (!seen.has(key) && t.forward(i, a) * t.ds <= d && t.forward(i, a) * t.ds >= d - 3) { seen.set(key, c.speed); }
    }
    if (c.events.impact > 4 && race.time - last > 0.6) {
      last = race.time;
      const near = apexes.map((a) => t.sAt(i) - t.sAt(a)).reduce((m, v) => (Math.abs(v) < Math.abs(m) ? v : m), 1e9);
      console.log(`  hit ${f1(c.events.impact)} m/s at s ${t.sAt(i)} (${near > 0 ? '+' : ''}${near.toFixed(0)} m from the nearest apex), speed ${f1(c.speed)}, lat ${f1(c.lat)} of half-width ${f1(t.halfW[i])}, lap ${race.player.lap}`);
    }
  }
  console.log('  pilot speed 60/20/0 m before each apex (lap 1 | lap 2): ' + apexes.map((a) => [0, 1].map((l) => [60, 20, 0].map((d) => f1(seen.get(`${l}:${a}:${d}`) ?? NaN)).join('/')).join(' | ')).join('   '));
  console.log(`  time ${f1(race.time)} s`);
}
engineFields(false);
