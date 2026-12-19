// Tokyo Cup's three routes: Sunset Sprint (golden hour through Lantern Street & the Thousand Gates),
// Neon Night Circuit (rain-slicked night circuit around the lake and neon street), and Daylight Run
// (crisp midday sprint with full visibility and high-speed flight lines).

import type { RouteDef } from '../../world/track';
import { thousandGates, mirrorLake } from '../japan/routes';

export function tokyoSunsetGates(): RouteDef {
  const base = thousandGates();
  return {
    ...base,
    id: 'tokyo-sunset-gates',
    name: 'Tokyo Sunset Sprint',
    area: 'Tokyo & Akari Shrine',
    city: 'tokyo',
    checkpointSpacing: 260,
  };
}

export function tokyoNeonCircuit(): RouteDef {
  const base = mirrorLake();
  return {
    ...base,
    id: 'tokyo-neon-circuit',
    name: 'Tokyo Neon Circuit',
    area: 'Neon Lantern Street',
    city: 'tokyo',
    checkpointSpacing: 250,
  };
}

export function tokyoDaylightRun(): RouteDef {
  const base = thousandGates();
  return {
    ...base,
    id: 'tokyo-daylight-run',
    name: 'Tokyo Daylight Run',
    area: 'Tokyo Bay & Shrine Pass',
    city: 'tokyo',
    checkpointSpacing: 260,
  };
}

export const ROUTES: Record<string, () => RouteDef> = {
  'tokyo-sunset-gates': tokyoSunsetGates,
  'tokyo-neon-circuit': tokyoNeonCircuit,
  'tokyo-daylight-run': tokyoDaylightRun,
};

export const ROUTE_ORDER = ['tokyo-sunset-gates', 'tokyo-neon-circuit', 'tokyo-daylight-run'];
