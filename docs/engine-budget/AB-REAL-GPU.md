# Trees: which way draws faster on your computer?

The game can draw its trees, shrubs and rocks two ways:

- **cells**: one draw per kind of tree in each 160 m square (about 110 draws at Japan's start).
- **batched**: a handful of "multi-draws" (about 8). Fewer draws for the browser, but inside the
  graphics driver each multi-draw may still become one small draw per tree (thousands).

The game uses **cells** unless the address asks for `scenery=batched`. Which is faster depends on
the computer, so please compare them on your M1. It takes 5 minutes.

## Steps

1. Open the game twice, in two tabs, with these addresses (use the game's usual address and add
   the part after the `?`):
   - Tab A: `…/?quality=medium&scenery=cells`
   - Tab B: `…/?quality=medium&scenery=batched`

   (`quality=medium` fixes the quality, so the game doesn't change the resolution by itself
   during the test.)
2. In each tab: **Settings → Graphics → Show frame rate**: turn it on. The number appears in a
   corner of the screen.
3. Close every other tab and app that uses the graphics (video, games). Keep the laptop plugged in.
4. In tab A, start Japan's first race ("Golden Gates"). Note the frame rate:
   - **at the start**, during the countdown with all six cars in front of you, for about 5 seconds;
   - **mid-race**, on the forest road about 60% of the way along (the route bar shows "60%"),
     for about 10 seconds.
5. Close tab A, then do the same in tab B.
6. Repeat A and B once more and keep the better number of each.

## What to send back

Four numbers, for example:

| | cells | batched |
|---|---|---|
| Start | 58 | 60 |
| Mid-race | 60 | 60 |

If both show 60 (the screen's limit) everywhere, the M1 has room to spare either way: then also
try `quality=high` in both tabs, where the trees count most.

The higher number wins. If they are within 2 frames a second of each other, it's a tie.
