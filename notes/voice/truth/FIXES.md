# Radio line fixes (line-truth audit, checked against a4efe414; re-check line numbers on the final head)

Source of truth for every detail: voice/truth/final-result.json (each batch: check.issues, verdict.confirmed, verdict.missed, verdict.summary).

KNOWN OVERLAPS to reconcile (two batches proposed different finals):
- nyx_pass_1: "Too slow, sweetheart. Keep up." vs "Too slow. Catch me if you can." (problem: "Sun is going down on you" plays at any hour)
- tess_win_2: sunset scope only for races; hour window 18-19.5 vs 17.5-20.5 (check tod.ts sunset 19.1 and each sunset event sweep)
- gateRefused split (slow/angle): shared-amazon and japan batches agree on scope approach; wildwest-madrid adds a gateMissed event; japan adds race.ts:1055 warning only when the kicker really drops. Merge them into one coherent design.
- respawn after finish: main.ts respawn case guarded by !race.player.finished (newyork batch, covers shared tess_reset_1 too)
- glide end: shared tess_rough_1 became text; wildwest-madrid proposes a glideEnd `fell` flag; greece proposes an overbank flag (physics.ts:782-786); newyork proposes not forcing ramp-flight landing lines. Pick one design.


## shared-amazon

Summary: Checked all 57 lines in shared + Amazon. My own replay of Radio.pick over all 70 runs (50 events and 20 time trials) produced the same run list as the other agent for every line. All 21 flagged problems are real; none refuted.

12 fixes are right as proposed: tess_start_1, tess_start_3, tess_glide_1, tess_lost_1, tess_win_2 (code), tess_podium_1, tess_finish_1, mags_flight_1 (delivery tag), tess_career_retry_1, tess_amz_crown_start_1, tess_amz_glide_1, tess_amz_ramp_1.

9 fixes are changed:
1. Gate pair (tess_gate_slow, tess_gate_angle): the proposed code empties the plain gateRefused group, which breaks tests/radio.test.ts. Corrected code keeps tess_gate_slow as the plain group, adds a 'gateRefused_angle' group used only for 'Bad angle', plus a DELIVERY entry and the 'angle' scope in the test.
2. tess_rough_1: rescue -> respawn still leaves the line playing mid-air when an over-banked wing folds (physics.ts:782-794) and after a soft off-asphalt landing. New words 'Messy one. Wings level, nose straight next time.' are true in every case; the main.ts guard is optional but recommended, since it also fixes the 7 cities' 'Heavy landing' lines.
3. nyx_amz_flight_1 and dario_amz_flight_1: the main.ts:1034 plain-for-ramps code would break Bay City's 'Steepest street' line (written for the Cable Drop kicker), so both get text fixes instead.
4. nyx_pass_1 and tess_amz_respawn_1: the proposed words were longer than the originals; shorter true versions given.
5. tess_wing_2: the proposed words duplicate tess_wing_1; better words given.
6. tess_amz_night_win_1: 'in the dark' becomes 'into the dark'.

Missed: tess_career_win_1 says 'The next race is open', but in 20 of 49 cases the next event is a drift, sunset or time-attack event.

Minor, no action needed:
- celeste_flight_1 'Textbook flight' is said at take-off; 'Textbook launch. Your move.' would be exact at the same length.
- On closed routes the cool-down pilot can respawn the finished player, and that fires the respawn line after the finish. A guard of if (!race.player.finished) at main.ts:1074 would stop it. This affects every respawn line.

The worktree is unchanged. Verdicts are in /tmp/claude-0/s/739445758018/scratchpad/voice/truth/shared-amazon.verify.tsv (57 rows: my verdict, final fix kind, text, code, scope and note per line).


### Confirmed

- **tess_start_1** [text] final: Here we go. Drift to fill your nitro, then spend it on the straights.
  note: 'Sun is dropping fast' is false in amazon-buttress-ballet (8.0-9.2 h) and venice-acqua-alta (10.0-10.6 h), where the sun is rising, and in everest-starlight (21.2-22.0 h, after the 19.1 h sunset). The fix is true in all 6 runs. No delivery tag (start). 69 chars, was 79.

- **tess_start_3** [text] final: Lights are out soon. Keep it tidy and bring it home.
  note: 'chase that sun' is false at night in everest-starlight and odd in the morning, afternoon and storm runs. The fix is true in all 6 runs. 52 chars, was 53.

- **tess_wing_2** [text] final: Full nitro. Make it count.
  note: Problem confirmed: a drift event's medal is the drift score only (race.ts:1155-1157), so 'save a little for the last straight' is pointless in the 9 drift events. The proposed 'Full nitro. Pick your straight and send it.' repeats tess_wing_1's advice (both lines are in boostFull and alternate) and still points at straights. 'Full nitro. Make it count.' is true in all 67 runs. [excited] kept. 26 chars, was 48.

- **tess_gate_slow** [code] final: Same change as tess_gate_angle. This line stays the only line in the plain gateRefused group.
  note: Known issue confirmed: main.ts:1020 drops e.reason, and race.ts:1024/1028 only ever give 'Too slow' or 'Bad angle'. The proposed fix moves BOTH lines out of gateRefused. That leaves RADIO.gateRefused undefined, so tests/radio.test.ts 'is all plain with no scope...' fails (PLAIN lists gateRefused at :14). The corrected fix keeps this line as the plain fallback.

- **tess_gate_angle** [code] final: src/game/radio.ts: leave tess_gate_slow alone in gateRefused and add a group 'gateRefused_angle': [L('tess_gate_angle', ...)]. src/main.ts:1020: if (!e.open && e.reason) { const scope = this.radio.scope; if (e.reason === 'Bad angle') this.radio.scope = [...scope, 'angle']; this.radio.say('gateRefused', now, { cooldown: 25 }); this.radio.scope = scope; } City gateRefused_<event|route|city> groups are still tried first, the same way 'sunset' is at :1085. scripts/gen-voice.ts:98 DELIVERY: add gateRefused_angle: 'sighs' (without it the line loses [sighs], because baseRadioGroup only strips event, route, city and 'sunset' suffixes). tests/radio.test.ts:19: add 'angle' to SCOPES.
  note: With the change, a 'Too slow' refusal always plays tess_gate_slow and a 'Bad angle' refusal always plays tess_gate_angle. tests/sponsorDryRun.test.ts still passes because it reads DELIVERY. Fallback with no code change: make both lines name both causes, e.g. 'Gate's shut. Come in faster and straighter.'

- **tess_glide_1** [text] final: Beautiful landing! That's how it's done.
  note: 'time in the bank' is odd in the 9 drift events, which score points only. The fix is true in all 66 runs. 40 chars, was 44.

