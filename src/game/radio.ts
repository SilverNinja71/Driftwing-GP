// Team radio: short lines from Tess, your crew chief, and the odd jab from a rival.
// Every line has a stable id; scripts/gen-voice.ts bakes public/voice/<id>.mp3 from
// this list ahead of time, and the game plays the file when it exists. Subtitles show
// with or without the voice files (Settings → Audio → Radio subtitles, on at first).

import type { RadioLine } from '../cities/types';
import { CITY_RADIO } from '../cities';

export type { RadioLine };

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

/** The shared lines. A city adds its own, scoped by event, route or city id (src/cities/<id>/radio.ts):
 *  Radio tries `${group}_${event id}`, then `${group}_${route id}`, then `${group}_${city id}`. */
const SHARED: Record<string, RadioLine[]> = {
  start: [
    L('tess_start_1', 'tess', 'Here we go. Drift to fill your nitro, then spend it on the straights.'),
    L('tess_start_2', 'tess', 'Clean start, no heroics in the first corner. The wing does the heavy lifting.'),
    L('tess_start_3', 'tess', 'Lights are out soon. Keep it tidy and bring it home.'),
  ],
  boostFull: [
    L('tess_wing_1', 'tess', 'Nitro is full. Spend it on a straight.'),
    L('tess_wing_2', 'tess', 'Full nitro. Make it count.'),
  ],
  gateRefused: [
    L('tess_gate_slow', 'tess', 'Too slow for the gate. Carry more speed onto the ramp.'),
  ],
  // main.ts adds the 'angle' scope when the gate refused on angle. A city's own refusal lines come
  // first, so they name both reasons or neither
  gateRefused_angle: [L('tess_gate_angle', 'tess', 'Square up to the ramp, or the gate stays shut.')],
  glideClean: [
    L('tess_glide_1', 'tess', "Beautiful landing! That's how it's done."),
    L('tess_glide_2', 'tess', 'Textbook. Nobody even saw you go.'),
    L('tess_glide_3', 'tess', 'Clean! Use that burst.'),
  ],
  glideRough: [
    L('tess_rough_1', 'tess', 'Messy one. Wings level, nose straight next time.'),
  ],
  driftZone: [L('tess_zone_1', 'tess', 'Drift zone. Every slide counts double in here.')],
  lead: [
    L('tess_lead_1', 'tess', 'You are leading! Eyes forward.'),
    L('tess_lead_2', 'tess', 'P1. Now make it stick.'),
  ],
  lostLead: [
    L('tess_lost_1', 'tess', 'Lost the lead. Stay on them.'),
  ],
  finalLap: [
    L('tess_final_1', 'tess', 'Final lap. Everything you have got.'),
  ],
  respawn: [
    L('tess_reset_1', 'tess', 'Reset. Shake it off.'),
  ],
  win: [
    L('tess_win_1', 'tess', 'Yes! Winner! What a drive!'),
  ],
  // main.ts adds the 'sunset' scope when a race ends within a quarter hour of sunset
  // (careerRules.sunsetFinish)
  win_sunset: [
    L('tess_win_2', 'tess', 'P1 at sunset. The whole world saw that.'),
  ],
  podium: [
    L('tess_podium_1', 'tess', 'Podium. Close, but we came for the win.'),
  ],
  finish: [
    L('tess_finish_1', 'tess', "Not this time. There's more in it, run it again."),
  ],
  // flights: gates, ramps, landings and rings
  gateAhead: [L('tess_gate_ahead_1', 'tess', "Wing gate ahead. Fast and straight, and it's yours.")],
  rampAhead: [L('tess_ramp_1', 'tess', 'Ramp ahead. Stay flat, the wing opens itself.')],
  launch: [L('tess_launch_1', 'tess', 'Wing out! Throttle dives, brake climbs.')],
  landPerfect: [L('tess_land_perfect_1', 'tess', 'Perfect landing! Full burst, go!')],
  ring: [L('tess_ring_1', 'tess', 'Through the ring!')],
  // a rival flies close by
  flight_mags: [L('mags_flight_1', 'mags', 'Wings are for show-offs. Watch this.')],
  flight_nyx: [L('nyx_flight_1', 'nyx', 'See you on the other side.')],
  flight_dario: [L('dario_flight_1', 'dario', 'Magnifico! Did you see that?')],
  flight_celeste: [L('celeste_flight_1', 'celeste', 'Textbook launch. Your move.')],
  // the career and time trials
  careerWin: [L('tess_career_win_1', 'tess', "That's the win. The next one's open.")],
  careerRetry: [L('tess_career_retry_1', 'tess', 'Not the win yet. Again, cleaner.')],
  demoOffer: [L('tess_demo_1', 'tess', "This one's a puzzle. Want to watch a perfect run?")],
  unlockCar: [L('tess_unlock_1', 'tess', 'New car in the garage. Different strengths, have a look.')],
  ttStart: [L('tess_tt_start_1', 'tess', 'Just you, the starter car and the clock.')],
  ttBest: [L('tess_tt_best_1', 'tess', 'New best. The ghost will remember that one.')],
  // rivals, keyed by id
  passed_mags: [L('mags_pass_1', 'mags', 'Stay in my mirrors, rookie.')],
  passed_nyx: [L('nyx_pass_1', 'nyx', 'Too slow, sweetheart. Keep up.')],
  passed_dario: [L('dario_pass_1', 'dario', 'Ciao! See you at the finish.')],
  passed_celeste: [L('celeste_pass_1', 'celeste', 'Smooth is fast. Try it sometime.')],
  bump_mags: [L('mags_bump_1', 'mags', 'Hands off the paint.')],
  bump_nyx: [L('nyx_bump_1', 'nyx', 'Oh, you want to play?')],
  bump_dario: [L('dario_bump_1', 'dario', 'Hey! Watch the bodywork!')],
  bump_celeste: [L('celeste_bump_1', 'celeste', 'Really? Was that necessary?')],
};

