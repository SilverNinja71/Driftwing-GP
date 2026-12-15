# Radio fixes: one design for the bake

Checked against 95341359 (integrate/w1). Inputs: voice/truth/FIXES.md and final-result.json (four batches, written against a4efe414). Every fix was re-checked on the current code. The hour-dependent lines were checked against each event's current sweep, using the sun in render/tod.ts (it rises at 6.2 h and sets at 19.1 h, and near the horizon it moves about 13 degrees an hour).

Left alone, because the gameplay workflow owns them: `tess_ramp_1`, `tess_ve_rampAhead_ponte_1` and Madrid's "Keep it flat" line (`tess_md_ramp_anillo_1`). Nothing below touches the owned code ranges either (see section 7).

## 0. Summary

- **74 text edits** in 11 radio files, plus 1 group move (`tess_gate_angle`), 1 delivery tag (`mags_flight_1`) and 1 key rename (`tess_bay_glide_1`). No line is added or removed.
- **11 code changes** (C1-C11), in race.ts, main.ts, radio.ts, physics.ts, careerRules.ts, gen-voice.ts and baycity/radio.ts.
- **Characters:** the changed lines go from 4,022 to 3,587 (−435). The whole radio stays at 227 lines and goes from 12,797 to 12,362 (−435). Only two lines grow: `dario_rm_pass_1` (+3) and `tess_ve_driftZone_ponte_1` (+1). VOICE_LINES.md goes from 777 to 729 characters.
- **Decisions:**
  - **(a) Gate refusals.** A new `gateMissed` race event fires once the car is past the lip with the gate shut, carrying why the gate last refused. The radio speaks only on that event, so "stayed shut" is always true. 'Bad angle' adds an `angle` scope (`gateRefused_angle`). 'Too slow' and any city with no line of its own fall back to the plain `tess_gate_slow`. A city's line comes before `angle`, so every city line names both reasons or neither. Drift events say no refusal line. The race.ts:1055 warning fires only when the gate really drops.
  - **(b) Unclean flight ends.** A new `folded` flag in VehicleEvents marks an over-bank fold. A wing rescue says the respawn lines. A fold says the plain `glideRough` line ("Messy one. Wings level, nose straight next time."). A rough touchdown at a gate says the city's line, and every "Heavy landing" becomes "Rough landing". Ramp landing lines are no longer forced.
  - **(c) After the finish.** `Radio.finished` is set at the player's finish. From then on only forced lines play (the finish line and the results' follow-up). This silences the cool-down respawn and the rivals' flight and bump lines, and covers more than a `!race.player.finished` guard on the respawn case would.
  - **(d) Sunset.** `sunsetFinish(type, hour)` in careerRules.ts is true for races only, within a quarter hour of 19.1 h, with the sun within about 3.3 degrees of the horizon. `tess_win_2` then plays in exactly four races: japan-golden-gates, rome-oro, baycity-above-the-fog and wildwest-sundown-run.
  - **(e) Disagreements.** `nyx_pass_1` becomes "Too slow, sweetheart. Keep up." (from her casting sample). The three "Plenty of X left" lines stay; instead `lostLead` says only the plain line inside the last 1500 m. The other disagreements are settled in section 3.

## 1. Code changes

### C1. race.ts: `gateMissed`, said at the lip (decision a)

Today a refusal is spoken when the 70 m warning fires. The gate can still re-latch after that: a car slowed in a tunnel speeds up again, or a car straightens up. So "The gate stayed shut" can play and then the car flies. The only moment it is certainly true is once the car is past the lip.

- RaceEvent union, after line 85:
  ```ts
  /** the player passed a gate's lip with the gate shut: why it last refused ('Too slow' or 'Bad angle') */
  | { type: 'gateMissed'; reason: string }
  ```
- Add a field beside `gateWarned`/`gateLatched` (196-197): `/** why each gate refuses the player on this approach, or null while it would open */ private gateRefusal: (string | null)[] = [];`. Initialise it in the constructor beside 238-239: `this.gateRefusal = track.gates.map(() => null);`.
- In `updateGates`, inside the approaching branch, right after `want` is set (after 1044):
  ```ts
  this.gateRefusal[gi] = want === 0 ? reason : null;
  ```
  The reason is refreshed every step, so a gate that refused and then re-opened forgets it.
- In the `else` branch (1059-1062), before the existing resets:
  ```ts
  // past the lip with the gate shut: say why, once, as the car passes it
  const past = t.delta(g.launch, car.index) * t.ds, why = this.gateRefusal[gi];
  if (why && !car.glideGate && this.state === 'racing' && past >= 0 && past < 60) this.events.push({ type: 'gateMissed', reason: why });
  this.gateRefusal[gi] = null;
  ```
  `t.delta(a, b)` is `forward(a, b)`, signed on closed routes, so `past` is the distance beyond the lip. A respawn behind the gate or leaving the 220 m window backwards gives `past < 0`, so nothing is said. `state === 'racing'` stops it after the finish.
- In `restore` (beside 1127-1128): `this.gateRefusal.fill(null);`. A rewind never reuses an old refusal; the next approaching step sets it again.

**When the lines play:** every `gateRefused*` line now plays once, as the car passes a lip that stayed shut. It no longer plays on the run-up, and never when the car then flies.

### C2. race.ts:1055: the warning only when the gate really drops

`if (reason && want === 0 && ahead < 120 && !this.gateWarned[gi]) {`

Once the car is on the kicker, the latch holds (`want = 1`), but the one-per-approach warning still fires. Japan's racing line goes from 25 to 21 m/s across the Koi Garden kicker, in the first career race, and the Volo's from 29 to 21 m/s. Today the HUD shows "Gate closed: Too slow" and the tone plays, and then the car flies. After the fix the HUD and the tone match the gate. The radio no longer listens to this event (C3). The existing gateOpen tests still hold: in each of them `want` is 0 when the warning fires.

### C3. main.ts:1019-1021: the radio speaks on `gateMissed`, by reason

Replace `case 'gate'` with the following. The HUD, audio and crowd still receive `gate`, at the top of `onRaceEvent`.
```ts
case 'gateMissed':
  // once the car is past the lip, so "stayed shut" is true. Not in a drift event: only drift
  // points count there, and the road under the flight is often a drift zone (the Ronda, Cannon Street)
  if (race.def.type !== 'drift') {
    const scope = this.radio.scope;
    if (e.reason === 'Bad angle') this.radio.scope = [...scope, 'angle'];
    this.radio.say('gateRefused', now, { cooldown: 25 });
    this.radio.scope = scope;
  }
  break;
```
All 9 drift events run on gate routes. In them, the advice "carry more speed" works against the score every lap. One example is Calima, where Tess's own start line sends drivers round the Ronda.

### C4. radio.ts and gen-voice.ts: a group for the angle (decision a)

