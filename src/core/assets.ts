// Files made ahead of time by the sponsor scripts (scripts/gen-*.ts) and shipped in the build:
// public/audio, public/art and public/models, each listed in a small index.json. The game
// reads the indexes once and uses its own code-made sounds and drawings for anything that
// isn't listed, so every build plays the same with or without them.

export type AssetKind = 'audio' | 'art' | 'models';

const index: Record<AssetKind, Record<string, string>> = { audio: {}, art: {}, models: {} };
let ready: Promise<void> | null = null;

/** Start reading the indexes (once); resolves when all three are in, or failed. */
export function loadAssetIndexes(): Promise<void> {
  ready ??= Promise.all(
    (['audio', 'art', 'models'] as const).map(async (kind) => {
      try {
        const res = await fetch(`./${kind}/index.json`);
        if (res.ok) index[kind] = (await res.json()) as Record<string, string>;
      } catch { /* not in this build */ }
    }),
  ).then(() => undefined);
  return ready;
}

/** The URL of a baked file, or null if this build doesn't have it. */
export function assetUrl(kind: AssetKind, id: string): string | null {
  const file = index[kind][id];
  // only plain relative paths inside the build
  return typeof file === 'string' && /^[\w-]+\/[\w.-]+$/.test(file) ? `./${file}` : null;
}

/** A baked model's scene. A model file is a GLB; where a host can only serve text, the build may
 *  carry it as `<name>.glb.json` holding `{ "glb": "<base64>" }` (scripts/preview-pack.py), which
 *  this decodes and parses the same way. */
export async function loadModelScene(url: string): Promise<import('three').Group> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  if (!url.endsWith('.glb.json')) return (await loader.loadAsync(url)).scene;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const b64 = ((await res.json()) as { glb: string }).glb;
  const bin = atob(b64), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return (await loader.parseAsync(buf.buffer, './')).scene;
}
