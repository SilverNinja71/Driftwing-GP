// Checks the bay city layout: route stats under the current height pipeline and the proposed one
// (per-route heightWindow and maxGrade), crests, wing gates, bridges, corridor overlaps, road vs
// terrain, ravine clearance, and a headless race with the game's own physics and AI.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx analyze.ts [sim]
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { stats, fmt } from './trackstats.ts';
import { lanternCircuit, foglineSprint, type BayRoute } from './bayRoutes.ts';
import { bayHeight, RAVINES, ravineAt, RESERVOIR } from './bayRegion.ts';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';

const defs: BayRoute[] = [lanternCircuit(), foglineSprint()];
// RAMPS=1: stand the ramps in as wing gates (the current game has no ramps), to check their glides
if (process.env.RAMPS) for (const d of defs) d.wingGates = [...(d.wingGates ?? []), ...(d.ramps ?? [])];
const runSim = process.argv.includes('sim');

function build(def: BayRoute, knobs: boolean) {
  TrackKnobs.on = knobs;
  const t = new TrackBay(def);
  TrackKnobs.on = false;
  return t;
}
const at = (t: any, s: number) => { const i = Math.max(0, Math.min(t.n - 1, Math.round(s / t.ds))); return `(${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)})`; };

for (const def of defs) {
  console.log(`\n=== ${def.name} (${def.id}) ${def.closed ? 'circuit' : 'sprint'}, ${def.points.length} control points`);
  for (const knobs of [false, true]) {
    const t = build(def, knobs);
    const s = stats(t);
    console.log(`  [${knobs ? `proposed: window ${def.heightWindow} m, max grade ${def.maxGrade}` : 'current pipeline: window 24 m, max grade 0.13'}]`);
    console.log('  ' + fmt(s));
    const cr = s.crests.filter((c) => c.R < 400).map((c) => `${c.s.toFixed(0)} m R${c.R.toFixed(0)} (take-off ${(c.vTakeoff * 3.6).toFixed(0)} km/h, AI ${(c.vProfile * 3.6).toFixed(0)})`);
    console.log(`    crests R<400 m: ${cr.length ? cr.join('; ') : 'none'}`);
    if (s.crossings.length) console.log('    crossings:', s.crossings.map((c) => `${c.a.toFixed(0)}/${c.b.toFixed(0)} m dy ${c.dy.toFixed(1)}`).join('; '));
    console.log('    tight corners (<30 m):', s.tightCorners.map((c) => `${c.s.toFixed(0)} m R${c.r.toFixed(1)}`).join(', '));
    // grade at the named places and the steepest stretches
    const grades: string[] = [];
    for (let i = 0; i < t.raceEnd; i++) if (Math.abs(t.grade[i]) > 0.15 && (i === 0 || Math.abs(t.grade[i - 1]) <= 0.15)) grades.push(`${(i * t.ds).toFixed(0)} m`);
    if (grades.length) console.log(`    stretches steeper than 15%: start at ${grades.join(', ')}`);
    if (knobs) {
      console.log('    gates:', t.gates.map((g: any) => `span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m, dy ${(g.target[1] - g.start[1]).toFixed(1)} m, lip at ${g.launch * t.ds} m (${g.start.map((v: number) => v.toFixed(0)).join(", ")}), land at ${g.land * t.ds} m (${g.target.map((v: number) => v.toFixed(0)).join(", ")}), leaves by the ${g.side > 0 ? "right" : "left"}`).join('; ') || 'none');
      const br: string[] = [];
      for (let i = 0; i < t.n; i++) if (t.bridge[i] && (i === 0 || !t.bridge[i - 1])) { let j = i; while (j < t.n && t.bridge[j]) j++; br.push(`${(i * t.ds).toFixed(0)}-${(j * t.ds).toFixed(0)} m (${((j - i) * t.ds).toFixed(0)} m)`); }
      console.log('    bridge samples (y - ground > 7):', br.join(', ') || 'none');
      console.log('    marks:', Object.entries(def.marks).map(([k, v]) => `${k} ${v.toFixed(0)} m ${at(t, v)}`).join('; '));
      console.log(`    length ${t.length.toFixed(0)} m, race ${t.closed ? t.length.toFixed(0) : ((t.finishIndex - t.startIndex) * t.ds).toFixed(0)} m, start ${at(t, t.startIndex * t.ds)}, finish ${at(t, t.finishIndex * t.ds)}, raceEnd ${(t.raceEnd * t.ds).toFixed(0)} m, n ${t.n}`);
      // corridors that come close in plan without a height gap (another stretch of the same route)
      const clearances: { s1: number; s2: number; d: number; need: number; dy: number }[] = [];
      for (let i = 0; i < t.n; i += 2) for (let j = i + 2; j < t.n; j += 2) {
        let ds = (j - i) * t.ds;
        if (t.closed) ds = Math.min(ds, t.length - ds);
        if (ds < 90) continue;
        const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
        const need = t.halfW[i] + t.halfW[j] + 2 * t.shoulder + 2;
        const dy = Math.abs(t.y[i] - t.y[j]);
        if (d < need + 12 && dy < 8) clearances.push({ s1: i * t.ds, s2: j * t.ds, d, need, dy });
      }
      clearances.sort((a, b) => a.d - b.d - (a.need - b.need));
      const shown = new Set<string>();
      const close = clearances.filter((c) => { const k = `${Math.round(c.s1 / 40)}/${Math.round(c.s2 / 40)}`; if (shown.has(k)) return false; shown.add(k); return true; }).slice(0, 6);
      console.log('    closest other stretches (plan gap vs corridor need):', close.map((c) => `${c.s1.toFixed(0)}/${c.s2.toFixed(0)} m: ${c.d.toFixed(1)} m vs ${c.need.toFixed(1)} m, dy ${c.dy.toFixed(1)}`).join('; ') || 'none within need + 12 m');
      // road vs natural ground (cuts and fills), outside bridges
      let maxFill = 0, maxFillAt = 0, maxCut = 0, maxCutAt = 0;
      for (let i = 0; i < t.n; i++) {
        if (t.bridge[i]) continue;
        const d = t.y[i] - bayHeight(t.x[i], t.z[i]);
        if (d > maxFill) { maxFill = d; maxFillAt = i * t.ds; }
        if (-d > maxCut) { maxCut = -d; maxCutAt = i * t.ds; }
      }
      console.log(`    road vs ground off bridges: max fill ${maxFill.toFixed(1)} m at ${maxFillAt.toFixed(0)} m ${at(t, maxFillAt)}, max cut ${maxCut.toFixed(1)} m at ${maxCutAt.toFixed(0)} m ${at(t, maxCutAt)}`);
      // the road's corridor must stay out of the wing-gate ravines
      for (const r of RAVINES) {
        let worst = 0, worstAt = 0;
        for (let i = 0; i < t.n; i++) {
          const edge = t.halfW[i] + t.shoulder + 4;
          for (const side of [-1, 0, 1]) {
            const w = ravineAt(r, t.x[i] + t.rx[i] * edge * side, t.z[i] + t.rz[i] * edge * side).w;
            if (w > worst) { worst = w; worstAt = i * t.ds; }
          }
        }
        if (worst > 0) console.log(`    ${r.name}: road corridor (+4 m) reaches cut weight ${worst.toFixed(2)} at ${worstAt.toFixed(0)} m ${at(t, worstAt)}`);
        else console.log(`    ${r.name}: road corridor (+4 m) clear of the cut`);
      }
      // ... and outside the Old Reservoir's rim (e = 1)
      let eMin = 9, eAt = 0, dMin = 1e9;
      for (let i = 0; i < t.n; i++) {
        const edge = t.halfW[i] + t.shoulder + 4;
        for (let k = -4; k <= 4; k++) {
          const px = t.x[i] + t.rx[i] * edge * k / 4, pz = t.z[i] + t.rz[i] * edge * k / 4;
          const e = Math.hypot((px - RESERVOIR.x) / RESERVOIR.rx, (pz - RESERVOIR.z) / RESERVOIR.rz);
          if (e < eMin) { eMin = e; eAt = i * t.ds; }
        }
        // centreline distance to the rim, approximately (ellipse radius along the direction)
        const dx = t.x[i] - RESERVOIR.x, dz = t.z[i] - RESERVOIR.z, a = Math.atan2(dz, dx);
        const rr = 1 / Math.hypot(Math.cos(a) / RESERVOIR.rx, Math.sin(a) / RESERVOIR.rz);
        dMin = Math.min(dMin, Math.hypot(dx, dz) - rr);
      }
      console.log(`    Old Reservoir: corridor (+4 m) min e ${eMin.toFixed(2)} at ${eAt.toFixed(0)} m ${at(t, eAt)} (rim e = 1), centreline at least ${dMin.toFixed(1)} m from the rim`);
    }
  }
}