- radio.ts:25-28: `gateRefused` keeps only `tess_gate_slow`, which also stays the plain group that tests/radio.test.ts's PLAIN list needs. Add:
  ```ts
  // main.ts adds the 'angle' scope when the gate refused on angle. A city's own refusal lines come
  // first, so they name both reasons or neither
  gateRefused_angle: [L('tess_gate_angle', 'tess', 'Square up to the ramp, or the gate stays shut.')],
  ```
- gen-voice.ts DELIVERY: add `gateRefused_angle: 'sighs'`. `baseRadioGroup` strips only city scopes, so without this entry the line would lose its [sighs].

The scope order is [event, route, city, 'angle'], and a city's line always wins. Every city line is now true for both reasons:

| Line | Where | Names | Verdict |
|---|---|---|---|
| `tess_gate_slow` | plain: every 'Too slow' miss, and any miss where no city line exists | speed | unchanged |
| `tess_gate_angle` | `gateRefused_angle`: 'Bad angle' misses where no city line exists | angle | text unchanged |
| `tess_jp_gate_refused_1` | japan-gates | both | unchanged |
| `tess_rm_gate_refused_1`, `_2` | rome-anello, rome-trionfi | both ("flat out and dead straight") | unchanged |
| `tess_gr_gate_refused_1` | greece-helios | both ("straight and fast") | unchanged |
| `tess_ny_gate_refused_1` | newyork-rainlight | both | unchanged |
| `tess_ev_gate_refused_1` | everest-windhorse | speed only | now both (section 2) |
| `tess_ww_refused_goldspur_1` | wildwest-goldspur | speed only | now both |
| `tess_ny_gate_refused_2` | newyork-lumen | speed only | now neither: "Cannon Street it is, then" |
| `tess_ve_gateRefused_1` | venice | speed only, and "brake now" | now neither |
| `tess_ww_refused_1` | wildwest-sundown | neither, but too long to be on time | shortened |
| `tess_md_refused_paseo_1`, `_anillo_1` | madrid-paseo, madrid-anillo | both | now neither: "Ronda it is, then" |

The shared lines are said at amazon-canopy, amazon-varzea, japan-lake, everest-basecamp, both baycity-fogline gates, baycity-lantern and greece-akropolis. Each of those gates has a kicker, so "the ramp" is right.

### C5. physics.ts: `folded` (decision b)

- VehicleEvents (37-50), after `glideEnd`: `/** with glideEnd 2: the wing folded in the air (over-banked); the car is still falling */ folded: boolean;`
- In the events literal (174): `folded: false`.
- In the over-bank branch (782-786), beside `ev.glideEnd = 2`: `ev.folded = true;`
- In `clearEvents` (1124-1126): `e.folded = false;`

These are clear of the owned lines (about 463 and 540). race.ts 857-859, which emits `glideEnd`, is inside the owned range 827-887 and is not touched: main.ts reads the flag from the car, the same way it already reads `.perfect`.

### C6. main.ts:1022-1029: what each flight end says (decision b)

```ts
case 'glideEnd': {
  // the vehicle's events still hold this step's flight end. A wing rescue puts the car back on the
  // road, so it says the reset lines. A ramp flight, or a wing folded in the air, says only the
  // plain lines: a city's landing lines name its wing gate and a touchdown. Ramp landings aren't
  // forced: the next gate's call can be playing (Greece's Stair Jump, 250 m before the Icarus lip)
  const ev = race.player.car.events, ramp = this.flightCue.via === 'ramp', plain = ramp || ev.folded;
  if (e.rescued) this.radio.say('respawn', now, { cooldown: 25 });
  else if (!(e.clean && ev.perfect && this.radio.say('landPerfect', now, { cooldown: 8, force: !ramp, plain }))) this.radio.say(e.clean ? 'glideClean' : 'glideRough', now, { cooldown: 8, force: e.clean && !ramp, plain });
  this.rig.bump(e.clean ? 0.25 : 0.6);
  break;
}
```
Do not touch the `launch` case that follows (1030-1043, the fly1 tip).

| Flight end | physics | Says |
|---|---|---|
| clean or perfect, gate | glideEnd 1 | `landPerfect` or `glideClean`, scoped, forced (unchanged) |
| clean or perfect, ramp | glideEnd 1 | the same, plain, **not forced** |
| rough touchdown at a gate: hard, soft off the asphalt, or misaligned | glideEnd 2 | the city's `glideRough` ("Rough landing, ...") or the shared one |
| rough touchdown off a ramp | glideEnd 2 | shared `glideRough` |
| fold in the air (over-bank) | glideEnd 2, folded | shared `glideRough`: "Messy one. Wings level, nose straight next time." |
| wing rescue: water, grass before landFromGate, or late | glideEnd 3 | `respawn` (city reset lines, all checked true after a rescue) |

Today a fold says "Heavy landing" one to two seconds before any touchdown, and a rescue says it after the car has been put back on the road. "Heavy" is also false for a soft rough landing (C6 plus the text edits fix this).

### C7. radio.ts + main.ts: only forced lines after the finish (decision c)

- radio.ts, in `Radio`: `/** set at the player's finish: from then on only forced lines play (the finish line, the results' follow-up). reset() clears it. */ finished = false;`
- `reset()`: add `this.finished = false;` (main.ts:530 calls it at every race setup).
- `say()`, after the `enabled` check: `if (this.finished && !opts.force) return false;`
- main.ts finish case: after the finish line, `this.radio.finished = true;`

On closed routes a cool-down AIDriver keeps driving the finished car (pace 0.7, no gates), while rivals keep racing. Today that can play, under the results sheet:
- the respawn lines (race.ts:384 is unguarded): `tess_reset_1`, `tess_ny_reset_1`, `tess_bay_reset_1`, `tess_gr_respawn_1` and the rest;
- the rivals' `flight_` and `bump_` lines;
- ring and ramp lines.

The forced results follow-up (main.ts:985, unlockCar or demoOffer) still plays.

### C8. careerRules.ts + main.ts: "P1 at sunset" (decision d)

careerRules.ts, beside `finishRadio`:
```ts
/** The hour the sun sets: render/tod.ts's sun rises at 6.2 h and is up for 12.9 h. */
export const SUNSET_HOUR = 19.1;

/** Whether the finish line may say "P1 at sunset" (the radio's 'sunset' scope): a race that ends
 *  within a quarter hour of sunset, with the sun within about 3 degrees of the horizon. Never a
 *  solo run: there's no P1 in one. */
export function sunsetFinish(type: EventType, hour: number): boolean {
  return isRace(type) && Math.abs(hour - SUNSET_HOUR) <= 0.25;
}
```
In main.ts's finish case (1081-1090), replace `const hour = this.race.hour; if (hour > 17.5 && hour < 20.5)` with `if (sunsetFinish(race.def.type, race.hour))`, and add `sunsetFinish` to the careerRules import (45-46). Update the comments at radio.ts:54 and :106 to "a race that ends within a quarter hour of sunset (careerRules.sunsetFinish)".

