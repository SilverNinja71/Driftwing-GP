// Bakes trackside 3D props with Meshy, ahead of time, into public/models/<id>.glb (listed in
// public/models/index.json for the game): the Gull Point lighthouse, harbour boats, market
// stalls and the winner's trophy. The game scales each one to its real size, keeps it at
// least 4 m from the road like all scenery, and draws its own simple shapes where a file is
// missing.
//
//   npm run gen:models -- --dry-run           what would be made; needs no key
//   MESHY_API_KEY=… npm run gen:models        make the missing or changed props
//
// Options: --only lighthouse,trophy  --force  --concurrency <n> (default 2)
// Meshy deletes its result files a few days after a task, so each one is downloaded at once.

import { download, parseArgs, report, request, requireKey, runJobs, sleep, updateIndex, type Job } from './sponsor/common';

const API = 'https://api.meshy.ai';

interface Prop { id: string; polys: number; prompt: string; use: string }

const STYLE = 'Stylized realistic game asset, clean readable shapes, warm Mediterranean colours, sits flat on the ground, no text or logos.';

export const PROPS: Prop[] = [
  { id: 'lighthouse', polys: 12000, use: 'Gull Point landmark', prompt: `A white Mediterranean lighthouse tower with a red lantern room, an iron balcony and a small stone keeper's house at its base. ${STYLE}` },
  { id: 'fishing_boat', polys: 5000, use: 'Porto Lume harbour and coves', prompt: `A small wooden Mediterranean fishing boat painted blue and white with a tiny wheelhouse, coiled ropes and a lantern. ${STYLE}` },
  { id: 'market_stall', polys: 4000, use: 'Porto Lume waterfront', prompt: `A seaside market stall with a striped yellow and white canvas awning and wooden crates full of lemons and oranges. ${STYLE}` },
  { id: 'beach_umbrella', polys: 2500, use: 'beaches and terraces', prompt: `A teal and white striped beach umbrella with fringes, shading two wooden deck chairs. ${STYLE}` },
  { id: 'chapel', polys: 10000, use: 'Corniche Alta hilltops', prompt: `A small whitewashed Mediterranean chapel with a blue dome, a little bell tower and a wooden door. ${STYLE}` },
  { id: 'windmill', polys: 10000, use: 'Gull Point and the cliffs', prompt: `An old round stone windmill with a conical thatched roof and white triangular cloth sails. ${STYLE}` },
  { id: 'cafe_table', polys: 2500, use: 'Porto Lume quayside', prompt: `A round bistro table with two wrought iron chairs and a small cream parasol. ${STYLE}` },
  { id: 'trophy', polys: 12000, use: "the winner's trophy on the results screen", prompt: 'A gleaming gold racing trophy shaped like a cup with two swept wings as handles, on a dark green marble base. Polished metal, game asset, no text or logos.' },
];

const args = parseArgs();
const key = args.dryRun ? '' : requireKey(['MESHY_API_KEY', 'MESHY_KEY'], 'Meshy');
const auth = { Authorization: `Bearer ${key}`, 'content-type': 'application/json' };

interface Task {
  id?: string; status?: string; progress?: number;
  model_urls?: { glb?: string }; thumbnail_url?: string; task_error?: { message?: string };
  output?: { model_urls?: { glb?: string }; thumbnail_url?: string };
}

async function poll(id: string): Promise<Task> {
  let path = `/openapi/v2/tasks/${id}`;
  const t0 = Date.now();
  let shown = -1;
  for (;;) {
    await sleep(10_000);
    let t: Task;
    try {
      t = (await (await request(`${API}${path}`, { service: 'Meshy', headers: auth })).json()) as Task;
    } catch (e) {
      // older accounts may only have the per-type task path
      if (path.includes('/tasks/') && (e as { status?: number }).status === 404) { path = `/openapi/v2/text-to-3d/${id}`; continue; }
      throw e;
    }
    if (t.status === 'SUCCEEDED') return t;
    if (t.status === 'FAILED' || t.status === 'CANCELED') throw new Error(`Meshy task ${t.status.toLowerCase()}: ${t.task_error?.message ?? 'no reason given'}`);
    const p = Math.floor((t.progress ?? 0) / 25) * 25;
    if (p !== shown) { console.log(`    ${id.slice(0, 8)}… ${t.status?.toLowerCase() ?? 'waiting'} ${t.progress ?? 0}%`); shown = p; }
    if (Date.now() - t0 > 30 * 60_000) throw new Error('Meshy took over 30 minutes; the task may still finish on its website.');
  }
}

async function make(p: Prop) {
  const res = await request(`${API}/openapi/v2/text-to-3d`, {
    service: 'Meshy', method: 'POST', headers: auth,
    body: JSON.stringify({
      prompt: p.prompt, ai_model: 'latest', should_texture: true, texture_model: 'meshy-7', enable_pbr: true,
      should_remesh: true, topology: 'triangle', target_polycount: p.polys, target_formats: ['glb'],
    }),
  });
  const created = (await res.json()) as { result?: string; id?: string };
  const id = created.result ?? created.id;
  if (!id) throw new Error('Meshy accepted the request but returned no task id.');
  const t = await poll(id);
  const glb = t.model_urls?.glb ?? t.output?.model_urls?.glb;
  if (!glb) throw new Error(`Meshy finished ${p.id} without a GLB file.`);
  const data = await download(glb, 'Meshy');
  if (String.fromCharCode(...data.subarray(0, 4)) !== 'glTF') throw new Error(`The file Meshy returned for ${p.id} isn't a GLB model.`);
  return { data, ext: 'glb', meta: { task: id, model: 'latest' } };
}

const jobs: (Job & { prop: Prop })[] = PROPS.map((p) => ({
  id: p.id, base: `models/${p.id}`, prop: p, cost: 30,
  spec: { prompt: p.prompt, polys: p.polys, use: p.use },
  label: `${String(p.polys).padStart(6)} triangles  ${p.use}`,
}));

runJobs({
  tool: 'models', service: 'Meshy', jobs, args, concurrency: Number(args.values.get('concurrency')) || 2,
  costUnit: 'Meshy credits (30 each for a textured model on the latest model; check your plan)',
  make: (j) => make(j.prop),
  saved: (j, file) => updateIndex('models/index.json', j.id, file),
}).catch((e) => {
  console.error('\nModel generation stopped:');
  report(e);
  process.exit(1);
});
