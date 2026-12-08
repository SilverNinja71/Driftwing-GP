import { ROUTES } from './src/world/routes';
import { Track } from './src/world/track';
import { stats, print } from './stats';
for (const id of Object.keys(ROUTES)) print(stats(id, new Track(ROUTES[id]())));
