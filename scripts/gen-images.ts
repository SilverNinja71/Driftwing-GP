// Bakes Driftwing GP's illustrations with fal.ai, ahead of time, into public/art/<id>.jpg
// (listed in public/art/index.json for the game): the loading art, a postcard per route
// (postcard_<route id>) and portraits of the crew chief and rivals.
//
// Nothing has words in it: the game sets every name and brand in its own type on top, so no
// image can carry a misspelt or real-world logo. Without the files the game draws its own
// stand-ins.
//
//   npm run gen:images -- --dry-run      what would be made; needs no key
//   FAL_KEY=… npm run gen:images         make the missing or changed images
//
// Options: --only boot,portrait_tess  --force  --concurrency <n> (default 2)

import { CITIES } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import type { EventDef } from '../src/game/race';
import { CREW_CHIEF, RIVALS } from '../src/game/roster';
import type { RouteDef } from '../src/world/track';
import {
  download, humanizeId, imageType, isMain, joinList, parseArgs, report, request, requireKey, runJobs,
  sanitizeOriginalIp, sha1, sleep, updateIndex, type Job,
} from './sponsor/common';

const QUEUE = 'https://queue.fal.run';
const MODEL = 'fal-ai/flux/dev';

export interface Picture { id: string; w: number; h: number; prompt: string; use: string }

const NO_TEXT = 'No text, no letters, no logos, no watermark, no signature.';
const POSTER = 'Painterly travel poster illustration with soft gouache texture, bold simple shapes, warm low light, rich vermilion, teal and gold palette.';
const PORTRAIT = 'Painted character portrait in a semi-realistic illustrated style, head and shoulders, three-quarter view, soft warm key light and cool rim light, plain softly graded background, friendly video game character art.';

const ROUTE_SCENES: Record<string, string> = {
  'japan-gates': 'A mountain road climbing through a long tunnel of vermilion shrine gates on a hill of tall cedars, stone lanterns along the verge, a snow-capped volcano rising beyond, golden evening light.',
  'japan-lake': 'A lakeside road curving along the shore of a mirror-still lake that reflects a perfect snow-capped volcano, a five-storey pagoda and cherry trees on the near shore, paper lanterns glowing along the water at dusk.',
  'amazon-canopy': 'A rainforest canyon road climbing past giant buttress-rooted kapok trees and mossy stone ruins toward a thundering waterfall plunging into a misty gorge beneath a towering canopy tree, warm golden light.',
  'amazon-varzea': 'A timber boardwalk and rainforest circuit curving over a lily-covered lagoon and flooded forest beneath giant canopy trees, fireflies and warm lanterns glowing over still brown river water at dusk.',
};

const THEME_VISUALS: Record<string, string> = {
  shrine: 'vermilion shrine gates, stone lanterns, and tall hillside cedars',
  lake: 'a calm mirror lake, wooden boathouses, and lantern-lit waterfront trees',
  canopy: 'giant buttress-rooted rainforest trees, mossy stone ruins, and a mist-filled waterfall gorge',
  varzea: 'a timber boardwalk over a lily-covered flooded forest lagoon and calm brown river water',
  mesas: 'towering red sandstone mesas, desert scrub, and timber canyon trestles',
  goldspur: 'a sun-bleached timber frontier canyon town surrounded by desert cliffs and saguaro silhouettes',
  strait: 'a sweeping coastal bay, steep waterfront piers, and an original unnamed red steel suspension bridge',
  hills: 'steep coastal hillside streets, terraced townhouses, and sunlit bay headlands below',
  wharf: 'harbour piers, wet coastal avenues, and city skyline silhouettes across calm water',
  avenue: 'rain-slicked metropolitan avenues, glowing warm streetlights, and soaring glass towers',
  city: 'wide sun-washed boulevards, grand stone arches, and an original terraced sports arena',
  canal: 'stone canal quays, arched footbridges, and moored wooden boats along shimmering water',
  lagoon: 'an open coastal lagoon, stone seawalls, and distant terracotta rooftops across the water',
  glacier: 'sheer snow-draped mountain ridges, glacial ice ledges, and crisp high-altitude switchbacks',
  cave: 'an illuminated stone and ice mountain cavern opening onto snow-clad peaks',
  piazza: 'sun-baked stone piazzas, ancient arched colonnades, and cypress-lined hairpin turns',
  ruins: 'sunlit marble hilltop ruins, olive groves, and coastal cliffs overlooking deep blue sea',
};

function moodFromEvents(events: EventDef[]): string {
  const pick = events.find((e) => e.type === 'sunset') ?? events[0];
  if (!pick) return 'warm golden-hour light with long dramatic shadows';
  const weathers = pick.sweep.weather ?? [];
  if (weathers.some((w) => w.rain >= 0.45)) return 'dramatic clearing rain with wet reflections on the asphalt';
  if (weathers.some((w) => w.fog >= 0.45)) return 'soft morning mist drifting across the landscape';
  const from = pick.sweep.from;
  const to = pick.sweep.to;
  if (from >= 19 || to >= 21) return 'warm dusk and glowing lanterns under an indigo twilight sky';
  if (from >= 16.5 || to >= 18) return 'warm golden-hour sunset light with long dramatic shadows';
  if (from < 7) return 'rose-and-gold dawn light breaking over the horizon';
  return 'crisp sunlit afternoon contrast';
}

