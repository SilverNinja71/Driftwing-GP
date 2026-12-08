## 11. Sky, weather, light and sound (P1's data, P7's art)

### 11.1 The keys (`sky.ts`: ATMOSPHERE §5.1, verbatim)

**Every hour is an existing shared key, so no key is inserted.** LAYOUT's 18.0 and 19.0 tints are folded into 17.9 and 18.9 (zenith `#4a5c9c`).

The built `CitySky` has only `keys` and `fogScale`, so `lamp` and `alpenglow` become exported constants:
- `VENICE_LAMP = '#ffcf87'`: lamp heads, glows and streaks;
- `VENICE_ALPENGLOW = '#f2a7a0'`: the Alps' snow while the sun is within 6° of the horizon.

`VENICE_STORM` holds ATMOSPHERE §5.1's storm colours for R5:
- zenith `#4a5560`, horizon `#8a9496`, away `#7e888c`;
- fog `#76807f`;
- cloud `#9ea6a8`, cloudShade `#3a4248`;
- tint `#d8e2e4`.

```ts
export const SKY: CitySky = {
  fogScale: 1,
  keys: [ // ATMOSPHERE 5.1; the full rows (every field) are VENICE_KEYS in atmo/tints.ts