export const RADIO: Record<string, RadioLine[]> = { ...SHARED, ...CITY_RADIO };

/** The voice ids a race in this city can say: every shared line and the city's own. A city's
 *  groups are only picked through its own scopes (its event, route and city ids), so a race never
 *  needs another city's files (tests/radioWait.test.ts checks it). */
export function cityVoiceIds(city: { radio: Record<string, RadioLine[]> }): string[] {
  return [...Object.values(SHARED), ...Object.values(city.radio)].flat().map((l) => l.id);
}

export const SPEAKERS: Record<string, string> = {
  tess: 'Tess', mags: 'Mags', nyx: 'Nyx', dario: 'Dario', celeste: 'Celeste',
};

/** Picks lines, avoids repeats and keeps the radio from talking over itself. */
export class Radio {
  private busyUntil = 0;
  private lastUse: Record<string, number> = {};
  private recent = new Set<string>();
  /** a line said with `wait` whose voice is still loading: update() starts it */
  private held: { line: RadioLine; until: number } | null = null;
  enabled = true;
  /** Groups tried before the plain one, in order: main.ts sets [event id, route id, city id] (and
   *  'sunset' for a race that ends within a quarter hour of sunset, careerRules.sunsetFinish, or
   *  'angle' for a gate refused on angle), so an event, a route or a city can have its own lines. */
  scope: string[] = [];
  /** Groups this race says instead of others, set per race: a time trial's start is 'ttStart'. */
  swap: Record<string, string> = {};
  /** Set at the player's finish: from then on only forced lines play (the finish line, the results'
   *  follow-up). reset() clears it. */
  finished = false;

  constructor(
    private show: (who: string, text: string, seconds: number, speaker: string) => void,
    /** plays the baked voice line if it exists; returns its length in seconds or 0 */
    private play: (id: string) => number = () => 0,
    /** whether a line's voice can start now ('loading': still decoding, or audio still starting) */
    private voice: (id: string) => 'ready' | 'loading' | 'none' = () => 'none',
  ) {}

  reset() {
    this.finished = false;
    this.busyUntil = 0;
    this.lastUse = {};
    this.held = null;
  }

  private pick(key: string, plain = false): RadioLine[] | undefined {
    for (const k of [this.swap[key], key]) {
      if (!k) continue;
      if (!plain) for (const s of this.scope) {
        const l = RADIO[`${k}_${s}`];
        if (l?.length) return l;
      }
      if (RADIO[k]?.length) return RADIO[k];
    }
    return undefined;
  }

  /** The lines `key` would pick from now (scope and swap applied): main.ts loads their voices first. */
  lines(key: string): RadioLine[] {
    return this.pick(key) ?? [];
  }

  /** key: a RADIO group (the scope may swap in its own lines). cooldown: seconds before this
   *  group can speak again, scoped lines or not. plain: the plain group's lines only, none of the
   *  scope's (a ramp flight's landing: a city's landing lines name its wing gate). wait: seconds
   *  the line may wait for its voice, so the subtitle and the voice start together (the race's
   *  start line); update() starts it. */
  say(key: string, now: number, opts: { cooldown?: number; force?: boolean; plain?: boolean; wait?: number } = {}) {
    if (!this.enabled) return false;
    const lines = this.pick(key, opts.plain);
    if (!lines?.length) return false;
    if (!opts.force && (this.finished || now < this.busyUntil)) return false;
    if (now < (this.lastUse[key] ?? -Infinity) + (opts.cooldown ?? 12)) return false;
    const fresh = lines.filter((l) => !this.recent.has(l.id));
    const pool = fresh.length ? fresh : lines;
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.recent.add(line.id);
    if (this.recent.size > 12) this.recent.delete(this.recent.values().next().value!);
    this.lastUse[key] = now;
    if (opts.wait && this.voice(line.id) === 'loading') {
      this.held = { line, until: now + opts.wait };
      this.busyUntil = now + opts.wait + 2.6;
      return true;
    }
    this.held = null; // a forced line replaces a held one
    this.speak(line, now);
    return true;
  }

  /** Each frame of a race: a held line starts once its voice can, or at its deadline as a subtitle. */
  update(now: number) {
    const h = this.held;
    if (!h || (this.voice(h.line.id) === 'loading' && now < h.until)) return;
    this.held = null;
    this.speak(h.line, now);
  }

  private speak(line: RadioLine, now: number) {
    const voiced = this.play(line.id);
    const seconds = Math.max(2.6, voiced || 1.2 + line.text.length * 0.055);
    this.show(SPEAKERS[line.who] ?? line.who, line.text, seconds + 0.4, line.who);
    this.busyUntil = now + seconds;
  }
}
