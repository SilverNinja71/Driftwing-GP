# Trees: which way draws faster on your computer?

The game can draw its trees, shrubs and rocks in three ways. Two of them matter here:

- **pertree** (the default): one draw for each kind of tree, near and far, holding just the trees in
  view (about 16 draws at Japan's start).
- **batched**: a handful of "multi-draws" (about 8). That is fewer draws for the browser, but inside
  the graphics driver each multi-draw may still become one small draw per tree (thousands).

The game uses **pertree** unless the address asks for something else. Please check on your M1 Mac
that the default is at least as fast as batched. It takes about 10 minutes.

## Step 0: get the game running on your Mac

In Terminal, in your copy of the project folder:

```sh
git fetch origin claude/engine-budget
git switch claude/engine-budget
npm install
npm run build
npm run preview
```

Leave the last command running: it serves the game at `http://localhost:4173/`. Press Ctrl+C
in Terminal when you have finished.

## Steps

1. Use **Google Chrome**. Open two tabs with these addresses:
   - Tab A: `http://localhost:4173/?quality=medium&fps&scenery=pertree`
   - Tab B: `http://localhost:4173/?quality=medium&fps&scenery=batched`

   `quality=medium` fixes the quality, so the game doesn't change the resolution by itself during
   the test. `fps` shows the frame-rate box in a corner of the screen. If you would rather not
   drive, add `&autopilot=1` to both addresses: the car then drives itself.
2. Check the frame-rate box in each tab. Its end says which way the trees are drawn:
   `trees: pertree` in tab A and `trees: batched` in tab B. **If tab B doesn't show
   `trees: batched`, stop:** this browser can't draw batches, so there is nothing to compare.
   Tell me what tab B shows.
3. Close every other tab and app that uses the graphics (videos, games). Keep the laptop plugged in.
4. In tab A, press **Drive** on the title screen: it starts Japan's first race, "Golden Gates".
   Note the frame rate (the first number in the
   box):
   - **at the start**, during the countdown with all six cars in front of you, for about 5 seconds;
   - **mid-race**, on the forest road about 60% of the way along (the route bar shows "60%"),
     for about 10 seconds.
5. Close tab A, then do the same in tab B.
6. Repeat A, then B, once more, and keep the better number of each.

## What to send back

Four numbers, for example:

| | pertree (A) | batched (B) |
|---|---|---|
| Start | 58 | 60 |
| Mid-race | 60 | 60 |

The higher number wins. If the two are within 2 frames a second of each other, call it a tie.

If both show 60 (the screen's limit) everywhere, your M1 has room to spare either way. Then try
again with `quality=high` in both addresses, where the trees count the most.
