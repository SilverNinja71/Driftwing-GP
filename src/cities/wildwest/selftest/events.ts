// The events, cup, radio and sky checks (CITY.md §7, §15.3, P1's rows), run by
// tests/cities/wildwest.test.ts.

import { expect } from 'vitest';
import { CITY_BY_ID, EVENT_BY_ID } from '../../index';
import { sunDirection, cityKeys } from '../../../render/tod';
import { RADIO } from '../radio';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT, DAWN_HAZE, EVENING_YAW, DAWN_YAW } from '../events';
import { SKY } from '../sky';

/** The sun's elevation and compass bearing (deg) at an hour and yaw. */
function sun(hour: number, yaw: number) {
  const d = sunDirection(hour, yaw);
  return { elev: (Math.asin(d.y) * 180) / Math.PI, bearing: (((Math.atan2(d.x, -d.z) * 180) / Math.PI) + 360) % 360 };
}

export const TESTS: [string, () => void][] = [
  ['the five events, in the cup\'s order, as §7.1', () => {
    const c = CITY_BY_ID.wildwest;
    expect(c.events).toBe(EVENTS);
    const rows = EVENTS.map((e) => [e.id, e.type, e.route, e.laps, e.sweep.from, e.sweep.to, e.sweep.sunYaw, e.sweep.baseCloud, e.rivals.join(' '), e.pace, e.reward]);
    expect(rows).toEqual([
      ['wildwest-sundown-run', 'sprint', 'wildwest-sundown', 1, 18.55, 19.15, 0.0816, 0.2, 'mags nyx dario celeste rook', 0.92, 3000],
      ['wildwest-first-light', 'circuit', 'wildwest-goldspur', 3, 5.6, 6.67, -0.0905, 0.25, 'celeste mags pia dario nyx', 0.95, 3500],
      ['wildwest-prospectors-drift', 'drift', 'wildwest-sundown', 1, 16.6, 17.4, 0.0816, 0.15, '', undefined, 4000],
      ['wildwest-beat-the-sundown', 'sunset', 'wildwest-goldspur', 3, 18.6, 18.97, 0.0816, 0.2, '', undefined, 6000],
      ['wildwest-lantern-night', 'circuit', 'wildwest-goldspur', 4, 20.8, 21.6, 0.0816, 0.1, 'nyx rook mags celeste pia', 1, 12000],
    ]);
    expect(EVENT_BY_ID['wildwest-beat-the-sundown'].deadline).toBe(18.97);
    for (const e of EVENTS) expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
    expect(FIRST_EVENT).toBe('wildwest-sundown-run');
    expect(c.firstEvent).toBe(FIRST_EVENT);
  }],
  ['the medal targets: a race\'s is the winner\'s time, a solo event\'s get harder', () => {
    for (const e of EVENTS) {
      if (e.rivals.length) { expect(e.targets.slice(0, 3)).toEqual([0, 0, 0]); expect(e.targets[3]).toBeGreaterThan(0); }
      else if (e.type === 'drift') for (let k = 1; k < 4; k++) expect(e.targets[k]).toBeGreaterThan(e.targets[k - 1]);
      else for (let k = 1; k < 4; k++) expect(e.targets[k]).toBeLessThan(e.targets[k - 1]);
    }
  }],
  ['the cup runs through the day: evening, dawn, afternoon, evening, night', () => {
    expect(CHAMPIONSHIPS).toEqual([expect.objectContaining({ id: 'wildwest-cup', name: 'Sundown Cup', unlock: 0, bonus: 15000 })]);
    expect(CHAMPIONSHIPS[0].events).toEqual(EVENTS.map((e) => e.id));
    const label = (h: number) => (h < 7 ? 'dawn' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 20 ? 'evening' : 'night');
    expect(EVENTS.map((e) => `${label(e.sweep.from)}-${label(e.sweep.to)}`)).toEqual(['evening-evening', 'dawn-dawn', 'afternoon-afternoon', 'evening-evening', 'night-night']);
  }],
  ['the weather labels: clear skies, and a dawn haze that burns off', () => {
    const w = (id: string) => EVENT_BY_ID[id].sweep.weather!;
    expect(w('wildwest-first-light')).toBe(DAWN_HAZE);
    expect(DAWN_HAZE.map((k) => [k.t, k.cloud, k.fog])).toEqual([[0, 0.2, 0.45], [0.5, 0.2, 0.2], [1, 0.15, 0.05]]);
    for (const id of ['wildwest-sundown-run', 'wildwest-prospectors-drift', 'wildwest-beat-the-sundown', 'wildwest-lantern-night']) {
      const keys = w(id);
      expect(keys.length, id).toBe(1);
      expect(keys[0].rain + keys[0].wet + keys[0].fog, id).toBe(0);
    }
    for (const e of EVENTS) for (const k of e.sweep.weather ?? []) expect(k.rain).toBe(0); // a dry city
  }],
  ['the sun: 3.2 deg up at 271.4 deg at the lip\'s hour, on Lone Chimney Butte at 6.525 h', () => {
    const lip = sun(18.862, EVENING_YAW);
    expect(Math.abs(lip.elev - 3.2)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(lip.bearing - 271.4)).toBeLessThanOrEqual(0.5);
    const dawn = sun(6.525, DAWN_YAW);
    expect(Math.abs(dawn.elev - 4.3)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(dawn.bearing - 89.4)).toBeLessThanOrEqual(0.5);
    // every event's sun is up or near the horizon as designed: sprint and sunset set in the west
    for (const id of ['wildwest-sundown-run', 'wildwest-beat-the-sundown']) {
      const e = EVENT_BY_ID[id];
      const b = sun(e.sweep.to, e.sweep.sunYaw ?? 0).bearing;
      expect(b > 260 && b < 280, id).toBe(true);
    }
  }],
  ['the radio: 23 groups, none of them gateAhead_* (D30), and no Boot Hill jokes (D34)', () => {
    const groups = Object.keys(RADIO);
    expect(groups.length).toBe(23);
    expect(groups.filter((g) => g.startsWith('gateAhead'))).toEqual([]);
    expect(groups).toContain('wingFull_wildwest-sundown');
    expect(groups).toContain('wingFull_wildwest-goldspur');
    const text = Object.values(RADIO).flat().map((l) => l.text.toLowerCase()).join(' ');
    for (const w of ['graveyard', 'boot hill', 'bell', 'grave']) expect(text.includes(w), w).toBe(false);
    expect(CITY_BY_ID.wildwest.radio).toBe(RADIO);
  }],
  ['the sky: keys ascending, the three new hours, the night on 0, 20.6 and 24', () => {
    const hs = SKY.keys.map((k) => k.h);
    expect(hs).toEqual([0, 4.6, 5.6, 6.0, 6.4, 8.5, 12.5, 16.2, 17.9, 18.55, 18.9, 19.15, 19.6, 20.6, 24]);
    for (const h of [0, 20.6, 24]) {
      expect(SKY.keys.find((k) => k.h === h)).toMatchObject({ zenith: '#050816', horizon: '#1e2450', fog: '#11163a', fogD: 0.0007, stars: 1, lights: 1, tint: '#c8cfff' });
    }
    // merged with the shared keys: still ascending, every hour present once
    const merged = cityKeys(SKY.keys).map((k) => k.h);
    for (let k = 1; k < merged.length; k++) expect(merged[k]).toBeGreaterThan(merged[k - 1]);
    for (const h of [6.0, 18.55, 19.15]) expect(merged).toContain(h);
    // the lamps by hour (§8.5)
    const lights = (h: number) => cityKeys(SKY.keys).find((k) => k.h === h)!.lights;
    expect([5.6, 6.0, 6.4, 18.55, 18.9, 19.15, 19.6, 20.6].map(lights)).toEqual([0.6, 0.45, 0.2, 0.25, 0.5, 0.7, 0.9, 1]);
    expect(SKY.fogScale).toBe(1);
  }],
];
