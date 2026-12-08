// Why does the pilot miss the Leap in seed 7 at eff 0.935 (caution on)? Logs gate events and the run-up.
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
import { Race } from '../sim/src/game/race';
const P = Race.prototype as any;
const origStep = P.step;
let lastLog = 0;
P.step = function (inp: unknown) {
  origStep.call(this, inp);
  const t = this.track, c = this.player.car, s = t.sAt(c.index);
  for (const e of this.events) if (e.type === 'gate' || e.type === 'glideStart') console.log(`t ${this.time.toFixed(2)} s ${s.toFixed(0)} event ${JSON.stringify(e)} v ${(c.speed * 3.6).toFixed(0)} lat ${c.lat.toFixed(2)} reason now ${this.gateReason(0)}`);
  if (s > 1800 && s < 1975 && this.time - lastLog > 0.25) {
    lastLog = this.time;
    const near = this.racers.filter((r: any) => r !== this.player && Math.abs(t.sAt(r.car.index) - s) < 30).map((r: any) => `${r.name}@${(t.sAt(r.car.index) - s).toFixed(0)}m/lat${r.car.lat.toFixed(1)}${r.gate >= 0 ? '/G' : ''}`).join(' ');
    console.log(`  t ${this.time.toFixed(2)} s ${s.toFixed(0)} v ${(c.speed * 3.6).toFixed(0)} lat ${c.lat.toFixed(2)} latched ${this.gateLatched[0]} raise ${t.kickRaise[0].toFixed(2)} reason ${this.gateReason(0)} near ${near}`);
  }
};
const r = run('sprint', 1, 'HUMID_HAZE', 0.935, Number(process.argv[2] ?? 7), 'mags,nyx,dario,celeste,rook'.split(','));
console.log('pilot', r.player.toFixed(1), 'P' + r.pos, 'glides', JSON.stringify(r.glides));
