# Credits

Driftwing GP was made from scratch for OpenGame Game Jam #1 (3–18 December 2026). The world tour visits real places and invented ones, but every route, event, car and character in it is original: no real car makers or people.

The same credits are in the game, under **Credits** on the title screen.

## Made by

- **Design, direction and production:** SilverNinja71
- **Code, technical art and game design:** Claude (Anthropic), working as the project's engineer

## Made in Blender

- The car body, the winner's trophy and the garage turntable: the project's own 3D models, made in Blender 5.3 with `scripts/blender/build_models.py`. All nine cars share the body, scaled to each car and painted in its colours.

## Made in code (no outside assets)

- Cars: the wheels, the fold-out Driftwings, the nitro flames and the shadow, fitted to the Blender body in your paint, accent and finish. If the body can't load, a car built in code stands in.
- World: terrain, roads, barriers, wing gates, ramps, rings, trees, rocks and every city's buildings and landmarks, generated from the route data.
- Sky, clouds, sun, moon, stars, water and weather: shaders written for this game.
- Route postcards: drawn in code.
- Sound: engines, tyres, wind, impacts, the crowd, the nitro, the wing and the interface, synthesised live with the Web Audio API. There is no music.

## AI tools

- **ElevenLabs:** the radio voices of the crew chief and the four rivals who talk on the radio, to be made ahead of time on the developer's computer and shipped as files. They aren't in this build yet: the radio shows as subtitles.

No voice, sound, picture or model made by an AI tool is in this build, and nothing calls an AI service while you play. No files from fal.ai or Meshy are in the game. See [SPONSOR_USAGE.md](SPONSOR_USAGE.md) for how the voices are made.

## Libraries and fonts

| What | Version | Licence |
|---|---|---|
| [three.js](https://threejs.org) | 0.187 | MIT |
| [postprocessing](https://github.com/pmndrs/postprocessing) by Raoul van Rüschen | 6.39 | Zlib |
| [Barlow and Barlow Condensed](https://github.com/jpt/barlow) by Jeremy Tribby, via [Fontsource](https://fontsource.org) | 5.3 | SIL Open Font License 1.1 |

Used to build and test, not shipped: [Vite](https://vite.dev) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache 2.0), [Vitest](https://vitest.dev) (MIT), [tsx](https://tsx.is) (MIT) and [Playwright](https://playwright.dev) (Apache 2.0). The 3D models were made with [Blender](https://www.blender.org) 5.3.

## Licence

The game's code is under the Mozilla Public License 2.0 (see [LICENSE](LICENSE)).