function buildPostcardPrompt(city: CityDef, route: RouteDef, events: EventDef[]): string {
  const curated = ROUTE_SCENES[route.id];
  if (curated) return `${curated} ${POSTER} ${NO_TEXT}`;

  const roadKind = route.closed ? 'A sweeping circuit road' : 'A dramatic scenic sprint road';
  const themeHint = THEME_VISUALS[route.theme];
  const areaPart = route.area && route.area !== city.place ? `${route.area} in ${city.place}` : city.place;
  const visualClause = themeHint
    ? `through ${areaPart}, featuring ${themeHint}`
    : `winding through ${areaPart} (${humanizeId(route.theme)} landscape)`;

  const features: string[] = [];
  if (route.driftZones?.length) {
    features.push(`sweeping past ${joinList(route.driftZones.slice(0, 2).map((d) => d.name))}`);
  }
  if (route.wingGates?.length) {
    features.push('with a ramp launch overlooking a dramatic aerial glide gap');
  }
  if (city.backdrop?.kind === 'volcano') {
    features.push('a great snow-capped volcano rising on the horizon');
  } else if (city.land.waters.some((w) => w.kind === 'river')) {
    features.push('a wide winding river cutting through the valley');
  } else if (city.land.waters.length > 0 || city.land.seaLevel !== null) {
    features.push('calm reflective water catching the sky');
  }

  const featureText = features.length ? `, ${features.join(', ')}` : '';
  const mood = moodFromEvents(events);
  return sanitizeOriginalIp(
    `${roadKind} ${visualClause}${featureText}, ${mood}. A sleek original sports car without badges in the distance. ${POSTER} ${NO_TEXT}`,
  );
}

const PORTRAIT_PROMPTS: Record<string, { use: string; prompt: string }> = {
  tess: {
    use: 'radio and menus: Tess Marlow, crew chief',
    prompt: 'Tess Marlow, a motor racing crew chief in her mid forties, short practical silver-streaked auburn hair, sun-weathered face, a headset with a boom microphone around her neck, a navy team jacket with no logos, a dry knowing half smile.',
  },
  mags: {
    use: 'radio and standings: Marisol "Mags" Ferro',
    prompt: 'Marisol "Mags" Ferro, a three-time racing champion in her late thirties, Spanish, dark hair in a tight low bun, sharp cheekbones, cool confident gaze, a royal blue racing suit with no logos, helmet under her arm.',
  },
  nyx: {
    use: 'radio and standings: Nyx Calder',
    prompt: 'Nyx Calder, a racing driver in her late twenties, choppy black hair with a violet streak, smoky eyes, a teasing smirk, a deep purple racing suit with no logos, lit by cool evening light.',
  },
  dario: {
    use: 'radio and standings: Dario Venn',
    prompt: 'Dario Venn, a flamboyant Italian racing driver in his early thirties, wavy dark hair, trimmed beard, a big theatrical grin, sunglasses pushed up on his head, a golden yellow racing suit with no logos.',
  },
  celeste: {
    use: 'radio and standings: Celeste Arden',
    prompt: 'Celeste Arden, a calm rookie racing driver and former test pilot in her early twenties, light brown hair in a neat braid, freckles, steady focused eyes, a sky blue racing suit with no logos, aviator sunglasses clipped to the collar.',
  },
  rook: {
    use: 'standings: Hollis Rook',
    prompt: 'Hollis Rook, a gruff veteran racing driver in his fifties, grey stubble, a broken nose, a scowl, a battered silver-grey racing suit with no logos.',
  },
  pia: {
    use: 'standings: Pia Okafor',
    prompt: 'Pia Okafor, a young Nigerian-British rally driver around nineteen, bright grin, braids tied back under a cap worn backwards, a forest green racing suit with no logos, mud flecks on her cheek.',
  },
};