- **tess_rough_1** [text] final: Messy one. Wings level, nose straight next time.
  note: The problem is bigger than reported. glideEnd 2 also fires in mid-air: holding A/D at full for about 0.9 s banks the wing past 60 deg (physics.ts:782-794; flightRoll' = 1.5*steer - 0.55*roll), it folds, and 'Bit heavy on the landing' plays while the car is still falling. A rough landing also includes a soft touchdown just off the asphalt (physics.ts:1014, 1020-1025), where 'heavy' is wrong. The proposed code (rescue -> respawn) fixes neither case. The new words are true for every unclean flight end (rough landing, mid-air fold, rescue), with or without the optional code. glideRough has no delivery tag. 48 chars, was 50.

- **tess_lost_1** [text] final: Lost the lead. Stay on them.
  note: Position events fire right up to the line (race.ts:645-662 has no distance check), so 'Plenty of road left' can be false. The fix is true in all 17 race runs. [calm] kept. 28 chars, was 35.

- **tess_win_2** [code] final: src/main.ts:1085: if (isRace(this.race.def.type) && hour > 18 && hour < 19.5) this.radio.scope = [...scope, 'sunset']; (isRace is already imported at main.ts:29; update the comment at :1082).
  note: Verified. On a win the leader is the player, so race.hour = sweep.to. The line still plays in japan-golden-gates (19.1), rome-oro (19.3), baycity-above-the-fog (18.9), wildwest-sundown-run (19.15), madrid-hora-dorada (18.7), madrid-tormenta (18.3) and venice-arrivo (18.6). It stops in amazon-golden-canopy (20.0), venice-temporale (17.8) and solo venice-ultimo-raggio, which fall back to tess_win_1. No group other than win_sunset reads the 'sunset' scope.

- **tess_podium_1** [text] final: Podium. Close, but we came for the win.
  note: Also false in a case the other agent missed: the final career event, venice-notte-dei-fuochi, where careerNext is null and a win moves on to nothing. The fix is true in all 30 race runs. [happy] kept. 39 chars, was 44.

- **tess_finish_1** [text] final: Not this time. There's more in it, run it again.
  note: When the sun sets first, sunsetHit ends the run short of the line (race.ts:421-425), and on a replay finishRadio returns 'finish'. The fix is true for a time trial without a new best, P4-6 on a race replay, a sunset loss and a drift below Gold. 48 chars, was 51.

- **mags_flight_1** [code] final: scripts/gen-voice.ts:106: flight_mags: 'sarcastic'. There is no flight_mags_* city group, so only this line changes.
  note: Delivery only. The words are true, but [excited] clashes with Mags's brief (she never shouts) and with a line that sneers at show-offs.

- **tess_career_retry_1** [text] final: Not the win yet. Again, cleaner.
  note: 'Only the win moves us on' is false in three cases: from the 3rd drift loss, when the results offer to open the next event; with 'Open all events' on; and in the final career event. The fix is true in every careerRetry case. [calm] kept. 32 chars, was 41.

- **nyx_pass_1** [text] final: Too slow, sweetheart. Keep up.
  note: Known issue confirmed. The proposed 'Too slow, sweetheart. Try to keep up.' is longer (37 chars, was 35). 'Too slow, sweetheart. Keep up.' is 30 chars, comes from her brief's own sample line, and is true in all 12 runs. [mischievously] kept.

- **tess_amz_crown_start_1** [text] final: See the big tree right of the straight? Beat the sun into its crown.
  note: Confirmed by DECISIONS.md 'M3 Mother Tree move': the tree moved to (430, -415). From the line (92, 470) it is 338 m to the right and 885 m ahead, about 21 deg right of the straight, in the open strip right of the gantry post. The fix matches the blurb at events.ts:48. 68 chars, was 73.

- **tess_amz_glide_1** [text] final: Right past the falls! Tell me you saw that.
  note: Recomputed independently. In buttress-ballet the player reaches the Leap at about 8.65 h with the sun ESE, 31 deg up. The antisolar point is WNW below the horizon while the glide heads east, so the bow sheet sits about 45-145 deg from it. The primary bow needs 40.6-42.3 deg (fallsWater.ts:290-296), so there is none, at most a brief faint secondary. In cloudburst, cloud and rain cut the bow's strength to about 0.18-0.5. The fix is true in all 4 runs. [excited] kept. 43 chars, was 51.

- **tess_amz_respawn_1** [text] final: The jungle bites. Back on the road, go!
  note: Problem confirmed. During a race a reset comes only from the R key or the demo pilot (race.ts:667-690). Most of both routes have rails, and with OPEN_EDGES false every wall stays. The proposed 'The jungle bit back. Back on the road, go!' is longer (42 chars, was 40) and claims something hit you. 'The jungle bites.' is a general truth anywhere in the city, including the beach, and also fits a wing rescue if the optional glideEnd code goes in. [calm] kept. 39 chars.

- **tess_amz_night_win_1** [text] final: Five laps into the dark, and the night is ours!
  note: Confirmed. The cup counts the three races (career.ts raceEvents/championshipDecided), and with 'Open all events' it can still be undecided. A Lily Lagoon rescue still lets the player win, so 'not one swim' can be false. Small tweak from the proposed 'in the dark' to 'into the dark': lap 1 runs 18.6-19.2 h, around the 19.1 h sunset, and the phrase echoes the start line. The finish is at 21.4 h. [excited] kept. 47 chars, was 64.

- **tess_amz_ramp_1** [text] final: Ramp ahead. Land it straight and the burst is yours.
  note: The line plays once, at the first ramp: the Hollow Jump (626) or the Root Hop (740), and both have rails. The fix is true at every ramp: a clean ramp landing (on asphalt, align < 0.35, vy > -9) pays the burst (physics.ts:1020-1023). [calm] kept. 52 chars, was 61.

- **nyx_amz_flight_1** [text] final: Jungle looks better from up here.
  note: Problem confirmed: main.ts:1034 plays flight_<rival> for ramp launches too, and the Hollow Jump and Turnstile Launch have rails. The proposed code fix (plain for ramp launches) is rejected because it breaks Bay City. 'flight_nyx_baycity-lantern' ('Steepest street in town...') was written for the Cable Drop kicker (baycity/routes.ts:30, PLATE(2680)); with plain it would play only at the Old Reservoir gate, where it is always false. The text fix is true at the Leap and all three canopy ramps. [mischievously] kept. 33 chars, was 41.

- **dario_amz_flight_1** [text] final: Jungle flight! Bellissimo!
  note: Same trigger as nyx_amz_flight_1, and the same reason to reject the code fix (Bay City regression). 'Jungle flight!' is true at every canopy launch, gate or ramp. [laughs] kept. 26 chars, was 31.


### Found by the verifier (missed by the checker)

- **tess_career_win_1** [text] text: [excited] That's the win. The next race is open.
  problem: careerWin plays on every first win that opens the next career event. In 20 of those 49 wins the next event is not a race: 9 drift events, 10 sunset runs and 1 time attack. The game's UI calls them events.
  false_in: odd after a first win in japan-plum-rain, amazon-golden-canopy (next: amazon-buttress-ballet, drift), amazon-cloudburst (next: amazon-sun-in-the-crown, sunset), rome-oro (next: time attack), rome-trionfo, rome-carosello, everest-basecamp-dawn, everest-ascent, newyork-steam-sunrise, newyork-arch-sunset, baycity-lamplighter, baycity-squall, wildwest-first-light, wildwest-prospectors-drift, madrid-hora-dorada, madrid-tormenta, greece-akropolis-ring, greece-noon-drift, venice-arrivo, venice-temporale
  fix: That's the win. The next one's open.
  evidence: careerRules.ts:251-255 finishRadio returns careerWin when o.career && opened. The career order comes from careerEvents() (CHAMPIONSHIPS); its next-event types are 29 race, 9 drift, 10 sunset and 1 time attack. The results note says '<Event name> is open' and the button says 'Next event' (main.ts:982, 1002). No city has a careerWin_* group, so the shared line plays in every case. 36 chars, was 38; [excited] kept.


## japan-rome-everest-venice

Summary: I confirmed all 16 lines the other agent flagged and all 4 shared known issues. I refuted none. In three cases I changed the fix:
- **tess_jp_zone_1** is only a clarity issue. The new text drops the end point, because 'torii' is a TTS risk and appears in no UI text.
- **tess_ev_ascent_start_1** now says 'save some nitro for the top'. 'The ledge' is a run of hairpins that the Sky Gate glide skips, and the gate needs no nitro.
- **tess_ve_win_fuochi_1** is shortened to 39 chars.

I found 6 missed problems:

1. **A code bug in race.ts:1055 that affects every gateRefused line in every city.** Once the car is on the kicker the gate stays latched, but the one-per-approach warning still fires. Tess says 'The gate stayed shut' and the HUD shows 'Gate closed: Too slow', then the car flies. The racing line is 25 -> 21 m/s across the kicker at Japan's Koi Garden gate, in the first career race, and 29 -> 21 m/s at the Volo. Fix: add `want === 0` to that condition. Reported on tess_jp_gate_refused_1 and tess_rm_gate_refused_1/_2. The fixes for tess_ev_gate_refused_1 and tess_ve_gateRefused_1 depend on it.
2. **Overbank folds in mid-air.** physics.ts:786 sets glideEnd 2 while the car is still flying, so 'Heavy landing…' plays before any landing (tess_jp_rough_gates_1, tess_rm_rough_1). Fix: a fold flag in physics.ts and race.ts, and main.ts:1022 skips the line on a fold. Fallback texts are given.
3. **Porta di Terra (tess_ve_driftZone_ponte_1).** The car is through the arch before 'Drift the gate!' is spoken. New text: 'Porta di Terra. Drift both bends!'

Residual caveat: a car refused before the kicker can straighten up, re-latch and fly. That happens most easily at the Volo, where re-opening needs 21.8 deg and driving straight on is already 21 deg off. No wording fixes that case.

Lengths: dario_rm_pass_1 is +3 chars; tess_rm_giostra_start_1, the Porta di Terra fix and tess_ve_gateAhead_1 are +1 or +2; every other fix is shorter.

All 61 verdicts and the 4 shared items are in /tmp/claude-0/s/739445758018/scratchpad/voice/truth/japan-rome-everest-venice.verify.tsv.


### Confirmed

- **tess_jp_lost_1** [text] final: They got you. Keep pushing.
  note: Confirmed false late in a race. main.ts:1059 says lostLead wherever the lead goes, with no distance check (for example the last metres of the causeway on japan-gates, or late on japan-lake's final lap), so 'Plenty of lake left' can be false. The fix is true in every run. Keep [calm]. Code alternative: say lostLead only with more than about 400 m left, which also fixes the shared tess_lost_1.

- **dario_jp_pass_1** [text] final: Did you see that? Even the koi applauded!
  note: Confirmed (minor). passed_dario fires for any place the player loses to Dario (main.ts:1060-1062), including on straights and during the player's reset. Dario drifts a lot (roster.ts drift 0.95, bio 'would rather slide past you'), but not on every pass. Keep [laughs]. 41 vs 47 chars.

- **tess_jp_zone_1** [text] final: Bamboo Esses! Every slide counts double in here.
  note: Confirmed as 'clearer' only: the line is true as written. The zone (s450-960) ends 30 m before the Thousand Gates (the blurb's name for the torii tunnel). But 'gate' is the HUD's word for the wing gate, and this is the first career race. I changed the other agent's fix: 'torii' appears in no UI text and is a TTS pronunciation risk, so the new text drops the end point instead. 48 vs 56 chars, no tag.

- **tess_rm_giostra_start_1** [text] final: Rome by night. Three drift zones, two laps, monuments lit gold.
  note: Confirmed false. On rome-anello the lamp zones stop from s1250 to s2233 (rome/routes.ts:100-105). The Porta Capena drift zone (s1525-1630) and the Circus (s1630-2020) are dark on purpose (docs/cities/rome/ATMOSPHERE.md:408). The fix copies the event blurb ('the monuments lit gold'), and the floodlights are warm gold (ATMOSPHERE 9.2). It is 2 chars longer with the same 5 syllables. Shorter alternative: 'Rome by night, lit gold. Three drift zones, two laps.'

- **dario_rm_pass_1** [text] final: Ciao! My country, my line.
  note: Confirmed odd. Dario's in-game bio is 'A showman from a Mediterranean harbour town' (roster.ts:34), and Rome is not his city. With his Italian accent and the Rome docs calling him 'the grid's Italian drifter', 'my country' is safe. It plays only in rome-oro and rome-trionfo. 3 chars longer. Keep [laughs].

- **tess_ev_ascent_start_1** [text] final: Four kilometres of climbing. Save some nitro for the top.
  note: Confirmed, and worse than 'clearer'. 'The ledge' (the Sky Ledge, s3760-4042) is named nowhere the player sees. It is a run of hairpins (R31-49, line speed 16-21 m/s) where nitro is useless, and the Sky Gate glide (lip 3656, land 4066) skips it. I changed the other agent's fix ('Save nitro for the Sky Gate'): that lip needs only 24 m/s and the racing line carries 27-33 m/s there. In every run, the last ~200 m climb to the Roof Col finish (y 289 -> 300, line speed 33 -> 59 m/s). The windhorse route is 4242 m and climbs from y 101 to 300, so 'four kilometres of climbing' holds. 57 vs 59 chars.

- **tess_ev_wing_windhorse_1** [text] final: Gate ahead. Straight onto the kicker and let the wing take it.
  note: Confirmed odd. The line uses plural 'gates' and 'kickers' for one gate. The Double Kicker ramps (s1316, s1484) are already behind the first call (s1654), and no ramp comes before the Sky Gate (call at s3406). Each gate has its own 18 m kicker (kickFrom->launch: 1886->1904 and 3638->3656), so the fix is true at both gates. Keep [excited]. 62 vs 65 chars.

- **tess_ev_gate_refused_1** [text] final: The gate stayed shut. Square up and carry more speed, the thin air won't help.
  note: Confirmed false after 'Bad angle': main.ts:1020 drops e.reason, so the speed-only advice can follow an angle refusal. The Sky Gate's run-up leaves the Cathedral S drift zone only 46 m before the lip. The new text also needs the race.ts:1055 fix (see the missed tess_jp_gate_refused_1), or the line can play while the gate stays open on the kicker and the car flies. Keep [sighs]. 78 vs 80 chars.

- **tess_ev_zone_basecamp_1** [text] final: Drift zone. Every slide counts double, so hang it out.
  note: Confirmed false. No snow falls in basecamp-dawn or basecamp-tt (DAWN has wet 0; everest/events.ts:3: snow only where wet > 0). The base-camp verge is dirt (paint.ts:163-167: dirt below y 240, while the route runs at y 107-139), and lingering snow patches need h > 140. A wide line meets wood or stone walls, or gravel. Also plays in yak-drift. DRIFT_ZONE_MULT 2 applies in every event type (race.ts:819). 54 vs 58 chars.

- **tess_ev_reset_1** [text] final: Back on the road. Deep breath, and go.
  note: Confirmed false near the end. respawn has no distance check (main.ts:1075; the R key works any time while racing), so it can play on the arete just below the Roof Col finish or in base camp's last corners. Keep [calm].

- **nyx_ev_pass_1** [text] final: Night's my time. Try to keep up.
  note: Confirmed odd. 'Enjoy it while it lasts' is said to whoever is ahead, but Nyx has just passed the player. It plays only in everest-starlight (21.2-22 h). 'Try to keep up' comes from Nyx's own voice sample (gen-voice.ts) and no game line uses it. Keep [mischievously].

- **tess_ve_start_raggio_1** [text] final: Three Volos before the sun goes. Fly every one.
  note: Confirmed odd. Medals come from the finishing time (targets 238.5/214.5/198/185 s), not from Volos. Even the design table (docs/cities/venice/GAMEPLAY.md 1.3) gives silver for one or two Volos and gold for three, so 'every one is a medal' is not true of the design either. 3 laps, one Volo per lap. 47 vs 54 chars.

- **tess_ve_gateRefused_1** [text] final: No Volo. The Punta's next: brake now!
  note: Confirmed false after 'Bad angle', which is likely here. The gate bearing is 111 deg against a road heading of 90, so driving straight on is already 21 deg off; the latched limit is 25.8 deg and the re-open limit 21.8. 'Brake now' is right: the Punta hairpin (R23-25, ~14 m/s) starts about 4 m past the lip. The text also needs the race.ts:1055 fix. The racing line is 29 -> 21 m/s across the kicker (s2007-2025), and steering right on the kicker to meet the Molo pushes the error past 25.8 deg. In both cases the warning fires while the gate stays open on the kicker, and the car flies. Residual case: a car refused before the kicker that straightens up can still re-latch and fly. Keep [sighs].

- **tess_ve_glideRough_1** [text] final: Rough one. Next time line up: the Molo runs east.
  note: Confirmed. The geometry is right: the glide heads 111 deg, the Molo runs east (90), and a hands-off glide lands rough. But 'lean right' is wrong after over-correcting right, after an overbank fold from holding right (glideEnd 2 is set mid-air, physics.ts:786) and after rescues. The fix is true in all three cases. No tag. 49 vs 53 chars.

- **tess_ve_win_fuochi_1** [text] final: The finale. And you won it on the Molo.
  note: Confirmed false with Settings > Open all events (ui/settings.ts:129, a player-facing toggle): the finale can be won without the other nine cities. careerNext returns null after the last event (careerRules.ts:100), so this event always says 'win' (careerRules.ts:252). Start/finish is on the Molo (venice/routes.ts:47). I shortened the other agent's fix to 39 chars (original 44). Keep [excited].

- **tess_ve_gateAhead_1** [text] final: Kicker's up on the Zattere. Flat out from the turn to the lip!
  note: Confirmed false. The call comes at lip-250 m (main.ts:869-874): s1775 on laguna and s2702 on ponte, both inside the Zattere left turn (R53-60, racing line 44 -> 22 m/s). After the turn, a straight runs east to the lip (laguna s1891-2025, ponte s2820-2952). Keep [excited]. 1 char longer.

- **tess_gate_slow** [code] final: main.ts:1020 -> if (!e.open && e.reason) { const scope = this.radio.scope; this.radio.scope = [...scope, e.reason === 'Too slow' ? 'slow' : 'angle']; this.radio.say('gateRefused', now, { cooldown: 25 }); this.radio.scope = scope; } ; radio.ts:25-28 split into gateRefused_slow: [tess_gate_slow] and gateRefused_angle: [tess_gate_angle]; scripts/gen-voice.ts DELIVERY add gateRefused_slow: 'sighs', gateRefused_angle: 'sighs' (baseRadioGroup strips only city scopes); also race.ts:1055 want === 0 (see the missed tess_jp_gate_refused_1).
  note: Confirmed known issue. In this batch the shared refusal lines play only at Heron Inlet (japan-lake) and the Tarn Gate (everest-basecamp). Scoping by reason keeps the city gateRefused_* lines first, so those must stay true for both reasons; after the text fixes above they all are. Text-only alternative: reword both shared lines to name speed and angle.

- **tess_gate_angle** [code] final: same as tess_gate_slow
  note: See tess_gate_slow.

- **nyx_pass_1** [text] final: Too slow. Catch me if you can.
  note: Confirmed known issue. Where it plays in this batch: rome-trionfo (9.5-10.3 h, morning), everest-ascent (15.4-16.4 h), venice-temporale (storm, 16.4-17.8 h) and venice-notte-dei-fuochi (21.6-22.4 h, after sunset). Japan and everest-starlight have their own Nyx lines. Keep [mischievously].

- **tess_win_2** [code] final: main.ts:1085 -> if (hour > 17.5 && hour < 20.5 && isRace(this.race.def.type)) this.radio.scope = [...scope, 'sunset'];  (isRace already imported at main.ts:29)
  note: Confirmed known issue. In this batch only venice-ultimo-raggio reaches win_sunset: it is a solo sunset event, Venice has no win_venice* line for it, and it finishes between 18.55 and 19.0 h. With the guard it gets the plain 'win' line. japan-diamond, rome-cupolone and everest-last-light have scoped win lines.


### Found by the verifier (missed by the checker)

- **tess_jp_gate_refused_1** [code] text: [sighs] The gate stayed shut. Square up through the precinct and carry more speed.
  problem: The refusal can be announced while the gate stays open. Once the car is on the kicker, race.ts:1043 holds the gate latched (want = 1). But race.ts:1055-1057 still pushes the one-per-approach warning {open:false, reason}, because gateWarned is still false. So Tess says the gate stayed shut and the HUD shows 'Gate closed: Too slow' (hud.ts:261), then the car takes off: the glide-start check (kickRaise > 0.85 && latched) passes, and startGlide lifts the speed to GLIDE.minSpeed+4 (physics.ts:697). This makes every gateRefused line false in that run.
  false_in: japan-golden-gates (the first career race), japan-plum-rain and japan-gates-tt: any run where the player is in the kicker lane on s1700-1718 and drops under 24 m/s or goes past 25.8 deg. The racing line is 25 -> 21 m/s across that kicker, so a player who brakes into the gate hits this.
  fix: race.ts:1055: if (reason && want === 0 && ahead < 120 && !this.gateWarned[gi]) {  (the warning only fires when the kicker really drops; this fixes the radio and the HUD for every city's gateRefused line)
  evidence: race.ts:1039-1058 (onKicker, want, unlatch branch, warning branch); race.ts:1016-1030 gateReason ('Too slow' under minSpeed 24 when latched); main.ts:1020; hud.ts:259-262; physics.ts:694-704 startGlide. Probe on japan-gates: kickFrom 1700, lip 1718, line speed 25/21/16 at s1700/1710/1720. Same bug at the Volo (line 29 -> 21 m/s) and the Sky Gate (33 -> 28 m/s).

- **tess_rm_gate_refused_1** [code] text: [sighs] The gate stayed shut. Take the avenue flat out and dead straight.
  problem: Same on-kicker bug as tess_jp_gate_refused_1: the warning can fire while the gate stays open on the kicker, and then the car flies. The words are true once the code is fixed: the run-up is dead straight at heading 65 against a gate bearing of 66.
  false_in: rome-oro, rome-carosello, rome-cupolone and rome-anello-tt, when the player is on the kicker (s396-414) under 24 m/s or more than 25.8 deg off. The racing line is about 32 -> 28 m/s here, so this is rarer than in Japan or Venice.
  fix: race.ts:1055: if (reason && want === 0 && ahead < 120 && !this.gateWarned[gi]) {
  evidence: race.ts:1043 and 1055-1057; rome-anello probe: kickFrom 396, lip 414, line speed 32 at s400 and 26 at s420.

- **tess_rm_gate_refused_2** [code] text: [sighs] The gate stayed shut. Take the avenue flat out and dead straight.
  problem: Same as tess_rm_gate_refused_1. It is the same gate (start 522.9,16.5,290.3), reached on rome-trionfi.
  false_in: rome-sampietrini, rome-trionfo and rome-trionfi-tt, when the player is on the kicker (s1950-1968) and slowing under 24 m/s (the racing line is 36 -> 30 m/s here).
  fix: race.ts:1055: if (reason && want === 0 && ahead < 120 && !this.gateWarned[gi]) {
  evidence: race.ts:1043 and 1055-1057; rome-trionfi probe: kickFrom 1950, lip 1968, line speed 36 at s1940 and 30 at s1960.

- **tess_jp_rough_gates_1** [code] text: Heavy landing, and the drop to the lake starts right there. Settle it first.
  problem: glideRough also fires at an overbank fold in mid-air. Holding A or D rolls the wing; past 60 deg it folds and physics sets glideEnd 2 while the car is still flying. So 'Heavy landing' plays one to two seconds before any landing. A fold over the koi pond puts the car back on the road wherever it is (placeOnRoad(this.index)), not at the landing point, so 'starts right there' is also wrong then. Rescues (glideEnd 3) are fine: they put the car at g.land.
  false_in: japan-golden-gates, japan-plum-rain and japan-gates-tt, after any wing fold on the Koi Garden glide. Full steer reaches 60 deg in about 0.88 s, and the bank hint is shown at launch, so this is very reachable.
  fix: Rough one, and the drop to the lake starts at the landing. Settle it first.
  evidence: physics.ts:776-786 (flightRoll += (1.5*steer - 0.55*roll)*DT; past OVERBANK_RAD = 60 deg (physics.ts:21) it sets ev.glideEnd = 2 and ends the flight); race.ts:857-859 emits glideEnd with clean false; main.ts:1026 says glideRough (scoped); physics.ts:682-684 (an overbanked car in water is put on the road at this.index); japan/land.ts:29-35 (the koi pond under the glide).

- **tess_rm_rough_1** [code] text: Heavy landing. Settle it before the long right.
  problem: Same fold timing as tess_jp_rough_gates_1: 'Heavy landing' plays when the wing folds in mid-air along the arena wall, before any touchdown. The long right after the landing is real (rome-anello s690-1050 and rome-trionfi s2250-2610, R about 110).
  false_in: Every Rome run with a gate glide (rome-oro, rome-carosello, rome-cupolone, rome-sampietrini, rome-trionfo and both time trials) where the player folds the wing.
  fix: Rough one. Settle it before the long right.
  evidence: physics.ts:782-786; race.ts:859; main.ts:1026; probes: rome-anello land 680 then R92-115 to s1050; rome-trionfi land 2234 then R107-114 to s2610.

- **tess_ve_driftZone_ponte_1** [text] text: Porta di Terra. Drift the gate!
  problem: The zone starts at the arch itself, so at about 41 m/s the car is through the arch before 'Drift the gate!' is spoken. The drifting happens in the left and right bends after the arch. Also, 'gate' is the HUD's word for the wing gate.
  false_in: venice-arrivo and venice-ponte-tt, every time the zone is entered (s1040).
  fix: Porta di Terra. Drift both bends!
  evidence: venice/routes.ts:120 (zone 1040-1300); the causeway arcade ends at s1058 (routes.ts:130); the set piece 'inside the Porta di Terra' is at s1052 (routes.ts:168); the zone event fires on entry (race.ts:812, main.ts:1078). Probe: line speed 41 m/s at s1040; left bend s1040-1120 (R88-175); right bend s1200-1300 (R88-265).


## newyork-baycity-greece

Summary: I checked all 62 lines (newyork 20, baycity 19, greece 23) against the code at a4efe414. The other agent flagged 17 lines, and I confirmed all 17; none is refuted. On 3 of them my final fix differs from its proposal. tess_ny_wing_lumen_1 says 'fast and straight', because the gate also refuses on speed. tess_bay_boost_1 says 'a long straight', not 'the next long straight'. nyx_bay_flight_1 gets new words, because flight_<rival> fires for a rival within 120 m in any direction, so 'Try to keep up' can be false. tess_ny_gate_refused_2 needs both its code change and its new words.

I found 4 problems it missed, all with code fixes and no word changes:
- tess_ny_reset_1, tess_bay_reset_1 and tess_gr_respawn_1: on closed routes the cool-down driver can respawn the finished car while the results sheet is up, and the respawn line plays. One guard at main.ts:1074-1075 fixes all three, plus the shared tess_reset_1.
- tess_gr_gate_ahead_helios_1: the call fires 4 m after the Stair Jump's lip, and the forced landing line then talks over it. The fix is to stop forcing ramp landing lines at main.ts:1026.

Optional rewrites, same length or shorter, for lines that are true but could read better:
- tess_ny_iron_start_1: 'Night under the El. Four zones a lap, and Cannon Street pays if you skip the Leap.'
- tess_gr_ring_start_1: 'Two laps round the Rock. Drift the Agora corner, climb the Propylaia, then fly the Lion Leap.'
- tess_gr_dawn_win_1: 'First to the cape, the sun still low. Nicely done.'
- tess_bay_gate_1: 'Wing gate on the left lane. Come in fast and straight.' The current words leave out the speed check, which rarely bites at race pace.

Which event each time trial copies, checked in code (ttEvent copies the route's first non-sunset event, including its sweep): fogline-tt copies squall, lantern-tt copies lamplighter (Bay City's EVENTS follow CUP_ORDER), lumen-tt copies steam-sunrise, rainlight-tt copies rainlight-run, helios-tt copies skala-dawn, and akropolis-tt copies akropolis-ring.

Related notes for the lead:
- The drift-only skip at main.ts:1020 also silences the shared gateRefused lines on the drift detours of greece-noon-drift and baycity-marine-layer.
- The known random gateRefused pick still applies wherever the shared slow/angle lines play: both Bay City routes and the akropolis route.
- The known nyx_pass_1 problem shows in baycity-squall (15.8-16.6 h, Nyx races, and there is no passed_nyx_baycity group).
- The fold fix for tess_gr_glide_rough_1 also covers the shared tess_rough_1.
- Forced lines generally overlap whatever is playing, because playVoice never stops the current line.
- Correction to my earlier notes: the 'no barrier' stretches are still walled (track.ts:83), so the post-finish respawn is no likelier on the lantern waterfront than elsewhere.

I ran no tests, builds or network calls, and changed no worktree files. My verdicts (62 rows: 17 confirmed, 4 missed, 37 ok, 4 ok with an optional rewrite) are in /tmp/claude-0/s/739445758018/scratchpad/voice/truth/newyork-baycity-greece.verify.tsv.


### Confirmed

- **tess_ny_sunset_start_1** [text] final: The sun's racing you to the cliffs. Fly the gates to beat it.
  note: Confirmed. Only newyork-arch-sunset says it: start lines are event-scoped, and a time trial swaps in ttStart (main.ts:485). One gate earns Bronze (DECISIONS.md:48; GAMEPLAY.md:183-184, 725: 108 s against the sun's 114 s), and a sunset win only needs medal >= 1, so 'Take both gates or it wins' is false. The new words are advice, so they stay true whatever the one-gate time becomes after the merge.

- **tess_ny_gate_refused_2** [code+text] final: The Leap stayed shut. Square up and carry more speed.
  note: Confirmed, and both parts are needed. (1) Text: gateReason (race.ts:1016-1031) refuses for 'Too slow' (1024) or 'Bad angle' (1028). The old words name only speed, so they are false after an angle refusal in steam-sunrise, lumen-nights and lumen-tt. The new words cover both reasons, so the known random-pick issue doesn't matter for this one-line group. (2) Code: the refusal has no lane or intent check, and it is sent once per approach (race.ts:1055-1058). In newyork-iron-steam, a player taking Cannon Street as Tess's start line advises must slow for the R58 right at the lip (about 19 m/s; the gate needs 26 m/s). They get a refusal every lap, and any refusal line contradicts the start line. The drift-only skip also silences the shared gateRefused lines on the drift detours of greece-noon-drift (Lion Arches) and baycity-marine-layer.

- **tess_ny_wing_lumen_1** [text] final: The Leap is next. Flying it? Hit the ramp fast and straight.
  note: Confirmed. gateAhead_newyork-lumen fires at s 2027 (lip 2277 - 250, main.ts:869-874) on every lap of every lumen run. In newyork-iron-steam it says 'fly it' every lap, against Tess's own start line (Cannon Street pays if you skip the Leap). 'Beside the El' is also loose. I keep the other agent's 'Flying it?' but write 'fast and straight' instead of 'dead straight', because the gate also refuses on speed (race.ts:1024).

- **tess_ny_final_nights_1** [text] final: Last lap. The rain's easing, but the road's still wet.
  note: Confirmed. The last lap of newyork-lumen-nights starts at leader progress >= 0.667. There, RAIN_EASING (newyork/events.ts:14-18, smoothstep between keys) still gives rain of about 0.14 (0.10 at 0.75, 0.075 at 0.8), with wet going 0.7 -> 0.6. 'The rain's stopped' is false; 'easing' matches the start line.

- **tess_bay_glide_1** [scope] final: 
  note: Confirmed. 'Fog pouring in under the towers' is false in baycity-squall and baycity-fogline-tt. Fogline-tt copies squall's sweep: Bay City's EVENTS follow CUP_ORDER (events.ts:53-56), and ttEvent takes the route's first non-sunset event (timeTrial.ts:73-96). There, FOG cover is about 0.1-0.15 and the fog edge (x -1820 to -1777) stays west of the towers (x -1640). The line is true in above-the-fog: cover is 0.42 at the Gully landing (edge about x -1560) and 0.86 at the Hollow. Fix: rename the key at baycity/radio.ts:14. The event id is already the first scope the code requests (main.ts:531; radio.ts:126-128), so no code change is needed, and squall and fogline-tt fall back to the shared glideClean lines. The delivery tag stays the same, because baseRadioGroup (gen-voice.ts:125-133) strips the event suffix. cities.test.ts:76-85 and baycity/p1.test.ts:394-403 accept the key, and the count stays 19. The line id and mp3 name don't change.

- **tess_bay_zone_1** [text] final: Drift zone. Link every slide in here.
  note: Confirmed. On the lantern route the first zone is Lagoon Sweep (971-1348), which climbs from 8.5 to 6 %. Hydrangea Bends, the only zone down the hill, comes 35-40 s later, inside the 60 s cooldown (main.ts:1078). So the line mostly plays where 'down the hill' is false: in lamplighter, marine-layer, between-the-towers and lantern-tt.

- **tess_bay_lead_1** [text] final: You're in front. Keep it clean and stay there.
  note: Confirmed. lead_baycity plays in every Bay City race. 'On the way down' is false when the lead comes on the level marina and promenade: in squall and above-the-fog after s 3056, and on lamplighter's last lap after s 2918. Those stretches show no barrier mesh, so 'the walls' reads oddly too.

- **tess_bay_boost_1** [text] final: Full nitro. Spend it on a long straight.
  note: Confirmed. boostFull re-arms below 0.95 (race.ts:868-873). Once the bar is spent on the deck (857-1897) as told, drifting at Anchorage Corner, the Hollow Loop or Fort Hill refills it with the deck already behind, so 'Save it for the deck' is false. That happens in squall, above-the-fog and fogline-tt, and is heard once 30 s have passed (main.ts:1049). I wrote 'a long straight' rather than the other agent's 'the next long straight', which reads oddly if the bar fills on the deck itself. Deleting the group would also be true, but it breaks baycity/p1.test.ts's count of 19.

- **dario_bay_flight_1** [text] final: Look at me fly! Fantastico!
  note: Confirmed. Dario races squall and above-the-fog (baycity/events.ts:17, 30). In squall the fog cover is about 0.1. In above-the-fog the fog bank (z -1800..-760) lies under none of his launch lines except the Hollow's two wisps: not the Gully gate, and not the Fort Hill kicker. On Low there are no wisps at all.

- **nyx_bay_flight_1** [text] final: Hills are for people who stay on the ground.
  note: Confirmed. flight_nyx_baycity-lantern plays in lamplighter at the promenade kicker (s 200, a flat waterfront) and at the Old Reservoir gate, not just on a steep street. I didn't use the other agent's 'Nothing under my wheels now. Try to keep up.'. flight_<rival> fires for a rival launching within 120 m in any direction (main.ts:1034, Math.hypot), so Nyx can launch behind the player, and then 'Try to keep up' is false.

- **tess_gr_sunset_start_1** [text] final: The sun goes behind the Parthenon at the end of lap two. Be home before it does.
  note: Confirmed. The deadline (18.489 h, the Bronze time of 146.5 s) ends the run unless the car has already finished (race.ts:419-424). The Dig Ramp (s 1982) is 257 m before the line, so being on it in time isn't enough. The new words match the win line 'Home before ...'.

- **tess_gr_glide_ring_1** [text] final: Past the lions and down into the Lykeion. Lovely.
  note: Confirmed. The lions (greece/places.ts:32-35, x 142-154) stand before the Lion Leap's lip (launch x 188, greece/routes.ts:76), and the glide flies east to x 414, away from them. So 'over the lions' is false in every akropolis run: akropolis-ring, noon-drift, parthenon-sunset and akropolis-tt. The group plays on gate glides only (ramp landings say the plain lines, main.ts:1024-1026).

- **tess_gr_glide_rough_1** [code] final: physics.ts:782-786: mark the overbank fold, either with a new VehicleEvents flag set beside ev.glideEnd = 2 and cleared in clearEvents (physics.ts:1126), or with glideEnd 4 (widen the type at physics.ts:42). race.ts:857-859: send it with the glideEnd event (type at race.ts:87). main.ts:1026: say no landing line for a fold, because the car is still falling.
  note: Confirmed. An overbank fold sets glideEnd = 2 mid-air (physics.ts:782-786). race.ts:857-859 reports that as an unclean glideEnd, so main.ts:1026 says glideRough ('Heavy landing ...') while the car is still falling. The words are true after a real rough landing or a rescue, so record them as they are. The same fix covers the shared tess_rough_1. The other glideEnd readers (race.ts:494, 883, 894; audio/crowd.ts:94) handle a flag or a code 4 safely.

- **tess_gr_drift_helios_1** [text] final: Drift zone. Every slide counts double. Fill that bar.
  note: Confirmed. The helios route's first zone is the 80 m Agora corner (290-370, greece/routes.ts:51). The 400 m Skala comes about 20 s later, inside the 60 s cooldown (main.ts:1078). So 'plenty of road to slide' is false where the line plays, in skala-dawn, helios-run and helios-tt. 'Counts double' holds: DRIFT_ZONE_MULT is 2 (race.ts:140).

- **tess_gr_lost_lead_1** [text] final: They got you. Stay close and take it back.
  note: Confirmed. lostLead can fire anywhere (main.ts:1059). 'A whole island left' is false after a late loss on the cape straight in skala-dawn and helios-run, and it never fits greece-akropolis-ring, a town circuit.

- **tess_gr_drift_ring_1** [text] final: Drift zone. Every slide counts double: hold it all the way through.
  note: Confirmed. On the akropolis route the long zone is the Lykeion sweep (1420-1760, 340 m), not the Propylaia bends (560-700, 140 m) (greece/routes.ts:81-86). The line mostly plays at the Agora corner, the first zone, and on a quick lap 2 at the Propylaia bends (60 s cooldown against a lap of about 53 s). Wrong in every akropolis run.

- **tess_gr_helios_win_1** [text] final: First to the cape at sunset. What an evening.
  note: Confirmed. 'First across the cove' is false when the player won by the cove road, or took the lead after the Icarus landing (s 3052-3250), in greece-helios-run. A win there ends at about 19.08 h with the sun 0.26 deg up, touching the sea, so 'at sunset' holds. The event scope beats win_sunset.


### Found by the verifier (missed by the checker)

- **tess_ny_reset_1** [code] text: Reset. Shake it off: the city's still out there.
  problem: It plays under the results sheet after the race is over. The other agent passed it because 'the player is reset only by R (main.ts:794-797)', but R works only while racing, and it isn't the only respawn. On closed routes a cool-down AIDriver drives the finished player's car (pace 0.7, no gates, never stops). It keeps lapping for as long as the results sheet is up, because the race keeps stepping and dispatching events in results mode. Its unstick rule respawns the car, race.respawn pushes a 'respawn' event for the player whether finished or not, and main.ts says the respawn line with no finished check. Rare (a 2.5 s stall against a wall or a rival still racing), but real.
  false_in: newyork-steam-sunrise, newyork-iron-steam, newyork-lumen-nights and newyork-lumen-tt (the closed lumen route), any time after the player finishes
  fix: main.ts:1074-1075: case 'respawn': if (!race.player.finished) this.radio.say('respawn', now, { cooldown: 25 }); break; (This also covers the shared tess_reset_1 and every city's respawn lines; the HUD, audio and crowd still get the event.)
  evidence: race.ts:581-586: the cool-down driver, only on closed routes, for the player. race.ts:382-384: its respawnRequest respawns the finished car, unguarded; compare race.ts:396, where the autopilot's respawn checks !r.finished. ai.ts:353-358: the unstick rule (stuck 2.5 s, more than 6 m outside the corridor, a splash, or y < -2). race.ts:688-689: 'respawn' is pushed for the player whether finished or not. main.ts:1828 and 1667: the race steps in results mode, and its events reach onRaceEvent. main.ts:1074-1075: the line is said without checking whether the player finished. The radio is never disabled (no radio.enabled = false in src).

- **tess_bay_reset_1** [code] text: Back on the road. These hills bite. Go!
  problem: The same cool-down respawn as tess_ny_reset_1: 'Go!' plays under the results sheet after the race is over. It is no likelier here than elsewhere: the waterfront and plaza 'no barrier' stretches are still walled ('none' without open, track.ts:83), so the usual trigger is a 2.5 s stall.
  false_in: baycity-lamplighter, baycity-marine-layer, baycity-between-the-towers (also after its sunset ends the run) and baycity-lantern-tt (the closed lantern route), after the player finishes
  fix: main.ts:1074-1075: case 'respawn': if (!race.player.finished) this.radio.say('respawn', now, { cooldown: 25 }); break; (one change for all three respawn lines)
  evidence: race.ts:581-586, 382-384 and 688-689; ai.ts:353-358; main.ts:1828, 1667 and 1074-1075 (as for tess_ny_reset_1). race.ts:419-424: a sunset end calls finishPlayer. track.ts:716-727: computeWalls walls both sides except at gate gaps.

- **tess_gr_respawn_1** [code] text: Back on the road. The sea can wait.
  problem: The same cool-down respawn as tess_ny_reset_1: the line can play under the results sheet after the race is over. Otherwise it's a fine light quip after R.
  false_in: greece-akropolis-ring, greece-noon-drift, greece-parthenon-sunset (also after its sunset ends the run) and greece-akropolis-tt (the closed akropolis route), after the player finishes
  fix: main.ts:1074-1075: case 'respawn': if (!race.player.finished) this.radio.say('respawn', now, { cooldown: 25 }); break;
  evidence: race.ts:581-586, 382-384 and 688-689; ai.ts:353-358; main.ts:1828, 1667 and 1074-1075; greece/routes.ts:66 (the akropolis route is closed: true).

- **tess_gr_gate_ahead_helios_1** [code] text: The gate's at the cove: square up after the village and fly at the temple.
  problem: The words are true, so record them as they are. The problem is timing: the call fires while the car is in the air off the Stair Jump, and the landing line then talks over it. gateAhead fires at s 2414 (the Icarus lip at s 2664, minus 250), 4 m after the Stair Jump's lip (s 2410), with the car airborne at about 66 m/s. A ramp flight keeps tracking the road, so progress and gateDistance keep advancing during it. The car lands at s 2480 about a second later, and a clean landing forces landPerfect or glideClean. playVoice never stops a line that is already playing, so two voices talk at once and the gate call's subtitle is replaced. Nothing blocks the call itself: the once-per-race rampAhead and first-launch lines went at the Quay Steps (s 470). The other agent noted the timing but passed the line.
  false_in: greece-skala-dawn, greece-helios-run and greece-helios-tt: every clean Stair Jump landing, about 1 s into the call
  fix: main.ts:1026: don't force a ramp flight's landing lines. Use landPerfect with force: !plain, and glideClean/glideRough with force: e.clean && !plain (plain is flightCue.via === 'ramp'). Gate-glide landings still force. This also stops the first ramp landing talking over the 'launch' or 'ring' line elsewhere. A wider alternative is to stop the playing voice when a forced line starts (audio.playVoice), but that would cut this gate call off instead.
  evidence: main.ts:869-874: gateAhead at gateDistance <= 250, not forced. greece/routes.ts:125: the Stair Jump at s 2410. The probe shows the Icarus launch at s 2664 and 66 m/s at s 2414. physics.ts:325-333 and 363-364: a ramp flight's index follows the road by local search. race.ts:285-293: gateDistance. race.ts:917-920: a ramp launch sends launch via 'ramp' and glideStart. physics.ts:1019-1025: a ramp flight's landing sets glideEnd 1 or 2. main.ts:1024-1026: landPerfect is force: true, glideClean is force: e.clean. audio.ts:814-831: playVoice starts a new source and never stops the old one. radio.ts:142: only non-forced lines respect busyUntil. greece LAYOUT.md:124: the jump at about 230 km/h, landing at s 2480.


## wildwest-madrid

Summary: I checked 47 lines: the other agent flagged 14, and I confirmed all 14 and rejected none. On their ok lines I found 3 more problems. Every final text is the same length as the original or shorter, and every one keeps its speaker and delivery tag. All 47 verdicts are in /tmp/claude-0/s/739445758018/scratchpad/voice/truth/wildwest-madrid.verify.tsv. My headless test scripts are in /tmp/claude-0/s/739445758018/scratchpad/voice/truth/wmv/ (probe1.ts, sim1.ts, sim2.ts); I changed no worktree files.

**Two of the other agent's fixes were wrong, and I found new problems in two flagged lines:**
- **tess_ww_refused_goldspur_1:** confirmed by a test run. On every lap of First Light the gate refused the car 68 m out, still in Gully Corner, then reopened and the car flew. Their new text was 8 chars longer than the original; mine is 2 chars shorter.
- **tess_md_rough_anillo_1:** 'hairpin' is false, as they found, but their 'before the Coso corners' is late too: the first corner comes 0.7 s after a dive landing. I replaced it with 'Easy through the Coso corners.'
- **tess_ww_rough_sundown_1 (new problem):** the car passes the arch 0.8-2.4 s after landing, before Tess finishes saying 'before the arch'. New text: 'Straighten it up for the Grade.'
- **tess_md_refused_anillo_1 (new problem):** in Calima, anyone who takes the Ronda (Tess's own advice) brakes inside 70 m and gets a sigh telling them to carry more speed into the gate, every lap. New text: 'The gate stayed shut. Ronda it is, then.'

**Smaller corrections:**
- nyx_ww_pass_1: their text was 1 char longer; mine keeps the length.
- tess_ww_lost_1 and tess_md_lost_1: I'd set the distance check at 1000 m left, not 400 m, for 'plenty' to be true.

**New problems on lines they passed:**
- tess_md_reset_1: the stadium is behind the car on most of the Paseo.
- tess_md_lastlap_1: 'through the cauldron' is odd in Calima.
- tess_md_ultimo_start_1 (optional): at GO the sun is about 6 deg above the hills, not on them.

Two of their optional texts are longer than the originals: celeste_ww_pass_1 (+7) and tess_md_ultimo_start_1 (+10). I give shorter versions in the table.

**Code fixes needed:**
1. **Gate refusals:** play the 'stayed shut' lines only after a real miss, as a new gateMissed event at the lip, and forget the refusal if the gate reopens.
2. **Rough landings:** stay silent after an over-bank in mid-air or a wing rescue (a new `fell` flag on the landing event). This also fixes the shared tess_rough_1.
3. **Lost lead:** say it only with more than 1000 m to go.

Optional gameplay fix: the game ignores each gate's `judge` distance. If it read it and Goldspur used 45 m, the Goldspur HUD would stop flipping between 'Gate closed' and 'Wing gate open' every lap.

**Clashes with the other batches:**
- Fix 1 moves every city's gate-refused line from about 70 m before the lip to the lip itself. The Japan/Rome/Everest/Venice check kept the 70 m timing for Venice's 'brake now!', whose hairpin starts about 4 m past the lip, so you'll need to choose one approach.
- The shared-amazon batch's 'angle' code reads the refusal reason; it would move to the new gateMissed event, which carries the reason.


### Confirmed

- **tess_ww_refused_1** [code] final: race.ts:85 add `| { type: 'gateMissed'; reason: string }`. Race gets `private gateRefusal: (string | null)[] = []`. In updateGates: set `this.gateRefusal[gi] = reason` next to both open:false pushes (:1052, :1057). Set `this.gateRefusal[gi] = null` where the gate latches (:1046-1047) and where the glide starts (:1071). At the top of the else branch (:1059): `const past = t.delta(g.launch, car.index) * t.ds; if (this.gateRefusal[gi] && !car.glideGate && !this.player.finished && this.state === 'racing' && past >= 0 && past < 60) this.events.push({ type: 'gateMissed', reason: this.gateRefusal[gi]! }); this.gateRefusal[gi] = null;`. main.ts:1019-1021: case 'gate' says nothing any more (the HUD keeps its live 'Gate closed: <reason>' banner). Add `case 'gateMissed': this.radio.say('gateRefused', now, { cooldown: 25 }); break;`. Clearing the reason on re-latch matters: a car that is refused, re-opens the gate, then misses the kicker never hears 'stayed shut'.
  note: Confirmed from the code. The line plays on the 70 m warning (race.ts:1049-1057), but the gate re-latches as soon as speed is back to 26 m/s or more and the heading error is 0.38 rad or less (race.ts:1045-1047). So a car slowed in the tunnel that accelerates again, or a car that straightens, can fly after hearing 'stayed shut'. It is rare on this straight run-up (42.5 m/s at 70 m), but it can happen. The text stays: after a real miss it is true. The Ledge starts at the lip, and the Narrows Bridge corner is 120-146 m on. After the fix the line plays at the lip. At 40 m/s, 'brake early for the bridge' ends about 1 s after the braking point, but refused cars are usually slower, and the caption shows the whole text at once.

- **tess_ww_refused_goldspur_1** [code+text] final: Gate stayed shut. Round the gully head. The gate wants you square and fast.
  note: Confirmed by a headless run: /tmp/claude-0/s/739445758018/scratchpad/voice/truth/wmv/sim1.ts, the PILOT autopilot on wildwest-first-light, 3 laps. Every lap the gate:
1. latched at 218 m;
2. refused 'Bad angle' at 68 m (error 0.64 rad, 24.5 m/s, still in Gully Corner);
3. re-latched at 54 m;
4. refused 'Too slow' at 52 m;
5. re-latched at 40 m;
6. then the car glided and landed clean.
So today the line plays on nearly every lap, and then the car flies. The code fix limits it to a real miss. The text must change too: 'next lap' is false on the last lap of all four runs, and advice about speed alone doesn't fit a 'Bad angle' refusal. The new words name both causes and no lap, and keep [sighs]. They are 75 chars, down from 77; the other agent's text was 85, over the length rule. After a miss at the lip, the road turns left round the gully head (+26 deg at the lip).

- **tess_ww_rough_sundown_1** [code+text] final: Heavy landing. Straighten it up for the Grade.
  note: Confirmed: an over-bank (glideEnd 2 while still in the air) and a wing rescue (glideEnd 3, physics.ts:1017-1019) both say glideRough today.

The other agent missed a second problem: the line is late in every run. In a headless run (wmv/sim2.ts, sundown-run), the car touched down at s2500 at 78 m/s and passed the arch (ARCH_S 2556) 0.77 s later. Even a glide with no dive, at 30-34 m/s, reaches the arch 2.1-2.4 s after touchdown, and 'before the arch' ends about 3 s into the line.

Sundown Grade's esses start about 2 s after touchdown (s~2620) and run about 1 km, so 'for the Grade' holds. 46 chars, down from 48. No delivery tag, as before.

- **tess_ww_lead_1** [text] final: You're out front. Keep it tidy from here: one slip and they're through.
  note: Confirmed. lead_wildwest plays in sundown-run and on Goldspur (first-light and lantern-night), and Goldspur has no rim. On the sprint, the rim (s~2062-2700) is behind the car for the last third. 'from here' avoids repeating 'out' ('out front... out here'); the other agent's 'out here' is also fine. 71 chars, down from 72. Keeps [excited].

- **tess_ww_lost_1** [code] final: They got by. Go and get it back.
  note: Confirmed. There is no distance check (main.ts:1059), and a new position counts after 0.6 s (race.ts:645-663), so the line can play in the last metres. I prefer the code fix: it keeps the flavour line and fixes Madrid's and the shared line too. I would set the threshold at 1000 m (about 25 s at race pace); with the other agent's ~400 m (about 10 s), 'plenty' is a stretch. If the code doesn't change, use final_text: 32 chars, down from 35, [calm] kept.

- **nyx_ww_pass_1** [text] final: Dust in the eyes? Mine are fine.
  note: Confirmed. Nyx races in sundown-run (the sun is down for the last ~8%, after 19.1 h), in first-light (before sunrise until mid lap 2) and in lantern-night (night). All three are dry desert runs, so the dust is always true. The other agent's 'Dust in your eyes?' is 1 char longer than the original; this version is 32 chars, the same length. Keeps [mischievously].

- **dario_ww_pass_1** [text] final: A pass like that deserves a whole saloon of applause!
  note: Confirmed. passed_dario fires for any place lost to him (main.ts:1060-1062): on a straight, or while the player resets, not only after a slide. 53 chars, down from 54. Keeps [laughs].

- **tess_md_refused_paseo_1** [code] final: The same gateMissed change as tess_ww_refused_1 (race.ts:85, :1046-1047, :1052, :1057, :1059, :1071; main.ts:1019-1021).
  note: Confirmed from the code: the gate can re-latch after the 70 m warning (race.ts:1045-1057). The text stays: after a real miss it is true in all four runs, which are all Paseo races against time or rivals, where flying is the fast line. Optional: give it the Anillo line's new words ('The gate stayed shut. Ronda it is, then.'). They are true here too, since the Ronda starts at s865, and the pair would stay one recording.

- **tess_md_refused_anillo_1** [code+text] final: The gate stayed shut. Ronda it is, then.
  note: Confirmed for the re-latch. The other agent missed a second problem: the line is odd in Calima. Anyone taking the Ronda brakes from about 41 to about 19 m/s for it inside the 70 m window (GAMEPLAY.md:236: 'where the road brakes to 69 km/h ... go round the Ronda'). The gate latched at about 218 m, because race.ts:1021 returns null beyond 70 m. So the gate refuses 'Too slow' every lap, and Tess sighs 'Square up ... and carry more speed' right after her own start line said 'the Ronda pays best'. The design's best Calima scores skip the gate (GAMEPLAY.md:92-97). The new words are true in every Anillo run after a real miss, because the Ronda (1565-1910) follows the lip at s1564. They keep [sighs] and are 40 chars, down from 71. The HUD banner still shows why the gate refused.

- **tess_md_glide_anillo_1** [text] final: Over the pitch! The whole stand stood up.
  note: Confirmed: 'again' is false on the first clean glide of a run. 41 chars, down from 47. Keeps [excited].

- **tess_md_rough_paseo_1** [code] final: The same glideEnd `fell` change as tess_ww_rough_sundown_1 (race.ts:87, :859; main.ts:1026).
  note: Confirmed: over-banks in mid-air and rescues trigger it. The text stays, and it is on time. In a headless run (wmv/sim2.ts, hora-dorada), a rough touchdown at 72 m/s reached the underpass ramp (the slot starts at s1254) after 1.0 s and the covered part (s1390) after 3.4 s.

- **tess_md_rough_anillo_1** [code+text] final: Heavy landing. Easy through the Coso corners.
  note: Confirmed: the Coso corners are not a hairpin. They are two 84 deg rights with the Calle del Coso between them (LAYOUT.md:202). The probe found a right at +40-80 m, about 220 m west, then a right at +300-360 m. The over-bank and rescue cases also apply.

The other agent's 'Settle it before the Coso corners' is late. In a headless run (wmv/sim2.ts, calima, both laps), a rough touchdown at 72.4 m/s reached the first corner 0.71 s later (slowing to 22 m/s in it) and the second 9.0-11.6 s later, so 'before' lands after the first corner. 'Easy through' holds while the corners last.

45 chars, down from 49. It matches the HUD's 'Las Esquinas del Coso' zone banner.

- **tess_md_lost_1** [code] final: They got you. Go and take it back.
  note: Confirmed, as for tess_ww_lost_1. I prefer the code fix. Text fallback: 34 chars, the same length, [calm] kept.

- **celeste_md_pass_1** [text] final: Patience. Nothing in Madrid is rushed.
  note: Confirmed. Celeste races only in Tormenta (cloud 0.8-0.95, sun hidden) and Noche (night), not Hora Dorada, so a line about the sun is odd in both of her runs. The other agent's scope alternative (Tormenta only) would still play it under the storm. 38 chars, down from 43. Keeps [calm].


### Found by the verifier (missed by the checker)

- **tess_md_reset_1** [text] text: [calm] Reset. Breathe. The stadium isn't going anywhere.
  problem: Odd in many runs. The idiom says the stadium will still be there for you, but on the Paseo the stadium is already behind the car for most of the route.
  false_in: respawn_madrid plays in all 7 Madrid runs. It is odd after s1196 on the Paseo (madrid-hora-dorada, madrid-tormenta, madrid-ultimo-sol, madrid-paseo-tt), about 73% of the route, and after s1902 on the Anillo's last lap (madrid-calima, madrid-noche-caldera, madrid-anillo-tt).
  fix: Reset. Breathe. Madrid isn't going anywhere.
  evidence: The Paseo is a one-pass sprint: the gate lands at s1196 and the route runs to about s4452 (routes.ts:69-72 lampZones; La Caldera only at s858-1196). Respawn fires anywhere (main.ts:1075). The other agent rated it only 'could be clearer', but its own suggested text is the right fix: true everywhere, 44 chars instead of 49, [calm] kept.

- **tess_md_lastlap_1** [text] text: [excited] Last lap. One more time through the cauldron.
  problem: Odd in Calima. The best drift scores go round the Ronda instead of through the stadium, and Tess's own start line just said 'the Ronda pays best'. 'round the cauldron' is true however the player takes the lap.
  false_in: madrid-calima (finalLap on lap 2), and for any player in madrid-noche-caldera or madrid-anillo-tt who takes the Ronda.
  fix: Last lap. One more time round the cauldron.
  evidence: GAMEPLAY.md:92-97: in Calima, flying the gate skips the Ronda, the richest zone (345 m, five bends), 'so the best scores take the Ronda'. tess_md_calima_start_1 says 'the Ronda pays best'. The Ronda is the ring road 7.5 m outside the bowl (LAYOUT.md:523; route s1565-1910). finalLap fires at the start of the last lap on closed routes (race.ts:532-535). 'One more time round' means one more lap of the Anillo de La Caldera. 43 chars instead of 45, [excited] kept.

- **tess_md_ultimo_start_1** [text] text: The sun's on the hills across the river. When it's gone, so is the run. Go.
  problem: Mildly odd: at GO the sun is still well above the hills it meets at the deadline. Optional fix. The other agent's 'clearer' text is 10 chars longer, which breaks the length rule; this one is shorter.
  false_in: madrid-ultimo-sol at the start (18.45 h).
  fix: The sun's low across the river. When it's gone, so is the run. Go.
  evidence: Sun elevation 0.95*sin(((h-6.2)/12.9)*pi): 8.6 deg at 18.45 h and about 2.7 deg at the 18.9 h deadline, when the run ends (race.ts:419-424). So at GO it is about 6 deg above the ridge. 'When it's gone' matches the HUD's 'The sun has set' at the deadline (hud.ts:297-298), so that part stays. 66 chars instead of 75.
