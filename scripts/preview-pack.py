#!/usr/bin/env python3
"""Copies a build (dist) for a host that serves text, images, fonts and audio but not .glb files:
each model becomes <name>.glb.json, {"glb": "<base64>"}, which src/core/assets.ts loadModelScene
decodes. The game itself is unchanged.

  python3 scripts/preview-pack.py dist <out_dir>
"""
import base64, json, os, shutil, sys

src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(src, out)
idx_path = os.path.join(out, 'models', 'index.json')
idx = json.load(open(idx_path))
for k, v in list(idx.items()):
    if not v.endswith('.glb'):
        continue
    p = os.path.join(out, v)
    data = base64.b64encode(open(p, 'rb').read()).decode()
    json.dump({'glb': data}, open(p + '.json', 'w'))
    os.remove(p)
    idx[k] = v + '.json'
json.dump(idx, open(idx_path, 'w'), indent=2)
print('packed', ', '.join(idx))