// --------------------------------------------------------------------------- headless races
if (runSim) {
  for (const def of defs) for (const knobs of [true, false]) for (const carId of ['puffin', 'albatross']) {
    const track = build(def, knobs);
    const ev: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: def.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
    const race = new Race(ev, track as any);
    race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, 5);
    const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
    for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], carId === 'puffin' ? CAR_BY_ID.puffin : CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
    const pilot = new AIDriver(race.player.car, track as any, PILOT);
    pilot.useGates = true;
    race.player.car.holoSolid = false;
    race.autopilot = pilot;
    const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    const counts: Record<string, number> = {};
    const notes: string[] = [];
    const car = race.player.car;
    let air = false, airT0 = 0, airS0 = 0, airMaxH = 0;
    const jumps: string[] = [];
    let impacts = 0, maxV = 0;
    while (race.state !== 'finished' && race.time < 400) {
      race.meter = 1;
      race.step(noInput);
      maxV = Math.max(maxV, car.speed);
      if ((car.events as any).impact > 3) { impacts++; if (impacts <= 8) notes.push(`impact ${(car.events as any).impact.toFixed(1)} m/s @${race.time.toFixed(1)}s s=${(car.index * track.ds).toFixed(0)} v=${(car.speed * 3.6).toFixed(0)} lat=${car.lat.toFixed(1)} air=${car.airborne}`); }
      for (const e of race.events as any[]) {
        counts[e.type] = (counts[e.type] ?? 0) + 1;
        if (e.type === 'glideStart' || e.type === 'glideEnd' || e.type === 'respawn') notes.push(`${e.type}@${race.time.toFixed(1)}s s=${(car.index * track.ds).toFixed(0)} y=${car.y.toFixed(1)} v=${(car.speed * 3.6).toFixed(0)}${e.type === 'glideEnd' ? ' ' + JSON.stringify(e).slice(0, 80) : ''}`);
      }
      const airborne = car.airborne && !car.glideGate;
      if (airborne && !air) { air = true; airT0 = race.time; airS0 = car.index * track.ds; airMaxH = 0; }
      if (air) { const g = track.y[car.index]; airMaxH = Math.max(airMaxH, car.y - g); }
      if (!airborne && air) {
        air = false;
        const dt = race.time - airT0;
        if (dt > 0.25) jumps.push(`${airS0.toFixed(0)} m: ${dt.toFixed(2)} s, ${(car.index * track.ds - airS0).toFixed(0)} m, ${airMaxH.toFixed(1)} m high`);
      }
    }
    const order = [...race.racers].sort((a, b) => a.position - b.position).map((r) => `${r.name} ${r.finished ? (r.finishMs / 1000).toFixed(1) : 'DNF ' + r.progress.toFixed(0)}`);
    console.log(`\n--- race: ${def.id} ${knobs ? 'proposed' : 'current'} pipeline, ${carId}: player ${race.player.finished ? (race.player.finishMs / 1000).toFixed(1) + ' s' : 'DNF'} P${race.player.position}, top ${(maxV * 3.6).toFixed(0)} km/h, impacts>3 m/s ${impacts}`);
    console.log('    order:', order.join(', '));
    console.log('    events:', JSON.stringify(counts));
    if (notes.length) console.log('    ', notes.slice(0, 12).join('\n     '));
    console.log('    jumps (player, off the gates):', jumps.join('; ') || 'none');
  }
}
