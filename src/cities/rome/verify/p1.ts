// P1's checks (CITY.md 15, P1): the terrain, both routes' numbers, flights and rings, checkpoints,
// the props check-world sees, footprints, crowds, names and events. Each returns its failures.

import { Track } from '../../../world/track';
import { ROUTES } from '../routes';
import { validateRamps, validateRings, resolveRings, nominalFlight } from '../../../world/placements';
import { placeProps } from '../../../world/propsLayout';
import { naturalHeight, inRiver, VITTORIANO_Y, vittorianoTop } from '../terrain';
import { COLOSSEUM, CROWD_GROUPS, FLIGHTS, LANDMARKS_AT, inside, outline, footprintGap } from '../places';
import { footprintCircles, landmarkCircles, glideLineDist } from '../checkProps';
import { kit } from '../kit';
import { crowdFigures } from '../art/crowds';
import { N } from '../names';
import { RADIO } from '../radio';
import { EVENTS } from '../events';

let cache: Record<string, Track> | null = null;
const tracks = () => (cache ??= Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())])));
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
const fails = (cond: boolean, msg: string, out: string[]) => { if (!cond) out.push(msg); };

const MONUMENTS = /colosse|vittorian|st\.? peter|san pietro|campidoglio|aracoeli|pantheon|maxentius|constantine|trevi|vatican|capitol|forum romanum|circus maximus|marcellus|fabricio|palatin|coliseum/i;