**Where the window comes from.** tod.ts puts the sun's elevation at 0.95·sin(π·(h − 6.2)/12.9) radians. At 18.85 h it is +3.3 degrees, and at 19.35 h it is −3.3 degrees. On a race win the leader is the player, so `race.hour` equals `sweep.to`. Race events near sunset:

| Event | sweep.to | Sun | Win line after the fix |
|---|---|---|---|
| japan-golden-gates | 19.1 | 0.0° | tess_win_2 |
| rome-oro | 19.3 | −2.7° | tess_win_2 |
| baycity-above-the-fog | 18.9 | +2.7° | tess_win_2 |
| wildwest-sundown-run | 19.15 | −0.7° | tess_win_2 |
| greece-helios-run | 19.08 | +0.3° | its own line (the event's scope wins) |
| madrid-hora-dorada | 18.7 | +5.3° | tess_win_1 (was tess_win_2) |
| venice-arrivo | 18.6 | +6.6° | tess_win_1 (was tess_win_2) |
| madrid-tormenta | 18.3 | +10.5°, storm | tess_win_1 (was tess_win_2) |
| venice-temporale | 17.8 | +16.9°, storm | tess_win_1 (was tess_win_2) |
| amazon-golden-canopy | 20.0 | −11.8° | tess_win_1 (was tess_win_2) |
| venice-ultimo-raggio (solo) | 19.0 | +1.3° | tess_win_1 (was tess_win_2) |

All four races that keep it have clear weather (cloud 0.2-0.25).

### C9. main.ts:1059: "Plenty of X left" only with plenty left (decision e)

```ts
else if (e.from === 1) this.radio.say('lostLead', now, { cooldown: 20, plain: race.totalLength - race.player.progress < 1500 });
```
Add a comment: "the cities' 'Plenty of lake left' lines only with 1500 m or more to go: about 36 s at these races' 40-42 m/s".

`totalLength − progress` is the player's remaining distance, on both open and closed routes. Inside the last 1500 m, the plain `tess_lost_1` ("Lost the lead. Stay on them.") plays.

This keeps `tess_jp_lost_1`, `tess_ww_lost_1` and `tess_md_lost_1` word for word, and fixes all three, plus Greece's, without recording new words.
- The Japan batch proposed new words, with a 400 m check as an alternative.
- The Wild West and Madrid batch proposed 1000 m (about 25 s).
- 1500 m keeps "plenty" honest on the shortest races (japan-gates is 2,952 m, so its line plays in the first half), and costs nothing, because the shared line is always true.

### C10. baycity/radio.ts:14: Bay City's fog line, for the right event

Rename the key `'glideClean_baycity-fogline'` to `'glideClean_baycity-above-the-fog'`. The text stays: "Clean. Did you see the fog pouring in under the towers?"
- In baycity-squall and the fogline time trial (which copies squall's sweep), the fog cover is 0.1-0.15 and its edge stays west of the towers. The line is false there, and those runs now fall back to the shared `glideClean` lines.
- It stays true in above-the-fog: cover 0.42 at the Gully landing and 0.86 at the Hollow.
- The tag stays [excited]: `baseRadioGroup` strips the event suffix.
- The p1 test (19 lines, `_baycity(-[a-z-]+)?$`), cities.test.ts and radio.test.ts accept the key.

### C11. gen-voice.ts DELIVERY: Mags's flight line

`flight_mags: 'excited'` becomes `'sarcastic'`.
- Mags never shouts (her brief), and the line sneers at show-offs.
- VOICE_LINES.md already lists its delivery as "dry, sarcastic".
- No `flight_mags_*` city group exists, so only `mags_flight_1` changes.

## 2. Text edits, file by file

Each edit gives the id, its group, its speaker if not Tess, and old → new characters. Delivery tags don't change unless a line says so.

### src/game/radio.ts (12 edits; 545 → 475)

- `tess_start_1` · start · 79 → 69
  - old: Sun is dropping fast. Drift to fill your nitro, then spend it on the straights.
  - new: Here we go. Drift to fill your nitro, then spend it on the straights.
  - why: the plain start plays in 6 runs. The sun is rising in amazon-buttress-ballet (8.0-9.2 h) and venice-acqua-alta (10.0-10.6 h), and long set in everest-starlight (21.2-22.0 h).
- `tess_start_3` · start · 53 → 52
  - old: Lights are out soon. Keep it tidy and chase that sun.
  - new: Lights are out soon. Keep it tidy and bring it home.
  - why: "chase that sun" is false at night (everest-starlight) and odd in the morning, afternoon and storm runs.
- `tess_wing_2` · boostFull · 48 → 26
  - old: Full nitro. Save a little for the last straight.
  - new: Full nitro. Make it count.
  - why: in the 9 drift events only the drift score counts. The other proposal ("Pick your straight and send it") repeats `tess_wing_1`, which alternates with this line.
- `tess_glide_1` · glideClean · 44 → 40
  - old: Beautiful landing! That is time in the bank.
  - new: Beautiful landing! That's how it's done.
  - why: in drift events a landing banks points, not time.
- `tess_rough_1` · glideRough · 50 → 48
  - old: Bit heavy on the landing. Nose straight next time.
  - new: Messy one. Wings level, nose straight next time.
  - why: with C6 this is what a mid-air fold says, before any landing. It also plays after ramp rough landings and after gate rough landings in cities with no line of their own, where a rough landing can be soft (off the asphalt) or misaligned rather than heavy. "Wings level" is the advice for a fold.
- `tess_lost_1` · lostLead · 35 → 28
  - old: Lost the lead. Plenty of road left.
  - new: Lost the lead. Stay on them.
  - why: position changes count right up to the line. With C9 this is the line for the last 1500 m everywhere.
- `tess_podium_1` · podium · 44 → 39
  - old: Podium. Close, but only the win moves us on.
  - new: Podium. Close, but we came for the win.
  - why: "only the win moves us on" is false outside the career, with Open all events, and in the final event.
- `tess_finish_1` · finish · 51 → 48
  - old: Over the line. We will find the time, run it again.
  - new: Not this time. There's more in it, run it again.
  - why: a sunset run lost to the sun ends short of the line (race.ts:421-425), and a drift below Gold is about points. The new text is true for a time trial without a new best, P4-6 outside the career, a sunset loss and a drift miss.
- `celeste_flight_1` · flight_celeste · Celeste · 27 → 27
  - old: Textbook flight. Your move.
  - new: Textbook launch. Your move.
  - why: `flight_<rival>` fires at the rival's take-off, before there is a flight to judge.
- `tess_career_win_1` · careerWin · 38 → 36
  - old: That's the win. The next race is open.
  - new: That's the win. The next one's open.
  - why: in 20 of the 49 career wins that open the next event, that event is a drift, sunset or time-attack event, not a race.
- `tess_career_retry_1` · careerRetry · 41 → 32
  - old: Only the win moves us on. Again, cleaner.
  - new: Not the win yet. Again, cleaner.
  - why: false from the third drift loss (the results offer the next event), with Open all events, and in the final event.
- `nyx_pass_1` · passed_nyx · Nyx · 35 → 30
  - old: Too slow. Sun is going down on you.
  - new: Too slow, sweetheart. Keep up.
  - why: it plays at any hour: the morning in rome-trionfo, the storm in venice-temporale, night in venice-notte-dei-fuochi. Section 3 explains the choice between the two proposals.
- **Group move:** `tess_gate_angle` moves to the new `gateRefused_angle` group (C4); its text is unchanged.
- **Tag:** `mags_flight_1` changes from [excited] to [sarcastic] (C11); its text is unchanged.
- **Unchanged, but plays differently:**
  - `tess_win_2`: four races only (C8);
  - `tess_gate_slow`: only at the lip (C1, C3);
  - `tess_reset_1`: also after a wing rescue, never after the finish (C6, C7);
  - `tess_land_perfect_1` and the `glideClean` lines: not forced after a ramp landing (C6).

### src/cities/japan/radio.ts (3 edits; 179 → 165)

- `tess_jp_zone_1` · driftZone_japan-gates · 56 → 48
  - old: Bamboo Esses! Every slide counts double up to the gates.
  - new: Bamboo Esses! Every slide counts double in here.
  - why: the zone ends 30 m before the Thousand Gates, the torii tunnel. But "gates" is also the HUD's word for the wing gate, and this is the first career race.
- `tess_jp_rough_gates_1` · glideRough_japan-gates · 76 → 76
  - old: Heavy landing, and the drop to the lake starts right there. Settle it first.
  - new: Rough landing, and the drop to the lake starts right there. Settle it first.
  - why: decision (b). A rough landing can be soft or misaligned.
- `dario_jp_pass_1` · passed_dario_japan · Dario · 47 → 41
  - old: Did you see that slide? Even the koi applauded!
  - new: Did you see that? Even the koi applauded!
  - why: `passed_dario` fires for any place lost to him, on a straight or during the player's reset.
- **Unchanged:**
  - `tess_jp_gate_refused_1`: names both reasons, now said at the lip;
  - `tess_jp_lost_1`: now only with 1500 m or more to go (C9);
  - `tess_jp_reset_1`: true after a rescue.

### src/cities/amazon/radio.ts (7 edits; 361 → 308)

- `tess_amz_crown_start_1` · start_amazon-sun-in-the-crown · 73 → 68
  - old: See the big tree at the end of the straight? Beat the sun into its crown.
  - new: See the big tree right of the straight? Beat the sun into its crown.
  - why: the Mother Tree moved to (430, −415). From the line it is about 21 degrees right of the straight, not at its end. The new text matches the event blurb.
- `tess_amz_glide_1` · glideClean_amazon-canopy · 51 → 43
  - old: Right past the falls. Tell me you saw that rainbow.
  - new: Right past the falls! Tell me you saw that.
  - why: "that rainbow" is false in at least one run. In amazon-buttress-ballet the sun is ESE and 31 degrees up at the Leap, so the spray sheet is 45-145 degrees from the antisolar point, and the primary bow needs 40.6-42.3 degrees.
- `tess_amz_respawn_1` · respawn_amazon · 40 → 39
  - old: No rails out here. Back on the road, go!
  - new: The jungle bites. Back on the road, go!
  - why: most of both routes have rails, and every wall stays (OPEN_EDGES is false). This line now also follows a wing rescue.
- `tess_amz_night_win_1` · win_amazon-firefly-night · 64 → 47
  - old: Five laps in the dark and not one swim. The Sumaúma Cup is ours!
  - new: Five laps into the dark, and the night is ours!
  - why:
    - the cup counts three races, and with Open all events it can still be undecided;
    - a Lily Lagoon rescue can still win, so "not one swim" can be false;
    - lap 1 runs 18.6-19.2 h, so the race starts before dark;
    - it drops the TTS-risky "Sumaúma".
- `tess_amz_ramp_1` · rampAhead_amazon · 61 → 52
  - old: Ramp ahead. Land it straight: half these roads have no edges.
  - new: Ramp ahead. Land it straight and the burst is yours.
  - why: both first ramps (the Hollow Jump and the Root Hop) have rails, and a clean ramp landing pays the burst. This is not `tess_ramp_1`, the line the gameplay workflow owns.
- `nyx_amz_flight_1` · flight_nyx_amazon-canopy · Nyx · 41 → 33
  - old: Mind the edge. Oh, wait, there isn't one.
  - new: Jungle looks better from up here.
  - why: `flight_<rival>` also fires for ramp launches that have rails. A code fix (plain lines for ramp launches) would break Bay City's lines, and it sits in the owned launch case.
- `dario_amz_flight_1` · flight_dario_amazon-canopy · Dario · 31 → 26
  - old: Past the waterfall! Bellissimo!
  - new: Jungle flight! Bellissimo!
  - why: the same trigger. Not every canopy launch passes the waterfall.

### src/cities/rome/radio.ts (3 edits; 131 → 127)

- `tess_rm_giostra_start_1` · start_rome-carosello · 61 → 58
  - old: Rome by night. Three drift zones, two laps, all of it lit up.
  - new: Rome by night. Three drift zones, two laps, lit monuments.
  - why: on rome-anello the lamp zones stop from s1250 to s2233: the Porta Capena zone and the Circus are dark on purpose. The batch's "monuments lit gold" is 2 characters longer than the original.
- `tess_rm_rough_1` · glideRough_rome · 47 → 43
  - old: Heavy landing. Settle it before the long right.
  - new: Rough landing. Easy through the long right.
  - why: decision (b), plus a new problem: on both routes the long right starts about 10 m after the landing, so "before the long right" comes too late.
- `dario_rm_pass_1` · passed_dario_rome · Dario · 23 → 26 (+3)
  - old: Ciao! My city, my line.
  - new: Ciao! My country, my line.
  - why: his bio says he is from "a Mediterranean harbour town" (roster.ts:34), so Rome isn't his city. Kept although longer: the shortest true fix.
- **Unchanged:**
  - `tess_rm_gate_refused_1` and `_2`: both reasons;
  - `tess_rm_reset_1`.

### src/cities/everest/radio.ts (6 edits; 345 → 321)

- `tess_ev_ascent_start_1` · start_everest-ascent · 59 → 57
  - old: Four kilometres of climbing. Save some nitro for the ledge.
  - new: Four kilometres of climbing. Save some nitro for the top.
  - why: the Sky Ledge is named nowhere the player sees. It is a run of hairpins where nitro is useless, and the Sky Gate glide skips it.
- `tess_ev_wing_windhorse_1` · gateAhead_everest-windhorse · 65 → 62
  - old: The gates are straight onto the kickers, so let the wing take it.
  - new: Gate ahead. Straight onto the kicker and let the wing take it.
  - why: the call plays once per gate, and each gate has its own 18 m kicker.
- `tess_ev_gate_refused_1` · gateRefused_everest-windhorse · 80 → 78
  - old: The gate stayed shut. Carry more speed up the ramp, the thin air won't help you.
  - new: The gate stayed shut. Square up and carry more speed, the thin air won't help.
  - why: it named speed only, and under (a) it must name both reasons.
- `tess_ev_zone_basecamp_1` · driftZone_everest-basecamp · 58 → 54
  - old: Drift zone. The snow forgives a wide line, so hang it out.
  - new: Drift zone. Every slide counts double, so hang it out.
  - why: no snow falls in basecamp-dawn or the basecamp time trial, the verge is dirt, and a wide line meets walls or gravel.
- `tess_ev_reset_1` · respawn_everest · 42 → 38
  - old: Back on the road. Plenty of mountain left.
  - new: Back on the road. Deep breath, and go.
  - why: R works any time while racing, even just below the Roof Col finish. The line also follows rescues now.
- `nyx_ev_pass_1` · passed_nyx_everest-starlight · Nyx · 41 → 32
  - old: Night's my time. Enjoy it while it lasts.
  - new: Night's my time. Try to keep up.
  - why: Nyx has just passed the player, so "enjoy it" points the wrong way. "Try to keep up" is from her casting sample.

### src/cities/venice/radio.ts (6 edits; 294 → 270)

- `tess_ve_start_raggio_1` · start_venice-ultimo-raggio · 54 → 47
  - old: Three Volos before the sun goes. Every one is a medal.
  - new: Three Volos before the sun goes. Fly every one.
  - why: medals come from the finishing time, not from Volos.
- `tess_ve_gateRefused_1` · gateRefused_venice · 51 → 44
  - old: Too slow for the Volo. The Punta's next: brake now!
  - new: No Volo. The long way round the Punta, then.
  - why:
    - "Bad angle" is the likely refusal here: the gate bears 111 degrees against a road heading of 90.
    - Under (a) the line plays at the lip, and the Punta hairpin starts about 4 m past it, so "brake now" is too late. The batch's "No Volo. The Punta's next: brake now!" fits only the old timing.
    - The HUD's "Gate closed" banner and the tone, at 70 m or less, stay the timely warning.
- `tess_ve_glideRough_1` · glideRough_venice · 53 → 49
  - old: Lean right as you cross the quay: the Molo runs east.
  - new: Rough one. Next time line up: the Molo runs east.
  - why: the line is said after the touchdown. "Lean right" is also wrong after over-correcting right.
- `tess_ve_win_fuochi_1` · win_venice-notte-dei-fuochi · 44 → 39
  - old: Ten cities. And you finished it on the Molo.
  - new: The finale. And you won it on the Molo.
  - why: with Open all events the finale can be won without the other nine cities.
- `tess_ve_gateAhead_1` · gateAhead_venice · 61 → 59
  - old: Kicker's up on the Zattere. Stay off the brakes till the lip!
  - new: Kicker's on the Zattere. Flat out from the turn to the lip!
  - why:
    - the call comes 250 m before the lip, inside the Zattere left turn, where the racing line brakes from 44 to 22 m/s;
    - new: the kicker rises only when the gate latches inside 220 m (or a rival wants it), so at the call "Kicker's up" can be false.
- `tess_ve_driftZone_ponte_1` · driftZone_venice-ponte · 31 → 32 (+1)
  - old: Porta di Terra. Drift the gate!
  - new: Porta di Terra. Drift the bends!
  - why: the zone starts at the arch, so at 41 m/s the car is through it before "the gate" is said, and "gate" is the HUD's word for the wing gate. The drifting happens in the two bends after the arch. The batch's "Drift both bends!" is one character longer than this.

### src/cities/newyork/radio.ts (6 edits; 366 → 344)

- `tess_ny_sunset_start_1` · start_newyork-arch-sunset · 63 → 61
  - old: The sun's racing you to the cliffs. Take both gates or it wins.
  - new: The sun's racing you to the cliffs. Fly the gates to beat it.
  - why: one gate is enough for Bronze, and a sunset win needs any medal.
- `tess_ny_gate_refused_2` · gateRefused_newyork-lumen · 55 → 48
  - old: The Leap stayed shut. Carry more speed up the approach.
  - new: The Leap stayed shut. Cannon Street it is, then.
  - why:
    - it named speed only;
    - under (a) it plays at the lip, and the Cannon Street zone starts 13 m later, so the new words say what comes next;
    - it names neither reason;
    - the batch's "Square up and carry more speed" is also true, but longer.
- `tess_ny_wing_lumen_1` · gateAhead_newyork-lumen · 64 → 60
  - old: The Leap is next: up the ramp beside the El and fly it straight.
  - new: The Leap is next. Flying it? Hit the ramp fast and straight.
  - why:
    - the call plays every lap of every Lumen run, including iron-steam, where Tess's start line says Cannon Street pays if you skip the Leap;
    - "fast and straight" names both checks.
- `tess_ny_final_nights_1` · finalLap_newyork-lumen-nights · 55 → 54
  - old: Last lap. The rain's stopped, but the road's still wet.
  - new: Last lap. The rain's easing, but the road's still wet.
  - why: rain is still about 0.14 on the last lap.
- `tess_ny_iron_start_1` · start_newyork-iron-steam · 84 → 82
  - old: Night under the El. Four corners a lap, and Cannon Street pays if you skip the Leap.
  - new: Night under the El. Four zones a lap, and Cannon Street pays if you skip the Leap.
  - why: the four are drift zones, and the Flyover isn't a corner (optional rewrite from the batch).
- `dario_ny_pass_1` · passed_dario_newyork · Dario · 45 → 39
  - old: Did you see that slide? Even the cabs honked!
  - new: Did you see that? Even the cabs honked!
  - why: new in this pass. It has the same problem as Japan's: any pass, not only a slide.
- **Unchanged:**
  - `tess_ny_gate_refused_1`: both reasons;
  - `tess_ny_reset_1`: never after the finish now (C7).

### src/cities/baycity/radio.ts (6 edits, plus the C10 key rename; 301 → 248)

- `tess_bay_zone_1` · driftZone_baycity-lantern · 43 → 37
  - old: Drift zone. Link every slide down the hill.
  - new: Drift zone. Link every slide in here.
  - why: the first zone (Lagoon Sweep) climbs. The downhill zone comes 35-40 s later, inside the 60 s cooldown.
- `tess_bay_lead_1` · lead_baycity · 55 → 46
  - old: You're in front. Keep it off the walls on the way down.
  - new: You're in front. Keep it clean and stay there.
  - why: the lead also changes on the level marina and promenade, where there are no walls.
- `tess_bay_boost_1` · boostFull_baycity-fogline · 57 → 40
  - old: Full nitro. Save it for the deck: it's a long way across.
  - new: Full nitro. Spend it on a long straight.
  - why: the bar refills after the deck, with the deck already behind.
- `dario_bay_flight_1` · flight_dario_baycity-fogline · Dario · 32 → 27
  - old: Flying over the fog! Fantastico!
  - new: Look at me fly! Fantastico!
  - why: the fog bank lies under none of his launch lines.
- `nyx_bay_flight_1` · flight_nyx_baycity-lantern · Nyx · 54 → 44
  - old: Steepest street in town, and I'm not even touching it.
  - new: Hills are for people who stay on the ground.
  - why: it also plays at the flat promenade kicker and at the Old Reservoir gate.
- `tess_bay_gate_1` · gateAhead_baycity-fogline · 60 → 54
  - old: Wing gate on the left lane. Line up straight and it's yours.
  - new: Wing gate on the left lane. Come in fast and straight.
  - why: the gate checks speed too (optional rewrite from the batch).
- `tess_bay_glide_1`: the key is renamed only (C10); its text is unchanged.

### src/cities/greece/radio.ts (9 edits; 586 → 544)

- `tess_gr_sunset_start_1` · start_greece-parthenon-sunset · 91 → 80
  - old: The sun goes behind the Parthenon at the end of lap two. Be on the Dig Ramp before it does.
  - new: The sun goes behind the Parthenon at the end of lap two. Be home before it does.
  - why: the deadline ends the run unless the car has finished, and the Dig Ramp is 257 m before the line. The new words match the win line.
- `tess_gr_glide_ring_1` · glideClean_greece-akropolis · 49 → 49
  - old: Over the lions and down into the Lykeion. Lovely.
  - new: Past the lions and down into the Lykeion. Lovely.
  - why: the lions stand before the Lion Leap's lip, and the glide flies away from them.
- `tess_gr_glide_rough_1` · glideRough_greece-akropolis · 65 → 65
  - old: Heavy landing, and the Lykeion bends come quick. Settle it first.
  - new: Rough landing, and the Lykeion bends come quick. Settle it first.
  - why: decision (b).
- `tess_gr_drift_helios_1` · driftZone_greece-helios · 55 → 53
  - old: Drift zone, and plenty of road to slide. Fill that bar.
  - new: Drift zone. Every slide counts double. Fill that bar.
  - why: the line plays at the 80 m Agora corner. The 400 m Skala comes inside the cooldown.
- `tess_gr_lost_lead_1` · lostLead_greece · 42 → 42
  - old: They got you. There's a whole island left.
  - new: They got you. Stay close and take it back.
  - why: never true on the Akropolis town circuit.
- `tess_gr_drift_ring_1` · driftZone_greece-akropolis · 73 → 67
  - old: Drift zone. The Propylaia bends are the long one: hold it all the way up.
  - new: Drift zone. Every slide counts double: hold it all the way through.
  - why: the long zone is the Lykeion sweep, and the line mostly plays at the Agora corner.
- `tess_gr_helios_win_1` · win_greece-helios-run · 61 → 45
  - old: First across the cove and first to the cape. What an evening.
  - new: First to the cape at sunset. What an evening.
  - why: "first across the cove" is false when the race is won by the cove road, or after the Icarus landing. The finish is at 19.08 h with the sun 0.3 degrees up.
- `tess_gr_ring_start_1` · start_greece-akropolis-ring · 96 → 93
  - old: Two laps round the Rock. Drift the Agora corner, climb through the gate, then fly the Lion Leap.
  - new: Two laps round the Rock. Drift the Agora corner, climb the Propylaia, then fly the Lion Leap.
  - why: "gate" is the HUD's word for the wing gate. Propylaia is already the city's word.
- `tess_gr_dawn_win_1` · win_greece-skala-dawn · 54 → 50
  - old: First to the cape, and the sun barely up. Nicely done.
  - new: First to the cape, the sun still low. Nicely done.
  - why: at the 7.1 h finish the sun is 11.8 degrees up.
- **Unchanged:**
  - `tess_gr_gate_refused_1`: both reasons;
  - `tess_gr_gate_ahead_helios_1`: the ramp landing no longer talks over it (C6);
  - `tess_gr_respawn_1`: never after the finish now (C7).

### src/cities/wildwest/radio.ts (7 edits; 404 → 368)

- `tess_ww_refused_1` · gateRefused_wildwest-sundown · 74 → 45
  - old: The gate stayed shut. Ledge, bridge, rim road: brake early for the bridge.
  - new: Gate stayed shut. Brake early for the bridge.
  - why: new with (a). The line now starts as the car passes the lip. The old words reach "brake early" about 3 s in, which is 70-130 m on at the 22-40 m/s of a refused car: at or past the bridge corner, 120-146 m after the lip. The new line gets there in about 1 s.
- `tess_ww_refused_goldspur_1` · gateRefused_wildwest-goldspur · 77 → 75
  - old: Gate stayed shut. Round the head of the gully, and carry more speed next lap.
  - new: Gate stayed shut. Round the gully head. The gate wants you square and fast.
  - why: it named speed only, and on the last lap there is no next lap.
- `tess_ww_rough_sundown_1` · glideRough_wildwest-sundown · 48 → 46
  - old: Heavy landing. Straighten it up before the arch.
  - new: Rough landing. Straighten it up for the Grade.
  - why: decision (b). Also, the car passes the arch 0.8-2.4 s after touchdown, before "before the arch" is said. The Sundown Grade comes next.
- `tess_ww_lead_1` · lead_wildwest · 72 → 71
  - old: You're out front. Keep it tidy on the rim: one slip and they're through.
  - new: You're out front. Keep it tidy from here: one slip and they're through.
  - why: Goldspur has no rim, and on the sprint the rim is behind the car for the last third.
- `nyx_ww_pass_1` · passed_nyx_wildwest · Nyx · 32 → 32
  - old: Sun in your eyes? Mine are fine.
  - new: Dust in the eyes? Mine are fine.
  - why: Nyx races at sundown, before sunrise and at night, all on dry desert runs.
- `dario_ww_pass_1` · passed_dario_wildwest · Dario · 54 → 53
  - old: A slide like that deserves a whole saloon of applause!
  - new: A pass like that deserves a whole saloon of applause!
  - why: any pass, not only a slide.
- `celeste_ww_pass_1` · passed_celeste_wildwest · Celeste · 47 → 46
  - old: Patience, like water in a wash. Smooth is fast.
  - new: Patience, like water on stone. Smooth is fast.
  - why: water in a desert wash comes as a sudden flood, not patiently. The batch's other proposal was 7 characters longer.
- **Unchanged:** `tess_ww_lost_1` (C9).

### src/cities/madrid/radio.ts (9 edits; 510 → 417)

- `tess_md_refused_paseo_1` · gateRefused_madrid-paseo · 71 → 40
  - old: The gate stayed shut. Square up in the right lane and carry more speed.
  - new: The gate stayed shut. Ronda it is, then.
  - why: under (a) the line plays at the lip, and on both routes the Ronda drift zone starts within a few metres of it. The new words say what comes next and name neither reason. The Paseo batch kept its words (true after a real miss) and offered these as optional. Using one text for both gates saves 31 characters each.
- `tess_md_refused_anillo_1` · gateRefused_madrid-anillo · 71 → 40
  - old: The gate stayed shut. Square up in the right lane and carry more speed.
  - new: The gate stayed shut. Ronda it is, then.
  - why: as above. Also, in Calima the old line sighed every lap at drivers taking the Ronda on Tess's own advice; with C3 drift events now have no refusal line at all.
- `tess_md_glide_anillo_1` · glideClean_madrid-anillo · 47 → 41
  - old: Over the pitch again. The whole stand stood up.
  - new: Over the pitch! The whole stand stood up.
  - why: "again" is false on the first clean glide of a run.
- `tess_md_rough_paseo_1` · glideRough_madrid-paseo · 60 → 60
  - old: Heavy landing, and the underpass is coming. Settle it first.
  - new: Rough landing, and the underpass is coming. Settle it first.
  - why: decision (b). The rest is on time: the underpass comes 1.0 s after a rough touchdown at 72 m/s.
- `tess_md_rough_anillo_1` · glideRough_madrid-anillo · 49 → 45
  - old: Heavy landing. Settle it before the Coso hairpin.
  - new: Rough landing. Easy through the Coso corners.
  - why: decision (b). The Coso corners are two 84-degree rights, not a hairpin, and the first is 40-80 m after the landing.
- `tess_md_lastlap_1` · finalLap_madrid-anillo · 45 → 43
  - old: Last lap. One more time through the cauldron.
  - new: Last lap. One more time round the cauldron.
  - why: in Calima the best drift scores go round the Ronda instead of through the stadium.
- `tess_md_reset_1` · respawn_madrid · 49 → 44
  - old: Reset. Breathe. The stadium isn't going anywhere.
  - new: Reset. Breathe. Madrid isn't going anywhere.
  - why: on most of the Paseo the stadium is behind the car.
- `celeste_md_pass_1` · passed_celeste_madrid · Celeste · 43 → 38
  - old: Patience. Even the sun takes its time here.
  - new: Patience. Nothing in Madrid is rushed.
  - why: she races only Tormenta (sun hidden) and Noche (night).
- `tess_md_ultimo_start_1` · start_madrid-ultimo-sol · 75 → 66
  - old: The sun's on the hills across the river. When it's gone, so is the run. Go.
  - new: The sun's low across the river. When it's gone, so is the run. Go.
  - why: at GO the sun is about 6 degrees above the hills.
- **Unchanged:**
  - `tess_md_lost_1` (C9);
  - `tess_md_ramp_anillo_1`: owned by the gameplay workflow.

## 3. Where the batches disagreed (decision e)

- **nyx_pass_1.**
  - The proposals: "Too slow, sweetheart. Keep up." and "Too slow. Catch me if you can." Both are 30 characters and both are true at every hour.
  - Chosen: "Too slow, sweetheart. Keep up." "Too slow, sweetheart" and "keep up" both come from Nyx's own casting sample (gen-voice.ts:64), while "Catch me ... if you can" is Pia's sample.
- **tess_win_2's window.** The proposals were 18-19.5 h and 17.5-20.5 h. Both play the line in madrid-hora-dorada (sun +5.3 degrees), venice-arrivo (+6.6) and madrid-tormenta (+10.5, a storm). C8 derives the window from tod.ts instead.
- **The gate split.**
  - Proposals: one batch scoped both reasons (`gateRefused_slow` and `_angle`, which empties the plain group the tests need); another moved only the angle; a third added `gateMissed`; Japan's added the 1055 fix.
  - Chosen (C1-C4): all of them together, with only `angle` as a scope.
  - "Forget the refusal if the gate reopens" is covered: the reason is refreshed every step.
- **Respawn after the finish.** A guard on the respawn case would leave the rivals' flight and bump lines and the ring and ramp lines playing under the results. C7 stops all of them.
- **Glide end.**
  - Proposals: text only, a `fell` flag to stay silent, an over-bank flag, and unforced ramp landings.
  - Chosen: the over-bank flag (C5) and unforced ramp landings (C6). A rescue says the reset lines instead of staying silent: the reset lines are true there, and the HUD's "Wing rescue" toast already shows.
- **Lost lead.** Japan proposed new words. Wild West and Madrid proposed a code check at 1000 m. C9 uses the code check at 1500 m and keeps the words.
- **Venice refusal.** "No Volo. The Punta's next: brake now!" fits only the old warning timing; C1 moves the line to the lip.
- **Madrid's two refusal lines.** One text for both (see the Madrid section).
- **Porta di Terra, Rome by night, Celeste in the Wild West, Ultimo Sol:** the shortest of the true proposals, adjusted where they ran longer than the original.

## 4. New problems found in this pass

1. **Venice's gate call says "Kicker's up"** 250 m out, but the kicker rises only inside 220 m, when the gate latches. Fixed in the text.
2. **Rome's long right starts at the landing**, so "Settle it before the long right" is late. Fixed in the text.
3. **"Heavy" is false for a soft rough landing.** glideEnd 2 also covers a soft touchdown off the asphalt and a misaligned one. All four city "Heavy landing" lines now say "Rough".
4. **`dario_ny_pass_1` says "slide"**, the same problem as Japan's. Fixed in the text.
5. **Chatter after the finish** goes beyond the respawn line: rival flights and bumps, rings and ramps. Fixed by C7.
6. **The lip timing makes two city lines late.** Wild West Sundown (74 characters before the bridge) and Venice ("brake now" 4 m before the hairpin). Both shortened.
7. **Drift events.** All 9 run on gate routes, and the refusal advice works against the score there. Fixed by C3.
8. **A forced ramp landing line can talk over a gate call.** playVoice never stops a clip. Greece's batch found one case; it can happen wherever a ramp lands within 250 m of a gate. Fixed by C6.

## 5. Tests to add or change

Run only these, one worker each, plus `npm run typecheck`:
`npx vitest run tests/radio.test.ts tests/gateOpen.test.ts tests/flightControls.test.ts tests/careerRules.test.ts tests/sponsorDryRun.test.ts tests/voiceLines.test.ts tests/cities/baycity/p1.test.ts tests/cities.test.ts --maxWorkers=1`.
The Venice and Madrid key tests can't change: no key moves there.
tests/sponsorDryRun.test.ts plans voice jobs with the network stubbed, as it already does: no request leaves the machine.

- **tests/radio.test.ts**
  - `SCOPES` (line 19): add `'angle'`.
  - New: "says why the gate stayed shut".
    - `radio('japan-mirror-dawn', 'japan-lake', 'japan')` says `tess_gate_slow`.
    - Adding `'angle'` to that scope says `tess_gate_angle`.
    - `radio('japan-golden-gates', 'japan-gates', 'japan', 'angle')` says `tess_jp_gate_refused_1`, because a city's line beats the angle.
  - New: "after the finish only forced lines play, until the next race".
    - With `r.finished = true`, `say('respawn', 0)` and `say('flight_mags', 5)` return false, and `say('unlockCar', 10, { force: true })` returns true.
    - After `r.reset()`, `say('respawn', 20)` returns true.
  - The sunset test (49-58) stays as it is.
- **tests/gateOpen.test.ts**
  - Add a helper `runPast(from, speed, kickerSpeed = speed, beyond = 70)`, like `runUp`, with these differences:
    - it holds `kickerSpeed` once `t.forward(gate.kickFrom, car.index) >= 0`;
    - it stops holding the speed once the car is airborne or gliding;
    - it runs until the car is `beyond` m past the lip;
    - besides the gate events, it records `missed: <reason>` (gateMissed) and `glide` (glideStart).
  - "A gate that refuses says why once, as the car passes the lip": `runPast(50, gate.minSpeed + 1)` gives `['shut: Too slow', 'missed: Too slow']`.
  - "An open gate says nothing at the lip": `runPast(50, gate.minSpeed + 3)` gives `['open', 'glide']`.
  - "A gate held on the kicker never says it shut": `runPast(120, gate.minSpeed + 1, gate.minSpeed - 3)` gives `['open', 'glide']`. This is the 25 → 21 m/s racing line. Without C2 it also gives `'shut: Too slow'`.
- **tests/flightControls.test.ts**
  - In the over-bank test (142-215), record `car.events.folded` beside `triggerEnd` (164) and expect `true` for both A and D.
  - In the neutral-glide test, record it beside `landEnd` (47) and expect `false`.
- **tests/careerRules.test.ts**: new "says P1 at sunset only for a race that ends near sunset". Import `EVENTS` and `sunDirection` from `../src/render/tod`.
  - `sunDirection(SUNSET_HOUR).y` is close to 0 (to 9 places), `sunDirection(SUNSET_HOUR - 0.25).y` is above 0, and `sunDirection(SUNSET_HOUR + 0.25).y` is below 0.
  - `EVENTS.filter((e) => sunsetFinish(e.type, e.sweep.to)).map((e) => e.id).sort()` equals `['baycity-above-the-fog', 'greece-helios-run', 'japan-golden-gates', 'rome-oro', 'wildwest-sundown-run']`.
  - `sunsetFinish('sunset', 19.1)` and `sunsetFinish('timeattack', 19.1)` are false.
  - `sunsetFinish('sprint', 18.7)` is false.
  - Don't test exactly 18.85 or 19.35: floating point decides those.
- **tests/sponsorDryRun.test.ts**, beside the spot checks at 151-156: `expect(byId.tess_gate_angle.tag).toBe('[sighs] ')` and `expect(byId.mags_flight_1.tag).toBe('[sarcastic] ')`.
- **tests/voiceLines.test.ts**: no code change. VOICE_LINES.md must change with the lines (section 6).
- **No change needed in:**
  - tests/cities/baycity/p1.test.ts (19 lines, and the key regex accepts the rename);
  - tests/cities/venice.test.ts and madrid.test.ts (no key changes there);
  - tests/cities/amazon.test.ts (13 groups, structure only);
  - tests/cities.test.ts:76-87.

## 6. VOICE_LINES.md

Six rows change. The table checks text, speaker and length.

| id | Line | Characters |
|---|---|---|
| `tess_start_1` | Here we go. Drift to fill your nitro, then spend it on the straights. | 69 |
| `tess_wing_2` | Full nitro. Make it count. | 26 |
| `tess_podium_1` | Podium. Close, but we came for the win. | 39 |
| `celeste_flight_1` | Textbook launch. Your move. | 27 |
| `tess_career_win_1` | That's the win. The next one's open. | 36 |
| `tess_career_retry_1` | Not the win yet. Again, cleaner. | 32 |

- The total becomes **"Total: 19 lines, 729 characters."** (was 777).
- `tess_ramp_1`'s row belongs to the gameplay workflow. If its text changes too, add its difference to the total.
- `mags_flight_1`'s Delivery column already says "dry, sarcastic", which C11 now matches.
- Optional: `tess_start_1`'s "steady, a little urgency" becomes "steady, upbeat", since the sun is gone.
- The other edited lines aren't in this file, which lists only the nitro, flight, career and time-trial lines.

## 7. Character counts and merge care

| File | Edits | Before | After |
|---|---|---|---|
| src/game/radio.ts | 12 | 545 | 475 |
| amazon | 7 | 361 | 308 |
| japan | 3 | 179 | 165 |
| rome | 3 | 131 | 127 |
| everest | 6 | 345 | 321 |
| venice | 6 | 294 | 270 |
| newyork | 6 | 366 | 344 |
| baycity | 6 | 301 | 248 |
| greece | 9 | 586 | 544 |
| wildwest | 7 | 404 | 368 |
| madrid | 9 | 510 | 417 |
| **Changed lines** | **74** | **4,022** | **3,587** |
| **Whole radio (227 lines)** | | **12,797** | **12,362** |

These are plain-text counts, without delivery tags. The only tag that changes is Mags's: "[excited] " becomes "[sarcastic] ", 2 characters more. So the bake sends about 433 fewer characters than planned.

**Merge care**
- Lines touched:
  - race.ts: 85, 196-198, 238-240, 1044-1062 and 1127-1128;
  - main.ts: 45-46, 1019-1029, 1059 and 1081-1090;
  - physics.ts: 42-43, 174, 786 and 1126.
  - None is in the owned ranges: race.ts 160-164, 474-486 and 827-887; main.ts about 866, 888 and 1036-1044; physics.ts about 463 and 540.
- `tess_ramp_1`, `tess_ve_rampAhead_ponte_1` and `tess_md_ramp_anillo_1` are not edited.
- gen-voice.ts DELIVERY (C4, C11) and VOICE_LINES.md may also be edited on integrate/w1-tools. Merge by hand and recount the VOICE_LINES.md total after both land.
- Docs that will be stale but that no test reads:
  - docs/cities/FRAMEWORK.md's Japan radio table (rows for `tess_jp_rough_gates_1`, `tess_jp_zone_1` and `dario_jp_pass_1`);
  - docs/cities/baycity/GAMEPLAY.md:835 (the 17.5-20.5 h sunset window).
  - Refresh them in the same docs commit, or leave them as design history.
- Bake only after these changes land, so every line is recorded once with its final text and tag.
