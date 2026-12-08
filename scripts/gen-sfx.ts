// Bakes ambient sound beds and a few signature sound effects with ElevenLabs, ahead of time,
// into public/audio/<id>.mp3, and lists them in public/audio/index.json for the game.
// The engine, tyres, impacts and interface sounds stay synthesised live (src/audio/audio.ts);
// these add the places and moments around them. Without the files the game simply goes
// without them.
//
//   npm run gen:sfx -- --dry-run            what would be made; needs no key
//   ELEVENLABS_API_KEY=… npm run gen:sfx    make the missing or changed sounds
//
// Options: --only amb_coast,sfx_wing_deploy  --force  --concurrency <n> (default 2)

import { ApiError, audioType, parseArgs, report, request, requireKey, runJobs, updateIndex, type Job } from './sponsor/common';

const API = 'https://api.elevenlabs.io';
const FORMAT = 'mp3_44100_128';
const MODEL = 'eleven_text_to_sound_v3';
const FALLBACK_MODEL = 'eleven_text_to_sound_v2';

interface Sound { id: string; seconds: number; loop?: boolean; influence?: number; prompt: string; use: string }

export const SOUNDS: Sound[] = [
  // Ambient beds: seamless loops the game crossfades by place, time of day and weather.
  {
    id: 'amb_coast', seconds: 30, loop: true, use: 'Corniche Alta and Gull Point by day',
    prompt: 'Mediterranean coastline ambience on a warm summer afternoon: gentle waves washing against rocks below a cliff, distant seagulls, soft warm breeze, cicadas in the pines. No music, no voices.',
  },
  {
    id: 'amb_harbour', seconds: 30, loop: true, use: 'Porto Lume',
    prompt: 'Small Mediterranean harbour town ambience: water lapping against moored wooden boats, ropes creaking, rigging clinking against masts, distant gulls, faint cafe chatter far away. No music.',
  },
  {
    id: 'amb_forest', seconds: 30, loop: true, use: 'Greywater Pines and Halvard Pass',
    prompt: 'Pine forest ambience in the hills above the Mediterranean on a summer afternoon: wind moving through tall pines in slow gusts, a creaking trunk, songbirds and a distant woodpecker, a faint river far below. No music, no voices.',
  },
  {
    id: 'amb_night', seconds: 30, loop: true, use: 'every route after sunset',
    prompt: 'Warm coastal night ambience: crickets and cicadas, slow quiet surf on a beach, a light night breeze through dry grass. Calm and spacious. No music, no voices.',
  },
  {
    id: 'amb_rain', seconds: 30, loop: true, use: 'rain showers',
    prompt: 'Steady summer rain shower falling on an open coastal road and rocks, occasional distant rolling thunder, gusts of wind. No music.',
  },
  {
    id: 'amb_crowd', seconds: 25, loop: true, use: 'the start and finish area',
    prompt: 'Lively outdoor motor race crowd in the distance: cheering, clapping, air horns and whistles, flags flapping in the wind. Festive atmosphere.',
  },
  {
    id: 'amb_glide', seconds: 12, loop: true, influence: 0.6, use: 'while the Driftwing glides',
    prompt: 'Rushing high speed wind over a carbon fibre wing in flight, steady airflow roar with a soft whistling edge. No engine.',
  },
  // One-shots for the moments the game is built around.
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

const args = parseArgs();
const key = args.dryRun ? '' : requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');
let model = MODEL;

async function make(s: Sound) {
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

const jobs: (Job & { sound: Sound })[] = SOUNDS.map((s) => ({
  id: s.id, base: `audio/${s.id}`, sound: s, cost: s.seconds,
  spec: { prompt: s.prompt, seconds: s.seconds, loop: !!s.loop, influence: s.influence ?? 0.4, format: FORMAT, use: s.use },
  label: `${s.loop ? 'loop' : 'once'} ${String(s.seconds).padStart(4)} s  ${s.use}`,
}));

runJobs({
  tool: 'sfx', service: 'ElevenLabs', jobs, args, costUnit: 'seconds of generated sound (check your plan for the credit rate)',
  concurrency: Number(args.values.get('concurrency')) || 2,
  make: (j) => make(j.sound),
  saved: (j, file) => updateIndex('audio/index.json', j.id, file),
}).catch((e) => {
  console.error('\nSound generation stopped:');
  report(e);
  process.exit(1);
});
