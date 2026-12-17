// Bakes ambient sound beds and a few signature sound effects with ElevenLabs, ahead of time,
// into public/audio/<id>.mp3, and lists them in public/audio/index.json for the game.
// The engine, tyres, impacts and interface sounds stay synthesised live (src/audio/audio.ts);
// these add the places and moments around them. Without the files the game simply goes
// without them.
//
//   npm run gen:sfx -- --dry-run            what would be made; needs no key
//   ELEVENLABS_API_KEY=… npm run gen:sfx    make the missing or changed sounds
//
// Options: --only amb_lake,sfx_wing_deploy  --force  --concurrency <n> (default 2)

import { CITIES } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import type { RouteDef } from '../src/world/track';
import {
  ApiError, audioType, humanizeId, isMain, joinList, parseArgs, report, request, requireKey, runJobs,
  sanitizeOriginalIp, updateIndex, type Job,
} from './sponsor/common';

const API = 'https://api.elevenlabs.io';
const FORMAT = 'mp3_44100_128';
const MODEL = 'eleven_text_to_sound_v3';
const FALLBACK_MODEL = 'eleven_text_to_sound_v2';

export interface Sound { id: string; seconds: number; loop?: boolean; influence?: number; prompt: string; use: string }

const PLACE_HINTS: Record<string, string> = {
  cedar: 'Ancient cedar forest on a hillside sanctuary: wind moving through tall cedars in slow gusts, a creaking trunk, cicadas and evening birds, a distant temple bell fading slowly',
  lake: 'Calm lake shore at the foot of a mountain: small ripples lapping against a stone embankment and wooden boat moorings, reeds rustling in a light breeze, a few frogs and water birds',
  forest: 'Lush rainforest canopy and river gorge: layered bird calls and distant tree frogs, warm wind through broad leaves, soft rush of a waterfall and wide river in the valley below',
  mesas: 'High desert mesas and redrock canyon rim: dry warm wind whistling across sandstone cliffs, sparse scrub rustling, distant hawk cry and wide open canyon air',
  goldspur: 'Timber canyon road and dry river gulch: warm breeze over wooden trestles, dry grass and pebbles shifting, quiet desert air with distant crickets',
  strait: 'Breezy coastal strait and waterfront headlands: salt wind rushing past steel bridge cables, gentle harbour swells slapping stone pilings, distant sea gulls',
  hills: 'Steep coastal hill avenues: crisp ocean breeze funnelled between hillside rooftops, distant harbour foghorn, rustling cypress trees and quiet city air',
  wharf: 'Bustling waterfront pier and tidal basin: harbour waves slapping wooden pilings, gulls wheeling overhead, soft distant foghorn and metallic mooring creaks',
  avenue: 'Wide urban boulevard after dusk: airy city canyon breeze, distant echo of traffic hum, rustling street trees and soft rain-slicked pavement resonance',
  city: 'Warm Mediterranean hillside boulevard: dry afternoon breeze through plane trees, distant plaza fountain murmur, swifts wheeling in warm stone courtyards',
  canal: 'Quiet stone canal basin: gentle water lapping softly against stone steps and moored wooden boats, distant footsteps and soft echoes under arched bridges',
  lagoon: 'Open coastal lagoon: wide salt breeze skimming over shallow water, soft lap of tidal ripples, distant shorebirds and gentle reed rustle',
  glacier: 'High alpine snow pass and glacial ridge: brisk thin mountain wind sweeping over ice and rock faces, crisp airy gusts and distant snow drift hiss',
  cave: 'Echoing mountain ice and stone cavern: deep hollow air currents, slow water drips echoing across rock walls, crisp crystalline wind at the portal',
  piazza: 'Grand stone plaza and ancient hillside amphitheatre: warm breeze drifting over sun-baked travertine arches, fountain water splashing, distant birds',
  ruins: 'Sunlit marble hilltop ruins overlooking the sea: warm dry coastal wind through olive groves and stone columns, cicadas singing in the heat',
};

function placeMotif(place: string): string | null {
  if (PLACE_HINTS[place]) return PLACE_HINTS[place];
  for (const token of place.toLowerCase().split(/[-_\s]+/)) {
    if (PLACE_HINTS[token]) return PLACE_HINTS[token];
  }
  return null;
}

