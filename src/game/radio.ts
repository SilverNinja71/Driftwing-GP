// Team radio: short lines from Tess, your crew chief, and the odd jab from a rival.
// Every line has a stable id; scripts/gen-voice.ts bakes public/voice/<id>.mp3 from
// this list ahead of time, and the game plays the file when it exists. Subtitles
// always show, so the game reads the same with or without the voice files.

export interface RadioLine { id: string; who: string; text: string }

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  start: [
    L('tess_start_1', 'tess', 'Sun is dropping fast. Drift to fill your boost, then spend it on the straights.'),
    L('tess_start_2', 'tess', 'Clean start, no heroics in the first corner. The wing does the heavy lifting.'),
    L('tess_start_3', 'tess', 'Lights are out soon. Keep it tidy and chase that sun.'),
  ],
  boostFull: [
    L('tess_wing_1', 'tess', 'Boost is full. Spend it on a straight.'),
    L('tess_wing_2', 'tess', 'Full boost. Save a little for the last straight.'),
  ],
  gateRefused: [
    L('tess_gate_slow', 'tess', 'Too slow for the gate. Carry more speed onto the ramp.'),
    L('tess_gate_angle', 'tess', 'Square up to the ramp, or the gate stays shut.'),
  ],
  glideClean: [
    L('tess_glide_1', 'tess', 'Beautiful landing! That is time in the bank.'),
    L('tess_glide_2', 'tess', 'Textbook. The cove never saw you.'),
    L('tess_glide_3', 'tess', 'Clean! Use that burst.'),
  ],
  glideRough: [
    L('tess_rough_1', 'tess', 'Bit heavy on the landing. Nose straight next time.'),
  ],
  lead: [
    L('tess_lead_1', 'tess', 'You are leading! Eyes forward.'),
    L('tess_lead_2', 'tess', 'P1. Now make it stick.'),
  ],
  lostLead: [
    L('tess_lost_1', 'tess', 'Lost the lead. Plenty of road left.'),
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
  // main.ts adds the 'sunset' scope when the sun is going down as the player wins
  win_sunset: [
    L('tess_win_2', 'tess', 'P1 at sunset. The whole coast saw that.'),
  ],
  podium: [
    L('tess_podium_1', 'tess', 'Podium. Close, but only the win moves us on.'),
  ],
  finish: [
    L('tess_finish_1', 'tess', 'Over the line. We will find the time, run it again.'),
  ],
  // flights: gates, ramps, landings and rings
  gateAhead: [L('tess_gate_ahead_1', 'tess', "Wing gate ahead. Fast and straight, and it's yours.")],
  rampAhead: [L('tess_ramp_1', 'tess', 'Ramp ahead. Stay flat, the wing opens itself.')],
  launch: [L('tess_launch_1', 'tess', 'Wing out! Steer to lean, brake to dive.')],
  landPerfect: [L('tess_land_perfect_1', 'tess', 'Perfect landing! Full burst, go!')],
  ring: [L('tess_ring_1', 'tess', 'Through the ring!')],
  // a rival flies close by
  flight_mags: [L('mags_flight_1', 'mags', 'Wings are for show-offs. Watch this.')],
  flight_nyx: [L('nyx_flight_1', 'nyx', 'See you on the other side.')],
  flight_dario: [L('dario_flight_1', 'dario', 'Magnifico! Did you see that?')],
  flight_celeste: [L('celeste_flight_1', 'celeste', 'Textbook flight. Your move.')],
  // the career and time trials
  careerWin: [L('tess_career_win_1', 'tess', "That's the win. The next race is open.")],
  careerRetry: [L('tess_career_retry_1', 'tess', 'Only the win moves us on. Again, cleaner.')],
  demoOffer: [L('tess_demo_1', 'tess', "This one's a puzzle. Want to watch a perfect run?")],
  unlockCar: [L('tess_unlock_1', 'tess', 'New car in the garage. Different strengths, have a look.')],
  ttStart: [L('tess_tt_start_1', 'tess', 'Just you, the starter car and the clock.')],
  ttBest: [L('tess_tt_best_1', 'tess', 'New best. The ghost will remember that one.')],
  // rivals, keyed by id
  passed_mags: [L('mags_pass_1', 'mags', 'Stay in my mirrors, rookie.')],
  passed_nyx: [L('nyx_pass_1', 'nyx', 'Too slow. Sun is going down on you.')],
  passed_dario: [L('dario_pass_1', 'dario', 'Ciao! See you at the finish.')],
  passed_celeste: [L('celeste_pass_1', 'celeste', 'Smooth is fast. Try it sometime.')],
  bump_mags: [L('mags_bump_1', 'mags', 'Hands off the paint.')],
  bump_nyx: [L('nyx_bump_1', 'nyx', 'Oh, you want to play?')],
  bump_dario: [L('dario_bump_1', 'dario', 'Hey! Watch the bodywork!')],
  bump_celeste: [L('celeste_bump_1', 'celeste', 'Really? Was that necessary?')],

  // ---------- Halvard Pass (Radio tries `${group}_${event id}`, then `${group}_${route id}`) ----------
  'start_halvard-hillclimb': [
    L('tess_halvard_climb_1', 'tess', 'Just you, the clock and a hundred and seventy metres of mountain. Fill the wing on the Flats and the Gap is yours.'),
    L('tess_halvard_climb_2', 'tess', 'The cloud is lifting off the col. Brake late, the hill helps you stop.'),
  ],
  'start_tarnside-drift': [
    L('tess_tarnside_start_1', 'tess', 'No clock today. Every slide on the Flats and the Rim counts double, so link all four bends and hold the long left above the tarn.'),
  ],
  'start_halvard-first-light': [
    L('tess_halvard_dawn_1', 'tess', 'Lights on, it is still dark under the pines. Climb out of the mist and meet the sun at the col.'),
    L('tess_halvard_dawn_2', 'tess', 'Halvard Pass, all uphill. Drift the Flats to charge the wing, then fly the Gap.'),
  ],
  wingFull_halvard: [L('tess_halvard_wing_1', 'tess', 'Wing is full. Save it for the Gap: straight up the cleft, foot flat.')],
  // fires for "Too slow" and "Bad angle" alike, so it names neither
  gateRefused_halvard: [L('tess_halvard_gate_1', 'tess', 'The gate is shut. Square up and carry more speed out of Knoll Bend.')],
  glideClean_halvard: [L('tess_halvard_glide_1', 'tess', 'Over the loop! Three corners gone.')],
  glideRough_halvard: [L('tess_halvard_rough_1', 'tess', 'Heavy landing, and the Kink is right there. Brake first, then turn.')],
  driftZone: [L('tess_zone_1', 'tess', 'Drift zone. Every slide counts double in here.')],
  driftZone_halvard: [
    L('tess_halvard_zone_1', 'tess', 'Drift zone! Every slide from here to the end of the Rim counts double.'),
    L('tess_halvard_zone_2', 'tess', 'Into the Flats. Hang the tail out, it all counts twice to the end of the Rim.'),
  ],
  lead_halvard: [L('tess_halvard_lead_1', 'tess', 'You are leading up the pass. The col hairpins are tight, brake early.')],
  lostLead_halvard: [L('tess_halvard_lost_1', 'tess', 'They got you on the climb. Brake later and take it back.')],
  respawn_halvard: [L('tess_halvard_reset_1', 'tess', 'Reset. The mountain is not going anywhere.')],
  // a solo event always finishes first, so "First to the col!" belongs to the race alone
  'win_halvard-first-light': [L('tess_halvard_win_1', 'tess', 'First to the col! That is how you climb a mountain.')],
  'win_halvard-hillclimb': [L('tess_halvard_climb_done_1', 'tess', 'Top of the pass! Check the clock.')],
  'win_tarnside-drift': [L('tess_tarnside_done_1', 'tess', 'Over the col. Let us see that score.')],
  podium_halvard: [L('tess_halvard_podium_1', 'tess', 'Podium at the top of the pass. Now you know the way up.')],
  finish_halvard: [L('tess_halvard_finish_1', 'tess', 'Over the col and home. The mountain will still be here tomorrow.')],
  passed_mags_halvard: [L('mags_halvard_pass_1', 'mags', 'Hills do not forgive. Neither do I.')],
  'passed_nyx_halvard-first-light': [L('nyx_halvard_pass_1', 'nyx', 'First light is my cue to leave you behind.')],
  passed_dario_halvard: [L('dario_halvard_pass_1', 'dario', 'Did you see that slide? Magnifico!')],
  passed_celeste_halvard: [L('celeste_halvard_pass_1', 'celeste', 'Thin air, same rules. Smooth is fast.')],
  bump_mags_halvard: [L('mags_halvard_bump_1', 'mags', 'Not on my mountain.')],
  bump_nyx_halvard: [L('nyx_halvard_bump_1', 'nyx', 'Careful. It is a long way down.')],
  bump_dario_halvard: [L('dario_halvard_bump_1', 'dario', 'Hey! Mountain roads, mountain manners!')],
  bump_celeste_halvard: [L('celeste_halvard_bump_1', 'celeste', 'Easy. There is a drop on that side.')],
};

