// Bakes Driftwing GP's illustrations with fal.ai, ahead of time, into public/art/<id>.jpg
// (listed in public/art/index.json for the game): the loading art, a postcard per route,
// trackside billboard pictures and portraits of the crew chief and rivals.
//
// Nothing has words in it: the game sets every name and brand in its own type on top, so no
// image can carry a misspelt or real-world logo. Without the files the game draws its own
// stand-ins.
//
//   npm run gen:images -- --dry-run      what would be made; needs no key
//   FAL_KEY=… npm run gen:images         make the missing or changed images
//
// Options: --only boot,portrait_tess  --force  --concurrency <n> (default 2)

import {
  download, imageType, parseArgs, report, request, requireKey, runJobs, sha1, sleep, updateIndex, type Job,
} from './sponsor/common';

const QUEUE = 'https://queue.fal.run';
const MODEL = 'fal-ai/flux/dev';

interface Picture { id: string; w: number; h: number; prompt: string; use: string }

const NO_TEXT = 'No text, no letters, no logos, no watermark, no signature.';
const POSTER = 'Painterly travel poster illustration with soft gouache texture, bold simple shapes, warm Mediterranean light, rich teal and gold palette.';
const PORTRAIT = 'Painted character portrait in a semi-realistic illustrated style, head and shoulders, three-quarter view, soft warm key light and cool rim light, plain softly graded background, friendly video game character art.';
const BILLBOARD = 'Bold flat graphic illustration for a roadside billboard, vivid colours, clean shapes, lots of empty space at the top for a headline.';

