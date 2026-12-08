// New York landmarks scratch: the district building archetypes and the street props.
// Every archetype takes a lot (w frontage along local x, d depth along local z; the street is +z)
// and a height; local origin at the lot's centre on the ground.
import { Kit, THREE, V, sbox, tubeBox, cyl, cone, sphere, lathe, prism, slab, quad, tube } from './geo';

type Lod = 0 | 1 | 2;
export type Archetype = 'warehouse' | 'brownstone' | 'castiron' | 'office' | 'glass' | 'deco' | 'theatre' | 'brickres';

const body = (k: Kit, w: number, h: number, d: number, y: number, cell: string, mat: 'S' | 'G' = 'S', roof = 'tar') => {
  k.add(tubeBox(w, h, d, 0, y, 0), cell, mat);
  k.add(quad(V(-w / 2, y + h, -d / 2), V(w / 2, y + h, -d / 2), V(w / 2, y + h, d / 2), V(-w / 2, y + h, d / 2)), roof);
};

/** A brick warehouse or loft: ground floor (docks or shops), brick bays, a corbelled cornice,
 *  fire escapes on the street face, a canopy over the docks, a stair bulkhead on the roof. */
export function building(type: Archetype, w: number, d: number, h: number, lod: Lod, seed = 1): Kit {
  const k = new Kit(type);
  let r = (seed * 7919) % 233280;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  if (lod === 2) { body(k, w, h, d, 0, type === 'glass' ? 'bayGlass' : 'bayLimestone', type === 'glass' ? 'G' : 'S'); return k; }
  switch (type) {
    case 'warehouse':
    case 'brickres':
    case 'castiron': {
      const bay = type === 'castiron' ? 'bayCastIron' : type === 'brickres' ? 'bayTenement' : 'bayWarehouse';
      k.add(tubeBox(w, 4.5, d, 0, 0, 0), type === 'warehouse' ? 'bayDock' : 'bayShop');
      body(k, w, h - 4.5, d, 4.5, bay);
      if (lod === 0) {
        // the cornice (corbelled brick or a pressed-metal entablature) and a 1.1 m parapet behind it
        k.add(sbox(w + 1.2, 1.1, d + 1.2, 0, h - 1.1, 0), type === 'castiron' ? 'castIron' : 'brickBrown');
        k.add(tubeBox(w - 0.4, 1.1, d - 0.4, 0, h, 0), type === 'castiron' ? 'castIron' : 'brickBrown');
        // fire escapes on the street face: the lattice (alpha) and a slatted platform per floor
        const escapes = Math.max(1, Math.floor(w / 16)), floors = Math.floor((h - 6) / 3.6);
        for (let e = 0; e < escapes; e++) {
          const ex = -w / 2 + (e + 0.5) * (w / escapes);
          k.add(quad(V(ex - 3, 5, d / 2 + 1.3), V(ex + 3, 5, d / 2 + 1.3), V(ex + 3, h - 2, d / 2 + 1.3), V(ex - 3, h - 2, d / 2 + 1.3)), 'fireEscape', 'A');
          for (let f = 0; f < floors; f++) k.add(sbox(6.2, 0.08, 1.3, ex, 5.6 + f * 3.6, d / 2 + 0.65), 'fireEscape', 'A');
        }
        if (type === 'warehouse') k.add(sbox(w - 2, 0.4, 2.6, 0, 4.4, d / 2 + 1.3), 'steelBlack', 'M');
        else for (let i = 0; i < Math.floor(w / 8); i++) k.add(quad(V(-w / 2 + i * 8 + 1, 3.6, d / 2), V(-w / 2 + i * 8 + 7, 3.6, d / 2), V(-w / 2 + i * 8 + 7, 2.8, d / 2 + 1.4), V(-w / 2 + i * 8 + 1, 2.8, d / 2 + 1.4)), 'canvas', 'S', ['#7a2e2a', '#2e4a3a', '#33405a'][i % 3]); // awnings
        k.add(sbox(4, 3, 5, (rnd() - 0.5) * (w - 6), h, (rnd() - 0.5) * (d - 7)), 'brickBrown'); // stair bulkhead
      }
      return k;
    }
    case 'brownstone': {
      // a row of 6 m houses: brownstone fronts, a stoop up to the parlour floor, a cornice each
      const n = Math.max(1, Math.round(w / 6));
      body(k, w, h, d, 0, 'bayBrownstone');
      if (lod === 0) for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * (w / n);
        k.add(prism([[x - 0.9, d / 2], [x + 0.9, d / 2], [x + 0.9, d / 2 + 4.2], [x - 0.9, d / 2 + 4.2]], 0, 0.6), 'brownstone');
        const stoop = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(4.2, 0), new THREE.Vector2(0, 2.4)]);
        k.add(slab(stoop, 1.8, 1).rotateY(-Math.PI / 2).translate(x, 0, d / 2), 'brownstone');
        k.add(sbox(w / n - 0.2, 0.8, 0.9, x, h - 0.8, d / 2 + 0.4), 'ironBlack', 'M');
      }
      return k;
    }
    case 'office': {
      // limestone office block: a base, setbacks every 40-60 m above 60 m, a cornice on each
      k.add(tubeBox(w, 6, d, 0, 0, 0), 'bayShop');
      let y = 6, ww = w, dd = d;
      while (y < h - 1) {
        const step = Math.min(h - y, y < 60 ? 60 - y + rnd() * 6 : 30 + rnd() * 20);
        body(k, ww, step, dd, y, 'bayLimestone');
        if (lod === 0) k.add(sbox(ww + 0.8, 0.8, dd + 0.8, 0, y + step - 0.8, 0), 'limestoneWarm');
        y += step; ww *= 0.8; dd *= 0.8;
      }
      return k;
    }
    case 'glass': {
      k.add(tubeBox(w, 8, d, 0, 0, 0), 'bayLobby', 'G');
      body(k, w, h - 14, d, 8, rnd() > 0.5 ? 'bayGlass' : 'bayGlassBlue', 'G');
      k.add(tubeBox(w * 0.7, 6, d * 0.7, 0, h - 6, 0), 'aluminium', 'M');
      return k;
    }
    case 'deco': {
      // a setback tower: base block to 30-40%, two or three setbacks, a crown (pyramid or spire)
      let y = 0, ww = w, dd = d;
      const tiers = [0.42, 0.25, 0.15, 0.1];
      for (const t of tiers) {
        const step = h * t;
        body(k, ww, step, dd, y, 'bayDeco', 'S', 'copper');
        if (lod === 0) k.add(sbox(ww + 0.6, 1.2, dd + 0.6, 0, y + step - 1.2, 0), 'copper', 'M');
        y += step; ww *= 0.76; dd *= 0.76;
      }
      if (rnd() > 0.5) k.add(cone(ww * 0.55, h * 0.08, 4, 0, y, 0).rotateY(Math.PI / 4), 'gold', 'M');
      else k.add(cone(ww * 0.25, h * 0.12, 8, 0, y, 0), 'aluminium', 'M');
      return k;
    }
    case 'theatre': {
      body(k, w, h, d, 0, 'bayCastIron');
      k.add(sbox(Math.min(w - 2, 14), 1.8, 3.6, 0, 4.2, d / 2 + 1.8), 'neonRed', 'E'); // the marquee
      if (lod === 0) k.add(sbox(1.2, 14, 3.4, w / 2 - 3, 8, d / 2 + 1.7), 'neonPink', 'E'); // the blade sign
      return k;
    }
  }
}

