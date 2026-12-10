// P4: screenshots of the railway and the mine (CITY.md §15.5, views 4 and 6-10) in one page load: drive, then for
// each shot place the player at s (paused), set the hour and a free camera, wait, and save. Also prints where the
// Mail's locomotive is (its first wheel) and the frame's draws and triangles.
//   npm run build && node docs/cities/wildwest/scripts/p4-shots.mjs --plan <plan.json> --out <dir> [--dist dist]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(arg('--dist', 'dist')), out = path.resolve(arg('--out', 'p4-shots'));
const plan = JSON.parse(fs.readFileSync(arg('--plan'), 'utf8'));
fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(Number(arg('--port', 0)), '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await context.route('**/*', (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels')) errors.push(m.text().slice(0, 400)); });
  await page.goto(`${origin}/?test&quality=${arg('--quality', 'medium')}&maxdt=0.5&event=wildwest-sundown-run&autopilot=1`);
  await page.waitForFunction(() => window.__dw && window.__dw.frames >= 0, null, { timeout: 300000 });
  await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 300000 });
  const waitFrames = async (n) => { const f0 = await page.evaluate(() => window.__dw.frames); await page.waitForFunction((t) => window.__dw.frames >= t, f0 + n, { timeout: 300000 }); };
  await page.click('.btn-drive');
  await page.waitForFunction(() => window.__dw.mode === 'race' && window.__dw.race.state === 'racing', null, { timeout: 300000 });
  for (const shot of plan) {
    await page.evaluate(({ s, hour, cam }) => {
      const g = window.__dw, r = g.race, t = r.track;
      if (g.mode === 'paused') g.resume?.();
      const i = t.idx(Math.round(s / t.ds));
      r.player.car.placeOnRoad(i, 0, 0);
      r.player.lastIndex = i;
      g.hourOverride = hour; g.bakeDue = true;
      const V = g.rig.camera.position.constructor;
      g.freeCam = cam ? { pos: new V(...cam.pos), look: new V(...cam.look), fov: cam.fov ?? 60 } : null;
    }, shot);
    await waitFrames(2);
    await page.evaluate(() => { const g = window.__dw; g.pause(); g.pauseMenu?.hide?.(); });
    await waitFrames(shot.frames ?? 10);
    const info = await page.evaluate(() => {
      const g = window.__dw;
      let wheel = null, mail = null;
      g.world.scene.traverse((o) => {
        if (o.name === 'wildwest-mail-wheels') { const e = o.instanceMatrix.array; wheel = [e[12], e[13], e[14]].map((v) => Math.round(v)); }
        if (o.name === 'wildwest-mail' && o.isGroup) mail = o.visible;
      });
      return { ...g.post.frameInfo, wheel, mail };
    });
    await page.screenshot({ path: path.join(out, `${shot.name}.png`) });
    console.log(JSON.stringify({ name: shot.name, ...info, errors: errors.splice(0) }));
  }
} finally {
  await browser.close();
  server.close();
}
