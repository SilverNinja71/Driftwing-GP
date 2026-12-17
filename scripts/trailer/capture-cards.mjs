// Captures the trailer's track cards: one chase-camera frame of every route, HUD hidden, at a
// fixed hour, written as 640x360 JPEGs to public/trailer/<route>.jpg (then made WebP by the caller).
//   node scripts/trailer/capture-cards.mjs routes.json [--only id,id] [--at 0.3]
// routes.json: [{ route, event, hour?, at? }]. Serves dist/ locally like scripts/playtest.mjs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const only = opt('--only') ? new Set(opt('--only').split(',')) : null;
const outDir = path.resolve(opt('--out', 'trailer-raw'));
fs.mkdirSync(outDir, { recursive: true });
const dist = path.resolve('dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((req, res) => {
  let f = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(dist) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const exe = process.env.TRAILER_CHROME; // optional: a Chromium binary when Playwright's own isn't installed
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : !fs.existsSync(chromium.executablePath()) ? { channel: 'chrome' } : {}), args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
const frames = (page, n) => page.evaluate((k) => new Promise((r) => { const step = () => (k-- <= 0 ? r() : requestAnimationFrame(step)); step(); }), n);
for (const r of list) {
  if (only && !only.has(r.route)) continue;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(240000);
  await page.goto(`${origin}/?test&maxdt=1&quality=high&event=${encodeURIComponent(r.event)}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.btn-drive', { state: 'visible' });
  await page.click('.btn-drive');
  await page.waitForFunction(() => window.__dw?.mode === 'race' && window.__dw.race?.player);
  await page.evaluate((o) => {
    const g = window.__dw;
    document.getElementById('ui').style.display = 'none';
    g.hourOverride = o.hour;
    const t = g.race.track, car = g.race.player.car;
    const i = Math.round(o.at * (t.raceEnd ?? t.n - 1));
    car.placeOnRoad(i, 0, 0);
  }, { hour: r.cardHour ?? 17.3, at: r.at ?? Number(opt('--at', '0.3')) });
  await frames(page, 45);
  const file = path.join(outDir, `${r.route}.png`);
  await page.screenshot({ path: file });
  console.log('shot', r.route);
  await ctx.close();
}
await browser.close();
server.close();
