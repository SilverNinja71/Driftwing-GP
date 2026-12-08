// Rome's sky tints merged onto the shared keys (cityKeys, as Japan's hold/tod.ts does it), and the
// fog each key gives at the distances that matter: 0.6 km (the Vittoriano from the Colosseum),
// 1.3 km (the Janiculum), 2.4 km (St Peter's dome), at road height and at the dome's height.
import { writeFileSync } from 'node:fs';
const KEYS: Record<string, any>[] = [
  { h: 0, fogD: 0.0009 }, { h: 4.6, fogD: 0.0009 }, { h: 5.6, fogD: 0.0009 }, { h: 6.4, fogD: 0.0007 }, { h: 8.5, fogD: 0.00045 },
  { h: 12.5, fogD: 0.0004 }, { h: 16.2, fogD: 0.00045 }, { h: 17.9, fogD: 0.00055 }, { h: 18.9, fogD: 0.0007 }, { h: 19.6, fogD: 0.0008 },
  { h: 20.6, fogD: 0.0009 }, { h: 24, fogD: 0.0009 },
];
// Rome's tints (ATMOSPHERE.md 6.1): only fogD matters here; the colours are in the doc
export const ROME_TINTS = [
  { h: 0, fogD: 0.00075 }, { h: 6.4, fogD: 0.0008 }, { h: 7.4, fogD: 0.00062 }, { h: 8.5, fogD: 0.0005 }, { h: 12.5, fogD: 0.00042 },
  { h: 16.2, fogD: 0.00048 }, { h: 17.9, fogD: 0.00052 }, { h: 18.4, fogD: 0.00055 }, { h: 18.9, fogD: 0.00064 }, { h: 19.6, fogD: 0.00078 },
  { h: 20.6, fogD: 0.00075 }, { h: 24, fogD: 0.00075 },
];
const keys = KEYS.map((k) => ({ ...k }));
for (const t of ROME_TINTS) { let k = keys.find((x) => Math.abs(x.h - t.h) < 1e-6); if (!k) { const before = [...keys].reverse().find((x) => x.h < t.h)!; k = { ...before, h: t.h }; keys.push(k); keys.sort((a, b) => a.h - b.h); } Object.assign(k, t); }
const FOG_SCALE = 0.85;
const fog = (d: number, y: number, dens: number) => { const hw = Math.exp(-Math.max(y - 2, 0) * 0.012); return 1 - Math.exp(-d * d * dens * dens * (0.3 + (1.25 - 0.3) * hw)); };
const out: string[] = [];
out.push(`fogScale ${FOG_SCALE}; % fogged (clear weather) at 0.6 km / 1.3 km / 2.4 km, at road height (y 15) and at the dome's height (y 150)`);
for (const k of keys) {
  const d = k.fogD * FOG_SCALE;
  out.push(`  h ${String(k.h).padStart(4)} fogD ${k.fogD.toFixed(5)} -> ${[600, 1300, 2400].map((m) => `${(fog(m, 15, d) * 100).toFixed(0)}%`).join(' / ')} at road height; ${[600, 1300, 2400].map((m) => `${(fog(m, 150, d) * 100).toFixed(0)}%`).join(' / ')} at y 150`);
}
// weather: after rain (fog 0.35 at the start of rome-sampietrini) multiplies density by 1 + 2.5 fog + 1.6 rain
for (const [name, h, f] of [['sampietrini start (fog 0.35)', 7.4, 0.35], ['sampietrini end (fog 0.05)', 8.0, 0.05]] as [string, number, number][]) {
  const k = keys.reduce((a, b) => (b.h <= h ? b : a)), dens = k.fogD * FOG_SCALE * (1 + 2.5 * f);
  out.push(`  ${name}: density x${(1 + 2.5 * f).toFixed(2)} -> ${[150, 300, 600].map((m) => `${(fog(m, 15, dens) * 100).toFixed(0)}% at ${m} m`).join(', ')}`);
}
console.log(out.join('\n'));
writeFileSync(new URL('./out-palette.txt', import.meta.url), out.join('\n') + '\n');
