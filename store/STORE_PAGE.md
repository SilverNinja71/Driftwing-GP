# Driftwing GP: store page

Copy for the jam listing. Paste each section into the matching field. The screenshots and trailer live next to this file once they're made.

## Title

Driftwing GP

## Tagline

Chase the sun. Drift to charge your wing. Glide the shortcut.

## Short description (one line)

A 3D coastal racer for the browser where every race sweeps through the time of day, and drifting charges a fold-out wing that glides you across cliffs and harbours.

## Description

**Click Drive and you're racing.** No install, no account, no loading screens between restarts.

Driftwing GP is an arcade racing game set on the Solmara Coast, an invented stretch of cliff roads, harbour towns, lighthouse headlands, pine forest and a mountain pass. Two things make it different:

- **Every race chases the sun.** The light, sky and weather move while you drive. Start a sprint at golden hour and finish it at dusk with the headlights on; race through a squall that rolls over the hills and clears before the line.
- **The Driftwing.** Hold a drift and your wing meter fills. Arrive at a wing gate with a full wing and enough speed, and the car launches, unfolds its wing and glides straight across a cove, a harbour mouth, a 45-metre river gorge or a mountain hairpin while the road winds the long way round.

### What's in it

- **18 events in 4 championships:** sprints, circuit races, time attacks against your ghost, drift events scored in chains, and races against the sunset. Points go 25-18-15-12-10-8-6-4-2-1, and medals run from Bronze to **Zenith**.
- **5 routes:** the Corniche Alta cliff road, the harbour town of Porto Lume and the Gull Point lighthouse headland on the coast; Greywater Pines, a forest sprint over a gorge; and Halvard Pass, a mountain hillclimb with a drift zone where every slide counts double.
- **8 cars in 4 classes**, all original designs named after seabirds: a rally hatch, a roadster, a grand tourer, a muscle coupe, two mid-engine sports cars and two hypercars, one of them electric. Buy them, upgrade the engine, tyres, suspension and weight, tune pressures, brake balance and the differential, and paint your own livery.
- **Six rivals with their own driving styles,** and a crew chief on the radio. Some brake late, some drift everything, and on Normal or Hard they use the wing gates too.
- **Rewind, instant restart and respawn.** Hold Q to rewind a mistake, press Enter to restart in under half a second, or R to respawn.
- **Photo mode** with depth of field, filters and frames, saving at 1920 px or more.
- **Full replays** with a TV director that cuts between trackside cameras, helicopter shots and onboards, and never misses a glide.
- Keyboard, mouse or a controller, in the race and in every menu. Every key can be remapped.

### Controls

| | Keyboard | Controller |
|---|---|---|
| Drive | W A S D or arrows | triggers and left stick |
| Drift | Space | A |
| Driftwing (boost, or glide at a gate) | Left Shift or E | B or RB |
| Rewind (hold) | Q | X |
| Respawn / restart | R / Enter | d-pad up / Back |
| Camera / pause / photo | C / Esc / F | Y / Start / d-pad down |

### Made for the jam

Driftwing GP was made from scratch during OpenGame Game Jam #1, from 3 December 2026. The commit history on GitHub shows the whole build. The cars, the world, the sky and the engine sounds are all made in code. Everything is in the download: the game runs with the internet off, sends nothing anywhere, and has no ads, payments or tracking.

### AI tools

AI tools made some of the files that ship in the game, ahead of time. Nothing calls an AI service while you play, and no key is in the build.

- **ElevenLabs:** the crew chief's and rivals' radio voices, the ambient sound beds and the music.
- **fal.ai:** the illustrations: the key art, the event cards and the trackside billboards.
- **Meshy:** trackside 3D props and the winner's trophy.

`SPONSOR_USAGE.md` in the repository lists every file each tool made and where the game uses it.

## Genre and tracks

- **Primary genre:** Racing & sports
- **Sponsor tracks:** ElevenLabs, fal and Meshy AI, but only for the tools whose files are actually in the uploaded build (run the `gen:*` scripts first, see SPONSOR_USAGE.md).

## Tags

Racing, Driving, Arcade, 3D, Singleplayer, Time of day, Drifting, Browser

## Technical notes for judges

- Static build: open `index.html` from any web server. About 1.4 MB before the sponsor files (well under the 40 MB first-frame budget).
- Quality presets (Low to Ultra) are picked by a short benchmark on first launch; dynamic resolution holds the frame rate. Settings → Graphics changes them.
- Sound starts on the first click and can be turned down in Settings → Audio.
- Progress saves in the browser only.
