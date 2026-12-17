# street (P2 street furniture): decisions

- Placement runs once over both tracks in a fixed order (rainlight, then lumen; set pieces, signals, lamps, then kerb fill), so both loads build the same city; each load keeps pieces within 360 m of its own road and sets them on its own ground (`track.terrainHeight`).
- A lamp of the second route within 14 m of an existing lamp is dropped (shared stretches lit once).
- Lamp types follow ATMOSPHERE 9.2's zones (sprint metres +250); lamps every 30 m per side, sides staggered by 15 m. Bridge samples (`track.bridge`) get none: P3's. Lumen Square (x −1000…−760, |z| < 60) gets none: its screens light it.
- Iron Avenue (circuit 728–1,066): no posts; El brackets on every second El column (z 335–590), heads at 6.2 m, under the deck. The brackets assume P3's columns at x −654 / −626 every 15 m from z −1,700.
- Footprints are rectangles (`r` across local x, `len` along local z) tested on their outline: every outline point at least halfW + shoulder + 0.5 from both centre lines, and halfW + 2.5 in a flight zone. Pieces under any deck (plan overlap of a corridor) are therefore rejected too.
- Lamp bases are 0.4 m so a post at halfW + shoulder + 0.8 keeps its base 0.52 m clear.
- "Reach" (arm/head tip) rules: in a flight zone never over the asphalt below road + 16 (lamp arms shortened to stop at halfW + 1); elsewhere a head over the asphalt must be at least road + 5.5 (cobra heads overhang the shoulder, 9 m up); signal arms never over any asphalt.
- Glide lines: nothing within 12.6 m (plan) of either glide segment unless its top is at least 10 m under the line (removes lamps by the lips and landings).
- Signal arms run along the cross street, straight away from the nearest race road (CITY.md 6.3's "arms along the cross street"); two heads on each arm face out. Poles pushed out of every corridor to corridor + 1.3 (the (−1000, 285) point sat on the curve). (−960, 140) lies inside the east theatres' footprint: that pole stands at Lantern Avenue's kerb (−989.5, 140).
- Cedar Lane's two signals push only red glows (`signal-r`), so they stay red whatever P6 animates; the others push r, a and g glows per head for P6's cycle. One `c.lights` entry per signal (red, gain 1.2).
- Tow trucks: lat ±max(halfW + 3, corridor + 0.5 + 1.25) = ±10.8 on the circuit (halfW + 3 alone would put the 2.4 m truck 0.2 m inside the 0.5 m margin).
- Cedar Lane's queues: 6 cabs per queue in two lanes of three (x −841.7 / −838.3), 5 m apart, facing Clock Street; each pushes a roof glow (`cab`) and two tail glows (`tail`).
- The steam trench lies on vent #14's side of Pier Street (s 1,145–1,195), plates on the other side, drums both sides; the striped stack stands at vent #14.
- Grandstands: rows 1.2 m deep, 0.45 m rise; banner stripes in four game colours (no words); the start stand sits on a 1.2 m loading dock. Bands every 8 m along each stand; two per tow truck.
- Parked cars: only where the natural land is within 0.6 m of the road (no quays, slopes or water); 35 % taxis (plain amber roof box, no text). Hydrants every 60–80 m alternate sides, 1.6 m from lamps and signals.
- Awnings: Ropewalk (sprint s 0–500) both sides, back edge at corridor + 4 (CITY.md 8.1's nearest building line), front poles so they stand whatever the building line.
- Subway entrances: seven, railings plus two cream globes (glow kind `lamp`, `#ffe8c4`).
- Requests: none to other files. P6: glow kinds pushed are `lamp`, `signal-r/a/g`, `beacon` (blinking), `work`, `cab`, `tail`.
