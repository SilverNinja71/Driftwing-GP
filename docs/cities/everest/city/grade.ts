import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { SPRINT_PROFILE } from './everestProfile';
const tr: any = new Track(EVEREST_ROUTES.windhorse());
let maxG = 0, at = 0;
const rows: string[] = [];
for (let i = 0; i < tr.grade.length; i++) {
  const s = i * tr.ds;
  if (Math.abs(tr.grade[i]) > maxG) { maxG = Math.abs(tr.grade[i]); at = s; }
}
for (let s = 2240; s <= 3720; s += 20) {
  const i = Math.round(s / tr.ds);
  rows.push(`${s}:${(tr.grade[i] * 100).toFixed(1)}%/y${tr.y ? tr.y[i]?.toFixed(1) : ''}`);
}
console.log('profile', JSON.stringify(SPRINT_PROFILE));
console.log('max grade', (maxG * 100).toFixed(2), '% at s', Math.round(at), 'length', Math.round(tr.length));
console.log(rows.join('  '));
