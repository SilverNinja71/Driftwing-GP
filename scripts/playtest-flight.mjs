// The browser check for boosting and flying, on the production build in muted headless Chromium.
// Run `npm run build` first.
//
//   node scripts/playtest-flight.mjs [--strict] [--out <dir>] [--dist <dir>]
//
// It serves dist/ from this machine and refuses every request to any other origin. On the first
// career race (a fresh save's Drive event), on Medium, with the autopilot at the wheel, it fails
// (exit code 1) unless:
//   - the player boosts before 10 s of race time;
//   - the player flies (a launch) before 40 s. A route without a kicker skips this with a note;
//     with --strict it fails instead (career race 1 must have one);
//   - the first flight, steered at 0.4 from 0.2 s in to the side with more room (the road's, less
//     any rival flying beside it: two cars in the air keep their wings apart), flies that way (2 m
//     over, or as far as that room allows) and lands that way, on the road, and isn't rescued (full
//     steer would bank the wing past 60 degrees in under a second and fold it; at 0.4 that takes
//     about 6 s);
//   - the replay (pause menu) shows a rival's boost flames while it follows that rival;
//   - the kickers, the rings and the boost flames add at most 3 draw calls on Medium, the shadow
//     pass included: on the grid against the same build with all three switched off
//     (?noPlacements, a test flag), and in the race by drawing the same frame with and without
//     them;
//   - nothing errs: no page errors, console errors, pop-ups or requests to other origins.
// The career starts race 1 with a part-filled boost bar. A build that doesn't gets the bar filled
// to 0.6 on the grid here, with a note (with --strict it fails instead).
// The test pilot drifts at every chance (a keener drift than ?autopilot=1's), so the bar fills.
// Screenshots, each with the race (and the HUD's timers) held still: the first-race hint, a boost,
// a ramp launch, the steered flight, the landing, a rival flying ahead, a rival boosting ahead (if
// one does near the player), and the bar filling in a drift (a note instead where no drift fills a
// tenth of the bar: on Golden Gates the pilot hardly drifts); then, in the replay, a rival boosting
// (from behind) and a rival flying.
// Software rendering here draws about two frames a second, so the pages run with ?maxdt=0.5.

