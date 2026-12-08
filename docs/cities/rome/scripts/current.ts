// Stats for the current routes (read-only import of the game's own code).
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { stats, row, HEADER } from './stats';

const lines = [HEADER];
for (const id of Object.keys(ROUTES)) lines.push(row(stats(id, new Track(ROUTES[id]()))));
console.log(lines.join('\n'));