export const SPEAKERS: Record<string, string> = {
  tess: 'Tess', mags: 'Mags', nyx: 'Nyx', dario: 'Dario', celeste: 'Celeste',
};

/** Groups the table renamed that the race code may still say: a full meter said 'wingFull' before
 *  it became the boost. Tried after the old name's own (scoped) lines. */
const RENAMED: Record<string, string> = { wingFull: 'boostFull' };

/** Picks lines, avoids repeats and keeps the radio from talking over itself. */
export class Radio {
  private busyUntil = 0;
  private lastUse: Record<string, number> = {};
  private recent = new Set<string>();
  enabled = true;
  /** Groups tried before the plain one, in order: main.ts sets [event id, route id], so an event
   *  or a route can have its own lines. */
  scope: string[] = [];
  /** Groups this race says instead of others, set per race: a time trial's start is 'ttStart'. */
  swap: Record<string, string> = {};

  constructor(
    private show: (who: string, text: string, seconds: number, speaker: string) => void,
    /** plays the baked voice line if it exists; returns its length in seconds or 0 */
    private play: (id: string) => number = () => 0,
  ) {}

  reset() {
    this.busyUntil = 0;
    this.lastUse = {};
  }

  private pick(key: string): RadioLine[] | undefined {
    for (const k of [this.swap[key], key, RENAMED[key]]) {
      if (!k) continue;
      for (const s of this.scope) {
        const l = RADIO[`${k}_${s}`];
        if (l?.length) return l;
      }
      if (RADIO[k]?.length) return RADIO[k];
    }
    return undefined;
  }

  /** key: a RADIO group (the scope may swap in its own lines). cooldown: seconds before this
   *  group can speak again, scoped lines or not. */
  say(key: string, now: number, opts: { cooldown?: number; force?: boolean } = {}) {
    if (!this.enabled) return false;
    const lines = this.pick(key);
    if (!lines?.length) return false;
    if (!opts.force && now < this.busyUntil) return false;
    if (now < (this.lastUse[key] ?? -Infinity) + (opts.cooldown ?? 12)) return false;
    const fresh = lines.filter((l) => !this.recent.has(l.id));
    const pool = fresh.length ? fresh : lines;
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.recent.add(line.id);
    if (this.recent.size > 12) this.recent.delete(this.recent.values().next().value!);
    const voiced = this.play(line.id);
    const seconds = Math.max(2.6, voiced || 1.2 + line.text.length * 0.055);
    this.show(SPEAKERS[line.who] ?? line.who, line.text, seconds + 0.4, line.who);
    this.busyUntil = now + seconds;
    this.lastUse[key] = now;
    return true;
  }
}
