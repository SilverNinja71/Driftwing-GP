// New York's own tests: one describe block per build package (CITY.md 2.1). Each package keeps its
// checks in src/cities/newyork/audit/pN.ts and may add `it` cases inside its own block only.

import { describe, it, expect } from 'vitest';
import { audit as p1 } from '../../src/cities/newyork/audit/p1';
import { audit as p2 } from '../../src/cities/newyork/audit/p2';
import { audit as p3 } from '../../src/cities/newyork/audit/p3';
import { audit as p4 } from '../../src/cities/newyork/audit/p4';
import { audit as p5 } from '../../src/cities/newyork/audit/p5';
import { audit as p6 } from '../../src/cities/newyork/audit/p6';
import { audit as p7 } from '../../src/cities/newyork/audit/p7';
import { audit as street } from '../../src/cities/newyork/audit/street';

describe('newyork P1: routes, land, events and checks', () => {
  it('audit', () => expect(p1()).toEqual([]));
});
describe('newyork P2: look core, districts and street', () => {
  it('audit', () => expect(p2()).toEqual([]));
  it('lots are seeded: the same city every call', async () => {
    const { lots } = await import('../../src/cities/newyork/districts');
    const a = lots();
    expect(lots()).toBe(a);
    expect(a.filter((l) => l.canyon).every((l) => l.facesRace && l.type === 'warehouse')).toBe(true);
  });
  it('street furniture: clear of the corridors, flight zones and glide lines; set pieces in place', () => expect(street()).toEqual([]), 30000);
});
describe('newyork P3: civil structures', () => {
  it('audit', () => expect(p3()).toEqual([]));
  it('the El: clear of the Leap line by 10 m, of the roads under it by 4.8 m; bollards off the corridors', async () => {
    const { audit } = await import('../../src/cities/newyork/audit/el');
    expect(audit()).toEqual([]);
  });
  it('the El and the quays build into the L0 tiles, cheaply', async () => {
    const { TileSink, HeroSink, Kit } = await import('../../src/cities/newyork/art/core');
    const { el } = await import('../../src/cities/newyork/art/el');
    const { quays } = await import('../../src/cities/newyork/art/quays');
    const { nyTracks } = await import('../../src/cities/newyork/art');
    const tracks = nyTracks();
    const c = {
      track: tracks['newyork-lumen'], route: 'newyork-lumen', tracks, tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
      glows: [], lights: [], neon: [], bands: [],
    } as unknown as Parameters<typeof el>[0];
    expect(el(c)).toEqual([]);
    let near = 0;
    for (const t of c.tiles.near.values()) near += t.kit.triangles;
    // about 2,850 m of El: at most ~300 triangles per 15 m bay at L0
    expect(near).toBeGreaterThan(20000);
    expect(near).toBeLessThan(190 * 300 + 2000);
    expect(c.bands.length).toBeGreaterThan(20);
    expect(c.glows.length).toBeGreaterThan(10);
    const before = near;
    quays(c);
    near = 0;
    for (const t of c.tiles.near.values()) near += t.kit.triangles;
    expect(near - before).toBeGreaterThan(1000);
    expect(near - before).toBeLessThan(12000);
  });
  it('both routes show every structure: the circuit gets the bridge deck, the sprint the Flyover deck', async () => {
    const { buildP3 } = await import('../../src/cities/newyork/audit/p3');
    const sprint = buildP3('newyork-rainlight'), circuit = buildP3('newyork-lumen');
    const decks = (b: ReturnType<typeof buildP3>, f: (x: number, z: number) => boolean) => b.parts.filter((p) => p.kind === 'deck' && f((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)).length;
    const onBridge = (x: number, z: number) => x > -200 && x < 200 && Math.abs(z) < 10;
    const onBrooklyn = (x: number, z: number) => x > 450 && x < 780 && z > -10 && z < 140;
    const onFlyover = (x: number, z: number) => Math.abs(x + 340) < 12 && z > 120 && z < 300;
    expect(decks(circuit, onBridge)).toBeGreaterThan(20);
    expect(decks(circuit, onBrooklyn)).toBeGreaterThan(20);
    expect(decks(sprint, onFlyover)).toBeGreaterThan(20);
    // the driven route's own road is the engine's: no slab of ours on it
    expect(decks(sprint, onBridge)).toBe(0);
    expect(decks(circuit, onFlyover)).toBe(0);
    // every dressed span has its supports on both routes (the bridge's are its towers)
    for (const b of [sprint, circuit]) {
      const sup = (f: (x: number, z: number) => boolean) => b.parts.filter((p) => p.kind === 'support' && f((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)).length;
      expect(sup(onBrooklyn)).toBeGreaterThan(100);
      expect(sup(onFlyover)).toBeGreaterThan(20);
      expect(sup((x, z) => x < -320 && x > -600 && z > -120 && z < 15)).toBeGreaterThan(100); // Manhattan arches and the bastion
      expect(sup((x, z) => x > 538 && x < 590 && Math.abs(z - 200) < 12)).toBeGreaterThan(5); // the bascule's pier and abutment
      expect(b.parts.filter((p) => p.kind === 'tower').length).toBeGreaterThan(60);
    }
  });
  it('the bridge stays one shared mesh pair and builds quickly', async () => {
    const { buildP3 } = await import('../../src/cities/newyork/audit/p3');
    const t0 = performance.now();
    const b = buildP3('newyork-lumen');
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(b.tris.heroNear).toBeGreaterThan(8000);
    expect(b.tris.heroNear + b.tris.heroFar).toBeLessThan(25000 + 9000);
    // the arch: nothing of the towers within the 26 m opening between the deck and the springing
    const inArch = b.parts.filter((p) => p.kind === 'tower' && !p.q && p.y0 < 39 && p.y1 > 28 && p.z0 > -12.9 && p.z1 < 12.9);
    expect(inArch).toEqual([]);
  });
});
describe('newyork P4: heroes, Lumen Square, neon and screens', () => {
  it('audit', () => expect(p4()).toEqual([]));
  it('heroes: footprints and heights match the check props, the Terrace and the sheds clear the glides', async () => {
    const { auditHeroes } = await import('../../src/cities/newyork/audit/p4');
    expect(auditHeroes()).toEqual([]);
  });
  it('Lumen Square: gate towers, lintel, screen blocks and the neon and screen budget', async () => {
    const { audit } = await import('../../src/cities/newyork/audit/lumen');
    expect(audit()).toEqual([]);
  });
  it('the neon and screen atlases are pictograms only', async () => {
    const { NEON_PICTURES, neonQuads } = await import('../../src/cities/newyork/art/neon');
    expect(NEON_PICTURES.length).toBeLessThanOrEqual(32);
    // every sign becomes quads in the atlas; unknown pictures fall back to the disc
    const q = neonQuads([{ x: 0, y: 0, z: 0, yaw: 0, w: 1, h: 4, colour: '#fff', picture: 'blade' }, { x: 0, y: 0, z: 0, yaw: 0, w: 1, h: 1, colour: '#fff', picture: 'no-such' }]);
    expect(q.length).toBe(6);
    expect(q[5].cell).toBe(1);
  });
});
describe('newyork P5: ground, trees, boats and the skyline', () => {
  it('audit', () => expect(p5()).toEqual([]));
  it('postcards: each theme its own land, different after dark, no lettering', async () => {
    const { drawPostcard } = await import('../../src/ui/postcard');
    const { postcard } = await import('../../src/cities/newyork/postcard');
    const record = (theme: string | null, hour: number) => {
      const log: unknown[][] = [];
      const gradient = (kind: string, args: unknown[]) => { log.push([kind, ...args]); return { addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) }; };
      const ctx = new Proxy({}, {
        get: (_o, key) => key === 'createLinearGradient' ? (...a: unknown[]) => gradient('linear', a)
          : key === 'createRadialGradient' ? (...a: unknown[]) => gradient('radial', a)
          : (...a: unknown[]) => log.push([String(key), ...a]),
        set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
      });
      const land = theme ? (sc: Parameters<typeof postcard>[1]) => postcard(theme, sc) : null;
      const t0 = performance.now();
      drawPostcard({ width: 512, height: 140, getContext: () => ctx } as unknown as HTMLCanvasElement, land, hour, 'Clear');
      return { log, ms: performance.now() - t0 };
    };
    const wharfDay = record('wharf', 13).log, wharfNight = record('wharf', 22).log;
    const avenueDay = record('avenue', 13).log, avenueNight = record('avenue', 22).log, hills = record(null, 13).log;
    expect(wharfDay).not.toEqual(avenueDay);
    expect(wharfDay).not.toEqual(hills);
    expect(avenueDay).not.toEqual(hills);
    expect(wharfDay).not.toEqual(wharfNight);
    expect(avenueDay).not.toEqual(avenueNight);
    // warm window dots only after dark
    const lit = (log: unknown[][]) => log.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === 'rgba(255,190,110,0.85)');
    for (const [log, want] of [[wharfNight, true], [avenueNight, true], [wharfDay, false], [avenueDay, false]] as const) expect(lit(log)).toBe(want);
    for (const log of [wharfDay, wharfNight, avenueDay, avenueNight]) expect(log.some((c) => c[0] === 'fillText' || c[0] === 'strokeText')).toBe(false);
    // well under 2 ms a card once warm
    record('wharf', 22); record('avenue', 22);
    expect(Math.min(record('wharf', 22).ms, record('wharf', 22).ms)).toBeLessThan(10);
  });
  it('the far skyline: one mesh under 25 k triangles, clear of both roads, the lighthouse on its fort', async () => {
    const { audit } = await import('../../src/cities/newyork/audit/skyline');
    expect(audit()).toEqual([]);
  });
});
describe('newyork P6: rain, steam, light and the El train', () => {
  it('audit', () => expect(p6()).toEqual([]));
  it('the El train is steered to the camera, never jumps in view (10.4)', async () => {
    const { audit: p6train } = await import('../../src/cities/newyork/audit/p6train');
    expect(p6train()).toEqual([]);
  });
  it('no drop falls inside a shelter', async () => {
    const { sheltered } = await import('../../src/cities/newyork/art/rain');
    expect(sheltered(-640, 8, 0)).toBe(true); // Iron Avenue under the El
    expect(sheltered(-640, 12, 0)).toBe(false);
    expect(sheltered(300, 20, 0)).toBe(true); // the Quay under the Granite deck
    expect(sheltered(0, 6, 600)).toBe(false);
  });
  it('counts by preset', async () => {
    const { RAIN_COUNTS } = await import('../../src/cities/newyork/art/rain');
    const { steamPlan } = await import('../../src/cities/newyork/art/steam');
    const { STREAK_COUNTS } = await import('../../src/cities/newyork/art/lights');
    expect(RAIN_COUNTS).toEqual({ low: 1000, medium: 2400, high: 4000, ultra: 6000 });
    expect(STREAK_COUNTS).toEqual({ low: 48, medium: 96, high: 128, ultra: 160 });
    const puffs = (p: string) => steamPlan(p).reduce((a, v) => a + v.puffs, 0);
    expect([puffs('low'), puffs('medium'), puffs('high'), puffs('ultra')]).toEqual([16, 11 * 12 + 24, 13 * 16 + 24, 13 * 20 + 24]);
  });
  it('road lamp pools are on while the lights extra lives and off after', async () => {
    const { roadUniforms } = await import('../../src/world/roadMesh');
    const { lights } = await import('../../src/cities/newyork/art/lights');
    const { fakeCtx } = await import('../../src/cities/newyork/audit/p6');
    const x = lights(fakeCtx('medium'));
    expect(roadUniforms.uLampSpacing.value).toBe(30);
    for (const e of x) e.dispose();
    expect(roadUniforms.uLampSpacing.value).toBe(0);
  });
});
describe('newyork P7: crowds, targets and the finish', () => {
  it('audit', () => expect(p7()).toEqual([]));
  it('crowds: counts by preset, one instanced draw, off the corridors (8.4)', async () => {
    const { buildCrowds } = await import('../../src/cities/newyork/art/crowds');
    const { Track } = await import('../../src/world/track');
    const { lumenLoop } = await import('../../src/cities/newyork/routes');
    const built = buildCrowds(new Track(lumenLoop()), 'newyork-lumen', 'low');
    expect(built?.mesh.isInstancedMesh).toBe(true);
    expect(built?.people.byGroup.terrace).toBe(60);
    expect(built?.people.byGroup.start).toBeUndefined();
  });
});

