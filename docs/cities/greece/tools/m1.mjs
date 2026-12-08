// Greece M1 (CITY.md 15, P1): each event reaches racing and the autopilot finishes, in muted headless
// Chromium on the production build. Prints one JSON line per event; exit code 1 on a miss.
//   npm run build && node docs/cities/greece/tools/m1.mjs [--dist dist] [--out ../shots-gr-p1] [--events a,b]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(arg('--dist', 'dist')), out = path.resolve(arg('--out', 'm1-output'));
const events = arg('--events', 'greece-skala-dawn,greece-akropolis-ring').split(',');
fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = false;
try {
  for (const ev of events) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|ReadPixels/.test(m.text())) errors.push(m.text()); });
    await page.goto(`${origin}/?test&quality=medium&maxdt=0.5&autopilot=1&event=${ev}`);
    await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 180000 });
    const t0 = Date.now();
    await page.click('.btn-drive');
    await page.waitForFunction(() => window.__dw.mode === 'race' && window.__dw.race.state === 'racing', null, { timeout: 180000 });
    const toRacing = (Date.now() - t0) / 1000;
    await page.screenshot({ path: path.join(out, `m1-${ev}-start.png`) });
    let st = null, shot = false;
    while (Date.now() - t0 < 40 * 60 * 1000) {
      await page.waitForTimeout(5000);
      st = await page.evaluate(() => { const g = window.__dw, r = g.race; return { mode: g.mode, state: r.state, time: r.time, finished: r.player.finished, lap: r.player.lap, progress: r.player.progress, frames: g.frames }; });
      if (!shot && st.time > 40) { await page.screenshot({ path: path.join(out, `m1-${ev}-mid.png`) }); shot = true; }
      if (st.finished || st.mode === 'results') break;
    }
    const fin = await page.evaluate(() => { const r = window.__dw.race; return { timeS: +(r.player.finishMs / 1000).toFixed(2), position: r.player.position }; });
    await page.screenshot({ path: path.join(out, `m1-${ev}-end.png`) });
    const ok = !!st?.finished && errors.length === 0;
    failed ||= !ok;
    console.log(JSON.stringify({ event: ev, ok, toRacingS: toRacing, wallS: Math.round((Date.now() - t0) / 1000), ...fin, last: st, errors: errors.slice(0, 5) }));
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
