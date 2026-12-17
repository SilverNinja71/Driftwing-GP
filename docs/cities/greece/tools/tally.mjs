// Greece's share of each view (CITY.md 12.2): runs a plan the way scripts/measure.mjs does and, over
// 6 frames per view, adds each draw call's calls and triangles to its top-level object's name
// (the child of the Scene; a shadow pass, scene null, is counted under "S "), keeping the frame with
// the most calls. Greece's own share: `scenery`, `props` and every `greece-*` extra (and their "S ").
//   npm run build && node docs/cities/greece/tools/tally.mjs --plan docs/cities/greece/measure-plan.json [--dist dist] [--out tally.json]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(arg('--dist', 'dist')), plan = JSON.parse(fs.readFileSync(arg('--plan'), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const own = (k) => /^(S )?(scenery|props|greece-)/.test(k), out = [];
try {
  for (const shot of plan) {
    const ctx = await browser.newContext({ viewport: { width: shot.w ?? 1280, height: shot.h ?? 720 } });
    await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    await page.goto(`${origin}/?test&quality=${shot.quality}&maxdt=0.5&event=${shot.event}${shot.autopilot === false ? '' : '&autopilot=1'}`);
    await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 120000 });
    if (shot.hour !== undefined) await page.evaluate((h) => { window.__dw.hourOverride = h; window.__dw.bakeDue = true; }, shot.hour);
    if (shot.at === 'race') {
      await page.click('.btn-drive');
      await page.waitForFunction(() => window.__dw.mode === 'race' && window.__dw.race.state === 'racing', null, { timeout: 120000 });
      if (shot.s !== undefined) await page.evaluate(({ s, lat, speed }) => { const r = window.__dw.race, t = r.track, i = t.idx(Math.round(s / t.ds)); r.player.car.placeOnRoad(i, lat ?? 0, speed ?? 30); r.player.lastIndex = i; }, shot);
    }
    if (shot.cam) await page.evaluate((c) => { const g = window.__dw, V = g.rig.camera.position.constructor; g.freeCam = { pos: new V(...c.pos), look: new V(...c.look), fov: c.fov ?? 60 }; }, shot.cam);
    const f0 = await page.evaluate(() => window.__dw.frames);
    await page.waitForFunction((t) => window.__dw.frames >= t, f0 + Math.max(0, (shot.frames ?? 12) - 6), { timeout: 240000 });
    const best = await page.evaluate(async () => {
      const g = window.__dw, r = g.world.renderer, info = r.info.render, orig = r.renderBufferDirect.bind(r);
      let cur = {}, best = { calls: -1 };
      r.renderBufferDirect = (cam, scene, geo, mat, obj, grp) => {
        const c0 = info.calls, t0 = info.triangles; orig(cam, scene, geo, mat, obj, grp);
        let o = obj; while (o.parent && o.parent.type !== 'Scene') o = o.parent;
        const k = (scene === null ? 'S ' : '') + (o.name || o.type), e = (cur[k] ??= [0, 0]);
        e[0] += info.calls - c0; e[1] += info.triangles - t0;
      };
      for (let f = 0; f < 6; f++) {
        cur = {}; const n = g.frames; await new Promise((res) => { const w = () => (g.frames > n ? res() : requestAnimationFrame(w)); w(); });
        const calls = Object.values(cur).reduce((a, e) => a + e[0], 0);
        if (calls > best.calls) best = { calls, tris: Object.values(cur).reduce((a, e) => a + e[1], 0), groups: cur };
      }
      r.renderBufferDirect = orig; return best;
    });
    const mine = Object.entries(best.groups).filter(([k]) => own(k)).reduce((a, [, e]) => [a[0] + e[0], a[1] + e[1]], [0, 0]);
    const row = { name: shot.name, calls: best.calls, tris: best.tris, greece: { calls: mine[0], tris: mine[1] }, groups: best.groups };
    console.log(JSON.stringify({ ...row, groups: undefined })); out.push(row); await ctx.close();
  }
} finally { await browser.close(); server.close(); }
fs.writeFileSync(arg('--out', 'tally.json'), JSON.stringify(out, null, 1));
