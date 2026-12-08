// One table: Rome's routes (built with Rome's height function) above the game's current routes.
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track as GameTrack } from '/home/user/driftwing-gp/src/world/track';
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { stats, row, HEADER } from './stats';
const lines = [HEADER];
for (const id of Object.keys(ROME_ROUTES)) lines.push(row(stats(id, new Track(ROME_ROUTES[id]()))));
for (const id of Object.keys(ROUTES)) lines.push(row(stats(id, new GameTrack(ROUTES[id]()))));
console.log(lines.join('\n'));
