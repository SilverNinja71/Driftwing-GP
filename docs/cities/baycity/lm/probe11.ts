import { fortHillRows } from './city.ts';
for (const b of [false, true]) { const r = fortHillRows(b); console.log('allowBluff', b, 'lots', r.length, 'per side', r.filter((l) => l.block === 'fh1').length, r.filter((l) => l.block === 'fh-1').length); }
