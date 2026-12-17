// Venice art module 'cityscape' (CITY.md §8). The secondary buildings and the Porta di Terra's
// cable are P4a's (this file and its siblings); the fabric, campanili and skyline are P4b's (fabric.ts).

import type { ArtModule } from '../contract';
import { buildFabric } from './fabric';
import { buildSecondary } from './secondary';

export const module: ArtModule = { id: 'cityscape', build: (ctx) => [...buildSecondary(ctx), ...buildFabric(ctx)] };
