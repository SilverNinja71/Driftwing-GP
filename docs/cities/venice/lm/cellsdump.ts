import { CELL } from './cells';
for (const [k, v] of Object.entries(CELL)) console.log(k, JSON.stringify(v, (key, val) => (typeof val === 'function' ? undefined : val)));
