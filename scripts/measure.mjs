// Draw calls, triangles and screenshots of chosen moments, in muted headless Chromium.
//   npm run build && node scripts/measure.mjs --plan <plan.json> [--dist dist] [--out measure-output]
// The plan is a JSON list of shots:
//   { name, quality: 'low'|'medium'|'high'|'ultra', event, at: 'title'|'race',
//     s?: road metres to place the player at, lat?, speed?, hour?, frames?, pause? (as Esc does), autopilot?: false,
//     cam?: { pos: [x, y, z], look: [x, y, z], fov }, w?, h? }
// Each shot prints one JSON line (calls, triangles, camera, errors, screenshot file) and all are saved
// to <out>/measure.json. Use it to hold a city to the draw-call and triangle budget.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(arg('--dist', 'dist'));
const out = path.resolve(arg('--out', 'measure-output'));
const plan = JSON.parse(fs.readFileSync(arg('--plan'), 'utf8'));
fs.mkdirSync(out, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];
try {
  for (const shot of plan) {
    const context = await browser.newContext({ viewport: { width: shot.w ?? 1280, height: shot.h ?? 720 }, deviceScaleFactor: 1 });
    await context.route('**/*', (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels')) errors.push(m.text()); });
    page.on('popup', () => errors.push('popup'));
    const q = `?test&quality=${shot.quality}&maxdt=0.5&event=${shot.event}${shot.autopilot === false ? '' : '&autopilot=1'}`;
    await page.goto(origin + '/' + q);
    await page.waitForFunction(() => window.__dw && window.__dw.frames >= 0, null, { timeout: 120000 });
    await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 120000 });
    const waitFrames = async (n) => {
      const f0 = await page.evaluate(() => window.__dw.frames);
      await page.waitForFunction((t) => window.__dw.frames >= t, f0 + n, { timeout: 120000 });
    };
    if (shot.hour !== undefined) await page.evaluate((h) => { window.__dw.hourOverride = h; window.__dw.bakeDue = true; }, shot.hour);
    if (shot.at === 'race') {
      await page.click('.btn-drive');
      await page.waitForFunction(() => window.__dw.mode === 'race' && window.__dw.race.state === 'racing', null, { timeout: 120000 });
      if (shot.s !== undefined) {
        await page.evaluate(({ s, lat, speed }) => {
          const g = window.__dw, r = g.race, t = r.track;
          const i = t.idx(Math.round(s / t.ds));
          r.player.car.placeOnRoad(i, lat ?? 0, speed ?? 30);
          r.player.lastIndex = i;
        }, { s: shot.s, lat: shot.lat, speed: shot.speed });
      }
    }
    if (shot.cam) {
      await page.evaluate((c) => {
        const g = window.__dw, V = g.rig.camera.position.constructor;
        g.freeCam = { pos: new V(...c.pos), look: new V(...c.look), fov: c.fov ?? 60 };
      }, shot.cam);
    }
    // pause the race the way the game does (Esc), then hide the pause menu so the picture is clear;
    // with no "s" this holds the whole field at the start, a few metres off the grid
    if (shot.pause) await page.evaluate(() => { const g = window.__dw; g.pause(); g.pauseMenu?.hide?.(); });
    await waitFrames(shot.frames ?? 12);
    const info = await page.evaluate(() => {
      const g = window.__dw, c = g.rig.camera;
      return { ...g.post.frameInfo, mode: g.mode, cam: [c.position.x, c.position.y, c.position.z].map((v) => Math.round(v)), index: g.race.player.car.index };
    });
    const file = path.join(out, `${shot.name}.png`);
    await page.screenshot({ path: file });
    results.push({ name: shot.name, quality: shot.quality, ...info, errors, file });
    console.log(JSON.stringify(results[results.length - 1]));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, 'measure.json'), JSON.stringify(results, null, 1));
