// New York's sky keys as framework tints: only the fields that differ from tod.ts's shared KEYS.
import { NY_KEYS, SHARED } from './nyKeys';
for (const m of NY_KEYS) {
  const s = SHARED.find(k => k.h === m.h)!;
  const diff = Object.keys(m).filter(f => f !== 'h' && m[f] !== s[f]).map(f => `${f}: ${typeof m[f] === 'string' ? `'${m[f]}'` : m[f]}`);
  console.log(`    { h: ${m.h}, ${diff.join(', ')} },`);
  console.error(m.h, 'differs in', diff.length, 'of', Object.keys(m).length - 1);
}
console.log('\nfull table:');
for (const m of NY_KEYS) console.log('  { ' + Object.entries(m).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ') + ' },');
