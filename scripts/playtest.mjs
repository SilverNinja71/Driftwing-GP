// Offline playtest of the production build, in muted headless Chromium. Run `npm run build` first.
//
//   node scripts/playtest.mjs [--quick] [--shots] [--out <dir>] [--dist <dir>]
//
// It serves dist/ from this machine and refuses every request to any other origin, so the game
// must start and race with no internet. It fails (exit code 1) on a page error, a console error,
// a pop-up, a request to another origin, audio before the first click, or a broken rule:
//   - the title shows a rendered frame;
//   - the sky's reflection bake, spread over frames, puts on show bit for bit what one bake in one
//     go makes, later bakes land on show too, and scene.environment stays the same texture (the
//     spare cube trades WebGLRenderer's own fields with it, as three r187 keeps them: a three
//     update must keep this passing);
//   - one click on Drive reaches racing within a budget (less the countdown), and the car drives;
//   - R puts the car back on the road and Enter restarts, each in one frame and well under 0.5 s
//     of work, and ten restarts don't grow GPU memory;
//   - going to an event on another route and back never uploads a texture again once it was
//     disposed, which nothing would ever free (skipped with --quick);
//   - pausing stops the race and blocks driving input;
//   - F opens photo mode (the race stands still), Save photo downloads a PNG at least 1920 px
//     wide, and Escape goes back to the race;
//   - Watch replay (pause menu) plays the race back while the race waits, Space pauses it, and
//     Escape returns to the pause menu with the race clock unchanged;
//   - rendering stops while the tab is hidden, and the canvas follows window resizes;
//   - the autopilot finishes a full race, the results sheet appears, and its Replay button plays
//     the race back and Escape returns to the sheet (skipped with --quick);
//   - frame rate per quality preset (skipped with --quick).
// Software rendering here draws about two frames a second, so the pages run with ?maxdt=1 (the
// game advances by real elapsed time) and frame rates only compare presets with each other.

import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const quick = args.includes('--quick');
const shots = args.includes('--shots');
// an event on another route, for each route the playtest may start on
const OTHER_ROUTE_EVENT = { 'japan-gates': 'japan-mirror-dawn', 'japan-lake': 'japan-golden-gates' };
const dist = path.resolve(opt('--dist', 'dist'));
const out = path.resolve(opt('--out', shots ? 'store' : 'playtest-output'));
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`No build in ${dist}: run npm run build first.`);
  process.exit(1);
}