describe('newyork P1: originality and engine fields', () => {
  it('no text drawn and no real names or coast words in New York code', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } };
    walk('src/cities/newyork');
    const banned = [/fillText|strokeText/, /Brooklyn Bridge|Empire State|Chrysler|Times Square|Liberty|Flatiron|Woolworth|Domino|Williamsburg|Manhattan Bridge|Hell Gate|Yellow Cab|\bMTA\b/, /solmara|corniche|\bgull|porto|\blume\b|greywater|halvard|tarnside|lemon grove|storm-cape/i];
    const hits = files.flatMap((f) => banned.filter((re) => re.test(readFileSync(f, 'utf8'))).map((re) => `${f}: ${re}`));
    expect(hits).toEqual([]);
  });
  it('dressedSpans and minApex change nothing for a route without them', async () => {
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/japan/routes');
    for (const r of Object.values(ROUTES)) {
      const a = new Track(r());
      const b = new Track({ ...r(), dressedSpans: [] });
      expect(a.gates.map((g) => g.apex)).toEqual(b.gates.map((g) => g.apex));
    }
  });
});

describe('newyork P7: events, labels and drift zones', () => {
  it('weather labels read Showers, Mist, Clear, Showers, Showers', async () => {
    const { weatherLabel } = await import('../../src/game/career');
    const { EVENTS } = await import('../../src/cities/newyork/events');
    expect(EVENTS.map((e) => weatherLabel(e))).toEqual(['Showers', 'Mist', 'Clear', 'Showers', 'Showers']);
  });
  it('drift zones and targets are as set', async () => {
    const { rainlightRun, lumenLoop } = await import('../../src/cities/newyork/routes');
    const { EVENTS } = await import('../../src/cities/newyork/events');
    expect(rainlightRun().driftZones!.map((z) => z.name)).toEqual(['Belgian Block Bends', 'Anchorage Curve']);
    expect(lumenLoop().driftZones!.map((z) => z.name)).toEqual(['Clock Corner', 'Iron Corner', 'The Flyover', 'Cannon Street']);
    const sunset = EVENTS.find((e) => e.type === 'sunset')!;
    // a gateless pilot (116.5 s) loses to the sun; a one-gate pilot (108.2 s) beats Bronze
    expect(sunset.targets[0]).toBeGreaterThan(108200);
    expect(sunset.targets[0]).toBeLessThan(116500);
    const drift = EVENTS.find((e) => e.type === 'drift')!;
    expect([...drift.targets].sort((a, b) => a - b)).toEqual(drift.targets);
  });
});
