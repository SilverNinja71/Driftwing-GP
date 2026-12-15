# Voice lines: nitro, flights, career and time trials

The team radio lines added or rewritten for the Nitro bar, ramp and gate flights, the career's win-to-advance rule, the perfect run and time trials. They live in `src/game/radio.ts`; the game shows them as subtitles while Settings → Audio → Radio subtitles is on (it starts on), and plays `public/voice/<id>.mp3` when a build has it.

Check the free plan's current character allowance before generating. Generate with the existing `npm run gen:voice` (no keys in the build). `npm run gen:voice -- --dry-run` lists what would be made and sends nothing; `--only tess_ring_1,mags_flight_1` makes just those lines. `docs/VOICE_BAKE.md` has the full steps, with the credit cap every real run needs.

Only Tess, Mags, Nyx, Dario and Celeste speak: `scripts/gen-voice.ts` has a casting brief for each of them, and Rook and Pia stay unvoiced.

## Changed

| id | Speaker | Line | Delivery | Characters |
|---|---|---|---|---|
| `tess_start_1` | Tess | Sun is dropping fast. Drift to fill your nitro, then spend it on the straights. | steady, a little urgency | 79 |
| `tess_wing_1` | Tess | Nitro is full. Spend it on a straight. | brisk, upbeat | 38 |
| `tess_wing_2` | Tess | Full nitro. Save a little for the last straight. | brisk, knowing | 48 |
| `tess_podium_1` | Tess | Podium. Close, but only the win moves us on. | warm but firm | 44 |

## New

| id | Speaker | Line | Delivery | Characters |
|---|---|---|---|---|
| `tess_gate_ahead_1` | Tess | Wing gate ahead. Fast and straight, and it's yours. | urgent, encouraging | 51 |
| `tess_ramp_1` | Tess | Ramp ahead. Stay flat, the wing opens itself. | quick, reassuring | 45 |
| `tess_launch_1` | Tess | Wing out! Throttle dives, brake climbs. | excited | 39 |
| `tess_land_perfect_1` | Tess | Perfect landing! Full burst, go! | excited, punchy | 32 |
| `tess_ring_1` | Tess | Through the ring! | delighted, quick | 17 |
| `mags_flight_1` | Mags | Wings are for show-offs. Watch this. | dry, sarcastic | 36 |
| `nyx_flight_1` | Nyx | See you on the other side. | teasing, mischievous | 26 |
| `dario_flight_1` | Dario | Magnifico! Did you see that? | theatrical, laughing | 28 |
| `celeste_flight_1` | Celeste | Textbook flight. Your move. | calm, precise | 27 |
| `tess_career_win_1` | Tess | That's the win. The next race is open. | proud, happy | 38 |
| `tess_career_retry_1` | Tess | Only the win moves us on. Again, cleaner. | calm, firm | 41 |
| `tess_demo_1` | Tess | This one's a puzzle. Want to watch a perfect run? | gentle, encouraging | 49 |
| `tess_unlock_1` | Tess | New car in the garage. Different strengths, have a look. | pleased | 56 |
| `tess_tt_start_1` | Tess | Just you, the starter car and the clock. | calm, focused | 40 |
| `tess_tt_best_1` | Tess | New best. The ghost will remember that one. | pleased, warm | 43 |

**Total: 19 lines, 777 characters.**