// ---------- a static server for dist/ ----------
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.bin': 'application/octet-stream', '.txt': 'text/plain', '.md': 'text/markdown',
};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.join(dist, decodeURIComponent(url.pathname));
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---------- results ----------
const failures = [];
const report = { origin, quick, shots, checks: {}, fps: {}, blocked: [], errors: [] };
const check = (name, ok, detail) => {
  report.checks[name] = { ok, detail };
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== undefined ? `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  if (!ok) failures.push(name);
};

const launchOpts = {
  args: [
    '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
  ],
};
const channel = process.env.PLAYTEST_CHANNEL || (!fs.existsSync(chromium.executablePath()) ? 'chrome' : undefined);
if (channel) launchOpts.channel = channel;
const browser = await chromium.launch(launchOpts);

/** A fresh page with the network locked to this machine and audio watched. */
async function openPage(query, size = { width: 1280, height: 720 }, opts = {}) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, acceptDownloads: true });
  // record whether audio starts before the player's first click or key press
  await context.addInitScript(({ seed, shotHooks }) => {
    const w = window;
    if (seed !== undefined) {
      let s = seed >>> 0;
      Math.random = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    if (shotHooks) {
      const origRAF = w.requestAnimationFrame.bind(w);
      w.__shotFreeze = null;
      w.requestAnimationFrame = (cb) => origRAF((t) => {
        const f = w.__shotFreeze;
        if (f && w.__dw) {
          const g = w.__dw;
          g.last = f.now;
          g.clock = f.clock;
          g.worldClock = f.worldClock;
          g.hourOverride = f.hour;
          return cb(f.now);
        }
        return cb(t);
      });
    }
    w.__pt = { input: false, audioBeforeInput: false, audioContexts: 0 };
    for (const t of ['pointerdown', 'mousedown', 'keydown', 'touchstart']) addEventListener(t, () => { w.__pt.input = true; }, true);
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      const C = w[name];
      if (!C) continue;
      w[name] = class extends C {
        constructor(...a) { super(...a); w.__pt.audioContexts++; if (!w.__pt.input) w.__pt.audioBeforeInput = true; }
      };
    }
  }, { seed: opts.seed, shotHooks: !!opts.shotHooks });
  const page = await context.newPage();
  // A screenshot or a click waits for a drawn frame. On a busy machine (GitHub's runners draw with
  // software rendering) one frame can take over 30 s, Playwright's default.
  page.setDefaultTimeout(180000);
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.origin !== origin && u.protocol !== 'data:' && u.protocol !== 'blob:') {
      report.blocked.push(u.href);
    }
  });
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() !== 'error') return;
    if (t.includes('GL Driver Message') || t.includes('ReadPixels') || t.includes('net::ERR_FAILED') || t.startsWith('Failed to load resource')) return; // missing files are reported with their address below
    report.errors.push(`[console ${query}] ${t}`);
  });
  page.on('response', (r) => { if (r.status() >= 400) report.errors.push(`[missing ${query}] ${r.status()} ${r.url().replace(origin, '')}`); });
  page.on('pageerror', (e) => report.errors.push(`[pageerror ${query}] ${e.message}`));
  page.on('popup', () => report.errors.push(`[popup ${query}] a pop-up window opened`));
  const t0 = Date.now();
  await page.goto(`${origin}/?test&maxdt=1&${query}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__dw && window.__dw.frames >= 0, null, { timeout: 120000 });
  await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 120000 });
  return { page, context, bootMs: Date.now() - t0 };
}

const state = (page) => page.evaluate(() => {
  const g = window.__dw, r = g.race, c = r.player.car;
  return {
    mode: g.mode, state: r.state, time: r.time, countdown: r.countdown, frames: g.frames,
    speed: c.speed * 3.6, index: c.index, lat: c.lat, halfW: r.track?.halfW?.[c.index] ?? null,
    ghost: r.player.ghostTimer, finished: r.player.finished, position: r.player.position,
  };
});
const waitFrames = async (page, n) => {
  const f0 = await page.evaluate(() => window.__dw.frames);
  await page.waitForFunction((t) => window.__dw.frames >= t, f0 + n, { timeout: 60000 });
};
const replayState = (page) => page.evaluate(() => {
  const g = window.__dw;
  return { mode: g.mode, time: g.race.time, t: g.replayT, playing: g.replayPlaying, bar: !!document.querySelector('.replay:not(.hidden)'), shot: g.director?.label ?? '' };
});

