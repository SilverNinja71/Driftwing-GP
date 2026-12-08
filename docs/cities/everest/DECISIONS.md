# Everest: build decisions

One section per package: the choices each made where CITY.md left room, and anything it asks of
another package or the integrator.

## P1

- **Skeleton.** Every file of CITY.md 2.1 exists with its final exported names, except `art/core.ts`,
  `art/atlas.ts` and `art/materials.ts`, which P4 writes; no stub imports them yet. P5 is split: P5a (camp:
  `kits/camp.ts`, `art/camp.ts`) keeps the test block `'P5 camp, ice and furniture'` and the `P5` sections; P5b (ice
  and furniture: `kits/ice.ts`, `kits/furniture.ts`, `art/ice.ts`, `art/furniture.ts`) has its own block, sections
  and `plans/p5b.json`.
- **Names the table leaves open:** `art/flags.ts` exports `flagsExtras(track, ctx)`; each `kits/*.ts` exports its
  `*_KINDS`, `*Fixed(track)`, `SIZES` and `wants(track)` (`kit.ts` merges the sizes and concatenates the rest);
  `kits/furniture.ts` also exports `INSTANCED_PROP_KINDS` and `lampPosts(track)`; `art/furniture.ts` exports
  `buildFurnitureProps(items, shadows)`, which `art.ts` uses as `buildProps`; `art/scenery.ts` exports
  `sceneryGeometry` and `sceneryColour`; `art/light.ts` exports `caveLight(atm, camera, track)`. The `tunnel.ts`
  section names are `'bore' | 'cathedral' | 'exit' | 'outside'`.
- **`places.ts`:** `LM` comes from LANDMARKS 13 with CITY.md 8.2's changes (the Snout Hairpin chorten at (215, -1374),
  the arch at (170.7, -2877.6), 34 x 25 m). Lines (compound wall, colonnade, mani wall, rails) give their middle and
  length. The yaws in `LM` are first guesses except the arch's: the owning package sets the final yaw in its kit and
  may ask for `LM` to change. `CarveZone` in `places.ts` is the engine's `CarveZoneDef` (E5).
- **`land.ts`:** `height` is `terrain.ts`'s `groundHeight` (the prototype's ground without the massif);
  `fine` covers boxes round the crevasse, the Sky Rift, the cave and the Sky Ledge, and the Stairs' rib.
- **`inTunnelFootprint`** measures from the plan's centreline (turtle metres, within 1 % of the track's); the
  130 m reach makes the difference immaterial.
- **Scenery stub (shared tests, ask for P6 and the lead).** The shared tests need scatter on every route:
  `tests/scenery.test.ts` wants over 1,000 items and the *first* kind's radius above 2 m (it plants one 2 m past the
  shoulder and expects a violation), and `tests/scenery-float.test.ts` filters on kinds named exactly `rock` and
  `shrub` and wants more than 20 of them near the road. So the stub scatters two stand-in kinds, `rock` (radius 2.2,
  listed first) and `shrub`. CITY.md 9.1's six kinds (`juniper`, `rhodo`, `tussock`, `boulder`, `serac`, `snowrock`)
  fail both shared tests as named. P6: list a kind with radius over 2 first, and name two kinds `rock` and `shrub`
  (for example the boulder and the rhododendron), or ask the lead to make those two tests city-neutral.
- **No snow poles yet.** `tests/roadMarks.test.ts` ("stand on no route of a city that asks for none") removes
  Japan's poles and expects none on *any* route, so Everest's `snowPoles: ['mountain']` fails it. The line is left
  commented in `kit.ts`; restore it once the lead makes that test city-aware.
- **`art.ts`** calls every package's `xxxExtras` first (the cave's first), then the look core's `buildAll(track, ctx)`
  last, as P4's API requires.
- **Test definitions (P1 block).** *Min separation* is the closest two samples more than 150 m apart along the road
  come in plan view (83.8 m on both routes; CITY.md's 47.6 m measured adjacent hairpin legs another way): pinned at
  45 m or more. *Min radius* is the centreline's (22.9 and 26.1 m). The carved cathedral floor at s 3480 is held
  within 0.3 m of the road's edge height (the floor carries on level from the banked road's edge) and within 1 m of
  the centreline. The points' hash is a 31-multiplier string hash of both routes' rounded points: -1754733831. Ring
  centres for the Moraine and Snout rings come from the base's `resolveRings` (within 0.5 m of `RINGS_EXPECTED`).
- **E5 detail.** The carve arrays store the extra width past the usual edge, so samples no zone reaches keep their
  heights bit for bit (the first version stored the edge itself as a float32 and moved Japan's ground by 1e-8 m).
- **Registry lines.** Each registry takes two lines (the import and the list entry); `everest` is appended at the end.

## P2

(No decisions recorded yet.)

## P3

(No decisions recorded yet.)

## P4

(No decisions recorded yet.)

## P5

(No decisions recorded yet.)

## P5b

(No decisions recorded yet.)

## P6

(No decisions recorded yet.)

## P7

(No decisions recorded yet.)