/** The rooftop water tower: a timber tank on a steel stand. Local origin on the roof. */
export function waterTower(lod: Lod): Kit {
  const k = new Kit('water-tower');
  const seg = lod === 0 ? 12 : 6;
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) k.add(tubeBox(0.25, 3.6, 0.25, x, 0, z), 'steelBlack', 'M');
  if (lod === 0) for (let f = 0; f < 4; f++) k.add(quad(V(-1.9, 0.6, 1.9), V(1.9, 0.6, 1.9), V(1.9, 3.0, 1.9), V(-1.9, 3.0, 1.9)).rotateY((f * Math.PI) / 2), 'railing', 'A');
  k.add(cyl(3.0, 3.1, 4.6, seg, 0, 3.6, 0), 'timber');
  k.add(cone(3.3, 2.0, seg, 0, 8.2, 0), 'timberDark');
  if (lod === 0) k.add(sphere(0.25, 6, 4, 0, 10.4, 0), 'steelBlack', 'M');
  return k;
}

// ---------- street props (each an InstancedMesh in the game) ----------
/** The cast-iron "bishop's crook" lamp post (a public-domain 1900s pattern), 7.6 m. */
export function lampPost(lod: Lod): Kit {
  const k = new Kit('lamp');
  if (lod === 0) {
    k.add(lathe([[0.32, 0], [0.32, 0.9], [0.22, 1.2], [0.14, 1.6], [0.1, 6.6]], 8), 'ironBlack', 'M');
    const arm: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; arm.push(V(0.7 - 0.7 * Math.cos(a), 6.6 + 0.7 * Math.sin(a), 0)); }
    k.add(tube(arm, 0.07, 4), 'ironBlack', 'M');
    k.add(lathe([[0.05, 0], [0.32, 0.25], [0.28, 0.75], [0.12, 0.95]], 6, 1.4, 6.0, 0), 'lampWhite', 'E');
  } else {
    k.add(tubeBox(0.2, 6.8, 0.2, 0, 0, 0), 'ironBlack', 'M');
    k.add(sbox(1.5, 0.15, 0.15, 0.75, 6.8, 0), 'ironBlack', 'M');
    k.add(sbox(0.5, 0.6, 0.5, 1.4, 6.1, 0), 'lampWhite', 'E');
  }
  return k;
}
export function hydrant(lod: Lod): Kit {
  const k = new Kit('hydrant');
  k.add(lathe([[0.2, 0], [0.2, 0.1], [0.14, 0.15], [0.14, 0.62], [0.18, 0.66], [0.12, 0.82], [0.04, 0.9]], lod === 0 ? 8 : 5), 'red', 'M');
  if (lod === 0) k.add(cyl(0.06, 0.06, 0.42, 6, 0, 0, 0).rotateZ(Math.PI / 2).translate(0, 0.48, 0), 'aluminium', 'M');
  return k;
}
/** The orange-and-white striped steam stack over a manhole (generic street works). */
export function steamStack(lod: Lod): Kit {
  const k = new Kit('steam-stack');
  for (let i = 0; i < 4; i++) k.add(cyl(0.33, 0.35, 0.75, lod === 0 ? 10 : 6, 0, i * 0.75, 0, true), i % 2 ? 'white' : 'orange', 'S');
  return k;
}
export function bollard(lod: Lod): Kit {
  const k = new Kit('bollard');
  k.add(lathe([[0.32, 0], [0.26, 0.15], [0.22, 0.55], [0.32, 0.68], [0.3, 0.8], [0.0, 0.82]], lod === 0 ? 8 : 5), 'ironBlack', 'M');
  return k;
}
/** A generic boxy yellow cab (no real make, no city livery): 4.9 x 1.9 x 1.55 m. */
export function taxi(lod: Lod): Kit {
  const k = new Kit('taxi');
  const side = new THREE.Shape([
    new THREE.Vector2(-2.45, 0.35), new THREE.Vector2(2.45, 0.35), new THREE.Vector2(2.45, 0.85), new THREE.Vector2(2.2, 0.95),
    new THREE.Vector2(1.1, 1.0), new THREE.Vector2(0.55, 1.5), new THREE.Vector2(-1.3, 1.5), new THREE.Vector2(-1.85, 1.0),
    new THREE.Vector2(-2.45, 0.95),
  ]);
  k.add(slab(side, 1.86, 1).rotateY(Math.PI / 2), 'yellow', 'M');
  k.add(slab(new THREE.Shape([new THREE.Vector2(1.05, 1.02), new THREE.Vector2(0.55, 1.45), new THREE.Vector2(-1.25, 1.45), new THREE.Vector2(-1.75, 1.02)]), 1.9, 1).rotateY(Math.PI / 2), 'glassDark', 'G');
  k.add(sbox(0.3, 0.22, 0.9, -0.3, 1.5, 0), 'lampWhite', 'E'); // roof light
  for (const [x, z] of [[1.5, 0.82], [1.5, -0.82], [-1.5, 0.82], [-1.5, -0.82]]) k.add(cyl(0.36, 0.36, 0.24, lod === 0 ? 10 : 6, 0, 0, 0).rotateX(Math.PI / 2).translate(z, 0.36, x), 'steelBlack', 'M');
  return k;
}
/** A generic street cart with an umbrella (no brand). */
export function cart(lod: Lod): Kit {
  const k = new Kit('cart');
  k.add(sbox(1.8, 1.0, 0.9, 0, 0.3, 0), 'aluminium', 'M');
  k.add(cyl(0.03, 0.03, 1.6, 4, 0, 1.3, 0), 'aluminium', 'M');
  k.add(cone(1.3, 0.5, lod === 0 ? 8 : 6, 0, 2.6, 0), 'orange', 'S');
  return k;
}
/** Temporary scaffold grandstand (finish and start crowds): 40 m long, 5 rows. */
export function grandstand(): Kit {
  const k = new Kit('stand');
  for (let i = 0; i < 5; i++) k.add(sbox(40, 0.45, 1.1, 0, 1.2 + i * 1.1, -2.2 + i * 1.1), 'aluminium', 'M');
  k.add(quad(V(-20, 0, 3.4), V(20, 0, 3.4), V(20, 7.5, 3.4), V(-20, 7.5, 3.4)), 'lattice', 'A');
  k.add(quad(V(-20, 0, -3), V(20, 0, -3), V(20, 1.6, -3), V(-20, 1.6, -3)), 'neonCyan', 'E'); // the banner (DRIFTWING GP)
  return k;
}