export const CHECKS: Record<string, () => string[]> = {
  'terrain: the arena floor, the monument cut and no dry ground below the water'() {
    const out: string[] = [];
    fails(near(naturalHeight(COLOSSEUM.x, COLOSSEUM.z), 8.6, 0.2), `arena floor ${naturalHeight(COLOSSEUM.x, COLOSSEUM.z).toFixed(2)}`, out);
    for (let x = -66; x <= 66; x += 6) for (let z = 98; z <= 226; z += 6) {
      const cap = VITTORIANO_Y + vittorianoTop(x, z - 162) - 0.6 + 0.01;
      if (naturalHeight(x, z) > cap) out.push(`hill through the monument at (${x}, ${z})`);
    }
    for (let x = -3000; x <= 3000; x += 10) for (let z = -3000; z <= 3000; z += 10) {
      if (naturalHeight(x, z) < 0 && !inRiver(x, z)) { out.push(`ground below 0 out of the water at (${x}, ${z})`); if (out.length > 10) return out; }
    }
    return out;
  },
  'routes: lengths, the gate and the flights (CITY.md 5.3)'() {
    const out: string[] = [];
    const a = tracks()['rome-anello'], t = tracks()['rome-trionfi'];
    fails(near(a.length, 3156, 2), `circuit ${a.length}`, out);
    fails(near(t.length, 3060, 2), `sprint ${t.length}`, out);
    fails(near(t.sAt(t.startIndex), 36, 2) && near(t.sAt(t.finishIndex), 3030, 2), 'sprint start/finish', out);
    const ga = a.gates[0];
    fails(near(a.sAt(ga.launch), 414, 3) && near(a.sAt(ga.land), 680, 3), `gate ${a.sAt(ga.launch)}-${a.sAt(ga.land)}`, out);
    fails(near(ga.apex, 10, 0.3), `gate apex ${ga.apex}`, out);
    const r0 = nominalFlight(a, a.def.ramps![0]);
    fails(near(r0.start[0], 312.6, 0.5) && near(r0.target[0], 379.7, 0.5) && near(r0.apex, 9, 0.3), 'R0 flight', out);
    for (const id of ['rome-anello', 'rome-trionfi']) {
      const tr = tracks()[id];
      for (const p of validateRamps(tr)) out.push(`${id}: ${p}`);
      for (const p of validateRings(tr)) out.push(`${id}: ${p}`);
      if (resolveRings(tr).some((r) => !r)) out.push(`${id}: unresolved ring`);
      // FLIGHTS (the scenery's flight bands) agree with the engine within 1 m
      for (const r of tr.def.ramps!) {
        const f = nominalFlight(tr, r);
        if (!FLIGHTS.some((g) => Math.hypot(g.from[0] - f.start[0], g.from[2] - f.start[2]) < 1.5 && Math.hypot(g.to[0] - f.target[0], g.to[2] - f.target[2]) < 1.5)) out.push(`${id}: ramp ${r.s} not in FLIGHTS`);
      }
    }
    const rb = resolveRings(a)[1]!;
    fails(near(rb.x, 440, 0.5) && near(rb.z, 660.2, 0.5), 'ring B in the aqueduct arch', out);
    return out;
  },
  'checkpoints: CITY.md 5.4, none inside a flight'() {
    const out: string[] = [];
    const want: Record<string, number[]> = { 'rome-anello': [320, 694, 960, 1281, 1601, 1921, 2241, 2561, 2881, 0], 'rome-trionfi': [416, 796, 1176, 1556, 1936, 2316, 2696, 3030] };
    for (const [id, cps] of Object.entries(want)) {
      const tr = tracks()[id];
      const got = tr.checkpoints.map((c) => Math.round(tr.sAt(c)));
      if (got.length !== cps.length || got.some((g, k) => Math.abs(g - cps[k]) > 3)) out.push(`${id}: ${got.join(',')}`);
      const bad: [number, number][] = tr.def.ramps!.map((r) => [r.s - 6, r.s + 126]);
      for (const g of tr.gates) bad.push([tr.sAt(g.kickFrom), tr.sAt(g.land)]);
      for (const s of got) if (bad.some(([a, b]) => s > a && s < b)) out.push(`${id}: checkpoint ${s} in a flight`);
    }
    return out;
  },
  'props: placeProps keeps every fixed prop; only road-spanning footprints lose circles'() {
    const out: string[] = [];
    for (const tr of Object.values(tracks())) {
      const fixed = kit.props.fixed!(tr);
      const placed = placeProps(tr);
      const keys = new Set(placed.map((p) => `${p.kind}:${p.x.toFixed(2)}:${p.z.toFixed(2)}`));
      const lost = fixed.filter((f) => !keys.has(`${f.kind}:${f.x.toFixed(2)}:${f.z.toFixed(2)}`));
      if (lost.length) out.push(`${tr.def.id}: ${lost.length} fixed props dropped, e.g. ${lost[0].kind}`);
      const ok = new Set(['rome-lm-aqueduct', 'rome-lm-fabricio', 'rome-lm-marcellus']);
      for (const d of landmarkCircles(tr).dropped) if (!ok.has(d.kind)) out.push(`${tr.def.id}: ${d.kind} circle dropped (${d.why})`);
    }
    return out;
  },
  'footprints: covered by circles of at most 12 m, no overlaps, gaps at least 0.5 m (0.4 sampled at 1 m)'() {
    const out: string[] = [];
    for (const lm of LANDMARKS_AT) {
      const c = footprintCircles(lm);
      if (c.some(([, , r]) => r > 12.001)) out.push(`${lm.kind}: circle over 12 m`);
      for (const [x, z] of outline(lm, 2)) if (!c.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) <= r + 0.3)) { out.push(`${lm.kind}: (${x.toFixed(1)}, ${z.toFixed(1)}) uncovered`); break; }
    }
    const solid = LANDMARKS_AT.filter((l) => l.kind !== 'rome-lm-obelisk' && l.kind !== 'rome-lm-spina');
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      const g = footprintGap(solid[i], solid[j]);
      if (g < 0.4) out.push(`${solid[i].kind} / ${solid[j].kind}: gap ${g.toFixed(2)}`);
    }
    return out;
  },
  'the amphitheatre clears the gate line by 29.6 m; crowds keep clear (CITY.md 7.4)'() {
    const out: string[] = [];
    const a = tracks()['rome-anello'];
    const col = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-colosseum')!;
    let min = Infinity;
    for (const [x, z] of outline(col, 1)) min = Math.min(min, glideLineDist(a, x, z));
    fails(min >= 29.6, `wall ${min.toFixed(1)} m from the glide line`, out);
    const gate = CROWD_GROUPS.find((g) => g.id === 'gate')!;
    const front = glideLineDist(a, gate.x - Math.sin(gate.yaw) * -2, gate.z - Math.cos(gate.yaw) * -2);
    fails(front >= 15, `gate crowd front ${front.toFixed(1)} m from the line`, out);
    for (const f of crowdFigures(null, 'ultra')) {
      const lm = LANDMARKS_AT.find((l) => inside(l, f.x, f.z, 1));
      if (lm) { out.push(`a figure at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) stands in ${lm.kind}`); break; }
    }
    return out;
  },
  'names and radio: no monument named; every scope known; races have 5 rivals'() {
    const out: string[] = [];
    const text = JSON.stringify(N) + JSON.stringify(RADIO) + JSON.stringify(EVENTS.map((e) => [e.name, e.blurb]));
    const m = text.match(MONUMENTS);
    if (m) out.push(`names a monument: ${m[0]}`);
    const scopes = new Set(['rome', ...Object.keys(ROUTES), ...EVENTS.map((e) => e.id)]);
    for (const k of Object.keys(RADIO)) if (!scopes.has(k.slice(k.lastIndexOf('_') + 1))) out.push(`radio scope ${k}`);
    for (const e of EVENTS) {
      if (e.classes.join() !== 'A,B,C,D') out.push(`${e.id} classes`);
      if ((e.type === 'circuit' || e.type === 'sprint') && e.rivals.length !== 5) out.push(`${e.id} rivals`);
    }
    return out;
  },
};
