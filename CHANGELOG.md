# Changelog

What changed in Driftwing GP, newest first. Every entry matches commits on GitHub, so the dates show the game was made during the jam.

## 8–9 December 2026

### Rome joins the world tour

- **Rome**, the Eternal City at golden hour: the Coppa del Travertino, five events on two routes.
  - **Circuito dei Fori** (3.2 km circuit): the Fori avenue with a kicker straight away, the wing
    gate under a festival arch and a glide along the great arena's wall, the Giro dell'Arena drift,
    the aqueduct's arch at San Gregorio, the Circus as a chariot straight, a jump down to the Tiber's
    quay, a tunnel under the Capitoline and the Piazza Venezia hairpin.
  - **Corsa dei Trionfi** (3.0 km sprint) over the same road, from the Circus to San Gregorio: the
    whole field flies the chariot straight in the first ten seconds.
  - Events: Ponentino (golden hour), Sampietrini Bagnati (a wet dawn, time attack), Il Trionfo
    (morning sprint), Giostra di Notte (night drift) and Tramonto sulla Cupola (beat the sun
    before it sets behind the great dome).

### Blender 5.3.0 hero 3D models & showroom upgrade
- **Headless Blender 5.3.0 GLB pipeline (`npm run gen:blender`, `scripts/blender/build_models.py`)** generates and optimizes three original PBR `.glb` models joined by material for minimal runtime draw calls (`680 KB` combined):
  - **Sculpted Modern F1 Hero Chassis (`public/models/f1_chassis.glb`, 8 meshes, 267 KB):** Subdivision-smoothed needle nosecone, undercut downwash sidepods, Venturi floor, multi-element front wing, Titanium Halo, driver helmet with iridescent visor, airbox/T-cam/shark-fin engine cover, swan-neck DRS rear wing, multi-strake diffuser, and exposed double-wishbone suspension. Mounted asynchronously via `src/car/blenderShell.ts` with live Garage paint/accent/finish syncing while keeping spinning wheels, Driftwings, nitro flames, and procedural fallbacks intact.
  - **Championship Trophy (`public/models/trophy.glb`, 4 meshes, 327 KB):** Stepped dark-emerald octagonal marble plinth, fluted hourglass chalice stem, and twin multi-feather aerodynamic Driftwing handles picked up automatically on the results sheet.
  - **Garage Showroom Turntable (`public/models/turntable.glb`, 3 meshes, 86 KB):** Brushed-slate beveled circular plinth with steel trim ring and recessed glowing amber LED halo rotating beneath the car in the Garage.

### F1 handling, drift-charged nitro & realistic wake/dust FX
- **Higher F1 traction & aerodynamic downforce** across all 9 seabird F1 racers, plus deterministic drift-charged Nitro Boost (`N` / controller `LB`) with exhaust flames, scrape sparks, and afterburner audio.
- **Realistic tyre dust & aerodynamic wake:** Dense billowing off-road gravel/dirt clouds, subtle dry rear-diffuser road wake, and tall wet-track roostertail spray behind every car.

### Roadmap reliability & UX upgrades
- **Bloom input guard hardened (`src/render/post.ts`):** Whitespace-resilient shader match with a runtime console warning if `guardBloomInput()` ever fails to attach.
- **SaveStore reliability & JSON backups (`src/core/save.ts`, `src/ui/settings.ts`):** Fixed `SaveStore.resetAll()` to purge `driftwing-gp:ghost:*` keys through the injected `Storage` instance instead of bypassing to `globalThis.localStorage`; added **Export save** / **Import save** JSON backup buttons in Settings → Save and **Nitro** key rebinding in Settings → Controls.
- **`9:16` vertical framing in Photo Mode (`src/game/photoCam.ts`):** Added a `9:16` portrait crop frame for clean vertical clips and screenshots.

## 8 December 2026

