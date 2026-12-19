#!/usr/bin/env node
/**
 * Generate high-resolution ambient sound effects for Japan (Lake Kagami) using
 * the ElevenLabs Sound Generation API (https://elevenlabs.io/docs/api-reference/sound-generation).
 *
 * Usage:
 *   ELEVENLABS_API_KEY="sk_..." node scripts/generate_japan_sfx_elevenlabs.js
 *
 * Outputs into public/audio/japan/:
 *   - waterfall_crushing.mp3
 *   - sheep_meadow.mp3
 *   - fish_splash.mp3
 *   - autumn_mountain_wind.mp3
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'audio', 'japan');
const API_KEY = process.env.ELEVENLABS_API_KEY;

if (!API_KEY) {
  console.error('Missing ELEVENLABS_API_KEY. Run with:');
  console.error('  ELEVENLABS_API_KEY="your_key" node scripts/generate_japan_sfx_elevenlabs.js');
  process.exit(1);
}

const CLIPS = [
  {
    file: 'waterfall_crushing.mp3',
    text: 'Powerful crushing mountain waterfall cascading violently over rocky cliffs into a deep pool, rich sub-bass rumble and mist spray, seamless ambient loop, high fidelity field recording, no music',
    duration_seconds: 10,
    prompt_influence: 0.45,
  },
  {
    file: 'sheep_meadow.mp3',
    text: 'Natural rural Japanese hillside pasture with two sheep bleating softly in the distance, light autumn breeze through grass, clean outdoor field recording, no music',
    duration_seconds: 6,
    prompt_influence: 0.5,
  },
  {
    file: 'fish_splash.mp3',
    text: 'Large koi fish leaping out of a calm mountain lake and splashing sharply back into the water with crisp water droplets and ripples, clean sound effect, no music',
    duration_seconds: 2.5,
    prompt_influence: 0.55,
  },
  {
    file: 'autumn_mountain_wind.mp3',
    text: 'Moody autumn wind sweeping across a high volcanic mountain ridge, rustling pine needles and crisp maple leaves, atmospheric outdoor ambience, seamless loop, no music',
    duration_seconds: 10,
    prompt_influence: 0.4,
  },
];

async function generateClip(clip) {
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: clip.text,
      duration_seconds: clip.duration_seconds,
      prompt_influence: clip.prompt_influence,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs API error (${res.status}) for ${clip.file}: ${errText}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const outPath = path.join(OUT_DIR, clip.file);
  await fs.writeFile(outPath, buf);
  console.log(`Saved ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`);
}

await fs.mkdir(OUT_DIR, { recursive: true });
for (const clip of CLIPS) {
  await generateClip(clip);
}
console.log('All Japan ElevenLabs SFX generated cleanly.');
