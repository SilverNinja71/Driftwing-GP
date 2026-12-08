// Madrid's sky keys as framework tints: only the fields that differ from tod.ts's shared KEYS.
import { readFileSync } from 'node:fs';
const grab = (text: string, start: string) => {
  const i = text.indexOf(start), a = text.indexOf('[', i), b = text.indexOf('];', a);
  return (0, eval)(text.slice(a, b + 1)) as Record<string, number | string>[];
};
const shared = grab(readFileSync('/home/user/driftwing-gp/src/render/tod.ts', 'utf8'), 'const KEYS: Key[]');
const madrid = grab(readFileSync('../ATMOSPHERE.md', 'utf8'), 'const MADRID_KEYS');
const lines: string[] = [];
for (const m of madrid) {
  const s = shared.find(k => k.h === m.h)!;
  const diff = Object.keys(m).filter(f => f !== 'h' && m[f] !== s[f]).map(f => `${f}: ${typeof m[f] === 'string' ? `'${m[f]}'` : m[f]}`);
  lines.push(`  { h: ${m.h}, ${diff.join(', ')} },`);
  console.error(m.h, 'differs in', diff.length, 'of', Object.keys(m).length - 1);
}
console.log(lines.join('\n'));