### Flights and boosts at Lake Kagami
- **Golden Gates opens with a flight.** Festival planks on Lantern Street throw you into the air about 220 m after the green light (the lantern strings stop short of the flight), with a glowing ring on the flight and two more over the Koi Garden's pond. On Mirror Lake a ring hangs over the mouth of Heron Inlet.
- **The whole field starts Golden Gates with boost.** The five rivals start with the bar you start with, so they boost early on too: Thousand Gates has few corners tight enough to drift outside the Koi Garden, and their bars used to stay empty.
- **In the first three career races the rivals take a wing gate together.** The rivals that wait for a slow first try used to queue at the Koi Garden's gate, only one of them flying, so your own glide passed the rest and they finished far behind. Now the whole bunch flies, and the race for the podium stays close to the line.
- **Tess names each gate as you come up to it**: the shrine terrace on Thousand Gates, Heron Inlet on Mirror Lake. Golden Gates' card and her start line no longer tell you to drift to charge the wing: drifting fills your boost, and the gates are free.
- **More crowds**: spectators cheer at Thousand Gates' great gate and hump bridge, and at Mirror Lake's north shore inns and hump bridge.
- **Medal times for the time trials** on Thousand Gates and Mirror Lake, measured with the flights: Gold is 1:03.00 on Thousand Gates and 2:14.50 on Mirror Lake.
- **Thousand Lanterns' rivals are paced for its road**, the flights included, like every race from the fourth.

### Fixes
- The time trial's ghost car is lit like the other cars at dusk and at night.

## 7 December 2026

### Flying and boosting

- **Boost.** Hold Left Shift (B or RB on a controller) to boost: about 14 % more top speed, a wider view, flames from the exhausts and a roar from the engine. A full bar lasts about 2.5 s. The flames push the car itself, so a boost off the line or out of a hairpin pulls hard too, not only on the straights.
- **The bar burns only while the boost pushes.** Holding the key in the air, in reverse or through a landing's free burst leaves the bar alone.
- **Drifting fills the bar, and only drifting.** About 5 s of a full drift fills it from empty. The bar sits bottom left with your boost key on it and says Ready, Boosting, Flying or Drift to fill.
- **Ramps.** Hit a kicker flat out and the wing opens by itself: the car flies up to about 90 m. In the air, steer left or right to pick your landing spot (about 4 m either way), and hold the brake to dive and land sooner. A car crossing a ramp slowly makes a short, low hop instead of a floaty flight, and a ramp only throws cars driving down the road, never one going the wrong way.
- **Wing gates no longer need a charged wing.** Come in fast and straight and the wing opens. Diving in a glide drops you up to 6 m below the line, never closer than 3 m to the ground or the water, and saves up to about half a second. Over the last 60 m of the road the gate lands on, a dive comes right down and lands up to about 40 m sooner. Rewinding to before a gate keeps it open.
- **No knocks in the air.** Cars that meet in flight, or in the moment after landing, slide apart sideways instead of bouncing off each other, so nobody loses speed or a clean landing to a car beside them.
- **Landings pay.** A clean landing fires a 1.5 s burst of boost and a perfect one 2 s, plus a quarter of a second for every glowing ring you flew through. Each ring also gives you a kick of speed.
- **The rivals use all of it.** They boost out of corners and down the straights, fly every ramp and glide the wing gates, and replays show every car's flames and flights. Their boost now really counts: it gains each of them about half a second a race.
- **The first race teaches it in one-line hints:** boost at the green light, the first ramp, each wing gate, and drifting once a boost has emptied the bar. A ramp or a gate's hint always shows first and goes away at its lip, the flight's hint goes when you land, and a long hint never pops up just before a ramp or a gate.
- **The boost bar and the flight controls show the keys you set**, and switch to the controller's buttons (and back) the moment you pick one up mid-race.

### Career, cars and modes