import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const strict = args.includes('--strict');
const dist = path.resolve(opt('--dist', 'dist'));
const out = path.resolve(opt('--out', 'playtest-output/flight'));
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
const report = { origin, strict, checks: {}, notes: [], shots: {}, drawCalls: {}, blocked: [], errors: [] };
const check = (name, ok, detail) => {
  report.checks[name] = { ok, detail };
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== undefined ? `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  if (!ok) failures.push(name);
};
const note = (text) => { report.notes.push(text); console.log(`note ${text}`); };

const browser = await chromium.launch({
  args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'],
});

/** A fresh page (a fresh save) with the network locked to this machine. */
async function openPage(query) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin) return route.continue();
    report.blocked.push(u.href);
    return route.abort();
  });
  const page = await context.newPage();
  // a screenshot or a click waits for a drawn frame: on a busy machine one can take over 30 s
  page.setDefaultTimeout(180000);
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() !== 'error') return;
    if (t.includes('GL Driver Message') || t.includes('ReadPixels') || t.includes('net::ERR_FAILED') || t.startsWith('Failed to load resource')) return;
    report.errors.push(`[console ${query}] ${t}`);
  });
  page.on('response', (r) => { if (r.status() >= 400) report.errors.push(`[missing ${query}] ${r.status()} ${r.url().replace(origin, '')}`); });
  page.on('pageerror', (e) => report.errors.push(`[pageerror ${query}] ${e.message}`));
  page.on('popup', () => report.errors.push(`[popup ${query}] a pop-up window opened`));
  await page.goto(`${origin}/?test&quality=medium&maxdt=0.5&autopilot=1${query ? `&${query}` : ''}`, { timeout: 180000 });
  await page.waitForFunction(() => window.__dw && window.__dw.frames >= 0, null, { timeout: 600000 });
  await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 600000 });
  return { page, context };
}

const waitFrames = async (page, n) => {
  const f0 = await page.evaluate(() => window.__dw.frames);
  await page.waitForFunction((t) => window.__dw.frames >= t, f0 + n, { timeout: 180000 });
};

/** Watch the page's races step by step (race time, not wall time), and hold the race still on
 *  the moments worth a screenshot: window.__fl.hold names the moment until the script lets go.
 *  `shots` lists the moments wanted; 'grid' holds the first step of the countdown. */
async function hook(page, shots) {
  await page.evaluate((wanted) => {
    const g = window.__dw;
    const want = new Set(wanted);
    const fl = window.__fl = { hold: null, info: {}, boostAt: null, launchAt: null, launchVia: null, launchLat: 0, steer: 0, side: 0, room: 0, far: 0, land: null, rings: 0, drift: false, driftFrom: 0, rivalBoosts: [], rivalFlights: [], was: new Map() };
    // one moment per held step: a later one waits for a later step
    const take = (name, info) => { if (fl.hold || !want.delete(name)) return; fl.hold = name; fl.info[name] = info; };
    const proto = Object.getPrototypeOf(g.race);
    const step = proto.step;
    proto.step = function (input) {
      if (this !== g.race) return step.call(this, input);
      if (this.state === 'countdown') {
        // the test pilot drifts at every chance, so a drift fills the bar early enough for its shot
        if (this.autopilot && this.autopilot.style.drift < 1) this.autopilot.style = { ...this.autopilot.style, drift: 1 };
        take('grid', { meter: this.meter });
      }
      // held still for a screenshot; the game reads this.events after every step, so a held step
      // empties them: each event goes out once (a banner sent again every step never shows)
      if (fl.hold) { this.events.length = 0; return; }
      step.call(this, input);
      const p = this.player, c = p.car, gates = this.track.gates.length;
      const ahead = (r) => r.progress - p.progress;
      const rivalInfo = (r) => ({ id: r.id, ahead: +ahead(r).toFixed(1), side: +(r.car.lat - c.lat).toFixed(1), boosting: r.car.boosting, flying: !!r.car.glideGate, bar: +r.wing.toFixed(2) });
      for (const e of this.events) {
        if (e.type === 'boostOn' && fl.boostAt === null) fl.boostAt = this.time;
        if (e.type === 'launch' && e.racer !== p.id) fl.rivalFlights.push({ id: e.racer, t: this.time, via: e.via });
        if (e.type === 'launch' && e.racer === p.id && fl.launchAt === null) {
          fl.launchAt = this.time;
          fl.launchVia = e.via;
          take('launch', { time: this.time, via: e.via, kmh: c.speed * 3.6, lat: c.lat });
        }
        if (e.type === 'land' && e.racer === p.id && !fl.land) {
          fl.land = { time: this.time, clean: e.clean, perfect: e.perfect, rescued: e.rescued, air: e.air, dist: e.dist, lat: c.lat, halfW: this.track.halfW[c.index] };
          fl.steer = 0;
          take('landing', fl.land);
        }
        if (e.type === 'ring' && e.racer === p.id) fl.rings++;
      }
      for (const r of this.racers) {
        const on = r.car.boosting, was = fl.was.get(r.id);
        if (r.ai && on && !was) {
          // the nearest car behind it (m): one close behind hides its flames from a chase camera
          const gaps = this.racers.filter((q) => q !== r && q.progress < r.progress).map((q) => r.progress - q.progress);
          fl.rivalBoosts.push({ id: r.id, t: this.time, end: null, ahead: Math.round(ahead(r)), behind: gaps.length ? Math.round(Math.min(...gaps)) : null });
        }
        if (r.ai && !on && was) { const b = fl.rivalBoosts.findLast((q) => q.id === r.id); if (b) b.end = this.time; }
        fl.was.set(r.id, on);
      }
      // 0.2 s into the first flight (a car beside it on the ramp has taken off by then too), steer
      // at 0.4 for the rest of it to the side with more room: the flight's corridor (the road, less
      // the wing's half span of 2.6 m), less any rival flying beside it (two cars in the air keep
      // their wings apart, 5.2 m, so one there stops the lean). Full steer would fold the wing:
      // the bank builds as 2.73 x steer x (1 - e^(-0.55 t)) and folds past 60 degrees
      if (fl.launchAt !== null && !fl.side && !fl.land && c.glideGate && this.time - fl.launchAt >= 0.2) {
        fl.launchLat = c.lat;
        const edge = Math.max(1.5, this.track.halfW[c.index] - 2.6);
        const room = { '-1': edge + c.lat, '1': edge - c.lat };
        for (const r of this.racers) {
          if (r === p || !r.car.glideGate || Math.abs(r.progress - p.progress) > 15) continue;
          const d = r.car.lat - c.lat, k = d > 0 ? '1' : '-1';
          room[k] = Math.min(room[k], Math.max(0, Math.abs(d) - 5.2));
        }
        fl.side = room['1'] > room['-1'] ? 1 : -1;
        fl.steer = 0.4 * fl.side;
        fl.room = room[String(fl.side)];
      }
      // the furthest the steered flight gets that way
      if (fl.side && !fl.land && c.glideGate) fl.far = Math.max(fl.far, (c.lat - fl.launchLat) * fl.side);
      if (this.state !== 'racing') return;
      if (c.boosting && fl.boostAt !== null && this.time - fl.boostAt >= 0.4) take('boost', { time: this.time, meter: this.meter, kmh: c.speed * 3.6 });
      const tip = document.querySelector('.hud-tip:not(.hidden)');
      if (this.time >= 0.6 && tip) take('hint', { time: this.time, text: tip.textContent });
      if (c.glideGate && fl.launchAt !== null && this.time - fl.launchAt >= 0.5) take('flight', { time: this.time, steer: fl.steer, ramp: c.glideGateIndex >= gates, kmh: c.speed * 3.6, lat: c.lat });
      // the bar filling: a tenth of a bar into this drift
      if (c.drifting !== fl.drift) { fl.drift = c.drifting; fl.driftFrom = this.meter; }
      if (c.drifting && !c.boosting && this.meter - fl.driftFrom >= 0.1 && this.meter <= 0.95) take('fill', { time: this.time, meter: this.meter, from: fl.driftFrom, kmh: c.speed * 3.6 });
      // a rival in the air (0.4 s up, its wings out) or boosting (0.3 s in) not far ahead; the
      // booster 2 m or more to one side, so the player's own car doesn't hide its flames
      const near = this.racers.filter((r) => r.ai && ahead(r) > 6 && ahead(r) < 70);
      const since = (list, r) => { const q = list.findLast((x) => x.id === r.id); return q ? this.time - q.t : -1; };
      const flier = near.find((r) => r.car.glideGate && since(fl.rivalFlights, r) >= 0.4);
      if (flier) take('rivalFlight', { time: this.time, rival: rivalInfo(flier) });
      const booster = near.find((r) => r.car.boosting && ahead(r) < 50 && Math.abs(r.car.lat - c.lat) >= 2 && since(fl.rivalBoosts, r) >= 0.3);
      if (booster && !c.glideGate) take('rivalBoost', { time: this.time, rival: rivalInfo(booster) });
    };
    // the HUD's timers stand still with the race, or a held tip times out before its screenshot
    // (frames are slow in a software renderer)
    const hudUpdate = g.hud.update.bind(g.hud);
    g.hud.update = (dt, ...a) => hudUpdate(fl.hold ? 0 : dt, ...a);
    // the autopilot steers the first flight as asked (fl.steer)
    const ai = Object.getPrototypeOf(g.race.autopilot ?? {});
    if (ai && ai.update && !ai.__steered) {
      const update = ai.update;
      ai.__steered = true;
      ai.update = function (...a) {
        const inp = update.apply(this, a);
        if (this === g.race.autopilot && fl.steer && this.car.glideGate) inp.steer = fl.steer;
        return inp;
      };
    }
  }, shots);
}

/** Draw calls in one frame drawn now, with and without the kickers, rings and boost flames. */
const drawCalls = (page) => page.evaluate(() => {
  const g = window.__dw, groups = [g.placementsView?.group, g.boostFx?.group].filter(Boolean);
  const calls = () => { g.post.render(0); return g.post.frameInfo.calls; };
  const all = calls();
  const shown = groups.map((o) => o.visible);
  for (const o of groups) o.visible = false;
  const without = calls();
  groups.forEach((o, k) => { o.visible = shown[k]; });
  return { all, without, extra: all - without };
});

try {
  // ---------- 1. the first career race, with placements ----------
  const { page, context } = await openPage('');
  const event = await page.evaluate(() => ({ id: window.__dw.eventId, kicker: !!window.__dw.placementsView?.kickers }));
  console.log(`     first career race: ${event.id}`);
  await hook(page, ['grid', 'hint', 'boost', 'launch', 'flight', 'landing', 'rivalFlight', 'rivalBoost', 'fill']);
  // a click waits for drawn frames: on a busy machine it can take over 30 s (see Watch replay)
  await page.click('.btn-drive', { timeout: 180000 });
  let shotNo = 0, gridCalls = null;
  const callsSeen = [];
  // the race runs to 45-75 s of race time: on a busy machine a frame can take 15 s
  const deadline = Date.now() + 45 * 60000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(() => {
      const r = window.__dw.race;
      return { hold: window.__fl.hold, time: r.state === 'countdown' ? -1 : r.time, state: r.state, finished: r.player.finished };
    });
    // the replay below starts from the pause menu, which a finished race doesn't have
    if (s.finished) throw new Error(`the player finished at ${s.time.toFixed(1)} s, before the replay step`);
    if (s.hold) {
      const name = s.hold;
      if (name === 'grid') {
        const fl = await page.evaluate(() => window.__fl.info.grid);
        if (fl.meter < 0.1) {
          if (strict) check('career race 1 starts with boost in the bar', false, { meter: fl.meter });
          else {
            note('this build starts career race 1 with an empty boost bar (the career fills it to 0.6): filled to 0.6 here');
            await page.evaluate(() => { window.__dw.race.meter = 0.6; });
          }
        } else check('career race 1 starts with boost in the bar', true, { meter: +fl.meter.toFixed(2) });
      }
      await waitFrames(page, 2);
      if (name !== 'grid') await page.screenshot({ path: path.join(out, `${++shotNo}-${name}.png`) });
      const calls = await drawCalls(page);
      callsSeen.push({ at: name, ...calls });
      if (name === 'grid') gridCalls = calls;
      report.shots[name] = await page.evaluate((n) => window.__fl.info[n], name);
      if (name !== 'grid') console.log(`     shot ${shotNo}-${name}: ${JSON.stringify(report.shots[name])}`);
      await page.evaluate(() => { window.__fl.hold = null; });
      continue;
    }
    const done = await page.evaluate(() => window.__fl.land !== null && window.__fl.boostAt !== null && window.__fl.rivalBoosts.length > 0);
    if (s.time > 75 || (done && s.time > 45)) break;
    await page.waitForTimeout(250);
  }
  if (!report.shots.fill) note('no drift filled a tenth of the boost bar before the replay step, so there is no shot of it');
  const fl = await page.evaluate(() => { const f = window.__fl; return { boostAt: f.boostAt, launchAt: f.launchAt, launchVia: f.launchVia, launchLat: f.launchLat, side: f.side, room: f.room, far: f.far, land: f.land, rings: f.rings }; });
  check('the player boosts before 10 s', fl.boostAt !== null && fl.boostAt < 10, { boostAt: fl.boostAt && +fl.boostAt.toFixed(2) });
  if (!event.kicker && !strict) note(`${event.id}'s route has no kicker yet: the flight checks are skipped`);
  else {
    check('the player flies before 40 s', fl.launchAt !== null && fl.launchAt < 40, { launchAt: fl.launchAt && +fl.launchAt.toFixed(2), via: fl.launchVia, kicker: event.kicker });
    // the flight gets 2 m that way, or to within 0.3 m of the room it had (and at least 0.5 m): a
    // car already flying out towards the edge may have under a metre left when the lean starts.
    // It lands on that side of where the lean started: over a ramp flight's last 1.5 m to the
    // corridor's edge the line takes over (physics.ts glideStep), so a car that reaches the edge
    // is turned back in, by up to about 0.8 m, before it lands
    const l = fl.land, side = fl.side, need = Math.max(0.5, Math.min(2, fl.room - 0.3));
    check('a steered flight goes that way and lands that way, on the road, unrescued', !!l && !l.rescued && fl.far >= need && (l.lat - fl.launchLat) * side > 0 && Math.abs(l.lat) <= l.halfW,
      l ? { far: +fl.far.toFixed(2), moved: +((l.lat - fl.launchLat) * side).toFixed(2), need: +need.toFixed(2), side, room: +fl.room.toFixed(2), lat: +l.lat.toFixed(2), halfW: +l.halfW.toFixed(2), clean: l.clean, perfect: l.perfect, rescued: l.rescued, air: +l.air.toFixed(2), dist: Math.round(l.dist) } : 'no landing');
  }
  // ---------- 2. the replay: rivals boosting and flying ----------
  const rivals = await page.evaluate(() => ({ boosts: window.__fl.rivalBoosts, flights: window.__fl.rivalFlights }));
  report.rivals = rivals;
  console.log(`     rivals: ${rivals.boosts.length} boosts, ${rivals.flights.length} flights by ${(await page.evaluate(() => window.__dw.race.time)).toFixed(1)} s`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__dw.mode === 'paused', null, { timeout: 600000 });
  // a click waits for drawn frames, and software rendering on a busy machine can draw fewer than
  // one a second (a click once took 22 s)
  await page.getByRole('button', { name: 'Watch replay' }).click({ timeout: 180000 });
  await page.waitForFunction(() => window.__dw.mode === 'replay', null, { timeout: 300000 });
  /** Follow rival `id` at race time t in the replay, paused there, with replay camera `cam` (the
   *  director's choice if null): the flames drawn and a screenshot. */
  const replayAt = async (name, id, t, cam = null) => {
    await page.evaluate(([who, at, mode]) => {
      const g = window.__dw;
      for (let n = 0; mode && g.director.mode !== mode && n < 8; n++) g.replayCamera();
      g.followCar(g.race.racers.findIndex((r) => r.id === who));
      g.replaySeek(at);
      g.replayPlaying = false;
    }, [id, t, cam]);
    await waitFrames(page, 3);
    await page.screenshot({ path: path.join(out, `${++shotNo}-${name}.png`) });
    const seen = await page.evaluate(() => ({ t: window.__dw.replayT, flames: window.__dw.boostFx.count, shot: window.__dw.director?.label ?? '' }));
    report.shots[name] = { id, ...seen };
    console.log(`     shot ${shotNo}-${name}: ${JSON.stringify(report.shots[name])}`);
    return seen;
  };
  // the longest of the rivals' boosts, at its middle; one with no car within 15 m behind it if any
  const ended = rivals.boosts.filter((b) => b.end !== null);
  const clear = ended.filter((b) => b.behind === null || b.behind > 15);
  const rb = (clear.length ? clear : ended).sort((a, b) => (b.end - b.t) - (a.end - a.t))[0];
  if (rb) {
    // from behind, where the flames are
    const seen = await replayAt('replay-rival-boost', rb.id, (rb.t + rb.end) / 2, 'chase');
    check("the replay shows a rival's boost flames", seen.flames > 0, { rival: rb.id, from: +rb.t.toFixed(2), to: +rb.end.toFixed(2), behind: rb.behind, flames: seen.flames });
  } else note('no rival boosted in the live part, so the replay check of their flames is skipped');
  const rf = rivals.flights[0];
  if (rf) await replayAt('replay-rival-flight', rf.id, rf.t + 0.5, 'tv');
  const most = callsSeen.reduce((a, b) => (b.extra > a.extra ? b : a), { extra: -Infinity });
  report.drawCalls.inRace = callsSeen;
  check('the kickers, rings and flames add at most 3 draw calls in the race', most.extra <= 3, { most: most.extra, at: most.at, frames: callsSeen.length });
  await context.close();

  // ---------- 3. the same race with the placements switched off ----------
  const off = await openPage('noPlacements');
  await hook(off.page, ['grid']);
  await off.page.click('.btn-drive', { timeout: 180000 });
  await off.page.waitForFunction(() => window.__fl.hold === 'grid', null, { timeout: 600000 });
  await waitFrames(off.page, 2);
  const base = await drawCalls(off.page);
  report.drawCalls.grid = { placements: gridCalls, noPlacements: base };
  check('on the grid, at most 3 draw calls over ?noPlacements', gridCalls !== null && gridCalls.all - base.all <= 3, { placements: gridCalls?.all, noPlacements: base.all });
  await off.page.evaluate(() => { window.__fl.hold = null; });
  await off.page.waitForFunction(() => window.__dw.race.state === 'racing' && window.__dw.race.time > 3, null, { timeout: 600000 });
  await off.context.close();
} catch (e) {
  check('flight playtest ran to the end', false, String(e?.message ?? e).split('\n')[0]);
} finally {
  check('no requests to other origins', report.blocked.length === 0, report.blocked.slice(0, 5));
  check('no page errors, console errors or pop-ups', report.errors.length === 0, report.errors.slice(0, 5));
  fs.writeFileSync(path.join(out, 'flight-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed: ${failures.join('; ')}` : '\nflight playtest passed');
  process.exit(failures.length ? 1 : 0);
}
