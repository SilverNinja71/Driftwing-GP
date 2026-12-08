// Ramps, rings and crowds per route (CITY.md §12.1), spread into each RouteDef by routes.ts.
// Package P8 owns this file; until it lands it is empty, and the routes carry none.

import type { RouteDef } from '../../world/track';

export const PLACEMENTS: Record<string, Pick<RouteDef, 'ramps' | 'rings' | 'crowds'>> = {};
