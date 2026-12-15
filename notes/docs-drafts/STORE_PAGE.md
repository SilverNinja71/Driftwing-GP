# Driftwing GP: store page

Copy for the jam listing. Paste each section into the matching field. Fill in the two sizes from `npm run build` first. `npm run playtest -- --shots` makes the screenshots next to this file.

## Title

Driftwing GP

## Tagline

Chase the sun round the world. Drift for nitro. Fly the shortcuts.

## Short description (one line)

A 3D world-tour racer for the browser: every race sweeps through the time of day, drifting fills your nitro, and wing gates and ramps launch you into the air for free.

## Description

**Click Drive and you're racing.** No install, no account, no loading screen between restarts.

Driftwing GP is an arcade racing game on a world tour of ten places, from a lakeside shrine town in Japan to the canals of Venice. Three things make it different:

- **Every race chases the sun.** The light, sky and weather move while you drive. Race two laps before the sun sinks into a volcano's crater. Watch it go down between the towers of a red suspension bridge. Run three laps of Venice at night, with fireworks over the water.
- **Drift for nitro.** Drifting is the only thing that fills the nitro bar. Slide through the corners, then burn it on the straights.
- **Wings for free.** Reach a wing gate fast and straight, and the car launches, unfolds its wing and glides the shortcut while the road winds the long way round. Ramps throw you into the air too. In the air you dive, climb and bank, fly through glowing rings for speed, and land clean for a free boost.

### What's in it

- **Ten places**, each with a sprint, a circuit and a cup of five events:
  - **Japan, Lake Kagami:** up a tunnel of torii gates towards a snow-capped volcano, and a glide over the Koi Garden.
  - **Amazon, Sumaúma Falls:** climb out of the rainforest and leap the gorge in front of the falls.
  - **Rome:** the Eternal City at golden hour, past the great arena and round the Piazza Venezia hairpin.
  - **Everest, Chomolungma:** above the clouds, through an ice cave and out of the mountain through the Sky Gate.
  - **New York:** wet streets, neon and a leap over the El, with a train timed to pass underneath.
  - **San Francisco:** above the fog and down the hills, across a red suspension bridge more than a kilometre long and down the 20 % Cable Drop.
  - **Wild West, Sundown Mesas:** race the mail train into the sunset and leap the river under a natural arch.
  - **Madrid:** fly straight through La Caldera, a copper stadium, and race the sun down to the river.
  - **Greece, Helionisos:** race the sun round a drowned volcano to the Temple of Helios.
  - **Venice:** hump the bridges, fly the Bacino and beat the sunset home.
- **50 events in 10 cups:** sprints and circuits against five rivals, drift events, a time attack, and a race against the sunset in every place. Only a win moves you on. Races score 25, 18, 15, 12, 10 and 8 points from first to sixth, and medals run from Bronze to **Zenith**.
- **A fair start.** Your first three career races guarantee you a podium. After three losses on one event, the game offers to show you a perfect run (or, for a drift, opens the next event). Rivals can be Relaxed, Normal or Fierce.
- **Nine original open-wheel racers, named after seabirds.** Start in the balanced Albatross and win the other eight. Each of them trades a strength for a weakness: the Puffin fills its nitro fastest but its nitro is weak, the Kittiwake was born to fly, and the Cormorant has nitro all day but drops like a stone. Tune the tyre pressure, brake balance and differential, and pick your paint, accent and finish.
- **A crew chief and four rivals on the radio,** shown as subtitles. Rivals drift, burn nitro and fly the gates and ramps too.
- **20 time trials,** one for every route, always in the starter car, against the ghost of your own best run.
- **Rewind, instant restart and respawn.** Hold Q to rewind up to 6 seconds, press Enter to restart in a single frame, or R to respawn on the road.
- **Photo mode** with a time-of-day slider, depth of field, filters and frames. A full-screen shot saves as a PNG at least 1920 pixels wide.
- **Full replays** with a TV director that cuts between trackside, chase, onboard and helicopter shots, and to a dramatic angle whenever the car glides.
- **The crowd cheers** the green light, the finish, launches through wing gates, big flights and your clean landings.
- Keyboard and mouse, or a controller, in the race and in every menu. Every key can be remapped.

### Controls

| | Keyboard | Controller |
|---|---|---|
| Drive | W A S D or arrows | triggers and left stick |
| Drift | Space | A |
| Nitro (hold) | N or Left Shift | LB, RB or B |
| In the air | accelerate dives, brake climbs, steer banks | the same |
| Rewind (hold) | Q or Backspace | X |
| Respawn / restart | R / Enter | d-pad up / Back |
| Camera / pause / photo | C / Esc / F | Y / Start / d-pad down |

### Made for the jam

Driftwing GP was made from scratch for OpenGame Game Jam #1, starting on 3 December 2026. The commit history on GitHub shows the whole build. The cities, the sky and water, the cars' wheels and wings, and every sound are made in code. The car body, the trophy and the garage turntable are the project's own Blender models. Everything is in the download: the game runs with the internet off, needs no account or sign-in, sends nothing anywhere, and has no payments, tips, ads, tracking or monetisation of any kind.

### AI tools

- **ElevenLabs** is the one sponsor tool the game uses: the radio voices of the crew chief and the four rivals are to be made with it ahead of time, on the developer's computer, and shipped as files. They haven't been made yet, so in this build the radio shows as subtitles. Nothing calls an AI service while you play, and no key is in the build.
- No sound effects, music or images were made with ElevenLabs or fal.ai, and nothing was made with Meshy. The repository has scripts for those tools too, but nothing they could make is in the game. No voice, sound, picture or model made by an AI tool is in this build.
- The code was written with Claude (Anthropic), working as the project's engineer, as the credits say.

`SPONSOR_USAGE.md` in the repository explains how the voices are made.

## Genre and tracks

- **Primary genre:** Racing & sports
- **Sponsor track:** ElevenLabs (the radio voices). Enter it only if `public/voice/index.json` in the uploaded build lists the voice files. At the moment the list is empty.

## Tags

Racing, Driving, Arcade, 3D, Singleplayer, Time of day, Drifting, Browser

## Technical notes for judges

- Static build: open `index.html` from any web server. It needs {{FIRST_FRAME_MB}} MB to the first playable frame and {{BUILD_MB}} MB in all. The build fails if it passes 40 MB to the first frame or 150 MB in all.
- Needs WebGL2: a recent desktop Chrome, Edge, Firefox or Safari.
- Quality presets run from Low to Ultra. On the first visit, Auto measures your graphics card and picks one, and dynamic resolution holds the frame rate. Settings → Graphics changes them and can show the frame rate (or add `?fps` to the address).
- Everything is in the build: it starts and races with the internet off.
- Sound starts when you click Drive (or start any event) and can be turned down in Settings → Audio.
- The race pauses when you switch to another tab or window.
- To see a later city straight away, turn on Settings → Driving → Open all events.
- Progress saves in this browser only. Settings → Save can export it to a file and import it again.