- **Only a win moves the career on.** Finish first (or beat the sun, or take Gold in a time attack) to open the next event; anything else and you race it again. The career page says which win opens each locked event, and the title screen counts your wins.
- **The first three career races always end on the podium.** Their rivals race close to you: any that pull ahead ease off soon and wait for you, so even a slow first try keeps the leaders in sight, and any that fall behind push on. Towards the end the ones that would knock you off the podium ease off and cross the line a second or two apart just after you, still racing; one too far ahead to manage that waits at the roadside before the last bend, out of sight of the finish. You still have to win to move on.
- **From the fourth race the rivals stop holding back** and get faster race by race, but never so fast that a clean, quick drive can't win: each race's field is paced for its own road and wing gates. Every race has five of them, in cars of your class.
- **Rivals race you fairly.** A faster rival coming up behind pulls out where there's room and goes round, keeps to its side until it's past, and drops back rather than squeeze you. They take a wing gate whenever its ramp will be down again before you get there, so a slow lap no longer stops the whole field flying.
- **Stuck? Watch a perfect run.** After three losses on one event (a restart or a quit after 30 seconds of racing counts as one), the results offer a perfect run: your own car, driven at its best against the same rivals, played in the replay player. It's always a clean win that never needed a respawn, on every event that offers one. It takes a few seconds to prepare, Esc skips it, and nothing is saved.
- **Drifts never block the career.** There's no perfect run of a drift to watch, so after three losses on one the results offer to open the next event anyway. The drift stays on the career page, marked as passed, until you come back for its Gold.
- **The results say what a win needs.** A time attack or drift short of Gold says "Gold needed" with the target and your gap ("Gold 1:44.00 · you +10.45 s"), a sunset run the sun beat says how far you were from the line, and a race short of first says only a win opens the next event (after three losses on one, it also says where to ease the rivals off: Settings → Driving → Rivals: Relaxed). When the main button runs the event again it reads "Try again", and there's no second restart button beside it.
- **Cars unlock as you win.** Seven wins spread through the career each put a new car in the garage, from the first win to the one before the final, climbing from the small cars to the hypercar, and every car you win is one the next event lets you drive. Nothing is bought any more, so credits and upgrades are gone. The garage shows every car's speed, grip, braking, drift, boost and wing with its strengths and weaknesses, and which win unlocks each locked car. Paint, finish, wheels and decals stay free and are for looks only.
- **Time trials on every route.** A new Time Trial page on the title screen: just you and the clock in the Albatross, the most balanced car, whatever you own and however it's painted. Two laps on a circuit, one run on a sprint, Bronze, Silver, Gold and Zenith times to beat, and a ghost of your best run to race.
- **Steering sensitivity** for the keyboard and the gamepad, set separately in Settings → Driving. In the middle the steering feels exactly as before; higher turns the wheels further and sooner.
- The wing key is now called **Boost** in the controls and the help.
- **The crowds cheer.** People at the start and finish, at every wing gate and ramp murmur as you pass, and cheer the green light with applause, your launches from the wing gates, your clean landings and your finish, with whistles and an air horn for the biggest moments. The closer you are, the louder. With the flights above, they cheer every car launching from a gate and every big flight too.
- **New radio lines.** Tess tells you when your boost is full, reminds you that only the win moves you on, offers the perfect run, welcomes a new car, and starts and ends a time trial. For the flights above she warns of wing gates and ramps ahead and cheers your launches, perfect landings and rings, and Mags, Nyx, Dario and Celeste each have a line for flying past you. They show as subtitles until they're voiced.

