// Where a frame's draw calls and triangles go: the same shots as measure.mjs, plus a table per pass
// (main view, sun shadow map, reflection bake, post effects) and per part of the scene.
//   npm run build && node scripts/frame-breakdown.mjs --plan <plan.json> [--dist dist] [--out breakdown-output]
// Shots use measure.mjs's fields, plus scenery?: 'cells' | 'batched' (the ?scenery= switch). Each shot prints its totals and its table, and all are saved to
// <out>/breakdown.json. "cars" groups every car (player, rivals, ghost); the rest are named after
// the scene's top-level groups (terrain, road, scenery, props...) and, one level down, their parts.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(arg('--dist', 'dist'));
const out = path.resolve(arg('--out', 'breakdown-output'));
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
    const q = `?test${shot.scenery ? '&scenery=' + shot.scenery : ''}&quality=${shot.quality}&maxdt=0.5&event=${shot.event}${shot.autopilot === false ? '' : '&autopilot=1'}`;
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
    if (shot.pause) await page.evaluate(() => { const g = window.__dw; g.pause(); g.pauseMenu?.hide?.(); });
    await waitFrames(shot.frames ?? 12);
    // count the next frame's draws by pass and by part of the scene
    await page.evaluate(() => {
      const g = window.__dw, r = g.renderer, scene = g.world.scene, sun = g.world.sky.sun;
      const cars = new Set();
      for (const v of g.views ?? []) if (v?.root) cars.add(v.root);
      for (const c of []) {
        const root = c?.view?.root ?? c?.vis?.root ?? c?.root;
        if (root) cars.add(root);
      }
      if (g.ghost?.vis?.root) cars.add(g.ghost.vis.root);
      const label = (o) => {
        const chain = [];
        let x = o;
        while (x && x.parent && x.parent !== scene) { chain.push(x); x = x.parent; }
        if (!x || x.parent !== scene) return ['other', ''];
        if (cars.has(x) || /car/i.test(x.name)) return ['cars', ''];
        const top = x.name || (x.isLight ? 'light' : x.type);
        const second = chain.length ? chain[chain.length - 1] : null;
        return [top, second ? second.name || second.type : (x.name ? '' : o.type)];
      };
      const tally = { };
      const orig = r.renderBufferDirect;
      // count exactly one frame: the next post.render (the main view, its shadow map and the effects)
      let active = false, done = false;
      const post = g.post, postRender = post.render;
      post.render = function (dt) {
        active = !done;
        postRender.call(this, dt);
        if (active) { done = true; active = false; post.render = postRender; r.__dwFrame = { ...post.frameInfo }; }
      };
      r.__dwOrig = orig;
      r.__dwTally = tally;
      r.renderBufferDirect = function (camera, sc, geometry, material, object, group) {
        if (!active) return orig.call(this, camera, sc, geometry, material, object, group);
        const rt = r.getRenderTarget();
        let pass = 'main';
        if (camera === sun.shadow.camera || (rt && rt === sun.shadow.map)) pass = 'shadow';
        else if (rt && rt.isWebGLCubeRenderTarget) pass = 'env';
        else if (sc !== scene) pass = 'post';
        else if (rt && rt.isWebGLCubeRenderTarget) pass = 'env';
        const c0 = r.info.render.calls, t0 = r.info.render.triangles;
        orig.call(this, camera, sc, geometry, material, object, group);
        const [a, b] = pass === 'post' ? ['post', ''] : label(object);
        const key = `${pass}|${a}|${b}`;
        const e = tally[key] ?? (tally[key] = { calls: 0, tris: 0 });
        e.calls += r.info.render.calls - c0;
        e.tris += r.info.render.triangles - t0;
      };
    });
    await waitFrames(2);
    // --eval <file>: a function body run in the page at this moment (window.__dw is the game); its
    // return value is saved with the shot as "probe"
    const evalFile = arg('--eval');
    const probe = evalFile ? await page.evaluate(`(() => { ${fs.readFileSync(evalFile, "utf8")} })()`) : undefined;
    const info = await page.evaluate(() => {
      const g = window.__dw, c = g.rig.camera, r = g.renderer;
      r.renderBufferDirect = r.__dwOrig;
      return { ...(r.__dwFrame ?? g.post.frameInfo), mode: g.mode, cam: [c.position.x, c.position.y, c.position.z].map((v) => Math.round(v)), tally: r.__dwTally };
    });
    const file = path.join(out, `${shot.name}.png`);
    await page.screenshot({ path: file });
    const rows = Object.entries(info.tally).map(([k, v]) => { const [pass, top, sub] = k.split('|'); return { pass, top, sub, ...v }; })
      .sort((a, b) => a.pass.localeCompare(b.pass) || b.calls - a.calls);
    const sum = (f) => rows.filter(f).reduce((s, r) => ({ calls: s.calls + r.calls, tris: s.tris + r.tris }), { calls: 0, tris: 0 });
    const byPass = {};
    for (const p of ['main', 'shadow', 'env', 'post']) byPass[p] = sum((r) => r.pass === p);
    const byTop = {};
    for (const r of rows) {
      const k = `${r.pass}|${r.top}`;
      const e = byTop[k] ?? (byTop[k] = { calls: 0, tris: 0 });
      e.calls += r.calls; e.tris += r.tris;
    }
    const res = { name: shot.name, quality: shot.quality, calls: info.calls, triangles: info.triangles, cam: info.cam, byPass, byTop, rows, probe, errors, file };
    results.push(res);
    console.log(`\n== ${shot.name} (${shot.quality}) calls ${info.calls} tris ${info.triangles} cam ${info.cam}`);
    for (const [k, v] of Object.entries(byPass)) console.log(`  ${k.padEnd(8)} ${String(v.calls).padStart(5)} calls ${String(v.tris).padStart(9)} tris`);
    for (const [k, v] of Object.entries(byTop).sort((a, b) => b[1].calls - a[1].calls)) console.log(`    ${k.padEnd(34)} ${String(v.calls).padStart(5)} ${String(v.tris).padStart(9)}`);
    if (errors.length) console.log('  errors:', errors);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, 'breakdown.json'), JSON.stringify(results, null, 1));
