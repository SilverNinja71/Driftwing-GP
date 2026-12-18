# Cherry trees and the Ukiyo Sakura landmark

Run these with Node from a folder that has `@gltf-transform/{core,extensions,functions}`, `meshoptimizer` and `sharp` installed.

## Cherry tree (src/cities/japan/sakuraTree.json)

1. `node obj2glb.mjs "Old_Tree.obj" oldtree_raw.glb` converts the OBJ to a GLB, keeping its `bark` and `flowers` materials apart.
2. `node bake-tree.mjs oldtree_raw.glb src/cities/japan/sakuraTree.json` bakes it to about 70 KB:
   - the bark, simplified to about 390 triangles (near) and 70 (far)
   - the blossom, gathered into puffs by k-means on the flower cards (34 near, 11 far)
   - 1300 of the flower cards themselves, as a centre and two half-edges

   `src/cities/japan/sakuraTree.ts` builds the game's tree from the baked data: about 1.6K triangles near and 290 far.

## Ukiyo Sakura (public/models/ukiyo_sakura.glb)

`node ukiyo.mjs ukiyo_sakura.glb public/models/ukiyo_sakura.glb 0.08 2.0 0.01 512`:
- keeps 8 % of its separate maple leaves and grows each one 2x about its own centre
- removes the figure's jewellery
- simplifies the rest
- reduces textures to 512 px WebP, and quantizes

It goes from 1.2M triangles to 59K, and from 136 MB to 3.4 MB.
