# Credits

Driftwing GP was made from scratch for OpenGame Game Jam #1 (3–18 December 2026). Every car, route, character and name in it is original: no real car makers, badges, brands, tracks or people.

The same credits are in the game, under **Credits** on the title screen.

## Made by

- **Design, direction and production:** SilverNinja71 and Arjun Pandian
- **Code, technical art and game design:** Claude (Anthropic), working as the project's engineer

## Models

- Formula car body: "2026 Formula 1 Car" by Abu Saif (Sketchfab), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: hidden insides removed, simplified for real-time, wheels replaced by the game's own, repainted in the Driftwing livery. Rebuilt by `scripts/models/f1-shell/`.

- Shrine landmark: "Ukiyo Sakura" by Blender IDK STH (https://sketchfab.com/3d-models/ukiyo-sakura-751c9b74233749068e4c1ac04035cdcd), licensed under CC BY 4.0. Changes: most of its maple leaves removed and the rest enlarged, the figure's jewellery removed, simplified for real-time, textures reduced. Rebuilt by `scripts/models/sakura/ukiyo.mjs`.
- Cherry trees: "Old Tree", a model made for Driftwing GP by Arjun Pandian with Google Gemini (AI-generated, which the jam's rules allow). Changes: bark simplified, blossom rebuilt as puffs and flower cards, recoloured. Baked by `scripts/models/sakura/bake-tree.mjs`.

## Music

- Soundtrack (title, race day / dusk / night, results): original synthwave synthesised in code, `scripts/music/synth.py` (no samples, no outside music).

## Made in code (no other outside assets)

- Cars: procedural models built from cross-section stations, with liveries painted on a canvas at load time.
- World: terrain, roads, barriers, wing gates, trees, shrubs and rocks, all generated from the route data; Lake Kagami's shrine, torii gates, lanterns, pagoda, town and koi garden are built in code too.
- Sky, clouds, sun, moon, stars, water and weather: shaders written for this game.
- Engine, tyre, wind, impact and interface sounds: synthesised live with the Web Audio API.

## AI tools used ahead of time

These tools made files that ship in the build. Nothing calls an AI service while you play. See [SPONSOR_USAGE.md](SPONSOR_USAGE.md) for exactly what each one made.

- **ElevenLabs**: crew chief and rival voices, ambient sound beds and music
- **fal.ai**: illustrations (loading screen, route postcards, portraits)
- **Meshy**: the winner's trophy

Until each tool's files are generated, the game uses its own code-made fallbacks.

## Libraries and fonts

| What | Version | License |
|---|---|---|
| [three.js](https://threejs.org) | 0.187 | MIT |
| [postprocessing](https://github.com/pmndrs/postprocessing) by Raoul van Rüschen | 6.39 | Zlib |
| [Barlow and Barlow Condensed](https://github.com/jpt/barlow) by Jeremy Tribby, via [Fontsource](https://fontsource.org) | 5.3 | SIL Open Font License 1.1 |

Used to build and test, not shipped: [Vite](https://vite.dev) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache 2.0), [Vitest](https://vitest.dev) (MIT), [tsx](https://tsx.is) (MIT) and [Playwright](https://playwright.dev) (Apache 2.0).

## License

The game's code is under the Mozilla Public License 2.0 (see [LICENSE](LICENSE)).
