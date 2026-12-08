import { circuit, sprint } from './clear.ts';
const pr = (t: typeof circuit, s0: number, s1: number, st: number) => { const out: string[] = []; for (let s = s0; s <= s1; s += st) { const i = Math.min(t.n - 1, Math.round(s / t.ds)); out.push(`${s}:(${t.x[i].toFixed(0)},${t.z[i].toFixed(0)}) ±${(t.halfW[i] + t.shoulder).toFixed(1)}`); } console.log(t.def.id, out.join('  ')); };
pr(circuit, 1440, 1720, 20); pr(circuit, 0, 120, 20); pr(sprint, 0, 240, 20);
console.log('circuit length', (circuit.n * circuit.ds).toFixed(0));
