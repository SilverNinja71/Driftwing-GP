// Scratch (GAMEPLAY.md): each gate's wall gaps (holo barrier and landing gap) in road metres.
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
for (const id of ['windhorse', 'basecamp']) {
  const t = new Track(EVEREST_ROUTES[id]()) as any;
  t.gates.forEach((g: any, k: number) => console.log(`${id} gate ${k}: kickFrom ${(g.kickFrom * t.ds).toFixed(0)} launch ${(g.launch * t.ds).toFixed(0)} land ${(g.land * t.ds).toFixed(0)} side ${g.side} holo ${(g.holo.from * t.ds).toFixed(0)}-${(g.holo.to * t.ds).toFixed(0)} gaps ${g.gaps.map((q: any) => `${(q.from * t.ds).toFixed(0)}-${(q.to * t.ds).toFixed(0)} side ${q.side}`).join(' | ')} band lat ${(g.side * g.latIn).toFixed(1)}..${(g.side * g.latOut).toFixed(1)} minSpeed ${g.minSpeed ?? '-'}`));
}
