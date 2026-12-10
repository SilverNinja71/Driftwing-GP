// Bakes Driftwing GP's soundtrack with ElevenLabs Music, ahead of time, into
// public/audio/<id>.mp3 (listed in public/audio/index.json).
//
// "Chasing the Sun" applies to the music too: the three race tracks share a tempo and key, and
// the game crossfades from the day track to the dusk track to the night track as the sun sets
// during a race. The tracks play in every city of the world tour, so they name no place (and no
// artist). Without the files the game races to its engines alone.
//
//   npm run gen:music -- --dry-run            what would be made; needs no key
//   ELEVENLABS_API_KEY=… npm run gen:music    make the missing or changed tracks
//
// Options: --only music_title  --force  (one track at a time: music takes a while)

import { CITIES } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import {
  ApiError, audioType, isMain, joinList, parseArgs, report, request, requireKey, runJobs, sanitizeOriginalIp,
  updateIndex, type Job,
} from './sponsor/common';

const API = 'https://api.elevenlabs.io';
const MODEL = 'music_v2_5';

export interface Track {
  id: string;
  seconds: number;
  prompt: string;
  use: string;
  tags: string[];
}

export const SHARED_RACE_DELIVERY =
  'Instrumental only, no vocals. 124 BPM, in A minor. Steady energy that sits under engine sounds, with no long silences. Ends on a sustained note so it can loop.';

export function buildTracks(cities: CityDef[] = CITIES): Track[] {
  const tourStops = sanitizeOriginalIp(cities.length ? joinList(cities.map((c) => c.place)) : 'a global racing tour');
  return [
    {
      id: 'music_title', seconds: 80, use: `title screen and menus (${cities.length} tour stops)`,
      tags: ['instrumental', '112 BPM', 'D major', 'loop'],
      prompt: `Sun-drenched theme for a world-touring racing game menu spanning ${tourStops}: warm analog synth pads, a bright plucked-string melody over soft bells, punchy live drums, a hopeful lift in the second half. Instrumental only, no vocals. 112 BPM, in D major. Ends on a sustained chord so it can loop.`,
    },
    {
      id: 'music_race_day', seconds: 150, use: 'racing in daylight and golden hour',
      tags: ['instrumental', '124 BPM', 'A minor', 'daylight', 'loop'],
      prompt: `Bright driving music for racing in daylight across a world tour spanning ${tourStops}: funky slap bass, shimmering synth arpeggios, crisp live drums and bright guitar licks, optimistic and fast across coastal highways, canyons, and forest passes. ${SHARED_RACE_DELIVERY}`,
    },
    {
      id: 'music_race_dusk', seconds: 150, use: 'racing at sunset',
      tags: ['instrumental', '124 BPM', 'A minor', 'sunset', 'loop'],
      prompt: `Sunset synthwave for racing across open world-tour horizons as the sun goes down: warm analog bass, soaring lead synth, gated reverb drums, a little melancholy but still driving forward. ${SHARED_RACE_DELIVERY}`,
    },
    {
      id: 'music_race_night', seconds: 150, use: 'racing after dark',
      tags: ['instrumental', '124 BPM', 'A minor', 'night', 'loop'],
      prompt: `Night drive music for racing after dark through glowing avenues, water-lit passes, and moonlit roads across ${tourStops}: deep pulsing bass, dark glassy synths, tight electronic drums, focused and hypnotic, with bright highlights like passing streetlights. ${SHARED_RACE_DELIVERY}`,
    },
    {
      id: 'music_results', seconds: 20, use: 'the results screen after a race',
      tags: ['instrumental', '124 BPM', 'A major', 'fanfare'],
      prompt: `Short triumphant finish fanfare for a world-tour racing podium across ${tourStops}: bright brass-like synths over plucked-string strums and a big drum fill, ending on a warm sustained major chord. Instrumental only, no vocals. 124 BPM, in A major.`,
    },
  ];
}

export const TRACKS: Track[] = buildTracks(CITIES);

export function planMusicJobs(cities: CityDef[] = CITIES): (Job & { track: Track })[] {
  return buildTracks(cities).map((t) => ({
    id: t.id,
    base: `audio/${t.id}`,
    track: t,
    cost: t.seconds / 60,
    spec: { prompt: t.prompt, seconds: t.seconds, use: t.use, tags: t.tags },
    label: `${String(t.seconds).padStart(4)} s  ${t.use}`,
  }));
}

let withModel = true;
let withFormat = true;

async function make(t: Track, key: string) {
  for (;;) {
    const body: Record<string, unknown> = { prompt: t.prompt, music_length_ms: t.seconds * 1000, force_instrumental: true };
    if (withModel) body.model_id = MODEL;
    try {
      const res = await request(`${API}/v1/music${withFormat ? '?output_format=mp3_44100_128' : ''}`, {
        service: 'ElevenLabs', method: 'POST', timeoutMs: 600_000, tries: 2,
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = new Uint8Array(await res.arrayBuffer());
      const ext = audioType(data);
      if (!ext || data.length < 10_000) throw new Error(`ElevenLabs sent back something that isn't audio for ${t.id} (${data.length} bytes).`);
      return { data, ext, meta: { model: withModel ? MODEL : 'the service default' } };
    } catch (e) {
      if (e instanceof ApiError && [400, 422].includes(e.status) && withFormat && /output_format/i.test(e.body)) {
        withFormat = false;
        continue;
      }
      if (e instanceof ApiError && [400, 404, 422].includes(e.status) && withModel && /model/i.test(e.body)) {
        console.log(`  ElevenLabs won't take ${MODEL} here; using its default music model.`);
        withModel = false;
        continue;
      }
      if (e instanceof ApiError && (e.status === 402 || e.status === 403)) {
        console.error('  ElevenLabs Music may need a paid plan. Everything else works without it.');
      }
      throw e;
    }
  }
}

async function main() {
  const args = parseArgs();
  const key = args.dryRun ? '' : requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');
  const jobs = planMusicJobs(CITIES);
  await runJobs({
    tool: 'music', service: 'ElevenLabs', jobs, args, concurrency: 1,
    costUnit: 'minutes of music (check your plan for the credit rate)',
    make: (j) => make(j.track, key),
    saved: (j, file) => updateIndex('audio/index.json', j.id, file),
  });
}

if (isMain(import.meta.url)) {
  main().catch((e) => {
    console.error('\nMusic generation stopped:');
    report(e);
    process.exit(1);
  });
}
