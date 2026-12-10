// Reproducible 16:9 and 9:16 screenshots for every registered city and the Garage Blender
// turntable, written with deterministic filenames to store/ (or --out <dir>).

import fs from 'node:fs';
import path from 'node:path';

const SHOT_SEED = 0x44574750; // 'DWGP'
const VIEWPORTS = [
  { tag: '16x9', width: 1920, height: 1080, hideUi: false, garageShift: 0.2 },
  { tag: '9x16', width: 1080, height: 1920, hideUi: true, garageShift: 0 },
];

/** Capture 16:9 and 9:16 PNGs for every city in src/cities plus the Garage Blender turntable. */
export async function runShots({ openPage, waitFrames, out, check }) {
  const { tsImport } = await import('tsx/esm/api');
  const { CITIES } = await tsImport('../../src/cities/index.ts', import.meta.url);
  if (!Array.isArray(CITIES) || CITIES.length === 0) {
    throw new Error('No cities found in src/cities registry');
  }

  const freezeShot = async (page, cfg) => {
    await page.waitForFunction(() => {
      const g = window.__dw;
      if (!g || g.world?.sky?.spreadAt >= 0) return false;
      if (g.playerView?.def?.f1 && !g.playerView.root.getObjectByName('blender-f1-shell')) return false;
      return true;
    }, null, { timeout: 120000 });
    await page.evaluate((opts) => {
      for (const anim of document.getAnimations()) anim.finish();
      const g = window.__dw;
      const ui = document.getElementById('ui');
      if (ui) ui.style.display = opts.hideUi ? 'none' : '';
      if (opts.garageShift !== undefined && g.showroom) {
        g.rig.shift = opts.garageShift;
        g.rig.applyShift();
      }
      window.__shotFreeze = { clock: 0, worldClock: 0, hour: opts.hour, now: 10000 };
      g.clock = 0;
      g.worldClock = 0;
      g.hourOverride = opts.hour;
      g.last = 10000;
      g.forceBake = true;
    }, cfg);
    await waitFrames(page, 3);
  };

  const captureViewports = async (page, baseName, freezeCfg) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await freezeShot(page, {
        ...freezeCfg,
        hideUi: vp.hideUi,
        garageShift: freezeCfg.isGarage ? vp.garageShift : undefined,
      });
      const file = path.join(out, `${baseName}-${vp.tag}.png`);
      await page.screenshot({ path: file });
      const png = fs.readFileSync(file);
      const isPng = png.subarray(1, 4).toString() === 'PNG';
      const w = png.readUInt32BE(16);
      const h = png.readUInt32BE(20);
      check(`shot ${baseName}-${vp.tag}.png`, isPng && w === vp.width && h === vp.height, `${w}x${h} (${Math.round(png.length / 1024)} kB)`);
    }
  };

  for (const city of CITIES) {
    const eventId = city.firstEvent ?? city.events?.[0]?.id;
    const event = city.events?.find((e) => e.id === eventId) ?? city.events?.[0];
    const fixedHour = event?.sweep?.from ?? 17.5;
    const { page } = await openPage(`quality=medium&event=${encodeURIComponent(eventId)}`, VIEWPORTS[0], { seed: SHOT_SEED, shotHooks: true });
    await captureViewports(page, `city-${city.id}`, { hour: fixedHour, isGarage: false });
    await page.context().close();
  }

  const garageCity = CITIES[0];
  const garageEventId = garageCity.firstEvent ?? garageCity.events?.[0]?.id;
  const garageEvent = garageCity.events?.find((e) => e.id === garageEventId) ?? garageCity.events?.[0];
  const garageHour = garageEvent?.sweep?.from ?? 17.6;
  const { page: garagePage } = await openPage(`quality=medium&event=${encodeURIComponent(garageEventId)}`, VIEWPORTS[0], { seed: SHOT_SEED, shotHooks: true });
  await garagePage.getByRole('button', { name: 'Garage' }).click();
  await garagePage.waitForFunction(() => {
    const g = window.__dw;
    return !!g && g.page === 'garage' && !!g.turntable && !!g.turntable.visible;
  }, null, { timeout: 120000 });
  await captureViewports(garagePage, 'garage-turntable', {
    hour: garageHour,
    isGarage: true,
  });
  await garagePage.context().close();
}
