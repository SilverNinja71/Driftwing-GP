import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTION_LABELS, PAD_LABELS } from '../src/core/input';
import { CLASS_LABEL } from '../src/car/carDefs';

// Labels and comments that had gone stale: what the game shows and says should match what it does.

const read = (file: string) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? sourceFiles(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('labels the player sees', () => {
  it('names every controller button that fires the nitro (LB, RB and B all do)', () => {
    expect(PAD_LABELS.nitro).toBe('LB/RB');
  });

  it('describes respawning as it works (back on the road, not at a checkpoint)', () => {
    expect(ACTION_LABELS.respawn).not.toMatch(/checkpoint/i);
  });

  it('names the car classes after the cars in them (F4 to F1), each once', () => {
    const labels = Object.values(CLASS_LABEL);
    for (const old of ['Street', 'Grand Touring', 'Sport', 'Hyper']) expect(labels).not.toContain(old);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("shows the player's own respawn key in the wrong-way banner, and photo mode in the controller help", () => {
    expect(read('src/ui/hud.ts')).not.toContain("'Press R to respawn'");
    expect(read('src/main.ts')).toContain("this.hud.respawnKey = label('respawn');");
    expect(read('src/ui/settings.ts')).toContain('D-pad down: photo mode');
  });

  it('tells the store and the radio code how the game works now', () => {
    expect(read('index.html')).not.toMatch(/charge your wing/i);
    // subtitles are a setting (Settings → Audio → Radio subtitles)
    expect(read('src/game/radio.ts')).not.toMatch(/Subtitles\s+(\/\/\s*)?always show/);
  });

  it('game code names no art service: it loads whatever the build has (Credits names the services)', () => {
    const src = fileURLToPath(new URL('../src', import.meta.url));
    const hits = sourceFiles(src)
      .filter((f) => !f.endsWith(path.join('ui', 'credits.ts')))
      .filter((f) => /\bMeshy\b|\bfal\b|fal\.ai/i.test(fs.readFileSync(f, 'utf8')))
      .map((f) => path.relative(src, f));
    expect(hits).toEqual([]);
  });
});

describe('the Music slider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** hasBakedMusic() before and after the asset indexes load, with this audio index. */
  async function musicWith(audioIndex: unknown) {
    vi.resetModules(); // assets.ts reads its indexes once per module
    vi.stubGlobal('fetch', async (url: string) =>
      (url === './audio/index.json'
        ? { ok: true, json: async () => audioIndex }
        : { ok: false, status: 404 }) as unknown as Response);
    const assets = await import('../src/core/assets');
    const { hasBakedMusic } = await import('../src/audio/audio');
    const before = hasBakedMusic();
    await assets.loadAssetIndexes();
    return [before, hasBakedMusic()];
  }

  it('is hidden while the build has no music, and shown once it has some', async () => {
    expect(await musicWith({})).toEqual([false, false]);
    expect(await musicWith({ amb_rain: 'audio/amb_rain.mp3' })).toEqual([false, false]);
    expect(await musicWith({ music_title: '../elsewhere/music_title.mp3' })).toEqual([false, false]);
    expect(await musicWith({ music_title: 'audio/music_title.mp3' })).toEqual([false, true]);
  });
});
