// Japan: Lake Kagami. An invented lake town, Hanamura, below the invented Akari Shrine, with
// Mount Takane, a snow-capped volcano, standing 12.8 km due north on the shrine's axis. Every name
// is made up from plain Japanese words: no real shrine, lake or mountain is named or copied.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land, SUMMIT } from './land';

export const japan: CityDef = {
  id: 'japan',
  name: 'Japan',
  place: 'Lake Kagami',
  tagline: 'Chase the sun from the shrine to the mountain',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: {
    // a humid lake: softer haze by day, rose dawns, vermilion sunsets that echo the gates
    fogScale: 1.1,
    keys: [
      { h: 5.6, horizon: '#f0a3b0', zenith: '#2a2f6e', away: '#6c628f', fog: '#7b7299', fogSun: '#e6a9b3', cloudLit: '#ffc2c8', cloudShade: '#4e4373', tint: '#ffe3ea' },
      { h: 6.4, horizon: '#ffcf9e', zenith: '#4a63a8', away: '#b0b3d4', fog: '#b6b2cf', fogSun: '#f4c0a0', cloudLit: '#ffe4cc', cloudShade: '#7d6e9c' },
      { h: 12.5, horizon: '#dfeaf2', zenith: '#3a78c9', away: '#c3d6ea', fog: '#c4d4e2', fogSun: '#e0e8ee', cloudLit: '#ffffff', cloudShade: '#a8b6c8', sat: 1.03 },
      { h: 17.9, horizon: '#ffb062', zenith: '#2f5fae', away: '#a9b6d2', fog: '#a3b0c8', fogSun: '#f6a66e', cloudLit: '#ffcf9a', cloudShade: '#7a76a0', glow: 1.4, sat: 1.18 },
      { h: 18.9, horizon: '#ff7048', zenith: '#26397a', away: '#c58fb2', fog: '#9c7898', fogSun: '#ff8656', cloudLit: '#ff8f70', cloudShade: '#563766' },
      // blossom dusk (Neon Rain stays in it): a lavender sky and rose clouds over the cherry trees,
      // like a spring evening photograph, with the town's neon already lit
      { h: 19.6, horizon: '#dc98aa', zenith: '#3b3874', away: '#8c7ea8', fog: '#7d7098', fogSun: '#d99aac', cloudLit: '#ecb6c6', cloudShade: '#5e4f82', lights: 0.9 },
      { h: 20.0, horizon: '#a8688e', zenith: '#222256', away: '#5a4f84', fog: '#4c4474', fogSun: '#b0708e', cloudLit: '#c08ab2', cloudShade: '#332c5c', lights: 1 },
      { h: 20.6, horizon: '#1e2350', zenith: '#05081c', away: '#141a3a', fog: '#121738', fogSun: '#1c2148', cloudLit: '#4a3a7a', cloudShade: '#0a0d1e' },
      { h: 0, horizon: '#1e2350', zenith: '#05081c', away: '#141a3a', fog: '#121738', fogSun: '#1c2148', cloudLit: '#30386e', cloudShade: '#0a0d1e' },
      { h: 24, horizon: '#1e2350', zenith: '#05081c', away: '#141a3a', fog: '#121738', fogSun: '#1c2148', cloudLit: '#30386e', cloudShade: '#0a0d1e' },
    ],
  },
  // a still, deep lake that mirrors the gate and the mountain at dawn and dusk: its bed doesn't show,
  // not even far off through the channel under the hump bridge from a camera low over the water
  water: { colour: '#1d4f5a', wind: 0.12, calm: 0.02, near: 0.96 },
  backdrop: {
    kind: 'volcano', x: SUMMIT.x, z: SUMMIT.z, height: SUMMIT.y, radius: 7500, profile: 1.7, crater: 320, snowline: 0.62,
    segments: [[48, 16], [96, 24], [128, 32]],
  },
  kit,
  audio: {
    // the shrine hill's cedars on the sprint, the lake's shore on the circuit
    places: ['cedar', 'lake'],
    place: (r) => (r.theme === 'shrine' ? 'cedar' : 'lake'),
    beds: (r) => (r.theme === 'shrine' ? { water: 0.15, trees: 1 } : { water: 0.25, trees: 0.45 }),
  },
  credits: [['Lake Kagami', 'Terrain, roads, shrine, garden and lake generated from the route data']],
};