try {
  if (shots) {
    const { runShots } = await import('./playtest/shots.mjs');
    await runShots({ openPage, waitFrames, out, check, report });
  } else {
  // ---------- 1. boot, first frame, one click to racing ----------
  const { page, bootMs } = await openPage('quality=low');
  const first = await page.evaluate(() => ({ frames: window.__dw.frames, mode: window.__dw.mode, pt: window.__pt }));
  check('title shows over a rendered scene', first.mode === 'title', { bootMs, mode: first.mode });
  await page.screenshot({ path: path.join(out, '1-title.png') });
  check('no audio before the first click', !first.pt.audioBeforeInput && first.pt.audioContexts === 0, first.pt);

  // the title's clock runs, so the sky soon spreads a periodic bake over a few frames. It gets a
  // darker sky than the cube on show, so a cube left in place can't pass: once it is complete, the
  // cube on show must hold it bit for bit as one bake in one go of the same sky makes it, and one
  // bake in one go of the true sky must land on show as well (and leave the game as it was)
  const bake = await page.evaluate(() => new Promise((resolve) => {
    const g = window.__dw, sky = g.world.sky, scene = g.world.scene, r = g.renderer, gl = r.getContext();
    const u = sky.envMaterial.uniforms;
    // colours and vectors by value; textures as they are (a copy would upload them again)
    const save = () => Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v.value?.clone && !v.value.isTexture ? v.value.clone() : v.value]));
    const load = (s) => { for (const [k, v] of Object.entries(s)) { if (u[k].value?.copy && !v?.isTexture) u[k].value.copy(v); else u[k].value = v; } };
    /** every face and mip level of the cube on show */
    const read = () => {
      const env = sky.envRT, tex = r.properties.get(env.texture).__webglTexture, fb = gl.createFramebuffer(), out = [];
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      for (let lod = 0; lod < env.texture.mipmaps.length; lod++) for (let face = 0; face < 6; face++) {
        const n = env.width >> lod, px = new Float32Array(n * n * 4);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex, lod);
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, px);
        out.push(px);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      r.resetState();
      return out;
    };
    const compare = (a, b) => {
      let max = 0, values = 0, changed = 0, lit = 0;
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < a[i].length; j++, values++) {
          const d = Math.abs(a[i][j] - b[i][j]);
          if (!(d <= max)) max = d; // NaN too
          if (d !== 0) changed++;
          if (a[i][j] > 0) lit++;
        }
      }
      return { max, values, changed, lit };
    };
    const env0 = scene.environment, step = sky.bakeStep;
    let truth = null, dark = null, frames = 0, sameEnv = true, timer = 0;
    const finish = (res) => { clearTimeout(timer); delete sky.bakeStep; resolve(res); };
    sky.bakeStep = (time) => {
      if (sky.spreadAt === 0) {
        truth = save();
        u.uEnv.value *= 0.5;
        dark = save();
        frames = 0;
      }
      step.call(sky, time);
      frames++;
      sameEnv &&= scene.environment === env0;
      if (sky.spreadAt >= 0 || !dark) return;
      const spread = read();
      load(dark);
      sky.runBake(sky.envRT, 0, Infinity);
      const whole = read();
      load(truth);
      sky.runBake(sky.envRT, 0, Infinity);
      const same = compare(whole, spread), landed = compare(read(), whole);
      finish({ frames, sameEnv, maxDiff: same.max, values: same.values, lit: same.lit, landed: landed.changed, glError: gl.getError() });
    };
    timer = setTimeout(() => finish({ timeout: true }), 60000);
  }));
  check('the spread reflection bake puts on show what one bake in one go makes', !bake.timeout && bake.frames > 1 && bake.sameEnv
    && bake.maxDiff === 0 && bake.lit > bake.values / 2 && bake.landed > bake.values / 2 && bake.glError === 0, bake);

  // the jam's 15 s from the title to racing, less the countdown: a slow first race frame fails it
  const DRIVE_BUDGET_MS = 12000;
  const countdownMs = await page.evaluate(() => window.__dw.race.countdown * 1000);
  const tClick = Date.now();
  // a click waits for drawn frames: on a busy machine it can take over 30 s
  await page.click('.btn-drive', { timeout: 180000 });
  await page.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 120000 });
  const toRacing = Date.now() - tClick;
  // the most smoke in the air at once from here on
  await page.evaluate(() => { window.__fxMax = 0; const tick = () => { window.__fxMax = Math.max(window.__fxMax, window.__dw.tyreFx.puffs); requestAnimationFrame(tick); }; tick(); });
  check('one click on Drive reaches racing, within the budget less the countdown', toRacing - countdownMs <= DRIVE_BUDGET_MS,
    { wallMs: toRacing, countdownMs: Math.round(countdownMs), budgetMs: DRIVE_BUDGET_MS, note: 'software rendering' });
  const pt = await page.evaluate(() => window.__pt);
  check('audio starts only after the click', !pt.audioBeforeInput, pt);

  const tDrive0 = await page.evaluate(() => window.__dw.race.time);
  await page.keyboard.down('KeyW');
  await page.waitForFunction((t0) => window.__dw.race.time - t0 >= 4, tDrive0, { timeout: 120000 });
  let s = await state(page);
  await page.screenshot({ path: path.join(out, '2-driving.png') });
  check('the car drives', s.speed > 40, { kmh: Math.round(s.speed), raceS: +(s.time - tDrive0).toFixed(1) });
  const fx = await page.evaluate(() => ({ markPieces: window.__dw.tyreFx.marks.mesh.geometry.drawRange.count / 6, mostPuffs: window.__fxMax }));
  check('the launch leaves skid marks and tyre smoke', fx.markPieces > 0 && fx.mostPuffs > 0, fx);

  // ---------- 2. respawn (R) ----------
  // wrap the game's respawn to see when the key reaches it and where it puts the car
  await page.evaluate(() => {
    const g = window.__dw;
    const orig = g.respawn.bind(g);
    g.respawn = () => {
      const a = performance.now();
      const before = { frame: g.frames, index: g.race.player.car.index };
      orig();
      const c = g.race.player.car;
      window.__pt.respawn = { ...before, ms: performance.now() - a, after: c.index, lat: c.lat, halfW: g.race.track.halfW[c.index], speed: c.speed };
    };
    window.__pt.pressFrame = g.frames;
  });
  await page.keyboard.press('KeyR');
  await waitFrames(page, 2);
  const rs = await page.evaluate(() => ({ ...window.__pt.respawn, pressFrame: window.__pt.pressFrame }));
  const rsOk = rs.frame !== undefined && rs.frame - rs.pressFrame <= 1 && Math.abs(rs.lat) < rs.halfW && rs.after <= rs.index;
  check('R respawns on the road in one frame', rsOk, rs.frame === undefined ? 'R never reached respawn' : { framesAfterKey: rs.frame - rs.pressFrame, lat: +rs.lat.toFixed(2), halfW: +rs.halfW.toFixed(2), index: [rs.index, rs.after], kmh: Math.round(rs.speed * 3.6) });
  check('respawn work under 0.5 s', rs.ms < 500, rs.ms === undefined ? 'not measured' : `${rs.ms.toFixed(1)} ms`);
  await page.keyboard.up('KeyW');

  // ---------- 3. restart (Enter) and leaks ----------
  // the page advances up to a second of game time per frame here, so the countdown may be
  // over by the time we look: record the race the moment restart() hands it over instead
  await page.evaluate(() => {
    const g = window.__dw;
    const orig = g.restart.bind(g);
    g.restart = () => {
      const before = g.frames;
      orig();
      window.__pt.restart = { frame: before, state: g.race.state, time: g.race.time, countdown: g.race.countdown };
    };
    window.__pt.pressFrame = g.frames;
  });
  await page.keyboard.press('Enter');
  await waitFrames(page, 2);
  const rst = await page.evaluate(() => ({ ...window.__pt.restart, pressFrame: window.__pt.pressFrame }));
  check('Enter restarts at once', rst.frame !== undefined && rst.frame - rst.pressFrame <= 1 && rst.state === 'countdown' && rst.time === 0,
    rst.frame === undefined ? 'Enter never reached restart' : { framesAfterKey: rst.frame - rst.pressFrame, state: rst.state, time: rst.time, countdown: rst.countdown });
  const leak = await page.evaluate(() => {
    const g = window.__dw;
    const mem = () => ({ ...g.renderer.info.memory });
    const m0 = mem();
    const times = [];
    for (let k = 0; k < 10; k++) { const a = performance.now(); g.restart(); times.push(performance.now() - a); }
    g.renderer.render(g.world.scene, g.rig.camera);
    return { m0, m1: mem(), worstMs: Math.max(...times), meanMs: times.reduce((a, b) => a + b, 0) / times.length };
  });
  check('restart work under 0.5 s', leak.worstMs < 500, `worst ${leak.worstMs.toFixed(1)} ms, mean ${leak.meanMs.toFixed(1)} ms`);
  check('ten restarts leak no GPU memory', leak.m1.geometries <= leak.m0.geometries && leak.m1.textures <= leak.m0.textures, leak);

  // ---------- 3b. another route and back ----------
  // every texture disposed meanwhile (the old worlds', the cars that left) must stay off the GPU:
  // one drawn again after its dispose() is uploaded anew, and nothing frees it a second time
  if (!quick) {
    const swap = await page.evaluate((other) => {
      const g = window.__dw;
      const to = other[g.routeId];
      if (!to) return null;
      // EventDispatcher.prototype, from any three object
      let proto = g.world.scene;
      while (proto && !Object.prototype.hasOwnProperty.call(proto, 'dispatchEvent')) proto = Object.getPrototypeOf(proto);
      const gone = new Set();
      const dispatch = proto.dispatchEvent;
      proto.dispatchEvent = function (ev) { if (ev.type === 'dispose' && this.isTexture) gone.add(this); return dispatch.call(this, ev); };
      window.__swap = { gone, proto, dispatch, from: g.eventId };
      g.prepareRace(to);
      return { from: window.__swap.from, to };
    }, OTHER_ROUTE_EVENT);
    if (swap) {
      await waitFrames(page, 4);
      await page.evaluate(() => window.__dw.prepareRace(window.__swap.from));
      await waitFrames(page, 4);
      const back = await page.evaluate(() => {
        const g = window.__dw, w = window.__swap;
        w.proto.dispatchEvent = w.dispatch;
        const again = [...w.gone].filter((t) => g.renderer.properties.get(t).__webglInit === true);
        const res = { disposed: w.gone.size, uploadedAgain: again.length, sizes: again.slice(0, 5).map((t) => `${t.image?.width}x${t.image?.height}`), route: g.routeId };
        window.__swap = null;
        g.restart();
        return res;
      });
      check('another route and back uploads no disposed texture again', back.disposed > 0 && back.uploadedAgain === 0, { ...swap, ...back });
    } else check('another route and back uploads no disposed texture again', false, 'no event on another route for this one');
  }

  // ---------- 4. pause blocks input ----------
  await page.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 120000 });
  await page.keyboard.press('Escape');
  await waitFrames(page, 1);
  const p0 = await state(page);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2500);
  const p1 = await state(page);
  await page.keyboard.up('KeyW');
  const pauseVisible = await page.evaluate(() => !!document.querySelector('.sheet.pause') && !document.querySelector('.sheet.pause').closest('.overlay').classList.contains('hidden'));
  await page.screenshot({ path: path.join(out, '3-paused.png') });
  check('pause stops the race and blocks input', p0.mode === 'paused' && pauseVisible && p1.time === p0.time && p1.speed <= p0.speed + 0.01, { mode: p0.mode, menu: pauseVisible, time: [p0.time, p1.time], kmh: [p0.speed.toFixed(1), p1.speed.toFixed(1)] });
  await page.keyboard.press('Escape');
  await waitFrames(page, 1);
  s = await state(page);
  check('Escape resumes', s.mode === 'race', s.mode);

  // ---------- 4b. photo mode ----------
  await page.keyboard.press('KeyF');
  await waitFrames(page, 2);
  const photoState = () => page.evaluate(() => {
    const g = window.__dw;
    return { mode: g.mode, time: g.race.time, panel: !!document.querySelector('.photo:not(.hidden)'), yaw: g.photo.cam.yaw, dist: g.photo.cam.dist, dof: g.post.depthOfField };
  });
  const ph0 = await photoState();
  await page.mouse.move(400, 360);
  await page.mouse.down();
  await page.mouse.move(560, 340, { steps: 4 });
  await page.mouse.up();
  await page.mouse.wheel(0, -240);
  await waitFrames(page, 3);
  const ph1 = await photoState();
  await page.screenshot({ path: path.join(out, '3b-photo.png') });
  check('F opens photo mode; the race stands still and the camera moves', ph0.mode === 'photo' && ph0.panel && ph1.time === ph0.time && ph1.yaw !== ph0.yaw && ph1.dist < ph0.dist,
    { mode: ph0.mode, panel: ph0.panel, time: [ph0.time, ph1.time], yaw: [ph0.yaw.toFixed(2), ph1.yaw.toFixed(2)], dist: [ph0.dist.toFixed(1), ph1.dist.toFixed(1)] });
  const download = page.waitForEvent('download', { timeout: 180000 });
  // (a click waits for drawn frames, and photo mode draws heavy ones: on a busy machine over 30 s)
  await page.click('.btn-save', { timeout: 180000 });
  const saved = await download;
  const photoFile = path.join(out, 'photo.png');
  await saved.saveAs(photoFile);
  const png = fs.readFileSync(photoFile);
  const pw = png.readUInt32BE(16), ph = png.readUInt32BE(20);
  check('Save photo downloads a PNG at least 1920 px wide', png.subarray(1, 4).toString() === 'PNG' && pw >= 1920, { name: saved.suggestedFilename(), size: `${pw}×${ph}`, kB: Math.round(png.length / 1024) });
  await page.keyboard.press('Escape');
  await waitFrames(page, 2);
  const ph2 = await photoState();
  await waitFrames(page, 3);
  const ph3 = await photoState();
  check('Escape leaves photo mode and the race goes on', ph2.mode === 'race' && !ph2.panel && !ph2.dof && ph3.time > ph2.time, { mode: ph2.mode, panel: ph2.panel, time: [ph2.time, ph3.time] });

  // ---------- 4c. instant replay from the pause menu ----------
  await page.keyboard.press('Escape');
  await waitFrames(page, 1);
  await page.getByRole('button', { name: 'Watch replay' }).click();
  await waitFrames(page, 2);
  const r0 = await replayState(page);
  await waitFrames(page, 3);
  const r1 = await replayState(page);
  await page.screenshot({ path: path.join(out, '3c-replay.png') });
  check('Watch replay plays the race back while the race waits', r0.mode === 'replay' && r0.bar && r1.t > r0.t && r1.time === r0.time,
    { mode: r0.mode, bar: r0.bar, shot: r1.shot, replayT: [+r0.t.toFixed(2), +r1.t.toFixed(2)], raceT: [r0.time, r1.time] });
  // back to the grid and playing: the short tape plays out in a few software-rendered frames, and
  // at the end Space starts it again instead of pausing
  await page.evaluate(() => { const g = window.__dw; g.replaySeek(g.replayStart); g.replayPlaying = true; });
  await page.keyboard.press('Space');
  await waitFrames(page, 2);
  const r2 = await replayState(page);
  await waitFrames(page, 2);
  const r3 = await replayState(page);
  check('Space pauses the replay', !r2.playing && r3.t === r2.t, { playing: r2.playing, replayT: [r2.t, r3.t] });
  await page.keyboard.press('Escape');
  await waitFrames(page, 2);
  const r4 = await replayState(page);
  check('Escape leaves the replay for the pause menu; the race clock is unchanged', r4.mode === 'paused' && !r4.bar && r4.time === r0.time, { mode: r4.mode, bar: r4.bar, raceT: [r0.time, r4.time] });
  await page.keyboard.press('Escape');
  await waitFrames(page, 1);

  // ---------- 5. hidden tab, resize ----------
  const hidden = await page.evaluate(async () => {
    const g = window.__dw;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((r) => setTimeout(r, 300));
    const f0 = g.frames;
    await new Promise((r) => setTimeout(r, 2500));
    const f1 = g.frames;
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return { f0, f1 };
  });
  check('rendering stops while the tab is hidden', hidden.f1 === hidden.f0, hidden);
  for (const size of [{ width: 1600, height: 900 }, { width: 1024, height: 640 }]) {
    await page.setViewportSize(size);
    await waitFrames(page, 2);
    const c = await page.evaluate(() => { const cv = document.querySelector('canvas'); const r = cv.getBoundingClientRect(); return { css: [Math.round(r.width), Math.round(r.height)], px: [cv.width, cv.height], aspect: window.__dw.rig.camera.aspect }; });
    const ok = c.css[0] === size.width && c.css[1] === size.height && Math.abs(c.px[0] / c.px[1] - size.width / size.height) < 0.02 && Math.abs(c.aspect - size.width / size.height) < 0.01;
    check(`canvas follows a resize to ${size.width}×${size.height}`, ok, c);
  }
  await page.context().close();

  // ---------- 6. the autopilot finishes a race ----------
  if (!quick) {
    const { page: ap } = await openPage('quality=low&autopilot=1');
    await ap.click('.btn-drive', { timeout: 180000 });
    const t0 = Date.now();
    let last = null;
    while (Date.now() - t0 < 12 * 60 * 1000) {
      await ap.waitForTimeout(5000);
      last = await state(ap);
      if (last.mode === 'results' || last.finished) break;
    }
    await ap.waitForTimeout(3000);
    const sheet = await ap.evaluate(() => [...document.querySelectorAll('.overlay')].some((o) => !o.classList.contains('hidden') && o.querySelector('.medals')));
    await ap.screenshot({ path: path.join(out, '4-results.png') });
    const fin = await ap.evaluate(() => { const r = window.__dw.race; return { timeS: +(r.player.finishMs / 1000).toFixed(2), position: r.player.position }; });
    check('the autopilot finishes a race', !!last?.finished, { wallS: Math.round((Date.now() - t0) / 1000), ...fin });
    check('the results sheet appears', sheet);
    if (sheet) {
      await ap.getByRole('button', { name: 'Replay', exact: true }).click();
      await waitFrames(ap, 2);
      const a0 = await replayState(ap);
      await waitFrames(ap, 3);
      const a1 = await replayState(ap);
      await ap.screenshot({ path: path.join(out, '4b-replay.png') });
      await ap.keyboard.press('Escape');
      await waitFrames(ap, 2);
      const a2 = await replayState(ap);
      const back = await ap.evaluate(() => [...document.querySelectorAll('.overlay')].some((o) => !o.classList.contains('hidden') && o.querySelector('.medals')));
      // from the grid (t < 0 at first; software rendering takes a few seconds a frame)
      check('the results Replay plays from the grid, and Escape returns to the results', a0.mode === 'replay' && a0.t < 10 && a1.t > a0.t && a2.mode === 'results' && back,
        { mode: [a0.mode, a2.mode], shot: a1.shot, replayT: [+a0.t.toFixed(2), +a1.t.toFixed(2)], sheet: back });
    }
    await ap.context().close();
  }

  // ---------- 7. frame rate per preset ----------
  if (!quick) {
    for (const q of ['low', 'medium', 'high', 'ultra']) {
      const { page: fp, bootMs: b } = await openPage(`quality=${q}`);
      await fp.waitForTimeout(1500);
      const f0 = await fp.evaluate(() => window.__dw.frames);
      await fp.waitForTimeout(6000);
      const f1 = await fp.evaluate(() => window.__dw.frames);
      const info = await fp.evaluate(() => ({ ...window.__dw.post.frameInfo }));
      report.fps[q] = { fps: +((f1 - f0) / 6).toFixed(2), bootMs: b, ...info };
      console.log(`     ${q}: ${report.fps[q].fps} fps in software, ${info.calls} draw calls, ${info.triangles} triangles, booted in ${b} ms`);
      await fp.context().close();
    }
  }
  }
} catch (e) {
  check('playtest ran to the end', false, String(e?.message ?? e).split('\n')[0]);
} finally {
  check('no requests to other origins', report.blocked.length === 0, report.blocked.slice(0, 5));
  check('no page errors, console errors or pop-ups', report.errors.length === 0, report.errors.slice(0, 5));
  const reportDir = shots ? path.resolve('playtest-output') : out;
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(reportDir, shots ? 'shots-report.json' : 'playtest-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed: ${failures.join('; ')}` : '\nplaytest passed');
  process.exit(failures.length ? 1 : 0);
}