function buildPlaceSound(
  place: string,
  refs: { city: CityDef; routes: RouteDef[] }[],
): Sound {
  const uses = refs.map(({ city, routes }) =>
    routes.length
      ? `${city.place}: ${humanizeId(place)} (${routes.map((r) => r.name).join(', ')})`
      : `${city.place}: ${humanizeId(place)}`,
  );
  const allRoutes = refs.flatMap((r) => r.routes);
  let maxWater = 0;
  let maxTrees = 0;
  for (const { city, routes } of refs) {
    for (const r of routes) {
      const b = city.audio.beds(r);
      maxWater = Math.max(maxWater, b.water);
      maxTrees = Math.max(maxTrees, b.trees);
    }
  }

  const motif = placeMotif(place);
  let body: string;
  if (motif) {
    body = motif;
  } else {
    const placesLabel = joinList([...new Set(refs.map((r) => r.city.place))]);
    const areas = [...new Set(allRoutes.map((r) => r.area).filter(Boolean))];
    const areaClause = areas.length ? ` around ${joinList(areas)}` : '';
    const cues: string[] = [];
    const hasRiver = refs.some(({ city }) => city.land.waters.some((w) => w.kind === 'river'));
    const hasSeaOrPond = refs.some(({ city }) => city.land.seaLevel !== null || city.land.waters.length > 0);
    if (maxWater >= 0.45 || hasRiver) cues.push('steady flowing water or shoreline swells close by');
    else if (maxWater >= 0.15 || hasSeaOrPond) cues.push('gentle water lapping in the distance');
    if (maxTrees >= 0.45) cues.push('wind moving steadily through dense foliage and trees');
    else if (maxTrees >= 0.15) cues.push('a light breeze stirring leaves and open air');
    else cues.push('open atmospheric air and subtle natural resonance');
    body = `${humanizeId(place)} outdoor environment in ${placesLabel}${areaClause}: ${joinList(cues)}`;
  }

  return {
    id: `amb_${place}`,
    seconds: 30,
    loop: true,
    use: sanitizeOriginalIp(uses.join('; ')),
    prompt: sanitizeOriginalIp(`${body}. Seamless ambient loop. No music, no voices.`),
  };
}

const SHARED_SOUNDS: Sound[] = [
  {
    id: 'amb_night', seconds: 30, loop: true, use: 'every route after sunset',
    prompt: 'Warm night ambience across open roads: crickets and evening insects, a light night breeze through grass and leaves, quiet distant water. Calm and spacious. Seamless ambient loop. No music, no voices.',
  },
  {
    id: 'amb_rain', seconds: 30, loop: true, use: 'rain showers',
    prompt: 'Steady rain shower falling on an open asphalt road and trees, rain dripping from leaves, occasional distant rolling thunder, gusts of wind. Seamless ambient loop. No music, no voices.',
  },
  {
    id: 'amb_crowd', seconds: 25, loop: true, use: 'the start and finish area',
    prompt: 'Lively outdoor motor race crowd in the distance: cheering, clapping, air horns and whistles, flags flapping in the wind. Festive atmosphere. Seamless ambient loop. No music.',
  },
  {
    id: 'amb_glide', seconds: 12, loop: true, influence: 0.6, use: 'while the Driftwing glides',
    prompt: 'Rushing high speed wind over a carbon fibre wing in flight, steady airflow roar with a soft whistling edge. Seamless ambient loop. No engine, no music.',
  },
  // One-shots for the moments the game is built around (matching SHOTS in src/audio/audio.ts).
  {
    id: 'sfx_wing_deploy', seconds: 1.6, influence: 0.6, use: 'the wing unfolding at a gate',
    prompt: 'A sleek carbon fibre wing unfolding quickly from a sports car: fast mechanical servo whir, an airy whoosh, then a solid locking clunk.',
  },
  {
    id: 'sfx_glide_land', seconds: 1.4, influence: 0.6, use: 'touching down after a glide',
    prompt: 'A sports car landing on asphalt after a short jump: heavy suspension thump, a short tyre chirp and a little rattle of the body.',
  },
  {
    id: 'sfx_gate_ready', seconds: 1.2, influence: 0.5, use: 'a wing gate opening for you',
    prompt: 'A bright, airy rising chime with a soft whoosh, like a gate of light opening. Clean and positive.',
  },
  {
    id: 'sfx_crowd_win', seconds: 6, use: 'winning a race',
    prompt: 'A large outdoor crowd erupting into loud cheers and applause as the winner crosses the finish line, air horns, whistles.',
  },
  {
    id: 'sfx_shutter', seconds: 0.6, influence: 0.7, use: 'taking a photo in photo mode',
    prompt: 'A single crisp mechanical camera shutter click with a short film advance.',
  },
  // The crowd's cheers (src/audio/crowd.ts synthesises them when these are missing).
  {
    id: 'sfx_crowd_start', seconds: 2.5, use: 'the crowd at the green light',
    prompt: 'A festive outdoor crowd at a street race bursting into cheers and quick rhythmic applause as the race starts, a few whistles. No music, no announcer.',
  },
  {
    id: 'sfx_crowd_gate', seconds: 2, use: 'the crowd as a car launches from a wing gate',
    prompt: 'A festive outdoor crowd by the roadside gasping then cheering in delight as a car leaps into the air, whistles. No music, no announcer.',
  },
  {
    id: 'sfx_crowd_flight', seconds: 3, use: 'the crowd as a big flight lands',
    prompt: 'A festive outdoor crowd roaring and cheering as a car lands a huge jump, an air horn and whistles. No music, no announcer.',
  },
];

