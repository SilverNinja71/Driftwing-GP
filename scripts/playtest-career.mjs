// The career and the modes, played in the production build in muted headless Chromium. Run
// `npm run build` first.
//
//   node scripts/playtest-career.mjs [--quick] [--out <dir>] [--dist <dir>]
//
// It serves dist/ from this machine and refuses every request to any other origin. It fails (exit
// code 1) on a page error, a console error, a pop-up, a request to another origin, or a broken rule:
//   - a fresh save: the Career page shows the first event open and the rest locked (a later
//     championship too, once the tour has one), and Drive starts career event 0;
//   - the crowd's green-light cheer is built in the page, with Web Audio running;
//   - race 1 lost (the autopilot held back, with two losses already on the record): a podium all
//     the same, "Try again" in place of "Next event" (and no Restart), the perfect run offered, and
//     where to ease the rivals off;
//   - the perfect run: its overlay counts up, Escape cancels it back to the results, it plays as
//     "Perfect run" and wins, Escape skips it, and after its end it returns by itself;
//   - race 1 won: "Next event", a car won, and the next event open on the Career page (in the same
//     championship or the next one, as the career runs);
//   - the Garage shows six bars on Cars, and paint and decals on Livery (a decal saves);
//   - Settings → Driving: both steering sliders save and survive a reload;
//   - career race 4, held back and at full pace: placings and finishing gaps against race 1's
//     (skipped with --quick);
//   - the Time Trial page starts the first route's time trial in the starter car with no ghost,
//     and after one run the next has its ghost.
// Event ids come from the source (careerRaces(), timeTrials()), so no route is named here. Races
// run at real speed (software rendering draws about one frame a second; ?maxdt=1), so a full run
// takes about a quarter of an hour; it shares the CPU badly with other browsers.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const quick = args.includes('--quick');
const dist = path.resolve(opt('--dist', path.join(root, 'dist')));
const out = path.resolve(opt('--out', path.join(root, 'playtest-output', 'career')));
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`No build in ${dist}: run npm run build first.`);
  process.exit(1);
}