### The world tour begins at Lake Kagami
- **Driftwing GP is now a world tour of cinematic roads, and its first stop is Lake Kagami** in an invented corner of Japan, under Mount Takane, a snow-capped volcano that is in view from almost everywhere.
- **Thousand Gates**, a sprint: slide through the Bamboo Esses (a drift zone where every slide counts double), climb the shrine hill through a tunnel of vermilion torii gates to the great gate with the volcano dead ahead, fly the Koi Garden's wing gate over the pond and its red bridge, then plunge to the lake and race the Mirror Causeway to the line.
- **Mirror Lake**, a circuit: up Lantern Street, a glide across the mouth of Heron Inlet, the north shore past the inns and boathouses, then south over the Mirror Causeway's hump bridge and back under the shrine hill.
- **The Kagami Cup**, five events over one long day: Golden Gates at golden hour, Mirror at Dawn as the mist lifts off the lake, Plum Rain (rain on the shrine hill that clears to show the mountain at the lake), Diamond Takane (finish two laps before the sun sets straight into the volcano's crater) and Thousand Lanterns, three laps from dusk into a lantern-lit night with a shower on lap two.
- The title screen opens on Mount Takane, and the event cards show the gates under the volcano and the volcano mirrored in the lake.

### The Solmara Coast is retired
- The coast's five routes (Corniche Alta, Porto Lume, Gull Point, Greywater Pines and Halvard Pass) and its 18 events have left the game.
- **Your cars and liveries are kept.** Medals, best times, championship results and titles from the coast are cleared, and so are its ghosts (their space in your browser is freed).

### Fixes
- Cars are easier to see at night: their paint keeps its shine after dark instead of turning almost black.
- Rivals no longer ride the outside wall through fast bends: running wide with the wheel at full lock, they lift off the throttle until the nose comes back, as a driver would.
- A car slowing to a stop by itself (past the line, or when the sun sets on a point-to-point run) now brakes hard enough for a tight bend ahead instead of running into the wall.
- Rocks and bushes on slopes sit into the ground instead of hanging off it.

## 5 December 2026

### Play it in a browser

- The game now publishes itself to a public web page every time the main branch changes, after its checks and tests pass. Anyone with the link can play; nothing to install.

### The road-closed barriers, polished
- **The barriers show up after dark.** Their red-and-white boards and the cones' bands catch the light like real reflective boards, so at dusk and at night the closure reads in red and white instead of as a black shape, and the amber lamps blink and glow. By day they look painted, not lit.
- **The swing gates on Halvard Pass are striped all the way out**, instead of turning into a plain white bar halfway along.
- **Past the end of the asphalt the ground slopes down like a built bank** (about 1 in 1.5) with rounded corners, instead of a square block with a steep drop to the beach on Corniche Alta or into the valley on Halvard Pass.
- **The guardrails and wooden rails end properly**: their last few metres bend down into the ground and away from the road, instead of stopping in mid-air.
- The end of the asphalt is a dark, clean edge instead of a pale strip, and the heaps of earth in the forest are proper heaps, a tall one and a small one.
- Fixed: on rare frames a large black square could cover the middle of the picture when bloom was on (seen on Low at sunset on Corniche Alta). One bad pixel now stays one pixel.
- If the sun ever sets just before the line with a car going very fast, the car's parking spot is now never further down the road than the last normal spot, so it can never reach the barrier.

### The run-off roads end like real closed roads
- **Each road past the finish now ends at a road-closed barrier** instead of stopping dead in mid-air. Past the parked cars you see a row of red-and-white striped boards on trestles from wall to wall (a pair of red-and-white swing gates on Halvard Pass), amber lamps that glow after dark, a black and amber ROAD CLOSED sign facing you, and a line of cones in front.
- Behind the barrier each route shows why the road stops: concrete blocks along the end of the asphalt above the shore on Corniche Alta, a stack of logs and a heap of earth in the forest on Greywater Pines, a heap of grit and concrete blocks on Halvard Pass.
- **The ground carries on past the asphalt**: it stays level with the road for a few metres and then slopes down to the beach or up into the bank, so the road no longer ends on a raw edge over a 6 m drop (Corniche) or against an earth wall (Greywater).
- The barrier stands well past the furthest parked car (more than 70 m on every route), so no finished car ever reaches it, and it costs one extra draw call.

### The finish, polished
- **Brake lights come on as soon as you cross the line**, and stay on while the car slows to its spot, yours and the rivals'.
- **Fast finishers change lanes calmly after the line.** The lane change now stretches out with speed (about 300 m to cross the road at 75 m/s), so cars no longer slide or leave skid marks moving over to their lane, and a fast car isn't sent across the road to the far lane at all.
- **A fast finisher that catches a slower car brakes early and smoothly for it**, instead of stamping on the brakes at the last moment. When a car really does have to stop hard, it never locks its wheels.
- A car that spins and crosses the line backwards now brakes to a stop and is set on its spot, instead of creeping into the barrier with full lock. A car shoved off the run-off is put back on its spot.
- A car held back by a car beside it waits on the asphalt, never out on the verge.
- **On the circuits, the cool-down lap gives way**: a finished car that comes up beside another eases off and moves over, instead of rubbing along it.
- **The results screen shows your car.** On a wide screen the results sheet sits on the left and the camera frames your car on the right, so you can watch it pull up and the rivals stop behind it. The camera circling your car stays on your side of the walls and parapets.
- **The finish replay doesn't linger on a parked car**: once the cars have stopped, the director cuts to a wide shot from above or circling the cars.
- Tess's "P1 at sunset" line now plays only after a race that ends at sunset.
- In Race the Sunset, the Route figure shows 100% once you've won, instead of stopping in the 80s.
- Fixed: the bump fix above also changed how cars push each other while racing, so the same driving could end in a different time, place or medal than before (on Harbour Squall, a second place became fifth). Racing before the line is back to exactly how it was; the fix applies past the line, where the launches happened.

## 4 December 2026

### A clean finish on the open roads
- **The road carries on past the finish line.** On Corniche Alta the coast road no longer ends 30 m after the line: it runs on 630 m, down to the shore and round a gentle bend along the water. On Greywater Pines the forest road runs on 650 m, curving left down through the trees. On Halvard Pass the road no longer stops at the edge of the col: it carries on 260 m between stone walls, across the gully and round to the left along the mountainside, so finished cars no longer drop off the col. The race itself is exactly the same length, with the finish line in the same place, so your best times and ghosts still count.
- **Every car slows to a stop after the line, in a lane, one behind the other.** Yours and the rivals' cars ease off, brake smoothly with their brake lights on, and pull up on the road past the finish: the winner furthest down, each later finisher behind, in two lanes. No more rolling off the end of the road, and no more rivals reappearing on the road end again and again behind the results.
- Cars that cross side by side split into the two lanes; a fast finisher that catches a slower one ahead eases off and follows it in. In Race the Sunset, when the sun sets before you reach the line, your car slows for the bends ahead and stops on the road.
- **On the circuits your car does an easy-paced cool-down lap after the flag**, like the rivals, instead of braking to a stop by the wall on the racing line, where cars still racing used to run into it.
- Fixed: after a bump, a car could be thrown hundreds of metres into the sky (seen after the finish on Halvard Pass, when a rival nudged your stopped car into the hillside). A bump after the line can no longer launch a car: the suspension there ignores being shoved, and limits how hard the ground can kick a car upward.

### Halvard Pass
- **A fifth route, up a mountain:** a 2.5 km hillclimb sprint from a forest bench at 242 m to a bare granite col at 411 m, under a snow-capped peak. It climbs 6.7% on average (12.3% at the steepest) through conifer woods, across the Flats above a small lake, Tarnside, and up the Wall, where the trees thin out among granite. Then it climbs a rock cleft, the Gap, goes round a hairpin loop (or over it, on the wing) and up two more hairpins, the last one round a granite chapel.
- **The Gap:** its wing gate is flown uphill, 149 m across the mouth of the hairpin loop while the road goes 252 m round it, and saves 6–7 s. It comes up an 11% cleft out of a slow corner, so this gate opens from 72 km/h; every other gate still asks for 86 km/h. You start with the wing 40% charged, and the drifts on the Flats fill the rest.
- **A drift zone:** on the Flats and the Rim (272–870 m), drift points count double. The chain multiplier and the wing meter fill just as they do anywhere else. A "Drift zone" banner and Tess announce it, and the mini-map marks it in magenta. No other route has one.
- **Three events take the places of three others, so the season stays at 18.** Each swap is like for like, with the same rewards, and the sprint keeps its rivals:
  - **Halvard Hillclimb** (Coast Cup, time attack) for Lighthouse Time Trial: one run against the clock and your ghost, in low cloud that lifts as you climb ("Low cloud" on its card). Medals at 2:05.0, 1:52.5 and 1:44.0, Zenith at 1:37.0.
  - **Tarnside Drift** (Solmara Series) for Cape Wind Drift: medals at 4,000, 8,000 and 13,000 points, Zenith at 21,000, timed with the zone. They come from 49 runs of the test driver. The first run by a player on a keyboard, in a C car, which should land between silver and gold, hasn't been done yet, so they may still move.
  - **First Light over Halvard** (Grand Prix sprint) for First Light: from the dark under the pines to sunrise at the col. Zenith is a win under 1:30.5.
- **The season keeps time:** each championship now runs through the day in order, from dawn or morning to an evening or midnight finale. The Drive button and **Next event** follow the new order:
  - **Coast Cup:** Dawn Patrol, Lemon Grove Drift, Halvard Hillclimb, Harbour Wall, Greywater Storm, Coast Cup Final.
  - **Solmara Series:** Quayside Hot Lap, Harbour Squall, Tarnside Drift, Race the Sunset, Moonlit Corniche.
  - **Grand Prix:** First Light over Halvard, Storm over the Cape, Golden Pines, Last Light at Gull Point, Lanterns of Porto Lume, The Driftwing Grand Prix.
- **Radio:** Tess and the rivals have 28 new lines for Halvard, so nobody up there talks about coves or the sunset. An event's own lines come first, then the route's, then the usual ones. They show as subtitles until the voices are made.
- **The mountain:** conifer woods up to a treeline at 380–470 m, thinning out where the ground turns to granite; granite walls with red-and-white snow poles every 16 m from the Flats to the finish (279 of them); a granite chapel with a slate roof and a bell gable on the col; and Tarnside's water below the Rim. It sounds like Greywater's forest (wind in the trees), and has its own career card: the peak's snow, a tarn, the hairpins and the chapel.
- The three coast routes look and play exactly as before, apart from the fixes below. On Greywater, only far-off scenery and ground colour change, 570 m or more from the road, where its forest meets the mountains.
- Fixed: a car's wings stayed out from its first glide to the finish, on every route (and in replays and ghosts). They fold away once it lands.
- Fixed: the steel arm over every wing gate ran along the road, crossing its sign, instead of reaching from the pylon across the kicker lane. It holds the sign up now.
- Fixed: when the wing filled after a sprint's last gate (or a circuit's, on the last lap), Tess still sent you to the next gate and the gate tip showed. Both now wait for a gate that's still ahead.
- Fixed: with a low sun behind it, every car's tail (and, more faintly, its nose) showed fine vertical streaks, on every route: the paint's metallic flakes were stretched into lines across those panels. The flakes fade out there now and stay as they were on the rest of the body.

