// Venice art module 'landmarks' (CITY.md §7). The San Marco group is P3a's (sanmarco.ts and
// recipes.ts); the Punta and across the water are P3b's (punta.ts).

import type { ArtModule } from '../contract';
import { buildSanMarco } from './sanmarco';
import { buildPunta } from './punta';

export const module: ArtModule = { id: 'landmarks', build: (ctx) => [...buildSanMarco(ctx), ...buildPunta(ctx)] };