export function buildPictures(cities: CityDef[] = CITIES): Picture[] {
  const boot: Picture = {
    id: 'boot', w: 1536, h: 864, use: 'loading screen',
    prompt: `A sleek original sports car with a slim fold-out wing gliding low over a koi pond and a red arched bridge, past a run of vermilion shrine gates on a cedar hill, a great snow-capped volcano glowing in the golden evening light beyond a still lake, long shadows, sense of speed. Cinematic key art. ${POSTER} The car has no badges. ${NO_TEXT}`,
  };

  const postcards: Picture[] = [];
  for (const city of cities) {
    const orderedIds = [...new Set([...city.routeOrder, ...Object.keys(city.routes)])];
    for (const routeId of orderedIds) {
      const makeRoute = city.routes[routeId];
      if (!makeRoute) continue;
      const route = makeRoute();
      const events = city.events.filter((e) => e.route === route.id);
      postcards.push({
        id: `postcard_${route.id}`,
        w: 1024,
        h: 640,
        use: sanitizeOriginalIp(`event card for ${route.name} (${city.place})`),
        prompt: buildPostcardPrompt(city, route, events),
      });
    }
  }

  const rosterPeople = [
    { id: CREW_CHIEF.id, name: CREW_CHIEF.name, bio: CREW_CHIEF.role },
    ...RIVALS.map((r) => ({ id: r.id, name: r.name, bio: r.bio })),
  ];
  const portraits: Picture[] = rosterPeople.map((person) => {
    const preset = PORTRAIT_PROMPTS[person.id];
    if (preset) {
      return { id: `portrait_${person.id}`, w: 768, h: 768, use: preset.use, prompt: `${preset.prompt} ${PORTRAIT} ${NO_TEXT}` };
    }
    return {
      id: `portrait_${person.id}`,
      w: 768,
      h: 768,
      use: sanitizeOriginalIp(`standings: ${person.name}`),
      prompt: sanitizeOriginalIp(`${person.name}, a motorsport racer (${person.bio}), wearing a clean unbranded racing suit with no logos. ${PORTRAIT} ${NO_TEXT}`),
    };
  });

  return [boot, ...postcards, ...portraits];
}

export const PICTURES: Picture[] = buildPictures(CITIES);

export function planImageJobs(cities: CityDef[] = CITIES): (Job & { pic: Picture })[] {
  return buildPictures(cities).map((p) => ({
    id: p.id,
    base: `art/${p.id}`,
    pic: p,
    cost: (p.w * p.h) / 1e6,
    spec: { prompt: p.prompt, width: p.w, height: p.h, model: MODEL, use: p.use },
    label: `${p.w}×${p.h}  ${p.use}`,
  }));
}

/** The key only ever goes to fal's own queue host. */
function falUrl(u: unknown): string {
  const url = new URL(String(u));
  if (url.protocol !== 'https:' || !/(^|\.)fal\.run$/.test(url.hostname)) throw new Error(`fal.ai pointed to an unexpected address (${url.hostname}); stopping so the key isn't sent there.`);
  return url.toString();
}

async function make(p: Picture, auth: Record<string, string>) {
  const submit = await request(`${QUEUE}/${MODEL}`, {
    service: 'fal.ai', method: 'POST', headers: auth,
    body: JSON.stringify({
      prompt: p.prompt, image_size: { width: p.w, height: p.h }, num_inference_steps: 28, guidance_scale: 3.5,
      num_images: 1, seed: parseInt(sha1(p.id).slice(0, 7), 16),
      output_format: 'jpeg', enable_safety_checker: true,
    }),
  });
  const q = (await submit.json()) as { request_id?: string; status_url?: string; response_url?: string };
  if (!q.request_id) throw new Error('fal.ai accepted the request but returned no request id.');
  const statusUrl = falUrl(q.status_url ?? `${QUEUE}/${MODEL}/requests/${q.request_id}/status`);
  const resultUrl = falUrl(q.response_url ?? `${QUEUE}/${MODEL}/requests/${q.request_id}`);
  const t0 = Date.now();
  for (;;) {
    await sleep(2500);
    const s = (await (await request(statusUrl, { service: 'fal.ai', headers: auth })).json()) as { status?: string };
    if (s.status === 'COMPLETED') break;
    if (s.status && !['IN_QUEUE', 'IN_PROGRESS'].includes(s.status)) throw new Error(`fal.ai reports ${s.status} for ${p.id}.`);
    if (Date.now() - t0 > 600_000) throw new Error(`fal.ai took over 10 minutes on ${p.id}; try again later.`);
  }
  const out = (await (await request(resultUrl, { service: 'fal.ai', headers: auth })).json()) as {
    images?: { url: string; width?: number; height?: number }[]; seed?: number; has_nsfw_concepts?: boolean[];
  };
  if (out.has_nsfw_concepts?.[0]) throw new Error(`fal.ai's safety check flagged ${p.id}; change its prompt and try again.`);
  const img = out.images?.[0];
  if (!img?.url) throw new Error(`fal.ai finished ${p.id} without an image.`);
  const data = await download(img.url, 'fal.ai');
  const ext = imageType(data);
  if (!ext) throw new Error(`The file fal.ai returned for ${p.id} isn't an image.`);
  return { data, ext, meta: { model: MODEL, seed: out.seed, width: img.width ?? p.w, height: img.height ?? p.h } };
}

async function main() {
  const args = parseArgs();
  const key = args.dryRun ? '' : requireKey(['FAL_KEY', 'FAL_API_KEY'], 'fal.ai');
  const auth = { Authorization: `Key ${key}`, 'content-type': 'application/json' };
  const jobs = planImageJobs(CITIES);
  await runJobs({
    tool: 'images', service: 'fal.ai', jobs, args, concurrency: Number(args.values.get('concurrency')) || 2,
    costUnit: `megapixels with ${MODEL} (check fal's price for the model)`,
    make: (j) => make(j.pic, auth),
    saved: (j, file) => updateIndex('art/index.json', j.id, file),
  });
}

if (isMain(import.meta.url)) {
  main().catch((e) => {
    console.error('\nImage generation stopped:');
    report(e);
    process.exit(1);
  });
}