**If you played before:**
- Medals on the three retired events still count towards opening the Solmara Series (4 medals) and the Grand Prix (9), until you win a medal on the event that took their place. So no championship locks again, and no medal counts twice. A locked championship says how many of yours come from retired events: "Earn 9 medals to enter (you have 8, 1 from retired events)".
- The **Medals** tally counts this season's 18 events only, so the three new ones show as still to win. The Drive button takes you to the first open event without a medal, which may now be on Halvard.
- Best times and ghosts on the retired events stay saved in your browser, out of sight. The new events start with no time and no ghost. Nothing in your save is rewritten.
- Standings count this season's races, so an old First Light result drops out of the Grand Prix table. A Grand Prix champion keeps the title and its banner, and the title bonus is never paid twice.

### Faster on Medium, same picture
The busiest frames on Medium drew about 740 things one by one (each is a "draw call", and each costs time on a laptop's processor). Now the busiest draws about 390: the start of every route, with the whole grid in view, is 40–50% lighter. The picture looks the same: pixel-for-pixel screenshot checks found differences only on distant tree tops and a few far-off specks.

What changed:
- **Cars:** each car is drawn in 20 calls instead of about 50, by joining the small fixed parts that share a look into one piece and drawing each wheel in one go. The shapes and colours are exactly the same.
- **Trees:** trees more than about 390 m away (on Medium) use the simpler tree shape, when they're only a few pixels tall. Photo mode and the replay's long lenses keep the detailed trees, since they show them bigger.
- **Tree shadows:** only the trees whose shadows can actually land near the car are drawn into the shadow map, instead of whole 160 m patches of forest. Tree shadow calls fall from about 30 to 3–4 per frame.
- **Ground:** hidden "skirts" under the joins between ground tiles are gone where the tiles meet exactly. They only showed far off, as faint sparkling dots along the joins, and those are gone too.
- **Checkpoint flags and wing gates:** all of a route's flags are drawn in two calls instead of four per checkpoint.
- **Sky reflections:** every second or so the game re-photographs the sky for the reflections on the cars and road. That used to happen in a single frame (a small hitch); now it's spread over the next frames and swapped in when complete. A sudden change of time of day (a restart, a replay skip) still updates at once.
- The scene's depth is no longer copied every frame on Medium, where nothing reads it.
- Fixed: the start lights turned red again about three seconds after GO and stayed red for the rest of the race. They go dark now, as intended.
- Fixed: on High and Ultra, the back of each checkpoint flag showed a faint imprint of the trees behind it (the shading that darkens corners was reading the scene behind the flag). Both sides of a flag now look as they do on Medium.

### Frame-rate readout
- **Settings → Graphics → Show frame rate** puts a small readout at the top of the screen: frames per second, the average and slowest frame time, the quality preset and the size the game is rendering at (dynamic resolution lowers it when the frame rate drops). Adding `?fps` to the address turns it on too. Off by default.

### Controller in the menus
- Every menu now works with a controller: the d-pad or left stick moves to the nearest button that way, A chooses, B goes back (or resumes from the pause menu), the bumpers change tab and the right stick scrolls. A focused slider takes left and right. Pushing straight back returns to where you came from.
- Once you use a controller, the title's help line, the race tips and the pause menu name its buttons ("Hold **A** to drift") instead of keys. The tips also follow your own key bindings now, not the defaults.
- The A that presses Drive or Resume doesn't pull the handbrake as the race starts; it counts again once let go. The d-pad no longer opens photo mode from the pause menu while you're moving round it.
- Rewind's main key is Q (Backspace still works).

### Greywater Pines
- **A new route inland:** a 3.7 km sprint up through the pine forest above the coast, over a crest and back down through two hairpins stacked in a Z.
- **The gorge:** a river cuts a deep slot through the forest, 45 m down to dark water. The road swings round its head; the wing gate glides straight across.
- **Two new events,** so the season has 18: **Greywater Storm** in the Coast Cup (a rainstorm rolls over the hills mid-race and clears before the finish) and **Golden Pines** in the Grand Prix (low evening sun through the trunks).
- The gorge comes early and only once, so everyone starts Greywater with a half-charged wing: a couple of good drifts on the climb fill it.
- The forest sounds like a forest: wind moving through the pines instead of surf. It has its own painted event card too.
- Fixed: where a glide lands, the barrier has a gap to let it in, and a car sliding wide on the ground could drop off the road through it (on every route). At Greywater a rival could fall into the gorge, respawn before it and do the same again, forever. The gap now holds cars on the ground; only a glide comes in through it.
- Inland rock is grey granite instead of the coast's pale limestone. The ground's triangles now follow ridges and cut edges, so cliff tops and road cuttings no longer zig-zag.

### The first minute
- **Title shot:** the title camera used to circle your car on the grid, so the rival parked beside you kept filling the screen, and the gantry's sign ended up behind the logo. Now it holds a slow sweep across your car's front quarter, from its open side, with the grid in the background.
- **Drive:** the camera swings round your car into the chase view, rising a little as it goes, instead of sliding in a straight line that could pass through the car.
- **HUD:** long tips and radio lines wrap to fit between the side panels, so they no longer cover the position panel, the Driftwing meter or the mini-map on any screen shape. The mini-map's backing is a little darker, so the route stays readable over trees.

### Start lights and harbour quays
- **Start/finish gantry:** a steel gantry now spans the start line of every route, signed "Driftwing GP" and the route's name, with amber light strips on its legs. Sprints get a second one at the finish line.
- **Start lights:** three pods hang under the start gantry. One more turns red on each beat of 3-2-1, all go green on GO, and they go dark two seconds into the race. Replays play them back with the race. The countdown number moved down the screen so it doesn't cover them.
- **Porto Lume's quays:** the harbour now has a stone wall where it meets the land, with coping stones, paving, iron bollards and a pier head at each end. Lamp posts along it light warm pools on the paving after dark.

### Trophy
- A gold medal or better puts the winner's trophy on the results: a gold cup with wings for handles on a green marble base. When the build has the Meshy trophy model, that's the one shown.

### Car details
- Wing mirrors are rounded housings in the car's colour with a mirror glass, instead of black boxes. The Puffin's and Skua's roof scoops are painted too (they were black for the same reason).
- Grilles are a diamond mesh instead of flat black, and every car wears a small chrome wing badge on its nose and tail.
- Lamp housings and light strips no longer look torn where the nose turns into the bonnet.
- Racing stripes now run on down the nose and tail instead of smearing across them.
- After sunset the road reflects a little more light up onto the cars, so their lower halves aren't quite so black.

### Wing gates on every circuit
Until now only the Corniche Alta had wing gates, so 11 of the 16 events gave the wing nothing to do. Now every route has one:
- **Porto Lume:** the harbour now opens onto the bay. The waterfront road swings round its quays, and the gate jumps the harbour mouth over the moored boats. The start line moved to the town road, away from the first corner.
- **Gull Point:** a cove cuts into the headland. The coast road swings inland round it, and the gate glides across its mouth with the lighthouse dead ahead.
- A glide saves about 4 s at Porto Lume and about 7 s at Gull Point; the roads round are slow, technical sections.
- Laps are longer, so medal targets for these events were timed again, and the Driftwing Grand Prix is now four laps (a little over four minutes).
- Best times and ghosts from the old layouts are set aside (medals, money and cars are kept).
- Fixed: the "Driftwing" banner and the wing-deploy sound never played when you glided. The race reported the glide one step too late, and the report was cleared before anything read it.

### Three new cars and smarter rivals
- **Kittiwake** (Street): a featherweight rear-drive roadster. **Skua** (Sport): a cab-forward track car with a V10 and a big wing. **Petrel** (Hyper): an electric hypercar with one gear and full pull from a standstill. The garage now has eight cars, two in each class.
- The Petrel sounds like a motor, not an engine: a whine that climbs with speed, a low hum and inverter hiss, and no backfires. Its gauge shows **D**.
- Rivals race in your class: bring a hatchback and they bring hatchbacks. Each rival keeps their own car when it fits, else their favourite that does, so a grid still mixes both cars of the class.
- Rivals drift: some flick the car sideways into tight corners (Dario and Pia most, Mags hardly ever), with smoke and skid marks.
- Rivals glide: drifting charges their own wing, and a charged rival can use a wing gate. A ramp never rises in front of you when you can't glide, and one gate serves one rival at a time.
  - **Easy:** rivals never glide.
  - **Normal:** only a rival well behind you glides, which brings it back into the race.
  - **Hard:** any rival may, leaders too.
- The autopilot used for automated playtests now drifts and glides too, so those tests cover the wing as well.

### Tyre effects
- Sliding and spinning tyres leave skid marks and smoke; grass and gravel throw up dust; scraping a wall throws sparks. Every car does it, and the smoke takes the colour of the light.
- They follow the 120 Hz physics, so they look the same at any frame rate.
- Replays show each mark appear when the car made it, and puff the smoke again. A rewind takes back the marks from the future that never happened.
- Lower quality presets make fewer puffs.

### Fixes
- The chain multiplier showed long decimals (×3.1100000000000003); it now shows one (×3.1).
- Three shaders no longer rely on `smoothstep` with reversed edges, which some graphics drivers handle differently.

### Replay
- The whole race is recorded, every car, 20 times a second. **Replay** on the results plays it from the grid; **Watch replay** in the pause menu shows the last 20 seconds while the race waits.
- **TV director:** it cuts between trackside cameras (planned so a tree, a flag or a hill never hides the car), chase, lead, helicopter, fly-around and onboard shots, and never misses a glide. You can also pick one kind of camera.
- Trackside shots zoom like a real camera operator's, with a long lens's shallow focus.
- Controls: play and pause, skip 5 s, scrub the timeline (glides, laps and the finish are marked), speeds from ¼× to 4×, and follow any car. A controller works too.
- The engines play back at normal speed; other speeds are silent. Photo mode works from a replay.

### Photo mode
- **F**, or Photo mode in the pause menu or on the results, freezes the race and hands you the camera.
- Controls: drag to swing around, right-drag to look around, the wheel to go closer, WASD and Q/E to move. A controller works too. The camera stays above the ground, outside the car and within 40 m of it.
- Settings:
  - **Camera:** field of view, tilt, time of day (the sky, light and reflections follow) and exposure.
  - **Lens:** depth of field, focused on the car or by hand.
  - **Look:** six filters, vignette, frames (16:9, cinema, square and 4:5), a thirds grid and an optional signature.
- **Save photo** draws the frame again at least 1920 px wide and downloads it as a PNG.

### Menus
- **Career:** four championships, with route postcards, medal targets and standings scored 25-18-15-12-10-8-6-4-2-1. Winning a title pays a bonus. Championships open as you earn medals.
- **Garage:** buy cars and fit upgrades (engine, tyres, suspension, weight). Tune tyre pressure, brake balance and the differential, and paint liveries. The car turns on a turntable beside the panel.
- **Settings:** graphics, audio, driving aids and key remapping. Every change applies at once and is saved.
- **Credits:** the same as CREDITS.md.

### World and season
- Trackside landmarks: a lighthouse with a night beam, a chapel, windmills, boats, market stalls, café tables, beach umbrellas and billboards for five invented brands.
- 18 events in 4 championships: sprint, circuit, time attack, drift and race the sunset.

### Sponsor tools
- Scripts make the ElevenLabs voices, sounds and music, the fal.ai pictures and the Meshy props ahead of time. Each one has a dry run, logs what it makes, and reads its key from an environment variable only.
- SPONSOR_USAGE.md lists what each tool makes and where the game uses it.

### Look
- An art-directed day cycle with the sun setting ahead over the sea.
- Scenery placed by biome: stone pines, cypresses, olives, scrub and boulders.
- ACES tone mapping and contact shadows under the cars.

### Playable slice
- Title → Drive → racing.
- The race:
  - car physics at 120 Hz;
  - AI rivals;
  - Driftwing gates and glides;
  - rewind, ghosts, splits and medals.
- HUD and the results sheet, synthesised engine and tyre audio, and team radio subtitles.
- Quality presets chosen by a short benchmark, with dynamic resolution.

### Checks
- `npm run build` fails if:
  - scenery stands too close to the road;
  - the build holds anything shaped like an API key;
  - the game loads from another website;
  - the build is over its size budgets.
- `scripts/playtest.mjs` plays the build offline in a muted headless browser. It checks:
  - first frame, Drive, respawn, restart and pause;
  - photo mode, the replay and window resizing;
  - that no pop-ups open and no requests leave the machine.
- 102 unit tests.

## 3 December 2026

- The repository was created. The plan (PLAN.md) and the first foundations followed.