export const PICTURES: Picture[] = [
  {
    id: 'boot', w: 1536, h: 864, use: 'loading screen',
    prompt: `A sleek original sports car with a slim fold-out wing gliding low over a golden limestone cliff road above a turquoise Mediterranean sea at sunset, sun low on the horizon, long shadows, sea spray, sense of speed. Cinematic key art. ${POSTER} The car has no badges. ${NO_TEXT}`,
  },
  {
    id: 'postcard_corniche', w: 1024, h: 640, use: 'event card for Corniche Alta',
    prompt: `Corniche Alta, a narrow cliff road carved into golden limestone high above a turquoise sea, guardrails, terraced lemon groves and umbrella pines, golden hour. ${POSTER} ${NO_TEXT}`,
  },
  {
    id: 'postcard_gull', w: 1024, h: 640, use: 'event card for Gull Point',
    prompt: `Gull Point, a winding headland road looping around a white lighthouse on a grassy cape, low stone walls, gulls over the waves, late afternoon light. ${POSTER} ${NO_TEXT}`,
  },
  {
    id: 'postcard_greywater', w: 1024, h: 640, use: 'event card for Greywater Pines',
    prompt: `Greywater Pines, a mountain road winding through tall pine forest in the hills above the sea, passing the head of a deep granite gorge with a dark green river far below, switchbacks climbing a ridge, low golden sun slanting through the trunks. ${POSTER} ${NO_TEXT}`,
  },
  {
    id: 'postcard_halvard', w: 1024, h: 640, use: 'event card for Halvard Pass',
    prompt: `Halvard Pass, a mountain road climbing in hairpins out of dark conifer woods, above a small dark tarn and past bare granite to a little granite chapel with a slate roof on a high col, beneath a snow-capped peak, first light coming over the ridge. ${POSTER} ${NO_TEXT}`,
  },
  {
    id: 'postcard_porto', w: 1024, h: 640, use: 'event card for Porto Lume',
    prompt: `Porto Lume, a pastel-coloured Mediterranean harbour town at dusk with a waterfront road along the quay, wooden fishing boats, warm string lights and lit windows. ${POSTER} ${NO_TEXT}`,
  },
  {
    id: 'bb_citrus', w: 1024, h: 512, use: 'billboard: a citrus soda',
    prompt: `A splash of sparkling lemonade with lemon and orange slices bursting out of a glass bottle with no label, sunshine yellow background. ${BILLBOARD} ${NO_TEXT}`,
  },
  {
    id: 'bb_ferry', w: 1024, h: 512, use: 'billboard: an island ferry line',
    prompt: `A white ferry crossing a sparkling blue sea toward green islands under a bright sky, gulls following. ${BILLBOARD} ${NO_TEXT}`,
  },
  {
    id: 'bb_tyres', w: 1024, h: 512, use: 'billboard: a tyre maker',
    prompt: `A dramatic close-up of a racing tyre tread kicking up a spray of water, dark charcoal background with a bright orange stripe. ${BILLBOARD} ${NO_TEXT}`,
  },
  {
    id: 'bb_radio', w: 1024, h: 512, use: 'billboard: a coastal radio station',
    prompt: `A retro transistor radio on a sunlit balcony wall with bougainvillea, sound waves drawn as playful curves, coral and teal palette. ${BILLBOARD} ${NO_TEXT}`,
  },
  {
    id: 'bb_gelato', w: 1024, h: 512, use: 'billboard: a gelato shop',
    prompt: `Three scoops of gelato, pistachio, lemon and strawberry, in a waffle cone against a pastel harbour background. ${BILLBOARD} ${NO_TEXT}`,
  },
  {
    id: 'portrait_tess', w: 768, h: 768, use: 'radio and menus: Tess Marlow, crew chief',
    prompt: `Tess Marlow, a motor racing crew chief in her mid forties, short practical silver-streaked auburn hair, sun-weathered face, a headset with a boom microphone around her neck, a navy team jacket with no logos, a dry knowing half smile. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_mags', w: 768, h: 768, use: 'radio and standings: Marisol "Mags" Ferro',
    prompt: `Marisol "Mags" Ferro, a three-time racing champion in her late thirties, Spanish, dark hair in a tight low bun, sharp cheekbones, cool confident gaze, a royal blue racing suit with no logos, helmet under her arm. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_nyx', w: 768, h: 768, use: 'radio and standings: Nyx Calder',
    prompt: `Nyx Calder, a racing driver in her late twenties, choppy black hair with a violet streak, smoky eyes, a teasing smirk, a deep purple racing suit with no logos, lit by cool evening light. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_dario', w: 768, h: 768, use: 'radio and standings: Dario Venn',
    prompt: `Dario Venn, a flamboyant Italian racing driver in his early thirties, wavy dark hair, trimmed beard, a big theatrical grin, sunglasses pushed up on his head, a golden yellow racing suit with no logos. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_celeste', w: 768, h: 768, use: 'radio and standings: Celeste Arden',
    prompt: `Celeste Arden, a calm rookie racing driver and former test pilot in her early twenties, light brown hair in a neat braid, freckles, steady focused eyes, a sky blue racing suit with no logos, aviator sunglasses clipped to the collar. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_rook', w: 768, h: 768, use: 'standings: Hollis Rook',
    prompt: `Hollis Rook, a gruff veteran racing driver in his fifties, grey stubble, a broken nose, a scowl, a battered silver-grey racing suit with no logos. ${PORTRAIT} ${NO_TEXT}`,
  },
  {
    id: 'portrait_pia', w: 768, h: 768, use: 'standings: Pia Okafor',
    prompt: `Pia Okafor, a young Nigerian-British rally driver around nineteen, bright grin, braids tied back under a cap worn backwards, a forest green racing suit with no logos, mud flecks on her cheek. ${PORTRAIT} ${NO_TEXT}`,
  },
];

const args = parseArgs();
const key = args.dryRun ? '' : requireKey(['FAL_KEY', 'FAL_API_KEY'], 'fal.ai');
const auth = { Authorization: `Key ${key}`, 'content-type': 'application/json' };

/** The key only ever goes to fal's own queue host. */
function falUrl(u: unknown): string {
  const url = new URL(String(u));
  if (url.protocol !== 'https:' || !/(^|\.)fal\.run$/.test(url.hostname)) throw new Error(`fal.ai pointed to an unexpected address (${url.hostname}); stopping so the key isn't sent there.`);
  return url.toString();
}

async function make(p: Picture) {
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

const jobs: (Job & { pic: Picture })[] = PICTURES.map((p) => ({
  id: p.id, base: `art/${p.id}`, pic: p, cost: (p.w * p.h) / 1e6,
  spec: { prompt: p.prompt, width: p.w, height: p.h, model: MODEL, use: p.use },
  label: `${p.w}×${p.h}  ${p.use}`,
}));

runJobs({
  tool: 'images', service: 'fal.ai', jobs, args, concurrency: Number(args.values.get('concurrency')) || 2,
  costUnit: `megapixels with ${MODEL} (check fal's price for the model)`,
  make: (j) => make(j.pic),
  saved: (j, file) => updateIndex('art/index.json', j.id, file),
}).catch((e) => {
  console.error('\nImage generation stopped:');
  report(e);
  process.exit(1);
});