export function buildSounds(cities: CityDef[] = CITIES): Sound[] {
  const byPlace = new Map<string, { city: CityDef; routes: RouteDef[] }[]>();
  for (const city of cities) {
    const routes = Object.values(city.routes).map((fn) => fn());
    for (const place of city.audio.places) {
      const matching = routes.filter((r) => city.audio.place(r) === place);
      const list = byPlace.get(place) ?? [];
      list.push({ city, routes: matching });
      byPlace.set(place, list);
    }
  }
  const placeSounds = [...byPlace.entries()].map(([place, refs]) => buildPlaceSound(place, refs));
  return [...placeSounds, ...SHARED_SOUNDS];
}

export const SOUNDS: Sound[] = buildSounds(CITIES);

export function planSfxJobs(cities: CityDef[] = CITIES): (Job & { sound: Sound })[] {
  return buildSounds(cities).map((s) => ({
    id: s.id,
    base: `audio/${s.id}`,
    sound: s,
    cost: s.seconds,
    spec: { prompt: s.prompt, seconds: s.seconds, loop: !!s.loop, influence: s.influence ?? 0.4, format: FORMAT, use: s.use },
    label: `${s.loop ? 'loop' : 'once'} ${String(s.seconds).padStart(4)} s  ${s.use}`,
  }));
}

let model = MODEL;

async function make(s: Sound, key: string) {
  for (;;) {
    try {
      const res = await request(`${API}/v1/sound-generation?output_format=${FORMAT}`, {
        service: 'ElevenLabs', method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({ text: s.prompt, model_id: model, duration_seconds: s.seconds, prompt_influence: s.influence ?? 0.4, loop: !!s.loop }),
      });
      const data = new Uint8Array(await res.arrayBuffer());
      const ext = audioType(data);
      if (!ext || data.length < 1000) throw new Error(`ElevenLabs sent back something that isn't audio for ${s.id} (${data.length} bytes).`);
      return { data, ext, meta: { model } };
    } catch (e) {
      if (e instanceof ApiError && [400, 404, 422].includes(e.status) && /model/i.test(e.body) && model !== FALLBACK_MODEL) {
        console.log(`  ElevenLabs won't take ${model} here; switching to ${FALLBACK_MODEL}.`);
        model = FALLBACK_MODEL;
        continue;
      }
      throw e;
    }
  }
}

async function main() {
  const args = parseArgs();
  const key = args.dryRun ? '' : requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');
  const jobs = planSfxJobs(CITIES);
  await runJobs({
    tool: 'sfx', service: 'ElevenLabs', jobs, args, costUnit: 'seconds of generated sound (check your plan for the credit rate)',
    concurrency: Number(args.values.get('concurrency')) || 2,
    make: (j) => make(j.sound, key),
    saved: (j, file) => updateIndex('audio/index.json', j.id, file),
  });
}

if (isMain(import.meta.url)) {
  main().catch((e) => {
    console.error('\nSound generation stopped:');
    report(e);
    process.exit(1);
  });
}