// ---------- the events, from the source ----------
const ids = JSON.parse(execFileSync('npx', ['tsx', '-e', `
Promise.all([import('./src/game/careerRules.ts'), import('./src/game/timeTrial.ts'), import('./src/game/gameplay.ts'), import('./src/car/carDefs.ts')]).then(([c, t, g, d]) => {
  t.registerTimeTrials();
  console.log(JSON.stringify({
    first: c.careerEvents()[0].id, races: c.careerRaces().map((e) => e.id), events: c.careerEvents().map((e) => e.id),
    names: c.careerEvents().map((e) => e.name),
    cars: c.unlockPlan().map((u) => u.car), carNames: c.unlockPlan().map((u) => d.CAR_BY_ID[u.car].name), demoAfter: c.DEMO_AFTER, trial: t.timeTrials()[0].id, starter: g.STARTER_CAR,
  }));
});`], { cwd: root, encoding: 'utf8' }).trim().split('\n').pop());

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
const report = { origin, quick, ids, checks: {}, runs: [], blocked: [], errors: [] };
const check = (name, ok, detail) => {
  report.checks[name] = { ok, detail };
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== undefined ? `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  if (!ok) failures.push(name);
};

const browser = await chromium.launch({
  args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'],
});

/** A fresh save in its own context, the network locked to this machine. */
async function openPage(query) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin) return route.continue();
    report.blocked.push(u.href);
    return route.abort();
  });
  const page = await context.newPage();
  // a software renderer next to other browsers can take many seconds a frame (on a busy machine
  // over 20 s), and a click waits for the page to take it
  page.setDefaultTimeout(15 * 60 * 1000);
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() !== 'error') return;
    if (t.includes('GL Driver Message') || t.includes('ReadPixels') || t.includes('net::ERR_FAILED') || t.startsWith('Failed to load resource')) return;
    report.errors.push(`[console ${query}] ${t}`);
  });
  page.on('response', (r) => { if (r.status() >= 400) report.errors.push(`[missing ${query}] ${r.status()} ${r.url().replace(origin, '')}`); });
  page.on('pageerror', (e) => report.errors.push(`[pageerror ${query}] ${e.message}`));
  page.on('popup', () => report.errors.push(`[popup ${query}] a pop-up window opened`));
  await page.goto(`${origin}/?test&quality=medium&maxdt=1&autopilot=1&demobudget=60&${query}`);
  await ready(page);
  return { page, context };
}

const ready = async (page) => {
  await page.waitForFunction(() => window.__dw && window.__dw.frames >= 0, null, { timeout: 600000 });
  await page.waitForSelector('.btn-drive', { state: 'visible', timeout: 600000 });
};
const shot = (page, name) => page.screenshot({ path: path.join(out, name) });
const waitFrames = async (page, n) => {
  const f0 = await page.evaluate(() => window.__dw.frames);
  await page.waitForFunction((t) => window.__dw.frames >= t, f0 + n, { timeout: 600000, polling: 250 });
};
const button = (page, scope, name) => page.locator(`${scope} button`, { hasText: new RegExp(`^${name}$`) }).first();
const menu = (page, name) => button(page, '.title-menu', name).click();
const back = (page) => page.locator('.page:not(.hidden) .btn-back').click();
/** The Career page as shown: its championship tabs and the open one's events. */
const careerPage = () => ({
  tabs: [...document.querySelectorAll('.page.career .tabs .tab')].map((t) => ({ locked: t.classList.contains('locked'), title: t.title })),
  rows: [...document.querySelectorAll('.page.career .event-row')].map((r) => ({ name: r.querySelector('.event-name').textContent, locked: r.classList.contains('locked'), on: r.classList.contains('on'), meta: r.querySelector('.event-meta').textContent })),
  lock: document.querySelector('.page.career .champ-lock')?.textContent ?? '',
});
const resultsUp = () => window.__dw.mode === 'results' && !document.querySelector('.overlay.results').classList.contains('hidden');
/** the held-back autopilot's share of its pace (set on the race being raced) */
const holdBack = (page, pace) => page.evaluate((k) => { window.__dw.race.autopilot.pace = k; }, pace);

/** Race to the results, wait for the field to finish, and record the finishing order. */
async function raceToResults(page, label) {
  const t0 = Date.now();
  // a race at real speed: on a busy machine a frame can take 15 s
  await page.waitForFunction(resultsUp, null, { timeout: 45 * 60 * 1000, polling: 1000 });
  try {
    await page.waitForFunction(() => window.__dw.race.racers.every((r) => r.finished), null, { timeout: 600000, polling: 1000 });
  } catch { /* a rival still out: its gap stays unknown */ }
  await waitFrames(page, 2);
  const run = await page.evaluate(() => {
    const g = window.__dw, r = g.race;
    const rows = [...r.racers].sort((a, b) => a.position - b.position).map((o) => ({ name: o.name, me: o === r.player, ms: o.finished ? o.finishMs : null }));
    const done = rows.filter((x) => x.ms !== null).map((x) => x.ms);
    const me = rows.find((x) => x.me), winner = rows[0], rivals = rows.filter((x) => !x.me && x.ms !== null).map((x) => x.ms);
    return {
      eventId: g.eventId, careerIndex: r.careerIndex, position: r.player.position, pace: r.autopilot?.pace ?? null,
      youS: me.ms / 1000, gapS: !rivals.length ? 0 : me.ms === winner.ms ? -(Math.min(...rivals) - me.ms) / 1000 : (me.ms - winner.ms) / 1000,
      spreadS: (Math.max(...done) - Math.min(...done)) / 1000, finished: done.length, field: rows.length,
      order: rows.map((x) => `${x.me ? 'YOU' : x.name}${x.ms === null ? ' (out)' : ` ${(x.ms / 1000).toFixed(1)}`}`),
      title: document.querySelector('.overlay.results h1')?.textContent ?? '',
      note: document.querySelector('.overlay.results .champion')?.textContent ?? '',
      primary: document.querySelector('.overlay.results .actions .btn.primary')?.textContent ?? '',
      restart: [...document.querySelectorAll('.overlay.results .actions .btn')].some((b) => b.textContent === 'Restart'),
      need: document.querySelector('.overlay.results .need:not(.hidden)')?.textContent ?? '',
      demo: !!document.querySelector('.overlay.results .demo-offer:not(.hidden) .btn-demo'),
    };
  });
  report.runs.push({ label, wallS: Math.round((Date.now() - t0) / 1000), ...run });
  console.log(`     ${label}: P${run.position} of ${run.field}, ${run.youS.toFixed(1)} s, ${run.gapS >= 0 ? '+' : ''}${run.gapS.toFixed(1)} s to the winner (negative: ahead of second), field spread ${run.spreadS.toFixed(1)} s`);
  return run;
}

try {
  // ---------- 1. a fresh save: the Career page, then Drive ----------
  const { page, context } = await openPage('');
  await menu(page, 'Career');
  await page.waitForSelector('.page.career:not(.hidden)');
  await waitFrames(page, 1);
  const before = await page.evaluate(careerPage);
  // the next championship, once the tour has more than one: every event locked, each saying which
  // win opens it
  let next = null;
  if (before.tabs.length > 1) {
    await page.locator('.page.career .tabs .tab').nth(1).click();
    await waitFrames(page, 1);
    next = await page.evaluate(careerPage);
  }
  await shot(page, '01-career-locked.png');
  check('fresh save: only the first career event is open; every other event (and championship) is locked, saying which win opens it',
    before.rows.length === 1 + before.rows.filter((r) => r.locked).length && !before.rows[0].locked && before.rows[0].on
    && before.rows.slice(1).every((r) => /^Win .+ to unlock$/.test(r.meta))
    && !before.tabs[0].locked && before.tabs.slice(1).every((t) => t.locked && /^Win .+ to unlock$/.test(t.title))
    && (!next || (next.rows.every((r) => r.locked) && /^Win .+ to unlock$/.test(next.rows[0].meta) && !!next.lock)),
    { first: before.rows[0], rest: before.rows.slice(1, 3), tabs: before.tabs.map((t) => t.locked), next: next ? next.rows.slice(0, 2) : 'one championship so far', lock: next?.lock });
  await back(page);

  // two losses on the record already: this race's loss is the third
  await page.evaluate(([id, n]) => {
    const p = window.__dw.save.data.progress;
    p.events[id] = { ...(p.events[id] ?? { medal: 0, bestMs: Infinity, bestScore: 0, position: 0, plays: 0 }), losses: n };
    window.__dw.save.save();
  }, [ids.first, ids.demoAfter - 1]);
  // the crowd's cheers as they're made
  await page.evaluate(() => {
    const g = window.__dw, c = g.crowd, orig = c.cheer.bind(c);
    window.__cheers = [];
    c.cheer = (spec) => {
      orig(spec);
      const last = c.cheers[c.cheers.length - 1];
      window.__cheers.push({ kind: spec.kind, racer: spec.racer, ready: g.audio.ready, last: last ? { kind: last.kind, level: +last.level.toFixed(2), out: !!last.out, sources: last.sources.length } : null });
    };
  });
  await holdBack(page, 0.72);
  await page.click('.btn-drive');
  const started = await page.evaluate(() => ({ eventId: window.__dw.eventId, careerIndex: window.__dw.race.careerIndex, mode: window.__dw.mode }));
  check('Drive starts career event 0', started.eventId === ids.first && started.careerIndex === 0 && started.mode === 'race', started);
  await page.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 600000, polling: 250 });
  await page.waitForFunction(() => window.__cheers.length > 0, null, { timeout: 30000, polling: 250 }).catch(() => {});
  const cheers = await page.evaluate(() => window.__cheers);
  const start = cheers.find((c) => c.kind === 'start');
  check('the crowd cheers the green light, built in the page with Web Audio running',
    !!start && start.ready && start.last?.kind === 'start' && start.last.out && start.last.sources > 2, start ?? cheers);

  // ---------- 2. race 1 lost, held back: a podium, no Next event, the perfect run offered ----------
  const lost = await raceToResults(page, 'race 1, held back to 72 %');
  await shot(page, '02-race1-lost-podium.png');
  const losses = await page.evaluate((id) => window.__dw.save.data.progress.events[id].losses, ids.first);
  check('race 1 held back still ends on the podium, but not first', lost.position >= 2 && lost.position <= 3, { position: lost.position, gapS: lost.gapS });
  check('a loss: "Try again" instead of "Next event", and no separate Restart', lost.primary === 'Try again' && !lost.restart, { primary: lost.primary, restart: lost.restart });
  check('the third loss says where to ease the rivals off', /Settings → Driving → Rivals: Relaxed/.test(lost.need), lost.need);
  check(`the ${ids.demoAfter}rd loss offers the perfect run`, losses === ids.demoAfter && lost.demo, { losses, offered: lost.demo });
  const fin = (await page.evaluate(() => window.__cheers)).filter((c) => c.racer === 'player' && (c.kind === 'finish' || c.kind === 'win'));
  check('the crowd cheers the finish (not as a win)', fin.length > 0 && fin.every((c) => c.kind === 'finish'), fin);

  // ---------- 3. the perfect run ----------
  const demoBtn = page.locator('.overlay.results .btn-demo');
  // At the page's demobudget the run can be worked out, and playing, before a click, a wait for its
  // overlay and two frames have come back at a software renderer's frame rate (it was: the read
  // found mode 'replay' and no overlay). So the overlay is opened from the page and watched there,
  // frame by frame, from 0 % until it has counted up. Every mode the game is in from then on is
  // noted, so a run that finished before Escape came (and was skipped, not cancelled) fails.
  const prep = await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const read = () => ({
      text: document.querySelector('.demo-prep-title')?.textContent ?? null,
      results: !document.querySelector('.overlay.results').classList.contains('hidden'), mode: window.__dw.mode,
    });
    window.__modes = [];
    window.__noteModes = true;
    const note = () => {
      if (!window.__noteModes) return;
      if (window.__modes[window.__modes.length - 1] !== window.__dw.mode) window.__modes.push(window.__dw.mode);
      requestAnimationFrame(note);
    };
    note();
    document.querySelector('.overlay.results .btn-demo').click();
    const first = read();
    let now = first;
    for (let k = 0; k < 30 && now.text === first.text && now.mode === 'results'; k++) { await frame(); now = read(); }
    return { first: first.text, ...now };
  });
  await shot(page, '03-perfect-run-preparing.png');
  await page.keyboard.press('Escape');
  await waitFrames(page, 2);
  const cancelled = await page.evaluate(() => {
    window.__noteModes = false;
    return { overlay: !!document.querySelector('.demo-prep'), results: !document.querySelector('.overlay.results').classList.contains('hidden'), mode: window.__dw.mode, modes: window.__modes };
  });
  const pct = (t) => Number(/^Preparing the perfect run… (\d+) %$/.exec(t ?? '')?.[1] ?? NaN);
  check('the perfect run: its overlay counts up, and Escape cancels it back to the results',
    pct(prep.first) === 0 && pct(prep.text) > 0 && prep.mode === 'results' && !prep.results
    && !cancelled.overlay && cancelled.results && cancelled.mode === 'results' && !cancelled.modes.includes('replay'), { prep, cancelled });

  await demoBtn.click();
  const t0 = Date.now();
  await page.waitForFunction(() => window.__dw.mode === 'replay', null, { timeout: 30 * 60 * 1000, polling: 250 });
  const prepS = (Date.now() - t0) / 1000;
  await waitFrames(page, 3);
  const playing = await page.evaluate(() => {
    const g = window.__dw, r = g.race;
    return { tag: document.querySelector('.replay-live')?.textContent, name: r.player.name, position: r.player.position, finished: r.player.finished, end: r.tape?.end, t: g.replayT, event: document.querySelector('.replay-event')?.textContent ?? '' };
  });
  await shot(page, '04-perfect-run.png');
  check('the perfect run plays as "Perfect run", says how to skip it, and wins',
    playing.tag === 'Perfect run' && playing.name === 'Perfect run' && /Esc to skip$/.test(playing.event) && playing.finished && playing.position === 1, { ...playing, prepWallS: +prepS.toFixed(1) });
  await page.keyboard.press('Escape');
  await waitFrames(page, 2);
  const skipped = await page.evaluate(() => ({ mode: window.__dw.mode, name: window.__dw.race.player.name, results: !document.querySelector('.overlay.results').classList.contains('hidden') }));
  check('Escape skips the perfect run back to your results', skipped.mode === 'results' && skipped.results && skipped.name !== 'Perfect run', skipped);
  await demoBtn.click();
  await page.waitForFunction(() => window.__dw.mode === 'replay', null, { timeout: 30 * 60 * 1000, polling: 250 });
  await page.evaluate(() => { const g = window.__dw; g.replaySeek(g.race.tape.end - 0.5); });
  await page.waitForFunction(resultsUp, null, { timeout: 300000, polling: 250 }).catch(() => {});
  const ended = await page.evaluate(() => ({ mode: window.__dw.mode, name: window.__dw.race.player.name }));
  check('after its end the perfect run returns to the results by itself', ended.mode === 'results' && ended.name !== 'Perfect run', ended);

  // ---------- 4. race 1 won ----------
  await page.locator('.overlay.results .actions .btn.primary').click();
  await page.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 600000, polling: 250 });
  const won = await raceToResults(page, 'race 1, full pace');
  await shot(page, '05-race1-won.png');
  const owned = await page.evaluate(() => window.__dw.save.data.progress.ownedCars);
  check('race 1 won: "Next event", and a car won', won.position === 1 && won.primary === 'Next event' && owned.includes(ids.cars[0]) && /New car/.test(won.note), { position: won.position, primary: won.primary, note: won.note, owned });
  check('the crowd cheers the win', (await page.evaluate(() => window.__cheers)).some((c) => c.racer === 'player' && c.kind === 'win'));
  await button(page, '.overlay.results .actions', 'Title').click();
  await page.waitForSelector('.btn-drive', { state: 'visible' });
  await menu(page, 'Career');
  await page.waitForSelector('.page.career:not(.hidden)');
  await waitFrames(page, 1);
  const after = await page.evaluate(careerPage);
  await shot(page, '06-career-unlocked.png');
  // the next event: in race 1's championship or the next one, as the career runs
  const at = after.rows.findIndex((r) => r.name === ids.names[1]);
  const nextRow = after.rows[at], following = after.rows[at + 1];
  // race 1: on this page, or on the first championship's
  let firstRow = after.rows.find((r) => r.name === ids.names[0]);
  if (!firstRow) {
    await page.locator('.page.career .tabs .tab').nth(0).click();
    await waitFrames(page, 1);
    firstRow = (await page.evaluate(careerPage)).rows.find((r) => r.name === ids.names[0]);
  }
  check('the Career page opens on the next event, now open; the one after it still locked; race 1 shows as won',
    !!nextRow && !nextRow.locked && nextRow.on && (!following || following.locked) && /^Won · /.test(firstRow?.meta ?? ''),
    { next: nextRow ?? ids.names[1], after: following ?? null, first: firstRow ?? ids.names[0] });
  await back(page);

  // ---------- 5. the Garage ----------
  await menu(page, 'Garage');
  await page.waitForSelector('.page.garage:not(.hidden)');
  await waitFrames(page, 1);
  const starter = await page.evaluate(() => ({
    pros: document.querySelectorAll('.page.garage .car-traits .pro').length, cons: document.querySelectorAll('.page.garage .car-traits .con').length,
  }));
  // the car just won: its trade-offs
  await page.locator('.page.garage .car-row', { hasText: ids.carNames[0] }).first().click();
  await waitFrames(page, 2);
  const garage = await page.evaluate(() => {
    // in the window as first shown, nothing scrolled
    const seen = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; };
    const bars = [...document.querySelectorAll('.page.garage .stats-box .stat-bar')];
    return {
      picked: document.querySelector('.page.garage .car-row.on .car-name')?.textContent ?? '',
      bars: bars.map((b) => b.querySelector('span')?.textContent),
      pros: document.querySelectorAll('.page.garage .car-traits .pro').length, cons: document.querySelectorAll('.page.garage .car-traits .con').length,
      states: [...document.querySelectorAll('.page.garage .car-row .car-state')].map((s) => s.textContent),
      inView: { traits: seen(document.querySelector('.page.garage .car-traits')), bars: bars.length > 0 && bars.every(seen) },
    };
  });
  await shot(page, '07-garage-cars.png');
  check('Garage, Cars: six bars; the starter is balanced, the won car has strengths and weaknesses, all in view without scrolling; only owned cars unlocked',
    garage.picked === ids.carNames[0] && garage.bars.length === 6 && starter.pros > 0 && starter.cons === 0 && garage.pros > 0 && garage.cons > 0
    && garage.inView.traits && garage.inView.bars && garage.states.filter((s) => s !== 'Locked').length === owned.length, { starter, ...garage });
  await button(page, '.page.garage .tabs', 'Livery').click();
  await waitFrames(page, 1);
  const livery = await page.evaluate(() => ({
    swatches: [...document.querySelectorAll('.page.garage .swatches')].map((r) => r.getAttribute('aria-label')),
    groups: [...document.querySelectorAll('.page.garage .seg')].map((r) => r.getAttribute('aria-label')),
  }));
  const decalOf = (id) => window.__dw.save.data.progress.cars[id]?.decal ?? null;
  const decalBefore = await page.evaluate(decalOf, ids.cars[0]);
  await page.locator('.page.garage .seg[aria-label="Decals"] .seg-btn:not(.on)').last().click();
  await waitFrames(page, 2);
  const decalAfter = await page.evaluate(decalOf, ids.cars[0]);
  await shot(page, '08-garage-livery.png');
  check('Garage, Livery: paint, accent, finish, wheels and decals; a decal picked is saved',
    livery.swatches.includes('Paint') && livery.groups.includes('Decals') && decalAfter !== null && decalAfter !== decalBefore, { ...livery, decal: [decalBefore, decalAfter] });
  await back(page);

  // ---------- 6. Settings → Driving: steering sensitivity ----------
  await menu(page, 'Settings');
  await page.waitForSelector('.page.settings:not(.hidden)');
  await button(page, '.page.settings .tabs', 'Driving').click();
  const keys = page.getByLabel('Steering sensitivity (keyboard)'), pad = page.getByLabel('Steering sensitivity (gamepad)');
  await keys.focus();
  for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowRight');
  await pad.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowLeft');
  await waitFrames(page, 1);
  await shot(page, '09-settings-steering.png');
  const set = await page.evaluate(() => { const s = window.__dw.save.data.settings; return [s.steerSensitivity, s.padSteerSensitivity]; });
  await page.reload();
  await ready(page);
  const kept = await page.evaluate(() => {
    const g = window.__dw, s = g.save.data.settings, a = g.race.player.car.assists;
    return { saved: [s.steerSensitivity, s.padSteerSensitivity], keyRate: a.steerRate, pad: g.input.padSensitivity };
  });
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  check('Settings → Driving: both steering sliders save and survive a reload, and the race takes them',
    near(set[0], 1.3) && near(set[1], 0.8) && near(kept.saved[0], 1.3) && near(kept.saved[1], 0.8) && near(kept.keyRate, 1.18) && near(kept.pad, 0.8), { set, ...kept });
  await context.close();

  // ---------- 7. career race 4: no band, a harder field ----------
  if (!quick && ids.races.length > 3) {
    const { page: p4, context: c4 } = await openPage(`event=${ids.races[3]}`);
    await holdBack(p4, 0.72);
    await p4.click('.btn-drive');
    const held = await raceToResults(p4, 'race 4, held back to 72 %');
    await shot(p4, '10-race4-held-back.png');
    await p4.locator('.overlay.results .actions .btn.primary').click();
    await p4.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 600000, polling: 250 });
    const full = await raceToResults(p4, 'race 4, full pace');
    await shot(p4, '11-race4-full-pace.png');
    check('race 4 is career race 4 (careerIndex 3)', held.careerIndex === 3 && full.careerIndex === 3, [held.eventId, held.careerIndex]);
    check('held back the same, race 4 places lower than race 1 (no band, no podium guard)',
      held.position > lost.position || (held.position === lost.position && held.gapS > lost.gapS + 3), { race1: [lost.position, lost.gapS], race4: [held.position, held.gapS] });
    check('race 4 at full pace: the whole field finishes', full.finished === full.field && held.finished === held.field, { full: full.finished, held: held.finished, field: full.field });
    await c4.close();
  }

  // ---------- 8. Time trial ----------
  const { page: tt, context: ct } = await openPage('');
  await menu(tt, 'Time Trial');
  await tt.waitForSelector('.page.timetrial:not(.hidden) .tt-card');
  await waitFrames(tt, 1);
  await shot(tt, '12-time-trial-page.png');
  await tt.locator('.page.timetrial .tt-card').first().click();
  await tt.waitForFunction(() => window.__dw.mode === 'race', null, { timeout: 600000, polling: 250 });
  const run1 = await tt.evaluate(() => {
    const g = window.__dw, r = g.race;
    return { eventId: g.eventId, timeTrial: r.timeTrial, car: r.player.car.def.id, field: r.racers.length, ghost: !!g.ghost };
  });
  check('Time Trial: the first route\'s time trial, in the starter car, alone and with no ghost yet',
    run1.eventId === ids.trial && run1.timeTrial && run1.car === ids.starter && run1.field === 1 && !run1.ghost, run1);
  await tt.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 600000, polling: 250 });
  const first = await raceToResults(tt, 'time trial, first run');
  const saved = await tt.evaluate((id) => !!window.__dw.save.loadGhost(id), ids.trial);
  check('the first run sets a best and keeps its ghost', first.title === 'New best' && saved, { title: first.title, saved });
  await tt.locator('.overlay.results .actions .btn.primary').click();
  await tt.waitForFunction(() => window.__dw.race.state === 'racing', null, { timeout: 600000, polling: 250 });
  // a touch slower than the ghost, so it pulls ahead into view
  await holdBack(tt, 0.95);
  await tt.waitForFunction(() => window.__dw.race.time > 9, null, { timeout: 600000, polling: 250 });
  const run2 = await tt.evaluate(() => {
    const g = window.__dw, gh = g.ghost, c = g.race.player.car;
    if (!gh) return { ghost: false };
    const p = gh.vis.root.position;
    return { ghost: true, inScene: gh.vis.root.parent === g.world.scene, visible: gh.vis.root.visible, aheadM: +Math.hypot(p.x - c.x, p.z - c.z).toFixed(1), car: c.def.id };
  });
  await shot(tt, '13-time-trial-ghost.png');
  check('the next run races its ghost', run2.ghost && run2.inScene && run2.visible && run2.aheadM > 2 && run2.aheadM < 200, run2);
  await ct.close();
} catch (e) {
  check('playtest ran to the end', false, String(e?.message ?? e).split('\n')[0]);
} finally {
  check('no requests to other origins', report.blocked.length === 0, report.blocked.slice(0, 5));
  check('no page errors, console errors or pop-ups', report.errors.length === 0, report.errors.slice(0, 5));
  fs.writeFileSync(path.join(out, 'playtest-career.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed: ${failures.join('; ')}` : '\ncareer playtest passed');
  process.exit(failures.length ? 1 : 0);
}
